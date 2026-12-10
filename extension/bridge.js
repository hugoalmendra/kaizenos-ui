// ─── The handshake, on the KaizenOS side ─────────────────────
// Runs only on KaizenOS pages. Two jobs: say "I exist" so the Apply
// panel can stop offering an install card, and carry one payload of
// answers to the background worker.
//
// Why a content script rather than `externally_connectable`: that route
// needs the page to know the extension's id, and an unpacked extension's
// id depends on where it was loaded from, so every developer and every
// tester would have a different one and the page would have to be edited
// to match. Announcing from the extension side costs one DOM attribute
// and works the same whether the extension came from a folder or from
// the Web Store.
'use strict';

const VERSION = chrome.runtime.getManifest().version;

// The flag the page polls for. An attribute rather than a window
// property because the page and a content script do not share a
// JavaScript world, but they do share the DOM.
document.documentElement.setAttribute('data-kaiso-yc-ext', VERSION);

// And an event, for a page that is already listening rather than polling.
window.dispatchEvent(new CustomEvent('kaiso:yc-ext-ready', { detail: { version: VERSION } }));

window.addEventListener('message', (e) => {
  // Same-window messages only. A payload arriving from an iframe or
  // another origin is not something this extension should carry.
  if (e.source !== window) return;
  const d = e.data;
  if (!d || d.channel !== 'kaizenos-yc' || typeof d.type !== 'string') return;

  if (d.type === 'PING') {
    window.postMessage({ channel: 'kaizenos-yc', type: 'PONG', version: VERSION }, window.location.origin);
    return;
  }

  if (d.type === 'STASH') {
    chrome.runtime.sendMessage({ type: 'KAISO_YC_STASH', payload: d.payload }, (res) => {
      // Count what can actually be typed, not what travelled. A
      // never-stored field crosses as a label with no value so the
      // extension can say it skipped it on purpose — counting it here
      // would promise the founder one more answer than exists.
      const fields = d.payload && Array.isArray(d.payload.fields) ? d.payload.fields : [];
      const count = fields.filter(
        (f) => f && !f.sensitive && f.value && String(f.value).trim()).length;
      window.postMessage({
        channel: 'kaizenos-yc', type: 'STASHED', ok: !!(res && res.ok), count,
      }, window.location.origin);
    });
  }
});
