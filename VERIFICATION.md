# BanikAI verification record

19 December 2026 • Asia/Dhaka • Node 24.22.0 • npm 11.19.1 • Next.js 16.5.3

## Local release checks

| Check | Result | Evidence |
| --- | --- | --- |
| npm install | Passed | [Lockfile](package-lock.json) committed. npm ci --dry-run also accepted the dependency graph. |
| npm run typecheck | Passed | Strict TypeScript. Additional unused-local and unused-parameter checks passed. |
| npm test | 33 passed | [Commerce](tests/commerce.test.ts), [validation](tests/validation.test.ts), [reviews](tests/reviews.test.ts), [extensions](tests/extensions.test.ts), [inquiries](tests/inquiries.test.ts) |
| npm run build | Passed | Next.js static export with [28 named routes](lib/routes.ts) plus generated error pages |
| npm run browser | 18 passed | Headless Google Chrome against the local export. [Routes and journeys](tests/browser.spec.ts), [seller controls](tests/seller.spec.ts), [evidence tools](tests/evidence.spec.ts), [mobile replies and memory](tests/inquiries.spec.ts) |
| npm audit --omit=dev | 0 reported vulnerabilities | Registry result at the time of the check. No penetration test or independent security review. |

## Acceptance evidence

- **Golden order** — Bangla, English and Banglish inputs reached a ৳2,580 quote for two B07-M dresses, including ৳80 delivery. Approval moved hand/held/available from 8/0/8 to 8/2/6. An unverified claim left ৳2,580 due. Verification cleared the balance. Dispatch changed stock to 6/0/6. Delivery left cash unchanged.
- **Deposit challenge** — MTO v1 rejected COD. Outside-Dhaka delivery added ৳120 to the ৳1,600 kurta. Dispatch failed before verification. The approved deposit allowed dispatch and left ৳1,600 outstanding after delivery.
- **Customer inquiries** — Verified multilingual catalog questions, policy-backed delivery replies, ambiguity, stale stock and policy checks, and payment claim routing. At 375 px in Bangla mode, approved a reply in Admin and converted the buyer’s next message into a ৳2,580 order. Tested cancel and confirm on individual conversation cleanup, then reloaded and compared the order records.
- **Safety** — Reject ambiguous sizes, overselling, disabled tenders, injection attempts, stale approvals, invalid transitions, duplicate events, reference reuse, wrong currency or method and excessive amounts. Check refunds, commission reversal, cancellation release and inspection-gated restock.
- **Seller and admin** — Approved a seeded order in admin, observed inventory in the seller tab, paused proposals, validated a manual draft and cancelled it. Created, searched, updated and archived a variant. Edited a fee, rejected a stale quote and repriced it. Created an order in Bangla, verified a partial payment and approved a refund.
- **Compact extensions** — Exercised live FIFO, deduplication, expiry and claim conversion, draft generation, simulated publication, campaign guardrails, profile consent, export and anonymization, demo payout, support cases, insights and knowledge edits.
- **Presentation and persistence** — Checked all routes at 1400 and 390 CSS pixels and a Bangla navigation flow at 360. Tested refresh, another browser tab, reset, back/forward, 404, corrupt-state recovery, slide controls, print media visibility and exact prompt download.

## Issues fixed during verification

A serialized quote initially failed revalidation when its object fields changed order. Approval now compares the economic fields and version identities directly. A zero quantity now produces clarification. The public prompt assertion waits for the file load before comparing the full text. Mobile drawer and recovery checks target their own UI elements instead of matching multiple links or the framework announcer.

## Public checks

The [production release](https://banikai.vercel.app) of [application commit a052e8a](https://github.com/JESAN-HR/banikai/commit/a052e8a38b064aadda4cb8236ad80b84a3762521) passed all 18 browser tests in 38.1 seconds with fresh Chrome contexts. The same tests ran in 32.3 seconds against the local production build. A separate credential-free HTTP check returned 200 and byte-identical HTML for all 28 named routes against the local export. The public prompt matched the preserved original file byte for byte. The previous release passed 16 browser tests before the addition of mobile question handling and conversation cleanup checks.

The public GitHub repository page and raw files were accessible without login. A separate GitHub API metadata request was rate-limited. A credential-free Git remote read verified the public branch. The production alias is the link for judges. Per-deployment inspection links can require a Vercel account.

Reproduce the live checks from PowerShell with Chrome installed.

```powershell
$env:BASE_URL = "https://banikai.vercel.app"
npm.cmd run browser
git -c credential.helper= ls-remote https://github.com/JESAN-HR/banikai.git refs/heads/main
```

## Scope

The checks use synthetic data. They do not exercise a paid model, production authentication, multi-device synchronization, actual funds, third-party social accounts or real logistics. Responsive checks use Chrome viewport sizes. Physical phones, Safari, Firefox, screen readers, printed paper, live API behavior, regulatory compliance and hosting residency were not verified. The [prompt](public/master-prompt.txt), source and commit history are available as build evidence. No private chat has been made public.
