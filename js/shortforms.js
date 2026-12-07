// Short forms on screen (Vici's writing rule): every short form a step shows is written out where the step
// first shows it, "VAT (value-added tax)". The agent's words, the drafts and the data carry short forms the
// page cannot avoid; after each render this pass writes out the first of each in the screen's reading order,
// and leaves one already written out as it is. Quoted records (data-vc-verbatim), code and quotations stand
// as their source writes them.

export const SHORT_FORMS = {
  VAT: "value-added tax",
  ERP: "enterprise resource planning",
  MRO: "maintenance, repair and operations",
  MRP: "material requirements planning",
  SAS: "a French form of company"
};
const TOKEN = new RegExp(`(?<![\\p{L}\\p{N}])(${Object.keys(SHORT_FORMS).join("|")})(?![\\p{L}\\p{N}])`, "gu");
const SKIP = "[data-vc-verbatim], code, pre, blockquote, q, cite, script, style, [hidden]";

/** Writes out the first appearance of each short form under root. Idempotent: a second pass changes nothing. */
export function writeOutShortForms(root) {
  if (!root) return;
  const seen = new Set();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
  });
  const nodes = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
  for (const node of nodes) {
    let text = node.nodeValue;
    let changed = false;
    TOKEN.lastIndex = 0;
    let m;
    while ((m = TOKEN.exec(text))) {
      const sf = m[1];
      if (seen.has(sf)) continue;
      seen.add(sf);
      const end = m.index + sf.length;
      if (/^\s?\(/.test(text.slice(end))) continue; // already written out
      const add = ` (${SHORT_FORMS[sf]})`;
      text = text.slice(0, end) + add + text.slice(end);
      TOKEN.lastIndex = end + add.length;
      changed = true;
    }
    if (changed) node.nodeValue = text;
  }
}
