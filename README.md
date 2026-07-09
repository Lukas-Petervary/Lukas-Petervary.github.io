# Lukas Petervary — Resume Site

A personal resume and portfolio site, built as a static page with a Three.js hero: a field of points standing in for a CUDA-style
thread grid, each running the same wave function independently and
rippling outward from the cursor.

**Live:** [lukas-petervary.github.io](https://lukas-petervary.github.io)

---

## Overview

This is a single-page site covering education, research, experience, and
projects, pulled directly from my resume. It's built with plain HTML, CSS,
and JavaScript — no framework, no bundler, no `node_modules`. Three.js is
the only external dependency, loaded from a CDN via an import map.

The design intent: a dark, monochrome, understated visual identity, with
one real signature — the hero animation is a compute-grid metaphor, not
generic decorative particles, since it's meant to reflect the kind of
systems and parallel-computing work described on the page.

## Features

- **Interactive Three.js hero** — a shader-driven point grid (~11,000
  points) grouped into CUDA-style "thread blocks," with cursor-driven
  ripple interaction. Pauses rendering when scrolled out of view.
- **Data-driven projects section** — projects live in
  [`assets/projects.json`](assets/projects.json) and render at runtime, so
  adding a project doesn't require touching any HTML.
- **Print stylesheet** — a separate ink-friendly layout for printing the
  page itself (light background, no canvas, links expanded to full URLs),
  independent of the downloadable [`assets/resume.pdf`](assets/resume.pdf).
- **Social link previews** — Open Graph / Twitter Card metadata with a
  matching branded preview image ([`assets/og-image.png`](assets/og-image.png)).
- **No build step** — deploys straight from the repo root to GitHub Pages.
- **Reduced-motion support** — animation is toned down or disabled for
  visitors with `prefers-reduced-motion` set.

## Tech stack

| | |
|---|---|
| Structure / styling | HTML5, CSS (custom properties, no framework) |
| Interactivity | Vanilla JavaScript (ES modules) |
| 3D / shaders | [Three.js](https://threejs.org) (r160, via CDN import map) |
| Fonts | Space Grotesk, Inter, JetBrains Mono (Google Fonts) |
| Hosting | GitHub Pages |
| Analytics (optional) | [GoatCounter](https://www.goatcounter.com) — cookie-free, no consent banner |

## License

Personal site — content (resume text, project descriptions) is not
licensed for reuse. Code structure/patterns are free to reference or adapt.