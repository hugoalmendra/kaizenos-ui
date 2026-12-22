  // ─── The forge shell — a rail of assets, a document, Kaiso above it ─
  //
  // The assets used to open in the shared modal: you talked, a toast
  // said something was ready, you opened a 760px box over a blurred
  // backdrop, read it, dismissed it, and the screen looked exactly as
  // it had before. Nothing accumulated and the build happened where you
  // were not looking.
  //
  // So the layout belongs to them. A rail on the left carries every
  // asset and how far along it is, always visible, so the work in
  // progress is never something you have to go and find. Picking one
  // opens it as a column down the whole right side — a column rather
  // than an overlay, so opening a document narrows the room instead of
  // covering it, and closing it gives the room back. Kaiso and the
  // scribe are untouched in between.
  //
  // Each document is there from the first exchange as a skeleton and
  // fills in section by section as the nodes complete. The document is
  // the progress bar; there is no second one to read.
  (function forgeShell() {
    const stageEl = document.querySelector('.stage');
    if (!stageEl) return;

    // The blocks of each document that land one at a time. These are the
    // same structures the print styles and the provenance pass key on,
    // so a section is a section everywhere in the build.
    const ASSETS = [
      { key: 'pitch',   panel: 'panelPitch',   label: 'Elevator Pitch',    sel: '.pitch-block' },
      { key: 'exec',    panel: 'panelExec',    label: 'Executive Summary', sel: '.exec-banner, .exec-sec, .exec-band, .exec-foot' },
      { key: 'landing', panel: 'panelLanding', label: 'Landing Page',      sel: '.land-block' },
      { key: 'org',     panel: 'panelOrg',     label: 'Org Chart',         sel: '.org-node' },
      { key: 'brand',   panel: 'panelBrand',   label: 'Brand Kit',         sel: '.brand-block' },
      { key: 'deck',    panel: 'panelDeck',    label: 'Pitch Deck',        sel: '.deck-slide' },
    ];

    // ── Rail ─────────────────────────────────────────────────────
    const rail = document.createElement('aside');
    rail.className = 'krail';
    rail.id = 'kaisoRail';
    rail.setAttribute('aria-label', 'Your assets');
    rail.innerHTML =
      // No head at all. The wordmark above is the masthead, the count
      // below says what the list is, and the width is decided by what
      // the app is doing rather than by a control the user has to find
      // a reason to press.
      '<div class="krail-top" id="krailTop"></div>'
      + '<div class="krail-count" id="krailFoot"></div>'
      + '<div class="krail-list" id="krailList" role="list"></div>'
      + '<div class="krail-base" id="krailBase"></div>';

    // ── Document region ──────────────────────────────────────────
    const dock = document.createElement('section');
    dock.className = 'fdock';
    dock.id = 'forgeDock';
    dock.setAttribute('aria-label', 'Open asset');
    // One band, read left to right: what this is, then what you can do
    // with it, then the two controls that act on the window itself. The
    // close is last because it is the one you reach for without looking,
    // and the far right corner is where every window in the world puts
    // it. The panel's own Copy / Download row moves up into the middle
    // slot when the asset opens, so there is one row of controls here
    // instead of two stacked in different alignments.
    dock.innerHTML =
      '<div class="fdock-head">'
      + '<span class="tm-dot"></span>'
      + '<span class="fdock-title" id="fdockTitle">The Forge</span>'
      + '<span class="fdock-state" id="fdockState"></span>'
      + '<span class="fdock-gap"></span>'
      + '<div class="fdock-tools" id="fdockTools"></div>'
      + '<div class="fdock-ctl">'
      + '<button class="fdock-act" id="fdockRead" type="button" title="Read at full size" aria-label="Read at full size">'
      + '<svg class="fda-out" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
      + '<path d="M14 4h6v6"/><path d="M10 20H4v-6"/><path d="M20 4l-7 7"/><path d="M4 20l7-7"/></svg>'
      // The same control going the other way, so the icon never claims
      // to do what it has already done.
      + '<svg class="fda-in" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
      + '<path d="M20 10h-6V4"/><path d="M4 14h6v6"/><path d="M14 10l6-6"/><path d="M10 14l-6 6"/></svg></button>'
      + '<button class="fdock-act fdock-act-shut" id="fdockClose" type="button" title="Close" aria-label="Close this asset">'
      + '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">'
      + '<path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg></button>'
      + '</div>'
      + '</div>'
      + '<div class="fdock-stage" id="fdockStage"></div>';

    const veil = document.createElement('div');
    veil.className = 'fdock-veil';

    // On a phone the rail cannot lie down any more: it carries the
    // clock, the readiness grade and the account now, and a strip of
    // pills has nowhere to put those. It becomes a drawer instead.
    const railVeil = document.createElement('div');
    railVeil.className = 'krail-veil';
    const railOpen = document.createElement('button');
    railOpen.type = 'button';
    railOpen.className = 'krail-open';
    railOpen.id = 'krailOpen';
    railOpen.setAttribute('aria-label', 'Your assets and session');
    railOpen.innerHTML = '<span></span><span></span><span></span>';

    document.body.appendChild(veil);
    document.body.appendChild(railVeil);
    document.body.appendChild(railOpen);
    document.body.appendChild(rail);
    document.body.appendChild(dock);

    // The rail is here from the first frame, not from the first click.
    //
    // Its layout used to ride on `body.active` — the class the sigil
    // adds when Kaiso wakes. That tied two unrelated things together:
    // the awakening, which is a moment and should stay one, and the
    // room the assets live in, which is just the shape of the app. A
    // founder landing on the page saw a sigil on a starfield and no
    // sign that the product makes six documents.
    //
    // So the shape gets its own class and the ceremony keeps `active`.
    // Added here rather than in the markup because this module owns the
    // rail: if it ever bails above, nothing shifts over to make space
    // for a rail that was never built.
    document.body.classList.add('rail-on');

    const titleEl = dock.querySelector('#fdockTitle');
    const stateEl = dock.querySelector('#fdockState');
    const toolsEl = dock.querySelector('#fdockTools');
    const listEl = rail.querySelector('#krailList');
    const footEl = rail.querySelector('#krailFoot');

    // The session HUD moves into the rail. The nodes themselves are
    // moved rather than rebuilt, so every id the meters, the readiness
    // grade, the YC button and the account menu are wired to still
    // resolves — none of that code knows the furniture changed. The
    // empty rail it leaves behind goes with it.
    const hudTop = document.getElementById('hudTop');
    const readiness = document.getElementById('readiness');
    const tokenMeter = document.getElementById('tokenMeter');
    const accountBtn = document.getElementById('accountBtn');
    const topSlot = rail.querySelector('#krailTop');
    if (readiness) topSlot.appendChild(readiness);
    // The wheel indicator was a pill floating at the top centre of the
    // screen, which was the middle of Kaiso and is now the middle of a
    // document. It says where you are in the plan; readiness says how
    // fundable that is. They are the same question, so they sit
    // together, and it still opens the plan when clicked.
    const kosInd = document.getElementById('kosIndicator');
    if (kosInd) topSlot.appendChild(kosInd);
    const base = rail.querySelector('#krailBase');

    // One switch for the voice. It sits with the session rather than in
    // the scribe, because wanting Kaiso quiet is not a thing you only
    // want while the scribe is open — most often it is while you are
    // reading a document he just made.
    const voice = document.createElement('button');
    voice.type = 'button';
    voice.className = 'kvoice';
    voice.id = 'kaisoVoiceBtn';
    voice.innerHTML =
      '<span class="kvoice-ic" aria-hidden="true">'
      + '<svg viewBox="0 0 24 24"><path class="kv-on" d="M12 4.5v15M8 8v8M16 8v8M4.5 10.5v3M19.5 10.5v3" stroke-linecap="round"/>'
      + '<path class="kv-off" d="M12 9.5v5M8 11v2M16 11v2M4 4l16 16" stroke-linecap="round"/></svg>'
      + '</span>'
      + '<span class="kvoice-main">'
      + '<span class="kvoice-name">Kaiso</span>'
      + '<span class="kvoice-state" id="kaisoVoiceState">Listening</span>'
      + '</span>'
      + '<span class="kvoice-sw" aria-hidden="true"><i></i></span>';
    const voiceState = voice.querySelector('#kaisoVoiceState');
    function paintVoice() {
      const off = !!(window.KaisoVoice && window.KaisoVoice.isOff());
      voice.classList.toggle('off', off);
      voice.setAttribute('aria-pressed', off ? 'true' : 'false');
      voiceState.textContent = off ? 'Off' : 'Listening';
      voice.title = off
        ? 'Turn Kaiso back on — he will listen and speak again'
        : 'Turn Kaiso off — he will not speak or listen. The session keeps running and you can still type.';
      voice.setAttribute('aria-label', voice.title);
    }
    voice.addEventListener('click', () => {
      if (window.KaisoVoice) window.KaisoVoice.toggle();
      paintVoice();
    });
    window.addEventListener('kaiso:voice', paintVoice);
    paintVoice();
    base.appendChild(voice);

    if (tokenMeter) base.appendChild(tokenMeter);
    if (accountBtn) {
      const lbl = document.createElement('span');
      lbl.className = 'account-btn-lbl';
      lbl.textContent = 'Account';
      accountBtn.appendChild(lbl);
      base.appendChild(accountBtn);
    }
    if (hudTop && !hudTop.children.length) hudTop.remove();
    const docStage = dock.querySelector('#fdockStage');

    // ── Move the asset panels out of the modal ───────────────────
    // They keep their ids, so the print wiring, the Ask-Kaiso edit pass
    // and the document provenance pass all still find them.
    const live = [];
    ASSETS.forEach((a) => {
      const panel = document.getElementById(a.panel);
      if (!panel) return;
      panel.classList.add('fasset');
      docStage.appendChild(panel);
      const libItem = document.querySelector('.lib-item[data-output="' + a.key + '"]');
      const secs = Array.from(panel.querySelectorAll(a.sel));
      secs.forEach((s) => s.classList.add('fsec'));
      live.push({
        cfg: a, panel, secs,
        // The Copy / Download row. It belongs to the document, so it
        // travels with it: up into the title band while the document is
        // open, back into the panel when it is not.
        actions: panel.querySelector('.exec-actions'),
        need: Math.max(1, parseInt(libItem && libItem.dataset.need, 10) || 5),
        shown: 0, wasReady: false, row: null,
      });
    });
    if (!live.length) return;

    // ── Surfaces ─────────────────────────────────────────────────
    // A surface is a destination, not an asset: it takes the document
    // region whole and has no row in the rail, because the rail is a
    // list of things Kaiso is forging and this is not one of them. The
    // YC application is the first — it is a form the founder works
    // through, so it wants the width of the page and not a modal box
    // floating over the session.
    const SURFACES = {
      yc: { panel: 'panelYcApply', label: 'YC Application', state: 'Winter 2027' },
    };
    const surfaces = {};
    Object.keys(SURFACES).forEach((key) => {
      const cfg = SURFACES[key];
      const panel = document.getElementById(cfg.panel);
      if (!panel) return;
      panel.classList.add('fasset', 'fsurface');
      docStage.appendChild(panel);
      surfaces[key] = { cfg, panel };
    });

    // Where the pen is. A document that is 60% built looks finished if
    // the unbuilt part is below the fold, so the boundary gets a marker
    // that travels with it and says plainly that more is coming.
    const cursor = document.createElement('div');
    cursor.className = 'fforge-cursor';
    cursor.innerHTML = '<span class="ffc-dot"></span><span class="ffc-txt"></span>';
    const cursorTxt = cursor.querySelector('.ffc-txt');

    live.forEach((o) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'krow';
      row.setAttribute('role', 'listitem');
      row.dataset.key = o.cfg.key;
      row.title = o.cfg.label;
      row.innerHTML =
        '<span class="krow-ring"></span>'
        + '<span class="krow-main">'
        + '<span class="krow-name"></span>'
        + '<span class="krow-state"></span>'
        + '</span>';
      row.querySelector('.krow-name').textContent = o.cfg.label;
      row.addEventListener('click', () => {
        userPicked = true;
        focus(o.cfg.key);
        document.body.classList.remove('rail-out');   // the drawer has served
      });
      listEl.appendChild(row);
      o.row = row;
    });

    // ── State ────────────────────────────────────────────────────
    let exchanges = 0;
    let active = null;
    let userPicked = false;
    let dismissed = false;   // the asset column was closed on purpose

    function pctOf(o) { return Math.max(0, Math.min(100, Math.round((exchanges / o.need) * 100))); }

    function stateWord(pct) {
      return pct >= 100 ? 'Complete' : pct === 0 ? 'Not started' : 'Forging · ' + pct + '%';
    }

    function placeCursor(o) {
      const n = o.secs.length;
      if (o.shown > 0 && o.shown < n) {
        cursorTxt.textContent = 'Kaiso is forging section ' + (o.shown + 1) + ' of ' + n;
        o.secs[o.shown - 1].insertAdjacentElement('afterend', cursor);
      } else if (cursor.parentNode) {
        cursor.parentNode.removeChild(cursor);
      }
    }

    // Put an asset's action row back where it was authored, so nothing
    // downstream — print, provenance, the edit pass — meets a panel
    // whose buttons have gone missing.
    function homeActions(o) {
      if (!o.actions || o.actions.parentNode === o.panel) return;
      const head = o.panel.querySelector('.kp-head');
      o.panel.insertBefore(o.actions, head ? head.nextSibling : o.panel.firstChild);
    }

    // On a phone the band already carries the title and the drawer
    // button, and three groups of controls on one line is none of them
    // legible. There the document keeps its own Copy / Download row.
    const tight = window.matchMedia('(max-width: 900px)');
    function placeActions() {
      live.forEach((o) => {
        if (o.cfg.key !== active || tight.matches) { homeActions(o); return; }
        if (o.actions && o.actions.parentNode !== toolsEl) toolsEl.appendChild(o.actions);
      });
    }
    if (tight.addEventListener) tight.addEventListener('change', placeActions);
    else if (tight.addListener) tight.addListener(placeActions);

    function focus(key) {
      const o = live.find((x) => x.cfg.key === key);
      if (!o) return;
      // Picking an asset is leaving the account page, not opening a
      // document behind it.
      if (window.KaisoAccountPage) window.KaisoAccountPage.close();
      active = key;
      closeSurfaces();
      live.forEach((x) => {
        x.panel.classList.toggle('fasset-on', x === o);
        x.row.classList.toggle('active', x === o);
      });
      titleEl.textContent = o.cfg.label;
      stateEl.textContent = stateWord(pctOf(o));
      placeActions();
      docStage.scrollTop = 0;
      placeCursor(o);
      document.body.classList.add('asset-open');
    }

    // Closing gives the room back to Kaiso and takes the rail's
    // selection off, so nothing claims to be open when nothing is.
    function closeAsset() {
      dismissed = true;
      active = null;
      closeSurfaces();
      document.body.classList.remove('asset-open', 'fdock-read', 'yc-apply');
      live.forEach((x) => {
        x.panel.classList.remove('fasset-on');
        x.row.classList.remove('active');
        homeActions(x);
      });
      if (cursor.parentNode) cursor.parentNode.removeChild(cursor);
    }

    // Put the boundary that just moved where it can be seen.
    let scrollT = null;
    function frontier(sec, slow) {
      clearTimeout(scrollT);
      scrollT = setTimeout(() => {
        const r = sec.getBoundingClientRect();
        const s = docStage.getBoundingClientRect();
        // Anchor on the END of the section that just landed, not its
        // start: a tall section anchored at the top pushes the pen and
        // the ghost of the next one off the bottom of the view, which is
        // the whole thing we are trying to show.
        const want = docStage.scrollTop + (r.bottom - s.top) - s.height * 0.56;
        try { docStage.scrollTo({ top: Math.max(0, want), behavior: 'smooth' }); }
        catch (e) { docStage.scrollTop = Math.max(0, want); }
      }, slow ? 850 : 90);
    }

    function render() {
      let ready = 0;
      live.forEach((o) => {
        const pct = pctOf(o);
        const n = o.secs.length;
        const first = o.shown === 0;
        // Something is always on screen once the forge is running, so a
        // document reads as a document from the first exchange.
        const target = pct <= 0 ? 0 : Math.max(1, Math.round((n * pct) / 100));

        let landed = null;
        o.secs.forEach((sec, i) => {
          const was = !sec.classList.contains('fsec-skel');
          const now = i < target;
          sec.classList.toggle('fsec-skel', !now);
          if (now && !was) {
            sec.classList.remove('fsec-land');
            void sec.offsetWidth;   // reflow, so a section can land twice
            sec.classList.add('fsec-land');
            setTimeout(() => sec.classList.remove('fsec-land'), 1000);
            landed = sec;
          }
        });
        o.shown = target;

        if (o.cfg.key === active) {
          if (landed) frontier(landed, first);
          placeCursor(o);
          stateEl.textContent = stateWord(pct);
        }

        o.row.style.setProperty('--p', pct);
        o.row.classList.toggle('done', pct >= 100);
        o.row.querySelector('.krow-state').textContent = stateWord(pct);
        if (pct >= 100) {
          ready += 1;
          if (!o.wasReady) {
            o.wasReady = true;
            if (exchanges > 0) {
              o.row.classList.add('flare');
              setTimeout(() => o.row.classList.remove('flare'), 1700);
            }
          }
        }
      });
      footEl.innerHTML = '<b>' + ready + '</b> of ' + live.length + ' complete';
    }

    function bestFocus() {
      // Whatever is closest to landing without having landed — that is
      // the one worth watching. If everything is done, the last one done.
      const forging = live.filter((o) => pctOf(o) < 100).sort((a, b) => pctOf(b) - pctOf(a));
      return forging.length ? forging[0].cfg.key : live[live.length - 1].cfg.key;
    }

    let openSurfaceKey = null;

    function closeSurfaces() {
      Object.keys(surfaces).forEach((k) => surfaces[k].panel.classList.remove('fasset-on'));
      document.body.classList.remove('surface-open');
      openSurfaceKey = null;
    }

    // Opening a surface is leaving whatever document was open: one
    // thing at a time in the document region, the same as every asset.
    function openSurface(key) {
      const s = surfaces[key];
      if (!s) return false;
      if (window.KaisoAccountPage) window.KaisoAccountPage.close();
      document.body.classList.add('shell-on');
      dismissed = false;
      active = null;
      openSurfaceKey = key;
      live.forEach((x) => {
        x.panel.classList.remove('fasset-on');
        x.row.classList.remove('active');
        homeActions(x);
      });
      Object.keys(surfaces).forEach((k) => {
        surfaces[k].panel.classList.toggle('fasset-on', k === key);
      });
      if (cursor.parentNode) cursor.parentNode.removeChild(cursor);
      titleEl.textContent = s.cfg.label;
      stateEl.textContent = s.cfg.state || '';
      docStage.scrollTop = 0;
      document.body.classList.add('asset-open', 'surface-open');
      return true;
    }

    function open(key) {
      document.body.classList.add('shell-on');
      dismissed = false;
      if (key) { userPicked = true; focus(key); }
      else if (!active) focus(bestFocus());
    }

    // ── Controls ─────────────────────────────────────────────────
    railOpen.addEventListener('click', () => document.body.classList.toggle('rail-out'));
    railVeil.addEventListener('click', () => document.body.classList.remove('rail-out'));
    const readBtn = dock.querySelector('#fdockRead');
    readBtn.addEventListener('click', () => {
      const on = document.body.classList.toggle('fdock-read');
      const lbl = on ? 'Leave full size' : 'Read at full size';
      readBtn.title = lbl;
      readBtn.setAttribute('aria-label', lbl);
      readBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    dock.querySelector('#fdockClose').addEventListener('click', closeAsset);
    veil.addEventListener('click', () => document.body.classList.remove('fdock-read'));
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      // Out of the drawer, then read mode, then the document.
      if (document.body.classList.contains('rail-out')) document.body.classList.remove('rail-out');
      else if (document.body.classList.contains('fdock-read')) document.body.classList.remove('fdock-read');
      else if (document.body.classList.contains('asset-open')) closeAsset();
    });

    // ── Wiring ───────────────────────────────────────────────────
    window.addEventListener('kaiso:exchange', () => {
      exchanges += 1;
      // Which document is on screen has to be settled before the render,
      // because the render moves the pen and follows the build frontier,
      // and both of those are about the active document.
      document.body.classList.add('shell-on');
      // The column shows itself once, on the first thing there is to
      // show. After that it is the user's: a close is respected and the
      // rail is how you come back.
      if (openSurfaceKey) {
        render();
        return;
      }
      if (exchanges === 1) {
        if (!dismissed) open();
      } else if (!userPicked && !dismissed && active) {
        // Move on only once the one being watched has landed, so the
        // view never jumps away from a document mid-build.
        const cur = live.find((x) => x.cfg.key === active);
        const best = bestFocus();
        if (best !== active && (!cur || pctOf(cur) >= 100)) focus(best);
      }
      render();
    });

    window.KaisoForge = {
      open, close: closeAsset, focus, openSurface,
      surface: () => openSurfaceKey,
      keys: live.map((o) => o.cfg.key),
      surfaces: Object.keys(surfaces),
    };

    render();
  })();
