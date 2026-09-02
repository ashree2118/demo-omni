import type { LocatorDescriptor } from "@/types/script";

export function describeLocator(d: LocatorDescriptor | null): string {
  if (!d) return "none";
  switch (d.kind) {
    case "testId":
      return `testId · ${d.value}`;
    case "role": {
      const parts = [d.role, `"${d.name}"`];
      if (d.within) parts.push(`within ${d.within}`);
      if (d.nth !== undefined) parts.push(`nth ${d.nth}`);
      return parts.join(" · ");
    }
    case "label":
      return `label · "${d.value}"`;
    case "placeholder":
      return `placeholder · "${d.value}"`;
    case "text":
      return `text · "${d.value}"`;
    case "css":
      return `css · ${d.value}`;
  }
}
