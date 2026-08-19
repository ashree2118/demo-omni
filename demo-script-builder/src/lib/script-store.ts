import { DemoScriptSchema, type DemoScript } from "@/types/script";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

const SCRIPT_DIR = path.join(process.cwd(), ".data", "scripts");

async function ensureDir() {
  await mkdir(SCRIPT_DIR, { recursive: true });
}

export async function saveScript(script: DemoScript): Promise<string> {
  await ensureDir();
  const id = randomUUID();
  await writeFile(
    path.join(SCRIPT_DIR, `${id}.json`),
    JSON.stringify(script),
    "utf-8",
  );
  return id;
}

export async function loadScript(id: string): Promise<DemoScript | null> {
  try {
    const raw = await readFile(path.join(SCRIPT_DIR, `${id}.json`), "utf-8");
    return DemoScriptSchema.parse(JSON.parse(raw));
  } catch {
    return null;
  }
}
