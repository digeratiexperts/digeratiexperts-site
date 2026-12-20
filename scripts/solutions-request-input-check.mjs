import { chromium } from "playwright";

/**
 * Checks that the contact fields on /solutions/request can be clicked and typed
 * into when the saved solution is unfinished (no needs, or profile gaps), while
 * Submit stays disabled with its reason. Usage:
 *   BASE=http://127.0.0.1:3311 CHROME=/usr/bin/google-chrome node scripts/solutions-request-input-check.mjs
 */

const base = process.env.BASE || "http://127.0.0.1:3311";
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME || undefined });

const drafts = {
  "empty draft": null,
  "need added, profile unfinished": { version: 2, needs: [{ familyId: "compliance_risk" }], deliveryPreference: "unsure", environment: {} },
  "need added, profile finished": {
    version: 2,
    needs: [{ familyId: "compliance_risk" }],
    deliveryPreference: "unsure",
    environment: { userCount: "25", workstationCount: "25", mobileDeviceCount: "5", siteCount: "1", deviceOwnership: "company", internalIt: "no" },
  },
};

const viewports = [
  { name: "1440", width: 1440, height: 900 },
  { name: "390", width: 390, height: 844 },
];

let failures = 0;
for (const viewport of viewports) {
  for (const [label, draft] of Object.entries(drafts)) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    await page.goto(`${base}/store/solution`, { waitUntil: "load" });
    await page.evaluate((d) => {
      if (d) localStorage.setItem("de-solution-draft-v2", JSON.stringify(d));
      else localStorage.removeItem("de-solution-draft-v2");
    }, draft);
    await page.goto(`${base}/solutions/request`, { waitUntil: "load" });
    await page.locator("#sr-email").waitFor();
    await page.waitForTimeout(1500);

    const problems = [];
    if (await page.locator("fieldset").first().evaluate((f) => f.disabled)) problems.push("fieldset disabled");
    for (const id of ["#sr-service-state", "#sr-org", "#sr-name", "#sr-email", "#sr-phone"]) {
      try {
        if (id === "#sr-service-state") await page.selectOption(id, "AZ", { timeout: 3000 });
        else {
          await page.click(id, { timeout: 3000 });
          await page.keyboard.type("Test");
        }
        const value = await page.inputValue(id);
        if (!value) problems.push(`${id} stayed empty`);
      } catch {
        problems.push(`${id} not editable`);
      }
    }
    const submitDisabled = await page.getByTestId("submit-solution").isDisabled();
    if (label !== "need added, profile finished" && !submitDisabled) problems.push("Submit should stay disabled for an unfinished solution");
    failures += problems.length ? 1 : 0;
    console.log(`${problems.length ? "FAIL" : "PASS"} ${viewport.name} ${label}: submit disabled=${submitDisabled}${problems.length ? " | " + problems.join(", ") : ""}`);
    await context.close();
  }
}
await browser.close();
process.exit(failures ? 1 : 0);
