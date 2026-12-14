import { describe, expect, it } from "vitest";
import { COMPANY } from "@shared/companyContact";
import { buildOrganizationSchema, organizationSchemaScriptTag, ORGANIZATION_ID } from "@shared/organizationSchema";
import { applyOrganizationSchema } from "./routeMeta";

describe("organization schema", () => {
  it("is one entity with a stable @id, the published number, and no street address", () => {
    const org = buildOrganizationSchema();
    expect(org["@id"]).toBe(ORGANIZATION_ID);
    expect(org.telephone).toBe("+1-480-896-0033");
    expect(org.address).toEqual({
      "@type": "PostalAddress",
      addressLocality: "Chandler",
      addressRegion: "AZ",
      addressCountry: "US",
    });
    expect(org.address).not.toHaveProperty("streetAddress");
    expect(org.contactPoint).toEqual([
      {
        "@type": "ContactPoint",
        contactType: "sales",
        email: COMPANY.email,
        areaServed: "US",
        availableLanguage: "English",
      },
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        telephone: "+1-480-896-0033",
        areaServed: "US",
        availableLanguage: "English",
      },
    ]);
  });

  it("names the founder as published on the site", () => {
    expect(buildOrganizationSchema().founder).toEqual({ "@type": "Person", name: "Joseph Petro" });
  });

  it("lists only live social profiles in sameAs", () => {
    const sameAs = buildOrganizationSchema().sameAs as string[];
    expect(sameAs).toContain("https://x.com/DigeratiExperts");
    // 2026-11-11: LinkedIn company URL 404s and the Instagram handle has no account.
    expect(sameAs.some((u) => ["linkedin.com", "www.linkedin.com"].includes(new URL(u).hostname))).toBe(false);
    expect(sameAs.some((u) => ["instagram.com", "www.instagram.com"].includes(new URL(u).hostname))).toBe(false);
  });

  it("is written into the HTML shell exactly once", () => {
    const shell = "<html><head><title>x</title></head><body><div id=\"root\"></div></body></html>";
    const once = applyOrganizationSchema(shell);
    const twice = applyOrganizationSchema(once);
    expect(twice.match(/data-jsonld="organization"/g)?.length).toBe(1);
    expect(once).toContain(organizationSchemaScriptTag());
  });

  it("cannot break out of its script tag", () => {
    const tag = organizationSchemaScriptTag();
    const json = tag.slice(tag.indexOf(">") + 1, -"</script>".length);
    expect(json).not.toContain("<");
    expect(JSON.parse(json)["@id"]).toBe(ORGANIZATION_ID);
  });
});
