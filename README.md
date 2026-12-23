# LanCode

One coding problem a day, picked from a 90-day plan, with a calendar that keeps count.

- **Today** suggests the next problem in the plan. Mark it solved, or ask for another on a free day.
- **Progress** shows your streak, a month calendar, a year heatmap and how much of each topic is done.
- **Roadmap** lists the whole plan. Open any problem to add notes, log a solve on a past date or flag it for a second look.

It is a static site: plain HTML, CSS and JavaScript modules, with no build step.

## The plan

90 core problems, one a day for about three months, written for someone new to DSA and solving in Python. Each topic starts easy and ramps to medium, and comes with a short briefing and a Python cheat sheet.

| # | Topic | Problems |
|---|---|---|
| 1 | Python warm-up | 5 |
| 2 | Arrays & Hashing | 11 |
| 3 | Two Pointers | 7 |
| 4 | Sliding Window | 5 |
| 5 | Stack | 5 |
| 6 | Binary Search | 7 |
| 7 | Linked List | 8 |
| 8 | Trees | 11 |
| 9 | Heap / Priority Queue | 4 |
| 10 | Backtracking | 5 |
| 11 | Graphs | 6 |
| 12 | Dynamic Programming | 9 |
| 13 | Greedy & Intervals | 4 |
| 14 | Bits & Math | 3 |

That is 38 easy and 52 medium problems. After them come 30 harder "level up" problems (25 medium, 5 hard), so finishing early never leaves a day without a suggestion.

How the suggestion works:

- The plan is an ordered list, not a schedule. Today's problem is always the first one you have not solved.
- Solve three in a day and you are three ahead. Miss a day and nothing breaks; you pick up where you stopped.
- "Solved with help" counts for the day and brings the problem back a week later to try again from scratch.
- Pace is measured against one core problem a day, counted from your first solve.

## Run it locally

```sh
npm start        # serves the folder at http://localhost:5173
npm test         # unit tests for the plan, the data and the logic
```

`npm start` only needs Python 3. Any static file server works; opening `index.html` straight from disk does not, because browsers block JavaScript modules on `file://`.

## Put it online with GitHub Pages

1. On GitHub, open the repository's **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**, choose **main** and **/ (root)**, and save.
3. After a minute the site is live at `https://<your-username>.github.io/LanCode/`.

Every push to `main` redeploys it.

## Sync across devices

The site is connected to a Firebase project, so progress follows you between devices once you sign in: open **Settings** (top right) and choose **Sign in with Google** on each device. Until you sign in, progress is saved in the browser you are using.

Firebase stores one small document per signed-in user. To point the site at a different Firebase project, for example in a fork:

1. Go to <https://console.firebase.google.com>, create a project (Google Analytics is not needed).
2. **Authentication → Sign-in method**: enable **Google**.
3. **Authentication → Settings → Authorized domains**: add your GitHub Pages domain, for example `lanash-1.github.io`.
4. **Firestore Database**: create a database in production mode, then open **Rules**, paste the contents of [`firestore.rules`](firestore.rules) and publish.
5. **Project settings → General → Your apps**: add a **Web** app and copy the `firebaseConfig` object it shows.
6. Replace the object in [`js/config.js`](js/config.js) with it, commit and push.

The config values identify your project and are safe to commit. Your data is protected by the rules from step 4, which let each signed-in user read and write only their own document.

How sync behaves:

- The browser copy is always used for display, so the site works offline and before you sign in.
- Each problem's record carries the time it last changed. When two copies meet, the newer record wins, problem by problem.
- Only changed records are sent, so two devices never overwrite each other's unrelated progress.

**Settings** also has **Download backup** and **Load a backup**, which work with or without sync.

## Change the plan

The plan lives in [`js/plan.js`](js/plan.js): a list of topics and a list of problems in the order they are suggested. After editing it, run:

```sh
npm test              # checks structure: unique ids, topic order, easy before medium
npm run verify-plan   # checks every problem's number, title and difficulty against LeetCode
```

Progress is stored by LeetCode problem number, so reordering or adding problems keeps everything you have already solved.

## Layout

```
index.html          page shell
css/styles.css      all styles, light and dark
js/plan.js          the curriculum
js/state.js         progress data and its operations (pure)
js/logic.js         next problem, streaks, pace, calendar layouts (pure)
js/store.js         localStorage persistence
js/sync.js          optional Firebase sync
js/app.js           routing, rendering, event handling
js/views/           one module per screen
tests/              node --test unit tests
tools/              plan verification against LeetCode
```
