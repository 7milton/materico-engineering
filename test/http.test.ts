import assert from "node:assert/strict";
import { once } from "node:events";
import { after, before, test } from "node:test";

import { allScenarios } from "../src/scenarios.ts";
import { createDemoServer } from "../src/server.ts";

const server = createDemoServer();
let base: string;

before(async () => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address === "object");
  base = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
});

test("the teaching page works with inline assets and no remote scripts", async () => {
  const response = await fetch(base);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html/);
  const html = await response.text();
  assert.match(html, /Catalog translations/);
  assert.match(html, /<img src="data:image\/webp;base64,UklGR/);
  assert.doesNotMatch(html, /\{\{[A-Z]+\}\}|<script[^>]+src=/);
  assert.ok(!html.includes("Fictional tasting session"));
});

test("the default HTTP example returns current English after the source edit", async () => {
  const response = await fetch(base + "/api/card");
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "application/json; charset=utf-8");
  const body: unknown = await response.json();
  assert.deepEqual(body, {
    slug: "senda-08",
    name: "Senda 08",
    locale: "en",
    style: "Warm and toasted",
    notes: ["Toasted grain", "Orange peel"],
  });
});

test("each teaching example matches the public endpoint byte for byte", async () => {
  for (const view of allScenarios()) {
    const params = new URLSearchParams({
      stage: view.stage,
      locale: view.locale,
      published: String(view.published),
    });
    const response = await fetch(`${base}/api/card?${params}`);
    assert.equal(response.status, 200);
    const text = await response.text();
    assert.equal(text, JSON.stringify(view.card));
    assert.equal(Buffer.byteLength(text), view.cardBytes);
    assert.doesNotMatch(text, /basedOn|editorNote|translations|sourceKey|published/);
  }
});

test("Spanish publication uses the Spanish text for the current version", async () => {
  const response = await fetch(base + "/api/card?stage=approved&locale=es");
  assert.deepEqual(await response.json(), {
    slug: "senda-08", name: "Senda 08", locale: "es",
    style: "Cálida y tostada", notes: ["Cereal tostado", "Piel de naranja"],
  });
});

for (const query of [
  "locale=unknown",
  "stage=unknown",
  "published=1",
  "locale=pl&locale=en",
  "locale=",
  "editorNote=true",
]) {
  test(`reject invalid parameters: ${query}`, async () => {
    const response = await fetch(`${base}/api/card?${query}`);
    assert.equal(response.status, 400);
    assert.ok(!(await response.text()).includes(query));
  });
}

test("unknown routes and writes are rejected", async () => {
  const unknown = await fetch(base + "/api/other");
  assert.equal(unknown.status, 404);
  const write = await fetch(base + "/api/card", { method: "POST" });
  assert.equal(write.status, 405);
  assert.equal(write.headers.get("allow"), "GET");
});
