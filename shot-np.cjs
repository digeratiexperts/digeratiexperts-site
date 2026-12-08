const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  const pages = [["msa","/legal/msa"],["invoice-terms","/legal/invoice-terms"],["archive","/legal/archive"],["terms-of-use","/legal/terms-of-use"]];
  const views = [["desktop",{width:1440,height:900}],["mobile",{width:390,height:844}]];
  for (const [vn, vp] of views) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: vn==="mobile"?2:1, isMobile: vn==="mobile" });
    for (const [name, p] of pages) {
      const page = await ctx.newPage();
      const errs = [];
      page.on("pageerror", e => errs.push(String(e)));
      const resp = await page.goto("http://localhost:5199"+p, { waitUntil: "networkidle" });
      await page.waitForTimeout(800);
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      const text = await page.evaluate(() => document.body.innerText);
      const flags = {
        status: resp.status(), height: h, errors: errs.length,
        street: /1900 S Arizona/i.test(text), vpn: /\bVPN\b/.test(text), admin: /admin@/i.test(text),
        bareDigerati: /Digerati(?! Experts)/.test(text.replace(/[A-Za-z0-9._-]+@[A-Za-z0-9.-]+/g,"")),
        braces: /\{\{/.test(text), pending: /pending attorney review|DRAFT/i.test(text),
        h1: await page.evaluate(() => document.querySelector("h1")?.textContent),
        robots: await page.evaluate(() => document.querySelector('meta[name="robots"]')?.content ?? null),
        canonical: await page.evaluate(() => document.querySelector('link[rel="canonical"]')?.href ?? null),
        notice: (text.match(/Version v2026\.10\.[^\n]*/)||[null])[0],
      };
      console.log(vn, name, JSON.stringify(flags));
      const clipH = Math.min(h, 9000);
      await page.screenshot({ path: `C:\\Users\\Joe\\DE-scratch\\shots\\${name}-${vn}.png`, fullPage: true, clip: { x:0, y:0, width: vp.width, height: clipH } });
      await page.close();
    }
    await ctx.close();
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
