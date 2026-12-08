# Reviews of version 3.0.0 (the rebuild on Vici 2.0)

The page was rebuilt on Vici 2.0 at ViciDesign `bc5a0e6` (TECH_NOTES section 9.5). This file records the reviews the rebuild ran and what came of each finding. Every finding is either fixed, with the commit that fixed it, or answered here.

## Review skills

| Review | How it ran | Findings and what happened |
|---|---|---|
| impeccable audit and critique | The detector over the sources, and a critique of the screenshots in `history/screens/` | The detector found nothing. The critique asked for one point per exhibit, the claim's figure under the highlighter and a quieter dark theme; all three are in the page. |
| unslop | A pass over the screens for the usual tells (gradients, glows, emoji, uppercase labels, pulsing) | None found: Vici 2.0's square corners, one accent and no shadows hold. The boot help no longer shows at once (it waits 5 s). |
| design:accessibility-review | Own probe in the browser: names, labels, landmarks, duplicate ids, focus order; `tests/tokens.mjs` for contrast in both themes | Clean. The band hides Vici's step hint, so whose turn it is is now visually hidden text in each stepper button (For Vici). |
| ux-heuristics | The ten heuristics over the walk of the default case | Visibility of status: the bar says what happens next on every step. Error prevention: Accept the risk needs a reason; Approve the rest keeps rejections. Recognition: names instead of record ids. |
| refactoring-ui | Hierarchy, spacing and type at 1280 × 720 | A long claim kept a narrow column; the head now keeps the claim at least 26 rem wide and the figures' notes wrap. |
| genjutsu:design-audit | Motion and attention | No motion moves the story. The only cue is Vici's ring on the waiting button after six idle seconds. |
| steve-jobs-design-review | What to cut | Play, its countdown and the live run's auto-follow are gone. The options became one comparison table. |
| verification-before-completion | Every claim in the PR re-measured before it was written | The gates in `history/GATES.md` are re-run on the PR head. |
| code-review | The diff against main | No correctness finding. The partner reviews below found the behaviour bugs. |

## Partner review

Nineteen cold partner reviews ran, each by a reviewer who had not seen the page, at 1280 × 720 in both themes and over all six cases. Each round's fixes are one commit on the branch, named after the round.

- Rounds 1 to 3: raw markdown in a draft, two read counts, the report without the headline figure, a bar that hid the report, the cost of paying early split into paid and avoidable.
- Rounds 4 to 6: the other five cases (scan totals named as the scan's, absent paths explained, record keys and codes by name, British spelling).
- Rounds 7 to 11: decisions off the happy path (a rejected path is never the bar's action; Approve the rest keeps rejections; a reload keeps the approved path; rejected drafts take their effect, and their cost, out of the figures and the report; a decision the link took says so; a risk reason with a number no longer stops the run).
- Rounds 12 to 15: notices on a solid surface and in the page's flow, the Check chain shown whole, rejected follow-ups taking their records and savings out of the figures, the report's engine figures on a sheet of their own so every PDF sheet holds one page.
- Rounds 16 to 18: the report's summary no longer states the plan's figures after a rejected draft; key figures on one row on replayed links; an accepted risk whose memo is rejected is not called recorded; the decision clock stops when every path is rejected.
- Round 19: ready, with an empty fix list.

### Answered, not changed

- The case's data, the engine's rounding, who a case routes drafts to and the path letters A to D are the case, kept from 2.2.0.
- Path C's prevention request sets one default key, while the agreed terms are 30, 45 or 60 days; path B's follow-ups do not quote the agreed value. Both are 2.2.0's case content, kept; they are open questions for the owner.
- The guide's "With your data" chapter maps the prototype to a client's Microsoft stack; the prototype itself runs on Claude.

### Verdict

The One Thing: from one sentence of a tip, the agent finds 23 wrongly termed order lines and their one cause, and a person approves a €4,315 fix that takes €10,293 a year at stake down to €0, with nothing sent.

Keep: the byline; the talk track; the four key figures, which follow every decision; the Check chain; the options next to Do nothing; the report and audit log; the dark theme.

Verdict: **ready** (round 19, on commit `ee2f0cd`), Fix list empty.

Taste left for later, none of it a defect: in the duplicate case a partly rejected follow-up rounds its records down (1 × 5/6 shows 0 of 6); a reload after every path is rejected reopens the decision; the requester case's Check headline wraps to four lines at 1280; "Next: the drafts" when one memo follows; "Sept" beside "Oct" in dates.
