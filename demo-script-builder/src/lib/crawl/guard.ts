import { lookup } from "dns/promises";
import net from "net";

const BLOCKED_V4 = [
  [10, 0, 0, 0, 8],
  [127, 0, 0, 0, 8],
  [169, 254, 0, 0, 16],
  [172, 16, 0, 0, 12],
  [192, 168, 0, 0, 16],
  [0, 0, 0, 0, 8],
] as const;

function isBlockedV4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some(Number.isNaN)) return true;
  const asInt = parts.reduce((acc, o) => (acc << 8) + o, 0) >>> 0;
  return BLOCKED_V4.some(([a, b, c, d, bits]) => {
    const base = (((a << 24) + (b << 16) + (c << 8) + d) >>> 0);
    const mask = (~0 << (32 - bits)) >>> 0;
    return (asInt & mask) === (base & mask);
  });
}

export async function assertSafeUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("That does not look like a valid URL.");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only http and https URLs are supported.");
  }

  const { address, family } = await lookup(url.hostname).catch(() => {
    throw new Error(`Could not resolve ${url.hostname}.`);
  });

  if (family === 4 && isBlockedV4(address)) {
    throw new Error("That address is not reachable from this service.");
  }
  if (
    family === 6 &&
    (address === "::1" || address.startsWith("fc") || address.startsWith("fd"))
  ) {
    throw new Error("That address is not reachable from this service.");
  }
  if (net.isIP(url.hostname) && family === 4 && isBlockedV4(url.hostname)) {
    throw new Error("That address is not reachable from this service.");
  }

  return url;
}
