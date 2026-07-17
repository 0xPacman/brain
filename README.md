# Brainful — a calm console for your mind

A quiet, private space to **breathe, reflect, and focus**. Guided breathing rhythms,
mood journaling, a gentle focus timer, and soft insights — all running entirely in
your browser. Nothing is ever uploaded.

Live at **[brainful.0xpacman.com](https://brainful.0xpacman.com)**.

## What's inside

- **Sanctuary** — a calm home with your day at a glance.
- **Breathe** — four guided rhythms (4·7·8, Box, Coherent, Physiological Sigh) with a
  living breathing orb, phase guidance, and optional ambient sound.
- **Reflect** — mood check-ins and a private journal.
- **Focus** — a one-thing goal, a Pomodoro-style timer, and a short list.
- **Insights** — gentle 7-day trends for mood, focus minutes, and breath cycles.
- **Settings** — accent themes, reduced motion, ambient sound, and one-tap data reset.

## Design

"Calm frontier" — a deep ink canvas with a drifting mint/sand/lavender aura,
Fraunces serif display type, and fluid, restraint-first motion. Fully responsive,
respects `prefers-reduced-motion`.

## Tech

Zero-build, dependency-free static app — plain HTML, CSS, and vanilla JavaScript
(Web Audio, Canvas-free SVG charts, `localStorage`). Served as Cloudflare Workers
Static Assets.

```
public/        # the app (index.html, styles.css, app.js)
wrangler.jsonc # Workers Static Assets config
```

Local preview: `npm run dev` → http://localhost:4173
