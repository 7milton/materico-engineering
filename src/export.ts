import { mkdirSync, writeFileSync } from "node:fs";
import { demoPage } from "./page.ts";

const directory = new URL("../dist/", import.meta.url);
mkdirSync(directory, { recursive: true });
writeFileSync(new URL("index.html", directory), demoPage());
console.log("Open dist/index.html to explore the demo offline.");
