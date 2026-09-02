import type { Page, Locator } from "playwright-core";
import type { LocatorDescriptor } from "@/types/script";

export function resolveLocator(page: Page, d: LocatorDescriptor): Locator {
  switch (d.kind) {
    case "testId":
      return page.getByTestId(d.value);
    case "role": {
      const root =
        d.within === "dialog"
          ? page.getByRole("dialog")
          : d.within === "form"
            ? page.locator("form")
            : page;
      const base = root.getByRole(
        d.role as Parameters<Page["getByRole"]>[0],
        { name: d.name },
      );
      return d.nth !== undefined ? base.nth(d.nth) : base;
    }
    case "label":
      return page.getByLabel(d.value);
    case "placeholder":
      return page.getByPlaceholder(d.value);
    case "text":
      return page.getByText(d.value, { exact: false });
    case "css":
      return page.locator(d.value);
  }
}
