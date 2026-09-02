import { withPage } from "@/lib/browser/pool";
import { assertSafeUrl } from "./guard";
import { extractElements, dismissBanners } from "./extract";
import type { PageSnapshot, CrawlResult } from "@/types/catalog";

const MAX_PAGES = 8;
const MAX_DEPTH = 2;
const PAGE_TIMEOUT = 20_000;

export type CrawlProgressEvent = {
  type: string;
  message: string;
  done?: number;
  total?: number;
};

export async function crawlSite(
  startUrl: string,
  onProgress: (e: CrawlProgressEvent) => void,
  signal?: AbortSignal,
): Promise<CrawlResult> {
  const origin = await assertSafeUrl(startUrl);
  const queue: Array<{ url: string; depth: number }> = [
    { url: origin.href, depth: 0 },
  ];
  const visited = new Set<string>();
  const pages: PageSnapshot[] = [];

  while (queue.length > 0 && pages.length < MAX_PAGES) {
    if (signal?.aborted) throw new Error("Crawl cancelled.");
    const { url, depth } = queue.shift()!;
    const key = url.split("#")[0].replace(/\/$/, "");
    if (visited.has(key)) continue;
    visited.add(key);

    onProgress({
      type: "page-start",
      message: `Reading ${url}`,
      done: pages.length,
      total: MAX_PAGES,
    });

    try {
      const snapshot = await withPage(async (page) => {
        await page.goto(url, {
          waitUntil: "domcontentloaded",
          timeout: PAGE_TIMEOUT,
        });
        await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {});
        await dismissBanners(page);

        const pathname = new URL(page.url()).pathname || "/";
        const elements = await extractElements(page, pathname);
        const title = await page.title().catch(() => "");
        const screenshot = await page
          .screenshot({ type: "jpeg", quality: 60 })
          .then((b) => b.toString("base64"))
          .catch(() => null);

        let links: string[] = [];
        if (depth < MAX_DEPTH) {
          links = await page.evaluate(() =>
            Array.from(document.querySelectorAll("a[href]"))
              .map((a) => (a as HTMLAnchorElement).href)
              .slice(0, 60),
          );
        }
        return { url: page.url(), pathname, title, elements, screenshot, links };
      });

      pages.push({
        url: snapshot.url,
        path: snapshot.pathname,
        title: snapshot.title,
        elements: snapshot.elements,
        screenshot: snapshot.screenshot,
      });

      for (const link of snapshot.links) {
        try {
          const u = new URL(link);
          if (
            u.origin === origin.origin &&
            !visited.has(u.href.split("#")[0].replace(/\/$/, ""))
          ) {
            queue.push({ url: u.href, depth: depth + 1 });
          }
        } catch {
          /* skip malformed href */
        }
      }

      onProgress({
        type: "page-done",
        message: `Found ${snapshot.elements.length} elements on ${snapshot.pathname}`,
      });
    } catch (err) {
      onProgress({
        type: "page-error",
        message: `Skipped ${url}: ${(err as Error).message}`,
      });
    }
  }

  if (pages.length === 0)
    throw new Error("Could not read any page at that URL.");
  return { origin: origin.origin, pages };
}
