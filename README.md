# Portfolio

A small portfolio set in the Pacific Northwest: React 19, TypeScript (strict) and Vite, with no backend. It builds to static files that any free host can serve.

## What is on it

- **One scrolling page:** Mount Hood, then About, Experience and Projects. The signs on the mountain trail jump to each section, and a small copy of the trail drops in at the top to show where you are. Each section has its own address (`#/about`, `#/experience`, `#/projects`).
- **Live from Mount Hood:** the scenery follows the real time of day and weather at the summit. The time comes from the sun's position, worked out in the browser; the weather comes from [Open-Meteo](https://open-meteo.com/) (free for non-commercial use, no key). If it can't be reached, the sky is clear.
- **Scene menu:** the button in the corner of the scenery expands to pick a time (sunrise, day, sunset, night) and weather (sunny, cloudy, rainy, snowy), or to go back to live. A pick is remembered.
- **Dark mode:** on when it is night in the scene or the visitor's system asks for it. The toggle in the header overrules both.
- **Case studies:** each project has its own page. Projects can be filtered by skill (the filter is kept in the URL).
- **Contact icons:** email, LinkedIn, GitHub and resume. They come from `links` in `content/profile.ts`.
- **Resume:** a print-styled page built from the same content, plus a generated PDF.
- **Easter egg:** type ↑ ↑ ↓ ↓ ← → ← → B A anywhere and Bigfoot walks by.

Every animation stops under the `prefers-reduced-motion` setting.

## How to edit content

**The site currently shows placeholder content.** Replace it in the files below, then set the page title and description in `index.html` and regenerate the resume PDF (step 3).

All the words on the site live in **`content/`**. You never need to touch `src/`.

| File                    | What it holds                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| `content/profile.ts`    | Name, headline, summary, photo, email, links, resume PDF path                               |
| `content/experience.ts` | Jobs and internships, newest first (dates as `YYYY-MM`; leave `end` out for a current role) |
| `content/education.ts`  | Degrees and coursework                                                                      |
| `content/projects.ts`   | Projects and their case studies (`problem`, `approach`, `result`, `stack`, `tags`, `links`) |
| `content/skills.ts`     | Skill groups shown in the toolkit and on the resume                                         |

1. Edit a file. VS Code autocompletes the fields and underlines mistakes as you type.
2. Run `npm run validate:content`. Any problem prints as one line that names the file, field and reason, for example `projects[1].links[0].href: must be an http(s) URL`.
3. After changing the resume content, run `npm run build && npm run resume:pdf` to regenerate `public/resume.pdf`.

**Your photo:** put a square picture of about 400 x 400 in `public/` and set `photo` in `content/profile.ts` to its file name. Phone photos can carry the place they were taken, so remove that first; on a Mac, Preview does it under Tools → Show Inspector → GPS.

To add a project, copy one of the objects in `content/projects.ts`, change its `slug`, and fill in the fields. Its page appears at `#/projects/<slug>`.

## The scenery

The pictures in `public/scenery/` are made by the 3D renderer in `scripts/scenery/`. The mountain is the real Mount Hood, built from US Geological Survey elevation data and seen from the northwest, with a few hundred thousand generated firs and a light setup for each hour and weather. The site only ever loads the finished pictures, then adds drifting clouds, rain, snow and stars on top.

To change them, edit `lights.js` (sun, sky, haze, exposure) or `scene.js` (terrain, trees, camera), or `bigfoot.js` for the easter egg, then run `npm run scenery:data` once (it downloads 17 MB of elevation data, which stays out of git) and `npm run scenery`. It takes about ten minutes and needs Google Chrome, a real GPU and `cwebp` (`brew install webp`). For a quick look at one scene, run:

```bash
node scripts/scenery/render.mjs --draft --out=.scratch --only=day-sunny
```

If you move the mountain or the camera, move the trail to match in `src/components/SceneTrail.tsx`.

## Commands

| Command                                       | What it does                                                                                                                   |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `npm run dev`                                 | Dev server at http://localhost:5173                                                                                            |
| `npm run build`                               | Validates content, typechecks and builds to `dist/`                                                                            |
| `npm run preview`                             | Serves `dist/` at http://localhost:4173                                                                                        |
| `npm run validate:content`                    | Checks `content/` against the schema                                                                                           |
| `npm run typecheck` / `lint` / `format:check` | Static checks; lint fails on any warning                                                                                       |
| `npm run resume:pdf`                          | Prints the resume page of the built site to `public/resume.pdf` (needs Chromium; set `CHROME_PATH` to use an installed Chrome) |
| `npm run lhci`                                | Measures page speed with Lighthouse (after a build; set `CHROME_PATH` if Chrome isn't found)                                   |
| `npm run scenery:data`                        | Downloads Mount Hood's elevation data, needed once before rendering                                                            |
| `npm run scenery`                             | Renders the pictures in `public/scenery/` again                                                                                |

## Performance

Measured on 16 December 2026 from a local production build. **The site loads fast and runs at 60 frames per second on phone and laptop profiles. Its weak spot is the first view of the mountain on a slow phone connection, which takes about 3 seconds.**

### Page load (Lighthouse)

Medians of 3 runs. The phone profile simulates a mid-range phone on slow 4G; the desktop profile simulates a 10 Mbps connection.

| Page                               | Phone score | Phone main content | Desktop score | Desktop main content |
| ---------------------------------- | ----------: | -----------------: | ------------: | -------------------: |
| Home, live (cloudy night)          |         100 |              1.7 s |           100 |                0.4 s |
| Home, snowy sunset                 |          99 |              2.1 s |           100 |                0.5 s |
| Home, heaviest scene (sunny day)   |          99 |              2.3 s |           100 |                0.5 s |
| Home, lightest scene (rainy night) |         100 |              1.2 s |           100 |                0.3 s |
| Case study                         |         100 |              0.8 s |           100 |                0.2 s |
| Resume                             |         100 |              0.8 s |           100 |                0.2 s |

"Main content" is Largest Contentful Paint; under 2.5 s counts as good. Text appears first, at 0.75 s on the phone profile and 0.2 s on desktop. Every page also had no layout shift, almost no blocking time (11 ms at most), and scores of 100 for accessibility, best practices and SEO.

### On a throttled connection

Lighthouse estimates slow networks. These are the same home page timed in Chrome with the connection really slowed down, as a phone with a 4x slower processor.

| Connection | Text appears | Mountain appears | Mountain, if the weather service never answers |
| ---------- | -----------: | ---------------: | ---------------------------------------------: |
| Fast 4G    |        0.6 s |            1.0 s |                                          2.1 s |
| Slow 4G    |        1.9 s |        2.7–3.0 s |                                          3.6 s |
| 3G         |        6.2 s |           9–11 s |                                          9.6 s |

The ranges are a light scene (cloudy night) to a heavier one (snowy night).

### Once it is running

| Device profile                                      | Rain, snow, clouds and scrolling | Slowest response to a tap | Memory (JavaScript) |
| --------------------------------------------------- | -------------------------------: | ------------------------: | ------------------: |
| Phone, up to 6x slower processor                    |                           60 fps |                     64 ms |                4 MB |
| Laptop, up to 4x slower processor                   |                           60 fps |                     48 ms |                4 MB |
| Large 2560 x 1440 screen, up to 4x slower processor |                        55–60 fps |                    136 ms |                4 MB |

Under 200 ms is a good response time. On the phone and laptop profiles no frame took longer than 25 ms and no task blocked the page for 50 ms. The large screen was measured twice: the first run was as smooth as the others, with responses within 72 ms; the second, on battery power, is the one shown, with one 80 ms task and up to 9% of frames late in the rain. Safari's engine held 60 fps on a laptop-sized window. Rain, snow and stars stop drawing when scrolled out of view.

### Download size

| What                                 |      Phone |    Desktop |
| ------------------------------------ | ---------: | ---------: |
| Code, styles and page (compressed)   |     100 KB |     100 KB |
| One scene: picture, clouds and masks |  70–200 KB | 126–318 KB |
| **First visit to the home page**     | 170–300 KB | 230–420 KB |

Only the scene on show is downloaded. All of `public/scenery/` is 4.9 MB.

### Improved after the first assessment

| Change                                                 |    Before |    After |
| ------------------------------------------------------ | --------: | -------: |
| Clouds on a phone                                      | 51–123 KB | 19–45 KB |
| Phone download on a sunny day                          |    343 KB |   299 KB |
| Mountain on slow 4G when the weather service is silent |     4.2 s |    3.6 s |
| Weather requests from the resume and case study pages  |    1 each |     none |

These save data and shorten the bad case. They don't bring the mountain up any sooner on a normal visit: the clouds already waited for it.

### What could be better

1. **On slow connections the mountain waits for the weather, then for its picture.** Showing a scene before the weather is known would be quicker, but it would often be the wrong one and then change.
2. **About 41 KB of the code goes unused on the first view**, by Lighthouse's estimate.
3. **Repeat visits depend on the host.** Files in `assets/` have unique names and can be cached for a year. Scenery files keep the same names when re-rendered, so give them a shorter cache time, such as a day.

### Limits of these numbers

Everything ran on one Apple M4 Mac. Slowing the processor does not slow the graphics chip, so a cheap phone may drop frames that this test can't show. Nothing here was measured on a physical phone or over a real host, and the site has no visitor data yet. Check again after it goes live, for example with [PageSpeed Insights](https://pagespeed.web.dev/).

GitHub Actions runs Lighthouse's phone profile on every push and fails if any score drops below 95 or the main content takes longer than 2.5 s. To run it yourself: `npm run build && npm run lhci`.

## Notes

- Routing uses hash URLs (`#/projects/...`), so the site works on any static host or sub-path with no server rewrites.
- Zod validates content at build time only. None of it ships to the browser.
