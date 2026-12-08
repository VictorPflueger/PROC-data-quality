// Plain words for the screen. The engine, the tools and the agent work with ids (user U190, company
// code 2000, supplier 80001, field payment_terms_days); a viewer should read names, cities and words.
// These helpers turn ids into what a person would say, without changing a figure. Pure apart from the
// world they are given, so the tests run them in Node.

import { indexOf } from "./erp.js";
import { ruleById } from "./rules.js";
import { dateOfDay, dayLabel } from "./format.js";

const FIELDS = {
  payment_terms_days: "payment terms (days)",
  contract_id: "contract",
  material_group: "material group",
  requester: "requester",
  created_by: "created by",
  vat_id: "VAT number",
  bank_country: "bank country"
};

/** "James P." for a person; "the Indirect team's buying profile" for an account without a name. */
export function personName(world, id) {
  const u = indexOf(world).users.get(String(id));
  if (!u) return String(id || "");
  return u.name || `the ${teamOf(u)} team's ${u.role}`;
}

/** "Indirect" from the team "Indirect, Birmingham". */
const teamOf = (u) => String(u.team || "").split(",")[0].trim();

/** "James P., buyer, Indirect, Birmingham". */
export function personLine(world, id) {
  const u = indexOf(world).users.get(String(id));
  if (!u) return String(id || "");
  return `${u.name || `Shared ${u.role}`}, ${u.name ? `${u.role}, ` : ""}${u.team}`;
}

/** The city of a company code or plant: "Birmingham". */
export function placeName(world, kind, id) {
  const ix = indexOf(world);
  const rec = kind === "company_code" ? ix.companyCodes.get(String(id)) : ix.plants.get(String(id));
  if (!rec) return null;
  return kind === "company_code" ? rec.city.replace(/ am Main$/, "") : rec.name;
}

/** "Lumen Labware" for supplier 80001. */
export function supplierName(world, id) {
  const s = indexOf(world).suppliers.get(String(id));
  if (!s?.name) return null;
  // Two accounts under one name ("Sino MRO GmbH") are told apart by when each was opened.
  const twin = (world.suppliers || []).some((x) => x !== s && x.name === s.name);
  return twin && Number.isFinite(s.created_day) ? `${s.name} (account opened ${MONTH_YEAR.format(dateOfDay(s.created_day))})` : s.name;
}
const money = (v) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(Number(v) || 0);
const MONTH_YEAR = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

/** "the Lumen Labware contract" for contract 4600000101; with its group when the supplier has more than one. */
export function contractName(world, id) {
  const ix = indexOf(world);
  const k = ix.contracts.get(String(id));
  if (!k) return null;
  const supplier = supplierName(world, k.supplier) || "supplier's";
  const many = (world.contracts || []).filter((x) => x.supplier === k.supplier).length > 1;
  return `the ${supplier} contract${many && k.material_group ? ` for ${k.material_group}` : ""}`;
}

/** "Payment terms too short" for DQ-07. */
export const ruleName = (id) => ruleById(id)?.name || id;

// The names a viewer reads: on the honeycomb's cells and wherever the agent's words or the report name a
// rule. Short enough for a cell; the codes (DQ-01 to DQ-15) stay inside the engine and the tools.
const LABELS = {
  "DQ-01": "Contract not referenced", "DQ-02": "Material group missing", "DQ-03": "Group differs from master",
  "DQ-04": "Requester missing", "DQ-05": "Requester had left", "DQ-06": "Payment terms missing",
  "DQ-07": "Payment terms too short", "DQ-08": "Blocked supplier", "DQ-09": "No terms in company code",
  "DQ-10": "VAT number wrong or missing", "DQ-11": "Bank missing or foreign", "DQ-12": "Duplicate supplier",
  "DQ-13": "Material without group", "DQ-14": "Contract owner gone", "DQ-15": "Contract not valid"
};
/** The rule's name as the screen shows it: "Payment terms too short" for DQ-07. */
export const ruleLabel = (id) => LABELS[id] || ruleName(id);

/** The scope of a scan or grouping in words: "Birmingham", "the Lyon plant", "all data". */
export function scopeText(world, filters) {
  const parts = [];
  for (const f of Array.isArray(filters) ? filters : []) {
    if (!f || !Array.isArray(f.values)) continue;
    if (f.key === "company_code") parts.push(f.values.map((v) => placeName(world, "company_code", v) || `company code ${v}`).join(" and "));
    else if (f.key === "plant") parts.push(f.values.map((v) => `the ${placeName(world, "plant", v) || v} plant`).join(" and "));
    else if (f.key === "supplier") parts.push(f.values.map((v) => supplierName(world, v) || `supplier ${v}`).join(" and "));
    else if (f.key === "onboarding_channel") parts.push(f.values.map((v) => `suppliers onboarded by ${v}`).join(" and "));
    else parts.push(f.values.join(" and "));
  }
  return parts.length ? parts.join(", ") : "all the data";
}

/**
 * A text the agent or the engine wrote, with ids turned into names: user ids into people, company
 * codes and plants into cities, supplier numbers into names, field names into words. Figures stay as
 * they are. A city already named in the same sentence keeps the code, so "Birmingham is company code
 * 2000" does not turn into "Birmingham is Birmingham".
 */
export function plainText(world, text) {
  if (!text) return "";
  const ix = indexOf(world);
  let out = String(text);
  // A sentence that only gives a place's code ("Birmingham is company code 2000.") says nothing to a
  // viewer: it goes. Its tail stays where one follows ("Lyon is plant 3010, and a missing …").
  out = out.replace(/(^|[.!?]\s+|\n)([A-Z][\p{L}-]+(?: [A-Z][\p{L}-]+)*) is (company code|plant) (\d{4})(\.\s*|, and )/gu, (m, lead, place, kind, id, tail) => {
    const name = placeName(world, kind === "plant" ? "plant" : "company_code", id);
    if (name !== place) return m;
    return tail.startsWith(",") ? `${lead}${"\u0000"}` : lead;
  }).replace(/\u0000(.)/g, (m, c) => c.toUpperCase());
  // Rule codes become the rule's name.
  out = out.replace(/\b(?:rule )?(DQ-\d{2})\b/g, (m, id) => (LABELS[id] ? `${m.startsWith("rule ") ? "the rule " : ""}‘${LABELS[id]}’` : m));
  // "(supplier 80001)" after the supplier's own name is noise: drop it.
  out = out.replace(/\s*\(supplier (\d{5})\)/g, (m, id) => (ix.suppliers.has(id) ? "" : m));
  // Codes of the material taxonomy ("MRO-LUBE") and material keys ("material master M10009") by name.
  out = out.replace(/(?<![\p{L}\p{N}-])([A-Z]{2,6}(?:-[A-Z]{2,8})?)(?![\p{L}\p{N}-])/gu, (m, code) => ix.taxonomy.get(code)?.name || m);
  out = out.replace(/\b(?:(material master|material) )?(M\d{5})\b/g, (m, word, id) => { const mat = ix.materials.get(id); return mat ? (word ? `the material master (${mat.description})` : mat.description) : m; });
  // A supplier number on its own (a table cell) is the supplier's name.
  out = out.replace(/(?<!(?:[Ss]uppliers?|account|vendor))(^|[|(]\s*|\s)(\d{5})(?=\s*(?:[|),(]|$))/gm, (m, lead, id) => { const name = supplierName(world, id); return name ? `${lead}${name}` : m; });
  // A greeting's next paragraph starts with a capital, as British letters do.
  out = out.replace(/^((?:Hello|Dear|Hi) [^\n]*,\n\n)([a-z])/gm, (m, g, c) => g + c.toUpperCase());
  // Record keys of the exception log: "80012@3000" (a supplier in a company code), "30041+80013" (a pair).
  out = out.replace(/\b(\d{5})@(\d{4})\b/g, (m, id, cc) => { const name = supplierName(world, id); const city = placeName(world, "company_code", cc); return name ? (city ? `${name} in ${city}` : name) : m; });
  out = out.replace(/\b(\d{5})\+(\d{5})\b/g, (m, a, b) => { const x = supplierName(world, a); const y = supplierName(world, b); return x && y ? `${x} and ${y}` : m; });
  out = out.replace(/\b[Ss]upplier (\d{5})\b/g, (m, id) => {
    const name = supplierName(world, id);
    return name ? name : m;
  });
  // Where a text speaks of unpaid lines, each line says whether it is still within its terms (not yet paid).
  const paidMatters = /\bunpaid\b|not yet paid/i.test(out);
  // An order line reads as what was ordered ("pH buffer solution 4, 500 ml"); its number stays in the data
  // and the audit log.
  out = out.replace(/\b(\d{10}\/\d{1,3})\b/g, (m, id) => { const l = ix.lines.get(id); if (!l?.short_text) return m; const unpaid = paidMatters && Number.isFinite(l.day) && -l.day < Number(l.payment_terms_days); const twin = [...ix.lines.values()].some((x) => x !== l && x.short_text === l.short_text && x.day === l.day); return `${l.short_text}${Number.isFinite(l.day) ? `, ordered ${dayLabel(l.day)}` : ""}${twin ? `, ${money(l.value * (Number(world.meta?.fx_to_eur?.[l.currency]) || 1))}` : ""}${unpaid ? ", not yet paid" : ""}`; });
  // A purchase order by its number reads as "an order".
  out = out.replace(/\b(?:purchase )?order (\d{10})\b/g, (m, id) => ([...ix.lines.values()].some((l) => l.po === id) ? "the order" : m));
  // A contract is the supplier's contract ("the Lumen Labware contract"); its number stays in the data.
  out = out.replace(/\b(?:the )?contract (\d{10})\b/g, (m, id) => contractName(world, id) || m);
  // A contract number on its own (a table cell) is the contract's name too.
  out = out.replace(/\b(\d{10})\b(?!\/)/g, (m, id) => (ix.contracts.has(id) ? contractName(world, id) : m));
  // A supplier's account named by its number ("supplier account 80013") becomes the supplier's name.
  out = out.replace(/\b((?:supplier |vendor )?account) (\d{5})\b/g, (m, word, id) => { const name = supplierName(world, id); return name ? `${word} of ${name}` : m; });
  // Sentence by sentence (newlines and paragraphs stay exactly where they are).
  out = out.replace(/[^.!?\n]+[.!?]*/g, (s) => s
    .replace(/\b(?:in |at )?company code (\d{4})\b/g, (m, id) => {
      const city = placeName(world, "company_code", id);
      if (!city || otherMention(s, m, city)) return m;
      return /^(in|at) /.test(m) ? `${m.slice(0, 3)}${city}` : city;
    })
    .replace(/\bplant (\d{4})\b/g, (m, id) => {
      const city = placeName(world, "plant", id);
      return city && !otherMention(s, m, city) ? `the ${city} plant` : m;
    }));
  out = out.replace(/\b(buying profile|user|creator|requester) (U\d{3})\b/g, (m, word, id) => {
    const u = ix.users.get(id);
    if (!u) return m;
    return u.name ? `${word} ${u.name}` : `${word} of the ${teamOf(u)} team`;
  });
  out = out.replace(/\bU\d{3}\b/g, (id) => (ix.users.has(id) ? personName(world, id) : id));
  out = out.replace(/\b([a-z]+(?:_[a-z]+)+)\b/g, (m) => FIELDS[m] || m);
  // "VAT ID" is the system's word; British purchasing says VAT number.
  out = out.replace(/\bVAT IDs\b/gi, "VAT numbers").replace(/\bVAT ID\b/gi, "VAT number");
  // British spelling in every text the page shows, the scripted AI's included.
  out = out.replace(/\bcatalog(s?)\b/g, "catalogue$1").replace(/\bCatalog(s?)\b/g, "Catalogue$1");
  out = out.replace(/the the /g, "the ").replace(/\b([A-Z]\.)\./g, "$1");
  return out;
}

const otherMention = (sentence, match, city) => sentence.replace(match, "").includes(city);

