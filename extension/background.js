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

// The tab the answers came from is remembered for one reason: the
// recordings never leave it, so when the YC tab wants the video this is
// the only address that has it. sender.tab.id costs no permission —
// asking chrome.tabs to find the KaizenOS tab by URL would have cost
// the "tabs" permission, and a courier does not need to read your tabs.
function stash(payload, tabId) {
  return chrome.storage.session.set({
    [SLOT]: { at: Date.now(), payload, tabId: tabId == null ? null : tabId },
  });
}

// Relay a question to the tab holding the recordings. Everything that
// can go wrong here is ordinary — the tab was closed, or reloaded, or
// the answers were sent from a different window — and each one has to
// come back as a sentence rather than as silence, because the thing
// downstream is deciding whether to tell a founder their video is
// attached.
function relay(msg, reply) {
  chrome.storage.session.get(SLOT).then((o) => {
    const held = o[SLOT];
    if (!held || held.tabId == null) { reply({ ok: false, why: 'no-source-tab' }); return; }
    chrome.tabs.sendMessage(held.tabId, msg, (res) => {
      if (chrome.runtime.lastError || !res) { reply({ ok: false, why: 'kaizenos-tab-gone' }); return; }
      reply(res);
    });
  });
}

function take() {
  return chrome.storage.session.get(SLOT).then((o) => o[SLOT] || null);
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || typeof msg.type !== 'string') return false;

  // From the KaizenOS page, by way of bridge.js.
  if (msg.type === 'KAISO_YC_STASH') {
    stash(msg.payload || null, sender && sender.tab ? sender.tab.id : null)
      .then(() => reply({ ok: true }));
    return true;   // async reply
  }

  // From fill.js on YC's page, wanting the recording that never left
  // the KaizenOS tab.
  if (msg.type === 'KAISO_YC_VIDEO_META' || msg.type === 'KAISO_YC_VIDEO_SLICE') {
    relay(msg, reply);
    return true;
  }

  // From the popup or from fill.js on the YC page.
  if (msg.type === 'KAISO_YC_TAKE') {
    take().then((held) => reply({ ok: true, held }));
    return true;
  }

  if (msg.type === 'KAISO_YC_CLEAR') {
    // Forgetting has to reach the recordings too, or "Forget my
    // answers" would leave the founder's video sitting in a tab it
    // claimed to have let go of.
    chrome.storage.session.get(SLOT).then((o) => {
      const held = o[SLOT];
      if (held && held.tabId != null) {
        chrome.tabs.sendMessage(held.tabId, { type: 'KAISO_YC_FORGET_VIDEOS' }, () => {
          void chrome.runtime.lastError;
        });
      }
      chrome.storage.session.remove(SLOT).then(() => reply({ ok: true }));
    });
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
