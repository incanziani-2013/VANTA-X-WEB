# VANTA X — Official website (Coming Soon edition)

React + TypeScript + Vite + Three.js (React Three Fiber / Drei) + GSAP + Framer Motion + Lucide.

```
npm install
npm start          # dev server  → http://localhost:5173
npm run build      # type-check + production build → dist/
npm run preview    # serve the production build
```

## Your assets (all optional — placeholders appear when missing)

| What | Where |
| --- | --- |
| Presentation video | `public/videos/vanta-x-presentation.mp4` (included) |
| Video poster | `public/images/video-poster.jpg` (monochrome frame from your video; replace freely) |
| Screenshots | `public/images/screenshots/screenshot-01.png … 06.png`, **or** a `manifest.json` there: `[{"file":"main.png","caption":"Main interface"}]` |
| Timeline text / images | edit `src/data/timeline.ts`, images in `public/images/timeline/` |
| Preset preview audio | `public/audio/presets/manifest.json` → `{"sample-01":"my-file.mp3"}` + the files |
| Newsletter backend | set `VITE_NEWSLETTER_ENDPOINT` in `.env` (POST `{email}`); without it the form says honestly that nothing is saved |

## Honesty rules built in
* The Lab, Engine Explorer and Virtual Synth are an **independent web simulation** (own Web Audio synth) — labelled as such everywhere; they do not control the VST.
* Presets are **sample content**, timeline entries are **placeholders**, the architecture diagram is **conceptual**. Edit `src/data/*` once real information exists.
* A/B "demo pair" is an original test signal rendered in the browser, not a VANTA X recording.
* Audio files are decoded locally; nothing is uploaded.

## Controls
* Hero: drag to rotate · Ctrl+scroll / pinch / +− buttons to zoom.
* Knobs: drag (Shift = fine) · arrows/PgUp/PgDn/Home/End · double-click reset. Computer keys `A W S E D F T G Y H U J K O L P ;` play notes while the pointer/focus is in the synth (Z/X = octave). Optional Web MIDI.
* Experience (fullscreen): ← → navigate, Esc exits.
* Motion toggle / Quality toggle in the top bar (auto-detected on weak devices, honours `prefers-reduced-motion`).
* Easter eggs: 6 hidden — find them.

## Structure
`src/pages` sections · `src/components` UI · `src/three` hero scene · `src/audio` Web Audio engines · `src/animations` (GSAP helpers live in SectionFrame/Hero) · `src/hooks` · `src/state` · `src/data` editable content · `src/styles` CSS · `src/utils`.
