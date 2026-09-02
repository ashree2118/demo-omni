import type { PageSnapshot } from "@/types/catalog";
import { buildCatalogLocators } from "@/lib/locator/build";

const MAX_CATALOG_ELEMENTS = 120;

export function serializeCatalog(pages: PageSnapshot[]): string {
  const rows = pages.flatMap((p) =>
    buildCatalogLocators(p.elements).map((built) => ({
      el: built.el,
      page: p.path,
      stability: built.stability,
    })),
  );
  rows.sort((a, b) => b.stability - a.stability);

  return rows
    .slice(0, MAX_CATALOG_ELEMENTS)
    .map(({ el, page }) => {
      const flags = [el.disabled && "disabled", el.inDialog && "in-dialog"]
        .filter(Boolean)
        .join(",");
      const bits = [
        `${el.ref}`,
        el.tag,
        el.role ?? "",
        el.name ? `"${el.name}"` : "",
        page,
        flags,
      ].filter(Boolean);
      return bits.join(" | ");
    })
    .join("\n");
}

export const SYSTEM_PROMPT = `You write browser demo scripts for sales engineers.

You will be given a CATALOG of real elements found on the target site. Each line is:
  ref | tag | role | "accessible name" | page | flags

Return ONLY valid JSON (no markdown) matching:
{"title":string,"product":string,"estimatedDurationSeconds":number,"overview":string,
 "steps":[{"stepNumber":number,"title":string,
   "actionType":"navigate"|"click"|"fill"|"hover"|"wait",
   "elementRef":string|null,"url":string|null,"value":string|null,
   "agentNarration":string,
   "expectedOutcome":{"text":string,"assert":{"kind":"visible"|"urlContains"|"textPresent"|"none","ref":string|null,"value":string|null}},
   "anticipatedQnA":[{"question":string,"suggestedAnswer":string}]}]}

Hard rules:
- elementRef MUST be copied exactly from the CATALOG. Never invent a ref or a CSS selector.
- navigate steps use "url" and set elementRef to null. All other actions require elementRef.
- fill steps must set "value".
- 5-6 steps. One sentence of narration. One Q&A per step.
- Only describe features you can see in the catalog or the documentation.
- Elements flagged "disabled" cannot be clicked directly. They require an enabling
  action first — usually filling a nearby input. Add that step before them, or skip them.
- Elements flagged "in-dialog" only exist after the dialog is opened. A step targeting
  one MUST be preceded by a step that opens that dialog.
- If two catalog entries share a name, they are different elements. Read the page and
  flags columns to pick the right ref.`;
