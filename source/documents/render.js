// Renders the brand guidelines PDF, press release PDF and social card with Chrome.
//   npm install puppeteer-core   then   node source/documents/render.js
const http = require('http'), fs = require('fs'), path = require('path');
const puppeteer = require('puppeteer-core');
const ROOT = path.resolve(__dirname, '../..');
const TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2' };
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const server = http.createServer((req, res) => fs.readFile(path.join(ROOT, decodeURIComponent(req.url)), (err, data) => {
  res.writeHead(err ? 404 : 200, { 'content-type': TYPES[req.url.split('.').pop()] || 'application/octet-stream' });
  res.end(data);
}));

server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}/`;
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
  const open = async (file, w, h) => {
    const page = await browser.newPage();
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await page.setViewport({ width: w, height: h });
    await page.goto(base + file, { waitUntil: 'networkidle0' });
    await page.evaluate(() => document.fonts.ready);
    return page;
  };
  let page = await open('source/graphics/social-card.html', 1200, 630);
  await page.screenshot({ path: path.join(ROOT, 'assets/img/social-card.png') });
  page = await open('source/documents/brand-guidelines.html', 1280, 720);
  await page.pdf({ path: path.join(ROOT, 'brand/ECIC27-Brand-Guidelines.pdf'), preferCSSPageSize: true, printBackground: true });
  // Pictures used inside the Word documents
  const pics = path.join(ROOT, 'source/documents/img');
  fs.mkdirSync(pics, { recursive: true });
  page = await open('source/documents/cover-banner.html', 1700, 650);
  await page.screenshot({ path: path.join(pics, 'cover-banner.png') });
  page = await open('venue.html', 1328, 900);
  await page.addStyleTag({ content: '.region{border:0}.region__label{font-size:20px!important}.region__label--venue{font-size:27px!important}' });
  await (await page.$('.region__map')).screenshot({ path: path.join(pics, 'venue-map.png'), clip: { x: 0, y: 180, width: 1216, height: 640 } });
  process.exit(0);
});
