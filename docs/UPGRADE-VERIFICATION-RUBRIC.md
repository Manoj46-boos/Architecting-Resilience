# UPGRADE-A..G — Verification Rubric

**Baseline (BEFORE):** commit `902cc87` (the pushed state)
**Candidate (AFTER):** the `Architecting-Resilience-upgrade` working diff (UPGRADES A–G)
**Film:** 20.7 min · 1920×1080 · 30 fps · English · 77 beats
**Law:** a flaw passes when the problem no longer appears in the AFTER render; an upgrade passes when the AFTER render shows the new capability working. Every check is render-verified (pixel probe or vision read of an actual frame); no check passes on code inspection alone.

Evidence files live in `evidence-upgrade/` as `BEFORE_<ID>_<scene>` / `AFTER_<ID>_<scene>` (.png stills, .mp4 clips for motion, .csv for sweeps). Harness: `node tools/upgrade-verify/ev.mjs` (same engine build, fonts and OPTS as the QA harness and the Kaggle renderer).

## Part 2 — flaws & bugs (one pass/fail check each)

| ID | Flaw / bug (as the report states it) | Pass condition on the AFTER render |
|----|--------------------------------------|-------------------------------------|
| BUG-A | The c3-at1 / c5-ltv reaction windows project the side presenter 250–440 px past the right frame edge (host ivory 0.11 % mid-window vs 13–16 % beside it), and the 8 s group cap re-runs the window per split so the figure blinks out of frame repeatedly | Full-beat sweeps (≥250 ms stride) of at1Timeline AND ltvMath: figure pixels present in the right band (x 1600–1900) at EVERY sampled frame (no dip below 2 % of the beside-window level), and zero figure pixels clipped at x ≥ 1895 |
| FLAW-B | The rig draws ~3.59 heads tall (675 px figure, 188 px skull at rig 2.65) — a cartoon register three vision reads called "cartoonish / oversized egg head ~40 % of mass" on a finance-serious film | Standalone-harness figure measures ≥ 4.5 heads tall (target ≈ 4.7, band 4.5–5.2) at the same station heights; confirmed on 3 representative in-scene frames (host, at1Timeline, ltvMath) |
| BUG-C | Overflow class — 9 named instances plate past frame edges / card borders: AT1 caveat chip (30 px off-canvas left, watermark plated), FDIC custody chips (47 px past card 1), exposure-triage chip (19 px over cards 3/4), legitLine chips (87 px over the claim label + bracket), caseFile tab title (664 px in a 624.8 px tab), liquidityCalendar chip (x 7.5 near edge), netLiquid panel sub-line (139 px overhang plating the panel title), threeColumns cost banner (row 1 dropped — tail vanished), the compliance kicker (1317 px grazing the frame bound under camera push) | Each instance's element fully inside the frame (≥ 24 px from every canvas edge) and inside its own card/tab/panel border in the AFTER frame — pixel-probed chip/tab plate bounds, plus a vision read of the frame |
| FLAW-D | At ltvMath the presenter's pointAt aimed at a fixed rect in empty air while the actual datum (the LTV marker travelling 30 % → 42.9 %) moved under it — no character–data contact | At ≥ 3 samples across the fall, the pointing fingertip (leftmost pixel of the arm component that connects to the body) is within 80 px of the marker diamond centroid, and the fingertip Δx between samples follows the marker's Δx (same direction, ≥ 30 px agreement) |
| BUG-E | The pie frame prints the same number in two formats — legend `57 %` (Math.round) vs donut centre `56.7 %` | The AFTER pie frame prints ONE convention (one decimal) in both places — vision read of the frame |
| FLAW-F | Live labels at 24–26 px are unreadable at the 320 px feed gate: recessionGauge "live re-measure", ownerWorker "PAYCHECK"/"wages", recapSplit miniPanel endLabel/lowLabel/src, stampCard chip.label, takeaways dn.sub | Each named label renders at its floor (28 px+ for the 24→28 class, 30 px+ for 26→30, 34 px+ for 30→34): measured glyph cap-height ≥ 20 px (28-class) / 22 px (30-class) / 24 px (34-class) in the AFTER harness frame of the owning scene |
| BUG-G | phase2 keyed to the group clock — the 8 s cap re-splits the 37.6 s ltvMath beat into ~5 groups whose gt resets, so the $10 M → $7 M collateral fall REPLAYED at every split (bar regrew 46 k → 67 k px; counter climbed back to $10 M mid-sentence five times) | Full-beat sweep (≥ 500 ms stride) of ltvMath: collateral bar top is monotonically non-decreasing after the entrance settle (no regrowth > 2 px); motion clip shows the fall happen once (entrance fades may re-fire, data may not) |

## Part 3 — upgrades (one pass/fail check each)

| ID | Upgrade (as the report states it) | Pass condition on the AFTER render |
|----|-----------------------------------|-------------------------------------|
| U-A | Reaction re-staged as a lean-in on the presenter: pivot ON THE HOST'S CHEST (1612/1651, 500), side-host amps halved (0.55 / 0.50 ×) | Same check as BUG-A, both scenes (at1Timeline, ltvMath) |
| U-B | Re-proportioned at the SAME total height (~240 local units, guard bands intact): legs 96→104, torso 84→76, HEAD_SHRINK 0.78→0.56 → ~4.7-head presenter register | Same check as FLAW-B (harness + 3 scenes) |
| U-C | Author-side overflow law: qChip `maxW` shrink-to-fit (floor 26), kicker fit law (508..1760 run, floor 26), wrapped rows all drawn, tab shrink-to-fit (floor 28) + the 9 repositionings | Same check as BUG-C's 9 instances, plus: a chip given a `maxW` renders inside its maxW box (AT1 caveat frame shows the fitted box inside the canvas + clear of the watermark lockup) |
| U-D | The aim rect TRACKS THE MARKER DIAMOND — arm, head yaw and contact shadow chase the datum frame by frame | Same check as FLAW-D |
| U-E | One convention: one decimal everywhere | Same check as BUG-E |
| U-F | Feed-gate floors: 26→30, 24→28, 30→34 across the named sites | Same check as FLAW-F |
| U-G | Narrative data keys to the RUN clock (sceneT — once per sceneKey run); entrance decor keeps the group clock (bars re-fade AT their current height) | Same check as BUG-G, plus: the clip shows the bars re-fade at splits without regrowth |

## Process (per item)

1. Render the BEFORE frame/clip from the baseline (`git stash` → rebuild → render → `git stash pop`).
2. Render the AFTER frame/clip from the patched tree, same scene and timestamp.
3. Compare the pair against its check. Iterate on failure; anything still failing is reported as unresolved, not pushed as fixed.
4. Scene-wide changes (U-B) show before/after on 3 representative scenes.
5. A separate reviewer that did not write the changes scores every pair as a market panel would.

## Non-goals (scope law)

Nothing outside UPGRADE-A..G is changed. The five U-F scene families (recessionGauge, ownerWorker, recapSplit, stampCard, takeaways) are engine scene types not scheduled by this film's 77-beat timeline — their evidence comes from direct harness renders of the scenes themselves (the capability must still show in a render).
