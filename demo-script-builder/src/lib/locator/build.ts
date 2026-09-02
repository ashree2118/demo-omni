import type { RawElement } from "@/types/catalog";
import type { LocatorDescriptor } from "@/types/script";

const IMPLICIT_ROLE: Record<string, string> = {
  a: "link",
  button: "button",
  select: "combobox",
  textarea: "textbox",
};

export function inferRole(el: RawElement): string | null {
  if (el.role) return el.role;
  if (el.tag === "input") {
    switch (el.inputType) {
      case "checkbox":
        return "checkbox";
      case "radio":
        return "radio";
      case "submit":
      case "button":
        return "button";
      case "search":
        return "searchbox";
      default:
        return "textbox";
    }
  }
  if (el.tag === "a" && !el.href) return null;
  return IMPLICIT_ROLE[el.tag] ?? null;
}

export type CatalogLocator = {
  el: RawElement;
  locator: LocatorDescriptor;
  stability: number;
};

export function buildCatalogLocators(elements: RawElement[]): CatalogLocator[] {
  const nameCounts = new Map<string, number>();
  for (const el of elements) {
    const key = `${inferRole(el) ?? el.tag}::${el.name}`;
    nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
  }

  const seenIndex = new Map<string, number>();

  return elements.map((el) => {
    if (el.testId) {
      return {
        el,
        locator: { kind: "testId", value: el.testId },
        stability: 1.0,
      };
    }

    const role = inferRole(el);
    const key = `${role ?? el.tag}::${el.name}`;
    const collisions = nameCounts.get(key) ?? 1;

    if (role && el.name) {
      const nth =
        collisions > 1
          ? (() => {
              const i = seenIndex.get(key) ?? 0;
              seenIndex.set(key, i + 1);
              return i;
            })()
          : undefined;

      return {
        el,
        locator: {
          kind: "role",
          role,
          name: el.name,
          within:
            el.scope.kind === "dialog"
              ? ("dialog" as const)
              : el.scope.kind === "form"
                ? ("form" as const)
                : undefined,
          nth,
        },
        stability:
          collisions > 1
            ? el.scope.kind === "dialog"
              ? 0.7
              : 0.45
            : 0.9,
      };
    }

    if (el.label)
      return {
        el,
        locator: { kind: "label", value: el.label },
        stability: 0.8,
      };
    if (el.placeholder)
      return {
        el,
        locator: { kind: "placeholder", value: el.placeholder },
        stability: 0.75,
      };
    if (el.id)
      return {
        el,
        locator: { kind: "css", value: `#${el.id}` },
        stability: 0.6,
      };

    return {
      el,
      locator: { kind: "css", value: el.cssPath },
      stability: 0.2,
    };
  });
}

export function buildLocator(
  el: RawElement,
  allElements?: RawElement[],
): { locator: LocatorDescriptor; stability: number } {
  if (allElements) {
    const built = buildCatalogLocators(allElements).find(
      (b) => b.el.ref === el.ref,
    );
    if (built) return { locator: built.locator, stability: built.stability };
  }

  return buildCatalogLocators([el])[0];
}
