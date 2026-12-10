// ─── The popup ───────────────────────────────────────────────
// Says what it is holding, offers a dry run before the real one, and
// reports per field afterwards rather than claiming a number.
//
// The dry run is not a nicety. YC does not allow editing after
// submission, so there is exactly one review and it had better be an
// informed one — "would fill" before "filled" is how the founder gets
// to disagree with the matcher while disagreeing is still free.
'use strict';

const $ = (id) => document.getElementById(id);
const stateEl = $('state');
const reportEl = $('report');
const previewBtn = $('preview');
const applyBtn = $('apply');

let tabId = null;
let onYc = false;
let form = 'auto';
let stale = false;

function esc(s) {
  return String(s == null ? '' : s).replace(/[<>&"]/g, (c) => (
    { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
}

function send(msg) {
  return new Promise((res) => {
    chrome.runtime.sendMessage(msg, (r) => res(r || null));
  });
}

function toTab(msg) {
  return new Promise((res) => {
    if (tabId == null) { res(null); return; }
    chrome.tabs.sendMessage(tabId, msg, (r) => {
      // A content script that is not there yet is not an error worth
      // throwing at the founder; it is an answer of "not ready".
      void chrome.runtime.lastError;
      res(r || null);
    });
  });
}

function setState(text, bad) {
  stateEl.textContent = text;
  stateEl.classList.toggle('bad', !!bad);
}

function group(title, items, weak, render) {
  if (!items || !items.length) return '';
  return '<div class="group' + (weak ? ' w' : '') + '">'
    + '<h4' + (weak ? ' class="w"' : '') + '>' + esc(title) + ' · ' + items.length + '</h4>'
    + '<ul>' + items.map(render).join('') + '</ul></div>';
}

function paint(report) {
  if (!report) { reportEl.hidden = true; return; }
  const did = report.mode === 'apply';
  const line = (f) => '<li>' + esc(f.label)
    + ' <em>' + f.confidence + '%' + (f.chars ? ' · ' + f.chars + ' chars' : '') + '</em></li>';

  // Recordings get their own block, above the text, because this is
  // the field a founder is most likely to assume was handled and most
  // damaged by assuming it. Every state it can be in prints a line —
  // including "not recorded", which is the one that matters.
  const vids = (report.videos || []);
  const vidBlock = vids.length
    ? '<div class="group' + (vids.some((v) => v.state !== 'attached' && v.state !== 'would attach') ? ' w' : '') + '">'
      + '<h4' + (vids.some((v) => v.state !== 'attached' && v.state !== 'would attach') ? ' class="w"' : '') + '>Video · ' + vids.length + '</h4>'
      + '<ul>' + vids.map((v) => '<li>' + esc(v.label.slice(0, 60))
        + ' <em>' + esc(v.state) + (v.mb ? ' · ' + esc(v.mb) : '')
        + (v.why ? ' · ' + esc(v.why) : '') + '</em></li>').join('')
      + '</ul></div>'
    : '';

  const named = report.form === 'profile' ? 'founder profile' : 'application';
  const head = '<p class="which-say">Read as YC\u2019s <b>' + named + '</b>'
    + (report.chosen === 'auto'
      ? ' — chosen by what this page asks for (' + report.fit.application
        + ' application answers fit here, ' + report.fit.profile + ' profile). '
        + 'Wrong? Pick the other one above.'
      : ' — your choice.')
    + '</p>';

  reportEl.innerHTML =
    head
    + '<div class="tally">'
    + '<div><b>' + report.filled.length + '</b><span>' + (did ? 'filled' : 'would fill') + '</span></div>'
    + '<div class="w"><b>' + report.weak.length + '</b><span>check</span></div>'
    + '<div><b>' + report.unmatched.length + '</b><span>no match</span></div>'
    + '</div>'
    + vidBlock
    + group(did ? 'Filled' : 'Would fill', report.filled, false, line)
    + group('Low confidence — read these first', report.weak, true, line)
    + group('Couldn\'t find a box — copy these by hand', report.unmatched, false,
      (f) => '<li>' + esc(f.label) + ' <em>best ' + f.best + '%'
        + (f.why ? ' · ' + esc(f.why) : '') + '</em></li>')
    + group('Already answered — left alone', report.occupied, false,
      (f) => '<li>' + esc(f.label) + '</li>')
    + group('Not on YC\u2019s form — nothing to fill', report.absent || [], false,
      (f) => '<li>' + esc(f.label) + ' <em>' + esc(f.why) + '</em></li>')
    + group('Never filled by design', report.skipped, false,
      (f) => '<li>' + esc(f.label) + ' <em>' + esc(f.why) + '</em></li>');
  reportEl.hidden = false;
}

async function boot() {
  const tabs = await new Promise((res) => chrome.tabs.query({ active: true, currentWindow: true }, res));
  const tab = tabs && tabs[0];
  tabId = tab ? tab.id : null;
  onYc = !!(tab && tab.url && tab.url.indexOf('https://apply.ycombinator.com/') === 0);

  const held = await send({ type: 'KAISO_YC_TAKE' });
  const payload = held && held.held && held.held.payload;
  stale = !!(payload && !payload.v);
  const all = payload && Array.isArray(payload.fields) ? payload.fields : [];
  const n = all.filter((f) => f && !f.sensitive && f.kind !== 'video'
    && f.value && String(f.value).trim()).length;
  const v = all.filter((f) => f && f.kind === 'video' && f.have).length;
  const and = v ? ' and ' + v + ' recording' + (v === 1 ? '' : 's') : '';

  if (!n && !v) {
    setState('No answers yet. Open the YC panel in KaizenOS and press "Send my answers to the extension".', true);
    previewBtn.disabled = true;
    applyBtn.disabled = true;
    return;
  }
  if (!onYc) {
    setState(n + ' answers' + and + ' ready. Open your application at apply.ycombinator.com and come back to this button.', true);
    previewBtn.disabled = true;
    applyBtn.disabled = true;
    return;
  }

  setState(stale
    ? (n + ' answers ready, but they were sent before the extension could carry a '
       + 'video. Send again from KaizenOS to include the recordings.')
    : (n + ' answers' + and + ' ready. Pick a form below, or let it work out which page this is.'),
  stale);
  previewBtn.disabled = false;
  applyBtn.disabled = false;

  const prev = await send({ type: 'KAISO_YC_REPORT_GET' });
  if (prev && prev.report && prev.report.url === tab.url) paint(prev.report);
}

async function go(mode) {
  previewBtn.disabled = true;
  applyBtn.disabled = true;
  setState(mode === 'apply'
    ? 'Filling… a recording can take a few seconds to cross.'
    : 'Looking…');
  const r = await toTab({ type: 'KAISO_YC_RUN', mode, form });
  if (!r || !r.ok) {
    setState('Could not reach the page. Reload the YC tab and try again.', true);
    previewBtn.disabled = false;
    applyBtn.disabled = false;
    return;
  }
  paint(r.report);
  const rep = r.report;
  const att = (rep.videos || []).filter((x) => x.state === 'attached' || x.state === 'would attach').length;
  const vsay = (rep.videos || []).length ? ' ' + att + '/' + rep.videos.length + ' video.' : '';
  const on = rep.form === 'profile' ? ' on the founder profile' : '';
  setState(mode === 'apply'
    ? ('Filled ' + rep.filled.length + on + '.' + vsay + ' ' + rep.weak.length + ' need a read. Nothing was submitted.')
    : ('Would fill ' + rep.filled.length + on + '.' + vsay + ' Nothing has been typed yet.'));
  previewBtn.disabled = false;
  applyBtn.disabled = false;
}

document.getElementById('which').addEventListener('click', (e) => {
  const b = e.target.closest('.seg');
  if (!b) return;
  form = b.dataset.form;
  document.querySelectorAll('.seg').forEach((n) => n.classList.toggle('on', n === b));
});

previewBtn.addEventListener('click', () => go('preview'));
applyBtn.addEventListener('click', () => go('apply'));
$('clear').addEventListener('click', async () => {
  await toTab({ type: 'KAISO_YC_CLEAR_MARKS' });
  reportEl.hidden = true;
});
$('forget').addEventListener('click', async () => {
  await send({ type: 'KAISO_YC_CLEAR' });
  reportEl.hidden = true;
  boot();
});

boot();
