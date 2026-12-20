const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { require: fromTs } = require('tsx/cjs/api');
const { studioFor } = fromTs('../../client/src/approved/studioFor.ts', __filename);
const { destinations, redirectPage } = require('./build-de-next.cjs');

const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
const app = read('client/src/App.tsx');
const menu = read('client/src/components/MegaMenu.tsx');
const footer = read('client/src/pages/sections/DigeratiEnhancedFooterSection.tsx');
const home = read('client/src/approved/Homepage.tsx');

test('all nine old bookmarks forward immediately to the corresponding React page', () => {
  const routes = {
    'index.html': '/',
    'managed-it.html': '/solutions/managed-it-support',
    'co-managed.html': '/solutions/co-managed-it',
    'cybersecurity.html': '/solutions/security-operations',
    'recovery.html': '/solutions/backup-disaster-recovery',
    'law.html': '/industries/law-firms',
    'accounting.html': '/industries/accounting-finance',
    'healthcare.html': '/industries/healthcare',
    'real-estate.html': '/industries/real-estate',
  };
  const files = fs.readdirSync(path.join(root, 'public/de-next'));
  assert.deepEqual(files.sort(), Object.keys(routes).sort());
  const serviceData = read('client/src/pages/routes/servicePages.tsx');
  for (const [file, target] of Object.entries(routes)) {
    const html = read('public/de-next/' + file);
    assert.equal(html, redirectPage(...destinations[path.basename(file, '.html')]), file);
    assert.match(html, /<meta name="robots" content="noindex,nofollow">/);
    assert.ok(html.includes('<meta http-equiv="refresh" content="0; url=' + target + '">'), file);
    assert.ok(html.includes('<a href="' + target + '">'), file);
    assert.doesNotMatch(html, /<script|<style|<link|<img|<form|<dialog/i);
    if (target === '/solutions/security-operations') {
      assert.match(serviceData, /['"]security-operations['"]:\s*\{/);
      assert.ok(app.includes('path={`/solutions/${key}`}'));
    } else {
      assert.ok(app.includes('path="' + target + '"'), target);
    }
  }
});

test('the approved header, report cover and footer use the two original WebPs', () => {
  const brand = read('client/src/lib/brandAssets.ts');
  const assets = {
    DE_LOGO_PRIMARY: ['digerati-wordmark-light.svg', 'cd69a3f4779d3b7cede4f1cbfdf8010c873aa7c994660323c695421a0e221f1d'],
    DE_LOGO_REVERSE: ['digerati-wordmark-dark.svg', '965aabbaadfce144f1c85ab86d075182d94515c9449f075540aaa2034a81eed9'],
  };
  for (const [name, [file, hash]] of Object.entries(assets)) {
    const bytes = fs.readFileSync(path.join(root, 'client/public/de-studio', file));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), hash, file);
    assert.ok(brand.replaceAll('"', "'").includes(name + " = '/de-studio/" + file + "'"), name);
  }
  assert.ok(home.includes('<header><MegaMenu /></header>'));
  assert.ok(menu.includes('src={DE_LOGO_PRIMARY}'));
  assert.match(home, /id="assessment"[\s\S]*?src=\{DE_LOGO_REVERSE\}[\s\S]*?<\/section>/);
  assert.ok(home.includes('<DigeratiEnhancedFooterSection />'));
  assert.ok(footer.includes('src={DE_LOGO_REVERSE}'));
});

test('the homepage links to real actions and no exit popup is mounted', () => {
  assert.match(app, /import\(["']@\/approved\/Homepage["']\)/);
  assert.doesNotMatch(app + home, /<ExitIntentPopup\b/);
  assert.ok(menu.includes("href={PORTAL_LOGIN}"));
  assert.ok(footer.includes("https://portal.digeratiexperts.com/portal/login"));
  assert.match(home, /<main id="main-content"/);
  for (const href of ['/book', '/support/submit-ticket', '/store', '/contact', '/pricing']) {
    assert.ok(home.includes('href="' + href + '"') || footer.includes('href: "' + href + '"') || menu.includes("href: '" + href + "'"), href);
    assert.ok(app.includes('path="' + href + '"'), href);
  }
  assert.ok(home.includes('href="/resources/reports/cyber-risk-assessment-sample"'));
  assert.match(read('client/src/pages/MarketingRouteFallback.tsx'), /path="\/resources\/reports\/:slug"/);
  for (const [, id] of home.matchAll(/(?:href="#|aria-controls="|aria-labelledby=")([^"]+)"/g)) {
    assert.ok(home.includes('id="' + id + '"'), id);
  }
});

test('each page family receives its intended presentation, including deep links', () => {
  const examples = {
    '/': 'home',
    '/solutions/co-managed-it': 'services',
    '/industries/healthcare': 'industry',
    '/locations/chandler-az': 'local',
    '/resources/reports/cyber-risk-assessment-sample': 'reading',
    '/legal/privacy-policy': 'reading',
    '/pricing': 'pricing',
    '/support/submit-ticket': 'support',
    '/book': 'contact',
    '/store/checkout': 'store',
    '/solutions/request': 'store',
    '/portal/login': 'portal',
    '/portal/tickets': 'portal',
    '/concepts/home-classic': undefined,
    '/version-7': undefined,
    '/internal/warehouse': undefined,
  };
  for (const [url, expected] of Object.entries(examples)) {
    assert.equal(studioFor(url), expected, url);
    assert.equal(studioFor(url + '?from=preview#details'), expected, url);
  }
});

test('a generic heading and the store do not load the decorative tile library', () => {
  const surfaces = [
    'client/src/components/home/HomeChapter.tsx',
    'client/src/pages/GenericServicePage.tsx',
    'client/src/pages/solutions/BusinessNeedsIndex.tsx',
    'client/src/pages/solutions/StandaloneServices.tsx',
  ];
  for (const file of surfaces) assert.doesNotMatch(read(file), /(?:PlateBand|assets\/flagship\/|plateForServiceKey)/, file);
  assert.equal((home.match(/id="services"/g) || []).length, 1);
  assert.equal((read('client/src/approved/home.css').match(/assessment-studio\.webp/g) || []).length, 1);
});
