import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Router } from "wouter";
import { DE_LOGO_PRIMARY, DE_LOGO_REVERSE } from "@/lib/brandAssets";
import { AboutExperience } from "./AboutExperience";

// This repository's Vitest transform uses classic JSX.
(globalThis as { React?: typeof React }).React = React;

function render(path: string) {
  return renderToStaticMarkup(
    React.createElement(Router, { ssrPath: path }, React.createElement(AboutExperience, { path })),
  );
}

describe("Public company pages", () => {
  it("offers the original light and dark files for the press", () => {
    const html = render("/about/press");
    for (const logo of [DE_LOGO_PRIMARY, DE_LOGO_REVERSE]) {
      expect(html).toContain(`href="${logo}" download=""`);
      expect(html).toContain(`src="${logo}"`);
    }
  });

  it("keeps legal switching on the current document until the reader chooses a destination", () => {
    for (const slug of ["privacy-policy", "terms-of-use", "msa", "sla", "dpa", "aup", "sample-sow", "invoice-terms", "archive"]) {
      const html = render(`/legal/${slug}`);
      expect(html).toContain(`value="/legal/${slug}" selected=""`);
      expect(html).toContain("Print this document");
      expect(html).not.toContain("Open document");
    }
  });

  it("links every legal shortcut to an existing heading or archived version", () => {
    const sources = {
      msa: "content/msa-v2026-10.body.html",
      "invoice-terms": "content/invoice-terms-v2026-10.body.html",
      archive: "LegalArchive.tsx",
      "privacy-policy": "PrivacyPolicy.tsx",
      "terms-of-use": "TermsOfUse.tsx",
    };
    for (const [slug, file] of Object.entries(sources)) {
      const body = readFileSync(resolve(__dirname, "../pages/legal", file), "utf8");
      const headings = [...body.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map(([, text]) =>
        text.replace(/<[^>]*>/g, "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60),
      );
      const links = [...render(`/legal/${slug}`).matchAll(/href="#([^"]+)"/g)];
      expect(links.length).toBeGreaterThan(0);
      for (const [, anchor] of links) {
        expect(headings.includes(anchor) || body.includes(`id="${anchor}"`), anchor).toBe(true);
      }
    }
  });

  it("keeps support shortcuts separate from renewal preparation", () => {
    const support = render("/about/support");
    for (const url of ["/help-desk", "/support/submit-ticket", "/support/remote-support"]) {
      expect(support).toContain(`href="${url}"`);
    }
    const insurance = render("/about/insurance");
    expect(insurance.match(/type="checkbox"/g)).toHaveLength(4);
    expect(insurance).toContain("0 of 4 ready");
    expect(insurance).not.toContain("<form");
  });

  it("reserves the ten-minute agenda for the scenarios page", () => {
    expect(render("/resources/case-studies")).toContain("Ten-minute team exercise");
    expect(render("/resources/case-studies/sample")).toBe("");
    expect(render("/about/team")).toBe("");
  });
});
