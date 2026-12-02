import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const source = fs.readFileSync(
  path.resolve(process.cwd(), "client/App.tsx"),
  "utf8",
);
const manifest = JSON.parse(
  fs.readFileSync(
    path.resolve(process.cwd(), "public/manus-routes.json"),
    "utf8",
  ),
) as { routes: { path: string; title: string }[] };
const elements = new Map(
  [
    ...source.matchAll(
      /<Route\s+path="([^"]+)"\s+element=\{([\s\S]*?)\}\s*\/>/g,
    ),
  ].map((match) => [match[1], match[2].replace(/\s+/g, " ").trim()]),
);

describe("requested functional section routing", () => {
  it("declares the seven requested sections with their exact labels", () => {
    for (const [route, title] of [
      ["/", "Home"],
      ["/database", "Database"],
      ["/analysis", "Analysis"],
      ["/visualizations", "Visualizations"],
      ["/surface-explorer", "Surface Explorer"],
      ["/docs", "Documentation"],
      ["/help", "Help"],
    ])
      expect(manifest.routes).toContainEqual({ path: route, title });
  });
  it("keeps the static route manifest synchronized with every real page route", () => {
    const actual = [...source.matchAll(/<Route\s+path="([^"]+)"/g)]
      .map((match) => match[1])
      .filter((route) => route !== "*");
    expect(new Set(actual)).toEqual(
      new Set(manifest.routes.map((route) => route.path)),
    );
  });
  it("registers real new pages instead of historical simulated imports or redirects", () => {
    expect(elements.get("/")).toBe("<ReferenceHome />");
    expect(elements.get("/analysis")).toBe('<Evidence title="Analysis" />');
    expect(elements.get("/visualizations")).toBe("<ReferenceVisualizations />");
    expect(elements.get("/surface-explorer")).toBe(
      "<ReferenceSurfaceExplorer />",
    );
    expect(source).not.toContain("<Navigate");
    for (const page of ["SurfaceExplorer", "Visualizations", "Analysis"])
      expect(source).not.toContain(`import("./pages/${page}")`);
  });
});
