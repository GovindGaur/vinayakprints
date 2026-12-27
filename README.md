# Vinayak Prints

Static shop website for Vinayak Prints, Jodhpur. Plain HTML, CSS and JavaScript, no server. Orders go to the shop on WhatsApp.

## Change something

| To change | Edit | Then run |
| --- | --- | --- |
| Product name, price, sizes, text | `data/products.json` | `npm run build` |
| Phone, address, web address, categories | `data/site.json` | `npm run build` |
| Colours, spacing, fonts | `assets/css/style.css` | nothing |

The HTML pages are generated, so do not edit them by hand. Run `npm install` once before the first build.

**Prices.** Every product has `"price": null`, which shows "Price on WhatsApp". Put a number there, for example `"price": 1299`, and the page shows ₹1,299 and the bag adds up a total.

## Add a product

1. Put the photos in `photos/`, named like `green-suit-1.jpg`, `green-suit-2.jpg`. Portrait photos work best.
2. Copy an existing entry in `data/products.json` and change it. The first photo is the cover. `x` and `y` (0 to 100) say which part of a photo must stay visible when it is cropped.
3. Run `npm run photos`, then `npm run build`.

`photos/` is not committed. Keep your originals somewhere safe.

## Preview

Open `index.html` in a browser.

## Web address

If the site moves to its own domain, change `url` in `data/site.json` and run `npm run build`. Links, the sitemap and WhatsApp messages follow it.
