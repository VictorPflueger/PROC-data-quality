# Gates: Data Quality Agent 3.0.0 on Vici 2.0

OWNS: **

Scope: rebuild the Data Quality Agent (VictorPflueger/PROC-data-quality) as a Vici 2.0 exhibit on ViciDesign commit bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235, keep its case, merge it and confirm it live. Run from the repository root with ViciDesign checked out at the pin next to it: node <unlazy>/scripts/gate-check.mjs --root . --cwd . history/GATES.md

- [ ] G1: vici/ is Vici 2.0's dist/, assets/ and LICENSE, unchanged, from the pinned commit, and the README and CI name that commit
  CHECK: node history/gates/vici-pin.mjs
  EXPECT: VICI PIN OK
  EVIDENCE: pending

- [ ] G2: Vici's check-page.mjs prints PAGE OK for every HTML file (no 1.x name, guide, byline, writing, AI notice, exhibits, counts, unknowns, short forms, panels, nothing moves on by itself, storage, security policy)
  CHECK: node history/gates/pages.mjs
  EXPECT: ALL PAGES OK
  EVIDENCE: pending

- [ ] G3: the How it works guide passes Vici's browser test, served over http
  CHECK: node tests/presenter.mjs guide --require-vici
  EXPECT: GUIDE BEHAVIOUR OK
  EVIDENCE: pending

- [ ] G4: every step of all six cases is a Vici 2.0 exhibit (band with SIMULATION and the stepper, claim with its figure, 2 to 4 key figures, numbered exhibits with a source and one point, Your turn bar at the decision, byline last), no record id shows, nothing moves in 30 s idle on any step, and a full run leaves only allowed storage keys
  CHECK: node history/gates/exhibit.mjs
  EXPECT: EXHIBIT OK
  EVIDENCE: pending

- [ ] G5: the page icon (favicon, band, loading screen) is the card's icon on Victor's website, check
  CHECK: node tests/page-icon.mjs
  EXPECT: The page icon matches Data Quality Agent's card on the website.
  EVIDENCE: pending

- [ ] G6: the case is unchanged: data, engine, rules, tools, figure audit and agent byte for byte as on main, and no test file removed
  CHECK: node history/gates/case-kept.mjs
  EXPECT: CASE KEPT
  EVIDENCE: pending

- [ ] G7: the prototype's own sixteen suites pass on Vici 2.0, with Vici's checks required
  CHECK: node tests/run-all.mjs --require-vici
  EXPECT: ALL SUITES PASSED
  EVIDENCE: pending

- [ ] G8: the version is 3.0.0 on the page and in README, DESIGN, DEMO_SCRIPT and TECH_NOTES
  CHECK: node history/gates/version.mjs
  EXPECT: VERSION OK
  EVIDENCE: pending

- [ ] G9: screenshots of every step at 1920 × 1080, 1280 × 720 and 375 px, light and dark, none scrolling sideways
  CHECK: node history/gates/shots.mjs
  EXPECT: SHOTS OK
  EVIDENCE: pending

- [ ] G10: the review skills from the project instructions ran and their findings are fixed (impeccable audit and critique, unslop, accessibility review, ux-heuristics, refactoring-ui, design-audit, steve-jobs-design-review, code-review), listed in the pull request
  EVIDENCE: pending

- [ ] G11: the partner review's verdict is "ready" with nothing on its fix list, written in history/partner-review.md
  EVIDENCE: pending

- [ ] G12: the pull request carries the screenshots, the gates result, skills used, "For Vici" and "For the website"
  EVIDENCE: pending

- [ ] G13: every CI check on the branch's head is green
  CHECK: node history/gates/ci.mjs
  EXPECT: CI GREEN
  EVIDENCE: pending

- [ ] G14: after the merge, the live site serves 3.0.0 from main and its live-site check passes
  CHECK: node history/gates/live.mjs
  EXPECT: LIVE 3.0.0 OK
  EVIDENCE: pending
