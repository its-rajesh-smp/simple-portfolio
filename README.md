# simple-portfolio

Personal portfolio of Rajesh Singha Mahapatra — live at **[rajeshsmp.space](https://www.rajeshsmp.space)**.

A single-page site built with Next.js (App Router), React 19 and Tailwind CSS v4: intro, tech stack, experience, projects, education and recommendations, with a light/dark theme and SEO/AI-crawler friendly output.

## Tech stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS v4**, `motion` for animations, `lucide-react` icons
- **next-themes** for light/dark mode (View Transition reveal + sound on toggle)
- **Mixpanel** and **Vercel Analytics**

## Getting started

```bash
pnpm install
cp .env.example .env   # optional, see below
pnpm dev               # http://localhost:3000
```

| Script       | What it does         |
| ------------ | -------------------- |
| `pnpm dev`   | Start the dev server |
| `pnpm build` | Production build     |
| `pnpm start` | Serve the build      |
| `pnpm lint`  | Run ESLint           |

### Environment variables

| Variable                     | Required | Purpose                                                                                             |
| ---------------------------- | -------- | --------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_MIXPANEL_TOKEN` | No       | Enables Mixpanel tracking. Without it, tracking is skipped.                                         |
| `NEXT_PUBLIC_NOINDEX`        | No       | Set to `true` on preview/test deployments to block search engines and AI crawlers. Build-time only. |

## Editing content

Almost everything on the page comes from data files, so most updates don't touch components:

- [`src/data/portfolio.ts`](src/data/portfolio.ts): profile, socials, resume link, skills, experience, projects, education, recommendations
- [`src/data/blogs.ts`](src/data/blogs.ts): blog posts (hosted on Medium)

**Resume:** `RESUME.url` points to a Google Drive file. To update the resume without a code change, use **Manage versions → Upload new version** on that file in Drive; the link stays the same.

## Project structure

```
src/
  app/          routes: page, layout, OG/Twitter images, robots, sitemap, /llms.txt, /markdown
  components/   shared layout pieces (footer, dock, section rail, hero sky) and UI primitives
  features/     one folder per page section (hero, experience, projects, tech-stack, ...)
  data/         site content
  lib/          analytics, SEO (JSON-LD, indexing, markdown), OG image
  utils/        helpers (formatting, sounds, theme reveal)
  proxy.ts      serves /markdown to clients that send Accept: text/markdown
public/         static files served as-is
scripts/        one-off asset generators (hero sky, pixel hero GIFs)
```

## Routes and redirects

| Path                 | Behavior                                |
| -------------------- | --------------------------------------- |
| `/`                  | The portfolio                           |
| `/resume`            | Redirects to the resume on Google Drive |
| `/blogs`, `/blogs/*` | Redirect to Medium                      |
| `/projects`          | Redirects to `/#projects`               |
| `/markdown`          | Markdown version of the homepage        |
| `/llms.txt`          | Plain-text summary for LLMs             |

## Hidden extras

- **Shift + S + D** opens a referral-email dialog: enter a recipient, company and UTM source, then copy a tagged portfolio link (`?utm_source=...`) and a ready-to-send cover email. It has no visible button and adds nothing to the page HTML.
