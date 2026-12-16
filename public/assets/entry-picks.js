(() => {
  const root = document.getElementById('scentEntry');
  const data = window.SILLAGE_FRAGRANCES;
  if (!root || !Array.isArray(data) || !data.length) return;
  const buttons = Array.from(root.querySelectorAll('[data-audience]'));
  const order = { men: ['men','men','unisex'], women: ['women','women','unisex'], all: ['unisex','women','men'] };
  const label = { men:'メンズ', women:'レディース', unisex:'ユニセックス' };
  const picks = root.querySelector('#scentEntryPicks');
  const firstPick = {men:'montblanc-legend-spirit-edt', women:'chanel-coco-mademoiselle-edp', all:'hermes-un-jardin-sur-le-nil-edt'};
  const families = {citrus:'シトラス',aromatic:'アロマティック',floral:'フローラル',fruity:'フルーティ',gourmand:'グルマン',amber:'アンバー',woody:'ウッディ',chypre:'シプレ',musk:'ムスク',aquatic:'アクアティック'};
  const key = 'sillage:recommendation-choice:v1';
  function render(choice) {
    if (!Object.hasOwn(order,choice)) return;
    const selected = [];
    for (const gender of order[choice]) {
      const pool = data.filter(p => p.gender === gender && p.slug && p.name && !selected.some(s => s.slug === p.slug));
      // Within each group prefer a different brand, price band and scent family.
      const score = p => selected.reduce((n,s) => n + 4*(p.brand !== s.brand) + 2*(p.priceTier !== s.priceTier) + (p.family !== s.family),0);
      pool.sort((a,b) => score(b)-score(a));
      if (pool.length) selected.push(pool.find(p => !selected.length && p.slug === firstPick[choice]) || pool[0]);
    }
    const list = document.createElement('ul');
    for (const p of selected) {
      const li = document.createElement('li'), a = document.createElement('a'), info = document.createElement('small');
      info.textContent = p.brand + ' ／ ' + label[p.gender];
      a.href = '/items/' + encodeURIComponent(p.slug);
      if (p.img) {
        const photo = document.createElement('img');
        photo.alt = ''; photo.width = photo.height = 62;
        photo.addEventListener('error', () => photo.remove(), {once:true});
        photo.src = p.img;
        a.append(photo);
      }
      const copy = document.createElement('span'), details = document.createElement('small');
      details.textContent = [families[p.family],p.price].filter(Boolean).join(' ／ ');
      copy.append(info,document.createTextNode(p.name),details);
      a.append(copy); li.append(a); list.append(li);
    }
    picks.replaceChildren(list);
    buttons.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.audience === choice)));
  }
  root.hidden = false;
  try { render(localStorage.getItem(key)); } catch {}
  buttons.forEach(b => b.addEventListener('click',() => {
    render(b.dataset.audience);
    try { localStorage.setItem(key,b.dataset.audience); } catch {}
  }));
})();
