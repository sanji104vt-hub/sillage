import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { loadFragrances } from "./lib/fragrance-data.mjs";
import { englishBrands, englishProducts, englishRoute, localizeProduct } from "./lib/i18n.mjs";

const SITE = "https://sillage.asutelu.com";
const products = loadFragrances();
const bySlug = new Map(products.map((product) => [product.slug, product]));
const errors = [];
const assert = (condition, message) => { if (!condition) errors.push(message); };
const read = (path) => readFileSync(path, "utf8");
const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const walkHtml = (dir) => readdirSync(dir).flatMap((name) => {
  const path = `${dir}/${name}`;
  return statSync(path).isDirectory() ? walkHtml(path) : path.endsWith(".html") ? [path] : [];
});

assert(JSON.parse(read('public/data/fragrances.json')).length === products.length, 'Japanese published catalogue count must match source data');
assert(JSON.parse(read('public/data/brands.json')).length === JSON.parse(read('data/brands.json')).length, 'Japanese published brand count must match source data');
assert(Object.keys(englishProducts).length >= 85 && Object.keys(englishProducts).length <= 97, `Expected 85–97 English product overlays; got ${Object.keys(englishProducts).length}`);

const routes = [];
for (const [slug, overlay] of Object.entries(englishProducts)) {
  const source = bySlug.get(slug);
  assert(Boolean(source), `English overlay references missing product: ${slug}`);
  if (!source) continue;
  assert(Boolean(englishBrands[source.brand]), `English brand overlay missing: ${source.brand}`);
  assert(Boolean(overlay.nameEn), `English product name missing: ${slug}`);
  assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(overlay.englishSlug || ""), `Invalid English slug: ${slug}`);
  // englishSlug に同じ語の並びが連続していないか。
  // 商品名と濃度をつなぐ生成規則で「eau-de-parfum-eau-de-parfum」のような
  // URLができることがあり、2026-09-25 に cdg-7 で実際に起きた。
  {
    const parts = String(overlay.englishSlug || "").split("-");
    let repeated = null;
    for (let len = Math.floor(parts.length / 2); len >= 1 && !repeated; len--) {
      for (let i = 0; i + len * 2 <= parts.length; i++) {
        if (parts.slice(i, i + len).join("-") === parts.slice(i + len, i + len * 2).join("-")) {
          repeated = parts.slice(i, i + len).join("-");
          break;
        }
      }
    }
    assert(!repeated, `Repeated segment in English slug: ${slug} — 「${repeated}」 appears twice in a row in "${overlay.englishSlug}"`);
  }
  // 日本語版が keyNotes の商品は、英語版も notes.key を持つ。
  const jaKeyNotes = Boolean(source.keyNotes);
  if (jaKeyNotes) {
    assert(Boolean(overlay.notes?.key), `English key notes missing: ${slug}`);
    assert(!["top", "mid", "last"].some((k) => overlay.notes?.[k]), `English overlay has both key notes and a pyramid: ${slug}`);
  } else {
    assert(["top", "mid", "last"].every((key) => overlay.notes?.[key]), `English notes incomplete: ${slug}`);
  }
  // 香調の語数が日英で一致するか。転記漏れを構造的に防ぐ。
  // 2026-09-17 の J-Scent 23商品で、各層の最後の1語が落ちた箇所が7つあった。
  // 区切りが「・」と「,」で違うだけなので、分割して数を比べれば足りる。
  if (jaKeyNotes) {
    const ja = String(source.keyNotes || "").split(/[・･、]/).map((v) => v.trim()).filter(Boolean).length;
    const en = String(overlay.notes?.key || "").split(/,/).map((v) => v.trim()).filter(Boolean).length;
    assert(ja === en, `Key note count mismatch: ${slug} — ja ${ja} vs en ${en} / 「${source.keyNotes}」 vs 「${overlay.notes?.key}」`);
  }
  for (const key of jaKeyNotes ? [] : ["top", "mid", "last"]) {
    const ja = String(source[key] || "").split(/[・･、]/).map((v) => v.trim()).filter(Boolean).length;
    const en = String(overlay.notes?.[key] || "").split(/,/).map((v) => v.trim()).filter(Boolean).length;
    assert(ja === en, `Note count mismatch (${key}): ${slug} — ja ${ja} vs en ${en} / 「${source[key]}」 vs 「${overlay.notes?.[key]}」`);
  }
  assert(Boolean(overlay.editorial?.summary), `English editorial summary missing: ${slug}`);
  assert(overlay.editorial?.recommendedFor?.length > 0, `English recommended-for guidance missing: ${slug}`);
  assert(overlay.editorial?.notRecommendedFor?.length > 0, `English not-recommended guidance missing: ${slug}`);
  const route = englishRoute(source);
  // brands.en.json にブランドが無いと englishRoute は null を返し、
  // 以降の path が "publicnullindex.html" になって別の場所で落ちる。
  // 原因が分かる形でここで止める。
  if (!route) {
    assert(false, `English overlay exists but no English route: ${slug} — add "${source.brand}" to data/i18n/brands.en.json`);
    continue;
  }
  routes.push(route);
  const path = `public${route}index.html`;
  assert(existsSync(path), `English page missing: ${path}`);
  if (!existsSync(path)) continue;
  const html = readFileSync(path, "utf8");
  const canonical = `${SITE}${route}`;
  assert(/^<!DOCTYPE html>/.test(html), `DOCTYPE missing: ${path}`);
  assert(html.includes('<html lang="en">'), `lang=en missing: ${path}`);
  assert(html.includes(`<link rel="canonical" href="${canonical}">`), `Canonical mismatch: ${path}`);
  assert(html.includes(`<link rel="alternate" hreflang="ja" href="${SITE}/items/${slug}">`), `Japanese hreflang missing: ${path}`);
  assert(html.includes(`<link rel="alternate" hreflang="en" href="${canonical}">`), `English hreflang missing: ${path}`);
  assert((html.match(/<h1\b/g) || []).length === 1, `h1 count is not one: ${path}`);
  assert(!/<meta name="robots" content="[^"]*noindex/i.test(html), `Index-ready pilot is noindex: ${path}`);
  assert(html.includes("G-60BQRQWB5M") && html.includes("UucVcbwbG6YhXKLVS3GGS8nVk_egyJCLywDHkw6J-5Q"), `Analytics or verification tag missing: ${path}`);
  assert(!/>\s*(?:null|undefined)\s*</i.test(html), `Null-like value is visible: ${path}`);
  const structured = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
  assert(structured.some((entry) => entry["@type"] === "Product"), `Product JSON-LD missing: ${path}`);
  assert(structured.some((entry) => entry["@type"] === "BreadcrumbList"), `Breadcrumb JSON-LD missing: ${path}`);
  assert(!structured.some((entry) => entry.aggregateRating || entry.review), `Invented rating or review in JSON-LD: ${path}`);
  assert(html.includes(`Japanese name: ${esc(source.name)}`), `Japanese product name missing: ${path}`);
  if (source.releaseYear) assert(html.includes(`<dt>Release year</dt><dd>${source.releaseYear}</dd>`), `Release year missing: ${path}`);
  assert(html.includes("Sillage editorial view") && html.includes("not a claim made by the brand"), `Editorial attribution missing: ${path}`);
  const sourceHtml = readFileSync(`public/items/${slug}.html`, "utf8");
  assert(sourceHtml.includes(`<link rel="alternate" hreflang="en" href="${canonical}">`), `Reciprocal hreflang missing: public/items/${slug}.html`);
}
assert(new Set(routes).size === routes.length, "English routes are not unique");

for (const [path, canonical, noindex] of [
  ["public/en/index.html", `${SITE}/en/`, false],
  ["public/en/fragrances/index.html", `${SITE}/en/fragrances/`, false],
  ["public/en/brands/index.html", `${SITE}/en/brands/`, false],
  ["public/en/guides/perfume-shopping-tokyo/index.html", `${SITE}/en/guides/perfume-shopping-tokyo/`, false],
  ["public/en/guides/perfume-shopping-kyoto/index.html", `${SITE}/en/guides/perfume-shopping-kyoto/`, false],
  ["public/en/guides/perfume-shopping-osaka/index.html", `${SITE}/en/guides/perfume-shopping-osaka/`, false],
  ["public/en/guides/tax-free-perfume-shopping-japan/index.html", `${SITE}/en/guides/tax-free-perfume-shopping-japan/`, false],
  ["public/en/guides/best-japanese-perfume-brands/index.html", `${SITE}/en/guides/best-japanese-perfume-brands/`, false],
]) {
  assert(existsSync(path), `English foundation page missing: ${path}`);
  if (!existsSync(path)) continue;
  const html = readFileSync(path, "utf8");
  assert(html.includes('<html lang="en">'), `lang=en missing: ${path}`);
  assert(html.includes(`<link rel="canonical" href="${canonical}">`), `Canonical mismatch: ${path}`);
  assert(/<meta name="robots" content="[^"]*noindex/i.test(html) === noindex, `Robots state mismatch: ${path}`);
}

for (const slug of Object.keys(englishProducts)) {
  const source = bySlug.get(slug);
  const localized = localizeProduct(source);
  // localizeProduct は brands.en.json にブランドが無いと null を返す。
  // 対訳があるのに英語版から黙って消える唯一の経路なので、ここで止める。
  // 2026-09-20 に shiro-2 が実際にこれで消えた。26行目の検査は反応していたが、
  // 直後のこの行が null で TypeError になり、集めたエラーが表示されずに落ちていた。
  if (!localized) {
    assert(false, `English overlay exists but the product drops out of the English site: ${slug} — add "${source?.brand}" to data/i18n/brands.en.json`);
    continue;
  }
  assert(!source.needsCorrectLink, `Pilot product has an unresolved purchase link: ${slug}`);
  assert(Boolean(localized.japanAvailability.purchaseLinks.official), `Pilot product has no official purchase link: ${slug}`);
}

const brandData = Object.entries(englishBrands).map(([key, brand]) => ({ key, ...brand, count: products.filter((product) => product.brand === key && englishProducts[product.slug]).length }));
assert(brandData.filter((brand) => brand.count > 0).length === 16, "English brand index should contain exactly 16 represented brands");
for (const brand of brandData.filter((entry) => entry.count > 0)) {
  const path = `public/en/brands/${brand.slug}/index.html`;
  assert(existsSync(path) === (brand.count >= 2), `Brand detail threshold mismatch: ${brand.nameEn} (${brand.count})`);
  if (existsSync(path)) {
    const html = read(path);
    assert((html.match(/class="card product-card"/g) || []).length === brand.count, `Brand product count mismatch: ${brand.nameEn}`);
    assert(html.includes('"@type":"CollectionPage"') && html.includes('"@type":"BreadcrumbList"'), `Brand structured data missing: ${brand.nameEn}`);
  }
}

const kyotoStores = JSON.parse(readFileSync("data/stores.json", "utf8")).stores.filter((store) => store.city === "kyoto");
const kyoto = read("public/en/guides/perfume-shopping-kyoto/index.html");
assert((kyoto.match(/<article class="shop"/g) || []).length === kyotoStores.length, `Kyoto guide must contain exactly ${kyotoStores.length} shops`);
assert(kyoto.includes('"@type":"Article"') && kyoto.includes('"@type":"ItemList"') && kyoto.includes('"@type":"BreadcrumbList"'), "Kyoto guide structured data incomplete");
assert(kyoto.includes(`<link rel="alternate" hreflang="ja" href="${SITE}/columns/kyoto-fragrance-shops">`), "Kyoto guide Japanese hreflang missing");
// 英語対応・免税は、公式に書かれていないものを「対応あり」と書かないための検査。
// 固定値18で持っていたが、公式が明記している店（京都岡崎 蔦屋書店の免税手続き）を
// 足すと必ず落ちる。data/stores.json で null（＝未確認）のものだけが
// "Not confirmed" として出ているか、という形に直す。根拠なく言い切る変更は従来どおり落ちる。
const kyotoEnglishUnknown = kyotoStores.filter((store) => store.englishSupport === null).length;
const kyotoTaxFreeUnknown = kyotoStores.filter((store) => store.taxFree === null).length;
assert((kyoto.match(/English support<\/dt><dd>Not confirmed/g) || []).length === kyotoEnglishUnknown, `Kyoto English support claims do not match data: expected ${kyotoEnglishUnknown} unconfirmed`);
assert((kyoto.match(/Tax-free shopping<\/dt><dd>Not confirmed/g) || []).length === kyotoTaxFreeUnknown, `Kyoto tax-free claims do not match data: expected ${kyotoTaxFreeUnknown} unconfirmed`);
assert(kyoto.includes('data-column-slug="perfume-shopping-kyoto"'), "Kyoto guide analytics attributes missing");
const kyotoJa = read("public/columns/kyoto-fragrance-shops.html");
assert(kyotoJa.includes(`<link rel="alternate" hreflang="en" href="${SITE}/en/guides/perfume-shopping-kyoto/">`), "Japanese Kyoto guide reciprocal hreflang missing");

const tokyo = read("public/en/guides/perfume-shopping-tokyo/index.html");
const tokyoStores = JSON.parse(read("data/stores.json")).stores.filter((store) => store.city === "tokyo");
assert((tokyo.match(/<article class="shop"/g) || []).length === tokyoStores.length, "Tokyo guide store count mismatch");
assert(tokyo.includes(`"numberOfItems":${tokyoStores.length}`), "Tokyo ItemList count mismatch");
assert(tokyo.includes('data-city-guide="tokyo"'), "Tokyo guide analytics attribute missing");
assert(!tokyo.includes('hreflang="ja"'), "Tokyo guide must not invent a Japanese counterpart");

const osaka = read("public/en/guides/perfume-shopping-osaka/index.html");
const osakaStores = JSON.parse(read("data/stores.json")).stores.filter((store) => store.city === "osaka");
assert(osakaStores.length >= 15 && osakaStores.length <= 25, "Osaka source count must remain within Phase 4 scope");
assert((osaka.match(/<article class="shop"/g) || []).length === osakaStores.length, "Osaka guide store count mismatch");
assert(osaka.includes(`"numberOfItems":${osakaStores.length}`), "Osaka ItemList count mismatch");
assert(osaka.includes('data-city-guide="osaka"'), "Osaka guide analytics attribute missing");
assert(!osaka.includes('hreflang="ja"'), "Osaka guide must not invent a Japanese counterpart");
assert(osaka.includes("Individual fragrance stock is not confirmed") || osaka.includes("stock of a specific fragrance"), "Osaka stock disclaimer missing");

const taxFreeGuide = read("public/en/guides/tax-free-perfume-shopping-japan/index.html");
assert(taxFreeGuide.includes("Until October 31, 2026") && taxFreeGuide.includes("From November 1, 2026"), "Tax-free date split missing");
assert(taxFreeGuide.includes('data-tax-free-guide="japan"'), "Tax-free analytics attribute missing");
assert(!taxFreeGuide.includes('hreflang="ja"'), "Tax-free guide must not invent a Japanese counterpart");

const japaneseBrandsGuide = read("public/en/guides/best-japanese-perfume-brands/index.html");
assert((japaneseBrandsGuide.match(/<article class="brand-guide">/g) || []).length === 6, "Japanese brands guide must contain exactly six sourced brands");
const counterCards = [...japaneseBrandsGuide.matchAll(/<section class="jp-pair">([\s\S]*?)<\/section>/g)];
assert(counterCards.length === 3, "Expected three Japanese perfume comparisons");
for (const [, pair] of counterCards) {
  const names = [...pair.matchAll(/<small lang="ja">([^<]+)<\/small>/g)];
  assert(names.length === 2 && names.every(([, name]) => /[ぁ-んァ-ン一-龯]/.test(name)), "Each pair needs two Japanese product names for store visits");
}
assert(japaneseBrandsGuide.includes('property="og:image" content="' + SITE + '/img/ogp/japan-guide-en.png"'), "English feature share image missing");
assert(japaneseBrandsGuide.includes('"@type":"Article"') && japaneseBrandsGuide.includes('"@type":"BreadcrumbList"'), "Japanese brands guide structured data incomplete");
assert(!japaneseBrandsGuide.includes('hreflang="ja" href="https://sillage.asutelu.com/columns/'), "Japanese brands guide must not invent a Japanese counterpart");
assert(japaneseBrandsGuide.includes('data-column-slug="best-japanese-perfume-brands"'), "Japanese brands guide analytics attributes missing");
assert(japaneseBrandsGuide.includes("/en/guides/perfume-shopping-osaka/"), "Japanese brands guide Osaka link missing");

const analytics = read("public/assets/analytics.js");
assert(analytics.includes('params.language = document.documentElement.lang || "ja"'), "Analytics language dimension missing");
assert(analytics.includes('path.indexOf("/en/guides/")') && analytics.includes('path.indexOf("/en/brands/")'), "English page types missing from analytics");

const sitemap = readFileSync("public/sitemap.xml", "utf8");
assert(sitemap.includes(`<loc>${SITE}/en/</loc>`), "English home missing from sitemap");
assert(sitemap.includes(`<loc>${SITE}/en/fragrances/</loc>`), "Indexable English catalogue missing from sitemap");
for (const expected of ["/en/brands/", "/en/guides/perfume-shopping-tokyo/", "/en/guides/perfume-shopping-kyoto/", "/en/guides/perfume-shopping-osaka/", "/en/guides/tax-free-perfume-shopping-japan/", "/en/guides/best-japanese-perfume-brands/"]) assert(sitemap.includes(`<loc>${SITE}${expected}</loc>`), `English Phase 4 page missing from sitemap: ${expected}`);
for (const brand of brandData.filter((entry) => entry.count >= 2)) assert(sitemap.includes(`<loc>${SITE}/en/brands/${brand.slug}/</loc>`), `English brand page missing from sitemap: ${brand.slug}`);
for (const route of routes) assert(sitemap.includes(`<loc>${SITE}${route}</loc>`), `English product missing from sitemap: ${route}`);

const catalogue = readFileSync("public/en/fragrances/index.html", "utf8");
assert((catalogue.match(/class="card" href="\/en\/fragrances\//g) || []).length === routes.length, "English catalogue does not contain exactly the pilot products");
assert(!catalogue.includes("Japanese detail"), "English catalogue still links untranslated products");
assert(catalogue.includes(`${routes.length} fragrances currently available in English`), "English catalogue count explanation missing");

const englishHome = read("public/en/index.html");
assert(englishHome.includes(`Explore ${routes.length} fragrances`), "English home dynamic product count missing");
assert(!/(?:Start with five|Five fragrance|English pilot|In development)/i.test(englishHome), "English home still contains pilot or placeholder copy");
assert(englishHome.includes("/en/guides/perfume-shopping-osaka/") && englishHome.includes("/en/guides/tax-free-perfume-shopping-japan/"), "English home Phase 4 guide links missing");

for (const route of routes) {
  const html = readFileSync(`public${route}index.html`, "utf8");
  assert(html.includes("Buy on Rakuten Japan"), `Rakuten Japan CTA missing: ${route}`);
  assert(html.includes("Last verified"), `Last verified missing: ${route}`);
  assert(html.includes('property="og:image"'), `OG image missing: ${route}`);
}

const home = readFileSync("public/index.html", "utf8");
assert(home.includes(`<link rel="alternate" hreflang="en" href="${SITE}/en/">`), "Japanese home English hreflang missing");
assert(home.includes("G-60BQRQWB5M") && home.includes("UucVcbwbG6YhXKLVS3GGS8nVk_egyJCLywDHkw6J-5Q"), "Japanese home analytics or verification tag changed");

for (const page of walkHtml("public/en")) {
  const html = read(page);
  for (const match of html.matchAll(/href="([^"#]+)(?:#[^"]*)?"/g)) {
    const href = match[1].replaceAll("&amp;", "&");
    if (!href.startsWith("/") || href.startsWith("//")) continue;
    const route = href.split(/[?#]/)[0];
    const candidates = route.endsWith("/")
      ? [`public${route}index.html`]
      : [`public${route}`, `public${route}.html`, `public${route}/index.html`];
    assert(candidates.some(existsSync), `Broken internal link in ${page}: ${href}`);
  }
}

if (errors.length) {
  console.error("i18n validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log(`i18n validation: OK (${routes.length} English products, 10 brands, 5 guides, ${products.length} shared catalogue records)`);
