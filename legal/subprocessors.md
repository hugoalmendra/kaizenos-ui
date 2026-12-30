# Sub-processor register

**Internal. Not published.** The public list is section 6 of the Privacy
Policy; this is the evidence behind it.

Last built 30 December 2026. Nothing in the "Held" columns has been
verified — every row is marked `TO CONFIRM` and needs whoever holds the
provider account to check it and fill it in. **A register with guessed
dates is worse than no register**, so none are guessed here.

## Why this file exists

Section 8 of the Privacy Policy says, in published and binding words:

> …we rely on the European Commission's Standard Contractual Clauses and
> the UK International Data Transfer Addendum… and we impose the same
> terms on the providers we use. **You can ask us for a copy of the
> mechanism we rely on for any particular provider.**

That promise is live today. It means two things we must actually be able
to do: hold an Article 28 contract with every processor below, and
produce the transfer mechanism for any one of them on request. This file
is what makes the second possible in a minute rather than a week.

It is also the audit trail for the four load-bearing claims in
`README.md` — the "Claim it backs" column below ties each provider to the
sentence in the policy that depends on it.

## A note on roles — not everyone here is a processor

A privacy policy lists everyone who sees the data. Article 28 only governs
**processors** — those acting on our instructions. Two rows are different,
and conflating them produces a DPA request that the provider will reject
and a register that misrepresents the relationship:

- **Apple** is the merchant of record for in-app purchases. It decides its
  own purposes for the transaction data and is an **independent
  controller**, not our processor. There is no Art 28 contract to hold.
  Apple's own terms govern.
- **Stripe** is split. For card processing it acts largely as an
  independent controller under card-scheme and anti-money-laundering
  obligations it cannot take instructions on; for other data it is a
  processor. Its standard terms say which is which.

Record these as controllers rather than chasing a DPA that does not exist.

## Transfer mechanism — prefer SCCs, record DPF only as a second line

Several providers below are US entities certified under the **EU–US Data
Privacy Framework**, and will offer DPF as the transfer mechanism in
preference to the Standard Contractual Clauses.

Our policy names the SCCs and the UK Addendum. Keep it that way, and
where a provider offers both, record the SCCs as primary:

- The DPF survived its first challenge when the General Court dismissed
  *Latombe* on 3 September 2025, and it remains in force.
- It is under appeal to the Court of Justice, and the US Supreme Court's
  June 2026 ruling on the removal of FTC Commissioners has prompted calls
  for its review, so it may be tested again.
- An adequacy decision that falls takes every transfer resting on it that
  same day. SCCs do not have that failure mode.

This is not a prediction that the DPF will fall. It is that our published
sentence already commits us to the mechanism that does not depend on the
answer, and there is no reason to trade down.

Confirm the current position on the Commission's DPF page before relying
on any of this.

## The register

| # | Provider | What it processes | Role | Art 28 contract | Transfer mechanism | Claim it backs |
|---|---|---|---|---|---|---|
| 1 | **Clerk** | Account identity, email, sign-in metadata | Processor | `TO CONFIRM` | `TO CONFIRM` — SCCs preferred | — |
| 2 | **Amazon Web Services** | Everything stored: account, profile, transcripts, generated outputs, **and the documents founders upload** | Processor | `TO CONFIRM` — AWS incorporates its GDPR DPA into the Service Terms, so this may already be in force without a separate signature. Record the version and date. | `TO CONFIRM` — SCCs are in the AWS DPA | Section 6 names AWS as storing uploaded documents (added 30 Dec 2026) |
| 3 | **ElevenLabs** | Live speech audio; transcripts | Processor | `TO CONFIRM` | `TO CONFIRM` — SCCs preferred | **"Voice audio is not retained at all."** README records zero retention as confirmed on the account — attach that evidence here. Also the transcript copy named in section 3. |
| 4 | **Anthropic (Claude)** | Transcripts, venture profile, **uploaded document text**, generated output | Processor | `TO CONFIRM` | `TO CONFIRM` — SCCs preferred | **"We do not use… to train AI models."** Policy states Anthropic does not train on commercial API traffic. Record which account/tier. |
| 5 | **Google (Gemini)** | Same as above | Processor | `TO CONFIRM` — Cloud Data Processing Addendum is normally auto-incorporated | `TO CONFIRM` — SCCs are in the CDPA | **Paid tier only.** The no-training claim is true of the paid API and *not* the free one. Record the billing account behind the key and re-check it whenever the key rotates. |
| 6 | **Stripe** | Card payments on the web; last four digits and expiry | **Mixed** — processor for some activity, independent controller for card-scheme and AML obligations | `TO CONFIRM` — only for the processor portion | `TO CONFIRM` | Section 7 |
| 7 | **Apple** | Purchases made inside the iOS app | **Independent controller** — no Art 28 contract to hold | Not applicable | Governed by Apple's own terms | Section 7 |
| 8 | **Resend** | Email addresses; service and marketing email content | Processor | `TO CONFIRM` | `TO CONFIRM` — SCCs preferred | — |
| 9 | **PostHog** | Diagnostics, product analytics, device identifiers | Processor | `TO CONFIRM` | `TO CONFIRM`. PostHog offers EU hosting — if we are on it, record that, as it removes the transfer question for this row entirely. | **"Analytics run only after the reader has agreed to them."** Not true until KAIZ-204 ships the consent gate. |

### Columns to add as each row is executed

`DPA version / date` · `Where the executed copy lives` · `Confirmed by` ·
`Date confirmed` · `Next review`

Keep the executed copies somewhere that survives a laptop. A register
pointing at a file nobody can find is the same as no register.

## What is outstanding, in order

1. **Rows 1–5, 8, 9** — confirm or execute the Art 28 contract and record
   the transfer mechanism. Mostly clicking and filing; no lawyer needed.
   This is the half already promised publicly, so it is not optional.
2. **Row 5** — confirm the Gemini key sits on the **paid** billing
   account. This one sentence in the policy is only as true as that
   setting, and it is the cheapest of all of these to get wrong.
3. **Row 4** — confirm no-training and any zero-retention option on the
   Anthropic account, now that uploaded documents flow through it.
4. **Row 3** — attach the evidence for zero retention rather than
   recording it as remembered.
5. **Row 9** — PostHog's claim stays false until KAIZ-204 lands. Track it
   there, not here.
6. **Rows 6 and 7** — record as controllers. Do not chase a DPA.

## When this file changes

Adding a provider, changing what one processes, or changing a tier or
retention setting all change the public policy too. Section 6 of the
policy and this register are the same fact written twice; if they ever
disagree, the policy is the one a reader relies on and the one that is
binding, so fix it first.

Uploaded documents (KAIZ-223) raised the stakes on rows 2, 4 and 5: those
three now carry founder-confidential files and third-party personal data,
not just conversation text. See `dpa.html` for the role question that
creates.
