import type { Locator, Page } from "playwright-core";
import { withPage } from "@/lib/browser/pool";
import { describeLocator } from "@/lib/locator/describe";
import { resolveLocator } from "@/lib/locator/resolve";
import { verifyLocator } from "@/lib/locator/verify";
import type { DemoScript, DemoStep, Verification } from "@/types/script";

const ACTION_TIMEOUT = 4000;

// eslint-disable-next-line no-control-regex
const ANSI = /\u001B\[[0-9;]*m/g;

export class StepError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StepError";
  }
}

export function cleanPlaywrightError(err: unknown): {
  message: string;
  callLog: string[];
} {
  const raw = err instanceof Error ? err.message : String(err);
  const clean = raw.replace(ANSI, "");
  const [head, ...rest] = clean.split(/\n\s*(?:Call log:|=+)/);
  return {
    message: head.trim().split("\n")[0],
    callLog: rest
      .join("\n")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean),
  };
}

export type PreflightItem =
  | { stepNumber: number; status: "skipped" }
  | ({ stepNumber: number } & Verification);

export type RunEvent =
  | { type: "preflight"; results: PreflightItem[] }
  | { type: "run-start"; totalSteps: number }
  | { type: "step-start"; stepNumber: number; title: string }
  | { type: "frame"; stepNumber: number; image: string }
  | {
      type: "step-done";
      stepNumber: number;
      assertPassed: boolean;
      note?: string;
    }
  | {
      type: "step-error";
      stepNumber: number;
      message: string;
      callLog: string[];
    }
  | { type: "run-done"; ok: boolean };

async function shoot(page: Page): Promise<string> {
  const buf = await page.screenshot({ type: "jpeg", quality: 60 });
  return buf.toString("base64");
}

export async function preflight(
  page: Page,
  script: DemoScript,
): Promise<PreflightItem[]> {
  const results: PreflightItem[] = [];
  for (const step of script.steps) {
    if (step.actionType === "navigate" || !step.locator) {
      results.push({ stepNumber: step.stepNumber, status: "skipped" });
      continue;
    }
    const v = await verifyLocator(page, step.locator);
    results.push({
      stepNumber: step.stepNumber,
      ...v,
      source: "live",
    });
  }
  return results;
}

async function strictLocator(page: Page, step: DemoStep): Promise<Locator> {
  if (!step.locator)
    throw new StepError("This step has no grounded locator.");

  const locator = resolveLocator(page, step.locator);
  const count = await locator.count();

  if (count === 0) {
    throw new StepError(
      `Nothing on the page matches ${describeLocator(step.locator)}. ` +
        `The page may have changed since it was crawled — try re-grounding this step.`,
    );
  }

  if (
    count > 1 &&
    step.locator.kind === "role" &&
    step.locator.nth === undefined
  ) {
    throw new StepError(
      `${count} elements match ${describeLocator(step.locator)}. ` +
        `Re-ground this step to pick the one you mean.`,
    );
  }

  return count > 1 ? locator.first() : locator;
}

async function assertActionable(
  locator: Locator,
  step: DemoStep,
): Promise<void> {
  await locator.waitFor({ state: "visible", timeout: 5000 }).catch(() => {
    throw new StepError(
      `"${step.title}" target exists but never became visible.`,
    );
  });

  if (step.actionType === "click" || step.actionType === "fill") {
    const enabled = await locator.isEnabled().catch(() => false);
    if (!enabled) {
      throw new StepError(
        `The target for "${step.title}" is present but disabled. ` +
          `It probably needs a preceding step — filling a required field, ` +
          `opening a dialog, or completing a prior action — before it becomes clickable.`,
      );
    }
  }
}

export async function runScript(
  script: DemoScript,
  startUrl: string,
  emit: (e: RunEvent) => void,
  opts: { stopOnError?: boolean; signal?: AbortSignal } = {},
): Promise<void> {
  const stopOnError = opts.stopOnError ?? true;

  await withPage(async (page) => {
    await page.goto(startUrl, {
      waitUntil: "domcontentloaded",
      timeout: 20000,
    });
    await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {});

    const preflightResults = await preflight(page, script);
    emit({ type: "preflight", results: preflightResults });

    emit({ type: "run-start", totalSteps: script.steps.length });

    let ok = true;

    for (const step of script.steps) {
      if (opts.signal?.aborted) break;
      emit({
        type: "step-start",
        stepNumber: step.stepNumber,
        title: step.title,
      });

      try {
        await executeStep(page, step);
        emit({
          type: "frame",
          stepNumber: step.stepNumber,
          image: await shoot(page),
        });

        const assertPassed = await checkAssertion(page, step);
        emit({
          type: "step-done",
          stepNumber: step.stepNumber,
          assertPassed,
          note: assertPassed ? undefined : "Expected outcome did not verify.",
        });
        if (!assertPassed) ok = false;
      } catch (err) {
        ok = false;
        const cleaned =
          err instanceof StepError
            ? { message: err.message, callLog: [] }
            : cleanPlaywrightError(err);
        emit({
          type: "step-error",
          stepNumber: step.stepNumber,
          message: cleaned.message,
          callLog: cleaned.callLog,
        });
        if (stopOnError) break;
      }
    }

    emit({ type: "run-done", ok });
  });
}

async function executeStep(page: Page, step: DemoStep): Promise<void> {
  if (step.actionType === "navigate") {
    if (!step.url) throw new StepError("Navigate step has no URL.");
    await page.goto(step.url, {
      waitUntil: "domcontentloaded",
      timeout: 20000,
    });
    await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {});
    return;
  }

  const locator = await strictLocator(page, step);

  await locator.scrollIntoViewIfNeeded({ timeout: ACTION_TIMEOUT });
  await assertActionable(locator, step);

  await locator
    .evaluate((el) => {
      (el as HTMLElement).style.outline = "3px solid #10b981";
      (el as HTMLElement).style.outlineOffset = "2px";
    })
    .catch(() => {});

  switch (step.actionType) {
    case "click":
      await locator.click({ timeout: ACTION_TIMEOUT });
      break;
    case "fill":
      await locator.fill(step.value ?? "", { timeout: ACTION_TIMEOUT });
      break;
    case "hover":
      await locator.hover({ timeout: ACTION_TIMEOUT });
      break;
    case "wait":
      await locator.waitFor({ state: "visible", timeout: ACTION_TIMEOUT });
      break;
  }
}

async function checkAssertion(page: Page, step: DemoStep): Promise<boolean> {
  const a = step.expectedOutcome.assert;
  try {
    switch (a.kind) {
      case "none":
        return true;
      case "urlContains":
        return page.url().includes(a.value ?? "");
      case "textPresent":
        return (await page.getByText(a.value ?? "").count()) > 0;
      case "visible":
        if (!step.assertLocator) return true;
        const visibleLoc = resolveLocator(page, step.assertLocator);
        const visibleCount = await visibleLoc.count();
        if (visibleCount === 0) return false;
        return await (visibleCount > 1
          ? visibleLoc.first()
          : visibleLoc)
          .isVisible({ timeout: 3000 })
          .catch(() => false);
      case "hidden":
        if (!step.assertLocator) return true;
        const hiddenLoc = resolveLocator(page, step.assertLocator);
        const hiddenCount = await hiddenLoc.count();
        if (hiddenCount === 0) return true;
        return !(await (hiddenCount > 1
          ? hiddenLoc.first()
          : hiddenLoc)
          .isVisible({ timeout: 1000 })
          .catch(() => false));
    }
  } catch {
    return false;
  }
  return false;
}
