  // ─── Forged assets — shared print + library open wiring ────────
  (function forgedAssets() {
    const FORGE_PANEL = {
      exec: 'exec', landing: 'landing', deck: 'deck',
      pitch: 'pitch', org: 'org', brand: 'brand',
    };

    document.querySelectorAll('.lib-item[data-output]').forEach((item) => {
      const btn = item.querySelector('.kbtn');
      if (!btn) return;
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        const panel = FORGE_PANEL[item.dataset.output];
        if (panel) {
          window.dispatchEvent(new CustomEvent('kaiso:open-forge', { detail: panel }));
        }
      });
    });

    // Popup print → Save as PDF (exec + deck).
    window.kaisoPrint = function (docEl, docTitle, printCSS) {
      if (!docEl) return false;
      let allCSS = '';
      for (const sheet of document.styleSheets) {
        try {
          for (const rule of sheet.cssRules || []) allCSS += rule.cssText + '\n';
        } catch (e) { /* cross-origin — skip */ }
      }
      const safeTitle = String(docTitle).replace(/[<>&"]/g, '');
      const popupHTML = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">'
        + '<title>' + safeTitle + '</title>'
        + '<style>' + allCSS + (printCSS || '') + '</style></head><body>'
        + docEl.outerHTML
        + '<scr' + 'ipt>'
        + 'window.addEventListener("load",function(){'
        + 'var go=function(){setTimeout(function(){window.print();},250);};'
        + 'if(document.fonts&&document.fonts.ready){document.fonts.ready.then(go);}else{setTimeout(go,500);}'
        + '});'
        + 'window.addEventListener("afterprint",function(){setTimeout(function(){window.close();},300);});'
        + '</scr' + 'ipt></body></html>';
      const popup = window.open('', '_blank', 'width=900,height=1200,resizable=yes,scrollbars=yes');
      if (!popup) return false;
      popup.document.open();
      popup.document.write(popupHTML);
      popup.document.close();
      popup.focus();
      return true;
    };

    const BASE_PRINT = `
      html, body { height: auto !important; overflow: visible !important;
        background: #ffffff !important; margin: 0; padding: 0;
        -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      body { display: block !important; padding: 28px;
        font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
      @media print { body { padding: 0; } }

      /* Where a claim came from, carried into the document itself.
         The panel shows it as a gold chip against the dark stage; on
         white paper the same fact is a quiet footnote beside the
         heading. An investor reading the PDF can trace the number --
         which is the whole reason the provenance is kept. */
      .doc-from {
        margin-left: 8px; font-size: 8.5px; font-weight: 500;
        font-style: italic; letter-spacing: 0.04em; text-transform: none;
        color: #8a7434 !important; white-space: nowrap;
      }
    `;

    // Every output declares its own page. Deliberately not in BASE_PRINT:
    // a second @page later in the sheet sets the paper but not the layout
    // width, so the landscape deck was laid out against a portrait page
    // and silently scaled to fit.
    const PAGE_A4 = `@media print { @page { size: A4; margin: 14mm; } }`;

    window.kaisoPrintStyles = {
      exec: BASE_PRINT + PAGE_A4 + `
        .exec-doc { background: #fff !important; border: none !important; max-width: 860px; margin: 0 auto;
          color: #1a1a1a !important; }
        .exec-banner-mark, .exec-eyebrow, .exec-sec-title, .es-val, .exec-foot-co { color: #8a6a1c !important; }
        .exec-co { color: #1a1a1a !important; }
        .exec-sec-body, .exec-tag { color: #2a2a2a !important; }
        .exec-sec-body b { color: #8a6a1c !important; }
        .exec-meta, .exec-dot, .exec-foot-contact, .exec-foot-mark { color: #666 !important; }
        .es-lbl { color: #555 !important; }
        .exec-stat { background: #faf7ed !important; border: 0.5px solid #d8c98f !important; }
        .exec-sec, .exec-band, .exec-foot, .exec-banner { break-inside: avoid; page-break-inside: avoid; }
      `,
      org: BASE_PRINT + PAGE_A4 + `
        .org-doc { background: #fff !important; border: none !important; max-width: 860px; margin: 0 auto; }
        .org-head { background: #faf7ed !important; border-bottom: 1px solid #d8c98f !important; }
        .org-eyebrow, .org-fn { color: #8a6a1c !important; }
        .org-co { color: #1a1a1a !important; }
        .org-sub, .org-who, .org-key { color: #555 !important; }
        .org-node { background: #fff !important; border-color: #d8c98f !important; }
        .org-node.open { background: transparent !important; }
        .org-node.gap { background: #fdf3e8 !important; border-color: #d09a5a !important; }
        .org-role { color: #1a1a1a !important; }
        .org-tag { color: #8a6a1c !important; border-color: #d8c98f !important; }
        .org-node.gap .org-tag { color: #a86a20 !important; border-color: #d09a5a !important; }
        .org-spine, .org-rail, .org-drop { background: #d8c98f !important; }
        /* every role's reasoning prints — the page is the handout */
        .org-detail { grid-template-rows: 1fr !important; }
        .org-detail-p { color: #333 !important; border-top-color: #e4dcc2 !important; }
        .org-key i { border-color: #d8c98f !important; background: #f3ecd8 !important; }
        .org-key.is-open i { background: transparent !important; }
        .org-key.is-gap i { border-color: #d09a5a !important; background: #fdf3e8 !important; }
        .org-branch, .org-node, .org-legend { break-inside: avoid; page-break-inside: avoid; }
      `,
      brand: BASE_PRINT + PAGE_A4 + `
        .brand-doc { background: #fff !important; border: none !important; max-width: 860px; margin: 0 auto; }
        .brand-head { background: #faf7ed !important; border-bottom: 1px solid #d8c98f !important; }
        .brand-eyebrow, .brand-lbl { color: #8a6a1c !important; }
        .brand-lock { border-color: #d8c98f !important; }
        .brand-note, .brand-lockup-note, .brand-voice-col li { color: #333 !important; }
        .brand-swatch, .brand-voice-col, .brand-type-row { border-color: #d8c98f !important; }
        .brand-swatch b, .brand-sample { color: #1a1a1a !important; }
        .brand-sample.body { color: #333 !important; }
        .brand-sample.caption, .brand-hex, .brand-spec { color: #555 !important; opacity: 1 !important; }
        .brand-voice-col.say b { color: #8a6a1c !important; }
        .brand-voice-col.avoid b { color: #a86a20 !important; }
        .brand-lock.on-dark { background: #10141c !important; }
        .brand-lock.on-dark .brand-mark { color: #f5f2ea !important; }
        .brand-lock.on-light .brand-mark { color: #10141c !important; }
        /* after .on-light, or the one-colour rule above would flatten the
           colour version into the version sitting next to it */
        .brand-lock.cw-color .brand-mark { color: var(--brand-accent, #FF3D6E) !important; }
        .mo-art { color: #10141c !important; }
        .brand-mark-opt { border-color: #d8c98f !important; background: #fff !important; }
        .brand-mark-opt.sel { background: #faf7ed !important; border-color: #8a6a1c !important; }
        .mo-meta b { color: #1a1a1a !important; }
        .mo-meta span { color: #555 !important; }
        .brand-mark-foot { background: #fdf3e8 !important; border-color: #d09a5a !important; }
        .brand-clear { color: #333 !important; }
        .brand-clear b { color: #a86a20 !important; }
        /* the download controls are chrome, not part of the document */
        .brand-mark-foot .kbtn, .brand-cw { display: none !important; }
        .brand-block, .brand-swatch, .brand-voice, .brand-lockups, .brand-mark-opt { break-inside: avoid; page-break-inside: avoid; }
      `,
      pitch: BASE_PRINT + PAGE_A4 + `
        .pitch-doc { background: #fff !important; border: none !important; max-width: 760px; margin: 0 auto; }
        .pitch-hero { background: #faf7ed !important; border-bottom: 1px solid #d8c98f !important; }
        .pitch-eyebrow, .pitch-dur { color: #8a6a1c !important; }
        .pitch-co { color: #1a1a1a !important; }
        .pitch-line { color: #2a2a2a !important; }
        .pitch-line em { color: #8a6a1c !important; }
        .pitch-body { color: #2a2a2a !important; }
        .pitch-when, .pitch-count, .pitch-foot { color: #666 !important; }
        .pitch-block { border-color: #d8c98f !important; }
        .pitch-block { break-inside: avoid; page-break-inside: avoid; }
      `,
      landing: BASE_PRINT + PAGE_A4 + `
        .land-doc { background: #fff !important; border: none !important; max-width: 860px; margin: 0 auto; }
        .land-hero { background: #faf7ed !important; border-bottom: 1px solid #d8c98f !important; }
        .land-logo, .land-lbl, .land-stat b { color: #8a6a1c !important; }
        .land-hero h1 { color: #111 !important; -webkit-text-fill-color: #111 !important;
          background: none !important; }
        .land-tag { color: #1a1a1a !important; }
        .land-feat b { color: #1a1a1a !important; }
        .land-stat span { color: #666 !important; }
        .land-body, .land-feat span { color: #2a2a2a !important; }
        .land-stat, .land-feat { background: #fff !important; border-color: #d8c98f !important; }
        .land-cta, .land-foot { color: #555 !important; }
        .land-cta .kbtn { border-color: #8a6a1c !important; color: #8a6a1c !important; background: #faf7ed !important; }
        .land-block, .land-feat, .land-stat { break-inside: avoid; page-break-inside: avoid; }
      `,
      // A deck prints as a handout: portrait, two slides to a page, each
      // slide a 16:9 card. Landscape was the obvious answer and it does
      // not work -- headless Chrome lays the page out at the PORTRAIT
      // width whatever `@page { size: A4 landscape }` says, then scales
      // the overflow down by 210/297 to fit. A minimal document of twelve
      // 297mm-wide blocks reproduces it: the slides come back 0.707 scale,
      // one and a half to a page, and four of the twelve fall off the end.
      // Laying out at the width Chrome is actually using avoids the scale
      // entirely, and every slide survives.
      deck: BASE_PRINT + PAGE_A4 + `
        .deck-doc { display: block !important; max-width: none; margin: 0; gap: 0 !important; }
        .deck-slide {
          box-sizing: border-box; width: 100%; aspect-ratio: 16 / 9 !important;
          min-height: 0 !important; height: auto !important;
          padding: 14mm 16mm !important; margin: 0 0 10mm !important;
          border: 0.5px solid #d8c98f !important; border-radius: 6px !important;
          background: #faf7ed !important; color: #1a1a1a !important;
          display: flex !important; flex-direction: column; justify-content: center;
          break-inside: avoid; page-break-inside: avoid; }
        .deck-slide:nth-of-type(2n) { page-break-after: always; }
        .deck-title { font-size: 21px !important; color: #111 !important; margin-bottom: 8px; }
        .deck-slide.cover .deck-title { font-size: 30px !important; }
        .deck-body { font-size: 11.5px !important; color: #333 !important; max-width: 62ch; }
        .deck-slide.cover .deck-body { font-size: 13px !important; max-width: none; }
        .deck-sub { font-size: 10.5px !important; color: #555 !important; }
        .deck-sub b { color: #8a6a1c !important; }
        .deck-eyebrow { font-size: 9px !important; }
        .deck-glyph { font-size: 16px !important; }
        .deck-eyebrow, .deck-glyph, .deck-cell b, .deck-num { color: #8a6a1c !important; opacity: 1 !important; }
        .deck-num { font-size: 9px !important; }
        .deck-cell, .deck-cell span { border-color: #d8c98f !important; background: #fff !important;
          font-size: 10.5px !important; color: #333 !important; opacity: 1 !important; }
        .deck-cell span { background: none !important; }
      `,
    };

    // Deploy-ready landing page — standalone HTML download.
    const LANDING_EXPORT_CSS = `
      *, *::before, *::after { box-sizing: border-box; margin: 0; }
      body {
        font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
        color: #1a1a1a; background: #ffffff; line-height: 1.5; -webkit-font-smoothing: antialiased;
      }
      /* The page is the width of the window: the hero bleeds and each
         section holds its own measure inside it. Capping the document
         made a landing page read as a document. */
      .land-doc { width: 100%; }
      .land-hero {
        text-align: center; padding: 40px 20px 36px;
        background: linear-gradient(180deg, #faf7ed 0%, #ffffff 100%);
        border-bottom: 1px solid #e8dfc8;
      }
      .land-logo {
        display: inline-block; font-size: 12px; letter-spacing: 0.28em; text-transform: uppercase;
        color: #8a6a1c; font-weight: 600; margin-bottom: 16px;
      }
      .land-hero h1 {
        font-size: clamp(28px, 5vw, 44px); font-weight: 700; color: #111;
        max-width: 900px; margin: 0 auto 12px; line-height: 1.15;
      }
      .land-tag { font-size: 17px; line-height: 1.55; color: #444; max-width: 560px; margin: 0 auto 28px; }
      .land-cta {
        display: inline-block; border-radius: 999px; padding: 14px 28px;
        font-size: 13px; font-weight: 600; letter-spacing: 0.04em; text-decoration: none;
        color: #140e04;
        background: linear-gradient(135deg, #e8c870, #c8a84e 60%, #8a7434);
        box-shadow: 0 8px 24px rgba(200, 168, 78, 0.35);
      }
      .land-cta:hover { filter: brightness(1.06); }
      .land-block { padding: 32px 24px; border-bottom: 1px solid #eee; max-width: 1128px; margin: 0 auto; }
      .land-lbl {
        font-size: 11px; letter-spacing: 0.22em; text-transform: uppercase;
        color: #8a6a1c; font-weight: 600; margin: 0 0 12px;
      }
      .land-body { font-size: 16px; line-height: 1.65; color: #333; max-width: 68ch; }
      .land-feats { display: grid; grid-template-columns: 1fr; gap: 16px; margin-top: 8px; }
      .land-feat {
        border: 1px solid #e8dfc8; border-radius: 14px; padding: 18px; background: #faf7ed;
      }
      .land-feat b { display: block; font-size: 14px; color: #111; margin-bottom: 8px; }
      .land-feat span { font-size: 14px; line-height: 1.55; color: #555; }
      .land-stats { display: flex; gap: 12px; flex-wrap: wrap; }
      .land-stat {
        flex: 1; min-width: 120px; text-align: center; padding: 18px 12px;
        border: 1px solid #e8dfc8; border-radius: 14px; background: #faf7ed;
      }
      .land-stat b { display: block; font-size: 26px; font-weight: 700; color: #8a6a1c; margin-bottom: 4px; }
      .land-stat span { font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: #666; }
      .land-foot { padding: 28px 24px; text-align: center; font-size: 13px; color: #888; }
      @media (min-width: 560px) {
        .land-feats { grid-template-columns: repeat(2, 1fr); }
      }
      @media (min-width: 900px) {
        .land-hero { padding: 72px 32px 64px; }
        .land-block { padding: 48px 32px; }
        .land-feats { grid-template-columns: repeat(4, 1fr); }
        .land-foot { padding: 36px 32px; }
      }
    `;

    window.kaisoExportLandingCode = function () {
      const doc = document.getElementById('landingPrintable');
      if (!doc) return false;

      const logo = doc.querySelector('.land-logo')?.textContent?.trim() || 'venture';
      const safeName = logo.replace(/[^a-zA-Z0-9가-힣一-龯_-]/g, '_').slice(0, 30);
      const dateStr = new Date().toISOString().slice(0, 10);
      const filename = 'kaiso_landing_' + safeName + '_' + dateStr + '.html';

      // Turn preview CTA span into a real link in the export.
      let bodyHtml = doc.innerHTML.replace(
        /<span class="land-cta">([^<]*)<\/span>/,
        '<a class="land-cta" href="#signup">$1</a>'
      );

      const pageTitle = logo.replace(/[<>&"]/g, '');
      const standaloneHTML = '<!DOCTYPE html>\n<html lang="en">\n<head>\n'
        + '<meta charset="utf-8">\n'
        + '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
        + '<title>' + pageTitle + ' — Landing Page</title>\n'
        + '<meta name="description" content="' + (doc.querySelector('.land-tag')?.textContent?.trim() || '').replace(/"/g, '&quot;') + '">\n'
        + '<style>' + LANDING_EXPORT_CSS + '</style>\n'
        + '</head>\n<body>\n<main class="land-doc">\n'
        + bodyHtml
        + '\n</main>\n<!-- Forged with Kaiso -->\n</body>\n</html>';

      const blob = new Blob([standaloneHTML], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      return true;
    };
  })();
