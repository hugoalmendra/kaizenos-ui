// ─── The filler, on YC's side ────────────────────────────────
// Reads the answers the founder drafted in KaizenOS and types them into
// the matching boxes on YC's form. Three rules it does not bend:
//
//   1. It never submits. There is no code in this file that clicks a
//      submit control, and the matcher refuses buttons outright. YC does
//      not allow editing after submission, so the founder's read-through
//      is the only read-through there will ever be — taking that away
//      would be the one unforgivable bug.
//   2. It never touches a password field, and it never fills anything
//      KaizenOS marked sensitive. Credentials are typed by hand.
//   3. It never overwrites. A box with something already in it is the
//      founder's work and is left exactly as found.
//
// Matching is on question text, not on CSS selectors. Selectors would be
// faster and would break the first time YC moves a div; the questions
// themselves are the stable part of a form, and they are what the
// founder sees.
'use strict';

/* ── Text normalising ───────────────────────────────────────── */

const STOP = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'to', 'in', 'on', 'at', 'for', 'with',
  'is', 'are', 'was', 'were', 'be', 'been', 'do', 'does', 'did', 'if', 'it',
  'this', 'that', 'these', 'those', 'please', 'you', 'your', 'yours', 'we',
  'our', 'us', 'any', 'all', 'as', 'by', 'from', 'about', 'what', 'which',
  'optional', 'required', 'characters', 'max', 'maximum', 'limit',
]);

function norm(s) {
  return String(s == null ? '' : s)
    .replace(/\s+/g, ' ')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .trim()
    .toLowerCase();
}

function tokens(s) {
  const out = [];
  norm(s).replace(/[^a-z0-9' ]+/g, ' ').split(' ').forEach((w) => {
    const t = w.replace(/'s$/, '').trim();
    if (t.length > 1 && !STOP.has(t)) out.push(t);
  });
  return out;
}

// How much of the shorter question is present in the longer one. A
// containment score rather than Jaccard: YC's wording often carries a
// clause ours does not, or the other way round, and a length difference
// should not be read as a disagreement about the subject.
function score(a, b) {
  const A = new Set(tokens(a));
  const B = new Set(tokens(b));
  if (!A.size || !B.size) return 0;
  let hit = 0;
  A.forEach((t) => { if (B.has(t)) hit += 1; });
  const base = hit / Math.min(A.size, B.size);
  // Exact wording is worth more than the token overlap can express.
  if (norm(a) === norm(b)) return 1;
  // A single shared word between two long questions is a coincidence,
  // so two hits are required — but only when there are two to be had.
  // Demanding them unconditionally scored "Name", "Email" and "Gender"
  // at zero against every box on the page, because a one-word label
  // cannot agree twice. That is most of a founder profile.
  if (hit < 2 && Math.min(A.size, B.size) > 1) return 0;
  return Math.min(1, base);
}

// What the control calls itself. A one-word label matches too many
// questions on wording alone — "Name" fits "Full name" and "Company
// name" equally — so the tie is broken by whether the box's own name,
// id, autocomplete or type says the same word. A box called "name" is
// the name box; one called "company_name" is not.
function corroborate(label, el) {
  const mine = norm(label);
  if (!mine) return 0;
  const keys = [el.name, el.id, el.getAttribute('autocomplete'), el.type]
    .filter(Boolean)
    .map((x) => norm(String(x).replace(/[_\-[\]]+/g, ' ')));
  return keys.some((k) => k === mine) ? 0.3 : 0;
}

const STRONG = 0.75;
const WEAK = 0.5;

// The box YC's own form calls by this name. Wording drifts between
// seasons and our copy of it drifts faster; a form's field names do
// not, because YC's backend reads them. So when the schema knows the
// name, that is the answer and no scoring is needed. Text matching
// stays as the fallback for everything the schema has not been told.
function anchored(f, pool) {
  if (!f.yc || typeof f.yc !== 'string') return null;
  let el = null;
  try {
    el = (f.yc[0] === '[' || f.yc[0] === '#')
      ? document.querySelector(f.yc)
      : document.querySelector('[name="' + CSS.escape(f.yc) + '"]');
  } catch (e) { return null; }
  return el && pool.indexOf(el) >= 0 ? el : null;
}

/* ── Finding the boxes ──────────────────────────────────────── */

function visible(el) {
  if (!el || !el.isConnected) return false;
  const st = getComputedStyle(el);
  if (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') return false;
  const r = el.getBoundingClientRect();
  return r.width > 1 && r.height > 1;
}

function fillable(el) {
  if (el.disabled || el.readOnly) return false;
  const tag = el.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return visible(el);
  if (tag !== 'INPUT') return false;
  const t = (el.type || 'text').toLowerCase();
  // Password is refused here and nowhere else is it reconsidered.
  if (t === 'password') return false;
  if (['hidden', 'submit', 'button', 'image', 'reset', 'file'].indexOf(t) >= 0) return false;
  return visible(el);
}

// The question a box belongs to. Tried in order of how explicit the
// page is being, so an aria-label beats a guess at nearby text.
function questionFor(el) {
  const bits = [];
  if (el.id) {
    const lab = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
    if (lab) bits.push(lab.innerText);
  }
  const wrap = el.closest('label');
  if (wrap) bits.push(wrap.innerText);
  const al = el.getAttribute('aria-label');
  if (al) bits.push(al);
  const lb = el.getAttribute('aria-labelledby');
  if (lb) {
    lb.split(/\s+/).forEach((id) => {
      const n = document.getElementById(id);
      if (n) bits.push(n.innerText);
    });
  }
  if (!bits.length) {
    // Nothing declared. Walk up until an ancestor holds appreciably
    // more text than the control itself, and use that block.
    //
    // File inputs need a longer leash and a higher bar. An uploader
    // wraps its input in a dropzone whose own text is something like
    // "Drop here or browse" — true, generic, and not the question.
    // YC's is exactly that, and stopping there is why the founder
    // video matched nothing: the real question sits two boxes further
    // up. So for a file input, keep climbing until the text is long
    // enough to be a question.
    const file = (el.type || '') === 'file';
    const floorLen = file ? 40 : 12;
    const levels = file ? 8 : 5;
    let node = el.parentElement;
    for (let i = 0; node && i < levels; i += 1, node = node.parentElement) {
      const t = (node.innerText || '').trim();
      if (t.length > floorLen && t.length < 600) { bits.push(t); break; }
    }
  }
  if (el.placeholder) bits.push(el.placeholder);
  if (el.name) bits.push(String(el.name).replace(/[_\-[\]]+/g, ' '));
  return bits.join(' \n ').slice(0, 600);
}

function isEmpty(el) {
  if (el.tagName === 'SELECT') return !el.value;
  return !String(el.value || '').trim();
}

/* ── Writing ────────────────────────────────────────────────── */

// React and friends track the value on the node and ignore a plain
// assignment, so the write goes through the prototype's own setter and
// the events a human typist would have produced are dispatched after.
function setValue(el, value) {
  const proto = el.tagName === 'TEXTAREA'
    ? HTMLTextAreaElement.prototype
    : (el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype);
  const desc = Object.getOwnPropertyDescriptor(proto, 'value');
  if (desc && desc.set) desc.set.call(el, value);
  else el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function setSelect(el, value) {
  const want = norm(value);
  const opts = Array.from(el.options || []);
  let pick = opts.find((o) => norm(o.textContent) === want || norm(o.value) === want);
  if (!pick) pick = opts.find((o) => norm(o.textContent).indexOf(want) >= 0 && want.length > 1);
  if (!pick) return false;
  setValue(el, pick.value);
  return true;
}

/* ── Marking what was touched ───────────────────────────────── */

const STYLE_ID = 'kaiso-yc-marks';
function ensureStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = [
    '.kaiso-yc-did{outline:2px solid #c8a84e!important;outline-offset:1px!important;',
    'background-image:linear-gradient(90deg,rgba(200,168,78,.10),rgba(200,168,78,0))!important}',
    '.kaiso-yc-weak{outline:2px dashed #e0893a!important;outline-offset:1px!important}',
    // Anchored to the box's right edge, not its left: questions are
    // left-aligned, and a badge sitting on the question hides the one
    // sentence the founder is here to re-read.
    '.kaiso-yc-flag{position:absolute;z-index:2147483000;font:600 10px/1.4 ui-sans-serif,system-ui,sans-serif;',
    'letter-spacing:.06em;text-transform:uppercase;color:#1b1403;background:#c8a84e;',
    'padding:2px 6px;border-radius:3px;pointer-events:none;transform:translate(-100%,-100%)}',
    '.kaiso-yc-flag.weak{background:#e0893a;color:#fff}',
  ].join('');
  document.documentElement.appendChild(s);
}

function flag(el, text, weak) {
  ensureStyle();
  const r = el.getBoundingClientRect();
  const f = document.createElement('div');
  f.className = 'kaiso-yc-flag' + (weak ? ' weak' : '');
  f.textContent = text;
  f.style.left = (r.right + window.scrollX) + 'px';
  f.style.top = (r.top + window.scrollY - 3) + 'px';
  document.body.appendChild(f);
}

function clearMarks() {
  document.querySelectorAll('.kaiso-yc-flag').forEach((n) => n.remove());
  document.querySelectorAll('.kaiso-yc-did,.kaiso-yc-weak').forEach((n) => {
    n.classList.remove('kaiso-yc-did', 'kaiso-yc-weak');
  });
}

/* ── The recording ──────────────────────────────────────────── */

// A file input is the one control that is usually invisible on
// purpose: uploaders hide the real input behind a styled dropzone and
// drive it from a label. So this deliberately does not ask whether it
// can be seen — the test that matters is whether it accepts a file.
function uploadable(el) {
  return el.tagName === 'INPUT'
    && (el.type || '').toLowerCase() === 'file'
    && el.isConnected
    && !el.disabled;
}

// Something the founder can actually look at, to hang the badge on.
// The input itself is often a 0×0 box in a corner, and a badge there
// points at nothing.
function anchorFor(el) {
  let n = el;
  for (let i = 0; n && i < 6; i += 1, n = n.parentElement) if (visible(n)) return n;
  return el;
}

const CHUNK = 2 * 1024 * 1024;        // raw bytes per round trip
const YC_MAX = 100 * 1024 * 1024;     // YC's own stated cap

function ask(msg) {
  return new Promise((res) => {
    chrome.runtime.sendMessage(msg, (r) => { void chrome.runtime.lastError; res(r || null); });
  });
}

function b64bytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

// Pulled a slice at a time from the KaizenOS tab, which still holds the
// only copy. Extension messages are JSON, so the bytes come across
// base64'd; one forty-megabyte string would be a dropped message with
// no explanation, and twenty two-megabyte ones are merely slow.
async function pull(record, size) {
  const parts = [];
  let type = '';
  for (let start = 0; start < size; start += CHUNK) {
    const end = Math.min(size, start + CHUNK);
    /* eslint-disable no-await-in-loop */
    const r = await ask({ type: 'KAISO_YC_VIDEO_SLICE', record, start, end });
    /* eslint-enable no-await-in-loop */
    if (!r || !r.ok) throw new Error((r && r.why) || 'slice-failed');
    type = r.type || type;
    parts.push(b64bytes(r.b64));
  }
  return new Blob(parts, { type: type || 'video/webm' });
}

function attach(input, file) {
  const dt = new DataTransfer();
  dt.items.add(file);
  try { input.files = dt.files; } catch (e) { /* fall through to the drop */ }
  if (input.files && input.files.length) {
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  // Nothing stuck, so the page is probably a dropzone that only listens
  // for a drag. Safe to try precisely because nothing stuck: there is
  // no file on the input to duplicate.
  const zone = anchorFor(input);
  const dt2 = new DataTransfer();
  dt2.items.add(file);
  ['dragenter', 'dragover', 'drop'].forEach((t) => {
    zone.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: dt2 }));
  });
  return !!(input.files && input.files.length);
}

const mb = (n) => (n / (1024 * 1024)).toFixed(1) + ' MB';

// One recording against the whole form. Returns the line the popup
// shows; every path through it returns one, because "nothing was said
// about the video" is how a founder submits without a video.
async function placeVideo(f, controls, taken, mode) {
  const row = { label: f.label, name: f.name, mb: f.bytes ? mb(f.bytes) : '' };

  if (!f.have) {
    row.state = 'not recorded';
    row.why = f.required
      ? 'YC watches this before reading a word — record it in KaizenOS'
      : 'optional, and not recorded';
    return row;
  }
  if (f.bytes > YC_MAX) {
    row.state = 'too big';
    row.why = 'over YC\u2019s 100 MB limit — record a shorter take';
    return row;
  }

  let best = null; let bestScore = 0;
  controls.forEach((el) => {
    if (taken.has(el)) return;
    let sc = score(f.label, questionFor(el));
    // An accept list naming video is the page agreeing with us about
    // what this box is for. It corroborates the wording; it does not
    // replace it, or every upload box on the page would look like this.
    if (/video/i.test(el.getAttribute('accept') || '')) sc = Math.min(1, sc + 0.25);
    if (sc > bestScore) { bestScore = sc; best = el; }
  });

  if (!best || bestScore < WEAK) {
    row.state = 'no box';
    row.why = 'no upload box here matched — attach it by hand';
    row.confidence = Math.round(bestScore * 100);
    return row;
  }
  if (best.files && best.files.length) {
    row.state = 'already attached';
    row.why = 'a file is already on this field — left alone';
    return row;
  }

  taken.add(best);
  row.confidence = Math.round(bestScore * 100);
  const weak = bestScore < STRONG;
  const anchor = anchorFor(best);

  if (mode !== 'apply') {
    // A dry run must not move forty megabytes, but it must not promise
    // a video it cannot reach either. Ask whether the recording is
    // still in the KaizenOS tab; that is the failure worth predicting.
    const meta = await ask({ type: 'KAISO_YC_VIDEO_META' });
    const got = meta && meta.ok && meta.videos && meta.videos[f.record];
    row.state = got ? 'would attach' : 'unreachable';
    if (!got) {
      row.why = 'the KaizenOS tab no longer holds it — reopen it and send again';
      return row;
    }
    anchor.classList.add(weak ? 'kaiso-yc-weak' : 'kaiso-yc-did');
    flag(anchor, weak ? 'check this' : 'would attach', weak);
    return row;
  }

  try {
    const blob = await pull(f.record, f.bytes);
    const ok = attach(best, new File([blob], f.name, { type: blob.type || 'video/webm' }));
    if (!ok) {
      row.state = 'failed';
      row.why = 'the page would not take the file — attach it by hand';
      return row;
    }
    row.state = 'attached';
    anchor.classList.add(weak ? 'kaiso-yc-weak' : 'kaiso-yc-did');
    flag(anchor, weak ? 'check this' : 'attached', weak);
  } catch (e) {
    row.state = 'failed';
    row.why = String(e && e.message) === 'no-recording-in-this-tab'
      ? 'the KaizenOS tab was reloaded and lost it — send again from there'
      : 'could not read it from the KaizenOS tab — attach it by hand';
  }
  return row;
}

/* ── Which of YC's two forms is this? ───────────────────────── */

// YC asks for an application and, separately, a profile per founder.
// They are different pages, and the answers are not interchangeable:
// offering "Date of birth" to the application page produced a list of
// two dozen things that could not find a box, and — worse — gave the
// matcher two dozen more chances to put a founder's phone number in
// some unrelated text box.
//
// The page does not announce which one it is, and guessing from the
// URL would break the first time YC changes a path. So ask the page
// the only question that matters: of these answers, how many find a
// box here? The set that fits is the set that belongs.
function probe(fields, controls) {
  let strong = 0;
  fields.forEach((f) => {
    let b = 0;
    controls.forEach((el) => {
      const sc = Math.min(1, score(f.label, questionFor(el)) + corroborate(f.label, el));
      if (sc > b) b = sc;
    });
    if (b >= STRONG) strong += 1;
  });
  return strong;
}

/* ── The pass ───────────────────────────────────────────────── */

async function run(payload, mode, want) {
  const all = (payload && Array.isArray(payload.fields) ? payload.fields : []);
  const answers = all.filter((f) => f && !f.sensitive && f.kind !== 'video'
    && typeof f.value === 'string' && f.value.trim());

  const controls = Array.from(document.querySelectorAll('input,textarea,select')).filter(fillable);
  const uploads = Array.from(document.querySelectorAll('input[type=file]')).filter(uploadable);

  // Pick the form, by asking the page rather than by reading the URL.
  const ofForm = (list, which) => list.filter((f) => (f.form || 'application') === which);
  let form = (want === 'application' || want === 'profile') ? want : null;
  const fit = {
    application: probe(ofForm(answers, 'application'), controls),
    profile: probe(ofForm(answers, 'profile'), controls),
  };
  if (!form) form = fit.profile > fit.application ? 'profile' : 'application';

  const fields = ofForm(answers, form);
  const records = ofForm(all.filter((f) => f && f.kind === 'video'), form);

  const report = {
    mode, at: Date.now(),
    url: location.href,
    form,
    chosen: (want === 'application' || want === 'profile') ? 'you' : 'auto',
    fit,
    controls: controls.length,
    uploads: uploads.length,
    offered: fields.length,
    held: answers.length,
    filled: [], weak: [], unmatched: [], occupied: [], skipped: [], absent: [], videos: [],
  };

  ofForm(all.filter((f) => f && f.sensitive), form)
    .forEach((f) => report.skipped.push({ label: f.label, why: 'KaizenOS marks this as never-stored — type it by hand' }));

  clearMarks();

  // Best control per field, and never the same control twice.
  const taken = new Set();
  fields.forEach((f) => {
    // KaizenOS asks some things YC's current form does not, and takes
    // some in a shape one value cannot fill. Both were landing in the
    // founder's "couldn't find a box" list, which read as the matcher
    // failing twenty-odd times. They are not failures and they are not
    // the same thing, so they say what they are.
    if (f.yc === false) {
      report.absent.push({ label: f.label, why: 'KaizenOS asks this; YC\u2019s current form does not' });
      return;
    }
    if (f.manual) {
      report.skipped.push({ label: f.label, why: f.manual });
      return;
    }
    let best = anchored(f, controls);
    let bestRaw = best && !taken.has(best) ? 1 : 0;
    if (!bestRaw) {
      best = null;
      controls.forEach((el) => {
        if (taken.has(el)) return;
        const s = score(f.label, questionFor(el)) + corroborate(f.label, el);
        if (s > bestRaw) { bestRaw = s; best = el; }
      });
    }
    const bestScore = Math.min(1, bestRaw);

    if (!best || bestScore < WEAK) {
      report.unmatched.push({ label: f.label, best: Math.round(bestScore * 100) });
      return;
    }
    if (!isEmpty(best)) {
      report.occupied.push({ label: f.label });
      return;
    }

    taken.add(best);
    const weak = bestScore < STRONG;
    const entry = {
      label: f.label,
      confidence: Math.round(bestScore * 100),
      question: (questionFor(best) || '').replace(/\s+/g, ' ').slice(0, 120),
      chars: f.value.length,
    };

    if (mode === 'apply') {
      let ok = true;
      if (best.tagName === 'SELECT') ok = setSelect(best, f.value);
      else setValue(best, f.value);
      if (!ok) { report.unmatched.push({ label: f.label, best: entry.confidence, why: 'no matching option' }); return; }
    }

    best.classList.add(weak ? 'kaiso-yc-weak' : 'kaiso-yc-did');
    flag(best, weak ? 'check this' : (mode === 'apply' ? 'filled' : 'would fill'), weak);
    (weak ? report.weak : report.filled).push(entry);
  });

  // The recordings last, so the badges from the text pass are already
  // on the page while the bytes are still crossing.
  const tookUp = new Set();
  for (let i = 0; i < records.length; i += 1) {
    /* eslint-disable no-await-in-loop */
    report.videos.push(await placeVideo(records[i], uploads, tookUp, mode));
    /* eslint-enable no-await-in-loop */
  }

  if (report.filled.length || report.weak.length) {
    const first = document.querySelector('.kaiso-yc-did,.kaiso-yc-weak');
    if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  chrome.runtime.sendMessage({ type: 'KAISO_YC_REPORT', report });
  return report;
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || typeof msg.type !== 'string') return false;
  if (msg.type === 'KAISO_YC_RUN') {
    chrome.runtime.sendMessage({ type: 'KAISO_YC_TAKE' }, (res) => {
      const held = res && res.held;
      if (!held || !held.payload) { reply({ ok: false, why: 'nothing-held' }); return; }
      run(held.payload, msg.mode === 'apply' ? 'apply' : 'preview', msg.form)
        .then((report) => reply({ ok: true, report }))
        .catch((e) => reply({ ok: false, why: String(e && e.message) || 'failed' }));
    });
    return true;
  }
  if (msg.type === 'KAISO_YC_CLEAR_MARKS') { clearMarks(); reply({ ok: true }); return false; }
  return false;
});
