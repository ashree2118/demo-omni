import { chromium, type Browser } from "playwright-core";

let browser: Browser | null = null;
let launching: Promise<Browser> | null = null;

export async function getBrowser(): Promise<Browser> {
  if (browser?.isConnected()) return browser;
  if (launching) return launching;

  launching = chromium
    .launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] })
    .then((b) => {
      browser = b;
      b.on("disconnected", () => {
        browser = null;
      });
      return b;
    })
    .finally(() => {
      launching = null;
    });

  return launching;
}

export async function withPage<T>(
  fn: (page: import("playwright-core").Page) => Promise<T>,
  opts: { viewport?: { width: number; height: number } } = {},
): Promise<T> {
  const b = await getBrowser();
  const context = await b.newContext({
    viewport: opts.viewport ?? { width: 1280, height: 720 },
    userAgent: "Mozilla/5.0 (compatible; DemoScriptBuilder/1.0)",
  });
  const page = await context.newPage();
  try {
    return await fn(page);
  } finally {
    await context.close().catch(() => {});
  }
}
