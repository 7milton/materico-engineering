# MateRico engineering · Keeping translations current

[MateRico](https://thematerico.com/) is a yerba mate encyclopedia. An editor corrects a tasting note from *green apple* to *toasted grain*. The Polish translation still says *zielone jabłko*. Its approval is valid for an older version of the description. **Which text should the reader see?**

This case study follows that decision from the catalog API to a product card. The [interactive example](#run-the-example) uses a fictional blend and independent TypeScript code. The product source, database and editorial tools remain private.

![A Polish reader sees the current English tasting notes when the saved translation refers to a previous version](docs/interactive-demo.png)

## Run the example

Use Node.js 24.12+ from the repository root. The demo has no runtime dependencies.

```sh
npm start
```

Open [the local demo](http://127.0.0.1:4173). Choose **Published**, then **Source edited**. The Polish card falls back to English. **New draft** shows why matching source text is only one part of the decision. **Approved** restores Polish. Try hiding the locale or switching to Spanish.

- Run `npm run export` and open `dist/index.html` for a portable offline copy. It embeds all synthetic scenarios.
- Inspect [a single card](http://127.0.0.1:4173/api/card?stage=edited&locale=pl) while the server is running. The local endpoint accepts `stage`, `locale` and `published`. These controls select fixtures and never change real content.

## Where the decision belongs

![MateRico architecture from editorial writes to a public response for web and mobile](docs/architecture.svg)

The public Next.js catalog and Expo app consume typed API responses. The protected backoffice has different data needs. The NestJS API owns filtering, ordering, pagination and the shape of the response. A catalog projection carries the fields needed for browsing. The API resolves eligible translations for the requested page before returning a compact card.

Keeping that decision in one place prevents web and mobile clients from implementing different fallback rules. A projection also adds work on writes. When the source changes, the read model must be kept in sync.

<details>
<summary>See the public MateRico catalog</summary>

[![A public MateRico search filtered by country, with product cards and facets](docs/public-catalog.png)](https://thematerico.com/encyclopedia/products?originCountries=Argentina)

The screenshot shows the public catalog. The example above focuses on one decision behind a card.

</details>

## Freshness and approval answer different questions

A source key identifies the content used for translation. The example computes it from the style and ordered tasting notes. It excludes internal editorial notes. Approval describes the translation workflow. Comparing the keys tells us whether that approval still relates to the current text.

![A source edit breaks the key match until the updated Polish translation becomes eligible](docs/freshness.svg)

- **Checking approval alone** would expose outdated copy after a source edit.
- **Invalidating on every record update** would discard valid translations after unrelated edits.
- **Comparing the translated fields** keeps valid work, at the cost of maintaining a clear list of fields that must invalidate a translation.

A published locale may use a current approved translation or a current AI prefill. The prefill step here uses fixed text. Drafts, hidden locales and stale translations fall back to English. This small example also falls back when a source key is missing. The product has a broader content model and additional compatibility rules.

The diagram abbreviates the keys. [The policy](src/catalog.ts) compares the full values. A matching key says nothing about linguistic quality.

## What crosses the API boundary

[The card mapper](src/catalog.ts) returns five fields. For `GET /api/card?locale=pl&stage=edited` the response is

```json
{
  "slug": "senda-08",
  "name": "Senda 08",
  "locale": "en",
  "style": "Warm and toasted",
  "notes": ["Toasted grain", "Orange peel"]
}
```

| Synthetic state, Polish requested | Record with both translations | Public card | Served |
| --- | ---: | ---: | --- |
| Source edited | 575 B | 118 B | English |
| Translation approved | 584 B | 130 B | Polish |

Run `npm run measure` to reproduce these compact UTF-8 JSON sizes. The counts exclude HTTP headers and compression. They describe the fictional fixture only.

## Verify the contract

```sh
npm ci --ignore-scripts
npm run check
```

[Domain tests](test/catalog.test.ts) cover stale approvals, hidden locales, Unicode normalization and unrelated edits. [HTTP tests](test/http.test.ts) compare all 30 fixture combinations with the public card endpoint and check that editorial fields stay out of responses. [CI](https://github.com/7milton/materico-engineering/actions/workflows/test.yml) runs on Node 24 and 26.
