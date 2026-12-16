// 全商品への通常リンクは初期HTMLに出し、検索だけをブラウザで補う。
export function renderDirectory(groups, home, esc) {
  const canonical = "https://sillage.asutelu.com/fragrances.html";
  const tracking = home.match(/<meta name="google-site-verification"[^>]+>[\s\S]*?gtag\('config'[^<]+<\/script>/)?.[0];
  if (!tracking) throw new Error("トップの計測・確認タグを確認してください");
  const products = groups.flatMap(g => g.items);
  const title = "香水一覧｜商品名・ブランド名・香調から探す｜Sillage";
  const description = `全${products.length}件の香水を香調ごとに掲載。商品名やブランド名で検索し、濃度や参考価格を見比べて、気になる一本の香料や使いたい場面を確認できます。`;
  const list = { "@context":"https://schema.org", "@type":"ItemList",
    numberOfItems: products.length,
    itemListElement: products.map((p,i) => ({ "@type":"ListItem", position:i+1, url:new URL("/items/"+p.slug,canonical).href }))
  };
  const sections = groups.map(({fam,items}) => `
<section id="${fam.key}" style="--tone:${fam.color}">
<h2>${esc(fam.ja)} <small lang="en">${esc(fam.en)}</small></h2>
<div class="entries">${items.map(p => `
<a href="/items/${p.slug}"><span>${esc(p.brand)}</span><strong>${esc(p.name)}</strong><small>${[p.concentration?.label,p.price].filter(Boolean).map(esc).join(" ／ ")}</small></a>`).join("")}</div>
<a class="back" href="#find">検索に戻る ↑</a></section>`).join("");
  return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="/favicon.svg"><link rel="canonical" href="${canonical}">
<title>${title}</title><meta name="description" content="${description}">
<meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${canonical}">
${tracking}
<script type="application/ld+json">${JSON.stringify(list)}</script>
<style>
*{box-sizing:border-box}body{background:#0d0e10;color:#eeeae4;margin:auto;max-width:1160px;padding:0 clamp(18px,5vw,54px) 72px;font:15px/1.8 system-ui,sans-serif}
a{color:inherit;text-underline-offset:5px}header,nav{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px}header{justify-content:space-between;padding:16px 0;border-bottom:1px solid #323239}
header a:first-child{font:26px Georgia,serif;letter-spacing:2px;text-decoration:none}
h1,h2,strong{font-family:"Yu Mincho",serif;font-weight:500}h1{margin:44px 0 8px;font-size:clamp(30px,5vw,46px)}p,small{color:#b8b7ba}p{margin:0 0 18px}
input,select{padding:12px;font:inherit;background:#141517;color:inherit;border:1px solid #575760;border-radius:0;width:100%}
form:not([hidden]){display:grid;grid-template-columns:2fr 1fr;gap:14px;margin:26px 0 10px}label{font-size:14px}label>*{margin-top:5px}
nav a,.back{padding:10px 0;color:#dec68d;font-size:14px}section{margin-top:38px;border-top:1px solid var(--tone)}
h2 small{font:13px Georgia,serif;letter-spacing:2px;margin-left:12px}
.entries{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:0 26px}
.entries a{padding:16px 0;text-decoration:none;border-top:1px solid #303136;overflow-wrap:anywhere}
span{color:#dec68d;font:16px Georgia,serif;letter-spacing:.5px}strong,.back{display:block}strong{font-size:18px;margin:4px 0}
a:hover strong{text-decoration:underline}:focus-visible{outline:2px solid #dec68d;outline-offset:3px}
@media(max-width:620px){form:not([hidden]){grid-template-columns:1fr}input,select{font-size:16px}}
</style></head>
<body><header><a href="/">Sillage</a><a href="/#fragrances">シーン・季節で絞り込む →</a></header>
<main><h1 id="find">香水一覧</h1>
<p>全${products.length}件を香調別に、発売年の新しい順で掲載。価格は参考値です。最新の価格や容量は各商品の販売先でご確認ください。</p>
<form hidden role="search">
<label>商品名・ブランド名<input type="search" placeholder="例：Dior、ナイルの庭"></label>
<label>香調<select><option value="">すべての香調</option>${groups.map(({fam})=>`<option value="${fam.key}">${esc(fam.ja)}</option>`).join("")}</select></label>
</form>
<p role="status"></p>
<nav aria-label="香調別の索引">${groups.map(({fam})=>`<a href="#${fam.key}">${esc(fam.ja)}</a>`).join("")}</nav>
${sections}</main>
<script>
const form=document.querySelector("form"),query=form.querySelector("input"),family=form.querySelector("select");
const normalize=s=>s.normalize("NFKD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/\\s+/g,"");
const groups=[...document.querySelectorAll("section")].map(section=>({
  section, jump:document.querySelector('nav a[href="#'+section.id+'"]'),
  items:[...section.querySelectorAll(".entries a")].map(a=>({a,key:normalize(a.textContent+" "+a.pathname.split("/").pop().replaceAll("-"," "))}))
}));
function filter(){
  let count=0;
  const words=query.value.trim().split(/\\s+/).map(normalize);
  for(const {section,jump,items} of groups){
    const before=count;
    for(const {a,key} of items){
      a.hidden=!!(family.value&&family.value!==section.id)||!words.every(w=>key.includes(w));
      if(!a.hidden)count++;
    }
    section.hidden=jump.hidden=count===before;
  }
  document.querySelector('[role="status"]').textContent=count?count+"件の香水":"条件に合う香水がありません。商品名や香調を変えてください。";
}
form.onsubmit=e=>e.preventDefault();
form.oninput=filter;
window.addEventListener("pageshow",filter);
form.hidden=false;
filter();
</script></body></html>`;
}
