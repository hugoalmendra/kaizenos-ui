// ─── Rehearsal — say it out loud, and be told the truth ──────
//
// A written pitch is not a pitch. The elevator pitch document and the
// deck are both scripts for a thing that happens out of the founder's
// mouth, under time pressure, to somebody who is deciding whether to
// keep listening. Everything that goes wrong goes wrong there: the
// thirty-second version takes fifty-one seconds, the traction numbers
// get left out, the ask never arrives, and nine sentences begin with
// "so, basically".
//
// So the asset gets a rehearsal room. You pick a length, the cue card
// shows the beats rather than the script, and you talk. Kaiso listens,
// times it, and grades it against the document he wrote — which is the
// one honest answer key available, because it is the story the founder
// already agreed to.
//
// What is measured is measured, and what is not is said plainly. Time,
// pace, which beats landed, crutch phrases, hedging, whether the ask
// was spoken, how long the longest silence ran. Every number in the
// verdict is shown next to its target so the grade is never a black
// box, and the one thing the browser is bad at — hearing "um" — is
// labelled as a floor rather than a total.
//
// Nothing is uploaded. The recording lives in this tab so you can hear
// yourself back, and the scores persist so the fourth attempt can be
// compared with the first.
(function pitchPractice() {
  'use strict';
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;

  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var REP_KEY = 'kaiso_pitch_reps';
  var MAX_REPS = 24;

  // ── What gets rehearsed ──────────────────────────────────────
  // The three pitch lengths are the ones the document already writes,
  // so the drills read their targets off it rather than inventing a
  // second set of numbers. Slack is the window a listener will not
  // notice: five seconds either side of thirty is still thirty.
  var DRILLS = {
    p30: { mode: 'pitch', len: 30, label: '30 seconds', short: '30-second', target: 30, slack: 5, ask: false },
    p60: { mode: 'pitch', len: 60, label: '60 seconds', short: '60-second', target: 60, slack: 8, ask: true },
    p90: { mode: 'pitch', len: 90, label: '90 seconds', short: '90-second', target: 90, slack: 12, ask: true },
    deck: { mode: 'deck', label: 'The deck', perSlide: 18, slack: 7, ask: true },
  };

  // Sounds the browser will actually transcribe. Chrome drops most of
  // the "um"s before we ever see the text, so these are counted as a
  // floor and the footer says so.
  var FILLER = /\b(?:um+|uh+|erm+|em+|ah+|eh+)\b/gi;
  // Crutch phrases do come through, and they are the ones that make a
  // founder sound like they are still deciding what they think.
  var CRUTCH = /\b(?:you know|sort of|kind of|i mean|basically|actually|literally|obviously|essentially|right\?|like)\b/gi;
  // Hedging is different from a crutch: it is a claim being withdrawn
  // in the same breath it is made.
  var HEDGE = /\b(?:i think|i guess|i believe|maybe|perhaps|hopefully|probably|we hope|we're trying to|we are trying to|we should be able to|a little bit|somewhat|more or less)\b/gi;
  // The ask. Numbers in a spoken pitch are words, not digits — the
  // document writes "seven hundred and fifty thousand" because that is
  // what comes out of a mouth — so both forms count.
  var RAISE = /\b(?:raising|raise|seeking|looking to raise|closing)\b/i;
  var MONEY = /(?:\$\s?[\d,.]+|\b\d[\d,.]*\s?(?:k|m|bn?|million|billion|thousand)\b|\b(?:hundred|thousand|million|billion)\b)/i;

  var STOP = ('the a an and or but of to in on at for with from by as is are was were be been being that this these those it its '
    + 'we our us you your they their he she his her i me my not no so then than there here what which who whom whose when where '
    + 'how why all any both each few more most other some such only own same too very can will just do does did doing done have '
    + 'has had having would could should may might must shall about into over under again further once because while if else '
    + 'out up down off above below between through during before after one two three four five six seven eight nine ten get got '
    + 'make makes made take takes took come comes came go goes went say says said like also still even back way thing things '
    + 'every much many lot going really actually basically')
    .split(' ');
  var STOPSET = Object.create(null);
  STOP.forEach(function (w) { STOPSET[w] = 1; });

  var el = null;            // the overlay, built once
  var drill = null;         // the active DRILLS entry
  var drillKey = null;
  var cueMode = 'beats';    // beats | full | none
  var beats = [];           // the answer key for this drill
  var slides = [];          // deck mode: the cloned slide cues
  var slideAt = 0;
  var slideMarks = [];      // deck mode: seconds banked against each slide
  var markAt = 0;           // deck mode: the clock at the last slide move

  var stream = null;
  var rec = null;
  var chunks = [];
  var recog = null;
  var recogWanted = false;
  var heard = '';           // finalized transcript
  var interim = '';
  var elapsed = 0;
  var tick = null;
  var audioCtx = null;
  var analyser = null;
  var levelT = null;
  var quietRun = 0;         // frames of silence in the current run
  var quietMax = 0;         // longest silence, in frames
  var loudFrames = 0;
  var allFrames = 0;
  var noiseFloor = 0;
  var take = null;          // { url, bytes }
  var lastRep = null;

  var FRAME_MS = 100;

  // ── Small helpers ────────────────────────────────────────────
  function q(sel) { return el.querySelector(sel); }
  function clock(s) {
    var m = Math.floor(s / 60);
    return m + ':' + String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0');
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function human(b) {
    return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB';
  }
  // Over about a minute and a half, seconds stop being a quantity
  // anybody can picture.
  function gap(sec) {
    sec = Math.round(sec);
    return sec >= 90 ? clock(sec) : sec + ' second' + (sec === 1 ? '' : 's');
  }
  function count(text, re) {
    var m = String(text || '').match(re);
    return m ? m.length : 0;
  }
  // Loose stem so "founders" matches "founder" and "raised" matches
  // "raise". Nothing clever — just enough that a hit is not missed on
  // a plural.
  function stem(w) {
    return w.replace(/(?:ing|ed|es|s)$/, '');
  }
  function wordsOf(text) {
    return String(text || '').toLowerCase().replace(/[^a-z0-9'\s-]/g, ' ').split(/\s+/).filter(Boolean);
  }

  // ── Reading the answer key off the document ──────────────────
  // The terms worth checking are the ones the founder chose: names,
  // numbers, and the uncommon words. Stopwords and the company's own
  // name are dropped — the first because hitting "the" proves nothing,
  // the second because it is scored separately as the opening.
  function keyTerms(text, co) {
    var seen = Object.create(null);
    var out = [];
    var raw = String(text || '');
    var toks = raw.split(/\s+/);
    var coWords = Object.create(null);
    wordsOf(co).forEach(function (w) { coWords[stem(w)] = 1; });
    toks.forEach(function (tok) {
      var bare = tok.replace(/[^A-Za-z0-9'-]/g, '');
      if (!bare) return;
      var low = bare.toLowerCase();
      var st = stem(low);
      if (st.length < 4) return;
      if (STOPSET[low] || STOPSET[st]) return;
      if (coWords[st]) return;
      if (seen[st]) return;
      seen[st] = 1;
      // A capitalised word mid-sentence is a name, and a name is the
      // most specific thing in the paragraph.
      var proper = /^[A-Z]/.test(bare) && toks.indexOf(tok) > 0;
      out.push({ st: st, show: bare, weight: proper ? 2 : 1 });
    });
    // Rarest-first is not available without a corpus, so take the
    // longest and the proper nouns: both correlate with "specific".
    out.sort(function (a, b) { return (b.weight - a.weight) || (b.st.length - a.st.length); });
    return out.slice(0, 9);
  }

  function company() {
    var co = document.querySelector('.pitch-co, .exec-co');
    return co ? co.textContent.trim() : '';
  }

  // A beat is a paragraph — the unit the writer already chose. A drill
  // with one long paragraph gets split by sentence so the feedback can
  // point at a part of it rather than at all of it.
  function beatsFor(key) {
    var co = company();
    var out = [];
    if (DRILLS[key].mode === 'deck') {
      slides.forEach(function (s, i) {
        var title = s.el.querySelector('.deck-title');
        var body = Array.from(s.el.querySelectorAll('.deck-body, .deck-cell')).map(function (n) {
          return n.textContent.trim();
        }).join(' ');
        out.push({
          name: 'Slide ' + (i + 1) + ' · ' + (title ? title.textContent.trim() : ''),
          text: body,
          terms: keyTerms(body, co),
          slide: i,
        });
      });
      return out;
    }
    var block = document.querySelector('.pitch-block[data-pitch="' + DRILLS[key].len + '"]');
    if (!block) return out;
    var paras = Array.from(block.querySelectorAll('.pitch-body'));
    var chunksOf = [];
    if (paras.length > 1) {
      chunksOf = paras.map(function (p) { return p.textContent.trim(); });
    } else if (paras.length === 1) {
      var sent = paras[0].textContent.trim().split(/(?<=[.!?])\s+/);
      for (var i = 0; i < sent.length; i += 2) {
        chunksOf.push(sent.slice(i, i + 2).join(' '));
      }
    }
    chunksOf.forEach(function (t, i) {
      out.push({ name: 'Beat ' + (i + 1), text: t, terms: keyTerms(t, co), slide: -1 });
    });
    return out;
  }

  // ── Cue card ─────────────────────────────────────────────────
  // Reading the script aloud is not rehearsing, it is reading. The
  // default cue is the opening words of each beat and its numbers —
  // enough to remember the order, not enough to recite. The full text
  // is one click away for the first run, and "from memory" hides it.
  function cueHtml() {
    if (cueMode === 'none') {
      return '<p class="kreh-cue-none">No cue. Say it the way you would say it to somebody.</p>';
    }
    if (drill.mode === 'deck') {
      var s = slides[slideAt];
      return '<div class="kreh-cue-slide">' + (s ? s.el.outerHTML : '') + '</div>';
    }
    if (cueMode === 'full') {
      return beats.map(function (b) {
        return '<p class="kreh-cue-full">' + esc(b.text) + '</p>';
      }).join('');
    }
    return '<ol class="kreh-cue-beats">' + beats.map(function (b) {
      var open = b.text.split(/\s+/).slice(0, 7).join(' ');
      var nums = (b.text.match(/\b(?:[\d][\d,.]*|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion)\b/gi) || [])
        .slice(0, 4).join(' · ');
      return '<li><b>' + esc(open) + '…</b>'
        + (nums ? '<span>' + esc(nums) + '</span>' : '') + '</li>';
    }).join('') + '</ol>';
  }

  function paintCue() {
    q('.kreh-cue').innerHTML = cueHtml();
  }

  // ── Building the room ────────────────────────────────────────
  function build() {
    el = document.createElement('div');
    el.className = 'kreh';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.innerHTML =
      '<div class="kreh-box">'
      + '<div class="kreh-head">'
      + '<span class="tm-dot"></span>'
      + '<span class="kreh-ttl"></span>'
      + '<span class="kreh-state"></span>'
      + '<button class="fdock-act kreh-x" type="button" aria-label="Close the rehearsal">'
      + '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">'
      + '<path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg></button>'
      + '</div>'
      + '<p class="kreh-sub"></p>'
      + '<div class="kreh-pick">'
      + '<div class="kreh-drills" role="group" aria-label="What to rehearse"></div>'
      + '<div class="kreh-cueopt" role="group" aria-label="Cue card">'
      + '<span class="kreh-cueopt-lbl">Cue</span>'
      + '<button type="button" data-cue="beats">Beats</button>'
      + '<button type="button" data-cue="full">Full text</button>'
      + '<button type="button" data-cue="none">From memory</button>'
      + '</div>'
      + '</div>'
      + '<div class="kreh-cue"></div>'
      + '<div class="kreh-pips" hidden></div>'
      + '<div class="kreh-meter">'
      + '<div class="kreh-bar-track"><i></i><u></u></div>'
      + '<b>0:00</b><em></em>'
      + '</div>'
      + '<div class="kreh-wave" aria-hidden="true"><s></s><s></s><s></s><s></s><s></s><s></s><s></s><s></s><s></s></div>'
      + '<div class="kreh-live"><span class="kreh-live-lbl">Heard</span><span class="kreh-live-txt"></span></div>'
      + '<div class="kreh-count"><span></span></div>'
      + '<div class="kreh-card"></div>'
      + '<div class="kreh-reps"></div>'
      + '<div class="kreh-err" hidden></div>'
      + '<div class="kreh-bar">'
      + '<button class="kbtn primary kreh-go" type="button">Start</button>'
      + '<button class="kbtn kreh-back" type="button" hidden>Back</button>'
      + '<button class="kbtn kreh-next" type="button" hidden>Next slide</button>'
      + '<button class="kbtn kreh-stop" type="button" hidden>Done</button>'
      + '<button class="kbtn kreh-again" type="button" hidden>Again</button>'
      + '<audio class="kreh-audio" controls hidden></audio>'
      + '<span class="kreh-meta"></span>'
      + '</div>'
      + '<p class="kreh-foot">Heard on this device and kept in this tab only — nothing is uploaded. '
      + 'Browsers drop most "um"s before the transcript reaches us, so the filler count is a floor, not a total.</p>'
      + '</div>';
    document.body.appendChild(el);

    el.addEventListener('click', function (e) { if (e.target === el) close(); });
    q('.kreh-x').addEventListener('click', close);
    q('.kreh-go').addEventListener('click', start);
    q('.kreh-stop').addEventListener('click', stop);
    q('.kreh-next').addEventListener('click', nextSlide);
    q('.kreh-back').addEventListener('click', prevSlide);
    q('.kreh-again').addEventListener('click', function () { setup(drillKey); });
    q('.kreh-cueopt').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-cue]');
      if (!b) return;
      cueMode = b.dataset.cue;
      paintCueOpt();
      paintCue();
    });
    q('.kreh-drills').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-drill]');
      if (b) setup(b.dataset.drill);
    });
    document.addEventListener('keydown', function (e) {
      if (!el || !el.classList.contains('on')) return;
      if (e.key === 'Escape') {
        // In native fullscreen the browser's own Escape is leaving
        // fullscreen, not leaving the rehearsal. Closing the room on
        // the same keystroke threw away the take.
        if (document.fullscreenElement) return;
        close();
        return;
      }
      if (!el.classList.contains('is-live') || !drill || drill.mode !== 'deck') return;

      // A button already under the finger takes Space itself. Without
      // this the Next button both clicked and fired the handler, and
      // one press jumped two slides.
      var onBtn = e.target && e.target.closest && e.target.closest('button');

      // What a presentation clicker sends, and what everybody's hands
      // already know: arrows, page keys, space.
      var fwd = e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown'
        || (e.code === 'Space' && !onBtn);
      var back = e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp';
      if (!fwd && !back) return;
      e.preventDefault();
      goSlide(fwd ? 1 : -1);
    });
  }

  // ── Fullscreen ───────────────────────────────────────────────
  // A deck rehearsed in a 760px box is not a deck rehearsal. The slide
  // should be the size it will be in the room, and the browser's own
  // furniture should be out of the way while the founder is presenting.
  //
  // The layout does not depend on this working: the deck room fills the
  // window either way, and native fullscreen only removes the chrome on
  // top. So a refusal, an unsupported browser or the founder pressing
  // Escape costs nothing and the run carries on.
  function goFull() {
    if (!drill || drill.mode !== 'deck') return;
    if (document.fullscreenElement || !el.requestFullscreen) return;
    try {
      var p = el.requestFullscreen();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  function dropFull() {
    if (!document.fullscreenElement || !document.exitFullscreen) return;
    try {
      var p = document.exitFullscreen();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }

  function say(msg) {
    var box = q('.kreh-err');
    box.hidden = !msg;
    box.textContent = msg || '';
  }
  function state(txt) { q('.kreh-state').textContent = txt || ''; }
  function phase(p) {
    el.classList.remove('is-setup', 'is-live', 'is-done');
    el.classList.add('is-' + p);
    el.classList.toggle('is-deck', !!drill && drill.mode === 'deck');
  }

  function paintCueOpt() {
    Array.from(el.querySelectorAll('.kreh-cueopt button')).forEach(function (b) {
      b.classList.toggle('on', b.dataset.cue === cueMode);
      b.setAttribute('aria-pressed', b.dataset.cue === cueMode ? 'true' : 'false');
    });
    q('.kreh-cueopt').hidden = drill && drill.mode === 'deck';
  }

  function paintDrills() {
    var keys = drill.mode === 'deck' ? ['deck'] : ['p30', 'p60', 'p90'];
    q('.kreh-drills').innerHTML = keys.map(function (k) {
      return '<button type="button" data-drill="' + k + '"'
        + (k === drillKey ? ' class="on"' : '') + '>'
        + esc(DRILLS[k].label) + '</button>';
    }).join('');
    q('.kreh-drills').hidden = keys.length < 2;
  }

  // ── Setup ────────────────────────────────────────────────────
  function setup(key) {
    teardown();
    drillKey = key;
    drill = DRILLS[key];
    if (drill.mode === 'deck') readSlides();
    beats = beatsFor(key);
    slideAt = 0;
    slideMarks = [];
    markAt = 0;
    heard = '';
    interim = '';
    elapsed = 0;
    take = null;
    lastRep = null;
    say('');
    state('');
    q('.kreh-ttl').textContent = drill.mode === 'deck' ? 'Rehearse the deck' : 'Rehearse the pitch';
    q('.kreh-sub').textContent = drill.mode === 'deck'
      ? slides.length + ' slides · ' + clock(targetOf()) + ' target, about ' + drill.perSlide
        + ' seconds a slide. Arrow keys, space or the buttons move you through it, '
        + 'forwards and back; Kaiso times each slide separately.'
      : 'Say the ' + drill.short + ' version out loud. Kaiso times it, listens for the beats '
        + 'you wrote, and grades it against the document.';
    q('.kreh-card').innerHTML = '';
    q('.kreh-live-txt').textContent = '';
    q('.kreh-meta').textContent = '';
    var a = q('.kreh-audio');
    a.hidden = true;
    a.removeAttribute('src');
    q('.kreh-pips').hidden = drill.mode !== 'deck';
    q('.kreh-go').hidden = false;
    q('.kreh-go').textContent = drill.mode === 'deck' ? 'Start the run' : 'Start';
    q('.kreh-stop').hidden = true;
    q('.kreh-next').hidden = true;
    q('.kreh-back').hidden = true;
    q('.kreh-again').hidden = true;
    paintDrills();
    paintCueOpt();
    paintCue();
    paintMeter();
    paintPips();
    paintReps();
    phase('setup');
  }

  function readSlides() {
    slides = Array.from(document.querySelectorAll('#panelDeck .deck-slide')).map(function (n) {
      // Cloned, so the rehearsal cue is the forged slide itself and
      // cannot drift from it, and so nothing done here touches the
      // document the founder is going to send.
      var c = n.cloneNode(true);
      c.classList.remove('fsec', 'in');
      return { el: c };
    });
  }

  function targetOf() {
    return drill.mode === 'deck' ? drill.perSlide * Math.max(1, slides.length) : drill.target;
  }
  function slackOf() {
    return drill.mode === 'deck' ? Math.round(targetOf() * 0.15) : drill.slack;
  }

  // ── The run ──────────────────────────────────────────────────
  async function start() {
    say('');
    goFull();
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false },
      });
    } catch (e) {
      say(e && e.name === 'NotAllowedError'
        ? 'Microphone access was declined. Allow it in the address bar, then start again.'
        : 'Could not reach a microphone on this device.');
      return;
    }

    listen();
    meterStart();

    chunks = [];
    try {
      var mime = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
      rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = keepTake;
    } catch (e) { rec = null; }   // a run without playback still scores

    phase('live');
    await countdown(3);
    if (!stream) return;          // closed during the countdown

    heard = '';
    interim = '';
    elapsed = 0;
    slideAt = 0;
    slideMarks = [];
    markAt = 0;
    paintCue();
    paintPips();
    paintMeter();
    if (rec) { try { rec.start(250); } catch (e) {} }
    startRecog();

    state('Listening');
    q('.kreh-go').hidden = true;
    q('.kreh-again').hidden = true;
    q('.kreh-stop').hidden = false;
    q('.kreh-next').hidden = drill.mode !== 'deck';
    q('.kreh-back').hidden = drill.mode !== 'deck';
    if (drill.mode === 'deck') paintMove();

    var cap = targetOf() * 2 + 15;   // nobody learns anything after this
    tick = setInterval(function () {
      elapsed += 1;
      paintMeter();
      if (elapsed >= cap) stop();
    }, 1000);
  }

  // Put the time just spent against the slide it was spent on. Called
  // on every move and once more when the run ends, so the marks always
  // sum to the elapsed clock however much the founder went back and
  // forth.
  function bankSlide() {
    if (!drill || drill.mode !== 'deck') return;
    var spent = Math.max(0, elapsed - markAt);
    slideMarks[slideAt] = (slideMarks[slideAt] || 0) + spent;
    markAt = elapsed;
  }

  function goSlide(dir) {
    if (!el.classList.contains('is-live') || drill.mode !== 'deck') return;
    var to = slideAt + dir;
    if (to < 0) return;                              // already at the first
    if (to >= slides.length) { stop(); return; }     // forward off the end is done
    bankSlide();
    slideAt = to;
    paintCue();
    paintPips();
    paintMove();
  }

  function nextSlide() { goSlide(1); }
  function prevSlide() { goSlide(-1); }

  function paintMove() {
    var next = q('.kreh-next');
    var back = q('.kreh-back');
    if (next) {
      next.textContent = slideAt >= slides.length - 1
        ? 'Last slide · finish'
        : 'Next slide · ' + (slideAt + 2) + ' of ' + slides.length;
    }
    // Going back is only meaningful once there is something behind you,
    // and a dead control is worse than a disabled one.
    if (back) back.disabled = slideAt === 0;
  }

  function countdown(n) {
    return new Promise(function (done) {
      var box = q('.kreh-count');
      var span = box.firstElementChild;
      box.classList.add('on');
      (function step() {
        if (!stream) { box.classList.remove('on'); done(); return; }
        span.textContent = n > 0 ? n : 'Go';
        span.style.animation = 'none';
        void span.offsetWidth;
        span.style.animation = '';
        n -= 1;
        if (n < -1) { box.classList.remove('on'); done(); return; }
        setTimeout(step, n < 0 ? 450 : 1000);
      })();
    });
  }

  // ── Transcript ───────────────────────────────────────────────
  // Recognition drops out on its own every so often; while the run is
  // live it gets put back. The text is only ever used for counting and
  // matching, never shown as a record of what was said.
  function listen() {
    if (!SR) return;
    recog = new SR();
    recog.continuous = true;
    recog.interimResults = true;
    try { recog.lang = (window.kaiso && window.kaiso.cfg && window.kaiso.cfg.voiceLang) || 'en-GB'; } catch (e) {}
    recog.onresult = function (ev) {
      var live = '';
      for (var i = ev.resultIndex; i < ev.results.length; i += 1) {
        var r = ev.results[i];
        if (r.isFinal) heard += ' ' + r[0].transcript;
        else live += r[0].transcript;
      }
      interim = live;
      var txt = (heard + ' ' + interim).trim();
      q('.kreh-live-txt').textContent = txt.split(/\s+/).slice(-16).join(' ');
    };
    recog.onend = function () {
      if (recogWanted) { try { recog.start(); } catch (e) {} }
    };
    recog.onerror = function (ev) {
      if (ev && ev.error === 'not-allowed') recogWanted = false;
    };
  }
  function startRecog() {
    if (!recog) return;
    recogWanted = true;
    try { recog.start(); } catch (e) {}
  }
  function stopRecog() {
    recogWanted = false;
    if (recog) { try { recog.stop(); } catch (e) {} }
  }

  // ── Level meter, silence and talk time ───────────────────────
  // The analyser is the only honest source for dead air: the
  // transcript cannot tell a pause from a word it failed to catch.
  function meterStart() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
      var src = audioCtx.createMediaStreamSource(stream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      src.connect(analyser);
    } catch (e) { analyser = null; return; }

    var buf = new Uint8Array(analyser.fftSize);
    var bars = Array.from(el.querySelectorAll('.kreh-wave s'));
    quietRun = 0; quietMax = 0; loudFrames = 0; allFrames = 0;
    // Start the floor high and let it fall to whatever the room is.
    // Priming it on the first half-second was wrong: that half-second
    // is the countdown, and a founder who starts early, or a fan that
    // kicks in later, moved the floor somewhere it could not come back
    // from. Falling fast and rising slowly tracks the gaps in speech,
    // which is where the room is actually audible.
    noiseFloor = 1;

    levelT = setInterval(function () {
      analyser.getByteTimeDomainData(buf);
      var sum = 0;
      for (var i = 0; i < buf.length; i += 1) {
        var v = (buf[i] - 128) / 128;
        sum += v * v;
      }
      var rms = Math.sqrt(sum / buf.length);

      noiseFloor = rms < noiseFloor ? rms : (noiseFloor * 0.9995 + rms * 0.0005);
      var gate = Math.max(noiseFloor * 3, 0.012);

      if (el.classList.contains('is-live') && !q('.kreh-count').classList.contains('on')) {
        allFrames += 1;
        if (rms > gate) {
          loudFrames += 1;
          quietRun = 0;
        } else {
          quietRun += 1;
          if (quietRun > quietMax) quietMax = quietRun;
        }
      }

      var h = Math.min(1, rms * 7);
      bars.forEach(function (b, i) {
        var j = Math.abs(i - 4) / 4;
        b.style.transform = 'scaleY(' + Math.max(0.08, h * (1 - j * 0.55)) + ')';
      });
    }, FRAME_MS);
  }

  function meterStop() {
    clearInterval(levelT);
    levelT = null;
    if (audioCtx) { try { audioCtx.close(); } catch (e) {} }
    audioCtx = null;
    analyser = null;
  }

  function paintMeter() {
    var t = targetOf();
    var sl = slackOf();
    q('.kreh-meter b').textContent = clock(elapsed);
    q('.kreh-meter em').textContent = 'target ' + clock(t) + ' ±' + sl + 's';
    var track = q('.kreh-bar-track');
    track.querySelector('i').style.width = Math.min(100, (elapsed / (t + sl)) * 100) + '%';
    track.querySelector('u').style.left = (t / (t + sl)) * 100 + '%';
    el.classList.toggle('near', elapsed > t - 5 && elapsed <= t + sl);
    el.classList.toggle('over', elapsed > t + sl);
  }

  function paintPips() {
    var box = q('.kreh-pips');
    if (drill.mode !== 'deck') return;
    box.innerHTML = slides.map(function (s, i) {
      var cls = i === slideAt ? 'now' : ((slideMarks[i] || i < slideAt) ? 'done' : '');
      return '<span class="' + cls + '" title="Slide ' + (i + 1) + '"></span>';
    }).join('');
  }

  // ── Stopping ─────────────────────────────────────────────────
  function stop() {
    clearInterval(tick);
    tick = null;
    // The verdict is a reading task, not a presentation.
    dropFull();
    if (el.classList.contains('is-live')) bankSlide();
    stopRecog();
    meterStop();
    if (rec && rec.state !== 'inactive') rec.stop();
    else { release(); verdict(); }
  }

  function keepTake() {
    var type = (chunks[0] && chunks[0].type) || 'audio/webm';
    var blob = new Blob(chunks, { type: type });
    release();
    if (take && take.url) URL.revokeObjectURL(take.url);
    take = { url: URL.createObjectURL(blob), bytes: blob.size };
    var a = q('.kreh-audio');
    a.src = take.url;
    a.hidden = false;
    q('.kreh-meta').textContent = clock(elapsed) + ' · ' + human(blob.size);
    verdict();
  }

  function release() {
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    stream = null;
    rec = null;
  }

  function teardown() {
    clearInterval(tick);
    tick = null;
    stopRecog();
    meterStop();
    if (rec && rec.state !== 'inactive') { try { rec.stop(); } catch (e) {} }
    release();
  }

  // ── The grade ────────────────────────────────────────────────
  // Every part carries what was measured and what it was measured
  // against, so the number is auditable. A part that could not be
  // measured scores nothing and says why rather than quietly assuming
  // the best.
  function score() {
    var text = (heard + ' ' + interim).trim();
    var toks = wordsOf(text);
    var words = toks.length;
    var mins = Math.max(1 / 60, elapsed / 60);
    var wpm = Math.round(words / mins);
    var t = targetOf();
    var sl = slackOf();
    var parts = [];
    var hasText = !!SR && words >= 8;

    // Time — the whole reason the drill has a name.
    var off = elapsed - t;
    var timeScore = Math.abs(off) <= sl ? 1 : Math.max(0, 1 - (Math.abs(off) - sl) / t);
    parts.push({
      key: 'time', label: 'Time', weight: drill.mode === 'deck' ? 18 : 22, got: timeScore,
      value: clock(elapsed), want: clock(t) + ' ±' + sl + 's',
      note: Math.abs(off) <= sl
        ? 'Landed in the window.'
        : (off > 0
          ? 'Ran ' + gap(off) + ' long. '
            + (drill.mode === 'deck' ? 'The room runs out whether you are finished or not.'
              : 'The lift doors open whether you are finished or not.')
          : 'Came in ' + gap(-off) + ' short — there was time you did not use.'),
    });

    // Which beats landed, judged against the document Kaiso wrote.
    var covered = [];
    var missed = [];
    var covScore = 0;
    if (hasText) {
      var tset = Object.create(null);
      toks.forEach(function (w) { tset[stem(w)] = 1; });
      var sum = 0;
      beats.forEach(function (b) {
        if (!b.terms.length) { covered.push(b); return; }
        var hit = 0, tot = 0;
        b.terms.forEach(function (tm) {
          tot += tm.weight;
          if (tset[tm.st]) hit += tm.weight;
        });
        var frac = tot ? hit / tot : 1;
        b.frac = frac;
        sum += Math.min(1, frac / 0.6);
        if (frac >= 0.4) covered.push(b); else missed.push(b);
      });
      covScore = beats.length ? sum / beats.length : 0;
    }
    parts.push({
      key: 'cover', label: 'Beats that landed', weight: drill.mode === 'deck' ? 26 : 30, got: covScore,
      value: hasText ? covered.length + ' of ' + beats.length : '—',
      want: 'all ' + beats.length,
      dead: !hasText, ok: hasText && !missed.length,
      note: !hasText
        ? 'Not measured — nothing was transcribed on this run.'
        : (missed.length
          ? 'Thin or absent: ' + missed.slice(0, 3).map(function (b) { return b.name; }).join(', ')
            + (missed.length > 3 ? ' and ' + (missed.length - 3) + ' more' : '') + '.'
          : 'Every beat you wrote came out of your mouth.'),
    });

    // Pace. Under 120 reads as hesitant, over 175 as a founder who has
    // been told they have thirty seconds and has decided to use them
    // all at once.
    var paceScore = 0;
    if (hasText) {
      paceScore = wpm >= 125 && wpm <= 170 ? 1
        : Math.max(0, 1 - Math.abs(wpm - 147) / 90);
    }
    parts.push({
      key: 'pace', label: 'Pace', weight: drill.mode === 'deck' ? 12 : 14, got: paceScore,
      value: hasText ? wpm + ' wpm' : '—', want: '125–170 wpm', dead: !hasText,
      note: !hasText ? 'Not measured — no transcript.'
        : (wpm > 170 ? 'Rushing. The numbers are the first thing a listener loses at this speed.'
          : wpm < 125 ? 'Slow enough that a listener starts composing their next question.'
            : 'Comfortable to follow.'),
    });

    // Crutch phrases and hedging, counted per minute so a 90-second run
    // is not punished for being longer.
    var crutch = count(text, CRUTCH) + count(text, FILLER);
    var crutchRate = crutch / mins;
    var crutchScore = hasText ? Math.max(0, 1 - crutchRate / 9) : 0;
    parts.push({
      key: 'crutch', label: 'Crutch phrases', weight: drill.mode === 'deck' ? 10 : 12, got: crutchScore,
      value: hasText ? crutch + ' · ' + crutchRate.toFixed(1) + '/min' : '—',
      want: 'under 2/min', dead: !hasText, ok: hasText && crutchRate < 2.25,
      note: !hasText ? 'Not measured — no transcript.'
        : (crutch === 0 ? 'Clean.' : crutchRate < 2.25 ? 'Few enough that nobody counts them.'
          : 'Enough of these and the content stops being what is heard.'),
    });

    var hedge = count(text, HEDGE);
    var hedgeScore = hasText ? Math.max(0, 1 - hedge / 4) : 0;
    parts.push({
      key: 'hedge', label: 'Hedging', weight: drill.mode === 'deck' ? 6 : 8, got: hedgeScore,
      value: hasText ? String(hedge) : '—', want: 'none', dead: !hasText,
      note: !hasText ? 'Not measured — no transcript.'
        : (hedge === 0 ? 'Nothing withdrawn.'
          : '"I think" and "maybe" take the claim back in the same breath you make it.'),
    });

    // The opening. A listener decides whether to keep listening inside
    // the first sentence, and the company's name belongs in it.
    var co = company();
    var openScore = 0;
    var openWords = 0;
    if (hasText && co) {
      var first = toks.slice(0, 25);
      // The longest token in the name is the one that identifies it:
      // "Unscripted", not "Founders". Matching the generic half scored
      // a founder for saying the word "founder".
      var coStems = wordsOf(co).map(stem).filter(function (w) { return w.length > 2; });
      coStems.sort(function (a, b) { return b.length - a.length; });
      var mark = coStems[0];
      var at = -1;
      for (var i = 0; i < first.length && at < 0; i += 1) {
        if (mark && stem(first[i]) === mark) at = i;
      }
      openWords = at;
      openScore = at < 0 ? 0 : at <= 8 ? 1 : Math.max(0, 1 - (at - 8) / 12);
    }
    parts.push({
      key: 'open', label: 'Opening', weight: 8, got: openScore,
      value: !hasText || !co ? '—' : (openWords < 0 ? 'name not said' : 'word ' + (openWords + 1)),
      want: 'name by word 8', dead: !hasText || !co,
      note: !hasText || !co ? 'Not measured.'
        : (openWords < 0 ? 'You never said the company’s name. Thirty seconds, and the listener still cannot look it up.'
          : openWords <= 8 ? 'Named it straight away.'
            : 'It took ' + (openWords + 1) + ' words to say who you are.'),
    });

    // The ask, where the drill is long enough to carry one.
    if (drill.ask) {
      var asked = hasText && RAISE.test(text) && MONEY.test(text);
      parts.push({
        key: 'ask', label: 'The ask', weight: drill.mode === 'deck' ? 12 : 8,
        got: asked ? 1 : 0, value: hasText ? (asked ? 'stated' : 'missing') : '—',
        want: 'amount, out loud', dead: !hasText,
        note: !hasText ? 'Not measured — no transcript.'
          : (asked ? 'The number was spoken.'
            : 'No amount. A pitch that does not ask for anything is a nice conversation.'),
      });
    }

    // Deck only: whether the time was spread or spent on slide two.
    if (drill.mode === 'deck' && slideMarks.length) {
      var lo = Math.max(6, drill.perSlide - drill.slack);
      var hi = drill.perSlide + drill.slack;
      var inBand = slideMarks.filter(function (s) { return s >= lo && s <= hi; }).length;
      var long = [];
      var rushed = [];
      slideMarks.forEach(function (s, i) {
        if (s > hi) long.push(i + 1);
        if (s < lo) rushed.push(i + 1);
      });
      parts.push({
        key: 'spread', label: 'Time per slide', weight: 16,
        got: slideMarks.length ? inBand / slideMarks.length : 0,
        value: inBand + ' of ' + slideMarks.length + ' in band',
        want: lo + '–' + hi + 's each',
        note: (long.length ? 'Ran long on ' + long.slice(0, 4).join(', ') + '. ' : '')
          + (rushed.length ? 'Skated over ' + rushed.slice(0, 4).join(', ') + '.' : '')
          || 'Evenly paced across the deck.',
      });
    }

    // Dead air, from the microphone rather than the transcript.
    if (allFrames > 10) {
      var quietSec = (quietMax * FRAME_MS) / 1000;
      var talk = Math.round((loudFrames / allFrames) * 100);
      var deadScore = quietSec <= 2 ? 1 : Math.max(0, 1 - (quietSec - 2) / 6);
      parts.push({
        key: 'dead', label: 'Longest silence', weight: 8, got: deadScore,
        value: quietSec.toFixed(1) + 's · talking ' + talk + '%',
        want: 'under 2s',
        note: quietSec <= 2 ? 'No gap a listener would notice.'
          : (/^[80]/.test(quietSec.toFixed(1)) ? 'An ' : 'A ')
            + quietSec.toFixed(1) + '-second gap is long enough for somebody to look at their phone.',
      });
    }

    var wsum = parts.reduce(function (a, p) { return a + p.weight; }, 0);
    var total = Math.round(parts.reduce(function (a, p) { return a + p.weight * p.got; }, 0) / wsum * 100);
    return { parts: parts, total: total, words: words, wpm: wpm, text: text, hasText: hasText };
  }

  // The same letters the readiness meter uses, because a founder
  // should not have to hold two grading scales in their head.
  var BANDS = [
    { min: 88, grade: 'A+', verdict: 'Ready for the room' },
    { min: 78, grade: 'A', verdict: 'Investor-ready' },
    { min: 66, grade: 'B', verdict: 'Nearly there' },
    { min: 52, grade: 'C', verdict: 'Taking shape' },
    { min: 34, grade: 'D', verdict: 'Rough' },
    { min: 0, grade: 'F', verdict: 'Run it again' },
  ];
  function bandOf(n) {
    for (var i = 0; i < BANDS.length; i += 1) if (n >= BANDS[i].min) return BANDS[i];
    return BANDS[BANDS.length - 1];
  }

  function verdict() {
    var s = score();
    var band = bandOf(s.total);
    lastRep = {
      at: Date.now(), drill: drillKey, label: drill.label,
      seconds: elapsed, target: targetOf(), total: s.total, grade: band.grade,
      words: s.words, wpm: s.hasText ? s.wpm : null,
    };
    saveRep(lastRep);

    // The notes are the three weakest parts that were actually
    // measured, in weight order. Nobody acts on nine notes.
    var notes = s.parts
      .filter(function (p) { return !p.dead && !p.ok && p.got < 0.75; })
      .sort(function (a, b) { return (a.got - b.got) || (b.weight - a.weight); })
      .slice(0, 3);
    var wins = s.parts.filter(function (p) { return !p.dead && p.got >= 0.9; });

    q('.kreh-card').innerHTML =
      '<div class="kreh-grade">'
      + '<div class="kreh-gl"><b>' + band.grade + '</b><span>' + s.total + '<i>/100</i></span></div>'
      + '<div class="kreh-gv"><b>' + esc(band.verdict) + '</b>'
      + '<span>' + esc(drill.label) + ' · ' + clock(elapsed)
      + (s.hasText ? ' · ' + s.words + ' words' : '') + '</span></div>'
      + '</div>'
      + (notes.length
        ? '<ul class="kreh-notes">' + notes.map(function (p) {
          return '<li><b>' + esc(p.label) + '</b>' + esc(p.note) + '</li>';
        }).join('') + '</ul>'
        : '<p class="kreh-clean">Nothing to correct on this run. Do it once more without the cue card.</p>')
      + (wins.length
        ? '<p class="kreh-wins">Held up: ' + wins.map(function (p) { return esc(p.label.toLowerCase()); }).join(' · ') + '.</p>'
        : '')
      + '<table class="kreh-table"><tbody>'
      + s.parts.map(function (p) {
        var pct = Math.round(p.got * 100);
        return '<tr' + (p.dead ? ' class="dead"' : '') + '>'
          + '<th>' + esc(p.label) + '</th>'
          + '<td class="kreh-v">' + esc(p.value) + '</td>'
          + '<td class="kreh-w">' + esc(p.want) + '</td>'
          + '<td class="kreh-s"><i style="width:' + pct + '%"></i></td>'
          + '</tr>';
      }).join('')
      + '</tbody></table>'
      + (!SR
        ? '<p class="kreh-nosr">This browser will not transcribe speech, so only time and silence were measured. '
          + 'Chrome or Safari will grade the words too.</p>'
        : '');

    state('Graded');
    q('.kreh-stop').hidden = true;
    q('.kreh-next').hidden = true;
    q('.kreh-back').hidden = true;
    q('.kreh-again').hidden = false;
    q('.kreh-again').textContent = 'Run it again';
    phase('done');
    paintReps();
    speak(band, notes);
    askKaiso(s, band);

    window.dispatchEvent(new CustomEvent('kaiso:rehearsal', {
      detail: { drill: drillKey, total: s.total, grade: band.grade, seconds: elapsed },
    }));
  }

  // Kaiso says the headline if his voice is on. One sentence — the
  // founder has just stopped talking and does not want a lecture.
  function speak(band, notes) {
    if (!window.speechSynthesis) return;
    if (window.KaisoVoice && window.KaisoVoice.isOff()) return;
    try {
      var line = band.grade + '. ' + band.verdict + '.'
        + (notes.length ? ' ' + notes[0].note : '');
      var u = new SpeechSynthesisUtterance(line);
      var v = window.kaiso && window.kaiso.pickedVoice && window.kaiso.pickedVoice();
      if (v) u.voice = v;
      u.lang = (window.kaiso && window.kaiso.cfg && window.kaiso.cfg.voiceLang) || 'en-GB';
      u.rate = 0.98;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  /*
   * Tier B — a real read of the words, when the harness is there:
   *   POST {cfg.apiUrl}/api/pitch-review
   *   Body: { drill, transcript, seconds, target, source, metrics }
   *   Response: { notes: ["…"], line: "…" }
   * It is added below the measured table and labelled as Kaiso's own
   * read, because it is judgement rather than measurement. Nothing
   * about the grade moves: a model's opinion does not get to overrule
   * a stopwatch.
   */
  async function askKaiso(s, band) {
    var cfg = window.kaiso && window.kaiso.cfg;
    if (!cfg || !cfg.apiUrl || !s.hasText) return;
    try {
      var r = await fetch(cfg.apiUrl + '/api/pitch-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Dev-Principal': cfg.principal || '' },
        body: JSON.stringify({
          drill: drillKey, transcript: s.text, seconds: elapsed, target: targetOf(),
          source: beats.map(function (b) { return b.text; }),
          metrics: { total: s.total, grade: band.grade, wpm: s.wpm, words: s.words },
        }),
      });
      if (!r.ok) return;
      var data = await r.json();
      var list = (data && data.notes) || [];
      if (!list.length && !(data && data.line)) return;
      var box = document.createElement('div');
      box.className = 'kreh-llm';
      box.innerHTML = '<span class="kreh-llm-lbl">Kaiso, on what you actually said</span>'
        + (data.line ? '<p>' + esc(data.line) + '</p>' : '')
        + (list.length ? '<ul>' + list.slice(0, 4).map(function (n) {
          return '<li>' + esc(n) + '</li>';
        }).join('') + '</ul>' : '');
      var card = q('.kreh-card');
      if (card) card.appendChild(box);
    } catch (e) {}
  }

  // ── Reps ─────────────────────────────────────────────────────
  // The point of a rehearsal is the second one. Keeping the scores is
  // what turns four attempts into a trend instead of four opinions.
  function reps() {
    try {
      var a = JSON.parse(localStorage.getItem(REP_KEY) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function saveRep(rep) {
    try {
      var a = reps();
      a.push(rep);
      localStorage.setItem(REP_KEY, JSON.stringify(a.slice(-MAX_REPS)));
    } catch (e) {}
  }

  function paintReps() {
    var all = reps().filter(function (r) { return r.drill === drillKey; });
    var box = q('.kreh-reps');
    if (!all.length) {
      box.innerHTML = '';
      box.hidden = true;
      return;
    }
    box.hidden = false;
    var best = all.reduce(function (a, b) { return b.total > a.total ? b : a; });
    var recent = all.slice(-6);
    box.innerHTML = '<span class="kreh-reps-lbl">'
      + all.length + (all.length === 1 ? ' run' : ' runs') + ' · best ' + best.grade
      + ' (' + best.total + ')</span>'
      + '<span class="kreh-spark">' + recent.map(function (r) {
        var isLast = lastRep && r.at === lastRep.at;
        return '<i class="' + (isLast ? 'now' : '') + '" style="height:' + Math.max(8, r.total) + '%"'
          + ' title="' + esc(r.grade + ' · ' + r.total + ' · ' + clock(r.seconds)) + '"></i>';
      }).join('') + '</span>';
  }

  // ── Opening and closing ──────────────────────────────────────
  function open(which) {
    if (!el) build();
    var key = DRILLS[which] ? which : (which === 'deck' ? 'deck' : 'p30');
    if (key === 'deck') {
      if (!document.querySelectorAll('#panelDeck .deck-slide').length) return;
    } else if (!document.querySelector('.pitch-block[data-pitch]')) {
      return;
    }
    drill = DRILLS[key];
    setup(key);
    el.classList.add('on');
    document.body.classList.add('kreh-open');
  }

  function close() {
    teardown();
    dropFull();
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    if (el) el.classList.remove('on');
    document.body.classList.remove('kreh-open');
  }

  // ── The two buttons that start it ────────────────────────────
  function wire() {
    var p = document.getElementById('pitchRehearseBtn');
    if (p) p.addEventListener('click', function () { open('p30'); });
    var d = document.getElementById('deckRehearseBtn');
    if (d) d.addEventListener('click', function () { open('deck'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();

  window.KaisoRehearse = {
    open: open,
    close: close,
    reps: reps,
    best: function (k) {
      var a = reps().filter(function (r) { return !k || r.drill === k; });
      return a.length ? a.reduce(function (x, y) { return y.total > x.total ? y : x; }) : null;
    },
  };
})();
