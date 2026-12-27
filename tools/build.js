// Writes every page of the site from data/products.json and data/site.json.
//   npm run build
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = f => JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8'));
const site = read('site.json');
const products = read('products.json');
const photoSizes = read('photo-sizes.json');

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const categoryOf = slug => site.categories.find(c => c.slug === slug);
const inCategory = slug => products.filter(p => p.category === slug);
const rupees = n => '₹' + n.toLocaleString('en-IN');
const priceText = p => p.price ? rupees(p.price) : 'Price on WhatsApp';
const sizeText = p => p.sizes.length ? (p.sizes.length > 1 ? `${p.sizes[0]} to ${p.sizes.at(-1)}` : p.sizes[0]) : p.category === 'fabrics' ? 'Unstitched' : 'Ask for sizes';
const whatsapp = text => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
const letterFor = { 36: 'S', 38: 'M', 40: 'L', 42: 'XL', 44: 'XXL', 46: '3XL', 48: '4XL', 50: '5XL' };

const icon = {
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>',
  bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 12.5H4L5 8Z"/><path d="M8.5 10.500V7a3.5 3.5 0 0 1 7 0v3.5"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7h17M3.5 12h17M3.5 17h17"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 5.5 13 13M18.5 5.500l-13 13"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.200a8.7 8.7 0 0 0-7.5 13.100L3.3 20.700l4.5-1.200A8.7 8.7 0 1 0 12 3.200Z"/><path class="fill" d="M9.3 7.700c-.200-.500-.400-.500-.700-.500h-.500c-.900.4-1.3 1.2-1.3 2.1 0 1.2.900 2.5 1.9 3.7 1.2 1.3 2.8 2.3 4.4 2.7 1.1.300 2.3-.300 2.7-1.3.100-.400.1-.800 0-.900l-1.9-.900c-.300-.100-.500 0-.600.200l-.700.900c-.100.2-.300.2-.600.1-1.2-.500-2.2-1.4-2.9-2.5-.100-.200 0-.400.1-.500l.500-.600c.200-.200.2-.400.1-.600l-.500-1.900Z"/></svg>',
};

function img(photo, at, sizes, { eager = false, cls = '' } = {}) {
  const [w, h] = photoSizes[photo.file];
  const set = [480, 900, 1400].map(s => [s, Math.min(s, w)]).filter(([, real], i, a) => !i || real > a[i - 1][1])
    .map(([s, real]) => `${at}assets/img/${photo.file}-${s}.webp ${real}w`).join(', ');
  return `<img${cls ? ` class="${cls}"` : ''} src="${at}assets/img/${photo.file}-900.webp" srcset="${set}" sizes="${sizes}" width="${w}" height="${h}" alt="${esc(photo.alt)}" style="object-position:${photo.x}% ${photo.y}%"${eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`;
}

function card(p, at, { eager = false, level = 3 } = {}) {
  const sizes = '(min-width:1100px) 290px, (min-width:700px) 31vw, 46vw';
  const letters = p.sizes.map(s => letterFor[s] || s).join(' ');
  return `<li class="card" data-slug="${p.slug}" data-sizes="${letters}" data-colours="${p.colours.join(' ')}" data-text="${esc([p.name, categoryOf(p.category).name, p.fabric, ...p.colours, ...p.includes, p.about].join(' ').toLowerCase())}">
  <a href="${at}product/${p.slug}.html">
    <span class="frame">${img(p.photos[0], at, sizes, { eager })}${p.photos[1] ? img({ ...p.photos[1], alt: '' }, at, sizes, { cls: 'second' }) : ''}</span>
    <h${level}>${esc(p.name)}</h${level}>
    <span class="meta">${esc(sizeText(p))}</span>
    <span class="price">${esc(priceText(p))}</span>
  </a>
</li>`;
}
const grid = (list, at, opts) => `<ul class="grid">${list.map((p, i) => card(p, at, { ...opts, eager: opts?.eager && i < 4 })).join('\n')}</ul>`;

function page({ file, title, description, body, at = '', share = 'assets/og/home.jpg', data = [], current = '', cls = '' }) {
  const url = site.url + (file === 'index.html' ? '' : file);
  const link = (href, text, key) => `<a href="${at}${href}"${current === key ? ' aria-current="page"' : ''}>${text}</a>`;
  const nav = site.categories.map(c => link(`${c.slug}.html`, esc(c.name), c.slug)).join('') + link('wholesale.html', 'Wholesale', 'wholesale') + link('contact.html', 'Contact', 'contact');
  const hidden = file === '404.html';
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  fs.writeFileSync(path.join(root, file), `<!doctype html>
<html lang="en-IN" data-root="${at}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${hidden ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${site.name}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${site.url}${share}">
<meta name="twitter:card" content="summary_large_image">`}
<meta name="theme-color" content="#14234f">
<link rel="icon" href="${at}assets/logo/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="${at}assets/logo/touch-icon.png">
<link rel="preload" href="${at}assets/fonts/rozha-one.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${at}assets/css/style.css">
${data.map(d => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body${cls ? ` class="${cls}"` : ''}>
<a class="skip" href="#main">Skip to content</a>
<aside class="notice" aria-label="Shop information"><span><span class="wide">Wholesale and retail. </span>We ship all over India.</span> <a href="tel:+${site.whatsapp}">Call ${site.phoneShown}</a></aside>
<header class="top">
  <button class="icon only-small" type="button" data-open="menu" aria-label="Open menu">${icon.menu}</button>
  <a class="brand" href="${at}index.html"><img src="${at}assets/logo/emblem.webp" width="54" height="54" alt=""><span>${site.name}</span></a>
  <nav class="links" aria-label="Main">${nav}</nav>
  <button class="icon" type="button" data-open="search" aria-label="Search">${icon.search}</button>
  <button class="icon" type="button" data-open="bag" aria-label="Open bag">${icon.bag}<b class="count" hidden></b></button>
</header>
<main id="main">
${body}
</main>
<footer class="foot">
  <div class="wrap">
    <div class="foot-brand"><img src="${at}assets/logo/emblem.webp" width="112" height="112" alt="Vinayak Prints, a unit of Factory Outlet" loading="lazy"><p>Pure cotton suits, kurtis, shirts and fabrics from Jodhpur. Since ${site.since}.</p></div>
    <nav aria-label="Shop"><h2>Shop</h2>${link('shop.html', 'Everything', '')}${site.categories.map(c => link(`${c.slug}.html`, esc(c.name), '')).join('')}</nav>
    <nav aria-label="Orders"><h2>Orders</h2>${link('index.html#ordering', 'How to order', '')}${link('wholesale.html', 'Wholesale', '')}${link('contact.html', 'Contact and address', '')}</nav>
    <div><h2>Talk to us</h2><a href="${whatsapp('Hello Vinayak Prints, I have a question.')}" target="_blank" rel="noopener">WhatsApp ${site.phoneShown}</a><a href="${site.instagram}" target="_blank" rel="noopener">Instagram @vina_yakprints</a><address>${site.address.join('<br>')}</address></div>
  </div>
</footer>
<dialog id="menu" class="drawer left" aria-label="Menu"><div class="drawer-head"><b>Menu</b><button class="icon" type="button" data-close aria-label="Close menu">${icon.close}</button></div><nav aria-label="Menu">${link('shop.html', 'Shop everything', 'shop')}${nav}</nav></dialog>
<dialog id="search" class="sheet" aria-label="Search"><form action="${at}shop.html"><label for="q">Search the shop</label><div class="field">${icon.search}<input id="q" name="q" type="search" autocomplete="off" placeholder="Lehriya, cord set, blue"><button class="icon" type="button" data-close aria-label="Close search">${icon.close}</button></div></form><ul class="found" aria-live="polite"></ul></dialog>
<dialog id="bag" class="drawer" aria-label="Your bag"><div class="drawer-head"><b>Your bag</b><button class="icon" type="button" data-close aria-label="Close bag">${icon.close}</button></div><div class="bag-body"></div></dialog>
<div class="toast" role="status" aria-live="polite"></div>
<script src="${at}assets/js/catalogue.js" defer></script>
<script src="${at}assets/js/app.js" defer></script>
</body>
</html>
`);
  if (!hidden) pages.push(url);
}
const pages = [];

const crumbs = list => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([name, file], i) => ({ '@type': 'ListItem', position: i + 1, name, item: site.url + file })) });
const store = {
  '@context': 'https://schema.org', '@type': 'ClothingStore', name: site.name, url: site.url, image: site.url + 'assets/og/home.jpg', logo: site.url + 'assets/logo/emblem.webp',
  telephone: '+' + site.whatsapp, foundingDate: site.since, sameAs: [site.instagram],
  address: { '@type': 'PostalAddress', streetAddress: '139, Near Birla School, Chopasni', addressLocality: 'Jodhpur', addressRegion: 'Rajasthan', addressCountry: 'IN' },
};

// ---------- home
const cloth = [['lehriya', 'pink-orange-lehriya-suit', 84], ['katha', 'katha-fabric', 66], ['red', 'red-lehriya-suit', 93], ['navy', 'navy-leaf-cord-set', 58], ['jaal', 'rust-jaal-kurti-pant', 80], ['maroon', 'maroon-stripe-suit', 70]];
const bySlug = Object.fromEntries(products.map(p => [p.slug, p]));
const plus = products.filter(p => p.sizes.includes('5XL'));
const material = bySlug['kalamkari-dress-material'];
page({
  file: 'index.html', title: 'Vinayak Prints, Jodhpur: cotton suits, kurtis, shirts and fabrics', data: [store], cls: 'home',
  description: 'Printed cotton suits, cord sets, kurtis, men\'s shirts and fabrics from Jodhpur. Wholesale and retail since 1998. Order on WhatsApp, shipped all over India.',
  body: `<section class="hero">
  <div class="hero-text">
    <h1>Cotton prints from our Jodhpur shop, since ${site.since}</h1>
    <p>Suits, cord sets, kurtis, men's shirts and fabrics. Pick what you like, send it to us on WhatsApp, and we ship it anywhere in India.</p>
    <p class="actions"><a class="button" href="shop.html">Shop everything</a><a class="button ghost" href="${whatsapp('Hello Vinayak Prints, I would like to see your latest collection.')}" target="_blank" rel="noopener">${icon.whatsapp}Message us</a></p>
  </div>
  <ul class="cloth" aria-label="Prints in the shop">${cloth.map(([n, slug, len]) => `<li style="--len:${len}%"><a href="product/${slug}.html"><img src="assets/img/cloth-${n}.webp" width="420" height="1100" alt=""${' fetchpriority="high"'}><span>${esc(bySlug[slug].name)}</span></a></li>`).join('')}</ul>
</section>

<section class="wrap band"><h2>What are you looking for?</h2>
  <ul class="types">${site.categories.map(c => { const p = products.flatMap(x => x.photos).find(f => f.file === c.photo); return `<li><a href="${c.slug}.html"><span class="frame">${img({ ...p, alt: '' }, '', '(min-width:900px) 240px, 46vw')}</span><b>${esc(c.name)}</b></a></li>`; }).join('')}</ul>
</section>

<section class="wrap band new"><div class="split-head"><h2>New in the shop</h2><a href="shop.html">See all ${products.length}</a></div>${grid(products.filter(p => !p.sizes.includes('5XL')).slice(0, 8), '')}</section>

<section class="wall band"><div class="wrap"><div class="split-head"><h2>Kurtis in 3XL, 4XL and 5XL</h2><a href="kurtis.html">See all kurtis</a></div>
  <ul class="grid row" tabindex="0" aria-label="Plus size kurtis">${plus.map(p => card(p, '')).join('')}</ul></div>
</section>

<section class="wrap band material">
  <a class="frame" href="product/${material.slug}.html">${img(material.photos[0], '', '(min-width:900px) 620px, 92vw')}</a>
  <div><h2>Dress material in eight colours</h2><p>${esc(material.about)}</p>
    <dl class="lengths"><div><dt>Top</dt><dd>2.50 m</dd></div><div><dt>Bottom</dt><dd>2.25 m</dd></div><div><dt>Dupatta</dt><dd>2.50 m</dd></div></dl>
    <p class="actions"><a class="button" href="product/${material.slug}.html">Choose a colour</a></p></div>
</section>

<section class="ink band" id="ordering"><div class="wrap ordering"><div><h2>Ordering takes one message</h2>
  <ol><li><b>Fill your bag.</b> Choose the pieces, sizes and quantity.</li><li><b>Send it on WhatsApp.</b> The message is written for you.</li><li><b>We reply.</b> You get the price, stock and delivery cost before you decide.</li></ol></div>
  <figure><blockquote><p>Hello Vinayak Prints, I would like to order:</p><p>1. Rani Pink Embroidered Cord Set<br>Size: 40, Quantity: 1</p><p>Please confirm the price, stock and delivery cost.</p></blockquote><figcaption>An example of the message you send</figcaption></figure></div>
</section>

<section class="wrap band visit"><div><h2>Buying for your own shop?</h2><p>We sell wholesale as well as retail. Tell us what you need and how many pieces, and we will send you the details on WhatsApp.</p><p class="actions"><a class="button" href="wholesale.html">Wholesale enquiry</a></p></div>
  <div><h2>Come and see the cloth</h2><address>${site.address.join('<br>')}</address><p class="actions"><a class="button line" href="${site.map}" target="_blank" rel="noopener">Open in Google Maps</a></p></div>
  <blockquote class="promise"><p>It's never just an order for us, it's your trust that makes it special!</p></blockquote>
</section>`,
});

// ---------- shop and category pages
const colourOrder = ['pink', 'red', 'orange', 'yellow', 'green', 'blue', 'navy', 'purple', 'maroon', 'brown', 'cream', 'white', 'grey', 'black'];
function listing(file, title, heading, intro, list, current) {
  const letters = [...new Set(list.flatMap(p => p.sizes.map(s => letterFor[s] || s)))].sort((a, b) => Object.values(letterFor).indexOf(a) - Object.values(letterFor).indexOf(b));
  const numberFor = Object.fromEntries(Object.entries(letterFor).map(([n, l]) => [l, n]));
  const colours = colourOrder.filter(c => list.some(p => p.colours.includes(c)));
  const chip = (name, value, inner) => `<label class="chip ${name}"><input type="checkbox" name="${name}" value="${value}"><span>${inner}</span></label>`;
  const tabs = [['shop', 'Everything'], ...site.categories.map(c => [c.slug, c.name])];
  page({
    file, title, description: intro + ' Order on WhatsApp, shipped all over India.', current,
    data: [crumbs([['Home', ''], [heading, file]])],
    body: `<div class="wrap listing">
  <h1>${esc(heading)}</h1><p class="intro">${esc(intro)}</p>
  <nav class="tabs" aria-label="Categories">${tabs.map(([s, n]) => `<a href="${s}.html"${s === current ? ' aria-current="page"' : ''}>${esc(n)}</a>`).join('')}</nav>
  <form class="filters">
    ${letters.length ? `<fieldset><legend>Size</legend><div class="chips">${letters.map(l => chip('size', l, `${l} <small>${numberFor[l]}</small>`)).join('')}</div></fieldset>` : ''}
    <fieldset><legend>Colour</legend><div class="chips">${colours.map(c => chip('colour', c, `<i style="--c:var(--${c})"></i>${c[0].toUpperCase() + c.slice(1)}`)).join('')}</div></fieldset>
    <p class="result"><output aria-live="polite">${list.length} ${list.length === 1 ? 'piece' : 'pieces'}</output><label>Sort <select name="sort"><option value="new">Newest first</option><option value="name">Name A to Z</option></select></label><button type="reset" class="text" hidden>Clear filters</button></p>
  </form>
  ${grid(list, '', { eager: true, level: 2 })}
  <div class="none" hidden><p>Nothing matches that. Try fewer filters, or ask us: we may have it in the shop.</p><a class="button" href="${whatsapp('Hello Vinayak Prints, I am looking for: ')}" target="_blank" rel="noopener">${icon.whatsapp}Ask on WhatsApp</a></div>
</div>`,
  });
}
listing('shop.html', 'Shop all cotton clothing and fabrics | Vinayak Prints', 'Everything in the shop', 'Suits, cord sets, kurtis, men\'s shirts and fabrics in printed cotton.', products, 'shop');
for (const c of site.categories) listing(`${c.slug}.html`, `${c.name} | Vinayak Prints, Jodhpur`, c.name, c.intro, inCategory(c.slug), c.slug);

// ---------- product pages
for (const p of products) {
  const cat = categoryOf(p.category);
  const related = [...inCategory(p.category).filter(x => x !== p), ...products.filter(x => x.category !== p.category)].slice(0, 4);
  const facts = [['Fabric', p.fabric], ['Includes', p.includes.join(', ')], ['Sizes', p.sizes.join(', ') || (p.category === 'fabrics' ? 'Unstitched' : 'Ask us on WhatsApp')]].filter(([, v]) => v);
  page({
    file: `product/${p.slug}.html`, at: '../', title: `${p.name} | Vinayak Prints`, description: p.about + ' Order on WhatsApp.', share: `assets/og/${p.slug}.jpg`, current: p.category,
    data: [crumbs([['Home', ''], [cat.name, `${cat.slug}.html`], [p.name, `product/${p.slug}.html`]])],
    body: `<article class="wrap product" data-slug="${p.slug}">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="../index.html">Home</a><a href="../${cat.slug}.html">${esc(cat.name)}</a></nav>
  <div class="gallery${p.photos.length === 1 ? ' single' : ''}"${p.photos.length > 1 ? ' tabindex="0" role="group" aria-label="Photos, scroll sideways on a phone"' : ''}>${p.photos.map((f, i) => { const [w, h] = photoSizes[f.file], wide = i === 0 && p.photos.length % 2; return `<button type="button" class="frame"${wide && w > h ? ` style="--shape:${w}/${h}"` : ''} data-zoom="../assets/img/${f.file}-1400.webp" id="photo-${f.file}" aria-label="Enlarge photo: ${esc(f.alt)}">${img(f, '../', `(min-width:861px) ${wide ? 51 : 26}vw, ${p.photos.length === 1 ? 92 : 88}vw`, { eager: i === 0 })}</button>`; }).join('')}</div>
  <form class="buy">
    <h1>${esc(p.name)}</h1>
    <p class="price">${esc(priceText(p))}</p>${p.price ? '' : '<p class="hint">Send us a message and we reply with the price, stock and delivery cost.</p>'}
    ${p.choices ? `<fieldset class="choices"><legend>Colour</legend>${p.choices.map(c => { const f = p.photos.find(x => x.file === c.photo); return `<label><input type="radio" name="choice" value="${esc(c.name)}" data-photo="${c.photo}"><span>${img({ ...f, alt: '' }, '../', '72px')}${esc(c.name)}</span></label>`; }).join('')}</fieldset>` : ''}
    ${p.sizes.length ? `<fieldset class="sizes"><legend>Size</legend>${[...p.sizes, 'Not sure'].map(s => `<label class="chip"><input type="radio" name="size" value="${s}"><span>${s}</span></label>`).join('')}</fieldset>` : ''}
    <div class="qty"><label for="qty">Quantity</label><div><button type="button" data-step="-1" aria-label="One less">−</button><input id="qty" name="qty" type="number" inputmode="numeric" min="1" max="99" value="1"><button type="button" data-step="1" aria-label="One more">+</button></div></div>
    <p class="error" role="alert"></p>
    <div class="order"><a class="button" data-order href="${esc(whatsapp(`Hello Vinayak Prints, I would like to order:\n\n1. ${p.name}\n${site.url}product/${p.slug}.html\n\nPlease confirm the price, stock and delivery cost.`))}" target="_blank" rel="noopener">${icon.whatsapp}Order on WhatsApp</a><button class="button line" type="submit">Add to bag</button></div>
    <p class="about">${esc(p.about)}</p>
    <ul class="details">${p.details.map(d => `<li>${esc(d)}</li>`).join('')}</ul>
    <dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <p class="hint">Colours can look slightly different on a screen. <a href="${p.instagram}" target="_blank" rel="noopener">See the original post on Instagram</a></p>
  </form>
</article>
<section class="wrap band"><h2>You may also like</h2>${grid(related, '../')}</section>
<dialog id="zoom" class="zoom" aria-label="Enlarged photo"><button class="icon" type="button" data-close aria-label="Close photo">${icon.close}</button><img alt=""></dialog>`,
  });
}

// ---------- wholesale, contact, 404
page({
  file: 'wholesale.html', title: 'Wholesale cotton suits, kurtis and fabrics | Vinayak Prints, Jodhpur', current: 'wholesale', data: [crumbs([['Home', ''], ['Wholesale', 'wholesale.html']])],
  description: 'Wholesale cotton suits, cord sets, kurtis, shirts and fabrics from Jodhpur. Send your requirement on WhatsApp. Shipping all over India.',
  body: `<section class="wall band"><div class="wrap two"><div><h1>Wholesale</h1><p>We supply suits, cord sets, kurtis, men's shirts and fabrics to shops and resellers as well as single customers, and ship all over India.</p><p>Fill in what you need. It opens WhatsApp with your message ready to send. We reply with rates, minimum quantity and what is in stock.</p></div>
  <form class="enquiry"><label for="w-name">Your name<input id="w-name" name="name" autocomplete="name" required></label><label for="w-city">City<input id="w-city" name="city" autocomplete="address-level2" required></label>
    <fieldset><legend>What do you need?</legend>${site.categories.map(c => `<label class="chip"><input type="checkbox" name="need" value="${esc(c.name)}"><span>${esc(c.name)}</span></label>`).join('')}</fieldset>
    <label for="w-note">Sizes, colours and number of pieces<textarea id="w-note" name="note" rows="3"></textarea></label><button class="button" type="submit">${icon.whatsapp}Continue on WhatsApp</button></form></div></section>
<section class="wrap band"><h2>Some of what we sell</h2>${grid(['striped-floral-cord-set', 'red-lehriya-suit', 'plus-kurti-2', 'katha-fabric'].map(s => bySlug[s]), '')}</section>`,
});
page({
  file: 'contact.html', title: 'Contact and shop address | Vinayak Prints, Jodhpur', current: 'contact', data: [store, crumbs([['Home', ''], ['Contact', 'contact.html']])],
  description: `Vinayak Prints, ${site.address.join(', ')}. WhatsApp or call ${site.phoneShown}.`,
  body: `<section class="wall band"><div class="wrap two contact"><div><h1>Talk to us, or visit the shop</h1><p>Vinayak Prints has been selling cotton clothing and fabrics in Jodhpur since ${site.since}, wholesale and retail.</p>
  <p class="actions"><a class="button" href="${whatsapp('Hello Vinayak Prints, I have a question.')}" target="_blank" rel="noopener">${icon.whatsapp}WhatsApp us</a><a class="button ghost" href="tel:+${site.whatsapp}">Call ${site.phoneShown}</a></p></div>
  <div class="place"><h2>Shop address</h2><address>${site.address.join('<br>')}</address><p><a href="${site.map}" target="_blank" rel="noopener">Open in Google Maps</a></p><h2>Instagram</h2><p><a href="${site.instagram}" target="_blank" rel="noopener">@vina_yakprints</a></p><p class="hint">Please message before you travel, so we can tell you if the shop is open.</p></div></div></section>`,
});
const base = new URL(site.url).pathname;
page({ file: '404.html', at: base, title: 'Page not found | Vinayak Prints', description: 'This page does not exist.', body: `<section class="wall band lost"><div class="wrap"><h1>This page is not here</h1><p>The piece may have been removed, or the link has a typing mistake.</p><p class="actions"><a class="button" href="${base}shop.html">Shop everything</a></p></div></section>` });

// ---------- files the pages and search engines use
fs.writeFileSync(path.join(root, 'assets/js/catalogue.js'), `window.SHOP = ${JSON.stringify({ url: site.url, whatsapp: site.whatsapp, products: products.map(p => ({ slug: p.slug, name: p.name, category: categoryOf(p.category).name, price: p.price, sizes: p.sizes, choices: (p.choices || []).map(c => c.name), photo: p.photos[0].file, text: [p.name, categoryOf(p.category).name, p.fabric, ...p.colours, p.about].join(' ').toLowerCase() })) })};\n`);
fs.writeFileSync(path.join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(u => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(root, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}sitemap.xml\n`);
fs.writeFileSync(path.join(root, '.nojekyll'), '');
const wanted = new Set(products.map(p => p.slug + '.html'));
for (const f of fs.readdirSync(path.join(root, 'product'))) if (!wanted.has(f)) fs.unlinkSync(path.join(root, 'product', f));
console.log(`Built ${pages.length + 1} pages, ${products.length} products`);
