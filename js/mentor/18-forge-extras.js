  // ─── Elevator Pitch · Org Chart · Brand Kit — document behaviour ──
  // The three newer forged assets. Each one carries the interaction its
  // format implies: spoken copy is counted and copyable, the org chart
  // opens a role to explain it, the brand kit hands over hex values and
  // CSS tokens. Preview only — nothing here talks to a backend.
  (function forgeExtras() {
    const toastEl = document.getElementById('ktoast');
    let toastT;
    function toast(msg) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      clearTimeout(toastT);
      toastT = setTimeout(() => toastEl.classList.remove('show'), 2600);
    }

    function download(text, filename, mime) {
      const url = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    }

    // execCommand path covers file:// and any context where the async
    // clipboard is refused for want of user activation.
    function legacyCopy(text) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      return ok ? Promise.resolve() : Promise.reject(new Error('copy blocked'));
    }

    function copy(text) {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text).catch(() => legacyCopy(text));
      }
      return legacyCopy(text);
    }

    function ventureName() {
      const el = document.querySelector('.exec-co, .land-logo');
      return (el && el.textContent.trim()) || 'venture';
    }
    function slug(v) {
      return String(v).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'venture';
    }
    const today = () => new Date().toISOString().slice(0, 10);

    /* ── Elevator Pitch ──────────────────────────────────────────
       Counted rather than hard-coded: the word count is the thing a
       founder checks against the clock, so it has to follow the copy
       if the copy is ever re-cut. ~140 words per minute spoken. */
    const pitchDoc = document.getElementById('pitchPrintable');
    if (pitchDoc) {
      const WPM = 140;
      const blocks = Array.from(pitchDoc.querySelectorAll('.pitch-block'));

      const wordsIn = (el) => (el.textContent.trim().match(/\S+/g) || []).length;

      blocks.forEach((b) => {
        const words = Array.from(b.querySelectorAll('.pitch-body')).reduce((n, p) => n + wordsIn(p), 0);
        const secs = Math.round((words / WPM) * 60);
        const countEl = b.querySelector('.pitch-count');
        if (countEl) countEl.textContent = words + ' words · ~' + secs + 's spoken';
      });

      function pitchText() {
        const co = ventureName();
        const line = pitchDoc.querySelector('.pitch-line');
        const out = [co.toUpperCase() + ' — ELEVATOR PITCH', 'Forged by Kaiso · ' + today(), '', 'ONE LINE', line ? line.textContent.trim() : ''];
        blocks.forEach((b) => {
          const dur = b.querySelector('.pitch-dur');
          const when = b.querySelector('.pitch-when');
          out.push('', '');
          out.push((dur ? dur.textContent.trim().toUpperCase() : 'VERSION') + (when ? '  (' + when.textContent.trim() + ')' : ''));
          out.push('');
          Array.from(b.querySelectorAll('.pitch-body')).forEach((p, i, all) => {
            out.push(p.textContent.trim());
            if (i < all.length - 1) out.push('');
          });
        });
        return out.join('\n') + '\n';
      }

      document.getElementById('pitchCopyBtn')?.addEventListener('click', () => {
        copy(pitchText())
          .then(() => toast('Elevator pitch copied'))
          .catch(() => toast('Copy blocked — download the .txt instead'));
      });

      document.getElementById('pitchDownloadBtn')?.addEventListener('click', () => {
        download(pitchText(), 'kaiso_elevator_pitch_' + slug(ventureName()) + '_' + today() + '.txt', 'text/plain');
        toast('Elevator pitch downloaded');
      });
    }

    /* ── Org Chart ───────────────────────────────────────────────
       A role on its own is a job title; the reason it exists is the
       part an investor asks about. One node open at a time keeps the
       tree from reflowing under the cursor. */
    const orgDoc = document.getElementById('orgPrintable');
    if (orgDoc) {
      const nodes = Array.from(orgDoc.querySelectorAll('.org-node'));
      nodes.forEach((n) => {
        n.setAttribute('aria-expanded', 'false');
        n.addEventListener('click', () => {
          const open = !n.classList.contains('expanded');
          nodes.forEach((o) => {
            o.classList.toggle('expanded', o === n && open);
            o.setAttribute('aria-expanded', o === n && open ? 'true' : 'false');
          });
        });
      });
    }

    /* ── Brand Kit ───────────────────────────────────────────────
       Hex on click, and the whole palette as custom properties so a
       developer can paste it into a stylesheet without retyping six
       values from a PDF. */
    const brandDoc = document.getElementById('brandPrintable');
    if (brandDoc) {
      const swatches = Array.from(brandDoc.querySelectorAll('.brand-swatch'));
      swatches.forEach((sw) => {
        sw.addEventListener('click', () => {
          const hex = sw.dataset.hex || '';
          copy(hex)
            .then(() => {
              sw.classList.add('copied');
              const label = sw.querySelector('.brand-hex');
              if (label) {
                label.textContent = 'Copied';
                setTimeout(() => { label.textContent = hex; sw.classList.remove('copied'); }, 1200);
              }
              toast(hex + ' copied');
            })
            .catch(() => toast('Copy blocked in this browser'));
        });
      });

      /* Logo direction. The mark is generated as SVG rather than as a
         raster image: it has to recolour from the palette, stay sharp at
         a 16px favicon and open in Figma, none of which a PNG does. The
         founder picks a direction, the lockups follow, and the file that
         leaves is monochrome so it can be recoloured downstream. */
      const opts = Array.from(brandDoc.querySelectorAll('.brand-mark-opt'));
      // Every lockup slot, found by class rather than by id: there are four of
      // them now (two orientations x two grounds) and a fifth would otherwise
      // mean editing this file to keep it in step with the markup.
      const lockSlots = Array.from(brandDoc.querySelectorAll('.brand-lock .brand-mark'));
      let markName = 'waterline';

      function selectMark(btn) {
        markName = btn.dataset.mark || 'mark';
        const art = btn.querySelector('.mo-art svg');
        if (!art) return;
        opts.forEach((o) => {
          o.classList.toggle('sel', o === btn);
          o.setAttribute('aria-pressed', o === btn ? 'true' : 'false');
        });
        lockSlots.forEach((slot) => { slot.innerHTML = art.outerHTML; });
      }

      opts.forEach((btn) => btn.addEventListener('click', () => selectMark(btn)));

      /* currentColor only resolves inside a page; a standalone file needs a
         real value, so every colour here is read out of the palette.

         Read by a chain of token names, not one. This looked for `hull`
         alone, which is the sample kit in store/outputs and not this one —
         so it missed every time and quietly fell through to a hard-coded
         #10141C while the palette right below it said #0B0B0F. A kit whose
         exports use a colour that is not in its own palette is worse than
         one that fails loudly. */
      function swatch(tokens, fallback) {
        for (const t of tokens) {
          const el = brandDoc.querySelector('.brand-swatch[data-token="' + t + '"]');
          if (el && el.dataset.hex) return el.dataset.hex;
        }
        return fallback;
      }
      function inkHex() { return swatch(['hull', 'studio', 'ink', 'black'], '#10141C'); }
      function paperHex() { return swatch(['paper', 'cream', 'bone', 'white'], '#F4F1EA'); }
      function accentHex() {
        // Named first; otherwise the second swatch, since every kit leads with
        // its ground and puts the colour it is known for immediately after.
        const named = swatch(['neon', 'accent', 'primary', 'brand'], null);
        if (named) return named;
        const all = brandDoc.querySelectorAll('.brand-swatch');
        return (all[1] && all[1].dataset.hex) || '#FF3D6E';
      }

      /* ── Colourways ──────────────────────────────────────────────
         Full colour, one colour, reversed. The wordmark stays in ink in
         the colour version rather than taking the accent too: a word set
         in a bright accent stops being readable at the size a logo is
         actually read at, and the colour is the shape's job.

         Reversed is the only one that ships with a ground. A white logo
         on a transparent background is an invisible file — it looks empty
         in a file browser, in Slack and in half of every preview pane,
         and the founder concludes it failed to download. The rect is
         there to be deleted, and the file says so. */
      const COLOURWAYS = {
        color: { name: 'full-colour', label: 'Full colour',
                 mark: accentHex, word: inkHex, ground: null },
        mono: { name: 'one-colour', label: 'One colour',
                mark: inkHex, word: inkHex, ground: null },
        reverse: { name: 'reversed', label: 'Reversed',
                   mark: paperHex, word: paperHex, ground: inkHex },
      };
      let cwName = 'color';
      const cw = () => COLOURWAYS[cwName] || COLOURWAYS.color;

      // Padding around the ink in the reversed file only, so the mark is not
      // flush against the edge of its own ground. A quarter of the mark box,
      // which is the kit's own clear-space rule at this scale.
      const REV_PAD = 16;

      const cwOpts = Array.from(brandDoc.querySelectorAll('.cw-opt'));
      cwOpts.forEach((btn) => btn.addEventListener('click', () => {
        cwName = btn.dataset.cw || 'color';
        cwOpts.forEach((o) => {
          o.classList.toggle('sel', o === btn);
          o.setAttribute('aria-pressed', o === btn ? 'true' : 'false');
        });
        toast(cw().label + ' selected — downloads use it');
      }));

      // The accent belongs to the venture, so the stylesheet is told what it
      // is rather than carrying a hex that would follow every founder around.
      brandDoc.style.setProperty('--brand-accent', accentHex());
      function markBody(svgEl, ink) {
        return svgEl.outerHTML
          .replace(/\s*aria-hidden="true"/g, '')
          .replace(/currentColor/g, ink);
      }
      function xml(v) {
        return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      }

      /* The wordmark, not the venture's legal name. They are often not the
         same string — this kit's lockup reads UNSCRIPTED while the venture
         is Founders Unscripted — and a lockup file that disagrees with the
         lockup on screen is the kind of thing nobody notices until it is on
         something printed. ventureName() is the fallback, not the source. */
      function wordMark() {
        const el = brandDoc.querySelector('.brand-lock .brand-word');
        return ((el && el.textContent.trim()) || ventureName()).toUpperCase();
      }

      /* ── Lockups ─────────────────────────────────────────────────
         A founder gets asked for a wide mark and a square one in the
         same week, so both orientations are generated here from the
         one chosen direction. Generated rather than drawn twice: two
         hand-kept copies drift, and the one nobody looks at is the one
         that ships.

         Geometry is in lockup units with the mark as a 64 box, then
         scaled so the longest side is 512. The wordmark's width is
         estimated from its character count — the real advance widths
         live in a font file this has no way to read, and the text is
         meant to be outlined before the file is handed on anyway. */
      const MARK_BOX = 64;
      const LOCK_FONT = 'Bricolage Grotesque, Arial Black, Helvetica, sans-serif';
      const LOCK = {
        h: { name: 'horizontal', gap: 26, fs: 46, track: 0.06 },
        v: { name: 'vertical', gap: 22, fs: 34, track: 0.14 },
      };

      /* How wide is the word, really. Estimating it from a character count
         and an average advance clipped the wordmark out of its own viewBox —
         a heavy uppercase face is nothing like 0.6em a glyph, and the number
         would have been wrong again the moment the kit changed its type.
         getBBox measures the ink the browser just drew in the face the kit
         actually uses, so the box fits whatever the wordmark turns out to be.
         Returns the ink box relative to a baseline at y = 0, so `top` is
         negative: it is the cap line. */
      function measureWord(word, fs, ls) {
        const NS = 'http://www.w3.org/2000/svg';
        const probe = document.createElementNS(NS, 'svg');
        probe.setAttribute('style', 'position:absolute;left:-9999px;top:0;width:10px;height:10px;overflow:visible');
        const t = document.createElementNS(NS, 'text');
        t.setAttribute('x', '0');
        t.setAttribute('y', '0');
        t.setAttribute('font-family', LOCK_FONT);
        t.setAttribute('font-size', String(fs));
        t.setAttribute('font-weight', '700');
        t.setAttribute('letter-spacing', String(ls));
        t.textContent = word;
        probe.appendChild(t);
        document.body.appendChild(probe);
        let box = null;
        try { box = t.getBBox(); } catch (e) { box = null; }
        probe.remove();
        if (box && box.width) return { x: box.x, w: box.width, top: box.y, h: box.height };
        // Only reachable if the probe never laid out. Rough, but it keeps the
        // button working rather than handing back a file with no wordmark.
        return { x: 0, w: word.length * fs * 0.72, top: -fs * 0.72, h: fs * 0.72 };
      }

      const r1 = (n) => Math.round(n * 10) / 10;

      function lockupSvg(orient) {
        const sel = brandDoc.querySelector('.brand-mark-opt.sel .mo-art svg');
        if (!sel) return null;
        const cfg = LOCK[orient];
        const way = cw();
        const word = wordMark();
        const markInk = way.mark();
        const wordInk = way.word();
        const ground = way.ground ? way.ground() : null;
        const pad = ground ? REV_PAD : 0;
        const ls = Math.round(cfg.fs * cfg.track * 100) / 100;
        const m = measureWord(word, cfg.fs, ls);
        let w, h, markX, textX, baseline;

        // text-anchor stays at its default `start` in both orientations and
        // the centring is done here instead. An anchor of `middle` centres the
        // advance width, which carries the letter-spacing added after the last
        // glyph — enough to push a tracked wordmark visibly off centre.
        if (orient === 'h') {
          markX = 0;
          textX = MARK_BOX + cfg.gap - m.x;
          baseline = MARK_BOX / 2 - (m.top + m.h / 2);
          w = MARK_BOX + cfg.gap + m.w;
          h = MARK_BOX;
        } else {
          w = Math.max(MARK_BOX, m.w);
          markX = (w - MARK_BOX) / 2;
          textX = (w - m.w) / 2 - m.x;
          baseline = MARK_BOX + cfg.gap - m.top;
          h = MARK_BOX + cfg.gap + m.h;
        }

        // The ground, where there is one, is the whole box; the ink is inset
        // into it, so every colourway draws the same shapes at the same size.
        const boxW = w + pad * 2;
        const boxH = h + pad * 2;
        const scale = 512 / Math.max(boxW, boxH);
        const mark = markBody(sel, markInk).replace('<svg ',
          '<svg x="' + r1(markX + pad) + '" y="' + pad + '" width="' + MARK_BOX + '" height="' + MARK_BOX + '" ');

        return '<?xml version="1.0" encoding="UTF-8"?>\n'
          + '<!-- ' + word + ' \u2014 ' + cfg.name + ' lockup, ' + way.name + ', ' + markName + ' mark. -->\n'
          + '<!-- Direction, not a cleared trademark. -->\n'
          + colourNote(way, markInk, wordInk, ground)
          + '<!-- The wordmark is live text in the display face. Convert it to -->\n'
          + '<!-- outlines before this file leaves the building, or it falls back -->\n'
          + '<!-- to a system face wherever Bricolage Grotesque is not installed. -->\n'
          + '<svg xmlns="http://www.w3.org/2000/svg" width="' + Math.round(boxW * scale) + '"'
          + ' height="' + Math.round(boxH * scale) + '" viewBox="0 0 ' + r1(boxW) + ' ' + r1(boxH) + '"'
          + ' role="img" aria-label="' + xml(word) + '">\n'
          + '  <title>' + xml(word) + ' \u2014 ' + cfg.name + ' lockup, ' + way.name + '</title>\n'
          + (ground ? '  <rect width="' + r1(boxW) + '" height="' + r1(boxH) + '" fill="' + ground + '"/>\n' : '')
          + '  ' + mark + '\n'
          + '  <text x="' + r1(textX + pad) + '" y="' + r1(baseline + pad) + '" fill="' + wordInk + '"'
          + ' font-family="' + LOCK_FONT + '"'
          + ' font-size="' + cfg.fs + '" font-weight="700" letter-spacing="' + ls + '">'
          + xml(word) + '</text>\n'
          + '</svg>\n';
      }

      // Said in the file, because the file is what gets forwarded.
      function colourNote(way, markInk, wordInk, ground) {
        if (!ground) {
          return '<!-- ' + way.label + '. Transparent ground. Recolour by replacing -->\n'
            + '<!-- ' + markInk + (wordInk === markInk ? '' : ' and ' + wordInk) + '. -->\n';
        }
        return '<!-- ' + way.label + ' \u2014 ' + markInk + ' on ' + ground + '. The ground is a -->\n'
          + '<!-- plain rect so the file is visible on its own; delete it to place -->\n'
          + '<!-- this on another dark background. -->\n';
      }

      function downloadLockup(orient) {
        const svg = lockupSvg(orient);
        if (!svg) { toast('Pick a direction first'); return; }
        const cfg = LOCK[orient];
        const co = ventureName();
        download(svg,
          'kaiso_logo_' + cfg.name + '_' + slug(co) + '_' + markName + '_' + cw().name + '_' + today() + '.svg',
          'image/svg+xml');
        toast((cfg.name === 'horizontal' ? 'Horizontal' : 'Vertical')
          + ' lockup \u2014 ' + cw().label.toLowerCase());
      }

      document.getElementById('brandLockHBtn')?.addEventListener('click', () => downloadLockup('h'));
      document.getElementById('brandLockVBtn')?.addEventListener('click', () => downloadLockup('v'));

      document.getElementById('brandSvgBtn')?.addEventListener('click', () => {
        const sel = brandDoc.querySelector('.brand-mark-opt.sel .mo-art svg');
        if (!sel) { toast('Pick a direction first'); return; }
        const co = ventureName();
        const way = cw();
        const markInk = way.mark();
        const ground = way.ground ? way.ground() : null;
        // The mark is drawn in a 32 box, so the ground and the inset are
        // scaled to that rather than to the lockups' 64.
        const pad = ground ? REV_PAD / 2 : 0;
        const box = 32 + pad * 2;
        const art = markBody(sel, markInk)
          .replace('<svg ', '<svg x="' + pad + '" y="' + pad + '" width="32" height="32" ');
        const body = ground
          ? '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 '
            + box + ' ' + box + '">\n'
            + '  <rect width="' + box + '" height="' + box + '" fill="' + ground + '"/>\n'
            + '  ' + art + '\n</svg>\n'
          : markBody(sel, markInk).replace('<svg ',
              '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" ') + '\n';
        const svg = '<?xml version="1.0" encoding="UTF-8"?>\n'
          + '<!-- ' + co + ' \u2014 ' + markName + ' mark, ' + way.name + '. -->\n'
          + '<!-- Direction, not a cleared trademark. -->\n'
          + colourNote(way, markInk, markInk, ground)
          + body;
        download(svg,
          'kaiso_mark_' + slug(co) + '_' + markName + '_' + way.name + '_' + today() + '.svg',
          'image/svg+xml');
        toast('Mark downloaded \u2014 ' + way.label.toLowerCase());
      });

      document.getElementById('brandTokensBtn')?.addEventListener('click', () => {
        const co = ventureName();
        const lines = [
          '/* ' + co + ' — brand tokens */',
          '/* Forged by Kaiso · ' + today() + ' */',
          '',
          ':root {',
        ];
        swatches.forEach((sw) => {
          const name = (sw.querySelector('b') || {}).textContent || sw.dataset.token || 'color';
          lines.push('  --' + slug(co) + '-' + (sw.dataset.token || slug(name)) + ': ' + (sw.dataset.hex || '') + ';  /* ' + name.trim() + ' */');
        });
        lines.push('');
        lines.push('  --font-display: "Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif;');
        lines.push('  --font-body: "IBM Plex Sans", ui-sans-serif, system-ui, sans-serif;');
        lines.push('  --font-mono: "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace;');
        lines.push('}');
        download(lines.join('\n') + '\n', 'kaiso_brand_tokens_' + slug(co) + '_' + today() + '.css', 'text/css');
        toast('Brand tokens downloaded');
      });
    }
  })();
