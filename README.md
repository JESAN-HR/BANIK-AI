# BanikAI | From conversation to commerce

International AI Builders Congress • Zero to Launch
Built with OpenAI Codex for Bangladeshi-origin home sellers.

[Launch BanikAI](https://banikai.vercel.app) · [Golden Workflow](https://banikai.vercel.app/demo-user) · [Judge Center](https://banikai.vercel.app/judge) · [Original user prompt](public/master-prompt.txt)

## Try it

Stay in one tab. Start with **Process message** in the Golden Workflow. Review two B07-M dresses at ৳1,250 plus ৳80 Mirpur delivery. Approve, record a synthetic ৳2,580 claim, verify it, dispatch and deliver. Available stock goes from eight to six at confirmation. On-hand stock falls to six at dispatch. Inspect the order, customer, dashboard and audit. Reset affects only this tab.

The deposit challenge rejects COD for a custom kurta outside Dhaka. Choose bKash, approve the ৳1,720 quote and test early dispatch. Verification of a ৳120 deposit permits shipment and leaves ৳1,600 due. Delivery never settles a payment. Safety tests exercise ambiguity, overselling, replay, overpayment and injection.

For a non-order conversation, open [Inbox](https://banikai.vercel.app/app/inbox) → **New message**, enter a fictional name and try a price or delivery question. Process it and approve the reply in Admin. Then add a buyer reply in the same thread. Try `২টা লাগবে মিরপুর বিকাশ` after the Bangla price example. Stock changes only after a valid order is approved.

Questions use keyword matching and the last three buyer messages, capped at 700 characters. Price and stock come from the current variant. Delivery, COD and return answers require enough information to resolve a policy. Payment claims and tracking requests prompt human review. Reply approval rechecks the evidence and saves a local seller message. Unsupported phrasing can be missed. Always review the draft.

Owners and admins can shorten the review interval under Settings, then visit Knowledge to inspect and clear eligible closed conversations individually. Orders and audit events remain available. Profile anonymization is a separate action under Customers.

## Local setup

Use Node 24, npm and Google Chrome. No key, login, database or external account is needed to run the app.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. For a reproducible production export and browser suite, stop the dev server first.

```sh
npm run typecheck
npm test
npm run build
npm run browser
npm start
```

The production server binds to 127.0.0.1 on port 4173. Playwright starts its own server when BASE_URL is unset. Set BASE_URL to the public origin to run the same suite against a deployment. The browser tests use headless Chrome and synthetic session state only.

## Deployment

The app uses Next.js static export and explicit route parameters. In an authorized Vercel CLI session, link a project, build, prepare the static output and deploy. The preparation script maps both slash forms of every exported route and configures a 404 fallback. Only the local static export is submitted with this command.

```sh
vercel login
vercel link
npm run build
node scripts/prepare.mjs
vercel deploy --prebuilt --prod
```

Keep .vercel, .env.local and credentials private. The empty names in .env.example are reserved for a future server integration. This build does not read provider credentials or call an inference endpoint.

## Architecture

- app/[[...path]] generates the 28 anonymous routes in lib/routes.ts. The client hydrates a tab-local record set before rendering. UI controls and the guided journeys use the same typed commands.
- lib/model.ts defines Zod schemas and TypeScript types. lib/store.ts seeds through the command service and validates schema version 1 on hydration.
- lib/commerce.ts implements multilingual matching, scoped knowledge lookup, price policy, payment checks, balances, fulfillment labels, marketing templates and order-cohort metrics.
- lib/engine.ts authorizes a preview role, changes a cloned record set, validates invariants and adds an audit event with the actual executed stages. A failed command preserves prior domain records and logs a denial. Persistence is one sessionStorage write, with a visible warning on storage failure.
- A single merchant owns the aggregate. Orders contain one SKU and an immutable quote. Reservation and shipment state, commission and approval queues are projections. Policy versions are retained. Whole currency units only. No FX conversion. Gross includes fees after discount and excludes cancelled and returned orders. Net sales deduct refunds on active orders. Net cash is receipts less all approved refunds in the selected order cohort.
- Agents are deterministic functions for Intent, Sales, Inventory, Finance, Fulfillment, Marketing, Insights and Governance. Evidence includes run and correlation IDs, sources, missing fields, mode and outcome. No chain of thought, trained model or hosted inference service is used.

## Feature and route manifest

| Route                                   | Function                                                                |
| --------------------------------------- | ----------------------------------------------------------------------- |
| / and /judge                            | Launch and evidence navigation                                          |
| /demo-user and /demo-admin              | Guided order, deposit, adverse cases and admin review                   |
| /app and /app/analytics                 | Record-derived metrics, trend and insights                              |
| /app/inbox and /app/orders              | Question replies, buyer follow-ups, quote approval and order history    |
| /app/inventory and /app/policies        | Variant operations, movements, rule versions and preview                |
| /app/payments and /app/fulfillment      | Claims, refunds, packing, dispatch, failed delivery and return approval |
| /app/live and /app/marketing            | Simulated FIFO claims and editable grounded templates                   |
| /app/customers and /app/resellers       | Synthetic profiles, export, anonymization, assignment and commissions   |
| /app/support and /app/knowledge         | Linked cases, merchant notes and structured records                     |
| /app/settings and /admin                | Merchant preferences, roles, approvals and automation controls          |
| /audit, /data, /security, /architecture | Activity, schema, threat matrix and proposed managed design             |
| /presentation and /pitchdeck            | Interactive walkthrough and eight printable slides                      |
| /documentation and /prompt              | Guide and exact original prompt with copy and download                  |

## Boundaries

Synthetic records only. Tab storage is visitor-controlled, resettable and unsynchronized. A duplicated tab may start with a copy. No authentication, production isolation, tamper-resistant audit, background processing or real messages, payments, social streams, tracking, publishing or payouts. No bank or courier affiliation. Bangla localization is partial. The UI supports a single merchant, a single reseller, a single featured SKU per live session, and one variant per order. Live queue positions expire on actions. Scheduling is a demo label. Retention is a review interval with manual deletion. Closing the tab usually discards the session, subject to browser restoration.

A managed rollout would require verified membership, server authorization, tenant-scoped database constraints and row-level policies, transactional reservations, restricted append-only logs, signed provider webhooks, explicit consent and provider data-flow review. Model access would additionally require server-only secrets, input minimization, a validated output schema, bounded retries and enforced cost and abuse limits. These services are outside this sandbox.

See the [verification record](VERIFICATION.md) and [executable domain and browser checks](tests/). The original [Master Prompt](public/master-prompt.txt) preserves exact user-provided formatting, including backslashes. No private Codex thread is published.
