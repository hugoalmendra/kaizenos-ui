  // ─── The Chrome extension, from the page's side ──────────────
  // Copy-and-paste stays the ground floor of Apply mode: it works in
  // every browser, on a phone, and on every field YC invents next
  // season. This is the floor above it — where the extension is
  // installed, the answers go across in one press instead of forty.
  //
  // Three things this card refuses to do, because they are the ways a
  // feature like this usually goes wrong:
  //
  //   · It does not appear as an advert. With no extension installed
  //     and no answers drafted, there is nothing here at all — an
  //     install prompt in front of an empty pack is a toll gate.
  //   · It does not claim the extension will finish the job. It says
  //     how many answers are going across and reminds the founder that
  //     the reading and the submitting are theirs.
  //   · It never sends credentials. Anything the pack marks sensitive
  //     travels as a label with no value, so the extension can say it
  //     skipped it deliberately.
  (function ycExtension() {
    'use strict';

    const mount = document.getElementById('ycExtMount');
    if (!mount) return;

    // Null until the Web Store listing exists. While it is null the
    // card teaches the unpacked install instead of linking at nothing,
    // which is the honest state of a thing that is not published yet.
    const STORE_URL = null;
    const FOLDER_URL = 'https://github.com/hugoalmendra/kaizenos-ui/tree/main/extension';
    const CHANNEL = 'kaizenos-yc';

    let present = false;
    let version = '';
    let sent = 0;
    let sentAt = 0;

    const esc = (s) => String(s == null ? '' : s).replace(/[<>&"]/g, (c) => (
      { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));

    // Recordings are counted apart from answers, because they travel
    // differently and they fail differently. An answer that does not
    // cross is a box the founder types by hand; a video that does not
    // cross is an application YC will not look at.
    function videoState() {
      try {
        const p = window.kaisoYc && window.kaisoYc.payload && window.kaisoYc.payload();
        const v = (p && Array.isArray(p.fields) ? p.fields : []).filter((f) => f.kind === 'video');
        return { have: v.filter((f) => f.have).length, missing: v.filter((f) => !f.have && f.required).length };
      } catch (e) { return { have: 0, missing: 0 }; }
    }

    function answerCount() {
      try {
        const p = window.kaisoYc && window.kaisoYc.payload && window.kaisoYc.payload();
        if (!p || !Array.isArray(p.fields)) return 0;
        return p.fields.filter((f) => !f.sensitive && f.value).length;
      } catch (e) { return 0; }
    }

    // ── Is it there? ───────────────────────────────────────────
    // The extension sets an attribute on <html> as soon as its content
    // script runs. Ours may run first or second depending on the page,
    // so all three of attribute, event and a poll are used, and the
    // poll gives up rather than spinning for the life of the session.
    //
    // When all three fail there is one cause worth naming out loud, and
    // no amount of polling fixes it: Chrome injects a content script
    // only into tabs opened after the extension was installed. A
    // founder who installs it and returns to the tab they already had
    // open sees an install card and concludes the thing is broken. So
    // the not-installed card carries a reload, not just instructions.
    function readFlag() {
      const v = document.documentElement.getAttribute('data-kaiso-yc-ext');
      if (!v || present) return;
      present = true;
      version = v;
      render();
    }

    window.addEventListener('kaiso:yc-ext-ready', (e) => {
      if (present) return;
      present = true;
      version = (e.detail && e.detail.version) || '';
      render();
    });

    window.addEventListener('message', (e) => {
      if (e.source !== window) return;
      const d = e.data;
      if (!d || d.channel !== CHANNEL) return;
      if (d.type === 'PONG' && !present) { present = true; version = d.version || ''; render(); }
      if (d.type === 'STASHED') {
        sent = d.ok ? (d.count || 0) : 0;
        sentAt = d.ok ? Date.now() : 0;
        render();
      }
    });

    readFlag();
    let tries = 0;
    const poll = setInterval(() => {
      tries += 1;
      readFlag();
      if (present || tries > 20) clearInterval(poll);
    }, 500);

    // ── The card ───────────────────────────────────────────────
    function render() {
      const n = answerCount();
      const vid = videoState();

      // Nothing installed and nothing drafted: say nothing.
      if (!present && !n) { mount.innerHTML = ''; return; }

      if (!present) {
        mount.innerHTML =
          '<div class="ycext ycext-get">'
          + '<div class="ycext-top">'
          + '<span class="tm-dot"></span>'
          + '<span class="ycext-ttl">Fill YC’s form in one press</span>'
          + '<span class="ycext-tag">Chrome</span>'
          + '</div>'
          + '<p class="ycext-say">You sign in to YC yourself and you press Submit yourself. '
          + 'The extension only types your ' + n + ' drafted answer' + (n === 1 ? '' : 's')
          + ' into the matching boxes, and marks anything it wasn’t sure about.</p>'
          + (STORE_URL
            ? '<a class="kbtn primary ycext-btn" href="' + esc(STORE_URL) + '" target="_blank" rel="noopener">Add it to Chrome</a>'
            : '<details class="ycext-steps"><summary>Install it — three steps</summary>'
              + '<ol>'
              + '<li>Open <code>chrome://extensions</code> and turn on <b>Developer mode</b>.</li>'
              + '<li>Press <b>Load unpacked</b>.</li>'
              + '<li>Choose the <code>extension</code> folder from '
              + '<a href="' + esc(FOLDER_URL) + '" target="_blank" rel="noopener">the repo</a>.</li>'
              + '</ol>'
              + '<p class="ycext-note">Not on the Chrome Web Store yet, so it installs by hand for now. '
              + 'Chrome only — copy and paste below works everywhere.</p></details>')
          + '<p class="ycext-back">Already installed it? '
          + '<button type="button" class="ycext-reload">Reload this page</button> — Chrome '
          + 'only connects an extension to tabs you opened after installing it.</p>'
          + '</div>';
        return;
      }

      const fresh = sentAt && (Date.now() - sentAt) < 60000;
      mount.innerHTML =
        '<div class="ycext ycext-on">'
        + '<div class="ycext-top">'
        + '<span class="tm-dot"></span>'
        + '<span class="ycext-ttl">Extension installed</span>'
        + '<span class="ycext-tag">v' + esc(version) + '</span>'
        + '</div>'
        + (n
          ? '<p class="ycext-say">' + n + ' answer' + (n === 1 ? '' : 's')
            + (vid.have ? ' and ' + vid.have + ' recording' + (vid.have === 1 ? '' : 's') : '')
            + ' ready to go across. Your reviewer login never travels — type that one into YC by hand.'
            + (vid.missing
              ? ' <b>No founder video recorded yet</b> — YC reads that before it reads a word.'
              : '')
            + (vid.have
              ? ' Keep this tab open while you fill: the recording is pulled from here, not stored.'
              : '')
            + '</p>'
          : '<p class="ycext-say">Nothing drafted yet. Fill some answers below and this will have something to carry.</p>')
        + '<div class="ycext-row">'
        + '<button class="kbtn' + (n && !fresh ? ' primary' : '') + ' ycext-send" type="button"'
        + (n ? '' : ' disabled') + '>'
        + (fresh ? 'Sent · send again' : 'Send my answers to the extension') + '</button>'
        + '</div>'
        + (fresh
          ? '<p class="ycext-next"><b>' + sent + ' sent'
            + (vid.have ? ', plus ' + vid.have + ' recording' + (vid.have === 1 ? '' : 's') : '')
            + '.</b> Open your application at YC, then click the '
            + 'KaizenOS icon in Chrome’s toolbar — take the dry run first, it shows what it '
            + 'would type without typing it. YC doesn’t allow edits after you submit, so read '
            + 'every field before you send it.</p>'
          : '')
        + '</div>';
    }

    mount.addEventListener('click', (e) => {
      if (e.target.closest('.ycext-reload')) { window.location.reload(); return; }
      const btn = e.target.closest('.ycext-send');
      if (!btn || btn.disabled) return;
      let payload = null;
      try { payload = window.kaisoYc && window.kaisoYc.payload && window.kaisoYc.payload(); }
      catch (err) { payload = null; }
      if (!payload) return;

      // The descriptors travel inside the payload and get written to the
      // extension's session storage; the bytes travel beside it and are
      // never written anywhere. bridge.js holds them in this tab's
      // content script until the YC tab asks for them, which is why the
      // card tells the founder to leave this tab open.
      const videos = {};
      (payload.fields || []).forEach((f) => {
        if (f.kind !== 'video' || !f.have) return;
        const t = window.KaisoYcVideo && window.KaisoYcVideo.get(f.record);
        if (t && t.blob) videos[f.record] = t.blob;
      });
      window.postMessage({ channel: CHANNEL, type: 'STASH', payload, videos }, window.location.origin);
    });

    // The pack redraws as the founder fills it in, and the count on this
    // card is part of that picture.
    window.addEventListener('kaiso:yc-video', render);
    document.addEventListener('input', (e) => {
      if (!e.target.closest || !e.target.closest('#ycFields')) return;
      clearTimeout(render._t);
      render._t = setTimeout(render, 400);
    });

    render();

    window.KaisoYcExt = {
      installed: () => present,
      send: () => {
        const btn = mount.querySelector('.ycext-send');
        if (btn && !btn.disabled) btn.click();
      },
    };
  })();
