// ─── The courier ─────────────────────────────────────────────
// Holds one payload of answers between two tabs and does nothing else.
//
// It lives in chrome.storage.session, not .local, on purpose: session
// storage dies with the browser, so a founder's draft answers are not
// still sitting on the disk of a shared laptop next week. Nothing here
// is ever sent anywhere — there is no network call in this extension at
// all, by design, so there is no version of this that quietly becomes a
// data pipe.
'use strict';

const SLOT = 'kaiso_yc_payload';

function stash(payload) {
  return chrome.storage.session.set({
    [SLOT]: { at: Date.now(), payload },
  });
}

function take() {
  return chrome.storage.session.get(SLOT).then((o) => o[SLOT] || null);
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || typeof msg.type !== 'string') return false;

  // From the KaizenOS page, by way of bridge.js.
  if (msg.type === 'KAISO_YC_STASH') {
    stash(msg.payload || null).then(() => reply({ ok: true }));
    return true;   // async reply
  }

  // From the popup or from fill.js on the YC page.
  if (msg.type === 'KAISO_YC_TAKE') {
    take().then((held) => reply({ ok: true, held }));
    return true;
  }

  if (msg.type === 'KAISO_YC_CLEAR') {
    chrome.storage.session.remove(SLOT).then(() => reply({ ok: true }));
    return true;
  }

  // fill.js reports what it did so the popup can show it without
  // having to re-scan the page.
  if (msg.type === 'KAISO_YC_REPORT') {
    chrome.storage.session.set({ kaiso_yc_report: msg.report || null })
      .then(() => reply({ ok: true }));
    return true;
  }

  if (msg.type === 'KAISO_YC_REPORT_GET') {
    chrome.storage.session.get('kaiso_yc_report')
      .then((o) => reply({ ok: true, report: o.kaiso_yc_report || null }));
    return true;
  }

  return false;
});
