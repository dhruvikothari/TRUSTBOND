import React from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AboutContent, PageHeading, TaskCard } from "../../components/ui";
describe("public product content", () => {
  it("explains the reviewer trust boundary and commitment limits", () => {
    const html = renderToStaticMarkup(<AboutContent />);
    expect(html).toContain("does not judge");
    expect(html).toContain("ERC-8004");
    expect(html).toContain("browser");
  });
  it("provides a semantic page heading", () =>
    expect(
      renderToStaticMarkup(
        <PageHeading title="Task marketplace" text="Clear agreements" />,
      ),
    ).toContain("<h1>Task marketplace</h1>"));
  it("labels missing task metadata without inventing terms", () => {
    const html = renderToStaticMarkup(
      <TaskCard
        task={{
          id: 1n,
          state: 0,
          payment: 1n,
          workDeadline: 100n,
          bondRequirement: 0n,
          reviewer: "0x1111111111111111111111111111111111111111",
        }}
      />,
    );
    expect(html).toContain("Metadata unavailable");
    expect(html).toContain("/tasks/1");
  });
});
