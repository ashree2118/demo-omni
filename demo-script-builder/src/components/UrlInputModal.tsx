"use client";

import { SAMPLE_DOCS, type SampleKey } from "@/lib/sample-docs";
import { useEffect, useRef, useState } from "react";

export type CrawlProgressItem = {
  type: string;
  message: string;
};

type UrlInputModalProps = {
  isLoading?: boolean;
  isCrawling?: boolean;
  crawlProgress?: CrawlProgressItem[];
  error?: string | null;
  onClose: () => void;
  onCrawl: (url: string) => void | Promise<void>;
  onGenerate: (docText?: string) => void | Promise<void>;
  crawlComplete?: boolean;
};

function isValidUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function UrlInputModal({
  isLoading = false,
  isCrawling = false,
  crawlProgress = [],
  error = null,
  onClose,
  onCrawl,
  onGenerate,
  crawlComplete = false,
}: UrlInputModalProps) {
  const [url, setUrl] = useState("");
  const [docText, setDocText] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const progressEndRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    progressEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [crawlProgress.length]);

  function loadSample(key: SampleKey) {
    setDocText(SAMPLE_DOCS[key].content);
  }

  function handleCrawl() {
    if (!url.trim()) {
      setUrlError("URL is required.");
      return;
    }
    if (!isValidUrl(url.trim())) {
      setUrlError("Enter a valid http or https URL.");
      return;
    }
    setUrlError(null);
    void onCrawl(url.trim());
  }

  function handleGenerate() {
    void onGenerate(docText.trim() || undefined);
  }

  const busy = isLoading || isCrawling;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-zinc-800 px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-zinc-50">
              Generate Demo Script
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Enter a product URL to crawl interactive elements, then optionally
              add documentation for context.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg px-2 py-1 text-xl text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-40"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-5">
          <div>
            <label
              htmlFor="product-url"
              className="mb-2 block text-sm font-medium text-zinc-300"
            >
              Product URL
            </label>
            <input
              id="product-url"
              type="url"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setUrlError(null);
              }}
              disabled={busy || crawlComplete}
              placeholder="https://example.com"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none disabled:opacity-60"
            />
            {urlError && (
              <p className="mt-1 text-xs text-red-400">{urlError}</p>
            )}
          </div>

          {!crawlComplete && !isCrawling && (
            <button
              type="button"
              onClick={handleCrawl}
              disabled={busy || !url.trim()}
              className="w-full rounded-lg bg-zinc-100 px-4 py-2.5 text-sm font-medium text-zinc-900 hover:bg-white disabled:opacity-40"
            >
              Crawl Site
            </button>
          )}

          {isCrawling && (
            <div className="rounded-xl border border-zinc-700 bg-zinc-950 p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Crawl progress
              </p>
              <ul className="mt-3 max-h-40 space-y-1 overflow-y-auto text-sm text-zinc-300">
                {crawlProgress.map((item, index) => (
                  <li key={`${item.type}-${index}`} className="font-mono text-xs">
                    {item.message}
                  </li>
                ))}
                <li ref={progressEndRef} className="animate-pulse text-zinc-500">
                  Crawling…
                </li>
              </ul>
            </div>
          )}

          {crawlComplete && (
            <>
              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Sample documentation (optional)
                </p>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(SAMPLE_DOCS) as SampleKey[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => loadSample(key)}
                      disabled={isLoading}
                      className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-sm font-medium text-zinc-200 hover:bg-zinc-700 disabled:opacity-40"
                    >
                      {SAMPLE_DOCS[key].label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="doc-text"
                  className="mb-2 block text-sm font-medium text-zinc-300"
                >
                  Documentation (optional)
                </label>
                <textarea
                  id="doc-text"
                  value={docText}
                  onChange={(e) => setDocText(e.target.value)}
                  disabled={isLoading}
                  rows={8}
                  placeholder="Paste product docs for additional context…"
                  className="w-full resize-y rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
                />
              </div>
            </>
          )}

          {error && (
            <p className="rounded-lg border border-red-800 bg-red-950/50 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-zinc-800 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-40"
          >
            Cancel
          </button>
          {crawlComplete && (
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isLoading}
              className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-100 disabled:opacity-40"
            >
              {isLoading ? "Generating…" : "Generate Script"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
