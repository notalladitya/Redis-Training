# Redis study site — rules for the agent

`GUIDE.md` is the full specification. This file is the short version. If the two disagree, `GUIDE.md` wins.

**Redis version at the start of the course:** Redis Open Source 8.12.2 (GitHub release, 2026-12-08). Check it again before each phase, and update this line if it changed.

## What this repo is
A links-first self-study course for Redis, as a Docusaurus 3 site (classic preset, plain JavaScript). No server code, no database. Node.js (20 or later) builds it.
It must work with `npm start`, `npm run build` + `npm run serve`, and on GitHub Pages (through `.github/workflows/deploy.yml`). It does not open from the disk.

- `content/phase-N.json`: one strict-JSON file for each phase (the data). `content/phases.js`: the list of phase files. A new phase adds one line.
- `docs/phase-N/rN-M.mdx`: one short page for each topic. It has front matter (title, sidebar_position, slug) and `<Topic id="rN.M" />`, plus the TOC export. Copy an existing page.
- `docs/index.mdx` (overview) and `docs/progress.mdx` (timeline, export, import).
- `src/`: the React components (Topic, checkboxes, progress store, timeline) and a wrap swizzle of the sidebar item. Change them only if a phase needs a new feature. Never eject theme components.
- `static/explainers/`: short HTML pages for real gaps only. The `path` field of an explainer is `explainers/<file>.html`.
- `tools/check_content.py`: the checker. `tools/ids.lock.txt`: all committed IDs.
- `progress/progress.json`: exported progress. Commit it with empty `items` unless the user commits their own progress.
- `.work/`: scratch files and the browser test `.work/docusaurus-e2e.py` (ignored by git).

Commands: `npm ci`, `npm start`, `npm run build`, `npm run serve`, `python tools/check_content.py`, `python .work/docusaurus-e2e.py` (with `npm run serve` running).

## Content format
Section 4 of `GUIDE.md` gives the fields of a topic, a link, a concern and a best practice. Notes:
- Links are in `links.basic`, `links.moderate`, `links.expert`, `links.more`, `links.notRecommended` (with `reason`).
- A question has `id`, `q`, `a`. The answer checkbox ID is `<question id>.ans`.
- A practice item has `id`, `task`, `check`. An explainer has `id`, `title`, `path`, `about`, `covers`.
- A blog has `id`, `title`, `url`, `company`, `source`, `date`, `problem`, `change`, `result`, `covers`.
- `choose` is `null` or `{ when, avoid, alternatives }`.
- A concern `label` must be equal to a subtopic label of the same topic.

## IDs
- Form: `<topic id>.<type>.<slug>`, with the types `sub`, `link`, `blog`, `bp`, `q`, `exp`, `pr`, `con`. For example `r2.3.q.leaderboard`.
- **Never change or reuse an ID** after a phase is committed. If you change the text, keep the ID. If you remove an item, do not give its ID to a new item.
- After a phase is reviewed, run `python tools/check_content.py --update-lock`. The checker fails if a locked ID is missing.

## Content rules
- Links first, in the order Basic, Moderate, Expert. Each level has at least one free source.
- Open and read each link without an account. Write the source, the type, the date (or the date of the check) and what it covers and does not cover. Use the final URL after redirects.
- Never remove a link. Move a dead or weak link to `notRecommended` and give the reason.
- For hard ideas, look for a diagram, an animation or a video first.
- Write an explainer only for a real gap. Use one SVG with a white background `<rect>` first. Use "Back" and "Next" steps only if the idea needs motion.
- Each subtopic has at least one link or explainer that covers it (`covers` uses the exact labels, or `background`).
- Engineering blogs: original company posts only, with a problem, a specific change and a measured result (metric and units). Do not give one change the credit for several changes. If no post qualifies, leave `blogs` empty.
- Questions: 4–8 for each topic, from easy to hard, with "what goes wrong if" questions. Answers have 3–8 sentences or a short list.
- Practice: 3–5 tasks with a result that you can check. No tests, no starter code.
- "Choose it or not": 3–5 cases for each side, each with a reason, plus the table Option · Choose when · Avoid when.
- Concerns: terms, best practices (action, "Why", "Why not always", or "No safe exception"), and at least one link. Each concern is also a subtopic.
- All boxes are empty in the committed content.

## Writing rules (ASD-STE100 Simplified Technical English)
Code, identifiers, URLs, link titles and product names are exempt.
- A procedure sentence has 20 words or fewer. A description sentence has 25 words or fewer.
- A paragraph has 6 sentences or fewer.
- Use the active voice. No contractions. No Latin abbreviations: write "for example", not the Latin short form.
- Use one word for one meaning. No noun clusters of more than 3 nouns.
- Explain each term at its first use.

## Done check for each phase
1. `python tools/check_content.py` shows 0 errors. `python tools/check_content.py --links` shows that all links open.
2. `npm run build` gives no errors and no broken links. With `npm run serve`, the browser console shows no errors.
3. Each topic page shows all its sections. The search finds a word from a question and from a link description.
4. A tick stays after a reload. Export, clear and import give the same ticks back.
5. All boxes are empty in the committed content.

## Phase workflow
A later phase adds `content/phase-N.json`, one line in `content/phases.js`, one `.mdx` page for each topic in `docs/phase-N/`, and its explainers in `static/explainers/`. It does not change the IDs of earlier phases. Stop after each phase and report: topics done, link count, subtopics with no source, claims you could not verify. The user commits, then says "continue".

## Agents and models (GUIDE section 8)
- **Astra (GPT-6.3 Astra, through Codex): content curation only.** Find, open and read the sources, write the topic content (links, subtopics, blogs, concerns, questions, practice, explainers), and check facts against primary sources.
- **Opus (Claude Opus): all other work.** Site code, components, the checker, the deploy workflow, merging content, code and content reviews, the done check, git.
- Never give site code, code reviews or git work to Astra. An Opus agent reviews each topic that Astra curated before the done check.
