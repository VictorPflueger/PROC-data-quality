// What each step shows, laid out as a Vici 2.0 exhibit: the claim (h1.vc-claim) with its figure under the
// highlighter and one sentence under it, the exhibits in the screen's body, and the decision bar (vc-turn)
// with the step's one primary action. Two panels pair on a step: "What the agent does" (the story, the
// agent's words with the AI's mark) and "The evidence" (numbered exhibits, each with one point and a source
// line). Every figure is the engine's (a tool result, the alert, the options) or the world's; ids and rule
// codes become names (js/plain.js). Nothing here moves to another step: every move is a person's click or
// key (js/app.js).

import { h } from "./dom.js";
import { renderMarkdown } from "./md.js";
import { euro, int, pct1 } from "./format.js";
import { RULES, PRODUCTS } from "./rules.js";
import { itemsOf, lastResult, approved, rejectedIds } from "./run_model.js";
import { scanFacts, recordsWord, severityTone } from "./facts.js";
import { plainText, personLine, scopeText, ruleLabel } from "./plain.js";
import { KIND_LABELS } from "./drafts.js";
import { buildReport } from "./report_view.js";

const icon = (name, extra = "") => h("span", { class: `vc-icon vc-icon--${name}${extra ? ` ${extra}` : ""}`, "aria-hidden": "true" });
// What the AI wrote carries the AI's mark: the info colour and the sparkle (Vici's vc-tag--feature).
const aiTag = () => h("span", { class: "vc-tag vc-tag--feature vc-tag--sm ai-tag", title: "Written by the AI agent; its figures were checked against the engine's" }, icon("sparkle"), "AI");
// A text the figure audit refused twice shows anyway, but never silently: it carries this tag.
const uncheckedTag = (tokens) => (tokens && tokens.length
  ? h("span", { class: "vc-tag vc-tag--warning vc-tag--sm unchecked-tag", title: `Figures no tool returned: ${tokens.join(", ")}. Check them before you rely on this text.` }, icon("warning"), "Unchecked")
  : null);
const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen"];
const spell = (n) => WORDS[n] || int(n);
const cap = (s) => String(s).replace(/^./, (c) => c.toUpperCase());
const plural = (n, one, many) => `${int(n)} ${n === 1 ? one : many}`;
const strip = (t) => String(t || "").replace(/^\s*(\*\*)?(hypothesis|revised|revision|finding|check|confirmed)\s*:\s*(\*\*)?\s*/i, "").replace(/^./, (c) => c.toUpperCase());

export const NEXT = { 0: "Next: what the rules find", 1: "Next: find the cause", 2: "Next: what it costs", 3: "Next: your decision", 4: "Next: the drafts" };
// What the bar says between two steps: what just happened and where its button leads.
const ASK = {
  1: "The rules have flagged the records. Next, the agent looks for why.",
  2: "The agent has the cause and who must act. Next, what the case costs.",
  3: "The engine has costed the case. Next, the ways to fix it, and your decision.",
  4: "Watch the figures top right. Next, the drafts the approved path allows.",
  5: "The run is over."
};
const reachable = (run, n) => run.status !== "idle" && Math.max(1, run.reached) >= n;

/**
 * Step n as a screen: { claim: [text, figure, text], sub, body: [nodes], turn: { ask, actions: [nodes] } }.
 * ctx: { world, scenarios, scenario, preview, handlers, ui }.
 */
export function viewStep(n, run, ctx) {
  const view = [tipStep, spotStep, checkStep, calculateStep, proposeStep, prepareStep][n] || tipStep;
  return view(run, ctx);
}

// ---- shared pieces ------------------------------------------------------------------------------------

/** One of the two panels: its label says what it is (data-vc-panel, vc-panel-label). */
function panel(label, ...children) {
  return h("section", { class: "panel", dataset: { vcPanel: "" }, "aria-label": label }, h("p", { class: "vc-panel-label" }, label), ...children);
}
const AGENT = "What the agent does";
const EVIDENCE = "The evidence";

/** A numbered exhibit: its caption with the number, the content, and the source line under it. */
function exhibit(no, caption, content, source, { extra = "" } = {}) {
  return h("figure", { class: ["vc-exhibit", extra] },
    h("figcaption", {}, h("span", { class: "vc-exhibit__no" }, `Exhibit ${no}`), caption),
    content,
    h("p", { class: "vc-exhibit__source" }, `Source: ${source}`));
}

function agentWords(items, world) {
  const texts = items.filter((x) => (x.kind === "say" || x.kind === "reasoning" || x.kind === "finding" || x.kind === "recommendation") && x.text);
  if (!texts.length) return null;
  return h("div", { class: "vc-callout vc-callout--ai ai-words" },
    h("span", { class: "vc-callout__cell", "aria-hidden": "true" }, icon("sparkle")),
    h("div", { class: "vc-callout__body" }, h("p", { class: "vc-callout__title" }, "The agent, in its own words"),
      texts.slice(-3).map((x) => h("p", {}, strip(plainText(world, x.text))))));
}

function did(run, n, world) {
  const lines = [];
  let reads = 0;
  for (const x of itemsOf(run, n)) {
    if (x.kind !== "tool") continue;
    if (x.name === "erp_get_record") { reads += 1; continue; }
    const t = toolSentence(x, world);
    if (t) lines.push(t);
  }
  if (reads) lines.push(`Read ${plural(reads, "record", "records")} behind the exceptions`);
  if (!lines.length) return null;
  return h("div", { class: "did" }, h("p", { class: "did-title" }, "What the agent did"), h("ul", {}, lines.map((t) => h("li", {}, t))));
}

const KEY_WORDS = { plant: "plant", company_code: "company code", supplier: "supplier", channel: "ordering channel", buyer: "buyer", requester: "requester", created_by: "who created the order", material_group: "material group", onboarding_channel: "onboarding channel", week_detected: "week found" };
const SHARE_WORDS = { created_by: "order creator", week_detected: "week found" };
const PRODUCT_WORDS = { po_line: "order lines", contract: "contracts", supplier: "suppliers", material: "materials", user_org: "people", exception_log: "the exception log" };

function toolSentence(x, world) {
  const i = x.input || {};
  const r = x.result || {};
  switch (x.name) {
    case "erp_get_overview": return "Read the company's data and the rule catalogue";
    case "dq_scan": return `Ran ${i.rules && i.rules.length && i.rules.length < 15 ? i.rules.map(ruleLabel).join(", ") : "all fifteen rules"} over ${scopeText(world, i.filters)} and compared the result with the exception log`;
    case "dq_group": {
      const by = (i.by || []).map((k) => KEY_WORDS[k] || k).join(" and ");
      if (!r.groups_total) return `Grouped them by ${by}`;
      if (r.groups_total === 1) return `Grouped them by ${by}: all ${int(r.base?.exceptions || 0)} in one group`;
      if ((r.groups?.[0]?.exceptions || 0) >= (r.base?.exceptions || 0)) return `Grouped them by ${by}: one group holds all ${int(r.base?.exceptions || 0)}`;
      return `Grouped them by ${by}: ${int(r.groups_total)} groups, the largest holds ${int(r.groups?.[0]?.exceptions || 0)} of ${int(r.base?.exceptions || 0)}`;
    }
    case "erp_query": return `Looked up ${PRODUCT_WORDS[i.product] || "records"}`;
    case "dq_suggest": return r.exceptions ? `Looked up the correct value for each exception: ${int(r.with_suggestion)} of ${int(r.exceptions)} have one` : "Looked up the correct value for each exception";
    case "dq_classify": return `Suggested material groups for ${plural((i.items || []).length, "line", "lines")}, for your review`;
    case "ui_request_review": return "Asked you to review its suggestions";
    case "ui_report_alert": return "Raised the case";
    case "dq_history": return r.closure_14d ? `Read how often such exceptions get fixed within 14 days: ${pct1(r.closure_14d.share)}` : "Read how often such exceptions get fixed";
    case "dq_fix_paths": return "Had the engine cost each way to fix it";
    case "ui_draft_action": return `Drafted a ${(KIND_LABELS[i.kind] || "draft").toLowerCase()}`;
    case "ui_final_report": return "Wrote the report";
    default: return null;
  }
}

function waiting(text) {
  return h("p", { class: "step-wait" }, h("span", { class: "vc-spinner vc-spinner--sm", "aria-hidden": "true" }), text);
}

/** The decision bar's primary action: the step's own Next, which names where it leads. */
function nextButton(n, ctx, label = NEXT[n]) {
  return h("button", { type: "button", class: "vc-button", id: "btn-cta", dataset: { dqNext: "" }, on: { click: () => ctx.handlers.onNext(n + 1) } }, label, icon("chevron-right"));
}

/** The bar between two steps: the run has more to show, or is still working on it. */
function onwards(run, n, ctx, ask) {
  if (reachable(run, n + 1)) return { ask, actions: [nextButton(n, ctx)] };
  if (run.status === "running") return { ask: "The agent is working on the next step.", actions: [] };
  return { ask: run.status === "idle" ? ask : "This run ended here.", actions: [restartButton(ctx)] };
}
const restartButton = (ctx, primary = false) => h("button", { type: "button", class: ["vc-button", primary ? "" : "vc-button--secondary"], id: "btn-restart", on: { click: () => ctx.handlers.onRestart() } }, icon("refresh"), "Start again");

/** The rule catalogue as a table, grouped by the data each rule checks. */
function ruleTable() {
  const rows = [];
  for (const p of PRODUCTS) {
    const rules = RULES.filter((r) => r.product === p.id);
    rules.forEach((r, k) => rows.push(h("tr", { dataset: { rule: r.id } },
      k === 0 ? h("th", { scope: "rowgroup", rowspan: String(rules.length) }, p.label) : null,
      h("td", {}, ruleLabel(r.id)),
      h("td", {}, SEVERITY[r.severity]))));
  }
  return h("div", { class: "vc-table-wrap" }, h("table", { class: "vc-table vc-table--compact rule-table" },
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Data"), h("th", { scope: "col" }, "Rule"), h("th", { scope: "col" }, "Severity"))),
    h("tbody", {}, rows)));
}
const SEVERITY = { high: "High", medium: "Medium", low: "Low" };

/** What a scan found, rule by rule, largest first: the case's largest rule is the exhibit's point. */
function scanTable(world, scan, caseRules) {
  const facts = scanFacts(world, scan);
  const scanned = scan.rules && scan.rules.length ? scan.rules : RULES.map((r) => r.id);
  const order = [...scanned].sort((a, b) => (facts.byRule.get(b) || 0) - (facts.byRule.get(a) || 0));
  const pool = order.filter((id) => (facts.byRule.get(id) || 0) > 0 && (!caseRules || caseRules.has(id)));
  const point = pool[0] || null;
  const product = (id) => PRODUCTS.find((p) => p.id === RULES.find((r) => r.id === id)?.product)?.label || "";
  const rows = order.map((id) => {
    const count = facts.byRule.get(id) || 0;
    const tone = count > 0 ? severityTone(id) : "";
    return h("tr", { class: id === point ? "is-point" : "", dataset: { rule: id, case: caseRules?.has(id) ? "true" : "false" } },
      h("th", { scope: "row" }, ruleLabel(id), h("small", {}, `${product(id)}, ${SEVERITY[RULES.find((r) => r.id === id)?.severity] || ""} severity`)),
      h("td", { class: "vc-num", dataset: { tone } }, tone ? icon(tone === "danger" ? "error" : "warning", "vc-icon--sm") : null, count > 0 ? `${int(count)} open` : "nothing open"));
  });
  const left = RULES.length - scanned.length;
  return [
    h("div", { class: "vc-table-wrap" }, h("table", { class: "vc-table vc-table--compact rule-table" },
      h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Rule"), h("th", { scope: "col", class: "vc-num" }, "Open after the scan"))),
      h("tbody", {}, rows))),
    left > 0 ? h("p", { class: "rule-left" }, `${cap(spell(left))} other ${left === 1 ? "rule was" : "rules were"} not part of this scan.`) : null
  ];
}

// ---- step 0: the tip ----------------------------------------------------------------------------------

function tipStep(run, ctx) {
  const { scenarios, scenario, handlers, preview } = ctx;
  const started = run.status !== "idle";
  const select = h("select", { class: "vc-select", id: "case-select", on: { change: (e) => handlers.onCase(e.target.value) } },
    scenarios.map((s) => h("option", { value: s.id, selected: s.id === scenario.id }, s.title)));
  const atStake = preview?.atStake;
  const n = preview?.n;
  const claim = atStake > 0 ? ["One sentence from a colleague puts ", `${euro(atStake)} a year`, " at stake"]
    : n ? ["One sentence from a colleague leads to ", `${int(n)} wrong records`, ""]
      : ["One sentence from a colleague starts the agent", "", ""];
  const body = [
    // The tip comes first: it is the step's point. The case menu and the panels' relation follow.
    panel(AGENT,
      h("p", { class: "tip-from" }, `A tip came in. ${scenario.hint}.`),
      h("blockquote", { class: "tip-quote" }, `“${scenario.tip}”`),
      h("p", {}, "That sentence is all the agent gets. It works out the rest from the company's data."),
      h("div", { class: "vc-field case-pick" }, h("label", { class: "vc-label", for: "case-select" }, "Case"), select),
      h("p", { class: "relation", dataset: { vcRelation: "" } }, "Left, what the agent does and what you decide; right, the evidence it works from.")),
    panel(EVIDENCE,
      exhibit("0.1", "The fifteen rules the agent can run, by the data they check", ruleTable(),
        "the prototype's rule catalogue, run over the fictional company's order lines of the last 365 days, its suppliers, materials and contracts."))
  ];
  const live = h("span", { class: "live-pair" },
    h("button", { class: "vc-button vc-button--secondary", type: "button", id: "btn-live", dataset: { vcLive: "" }, on: { click: () => handlers.onStart("live") } }, icon("key"), "Run it live"),
    h("span", { class: "vc-tag vc-tag--feature ai-notice" }, icon("sparkle"), "You are interacting with an AI system"));
  const turn = started
    ? { ask: "The agent has started. Next, what the fifteen rules find.", actions: [nextButton(0, ctx), restartButton(ctx), run.mode === "live" && run.status === "running" ? null : live].filter(Boolean) }
    : { ask: "Hand the agent this tip. It stops at every decision, and only your decisions move the figures.", actions: [h("button", { class: "vc-button", type: "button", id: "btn-start", dataset: { dqNext: "" }, on: { click: () => handlers.onStart("simulation") } }, "Start the agent", icon("chevron-right")), live] };
  return { claim, sub: "An AI agent turns a tip about wrong purchasing data into a costed fix you approve. The company and its data are fictional; nothing is ever sent.", body, turn };
}

// ---- step 1: Spot -------------------------------------------------------------------------------------

function spotStep(run, ctx) {
  const { world } = ctx;
  const scan = run.scans[run.scans.length - 1] || null;
  const items = itemsOf(run, 1);
  if (!scan) {
    return {
      claim: ["The agent runs ", "fifteen rules", " over the data"], sub: "It reads the company's data and the rule catalogue first.",
      body: [panel(AGENT, agentWords(items, world), waiting("The rules are running."), did(run, 1, world)), panel(EVIDENCE, exhibit("1.1", "The fifteen rules, by the data they check", ruleTable(), "the prototype's rule catalogue."))],
      turn: onwards(run, 1, ctx, ASK[1])
    };
  }
  const f = scanFacts(world, scan);
  const call = [...run.items].reverse().find((x) => x.kind === "tool" && x.name === "dq_scan");
  const scope = scopeText(world, call?.input?.filters);
  const fired = [...f.byRule.values()].filter((c) => c > 0).length;
  const word = recordsWord(f.onlyLines, f.n);
  const scanned = scan.rules?.length || 15;
  const claim = f.n ? [`${cap(spell(fired))} ${fired === 1 ? "rule flags" : "rules flag"} `, `${int(f.n)} ${word}`, ` in ${scope}`] : ["No rule flags anything in ", scope, ""];
  const facts = h("dl", { class: "facts" },
    h("div", {}, h("dt", {}, f.onlyLines ? "Orders on every flagged line" : "Order lines of the flagged records"), h("dd", {}, `${euro(f.spend)} on ${plural(f.lines, "line", "lines")}`)),
    f.before ? h("div", {}, h("dt", {}, "Flagged before, still open"), h("dd", {}, `${int(f.before)}; the oldest has waited ${plural(f.oldestDays, "day", "days")}`)) : null,
    f.fresh ? h("div", {}, h("dt", {}, "New today"), h("dd", {}, int(f.fresh))) : null,
    h("p", { class: "facts-note" }, "These are the whole scan's totals. The figures top right are the case the agent narrows them to in Check."));
  return {
    claim,
    sub: `It ran ${scanned >= 15 ? "all fifteen rules" : `${spell(scanned)} of the fifteen rules`} over ${scope === "all the data" ? "all the data" : `the data of ${scope}`}. An exception is a record that breaks a rule.`,
    body: [
      panel(AGENT, agentWords(items, world), facts, did(run, 1, world)),
      panel(EVIDENCE, exhibit("1.1", "Open exceptions by rule after the scan, the case's largest marked", h("div", {}, scanTable(world, scan, run.alert ? new Set(run.alert.rules || []) : null)),
        "the fifteen rules run today over the fictional company's data; “flagged before” means the exception log already held it."))
    ],
    turn: onwards(run, 1, ctx, ASK[1])
  };
}

// ---- step 2: Check ------------------------------------------------------------------------------------

/** The claim from a sentence: its first figure goes under the highlighter. */
function claimOf(text, fallback) {
  const m = String(text).match(/€\s?[\d,.]+(?:\s?(?:a year|k|m))?|\b\d[\d,.]*(?:\s(?:order lines?|records?|lines?|suppliers?|materials?|contracts?|days?|exceptions?))?/);
  if (!m) return fallback ? [`${text}: `, fallback, ""] : [text, "", ""];
  return [text.slice(0, m.index), m[0], text.slice(m.index + m[0].length)];
}

function checkStep(run, ctx) {
  const { world, handlers, ui } = ctx;
  const items = itemsOf(run, 2);
  const chain = [];
  let reads = 0;
  for (const x of items) {
    if (x.kind === "hypothesis") chain.push(["hypothesis", "Hypothesis", strip(plainText(world, x.text)), true]);
    else if (x.kind === "revised") chain.push(["revised", "Revised", strip(plainText(world, x.text)), true]);
    else if (x.kind === "tool" && x.name === "dq_group" && x.result) chain.push(["check", "Checked", toolSentence(x, world), false]);
    else if (x.kind === "tool" && x.name === "erp_get_record") reads += 1;
    else if ((x.kind === "say" || x.kind === "finding" || x.kind === "confirmed") && x.text) chain.push(["say", "Found", strip(plainText(world, x.text)), true]);
  }
  // Every record the agent opened, and, once the case exists, how many of them are the case's own (exhibit 2.1).
  if (run.alert && Number.isFinite(run.alert.records_read) && run.alert.records_read > reads) reads = run.alert.records_read;
  const own = run.alert && Number.isFinite(run.alert.records_read) && run.alert.records_read < reads ? `, ${int(run.alert.records_read)} of them in the case,` : "";
  if (reads) chain.push(["check", "Read", `${plural(reads, "record", "records")}${own} to see what the exceptions have in common`, false]);
  const alert = run.alert;
  const scan = run.scans[run.scans.length - 1];
  const n = alert?.exceptions ?? (scan ? scanFacts(world, scan).n : 0);
  const claim = alert ? claimOf(plainText(world, alert.title), `${int(alert.exceptions)} exceptions`) : ["The agent ", "tests a cause", " before it names one"];
  const story = panel(AGENT,
    chain.length ? h("ol", { class: "chain" }, chain.map(([kind, label, text, ai]) => h("li", { dataset: { kind } },
      h("span", { class: "chain-label" }, label, ai ? aiTag() : null),
      h("p", { class: "chain-text" }, text)))) : waiting("The agent is testing a cause."),
    !alert && run.status === "running" && run.waiting !== "review" && chain.length ? waiting("Still checking.") : null);
  const reviewing = run.review && (!run.review.decision || !alert);
  let evidence;
  let turn;
  if (reviewing) {
    const r = reviewExhibit(run, ctx);
    evidence = r.exhibit;
    turn = r.turn;
  } else {
    evidence = alert ? caseExhibit(alert, world, run) : exhibit("2.1", "The case", h("div", { class: "vc-empty" }, waiting("The case appears once the agent has checked enough records.")), "the agent's check, once it ends.");
    turn = onwards(run, 2, ctx, ASK[2]);
  }
  return {
    claim,
    sub: "The agent tests a cause, corrects itself where the data disagree and names who must act. Its words carry the AI's mark; every count is the engine's.",
    body: [story, panel(EVIDENCE, evidence)],
    turn
  };
}

function caseExhibit(alert, world, run) {
  const group = alert.group_values ? Object.keys(alert.group_values).map((k) => SHARE_WORDS[k] || KEY_WORDS[k] || k).join(" and ") : "group";
  const review = run.review?.decision ? run.review.decision.decisions || [] : null;
  const rows = h("dl", { class: "case-rows" },
    h("div", { class: "is-point" }, h("dt", {}, "Root cause", aiTag()), h("dd", {}, plainText(world, alert.root_cause))),
    h("div", {}, h("dt", {}, "Who must act"), h("dd", {}, h("ul", { class: "people" }, (alert.routing || []).map((r) =>
      h("li", {}, h("span", {}, personLine(world, r.person)), h("span", { class: "count" }, plural(r.count, "exception", "exceptions"))))))),
    h("div", {}, h("dt", {}, "Evidence"), h("dd", {}, `${int(alert.exceptions)} exceptions on ${euro(alert.spend_eur)} of orders, all with one ${group}${alert.share < 0.9995 && alert.share > 0 ? `: ${pct1(alert.share)} of the ${int(Math.round(alert.exceptions / alert.share))} the check grouped` : ""}; ${plural(alert.records_read, "record", "records")} of the case read.`)),
    h("div", {}, h("dt", {}, "Fix at the source", aiTag()), h("dd", {}, plainText(world, alert.fix_at_source))),
    review ? h("div", {}, h("dt", {}, "Your review"), h("dd", {}, `${int(review.filter((d) => d.decision === "approved").length)} of ${int(review.length)} AI suggestions approved`)) : null);
  return exhibit("2.1", h("span", {}, "The case: its cause, who must act and the fix ", uncheckedTag(alert.unchecked)), rows,
    `the agent's check of ${plural(alert.records_read, "record", "records")} of the case; the cause and the fix are the AI's words, the counts and sums the engine's.`);
}

function reviewExhibit(run, ctx) {
  const { handlers, ui } = ctx;
  const req = run.review.request;
  const items = req.items || [];
  const done = !!run.review.decision;
  const choice = ui.review || (ui.review = new Map());
  const decided = items.filter((it) => choice.has(it.line_id)).length;
  const all = decided >= items.length;
  const row = (it) => {
    const c = done ? (run.review.decision.decisions || []).find((d) => d.line_id === it.line_id)?.decision : choice.get(it.line_id);
    const btn = (value, label) => h("button", {
      type: "button", class: ["vc-button", "vc-button--sm", c === value ? "vc-button--secondary" : "vc-button--ghost"], "aria-pressed": c === value ? "true" : "false", disabled: done,
      dataset: { action: value === "approved" ? "approve" : "reject" },
      on: { click: () => { choice.set(it.line_id, value); handlers.onRerender(); } }
    }, label, h("span", { class: "vc-visually-hidden", dataset: { vcVerbatim: "" } }, ` ${it.short_text}`));
    return h("tr", { dataset: { line: it.line_id } },
      // The order line's own words, as the record holds them ("V-belt SPA 1500"): a quotation, not the page's.
      h("th", { scope: "row", dataset: { vcVerbatim: "" } }, it.short_text),
      h("td", {}, it.group_name || it.group),
      h("td", {}, ({ high: "High", medium: "Medium", low: "Low" })[it.confidence] || it.confidence),
      h("td", {}, h("span", { class: "review-actions" }, btn("approved", "Approve"), btn("rejected", "Reject"))));
  };
  const table = h("div", { class: "vc-callout vc-callout--ai review" },
    h("span", { class: "vc-callout__cell", "aria-hidden": "true" }, icon("sparkle")),
    h("div", { class: "vc-callout__body" },
      h("p", { class: "vc-callout__title" }, "Material groups the AI suggests ", uncheckedTag(req.unchecked)),
      h("p", {}, "Free-text order lines have no material group. The agent suggests one from the words of each line; only what you approve counts."),
      h("div", { class: "vc-table-wrap" }, h("table", { class: "vc-table vc-table--compact review-table" },
        h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Order line text"), h("th", { scope: "col" }, "Suggested group"), h("th", { scope: "col" }, "How sure"), h("th", { scope: "col" }, "Your call"))),
        h("tbody", {}, items.map(row))))));
  const ex = exhibit("2.1", `${plural(items.length, "suggestion", "suggestions")} by the AI, for your review`, table, "the agent's suggestions from the words of each order line; the lines are the fictional company's.");
  if (done) return { exhibit: ex, turn: onwards(run, 2, ctx, ASK[2]) };
  // The bar's main action is the one that moves the review on: Approve all while lines wait, then Confirm.
  const confirm = h("button", { type: "button", class: ["vc-button", all ? "" : "vc-button--secondary"], id: "btn-review-confirm", disabled: !all, dataset: all ? { dqNext: "" } : {}, on: { click: () => handlers.onReview(req.review_id, items.map((it) => ({ line_id: it.line_id, decision: choice.get(it.line_id) }))) } }, icon("check"), "Confirm the review");
  const approveAll = all ? null : h("button", { type: "button", class: ["vc-button", all ? "vc-button--secondary" : ""], id: "btn-review-all", dataset: all ? {} : { dqNext: "" }, on: { click: () => { for (const it of items) if (!choice.has(it.line_id)) choice.set(it.line_id, "approved"); handlers.onRerender(); } } }, decided ? "Approve the rest" : "Approve all");
  const turn = {
    ask: all ? "Every line is decided: confirm the review. Only what you approve counts." : `Approve or reject each suggestion, then confirm. ${plural(items.length - decided, "line is", "lines are")} still open.`,
    actions: (all ? [confirm, approveAll] : [approveAll, confirm]).filter(Boolean)
  };
  return { exhibit: ex, turn };
}

// ---- step 3: Calculate --------------------------------------------------------------------------------

function calculateStep(run, ctx) {
  const { world } = ctx;
  const items = itemsOf(run, 3);
  const fp = lastResult(run, "dq_fix_paths");
  const hist = lastResult(run, "dq_history");
  if (!fp) {
    return {
      claim: ["The engine costs the case before ", "anyone decides", ""], sub: "Every figure comes from the rule engine. The AI only explains them.",
      body: [panel(AGENT, agentWords(items, world), waiting("Working out what the case costs."), did(run, 3, world)), panel(EVIDENCE, exhibit("3.1", "What the case costs", h("div", { class: "vc-empty" }, waiting("The engine is costing the case.")), "the rule engine."))],
      turn: onwards(run, 3, ctx, ASK[3])
    };
  }
  const c = fp.case || {};
  const nothing = fp.paths?.nothing || {};
  const E = Number(c.E) || 0;
  const financing = E > 0 || Number(nothing.gains_cost_eur_per_year) > 0;
  const claim = financing ? ["Paying early costs ", euro(E), " on these records"] : ["About ", `${int(nothing.gains_per_year || 0)} more exceptions`, " a year if nothing changes"];
  const share14 = hist?.closure_14d?.share ?? c.share14 ?? null;
  const rows = financing
    ? [
      ["Financing cost of paying early", euro(E), `on the case's ${plural(c.n || 0, "record", "records")}: ${euro(Math.max(0, E - (Number(c.unpaid_cost_eur) || 0)))} already paid, which no fix gets back`, true],
      ["Still avoidable", euro(c.unpaid_cost_eur || 0), "the part on lines not yet paid", false],
      ["If nothing changes", `${euro(nothing.gains_cost_eur_per_year || 0)} a year`, `about ${int(nothing.gains_per_year || 0)} new records like these a year at the rate of recent months, each costing what the case's records cost on average`, false],
      ["Orders affected", euro(c.spend_eur || 0), `on ${plural(c.n || 0, "record", "records")}`, false]
    ]
    : [
      ["Orders affected", euro(c.spend_eur || 0), `on ${plural(c.n || 0, "record", "records")}`, false],
      ["If nothing changes", `about ${int(nothing.gains_per_year || 0)} a year`, "more exceptions like these", true],
      ["Financing cost", euro(0), "this kind of error costs no financing", false],
      share14 !== null ? ["Fixed within 14 days today", pct1(share14), "how such exceptions close, from the exception log", false] : null
    ];
  const table = h("div", { class: "vc-table-wrap" }, h("table", { class: "vc-table vc-table--compact cost-table" },
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Figure"), h("th", { scope: "col", class: "vc-num" }, "Value"), h("th", { scope: "col" }, "What it means"))),
    h("tbody", {}, rows.filter(Boolean).map(([label, value, note, point]) => h("tr", { class: point ? "is-point" : "" }, h("th", { scope: "row" }, label), h("td", { class: "vc-num" }, value), h("td", {}, note))))));
  return {
    claim,
    sub: "Every figure here comes from the rule engine, from the case's own records. The AI only explains them.",
    body: [
      panel(AGENT, agentWords(items, world), did(run, 3, world)),
      panel(EVIDENCE, exhibit("3.1", "What the case costs, as the engine works it out", table, `the rule engine over the case's ${plural(c.n || 0, "record", "records")}, with the financing rate in the prototype's parameters; the exception log for how fast such exceptions close.`))
    ],
    turn: onwards(run, 3, ctx, ASK[3])
  };
}

// ---- step 4: Propose ----------------------------------------------------------------------------------

/** A path's figures, row by row, as the engine costs them: the comparison table's cells. */
function optionCells(f, n) {
  const mass = f.id === "A" || f.id === "C";
  const yearly = Number(f.future_avoided_eur_per_year) || 0;
  const now = Number(f.avoided_now_eur) || 0;
  return {
    fixes: `${int(f.closed)} of ${int(n)} records${mass ? "" : ", expected"}`,
    avoids: yearly > 0 && now > 0 ? `${euro(yearly)} a year and ${euro(now)} at once` : yearly > 0 ? `${euro(yearly)} a year` : now > 0 ? `${euro(now)} at once` : "no financing cost (none in this case)",
    prevents: Number(f.prevented_per_year) > 0 ? `about ${int(f.prevented_per_year)} a year, from day ${int(f.prevents_after_days || 0)} after approval` : "nothing new",
    costs: `${euro(f.effort_eur || 0)} one-off; ${mass ? "lines corrected in" : "follow-ups over"} ${plural(f.days || 0, "day", "days")}`
  };
}

function proposeStep(run, ctx) {
  const { world, handlers, ui } = ctx;
  const o = run.options;
  if (!o) {
    return {
      claim: ["Your decision comes ", "next", ""], sub: "The agent prepares the ways to fix it; the engine costs each one.",
      body: [exhibit("4.1", "The ways to fix it", h("div", { class: "vc-empty" }, waiting(run.status === "running" ? "The agent prepares the options." : "No options in this run.")), "the rule engine's fix paths.")],
      turn: onwards(run, 4, ctx, ASK[4]), single: true
    };
  }
  const ok = approved(run);
  const rejected = rejectedIds(run);
  const open = run.status === "running" && run.waiting === "decision";
  const n = o.case?.n || run.alert?.exceptions || 0;
  const rec = o.options.find((x) => x.recommended);
  const nf = o.nothing?.figures || {};
  const atStake = Number(nf.gains_cost_eur_per_year) || 0;
  const nothingStatus = ok ? (ok.nothing ? "approved" : "closed") : "";
  // One column per path and one for doing nothing; the recommended column is the exhibit's point.
  const cols = o.options.map((opt) => ({
    id: opt.id, title: plainText(world, opt.title), desc: plainText(world, opt.description), rec: !!opt.recommended,
    risk: opt.residual_risk ? plainText(world, opt.residual_risk) : "", cells: optionCells(opt.figures || {}, n),
    status: ok ? (ok.decision.option_id === opt.id ? "approved" : rejected.has(opt.id) ? "rejected" : "closed") : rejected.has(opt.id) ? "rejected" : ""
  }));
  cols.push({
    id: "nothing", title: "Do nothing", desc: plainText(world, o.nothing?.note || "The exceptions stay open."), rec: false, risk: "",
    cells: { fixes: `0 of ${int(n)} records`, avoids: atStake > 0 ? `nothing; ${euro(atStake)} a year goes on` : "nothing", prevents: `grows by about ${int(nf.gains_per_year || 0)} exceptions a year`, costs: `${euro(0)} now` },
    status: nothingStatus
  });
  // The exhibit's one point is the recommended path's head; its cells below carry the column's ink (is-rec).
  const point = (c) => (c.rec ? "is-point" : "");
  const recCol = (c) => (c.rec ? "is-rec" : "");
  const actions = (c) => {
    if (c.status === "approved") return h("span", { class: "opt-status" }, icon("check"), c.id === "nothing" ? "Risk accepted" : "Approved");
    if (c.status === "rejected") return h("span", { class: "opt-status" }, "Rejected");
    if (c.status === "closed") return null;
    if (c.id === "nothing") {
      const acceptBtn = h("button", { type: "button", class: "vc-button vc-button--secondary vc-button--sm", dataset: { action: "accept" }, disabled: !open || !(ui.reason || "").trim(), on: { click: () => handlers.onDecide("nothing", "approved", ui.reason.trim()) } }, "Accept the risk");
      const reason = h("input", {
        class: "vc-input", id: "nothing-reason", type: "text", placeholder: "Your reason", disabled: !open, "aria-label": "Why accept the risk? The memo records it.",
        on: { input: (e) => { ui.reason = e.target.value; acceptBtn.disabled = !open || !ui.reason.trim(); } }
      });
      reason.value = ui.reason || "";
      return h("span", { class: "nothing-reason" }, reason, acceptBtn);
    }
    return h("span", { class: "opt-actions" },
      h("button", { type: "button", class: "vc-button vc-button--secondary vc-button--sm", dataset: { action: "approve" }, disabled: !open, on: { click: () => handlers.onDecide(c.id, "approved") } }, "Approve", h("span", { class: "vc-visually-hidden" }, ` path ${c.id}`)),
      h("button", { type: "button", class: "vc-button vc-button--ghost vc-button--sm", dataset: { action: "reject" }, disabled: !open, on: { click: () => handlers.onDecide(c.id, "rejected") } }, "Reject", h("span", { class: "vc-visually-hidden" }, ` path ${c.id}`)));
  };
  // The row names are for screen readers; on screen each column reads top to bottom under its path.
  const row = (label, cell) => h("tr", { "aria-label": label }, cols.map((c) => h("td", { class: recCol(c), dataset: { path: c.id, status: c.status } }, cell(c))));
  const line = (k, v) => h("span", { class: "opt-line" }, h("strong", {}, `${k} `), v);
  const table = h("div", { class: "vc-table-wrap" }, h("table", { class: "vc-table vc-table--compact options-table" },
    h("thead", {}, h("tr", {},
      cols.map((c) => h("th", { scope: "col", class: point(c), dataset: { path: c.id, recommended: c.rec ? "true" : "false", status: c.status } },
        h("span", { class: "opt-letter" }, c.id === "nothing" ? "" : `${c.id} `), c.title,
        c.rec ? h("span", { class: "vc-visually-hidden" }, ", recommended") : null,
        h("span", { class: "opt-call" }, actions(c)))))),
    h("tbody", {},
      row("What it does", (c) => [c.desc, c.risk ? h("small", { class: "opt-risk" }, `Still open: ${c.risk}`) : null]),
      row("What it changes", (c) => [line("Fixes", c.cells.fixes), line("Avoids", c.cells.avoids), c.id === "nothing" ? line("Grows", c.cells.prevents.replace(/^grows /, "")) : c.cells.prevents === "nothing new" ? null : line("Prevents", c.cells.prevents), line("Costs", c.cells.costs)]))));
  let claim;
  if (ok && ok.nothing) claim = ["You accepted the risk: ", atStake > 0 ? `${euro(atStake)} a year` : `${int(n)} records`, atStake > 0 ? " goes on" : " stay open"];
  else if (ok) {
    const f = ok.option?.figures || {};
    const left = Math.max(0, atStake - Math.min(atStake, Number(f.future_avoided_eur_per_year) || 0));
    claim = atStake > 0 ? [`Path ${ok.decision.option_id} leaves `, `${euro(left)} a year`, Number(f.prevents_after_days) > 0 ? ` at stake, from day ${int(f.prevents_after_days)} after approval` : " at stake"] : [`Path ${ok.decision.option_id} fixes `, `${int(f.closed || 0)} of ${int(n)} records`, ""];
  } else claim = atStake > 0 ? [`${cap(spell(o.options.length))} fixes, or keep paying `, `${euro(atStake)} a year`, ""] : [`${cap(spell(o.options.length))} ways to act on `, `${int(n)} records`, ", or leave them"];
  const absent = ["A", "B", "C", "D"].filter((x) => !o.options.some((p) => p.id === x));
  const absentNote = absent.length ? h("p", { class: "options-absent" }, `The engine knows four fix paths, A to D; ${absent.length === 1 ? `path ${absent[0]} does` : `paths ${absent.join(" and ")} do`} not apply to this case.`) : null;
  const hint = h("p", { class: "options-hint" }, `On a narrow screen the table scrolls sideways${rec ? ` and opens on path ${rec.id}, the recommended one` : ""}; swipe to see all ${o.options.length} paths and Do nothing.`);
  const body = [exhibit("4.1", h("span", {}, `The fix paths next to doing nothing, as the engine costs them; the agent recommends path ${rec ? rec.id : ""}`, aiTag(), uncheckedTag(o.unchecked)), [absentNote, hint, table],
    "the rule engine costs each path; the agent chose them and recommends one.", { extra: "options-exhibit" })];
  let turn;
  if (open) {
    turn = {
      ask: rec && rejected.has(rec.id) ? "You rejected the recommended path. Approve another in the table, or accept the risk with a reason." : "Approve a fix or accept the risk. Only your decision moves the figures.",
      actions: rec && !rejected.has(rec.id) ? [h("button", { type: "button", class: "vc-button", id: "btn-decide", dataset: { dqNext: "" }, on: { click: () => handlers.onDecide(rec.id, "approved") } }, icon("check"), `Approve path ${rec.id}`)] : []
    };
  } else if ((ok || run.report) && reachable(run, 5)) {
    turn = { ask: ok ? (ok.nothing ? "Watch the figures top right. Next, the risk memo that records your reason." : ASK[4]) : "Every path was rejected.", actions: [nextButton(4, ctx, ok ? NEXT[4] : "Next: the report")] };
  } else if (ok && run.status === "running") turn = { ask: "The agent is drafting.", actions: [] };
  else turn = onwards(run, 4, ctx, ASK[4]);
  return { claim, sub: "Each fix stands next to doing nothing. A person decides, not the AI.", body, turn, single: true };
}

// ---- step 5: Prepare ----------------------------------------------------------------------------------

function prepareStep(run, ctx) {
  const { world, handlers } = ctx;
  const pending = run.drafts.filter((d) => d.status === "pending").length;
  const approvedDrafts = run.drafts.filter((d) => d.status === "approved").length;
  const ok = approved(run);
  let claim;
  if (run.report) claim = run.report.outcome === "stopped" ? ["Every path was rejected: ", "nothing", " to draft"] : ["Done: ", `${spell(approvedDrafts)} ${approvedDrafts === 1 ? "draft" : "drafts"} approved`, ". Nothing was sent"];
  else if (pending) claim = ["", `${cap(spell(pending))} ${pending === 1 ? "draft waits" : "drafts wait"}`, " for your approval"];
  else if (!ok) claim = ["The drafts come after ", "your decision", ""];
  else claim = ["The agent drafts what ", `path ${ok.decision.option_id}`, " allows"];
  const firstPending = run.drafts.find((d) => d.status === "pending");
  const drafts = run.drafts.map((d, k) => {
    const body = plainText(world, d.body || "");
    const preview = body.split(/\n{2,}/).find((p) => p.trim() && !/^Record \|/.test(p) && !/^(Hello|Dear|Hi)\b[^\n]*,$/.test(p.trim())) || "";
    return h("article", { class: "draft", dataset: { id: d.action_id, kind: d.kind, status: d.status } },
      h("div", { class: "draft-meta" }, h("span", { class: "vc-tag vc-tag--sm" }, KIND_LABELS[d.kind] || d.kind), h("span", {}, `To ${plainText(world, d.recipient || "")}`), aiTag(), uncheckedTag(d.unchecked)),
      h("p", { class: "draft-subject" }, `${k + 1}. ${plainText(world, d.subject)}`),
      h("p", { class: "draft-preview" }, preview),
      h("details", {}, h("summary", {}, "Show the full draft"), renderMarkdown(body)),
      d.status === "pending"
        ? h("div", { class: "draft-actions" },
          h("button", { type: "button", class: "vc-button vc-button--secondary vc-button--sm", dataset: { action: "approve" }, on: { click: () => handlers.onDraft(d.action_id, "approved") } }, "Approve", h("span", { class: "vc-visually-hidden" }, ` draft ${k + 1}`)),
          h("button", { type: "button", class: "vc-button vc-button--ghost vc-button--sm", dataset: { action: "reject" }, on: { click: () => handlers.onDraft(d.action_id, "rejected") } }, "Reject", h("span", { class: "vc-visually-hidden" }, ` draft ${k + 1}`)))
        : h("p", { class: "draft-status" }, d.status === "approved" ? "Approved by you. Not sent: this page has no email or ERP (enterprise resource planning) connection." : "Rejected by you"));
  });
  const draftEx = exhibit("5.1", run.report?.outcome === "stopped" ? "Nothing drafted: every path was rejected" : firstPending || !drafts.length ? "What the agent drafted, waiting for a person" : "What the agent drafted, decided by you", drafts.length ? h("div", { class: "drafts" }, drafts) : h("div", { class: "vc-empty" }, (run.report?.outcome === "stopped" ? h("p", { class: "step-wait" }, "Every path was rejected, so the agent drafts nothing.") : waiting(ok ? "Drafting." : "Decide in Propose first."))),
    run.report?.outcome === "stopped" ? "the audit log, which records each path you rejected." : "drafted by the AI from the engine's figures and the case's records; the audit log records who approved what.");
  const body = [panel(AGENT, draftEx)];
  if (run.report) {
    body.push(panel(EVIDENCE, exhibit("5.2", "The report, ready to save or print", buildReport(run, world, ctx.scenario.title), "the run's audit log and the engine's figures; the summary is the AI's words.", { extra: "report-exhibit" })));
  } else body.push(panel(EVIDENCE, exhibit("5.2", "The report", h("div", { class: "vc-empty" }, run.status === "running" && !pending ? waiting("The agent is still at work.") : h("p", { class: "step-wait" }, pending ? "The report follows your approvals." : "This run ended without a report.")), "the run's audit log.")));
  let turn;
  if (run.report) {
    turn = {
      ask: "Every decision is in the audit log. Nothing left this page.",
      actions: [
        h("button", { type: "button", class: "vc-button", id: "btn-report-pdf", on: { click: () => handlers.onPrintReport() } }, icon("download"), "Save as PDF"),
        h("button", { type: "button", class: "vc-button vc-button--secondary", id: "btn-report-html", on: { click: () => handlers.onDownloadReport() } }, "Download report"),
        h("button", { type: "button", class: "vc-button vc-button--secondary", id: "btn-audit", on: { click: () => handlers.onDownloadAudit() } }, "Download audit log"),
        restartButton(ctx)
      ]
    };
  } else if (firstPending) {
    const k = run.drafts.indexOf(firstPending) + 1;
    turn = {
      ask: "Approve or reject each draft. Approving sends nothing; the report follows.",
      actions: [h("button", { type: "button", class: "vc-button", id: "btn-approve-draft", dataset: { dqNext: "" }, on: { click: () => handlers.onDraft(firstPending.action_id, "approved") } }, icon("check"), `Approve draft ${k} of ${run.drafts.length}`)]
    };
  } else turn = onwards(run, 5, ctx, ASK[5]);
  const sub = run.report?.outcome === "stopped" ? "With every path rejected, the agent drafts nothing. The audit log records each decision." : approved(run)?.nothing ? `With the risk accepted, the agent drafts only the memo that records it, and nothing leaves the page: ${run.drafts.some((d) => d.status === "rejected") ? "you rejected it, and the audit log records that." : "a person approves it, and the audit log records it."}` : "The agent drafts only what the approved path allows, and nothing leaves the page: a person approves each draft, and the audit log records it.";
  return { claim, sub, body, turn };
}
