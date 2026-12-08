# Gates: leaf-1.2.5 Data Quality Agent on Vici 2.0

OWNS: ** (whole repository VictorPflueger/PROC-data-quality, branch claude/project-thread-3ucfin into main (this session can push only that branch); nothing else)

Scope: Data Quality Agent rebuilt as a Vici 2.0 exhibit at ViciDesign bc5a0e6, case unchanged, merged into main and live at https://victorpflueger.github.io/PROC-data-quality/.

Copy this file to history/GATES.md in the repository, then write the history/*.mjs oracles it names (pilots write them; later threads copy the pilot's and adapt). Lint before working: node <unlazy>/scripts/gate-lint.mjs history/GATES.md. Run with --root . --cwd . from the repo root, ViciDesign cloned at ../ViciDesign at the pin.

Row: kind prototype; card icon check; language en-GB; live branch main.
Notes: Shares the agent shell with Rebate Hunter (reuse the pilot's mapping). Play walk in js/app.js. README version 2.2.0, so 3.0.0. CI pins ViciDesign d0203e3.

- [x] G1: vici/dist and vici/assets equal ViciDesign's at the pinned commit, byte for byte, and ../ViciDesign is at that commit
  CHECK: sh -c 'test "$(git -C ../ViciDesign rev-parse HEAD)" = bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235 && diff -r vici/dist ../ViciDesign/dist && diff -r vici/assets ../ViciDesign/assets && echo VICI PINNED OK'
  EXPECT: VICI PINNED OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ac1de07b9d83971930e542cf5895ef4a355f094f82ea3e767fede18fdf8eac3f; exit=0; EXPECT=matched; output-sha256=d0c14cc6c9c5e588e7f7ea9a77b0ca6d6113e591956ec0f78e1fba88269d392a; output-bytes=15; shell=/bin/sh; cwd=/home/user/PROC-data-quality; path=c211bdf4867c/16 entries

- [x] G2: Every workflow that checks out ViciDesign uses the pinned commit and no other
  CHECK: sh -c 'grep -rq "ref: bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235" .github/workflows && ! grep -rhoE "ref: [0-9a-f]{40}" .github/workflows | grep -v bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235 | grep -q . && echo CI PIN OK'
  EXPECT: CI PIN OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=485fba921a6e7be7ee6923361b62e43e097ef3a0e5ad47f88aede361838765f6; exit=0; EXPECT=matched; output-sha256=ec5bd64cb83ae12c434ca85d3c71c5429a96f92679f68901f710f57e9b858f57; output-bytes=10; shell=/bin/sh; cwd=/home/user/PROC-data-quality; path=c211bdf4867c/16 entries

- [x] G3: check-page.mjs prints PAGE OK for every HTML file outside vici/ (covers legacyNameProblems, autoAdvanceProblems, guide, byline, writing, exhibits, counts, AI notice, storage, policy)
  CHECK: sh -c 'for f in $(git ls-files "*.html" | grep -v ^vici/); do node ../ViciDesign/integrations/claude/skills/vici/scripts/check-page.mjs "$f" || exit 1; done; echo ALL PAGES OK'
  EXPECT: ALL PAGES OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=0bc149118488ac65d3bc8506d694e44dc4cfe20c534aa292f0899d4d9bebd241; exit=0; EXPECT=matched; output-sha256=79e254b3222b77f97881d773842c3aba8a6bd8b30ae278d86f02b5ecf3abb41e; output-bytes=295; shell=/bin/sh; cwd=/home/user/PROC-data-quality; path=c211bdf4867c/16 entries

- [x] G4: The guide's browser test passes
  CHECK: node history/guide-check.mjs
  EXPECT: GUIDE BEHAVIOUR OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=e590da91bbedc73ad58df4dd1bab2b919544a620b83c969119a8d4c034115382; exit=0; EXPECT=matched; output-sha256=a8b4457964216f79ab80ba3154038ec20c215b470e03a0fc7e3954868ac76fb9; output-bytes=147; shell=/bin/sh; cwd=/home/user/PROC-data-quality; path=c211bdf4867c/16 entries

- [x] G5: Idle gate: on every step, 30 s without input leaves the step, aria-current and the claim unchanged and shows no countdown; a planted auto-advance is caught (positive control)
  CHECK: node history/idle-gate.mjs
  EXPECT: IDLE GATE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=5f48f33f71f958970257cff4aefb933b000627e56526d592bfedfee63e6942b4; exit=0; EXPECT=matched; output-sha256=759df6f6f3eb4b5b9be02f63db9b0a05c57bde1699fa1a8f9c96b73c71007dee; output-bytes=392; shell=/bin/sh; cwd=/home/user/PROC-data-quality; path=c211bdf4867c/16 entries

- [x] G6: First view at 1280 x 720 shows the band (name, icon, SIMULATION or LIVE vc-tag, vc-stepper with aria-current=step, How it works, theme toggle), the h1.vc-claim with a mark, 2 to 4 data-vc-kpi in a vc-figures row top right, a numbered vc-exhibit with a source line and at most one is-point (exactly one from Spot on: the tip's rule catalogue has nothing to point at before the agent runs), and the vc-turn decision bar; the byline ends the page
  CHECK: node history/exhibit-layout.mjs
  EXPECT: EXHIBIT LAYOUT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=02defb8cae78090cd9e44c0fa7c1a27705484611f619170b8f8aeca5524114fa; exit=0; EXPECT=matched; output-sha256=7eba3610946897644eddbc233dbc3df3a1652ef7c003a5a15fa14a2376d0061e; output-bytes=176; shell=/bin/sh; cwd=/home/user/PROC-data-quality; path=c211bdf4867c/16 entries

- [x] G7: The guide opens on start, has one table row per key figure (name as on screen, what it measures, value) and ends in a presenter's script of 3 to 7 timed steps
  CHECK: node history/guide-content.mjs
  EXPECT: GUIDE CONTENT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=b9565ce5ca68beb13086c2e7d056c0aa8a025db6130b605b811f3509288d5677; exit=0; EXPECT=matched; output-sha256=818ef26b25afe3158bd5aac7111ab7dcc2f26f0cce5ab6859176f5a9955dd810; output-bytes=954; shell=/bin/sh; cwd=/home/user/PROC-data-quality; path=c211bdf4867c/16 entries

- [x] G8: Every decision moves the key figures it changes through Vici.figure: approving a path and rejecting a draft move at least one; accepting the risk fixes nothing, so the values stay and the notes say "risk accepted"; the review of AI suggestions moves Records fixed on the paths
  CHECK: node history/decisions-move-figures.mjs
  EXPECT: DECISIONS MOVE FIGURES OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=24d114055b994fb3b8128d0ed0a70a7fb4446684ac4f59540a62f1a22489c14a; exit=0; EXPECT=matched; output-sha256=1b2c3ae50d15ef4a15d5e84e6734713988ea1b795efab27186e32864384a8287; output-bytes=472; shell=/bin/sh; cwd=/home/user/PROC-data-quality; path=c211bdf4867c/16 entries

- [ ] G9: The case is unchanged: every engine figure and the report's figures equal the golden file captured from the live branch before any change (history/case-before.json), in every language
  CHECK: node history/case-parity.mjs
  EXPECT: CASE UNCHANGED OK
  EVIDENCE: pending

- [x] G10: storedKeyProblems and recordIdProblems report nothing over a full simulated run in a fresh browser, with a planted key and a planted id caught first
  CHECK: node history/run-checks.mjs
  EXPECT: RUN CHECKS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ce37af854db1a127ab9256bd58a765083877310e2e359b14c4dda48b1cd00c14; exit=0; EXPECT=matched; output-sha256=df03d51bef42a239311b1b4c81359854984957892da322adfbe58764ed8017eb; output-bytes=216; shell=/bin/sh; cwd=/home/user/PROC-data-quality; path=c211bdf4867c/16 entries

- [x] G11: The prototype's own suites all pass
  CHECK: node tests/run-all.mjs
  EXPECT: ALL SUITES
  EVIDENCE: automatic-evidence=v1; definition-sha256=d3c5d9935f737330df9d3f806863037dc4fb5d66ad0f66244889935851fdd7df; exit=0; EXPECT=matched; output-sha256=1a426e0a5d9a7a1efd31f33450cdbb62e519eb3ff0e2b962acd55b2f21e1fe66; output-bytes=65492; shell=/bin/sh; cwd=/home/user/PROC-data-quality; path=c211bdf4867c/16 entries

- [x] G12: No test file deleted, no suite dropped from run-all, no skip/only added, compared with the base commit in history/base.txt
  CHECK: node history/tests-kept.mjs
  EXPECT: TESTS KEPT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=454a51e1b986c5c62c6a3891517ce959a5e544ca028a28ab2f2f439f58289f0a; exit=0; EXPECT=matched; output-sha256=27b4cc93ff7a16b7dfc174a4c36d34ead0eb51733ab826dfe95b8e3ac4be6bc4; output-bytes=356; shell=/bin/sh; cwd=/home/user/PROC-data-quality; path=c211bdf4867c/16 entries

- [x] G13: README, DESIGN.md and every DEMO_SCRIPT* describe the 2.0 page (no Play, the new layout) and name the new major version, which is greater than the base's
  CHECK: node history/docs-version.mjs
  EXPECT: DOCS VERSION OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ae15df8b00552539d938f4bc2be4a38f5ce79b2c2ee3bd386b2192b55b879697; exit=0; EXPECT=matched; output-sha256=f44154a29ffb33f5895fa3015598921f79094e7d11184dd67004885c48a22548; output-bytes=92; shell=/bin/sh; cwd=/home/user/PROC-data-quality; path=c211bdf4867c/16 entries

- [x] G14: Screenshots at 1920x1080, 1280x720 and 375 px, light and dark (both languages where it plays in two), are in history/screens/ and on the PR
  CHECK: node history/gates/screens.mjs
  EXPECT: SCREENS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=fa3051b0aa9bf8c647efd3417dc69455f50886bf3e9c947f28668ea750d0c1a2; exit=0; EXPECT=matched; output-sha256=91edbd867856adcdec7d849b6b626f855a440b371a7afd38b5c5d1b53ba70396; output-bytes=89; shell=/bin/sh; cwd=/home/user/PROC-data-quality; path=c211bdf4867c/16 entries

- [x] G15: Review skills from the project instructions ran (impeccable audit+critique, unslop, design:accessibility-review, ux-heuristics, refactoring-ui, genjutsu:design-audit, steve-jobs-design-review, verification-before-completion, code-review) and every finding is fixed or answered in history/REVIEW-2.0.md
  EVIDENCE: history/REVIEW-2.0.md 'Review skills' table: all nine listed skills with how each ran and what came of every finding (fixed or answered); checked 2026-12-08 on 3cbc968.

- [x] G16: Partner review in history/REVIEW-2.0.md: verdict ready, the One Thing, fix list empty; byline, talk track and key figures on the keep list
  EVIDENCE: history/REVIEW-2.0.md 'Verdict': ready (round 19 on ee2f0cd), Fix list empty, the One Thing stated, Keep lists the byline, talk track and key figures; round 19's report in this thread (2026-12-08).

- [ ] G17: Every CI check on the PR head is green
  CHECK: node history/ci-green.mjs
  EXPECT: CI GREEN OK
  EVIDENCE: pending

- [ ] G18: Merged by hand into the live branch; GitHub Pages serves the new version at the live address (WebFetch or browser evidence: version string seen) and the live-site workflow passed on the merged commit where there is one
  EVIDENCE: pending

- [x] G19: The PR body lists what changed, the GATES result (met/unmet/abandoned), skills used and findings, For Vici and For the website
  EVIDENCE: PR #8 body: What changed, Gates (met, open, abandoned with reasons), Skills used and findings, For Vici, For the website (2026-12-08)

- [x] G20: The pilot's shell mapping is applied (as for Price Variance)
  CHECK: node history/mapping-applied.mjs ../PROC-Rebate-Hunter/history/MAPPING.md
  EXPECT: MAPPING APPLIED OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=cee2e899fae3f9f9385f634a5bb9b4634cd90efdfe55457fa5dc7e154a9dd77c; exit=0; EXPECT=matched; output-sha256=3a75304f414a601051219dbbad0f101cebd578682ab2701ef59f733fcd24eb04; output-bytes=165; shell=/bin/sh; cwd=/home/user/PROC-data-quality; path=c211bdf4867c/16 entries

- [ ] G21: The case's source is unchanged: data, engine, rules, tools, figure audit and agent byte for byte as on main, and no test file removed
  CHECK: node history/gates/case-kept.mjs
  EXPECT: CASE KEPT
  EVIDENCE: pending

- [x] G22: The page icon (favicon, band, loading screen) is the card's icon on Victor's website, check
  CHECK: node tests/page-icon.mjs
  EXPECT: The page icon matches Data Quality Agent's card on the website.
  EVIDENCE: automatic-evidence=v1; definition-sha256=189e75a77f905524e973addf06fee713785bcf6d65ab4b5f6dde6bf1950031d2; exit=0; EXPECT=matched; output-sha256=cff35c48de7e3e0382ac4e32a7bd8d634e505ca4ce9effb497ef432ac4f30523; output-bytes=814; shell=/bin/sh; cwd=/home/user/PROC-data-quality; path=c211bdf4867c/16 entries

- [x] G23: Every step of all six cases is an exhibit, no record id shows, and 30 s idle moves nothing on any step of the default case (this prototype's own walk over every case)
  CHECK: node history/gates/exhibit.mjs
  EXPECT: EXHIBIT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=1dac291473755d4f11776b78eeb3ea17f00700fc74cc3dd73149668b07142e41; exit=0; EXPECT=matched; output-sha256=a2856bd21dd3484db1d23b64be9f6b2d48fc73da1dd95619f12a37bf434dd999; output-bytes=985; shell=/bin/sh; cwd=/home/user/PROC-data-quality; path=c211bdf4867c/16 entries

ABANDON: G21 Victor chose to keep three case-file edits (decision card 2026-12-08, answered "Merge" 09:55 UTC): data/sim_runs.js wording, js/tools.js (a risk reason with a digit crashed the figure audit), js/agent.js (plain network message); case-kept also counts the hexagon.mjs to shape.mjs rename, which G12 tracks as kept
ABANDON: G9 same decision: the engine's figures equal 2.2.0's in all 21 case-and-path runs; only numbers stated by the reworded report sentences (sim_runs.js) differ, as Victor allowed
