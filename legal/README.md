# Legal pages — Privacy Policy and Terms

Two self-contained pages for the App Store submission and the web app.
No build step and no dependencies — five files: `privacy.html`,
`terms.html`, `style.css`, `kaizenOS.png` and `favicon.png`.

Two more files live here and **are not published**:

| File | What it is | Status |
| --- | --- | --- |
| `subprocessors.md` | The evidence behind section 6 of the policy: who processes what, under which contract, with which transfer mechanism. | Internal. Never published. Every row is `TO CONFIRM`. |
| `dpa.html` | Draft Data Processing Addendum, for when a founder uploads documents containing other people's personal data. | **Draft. Do not deploy.** Needs counsel. |
| `terms-dpa-clause.md` | The edits to `terms.html` and `privacy.html` that make the DPA binding, held outside those files on purpose. | **Draft.** Ships in the same deploy as `dpa.html`, never before. |

`terms-dpa-clause.md` is held apart rather than applied because
`terms.html` is live and byte-identical to what kaizenos.ai serves. A
clause in it would point at `https://kaizenos.ai/dpa/` before that URL
exists, and the deploy step here is "copy all five files" — so a routine
deploy would publish a legal document referring to a 404. Read it with
`dpa.html`; the two are one review.

### The DPA goes out without a lawyer too — decided 30 December 2026

Hugo decided not to take `dpa.html` to counsel, and to follow standard
market terms instead. Same call as for `privacy.html` and `terms.html`,
and the risk is worth naming precisely rather than left implied.

The four clauses that had been left open now carry ordinary SaaS defaults
— 30 days to change a sub-processor, SCC Module Two outward and Module
Three onward under Irish law, breach notice within 72 hours, audit once a
year at the customer's cost. These are defensible because they are what
the market does, not because anyone checked them against our facts. That
is a weaker thing, and it is the right trade for clauses this
standardised: the SCCs are fixed text the Commission publishes and nobody
may alter, and the body of a DPA is boilerplate.

**Section 2 is the part that is ours.** The controller/processor split is
the one judgement a template cannot make, and it is written the way
products that accept user uploads normally write it: controller for the
founder's own data, processor for the personal data about third parties
they upload. If a dispute ever turns on this document, it turns there.

What is left is not legal work. The remaining `TO CONFIRM` markers are
all in Annex II and Annex III and are facts about the build. **Annex II
must describe production, not the prototype** — an annex that overstates
what the system does is the one part of this document that reads as a
false statement, which is the same risk the "Specificity is the risk"
note above describes. Uploads are not built yet, so the DPA waits on
KAIZ-223, not on a lawyer.

Until then it keeps `noindex` and the "Draft — not in force" badge, so a
stray deploy is visible rather than silent. The real protection is still
not copying it.

### Why this cannot be a US-only document

The thought came up of limiting all this to US law. It is not available,
for a reason already written down in KAIZ-204:

> GDPR reaches us even though Kaizen Business Mastery LLC is a US company:
> it applies to offering services to people in the EU and the UK, wherever
> we are established.

US law has no general equivalent requiring a DPA at all — the CCPA and
the other state laws require service-provider contract terms, but only
above revenue and volume thresholds we are nowhere near. So a US-only
posture would mean no DPA was needed. The only reason this document
exists is Article 28 of the GDPR, and the GDPR applies by reason of who
our users are, not where the LLC is registered.

Two further things make the question moot. The published Privacy Policy
already asserts GDPR rights, SCCs and the UK Addendum, so the commitment
is live and withdrawing it would be a far larger decision than this one.
And the only way to genuinely be US-only would be to refuse EU and UK
founders at the door.

They wear the same chrome as the rest of KaizenOS: the void background,
the three star-field layers, the nebula, the fixed wordmark, and the
gold-hairline panel with the glow across its top edge. The values are
lifted from `css/landing/00-base.css`, `01-star-field.css` and
`03-stage-panel.css` rather than approximated, so a reader arrives from
the app and does not feel they have left it. The CSS is duplicated on
purpose: the folder has to survive being copied onto kaizenos.ai whole.

**These are drafts.** They are written around what KaizenOS actually
does, but they are binding documents and a qualified lawyer in the
entity's jurisdiction should review them before submission.

## Live at

- https://kaizenos.ai/privacy/
- https://kaizenos.ai/terms/

**Use the trailing slash.** Without it the site redirects `https://…/terms`
to `http://…/terms/` — a redirect that drops to plain http, which is not
what should sit in an App Store listing or an in-app link. Worth fixing on
the host; until then, link the canonical form.

The cross-links between the two documents are absolute for the same
reason: served from `/privacy/`, a relative `terms.html` resolves to
`/privacy/terms.html` and 404s. It did, on the live site.

## Where they belong

Publish at **kaizenos.ai/privacy** and **kaizenos.ai/terms**, not on the
dev subdomain:

- The URLs go in the App Store listing and stay there. `dev.` reads as a
  development environment to a reviewer, and any URL that later gets
  retired, gated behind auth or password-protected breaks the listing.
- They must be reachable by anyone, with no sign-in. Product subdomains
  tend to end up behind a login; marketing sites do not.
- Apple checks that the Privacy Policy URL resolves and is a real policy.

Copy all five files into the marketing site and route `/privacy` and
`/terms` to them.

Do not give any of them a leading underscore. GitHub Pages runs Jekyll,
which silently drops files and folders that start with one: the pages
serve, the stylesheet 404s, and they render as unstyled text. The repo
root carries a `.nojekyll` file for the same reason. If that site's routing serves extensionless paths,
update the cross-links in the footers (`terms.html` → `/terms`).

## State: published, not lawyer-reviewed

Both documents are complete and dated 30 September 2026. Nothing is left
blank.

They have **not** been reviewed by a lawyer. That was a deliberate,
informed decision, and the risk it leaves is worth naming precisely,
because it is not the one people assume:

- **Length is not the risk.** A shorter policy would have passed App Store
  review just as easily — Apple checks that the URL resolves and is a
  plausible policy, not whether it is accurate. Detail does not create
  liability.
- **Specificity is the risk, and also the protection.** These documents
  make checkable promises. Kept, they are the strongest defence there is.
  Broken, a specific promise is worse than a vague one, because it is a
  specific false statement.

So the thing to guard is not the wording. It is the three claims in
"Claims that must stay true" below, and the one dependency under "The
speech row".

## To deploy

1. Copy all five files to the marketing site and route `/privacy` and
   `/terms` to them.
2. Put those two URLs in App Store Connect, and in the app beside the
   subscription price and renewal wording.
3. Answer the App Store App Privacy questionnaire from the table in
   section 6, not from memory. If the two disagree, that is a rejection
   reason and, worse, a contradiction on the record.

## The company is in the US — what follows from that

There is no US equivalent of a European data protection authority, so the
policy names no single regulator over us. It routes complaints three ways
instead: to us first, then to the FTC or a state attorney general in the
US, or to the reader's own authority in the UK or EEA.

Governing law is Arizona and the Maricopa County courts, confirmed as the
place the business actually is rather than inferred from a mailing
address.

One question is still for the lawyer, and it is not a placeholder anyone
can fill from the file:

- **An EU representative.** If founders in the EEA or the UK use
  KaizenOS, GDPR reaches a US company anyway, and Article 27 generally
  requires a named representative in the EEA — with a UK one as well for
  UK users. Nothing has been written into the policy claiming one exists,
  because none has been appointed. If the answer is that EU users are in
  scope, that appointment and a line naming them both belong here.

US companies commonly add an arbitration clause and a class-action
waiver to their terms. Deliberately not written in: it is a real choice
with real consequences for consumers, and it is the lawyer's call, not a
drafting default.

## The voice provider is ElevenLabs, and it only transcribes and speaks

**Changed 18 November 2026, when the voice side moved from Hume to
ElevenLabs.** Keep the history in mind when reading older drafts of this
file: what follows describes the current build.

ElevenLabs runs the whole voice side: it converts speech to text and
generates Kaiso's voice. Two things, not three. Section 3 of the policy
says both.

The removal is the substantive part of this change, not the rename:

- **Nothing measures vocal expression any more.** Hume read tone, pace
  and emphasis; ElevenLabs does not, and nothing else in the build has
  taken that over. The policy no longer discloses an emotion read because
  there is no longer an emotion read, and section 3 now says so as a
  negative — *we do not measure vocal expression, emotion or mood* — which
  is worth stating outright rather than leaving as an absence a reader has
  to notice.
- **The EU AI Act disclosure obligation falls away with it.** The old
  note here said the app had to tell people at the microphone prompt that
  they were exposed to an emotion recognition system. It is not one any
  more, so that requirement no longer applies. If expression reading ever
  comes back, the obligation comes back with it and this file changes
  before the build ships.
- **The consent basis narrowed.** Microphone consent used to cover
  hearing *and* reading expression. It now covers hearing only, and the
  legal-basis table says exactly that.
- **ElevenLabs audio retention is confirmed: none.** Zero retention is
  enabled on the account, so the strongest sentence in the document
  survives the swap intact — there is no recording of anyone's voice to
  hand over, to leak, or to be asked for.
- **ElevenLabs holds a copy of the transcript, and the policy says so.**
  Corrected 18 November 2026, same day. The first draft of this change
  said we were the only ones holding it, reasoning that zero retention
  would cover the transcription output as well as the audio. It does not:
  zero retention is about the recording, and the text made from it is
  retained. Confirmed by Hugo.

  This is the one thing the swap did **not** simplify. The cross-provider
  deletion call that was owed for Hume is still owed — it moved to
  ElevenLabs, it did not go away. Section 3 now states that the transcript
  exists in two places, and section 9 states that deleting it here means
  deleting their copy too.

  **That makes it an engineering obligation, not just wording.** Account
  deletion and single-transcript deletion both have to reach ElevenLabs —
  an API call, or a documented process under the DPA — and until that path
  exists and is tested, section 9 promises something the build does not
  do. Two things still to pin down: how long ElevenLabs keeps the
  transcript on its own clock, and whether their terms let us delete on
  request or only wait out a retention window. If it is only a window, the
  90-day sentence in section 9 has to be checked against it.

## Claims that must stay true

The policy states plainly that **voice audio is not stored** — streamed,
transcribed, discarded — and that **nothing you give us trains a model**:
not transcripts, not the documents you upload, not the ones Kaiso
generates. Both are commitments, not descriptions. If the
build ever retains audio or sends content to a provider that trains on
it, the policy has to change first.

The voice claim is the strongest one here and it is verified on both
sides. ElevenLabs runs under zero retention, confirmed on the account;
and audio storage is switched off in our own build too, so there is no
copy on either side of the wire. Read it narrowly: it is a claim about the
recording only. The transcript is retained on both sides, which is a
different matter and is covered above. The policy said this before the build
did — it is now describing rather than promising, which is the right way
round. If that ever changes — a different provider, a changed setting, a
debugging flag that keeps a buffer — this file changes first, before the
build ships. The move from Hume to ElevenLabs is exactly that case, and
it is why this file and the policy changed on 18 November 2026.

A fourth arrives with Gemini. The policy now says **we use Google's paid
Gemini API, where prompts and responses are not used to improve its
models.** That is true of the paid tier and **not** of the free one, where
Google may use the content. So the sentence is only as true as the billing
account behind the key. Check which tier the key belongs to before this
goes any further, and keep it paid.

A third claim arrives with PostHog: the policy says analytics cookies are
set **only where the reader has agreed to them**. That is the right
default, and it is now a commitment — for UK and EEA visitors the web app
needs a consent gate that actually holds PostHog back until they say yes,
and the mobile SDK needs the equivalent before it starts identifying a
device. Loading it on page one for everyone would contradict the policy.

It also names Apple In-App Purchase as the payment path inside the iOS
app and Stripe on the web, which matches the mobile design: E4 is the
platform subscription sheet, E8 covers a founder who pays by card on the
web and should not be charged twice.

Two more arrive with uploaded documents (KAIZ-223), added on 30 December
2026. The policy now promises that **deleting an uploaded document deletes
the facts Kaiso read from it**, and that **every fact read from a document
is shown with the file and the passage it came from, and the founder can
hand the question back**.

Both were written before the build, which is the right way round, and
neither is decoration. A fact extracted wrongly does not sit there being
wrong — it silences the question that would have caught it, and then
travels into the executive summary and the pitch deck wearing a citation
to the founder's own file. The source and the way back are the only thing
standing between a paraphrase and an investor reading it as a quote. The
known case is the Team text on dev, where a detail changed between the
file and the extracted fact. Until a document's stored passage is verbatim
and the UI shows it, these two sentences are promises the build does not
keep, and uploads cannot ship to production.

AWS already covers storage, so putting uploaded files in S3 needs no new
sub-processor row — the entry now names the documents explicitly. What it
does need is encryption at rest, a bucket that is not public, deletion
that really deletes inside the 90-day commitment, and no document content
in logs.
