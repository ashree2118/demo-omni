# Omnisavant Demo Script Builder — Architecture Decisions

## Schema & Data Architecture

The demo script is modeled as a **deterministic, machine-executable sequence** rather than free-form prose. Every script conforms to a Zod schema (`DemoScriptSchema` / `DemoStepSchema` in `src/types/script.ts`) that enforces:

- **Typed browser actions** — each step declares an `actionType` (`navigate`, `click`, `fill`, `hover`, `wait`) and a `targetSelectorOrUrl` (URL or CSS selector).
- **Presenter layer** — `agentNarration` carries the spoken script; `expectedOutcome` describes verifiable UI state after the action.
- **Prospect interaction layer** — `anticipatedQnA` holds 1–2 question/answer pairs per step for live objection handling.

**Why Zod?** The LLM returns unstructured JSON. Parsing through Zod at the API boundary (`/api/generate`) guarantees the client never receives malformed data. Step `id` values are auto-generated with `crypto.randomUUID()` when absent, keeping references stable during reorder and edit operations in the editor.

**State model in the UI:** A single `DemoScript` object is the source of truth. The page holds `activeStepIndex` and derives `activeStepId` for child components. Edits in `ScriptEditor` immutably update the script and renumber `stepNumber` on reorder/delete so execution order always matches array order.

This separation — **structured steps for automation, narration for voice, Q&A for conversation** — lets the same JSON drive the preview UI today and a production browser agent tomorrow without schema changes.

---

## LLM Selection & Prompt Engineering

**Model:** `openai/gpt-oss-20b` on **Groq** (fast, fits free-tier token limits; override via `GROQ_MODEL`).

**Rationale:**

| Factor | Choice |
|--------|--------|
| Latency | Groq's LPU inference delivers sub-second token generation — critical for interactive "paste docs → get script" UX |
| Cost | Groq's free tier supports rapid iteration during development with zero inference cost |
| Quality | 70B parameter Llama 3.3 handles structured JSON generation, technical doc comprehension, and natural sales narration |
| Format | Native `response_format: { type: "json_object" }` enforces valid JSON output |

**Prompt design** (`src/app/api/generate/route.ts`):

1. **System prompt** embeds the exact JSON shape, field semantics, and constraints (sequential steps, 1–2 Q&A per step, realistic selectors, no invented features).
2. **User prompt** wraps raw documentation with optional duration guidance.
3. **Server-side validation** re-parses model output through `DemoScriptSchema` before responding — the prompt is the first line of defense; Zod is the guarantee.

**Tradeoff:** Llama 3.3 may hallucinate CSS selectors for apps it has never seen. The editor allows human correction before export. A future improvement would be grounding selectors against a live DOM snapshot from Playwright.

---

## Browser Agent & Voice Execution Tradeoffs

This builder produces a **script artifact**; production execution requires two runtime systems.

### Browser automation (Playwright)

Each `DemoStep` maps directly to a Playwright command:

| `actionType` | Playwright equivalent |
|--------------|----------------------|
| `navigate` | `page.goto(targetSelectorOrUrl)` |
| `click` | `page.click(targetSelectorOrUrl)` |
| `fill` | `page.fill(targetSelectorOrUrl, value)` |
| `hover` | `page.hover(targetSelectorOrUrl)` |
| `wait` | `page.waitForSelector(targetSelectorOrUrl)` |

**Tradeoffs:**

- **Deterministic vs. resilient** — Fixed selectors break when the target app changes. Production agents need fallback strategies (text-based locators, accessibility roles, visual matching) and a re-grounding loop when `expectedOutcome` verification fails.
- **Sync with narration** — Steps should not advance until narration completes (or a minimum dwell time passes) so the prospect can follow along. The preview's `speechSynthesis` toggle models this coupling locally.
- **Headless vs. streamed** — Playwright runs headless in CI; live demos need a visible browser. For remote prospects, stream the browser viewport over WebRTC (see below).

### Voice delivery (browser TTS vs. LiveKit)

**Current (preview):** `window.speechSynthesis` reads `agentNarration` in the browser. Zero infrastructure, instant feedback, but robotic quality and no lip-sync.

**Production options:**

| Approach | Pros | Cons |
|----------|------|------|
| **Web Speech API** (current) | Free, no server, low latency | Poor voice quality, browser-dependent, no custom voices |
| **Cloud TTS** (ElevenLabs, OpenAI TTS) | Natural voices, SSML control | Per-character cost, added latency for synthesis |
| **LiveKit + WebRTC** | Real-time audio/video to prospect, agent can inject live voice, screen share of Playwright viewport | Infrastructure complexity, signaling server, TURN/STUN for NAT |

**Recommended production path:**

1. Playwright drives the browser in a sandboxed container.
2. Browser viewport is captured and published as a LiveKit video track.
3. Pre-generated or streaming TTS audio is published as a LiveKit audio track, synchronized to step transitions.
4. The human sales agent can override via microphone (LiveKit room) when `anticipatedQnA` triggers a live answer.
5. Step advancement is orchestrated by a state machine that waits for both action completion (`expectedOutcome` assertion) and narration end before proceeding.

**Why not LLM-in-the-loop for execution?** The script is intentionally deterministic. Letting an LLM decide the next browser action during a live demo introduces non-reproducibility and latency. The LLM's role ends at script generation; execution follows the validated JSON plan with human override only for Q&A.
