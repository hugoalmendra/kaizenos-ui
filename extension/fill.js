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
  // A long shared run of words is strong evidence; penalise a match
  // that only agrees on two common words.
  const floor = hit < 2 ? 0 : base;
  return Math.min(1, floor);
}

const STRONG = 0.75;
const WEAK = 0.5;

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
    let node = el.parentElement;
    for (let i = 0; node && i < 5; i += 1, node = node.parentElement) {
      const t = (node.innerText || '').trim();
      if (t.length > 12 && t.length < 600) { bits.push(t); break; }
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

/* ── The pass ───────────────────────────────────────────────── */

function run(payload, mode) {
  const fields = (payload && Array.isArray(payload.fields) ? payload.fields : [])
    .filter((f) => f && !f.sensitive && typeof f.value === 'string' && f.value.trim());

  const controls = Array.from(document.querySelectorAll('input,textarea,select')).filter(fillable);

  const report = {
    mode, at: Date.now(),
    url: location.href,
    controls: controls.length,
    offered: fields.length,
    filled: [], weak: [], unmatched: [], occupied: [], skipped: [],
  };

  (payload && Array.isArray(payload.fields) ? payload.fields : [])
    .filter((f) => f && f.sensitive)
    .forEach((f) => report.skipped.push({ label: f.label, why: 'KaizenOS marks this as never-stored — type it by hand' }));

  clearMarks();

  // Best control per field, and never the same control twice.
  const taken = new Set();
  fields.forEach((f) => {
    let best = null; let bestScore = 0;
    controls.forEach((el) => {
      if (taken.has(el)) return;
      const s = score(f.label, questionFor(el));
      if (s > bestScore) { bestScore = s; best = el; }
    });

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
      reply({ ok: true, report: run(held.payload, msg.mode === 'apply' ? 'apply' : 'preview') });
    });
    return true;
  }
  if (msg.type === 'KAISO_YC_CLEAR_MARKS') { clearMarks(); reply({ ok: true }); return false; }
  return false;
});
