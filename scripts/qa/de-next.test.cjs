const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const dir = path.resolve(process.argv[2] || 'public/de-next');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');

test('local assets and section links resolve', () => {
  for (const [, file] of html.matchAll(/(?:href|src)="\.\/([^"]+)"/g)) {
    assert.ok(fs.existsSync(path.join(dir, file)), file);
  }
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(html.includes('id="' + id + '"'), id);
  }
});
test('preview is excluded from search and has no automatic modal', () => {
  assert.match(html, /name="robots" content="noindex,nofollow"/);
  assert.doesNotMatch(html, /<dialog|aria-modal="true"/);
});
test('all generated pages have working local links and assets', () => {
  for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.html'))) {
    const page = fs.readFileSync(path.join(dir, file), 'utf8');
    assert.match(page, /name="robots" content="noindex,nofollow"/);
    for (const [, target] of page.matchAll(/(?:href|src)="\.\/([^"]+)"/g)) {
      assert.ok(fs.existsSync(path.join(dir, target.split('#')[0])), file + ': ' + target);
    }
  }
});
test('mobile menu opens and closes with Escape', () => {
  const handlers = {};
  const attributes = { 'aria-expanded': 'false' };
  const classes = new Set();
  const toggle = {
    setAttribute: (k,v) => { attributes[k] = v; },
    getAttribute: k => attributes[k],
    addEventListener: (k,f) => { handlers['toggle:' + k] = f; },
    focus() {}
  };
  const nav = {
    classList: {
      remove: c => classes.delete(c),
      toggle: (c,on) => on ? classes.add(c) : classes.delete(c)
    },
    addEventListener: (k,f) => { handlers['nav:' + k] = f; }
  };
  const document = {
    querySelector: s => s === '.menu-toggle' ? toggle : nav,
    addEventListener: (k,f) => { handlers[k] = f; }
  };
  vm.runInNewContext(fs.readFileSync(path.join(dir, 'site.js'), 'utf8'), {
    document, location: { hostname: 'example.test' }
  });
  handlers['toggle:click']();
  assert.equal(attributes['aria-expanded'], 'true');
  assert.ok(classes.has('open'));
  handlers.keydown({ key: 'Escape' });
  assert.equal(attributes['aria-expanded'], 'false');
  assert.ok(!classes.has('open'));
});
