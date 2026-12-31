# Visual rubric — one pass/fail check per flaw, bug and upgrade

Every check is judged on RENDERED output (frames or clips), never on code or
comments. Evidence lives beside this file (BEFORE_/AFTER_ pairs, sweep logs,
metric JSONs). Roles: AD art director · SB storyboard · LA layout · MO 3D
modeler · EN environment · LD look dev · RG rigging · AN animator · MG motion ·
DV data-viz · FX · LI lighting · RN rendering · CC colour · VE editor · QC
supervisor · TD pipeline.

## Layout flaws (Part 2, L-ids)

| ID | Role | Pass/fail check (rendered) | Status | Evidence |
|---|---|---|---|---|
| L1 | LA | Off-centre statement headlines are fully inside the frame at the dolly's end state (sample every variant-C statement at its push end) | PASS | AFTER_L1 vs BEFORE_L1 |
| L2 | LA | In the ten-year look-back, the claim label, the statute label, the YR ticks and the intent sentence occupy four non-overlapping bands at every sentence | PASS | L2v3 frames + guard probe 710s clean |
| L3 | LA | Gated-exit dial rows have ≥36px pitch (no interleave); the NAV readout clears the 100% tick; the tank caption clears the 0% tick | PASS | AFTER_L3 vs BEFORE_L3 |
| L4 | DV/MG | Chart title and top axis label do not touch; axis type ≤ the title's register; the host parks right of the plot's last point; peak/low/now chips never overlap | PASS | AFTER_L4 + chip frames at 4 fracs |
| L5 | LA | Every protection-ladder note is inside its step box at the camera's worst state | PASS | AFTER_L5 |
| L6 | LA | Cash-like card titles fit their cards' inner width | PASS | AFTER_L6 |
| L7 | LA | Counsel letter notes fit their papers | PASS | AFTER_L7 |
| L8 | LA | The GOVERNANCE brace clears the chips' bottom border in every host beat | PASS | AFTER_L8 (13 beats share the draw) |
| L9 | LA | Checklist card heads fit their cards; no hand over a head | PASS | AFTER_L9 |
| L10 | DV/AN | On the donut scene, the wedge face carries no figure ink: the touch pads the pulled boundary and the contact halo sits outside the disc | PASS | AFTER_L10 |
| L11 | AN/LA | The statement host's head and palm never overlap a headline glyph at the strike's worst scale | PASS | AFTER_L11 (2nd iteration) |
| L12 | LA | The mismatch question wraps inside panel B's left column, clear of the verdict paper, rows ending inside the panel's bottom padding | PASS | guard probe 210s clean |
| L13 | LA | The productLayers note is legible (≥4.5:1 on its plate) | PASS | AFTER_L13 |
| L14 | LA | Calendar legend chips never share coordinates with the paper; the paper's body fits its width | PASS | AFTER_L14 |
| L15 | LA | Portfolio question notes fit their chips; the FOUR LAYERS caption fits its plate | PASS | AFTER_L15 / L15b |
| L16 | DV | Stress-test hub sub-lines ≥4.5:1 on the hub's cream | PASS | AFTER_L16 |
| L17 | LA | The FINMA verdict and returned rows sit inside the neutral-jurisdiction column | PASS | AFTER_L17 (nth 2) |
| L18 | LA | The case-file stamp's plate is inside the folder at the strike's overshoot | PASS | AFTER_L18 |
| L19 | AN/LA | The exposure-map presenter's arm stays right of the minis column | PASS | AFTER_L19 |
| L20 | DV | The LTV marker rides above the rail pointing at 40%; the dashed limit line stops above the tick row; the limit label clears the marker | PASS | AFTER_L20 (2nd iteration) |
| L21 | LA/MG | The chapter rail and the variant-B kicker rail never enter the watermark band during the push | PASS | AFTER_L21 |

## Bugs (Part 2 + found during the fix round)

| ID | Role | Pass/fail check | Status | Evidence |
|---|---|---|---|---|
| P-1 | TD | `render-kaggle.mjs --with-voice` completes its voice fetch without a ReferenceError | PASS | kaggle-test.log (fetch ran; 101/101 cached) |
| P-2 | TD | The voice gate counts voiceable lines only; an empty-vo beat does not block the render | PASS | kaggle-test.log (gate passed) |
| P-3 | TD | The HF upload path calls huggingface_hub's create_repo/upload_file with the token from the environment only | PASS (dry-run only — no token in this environment) | `--hf-dry-run` output path in render-kaggle.mjs; UNTESTED end-to-end |
| P-4 / M-2 | MO/TD | `scripts/loops3d/render_loops.py` exists and renders + publishes a loop (smoke: 1 loop at 8 samples) | PASS (smoke) / UNTESTED (full 6-loop render) | /tmp render smoke |
| P-6 | TD/QC | frame-dump's word estimate matches the renderer's (same manifest module); timestamps comparable | PASS | timeline print 22.5 min on both paths |
| QC-2 | QC | The defect-class texts register with the guard (spot list: cash titles, counsel notes, checklist heads, mismatch question, look-back intent) | PASS | sweep log lists them (they are now policed) |
| QC-3 | QC/RN | An `overflow` violation blocks a render (fatal class) | PASS | render-kaggle.mjs FATAL_KIND |
| QC-4 | QC | The 2.5s retention law no longer counts spoken words as visual events | PASS | director.ts retentionGaps |
| SWEEP-MKDIR | TD | `frame-dump --sweep` writes its violations report into a missing out-dir without crashing | PASS | tool fix |
| QC-EDGE | QC | No guard violations at a 2.5s sweep stride on the full timeline | PASS | guard-sweep-FINAL.log: 0 violations (incl. desk-rule bleed rule, exposureTriage stance, camX floor) |

## The three user-reported issues

| ID | Role | Pass/fail check | Status | Evidence |
|---|---|---|---|---|
| U-ST1 (stickman on text) | AN/LA | No figure band plates a headline, chart or label at the sampled extremes (donut, journey park, statement host, exposure map, checklist) | PASS | L4/L10/L11/L19/L9 pairs |
| U-RF1 (repetitive frames) | VE/AN/SB | Composition-repeat share (caption-masked hash, chroma-aware, Δt=1s) drops ≥ 10 points from the 72% baseline | **FAIL — PARTIAL** | uniqueness BEFORE/AFTER JSON: 72.0% → 72.5% (the mechanism — sentence-keyed waves — shipped for legitLine, c3-swiss, caseFile; camera motion raised for statements; the full fix needs the Upgrade-5 storyboard pass on all 34 scene keys) |
| U-TF1 (text on text / out of boxes) | LA/QC | Zero `overflow`/`text` guard violations at 2.5s stride; every defect-class string fits its container | PASS | guard-sweep-FINAL.log: 0 violations |

## Upgrades (Part 3)

| ID | Role | Pass/fail check | Status | Evidence |
|---|---|---|---|---|
| U-1 (3D signature character) | MO/RG/AN/LI | A rigged, IK-driven 3D Architect renders a 4s performance (walk, plant, anticipate, point-with-overshoot, contact pop) with a 3-point rig, DOF and a camera push | PASS (prototype) / UNTESTED (full-film integration; CPU render cost measured at ~13.5 s/frame @960×540 — Kaggle CPU cannot carry a full-3D film; route: per-beat character passes or Kaggle GPU) | architect-3d-prototype.mp4 |
| U-2 (data interaction) | AN/DV | The hand's IK target is the datum; the bar pops on the contact frame; contact ring visible | PASS | prototype + dense strip |
| U-3 (lighting/camera/depth) | LI/LA/RN | Key/fill/rim + reflective floor + AgX + f/2.8 rack + push render in the prototype | PASS (prototype) | prototype |
| U-4 (style system) | LA/QC | fitText law applied to the defect classes; overflow fatal; camera clamp (camX floor) | PASS (partial: the shared fitLabel wrapper is specified, not wired to every card) | code + sweep |
| U-5 (retention pacing) | VE/SB/AN | Sentence-keyed content waves on the three longest holds; statement drift ×3.5; reframe at 6.5s; the 2.5s law honest | PARTIAL (see U-RF1) | uniqueness JSONs |
| U-6 (pipeline) | TD | Voice-timed timeline export (measured Edge TTS durations) → Blender → ffmpeg → HF | PASS (measured timeline 101/101 lines; render tested 20s; HF dry-run) | kaggle-test.log, export-timeline.mjs |

## Scoring

A role scores 10/10 only when every check tagged to it PASSES on rendered
output. UNTESTED never counts as a pass. FAIL → fix → re-render → re-check.
