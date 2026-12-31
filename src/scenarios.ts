import { publicCard, selectCopy, sourceKey } from "./catalog.ts";
import type { Locale, Decision } from "./catalog.ts";
import { locales, productAt, stages } from "./fixture.ts";
import type { Stage } from "./fixture.ts";

const explanations: Record<Decision, string> = {
  original: "English is the source language. The card needs no translation.",
  hidden: "This locale is hidden. Readers see the English source even if the translation is current.",
  missing: "No translation exists for this language. The card uses English.",
  unlinked: "The translation has no source key. This example falls back to English.",
  stale: "The English notes changed after translation. The old approval still exists, but readers get the new English text.",
  draft: "The translation matches the current source, but it is still a draft. The card stays in English.",
  prefilled: "A current prefill is eligible under this policy. The example uses fixed text and runs no AI service.",
  approved: "The translation matches the current source and is approved for this published locale.",
};

export function bytes(value: unknown): number {
  return Buffer.byteLength(JSON.stringify(value), "utf8");
}

/** Only the local teaching page displays the comparison, never the card endpoint. */
export function scenario(stage: Stage, locale: Locale, published: boolean) {
  const product = productAt(stage);
  const candidate = locale === "en" ? undefined : product.translations[locale];
  const { decision } = selectCopy(product, locale, published);
  const card = publicCard(product, locale, published);
  const key = sourceKey(product.source);
  return {
    stage,
    locale,
    published,
    decision,
    explanation: explanations[decision],
    source: product.source,
    sourceKey: key.slice(0, 8),
    matchesSource: key === candidate?.basedOn,
    translation: candidate?.text ?? null,
    translationKey: candidate?.basedOn?.slice(0, 8) ?? null,
    translationState: candidate?.state ?? null,
    card,
    cardBytes: bytes(card),
    recordBytes: bytes(product),
  };
}

export type Scenario = ReturnType<typeof scenario>;

export function allScenarios(): Scenario[] {
  return stages.flatMap((stage) =>
    locales.flatMap((locale) =>
      [true, false].map((published) => scenario(stage, locale, published)),
    ),
  );
}
