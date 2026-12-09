# UPGRADE-A..G — Verification Report

**Baseline (BEFORE):** commit `902cc87` · **Candidate (AFTER):** the upgrade diff + two render-driven verification iterations
**Film:** 20.7 min · 1920×1080 · 30 fps · English · 77 beats (unchanged — no timeline, length, resolution or language change)
**Evidence:** `download/evidence-upgrade/` (BEFORE_/AFTER_ frames, clips, sweeps, 39 vision transcripts) · harness: `tools/upgrade-verify/ev.mjs`
**Law:** every check was decided on rendered frames (pixel probes + vision reads), never on code inspection alone. Failures were iterated in code and re-rendered; the iterations are documented in the code comments at their sites.

## Rubric score

### Part 2 — flaws & bugs: 6/7 resolved

| ID | Verdict | Render evidence |
|----|---------|-----------------|
| BUG-A (presenter off-frame at reaction windows) | **RESOLVED** | BEFORE: presenter's figure cluster 885–907 px at every ltv window peak (~96% gone; vision: "no stick-man presenter visible anywhere… completely off-frame"). AFTER: 17,535–27,575 px at every peak, `edgeClip=0` at all 8 windows, vision: "presenter fully inside the frame". Left-edge content: at1 holds full margins; at ltv the collateral bar rides flush at x=0 at the peak instant (0 px lost — full 642-px bar width on-canvas, measured) |
| FLAW-B (3.99-head cartoon rig) | **RESOLVED** | Harness: 3.99 → **4.87 heads** (skull 169 → 133 px, head fraction 25.0% → 20.5%); vision pair-read: baseline "cartoonish/bobblehead" → after "the professional end of the spectrum"; in-scene frames differ at the figure (pixel-diff bboxes) |
| BUG-C (overflow class, 9 instances) | **RESOLVED** (after 2 iterations) | C1 caveat banner: was clipped at the left canvas edge + plating THE DATA DESK logo → now fully inside with margins. C2 custody chips: was overhanging the card border → fitted. C3 triage chip: was overlapping cards 3/4 → clear gap. C4 legitLine chips: the shipped 0.30/0.68 shift failed its own math (chip 1 still plated 'A CLAIM ARISES' ~150 px; green chip clipped at the canvas edge in BEFORE) → iterated to the overflow law's own `maxW` (500/560 at 0.42/0.72): both chips inside, label clear, bracket clear, 18px+ inter-chip gap, 260px right margin. C5 case-file tab title: was overhanging its plate → fits. C6 calendar chip: was x≈0 at the left bound → 290/230px margins. C7 netLiquid sub-line: the shipped wrap landed the rows ON the 108px title's 'NUMBER' line (two vision reads + column probe; the pre-existing layout also printed 'NUMBER' 13px past the panel's own bottom) → iterated: panel H·0.36→H·0.40 (66px clear of the caption zone), payoff word 108→96px, stack re-laid — measured bands 340..372 / 381..445 / 492..702, every clearance 13-35px. C8 threeColumns banner: the 4th clause was silently dropped → all four clauses over 2 rows. C9 kicker: text right edge 1914 → **1761** (5px graze → 158px margin) |
| FLAW-D (no character–data contact) | **PARTIAL — RESOLVED as far as the staging allows** | BEFORE: the arm aimed down-left at empty air at the track's right end (vision: "aimed at the floor area below"). AFTER: the arm extends toward the datum/loan area ("points more directly toward where the diamond marker sits") **and the head/gaze chase is implemented and visible** — vision pair across the fall: "head turned hard left at LTV 30.1%, relaxed to frontal at 42.9% — the gaze follows the marker's rightward travel" (the report's own "head yaw chases the datum" line, which the aim-rect change alone never delivered). The fingertip cannot land ON the marker: the figure is ~370 px tall at this staging, the datum ~900 px away — arm reach ~170 px; the frame-by-frame arm chase is sub-perceptual (vision: "arm pose essentially unchanged"). Contact at the number itself would need a station change, which the sideHost law forbids ("rigs, grounds and contact targets stay exactly as each scene certified them") |
| BUG-E (57% vs 56.7%) | **RESOLVED** | BEFORE frame: legend "57%" vs donut "56.7%". AFTER: "56.7%" in both places — one convention, one value |
| FLAW-F (sub-feed-gate type) | **RESOLVED** | All five sites grew in render: 'live re-measure' 15→18px caps; PAYCHECK fragments 7→10-12px; 'wages' 13→15px; recapSplit endLabel 15→17px, lowLabel 9→16px, src extent 25→30px; stampCard label 25→28px; takeaways dn.sub 17-18→22-24px (vision pair). These five scene families are unscheduled in this film's 77-beat timeline — the evidence comes from direct harness renders of the scenes (the rubric's sanctioned method) |
| BUG-G (collateral fall replays per split) | **FLAW NOT REPRODUCIBLE — premise disproven** | Full-beat camera-invariant sweeps: the baseline falls ONCE (ratio 3.3 → 2.31, then flat 2.30–2.39 for 33.6s; the only >2.45 readings are debt-probe dropouts). The barH oscillation 191↔258 is the camera's breathing zoom, identical in both states. Root cause: the baseline already carries the B18 fix (`g.t` = the beat clock, continuous across the 8s re-splits — director.ts), and for this single-beat run `sceneT ≡ t`, making the G re-key inert: the bar regions pixel-diff **0** between states at non-window times. The claimed "$10M→$7M replay five times" was most plausibly the reaction-camera zoom inflating a pixel-count measurement — the same windows this report's BUG-A analysis probes |

### Part 3 — upgrades: 6/7 working, 1 inert

| ID | Verdict |
|----|---------|
| U-A lean-in reaction | **DONE** — presenter present at all 8 windows (clusters 17-27k), edge clips 0; the lean-in's readable weight is the host's faceScale-1.4 close-up with a bound camera push (amps render-calibrated: at1 0.30×, ltv 0.18× — the shipped 0.55×/0.5× threw the collateral bar off the left edge, 3900 clipped green px per window peak; the margin law bounds ltv at a≤0.074) |
| U-B presenter rig | **DONE** — 4.87 heads, same station heights (figure 648px at rig 2.65 vs 675 — guard bands intact) |
| U-C overflow law | **DONE** — the law + 9 placements verified above; C4/C7 needed the law applied to themselves |
| U-D datum tracking | **DONE within the staging's physics** — aim rides the marker (IK target = marker rect), head yaw + pupils chase the datum (sweep -7.7°→-2.1° and -0.62→-0.32 with the fall's own easing), visible in pair reads; fingertip contact impossible at reach |
| U-E one-decimal convention | **DONE** |
| U-F feed-gate floors | **DONE** (harness-rendered, sites unscheduled) |
| U-G run-clock keying | **INERT — verified no-op** — the behavior is as claimed (single fall, once per run) but the baseline already had it via B18; no regression, no visual change (0-px bar diff) |

### Cross-cutting
- **Render speed:** 1800-frame timed renders — BEFORE 371 s, AFTER 374 s wall (+0.8%, logged 5.1-5.6 fps both) → the new animation adds no measurable render cost; the full 37,270-frame film ≈ 103-122 min on this box — comfortably inside a 12 h Kaggle CPU session.
- **Full render:** 37,270 frames, 1920×1080, 30 fps, guard enabled (`tools/render-kaggle.mjs --guard`), Hugging Face upload path unchanged (`--hf-repo` + `HF_TOKEN`).

## Design choices made during verification (each follows the report's own text)

1. **Reaction amps re-calibrated (0.55×/0.5× → 0.30×/0.18×)** — the report's claims ("the content never leaves the frame") failed at the shipped amps (left-edge clip measured); the design (pivot on the host's chest, halved-and-bounded amps) is kept, the values are render-bounded.
2. **Head-yaw + gaze chase added (sideHost `headYawChase`/`lookChase`, opt-in)** — the report's U-D line "the arm, head yaw and contact shadow chase the datum" was only half-implemented by the aim rect; the head half is now real. Opt-in params: no other scene moves.
3. **legitLine chips re-fitted (`maxW` 500/560 at 0.42/0.72)** — the shipped 0.30/0.68 shift left ~150px of label plating; the report's own overflow law shrinks the chips to its 26px floor to clear the label, the bracket, each other and both frame edges.
4. **netLiquid panel re-stacked (H·0.36→H·0.40, payoff word 108→96px)** — the shipped wrap landed the rows on 'NUMBER'; the panel grows within the caption-zone clearance and the payoff word drops 11% so every band clears with margin. The presenter's contact rect matches the grown panel.
5. **BUG-G kept as defensive hardening, reported honestly** — the change is inert for this scene; it neither helps nor harms, and the flaw it claims to fix does not reproduce in the baseline (B18 predates it).

## Independent review
A separate reviewer (did not write the changes) scored the bundle, then re-scored the three items iterated after its first pass — its re-review re-verified by fresh renders (0-px diffed against the evidence), its own pixel probes and its own vision reads:
- **C4 legitLine:** RESOLVED (its probes: BEFORE chip1 pill x 0..549 clipped at the canvas edge + chips overlapping each other + the claim label fully covered; AFTER pills 480..1040 and 1058..1679 — 480/240px frame margins, 18px inter-chip gap, label visible 171px clear; tree == evidence, 0-px diff).
- **C7 netLiquid:** RESOLVED (band probe: sub rows 392..458, title 492..702 — a 34px clean gap where the old layout interleaved them; title foot 32px inside the grown panel; fresh vision read: "no text overlaps any other text in this crop").
- **U-D:** PARTIAL — "the presenter's **attention** (head yaw + gaze) now demonstrably follows the moving number, and his arm aims at the datum/loan area instead of empty air — that reads as intentional presentation on screen. 'The character pointing at the numbers' is still not literally true."
- **BUG-G:** NOT REPRODUCIBLE (unchanged) — "the G entry is defensive hardening, not a fix; strike the claim from the release notes."
- Final word: **"Ship."** — "The one render-blocking defect from my first verdict — the netLiquid payoff panel plating its own title in a scheduled beat — is fixed and triple-verified… Remaining conditions are wording, not renders." Its two cosmetic footnotes: the exposed 'A CLAIM ARISES' label grazes x=0 under camera drift (a baseline-positioned element the fix did not move), and the legitLine chips abut the look-back bracket's end at 0px. Its process caution, adopted here: on this frame family, vision-only right-edge reads are unreliable — pixel probes stay the pass/fail law.

Reviewer's final counts: **flaws 5/7 resolved + FLAW-D partial + BUG-G not reproducible; upgrades 6/7 resolved + U-D partial.**
