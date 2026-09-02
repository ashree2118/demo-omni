import { withPage } from "@/lib/browser/pool";
import { buildCatalogLocators } from "@/lib/locator/build";
import { verifyLocator } from "@/lib/locator/verify";
import { newId } from "@/lib/id";
import type { CrawlResult } from "@/types/catalog";
import type {
  DemoScript,
  GeneratedScript,
  LocatorDescriptor,
  Verification,
} from "@/types/script";

function findElementByRef(crawl: CrawlResult, ref: string) {
  for (const page of crawl.pages) {
    const el = page.elements.find((e) => e.ref === ref);
    if (el) return { el, pageUrl: page.url, pageElements: page.elements };
  }
  return null;
}

const missingVerification = (note: string): Verification => ({
  status: "missing",
  checkedAt: new Date().toISOString(),
  matchCount: 0,
  note,
  source: "snapshot",
});

export async function resolveGeneratedScript(
  generated: GeneratedScript,
  crawl: CrawlResult,
): Promise<DemoScript> {
  return withPage(async (page) => {
    const steps = [];

    for (const genStep of generated.steps) {
      let locator: LocatorDescriptor | null = null;
      let assertLocator: LocatorDescriptor | null = null;
      let stability = 0;
      let verification: Verification = missingVerification("No locator.");

      if (genStep.actionType === "navigate") {
        verification = {
          status: "verified",
          checkedAt: new Date().toISOString(),
          matchCount: 1,
          source: "snapshot",
        };
      } else if (genStep.elementRef) {
        const found = findElementByRef(crawl, genStep.elementRef);
        if (found) {
          const built = buildCatalogLocators(found.pageElements).find(
            (b) => b.el.ref === found.el.ref,
          );
          if (built) {
            locator = built.locator;
            stability = built.stability;

            await page
              .goto(found.pageUrl, {
                waitUntil: "domcontentloaded",
                timeout: 20000,
              })
              .catch(() => {});
            await page
              .waitForLoadState("networkidle", { timeout: 5000 })
              .catch(() => {});
            verification = {
              ...(await verifyLocator(page, locator)),
              source: "snapshot",
            };
          }
        } else {
          verification = missingVerification(
            `Unknown elementRef "${genStep.elementRef}".`,
          );
        }
      }

      const assertRef = genStep.expectedOutcome.assert.ref;
      if (assertRef) {
        const found = findElementByRef(crawl, assertRef);
        if (found) {
          const built = buildCatalogLocators(found.pageElements).find(
            (b) => b.el.ref === found.el.ref,
          );
          if (built) assertLocator = built.locator;
        }
      }

      steps.push({
        id: newId(),
        stepNumber: genStep.stepNumber,
        title: genStep.title,
        actionType: genStep.actionType,
        locator,
        assertLocator,
        url: genStep.url,
        value: genStep.value,
        stability,
        verification,
        agentNarration: genStep.agentNarration,
        expectedOutcome: genStep.expectedOutcome,
        anticipatedQnA: genStep.anticipatedQnA,
      });
    }

    return {
      id: newId(),
      title: generated.title,
      product: generated.product,
      estimatedDurationSeconds: generated.estimatedDurationSeconds,
      overview: generated.overview,
      steps,
    };
  });
}
