import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isKnownSpaPath } from "./spaKnownPaths";

const root = path.resolve(import.meta.dirname, "..");
const read = (rel: string) => readFileSync(path.join(root, rel), "utf8");

const BODIES = [
  "client/src/pages/legal/content/msa-v2026-10.body.html",
  "client/src/pages/legal/content/invoice-terms-v2026-10.body.html",
];

describe("public agreement pages", () => {
  it("serves the MSA, Invoice Terms and the archive as known routes", () => {
    for (const p of ["/legal/msa", "/legal/invoice-terms", "/legal/archive"]) {
      expect(isKnownSpaPath(p), p).toBe(true);
    }
  });

  it("lists the three pages in the sitemap source and the committed sitemap", () => {
    const generator = read("scripts/generate-sitemap.mjs");
    const sitemap = read("public/sitemap.xml");
    for (const p of ["/legal/msa", "/legal/invoice-terms", "/legal/archive"]) {
      expect(generator.includes(`"${p}"`), `generator ${p}`).toBe(true);
      expect(sitemap.includes(`https://digeratiexperts.com${p}<`), `sitemap ${p}`).toBe(true);
    }
  });

  it("links Invoice Terms and the archive in the legal navigation", () => {
    const layout = read("client/src/components/LegalDocumentLayout.tsx");
    expect(layout).toContain('href: "/legal/invoice-terms"');
    expect(layout).toContain('href: "/legal/archive"');
  });

  it("links both agreements next to the Terms of Service at checkout and in the store guide", () => {
    for (const file of ["client/src/pages/store/Checkout.tsx", "client/src/pages/store/StoreGuide.tsx"]) {
      const src = read(file);
      expect(src, file).toContain('"/legal/msa"');
      expect(src, file).toContain('"/legal/invoice-terms"');
    }
  });

  it("shows the effective-date notice and no draft marker on either page", () => {
    const notice = read("client/src/pages/legal/AgreementNotice.tsx");
    expect(notice).toContain("written notice (MSA Section 5.7)");
    for (const file of ["MSA.tsx", "InvoiceTerms.tsx"]) {
      const src = read(`client/src/pages/legal/${file}`);
      expect(src, file).toContain("<AgreementNotice");
      expect(src, file).not.toMatch(/noIndex|pending attorney review/i);
    }
  });

  // Merge gate: this fails while a body file is still the shell placeholder.
  it("has a real publish date, not a bracket token", () => {
    expect(read("client/src/pages/legal/agreementTerms.ts")).not.toMatch(/AGREEMENT_PUBLISH_DATE\s*=\s*"\[/);
  });

  it("ships real agreement text, not the shell placeholder", () => {
    for (const rel of BODIES) {
      expect(read(rel), rel).not.toMatch(/PLACEHOLDER/);
    }
  });

  it("makes no uptime figure promise and keeps 24/7 wording tied to the Enterprise MDR terms", () => {
    const msa = read(BODIES[0]);
    for (const m of msa.matchAll(/99\.9/g)) {
      const around = msa.slice(Math.max(0, m.index - 80), m.index + 40);
      expect(around, "99.9 appears only inside the no-commitment disclaimer").toMatch(/no uptime or availability commitment|\(no "99\.9%"/);
    }
    for (const line of msa.split(/\r?\n/)) {
      if (!/24\s*\/\s*7|24×7|around the clock/i.test(line)) continue;
      expect(line, line.slice(0, 120)).toMatch(/MDR|Enterprise|NOC|SOC|Section A\.1A|Coverage Effective Date|Response Commitment|Managed Detection/);
    }
  });

  it("leaves no unresolved template token in either body", () => {
    for (const rel of BODIES) {
      expect(read(rel), rel).not.toMatch(/\{\{|\}\}/);
      expect(read(rel), rel).not.toMatch(/class="sigblock"/);
    }
  });

  it("only uses role mailboxes that the site resolves from the one domain constant", () => {
    for (const rel of BODIES) {
      const addresses = read(rel).match(/[A-Za-z0-9._-]+@[A-Za-z0-9.-]+/g) ?? [];
      for (const raw of addresses) {
        const a = raw.replace(/\.$/, "");
        expect(a, rel).toMatch(/^(legal|billing|support)@digerati(-)?experts\.com$/);
      }
    }
  });

  it("states the revised Terms of Use payment terms and keeps the earlier wording in the archive", () => {
    const tou = read("client/src/pages/legal/TermsOfUse.tsx");
    expect(tou).toContain("1.5% per month");
    expect(tou).toContain("simple interest on the unpaid principal only");
    expect(tou).toContain("MSA Section 5.6 and Table 5-1");
    expect(tou).toContain("tou-payment-terms-notice");
    expect(tou).not.toMatch(/1% monthly interest|suspend services with 5 business days/);
    const archive = read("client/src/pages/legal/LegalArchive.tsx");
    expect(archive).toContain("1% monthly interest");
    expect(archive).toContain("terms-of-use-section-7-prior");
  });

  it("has no fill-in brackets, template tokens or personal names, and serves download copies", () => {
    for (const rel of BODIES) {
      const html = read(rel);
      expect(html, rel).not.toMatch(/\[[^\]]*\]/);
      expect(html, rel).not.toMatch(/\{\{/);
      expect(html, rel).not.toMatch(/Joseph|Petro/);
    }
    for (const rel of [
      "client/public/assets/legal/agreements/digerati-experts-msa-v2026-10.pdf",
      "client/public/assets/legal/agreements/digerati-experts-msa-v2026-10.docx",
      "client/public/assets/legal/agreements/digerati-experts-invoice-terms-v2026-10.pdf",
      "client/public/assets/legal/agreements/digerati-experts-invoice-terms-v2026-10.docx",
    ]) {
      expect(existsSync(path.join(root, rel)), rel).toBe(true);
    }
    for (const page of ["MSA.tsx", "InvoiceTerms.tsx"]) {
      expect(read(`client/src/pages/legal/${page}`), page).toContain("<AgreementDownloads");
    }
  });

  it("keeps the street address, VPN, admin@, a bare 'Digerati' and the draft marker out of the public text", () => {
    for (const rel of BODIES) {
      const html = read(rel);
      const text = html.replace(/[A-Za-z0-9._-]+@[A-Za-z0-9.-]+/g, "");
      expect(html, rel).not.toMatch(/1900 S Arizona/i);
      expect(html, rel).not.toMatch(/\bVPN\b/);
      expect(html, rel).not.toMatch(/admin@/i);
      expect(html, rel).not.toMatch(/pending attorney review/i);
      expect(text, rel).not.toMatch(/Digerati(?! Experts)/);
    }
  });
});