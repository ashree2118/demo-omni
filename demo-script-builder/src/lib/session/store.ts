import { randomUUID } from "crypto";
import type { CrawlResult } from "@/types/catalog";
import type { DemoScript } from "@/types/script";

type Session = {
  id: string;
  startUrl: string;
  crawl: CrawlResult;
  script: DemoScript | null;
  createdAt: number;
};

const TTL_MS = 60 * 60 * 1000;
const sessions = new Map<string, Session>();

setInterval(() => {
  const cutoff = Date.now() - TTL_MS;
  for (const [id, s] of sessions) if (s.createdAt < cutoff) sessions.delete(id);
}, 5 * 60 * 1000).unref?.();

export function createSession(startUrl: string, crawl: CrawlResult): string {
  const id = randomUUID();
  sessions.set(id, { id, startUrl, crawl, script: null, createdAt: Date.now() });
  return id;
}

export function getSession(id: string): Session | null {
  return sessions.get(id) ?? null;
}

export function setScript(id: string, script: DemoScript): void {
  const s = sessions.get(id);
  if (s) s.script = script;
}

export type { Session };
