  // ─── YC Application Pack ─────────────────────────────────────
  // This used to be a digest: six headings Kaiso could fill from the
  // session, shown in an order of our own invention. It read well and
  // it was dishonest, because a founder who worked through all of it
  // still arrived at YC with two thirds of the form blank and no way
  // to have known that from here.
  //
  // It is now a mirror of the real form. Every field YC asks for, in
  // YC's sections and YC's order, from 26-yc-form-schema.js — the ones
  // Kaiso can draft, the ones the intake already answered, the ones
  // only the founder can type, and the two that need a camera. What we
  // cannot fill shows as a hole, which is the only version of this
  // screen that is any use the night before a deadline.
  (function ycApplicationPack() {
    const YC_APPLY_URL = 'https://www.ycombinator.com/apply';
    const PACK_KEY = 'kaiso_yc_pack';        // tier-B LLM draft, cached
    const ANSWER_KEY = 'kaiso_yc_answers';   // what the founder typed here

    const fieldsEl = document.getElementById('ycFields');
    if (!fieldsEl) return;
    const FORM = window.KaisoYcForm;
    if (!FORM) return;

    const toast = document.getElementById('ktoast');
    let toastT;
    function showToast(msg) {
      if (!toast) return;
      toast.textContent = msg;
      toast.classList.add('show');
      clearTimeout(toastT);
      toastT = setTimeout(() => toast.classList.remove('show'), 2600);
    }

    function execSec(title) {
      const doc = document.getElementById('execPrintable');
      if (!doc) return '';
      for (const s of doc.querySelectorAll('.exec-sec')) {
        if (s.querySelector('.exec-sec-title')?.textContent.trim() === title)
          return s.querySelector('.exec-sec-body')?.textContent.trim() || '';
      }
      return '';
    }

    function execBandStats(bandTitle) {
      const doc = document.getElementById('execPrintable');
      if (!doc) return [];
      const lines = [];
      doc.querySelectorAll('.exec-band').forEach((band) => {
        if (band.querySelector('.exec-sec-title')?.textContent.trim() !== bandTitle) return;
        band.querySelectorAll('.exec-stat').forEach((st) => {
          const v = st.querySelector('.es-val')?.textContent.trim() || '';
          const l = st.querySelector('.es-lbl')?.textContent.trim() || '';
          if (v || l) lines.push(v + (l ? ' · ' + l : ''));
        });
      });
      return lines;
    }

    function getUserMessages() {
      const hist = window.kaiso?.history?.();
      if (hist && hist.length) {
        return hist.filter((m) => m.role === 'user').map((m) => m.content.trim()).filter(Boolean);
      }
      const log = document.getElementById('chatLog');
      if (!log) return [];
      return Array.from(log.querySelectorAll('.msg.user .body'))
        .map((el) => el.textContent.trim()).filter(Boolean);
    }

    function scrapeExec() {
      const doc = document.getElementById('execPrintable');
      if (!doc) return { traction: [], market: [] };
      const contact = doc.querySelector('.exec-foot-contact')?.textContent.trim() || '';
      const parts = contact.split('·').map((s) => s.trim());
      const urlPart = parts.find((s) => !s.includes('@') && /\.\w{2,}/.test(s))
        || (parts.find((s) => s.includes('@'))?.split('@')[1] || '');
      return {
        company: doc.querySelector('.exec-co')?.textContent.trim() || '',
        tagline: doc.querySelector('.exec-tag')?.textContent.trim() || '',
        problem: execSec('The Problem'),
        solution: execSec('The Solution'),
        businessModel: execSec('Business Model'),
        whyNow: execSec('Why Now'),
        team: execSec('Team'),
        ask: execSec('The Ask'),
        contact,
        companyUrl: urlPart && !urlPart.startsWith('http') ? 'https://' + urlPart : urlPart,
        traction: execBandStats('Traction'),
        market: execBandStats('Market Opportunity'),
      };
    }

    function truncate50(s) {
      if (!s) return '';
      if (s.length <= 50) return s;
      return s.slice(0, 47) + '...';
    }

    // YC asks for a one-minute founder video and almost nobody has one
    // ready on the day. This is a read-aloud script, timed, built from
    // the same session the rest of the pack comes from — and it is what
    // the teleprompter runs while the camera is on.
    function videoScript(e, userMsgs) {
      if (!e.company) return '(Keep talking with Kaiso — the script needs your own words)';
      const who = (e.team || '').split('.')[0].replace(/<[^>]*>/g, '').trim();
      const first = (userMsgs[0] || '').trim();
      return [
        '0:00 — 0:10  Who you are',
        (who || 'Your name, and the one credential that makes this your problem to solve') + '.',
        '',
        '0:10 — 0:25  What you are building',
        e.tagline + ' ' + (e.solution || ''),
        '',
        '0:25 — 0:40  Why it matters',
        e.problem || '(the problem, in one breath)',
        '',
        '0:40 — 0:50  What is true already',
        e.traction.length ? e.traction.join(' · ') : '(what exists today — users, revenue, or the thing you built last week)',
        '',
        '0:50 — 1:00  Why now, and why you',
        (e.whyNow || '') + (first ? ' ' + first : ''),
      ].join('\n');
    }

    // ── What the founder typed here ─────────────────────────────
    // Credentials are never written down. A reviewer login is a thing
    // you type into YC and forget, not a thing this prototype keeps in
    // a browser store where the next person at the laptop can read it.
    const NEVER_STORE = new Set(['product_login']);
    let answers = {};
    try { answers = JSON.parse(localStorage.getItem(ANSWER_KEY) || '{}') || {}; } catch (e) { answers = {}; }

    // ── Which sections are open ─────────────────────────────────
    // Only the founder's own toggles are written down. Everything else
    // is decided fresh each render from whether the section still has
    // blanks in it, so a form that was finished last week does not
    // reopen eight empty accordions the next time it is looked at.
    const OPEN_KEY = 'kaiso_yc_open';
    let openState = {};
    try { openState = JSON.parse(localStorage.getItem(OPEN_KEY) || '{}') || {}; } catch (e) { openState = {}; }
    function saveOpen() {
      try { localStorage.setItem(OPEN_KEY, JSON.stringify(openState)); } catch (e) {}
    }

    let saveT;
    function saveAnswers() {
      clearTimeout(saveT);
      saveT = setTimeout(() => {
        const keep = {};
        Object.keys(answers).forEach((k) => { if (!NEVER_STORE.has(k)) keep[k] = answers[k]; });
        try { localStorage.setItem(ANSWER_KEY, JSON.stringify(keep)); } catch (e) {}
      }, 300);
    }

    /*
     * Tier B — backend LLM extraction (when harness API is available):
     *   POST {cfg.apiUrl}/api/yc-pack
     *   Body: { history, exec }
     *   Response: { values: { <fieldId>: "<draft>" } }
     * Cached in localStorage (kaiso_yc_pack). A tier-B value is a
     * better draft of a field the schema can already reach, never a new
     * field: the form is YC's, not the model's.
     */
    async function fetchDraftsFromApi() {
      const cfg = window.kaiso?.cfg;
      if (!cfg?.apiUrl) return null;
      try {
        const r = await fetch(cfg.apiUrl + '/api/yc-pack', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Dev-Principal': cfg.principal || '' },
          body: JSON.stringify({ history: window.kaiso.history?.() || [], exec: scrapeExec() }),
        });
        if (!r.ok) return null;
        const data = await r.json();
        const values = data && (data.values || data.fields);
        if (!values || typeof values !== 'object') return null;
        try { localStorage.setItem(PACK_KEY, JSON.stringify({ values, at: Date.now() })); } catch (e) {}
        return values;
      } catch (e) { return null; }
    }

    function cachedDrafts() {
      try {
        const c = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
        return c && c.values && typeof c.values === 'object' ? c.values : null;
      } catch (e) { return null; }
    }

    function esc(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    // ── Building the live form ──────────────────────────────────
    let drafts = null;
    let ctx = null;
    let which = 'application';   // or 'profile'

    function buildCtx() {
      const exec = scrapeExec();
      const chat = getUserMessages();
      return { exec, chat, truncate50, videoScript: videoScript(exec, chat) };
    }

    function groups() {
      return which === 'profile' ? FORM.PROFILE : FORM.APPLICATION;
    }

    function allFields() {
      return groups().reduce((acc, g) => acc.concat(g.fields), []);
    }

    // The value shown, and where it came from. Typed beats drafted
    // beats derived: the founder's own edit is never overwritten by a
    // later pass of the model over the same session.
    function valueOf(f) {
      if (Object.prototype.hasOwnProperty.call(answers, f.id)) {
        return { value: answers[f.id], from: 'typed' };
      }
      if (drafts && typeof drafts[f.id] === 'string' && drafts[f.id].trim()) {
        return { value: drafts[f.id], from: 'session' };
      }
      let derived = '';
      try { derived = f.get ? (f.get(ctx) || '') : ''; } catch (e) { derived = ''; }
      return { value: derived, from: derived ? f.from : 'empty' };
    }

    const FROM_LABEL = {
      session: 'From your session',
      intake: 'From your intake',
      typed: 'You wrote this',
      ask: 'You fill this in',
      record: 'Record it here',
      empty: 'Nothing yet',
    };

    function videoRow(f) {
      const got = window.KaisoYcVideo && window.KaisoYcVideo.get(f.record);
      const state = got
        ? '<span class="ycf-have">Recorded &middot; ' + esc(got.label) + '</span>'
        : '<span class="ycf-none">Not recorded</span>';
      return '<div class="ycf-video">'
        + state
        + '<button class="kbtn' + (got ? '' : ' primary') + ' ycf-rec" type="button" data-rec="' + esc(f.record) + '">'
        + (got ? 'Record again' : 'Record now') + '</button>'
        + (got ? '<button class="kbtn ycf-save" type="button" data-rec="' + esc(f.record) + '">Download for YC</button>' : '')
        + '<small>' + esc(f.limit || '') + '</small>'
        + '</div>';
    }

    function control(f, v) {
      const id = 'ycf_' + f.id;
      if (f.type === 'record') return videoRow(f);
      if (f.type === 'yesno' || f.type === 'choice') {
        const opts = f.type === 'yesno' ? ['Yes', 'No'] : (f.choices || []);
        return '<select class="ycf-select" id="' + id + '" data-f="' + esc(f.id) + '">'
          + '<option value="">&mdash;</option>'
          + opts.map((o) => '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>').join('')
          + '</select>';
      }
      if (f.type === 'long' || f.type === 'list') {
        return '<textarea class="ycf-area" id="' + id + '" data-f="' + esc(f.id) + '" rows="4"'
          + ' placeholder="' + esc(f.from === 'ask' ? 'Only you can answer this one.' : 'Keep talking with Kaiso, or write it here.') + '">'
          + esc(v) + '</textarea>';
      }
      const type = f.type === 'tel' ? 'tel' : 'text';
      return '<input class="ycf-input" id="' + id + '" data-f="' + esc(f.id) + '" type="' + type + '"'
        + (f.type === 'date' ? ' placeholder="MM / DD / YYYY"' : '')
        + ' value="' + esc(v) + '">';
    }

    function fieldHtml(f) {
      const got = valueOf(f);
      const v = got.value;
      const empty = f.type === 'record'
        ? !(window.KaisoYcVideo && window.KaisoYcVideo.get(f.record))
        : !String(v).trim();
      const chip = FROM_LABEL[got.from] || '';
      let note = '';
      try { note = typeof f.note === 'function' ? (f.note(ctx) || '') : ''; } catch (e) { note = ''; }

      // A count earns its place where there is a cap to run into, or
      // where the answer is long enough that its length is news. On a
      // name it is noise.
      const long = f.type === 'long' || f.type === 'list';
      const len = f.max
        ? '<div class="yc-char-count' + (String(v).length > f.max ? ' over' : '') + '">'
          + String(v).length + ' / ' + f.max + ' chars</div>'
        : (long && !empty
          ? '<div class="yc-char-count soft">' + String(v).length + ' chars</div>' : '');

      return '<div class="yc-field' + (empty ? ' is-empty' : '')
        + (f.required ? ' is-req' : '') + '" data-yc-label="' + esc(f.label) + '" data-fid="' + esc(f.id) + '">'
        + '<div class="yc-field-head">'
        + '<div class="yc-field-label">' + esc(f.label)
        + (f.required ? '<i class="ycf-req" title="Required by YC">*</i>' : '')
        + (f.hint ? '<small>' + esc(f.hint) + '</small>' : '')
        + '</div>'
        + '<span class="ycf-chip ycf-chip-' + got.from + '">' + esc(chip) + '</span>'
        + (f.type === 'record' ? '' : '<button class="kbtn yc-field-copy" type="button">Copy</button>')
        + '</div>'
        + control(f, v)
        + (note ? '<div class="ycf-note">' + esc(note) + '</div>' : '')
        + (NEVER_STORE.has(f.id) ? '<div class="ycf-note ycf-warn">Not saved anywhere &mdash; type it straight into YC.</div>' : '')
        + len
        + (f.pushback ? '<div class="yc-push"><b>They will press on this.</b> ' + esc(f.pushback) + '</div>' : '')
        + '</div>';
    }

    function render() {
      ctx = buildCtx();
      findFirstGap();
      fieldsEl.innerHTML =
        '<div class="ycf-tabs" role="tablist">'
        + '<button class="ycf-tab' + (which === 'application' ? ' on' : '') + '" type="button" data-tab="application" role="tab">Application</button>'
        + '<button class="ycf-tab' + (which === 'profile' ? ' on' : '') + '" type="button" data-tab="profile" role="tab">Founder profile</button>'
        + '<span class="ycf-ver">' + esc(FORM.version) + '</span>'
        + '</div>'
        // Said before the first field, because the question a founder
        // arrives with is "how much of this is done" and the answer was
        // previously only visible in apply mode, at the bottom of the
        // screen, to someone already halfway through.
        + '<div class="ycf-cover" id="ycCover">'
        + '<div class="ycf-cover-line"><b id="ycCoverDone">—</b><span id="ycCoverReq"></span></div>'
        + '<div class="yc-progress"><span id="ycCoverFill"></span></div>'
        + '</div>'
        + '<div class="ycf-allbar"><button class="ycf-all" id="ycAllBtn" type="button"></button></div>'
        // Fifty questions in one scroll is the thing that makes this
        // screen feel like a tax return. Sections close, and what is
        // open by default is what is unfinished: a founder opening this
        // lands on the work that is left, not on the top of a list.
        + groups().map((g, gi) =>
          '<details class="yc-section" data-sec="' + gi + '"'
          + (sectionOpen(g, gi) ? ' open' : '') + '>'
          + '<summary class="yc-sec-head">'
          + '<svg class="yc-sec-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor"'
          + ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
          + '<path d="M9 6l6 6-6 6"/></svg>'
          + '<h4 class="yc-sec-name">' + esc(g.name) + '</h4>'
          // Each section says where it stands on its own rather than
          // making the founder infer it from one number at the top.
          + '<span class="yc-sec-count" data-sec-count="' + gi + '"></span>'
          + '</summary>'
          + g.fields.map(fieldHtml).join('') + '</details>').join('');
      wire();
      paintProgress();
    }

    // One section is open: the first one that still wants something.
    //
    // Opening every unfinished section was the obvious rule and it is
    // the wrong one — on a form this empty that is all of them, and the
    // screen is exactly as long as it was before. Shut, the headers are
    // a contents page: eight names, each saying what it still wants,
    // all of it on one screen. The founder picks where to work instead
    // of scrolling past fifty questions to find out.
    //
    // A founder's own toggle always wins, and is remembered.
    // Settled once per render: every section asks for it, and the
    // answer runs f.get() over the whole form to work it out.
    let firstGap = -1;
    function findFirstGap() {
      const gs = groups();
      firstGap = -1;
      for (let i = 0; i < gs.length; i += 1) {
        if (countable(gs[i].fields).some((f) => !isFilled(f))) { firstGap = i; return; }
      }
    }

    function sectionOpen(g, gi) {
      const k = which + ':' + g.name;
      if (Object.prototype.hasOwnProperty.call(openState, k)) return !!openState[k];
      return gi === firstGap;
    }

    function countable(fields) {
      return fields.filter((f) => f.id !== 'founder_video_script');
    }

    function wire() {
      fieldsEl.querySelectorAll('.ycf-tab').forEach((b) => {
        b.addEventListener('click', () => { which = b.dataset.tab; render(); });
      });
      wireSections();
      fieldsEl.querySelectorAll('[data-f]').forEach((el) => {
        const ev = el.tagName === 'SELECT' ? 'change' : 'input';
        el.addEventListener(ev, () => {
          answers[el.dataset.f] = el.value;
          saveAnswers();
          const field = el.closest('.yc-field');
          if (field) {
            field.classList.toggle('is-empty', !el.value.trim());
            const chip = field.querySelector('.ycf-chip');
            if (chip && el.value.trim()) {
              chip.className = 'ycf-chip ycf-chip-typed';
              chip.textContent = FROM_LABEL.typed;
            }
            const def = allFields().find((f) => f.id === el.dataset.f);
            const cc = field.querySelector('.yc-char-count');
            if (cc && def && def.max) {
              cc.textContent = el.value.length + ' / ' + def.max + ' chars';
              cc.classList.toggle('over', el.value.length > def.max);
            }
          }
          paintProgress();
        });
      });
      fieldsEl.querySelectorAll('.yc-field-copy').forEach((btn) => {
        btn.addEventListener('click', () => {
          const field = btn.closest('.yc-field');
          const input = field && field.querySelector('[data-f]');
          const val = input ? input.value : '';
          const label = (field && field.dataset.ycLabel) || 'field';
          if (!val.trim()) { showToast('Nothing to copy yet'); return; }
          navigator.clipboard.writeText(val).then(() => {
            // Ticking the row is the whole trick: the founder is looking
            // at another tab most of the time and needs to find their
            // place again in one glance, not re-read the list.
            field.classList.add('done');
            btn.textContent = 'Copied';
            showToast('Copied — paste into YC\'s "' + label.slice(0, 48) + '"');
          }).catch(() => showToast('Copy failed — select the text manually'));
        });
      });
      fieldsEl.querySelectorAll('.ycf-rec').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!window.KaisoYcVideo) { showToast('Recording is not available in this browser'); return; }
          window.KaisoYcVideo.open(btn.dataset.rec, ctx.videoScript);
        });
      });
      fieldsEl.querySelectorAll('.ycf-save').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (window.KaisoYcVideo) window.KaisoYcVideo.download(btn.dataset.rec);
        });
      });
    }

    function wireSections() {
      const gs = groups();
      fieldsEl.querySelectorAll('.yc-section').forEach((d, gi) => {
        d.addEventListener('toggle', () => {
          if (!gs[gi]) return;
          openState[which + ':' + gs[gi].name] = d.open;
          saveOpen();
          paintAllBtn();
        });
      });
      const all = document.getElementById('ycAllBtn');
      if (all) {
        all.addEventListener('click', () => {
          // One state for the whole form, so the button is never
          // ambiguous: if anything is shut, this opens everything.
          const want = !!fieldsEl.querySelector('.yc-section:not([open])');
          fieldsEl.querySelectorAll('.yc-section').forEach((d, gi) => {
            d.open = want;
            if (gs[gi]) openState[which + ':' + gs[gi].name] = want;
          });
          saveOpen();
          paintAllBtn();
        });
      }
      paintAllBtn();
    }

    function paintAllBtn() {
      const all = document.getElementById('ycAllBtn');
      if (!all) return;
      const shut = fieldsEl.querySelectorAll('.yc-section:not([open])').length;
      all.textContent = shut ? 'Expand all' : 'Collapse all';
    }

    // Coverage is counted against YC's form, not against ours: the
    // denominator is every field on the tab you are looking at, and the
    // required ones are called out separately because they are the ones
    // that stop you submitting.
    function isFilled(f) {
      return f.type === 'record'
        ? !!(window.KaisoYcVideo && window.KaisoYcVideo.get(f.record))
        : !!String(valueOf(f).value).trim();
    }

    function paintProgress() {
      const defs = allFields().filter((f) => f.id !== 'founder_video_script');
      let done = 0, reqAll = 0, reqDone = 0;
      defs.forEach((f) => {
        const filled = isFilled(f);
        if (filled) done += 1;
        if (f.required) { reqAll += 1; if (filled) reqDone += 1; }
      });
      const pct = (defs.length ? (done / defs.length) * 100 : 0) + '%';
      const text = done + ' of ' + defs.length + ' answered'
        + (reqAll ? ' · ' + reqDone + '/' + reqAll + ' required' : '');

      const el = document.getElementById('ycProgressText');
      if (el) el.textContent = text;
      const bar = document.getElementById('ycProgressFill');
      if (bar) bar.style.width = pct;

      const cDone = document.getElementById('ycCoverDone');
      if (cDone) cDone.textContent = done + ' of ' + defs.length + ' answered';
      const cReq = document.getElementById('ycCoverReq');
      if (cReq) {
        const gap = reqAll - reqDone;
        cReq.textContent = !reqAll ? ''
          : gap ? gap + (gap === 1 ? ' required field still blank' : ' required fields still blank')
            : 'Every required field answered';
        cReq.className = gap ? 'ycf-gap' : 'ycf-ok';
      }
      const cFill = document.getElementById('ycCoverFill');
      if (cFill) cFill.style.width = pct;

      groups().forEach((g, gi) => {
        const slot = fieldsEl.querySelector('[data-sec-count="' + gi + '"]');
        if (!slot) return;
        const fs = countable(g.fields);
        if (!fs.length) { slot.textContent = ''; return; }
        const n = fs.filter(isFilled).length;
        const left = fs.length - n;
        // Closed, the header is all there is, so it carries the whole
        // story: how many are done and how many are still wanted.
        slot.textContent = left
          ? n + '/' + fs.length + ' · ' + left + ' left'
          : fs.length + '/' + fs.length + ' done';
        slot.classList.toggle('all-in', !left);
      });
    }

    function packToMarkdown() {
      const stamp = new Date().toISOString();
      let md = '# Y Combinator — ' + FORM.version + '\n\nPrepared with Kaiso · ' + stamp + '\n';
      [['Application', FORM.APPLICATION], ['Founder profile', FORM.PROFILE]].forEach((pair) => {
        md += '\n\n---\n\n# ' + pair[0] + '\n';
        pair[1].forEach((g) => {
          md += '\n## ' + g.name + '\n';
          g.fields.forEach((f) => {
            md += '\n### ' + f.label + (f.required ? ' *' : '') + '\n';
            if (f.hint) md += '_' + f.hint + '_\n\n';
            if (f.type === 'record') {
              const vid = window.KaisoYcVideo && window.KaisoYcVideo.get(f.record);
              md += vid
                ? '[recorded in KaizenOS — ' + vid.label + '. Download it and upload to YC.]\n'
                : '**NOT RECORDED** — ' + (f.limit || '') + '\n';
              return;
            }
            md += (String(valueOf(f).value).trim() || '**BLANK**') + '\n';
          });
        });
      });
      md += '\n---\nApply at ' + YC_APPLY_URL + '\n';
      return md;
    }

    // ── What the extension is handed ───────────────────────
    // The same answers the panel shows, flattened and labelled, because
    // the extension matches on YC's question text and the label is the
    // question. Three things are deliberately not in here:
    //
    //   · anything in NEVER_STORE — it travels as a name with no value,
    //     flagged sensitive, so the extension can say it skipped that one
    //     on purpose rather than appearing to have missed it;
    //   · videos, which no extension can type;
    //   · blanks, which would only teach the matcher to claim a box.
    function extensionPayload() {
      if (!ctx) ctx = buildCtx();
      const fields = [];
      [['application', FORM.APPLICATION], ['profile', FORM.PROFILE]].forEach((pair) => {
        pair[1].forEach((g) => {
          g.fields.forEach((f) => {
            // Ours, not YC's — the video teleprompter script is the
            // only one today. Offering it to the matcher put "Script ·
            // 60 seconds" in the founder's "couldn't find a box" list,
            // which is true and useless: there is no box.
            if (f.ours) return;

            // A video is not text, so it cannot travel in a payload of
            // strings — but dropping it silently was the worse bug. The
            // founder reads "48 answers ready to go across", sends them,
            // and has no reason to think the one field that sinks
            // applications was left behind. So the recording crosses as
            // a description with no bytes: enough for the extension to
            // find the right upload box, name the file, and say out loud
            // when there is no take to attach. The bytes themselves are
            // pulled from this tab later, only if an upload box is found.
            if (f.type === 'record') {
              const take = (window.KaisoYcVideo && window.KaisoYcVideo.get(f.record)) || null;
              fields.push({
                id: f.id, form: pair[0], section: g.name, label: f.label,
                value: '', sensitive: false, kind: 'video', record: f.record,
                required: !!f.required,
                have: !!(take && take.blob),
                bytes: take ? take.bytes : 0,
                secs: take ? take.seconds : 0,
                type: take && take.blob ? take.blob.type : '',
                name: f.record + '-video.' + ((take && take.ext) || 'webm'),
              });
              return;
            }
            if (NEVER_STORE.has(f.id)) {
              fields.push({ id: f.id, form: pair[0], section: g.name, label: f.label, value: '', sensitive: true });
              return;
            }
            const v = String(valueOf(f).value == null ? '' : valueOf(f).value).trim();
            if (!v) return;
            // yc is the name= of the box on YC's live form, or false
            // when YC does not ask this at all. manual means YC's form
            // takes it in a shape a single value cannot fill.
            fields.push({
              id: f.id, form: pair[0], section: g.name, label: f.label, value: v,
              sensitive: false, yc: f.yc === undefined ? null : f.yc,
              manual: f.manual || null,
            });
          });
        });
      });
      // v tells the extension how to read this. A payload sent before
      // the extension learned about recordings has no v and no video
      // descriptors, and the popup can say "send again" rather than
      // quietly behaving as though there were no video to attach.
      return { v: 2, version: FORM.version, at: new Date().toISOString(), fields };
    }

    function downloadMarkdown() {
      // Both tabs go in the file whichever one is on screen, because
      // the thing being carried to the other tab is the application,
      // not the view of it.
      const keep = which;
      const co = scrapeExec().company || FORM.intake().company_name || 'venture';
      const safe = String(co).replace(/[^a-zA-Z0-9가-힣一-龯_-]/g, '_').slice(0, 30);
      const dateStr = new Date().toISOString().slice(0, 10);
      const blob = new Blob([packToMarkdown()], { type: 'text/markdown;charset=utf-8' });
      which = keep;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'yc_application_' + safe + '_' + dateStr + '.md';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Whole application downloaded, blanks marked');
    }

    async function refresh() {
      const loading = window.KaisoLoader
        ? window.KaisoLoader.into(fieldsEl, 'Reading your session')
        : null;
      try {
        drafts = cachedDrafts();
        if (loading) loading.close();
        render();                                  // paint from the session at once
        const live = await fetchDraftsFromApi();   // then sharpen, if there is a backend
        if (live) { drafts = live; render(); }
      } catch (e) {
        if (loading) loading.close();
        if (!fieldsEl.children.length) {
          fieldsEl.innerHTML = '<p class="kp-sub">Could not build the form just now. Try again in a moment.</p>';
        }
      }
    }

    // ─ Apply mode ────────────────────────────────────────────
    // YC has no API and no prefill, so nothing can submit for the
    // founder. What it can do is stop being a page they have to leave:
    // the app narrows to a companion column beside the YC tab, the
    // answers sit in YC's own order, and each one is a tap and a paste.
    // The extension types into the form where it is installed, but this
    // stays the ground floor: it works in every browser, it cannot be
    // broken by YC moving a div, and it is what the founder falls back
    // to for every field the matcher could not place.
    function enterApplyMode() {
      document.body.classList.add('yc-apply');
      window.open(YC_APPLY_URL, '_blank', 'noopener,noreferrer');
    }
    function exitApplyMode() { document.body.classList.remove('yc-apply'); }

    document.getElementById('ycOpenApplyBtn')?.addEventListener('click', enterApplyMode);
    document.getElementById('ycExitApplyBtn')?.addEventListener('click', exitApplyMode);
    document.getElementById('ycDownloadMdBtn')?.addEventListener('click', downloadMarkdown);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('yc-apply')) exitApplyMode();
    });
    // A finished recording changes two rows and the meter, so the
    // screen says so rather than waiting to be reopened.
    window.addEventListener('kaiso:yc-video', () => { if (ctx) render(); });

    window.kaisoYc = {
      render: refresh,
      packToMarkdown,
      payload: extensionPayload,
      apply: enterApplyMode,
      exitApply: exitApplyMode,
      answers: () => answers,
    };
  })();
