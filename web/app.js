/** @typedef {import("../src/scenarios.ts").Scenario} Scenario */

/** @param {string} id */
function element(id) {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing element: ${id}`);
  return found;
}

const language = /** @type {HTMLSelectElement} */ (element("language"));
const published = /** @type {HTMLInputElement} */ (element("published"));
const endpoint = /** @type {HTMLAnchorElement} */ (element("api-link"));
const buttons = document.querySelectorAll("button[data-stage]");
const names = { en: "English", es: "Spanish", pl: "Polish" };
/** @type {Scenario[]} */
const fixtures = JSON.parse(element("fixtures").textContent ?? "[]");
let stage = "edited";

function render() {
  const selected = fixtures.find((item) =>
    item.stage === stage && item.locale === language.value && item.published === published.checked,
  );
  if (!selected) throw new Error("Missing teaching example");
  const { card, locale, decision, sourceKey, translationKey } = selected;
  for (const button of buttons) {
    button.setAttribute("aria-pressed", String(button.getAttribute("data-stage") === stage));
  }
  published.disabled = locale === "en";
  element("toggle-label").textContent =
    locale === "en" ? "English is always available" : `Publish ${names[locale]}`;
  element("actual").textContent = names[card.locale];
  element("name").textContent = card.name;
  element("style").lang = card.locale;
  element("style").textContent = card.style;
  element("notes").lang = card.locale;
  element("notes").replaceChildren(...card.notes.map((note) => {
    const item = document.createElement("li");
    item.textContent = note;
    return item;
  }));

  const fallback = locale !== card.locale;
  element("badge").textContent = decision;
  element("badge").classList.toggle("fallback", fallback);
  element("title").textContent = fallback ? "Fall back to English" : `Serve ${names[card.locale]}`;
  element("reason").textContent = selected.explanation;
  element("source-key").textContent = sourceKey;
  element("source-notes").textContent = selected.source.notes.join(" · ");
  element("translation-label").textContent = selected.translation
    ? `${names[locale]} · ${selected.translationState}` : "Original language";
  element("translation-key").textContent = translationKey ?? "—";
  element("translation-notes").lang = locale;
  element("translation-notes").textContent = selected.translation?.notes.join(" · ") ?? "No translation needed";
  element("key-tip").textContent = !translationKey ? "Only the source key applies." :
    selected.matchesSource ? "Matching source keys. Publication rules still apply." :
    "Different source keys. The saved translation refers to an earlier version.";
  element("size").textContent = `${selected.recordBytes} B record → ${selected.cardBytes} B card`;
  element("payload").textContent = JSON.stringify(card, null, 2);
  if (location.protocol === "http:") {
    endpoint.hidden = false;
    endpoint.href = "/api/card?" + new URLSearchParams({
      stage, locale, published: String(selected.published),
    });
  }
}

for (const button of buttons) {
  button.addEventListener("click", () => {
    stage = button.getAttribute("data-stage") ?? "edited";
    render();
  });
}
language.addEventListener("change", () => {
  if (language.value === "en") published.checked = true;
  render();
});
published.addEventListener("change", render);
element("reset").addEventListener("click", () => {
  stage = "edited";
  language.value = "pl";
  published.checked = true;
  render();
});
render();
