/* Aryan's portfolio voice agent — the liquid glass orb beside "Let's talk".
   Self contained: injects its own styles and markup, reads the site mode
   from <html data-mode> (designer = blue orb, engineer = orange orb),
   asks the visitor's name first, then answers by voice and scrolls to
   the matching section. Voice out uses /api/tts when that endpoint
   exists (cloned voice) and falls back to the browser voice. */
(function () {
  'use strict';
  try { init(); } catch (e) { /* the agent must never break the site */ }

  function init() {
    if (document.querySelector('.pa-orb')) return;
    var cta = document.querySelector('.nav__cta');
    var nav = document.querySelector('.nav');
    if (!cta || !nav) return;

    injectStyles();

    /* ── orb in its own header slot, centered by the site stylesheet ── */
    var wrap = document.createElement('div');
    wrap.className = 'pa-wrap';
    var book = document.querySelector('.nav__book'); (book || cta).parentNode.insertBefore(wrap, book || cta);
    var orb = document.createElement('button');
    orb.className = 'pa-orb';
    orb.type = 'button';
    orb.setAttribute('aria-label', "Talk to Aryan's assistant");
    orb.innerHTML = '' + '<img class="pa-skin pa-skin--blue" src="/assets/img/agent-orb-blue.webp" alt="" draggable="false" />' +
      '<img class="pa-skin pa-skin--orange" src="/assets/img/agent-orb-orange.webp" alt="" draggable="false" />' +
      '<span class="pa-orb__sheen"></span>' +
      '<span class="pa-eye pa-eye--l"></span><span class="pa-eye pa-eye--r"></span>' +
      '<span class="pa-orb__rim"></span>';
    wrap.appendChild(orb); (function () { return; /* canvas ribbons disabled: Siri edge bloom replaces them */ var cv = orb.querySelector('.pa-ribbons'); if (!cv || !cv.getContext) return; var ctx = cv.getContext('2d'); var raf = 0; var parts = []; for (var i = 0; i < 26; i++) parts.push({ x: (Math.random() * 2 - 1) * 24, y: 8 + Math.random() * 24, r: .7 + Math.random() * 1.4, s: .12 + Math.random() * .3, p: Math.random() * 6.28 }); function listening() { return orb.classList.contains('is-listening') || orb.getAttribute('data-emo') === 'Listening'; } function draw(ts) { if (!listening()) { stop(); return; } var t = ts / 1000; var cx = 110; var cy = 110; ctx.clearRect(0, 0, 220, 220); ctx.globalCompositeOperation = 'lighter'; var cols = [['#7c3aed', '#38bdf8'], ['#38bdf8', '#e879f9'], ['#a855f7', '#fb923c'], ['#2563eb', '#a855f7'], ['#ec4899', '#fbbf24']]; for (var k = 0; k < 5; k++) { for (var trail = 2; trail >= 0; trail--) { var tt = t - trail * .045; var base = k * Math.PI / 5 + Math.sin(tt * .35 + k) * .55; var rx = 66 + 9 * Math.sin(tt * .7 + k * 1.7); var ry = 34 + 8 * Math.cos(tt * .55 + k * 2.1); ctx.beginPath(); for (var j = 0; j <= 90; j++) { var a = j / 90 * Math.PI * 2; var deform = 1 + .07 * Math.sin(a * 3 + tt * 1.6 + k * 2) + .04 * Math.sin(a * 5 - tt * 1.1 + k); var x = Math.cos(a) * rx * deform; var y = Math.sin(a) * ry * deform; var px = cx + x * Math.cos(base) - y * Math.sin(base); var py = cy + x * Math.sin(base) + y * Math.cos(base); if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); } ctx.closePath(); var g = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry); g.addColorStop(0, cols[k][0]); g.addColorStop(.5, '#e0f2fe'); g.addColorStop(1, cols[k][1]); ctx.strokeStyle = g; ctx.globalAlpha = trail === 0 ? .9 : .22; ctx.lineWidth = trail === 0 ? 2.1 : 3.4; ctx.shadowBlur = trail === 0 ? 10 : 16; ctx.shadowColor = cols[k][1]; ctx.stroke(); } } ctx.shadowBlur = 8; ctx.shadowColor = 'rgba(255,190,70,.9)'; for (var m = 0; m < parts.length; m++) { var q = parts[m]; q.y -= q.s; q.x += Math.sin(t * 1.4 + q.p) * .08; if (q.y < -6) { q.y = 30; q.x = (Math.random() * 2 - 1) * 24; } var fade = Math.max(0, Math.min(1, (30 - q.y) / 12)) * Math.max(0, Math.min(1, (q.y + 8) / 10)); ctx.globalAlpha = .85 * fade; ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(cx + q.x, cy + q.y, q.r, 0, 6.29); ctx.fill(); } ctx.globalAlpha = 1; raf = requestAnimationFrame(draw); } function start() { if (raf || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; raf = requestAnimationFrame(draw); } function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; ctx.clearRect(0, 0, 220, 220); } new MutationObserver(function () { if (listening()) start(); else stop(); }).observe(orb, { attributes: true, attributeFilter: ['class', 'data-emo'] }); if (listening()) start(); })();

    /* ── panel ── */
    var panel = document.createElement('section');
    panel.className = 'pa-panel';
    panel.setAttribute('aria-label', "Aryan's assistant");
    panel.innerHTML =
      '<header class="pa-panel__head">' +
        '<span class="pa-mini" data-emo="Idle"><span class="pa-eye pa-eye--l"></span><span class="pa-eye pa-eye--r"></span></span>' +
        '<span class="pa-panel__title">Aryan\u2019s Assistant<small>Ask me anything about Aryan</small></span>' +
        '<button class="pa-panel__close" type="button" aria-label="Close assistant">\u00D7</button>' +
      '</header>' +
      '<div class="pa-log" role="log" aria-live="polite"></div>' +
      '<div class="pa-chips"></div>' +
      '<form class="pa-form">' +
        '<button class="pa-mic" type="button" aria-label="Speak your question">' +
          '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 19v3"/></svg>' +
        '</button>' +
        '<input class="pa-input" type="text" placeholder="Ask about Aryan\u2026" autocomplete="off" />' +
        '<button class="pa-send" type="submit">Ask</button>' +
      '</form>';
    document.body.appendChild(panel);

    /* ── Siri style listening: rainbow edge glow + caption, never blocks the page ── */
    var siri = document.createElement('div');
    siri.className = 'pa-siri';
    siri.setAttribute('aria-hidden', 'true');
    siri.innerHTML = '<span class="pa-siri__ring"></span><span class="pa-siri__wave"></span><span class="pa-siri__halo"></span>';
    document.body.appendChild(siri);

    /* ── welcome bubble: greets every new visitor, once per visit ── */
    var bubble = document.createElement('div');
    bubble.className = 'pa-bubble';
    bubble.innerHTML = '<button class="pa-bubble__close" type="button" aria-label="Dismiss">\u00D7</button>' +
      '<strong>Skip the scroll.</strong> Tap the orb and just ask me anything about Aryan. I answer out loud and take you straight there.';
    /* appended to body, not the orb wrap: the wrap is transformed to stay
       centered, and a fixed bubble inside a transformed ancestor anchors
       to that ancestor instead of the viewport, pushing it off screen */
    document.body.appendChild(bubble);
    var bubbleHidden = false;
    function hideBubble() { bubbleHidden = true; bubble.classList.remove('is-show'); }
    bubble.querySelector('.pa-bubble__close').addEventListener('click', function (e) { e.stopPropagation(); hideBubble(); });
    try {
      if (!sessionStorage.getItem('pa-bubble-seen')) {
        sessionStorage.setItem('pa-bubble-seen', '1');
        setTimeout(function () { if (!bubbleHidden && !siriActive && !panel.classList.contains('is-open')) bubble.classList.add('is-show'); }, 2600);
        setTimeout(hideBubble, 15000);
      } else { bubbleHidden = true; }
    } catch (e) {}

    var log = panel.querySelector('.pa-log');
    var chipsBox = panel.querySelector('.pa-chips');
    var input = panel.querySelector('.pa-input');
    var micBtn = panel.querySelector('.pa-mic');
    var mini = panel.querySelector('.pa-mini');

    var visitorName = '';
    var greeted = false;
    var siriActive = false;
    var tourTimer = null;
    var ttsDead = false;
    var captionTimer = null;

    /* ───────────── emotions ───────────── */
    function setEmotion(name) {
      orb.setAttribute('data-emo', name);
      mini.setAttribute('data-emo', name);
    }

    /* ───────────── orb life: blink, follow, bob ───────────── */
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var tx = 0, ty = 0, cx = 0, cy = 0, blink = 1, spin = 0;
    window.addEventListener('pointermove', function (e) {
      tx = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth - 0.5) * 2.4));
      ty = Math.max(-1, Math.min(1, (e.clientY / window.innerHeight - 0.5) * 2.4));
    }, { passive: true });
    (function blinkLoop() {
      var t0 = performance.now();
      (function step(t) {
        var p = (t - t0) / 200; if (p > 1) p = 1;
        blink = p < 0.5 ? 1 - p * 2 * 0.93 : 0.07 + (p - 0.5) * 2 * 0.93;
        if (p < 1) requestAnimationFrame(step); else blink = 1;
      })(t0);
      var sleepy = orb.getAttribute('data-emo') === 'Sleepy';
      setTimeout(blinkLoop, sleepy ? 900 + Math.random() * 900 : 1700 + Math.random() * 2400);
    })();
    var idleTimer = null;
    function armIdle() {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(function () { if (!panel.classList.contains('is-open')) setEmotion('Sleepy'); }, 60000);
    }
    window.addEventListener('pointermove', function () {
      if (orb.getAttribute('data-emo') === 'Sleepy' && !panel.classList.contains('is-open')) setEmotion('Idle');
      armIdle();
    }, { passive: true });
    armIdle();
    var skinEls = orb.querySelectorAll('.pa-skin');
    var eyeL = orb.querySelector('.pa-eye--l');
    var eyeR = orb.querySelector('.pa-eye--r');
    (function frame() {
      requestAnimationFrame(frame);
      /* no per frame work at all while the tab is in the background:
         skipping the style writes keeps the main thread free, which
         matters most on phones */
      if (document.hidden) return;
      cx += (tx - cx) * 0.28; cy += (ty - cy) * 0.28; spin += 0.35;
      var emo = orb.getAttribute('data-emo');
      var bob = reduceMotion ? 0 : Math.sin(Date.now() / 750) * 3;
      var bounce = emo === 'Excited' && !reduceMotion ? Math.abs(Math.sin(Date.now() / 210)) * 6 : 0;
      orb.style.transform = 'rotateX(' + (-cy * 6) + 'deg) rotateY(' + (cx * 11) + 'deg) translateY(' + (bob - bounce) + 'px)';
      var skinT = 'translate(' + (-cx * 3.5) + 'px,' + (-cy * 3.5) + 'px) scale(1.14)';
      for (var si = 0; si < skinEls.length; si++) skinEls[si].style.transform = skinT;
      var look = emo === 'Thinking' ? { x: 5, y: -6 } : { x: cx * 8, y: cy * 4.5 };
      var s = 'translate(' + look.x + 'px,' + look.y + 'px) scaleY(' + blink + ')';
      var wink = emo === 'Wink';
      eyeL.style.transform = s;
      eyeR.style.transform = 'translate(' + look.x + 'px,' + look.y + 'px) scaleY(' + (wink ? 0.07 : blink) + ')';
    })();

    /* ───────────── speech out ───────────── */
    var currentAudio = null;
    var speakGuard = null;
    var speakToken = 0;
    /* Split an answer into speakable chunks on sentence boundaries,
       merging tiny fragments, so the voice can start on the first
       sentence while the rest is still being generated. On a phone
       this is the difference between waiting for a whole paragraph of
       audio and hearing the first words in about a second. */
    function splitSentences(text) {
      var parts = [], cur = '';
      var re = /[^.!?…]+[.!?…]+["')\]]*\s*|[^.!?…]+$/g, m;
      while ((m = re.exec(text)) !== null) {
        if ((cur + m[0]).length <= 200) cur += m[0];
        else { if (cur.trim()) parts.push(cur.trim()); cur = m[0]; }
      }
      if (cur.trim()) parts.push(cur.trim());
      return parts.length ? parts : [text];
    }
    function speak(text, onend) {
      stopSpeaking();
      setEmotion('Speaking');
      var token = ++speakToken;
      var fired = false;
      var done = function () {
        if (fired) return; fired = true;
        clearTimeout(speakGuard);
        if (onend) onend();
      };
      /* Chrome sometimes never fires the speech end event, which would
         leave the assistant talking forever and never listening. This
         timer is only a last resort backup, set well past the real
         speaking time so it never cuts in early. While a sentence
         queue plays it is re armed per sentence from what is left. */
      var armGuard = function (chars) {
        clearTimeout(speakGuard);
        var est = Math.min(40000, Math.max(3000, chars * 110));
        speakGuard = setTimeout(function () { if (token === speakToken) done(); }, est + 2500);
      };
      armGuard(text.length);
      if (ttsDead || !('fetch' in window)) { synthSpeak(text, done); return; }
      var sentences = splitSentences(text);
      if (sentences.length < 2) {
        fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: text })
        }).then(function (r) {
          if (!r.ok) throw new Error('no tts');
          return r.blob();
        }).then(function (blob) {
          if (token !== speakToken) return;
          var url = URL.createObjectURL(blob);
          currentAudio = new Audio(url);
          currentAudio.onended = function () { URL.revokeObjectURL(url); done(); };
          currentAudio.onerror = function () { synthSpeak(text, done); };
          currentAudio.play().catch(function () { synthSpeak(text, done); });
        }).catch(function () { if (token !== speakToken) return; ttsDead = true; synthSpeak(text, done); });
        return;
      }
      /* sentence queue: fetch the first two sentences at once, play
         them back to back in order, and always keep one fetch ahead
         of the playback so there is no gap between sentences */
      var idx = 0, urls = {}, requested = {}, failed = false, playing = false;
      function fetchSentence(i) {
        requested[i] = true;
        fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: sentences[i] })
        }).then(function (r) {
          if (!r.ok) throw new Error('no tts');
          return r.blob();
        }).then(function (blob) {
          if (token !== speakToken || failed) return;
          urls[i] = URL.createObjectURL(blob);
          pump();
        }).catch(function () {
          if (token !== speakToken || failed) return;
          failed = true; ttsDead = true;
          /* if a sentence is already playing, the fallback picks up
             when it ends instead of talking over it */
          if (!playing) synthSpeak(sentences.slice(idx).join(' '), done);
        });
      }
      function pump() {
        if (token !== speakToken || failed) return;
        if (idx >= sentences.length) { done(); return; }
        var url = urls[idx];
        if (!url) return; /* still generating: pump runs again when it lands */
        delete urls[idx];
        armGuard(sentences.slice(idx).join(' ').length);
        var a = new Audio(url);
        currentAudio = a;
        playing = true;
        a.onended = function () {
          URL.revokeObjectURL(url);
          playing = false;
          if (token !== speakToken) return;
          idx++;
          if (failed) { synthSpeak(sentences.slice(idx).join(' '), done); return; }
          if (idx + 1 < sentences.length && !requested[idx + 1]) fetchSentence(idx + 1);
          pump();
        };
        a.onerror = function () { URL.revokeObjectURL(url); playing = false; if (token === speakToken) synthSpeak(sentences.slice(idx).join(' '), done); };
        a.play().catch(function () { playing = false; if (token === speakToken) synthSpeak(sentences.slice(idx).join(' '), done); });
      }
      fetchSentence(0);
      fetchSentence(1);
    }
    var MALE_VOICE_NAMES = ['david', 'guy online', 'guy', 'christopher', 'eric', 'roger', 'jacob', 'tony', 'brian', 'matthew', 'justin', 'joey', 'james', 'george', 'daniel', 'alex', 'fred', 'tom', 'aaron', 'ryan', 'andrew', 'brandon', 'william', 'benjamin', 'henry', 'adam', 'arthur', 'albert', 'bruce', 'reed', 'steffan', 'conrad', 'eddy', 'junior', 'rocko', 'thomas', 'gordon', 'male'];
    var FEMALE_VOICE_NAMES = ['zira', 'samantha', 'victoria', 'karen', 'moira', 'fiona', 'veena', 'susan', 'catherine', 'joanna', 'joana', 'allison', 'ava', 'emma', 'jenny', 'aria', 'michelle', 'ana', 'sara', 'clara', 'elena', 'google us english', 'female', 'kathy', 'kyoko', 'yelda', 'ting', 'sin', 'mei', 'nora', 'linda', 'heather', 'tracy', 'serena', 'kate', 'stephanie', 'jessica', 'betty', 'shelley'];
    function pickMaleVoice() {
      var voices = window.speechSynthesis.getVoices();
      var en = [];
      for (var i = 0; i < voices.length; i++) if (/^en/i.test(voices[i].lang)) en.push(voices[i]);
      function isFemale(v) { var n = v.name.toLowerCase(); for (var k = 0; k < FEMALE_VOICE_NAMES.length; k++) if (n.indexOf(FEMALE_VOICE_NAMES[k]) !== -1) return true; return false; }
      for (var a = 0; a < en.length; a++) {
        var n = en[a].name.toLowerCase();
        for (var m = 0; m < MALE_VOICE_NAMES.length; m++) if (n.indexOf(MALE_VOICE_NAMES[m]) !== -1 && !isFemale(en[a])) return en[a];
      }
      for (var b = 0; b < en.length; b++) if (!isFemale(en[b])) return en[b];
      return en[0] || null;
    }
    function synthSpeak(text, done) {
      if (!('speechSynthesis' in window)) { done(); return; }
      var speakNow = function () {
        var u = new SpeechSynthesisUtterance(text);
        u.lang = 'en-US'; u.rate = 1.02; u.pitch = 0.8;
        var v = pickMaleVoice();
        if (v) u.voice = v;
        u.onend = done; u.onerror = done;
        window.speechSynthesis.speak(u);
      };
      if (window.speechSynthesis.getVoices().length) { speakNow(); return; }
      var waited = false;
      var onVoices = function () { if (waited) return; waited = true; window.speechSynthesis.removeEventListener('voiceschanged', onVoices); speakNow(); };
      window.speechSynthesis.addEventListener('voiceschanged', onVoices);
      setTimeout(onVoices, 700);
    }
    function stopSpeaking() {
      speakToken++; /* stale sentence queue callbacks go quiet */
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      if (currentAudio) { try { currentAudio.pause(); } catch (e) {} currentAudio = null; }
      clearTimeout(tourTimer);
      clearTimeout(speakGuard);
    }

    /* ───────────── speech in ───────────── */
    var Recog = window.SpeechRecognition || window.webkitSpeechRecognition;
    var recog = null, listening = false, listenToken = 0;
    if (!Recog) micBtn.style.display = 'none';
    function listenByRecog(after, retries, interrupt) {
      if (!Recog) { input.focus(); return; }
      if (listening) { try { recog.stop(); } catch (e) {} return; }
      if (retries == null) retries = 3;
      var token = ++listenToken;
      var calledAt = Date.now();
      /* Only an explicit interrupt (the mic button) may cut speech off.
         In the normal conversation flow the mic waits for real silence,
         so the assistant never hears its own voice or stops mid answer. */
      if (interrupt && 'speechSynthesis' in window) window.speechSynthesis.cancel();
      setEmotion('Listening');
      setCaption('Listening\u2026');
      var quietChecks = 0;
      function startWhenQuiet() {
        if (token !== listenToken) return;
        if (!siriActive && !panel.classList.contains('is-open')) return;
        /* never open the mic while the assistant is still speaking:
           it would hear its own voice, cut itself off and get stuck */
        var synth = window.speechSynthesis;
        if (synth && (synth.speaking || synth.pending) && quietChecks < 40) {
          quietChecks++;
          setTimeout(startWhenQuiet, 300);
          return;
        }
        recog = new Recog();
        recog.lang = 'en-US'; recog.interimResults = true; recog.continuous = true; recog.maxAlternatives = 1;
        /* Chrome ends a listening session on its own after a short
           silence, even when the visitor simply paused to think. When a
           session ends with nothing heard, start a fresh one, so the
           assistant keeps listening like a patient human instead of
           silently giving up. */
        var gotResult = false, restartPlanned = false;
        function planRestart() {
          if (restartPlanned || gotResult) return;
          restartPlanned = true;
          if (!(siriActive || panel.classList.contains('is-open'))) return;
          if (retries > 0) {
            setTimeout(function () { listenByRecog(after, retries - 1); }, 350);
          } else if (siriActive) {
            closeWithGoodbye();
          }
        }
        listening = true;
        panel.classList.add('is-listening');
        setSiriListening(true);
        orb.classList.add('is-listening');
        recog.onresult = function (ev) {
          var interim = '', finalText = '';
          for (var ri = ev.resultIndex || 0; ri < ev.results.length; ri++) {
            if (ev.results[ri].isFinal) finalText += ev.results[ri][0].transcript;
            else interim += ev.results[ri][0].transcript;
          }
          /* live captions: the visitor sees their own words appear as
             they speak, like a human hearing them in real time */
          if (interim) setCaption('\u201C' + interim + '\u2026\u201D');
          var text = finalText.trim();
          if (!text || gotResult) return;
          gotResult = true;
          try { recog.stop(); } catch (e) {}
          addMsg('you', text); setCaption('\u201C' + text + '\u201D');
          /* a one shot callback (like asking the name) expires after a
             while, so a delayed restart can never mistake a later
             question for the name */
          if (after && Date.now() - calledAt < 12000) after(text); else answer(text);
        };
        recog.onend = function () { listening = false; panel.classList.remove('is-listening'); setSiriListening(false); orb.classList.remove('is-listening'); if (orb.getAttribute('data-emo') === 'Listening') setEmotion('Idle'); planRestart(); };
        recog.onerror = function (ev) {
          var err = ev && ev.error;
          listening = false; panel.classList.remove('is-listening'); setSiriListening(false); orb.classList.remove('is-listening');
          if (err === 'not-allowed' || err === 'service-not-allowed' || err === 'audio-capture') {
            earsBlocked = true; audioPathFailed = true;
            endSiri(); openPanel();
            addMsg('bot', 'I could not reach your microphone, so please type your question here.');
            return;
          }
          if (err === 'no-speech') setCaption('I did not catch that, listening again\u2026');
          planRestart();
        };
        try { recog.start(); } catch (e) { listening = false; panel.classList.remove('is-listening'); setSiriListening(false); orb.classList.remove('is-listening'); }
      }
      setTimeout(startWhenQuiet, 240);
    }

    /* ───────────── real ears: record, then let the AI hear ─────────────
       The browser's built in speech recognition runs through a remote
       service that quietly drops sessions, which made the assistant stop
       listening. This path simply records the visitor's voice and sends
       the recording to the assistant's own brain, which transcribes and
       answers in one step. The browser recognition stays as a fallback
       for when the brain is unreachable. */
    var recActive = false, earsBlocked = false, recStream = null, recRecorder = null, recChunks = [],
        recCtx = null, recVad = null, recHeard = false, recLoudAt = 0, recStartAt = 0,
        recAfter = null, recToken = 0, recMime = '', audioPathFailed = false, recSilences = 0;

    function canRecordAudio() {
      return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder && 'fetch' in window);
    }
    function listen(after, retries, interrupt) {
      if (earsBlocked) { try { input.focus(); } catch (e) {} return; }
      if (canRecordAudio() && !audioPathFailed) { listenByAudio(after, interrupt); return; }
      listenByRecog(after, retries, interrupt);
    }
    function listenByAudio(after, interrupt) {
      if (recActive) { stopRecording(); return; }
      var token = ++listenToken;
      recAfter = after || null;
      if (interrupt && 'speechSynthesis' in window) window.speechSynthesis.cancel();
      setEmotion('Listening');
      setCaption('Listening\u2026');
      var quietChecks = 0;
      (function waitQuiet() {
        if (token !== listenToken) return;
        if (!siriActive && !panel.classList.contains('is-open')) return;
        var synth = window.speechSynthesis;
        if (synth && (synth.speaking || synth.pending) && quietChecks < 40) {
          quietChecks++;
          setTimeout(waitQuiet, 300);
          return;
        }
        startCapture(token);
      })();
    }
    function startCapture(token) {
      /* ask the phone for help hearing: echo cancellation, noise
         suppression and automatic gain lift quiet voices that the old
         plain request left buried */
      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(function (stream) {
        if (token !== listenToken) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
        recStream = stream;
        var mimes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
        recMime = '';
        for (var i = 0; i < mimes.length; i++) { if (window.MediaRecorder.isTypeSupported(mimes[i])) { recMime = mimes[i]; break; } }
        try { recRecorder = recMime ? new MediaRecorder(stream, { mimeType: recMime }) : new MediaRecorder(stream); }
        catch (e) { audioPathFailed = true; stopCapture(); listenByRecog(recAfter); return; }
        /* trust the recorder's own word for the real format: on iOS
           Safari that is audio/mp4 whatever was asked for, and the
           brain needs the true type or it cannot hear the recording */
        if (recRecorder.mimeType) recMime = recRecorder.mimeType;
        recChunks = [];
        recRecorder.ondataavailable = function (ev) { if (ev.data && ev.data.size) recChunks.push(ev.data); };
        recRecorder.onstop = finishCapture;
        recHeard = false; recStartAt = Date.now(); recLoudAt = 0;
        recActive = true;
        panel.classList.add('is-listening'); setSiriListening(true); orb.classList.add('is-listening');
        try {
          var AC = window.AudioContext || window.webkitAudioContext;
          recCtx = new AC();
          /* iOS Safari often starts an AudioContext suspended, which
             leaves the level meter reading pure silence forever and
             the assistant apparently deaf: wake it up explicitly */
          if (recCtx.state === 'suspended' && recCtx.resume) recCtx.resume();
          var srcNode = recCtx.createMediaStreamSource(stream);
          var analyser = recCtx.createAnalyser(); analyser.fftSize = 512;
          srcNode.connect(analyser);
          var buf = new Uint8Array(analyser.fftSize);
          var smooth = 0;
          recVad = setInterval(function () {
            analyser.getByteTimeDomainData(buf);
            var sum = 0;
            for (var j = 0; j < buf.length; j++) { var v = (buf[j] - 128) / 128; sum += v * v; }
            var lvl = Math.sqrt(sum / buf.length);
            /* smoothed level: soft sustained speech counts even when
               no single sample crosses a high line, and one loud click
               does not end the recording. The old single fixed line at
               0.045 missed quiet voices on phones entirely. */
            smooth = smooth * 0.6 + lvl * 0.4;
            var now = Date.now();
            if (lvl > 0.09 || smooth > 0.03) { recHeard = true; recLoudAt = now; }
            if (recHeard && now - recLoudAt > 1100) stopRecording();
            else if (!recHeard && now - recStartAt > 6000) stopRecording();
            else if (now - recStartAt > 20000) stopRecording();
          }, 100);
        } catch (e) { recVad = setTimeout(function () { stopRecording(); }, 12000); }
        try { recRecorder.start(250); } catch (e) { audioPathFailed = true; stopCapture(); listenByRecog(recAfter); }
      }).catch(function () {
        if (token !== listenToken) return;
        earsBlocked = true;
        endSiri(); openPanel();
        addMsg('bot', 'I could not reach your microphone, so please type your question here.');
      });
    }
    function stopRecording() {
      if (recVad) { clearInterval(recVad); clearTimeout(recVad); recVad = null; }
      if (recRecorder && recRecorder.state !== 'inactive') { try { recRecorder.stop(); } catch (e) { finishCapture(); } }
      else finishCapture();
    }
    function stopCapture() {
      recToken++;
      recActive = false;
      if (recVad) { clearInterval(recVad); clearTimeout(recVad); recVad = null; }
      if (recRecorder && recRecorder.state !== 'inactive') { try { recRecorder.stop(); } catch (e) {} }
      recRecorder = null;
      if (recStream) { recStream.getTracks().forEach(function (t) { t.stop(); }); recStream = null; }
      if (recCtx) { try { recCtx.close(); } catch (e) {} recCtx = null; }
      panel.classList.remove('is-listening'); setSiriListening(false); orb.classList.remove('is-listening');
    }
    function finishCapture() {
      var wasActive = recActive;
      var heard = recHeard;
      var after = recAfter;
      var chunks = recChunks;
      var mime = recMime;
      stopCapture();
      if (!wasActive) return;
      if (!heard || !chunks.length) {
        /* heard nothing: patiently listen again, then step back */
        if (siriActive || panel.classList.contains('is-open')) {
          recSilences++;
          if (recSilences <= 2) { setCaption('Listening\u2026'); setTimeout(function () { listenByAudio(after); }, 350); }
          else if (siriActive) { recSilences = 0; closeWithGoodbye(); }
        }
        return;
      }
      recSilences = 0;
      var blob = new Blob(chunks, { type: mime || 'audio/webm' });
      var token = listenToken;
      setEmotion('Thinking');
      setCaption('One moment\u2026');
      var fr = new FileReader();
      fr.onload = function () {
        var s = String(fr.result || '');
        var b64 = s.slice(s.indexOf(',') + 1);
        if (!b64) { listenByRecog(after); return; }
        var ctrl = ('AbortController' in window) ? new AbortController() : null;
        var to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 16000);
        fetch('/api/hear', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ audio: b64, mime: blob.type || mime, name: visitorName || '', history: convo }),
          signal: ctrl ? ctrl.signal : undefined
        }).then(function (r) {
          clearTimeout(to);
          if (!r.ok) throw new Error('hear failed');
          return r.json();
        }).then(function (data) {
          if (token !== listenToken && !siriActive && !panel.classList.contains('is-open')) return;
          var text = (data && data.transcript || '').trim();
          if (!text) { setCaption('I did not catch that, listening again\u2026'); setTimeout(function () { listenByAudio(after); }, 300); return; }
          addMsg('you', text);
          setCaption('\u201C' + text + '\u201D');
          if (after) { after(text); return; }
          if (data.answer) {
            remember(text, data.answer);
            setEmotion('Happy');
            say(data.answer, data.section ? '#' + data.section : null, function () { afterSpeak(); });
          } else {
            answer(text);
          }
        }).catch(function () {
          clearTimeout(to);
          /* the brain could not hear (key missing or network): fall back
             to the browser's own ears for this turn */
          audioPathFailed = true;
          if (siriActive || panel.classList.contains('is-open')) listenByRecog(after);
        });
      };
      fr.onerror = function () { listenByRecog(after); };
      fr.readAsDataURL(blob);
    }

    /* ───────────── conversation ───────────── */
    function addMsg(who, text) {
      var d = document.createElement('div');
      d.className = 'pa-msg pa-msg--' + who;
      d.textContent = text;
      log.appendChild(d);
      log.scrollTop = log.scrollHeight;
    }
    var CHIPS = ['Tell me about Aryan', 'What are his skills?', 'Show his projects', 'His experience', 'His certificates', 'How do I contact him?', 'Take the full tour'];
    function showChips() {
      chipsBox.innerHTML = '';
      CHIPS.forEach(function (c) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'pa-chip'; b.textContent = c;
        b.addEventListener('click', function () { addMsg('you', c); answer(c); });
        chipsBox.appendChild(b);
      });
    }
    function scrollTo(hash) { smoothScrollTo(hash); }

    /* buttery scroll: eased animation, yields the moment the visitor scrolls */
    var scrollAnim = null;
    function cancelScroll() { if (scrollAnim) { cancelAnimationFrame(scrollAnim); scrollAnim = null; } }
    window.addEventListener('wheel', cancelScroll, { passive: true });
    window.addEventListener('touchmove', cancelScroll, { passive: true });
    function smoothScrollTo(hash) {
      var el = document.querySelector(hash);
      if (!el) return;
      cancelScroll();
      var startY = window.scrollY || window.pageYOffset;
      var targetY = Math.max(0, el.getBoundingClientRect().top + startY - 84);
      var dist = targetY - startY;
      if (Math.abs(dist) < 8) { arriveGlow(el); return; }
      var dur = Math.min(1500, Math.max(750, Math.abs(dist) * 0.55));
      var t0 = performance.now();
      var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
      (function step(now) {
        var p = Math.min(1, (now - t0) / dur);
        window.scrollTo(0, startY + dist * ease(p));
        if (p < 1) scrollAnim = requestAnimationFrame(step);
        else { scrollAnim = null; arriveGlow(el); }
      })(t0);
    }
    function arriveGlow(el) {
      try {
        var r = el.getBoundingClientRect();
        var g = document.createElement('div');
        g.className = 'pa-arrive';
        g.style.left = (r.left + (window.scrollX || 0)) + 'px';
        g.style.top = (r.top + (window.scrollY || 0)) + 'px';
        g.style.width = r.width + 'px';
        g.style.height = Math.min(r.height, window.innerHeight * 1.2) + 'px';
        document.body.appendChild(g);
        setTimeout(function () { g.remove(); }, 1900);
      } catch (e) {}
    }
    function say(text, scroll, onend) {
      addMsg('bot', text);
      setCaption(text);
      if (scroll) scrollTo(scroll);
      speak(text, onend);
    }

    var ANSWERS = [
      { keys: ['tour', 'everything', 'full tour', 'show me around', 'all of it'], tour: true },
      { keys: ['skill', 'stack', 'technolog', 'language', 'tools', 'tech'], scroll: '#stack',
        text: 'His stack is deep on both sides. Java and Spring Boot, Python, React, TypeScript and Node.js, with GraphQL and REST APIs, PostgreSQL, MongoDB and Redis, and AWS with Docker and Kubernetes. On the AI side he works with LangChain, LangGraph, RAG and Pinecone. Let me show you the full stack.' },
      { keys: ['project', 'work', 'built', 'build', 'apps', 'portfolio pieces', 'real world', 'problem', 'solved', 'impact', 'use case'], scroll: '#work',
        text: 'He builds constantly. Alongside his product work he has shipped a long run of full applications, from AI assistants and health tools to a social app of his own, each one live on the web. His craft chapters walk through full stack, AI and agents, and cloud and security. Scrolling to his work now.' },
      { keys: ['experience', 'job', 'career', 'worked', 'work history', 'companies'], scroll: '#experience',
        text: 'He has 4 years of experience. Right now he is a Full Stack Developer at CitraTek, where he shipped 3 microservices with 10 GraphQL operations and cut response times by about 30 percent with Redis. Before that, 2 years at Corematiq building Java and Spring Boot applications, and a cybersecurity internship at Palo Alto Networks where he analysed over a million security events. Here is his experience.' },
      { keys: ['certificate', 'certification', 'certified', 'aws', 'anthropic'], scroll: '#certificates',
        text: 'He holds 3 AWS certifications, AI Practitioner, Developer Associate and Cloud Practitioner, plus a run of Anthropic certificates on the Claude API, MCP and agent skills. 15 certificates in total. Let me show you.' },
      { keys: ['contact', 'email', 'hire', 'reach', 'touch', 'linkedin'], scroll: '#contact',
        text: 'You can reach Aryan at aryanmouli.ch@gmail.com, or on LinkedIn at linkedin.com/in/aryanmouli-cherupalli. He is based in the United States and open to software, backend and AI engineer roles. Taking you to the contact section.' },
      { keys: ['education', 'study', 'degree', 'university', 'college', 'master'], scroll: '#about',
        text: 'Aryan holds a Master\u2019s in Information Systems Technologies and Information Assurance from Wilmington University, and a Bachelor\u2019s in Electronics and Communication Engineering. He is also a published researcher in IoT systems. Scrolling to his story.' },
      { keys: ['article', 'articles', 'blog', 'medium', 'substack', 'writing', 'stories'], scroll: '#about', text: 'Aryan writes about his daily builder journey on Medium at https://medium.com/@aryanmouli.ch and publishes Building in the Open tech stories on Substack at https://aryanmouli.substack.com. Scrolling to his writing now.' }, { keys: ['about', 'who', 'tell me', 'himself', 'story', 'background'], scroll: '#about',
        text: 'Aryanmouli Cherupalli is a full stack developer and AI engineer with 4 years of experience. He turns requirements into fast, secure, production grade software, and he thinks like an attacker as well as a builder, thanks to his cybersecurity time at Palo Alto Networks. He has solved over 1200 DSA problems and ships something new almost every day. Here is his story.' },
      { keys: ['hello', 'hi', 'hey', 'namaste'], scroll: null,
        text: 'Hello! Lovely to meet you. Ask me about his skills, his projects, his experience, or how to contact him. Or say, take the full tour, and I will walk you through everything.' },
      { keys: ['thank', 'thanks', 'great', 'awesome', 'nice', 'cool'], scroll: null,
        text: 'You are very welcome. If you are hiring, his contact section is the best next step, he replies fast.' },
      { keys: ['your name', 'who are you', 'what are you'], scroll: null,
        text: 'I am the voice of this portfolio, Aryan\u2019s assistant. He built me so visitors could simply ask, instead of scrolling and hunting. Try asking about his projects.' }
    ];

    function findAnswer(q) {
      var s = ' ' + q.toLowerCase() + ' ';
      for (var i = 0; i < ANSWERS.length; i++) {
        var a = ANSWERS[i];
        for (var k = 0; k < a.keys.length; k++) if (s.indexOf(a.keys[k]) !== -1) return a;
      }
      return null;
    }

    function runTour() {
      setEmotion('Excited');
      var steps = [
        { text: 'Welcome to the full tour' + (visitorName ? ', ' + visitorName : '') + '. First, who Aryan is.', scroll: '#about' },
        { text: 'This is his stack. Java, Python, React, TypeScript, and serious AI tooling with LangChain and LangGraph.', scroll: '#stack' },
        { text: 'His experience. CitraTek today, Corematiq before that, and Palo Alto Networks for security.', scroll: '#experience' },
        { text: 'His work. Products and a long run of shipped applications, all live.', scroll: '#work' },
        { text: 'His certificates. 3 AWS certifications and a full set of Anthropic ones.', scroll: '#certificates' },
        { text: 'And finally, how to reach him. That is the tour, thank you for walking it with me.', scroll: '#contact' }
      ];
      var i = 0;
      (function next() {
        if (i >= steps.length || (!siriActive && !panel.classList.contains('is-open'))) { setEmotion('Happy'); afterSpeak(); return; }
        var st = steps[i++];
        say(st.text, st.scroll, function () { tourTimer = setTimeout(next, 650); });
      })();
    }

    /* after speaking an answer: in a Siri session, keep the conversation
       alive and listen for the next question instead of shutting down */
    var endingSession = false;
    function afterSpeak() {
      if (panel.classList.contains('is-open')) return;
      if (siriActive && !endingSession) setTimeout(function () { listen(null); }, 650);
    }
    function closeWithGoodbye() {
      if (!siriActive || endingSession) { endSiri(); return; }
      endingSession = true;
      say('I will be right here when you need me.', null, function () { endingSession = false; endSiri(); });
    }

    function answer(q) {
      stopSpeaking();
      var trimmed = q.trim().toLowerCase();
      if (siriActive && /^(stop|bye|goodbye|good bye|thank you|thanks|thats all|that is all|done|exit|close|never mind|nevermind)\b/.test(trimmed)) {
        setEmotion('Happy');
        closeWithGoodbye();
        return;
      }
      setEmotion('Thinking');
      askAI(q, function (ai) {
        if (ai) { remember(q, ai.answer); setEmotion('Happy'); say(ai.answer, ai.section ? '#' + ai.section : null, function () { afterSpeak(); }); return; }
        localAnswer(q);
      });
    }

    /* Gemini brain: exact answers from his real profile, served by /api/ask.
       Falls back to the built in answers when the AI is unreachable.
       The recent conversation goes along, so follow up questions like
       "tell me more" or "and his certificates" work like a real talk. */
    var convo = [];
    function remember(q, a) {
      convo.push({ q: q, a: a });
      if (convo.length > 6) convo = convo.slice(convo.length - 6);
    }
    function askAI(q, cb) {
      if (!('fetch' in window) || !('AbortController' in window)) { cb(null); return; }
      var ctrl = new AbortController();
      var to = setTimeout(function () { ctrl.abort(); }, 9000);
      fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, name: visitorName || '', history: convo }),
        signal: ctrl.signal
      }).then(function (r) {
        clearTimeout(to);
        if (!r.ok) throw new Error('ask failed');
        return r.json();
      }).then(function (data) {
        if (data && data.answer) cb({ answer: String(data.answer), section: data.section || null });
        else cb(null);
      }).catch(function () { clearTimeout(to); cb(null); });
    }

    function localAnswer(q) {
      var a = findAnswer(q);
      setTimeout(function () {
        if (a && a.tour) { runTour(); return; }
        if (a) { remember(q, a.text); setEmotion('Happy'); say(a.text, a.scroll, function () { afterSpeak(); }); return; }
        setEmotion('Surprised');
        say('I can answer questions about Aryan\u2019s skills, projects, experience, certificates, education and contact details. Just ask in your own words.', null, function () { afterSpeak(); });
        showChips();
      }, 350);
    }

    function extractName(text) {
      var name = String(text || '').trim();
      var m = name.match(/(?:my name is|i am|i'm|im|this is|call me)\s+([A-Za-z][A-Za-z'’-]*)/i);
      if (m) name = m[1];
      else name = name.split(/\s+/)[0];
      return name ? name.charAt(0).toUpperCase() + name.slice(1) : '';
    }

    function captureName(text) {
      visitorName = extractName(text);
      setEmotion('Wink');
      say('Lovely to meet you, ' + visitorName + '. I can show you around Aryan\u2019s work by voice. Ask me about his skills, his projects, or his experience, or say, take the full tour.', null, function () {
        setEmotion('Happy');
        if (siriActive) setTimeout(function () { listen(null); }, 350);
      });
      showChips();
    }

    /* ───────────── Siri session ───────────── */
    /* No on screen text during a voice session, by Aryan's direction:
       no "Listening" label, no subtitles of what was said or answered.
       The glowing edges alone show he is listening. This stays a no op
       so every existing call site is harmless. */
    function setCaption(text) {}
    /* ───────────── Gemini Live streaming (default engine) ─────────────
       The streaming engine lives in agent-live.js (window.PortfolioLive).
       Live is the DEFAULT for every visitor since 2026-12-09 (Aryan's
       decision after the phone retest passed). The classic path remains
       as the escape hatch: ?voice=classic in the URL, or stickily with
       localStorage 'pa-voice-mode' = 'classic' (?voice=live clears it
       back). When live mode fails at any point, the classic ears below
       take over the same session, so a visitor is never left with a
       dead assistant. */
    var liveFailed = false;
    var liveLastUser = '';
    function liveWanted() {
      try {
        var q = /[?&]voice=(live|classic)\b/.exec(window.location.search || '');
        if (q) { try { localStorage.setItem('pa-voice-mode', q[1]); } catch (e) {} return q[1] === 'live'; }
        return localStorage.getItem('pa-voice-mode') !== 'classic';
      } catch (e) { return true; }
    }
    function startSiri() {
      if (!liveFailed && liveWanted() && window.PortfolioLive && window.PortfolioLive.supported()) { startSiriLive(); return; }
      startSiriClassic();
    }
    var siriRaf = 0, siriLevel = 0, siriAnalyser = null, siriAudioCtx = null, siriSource = null, siriOwnStream = null, siriData = null, siriListening = false, siriMicPending = false;
function stopSiriMic() {
  if (siriSource) { try { siriSource.disconnect(); } catch (e) {} siriSource = null; }
  siriAnalyser = null; siriData = null;
  if (siriOwnStream) { siriOwnStream.getTracks().forEach(function (t) { t.stop(); }); siriOwnStream = null; }
  if (siriAudioCtx) { var c = siriAudioCtx; siriAudioCtx = null; if (c.close) c.close().catch(function () {}); }
}
function attachSiriAnalyser(stream, own) {
  if (!siriListening || !stream) return;
  try {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    siriAudioCtx = new AC(); if (siriAudioCtx.resume) siriAudioCtx.resume();
    siriAnalyser = siriAudioCtx.createAnalyser(); siriAnalyser.fftSize = 512; siriAnalyser.smoothingTimeConstant = 0.55;
    siriData = new Uint8Array(siriAnalyser.fftSize);
    siriSource = siriAudioCtx.createMediaStreamSource(stream); siriSource.connect(siriAnalyser);
    if (own) siriOwnStream = stream;
  } catch (e) { siriAnalyser = null; }
}
function startSiriMic() {
  if (siriAnalyser || siriMicPending) return;
  if (typeof recStream !== 'undefined' && recStream && recStream.active) { attachSiriAnalyser(recStream, false); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
  siriMicPending = true;
  navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (stream) {
    siriMicPending = false;
    if (!siriListening) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
    attachSiriAnalyser(stream, true);
  }).catch(function () { siriMicPending = false; });
}
function siriTick(now) {
  if (!siriListening) return;
  var target;
  if (siriAnalyser && siriData) {
    siriAnalyser.getByteTimeDomainData(siriData);
    var sum = 0; for (var i = 0; i < siriData.length; i++) { var v = (siriData[i] - 128) / 128; sum += v * v; }
    target = Math.min(1, Math.sqrt(sum / siriData.length) * 3.4);
  } else {
    target = 0.3 + 0.13 * Math.sin(now / 900) + 0.05 * Math.sin(now / 370);
  }
  siriLevel += (target - siriLevel) * (target > siriLevel ? 0.35 : 0.08);
  siri.style.setProperty('--pa-level', siriLevel.toFixed(3));
  siriRaf = requestAnimationFrame(siriTick);
}
function setSiriListening(on) {
  if (on) {
    siri.classList.add('is-on', 'is-listening');
    if (siriListening) return;
    siriListening = true; startSiriMic();
    cancelAnimationFrame(siriRaf); siriRaf = requestAnimationFrame(siriTick);
  } else {
    siriListening = false;
    siri.classList.remove('is-on', 'is-listening');
    cancelAnimationFrame(siriRaf); siriRaf = 0; siriLevel = 0;
    siri.style.setProperty('--pa-level', '0'); stopSiriMic();
  }
}
function startSiriLive() {
      /* unlock mobile audio inside this tap, before anything async:
         the playback context is created and resumed in the gesture,
         so streamed replies play instead of starting suspended */
      try { window.PortfolioLive.unlock(); } catch (e) {}
      siriActive = true;
      siri.classList.add('is-on');
      orb.classList.add('is-active');
      setEmotion('Thinking');
      var kickoff = visitorName
        ? '(The visitor, ' + visitorName + ', just tapped the orb to talk to you again. Greet them by name and ask what they would like to know about Aryan.)'
        : '(A visitor just tapped the orb on Aryan\u2019s portfolio. Greet them warmly, introduce yourself as Aryan\u2019s assistant, and ask their name.)';
      window.PortfolioLive.start({
        onReady: function () { setSiriListening(true); greeted = true; },
        onLog: function (text) { addMsg('bot', 'Live voice: ' + text); }, /* panel log only: nothing on screen during a voice session */
        onEmotion: function (name) { setEmotion(name); },
        onUserText: function (text) {
          liveLastUser = text;
          addMsg('you', text);
          if (!visitorName) { var n = extractName(text); if (n) visitorName = n; }
          var t = text.trim().toLowerCase();
          if (/^(stop|bye|goodbye|good bye|thats all|that is all|done|exit|close)\b/.test(t)) {
            setTimeout(function () { endSiri(); }, 3000); /* let the goodbye play */
          }
        },
        onModelText: function (text) {
          if (liveLastUser) remember(liveLastUser, text);
          addMsg('bot', text);
        },
        onSection: function (section) { if (section) scrollTo('#' + section); },
        onFallback: function () { setSiriListening(false);
          liveFailed = true;
          if (siriActive) startSiriClassic(); /* greets or listens, as classic does */
        },
        onEnd: function () { endSiri(); }
      }, { kickoff: kickoff });
    }

    function startSiriClassic() {
      if (!Recog && !canRecordAudio()) { openPanel(); return; }
      siriActive = true;
      siri.classList.add('is-on');
      orb.classList.add('is-active');
      if (!greeted) {
        greeted = true;
        setEmotion('Happy');
        say('Hi, welcome to Aryan\u2019s portfolio. I am his assistant. What is your name?', null, function () {
          setEmotion('Listening');
          listen(captureName);
        });
      } else {
        listen(visitorName ? null : captureName);
      }
    }
    function endSiri() {
      listenToken++;
      if (window.PortfolioLive) { try { window.PortfolioLive.stop(); } catch (e) {} }
      siriActive = false;
      stopCapture();
      if (recog) { try { recog.stop(); } catch (e) {} }
      setSiriListening(false);
      setSiriListening(false);
      orb.classList.remove('is-active');
      setCaption('');
      if (orb.getAttribute('data-emo') === 'Listening') setEmotion('Idle');
    }
    function endSiriSoon() {
      if (!siriActive) return;
      setTimeout(function () { if (siriActive && !listening && !recActive) endSiri(); }, 900);
    }

    function openPanel() {
      panel.classList.add('is-open');
      orb.classList.add('is-active');
      if (!greeted) {
        greeted = true;
        setEmotion('Happy');
        say('Hi, welcome to Aryan\u2019s portfolio. I am his assistant. What is your name?', null, function () {
          setEmotion('Listening');
          listen(captureName);
        });
      } else {
        input.focus();
      }
    }
    function closePanel() {
      panel.classList.remove('is-open');
      orb.classList.remove('is-active');
      stopSpeaking();
      endSiri();
      if (listening && recog) try { recog.stop(); } catch (e) {}
      setEmotion('Idle');
    }

    orb.addEventListener('click', function () {
      hideBubble();
      if (panel.classList.contains('is-open')) { closePanel(); return; }
      if (recActive) { stopRecording(); return; }
      if (siriActive) {
        /* live mode: a tap while the assistant is speaking interrupts
           it (playback stops, the mic reopens); a tap at any other
           time ends the session, exactly like the classic path */
        if (window.PortfolioLive && window.PortfolioLive.isActive() && window.PortfolioLive.isSpeaking()) { window.PortfolioLive.interrupt(); return; }
        stopSpeaking(); if (listening && recog) try { recog.stop(); } catch (e) {} endSiri(); setEmotion('Idle'); return;
      }
      startSiri();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { if (panel.classList.contains('is-open')) closePanel(); else if (siriActive) { stopSpeaking(); endSiri(); } }
    });
    panel.querySelector('.pa-panel__close').addEventListener('click', closePanel);
    micBtn.addEventListener('click', function () {
      if (liveWanted() && window.PortfolioLive) {
        if (window.PortfolioLive.isActive()) { window.PortfolioLive.interrupt(); return; }
        if (!greeted) { openPanel(); return; }
        startSiri();
        return;
      }
      if (!greeted) { openPanel(); return; }
      listen(visitorName ? null : captureName, 2, true);
    });
    panel.querySelector('.pa-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value.trim();
      if (!v) return;
      input.value = '';
      if (window.PortfolioLive && window.PortfolioLive.isActive()) endSiri(); /* typed chat takes over */
      addMsg('you', v);
      if (!visitorName && greeted) captureName(v); else answer(v);
    });

    /* keep the orb colour in step with the site mode */
    new MutationObserver(function () { orb.classList.add('pa-orb--pulse'); setTimeout(function () { orb.classList.remove('pa-orb--pulse'); }, 450); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] });
  }

  function injectStyles() {
    var css = `
.pa-wrap{display:flex;align-items:center;gap:.85rem}
.pa-bubble{position:fixed;top:calc(var(--nav-h,4.6rem) + 12px);left:50%;right:auto;margin-left:0;width:min(280px,calc(100vw - 24px));max-width:calc(100vw - 24px);box-sizing:border-box;padding:.9rem 2rem .95rem 1.05rem;border-radius:18px;background:linear-gradient(135deg,rgba(255,255,255,.36),rgba(255,255,255,.17) 55%,rgba(255,255,255,.10));backdrop-filter:blur(22px) saturate(140%);-webkit-backdrop-filter:blur(22px) saturate(140%);border:1px solid rgba(255,255,255,.55);box-shadow:0 18px 44px rgba(0,0,0,.35),0 0 24px rgba(255,255,255,.10),inset 0 1px 0 rgba(255,255,255,.5),inset 0 -1px 0 rgba(255,255,255,.10);color:#eaf6ff;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;font-size:.84rem;line-height:1.5;text-align:left;overflow-wrap:break-word;opacity:0;transform:translate(-50%,-6px) scale(.96);transform-origin:top center;pointer-events:none;transition:opacity .45s ease,transform .45s cubic-bezier(.2,.9,.3,1.2);z-index:60}
.pa-bubble::after{content:'';position:absolute;inset:0;border-radius:inherit;background:linear-gradient(115deg,rgba(255,255,255,.20) 0%,rgba(255,255,255,.05) 32%,rgba(255,255,255,0) 55%);pointer-events:none}
.pa-bubble strong{display:block;font-size:.92rem;letter-spacing:.01em;margin-bottom:.2rem}
.pa-bubble.is-show{animation:pa-bubbleglow 3.2s ease-in-out infinite}
@keyframes pa-bubbleglow{0%,100%{box-shadow:0 18px 44px rgba(0,0,0,.35),0 0 18px rgba(255,255,255,.08),inset 0 1px 0 rgba(255,255,255,.5),inset 0 -1px 0 rgba(255,255,255,.10)}50%{box-shadow:0 18px 44px rgba(0,0,0,.35),0 0 30px rgba(255,255,255,.16),inset 0 1px 0 rgba(255,255,255,.5),inset 0 -1px 0 rgba(255,255,255,.10)}}
.pa-bubble::before{content:'';position:absolute;top:-7px;left:50%;margin-left:-7px;right:auto;width:13px;height:13px;background:rgba(255,255,255,.14);backdrop-filter:blur(24px) saturate(180%);-webkit-backdrop-filter:blur(24px) saturate(180%);border-left:1px solid rgba(255,255,255,.45);border-top:1px solid rgba(255,255,255,.45);transform:rotate(45deg)}
.pa-bubble.is-show{opacity:1;transform:translate(-50%,0) scale(1);pointer-events:auto;animation:pa-bubbleglow 3.2s ease-in-out infinite}
.pa-bubble strong{color:#fff}
.pa-bubble__close{position:absolute;top:.3rem;right:.5rem;background:none;border:0;color:#e6eef5;font-size:1rem;line-height:1;cursor:pointer;padding:.2rem}
.pa-arrive{position:absolute;z-index:90;pointer-events:none;border-radius:18px;background:radial-gradient(ellipse at 50% 38%,rgba(110,190,255,.20),rgba(110,190,255,.05) 55%,transparent 75%);animation:pa-arrive 1.9s ease forwards}
html[data-mode="engineer"] .pa-arrive{background:radial-gradient(ellipse at 50% 38%,rgba(255,170,60,.20),rgba(255,170,60,.05) 55%,transparent 75%)}
@keyframes pa-arrive{0%{opacity:0}18%{opacity:1}70%{opacity:1}100%{opacity:0}}
.pa-orb{position:relative;width:clamp(44px,4vw,54px);height:clamp(44px,4vw,54px);flex:none;border:0;padding:0;border-radius:50%;cursor:pointer;overflow:hidden;background:#0d2c50;box-shadow:inset 0 0 0 2px rgba(190,230,255,.30),0 10px 22px rgba(4,16,34,.35);transform-style:preserve-3d;will-change:transform;transition:box-shadow .3s}
.pa-orb{overflow:visible}.pa-orb .pa-skin,.pa-orb .pa-orb__sheen{clip-path:circle(50%)}.pa-ribbons{position:absolute;left:50%;top:50%;width:168px;height:168px;transform:translate(-50%,-50%);pointer-events:none;opacity:0;transition:opacity .35s ease}.pa-orb.is-listening .pa-ribbons,.pa-orb[data-emo="Listening"] .pa-ribbons{opacity:1}.pa-skin{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%;pointer-events:none;will-change:transform;transition:opacity .55s ease}
.pa-skin--orange{opacity:0}
html[data-mode="engineer"] .pa-skin--blue{opacity:0}
html[data-mode="engineer"] .pa-skin--orange{opacity:1}
.pa-orb--pulse{box-shadow:0 0 0 6px rgba(140,210,255,.35),0 10px 22px rgba(4,16,34,.35)}
.pa-orb__sheen{position:absolute;inset:0;border-radius:50%;background:linear-gradient(128deg,rgba(255,255,255,.38) 0%,rgba(215,242,255,.10) 30%,transparent 52%);pointer-events:none}
.pa-orb__rim{position:absolute;inset:0;border-radius:50%;box-shadow:inset 0 8px 16px rgba(200,235,255,.25),inset 0 -9px 18px rgba(160,215,255,.18),inset 9px 0 18px rgba(190,230,255,.14),inset -9px 0 18px rgba(190,230,255,.14);pointer-events:none}
.pa-eye{position:absolute;top:44%;width:13%;height:25%;border-radius:999px;background:linear-gradient(180deg,#fff,#eaf7ff);box-shadow:0 0 12px rgba(160,220,255,.9);filter:drop-shadow(0 1px 3px rgba(8,18,38,.5));transform-origin:center;will-change:transform;transition:width .3s,height .3s,top .3s,border-radius .3s;pointer-events:none;z-index:2}
.pa-orb__sheen,.pa-orb__rim{z-index:1}
html[data-mode="engineer"] .pa-eye{background:linear-gradient(180deg,#fff,#ffe9c9);box-shadow:0 0 12px rgba(255,205,120,.95)}
.pa-eye--l{left:31%}.pa-eye--r{right:31%}
.pa-orb[data-emo="Happy"] .pa-eye,.pa-mini[data-emo="Happy"] .pa-eye{height:13%;top:47%;border-radius:50% 50% 50% 50%/100% 100% 0% 0%}
.pa-orb[data-emo="Excited"] .pa-eye,.pa-mini[data-emo="Excited"] .pa-eye{height:30%;top:41%}
.pa-orb[data-emo="Listening"] .pa-eye,.pa-mini[data-emo="Listening"] .pa-eye{width:15%;height:29%;top:42%}
.pa-orb[data-emo="Thinking"] .pa-eye,.pa-mini[data-emo="Thinking"] .pa-eye{height:19%;top:38%}
.pa-orb[data-emo="Surprised"] .pa-eye,.pa-mini[data-emo="Surprised"] .pa-eye{width:17%;height:21%;top:43%;border-radius:50%}
.pa-orb[data-emo="Sleepy"] .pa-eye,.pa-mini[data-emo="Sleepy"] .pa-eye{height:6%;top:52%}
.pa-orb[data-emo="Speaking"] .pa-eye,.pa-mini[data-emo="Speaking"] .pa-eye{height:27%;top:43%}
.pa-panel{position:fixed;right:1.1rem;bottom:1.1rem;z-index:200;width:min(22rem,calc(100vw - 2rem));max-height:min(32rem,calc(100svh - 7rem));display:none;flex-direction:column;border-radius:20px;background:rgba(9,14,26,.82);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid rgba(160,210,255,.22);box-shadow:0 24px 60px rgba(0,0,0,.45);color:#eaf4ff;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;overflow:hidden}
.pa-panel.is-open{display:flex}
.pa-panel__head{display:flex;align-items:center;gap:.6rem;padding:.7rem .8rem;border-bottom:1px solid rgba(160,210,255,.14)}
.pa-mini{position:relative;width:30px;height:30px;flex:none;border-radius:50%;overflow:hidden;background:#0d2c50 url(/assets/img/agent-orb-blue.webp) center/cover;box-shadow:inset 0 0 0 1.5px rgba(190,230,255,.35)}
html[data-mode="engineer"] .pa-mini{background-image:url(/assets/img/agent-orb-orange.webp)}
.pa-mini .pa-eye{top:42%;height:26%}
.pa-panel__title{font-weight:700;font-size:.92rem;line-height:1.15;display:flex;flex-direction:column}
.pa-panel__title small{font-weight:500;font-size:.68rem;color:#9fc3e8}
.pa-panel__close{margin-left:auto;background:none;border:0;color:#cfe8ff;font-size:1.3rem;line-height:1;cursor:pointer;padding:.15rem .35rem}
.pa-log{padding:.8rem;display:flex;flex-direction:column;gap:.5rem;overflow-y:auto;min-height:6rem}
.pa-msg{max-width:86%;padding:.55rem .7rem;border-radius:14px;font-size:.85rem;line-height:1.45;white-space:pre-wrap}
.pa-msg--bot{align-self:flex-start;background:rgba(70,130,200,.20);border:1px solid rgba(140,200,255,.16)}
.pa-msg--you{align-self:flex-end;background:#eaf6ff;color:#0a2547}
.pa-chips{display:flex;flex-wrap:wrap;gap:.4rem;padding:0 .8rem .6rem}
.pa-chip{font-size:.72rem;font-weight:600;padding:.38rem .6rem;border-radius:999px;border:1px solid rgba(150,210,255,.35);background:rgba(120,180,255,.10);color:#d8efff;cursor:pointer}
.pa-chip:hover{background:rgba(120,180,255,.22)}
.pa-form{display:flex;gap:.45rem;padding:.6rem .7rem;border-top:1px solid rgba(160,210,255,.14)}
.pa-input{flex:1;min-width:0;background:rgba(255,255,255,.07);border:1px solid rgba(160,210,255,.25);border-radius:999px;color:#fff;padding:.5rem .8rem;font-size:.85rem;outline:none}
.pa-input::placeholder{color:#8fb4d8}
.pa-mic,.pa-send{flex:none;border:0;cursor:pointer;border-radius:999px;font-weight:700}
.pa-mic{width:2.3rem;height:2.3rem;display:grid;place-items:center;background:rgba(120,180,255,.14);color:#cfe8ff;border:1px solid rgba(160,210,255,.3)}
.pa-panel.is-listening .pa-mic{background:#e5484d;color:#fff;border-color:#e5484d}
.pa-send{background:#eaf6ff;color:#0a2547;padding:0 .95rem;font-size:.82rem}
@property --pa-a{syntax:'<angle>';initial-value:0deg;inherits:false}
.pa-siri{position:fixed;inset:0;z-index:300;pointer-events:none;opacity:0;transition:opacity .45s ease}
.pa-siri.is-on{opacity:1}
.pa-siri__ring,.pa-siri__halo,.pa-siri__wave{position:absolute;inset:0;border:5px solid transparent;background:conic-gradient(from var(--pa-a),#ff5f8f,#ff9f43,#f7e94b,#4be38a,#39c2ff,#7a5cff,#e05cff,#ff5f8f) border-box;-webkit-mask:linear-gradient(#fff 0 0) padding-box,linear-gradient(#fff 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#fff 0 0) padding-box,linear-gradient(#fff 0 0);mask-composite:exclude;animation:pa-spin 9s linear infinite}
.pa-siri__halo{filter:blur(20px);opacity:.55}
.pa-siri__wave{filter:blur(7px);opacity:.5}
.pa-siri.is-listening{animation:pa-energy 1.15s ease-in-out infinite}
.pa-siri.is-listening .pa-siri__ring{animation:pa-spin 3.6s linear infinite}
.pa-siri.is-listening .pa-siri__halo{animation:pa-spin 5.5s linear infinite reverse,pa-halo 1.15s ease-in-out infinite}
.pa-siri.is-listening .pa-siri__wave{animation:pa-spin 7s linear infinite,pa-wave 2.8s ease-in-out infinite}
@keyframes pa-spin{to{--pa-a:360deg}}
@keyframes pa-energy{0%,100%{filter:brightness(1)}50%{filter:brightness(1.32)}}
@keyframes pa-halo{0%,100%{opacity:.45;filter:blur(15px)}50%{opacity:.85;filter:blur(30px)}}
@keyframes pa-wave{0%,100%{transform:translate(0,0) scale(1)}25%{transform:translate(5px,-4px) scale(1.012)}50%{transform:translate(-4px,3px) scale(1.02)}75%{transform:translate(-5px,-3px) scale(1.012)}}
.pa-orb.is-listening{animation:pa-orbpulse 1.15s ease-in-out infinite}
@keyframes pa-orbpulse{0%,100%{box-shadow:inset 0 0 0 2px rgba(190,230,255,.30),0 10px 22px rgba(4,16,34,.35),0 0 0 0 rgba(120,200,255,.45)}50%{box-shadow:inset 0 0 0 2px rgba(190,230,255,.30),0 10px 22px rgba(4,16,34,.35),0 0 0 10px rgba(120,200,255,0)}}
@media (max-width:560px){
.pa-panel{left:.6rem;right:.6rem;bottom:.6rem;width:auto;max-height:66svh;border-radius:22px}
.pa-bubble{position:fixed;top:calc(var(--nav-h,4rem) + 12px);left:50%;right:auto;margin-left:0;width:min(320px,calc(100vw - 24px));font-size:.86rem;padding:.95rem 2.1rem 1rem 1.05rem;border-radius:20px}
.pa-caption{bottom:.8rem;font-size:.92rem;padding:.65rem 1rem;max-width:94vw}
.pa-siri__ring,.pa-siri__halo,.pa-siri__wave{border-width:4px}
}
@media (max-width:380px){
.pa-caption{font-size:.86rem}
.pa-msg{max-width:92%}
}
@media (orientation:landscape) and (max-height:520px){
.pa-bubble{width:min(268px,calc(100vw - 32px));font-size:.8rem;line-height:1.45;padding:.7rem 1.9rem .75rem .9rem;border-radius:16px}
.pa-panel{max-height:88svh}
.pa-caption{bottom:.6rem}
}
@media (max-width:1024px) and (pointer:coarse){
.pa-siri__halo{filter:blur(10px)}
.pa-siri__wave{filter:blur(4px)}
.pa-siri.is-listening{animation:none}
.pa-siri.is-listening .pa-siri__halo{animation:pa-spin 5.5s linear infinite reverse}
.pa-siri.is-listening .pa-siri__wave{animation:pa-spin 7s linear infinite}
}
.pa-caption{position:fixed;left:50%;bottom:2rem;transform:translate(-50%,16px);z-index:301;max-width:min(34rem,92vw);padding:.65rem 1.05rem;border-radius:999px;background:rgba(9,14,26,.82);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid rgba(160,210,255,.28);box-shadow:0 14px 40px rgba(0,0,0,.4);color:#eaf4ff;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;font-size:.92rem;line-height:1.45;text-align:center;opacity:0;pointer-events:none;transition:opacity .35s ease,transform .35s ease;cursor:pointer}
.pa-caption.is-show{opacity:1;transform:translate(-50%,0);pointer-events:auto}
.pa-ribbons{display:none!important}
.pa-siri{--pa-level:0;position:fixed;inset:0;width:100vw;height:100dvh;pointer-events:none!important;opacity:0!important;background:none!important;animation:none!important;transition:opacity .7s ease}
.pa-siri.is-on.is-listening{opacity:calc(.62 + var(--pa-level)*.38)!important;animation:none!important}
.pa-siri__ring,.pa-siri__halo,.pa-siri__wave{display:none!important}
.pa-siri::before,.pa-siri::after{content:"";position:absolute;inset:0;pointer-events:none}
.pa-siri::before{box-shadow:inset 0 0 calc(70px + var(--pa-level)*100px) calc(4px + var(--pa-level)*24px) rgba(88,101,242,.55),inset 0 0 calc(150px + var(--pa-level)*170px) calc(22px + var(--pa-level)*52px) rgba(168,85,247,.38),inset 0 0 calc(250px + var(--pa-level)*230px) calc(48px + var(--pa-level)*86px) rgba(236,72,153,.22);animation:paSiriDrift 7s ease-in-out infinite alternate}
.pa-siri::after{box-shadow:inset 0 0 calc(60px + var(--pa-level)*90px) calc(2px + var(--pa-level)*20px) rgba(34,211,238,.42),inset 0 0 calc(170px + var(--pa-level)*180px) calc(28px + var(--pa-level)*56px) rgba(45,212,191,.28),inset 0 0 calc(280px + var(--pa-level)*240px) calc(56px + var(--pa-level)*90px) rgba(251,146,60,.20);opacity:calc(.45 + var(--pa-level)*.55);mix-blend-mode:screen;animation:paSiriDrift 9s ease-in-out infinite alternate-reverse}
@keyframes paSiriDrift{0%{filter:hue-rotate(-18deg) saturate(1.05);transform:scale(1)}50%{filter:hue-rotate(24deg) saturate(1.35)}100%{filter:hue-rotate(58deg) saturate(1.15);transform:scale(1.04)}}
@media (prefers-reduced-motion: reduce){.pa-siri__ring,.pa-siri__halo{animation:none}}
@media (max-width:820px){.pa-orb{width:44px;height:44px}}
`;
    var st = document.createElement('style');
    st.id = 'pa-styles';
    st.textContent = css;
    document.head.appendChild(st);
  }
})();
;(function(){var s=document.createElement('style');s.id='pa-siri-thin-deep';var sh='inset 0 calc(11px + var(--pa-level)*6px) calc(18px + var(--pa-level)*12px) calc(-15px + var(--pa-level)*6px) #ff007a,inset 0 calc(-11px - var(--pa-level)*6px) calc(18px + var(--pa-level)*12px) calc(-15px + var(--pa-level)*6px) #0047ff,inset calc(11px + var(--pa-level)*6px) 0 calc(18px + var(--pa-level)*12px) calc(-15px + var(--pa-level)*6px) #7c00ff,inset calc(-11px - var(--pa-level)*6px) 0 calc(18px + var(--pa-level)*12px) calc(-15px + var(--pa-level)*6px) #ff5a00';s.textContent='body .pa-siri::before{box-shadow:'+sh+'!important;border:0!important;background:none!important;mix-blend-mode:normal!important;animation:paSiriThin 7s ease-in-out infinite alternate!important}body .pa-siri::after{box-shadow:'+sh+'!important;border:0!important;background:none!important;mix-blend-mode:normal!important;opacity:calc(.28 + var(--pa-level)*.42)!important;animation:paSiriThin 9s ease-in-out infinite alternate-reverse!important}@keyframes paSiriThin{0%{filter:saturate(1.15);transform:scale(1)}100%{filter:saturate(1.35);transform:scale(1.01)}}';(document.head||document.documentElement).appendChild(s);})();
