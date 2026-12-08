// What differs between the prototypes in the shared Vici tests (tests/tokens.mjs, tests/hexagon.mjs,
// tests/page-icon.mjs and tests/vici-files.mjs). Those four files are the same in every prototype;
// this file is the one place that is not. Everything here is the Data Quality Agent's.

/** The prototype's name, as on its page and on its card on Victor's website. */
export const NAME = "Data Quality Agent";

/**
 * Colour pairs only this prototype draws (the shared shell's pairs are in tests/tokens.mjs):
 * [what, foreground token, background token, kind]. kind "text" needs 4.5:1, "mark" (a line, an icon,
 * a control's border, a bar) 3:1 (WCAG 2.2, 1.4.3 and 1.4.11). Tokens are Vici's, without "--vc-".
 * Decorative outlines (cards, table rules, a cell's rim in its state's border colour) carry no
 * information and are not listed, as in the shared shell's pairs.
 */
export const COLOUR_PAIRS = [
  // The exhibits: panels on the surface.
  ["An exhibit's words and figures", "text", "surface", "text"],
  ["An exhibit's notes, the facts' labels and what the agent did", "text-muted", "surface", "text"],
  ["An exhibit's source line", "text-subtle", "surface", "text"],
  ["The row that carries the point, on Vici's highlight", "text", "highlight", "text"],
  ["A label in the row that carries the point", "text-muted", "highlight", "text"],
  // The rule catalogue and the scan: severity in words, not colour alone.
  ["A high-severity count in the scan", "danger-text", "surface", "text"],
  ["A medium- or low-severity count in the scan", "warning-text", "surface", "text"],
  // The AI's words: Vici's AI callout and feature tag (info hues).
  ["The agent's words on a panel", "text", "surface", "text"],
  ["The AI rule beside the agent's words", "info-solid", "surface", "mark"],
  ["The AI tag", "info-text", "info-bg", "text"],
  // The four key figures.
  ["A key figure and its label", "text", "bg", "text"],
  ["A key figure's note", "text-muted", "bg", "text"],
  ["A key figure's note that shows a gain", "success-text", "bg", "text"],
  ["A key figure's note at stake", "warning-text", "bg", "text"],
  ["The mark on the claim's figure and a decided key figure", "text", "highlight", "text"],
  // Calculate: the money.
  ["Money already spent, on its quiet ground", "text", "bg-subtle", "text"],
  ["A draft's full text, on its quiet ground", "text", "bg-subtle", "text"],
  // Propose and Prepare: your decisions.
  ["An approved path or draft: its words", "text", "surface-selected", "text"],
  ["An approved path or draft: its notes", "text-muted", "surface-selected", "text"],
  ["Show the full draft", "text-link", "surface", "text"],
  ["Your turn's main button", "on-accent", "accent", "text"],
  // The band: the stepper and the tags on merlot.
  ["The band's title and stepper", "on-band", "band", "text"],
  ["The band's quieter words", "on-band-muted", "band", "text"],
  ["LIVE, a solid tag", "on-accent", "accent", "text"],
  // Errors in the live dialog.
  ["A live run's error", "danger-text", "surface-raised", "text"]
];

/**
 * Colours that must stay apart, beyond the shared ones in tests/tokens.mjs: [what, token, token].
 * The test reports how far apart they stay under colour-vision deficiency; it does not fail on them.
 */
export const SEPARATIONS = [
  ["Rule states: high severity open (danger) vs medium or low open (warning)", "danger-solid", "warning-solid"],
  ["Rule states: open (warning) vs nothing open (success)", "warning-solid", "success-solid"]
];

/**
 * The shape test's tour of the page (tests/shape.mjs): the guide as it opens on a new tab, its talk track,
 * the tip, the live dialog, every step of a simulation run with the recommended path and every draft
 * approved, the report, and the review of AI-suggested values in the unclassified case. Only the bar's own
 * actions move the page on, as a presenter would.
 */
export async function shapeTour(page, visit) {
  const next = async () => { await page.click(".vc-turn [data-dq-next]:visible"); await page.waitForTimeout(150); };
  await page.waitForSelector('html[data-boot="ready"]', { timeout: 20000 });
  await page.waitForSelector("dialog.vc-guide[open]", { timeout: 10000 });
  await visit("the guide as it opens");
  await page.click("dialog.vc-guide .vc-guide__rail .vc-step__button >> nth=-1");
  await visit("the guide's talk track");
  await page.keyboard.press("Escape");
  await visit("the tip");
  await page.click("#btn-live");
  await page.waitForSelector("#live-dialog[open]", { timeout: 5000 });
  await visit("the live dialog");
  await page.keyboard.press("Escape");
  await page.click("#btn-start");
  await page.waitForSelector('#steps .vc-step__button[data-step="4"]:not([disabled])', { timeout: 20000 });
  await visit("Spot");
  for (const name of ["Check", "Calculate", "Propose"]) {
    await next();
    await visit(name);
  }
  await page.click("#btn-decide");
  await visit("Propose, decided");
  await next();
  await page.waitForSelector('.draft[data-status="pending"]', { timeout: 20000 });
  await visit("Prepare, drafts waiting");
  for (let i = 0; i < 6 && (await page.locator("#btn-approve-draft:visible").count()); i += 1) {
    await page.click("#btn-approve-draft");
    await page.waitForTimeout(150);
  }
  await page.waitForSelector("#dq-report", { timeout: 20000 });
  await visit("Prepare, the report");
  // The review of AI-suggested values.
  await page.click('#steps .vc-step__button[data-step="0"]');
  await page.selectOption("#case-select", "SC-UNCLASSIFIED");
  await page.click("#btn-start");
  await page.waitForSelector('#steps .vc-step__button[data-step="2"]:not([disabled])', { timeout: 20000 });
  await page.click('#steps .vc-step__button[data-step="2"]');
  await page.waitForSelector(".review-table", { timeout: 20000 });
  await visit("Check, the review of AI suggestions");
}

/**
 * The page icon (tests/page-icon.mjs): the icon and kind of this prototype's card on Victor's website
 * (VictorPflueger/VIP, data/prototypes.js), and favicon.svg exactly: the card's icon on the square of Vici's own
 * favicon, drawn for small sizes.
 */
export const PAGE_ICON = {
  icon: "check",
  kind: "prototype",
  favicon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <!-- Data Quality Agent's page icon: Vici 2.0's check icon, the icon of its card on Victor Pflüger's website
       (VictorPflueger/VIP, data/prototypes.js), on the square of Vici's own favicon: the band's merlot
       (#250010) and Vici's paper (#f3ebe7). Vici 2.0 sets no icon in a coloured hexagon, so the 1.x cell is gone;
       the stroke is bolder than in the band so that it still reads at 16 px. -->
  <path d="M0 0H120V120H0Z" fill="#250010"/>
  <g transform="translate(6 6) scale(4.5)" fill="none" stroke="#f3ebe7" stroke-width="2.6" stroke-linecap="butt" stroke-linejoin="miter">
    <path d="M4.5 12.5 L9.5 17.5 L19.5 7.5"/>
  </g>
</svg>
`
};
