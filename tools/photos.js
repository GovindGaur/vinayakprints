// Turns the originals in photos/ into the web versions the site uses.
//   npm run photos            converts photos that have no web version yet
//   npm run photos -- --all   converts every photo again
// Reads which photos are needed from data/products.json and data/site.json.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const root = path.join(__dirname, '..');
const read = f => JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8'));
const all = process.argv.includes('--all');
const SIZES = [[480, 72], [900, 68], [1400, 64]]; // width, WebP quality

const products = read('products.json');
const sizesFile = path.join(root, 'data', 'photo-sizes.json');
const known = fs.existsSync(sizesFile) ? JSON.parse(fs.readFileSync(sizesFile, 'utf8')) : {};

const findOriginal = name => ['.jpg', '.jpeg', '.png', '.webp']
  .map(ext => path.join(root, 'photos', name + ext)).find(fs.existsSync);

async function webVersions(name) {
  const done = SIZES.every(([w]) => fs.existsSync(path.join(root, 'assets/img', `${name}-${w}.webp`)));
  if (done && known[name] && !all) return 'kept';
  const file = findOriginal(name);
  if (!file) return done ? 'kept' : 'missing';
  const upright = await sharp(file).rotate().toBuffer({ resolveWithObject: true });
  known[name] = [upright.info.width, upright.info.height];
  for (const [w, quality] of SIZES) {
    await sharp(upright.data).resize({ width: w, withoutEnlargement: true }).webp({ quality, effort: 5 })
      .toFile(path.join(root, 'assets/img', `${name}-${w}.webp`));
  }
  return 'made';
}

// Square JPG that WhatsApp and Instagram show when a product link is shared.
async function sharePicture(product) {
  const out = path.join(root, 'assets/og', product.slug + '.jpg');
  const cover = product.photos[0];
  const file = findOriginal(cover.file);
  if (!file || (fs.existsSync(out) && !all)) return;
  const { data, info } = await sharp(file).rotate().toBuffer({ resolveWithObject: true });
  const side = Math.min(info.width, info.height);
  const at = (length, percent) => Math.round(Math.min(Math.max(length * percent / 100 - side / 2, 0), length - side));
  await sharp(data).extract({ left: at(info.width, cover.x), top: at(info.height, cover.y), width: side, height: side })
    .resize(800, 800).jpeg({ quality: 78, mozjpeg: true }).toFile(out);
}

(async () => {
  const names = [...new Set(products.flatMap(p => p.photos.map(f => f.file)))];
  const count = { made: 0, kept: 0, missing: 0 };
  let next = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (next < names.length) {
      const name = names[next++];
      const result = await webVersions(name);
      count[result]++;
      if (result === 'missing') console.error(`No original found: photos/${name}.jpg`);
    }
  }));
  for (const p of products) await sharePicture(p);
  const sorted = Object.fromEntries(names.filter(n => known[n]).sort().map(n => [n, known[n]]));
  fs.writeFileSync(sizesFile, JSON.stringify(sorted, null, 1).replace(/\[\s+(\d+),\s+(\d+)\s+\]/g, '[$1, $2]') + '\n');
  console.log(`Photos: ${count.made} converted, ${count.kept} already done, ${count.missing} missing`);
  if (count.missing) process.exitCode = 1;
})();
