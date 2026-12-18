import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CampaignExercise } from "@/pages/campaigns/CampaignExercise";
import { CAMPAIGN_SLUGS, type CampaignSlug } from "@/data/campaigns";
import { formatPrice, formatUserPrice, pricing } from "@/data/pricing";

(globalThis as { React?: typeof React }).React = React;

const render = (slug: CampaignSlug) =>
  renderToStaticMarkup(React.createElement(CampaignExercise, { slug }));

describe("Business priority exercises", () => {
  it("gives every offer a distinct task without a shared stock image or collection form", () => {
    const headings = new Set<string>();
    for (const slug of CAMPAIGN_SLUGS) {
      const markup = render(slug);
      const heading = markup.match(/<(?:h2|legend)>([^<]+)/)?.[1];
      expect(heading).toBeTruthy();
      expect(markup).not.toMatch(/<form|<img/);
      headings.add(heading!);
    }
    expect(headings.size).toBe(CAMPAIGN_SLUGS.length);
  });

  it("distinguishes examples from client evidence and keeps draft selections local", () => {
    for (const slug of ["cyber-risk-assessment", "email-security", "healthcare-it"] as const) {
      expect(render(slug)).toContain('data-classification="EXAMPLE"');
    }
    expect(render("cyber-insurance").match(/type="checkbox"/g)).toHaveLength(4);
    expect(render("co-managed-it").match(/<select/g)).toHaveLength(4);
    expect(render("ransomware-readiness").match(/type="radio"/g)).toHaveLength(3);
  });

  it("shows the published rates with monthly minimums", () => {
    for (const id of ["office", "business", "it"] as const) {
      const markup = render(id === "it" ? "managed-it" : "proactive-business");
      expect(markup).toContain(formatUserPrice(id));
      expect(markup).toContain(formatPrice(pricing[id].monthlyMinimum));
    }
  });
});
