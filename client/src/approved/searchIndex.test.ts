import { describe, expect, it } from "vitest";
import { blogBodies, blogs, resources } from "@/data/resourceRegistry";
import { searchPages, sections } from "./searchIndex";

const sample = "/resources/reports/cyber-risk-assessment-sample";

describe("public site search", () => {
  it("opens with quick destinations and distinguishes an empty search from a miss", () => {
    expect(searchPages("  ").map(p => p.href)).toEqual([
      "/book", "/pricing", "/support/submit-ticket", sample, "/store",
    ]);
    expect(searchPages("???")).toEqual([]);
    expect(searchPages("xyzunmatched")).toEqual([]);
  });

  it.each([
    ["help", "/support/submit-ticket"],
    ["support", "/support/submit-ticket"],
    ["  Cyber Security ", "/solutions/security-operations"],
    ["Wi-Fi", "/store/solutions/network-connectivity"],
    ["sample", sample],
    ["IT", "/solutions"],
    ["pay my invoice", "/support/pay-invoice"],
    ["IT support for law firms", "/industries/law-firms"],
    ["veterinary IT", "/industries/animal-hospitals"],
    ["service matrix", "/de-ecosystem-matrix-offical"],
    ["printable checklists", "/resources/checklists"],
    ["sample reports", "/resources/reports"],
    ["security updates", "/resources/security-updates"],
    ["blog switching providers", "/resources/blog/questions-before-switching-it-providers"],
    ["client support options", "/about/support"],
    ["system status", "/support/system-status"],
    ["insurance evidence", "/about/insurance"],
    ["compliance frameworks", "/about/compliance-certifications"],
    ["flipbook", "/resources"],
    ["digerati box", "/the-box"],
  ])("ranks the intended destination first for %s", (query, href) => {
    expect(searchPages(query)[0]?.href).toBe(href);
  });

  it("filters by section, supports prefixes and requires all meaningful words", () => {
    const result = searchPages("sec oper", "Services");
    expect(result.map(p => p.href)).toContain("/solutions/security-operations");
    expect(result.every(p => p.section === "Services")).toBe(true);
    expect(searchPages("support invoice", "Industries")).toEqual([]);
  });

  it("indexes published resources and blog slugs without introducing private destinations", () => {
    const links = new Set(sections.flatMap(section => searchPages("", section).map(page => page.href)));
    for (const resource of resources) {
      expect(links.has(resource.route)).toBe(resource.status === "ready-draft");
    }
    for (const blog of blogs) expect(links.has("/resources/blog/" + blog.slug)).toBe(true);
    expect(links.has("/official-network-planner")).toBe(false);
    for (const link of links) {
      expect(link).toMatch(/^\/(?!\/)[a-z0-9/-]*$/);
      expect(link).not.toMatch(/^\/(?:admin|api|internal|portal)(?:\/|$)|confirmation|thank-you/);
    }
  });

  it("offers distinct, public next steps in Journal articles", () => {
    const publicPages = new Set(sections.flatMap(section => searchPages("", section).map(page => page.href)));
    for (const { slug } of blogs) {
      const actions = blogBodies[slug]?.bottomCta;
      if (!actions) continue;
      expect(publicPages.has(actions.primaryHref), slug).toBe(true);
      if (actions.secondaryHref) {
        expect(publicPages.has(actions.secondaryHref), slug).toBe(true);
        expect(actions.secondaryHref, slug).not.toBe(actions.primaryHref);
      }
    }
  });
});
