# Portfolio

A small portfolio set in the Pacific Northwest: React 19, TypeScript (strict) and Vite, with no backend. It builds to static files that any free host can serve.

## What is on it

- **Home:** a rendered mountain landscape with a trail through it. The three waypoints on the trail are the navigation.
- **About, Experience, Projects:** one page each. On these pages the trail moves into the header. Projects can be filtered by skill (the filter is kept in the URL) and each has a case study page.
- **Contact icons:** email, LinkedIn and resume, at the bottom of every page. Add a link to `content/profile.ts` and it gets an icon too (GitHub is recognised).
- **Time and weather:** sunrise, day, sunset or night, and sunny, rainy or snowy. The choice is remembered. Night is also the site's dark mode, so the toggle on the inner pages is the same setting. First-time visitors get night if their system is in dark mode, and otherwise the picture that fits their clock.
- **Resume:** a print-styled page built from the same content, plus a generated PDF.
- **Easter egg:** type ↑ ↑ ↓ ↓ ← → ← → B A on any page and Bigfoot walks by.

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

The pictures in `public/scenery/` are made by the 3D renderer in `scripts/scenery/`: generated terrain, a few hundred thousand generated firs, and a light setup for each hour and weather. The site only ever loads the finished pictures, then adds drifting clouds, rain, snow and stars on top.

To change them, edit `lights.js` (sun, sky, haze, exposure) or `scene.js` (terrain, trees, camera), or `bigfoot.js` for the easter egg, then run `npm run scenery`. It takes about ten minutes and needs Google Chrome, a real GPU and `cwebp` (`brew install webp`). For a quick look at one scene, run:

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
| `npm run scenery`                             | Renders the pictures in `public/scenery/` again                                                                                |

## Notes

- Routing uses hash URLs (`#/projects/...`), so the site works on any static host or sub-path with no server rewrites.
- Zod validates content at build time only. None of it ships to the browser.
