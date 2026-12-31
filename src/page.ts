import { readFileSync } from "node:fs";
import { allScenarios } from "./scenarios.ts";

function asset(name: string): string {
  return readFileSync(new URL(`../web/${name}`, import.meta.url), "utf8");
}

export function demoPage(): string {
  const values: Record<string, string> = {
    STYLE: asset("style.css"),
    PHOTO: readFileSync(new URL("../web/mate.webp", import.meta.url)).toString("base64"),
    SCENARIOS: JSON.stringify(allScenarios()).replaceAll("<", "\\u003c"),
    SCRIPT: asset("app.js"),
  };
  return asset("index.html").replace(/\{\{([A-Z]+)\}\}/g, (_, key: string) => {
    const value = values[key];
    if (value === undefined) throw new Error(`Unknown page asset: ${key}`);
    return value;
  });
}
