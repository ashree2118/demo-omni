"use client";

import { Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";

const SAMPLE_DOCS = {
  stripe: {
    label: "Stripe Checkout",
    content: `Stripe Checkout is a prebuilt payment page hosted by Stripe.

Key features:
- Accept one-time and subscription payments with cards, Apple Pay, and Google Pay.
- Customers are redirected to checkout.stripe.com after clicking "Pay Now".
- The Checkout Session API creates a session with line items, success URL, and cancel URL.
- Webhooks fire checkout.session.completed when payment succeeds.
- Enable promotion codes and automatic tax calculation in the Dashboard.
- Customize branding with logo, colors, and custom fields.

Typical integration flow:
1. Create a Checkout Session on the server with price ID and URLs.
2. Redirect the customer to session.url.
3. Customer completes payment on the hosted page.
4. Stripe redirects to success_url with session_id query param.
5. Fulfill the order after verifying the session server-side.`,
  },
  supabase: {
    label: "Supabase Auth",
    content: `Supabase Auth provides email/password, magic link, and OAuth sign-in.

Key features:
- Sign up and sign in with email and password via supabase.auth.signUp and signInWithPassword.
- Magic links send a one-click login email with no password required.
- OAuth providers include Google, GitHub, and Apple via signInWithOAuth.
- Row Level Security (RLS) policies restrict data access per authenticated user.
- JWT access tokens refresh automatically; sessions persist in local storage.
- The Auth UI hosted component renders sign-in and sign-up forms out of the box.

Typical integration flow:
1. Initialize the Supabase client with project URL and anon key.
2. Add sign-up and sign-in forms calling auth methods.
3. Listen to onAuthStateChange for session updates.
4. Protect routes by checking session before rendering app content.
5. Use the user id from session.user.id in database queries protected by RLS.`,
  },
  linear: {
    label: "Linear Issue",
    content: `Linear is an issue tracking tool built for high-performance software teams.

Key features:
- Issues have title, description, status, priority, assignee, and labels.
- Teams organize work into cycles (sprints) with start and end dates.
- Keyboard shortcuts: C to create issue, K for command palette, / to search.
- Triage view surfaces unassigned and backlog items for prioritization.
- Issue relations link blockers, duplicates, and related work.
- Cycles auto-archive completed issues and roll over unfinished work.

Typical workflow:
1. Open the team backlog from the sidebar.
2. Press C to create a new issue with title and description.
3. Set priority, assignee, and labels from the issue sidebar.
4. Move the issue through Todo → In Progress → Done on the board.
5. Link PRs and Slack threads from the issue activity feed.`,
  },
} as const;

type SampleKey = keyof typeof SAMPLE_DOCS;

type DocInputModalProps = {
  isOpen: boolean;
  isLoading?: boolean;
  onClose: () => void;
  onGenerate: (docText: string) => void | Promise<void>;
};

export function DocInputModal({
  isOpen,
  isLoading = false,
  onClose,
  onGenerate,
}: DocInputModalProps) {
  const [docText, setDocText] = useState("");

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isLoading) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;

  function handleSampleClick(key: SampleKey) {
    setDocText(SAMPLE_DOCS[key].content);
  }

  async function handleGenerate() {
    const trimmed = docText.trim();
    if (!trimmed || isLoading) return;
    await onGenerate(trimmed);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-input-title"
    >
      <button
        type="button"
        aria-label="Close modal"
        onClick={isLoading ? undefined : onClose}
        className="absolute inset-0 bg-zinc-950/70 backdrop-blur-sm"
      />

      <div className="relative z-10 flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl">
        <div className="flex items-start justify-between border-b border-zinc-800 px-6 py-5">
          <div>
            <h2
              id="doc-input-title"
              className="text-lg font-semibold text-zinc-50"
            >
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
            className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
              Sample documentation
            </p>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(SAMPLE_DOCS) as SampleKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSampleClick(key)}
                  disabled={isLoading}
                  className="rounded-lg border border-zinc-700 bg-zinc-800/80 px-3 py-1.5 text-sm font-medium text-zinc-200 transition-colors hover:border-zinc-600 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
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
              onChange={(event) => setDocText(event.target.value)}
              disabled={isLoading}
              rows={14}
              placeholder="Paste your product docs, README, or feature notes here..."
              className="w-full resize-y rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-600/50 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-zinc-800 bg-zinc-900/80 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={isLoading || docText.trim().length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-900 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isLoading && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            {isLoading ? "Generating..." : "Generate Script"}
          </button>
        </div>
      </div>
    </div>
  );
}
