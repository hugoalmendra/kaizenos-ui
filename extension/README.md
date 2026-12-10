# KaizenOS — Fill my YC application

A Chrome extension that types the answers a founder drafted in KaizenOS into
Y Combinator's application form. The founder signs in to YC themselves, reads
every field, and presses Submit themselves.

## The three rules

1. **It never submits.** There is no code here that clicks a submit control.
   YC does not allow editing after submission, so the founder's read-through is
   the only one there will ever be.
2. **It never touches credentials.** `input[type=password]` is refused in
   `fill.js`, and any field KaizenOS marks `sensitive` (today: the product
   reviewer login) is skipped and reported as skipped.
3. **It never overwrites.** A box with something already in it is left exactly
   as found and reported as "already answered".

There is **no network code in this extension at all**. It holds one payload in
`chrome.storage.session` — which dies with the browser, so nothing is left on
a shared laptop — and moves it between two tabs. That is the whole program.

## Installing it (unpacked, while it is not on the Web Store)

1. Open `chrome://extensions`
2. Turn on **Developer mode** (top right)
3. **Load unpacked** → choose this `extension/` folder
4. Pin it to the toolbar so the popup is reachable

## Using it

1. In KaizenOS, open the **YC Application Pack** panel. If the extension is
   installed, a card appears at the top of it.
2. Press **Send my answers to the extension**.
3. Press **Open YC application**, sign in to YC yourself.
4. Click the extension's toolbar icon → **Show me what it would fill** (a dry
   run that highlights and reports but types nothing), then **Fill the form**.
5. Read every field. Gold outline = filled confidently. Orange dashed outline =
   low-confidence match, read it first. The popup lists anything it could not
   place so you can copy those by hand from KaizenOS.
6. You press Submit.

## How matching works

On question text, not CSS selectors. For each fillable control the extension
derives the question from `<label for>`, a wrapping `<label>`, `aria-label`,
`aria-labelledby`, nearby text, placeholder, and `name` — then scores that
against the field labels in `js/mentor/26-yc-form-schema.js` by token
containment. Strong ≥ 0.75, weak ≥ 0.5, below that it reports no match.

Selectors would be faster and would break the first time YC moves a `div`.
Question text is the stable part of a form and it is what the founder sees.

## Testing the matcher without a YC account

`test-form.html` is a stand-in with the same *shape* as the real thing:
questions worded close to but not identical to our schema labels, a password
field, a `product_login` field, two decoys, and one box already answered. Serve
the repo and open `/extension/test-form.html`.

It exists because the real form is behind a login and only exists while a round
is open, so this is the only way to regression-test matching on a normal day.
When YC changes their wording, change it here too.

Last run against it: **8 filled, 0 false positives**, password untouched,
`product_login` skipped as sensitive, the already-answered box left alone,
both decoys empty, no submit. Fields whose wording differs substantially
(ours "Are people using your product?" vs theirs "How many active users or
customers do you have?") score 0 and are reported as no-match rather than
guessed at — the conservative failure, which is the right one when there is no
editing after submit.

## Before this goes to the Chrome Web Store

- **Drop the localhost content-script matches** in `manifest.json`. They exist
  so the extension talks to a dev server; a published build should match only
  the production KaizenOS origin.
- Pin the production origin once it is settled (today it matches the GitHub
  Pages prototype).
- Store review rejects unused permissions. This asks for `storage` and host
  access to `apply.ycombinator.com` only — keep it that way.
- Settle the Terms of Use question with YC first. YC's terms prohibit "data
  mining, robots, scraping or similar data gathering or extraction methods" —
  which reads as being about extraction, not about filling a form the founder
  is signed in to — and separately prohibit modifying the Site without
  authorisation. Neither clearly covers fill-only assistance and neither
  clearly permits it. Ask YC rather than parsing clauses.

## Files

| File | What it does |
|---|---|
| `manifest.json` | MV3. Host access to `apply.ycombinator.com` only. |
| `background.js` | Holds one payload in session storage. No network. |
| `bridge.js` | Runs on KaizenOS. Announces the extension, relays the payload. |
| `fill.js` | Runs on YC. Matches questions, fills, marks, reports. |
| `popup.*` | Dry run, fill, and the per-field report. |
