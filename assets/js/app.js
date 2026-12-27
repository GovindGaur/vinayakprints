(() => {
  const { products, whatsapp, url } = window.SHOP;
  const root = document.documentElement.dataset.root;
  const $ = (s, from = document) => from.querySelector(s);
  const $$ = (s, from = document) => [...from.querySelectorAll(s)];
  const find = slug => products.find(p => p.slug === slug);
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const live = location.protocol.startsWith('http') && !/^(localhost|127\.)/.test(location.hostname);
  const linkTo = slug => live ? new URL(`${root}product/${slug}.html`, location.href).href : `${url}product/${slug}.html`;
  const chat = text => `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`;
  const photo = p => el('img', { src: `${root}assets/img/${p.photo}-480.webp`, alt: '', loading: 'lazy' });
  const rupees = n => '₹' + n.toLocaleString('en-IN');

  // ---- bag, kept in this browser only
  const KEY = 'vinayak-bag';
  const clamp = n => Math.min(99, Math.max(1, Math.round(n) || 1));
  let bag = [];
  try {
    bag = JSON.parse(localStorage.getItem(KEY)) || [];
    bag = bag.filter(i => find(i.slug)).map(i => ({ slug: i.slug, size: String(i.size || ''), choice: String(i.choice || ''), qty: clamp(i.qty) }));
  } catch { bag = []; }
  const orderText = items => ['Hello Vinayak Prints, I would like to order:', '',
    ...items.flatMap((i, n) => {
      const facts = [i.choice && `Colour: ${i.choice}`, i.size && (i.size === 'Not sure' ? 'Size: please help me choose' : `Size: ${i.size}`), `Quantity: ${i.qty}`];
      return [`${n + 1}. ${find(i.slug).name}`, facts.filter(Boolean).join(', '), linkTo(i.slug), ''];
    }), 'Please confirm the price, stock and delivery cost.'].join('\n');

  function saveBag() {
    try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch { /* private mode: the bag lasts until the tab closes */ }
    drawBag();
  }
  function drawBag() {
    const total = bag.reduce((n, i) => n + i.qty, 0);
    const badge = $('.count');
    badge.textContent = total; badge.hidden = !total;
    badge.parentElement.setAttribute('aria-label', total ? `Open bag, ${total} ${total === 1 ? 'piece' : 'pieces'}` : 'Open bag');
    const body = $('.bag-body');
    if (!bag.length) {
      body.replaceChildren(el('p', { textContent: 'Your bag is empty. Add the pieces you like, then send them to us in one message.' }), el('a', { className: 'button', href: `${root}shop.html`, textContent: 'Shop everything' }));
      return;
    }
    const list = el('ul', {}, ...bag.map((item, at) => {
      const p = find(item.slug);
      const step = (by, label, sign) => el('button', { type: 'button', ariaLabel: `${label}: ${p.name}`, textContent: sign, disabled: item.qty + by > 99, onclick: () => { if (item.qty + by < 1) bag.splice(at, 1); else item.qty += by; saveBag(); focusBag(at); } });
      return el('li', {}, photo(p), el('div', {},
        el('a', { href: `${root}product/${p.slug}.html`, textContent: p.name }),
        el('small', { textContent: [item.choice, item.size && (item.size === 'Not sure' ? 'Size to be decided' : `Size ${item.size}`), p.price ? rupees(p.price) : 'Price on WhatsApp'].filter(Boolean).join(', ') }),
        el('div', { className: 'qty' }, el('div', {}, step(-1, 'One less', '−'), el('output', { textContent: item.qty }), step(1, 'One more', '+')),
          el('button', { type: 'button', className: 'text', textContent: 'Remove', ariaLabel: `Remove ${p.name}`, onclick: () => { bag.splice(at, 1); saveBag(); focusBag(at); } }))));
    }));
    const priced = bag.every(i => find(i.slug).price);
    const sum = priced ? `Total ${rupees(bag.reduce((n, i) => n + i.qty * find(i.slug).price, 0))}, before delivery.` : 'Nothing is charged here. We reply with the price, stock and delivery cost.';
    body.replaceChildren(list, el('div', { className: 'bag-end' }, el('p', { textContent: sum }), el('a', { className: 'button', href: chat(orderText(bag)), target: '_blank', rel: 'noopener', textContent: 'Send order on WhatsApp' })));
  }
  const focusBag = at => ($$('.bag-body li')[Math.min(at, bag.length - 1)]?.querySelector('button') || $('#bag [data-close]')).focus();
  let hide;
  const toast = text => { const t = $('.toast'); t.textContent = text; t.classList.add('on'); clearTimeout(hide); hide = setTimeout(() => t.classList.remove('on'), 2600); };
  drawBag();
  addEventListener('storage', e => { if (e.key === KEY) location.reload(); });

  // ---- menu, search and bag panels
  document.addEventListener('click', e => {
    const open = e.target.closest('[data-open]');
    if (open) { document.getElementById(open.dataset.open).showModal(); if (open.dataset.open === 'search') $('#q').focus(); }
    if (e.target.closest('[data-close]')) e.target.closest('dialog').close();
  });
  // a tap outside a panel closes it (listening on each panel, because iPhones do not pass such taps up to the document)
  for (const d of $$('dialog')) d.addEventListener('click', e => {
    const r = d.getBoundingClientRect();
    if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close();
  });

  const words = q => q.toLowerCase().replace(/['’]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
  const matches = (text, q) => { const plain = text.replace(/['’]/g, ''); return words(q).every(w => plain.includes(w) || (w.length > 3 && w.endsWith('s') && plain.includes(w.slice(0, -1)))); };
  $('#q').addEventListener('input', e => {
    const q = e.target.value.trim(), hits = q ? products.filter(p => matches(p.text, q)) : [];
    $('.found').replaceChildren(...hits.slice(0, 6).map(p => el('li', {}, el('a', { href: `${root}product/${p.slug}.html` }, photo(p), el('span', {}, p.name, el('small', { textContent: p.category }))))),
      ...(q && !hits.length ? [el('li', { textContent: 'Nothing found. Try a colour, a print or a type of clothing.' })] : []));
  });

  // ---- filters on the shop pages; choices live in the address so a filtered page can be shared
  const filters = $('.filters');
  if (filters) {
    const grid = $('.listing .grid'), cards = $$('.card', grid), asked = new URLSearchParams(location.search);
    const q = asked.get('q') || '';
    if (q) { $('.listing h1').textContent = `Results for “${q}”`; $('.intro').hidden = true; }
    for (const name of ['size', 'colour']) for (const v of (asked.get(name) || '').split(',')) { const box = $$(`[name=${name}]`, filters).find(b => b.value === v); if (box) box.checked = true; }
    if (asked.get('sort') === 'name') filters.elements.sort.value = 'name';
    const apply = () => {
      const on = name => $$(`[name=${name}]:checked`, filters).map(b => b.value);
      const size = on('size'), colour = on('colour'), sort = filters.elements.sort.value;
      const hit = (picked, have) => !picked.length || picked.some(v => have.split(' ').includes(v));
      let shown = 0;
      for (const c of cards) { c.hidden = !(hit(size, c.dataset.sizes) && hit(colour, c.dataset.colours) && matches(c.dataset.text, q)); shown += !c.hidden; }
      const name = c => $('h2', c).textContent;
      grid.append(...(sort === 'name' ? [...cards].sort((a, b) => name(a).localeCompare(name(b))) : cards));
      $('output', filters).textContent = `${shown} ${shown === 1 ? 'piece' : 'pieces'}`;
      $('.none').hidden = shown > 0;
      $('[type=reset]', filters).hidden = !(size.length || colour.length || q);
      const next = new URLSearchParams();
      if (q) next.set('q', q);
      if (size.length) next.set('size', size.join(','));
      if (colour.length) next.set('colour', colour.join(','));
      if (sort !== 'new') next.set('sort', sort);
      try { history.replaceState(null, '', String(next) ? `?${next}` : location.pathname); } catch { /* opened as a local file */ }
    };
    filters.addEventListener('change', apply);
    filters.addEventListener('submit', e => e.preventDefault());
    filters.addEventListener('reset', () => { if (q) location.href = location.pathname; else setTimeout(apply); });
    apply();
  }

  // ---- product page
  const buy = $('.buy');
  if (buy) {
    const p = find($('.product').dataset.slug), error = $('.error'), order = $('[data-order]'), qty = buy.elements.qty;
    const chosen = () => ({ slug: p.slug, size: buy.elements.size?.value || '', choice: buy.elements.choice?.value || '', qty: clamp(qty.value) });
    const missing = i => p.choices.length && !i.choice ? 'Choose a colour first.' : p.sizes.length && !i.size ? 'Choose a size first, or “Not sure”.' : '';
    const refresh = () => { const i = chosen(); order.href = chat(orderText([i])); if (!missing(i)) error.textContent = ''; };
    const stop = i => { const m = missing(i); error.textContent = m; if (m) { const first = $(`[name=${m.includes('colour') ? 'choice' : 'size'}]`, buy); first.focus({ preventScroll: true }); first.closest('fieldset').scrollIntoView({ block: 'center', behavior: 'smooth' }); } return !!m; };
    buy.addEventListener('input', refresh);
    qty.addEventListener('change', () => { qty.value = clamp(qty.value); refresh(); });
    buy.addEventListener('click', e => { const s = e.target.closest('[data-step]'); if (s) { qty.value = clamp(+qty.value + +s.dataset.step); refresh(); } });
    buy.addEventListener('change', e => { const f = e.target.dataset.photo; if (f) document.getElementById(`photo-${f}`).scrollIntoView({ block: 'nearest', inline: 'start', behavior: 'smooth' }); });
    order.addEventListener('click', e => { if (stop(chosen())) e.preventDefault(); });
    buy.addEventListener('submit', e => {
      e.preventDefault();
      const i = chosen();
      if (stop(i)) return;
      const same = bag.find(b => b.slug === i.slug && b.size === i.size && b.choice === i.choice);
      if (same) same.qty = clamp(same.qty + i.qty); else bag.push(i);
      saveBag(); toast('Added to your bag');
    });
    refresh();
    $('.gallery').addEventListener('click', e => { const b = e.target.closest('[data-zoom]'); if (!b) return; const big = $('#zoom img'); big.src = b.dataset.zoom; big.alt = $('img', b).alt; $('#zoom').showModal(); });
  }

  // ---- wholesale enquiry
  $('.enquiry')?.addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target), need = f.getAll('need').join(', '), note = f.get('note').trim();
    const text = ['Hello Vinayak Prints, I have a wholesale enquiry.', '', `Name: ${f.get('name').trim()}`, `City: ${f.get('city').trim()}`,
      ...(need ? [`Looking for: ${need}`] : []), ...(note ? [`Details: ${note}`] : []), '', 'Please send me your rates and minimum quantity.'];
    open(chat(text.join('\n')), '_blank', 'noopener');
  });
})();
