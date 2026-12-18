/** Local production build, isolated browser. Never exercise a live payment, login or submission. */
import { chromium } from "playwright";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import assert from "node:assert/strict";

const base = new URL(process.env.STUDIO_LOCAL || "http://127.0.0.1:4861");
assert(["127.0.0.1", "localhost"].includes(base.hostname));
const dest = resolve(process.env.STUDIO_OUTPUT || "artifacts/studio-check");
await mkdir(dest, { recursive: true });
const indexed = [...(await readFile("public/sitemap.xml", "utf8")).matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map(m=>new URL(m[1]).pathname).filter(path=>!path.endsWith(".pdf"));
const core = ["/", "/solutions/managed-it-support", "/industries/law-firms", "/pricing", "/book", "/store", "/resources", "/support/submit-ticket", "/contact", "/resources/blog", "/legal/privacy-policy", "/portal/login", "/industries", "/about/mission-values", "/solutions", "/support/knowledge-base", "/quote-wizard", "/resources/reports/cyber-risk-assessment-sample"];
const widths = process.env.STUDIO_ALL ? [1440] : [1440, 390, 768];
const paths = process.env.STUDIO_ALL ? [...new Set([...core,...indexed])] : core;
const records = [];
const browser = await chromium.launch({headless:true,channel:process.env.STUDIO_CHANNEL||undefined});
try {
  for (const width of widths) {
    const context = await browser.newContext({viewport:{width,height:width===390?844:960}, reducedMotion:"reduce"});
    await context.route("**/*", async route => {
      const url=new URL(route.request().url());
      if(url.origin!==base.origin || route.request().method()!=="GET") return route.abort();
      if(url.pathname.startsWith("/api/")) return route.fulfill({status:503,contentType:"application/json",body:'{"error":"Preview only"}'});
      await route.continue();
    });
    let index=0;
    async function worker() {
      const page=await context.newPage();
      page.setDefaultTimeout(12000);
      while(index<paths.length) {
        const path=paths[index++];
        const result={path,width,errors:[]};
        const onError=err=>result.errors.push(err.message.slice(0,100));
        page.on("pageerror",onError);
        try {
          await page.goto(new URL(path,base).href,{waitUntil:"domcontentloaded",timeout:15000});
          await page.locator('#app-canvas[data-studio] h1').first().waitFor({state:"visible"});
          await page.waitForLoadState("load");
          await page.evaluate(async () => {
            await document.fonts.ready;
            await Promise.all([...document.images].filter(i => i.getBoundingClientRect().top < innerHeight && i.getBoundingClientRect().width > 0).map(i => i.decode().catch(() => {})));
            const hero = document.querySelector(".installation");
            const url = hero && getComputedStyle(hero).backgroundImage.split('"')[1];
            if (url) {
              const art = new Image();
              art.src = url;
              await art.decode();
            }
            await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          });
          const metrics=await page.evaluate(()=>({
            title:document.querySelector("h1")?.innerText,
            theme:document.querySelector('#app-canvas')?.getAttribute("data-studio"),
            overflow:document.documentElement.scrollWidth-window.innerWidth,
            broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.getBoundingClientRect().width).map(i=>i.getAttribute('src')?.slice(0,100)).slice(0,4)
          }));
          Object.assign(result,metrics);
          if(metrics.broken.length) result.errors.push("Broken image");
          if(!metrics.title || !metrics.theme || metrics.overflow>2 || /page not found|something went wrong|^404/i.test(metrics.title))result.errors.push("Check route or overflow");
          if(!process.env.STUDIO_ALL){
            const slug=path.slice(1).replaceAll("/","-")||"home";
            await page.screenshot({path:resolve(dest,slug+"-"+width+".jpg"),type:"jpeg",quality:85, animations:"disabled"});
            if(path==="/"){
              assert.match(metrics.title,/IT you can trust/);
              if(width<1024) await page.getByTestId('mobile-menu-toggle').click();
              const services=page.getByTestId(width<1024?'mobile-nav-solutions':'nav-solutions');
              await services.click();
              await page.getByRole("link",{name:"All services",exact:true}).first().waitFor();
              await page.keyboard.press("Escape");
              if(width<1024) await page.keyboard.press("Escape");
              await page.getByTestId("button-hero-services").click();
              await page.waitForURL("**/#services");
            }
            if (path === "/resources") {
              const search = page.getByLabel("Filter resources by name or topic");
              const resources = page.locator("#resource-results a");
              const size = await resources.count();
              assert(size > 1);
              await search.fill("zz-not-in-catalog");
              await page.getByText(/No resources found/).first().waitFor({state:"attached"});
              assert.equal(await resources.count(),0);
              await search.press("Escape");
              assert.equal(await resources.count(),size);
            }
            if (path === "/solutions/managed-it-support" && width < 1024) {
              const toggle = page.getByTestId("mobile-menu-toggle");
              assert.equal(await toggle.locator('span').first().evaluate(el => getComputedStyle(el).backgroundColor), "rgb(17, 17, 27)");
              await toggle.click();
              await page.locator("#mobile-navigation-menu").waitFor({state:"visible"});
              await page.keyboard.press("Escape");
              await page.locator("#mobile-navigation-menu").waitFor({state:"hidden"});
            }
            if(path==="/pricing"){
              const count=page.getByTestId("input-site-count");
              const price=page.locator('[data-testid^="estimate-"]').first();
              const before=await price.innerText();
              await count.fill("12");
              await price.filter({hasNotText:before}).waitFor();
              assert.notEqual(before,await price.innerText());
            }
          }
        }catch(error){result.errors.push(String(error.message).slice(0,165))}
        page.off("pageerror",onError);
        records.push(result);
        if(result.errors.length) console.log(JSON.stringify(result));
      }
      await page.close();
    }
    await Promise.all([worker(), worker()]);
    await context.close();
    console.log(width, "tested",paths.length);
    await writeFile(resolve(dest,"results.json"),JSON.stringify(records,null,2));
  }
} finally { await browser.close(); }
console.log(records.length,"checks",records.filter(r=>r.errors.length).length,"failures");
if(records.some(r=>r.errors.length))process.exitCode=1;
