// The page icon: a prototype's mark is the icon its card shows on Victor's website. Vici 2.0 sets no icon in a
// coloured shape, so the 1.x hexagon cell is gone: the band and the loading screen show the Vici icon on its own,
// and the favicon draws it on the square of Vici's own favicon.
//   favicon   favicon.svg is exactly the card's icon drawn for small sizes (byte for byte);
//   page      the band's brand (vc-header__brand) and the loading screen show that icon with Vici's classes (the
//             loading screen's at vc-icon--xl), hidden from screen readers beside the name, and no 1.x cell is left;
//   website   when a checkout of the website (VictorPflueger/VIP) sits next to this repository, its
//             data/prototypes.js still gives this prototype the same icon and kind. Without one,
//             that part is skipped and says so. If the card changes, the page icon changes with it.
// The values are in tests/lib/prototype.mjs.
// Usage: node tests/page-icon.mjs
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { APP_ROOT } from "./lib/harness.mjs";
import { NAME, PAGE_ICON } from "./lib/prototype.mjs";

const results = [];
const check = (ok, what) => results.push([ok, what]);
const read = (f) => readFileSync(path.join(APP_ROOT, f), "utf8");

// favicon.svg, byte for byte.
const favicon = read("favicon.svg");
check(favicon === PAGE_ICON.favicon, `favicon.svg is exactly the ${PAGE_ICON.icon} icon on Vici's favicon square${favicon === PAGE_ICON.favicon ? "" : ` (${favicon.length} bytes, expected ${PAGE_ICON.favicon.length})`}`);
const html = read("index.html");
check(/<link rel="icon" href="favicon\.svg" type="image\/svg\+xml">/.test(html), "index.html names favicon.svg as the page's icon");

/** The Vici icons in a stretch of markup: [{ icon, classes, hidden }]. */
const icons = (markup) => [...markup.matchAll(/<span class="(vc-icon vc-icon--[a-z0-9-]+[^"]*)"([^>]*)><\/span>/g)].map((m) => ({
  classes: m[1].split(/\s+/), icon: m[1].match(/vc-icon--([a-z0-9-]+)/)[1], hidden: /aria-hidden="true"/.test(m[2])
}));
const section = (re) => (html.match(re) || [])[0] || "";
const brand = section(/<span class="vc-header__brand">[\s\S]*?<\/span>[^<]*<\/span>/);
const boot = section(/<p class="boot-brand">[\s\S]*?<\/p>/);
const inBrand = icons(brand);
check(inBrand.length === 1 && inBrand[0].icon === PAGE_ICON.icon && inBrand[0].hidden, `the band's brand shows vc-icon--${PAGE_ICON.icon}, hidden from screen readers (${JSON.stringify(inBrand)})`);
check(brand.includes(NAME), `the band names "${NAME}" beside the icon`);
const inBoot = icons(boot);
check(inBoot.length === 1 && inBoot[0].icon === PAGE_ICON.icon && inBoot[0].classes.includes("vc-icon--xl") && inBoot[0].hidden && boot.includes(NAME), `the loading screen shows vc-icon--${PAGE_ICON.icon} at vc-icon--xl next to the name (${JSON.stringify(inBoot)})`);
check(!/\bvc-cell\b/.test(html) && !/class="brand-mark"/.test(html), "no 1.x cell and no former logo are left on the page");

// The website's card, when its checkout sits next to this repository.
const site = ["VIP", "vip"].map((d) => path.resolve(APP_ROOT, "..", d, "data", "prototypes.js")).find((f) => existsSync(f));
let skipped = null;
if (site) {
  const context = { window: {} };
  vm.runInNewContext(readFileSync(site, "utf8"), context, { filename: site });
  const card = (context.window.PROTOTYPES || []).find((p) => p.name === NAME);
  const kind = (card?.kind || "prototype").trim().toLowerCase();
  check(!!card, `the website lists ${NAME} (${path.relative(APP_ROOT, site)})`);
  check(card?.icon === PAGE_ICON.icon, `the website's card shows the icon "${PAGE_ICON.icon}" (it shows "${card?.icon}")`);
  check(kind === PAGE_ICON.kind, `the website's card is a ${PAGE_ICON.kind} (it is a ${kind})`);
} else {
  skipped = "no checkout of the website (VIP) next to this repository: its card was not compared";
}

for (const [ok, what] of results) console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
if (skipped) console.log(`SKIP  ${skipped}`);
const failed = results.filter(([ok]) => !ok).length;
if (failed) {
  console.error(`\n${failed} page-icon check(s) failed.`);
  process.exit(1);
}
console.log(`\nThe page icon matches ${NAME}'s card${skipped ? " (the website itself not compared)" : " on the website"}.`);
