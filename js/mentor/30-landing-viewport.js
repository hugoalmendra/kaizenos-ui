  // ─── Landing page · desktop and phone preview ───────────────
  // The forged landing page is the one output that ships as a page
  // rather than as a document, so the founder has to be able to see
  // it the way a visitor would -- on both. The switch changes the
  // width of the preview column; the reflow itself is the CSS
  // container query in 23-landing-page-forge.css, so what appears at
  // phone width is the real narrow layout and not a scaled picture.
  //
  // The choice is remembered, because a founder who reviews on the
  // phone column reviews on it every time.
  (function landingViewport() {
    const panel = document.getElementById('panelLanding');
    const doc   = document.getElementById('landingPrintable');
    if (!panel || !doc) return;

    const stage   = doc.closest('.land-stage');
    const actions = panel.querySelector('.exec-actions');
    if (!stage || !actions) return;

    const KEY = 'kaiso.landvp';

    const icon = {
      desktop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">'
        + '<rect x="3" y="4.5" width="18" height="12" rx="2"/>'
        + '<path d="M9 20h6M12 16.5V20" stroke-linecap="round"/></svg>',
      phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">'
        + '<rect x="7" y="2.5" width="10" height="19" rx="2.4"/>'
        + '<path d="M10.8 5.2h2.4" stroke-linecap="round"/></svg>',
    };

    const group = document.createElement('div');
    group.className = 'land-vp';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', 'Preview width');
    group.innerHTML = '<span class="land-vp-lbl">Preview</span>'
      + '<button type="button" data-vp="desktop" aria-pressed="true">' + icon.desktop + 'Desktop</button>'
      + '<button type="button" data-vp="phone" aria-pressed="false">' + icon.phone + 'Phone</button>';
    actions.insertBefore(group, actions.firstChild);

    const buttons = Array.from(group.querySelectorAll('[data-vp]'));

    function apply(which) {
      stage.classList.toggle('is-phone', which === 'phone');
      buttons.forEach((b) => {
        const on = b.dataset.vp === which;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
      });
      try { localStorage.setItem(KEY, which); } catch (e) {}
    }

    buttons.forEach((b) => b.addEventListener('click', () => apply(b.dataset.vp)));

    let saved = 'desktop';
    try { saved = localStorage.getItem(KEY) === 'phone' ? 'phone' : 'desktop'; } catch (e) {}
    apply(saved);
  })();
