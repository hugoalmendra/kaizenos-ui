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

// The recordings, held by reference in this tab and nowhere else.
//
// They are deliberately not copied into chrome.storage: a founder video
// is tens of megabytes of their face, and an extension that writes that
// to disk has quietly become a thing that keeps your video. Holding the
// Blob here means it lives exactly as long as this tab does, and the
// YC tab pulls it a slice at a time only if it actually finds an upload
// box to put it in.
let VIDEOS = Object.create(null);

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
    VIDEOS = Object.create(null);
    if (d.videos && typeof d.videos === 'object') {
      Object.keys(d.videos).forEach((k) => {
        if (d.videos[k] instanceof Blob) VIDEOS[k] = d.videos[k];
      });
    }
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

// ─── Serving the recording to the other tab ──────────────────
// Asked by the worker, which is relaying for fill.js on YC's page.
// A slice at a time, because extension messages are JSON: bytes have
// to go across base64'd, and sending forty megabytes as one string is
// how you get a dropped message and no explanation.
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || typeof msg.type !== 'string') return false;

  if (msg.type === 'KAISO_YC_FORGET_VIDEOS') {
    VIDEOS = Object.create(null);
    reply({ ok: true });
    return false;
  }

  if (msg.type === 'KAISO_YC_VIDEO_META') {
    const out = {};
    Object.keys(VIDEOS).forEach((k) => {
      out[k] = { size: VIDEOS[k].size, type: VIDEOS[k].type || '' };
    });
    reply({ ok: true, videos: out });
    return false;
  }

  if (msg.type === 'KAISO_YC_VIDEO_SLICE') {
    const b = VIDEOS[msg.record];
    // The usual cause is a reload of this tab since the answers were
    // sent: the Blob was in memory and memory is what a reload clears.
    if (!b) { reply({ ok: false, why: 'no-recording-in-this-tab' }); return false; }
    const fr = new FileReader();
    fr.onload = () => {
      const s = String(fr.result);
      reply({ ok: true, b64: s.slice(s.indexOf(',') + 1), size: b.size, type: b.type || '' });
    };
    fr.onerror = () => reply({ ok: false, why: 'read-failed' });
    fr.readAsDataURL(b.slice(msg.start, msg.end));
    return true;   // async reply
  }

  return false;
});
