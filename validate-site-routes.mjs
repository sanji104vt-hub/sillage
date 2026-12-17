import { existsSync, readFileSync, readdirSync } from "node:fs";
import worker from "./src/index.js";
import { loadFragrances } from "./lib/fragrance-data.mjs";

const fragrances = loadFragrances();
const errors = [];
const assetFetch = async (request) => {
  const url = new URL(request.url);
  const relative = url.pathname.replace(/^\//, "");
  const path = `public/${relative}`;
  return existsSync(path) ? new Response(readFileSync(path), { status: 200 }) : new Response("Not found", { status: 404 });
};
const env = { ASSETS: { fetch: assetFetch } };
async function expect(path, status, location) {
  const response = await worker.fetch(new Request(`https://sillage.asutelu.com${path}`), env);
  if (response.status !== status) errors.push(`${path}: expected ${status}, got ${response.status}`);
  if (location && response.headers.get("location") !== `https://sillage.asutelu.com${location}`) errors.push(`${path}: redirect mismatch`);
}

for (const item of fragrances) {
  if (!existsSync(`public/items/${item.slug}.html`)) errors.push(`Missing item page: ${item.slug}`);
}
await expect("/", 200);
await expect("/fragrances.html", 200);
await expect(`/items/${fragrances[0].slug}`, 200);
await expect("/items/does-not-exist", 404);
await expect(`/items/${fragrances[0].slug}.html`, 301, `/items/${fragrances[0].slug}`);
await expect(`/items/${fragrances[0].slug}/`, 301, `/items/${fragrances[0].slug}`);
await expect(`/items/${fragrances[0].slug}/?from=test`, 301, `/items/${fragrances[0].slug}?from=test`);
await expect("/columns/how-to-wear/", 301, "/columns/how-to-wear");
await expect("/columns/how-to-wear/?from=test", 301, "/columns/how-to-wear?from=test");
await expect("/columns", 301, "/guides.html");
await expect("/columns/", 301, "/guides.html");
await expect("/columns/?from=test", 301, "/guides.html?from=test");
await expect("/guides.html", 200);
await expect("/items/paco-rabanne-2", 410);
await expect("/brand-issey-miyake.html", 200);
await expect("/items/loewe-6/", 410);
await expect("/en/brands", 301, "/en/brands/");
await expect("/en/brands/", 200);
await expect("/en/brands/dior", 301, "/en/brands/dior/");
await expect("/en/brands/dior/", 200);
await expect("/en/brands/dior/index.html", 301, "/en/brands/dior/");
await expect("/en/guides/perfume-shopping-kyoto", 301, "/en/guides/perfume-shopping-kyoto/");
await expect("/en/guides/perfume-shopping-kyoto/", 200);
await expect("/en/guides/perfume-shopping-kyoto/index.html", 301, "/en/guides/perfume-shopping-kyoto/");
await expect("/en/guides/perfume-shopping-tokyo", 301, "/en/guides/perfume-shopping-tokyo/");
await expect("/en/guides/perfume-shopping-tokyo/", 200);
await expect("/en/guides/perfume-shopping-tokyo/index.html", 301, "/en/guides/perfume-shopping-tokyo/");
await expect("/en/guides/perfume-shopping-osaka", 301, "/en/guides/perfume-shopping-osaka/");
await expect("/en/guides/perfume-shopping-osaka/", 200);
await expect("/en/guides/perfume-shopping-osaka/index.html", 301, "/en/guides/perfume-shopping-osaka/");
await expect("/en/guides/tax-free-perfume-shopping-japan", 301, "/en/guides/tax-free-perfume-shopping-japan/");
await expect("/en/guides/tax-free-perfume-shopping-japan/", 200);
await expect("/en/guides/tax-free-perfume-shopping-japan/index.html", 301, "/en/guides/tax-free-perfume-shopping-japan/");
await expect("/en/guides/does-not-exist/", 404);
const brandPages = readdirSync("public").filter((name) => /^brand-.+\.html$/.test(name));
const columnPages = readdirSync("public/columns").filter((name) => name.endsWith(".html"));
const brandSource = JSON.parse(readFileSync("data/brands.json", "utf8"));
if (brandPages.length !== brandSource.length) errors.push(`Expected ${brandSource.length} brand pages, got ${brandPages.length}`);
if (!columnPages.length) errors.push("No column pages found");
const seenBrands = new Set();
for (const file of brandPages) {
  const page = readFileSync('public/' + file, 'utf8');
  const schemas = [...page.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .map(m => JSON.parse(m[1]));
  const name = schemas.find(s => s['@type'] === 'CollectionPage')?.about?.name;
  if (!brandSource.some(b => b.name === name) || seenBrands.has(name)) {
    errors.push(file + ': missing or duplicate brand identity');
    continue;
  }
  seenBrands.add(name);
  const expected = fragrances.filter(p => p.brand === name).map(p => p.slug);
  const cards = [...page.matchAll(/<article class="p-item">([\s\S]*?)<\/article>/g)];
  const linked = new Set(cards.map(m => m[1].match(/href="\/items\/([^"]+)"/)?.[1]));
  const count = Number(page.match(/<p class="meta">[^<]*掲載\s*(\d+)\s*本/)?.[1]);
  if (count !== expected.length || cards.length !== expected.length || expected.some(slug => !linked.has(slug))) {
    errors.push(file + ': expected ' + expected.length + ' products; displayed ' + count + ', cards ' + cards.length + ', missing: ' + expected.filter(s=>!linked.has(s)).join(', '));
  }
}
if (brandPages[0]) await expect('/' + brandPages[0], 200);
if (columnPages[0]) await expect(`/columns/${columnPages[0].replace(/\.html$/, "")}`, 200);
const workersResponse = await worker.fetch(new Request(`https://sillage.sanji-104vt.workers.dev/items/${fragrances[0].slug}`), env);
if (workersResponse.status !== 301 || !workersResponse.headers.get("location")?.startsWith("https://sillage.asutelu.com/")) errors.push("workers.dev redirect mismatch");

const sitemap = readFileSync("public/sitemap.xml", "utf8");
for (const item of fragrances) if (!sitemap.includes(`https://sillage.asutelu.com/items/${item.slug}`)) errors.push(`Sitemap item missing: ${item.slug}`);
const top = readFileSync("public/index.html", "utf8");
const homeScript = readFileSync("public/assets/home.js", "utf8");
if (!/<script defer src="\/assets\/home\.js\?v=[a-f0-9]{12}"><\/script>/.test(top)) errors.push("Top application asset missing");
if (!existsSync("public/data/fragrances.json")) errors.push("Generated fragrance JSON missing");
if (!existsSync("public/data/brands.json")) errors.push("Generated brand JSON missing");

// ホームの主要データは同期スクリプトで確定させる（遅延読み込みでの取りこぼしを防ぐ）
if (!existsSync("public/data/home-data.js")) errors.push("Synchronous home data script missing");

// 配信物が真のソース(data/fragrances.json)と一致しているか。
// build-fragrance-assets.mjs / build-home-data.mjs の実行漏れをここで検知する。
// （個別ページだけ直って、トップのカードが古い画像のまま、という事故を防ぐ）
if (existsSync("public/data/fragrances.json")) {
  const published = JSON.parse(readFileSync("public/data/fragrances.json", "utf8"));
  if (published.length !== fragrances.length) {
    errors.push(`public/data/fragrances.json is stale: ${published.length} items (source has ${fragrances.length})`);
  } else {
    const bySlug = new Map(published.map((item) => [item.slug, item]));
    for (const item of fragrances) {
      const shipped = bySlug.get(item.slug);
      if (!shipped) { errors.push(`public/data/fragrances.json missing: ${item.slug}`); continue; }
      if ((shipped.img || "") !== (item.img || "")) {
        errors.push(`public/data/fragrances.json is stale for ${item.slug}: img mismatch (run build-fragrance-assets.mjs)`);
      }
    }
  }
}
if (existsSync("public/data/home-data.js")) {
  const script = readFileSync("public/data/home-data.js", "utf8");
  const match = script.match(/window\.SILLAGE_FRAGRANCES=(\[[\s\S]*?\]);\r?\n/);
  if (!match) errors.push("home-data.js does not define SILLAGE_FRAGRANCES");
  else {
    const embedded = JSON.parse(match[1]);
    const bySlug = new Map(embedded.map((item) => [item.slug, item]));
    for (const item of fragrances) {
      const shipped = bySlug.get(item.slug);
      if (!shipped) { errors.push(`home-data.js missing: ${item.slug}`); continue; }
      if ((shipped.img || "") !== (item.img || "")) {
        errors.push(`home-data.js is stale for ${item.slug}: img mismatch (run build-home-data.mjs)`);
      }
    }
  }
}
if (!/<script defer src="\/data\/home-data\.js\?v=[a-f0-9]{12}"><\/script>/.test(top)) errors.push("home-data.js must load with defer before home.js");
if (!homeScript.includes("window.SILLAGE_FRAGRANCES")) errors.push("home.js does not read synchronous fragrance data");
if (!homeScript.includes("window.SILLAGE_BRANDS")) errors.push("home.js does not read synchronous brand data");

// 押せない偽ボタンの再発防止（2026-07-30: 購入リンクが無い14商品にも href="#" の楽天ボタンが出ていた）。
// カードの購入ボタンは purchaseLinks[shop].url があるときだけ出力する。href に "#" の
// フォールバックを置くと、押しても何も起きないボタンがユーザーに見えてしまう。
const cardActionsBlock = homeScript.match(/<div class="card-actions">[\s\S]*?<\/div>/)?.[0] || "";
if (!cardActionsBlock) {
  errors.push("home.js: card-actions block not found (purchase button guard cannot be verified)");
} else if (/href="\$\{[^}]*\}"/.test(cardActionsBlock) && !cardActionsBlock.includes("${buyButtons}")) {
  errors.push("home.js: card-actions must render purchase buttons via the URL-guarded builder");
}
if (/\?\.url\s*\|\|\s*"#"/.test(homeScript) || /href="#"[^`]*class="buy/.test(homeScript) || /class="buy[^"]*"\s+href="#"/.test(homeScript)) {
  errors.push('home.js: purchase button falls back to href="#" (押せない偽ボタンになる)');
}
if (!/PURCHASE_SHOPS[\s\S]{0,400}?filter\(s=>p\.purchaseLinks\?\.\[s\.key\]\?\.url\)/.test(homeScript)) {
  errors.push("home.js: purchase buttons are not gated on purchaseLinks[shop].url");
}

// 内部リンク網は JavaScript 実行なしで初期HTMLからたどれること
if (top.includes('id="deferredHome"')) errors.push("Homepage still defers its main content");
const staticBrandLinks = new Set(top.match(/href="\/brand-[a-z0-9-]+\.html"/g) || []).size;
const staticItemLinks = new Set(top.match(/href="\/items\/[a-z0-9-]+"/g) || []).size;
const staticColumnLinks = new Set(top.match(/href="\/columns\/[a-z0-9-]+"/g) || []).size;
if (staticBrandLinks !== brandSource.length) errors.push(`Static brand links in index.html: ${staticBrandLinks} (expected ${brandSource.length})`);
if (staticItemLinks < 40) errors.push(`Static item links in index.html: ${staticItemLinks} (expected >= 40)`);
if (staticColumnLinks < 10) errors.push(`Static column links in index.html: ${staticColumnLinks} (expected >= 10)`);
for (const item of fragrances) {
  for (const value of item.scenes || []) if (!homeScript.includes(`${value}:`)) errors.push(`Scene filter missing: ${value}`);
  for (const value of item.seasons || []) if (!homeScript.includes(`${value}:`)) errors.push(`Season filter missing: ${value}`);
}

if (errors.length) {
  errors.forEach((error) => console.error(error));
  process.exitCode = 1;
} else {
  console.log(`Route validation: OK (${fragrances.length} items, ${brandPages.length} brands, ${columnPages.length} columns, filters, sitemap, assets, redirects and 404)`);
}
