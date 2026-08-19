"use client";

import { SAMPLE_DOCS, type SampleKey } from "@/lib/sample-docs";
import { useState } from "react";

type DocInputModalProps = {
  isLoading?: boolean;
  error?: string | null;
  onClose: () => void;
  onGenerate: (docText: string) => void | Promise<void>;
};

export function DocInputModal({
  isLoading = false,
  error = null,
  onClose,
  onGenerate,
}: DocInputModalProps) {
  const [docText, setDocText] = useState("");

  function loadSample(key: SampleKey) {
    setDocText(SAMPLE_DOCS[key].content);
  }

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
              Paste product documentation to convert into a guided browser demo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-lg px-2 py-1 text-xl text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-40"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-5">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
              Sample documentation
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
              Documentation
            </label>
            <textarea
              id="doc-text"
              value={docText}
              onChange={(e) => setDocText(e.target.value)}
              disabled={isLoading}
              rows={12}
              placeholder="Paste your product docs here..."
              className="w-full resize-y rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
            />
          </div>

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
            disabled={isLoading}
            className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onGenerate(docText)}
            disabled={isLoading || !docText.trim()}
            className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-100 disabled:opacity-40"
          >
            {isLoading ? "Generating..." : "Generate Script"}
          </button>
        </div>
      </div>
    </div>
  );
}
