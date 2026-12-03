// ─── The two videos YC asks for ──────────────────────────────
// A one-minute founder video, and a demo of the product. They are the
// two fields that sink applications, not because they are hard but
// because they are the only ones you cannot do from the chair you are
// sitting in — you have to go and make something, and the deadline is
// in four hours.
//
// So they get made here. The camera is already in the browser, the
// script is already written from the session, and the thing YC wants
// is a file. Record, watch it back, keep it or do it again, download.
//
// It records locally and nothing is uploaded: the blob lives in this
// tab until the founder downloads it. That is a real limit of a
// prototype with no storage behind it, and the UI says so rather than
// implying a library that does not exist.
(function ycVideo() {
  'use strict';
  if (!window.MediaRecorder || !navigator.mediaDevices) return;

  var KINDS = {
    founder: {
      title: 'Founder video',
      sub: 'One minute, introducing the founders. YC watches this before reading a word.',
      cap: 60,
      source: 'camera',
      file: 'founder-video',
    },
    demo: {
      title: 'Demo video',
      sub: 'Up to three minutes showing how the product works. No intro, no slides — open it and do the thing.',
      cap: 180,
      source: 'screen',
      file: 'demo-video',
    },
  };
  var MAX_BYTES = 100 * 1024 * 1024;   // YC's stated limit on both

  var takes = {};          // kind -> { blob, url, seconds, bytes, label, ext }
  var el = null;           // the overlay, built once
  var stream = null;
  var rec = null;
  var chunks = [];
  var kind = null;
  var tick = null;
  var promptT = null;
  var elapsed = 0;

  // Browsers disagree about containers. Ask for the one YC is least
  // likely to argue with first, and say in the UI what we ended up
  // with rather than pretending it is always mp4.
  function pickType() {
    var want = [
      'video/mp4;codecs=avc1',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    for (var i = 0; i < want.length; i++) {
      if (MediaRecorder.isTypeSupported(want[i])) return want[i];
    }
    return '';
  }

  function extOf(mime) { return (mime || '').indexOf('mp4') !== -1 ? 'mp4' : 'webm'; }

  function clock(s) {
    var m = Math.floor(s / 60);
    return m + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  }

  function human(b) {
    if (b > 1048576) return (b / 1048576).toFixed(1) + ' MB';
    return Math.round(b / 1024) + ' KB';
  }

  function build() {
    el = document.createElement('div');
    el.className = 'ycvid';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.innerHTML =
      '<div class="ycvid-box">'
      + '<div class="ycvid-head">'
      + '<span class="tm-dot"></span>'
      + '<span class="ycvid-ttl"></span>'
      + '<span class="ycvid-state"></span>'
      + '<button class="fdock-act ycvid-x" type="button" aria-label="Close the recorder">'
      + '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">'
      + '<path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg></button>'
      + '</div>'
      + '<p class="ycvid-sub"></p>'
      + '<div class="ycvid-stage">'
      + '<video class="ycvid-v" playsinline muted></video>'
      + '<div class="ycvid-count"><span></span></div>'
      + '<div class="ycvid-timer"><i></i><b>0:00</b></div>'
      + '</div>'
      + '<div class="ycvid-prompt" hidden><div class="ycvid-prompt-inner"></div></div>'
      + '<div class="ycvid-err" hidden></div>'
      + '<div class="ycvid-bar">'
      + '<button class="kbtn primary ycvid-go" type="button">Record</button>'
      + '<button class="kbtn ycvid-stop" type="button" hidden>Stop</button>'
      + '<button class="kbtn ycvid-again" type="button" hidden>Record again</button>'
      + '<button class="kbtn primary ycvid-keep" type="button" hidden>Download for YC</button>'
      + '<span class="ycvid-meta"></span>'
      + '</div>'
      + '<p class="ycvid-foot">Recorded on this device and kept in this tab only. Download the file, then upload it on YC.</p>'
      + '</div>';
    document.body.appendChild(el);

    el.addEventListener('click', function (e) { if (e.target === el) close(); });
    q('.ycvid-x').addEventListener('click', close);
    q('.ycvid-go').addEventListener('click', start);
    q('.ycvid-stop').addEventListener('click', stop);
    q('.ycvid-again').addEventListener('click', function () { reset(); start(); });
    q('.ycvid-keep').addEventListener('click', function () { download(kind); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && el && el.classList.contains('on')) close();
    });
  }

  function q(sel) { return el.querySelector(sel); }

  function say(msg) {
    var box = q('.ycvid-err');
    box.hidden = !msg;
    box.textContent = msg || '';
  }

  function state(txt) { q('.ycvid-state').textContent = txt || ''; }

  // ── The teleprompter ────────────────────────────────────────
  // The script is already written and timed. Scrolling it at the pace
  // of the take is the difference between reading and performing, and
  // the founder keeps their eyes near the lens instead of on a phone
  // propped against a mug.
  function loadPrompt(script) {
    var box = q('.ycvid-prompt');
    var inner = q('.ycvid-prompt-inner');
    if (kind !== 'founder' || !script) { box.hidden = true; inner.textContent = ''; return; }
    box.hidden = false;
    inner.textContent = script;
    inner.style.transform = 'translateY(0)';
  }

  function runPrompt(seconds) {
    var box = q('.ycvid-prompt');
    var inner = q('.ycvid-prompt-inner');
    if (box.hidden) return;
    var over = Math.max(0, inner.scrollHeight - box.clientHeight);
    if (!over) return;
    var t0 = performance.now();
    cancelAnimationFrame(promptT);
    (function step(now) {
      var p = Math.min(1, (now - t0) / (seconds * 1000));
      inner.style.transform = 'translateY(' + (-over * p) + 'px)';
      if (p < 1 && rec && rec.state === 'recording') promptT = requestAnimationFrame(step);
    })(t0);
  }

  // ── Recording ───────────────────────────────────────────────
  async function getStream() {
    var cfg = KINDS[kind];
    if (cfg.source === 'screen') {
      var screen = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30 },
        audio: true,
      });
      // Screen capture rarely carries the voice. Add the microphone if
      // it is there, and carry on silently if it is not — a demo with
      // no narration still beats no demo.
      try {
        var mic = await navigator.mediaDevices.getUserMedia({ audio: true });
        mic.getAudioTracks().forEach(function (t) { screen.addTrack(t); });
      } catch (e) {}
      return screen;
    }
    return navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
      audio: true,
    });
  }

  async function start() {
    say('');
    var cfg = KINDS[kind];
    try {
      stream = await getStream();
    } catch (e) {
      say(e && e.name === 'NotAllowedError'
        ? (cfg.source === 'screen'
          ? 'Screen sharing was declined. Choose a window or tab when the browser asks.'
          : 'Camera and microphone access was declined. Allow them in the address bar, then try again.')
        : 'Could not reach the ' + (cfg.source === 'screen' ? 'screen' : 'camera') + ' on this device.');
      return;
    }

    var v = q('.ycvid-v');
    v.srcObject = stream;
    v.muted = true;
    v.controls = false;
    try { await v.play(); } catch (e) {}

    var mime = pickType();
    chunks = [];
    try {
      rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    } catch (e) {
      say('This browser will not record video. Try Chrome or Safari.');
      release();
      return;
    }
    rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = function () { finish(mime); };

    // Three seconds to sit up straight.
    await countdown(3);
    if (!stream) return;             // closed during the countdown

    elapsed = 0;
    paintTimer();
    rec.start(250);
    el.classList.add('recording');
    state('Recording');
    q('.ycvid-go').hidden = true;
    q('.ycvid-again').hidden = true;
    q('.ycvid-keep').hidden = true;
    q('.ycvid-stop').hidden = false;
    runPrompt(cfg.cap);

    tick = setInterval(function () {
      elapsed += 1;
      paintTimer();
      if (elapsed >= cfg.cap) stop();
    }, 1000);
  }

  function countdown(n) {
    return new Promise(function (done) {
      var box = q('.ycvid-count');
      var span = box.firstElementChild;
      box.classList.add('on');
      (function step() {
        if (!stream) { box.classList.remove('on'); done(); return; }
        span.textContent = n;
        span.style.animation = 'none';
        void span.offsetWidth;
        span.style.animation = '';
        n -= 1;
        if (n < 0) { box.classList.remove('on'); done(); return; }
        setTimeout(step, 1000);
      })();
    });
  }

  function paintTimer() {
    var cfg = KINDS[kind];
    q('.ycvid-timer b').textContent = clock(elapsed);
    q('.ycvid-timer i').style.width = Math.min(100, (elapsed / cfg.cap) * 100) + '%';
    el.classList.toggle('near', elapsed > cfg.cap - 10);
  }

  function stop() {
    clearInterval(tick);
    cancelAnimationFrame(promptT);
    if (rec && rec.state !== 'inactive') rec.stop();
  }

  function finish(mime) {
    el.classList.remove('recording');
    var type = (chunks[0] && chunks[0].type) || mime || 'video/webm';
    var blob = new Blob(chunks, { type: type });
    release();

    var old = takes[kind];
    if (old && old.url) URL.revokeObjectURL(old.url);

    var url = URL.createObjectURL(blob);
    takes[kind] = {
      blob: blob, url: url, seconds: elapsed, bytes: blob.size,
      ext: extOf(type),
      label: clock(elapsed) + ' · ' + human(blob.size) + ' · .' + extOf(type),
    };

    // Play it back. Nobody should upload a take they have not watched.
    var v = q('.ycvid-v');
    v.srcObject = null;
    v.src = url;
    v.muted = false;
    v.controls = true;

    state('Take ready');
    q('.ycvid-stop').hidden = true;
    q('.ycvid-again').hidden = false;
    q('.ycvid-keep').hidden = false;
    q('.ycvid-meta').textContent = takes[kind].label;

    if (blob.size > MAX_BYTES) {
      say('This take is ' + human(blob.size) + ' and YC caps uploads at 100 MB. Record a shorter one, or compress it before uploading.');
    } else if (extOf(type) !== 'mp4') {
      say('Saved as .' + extOf(type) + ' — what this browser records. If YC will not take it, convert to .mp4 first.');
    }

    window.dispatchEvent(new CustomEvent('kaiso:yc-video', { detail: { kind: kind } }));
  }

  function release() {
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    stream = null;
    rec = null;
  }

  function reset() {
    clearInterval(tick);
    cancelAnimationFrame(promptT);
    release();
    elapsed = 0;
    say('');
    state('');
    var v = q('.ycvid-v');
    v.pause();
    v.removeAttribute('src');
    v.srcObject = null;
    v.controls = false;
    v.muted = true;
    q('.ycvid-meta').textContent = '';
    q('.ycvid-go').hidden = false;
    q('.ycvid-stop').hidden = true;
    q('.ycvid-again').hidden = true;
    q('.ycvid-keep').hidden = true;
    paintTimer();
    var inner = q('.ycvid-prompt-inner');
    if (inner) inner.style.transform = 'translateY(0)';
  }

  function download(k) {
    var t = takes[k];
    if (!t) return;
    var a = document.createElement('a');
    a.href = t.url;
    a.download = KINDS[k].file + '.' + t.ext;
    a.click();
  }

  // ── Opening and closing ─────────────────────────────────────
  function open(k, script) {
    if (!KINDS[k]) return;
    if (!el) build();
    kind = k;
    var cfg = KINDS[k];
    q('.ycvid-ttl').textContent = cfg.title;
    q('.ycvid-sub').textContent = cfg.sub;
    q('.ycvid-go').textContent = cfg.source === 'screen' ? 'Choose a screen and record' : 'Record';
    reset();
    loadPrompt(script);

    // A take already in hand opens on the take, not on a blank camera.
    var had = takes[k];
    if (had) {
      var v = q('.ycvid-v');
      v.src = had.url;
      v.controls = true;
      v.muted = false;
      state('Take ready');
      q('.ycvid-go').hidden = true;
      q('.ycvid-again').hidden = false;
      q('.ycvid-keep').hidden = false;
      q('.ycvid-meta').textContent = had.label;
    }
    el.classList.add('on');
    document.body.classList.add('ycvid-open');
  }

  function close() {
    clearInterval(tick);
    cancelAnimationFrame(promptT);
    release();
    if (el) el.classList.remove('on');
    document.body.classList.remove('ycvid-open');
  }

  window.KaisoYcVideo = {
    open: open,
    close: close,
    download: download,
    get: function (k) { return takes[k] || null; },
    all: function () { return takes; },
  };
})();
