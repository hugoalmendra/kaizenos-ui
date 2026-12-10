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

  reportEl.innerHTML =
    '<div class="tally">'
    + '<div><b>' + report.filled.length + '</b><span>' + (did ? 'filled' : 'would fill') + '</span></div>'
    + '<div class="w"><b>' + report.weak.length + '</b><span>check</span></div>'
    + '<div><b>' + report.unmatched.length + '</b><span>no match</span></div>'
    + '</div>'
    + group(did ? 'Filled' : 'Would fill', report.filled, false, line)
    + group('Low confidence — read these first', report.weak, true, line)
    + group('Couldn\'t find a box — copy these by hand', report.unmatched, false,
      (f) => '<li>' + esc(f.label) + ' <em>best ' + f.best + '%'
        + (f.why ? ' · ' + esc(f.why) : '') + '</em></li>')
    + group('Already answered — left alone', report.occupied, false,
      (f) => '<li>' + esc(f.label) + '</li>')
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
  const n = payload && Array.isArray(payload.fields)
    ? payload.fields.filter((f) => f && !f.sensitive && f.value && String(f.value).trim()).length
    : 0;

  if (!n) {
    setState('No answers yet. Open the YC panel in KaizenOS and press "Send my answers to the extension".', true);
    previewBtn.disabled = true;
    applyBtn.disabled = true;
    return;
  }
  if (!onYc) {
    setState(n + ' answers ready. Open your application at apply.ycombinator.com and come back to this button.', true);
    previewBtn.disabled = true;
    applyBtn.disabled = true;
    return;
  }

  setState(n + ' answers ready for this page.');
  previewBtn.disabled = false;
  applyBtn.disabled = false;

  const prev = await send({ type: 'KAISO_YC_REPORT_GET' });
  if (prev && prev.report && prev.report.url === tab.url) paint(prev.report);
}

async function go(mode) {
  previewBtn.disabled = true;
  applyBtn.disabled = true;
  setState(mode === 'apply' ? 'Filling…' : 'Looking…');
  const r = await toTab({ type: 'KAISO_YC_RUN', mode });
  if (!r || !r.ok) {
    setState('Could not reach the page. Reload the YC tab and try again.', true);
    previewBtn.disabled = false;
    applyBtn.disabled = false;
    return;
  }
  paint(r.report);
  const rep = r.report;
  setState(mode === 'apply'
    ? ('Filled ' + rep.filled.length + '. ' + rep.weak.length + ' need a read. Nothing was submitted.')
    : ('Would fill ' + rep.filled.length + '. Nothing has been typed yet.'));
  previewBtn.disabled = false;
  applyBtn.disabled = false;
}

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
