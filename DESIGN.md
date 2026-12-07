# Design

How the screen is built, and why. Version 3.0.0 follows Vici 2.0, Victor Pflüger's design system (`vici/`, unchanged at the commit its README names), and is written for a customer with no time to spare. Each step is laid out as a consulting exhibit.

## 1. One claim per screen

Each step makes one claim in its title, in plain words, with the engine's figure under Vici's highlighter: *Two rules flag 23 order lines in Birmingham*, *Paying early cost €3,482 last year*. The exhibits below prove it. On the left, *What the agent does* and what you decide; on the right, *The evidence*. Propose uses the full width for one comparison table, because the person decides there.

## 2. The frame

- **The band** (`vc-header`): the page icon and name, SIMULATION or LIVE, the stepper, *How it works* and the theme switch. A step that waits for you says so (*Your decision*), for a screen reader too.
- **The head**: the claim (`h1.vc-claim`) and, top right, the four key figures (`vc-figures`).
- **The exhibits** (`vc-exhibit`), numbered by step (*Exhibit 4.1*), each with one point marked (`is-point`) and its source.
- **Your turn** (`vc-turn`, a region): what happens next, and the one button that does it (*Approve path C*). After six quiet seconds it carries `vc-attention`.
- **The foot**: the byline, and a line saying the data are fictional.
- **Nothing moves on by itself**: no Play, no countdown, no ticking clock, in a simulation or a live run. After six idle seconds Vici's attention ring marks the one button that moves on; it moves nothing.

No page scrolling at 1920 × 1080 or 1280 × 720; long lists scroll inside their panel. The address follows the presenter (`?case=…&step=…`).

## 3. Colour and form

Vici's tokens only. Corners are square (Vici 2.0's form rule; only its spinner, radio dot and switch thumb are round). Each colour has one meaning:

| Colour | Meaning |
| --- | --- |
| Danger (red) | A high-severity count in the scan; an error |
| Warning (amber) | A medium or low-severity count; a cost that goes on |
| Success (green) | A figure the approved fix improves |
| Highlight (rose) | The point of an exhibit and the figure of a claim |
| Merlot | The band, the primary button, LIVE |
| Info (blue) | What the AI wrote: the AI tag and the AI callout's rule |

Colour never carries a meaning alone. `tests/tokens.mjs` checks every pair the page draws in both themes. A rejected path recedes in Vici's subtle ink, not opacity, so it stays readable.

## 4. The key figures

Four Vici stat tiles beside the claim. They answer first: before anything runs, they show the case as the engine works it out. The decision moves two of them, the old value struck through (`vc-stat__was`) and highlighted (`Vici.figure`), and stops the clock. In a simulation the fourth says what a live run would cost and *this replay: €0*.

## 5. Words

- Plain English, British spelling, no dashes as punctuation and none of Vici's stock words.
- Names, not record ids: *James P., buyer, Indirect, Birmingham*, never U124; *the Lumen Labware SAS contract*, never its number; cities for plants and company codes (`js/plain.js`).
- Short forms written out where a step first shows them: *VAT (value-added tax)*, *ERP (enterprise resource planning)* (`js/shortforms.js`). Order lines' own text is quoted as the record holds it.
- No tool names or rule codes on screen: the scan names its rules (*Payment terms too short*), and *What the agent did* says what a tool call did.
- Every figure is the engine's. The agent's words carry the AI tag, and the case and the report say so.
- Approving a draft says what happens: *Approved by you. Not sent: this page has no email or ERP connection.*

## 6. What the page leaves out

Version 2.0.0 cut the control bar, console, drawer, people view, cohort chart, Method dialog, Diagnostics, recorder, Live sweep and what-if; 2.2.0 the rule codes; 3.0.0 Play, the honeycomb (the scan is a table, largest first) and the option cards (one comparison table). The engine, tools, guardrails, figure audit, Live mode, report and audit log stayed (TECH_NOTES.md §9).

## 7. Access and motion

Every control is a native, labelled button, select or input. The arrow keys, PageDown and PageUp move between steps outside fields and dialogs. A step change moves the focus to the claim. Reduced motion keeps `vc-attention` still. Both themes meet WCAG 2.2 AA; the page reflows to 320 px.
