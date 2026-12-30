  // ─── Question context — the two surfaces ───────────────────────
  // Attaches the cards in 31-question-context.js to wherever Kaiso has
  // just asked something. Two surfaces, deliberately not the same:
  //
  //  The scribe. The founder is reading, so this is a disclosure under
  //  the question. A <details> rather than a tooltip: a tooltip cannot
  //  be opened by touch without a workaround, cannot be reached by
  //  keyboard without building one, and this is a heading, a paragraph
  //  and a list — enough content that a tooltip becomes a small dialog
  //  sitting on top of the conversation you are trying to read.
  //
  //  The stage, mid-session. The founder is talking and may not be
  //  looking at the screen at all. Nothing opens by itself: a question
  //  answered before it was asked is an interruption, and an
  //  interruption during speech costs the founder their sentence. A
  //  quiet control appears on the caption and waits. When it is opened
  //  the rephrasing comes first, because someone who reaches for help
  //  mid-answer is stuck rather than curious.
  //
  // Neither surface is the real answer for speech. That is Kaiso
  // answering "why are you asking me that?" out loud, with this copy
  // behind it — which needs the agent, not the front end.
  (function questionContextUI() {
    const KQC = window.KaisoQuestionContext;
    if (!KQC) return;

    const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    /* ── The scribe ─────────────────────────────────────────────── */
    const log = document.getElementById('chatLog');

    function attach(msg) {
      const body = msg.querySelector('.body');
      if (!body) return;
      const text = body.textContent.trim();
      // Reading .body rather than the whole message is what stops the
      // observer below from retriggering on the node we are about to
      // append — the question text does not change when it does.
      if (msg.dataset.qcText === text) return;
      msg.dataset.qcText = text;

      const old = msg.querySelector(':scope > .qc-det');
      if (old) old.remove();

      const k = KQC.match(text);
      if (!k) return;   // a follow-up, or something with no card written yet

      const det = document.createElement('details');
      det.className = 'qc-det';
      det.innerHTML = '<summary class="qc-chip"><span class="qc-mark">?</span>Why this</summary>'
        + '<div class="qc-panel">' + KQC.html(k, 'why') + '</div>';
      msg.appendChild(det);
    }

    function sweep(root) {
      (root || log).querySelectorAll('.msg.kaiso').forEach(attach);
    }

    if (log) {
      // The seeded sessions are built before this file runs and the live
      // ones arrive after, so both a sweep and an observer are needed.
      sweep();
      new MutationObserver((records) => {
        let touched = false;
        records.forEach((r) => {
          if (r.type === 'characterData') { touched = true; return; }
          r.addedNodes.forEach((n) => {
            if (n.nodeType !== 1) { touched = true; return; }
            if (n.classList && n.classList.contains('msg')) { attach(n); return; }
            if (n.querySelector && n.querySelector('.msg')) { touched = true; }
            // a streamed body rewrite lands inside an existing .msg
            const host = n.closest && n.closest('.msg.kaiso');
            if (host) attach(host);
          });
        });
        if (touched) sweep();
      }).observe(log, { childList: true, subtree: true, characterData: true });
    }

    /* ── The stage ──────────────────────────────────────────────── */
    const band = document.getElementById('liveCaption');
    const line = band && band.querySelector('.cap-line');
    if (!band || !line) return;

    // The chip rides in the caption; the panel does not. The band fades
    // itself out a couple of seconds after a line finishes, and a panel
    // inside it would go with it while the founder was still reading.
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'qc-cap-chip';
    chip.setAttribute('aria-expanded', 'false');
    chip.innerHTML = '<span class="qc-mark">?</span>Why this';
    chip.hidden = true;
    band.appendChild(chip);

    const panel = document.createElement('div');
    panel.className = 'qc-cap-panel';
    panel.hidden = true;
    document.body.appendChild(panel);

    let openKey = null;

    function close() {
      panel.hidden = true;
      panel.innerHTML = '';
      openKey = null;
      chip.setAttribute('aria-expanded', 'false');
    }

    function open(k) {
      panel.innerHTML = '<div class="qc-cap-head"><span class="qc-lbl">' + esc(KQC.question(k)) + '</span>'
        + '<button type="button" class="qc-cap-x" aria-label="Close">&times;</button></div>'
        + KQC.html(k, 'alts');
      panel.hidden = false;
      openKey = k;
      chip.setAttribute('aria-expanded', 'true');
      place();
    }

    /* The panel sits above the caption band, and the band is not always in
       the same place: it rides higher on a phone than on a desktop. A fixed
       `bottom` in CSS was right on one of them and covered the question on
       the other, which is the one thing this panel must never do — the
       founder opened it to understand the question, not to lose it. So the
       distance is measured from where the band actually is, and the height
       is capped at the room left above it so a long card scrolls inside
       itself instead of running off the top of the screen. */
    function place() {
      if (panel.hidden) return;
      const top = band.getBoundingClientRect().top;
      const gap = 12;
      panel.style.bottom = Math.round(window.innerHeight - top + gap) + 'px';
      panel.style.maxHeight = Math.max(120, Math.round(top - gap - 16)) + 'px';
    }
    window.addEventListener('resize', place);

    chip.addEventListener('click', () => {
      const k = chip.dataset.k;
      if (!k) return;
      if (openKey === k) close(); else open(k);
    });
    panel.addEventListener('click', (e) => { if (e.target.closest('.qc-cap-x')) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openKey) close(); });

    function onLine() {
      const who = band.dataset.who;
      const text = line.textContent.trim();
      const k = who === 'kaiso' ? KQC.match(text) : null;
      if (!k) {
        chip.hidden = true;
        chip.dataset.k = '';
        // A panel the founder opened is left alone while they read it.
        // It only goes when the next question arrives, below.
        return;
      }
      chip.hidden = false;
      chip.dataset.k = k;
      // Kaiso has moved to a different question, so the old card is now
      // about something that is no longer on screen.
      if (openKey && openKey !== k) close();
    }

    new MutationObserver(onLine).observe(line, { childList: true, characterData: true, subtree: true });
    onLine();
  })();
