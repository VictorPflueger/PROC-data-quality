// The presenter: the stepper in the band, the claim, the exhibits, the decision bar and the four key
// figures, driven by the run events of whichever producer runs (the simulation player or the live agent).
// The key figures answer first: the case's script runs once in the background through the same tools, so
// the first screen shows what is at stake before anything runs. A simulation goes as far as it can at once
// and waits where a person decides. Nothing moves on by itself: every step opens by a click on the bar's
// action or a step in the band, an arrow key or a clicker (PageDown and PageUp), or ?step=. A live run fills
// the steps as it goes; the page still waits for the presenter to move on.

import { bus, newRunId } from "./events.js";
import { emptyRun, applyEvent, STEPS, approved } from "./run_model.js";
import { viewStep } from "./steps_view.js";
import { writeOutShortForms, markRecordNames, recordNames } from "./shortforms.js";
import { createKpis, previewOf } from "./kpis.js";
import { createSimulationPlayer } from "./simulation.js";
import { createLiveAgent } from "./agent.js";
import { createEstimator } from "./estimate.js";
import { buildSystemPrompt, buildOpeningMessage } from "./prompt.js";
import { createToolbox, toolDefinitions } from "./tools.js";
import { createHumanQueue } from "./human.js";
import { runScript } from "./sim_script.js";
import { resetAudit, buildAuditExport, auditFileName } from "./audit.js";
import { downloadText, h } from "./dom.js";
import { euro, euroCents, int } from "./format.js";
import { leadFacts } from "./facts.js";
import { plainText } from "./plain.js";
import { MODELS, DEFAULT_MODEL, UI, APP } from "./config.js";
import { PARAMS } from "./params.js";
import { appToday } from "./clock.js";
import { openLiveDialog } from "./live_dialog.js";
import { forgetKey } from "./keystore.js";

const slugOf = (id) => id.replace(/^SC-/, "").toLowerCase();
const longDate = () => appToday().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export async function initApp() {
  const world = window.WORLD;
  let names = null; // record names that carry a short form (js/shortforms.js), worked out once
  const scenarios = window.SCENARIOS || [];
  const byId = (id) => scenarios.find((s) => s.id === id);
  const params = new URLSearchParams(location.search);
  const fromSlug = (slug) => scenarios.find((s) => slugOf(s.id) === String(slug || "").toLowerCase())?.id || null;

  const stage = document.getElementById("stage");
  const stepsEl = document.getElementById("steps");
  const claimEl = document.getElementById("claim");
  const claimSub = document.getElementById("claim-sub");
  const turnAsk = document.getElementById("turn-ask");
  const turnActions = document.getElementById("turn-actions");
  const stop = document.getElementById("btn-stop");
  const modeTag = document.getElementById("mode-tag");
  const liveNotice = document.getElementById("live-notice");
  const announce = document.getElementById("announce");
  const kpis = createKpis(document.querySelector(".vc-figures"));
  const player = createSimulationPlayer();
  const agent = createLiveAgent({ onKeyRejected: () => forgetKey() });

  const state = {
    scenarioId: fromSlug(params.get("case")) || UI.defaultScenario,
    step: 0,
    run: emptyRun(),
    estimator: null,
    estimate: null,
    scanWall: null,
    decisionWall: null,
    deepLink: null,
    modelId: DEFAULT_MODEL,
    previews: new Map(),
    attention: false,
    ui: { reason: "", review: null, open: new Set() }
  };
  const params0 = Number(params.get("step"));
  const linked = Number.isInteger(params0) && params0 >= 1 && params0 <= 5;

  // The guide opens by itself in a new tab (vici.js) and closes on the first screen, which waits for the
  // person: Start the agent starts the run.

  // ---- the stepper in the band ----------------------------------------------------------------------
  const stepButtons = STEPS.map((s) => {
    const hint = h("span", { class: "vc-step__hint" });
    // Vici hides the hints on the band; whose turn it is still reaches a screen reader.
    const turnText = h("span", { class: "vc-visually-hidden" });
    const b = h("button", { type: "button", class: "vc-step__button", dataset: { step: String(s.n) }, on: { click: () => go(s.n) } },
      h("span", { class: "vc-step__marker" }, String(s.n)),
      h("span", { class: "vc-step__label" }, s.name, hint), turnText);
    const li = h("li", { class: "vc-step", dataset: { step: s.id } }, b);
    stepsEl.append(li);
    return { li, b, hint, turnText };
  });

  const maxStep = () => (state.run.status === "idle" ? 0 : Math.max(1, state.run.reached));

  function renderStepBar() {
    const run = state.run;
    const max = maxStep();
    stepButtons.forEach(({ li, b, hint, turnText }, n) => {
      const current = n === state.step;
      const done = n < state.step && n <= max;
      li.classList.toggle("vc-step--current", current);
      li.classList.toggle("vc-step--done", done);
      if (current) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      b.disabled = n > max;
      let turn = "";
      if (n === 0 && run.status === "idle") turn = "Your turn";
      if (n === 2 && run.waiting === "review") turn = "Your review";
      if (n === 4 && run.waiting === "decision") turn = "Your decision";
      if (n === 5 && run.waiting === "approvals") turn = "Your approval";
      li.dataset.turn = turn ? "yours" : "";
      hint.textContent = turn || (n > 0 && n <= max && run.status !== "idle" ? stepHint(n) : "");
      turnText.textContent = turn ? `, ${turn}` : "";
    });
    const live = run.mode === "live";
    stop.hidden = !(live && run.status === "running");
    liveNotice.hidden = !live;
    modeTag.dataset.mode = live ? "live" : "simulation";
    modeTag.classList.toggle("vc-tag--solid", live);
    modeTag.textContent = live ? "LIVE" : "SIMULATION";
    document.getElementById("tip-mode").textContent = live
      ? `Claude${run.model ? ` ${run.model}` : ""} runs on your key; the engine computes every figure and nothing is sent.`
      : "A scripted run of the agent through the real rules and engine: no model is called. Run it live, on the first screen, calls Claude with your own key.";
  }

  function stepHint(n) {
    const run = state.run;
    if (n === 1) return run.scans.length ? "scanned" : "";
    if (n === 2) return run.alert ? "case found" : "";
    if (n === 3) return run.items.some((x) => x.name === "dq_fix_paths" && x.ok) ? "costed" : "";
    if (n === 4) return approved(run) ? "decided" : "";
    if (n === 5) return run.report ? "done" : "";
    return "";
  }

  // ---- rendering --------------------------------------------------------------------------------------
  let frame = 0;
  function scheduleRender() {
    if (frame) return;
    frame = requestAnimationFrame(() => { frame = 0; render(); });
  }

  const ctx = {
    world, scenarios, ui: state.ui,
    get scenario() { return byId(state.scenarioId) || scenarios[0]; },
    get preview() { return state.previews.get(state.scenarioId) || null; },
    handlers: {
      onStart: (mode) => start(mode),
      onGo: (n) => go(n),
      onNext: (n) => go(n, { keep: true }),
      onCase: (id) => chooseCase(id),
      onDecide: (optionId, decision, note) => decide(optionId, decision, note),
      onDraft: (actionId, decision) => bus.emit("action_decision", { action_id: actionId, decision, by: "user" }),
      onReview: (reviewId, decisions) => bus.emit("confirmation_decision", { review_id: reviewId, decisions, by: "user" }),
      onRerender: () => render(),
      onDownloadAudit: () => downloadText(auditFileName(), buildAuditExport()),
      onPrintReport: () => { const r = document.getElementById("dq-report"); if (r && window.Vici?.report) window.Vici.report.print(r); },
      onDownloadReport: () => {
        const r = document.getElementById("dq-report");
        if (r && window.Vici?.report) downloadText(auditFileName().replace(/\.json$/, ".html").replace(/audit/, "report"), window.Vici.report.html(r, { title: `${APP.name}: report` }), "text/html");
      },
      onRestart: () => (state.run.mode === "live" ? reset(0) : start("simulation"))
    }
  };

  let lastStep = -1;
  let lastClaim = "";
  function render() {
    renderStepBar();
    // Keep focus, open drafts and scroll positions across a re-render of the same step.
    const active = document.activeElement;
    const main = document.getElementById("main");
    const focusKey = active && main.contains(active) ? keyOf(active) : null;
    const sameStep = lastStep === state.step;
    const scrolls = sameStep ? [stage, ...stage.querySelectorAll(".panel, .drafts")].map((el) => el.scrollTop) : [];
    const open = new Set([...stage.querySelectorAll("details[open]")].map((d) => d.closest("[data-id]")?.dataset.id).filter(Boolean));
    const view = viewStep(state.step, state.run, ctx);
    drawClaim(view.claim);
    if (claimSub.textContent !== view.sub) claimSub.textContent = view.sub;
    stage.replaceChildren(...view.body.filter(Boolean));
    stage.dataset.step = String(state.step);
    stage.classList.toggle("is-single", !!view.single);
    turnAsk.textContent = view.turn.ask;
    turnActions.replaceChildren(...view.turn.actions.filter(Boolean));
    for (const d of stage.querySelectorAll("details")) {
      const id = d.closest("[data-id]")?.dataset.id;
      if (id && (open.has(id) || state.ui.open.has(id))) d.open = true;
      d.addEventListener("toggle", () => { if (!id) return; if (d.open) state.ui.open.add(id); else state.ui.open.delete(id); });
    }
    if (sameStep) [stage, ...stage.querySelectorAll(".panel, .drafts")].forEach((el, i) => { if (scrolls[i]) el.scrollTop = scrolls[i]; });
    if (focusKey) {
      const target = findByKey(focusKey);
      if (target && !target.disabled) target.focus({ preventScroll: true });
      else if (target || !main.contains(document.activeElement)) main.focus({ preventScroll: true });
    }
    lastStep = state.step;
    renderKpis();
    markRecordNames(document.getElementById("main"), names || (names = recordNames(world)));
    writeOutShortForms(document.getElementById("main"));
    // On a narrow screen the comparison opens on the recommended path, not on path A.
    const recTh = document.querySelector('.options-table th[data-recommended="true"]');
    const wrap = recTh?.closest(".vc-table-wrap");
    if (wrap && wrap.scrollWidth > wrap.clientWidth + 4) wrap.scrollLeft = Math.max(0, recTh.offsetLeft - 8);
  }

  /** The claim: its words, with its figure under the highlighter (Vici.figure draws it when it changes). */
  function drawClaim([before, figure, after]) {
    const key = `${before}|${figure}|${after}`;
    if (key === lastClaim) return;
    lastClaim = key;
    const mark = figure ? h("mark", {}, figure) : null;
    claimEl.replaceChildren(before, ...(mark ? [mark] : []), after);
  }

  const keyOf = (el) => el.id ? `#${el.id}` : el.dataset.action ? `${el.closest("[data-path],[data-id],[data-line]")?.dataset.path || el.closest("[data-id]")?.dataset.id || el.closest("[data-line]")?.dataset.line || ""}|${el.dataset.action}` : null;
  const findByKey = (key) => {
    if (key.startsWith("#")) return document.getElementById(key.slice(1));
    const [where, action] = key.split("|");
    return [...stage.querySelectorAll(`[data-action="${action}"]`)].find((b) => {
      const box = b.closest("[data-path],[data-id],[data-line]");
      return box && (box.dataset.path === where || box.dataset.id === where || box.dataset.line === where);
    }) || null;
  };

  function renderKpis() {
    kpis.render(state.run, { world, preview: state.previews.get(state.scenarioId) || null, estimate: state.estimate, scanWall: state.scanWall, decisionWall: state.decisionWall, untimed: state.untimed || false, now: performance.now() });
  }

  // ---- attention: where the page waits for the person -------------------------------------------------
  // The page never moves on by itself. Where it waits for a click, the bar's primary action draws the eye
  // (Vici's vc-attention) after six seconds without a click, a key or a scroll; any of them calms it again.
  const QUIET_MS = 6000;
  let quiet = 0;
  const covered = () => !!document.querySelector("dialog[open]");
  const primary = () => turnActions.querySelector(".vc-button:not(.vc-button--secondary):not(.vc-button--ghost)");
  function calm() {
    state.attention = false;
    primary()?.classList.remove("vc-attention");
  }
  function armAttention() {
    clearTimeout(quiet);
    calm();
    quiet = setTimeout(() => {
      const cta = primary();
      if (!cta || cta.disabled || covered()) return;
      state.attention = true;
      cta.classList.add("vc-attention");
    }, QUIET_MS);
  }
  for (const type of ["pointerdown", "keydown", "wheel"]) document.addEventListener(type, () => armAttention(), { capture: true, passive: true });

  // ---- navigation -------------------------------------------------------------------------------------
  /** Shows step n: always a person's click, key or link. */
  function go(n, { focus = true } = {}) {
    if (state.run.status === "idle" && n > 0) { begin("simulation", n); return; }
    const target = Math.max(0, Math.min(maxStep(), n));
    state.step = target;
    syncUrl();
    render();
    announce.textContent = `Step ${state.step} of 5, ${STEPS[state.step].name}: ${claimEl.textContent}.`;
    armAttention();
    if (focus) claimEl.setAttribute("tabindex", "-1");
    if (focus) claimEl.focus({ preventScroll: true });
  }
  stop.addEventListener("click", () => agent.abort("Stopped by the presenter."));
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (document.querySelector("dialog[open]")) return;
    const t = e.target;
    if (t && (t.closest("input, textarea, select, [contenteditable]"))) return;
    // A presentation clicker sends the arrow keys or PageDown and PageUp.
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); go(state.step + 1); }
    if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(state.step - 1); }
  });

  function syncUrl() {
    const u = new URL(location.href);
    u.searchParams.set("case", slugOf(state.scenarioId));
    // The approved path rides in the link, so a reload or a shared link replays the person's choice. A
    // decision that cannot be replayed (accepting the risk needs its reason; every path rejected) links back
    // to Propose with the decision open, never to a path the person did not choose.
    const ok = approved(state.run);
    const refused = !ok?.option && (ok?.nothing || state.run.decisions.some((d) => d.decision === "rejected"));
    const step = refused ? Math.min(state.step, 4) : state.step;
    if (step > 0) u.searchParams.set("step", String(step)); else u.searchParams.delete("step");
    if (ok && !ok.nothing) u.searchParams.set("path", ok.decision.option_id); else if (!state.linkDecision) u.searchParams.delete("path");
    history.replaceState(null, "", u);
  }

  // ---- runs ---------------------------------------------------------------------------------------------
  function stopCurrent(reason) {
    if (player.isActive()) player.abort(reason);
    if (agent.isActive()) agent.abort(reason);
  }

  function reset(step = 0) {
    stopCurrent("Reset by the presenter.");
    bus.endRun();
    resetAudit();
    state.run = emptyRun();
    state.estimator = null;
    state.estimate = null;
    state.scanWall = null;
    state.decisionWall = null;
    state.ui.reason = "";
    state.ui.review = null;
    state.ui.open.clear();
    state.step = step;
    syncUrl();
    render();
  }

  async function chooseCase(id) {
    if (!byId(id)) return;
    state.scenarioId = id;
    reset(0);
    await previewFor(byId(id));
    render();
  }

  /** Start the agent plays the case from Spot; Run it live asks for the key first. */
  async function start(mode, toStep = 1) {
    if (mode === "live") {
      const ok = await openLiveDialog({ modelId: state.modelId });
      if (!ok) return;
      state.modelId = ok.modelId;
      begin(mode, toStep);
      return;
    }
    begin(mode, toStep);
  }

  function begin(mode, toStep = 1) {
    reset(0);
    const sc = byId(state.scenarioId);
    const script = window.SIM_RUNS?.[sc.id];
    const model = MODELS.find((m) => m.id === state.modelId) || MODELS[0];
    const run_id = newRunId();
    bus.beginRun({ run_id, mode });
    state.estimator = mode === "simulation"
      ? createEstimator({ system: buildSystemPrompt({ today: longDate() }), tools: toolDefinitions(), opening: buildOpeningMessage({ entry: "scenario", tip: sc.tip }), modelId: DEFAULT_MODEL })
      : null;
    state.step = Math.max(1, Math.min(toStep, 5));
    state.deepLink = state.step > 1 ? state.step : null;
    state.untimed = false; // set once a link takes the decision itself (below)
    // What the link decides once the options are on screen: the path it carries (from Propose on), or the
    // recommended path for a link to Prepare without one. Read once, at the start of this run.
    const linkPath = String(params.get("path") || "").toUpperCase();
    state.linkDecision = mode === "simulation" && state.step >= 4 && linkPath ? linkPath : mode === "simulation" && state.step >= 5 ? "recommended" : null;
    bus.emit("run_start", {
      run_id, mode, entry: "scenario", title: `Case ${sc.n}: ${sc.title}`, scenario_id: sc.id, tip: sc.tip,
      params: { ...PARAMS }, params_changed: [],
      model: mode === "live" ? model.id : null, model_label: mode === "live" ? model.label : null,
      ...(mode === "simulation" ? { sim_source: script?.source || "authored" } : {})
    });
    if (mode === "simulation") {
      if (!script) {
        bus.emit("notice", { level: "error", text: `No simulation script for “${sc.title}”. Check that data/sim_runs.js is complete.` });
        bus.emit("run_end", { status: "error", reason: "No simulation script for this case." });
        return;
      }
      player.play(script);
    } else {
      agent.run({ entry: "scenario", tip: sc.tip, modelId: model.id, params: PARAMS });
    }
    state.step = Math.min(state.step, maxStep());
    syncUrl();
    render();
    announce.textContent = `${sc.title}, step ${state.step} of 5, ${STEPS[state.step].name}: ${claimEl.textContent}.`;
    claimEl.setAttribute("tabindex", "-1");
    claimEl.focus({ preventScroll: true });
  }

  function decide(optionId, decision, note) {
    const o = state.run.options;
    if (!o || state.run.waiting !== "decision") return;
    const opt = o.options.find((x) => x.id === optionId);
    bus.emit("option_decision", {
      option_id: optionId, option_label: optionId === "nothing" ? "Do nothing (accept the risk)" : `${optionId}: ${opt?.title || ""}`,
      options_seq: o.options_seq, decision, by: "user", ...(note ? { note } : {})
    });
    if (!state.deepLink) syncUrl(); // the link carries the decision at once, so a reload keeps it
  }

  // ---- run events -------------------------------------------------------------------------------------
  bus.onAny((ev) => {
    if (ev.type !== "run_start" && !state.run.runId) return;
    applyEvent(state.run, ev);
    feedEstimate(ev);
    if (ev.type === "board_update" && ev.payload?.scan && state.scanWall === null) state.scanWall = performance.now();
    if (ev.type === "option_decision" && state.decisionWall === null) {
      // The clock stops at the decision: an approval, or the last fix path rejected, which leaves nothing to draft.
      const fixIds = (state.run.options?.options || []).map((o) => o.id).filter((id) => id !== "nothing");
      const rejected = new Set([...state.run.decisions.filter((d) => d.decision === "rejected").map((d) => d.option_id), ev.payload?.decision === "rejected" ? ev.payload.option_id : null]);
      if (ev.payload?.decision === "approved" || (fixIds.length && fixIds.every((id) => rejected.has(id)))) state.decisionWall = performance.now();
    }
    if (ev.type === "notice" && ev.payload?.level && ev.payload.level !== "info") showBanner({ level: ev.payload.level, text: plainText(world, ev.payload.text) });
    if (ev.type === "run_end" && ["error", "incomplete", "aborted"].includes(ev.payload?.status) && !/Reset by the presenter/.test(ev.payload?.reason || "")) {
      showBanner({ level: ev.payload.status === "error" ? "error" : "warn", title: ev.payload.status === "aborted" ? "Run stopped" : "The run ended early", text: ev.payload.reason || "The agent did not finish the workflow." });
    }
    // A deep link replays the path it carries (?step=4&path=C, after a reload on Propose too); a link to
    // Prepare without one takes the recommended path.
    if (state.linkDecision && ev.type === "options" && state.run.mode === "simulation") {
      const wanted = state.linkDecision;
      state.linkDecision = null;
      const ids = (ev.payload.options || []).map((o) => o.id || o.path);
      const pick = ids.includes(wanted) ? wanted : ev.payload.recommended;
      // Without a path in the link, the link itself picks the recommended path: the report says so.
      if (!ids.includes(wanted)) state.run.decidedByLink = true; else state.run.replayedFromLink = true;
      state.untimed = state.run.decidedByLink ? "link" : "replay"; // no wait is timed on a replayed decision
      queueMicrotask(() => decide(pick, "approved"));
    }
    // A link cannot redo a review of AI suggestions: it stops there and says so.
    if (state.deepLink && state.deepLink > 2 && state.run.waiting === "review" && state.run.mode === "simulation") {
      state.step = 2; state.deepLink = null; state.linkDecision = null; syncUrl();
      state.reviewBanner = showBanner({ level: "info", text: "The link reopened the review of the AI's suggestions. Decide them again to go on; the link cannot make that review for you.", timeout: 0 });
    }
    // Once the review is decided, the notice that asked for it has done its job.
    if (state.reviewBanner && state.run.review?.decision) { state.reviewBanner.remove(); state.reviewBanner = null; }
    if (state.deepLink && state.run.reached >= state.deepLink) { state.step = state.deepLink; state.deepLink = null; syncUrl(); }
    // Live too, the page never moves by itself: when the agent reaches the next step, the step's Next
    // button appears and the presenter moves on.
    scheduleRender();
  });

  function feedEstimate(ev) {
    const est = state.estimator;
    if (!est || state.run.mode !== "simulation") return;
    const p = ev.payload || {};
    if ((ev.type === "reasoning" || ev.type === "narration") && p.done) est.text(p.text);
    else if (ev.type === "tool_call") est.toolCall(p.name, p.input);
    else if (ev.type === "tool_result") est.toolResult(p.result);
    else if (ev.type === "run_end") est.finish();
    else return;
    state.estimate = est.snapshot();
  }

  // ---- answer first: each case worked out once in the background ------------------------------------
  /**
   * Runs a case's script once, as the simulation will play it, through the same tools and with the
   * recommended path approved: the figures the first screen shows before anything runs, and the
   * session-cost estimate. Cached per case.
   */
  async function previewFor(sc) {
    if (!sc) return null;
    if (state.previews.has(sc.id)) return state.previews.get(sc.id);
    const script = window.SIM_RUNS?.[sc.id];
    let out = null;
    try {
      const human = createHumanQueue();
      const got = { alert: null, fixPaths: null, options: null };
      const est = createEstimator({ system: buildSystemPrompt({ today: longDate() }), tools: toolDefinitions(), opening: buildOpeningMessage({ entry: "scenario", tip: sc.tip }) });
      const toolbox = createToolbox({
        world, mode: "simulation", today: appToday(), params: PARAMS, onPhase: () => {}, waitFor: (k, t) => human.waitFor(k, t),
        emit: (type, p) => {
          if (type === "alert") got.alert = p;
          if (type === "options") { got.options = p; queueMicrotask(() => human.push({ type: "option_decision", payload: { options_seq: p.options_seq, option_id: p.recommended, decision: "approved", by: "user" } })); }
          if (type === "confirmation_request") queueMicrotask(() => human.push({ type: "confirmation_decision", payload: { review_id: p.review_id, by: "user", decisions: p.items.map((it) => ({ line_id: it.line_id, decision: "approved" })) } }));
          if (type === "action_draft") queueMicrotask(() => human.push({ type: "action_decision", payload: { action_id: p.action_id, decision: "approved", by: "user" } }));
        }
      });
      await runScript(script, {
        world, toolbox,
        hooks: {
          think: (t) => est.text(t), say: (t) => est.text(t),
          toolCall: (id, name, input) => est.toolCall(name, input),
          toolResult: (id, name, o) => { est.toolResult(o.result); if (name === "dq_fix_paths" && o.result && !o.isError) got.fixPaths = o.result; }
        }
      });
      est.finish();
      const estimate = est.snapshot();
      out = { ...previewOf({ world, alert: got.alert, fixPaths: got.fixPaths, estimate }), options: got.options };
    } catch (e) {
      console.warn("[Data Quality Agent] the case's figures could not be worked out in advance:", e);
    }
    state.previews.set(sc.id, out);
    return out;
  }

  /** The guide's figures: the default case, from the same run and the engine's frozen references. */
  function fillGuide(pre) {
    const lead = byId(UI.defaultScenario);
    const ref = window.REFERENCE_CASES?.cases?.[UI.defaultScenario];
    const script = window.SIM_RUNS?.[UI.defaultScenario];
    if (!lead || !ref || !script) return;
    const f = leadFacts(world, ref, script);
    const root = (script.steps || []).find((s) => s.tool === "ui_report_alert")?.input?.root_cause || "";
    const set = (key, text) => document.querySelectorAll(`[data-fig="${key}"]`).forEach((el) => { el.textContent = text; });
    set("lead.tip", `“${lead.tip}”`);
    set("lead.found", `${int(f.n)} order lines worth ${euro(f.spend)}. ${plainText(world, root)}`);
    set("lead.choice", f.yearly > 0
      ? `Fix the lines and the cause for ${euro(f.effort)} one-off, or keep paying about ${euro(f.yearly)} a year`
      : `Fix them for ${euro(f.effort)} one-off, or leave them`);
    set("lead.n", int(f.n));
    set("lead.spend", euro(f.spend));
    set("lead.age", `${int(f.oldestDays)} days`);
    set("lead.past", euro(f.past));
    set("lead.yearly", euro(f.yearly));
    set("lead.left", euro(Math.max(0, f.yearly - Math.min(f.yearly, f.avoided))));
    set("lead.path", f.path || "the recommendation");
    set("lead.fixed", `${int(f.fixed)} of ${int(f.n)}`);
    set("lead.session", pre?.estimateEur != null ? euroCents(pre.estimateEur) : "a few cents");
  }

  // ---- start ----------------------------------------------------------------------------------------------
  const [leadPre] = await Promise.all([previewFor(byId(UI.defaultScenario)), previewFor(byId(state.scenarioId))]);
  fillGuide(leadPre);
  if (!params.has("case")) syncUrl();
  render();
  // A link to a step opens it; otherwise the first screen waits for Start. The clock of Detection to
  // decision does not tick on screen: it shows the time measured at each click and stops at the decision.
  if (linked) begin("simulation", params0);
  armAttention();

  return { state, start, go, reset };
}

/** A banner at the top of the stage (info, warn or error), dismissible, timed for info and warnings. */
export function showBanner({ level = "info", title = "", text = "", timeout = level === "error" ? 0 : 9000 } = {}) {
  const stack = document.getElementById("banners");
  if (!stack) return null;
  const tone = level === "error" ? "vc-alert--danger" : level === "warn" ? "vc-alert--warning" : "vc-alert--neutral";
  const close = h("button", { class: "vc-icon-button", type: "button", "aria-label": "Dismiss" }, h("span", { class: "vc-icon vc-icon--close", "aria-hidden": "true" }));
  const el = h("div", { class: ["vc-alert", tone], role: level === "error" ? "alert" : "status" },
    h("span", { class: `vc-icon vc-icon--${level === "info" ? "info" : "warning"}`, "aria-hidden": "true" }),
    h("div", { class: "vc-alert__body" }, title ? h("p", { class: "vc-alert__title" }, title) : null, h("p", {}, text)),
    close);
  close.addEventListener("click", () => el.remove());
  stack.append(el);
  if (timeout) setTimeout(() => el.remove(), timeout);
  return el;
}
