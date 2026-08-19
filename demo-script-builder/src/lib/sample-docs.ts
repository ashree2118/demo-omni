export const SAMPLE_DOCS = {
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

export type SampleKey = keyof typeof SAMPLE_DOCS;

export function isSampleKey(value: string | undefined): value is SampleKey {
  return value !== undefined && value in SAMPLE_DOCS;
}
