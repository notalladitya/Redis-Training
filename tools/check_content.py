"""Validate the guide with Python 3.11+, without executing any JavaScript.

content/phases.js lists one require("./phase-N.json") per line.
Each file contains one JSON phase object. Run --update-lock after reviewing ID
changes. --links additionally checks external resources over HTTP.
"""
import argparse
import json
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from http.client import HTTPException
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
TYPES = "docs tutorial article video course book reference repo talk interactive".split()
VISUALS = ["", "diagram", "interactive", "video"]
LEVELS = ["basic", "moderate", "expert", "more", "notRecommended"]
SLUG = r"[a-z0-9-]+"
CODE = re.compile(r"^\s*?(~~~+|```+)[^\n]*\n.*?^\s*?\1\s*$|(`+)[^`]*?\2", re.M | re.S)
MARKDOWN_LINK = re.compile(r"!?\[([^\]]*)\]\((?:[^()\n]|\([^()\n]*\))*\)")
URL = re.compile(r"https?://(?:[^\s<>()\[\]]|\([^()\s]*\))+", re.I)
LATIN = re.compile(r"\b(?:e\.g|i\.e|etc|vs|cf|viz|et\s+al)\.", re.I)
CONTRACTION = re.compile(r"\b\w+(?:n't|'re|'ve|'ll|'m|'d)\b|\b(?:it|that|there|what|who|where|how|here|let|he|she|when|why)'s\b", re.I)
PASSIVE = re.compile(r"\b(?:am|are|is|was|were|be|being|been)\s+(?:\w+ly\s+)?(?:\w+ed|set|sent|made|written|given|shown|known|kept|lost|read|built|run|held|taken|found|cut|put|done|seen|used)\b", re.I)
# A small technical vocabulary keeps this hint conservative. No POS tagger needed.
NOUNS = set("""access address application app backup block buffer cache capacity channel client
cluster command configuration connection consistency control copy counter cpu data database disk
entry event eviction expiry expiration failover file hash index instance key latency limit list load
log loop master memory message model name network node object operation page pattern performance
persistence policy pool process queue rate read record redis replica replication request response
result search server session set size slot snapshot space storage store stream string system table
task thread time timeout token transaction type update usage user value version window write""".split())


def prose_issues(value, limit):
    text = MARKDOWN_LINK.sub(r"\1", CODE.sub(" ", value))
    text = URL.sub(" ", text).replace("’", "'")
    for pattern, name in [(LATIN, "Latin abbreviation"), (CONTRACTION, "contraction")]:
        for hit in pattern.finditer(text):
            yield False, f"{name} {hit[0]!r}"
    for hit in PASSIVE.finditer(text):
        yield True, f"possible passive voice {hit[0]!r}"
    for phrase in re.findall(r"[A-Za-z]+(?:[ \t]+[A-Za-z]+){3,}", text):
        run = []
        for word in phrase.lower().split():
            if word in NOUNS or word.removesuffix("s") in NOUNS:
                run.append(word)
                if len(run) == 4:
                    yield True, f"possible noun cluster {' '.join(run)!r}"
            else:
                run.clear()
    for paragraph in re.split(r"\n\s*\n|\n[ \t]*(?:[-*+]|\d+\.)\s+", text):
        sentences = 0
        for sentence in re.split(r"""[.!?]+['"”)]*(?:\s+|$)""", paragraph):
            words = re.findall(r"\w+(?:['.-]\w+)*", sentence)
            if words:
                sentences += 1
            if len(words) > limit:
                yield False, f"{len(words)} words (max {limit}): {sentence.strip()[:65]}"
        if sentences > 6:
            yield False, f"{sentences} sentences in paragraph (max 6)"


def load_phases(manifest):
    script = manifest.read_text(encoding="utf-8-sig")
    match = re.fullmatch(r"\s*module\.exports\s*=\s*\[(.*?)\]\s*;?\s*", script, re.S)
    if not match:
        raise ValueError("missing phase registry")
    for entry in match[1].strip().removesuffix(",").split(","):
        file = re.fullmatch(r"""require\(["'](\./phase-\d+\.json)["']\)""", entry.strip())
        if not file:
            raise ValueError(f"invalid phase entry: {entry!r}")
        path = manifest.parent / file[1]
        try:
            yield json.loads(path.read_text(encoding="utf-8-sig"))
        except ValueError as exc:
            raise ValueError(f"{path}: {exc}") from exc


def probe(url):
    headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
               # Some sites (for example uber.com) answer 406 without browser Accept headers.
               "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
               "Accept-Language": "en-US,en;q=0.9"}
    attempts = []
    for method in ("HEAD", "GET", "GET"):
        if attempts and " 429 " in attempts[-1]:
            time.sleep(10)  # rate limit (for example github.com): wait, then try again
        try:
            with urlopen(Request(url, method=method, headers=headers), timeout=20) as res:
                attempts.append(f"{method} {res.status} {res.url}")
                return True, " -> ".join(attempts)
        except HTTPError as exc:
            attempts.append(f"{method} {exc.code} {exc.url}")
            exc.close()
        except (OSError, HTTPException, ValueError, OverflowError) as exc:
            attempts.append(f"{method} {exc}")
    return False, " -> ".join(attempts)


class Checker:
    def __init__(self):
        self.errors = self.warnings = 0
        self.ids = set()
        self.topics = set()
        self.before = []
        self.urls = {}
        self.excluded_urls = set()  # URLs of notRecommended links: a failure there is only a warning

    def report(self, ident, field, message, warning=False):
        if warning:
            self.warnings += 1
        else:
            self.errors += 1
        print(f"{'warning' if warning else 'error'} {ident} {field}: {message}")

    def register(self, obj, pattern, parent):
        ident = obj.get("id")
        if not isinstance(ident, str) or not re.fullmatch(pattern, ident):
            self.report(parent, "id", f"invalid ID {ident!r}, expected {pattern}")
            if not isinstance(ident, str):
                return f"{parent}.?"
        if ident in self.ids:
            self.report(ident, "id", "duplicate")
        self.ids.add(ident)
        return ident

    def rows(self, obj, ident, field, low=0, high=None):
        rows = obj.get(field)
        if not isinstance(rows, list):
            self.report(ident, field, "expected an array")
            return []
        if len(rows) < low or (high is not None and len(rows) > high):
            expected = f"{low}-{high}" if high else f"at least {low}"
            self.report(ident, field, f"expected {expected}, got {len(rows)}")
        return rows

    def fields(self, obj, ident, required="", prose="", prefix=""):
        for field in (required + " " + prose).split():
            value = obj.get(field)
            if not isinstance(value, str) or not value.strip():
                self.report(ident, prefix + field, "missing or empty")
                continue
            if field == "url":
                try:
                    parts = urlsplit(value)
                    valid = parts.scheme in ("http", "https") and parts.hostname
                except ValueError:
                    valid = False
                if not valid or re.search(r"\s", value):
                    self.report(ident, field, "invalid HTTP(S) URL")
                else:
                    self.urls.setdefault(value, []).append((ident, field))
            if field in prose.split():
                for warning, message in prose_issues(value, 20 if field == "task" else 25):
                    self.report(ident, prefix + field, message, warning)
                for target in URL.findall(CODE.sub("", value)):
                    self.urls.setdefault(target.rstrip(".,;!?"), []).append((ident, prefix + field))

    def phase(self, phase):
        pid = self.register(phase, r"r[0-9]+", "phase")
        self.fields(phase, pid, "title")
        for topic in self.rows(phase, pid, "topics", 1):
            tid = self.register(topic, re.escape(pid) + r"\.[0-9]+", pid)
            self.topics.add(tid)
            self.topic(topic, tid)
            self.page(topic, tid, pid)

    def page(self, topic, tid, pid):
        """Each topic needs docs/phase-N/rN-M.mdx with the same title, slug and topic ID."""
        slug = tid.replace(".", "-")
        path = ROOT / "docs" / f"phase-{pid[1:]}" / f"{slug}.mdx"
        if not path.is_file():
            self.report(tid, "page", f"missing {path.relative_to(ROOT)}")
            return
        text = path.read_text(encoding="utf-8")
        front = re.match(r"---\n(.*?)\n---", text.replace("\r\n", "\n"), re.S)
        meta = {}
        for line in (front.group(1).splitlines() if front else []):
            key, _, value = line.partition(":")
            meta[key.strip()] = value.strip().strip("'\"")
        if meta.get("title") != topic.get("title"):
            self.report(tid, "page", f"title {meta.get('title')!r} in {path.name} is not {topic.get('title')!r}")
        if meta.get("slug") != f"/{slug}":
            self.report(tid, "page", f"slug in {path.name} must be /{slug}")
        for needed in (f'<Topic id="{tid}" />', f'tocFor("{tid}")'):
            if needed not in text:
                self.report(tid, "page", f"{path.name} must contain {needed}")

    def topic(self, topic, tid):
        def item(obj, kind):
            return self.register(obj, rf"{re.escape(tid)}\.{kind}\.{SLUG}", tid)

        self.fields(topic, tid, "title", "plain")
        for ref in self.rows(topic, tid, "before"):
            self.before.append((tid, ref))

        labels = {}
        covered = set()
        for sub in self.rows(topic, tid, "subtopics", 1):
            sid = item(sub, "sub")
            self.fields(sub, sid, "label", "details")
            labels[sub.get("label")] = sid

        def coverage(obj, ident, counts=True):
            for label in self.rows(obj, ident, "covers", 1):
                if label != "background" and label not in labels:
                    self.report(ident, "covers", f"unknown subtopic {label!r}")
                elif counts:
                    covered.add(label)

        def link(obj, excluded=False):
            lid = item(obj, "link")
            self.fields(obj, lid, "title url source date", "about reason" if excluded else "about")
            for field, allowed in [("type", TYPES), ("visual", VISUALS)]:
                if obj.get(field) not in allowed:
                    self.report(lid, field, f"expected one of {allowed}")
            coverage(obj, lid, not excluded)
            if excluded and isinstance(obj.get("url"), str):
                self.excluded_urls.add(obj["url"])

        for level in LEVELS:
            for obj in self.rows(topic.get("links", {}), tid, level, int(level in LEVELS[:3])):
                link(obj, level == "notRecommended")
        for obj in self.rows(topic, tid, "blogs"):
            bid = item(obj, "blog")
            self.fields(obj, bid, "title url company source date", "problem change result")
            coverage(obj, bid, False)

        choice = topic.get("choose")
        if choice is not None:
            for key in ("when", "avoid", "alternatives"):
                fields = "option chooseWhen avoidWhen" if key == "alternatives" else "text why"
                bounds = () if key == "alternatives" else (3, 5)
                for i, row in enumerate(self.rows(choice, tid, key, *bounds)):
                    self.fields(row, tid, prose=fields, prefix=f"choose.{key}[{i}].")

        for obj in self.rows(topic, tid, "concerns"):
            cid = item(obj, "con")
            if obj.get("label") not in labels:
                self.report(cid, "label", "must match a subtopic")
            for i, term in enumerate(self.rows(obj, cid, "terms")):
                self.fields(term, cid, "term", "text", f"terms[{i}].")
            for bp in self.rows(obj, cid, "practices"):
                self.fields(bp, item(bp, "bp"), prose="text why whyNot")
            for resource in self.rows(obj, cid, "links", 1):
                link(resource)
        for obj in self.rows(topic, tid, "questions", 4, 8):
            qid = item(obj, "q")
            self.fields(obj, qid, prose="q a")
            self.register({"id": qid + ".ans"}, re.escape(qid) + r"\.ans", qid)
        for obj in self.rows(topic, tid, "explainers"):
            eid = item(obj, "exp")
            self.fields(obj, eid, "title path", "about")
            path = (ROOT / "static" / obj.get("path", "")).resolve()
            if not path.is_relative_to(ROOT / "static/explainers") or not path.is_file():
                self.report(eid, "path", f"missing explainer under static/explainers/: {path}")
            coverage(obj, eid)
        for obj in self.rows(topic, tid, "practice", 3, 5):
            self.fields(obj, item(obj, "pr"), prose="task check")
        for label, sid in labels.items():
            if label not in covered:
                self.report(sid, "covers", f"no link or explainer covers {label!r}")

    def finish(self, args):
        for tid, ref in self.before:
            if ref not in self.topics:
                self.report(tid, "before", f"unknown topic {ref!r}")
        path = ROOT / "progress/progress.json"
        if path.exists() and json.loads(path.read_text(encoding="utf-8-sig")).get("items"):
            self.report("progress/progress.json", "items", "committed progress must be empty")
        if not args.update_lock and args.lock.exists():
            locked = set(args.lock.read_text(encoding="utf-8-sig").split())
            for ident in sorted(locked - self.ids):
                self.report(ident, "id", "missing locked ID")
        if args.links:
            with ThreadPoolExecutor(max_workers=6) as pool:
                for url, (ok, result) in zip(self.urls, pool.map(probe, self.urls)):
                    for ident, field in self.urls[url]:
                        if ok:
                            print(f"{ident} {field}: {url} -> {result}")
                        else:
                            self.report(ident, field, f"{url} -> {result}", url in self.excluded_urls)
        if args.update_lock and not self.errors:
            args.lock.write_text("".join(f"{i}\n" for i in sorted(self.ids)), encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", type=Path, default=ROOT / "content/phases.js")
    parser.add_argument("--lock", type=Path, default=ROOT / "tools/ids.lock.txt")
    parser.add_argument("--update-lock", action="store_true", help="replace ID lock after validation")
    parser.add_argument("--links", action="store_true", help="check external URLs (20 s per request)")
    args = parser.parse_args()
    checker = Checker()
    try:
        for phase in load_phases(args.manifest):
            checker.phase(phase)
        checker.finish(args)
    except (OSError, ValueError, TypeError, AttributeError) as exc:
        checker.report("course", "input", str(exc))
    print(f"{checker.errors} errors, {checker.warnings} warnings")
    return int(bool(checker.errors))


if __name__ == "__main__":
    sys.stdout.reconfigure(errors="backslashreplace")
    sys.exit(main())
