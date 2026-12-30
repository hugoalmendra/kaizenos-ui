# Draft — the clause that makes the DPA binding

**Not applied to `terms.html`. Deliberately.**

This is the change that turns `dpa.html` from a page into a contract, held
here rather than in `terms.html` for one reason: `terms.html` is live, it
is byte-identical to what kaizenos.ai serves, and the README's deploy step
is "copy all five files to the marketing site". If the clause sat in that
file, a routine deploy would publish a reference to
`https://kaizenos.ai/dpa/` while that URL still returns 404 — a live legal
document pointing at nothing.

So the live Terms stay true, and all four edits below land in one move on
the day the DPA is published.

Read this with `dpa.html`. Together they are the pair for counsel.

## Why a paragraph and not a new section

Section 8 already ends with:

> You confirm you have the right to give us everything you put into
> KaizenOS, including anything concerning other people.

The Terms already acknowledge third-party data, which is exactly what the
DPA governs. Attaching there is the natural home, and it avoids
renumbering sections 9–17 and every TOC entry below it — churn on a live
legal document with no benefit, and a real chance of an off-by-one.

Discoverability is handled instead by two things: the heading of section 8
changes so "data protection" appears in the contents, and the DPA is
linked from every footer. Someone looking for a DPA finds it at
`/dpa/`; the clause only has to make it bind.

Incorporation by reference does not require its own section number. It
requires language that identifies the document and says it forms part of
the agreement, which the paragraph below does.

---

## Edit 1 — section 8 heading and its contents entry

The heading, so data protection shows in the contents:

```html
<h2 id="content"><span class="n">8</span>Your content, your documents, and other people's data</h2>
```
<sub>currently: `<h2 id="content"><span class="n">8</span>Your content and your documents</h2>`</sub>

And the matching line in the `<div class="toc">` list:

```html
    <li><a href="#content">Your content, your documents, and other people's data</a></li>
```
<sub>currently: `<li><a href="#content">Your content and your documents</a></li>`</sub>

## Edit 2 — the clause itself

Append as the **last paragraph of section 8**, directly after
"…including anything concerning other people." and before
`<h2 id="ai">`:

```html
<p><strong>Personal data about other people.</strong> Most of what you give us is about you,
and the <a href="https://kaizenos.ai/privacy/">Privacy Policy</a> explains what we do with it.
Some of it is not: a cap table names shareholders, a team slide names employees, and you may
describe a co-founder or a customer out loud. Where the UK GDPR, the EU GDPR or a law like them
applies to you, you are the controller of that data and we process it on your instructions. Our
<a href="https://kaizenos.ai/dpa/">Data Processing Addendum</a> governs that. It applies
automatically, without a signature, and forms part of these terms.</p>
```

## Edit 3 — the dates

```html
<p class="meta">Last updated [DATE] · Effective [DATE]</p>
```
<sub>currently: `Last updated 30 September 2026 · Effective 30 September 2026`</sub>

Section 14 of the Privacy Policy and the Terms both promise to tell people
when something material changes. Adding a document to the agreement is
material. **[TO CONFIRM — counsel: whether existing customers need notice
before this takes effect, or whether publication is enough given it
narrows nothing and adds protections.]**

## Edit 4 — the footers, on all three pages

Each page currently links only to the other one. Add the third:

**`terms.html`**
```html
  <div class="foot">
    <a href="https://kaizenos.ai/privacy/">Privacy Policy</a>
    <span class="sep">·</span>
    <a href="https://kaizenos.ai/dpa/">Data Processing Addendum</a>
    <span class="sep">·</span>
    <span>Kaizen Business Mastery LLC</span>
    <a class="top" href="#top">Back to top</a>
  </div>
```

**`privacy.html`**
```html
  <div class="foot">
    <a href="https://kaizenos.ai/terms/">Terms and Conditions</a>
    <span class="sep">·</span>
    <a href="https://kaizenos.ai/dpa/">Data Processing Addendum</a>
    <span class="sep">·</span>
    <span>Kaizen Business Mastery LLC</span>
    <a class="top" href="#top">Back to top</a>
  </div>
```

**`dpa.html`** already carries both links in its footer. On publication it
also needs its `<meta name="robots" content="noindex, nofollow">` removed,
its badge changed from "Draft — not in force", and its `meta` line given a
real last-updated and effective date.

---

## The order these have to happen in

Nothing here ships until `https://kaizenos.ai/dpa/` serves the DPA. A
clause pointing at a 404 is worse than no clause: it tells a reader a
contract governs them and then fails to produce it.

1. Counsel reviews `dpa.html` and this file together — in particular
   section 2 of the DPA, the controller/processor split, which decides the
   document's shape and therefore whether this clause is worded right.
2. Clear the 17 `TO CONFIRM` markers in the DPA. **Annex II is the real
   gate**: it describes technical measures that must be true of
   production, and uploads are not built yet (KAIZ-223).
3. Build out `subprocessors.md`. It is the input to the DPA's Annex III,
   and it needs no lawyer, so it can run in parallel with step 1.
4. Publish `dpa.html` to `kaizenos.ai/dpa/` — `dpa.html` →
   `kaizenos/dpa/index.html`, with `style.css`, `kaizenOS.png` and
   `favicon.png` beside it, the same shape as `privacy/` and `terms/`.
   **Use the trailing slash**; without it the site redirects to plain
   `http`, which has no place in a legal link.
5. Apply edits 1 to 4 above to `terms.html` and `privacy.html`, and deploy
   all three together.

Steps 4 and 5 are one deploy. Do not split them.
