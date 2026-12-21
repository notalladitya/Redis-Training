# Build a Redis study site

This guide tells you how to build a self-study course for Redis as a small static website.
The content is the main part. The website only makes it easier to move through the content, to search it and to record progress.

The course is links-first. Good free pages supply the material. You write only short text: summaries, subtopics, questions with answers, best practices, and explainers for gaps.

## 1. What the site does

- **Navigation:** a sidebar with the phases and their topics. Each topic has its own page, with an address such as `/r2-3`.
- **Checkboxes:** every topic, subtopic, link, engineering blog, best practice, question, answer and practice item has a checkbox.
- **Progress:** the browser keeps the ticks in `localStorage`. Each tick also keeps the date and the time. The site shows the progress of each topic and each phase.
- **Timeline:** a page that lists the ticks by day. It shows the first and the last tick of each topic, so you can see how long each topic took.
- **Search:** one box searches titles, subtopics, terms, questions, answers and link descriptions. The key `/` puts the cursor in the box.
- **Questions:** each answer is hidden until you click "Show answer". You can tick the question ("I answered it") and the answer ("I checked my answer") separately.
- **Export and import:** a button saves the progress as `progress.json`, and a second button loads it again. `localStorage` stays in one browser only. Put the exported file in `progress/` and commit it, so that git also keeps the timeline.

The site is a [Docusaurus](https://docusaurus.io/) 3 site. It needs no server code and no database. Node.js 20 or later builds it into static files. It must work with `npm start`, with `npm run build` and `npm run serve`, and on GitHub Pages. It does not open from the disk.

## 2. Folder layout

```text
Redis-Training/
├── CLAUDE.md              the rules from this guide, for the agent
├── GUIDE.md               this file
├── package.json           Docusaurus and the other npm packages (commit package-lock.json too)
├── docusaurus.config.js   site settings, search plugin, navbar
├── sidebars.js            makes the sidebar from content/phases.js
├── content/
│   ├── phases.js          the list of phase files: one line for each phase
│   ├── phase-1.json       one file for each phase (the data, see section 4)
│   └── ...
├── docs/
│   ├── index.mdx          course overview with the progress of each phase and topic
│   ├── progress.mdx       timeline, export and import
│   └── phase-1/
│       └── r1-0.mdx       one short page for each topic: <Topic id="r1.0" />
├── src/                   React components: Topic, checkboxes, progress store, timeline
├── static/
│   └── explainers/
│       └── key-expiry.html   a short page for a gap, with one SVG or a step animation
├── .github/workflows/deploy.yml   builds the site and deploys it to GitHub Pages
├── tools/
│   ├── check_content.py   checks IDs, labels, links, topic pages and the writing rules
│   └── ids.lock.txt       all committed IDs
└── progress/
    └── progress.json      the exported progress (you commit this file)
```

### Why the content is in `.json` files
The data is separate from the pages. Thus `tools/check_content.py` can read it, and one React component shows all topics in the same way. Each phase file has one object:

```json
{
  "id": "r2",
  "title": "Phase 2: ...",
  "topics": [ "...topic objects, see section 4..." ]
}
```

`content/phases.js` lists the phase files with one `require("./phase-N.json")` line for each phase. Each topic also has a short page `docs/phase-N/rN-M.mdx`. The page has front matter (`title`, `sidebar_position`, `slug: /rN-M`), the line `export const toc = tocFor("rN.M");` for the table of contents, and `<Topic id="rN.M" />`. The title must be the same as the title in the data. The checker makes sure of this.

### Framework and libraries
Use Docusaurus 3 with the classic preset, in docs-only mode (`routeBasePath: "/"`), and plain JavaScript. Do not eject theme components. A small "wrap" swizzle is acceptable.
- **Docusaurus gives:** the sidebar, one page for each topic, light and dark mode, the table of contents, a broken-link check at build time (`onBrokenLinks: "throw"`), and the GitHub Pages deploy.
- **The components in `src/` give:** the checkboxes, the progress bars, the timeline, export and import. One progress provider in `src/theme/Root.js` holds the ticks for all pages. It merges with the stored state before each write, so that two open tabs do not remove each other's ticks. Invalid stored data goes to a backup key and is not deleted.
- **`marked`** changes the Markdown in the text fields to HTML during the build. Thus the search index contains the text.
- **`@easyops-cn/docusaurus-search-local`** gives the search. It needs no account and no external service. A small handler in `src/theme/Root.js` makes the key `/` put the cursor in the search box. It ignores keys that you type in a field.
- **URLs:** set `trailingSlash: false`. A topic page then has an address such as `/r2-3`. The build reads `SITE_URL` and `BASE_URL` from the environment, so that a GitHub Pages project site works.
- **Exact versions:** write them in `package.json`, and commit `package-lock.json`.
- **Not-recommended links:** they have a checkbox, but they do not count in the percent of a topic.

If a site for another course already exists (for example `Redis-Training`), copy its `package.json`, `docusaurus.config.js`, `sidebars.js`, `src/`, `.github/` and `tools/`. Then change the course name, the ID prefix (`r`), the `localStorage` key (`redis-guide:progress:v1`) and the ID pattern in `src/progress.js`.

### Look and design
The site keeps the default Docusaurus look (Infima) and the system fonts. `src/css/custom.css` and the components in `src/` hold the design. Copy them for a new course. To give the course its own accent, change only the `--ifm-color-primary` tokens in `src/css/custom.css`.

Follow these rules. They come from a design review with the [frontend-design skill](https://raw.githubusercontent.com/anthropics/skills/refs/heads/main/skills/frontend-design/SKILL.md).
- **One bold element:** the topic opening. The "In plain words" text is a large lead paragraph with a 3px left rule in the accent colour. Keep all other parts quiet.
- **Structure gives information:** use rows, hairlines and columns only where they show the content. Do not put every item in a card with a shadow.
- **No template marks:** do not join meta text with middle dots ("A · B · C"). Do not use ALL-CAPS labels or monospace labels for small data.
- **Progress:** use a slim rounded bar in the accent colour on a light grey track. Show "52%" and then "25 of 48 items" in muted text. The sidebar shows a small grey percent badge. A topic that you marked complete shows a green "✓". 100% does not make a topic complete.
- **Study links:** show each link as a row with the checkbox on the left. The row has the title, a visual label (for example "🎨 Diagram"), the source, the type as an outlined tag, the date, the description and "Covers:" with links to the subtopics. Each level heading has one line that tells what the level is for. Not-recommended links are muted, and their reason is in a warning note.
- **Engineering blogs:** show Problem, Change and Result as three columns with arrows between them. Result has a green left rule.
- **Choose it or not:** show "Choose it when" (✓) and "Avoid it when" (✕) side by side. Put the reason under each case in muted text.
- **Questions:** the number, the question and "I answered it" are on one row. The "Show answer" box is under the question, and "I checked my answer" is in the answer.
- **Concerns:** show the terms as a two-column glossary. Show each best practice as a row, with "Why" and "Why not always" in two small columns.
- **Practice:** show the tasks as a numbered list. Show "Check" in an inset block with a left rule.
- **Progress page:** show a table for each topic (ticks, first tick, last tick, time span such as "1 day 1 h"). Show a vertical timeline with one dot for each day. When there are no ticks, show one sentence that links to the first topic.
- **Explainer pages:** use the accent colour for the active step and the "Next" button. Add a dark mode for the page, but keep the white background `<rect>` of the SVG. Add a "Back to the course" link, visible focus and the left and right arrow keys.
- **Motion:** use motion only when the reader does something, for example to open an answer or to fill a bar. Turn it off when the system asks for reduced motion.
- **Quality:** the site works at 390 px width with no horizontal scroll. Focus is visible. Text has good contrast in the light and the dark theme. The theme follows the system until the reader uses the toggle.

## 3. Progress and IDs

Every item that has a checkbox has an `id`. The progress is a map from the `id` to the state, plus a log of each change:

```json
{
  "version": 1,
  "course": "redis-guide",
  "items": { "r2.3.link.sorted-sets-docs": { "done": true, "at": "2026-12-21T19:42:10+05:30" } },
  "log": [ { "id": "r2.3.link.sorted-sets-docs", "done": true, "at": "2026-12-21T19:42:10+05:30" } ]
}
```

- Keep it in `localStorage` under the key `redis-guide:progress:v1`.
- Make an ID from the topic ID, the item type and a short slug: `r2.3.sub.ranking`, `r2.3.q.leaderboard`, `r2.3.q.leaderboard.ans`.
- **Never change or reuse an ID** after a phase is committed. If you change the text of an item, keep its ID. If you remove an item, do not give its ID to a new item. Thus the old ticks stay correct.
- On import, merge the file with the current progress. Keep the most recent state for each ID, and join the two logs.
- The topic box is a separate tick. Show the percent of the topic items as a bar next to it, but do not tick the topic automatically.

## 4. Content of a topic

Each topic object has these fields. Fields with Markdown text are marked "md".

| Field | Content |
|---|---|
| `id`, `title` | For example `r2.3` and "Sorted sets" |
| `before` | IDs of the topics to study first |
| `plain` (md) | "In plain words": 1–3 sentences. Start with an everyday comparison. |
| `subtopics` | What you must know. Each has an `id`, a short `label` and the `details`. |
| `links` | Study links in the levels `basic`, `moderate`, `expert`, `more` and `notRecommended` |
| `blogs` | Engineering blogs: problem, change, result |
| `choose` | "Choose it when", "Avoid it when", and the alternatives table |
| `concerns` | Each concern: terms, best practices and links |
| `questions` | Interview questions with answers |
| `explainers` | Short pages for gaps |
| `practice` | 3–5 things to build or to try |

A link has these fields:

```js
{ id: "r2.3.link.sorted-sets-docs", title: "Redis sorted sets", url: "https://redis.io/docs/latest/develop/data-types/sorted-sets/",
  source: "Redis docs", type: "docs", date: "current docs", visual: "",
  about: "What the page covers and what it does not cover.",
  covers: ["Ranking"] }
```

`visual` is empty, or one of `diagram`, `interactive` and `video`. The site shows it as 🎨, 🕹️ or 🎬.
`covers` has the exact labels of the subtopics that the link covers. If no label fits, use `["background"]`.

### Rules for the content
- **Links first.** Keep the order Basic → Moderate → Expert. Give each level at least one free source.
- **Check each link.** Open it without an account. Read it. Write the source, the type and the date. If it has no date, write the date of the check. Say what it covers and what it does not cover.
- **Never remove a link.** Move a dead or weak link to `notRecommended` and give the reason.
- **Pictures first for hard ideas.** For a subtopic that is hard to explain in text, look for a diagram, an animation or a video first. For example, a diagram of the RDB fork and the copy-on-write pages explains persistence better than text.
- **Explainers only for real gaps.** If no free source explains a subtopic, write a short page in `static/explainers/`. Use one SVG with a white background `<rect>` first, so that it shows in dark mode. Draw the real flow. If the idea needs motion, make a step-by-step animation with "Back" and "Next" buttons, in one HTML file.
- **Each subtopic has a source.** Every subtopic has at least one link or explainer that covers it.
- **Engineering blogs.** Use original posts from companies that run Redis in production. Accept a post only if it gives a problem, a specific change and a measured result. Name the metric and the units. Do not give one change the credit for the result of several changes.
- **Where to find engineering blogs:** the Redis blog, Twitter/X, GitHub, Shopify, Uber, Discord, Pinterest, Instagram, Stripe and the AWS and Google Cloud database blogs. High Scalability and InfoQ help you find posts.
- **Questions.** Give 4–8 questions for each topic, from easy to hard. Each answer is 3–8 sentences or a short list. Use the questions that interviews ask, and add "what goes wrong if" questions.
- **Practice.** Give 3–5 short tasks with a result that you can check. Do not supply tests or starter code.

### Choose it or not
Give 3–5 cases for "Choose it when" and 3–5 for "Avoid it when". Give a reason for each case.
The alternatives table has the columns Option · Choose when · Avoid when.
Add this section to each topic page that has a choice. Also add it to topic R1.0 for Redis as a whole.

Alternatives for Redis as a whole:
- **Memcached:** a simple cache with many threads, and no persistence or data types.
- **Valkey:** the open-source fork of Redis 7.2.4, under the Linux Foundation, with the BSD license.
- **Dragonfly and KeyDB:** servers that use the Redis protocol with many threads.
- **A database cache or an in-process cache:** no extra server, but no shared state between app instances.
Also explain the Redis licence changes: SSPL and RSAL in 2024, and AGPLv3 as an option from Redis 8. Check the current terms on redis.io.

### Concerns
A concern is an area that engineers always connect with Redis. When you learn Redis, you must also learn these areas and their words.
For each concern, give:
- **Terms:** the words that engineers use, with one line for each term.
- **Best practices:** each one has a checkbox, the action, a reason ("Why") and the limit ("Why not always"). If there is no safe exception, say so.
- **Links:** at least one source, with the same fields as a study link.

Also add each concern as a subtopic, so that the `covers` lists and the checkboxes work for it.
The concerns for Redis:

| Concern | Typical content |
|---|---|
| **Memory and eviction** | `maxmemory`, the eviction policies, big keys, memory fragmentation, encodings such as listpack |
| **Persistence and durability** | RDB snapshots, AOF and `appendfsync`, the fork and copy-on-write, what you can lose |
| **Replication and high availability** | async replication, Sentinel, failover, `WAIT`, split brain |
| **Scaling** | Redis Cluster, hash slots, `{hash tags}`, resharding, `MOVED` and `ASK`, cross-slot limits |
| **Performance** | the single-threaded command loop, I/O threads, O(N) commands, pipelining, `SLOWLOG`, `LATENCY`, hot keys |
| **Security** | protected mode, `requirepass` and ACL users, TLS, renamed or blocked commands, no public port, the Lua sandbox |
| **Data modelling** | key names, the right data type, TTLs, big collections |
| **Operations** | `INFO`, the metrics to watch, backups, upgrades, client connection limits |

Example:

```js
{ id: "r5.2", label: "Memory and eviction",
  terms: [
    { term: "maxmemory", text: "The memory limit. Above it, Redis removes keys or refuses writes." },
    { term: "allkeys-lru", text: "An eviction policy that removes the keys that were used least recently." },
    { term: "Big key", text: "One key with a very large value, such as a hash with millions of fields." } ],
  practices: [
    { id: "r5.2.bp.set-maxmemory", text: "Set `maxmemory` and an eviction policy on a cache.",
      why: "Without a limit, the OS can kill the Redis process when memory is full.",
      whyNot: "On a primary data store, use `noeviction`, so that Redis returns an error and does not delete data." } ],
  links: [ /* same fields as a study link */ ] }
```

## 5. Phases

Each phase ends with a site that works and that you can commit and deploy. Phase 1 also builds the site.

**Phase 1 builds the site and the first content:**
1. Make the Docusaurus site (Opus). It gives all the features in section 1, and a light and a dark theme.
2. Write `tools/check_content.py` (Opus).
3. Curate the content of Phase 1 (Astra), then review it (Opus).
4. Write `CLAUDE.md` with the rules of this guide (Opus).
5. Run `git init`, and commit.

**Each later phase** adds one file `content/phase-N.json`, one line in `content/phases.js`, one short `.mdx` page for each topic in `docs/phase-N/`, and the explainers of the phase in `static/explainers/`. It does not change the IDs of earlier phases. Change the components in `src/` only if the phase needs a new feature.

### Done check for each phase
- [ ] `npm run build` finishes with no errors and no broken links. With `npm run serve`, the browser console shows no errors.
- [ ] Each topic page shows all its sections. The search finds a word from a question and from a link description.
- [ ] A tick stays after a reload. Export, clear and import gives the same ticks back.
- [ ] `tools/check_content.py` shows 0 errors. It checks that:
  - each ID is unique, and no ID of an earlier phase is missing
  - each `covers` label matches a subtopic of the same topic, or is `background`
  - each subtopic has at least one link or explainer
  - each topic has its `.mdx` page with the same title, slug and ID
  - each link has a source, a type, a date and a description
  - each blog has a problem, a change and a result
  - the prose follows the writing rules (section 7)
- [ ] All links open. All boxes are empty in the committed content.

### Deploy
Push the folder to GitHub. In the repository settings, open Pages and set "Source" to "GitHub Actions". Each push to `main` then runs `.github/workflows/deploy.yml`. The workflow runs `npm ci` and `npm run build`, and then it deploys the `build/` folder. The site has the address `https://<user>.github.io/<repository>/`.

On Windows, Git Bash changes a value such as `BASE_URL=/Redis-Training/` into a disk path. For a local build with a base path in Git Bash, set `MSYS_NO_PATHCONV=1` first. PowerShell and GitHub Actions do not have this problem.

Each address has its own `localStorage`. Thus the progress on GitHub Pages and the progress on your local copy are different. Use export and import to move it.

## 6. Syllabus

Change this list if your mentor gives you a different one. Check the current Redis version before you start, and write it in `CLAUDE.md`.

**Phase 1: Foundations**
- R1.0 What Redis is: in-memory data structures, the event loop, use cases, choose it or not, licences and forks
- R1.1 Install and tools: Docker, `redis-cli`, Redis Insight, `MONITOR`
- R1.2 Keys and expiration: key names, `EXPIRE`, `TTL`, `SCAN` compared with `KEYS`, how expiry works

**Phase 2: Data types**
- R2.1 Strings, counters and bit operations
- R2.2 Hashes
- R2.3 Lists and blocking operations
- R2.4 Sets
- R2.5 Sorted sets
- R2.6 Streams and consumer groups
- R2.7 HyperLogLog, Bitmaps, Geo and the probabilistic types
- R2.8 JSON, the Query Engine and vector search

**Phase 3: Programming with Redis**
- R3.1 Clients and connection pools (redis-py, and the client for your main language)
- R3.2 Pipelining
- R3.3 Transactions: `MULTI`, `EXEC`, `WATCH`
- R3.4 Lua scripts and Redis Functions
- R3.5 Pub/Sub and keyspace notifications

**Phase 4: Patterns**
- R4.1 Caching patterns: cache-aside, write-through, stampede protection
- R4.2 Rate limiters
- R4.3 Distributed locks and the Redlock debate
- R4.4 Sessions, leaderboards and counters
- R4.5 Queues and job systems

**Phase 5: Operations**
- R5.1 Persistence: RDB and AOF
- R5.2 Memory and eviction
- R5.3 Replication and Sentinel
- R5.4 Redis Cluster
- R5.5 Security
- R5.6 Performance and latency
- R5.7 Monitoring and troubleshooting

**Phase 6: Interview and case studies**
- R6.1 Design questions that use Redis: feed cache, rate limiter, leaderboard, session store
- R6.2 Failure stories: what went wrong and why

## 7. Writing rules

Write all prose in ASD-STE100 Simplified Technical English. Code, identifiers, URLs, link titles and product names are exempt.

- Keep a procedure sentence to 20 words or fewer, and a description sentence to 25 words or fewer.
- Keep a paragraph to 6 sentences or fewer.
- Use the active voice. Do not use contractions or Latin abbreviations. Write "for example", not the Latin short form.
- Use one word for one meaning. Do not use noun clusters of more than 3 nouns.
- Explain each term at its first use.

## 8. Agents and models

This course uses two kinds of agent. Give each kind only its own work.

- **Astra (GPT-6.3 Astra, through Codex) does content curation only.** Astra finds the free sources, opens and reads each link, and writes the topic content. This content is the links, subtopics, engineering blogs, concerns, questions, practice items and explainer pages. Astra also checks facts against primary sources, such as the official docs and the source code.
- **Opus (Claude Opus) does all other work.** Opus agents build and change the site, the React components, `tools/check_content.py` and the deploy workflow. They also merge the content into the phase file, review the code and the curated content, run the done check, and do the git work.
- Do not give site code, code reviews or git work to Astra.
- Before the done check, an Opus agent reviews each topic that Astra curated. The review compares the claims with the sources and the content with the writing rules.
- Each agent reports the claims that it could not verify. The phase report lists these claims.
