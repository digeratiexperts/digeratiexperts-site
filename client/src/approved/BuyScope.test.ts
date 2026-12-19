import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { curatedSolutionFamilies } from "@/data/curatedSolutions";
import { BuyScope } from "./BuyScope";

const examples = curatedSolutionFamilies.map(({ id }) => ({
  id,
  html: renderToStaticMarkup(createElement(BuyScope, { family: id })),
}));

describe("service planning examples", () => {
  it("gives every published package its own question or worked example", () => {
    const headings = examples.map(({ html }) => html.match(/<h2>(.+?)<\/h2>/)?.[1]);
    expect(headings).not.toContain(undefined);
    expect(new Set(headings).size).toBe(curatedSolutionFamilies.length);
  });

  it("keeps practice controls separate from the quote and payment forms", () => {
    for (const { html } of examples) {
      expect(html).not.toMatch(/<form|type="submit"|name="(email|address|company)"/);
      expect(html).not.toMatch(/<button (?!type="button")/);
    }
  });

  it("shows a four-hour recovery goal as noon after an 8 am interruption", () => {
    const demo = examples.find(({ id }) => id === "backup_continuity")?.html;
    expect(demo).toContain("Outage at 8 am");
    expect(demo).toContain("12 pm");
    expect(demo).toContain("4 hours");
  });
});
