import { stages } from "./fixture.ts";
import { scenario } from "./scenarios.ts";

console.log("Synthetic fixture · compact UTF-8 JSON · published Polish locale");
console.table(stages.map((stage) => {
  const view = scenario(stage, "pl", true);
  return {
    stage,
    decision: view.decision,
    served: view.card.locale,
    recordBytes: view.recordBytes,
    cardBytes: view.cardBytes,
  };
}));
