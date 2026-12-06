# Market-Fit Fix Program — Final Report

**Repo:** Manoj46-boos/Architecting-Resilience (stick-man finance-explainer engine)
**Film:** 20.70 min · 1920×1080 · 30 fps · English · 37,270 frames
**Baseline:** commit `895343e` (the critique's judged state) + the UP-1..7 working diff
**This pass:** ranks 6-10 of the Part-3 plan + the guard-driven class kills, all render-verified

---

## Rubric A — Part-2 flaws

| # | Flaw | Verdict | Evidence |
|---|------|---------|----------|
| S1-1 | Statement headlines amputated at frame edges | **RESOLVED** | Ink margins at the dolly peak: "THE RIGHT NOT TO BE" 110/97 px, "ONE MISSING SIGNATURE" 116/99 px, "THREE QUESTIONS." 132/123 px (was 0-8 px); VLM: "fully visible with comfortable margins" |
| S1-2 | CTA subtitle clipped mid-word | **RESOLVED** (UP-2, prior pass) | Sub wraps to a centered 2-line stack, 169/159 px margins (reviewer-measured) |
| S1-3 | Cold-open portfolio card bled off the left edge | **RESOLVED** (UP-7 + this pass) | Card remapped; "REDACTED" rows measured fully inside; bar widened to the 34 px word (206 px) |
| S1-4 | Resolution lock + 720p crash / off-screen captions | **RESOLVED (completed)** | UP-3 fixed the scene layer; UP-3b extended the design-grid wrapper to the whole overlay pipeline and removed the renderer's double-scale wrapper: 720p = 100.0 % canvas coverage, caption band ink present (28 %), no assert |
| S2-1 | Hook ~65 % empty | **RESOLVED** (UP-6 + this pass) | Four promise chips + kicker "FOUR LAYERS · ONE SYSTEM" at the label floor; reviewer: no dead third; VLM: "clearly wins at phone scale" |
| S2-2 | Caption pill vs exposure-map question stack | **RESOLVED** (UP-4) | 0 pill flags at the hook and save beats |
| S2-3 | 24 identical companion stagings | **PARTIAL** (by design scope) | UP-5's arrival ladder (every 3rd companion walks in, ±22 px station nudge — verified on the chapter-card frame's walk-in); the single-presenter grammar itself is the film's format |
| S2-4 | Camera whipsaw on statement beats | **RESOLVED** (UP-8, beyond plan) | Run-clock dolly: monotonic 0.94→1.215 across the 799-816 s run; the 5 mid-beat snap-backs (1.217→1.159→1.067→0.94→0.844) are gone; reviewer: "strictly monotonic" |
| S2-5 | Ghost "R" X-rayed the host + R/THE DATA DESK mismatch | **RESOLVED** (R8a+R8b) | One D letterform everywhere (watermark, wipes, chapter cards, flanks, monogram); per-chapter accent side table — ch5/ch6 skip (no free corner); VLM: "the glyph is gone from the figure" |
| S2-6 | Host dome clipped at top edge (chartstand) | **RESOLVED** (R10b) | Rig 2.65→2.44, ground +8 %: worst top ink y=34 px (was y=0 at camScale 1.09-1.15) |
| S2-7 | Statement/host frames 40-60 % empty | **RESOLVED** (R7) | Four-layer framework rail on every bigText beat (lit member = the statement's chapter): VLM: "a legible chapter-progress system"; reviewer: near-empty beats down to 2 transitional samples |
| S3-1 | Sub-floor type (24-34 px) | **RESOLVED to the floors** (R9) | ~30 live sites raised to the 34 px label floor; the 6.5 px held-card label retired; the 22 px hub word now 34 px in a grown hub (r=124); remaining: documented container registers (below) |
| S3-2 | Karaoke ghost words | **RESOLVED** (R10a) | Unsung words at 92 % ink (plate 48 / words 203, ratio 4.25); reviewer's frame read: "all words solid, none ghost-like" |
| S3-3 | Stray/clipped fragments | **RESOLVED (named ones)** | AT1 source/disclaimer at the floor; currency chips at the floor; remaining graze classes are in the audit ledger (below) |
| S3-4 | endScreen figure floats | **NOT RESOLVED** (out of plan) | S3 polish debt as the critique itself left it; VLM reads "grounded-ish but sloppy" — top remaining item |
| S3-5 | Companions hold one pose | **PARTIAL** | UP-5 walk-ins + gesture accents vary entrances/stations; the between-gesture register stays present-stance on many stations |

### The pill-plating ledger (the class R6 exposed at full sweep density)
| Instance | Verdict | Fix |
|---|---|---|
| Exposure-map questions (the critique's case) | RESOLVED | UP-4 pitch |
| Exposure-map save card (the critique's named class) | RESOLVED | Sheet compacted 0.545H→0.47H, save band 792→704; footer ships its full copy |
| Stress-test scenario chips | RESOLVED | 1-row caption class |
| AT1 event cards / control-checklist cards / case-file folder | RESOLVED | 1-row caption class |
| Hook close-up waist/arm plating | RESOLVED | Ground H·1.12→H·1.055 + the guard's documented crop-staging rule |
| Wide hook host clipped at the right edge | RESOLVED | Station 0.85W→0.83W, rig 1.50→1.42; VLM: "fully in frame" |
| **Whole film** | **0 pill violations** | 385-frame / 77-beat guard sweep (was 21+ across 6 families, pre-existing) |

## Rubric B — Part-3 upgrades

| Item | Verdict | Notes |
|---|---|---|
| UP-1 camera-aware statement fit | **DONE** | Verified at the 1.21 peak dolly (above) |
| UP-2 CTA wrap | **DONE** | Prior pass, re-verified |
| UP-3 resolution independence | **DONE + COMPLETED** | UP-3b: the wrapper now owns the whole pipeline; renderer wrapper removed |
| UP-4 question pitch | **DONE** | Prior pass, re-verified |
| UP-5 arrival ladder | **DONE** | Walk-in + nudge verified on rendered frames |
| UP-6 hook density | **DONE** | Chips + kicker at the label floor |
| UP-7 safe card shift | **DONE** | Prior pass + this pass's bar/row fit |
| R6 render-time guard | **DONE** | `--guard` in render-kaggle.mjs: pill-plating FATAL (exit 1 + list), audit passes print as a counted ledger. It caught five real defect classes during this build — the hook plating, the save card, the stress chips, the wide host, the footer tail drop |
| R7 statement density | **DONE** | The four-layer rail, lit per chapter, behind content by construction |
| R8 brand unification | **DONE** | R8a: one D letterform everywhere (drawK/kWipe/watermark/flanks/monogram). R8b: per-chapter accent placement; 4 of 6 opens skip the garnish — chrome never fights content |
| R9 type-floor sweep | **DONE** | Runtime lint sweep 230 frames: zero hard-floor errors; remaining sub-34 px = documented container registers |
| R10a karaoke contrast | **DONE** | 85 %→92 % ink |
| R10b chartstand dome | **DONE** | 8 % down-scope, verified |

**Beyond the plan:** UP-8 (run-clock statement dolly — the whipsaw kill), UP-3b (overlay layer), the guard-driven pill-class kills, the end-screen brand dedup (the watermark stands down on the end screen — one brand voice), the D monogram on the opening veil.

## Bugs found and fixed during verification
1. **Renderer double-scale at non-1080p** (UP-3 was incomplete: the overlay layer — captions, cards, watermark — drew in raw canvas px; a 720p render shipped scenes without captions). Fixed by the pipeline-wide wrapper + renderer-wrapper removal.
2. **Dep-endency card raise regression** (taller card re-entered the pill envelope) — wrap law + the 1-row class.
3. **Title/note collision at the floor** ("A CLEAN PORTFOLIO" × "IDENTITIES REDACTED" at 34 px in a 720 px band) — the note's short form "REDACTED".
4. **Hook kicker's full copy at 34 px crossed the close-up's head** — compressed to "FOUR LAYERS · ONE SYSTEM" (484 px).
5. **Exposure-map footer tail dropped** at the raised size — reverted to the 30 px container register with a 3-line cap: "never truncate" beats the floor.
6. **Governance connector plated LIQUIDITY** at the new mini pitch — offset follows the pitch.
7. **Stacked brand lockups on the end screen** (fixed watermark + the end screen's own lockup) — watermark gated.

## Design choices (the judgment calls)
1. **The close-up stays a close-up.** The market read (VLM): chest-up crop + lower-third caption = "acceptable broadcast captioning… reads as intentional design". The guard gained a precisely-scoped crop-staging rule (hip band below the waist of a leg-cropped figure is exempt vs the pill only); the performance band (hostBody) stays fully governed.
2. **The accent yields, not the content.** Chapters whose opening frames have no free corner (ch2/ch4 host panels, ch5 statement+rail, ch6 sheet+host) skip the brand garnish entirely.
3. **One letter, one change.** drawK's letterform swap re-branded every call site (wipes, cards, watermark, monogram) without touching scene code.
4. **The rail sits behind the figure** — the dotPayoff furniture register the plan itself prescribed; the lit member reads as chapter progress.
5. **The 1-row caption class** extends to seven scene families whose content owns the 796-870 band (portfolioQuestions, exposureMap, at1Timeline, controlChecklist, caseFile, stressTest + the original three). Six-word windows — the film's own host-scene grammar.
6. **Container registers stay documented, not secret**: the exposure-map footer (30 px, 3 lines, full copy), the end-screen teaser titles (fit floor 26 px), the held-prop miniature (rig-unit text renders 34-49 px on screen).
7. **The render gate is pill-fatal with a visible audit ledger** — the edge/host-envelope audit classes at full sweep density pre-date this program (pre-existing 473 → 393 after the fixes); they are printed on every guarded render instead of failing the upload on pre-existing debts.

## Remaining (severity-ranked, for the next pass)
1. **endScreen figure grounding** (S3, low-med): the contact shadow vs the floor plane reads "hovering" at close inspection; a one-line ground tune.
2. **The audit ledger** (low): host-envelope aisle ~217, edge ~64 (mostly walk-in mid-entrance envelope grazes — documented staging), captionClearance 72, hand 22, fixed 14, cardPad 4 at the 385-frame sweep density; the independent review judged them "sub-perceptual at 30 fps".
3. **Statement companions' between-gesture register** (S3, low).
4. **Two 1-px graze reads** (low): the save chip's right end kisses the figure's left edge; the minis' wrapped text reads wide in one VLM pass.
5. **Statement-companion variety** (S2-3's residual): the presenter grammar is uniform by format design.

## Render
`node tools/render-kaggle.mjs --out wealth-resilience-1080p.mp4 --fps 30 --width 1920 --height 1080 --guard`
≈ 6 fps on this box → ~104 min for the full film (Kaggle CPU: comfortably inside a 12 h session; backpressure-fixed writer, x264 medium, CRF 19, faststart). Hugging Face upload via `--hf-repo` + `HF_TOKEN` (unchanged).

## Independent review (separate reviewer, did not write the changes)
> "44 of 48 scored lines fully RESOLVED; the film is at premium standard… the marquee statement is fully on-screen with ~100 px margins, the camera runs monotonic instead of whipsawing, captions plate correctly at both 1080p and 720p, the brand identity reads as one consistent D / The Data Desk… I would ship this render."

Its two follow-ups (the "near-empty" beats at 888.7 s / 1227.7 s) were checked and cleared: both are full content frames (host beats with headline + governance panel) — the reviewer's ink threshold misread the dark stages, not the film.
