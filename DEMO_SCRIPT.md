# Demo script: five minutes

The default case, *Paying too early*, in Simulation. Every figure below is the engine's for that case, and the guide's talk track quotes the same ones from the page itself.

## Before you start

- Open the live site in a fresh tab, full screen, at 1920 × 1080 or 1280 × 720. *How it works* opens by itself; `?guide=present` opens it straight on the talk track.
- Leave the guide with **Start**: the four figures top right already show what is at stake. Nothing moves on by itself. The button in *Your turn* moves on; so do the clicker and the right arrow.
- For a live run, have an Anthropic API key with a low spend limit ready. Rehearse in Simulation first: it needs no key and works offline.

## The five minutes

| Time | Step | Say | Do and watch |
| --- | --- | --- | --- |
| 1 min | The tip | "Treasury thinks we pay Birmingham's suppliers too early. That one sentence is all the agent gets. Top right: €10,293 a year at stake, 23 records, a flag 62 days old." | Point at the claim and the four figures, then click **Start the agent**. |
| 0.5 min | Spot | "Two of fifteen rules flag 23 order lines worth €475,350." | Point at Exhibit 1.1's marked row and at the running clock. Click **Next**. |
| 1 min | Check | "The agent suspects one supplier, tests it and corrects itself: one shared buying profile created all 23." | The chain shows Hypothesis, Checked and Revised; Exhibit 2.1 names the two buyers who must act. Click **Next**. |
| 0.5 min | Calculate | "Paying early costs €3,482 on these records, €1,374 of it still avoidable. Leave the cause, and new records like these cost about €10,293 a year." | *At stake a year* showed this figure from the start. Click **Next**. |
| 1 min | Propose | "You decide, not the AI. Path C corrects the 23 lines and fixes the profile for €4,315." | Click **Approve path C**: €10,293 is struck through, *Records fixed* reads 23 of 23, the clock stops. Click **Next**. |
| 1 min | Prepare | "Two drafts wait for approval, and nothing is ever sent. Run live, this would cost about €0.10; this replay cost nothing." | Click **Approve draft 1 of 2**, then **2 of 2**; the report appears, ready to save as a PDF. Point at the fourth figure. |

## If something goes wrong

- **A wrong click.** Reject leaves the path on screen as rejected; approve another. To start over, click **Start again** on the tip or at the end.
- **Lost on the way.** `?case=early-pay&step=4` opens the case on its decision, `step=5` on the drafts.
- **Live fails** (network, key or limit). Say so, go back to the tip and click **Start again**: the simulation runs the same tools offline.
- **A small projector.** The page fits 1280 × 720. Lower the resolution rather than zoom in.

## Questions that will come

**Is this real data?** No. GlobalCorp SE and everything in it are invented. The rules, the cost of early payment and the SAP tables the data stand in for are real; DATA_SOURCES.md has the sources.

**Where do the figures come from?** From a rule engine that the agent calls as a tool. The AI explains and proposes; a figure audit refuses any figure in its words that no tool returned.

**What does fixing a paid order save?** Nothing: most of the €3,482 is already paid. Correcting the lines avoids €1,374 on invoices not yet paid, and fixing the buying profile stops about €10,293 a year.

**What happens to the drafts?** Nothing is sent. With real data they would go to Teams, Outlook or a change request in SAP's S/4HANA after the same approval. The audit log records every decision.

**What does a run cost?** About €0.10 in Claude tokens on Sonnet 5.5, shown in the fourth figure as *A live run would cost*; this replay costs nothing. A live run stops by itself at 40 model calls or €3, and the figure then shows what it spent.

## After the demo

- Send the link with `?guide=present`: the talk track lets the audience replay it alone.
- Show a second case if there is time: `?case=unclassified` adds the review of AI-suggested values.
- Save the report as a PDF, or download the audit log, in Prepare when someone asks what is recorded.
