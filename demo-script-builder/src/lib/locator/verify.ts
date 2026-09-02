import type { Page } from "playwright-core";
import { resolveLocator } from "./resolve";
import type { LocatorDescriptor, Verification } from "@/types/script";

export async function verifyLocator(
  page: Page,
  d: LocatorDescriptor,
): Promise<Verification> {
  const checkedAt = new Date().toISOString();
  try {
    const count = await resolveLocator(page, d).count();
    if (count === 0)
      return {
        status: "missing",
        checkedAt,
        matchCount: 0,
        note: "No element matched.",
      };
    if (count > 1)
      return {
        status: "ambiguous",
        checkedAt,
        matchCount: count,
        note: `${count} matches — first will be used.`,
      };
    return { status: "verified", checkedAt, matchCount: 1 };
  } catch (err) {
    return {
      status: "missing",
      checkedAt,
      matchCount: 0,
      note: (err as Error).message,
    };
  }
}
