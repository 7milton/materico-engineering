import { createHash } from "node:crypto";

export type Locale = "en" | "pl" | "es";
type TranslationLocale = Exclude<Locale, "en">;

export type Copy = Readonly<{
  style: string;
  notes: readonly string[];
}>;

export type Translation = Readonly<{
  text: Copy;
  basedOn: string | null;
  state: "draft" | "prefilled" | "approved";
}>;

export type Product = Readonly<{
  slug: string;
  name: string;
  source: Copy;
  translations: Partial<Record<TranslationLocale, Translation>>;
  editorNote: string;
}>;

// A consumer can render the card without knowing anything about editorial workflow.
export type Card = Readonly<{
  slug: string;
  name: string;
  locale: Locale;
  style: string;
  notes: readonly string[];
}>;

export type Decision =
  | "original"
  | "hidden"
  | "missing"
  | "unlinked"
  | "stale"
  | "draft"
  | "prefilled"
  | "approved";

function normalize(value: string): string {
  return value.trim().normalize("NFC");
}

/** Only card copy affects freshness. Array order is part of the rendered meaning. */
export function sourceKey(source: Copy): string {
  const values = [normalize(source.style), source.notes.map(normalize)];
  return createHash("sha256").update(JSON.stringify(values)).digest("hex");
}

type Selection = Readonly<{ decision: Decision; locale: Locale; text: Copy }>;

export function selectCopy(
  product: Product,
  requested: Locale,
  published: boolean,
): Selection {
  const english = (decision: Decision): Selection => ({
    decision,
    locale: "en",
    text: product.source,
  });

  if (requested === "en") return english("original");
  if (!published) return english("hidden");
  const candidate = product.translations[requested];
  if (!candidate) return english("missing");
  if (!candidate.basedOn?.trim()) return english("unlinked");
  if (candidate.basedOn !== sourceKey(product.source)) return english("stale");
  if (candidate.state === "draft") return english("draft");

  return { decision: candidate.state, locale: requested, text: candidate.text };
}

export function publicCard(product: Product, requested: Locale, published: boolean): Card {
  const selected = selectCopy(product, requested, published);
  return {
    slug: product.slug,
    name: product.name,
    locale: selected.locale,
    style: selected.text.style,
    notes: [...selected.text.notes],
  };
}
