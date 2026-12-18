import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

const read = path => readFileSync(path, 'utf8');
const origin = 'https://sillage.asutelu.com';
const id = 'G-60BQRQWB5M';
const pages = readdirSync('public', { recursive: true }).filter(path => path.endsWith('.html'));
for (const path of pages) {
  const html = read(join('public', path));
  assert.equal(html.split(`src="/assets/ga-loader.js" data-ga-id="${id}"`).length, 2, path);
  assert.equal(html.match(/gtag\(['"]config['"],\s*['"]G-60BQRQWB5M['"]/g)?.length, 1, path);
  assert(!html.includes('googletagmanager.com/gtag/js'), path);
}
for (const site of [origin, 'http://localhost:8787', 'http://127.0.0.1:8861', 'null', origin + '.example.org']) {
  const sent = [];
  const document = { currentScript: {dataset: {gaId:id}}, createElement: () => ({}), head: {appendChild: tag => sent.push(tag.src)} };
  runInNewContext(read('public/assets/ga-loader.js'), {document,location:{origin:site}});
  assert.deepEqual(sent, site === origin ? ['https://www.googletagmanager.com/gtag/js?id=' + id] : []);
}

const listeners = {}, events = [];
const element = attrs => ({getAttribute: name => attrs[name] ?? null});
const document = {
  body: element({'data-city-guide':'tokyo','data-item-slug':'sample'}),
  documentElement:{lang:'en'}, querySelector: () => document.body,
  addEventListener: (name, fn) => { listeners[name] = fn; }
};
const window = {gtag: (_,name,params) => events.push([name,params])};
runInNewContext(read('public/assets/analytics.js'), {document, window, location:{origin,pathname:'/en/fragrances/brand/test/'}});
function check(selector, attrs, expected, host = 'https://af.moshimo.com') {
  const link = {...element(attrs), origin:host,href:host+'/test',dataset:{},closest:()=>null,classList:{contains: c => c===attrs.class}};
  listeners.click({target:{closest:q=>q===selector ? link : null}});
  assert.deepEqual(events.map(e=>e[0]), expected);
  return events.splice(0);
}
check('a.buy',{class:'size-return-link'},[]);
check('a.buy',{},[],origin);
for (const shop of ['official','rakuten']) {
  check('a.buy',{'data-purchase-shop':shop},['purchase_link_click',shop+'_click']);
}
check('a[data-store-link]',{'data-store-link':'brand'},['store_brand_click']);
const [[,params]] = check('a[data-guide-product]',{'data-guide-product':'sample'},['guide_product_click']);
assert.equal(params.city,'tokyo');
assert.equal(params.item_slug,'sample');

const home = read('public/assets/home.js');
const fn = name => {
  const start = home.indexOf('function ' + name + '(');
  assert(start >= 0);
  return home.slice(start,home.indexOf('\n}',start)+2);
};
const button = {dataset:{filterField:'scene',filterValue:'office'},addEventListener: (_,fn)=>{listeners.shortcut=fn}};
document.querySelectorAll = () => [button];
document.getElementById = () => ({scrollIntoView(){}});
runInNewContext(fn('trackFilter') + '\n' + fn('initFilterShortcuts') + '\ninitFilterShortcuts();', {
  document,window,state:{scene:null},safeRender(){},prefersReducedMotion:()=>true
});
await listeners.shortcut();
await listeners.shortcut();
assert.equal(events.length,1);
assert.equal(events[0][0],'filter_use');
assert.equal(events[0][1].filter_source,'shortcut');

for (const city of ['tokyo','kyoto','osaka']) {
  const guide = read('public/en/guides/perfume-shopping-'+city+'/index.html');
  const picks = [...guide.matchAll(/href="([^"]+)" data-guide-product="([^"]+)" data-store-id="([^"]+)"/g)];
  assert.equal(new Set(picks.map(m=>m[2])).size,3);
  for (const [,route,slug,storeId] of picks) {
    const product = read(join('public',route,'index.html'));
    assert(product.includes(`data-item-slug="${slug}"`));
    assert(product.includes('data-purchase-shop="rakuten"') || product.includes('class="size-affiliate"'));
    assert(guide.includes(`id="${storeId}"`) && guide.includes(`href="#${storeId}"`));
    if (product.includes('data-volume-ml=')) assert(product.includes(`href="#bottle-size-${slug}"`) && product.includes(`id="bottle-size-${slug}"`));
  }
  for (const [,url] of guide.matchAll(/<img src="(\/img\/products\/[^"]+)"/g)) assert(existsSync(join('public',url)),url);
}
console.log('Production tracking and guide paths verified:',pages.length,'pages');
