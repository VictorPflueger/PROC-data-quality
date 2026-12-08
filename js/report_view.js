// The run's report as a Vici 2.0 report (vc-report): a cover with the case, the mode and the date, a page with
// the engine's figures, a page with the agent's summary, a page with every decision and who made it, and the byline at the end. It prints alone
// as a deck on A4 landscape through Vici.report.print and leaves as an HTML file of its own through
// Vici.report.html (js/app.js). The summary is the AI's words and carries its mark; every figure in it passed
// the figure audit, and the decisions come from the run's events, never from the agent.

import { h } from "./dom.js";
import { renderMarkdown } from "./md.js";
import { plainText } from "./plain.js";
import { approved, effectiveFigures } from "./run_model.js";
import { KIND_LABELS } from "./drafts.js";
import { APP } from "./config.js";
import { writeOutShortForms, markRecordNames, recordNames } from "./shortforms.js";
import { euro, int } from "./format.js";

const SITE = "https://victorpflueger.github.io/PROC-data-quality/";
const icon = (name) => h("span", { class: `vc-icon vc-icon--${name}`, "aria-hidden": "true" });

/** The summary's headings sit one level under the page's own (h4), whatever level the agent wrote. */
function summary(markdown) {
  const md = renderMarkdown(markdown);
  for (const el of [...md.querySelectorAll("h1, h2, h3, h4, h5, h6")]) {
    const next = document.createElement("h4");
    next.append(...el.childNodes);
    el.replaceWith(next);
  }
  for (const d of md.querySelectorAll("details")) d.open = true;
  return md;
}

function byline() {
  return h("p", { class: "vc-byline" },
    h("span", { class: "vc-byline__label" }, "Built by"),
    h("a", { class: "vc-byline__person", href: "https://www.linkedin.com/in/victorpflueger", rel: "author" },
      h("span", { class: "vc-avatar vc-avatar--xs" }, h("img", { src: "vici/assets/brand/portrait-96.jpg", alt: "Victor Pflüger", width: "96", height: "96" })),
      h("span", { class: "vc-byline__name" }, "Victor Pflüger"),
      h("img", { class: "vc-platform-mark", src: "vici/assets/marks/linkedin.png", alt: "LinkedIn", width: "840", height: "779" })),
    h("a", { class: "vc-byline__icon", href: "https://victorpflueger.github.io/VIP/index.html", rel: "author", "aria-label": "Victor Pflüger's website" }, icon("globe")));
}

/** The engine's own figures for the decision, so the report carries them whatever the AI's summary says. */
function engineRows(run, world) {
  const o = run.options;
  if (!o) return [];
  const ok = approved(run);
  const nf = o.nothing?.figures || {};
  const atStake = Number(nf.gains_cost_eur_per_year) || 0;
  const n = o.case?.n || run.alert?.exceptions || 0;
  const rows = [["Records in the case", int(n)]];
  if (atStake > 0) rows.push(["At stake if nothing changes", `${euro(atStake)} a year`]);
  else rows.push(["New exceptions if nothing changes", `about ${int(nf.gains_per_year || 0)} a year`]);
  if (ok && ok.nothing) rows.push(["Your decision", "Accept the risk"]);
  else if (ok) {
    const eff = effectiveFigures(run);
    const f = eff ? eff.f : ok.option?.figures || {};
    rows.push([run.decidedByLink ? "The decision, taken by the link" : "Your decision", `Path ${ok.decision.option_id}: ${plainText(world, ok.option?.title || "")}`]);
    if (eff?.fixDropped) rows.push(["Its correction", "rejected by you, so no record is fixed"]);
    if (eff?.preventDropped) rows.push(["Its prevention", "rejected by you, so new cases keep coming"]);
    rows.push(["Records it fixes", `${int(f.closed || 0)} of ${int(n)}`]);
    rows.push(["One-off cost", euro(f.effort_eur || 0)]);
    if (atStake > 0) rows.push(["Still at stake after it", `${euro(Math.max(0, atStake - Math.min(atStake, Number(f.future_avoided_eur_per_year) || 0)))} a year`]);
  } else rows.push(["Your decision", "Every path was rejected"]);
  return rows;
}

/** The report of a finished run, as an article for the stage and for Vici.report. */
export function buildReport(run, world, caseTitle = "The case") {
  const ok = approved(run);
  const live = run.mode === "live";
  const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const decision = ok ? (ok.nothing ? `The risk was accepted. Your reason: “${ok.decision.note || "none given"}”` : `Path ${ok.decision.option_id} approved: ${plainText(world, ok.option?.title || "")}`) : "Every path was rejected";
  const rows = [];
  if (run.review?.decision) {
    const d = run.review.decision.decisions || [];
    rows.push(["Review of the AI's suggestions", `${d.filter((x) => x.decision === "approved").length} of ${d.length} approved`, "You"]);
  }
  // Every path the person turned down, the recommended one marked, before the one they approved.
  const recId = run.options?.options?.find((o) => o.recommended)?.id;
  for (const d of run.decisions.filter((x) => x.decision === "rejected")) rows.push([`Path ${d.option_id}${d.option_id === recId ? ", the agent's recommendation" : ""}`, "Rejected", "You"]);
  rows.push(["The decision", decision, run.decidedByLink ? "The link (it opened past the decision and took the recommended path)" : run.replayedFromLink ? "You, replayed from the link" : "You"]);
  for (const d of run.drafts) rows.push([KIND_LABELS[d.kind] || "Draft", `${plainText(world, d.subject)}${d.recipient ? `, to ${plainText(world, d.recipient)}` : ""}: ${d.status === "approved" ? "approved, not sent" : d.status === "rejected" ? "rejected" : "not decided"}`, d.status === "pending" ? "Nobody yet" : "You"]);
  const id = "dq-report";
  const article = h("article", {
    class: "vc-report", id, lang: "en-GB", dataset: { theme: "light", vcFooterStart: `Created with ${APP.name}\n${SITE}`, vcFooterEnd: "Built by Victor Pflüger · page ", vcFooterOf: " of " }
  },
    h("section", { class: "vc-report__page vc-report__cover", "aria-labelledby": `${id}-title` },
      h("p", { class: "vc-report__brand" }, icon("check"), APP.name),
      h("div", { class: "vc-report__heading" },
        h("h2", { class: "vc-report__title", id: `${id}-title` }, /[?!]$/.test(caseTitle) ? `${caseTitle} From a tip to ${ok && !ok.nothing ? "a costed fix" : "a decision"}` : `${caseTitle}: from a tip to ${ok && !ok.nothing ? "a costed fix" : "a decision"}`),
        h("p", { class: "vc-report__subtitle" }, "What the agent found, what it costs and what a person decided. Nothing was sent."),
        h("p", { class: "vc-cluster vc-cluster--sm" },
          h("span", { class: "vc-tag vc-tag--feature" }, icon("sparkle"), "AI-generated summary for discussion"),
          h("span", { class: "vc-tag" }, "Fictional company, no client data"))),
      h("dl", { class: "vc-report__meta" },
        h("dt", {}, "Date"), h("dd", {}, date),
        h("dt", {}, "Mode"), h("dd", {}, live ? `Live, Claude ${run.model || ""}`.trim() : "Simulation, a scripted run of the agent"),
        h("dt", {}, "Company"), h("dd", {}, "GlobalCorp SE, fictional"))),
    engineRows(run, world).length ? h("section", { class: "vc-report__page", "aria-labelledby": `${id}-engine` },
      h("h3", { id: `${id}-engine` }, "The engine's figures"),
      h("div", { class: "vc-table-wrap" }, h("table", { class: "vc-table vc-table--compact" },
        h("caption", {}, "Worked out by the rule engine, not the AI"),
        h("tbody", {}, engineRows(run, world).map(([a, b]) => h("tr", {}, h("th", { scope: "row" }, a), h("td", {}, b))))))) : null,
    h("section", { class: "vc-report__page", "aria-labelledby": `${id}-summary` },
      h("h3", { id: `${id}-summary` }, "The agent's summary"),
      h("p", { class: "vc-cluster vc-cluster--sm" }, h("span", { class: "vc-tag vc-tag--feature" }, icon("sparkle"), "Written by the AI; every figure checked against the engine's")),
      live && run.drafts.some((d) => d.status === "rejected") ? h("p", { class: "vc-help" }, "The agent planned for every draft; you rejected at least one, so where this summary and the engine's figures on the page before differ, the engine's figures count.") : null,
      summary(plainText(world, run.report?.markdown || ""))),
    h("section", { class: "vc-report__page", "aria-labelledby": `${id}-decisions` },
      h("h3", { id: `${id}-decisions` }, "Who decided what"),
      h("div", { class: "vc-table-wrap" }, h("table", { class: "vc-table vc-table--compact" },
        h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "What"), h("th", { scope: "col" }, "Outcome"), h("th", { scope: "col" }, "Decided by"))),
        h("tbody", {}, rows.map(([a, b, c]) => h("tr", {}, h("th", { scope: "row" }, a), h("td", {}, b), h("td", {}, c)))))),
      h("p", {}, run.drafts.length ? "Approving a draft sends nothing: this prototype has no email or ERP (enterprise resource planning) connection. The audit log, a download of its own, records every event and every decision." : "Nothing was drafted, so nothing could be sent. The audit log, a download of its own, records every event and every decision."),
      byline()),
    h("p", { class: "vc-report__footer" }, `Created with ${APP.name} · ${SITE} · Built by Victor Pflüger`));
  markRecordNames(article, recordNames(world));
  writeOutShortForms(article); // the saved report stands alone: its short forms are written out in it
  return article;
}
