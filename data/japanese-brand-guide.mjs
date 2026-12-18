// 公式が公開している香料の一部と、試香時の編集部の着眼点を分ける。
const duos = [
  {
    title: "「清潔感」を、石けんとお茶に分けてみる",
    paragraphs: [
      "石けんの香りと聞いて、白い泡を思い浮かべるか、洗ったあとの肌を思い浮かべるか。言葉だけでは選びにくいときは、J-Scentの「紙せっけん」とSHIROの「ホワイトティー」を別々の試香紙に取ってみてください。",
      "紙せっけんでは、ローズやミューゲの花の甘さと、ムスクの柔らかさのどちらが気になりますか。ホワイトティーでは、グレープフルーツの酸味を思わせる部分と、お茶の青さを探します。時間を置いてからも柑橘が欲しいなら後者を、花の丸みがほしいなら前者を、次に肌で試す候補に。"
    ],
    en: "Clean: soap or tea?",
    cue: "Try these on separate strips. Does the floral side of soap appeal to you more than a green tea note with a citrus edge?",
    pair: [
      ["j-scent-6","紙せっけん","ローズ・ミューゲ・ムスク","https://www.luz-store.com/view/item/000000000113?category_page_id=rose"],
      ["shiro-2","ホワイトティー","グレープフルーツ・グリーンティー","https://shiro-shiro.jp/ec/pro/disp/1/12906"]
    ]
  },
  {
    title: "木の香りなら、一本のヒノキか、いくつもの木か",
    paragraphs: [
      "旅館の木風呂のような香りを探しているのに、ウッディの棚で迷う。そんなときは、木の種類をひとつに絞って嗅ぐのがおすすめです。KITOWAのヒノキは、ミントやホワイトペッパーの奥に、目当てのヒノキを感じるかを確かめる一本。ここで取り上げるのはオー・エクロジオンです。同名のオードパルファムと取り違えないよう、試香紙にも種類を書いてください。",
      "コム デ ギャルソンのワンダーウッドは、シダーウッドやサンダルウッドに、インセンスとナツメグが重なる構成です。木そのものよりも、香やスパイスが加わったときに心地よいかを比べます。公式が香料を列挙しているため、ここでは香る順番を決めていません。"
    ],
    en: "Woods: hinoki or a blend?",
    cue: "Ask for the Eau Éclosion version of Hinoki. Compare its mint and hinoki notes with the incense and nutmeg listed for Wonderwood.",
    pair: [
      ["kitowa-1","ヒノキ オー・エクロジオン","ミント・ヒノキ・イリス","https://www.kitowa.co.jp/products/eau-eclosion-hinoki"],
      ["cdg-1","ワンダーウッド","シダーウッド・インセンス・ナツメグ","https://comme-des-garcons-parfum.com/products/wonderwood"]
    ]
  },
  {
    title: "柑橘の先に、花がほしいか、水辺の涼しさがほしいか",
    paragraphs: [
      "最初のひと嗅ぎはどちらも好き。柑橘で決めきれないときは、二枚の試香紙をいったん置き、次に嗅ぐときの質問を変えます。花の香りがもう少しほしいですか。それとも、すっと抜けるような印象を残したいですか。",
      "オゥパラディのフルールはベルガモットとネロリが比較の手がかり。イッセイ ミヤケのロードゥ イッセイ プールオムは、ユズからスイレン、木へと移る構成に注目します。こちらはオードトワレ。名前にプールオムとあっても、まず香りだけで比べたい人は紙の裏に商品名を書いて、表を見ながら選んでみてください。"
    ],
    en: "Citrus: blossoms or water?",
    cue: "After the citrus opening, compare the neroli in Fleur with the water lily in L’Eau d’Issey Pour Homme. Ask for the Eau de Toilette.",
    pair: [
      ["aux-paradis-1","フルール","ベルガモット・ネロリ","https://www.auxparadis.com/products/210116.html"],
      ["issey-miyake-1","ロードゥ イッセイ プールオム EDT","ユズ・スイレン・ベチバー","https://www.isseymiyakeparfums.com/en/issey-miyake-l%E2%80%99eau-d%E2%80%99issey-pour-homme-eau-de-toilette-EIH_EDT.html"]
    ]
  }
];
export const japanSlug = "japanese-perfume-brands";
export const japanDate = "2026-12-17";

export function japanArticle(products) {
  const picks = duos.flatMap(d => d.pair);
  const brandSlugs = ["j-scent","shiro","kitowa","comme-des-garcons","aux-paradis","issey-miyake"];
  const brands = picks.map(([slug], i) => ({ name: products.get(slug).brand, href: "/brand-" + brandSlugs[i] + ".html" }));
  const total = [...products.values()].filter(p => brands.some(b => b.name === p.brand)).length;
  return {
    slug:japanSlug, tag:"JAPAN", category:"comparison",
    publishedAt:japanDate, modifiedAt:japanDate,
    title:"日本の香水ブランド6選｜石けん・お茶・木・柑橘の香りを2本ずつ比較",
    description:"SHIROとJ-Scent、KITOWAとコム デ ギャルソン、オゥパラディとイッセイ ミヤケ。日本発の6ブランドから、好きな香りを手がかりに店頭で試す2本を選びます。",
    lead:"「清潔感のある香水をください」と言ったら、石けんの香りとお茶の香りが出てきた。どちらも正解なら、何を比べればいいでしょう。",
    answer:`石けんとお茶なら紙せっけんとホワイトティー、木ならヒノキとワンダーウッド、柑橘ならフルールとロードゥ イッセイ プールオム。Sillage掲載の日本発6ブランド・${total}本から、香りの違いを比べやすい3組を選びました。`,
    visual:{type:"japan"},
    takeaways:["今日は一組だけ。試香紙は一本につき一枚ずつ","商品名の横に濃度やシリーズ名も書く","最初の印象と、時間を置いて残った印象を別々にメモする"],
    sections:duos, brands, featured:[],
    table:{title:"試香紙に残す、二つ目の質問", heads:["探している香り","最初の手がかり","時間を置いて比べること"],rows:[
      ["清潔感","白い泡とお茶","花の甘さとお茶の青さ、どちらをもう一度嗅ぎたい？"],
      ["木","ヒノキと複数の木","香やスパイスが加わる方が好き？"],
      ["柑橘","ベルガモットとユズ","柑橘の奥には花と水辺、どちらを感じたい？"]
    ],note:"香料は各社の公式情報から一部を抜粋。組み合わせと質問は編集部の提案です。持続時間や強さを測定した比較ではありません。"},
    choices:[{title:"一枚だけ持ち帰るなら",text:"商品名を見ずに、もう一度嗅ぎたい紙を選んでみてください。迷ったら買わずに、次回はその一本だけを試す方法もあります。"},{title:"二枚とも好きだったら",text:"次は「着替えのあと」「休日に本を読むとき」など、使いたい瞬間を一つ決めて比べます。時間帯や場所を変えると、選ぶ基準も変わります。"}],
    faq:[
      {q:"日本のブランドなら日本製ですか？",a:"この特集の基準はブランドの出発点です。製造国や日本限定販売を表すものではありません。原産国は製品ごとの表示で確認してください。"},
      {q:"石けんの香りとホワイトティーはどう選ぶ？",a:"柔らかな花とムスクが気になるなら紙せっけん、柑橘とお茶を比べたいならホワイトティーから。どちらも試せるなら別々の紙に取ります。"},
      {q:"ヒノキはどのボトルを試せばいい？",a:"この記事で比べたのはKITOWAのヒノキ オー・エクロジオンです。オードパルファムは別の製品なので、試した方の名称を控えておきましょう。"}
    ],
    sources:picks.map(([,title,,url],i)=>({publisher:brands[i].name,title,url,note:"商品名と香料の確認"})),
    relatedArticleSlugs:["blotter-vs-skin","perfume-store-comparison","how-to-test-perfume","notes-pyramid","kyoto-fragrance-shops","first-fragrance","concentration-guide","perfume-bottle-size"]
  };
}

export function japanPairs(products, esc, en=false) {
  return duos.map(({en:title,cue,pair}, i)=>{
    const cards=pair.map(([slug,name,notes])=>{
      const p=products.get(slug);
      if (!p || (en && (!p.routeEn || !p.nameJa))) throw Error("Missing comparison product: "+slug);
      return `<a href="${en?p.routeEn:"/items/"+slug}"><img src="/img/products/${slug}.png" alt="" width="112" height="112" loading="lazy"><span>${esc(en?p.brandEn:p.brand)}</span><strong>${esc(en?p.nameEn:name)} →</strong>${en?'<small lang="ja">'+esc(p.nameJa)+"</small>":"<small>"+esc(notes)+"</small>"}</a>`;
    }).join("");
    return `<section class="jp-pair"><h${en?3:2}>${en?esc(title):["石けんとお茶","ヒノキと木のブレンド","柑橘と、花や水の香り"][i]}</h${en?3:2}>${en?"<p>"+esc(cue)+"</p>":""}<div>${cards}</div></section>`;
  }).join("");
}

export const pairCss = `
.jp-pair{margin:2.4rem 0;border-top:1px solid #3b3730;padding-top:1rem}
.jp-pair h2,.jp-pair h3{font:500 1.25rem/1.7 Georgia,"Yu Mincho",serif;color:#eee9df;margin:0}
.jp-pair>div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));margin-top:1rem;gap:1px;background:#343332}
.jp-pair a{display:flex;flex-direction:column;background:#151618;color:#efece5;text-align:center;padding:1rem .65rem;text-decoration:none;align-items:center;overflow-wrap:anywhere}
.jp-pair a:hover,.jp-pair a:focus-visible{background:#222124;outline:2px solid #d1bb76;outline-offset:-2px}
.jp-pair img{max-width:100%;object-fit:contain;margin-bottom:10px}
.jp-pair span{font:1rem/1.5 Georgia,serif;color:#dec58b}
.jp-pair strong{font:500 1rem/1.6 Georgia,"Yu Mincho",serif;margin:.4rem 0}
.jp-pair small{text-wrap:balance;font:normal .82rem/1.7 system-ui;color:#bbb9b6}
.hero .eyebrow{display:block;margin-top:1rem}
.jp-note{font-size:.9rem;line-height:1.9;margin:1rem 0;color:#c6c4c2}.jp-note a{color:#dfc68b;text-underline-offset:4px}
`;
