import assert from "node:assert/strict";
import { test } from "node:test";

import { publicCard, selectCopy, sourceKey } from "../src/catalog.ts";
import type { Product, Translation } from "../src/catalog.ts";
import { productAt, stages } from "../src/fixture.ts";
import { allScenarios, scenario } from "../src/scenarios.ts";

function withPolish(changes: Partial<Translation>): Product {
  const product = productAt("approved");
  const pl = product.translations.pl;
  assert.ok(pl);
  return { ...product, translations: { pl: { ...pl, ...changes } } };
}

test("a change to the English tasting notes invalidates a prior approval", () => {
  const before = productAt("current");
  const after = productAt("edited");
  assert.deepEqual(before.translations.pl, after.translations.pl);
  assert.equal(publicCard(before, "pl", true).locale, "pl");
  assert.equal(selectCopy(after, "pl", true).decision, "stale");
  assert.deepEqual(publicCard(after, "pl", true), {
    slug: "senda-08",
    name: "Senda 08",
    locale: "en",
    style: "Warm and toasted",
    notes: ["Toasted grain", "Orange peel"],
  });
});

test("approval alone cannot make stale text eligible", () => {
  const stale = productAt("edited");
  const oldKey = stale.translations.pl?.basedOn;
  assert.ok(oldKey);
  for (const state of ["approved", "prefilled"] as const) {
    const product = withPolish({ state, basedOn: oldKey });
    assert.equal(selectCopy(product, "pl", true).decision, "stale");
  }
});

test("a matching draft stays hidden until its state becomes eligible", () => {
  const draft = productAt("draft");
  assert.equal(draft.translations.pl?.basedOn, sourceKey(draft.source));
  assert.equal(selectCopy(draft, "pl", true).decision, "draft");
  assert.equal(publicCard(draft, "pl", true).locale, "en");
  for (const stage of ["approved", "prefilled"] as const) {
    const product = productAt(stage);
    const card = publicCard(product, "pl", true);
    assert.equal(card.locale, "pl");
    assert.deepEqual(card.notes, ["Prażone ziarno", "Skórka pomarańczy"]);
  }
});

test("a hidden locale always falls back, even for an approved version", () => {
  for (const stage of stages) {
    const product = productAt(stage);
    for (const locale of ["es", "pl"] as const) {
      assert.equal(selectCopy(product, locale, false).decision, "hidden");
      assert.deepEqual(publicCard(product, locale, false), publicCard(product, "en", true));
    }
  }
});

test("the English source is always available", () => {
  const product = productAt("approved");
  assert.equal(selectCopy(product, "en", false).decision, "original");
  assert.deepEqual(publicCard(product, "en", false).notes, product.source.notes);
});

test("a missing Spanish translation cannot fall through to Polish", () => {
  const product = withPolish({});
  assert.equal(selectCopy(product, "es", true).decision, "missing");
  assert.equal(publicCard(product, "es", true).locale, "en");
});

test("unlinked copy falls back instead of guessing its freshness", () => {
  for (const basedOn of [null, "", "   "]) {
    const product = withPolish({ basedOn });
    assert.equal(selectCopy(product, "pl", true).decision, "unlinked");
    assert.equal(publicCard(product, "pl", true).locale, "en");
  }
});

test("editing internal notes leaves the card unchanged", () => {
  const product = productAt("approved");
  const updated = { ...product, editorNote: "Please review the new packaging." };
  assert.deepEqual(publicCard(product, "pl", true), publicCard(updated, "pl", true));
  assert.equal(selectCopy(updated, "pl", true).decision, "approved");
});

test("a single change to a rendered field changes the source key", () => {
  const source = productAt("current").source;
  assert.notEqual(sourceKey(source), sourceKey({ ...source, notes: ["Green apple", "Pear"] }));
  assert.notEqual(sourceKey(source), sourceKey({ ...source, style: "Soft" }));
  assert.notEqual(sourceKey(source), sourceKey({ ...source, notes: [...source.notes].reverse() }));
});

test("source keys normalize surrounding spaces and Unicode composition", () => {
  const a = { style: " Smooth ", notes: ["Café"] };
  const b = { style: "Smooth", notes: [" Cafe\u0301 "] };
  assert.equal(sourceKey(a), sourceKey(b));
});

test("field boundaries do not depend on a separator in the text", () => {
  assert.notEqual(
    sourceKey({ style: "A", notes: ["B|C"] }),
    sourceKey({ style: "A|B", notes: ["C"] }),
  );
});

test("the projection copies the notes and never spreads editorial fields", () => {
  const product = productAt("current");
  const card = publicCard(product, "pl", true);
  assert.notStrictEqual(card.notes, product.translations.pl?.text.notes);
  assert.deepEqual(Object.keys(card).sort(), ["locale", "name", "notes", "slug", "style"]);
  assert.ok(!JSON.stringify(card).includes(product.editorNote));
});

test("all 30 combinations produce a card in the requested language or English", () => {
  const scenarios = allScenarios();
  assert.equal(scenarios.length, 30);
  const keys = new Set(scenarios.map((s) => [s.stage, s.locale, s.published].join("/")));
  assert.equal(keys.size, 30);
  for (const s of scenarios) {
    assert.ok(s.card.locale === "en" || s.card.locale === s.locale);
    if (s.card.locale !== "en") {
      assert.ok(s.matchesSource && s.published);
      assert.ok(s.decision === "prefilled" || s.decision === "approved");
    }
  }
});

test("reproduce the compact UTF-8 byte counts in the case study", () => {
  const changed = scenario("edited", "pl", true);
  const approved = scenario("approved", "pl", true);
  assert.equal(changed.recordBytes, 575);
  assert.equal(changed.cardBytes, 118);
  assert.equal(approved.recordBytes, 584);
  assert.equal(approved.cardBytes, 130);
  assert.ok(approved.cardBytes > JSON.stringify(approved.card).length);
});
