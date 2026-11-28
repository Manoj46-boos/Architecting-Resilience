# 🏛 Wealth Resilience — Video Studio

Renders your complete YouTube script — **"Wealth Resilience in an Unstable World: What You Can Control"** — as a premium, midnight-navy stick-man documentary, **frame by frame**, and saves a YouTube-ready MP4 straight to your laptop.

- **~20 minutes** of finished video at 1080p/30 — the full script, all 6 chapters, 75 beats
- **Human-like neural voiceover** (free Microsoft Edge voices — Andrew by default)
- **Original score** composed by code (royalty-free, fully monetizable) with automatic ducking under the voice
- **Karaoke captions** synced word-by-word to the voice
- **"Midnight Reserve" design** — a deep navy private-bank-at-dusk world (never black): champagne-gold architecture, porcelain ink, emerald for "controlled", copper for "exposure", cream-paper documents, glass cards with gold hairlines
- **The Architect** — the suited stick-man presenter (navy suit, champagne tie, pocket square, R lapel pin), a full upgrade over the K-shaped host with contact-verb gestures and a 4.5-head premium proportion
- **23 bespoke scenes built for this script** — the portfolio that asks three questions, the four glass layers, the three columns, currency matching, the FBAR/FATCA/PFIC documents, the Singapore VCC umbrella, the two contracts, the product's hidden layers, the Credit Suisse AT1 timeline, the four controls, the exposure triage, the protection ladder, the bright line with the ten-year look-back, the Anderson case file, counsel's two answers, the liquidity calendar, the gated exit, the loan-to-value math, the three buckets, "cash-like", the real liquidity number, the combined stress test and the exposure-map save card
- Chapter cards with the **R-sweep transition** (the Resilience letterform sweeps every chapter), the R monolith, diamond-glint sparkles, champagne progress rail, end screen with WATCH NEXT, and a **thumbnail generator** (OWNED ≠ ACCESSIBLE)
- **Offline render QA harness** — `node tools/render-check.mjs` renders representative frames of every scene to `./harness-frames/` with the not-black / navy-register gates
- Built for an **8 GB office laptop**: frames render one at a time and stream directly to disk

---

## 1 · One-time setup (Windows, 8 GB RAM — fine)

You only need **Node.js** and **Chrome or Edge**. Nothing else.

1. Install **Node.js LTS** from <https://nodejs.org>.
2. Copy this project folder anywhere, e.g. `C:\wr-video-studio`.
3. Open **Command Prompt** in that folder and run:

   ```
   npm install
   ```

4. Start the studio:

   ```
   npm run dev
   ```

5. Open <http://localhost:3000> in **Chrome or Edge** (WebCodecs video encoding needs a Chromium browser).

> ⚡ If your network blocks the voice service, run it from a home / phone-hotspot network for the voice step. Once generated, the voice lines are cached on disk — the video itself renders 100% offline.

## 2 · Making the video (3 clicks)

| Step | What you click | What happens | Time |
|---|---|---|---|
| 1 | **Prepare project** | Generates all voice clips (cached — re-runs are instant), measures them, builds the frame-accurate timeline, composes the score and mixes the audio | ~2–4 min first time |
| 2 | *(optional)* **▶ Play** in the preview | Watch the whole video before committing | real time |
| 3 | **Render full MP4** → choose where to save | Renders **frame by frame** and streams the MP4 to that folder | **30–90 min** — let it run |

Then **upload the MP4 to YouTube**. Use the **Upload kit** panel (description, chapters, tags, pinned comment — chapter timestamps are computed from your actual render) and the **Thumbnail** button (1280×720 PNG, six variants built to the script's packaging notes: OWNED ≠ ACCESSIBLE / TEST THE STRUCTURE).

### Tips for the render

- Keep the tab visible and the laptop plugged in (the studio grabs a screen wake-lock automatically).
- Watch the live progress: current scene, frame counter, render fps, ETA, MB written.
- **Run "Test render · 6s" first** if you want to confirm everything works before the full render.
- On a very tired laptop, switch **Resolution → 720p** in *Look & sound*.

## 3 · Make it yours

Everything is editable in the left panel, no code:

- **Voice** — 8 premium narrators (Andrew recommended) + a *Hear this voice* preview button
- **Speaking pace** — `-10%` (measured) to `+6%` (brisk); slower pace = longer video
- **Score volume**, **captions** (karaoke / simple / off), **watermark**, **progress bar**
- **Channel name** (intro + watermark + end screen) and **next video title**
- Changing pace or voice → click **Prepare project** again (voice re-generates only for new settings)

## 4 · The music

The underscore is **score-as-data** (`src/lib/engine/score.ts`): a 76 BPM D-minor/F-major world — string pad, felt piano, sub bass, soft shaker and low kick — with a new signature motif, the **Resilience descent** (A4–F4–D4–A3), stated at the cold open, under the stress test and at the end screen. Six moods track the chapters: still → structural → exposure → counsel → current → apex.

```bash
# optional (or after any score.ts edit) — renders the soundfont beds in ~2 s:
node scripts/render-bed.mjs            # downloads GeneralUser GS if missing
```

- `public/beds/sf2-<mood>-<v>.wav` — the beds the mix loads automatically
- No soundfont handy? The mix silently falls back to the DSP bed — the repo renders identically either way.

## 5 · Troubleshooting

| Symptom | Fix |
|---|---|
| "voice generation failed" | Your network is blocking the speech service. Try another network. Already-generated lines stay cached. |
| "This browser cannot encode video" | Use **Chrome or Edge**, latest version. Not Firefox/Safari. |
| Render seems paused | The tab was hidden — bring it to the front. Chrome throttles hidden tabs. |
| I closed the tab mid-render | Just render again — the voice is cached, only the video re-renders. |

## 6 · What's inside (for the curious)

```
src/app/page.tsx                ← the Studio UI (Next.js + shadcn/ui)
src/app/api/tts/…               ← free neural voiceover service (Edge TTS) + disk cache
src/lib/engine/script-data.ts   ← the complete Wealth Resilience script, 75 beats
src/lib/engine/director.ts      ← draws any frame at any time (the "camera")
src/lib/engine/scenes-wealth*.ts← the 23 bespoke scenes for this script
src/lib/engine/scenes-host/data/text ← the host stage, charts and statement scenes
src/lib/engine/stickman-v2.ts   ← the Architect: skeleton, suit, tie, gestures, visemes
src/lib/engine/theme.ts         ← the Midnight Reserve design system
src/lib/engine/score.ts         ← the 76 BPM D-minor score as data
src/lib/engine/audio.ts         ← the DSP composer + mixer with ducking
src/lib/engine/encode.ts        ← WebCodecs H.264 + MP4 muxing, streamed to disk
src/lib/engine/timeline.ts      ← audio-driven, frame-accurate edit decision list
```

**Every visual and every sound is generated by code** — stick man, charts, score, captions. Zero copyrighted assets: the video is fully monetizable from day one.

## 7 · The upload rituals (free, ~10 minutes before every upload)

1. **The feed gate** — dump frames AS THE PHONE SEES THEM and judge the sheet cold:

   ```
   node tools/frame-dump.mjs --scene portfolioQuestions --nth 0 --frac 0.6 --out gate.png --feed
   node tools/frame-dump.mjs --scene ltvMath --nth 0 --frac 0.8 --out gate2.png --feed
   node tools/frame-dump.mjs --thumb 0 --out gate3.png --feed
   ```

   **No upload while any frame fails the squint test.**

2. **The full-sheet review** — every scene, one command:

   ```
   node tools/preview-sheet.mjs     → preview/sheet-*.png contact sheets
   ```

3. **The collision sweep** — the guard walks the whole film:

   ```
   node tools/frame-dump.mjs --sweep 6000 --out-dir evidence/
   ```

4. **The register gates** — not-black and navy-ness are enforced in code:

   ```
   node tools/render-check.mjs
   ```

Run these before every upload and the phone gate, the navy register and the collision law enforce themselves.

---

*Educational content only — not investment, legal or tax advice. The disclaimer is in the video itself, exactly as your script specifies.*
