import { sourceKey } from "./catalog.ts";
import type { Copy, Locale, Product, Translation } from "./catalog.ts";

export const stages = ["current", "edited", "draft", "prefilled", "approved"] as const;
export type Stage = (typeof stages)[number];
export const locales = ["pl", "es", "en"] as const satisfies readonly Locale[];

const first: Record<Locale, Copy> = {
  en: { style: "Bright and herbal", notes: ["Green apple", "Wild mint"] },
  pl: { style: "Świeża i ziołowa", notes: ["Zielone jabłko", "Dzika mięta"] },
  es: { style: "Fresca y herbal", notes: ["Manzana verde", "Menta silvestre"] },
};

const second: Record<Locale, Copy> = {
  en: { style: "Warm and toasted", notes: ["Toasted grain", "Orange peel"] },
  pl: { style: "Ciepła i prażona", notes: ["Prażone ziarno", "Skórka pomarańczy"] },
  es: { style: "Cálida y tostada", notes: ["Cereal tostado", "Piel de naranja"] },
};

/** Separate snapshots make every stage repeatable, without a shared mutable store. */
export function productAt(stage: Stage): Product {
  const source = stage === "current" ? first.en : second.en;
  const translatedFrom = stage === "current" || stage === "edited" ? first : second;

  function translation(locale: "pl" | "es"): Translation {
    return {
      text: translatedFrom[locale],
      basedOn: sourceKey(translatedFrom.en),
      state: stage === "draft" || stage === "prefilled" ? stage : "approved",
    };
  }

  return {
    slug: "senda-08",
    name: "Senda 08",
    source,
    translations: { pl: translation("pl"), es: translation("es") },
    editorNote: "Fictional tasting session. Compare notes before publication.",
  };
}
