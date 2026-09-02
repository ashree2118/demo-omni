import type { Page } from "playwright-core";
import type { RawElement } from "@/types/catalog";

const MAX_ELEMENTS_PER_PAGE = 150;

export async function dismissBanners(page: Page): Promise<void> {
  const patterns = [/accept/i, /agree/i, /got it/i, /allow all/i, /I understand/i];
  for (const name of patterns) {
    const btn = page.getByRole("button", { name }).first();
    if (
      await btn
        .count()
        .then((c) => c > 0)
        .catch(() => false)
    ) {
      await btn.click({ timeout: 2000 }).catch(() => {});
    }
  }
}

export async function extractElements(
  page: Page,
  pagePath: string,
): Promise<RawElement[]> {
  const raw = await page.evaluate((cap) => {
    const SELECTOR = [
      "a[href]",
      "button",
      "input:not([type=hidden])",
      "select",
      "textarea",
      "[role=button]",
      "[role=link]",
      "[role=tab]",
      "[role=menuitem]",
      "[onclick]",
      "[data-testid]",
    ].join(",");

    function cssPath(el: Element): string {
      const parts: string[] = [];
      let node: Element | null = el;
      while (node && node.nodeType === 1 && parts.length < 6) {
        let part = node.tagName.toLowerCase();
        if (node.id) {
          parts.unshift(`#${CSS.escape(node.id)}`);
          break;
        }
        const parent = node.parentElement;
        if (parent) {
          const sameTag = Array.from(parent.children).filter(
            (c) => c.tagName === node!.tagName,
          );
          if (sameTag.length > 1)
            part += `:nth-of-type(${sameTag.indexOf(node) + 1})`;
        }
        parts.unshift(part);
        node = node.parentElement;
      }
      return parts.join(" > ");
    }

    const out: Array<{
      tag: string;
      role: string | null;
      name: string;
      testId: string | null;
      id: string | null;
      label: string | null;
      placeholder: string | null;
      inputType: string | null;
      href: string | null;
      cssPath: string;
      rect: { x: number; y: number; w: number; h: number };
      disabled: boolean;
      inDialog: boolean;
      scope: { kind: "page" | "dialog" | "form"; name: string | null };
    }> = [];
    const seen = new Set<Element>();

    for (const el of Array.from(document.querySelectorAll(SELECTOR))) {
      if (out.length >= cap) break;
      if (seen.has(el)) continue;
      seen.add(el);

      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (rect.width < 2 || rect.height < 2) continue;
      if (
        style.visibility === "hidden" ||
        style.display === "none" ||
        style.opacity === "0"
      )
        continue;

      const name = (
        el.getAttribute("aria-label") ||
        (el as HTMLElement).innerText ||
        el.getAttribute("title") ||
        el.getAttribute("alt") ||
        (el as HTMLInputElement).value ||
        ""
      )
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 80);

      const dialog = el.closest(
        "[role=dialog], dialog, [aria-modal=true]",
      );
      const form = el.closest("form");

      out.push({
        tag: el.tagName.toLowerCase(),
        role: el.getAttribute("role") || null,
        name,
        testId:
          el.getAttribute("data-testid") ||
          el.getAttribute("data-test-id") ||
          null,
        id: el.id || null,
        label:
          (el as HTMLInputElement).labels?.[0]?.textContent?.trim().slice(
            0,
            80,
          ) || null,
        placeholder: el.getAttribute("placeholder") || null,
        inputType: (el as HTMLInputElement).type || null,
        href: el.getAttribute("href") || null,
        cssPath: cssPath(el),
        rect: {
          x: Math.round(rect.x),
          y: Math.round(rect.y),
          w: Math.round(rect.width),
          h: Math.round(rect.height),
        },
        disabled:
          (el as HTMLInputElement).disabled === true ||
          el.getAttribute("aria-disabled") === "true",
        inDialog: dialog !== null,
        scope: dialog
          ? {
              kind: "dialog",
              name:
                dialog.getAttribute("aria-label") ||
                dialog.querySelector("h1,h2,h3")?.textContent?.trim().slice(0, 60) ||
                null,
            }
          : form
            ? {
                kind: "form",
                name: form.getAttribute("name") || null,
              }
            : { kind: "page", name: null },
      });
    }
    return out;
  }, MAX_ELEMENTS_PER_PAGE);

  return raw.map((r, i) => ({ ...r, ref: `${pagePath}#e${i}`, page: pagePath }));
}
