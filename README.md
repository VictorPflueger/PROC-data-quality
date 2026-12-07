# Data Quality Agent

An AI agent for procurement data. It takes a one-sentence tip, finds the records behind it, works out why they are wrong and who can fix them, and has a rule engine cost each way to fix them. A person decides. Nothing is ever sent.

Live site: <https://victorpflueger.github.io/PROC-data-quality/> (GitHub Pages, from `main`), version 3.0.0, on Vici 2.0. GlobalCorp SE and all its data are fictional: no client data. You are interacting with an AI system.

Built by Victor Pflüger: [LinkedIn](https://www.linkedin.com/in/victorpflueger), [website](https://victorpflueger.github.io/VIP/index.html).

## What it shows

Bad purchasing data costs money, and nobody owns it: an order without its contract escapes compliance reporting, a buying profile with the wrong payment terms pays suppliers early. The agent turns a vague tip into a costed fix in five steps; a person decides twice.

## The five steps

| Step | What happens |
| --- | --- |
| The tip | One sentence from a colleague. It is all the agent gets. |
| 1 Spot | Fifteen rules scan the company's data and flag the records behind the tip. |
| 2 Check | The agent tests a cause, corrects itself when the data disagree and names who must act. In one case you review the values the AI suggests. |
| 3 Calculate | The engine works out what the case costs. |
| 4 Propose | Two or three fix paths next to doing nothing, each with its cost and effect. **Your decision.** |
| 5 Prepare | Follow-ups, a mock change request or a risk memo wait for **your approval**. Nothing is sent. The report saves as a PDF or downloads as a page; the audit log downloads as JSON. |

## The four key figures

Top right, beside each claim, they answer first: before anything runs, they show what is at stake. When your decision moves one, its old value stays struck through and the highlighter marks the change. The engine computes them, never the AI.

| Figure | What it shows |
| --- | --- |
| At stake a year | The financing cost a year if nothing changes; after your decision, what is left |
| Records fixed | 0 until you decide; then the records the approved fix corrects, projected until a re-scan no longer finds them |
| Detection to decision | The time from the scan to your decision; below it, how long the oldest of these exceptions has waited |
| A live run would cost | In a simulation: the same run's estimate on Claude, and *this replay: €0*; in a live run, named *Session cost*, what it spent, measured |

## Presenting it

- **The guide.** *How it works* opens once per tab and ends in the five-minute talk track. `?guide=present` opens it there; `?guide=0` keeps it closed.
- **Nothing moves on by itself**, in a simulation or a live run: no step opens and no figure changes without a click (after six idle seconds a ring only marks the button that moves on). *Your turn*, under the exhibits, says what happens next and holds the one button that does it (*Next: find the cause*, *Approve path C*). The stepper in the band, the arrow keys and a clicker move between steps too.
- **Each step is an exhibit**: a claim with its figure highlighted, numbered exhibits with their source, the key figures beside the claim.
- **Deep links.** `?case=early-pay&step=4` opens a case on its decision. Cases: `early-pay` (default), `punchout`, `unclassified`, `requester`, `onboarding`, `duplicate`.
- **The script.** [DEMO_SCRIPT.md](DEMO_SCRIPT.md) has what to say, step by step, and the questions that will come.

## Simulation and Live

**Start the agent** runs a scripted run through the real rules, engine and guardrails: free, offline, no key. The fourth key figure shows what the same run would cost live (about €0.10 on Sonnet 5.5) beside *this replay: €0*.

**Run it live** calls Claude from the browser with your own Anthropic API key. The key stays in the page's memory until you reload, goes only to api.anthropic.com and is checked first with a free call. A run stops at 40 model calls or €3; the figure then shows what it spent.

## Safety

- Only the rules find exceptions, and the engine computes every figure. The agent's words carry an AI tag, and a figure audit refuses any figure no tool returned.
- People decide: fix paths, AI-suggested values and every draft wait for a person. Approving a draft sends nothing: the page has no email or ERP (enterprise resource planning) connection.
- Nothing counts as fixed until a re-scan stops finding it; until then the page says *projected*.
- The page says that it is an AI system and labels what the AI wrote (the EU AI Act's transparency duty).

## Run it yourself

The page is static: no build step, no dependency. Serve the folder (`python3 -m http.server`) and open `http://localhost:8000`; opened from disk, the browser blocks its modules.

## Tests

`node tests/run-all.mjs` runs every suite. The browser suites need Playwright; [tests/README.md](tests/README.md) says how to install it and what each suite proves.

## Files

| Path | What it holds |
| --- | --- |
| `index.html`, `css/app.css` | The page as a Vici 2.0 screen, the guide and the live dialog |
| `js/app.js`, `js/steps_view.js`, `js/kpis.js`, `js/report_view.js` | The presenter, what each step shows, the four key figures and the report |
| `js/plain.js`, `js/shortforms.js` | Names, not record ids; short forms written out |
| `js/engine.js`, `js/history.js`, `js/fixpaths.js`, `js/figures.js` | The engine and the figure audit |
| `js/tools.js`, `js/agent.js`, `js/simulation.js` | The agent's seventeen tools and their guardrails, the live agent and the simulation player |
| `js/estimate.js` | The session-cost estimate of a simulated run |
| `data/` | The fictional world, the six cases, their frozen reference figures and their scripts |
| `tools/` | The world's builder and checker |
| `vici/` | Vici 2.0, Victor Pflüger's design system, copied unchanged from its main at the commit `vici/README.md` names |
| `history/` | The rebuild's ledger and its gate scripts |

## Documents

[DEMO_SCRIPT.md](DEMO_SCRIPT.md) is the five-minute demo. [DESIGN.md](DESIGN.md) explains the screen. [TECH_NOTES.md](TECH_NOTES.md) records the API facts, the engine's reading of the method, the agent's guardrails and the acceptance checklist. [DATA_SOURCES.md](DATA_SOURCES.md) says where every value comes from.
