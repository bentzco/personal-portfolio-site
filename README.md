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
| `content/profile.ts`    | Name, headline, summary, email, links, resume PDF path                                      |
| `content/experience.ts` | Jobs and internships, newest first (dates as `YYYY-MM`; leave `end` out for a current role) |
| `content/education.ts`  | Degrees and coursework                                                                      |
| `content/projects.ts`   | Projects and their case studies (`problem`, `approach`, `result`, `stack`, `tags`, `links`) |
| `content/skills.ts`     | Skill groups shown in the toolkit and on the resume                                         |

1. Edit a file. VS Code autocompletes the fields and underlines mistakes as you type.
2. Run `npm run validate:content`. Any problem prints as one line that names the file, field and reason, for example `projects[1].links[0].href: must be an http(s) URL`.
3. After changing the resume content, run `npm run build && npm run resume:pdf` to regenerate `public/resume.pdf`.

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
| `npm run scenery:data`                        | Downloads Mount Hood's elevation data, needed once before rendering                                                            |
| `npm run scenery`                             | Renders the pictures in `public/scenery/` again                                                                                |

## Notes

- Routing uses hash URLs (`#/projects/...`), so the site works on any static host or sub-path with no server rewrites.
- Zod validates content at build time only. None of it ships to the browser.
