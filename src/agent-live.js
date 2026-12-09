/* Aryan's portfolio voice agent — Gemini Live streaming engine.
   The streaming upgrade for the orb assistant: instead of recording a
   whole utterance, waiting for silence, uploading one file and waiting
   for a full reply (the classic path in agent.js, kept untouched as a
   fallback), this engine holds ONE WebSocket open to the Gemini Live
   API and streams microphone PCM up and model audio down continuously,
   the same architecture Gemini's own voice assistant uses.

   Auth: the browser never sees the API key. It asks /api/live-token
   for a short lived ephemeral token (the session setup, including the
   system instruction with Aryan's real profile, is locked into the
   token server side) and connects to the constrained endpoint.

   House rules kept from the classic build:
   - NO SUBTITLES: transcriptions are used only for conversation
     memory and the (closed during a session) panel log, never shown
     on screen during a voice session.
   - The mic stays CLOSED while the assistant is speaking, so it can
     never hear itself. The one exception is the visitor's tap, which
     interrupts playback and reopens the mic (true barge in).
   - The model signals the section for each answer by calling the
     show_section function; the page scrolls exactly like before.

   Exposes window.PortfolioLive = { supported, start, stop, interrupt,
   isActive, isSpeaking }. agent.js routes startSiri() here only when
   live mode is switched on (see the bridge in agent.js); any failure
   calls back onFallback and the classic ears take over. */
(function () {
  'use strict';
  if (window.PortfolioLive) return;

  var WS_BASE = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=';
  var MODELS = ['gemini-4-live', 'gemini-3.1-flash-live-preview', 'gemini-2.5-flash-native-audio-preview-12-2025'];
  var IN_RATE = 16000;   /* Live API input: 16 bit PCM, 16 kHz, mono */
  var OUT_RATE = 24000;  /* Live API output: 16 bit PCM, 24 kHz, mono */

  var S = null; /* session state, one at a time */
  var sharedPlayCtx = null; /* playback context, unlocked by the tap */

  /* Mobile browsers only unlock audio inside a user gesture. The orb
     tap IS the gesture, so agent.js calls unlock() synchronously from
     the tap handler: the playback context is created and resumed
     there, and a silent buffer is played through it. Streamed chunks
     that arrive seconds later then play reliably on iOS Safari and
     Chrome instead of starting into a suspended context, which was
     the old "assistant seems stuck on mobile" failure. */
  function unlock() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!sharedPlayCtx) sharedPlayCtx = new AC();
      if (sharedPlayCtx.state === 'suspended' && sharedPlayCtx.resume) sharedPlayCtx.resume();
      var buf = sharedPlayCtx.createBuffer(1, 1, 22050);
      var src = sharedPlayCtx.createBufferSource();
      src.buffer = buf;
      src.connect(sharedPlayCtx.destination);
      try { src.start(0); } catch (e) {}
    } catch (e) {}
  }

  function supported() {
    return !!(
      window.WebSocket &&
      (window.AudioContext || window.webkitAudioContext) &&
      navigator.mediaDevices && navigator.mediaDevices.getUserMedia &&
      'fetch' in window
    );
  }

  function freshState(cb) {
    return {
      cb: cb || {},
      stopped: false,
      ready: false,          /* setupComplete received */
      modelIndex: 0,
      ws: null,
      token: null,
      setup: null,
      sessionHandle: null,
      resumedOnce: false,
      stream: null,          /* mic MediaStream */
      capCtx: null,          /* capture AudioContext */
      capNode: null,         /* worklet or script processor node */
      capSource: null,
      playSources: [],       /* scheduled BufferSources, for flushing */
      playNext: 0,           /* next playback start time */
      speaking: false,       /* model audio is playing or scheduled */
      speakTimer: null,
      userBuf: '',
      modelBuf: '',
      lastSpeechAt: Date.now(),
      idleTimer: null,
      kickoff: ''
    };
  }

  function emit(name, arg) {
    if (S && S.cb && typeof S.cb[name] === 'function') {
      try { S.cb[name](arg); } catch (e) {}
    }
  }

  /* Live failures must never vanish again: the panel log (hidden
     while the panel is closed, so the NO SUBTITLES rule holds) and
     the console both get the real reason. The first version of this
     engine swallowed a fatal framing bug for exactly this reason:
     the server sends every message as a BINARY WebSocket frame, the
     browser default delivers those as Blob objects, and the old
     handler's JSON.parse(Blob) threw into an empty catch, so
     setupComplete was discarded and the session died in silence. */
  function logLive(text) {
    try { console.info('[live] ' + text); } catch (e) {}
    emit('onLog', text);
  }

  /* ───────────── base64 for PCM chunks ───────────── */
  function b64FromInt16(pcm) {
    var bytes = new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength);
    var bin = '';
    var CH = 0x8000;
    for (var i = 0; i < bytes.length; i += CH) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    }
    return btoa(bin);
  }
  function int16FromB64(b64) {
    var bin = atob(b64);
    var out = new Int16Array(bin.length / 2);
    for (var i = 0; i < out.length; i++) {
      out[i] = bin.charCodeAt(i * 2) | (bin.charCodeAt(i * 2 + 1) << 8);
    }
    return out;
  }

  /* ───────────── token + connect ───────────── */
  function fetchToken(model) {
    return fetch('/api/live-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: model })
    }).then(function (r) {
      if (!r.ok) throw new Error('token http ' + r.status);
      return r.json();
    });
  }

  function connect() {
    var model = MODELS[S.modelIndex];
    fetchToken(model).then(function (data) {
      if (!S || S.stopped) return;
      S.token = data.token;
      S.setup = data.setup;
      openSocket(data);
    }).catch(function (err) {
      if (!S || S.stopped) return;
      logLive('token request failed: ' + (err && err.message ? err.message : 'network error'));
      nextModelOrFallback('token');
    });
  }

  function openSocket(data) {
    var ws;
    try {
      ws = new WebSocket(WS_BASE + encodeURIComponent(data.token));
    } catch (e) { logLive('socket could not be created: ' + (e && e.message)); nextModelOrFallback('ws'); return; }
    S.ws = ws;
    /* The Live API sends EVERY server message as a binary frame whose
       payload is JSON text (verified live: setupComplete, resumption
       updates and audio turns all arrive binary). The browser default
       binaryType is 'blob', which hands onmessage a Blob that
       JSON.parse cannot read; request ArrayBuffers and decode every
       frame shape explicitly instead. */
    try { ws.binaryType = 'arraybuffer'; } catch (e) {}
    ws.onopen = function () {
      if (!S || S.stopped || S.ws !== ws) return;
      var setup = {};
      for (var k in data.setup) setup[k] = data.setup[k];
      setup.sessionResumption = S.sessionHandle ? { handle: S.sessionHandle } : {};
      try { ws.send(JSON.stringify({ setup: setup })); } catch (e) { logLive('setup send failed: ' + (e && e.message)); }
    };
    ws.onmessage = function (ev) {
      if (!S || S.stopped || S.ws !== ws) return;
      var d = ev.data;
      if (typeof d === 'string') { handleFrame(d); return; }
      if (d && typeof d.text === 'function') { /* Blob, if binaryType was ignored */
        d.text().then(function (t) {
          if (S && !S.stopped && S.ws === ws) handleFrame(t);
        }, function () { logLive('could not read a server frame'); });
        return;
      }
      if (d instanceof ArrayBuffer) {
        try { handleFrame(new TextDecoder().decode(d)); } catch (e) { logLive('could not decode a server frame'); }
        return;
      }
      logLive('ignored a server frame of unknown type');
    };
    ws.onerror = function () { logLive('socket error'); /* onclose follows and decides */ };
    ws.onclose = function (ev) {
      if (!S || S.stopped || S.ws !== ws) return;
      if (!S.ready) {
        logLive('socket closed before setup completed, code ' + (ev && ev.code) + (ev && ev.reason ? ', reason: ' + ev.reason : ''));
        nextModelOrFallback('closed before setup');
        return;
      }
      /* A live session dropped mid conversation (connections rotate
         roughly every 10 minutes; GoAway normally warns us first).
         One resume attempt with the stored handle and a fresh token;
         if that fails, the classic ears take over. */
      if (S.sessionHandle && !S.resumedOnce) {
        S.resumedOnce = true;
        S.ready = false;
        connect();
      } else {
        fail('closed');
      }
    };
  }

  function nextModelOrFallback(why) {
    if (!S || S.stopped) return;
    if (S.modelIndex < MODELS.length - 1) {
      S.modelIndex++;
      S.ready = false;
      connect();
    } else {
      fail(why);
    }
  }

  function fail(why) {
    logLive('live voice failed (' + why + '); the classic ears are taking over');
    var cb = S && S.cb;
    stop();
    if (cb && typeof cb.onFallback === 'function') {
      try { cb.onFallback(why); } catch (e) {}
    }
  }

  /* ───────────── server messages ───────────── */
  /* One decoded frame: JSON text in, parsed message out. A frame
     that does not parse is logged with its head, never dropped
     silently (that silence is what hid the binary framing bug). */
  function handleFrame(text) {
    var msg = null;
    try { msg = JSON.parse(text); } catch (e) {
      logLive('unparseable server frame: ' + String(text).slice(0, 120));
      return;
    }
    if (msg) handleMessage(msg);
  }

  function handleMessage(msg) {
    if (msg.setupComplete) {
      S.ready = true;
      logLive('session open, setup accepted');
      emit('onReady');
      startCapture();
      if (S.kickoff) {
        sendJson({
          clientContent: {
            turns: [{ role: 'user', parts: [{ text: S.kickoff }] }],
            turnComplete: true
          }
        });
        S.kickoff = '';
      }
      return;
    }
    if (msg.sessionResumptionUpdate) {
      var u = msg.sessionResumptionUpdate;
      if (u.resumable && u.newHandle) S.sessionHandle = u.newHandle;
      return;
    }
    if (msg.goAway) {
      /* The server is about to rotate this connection. Resume on a
         fresh socket with the stored handle so the conversation, and
         its context, carry straight over. S.ws is cleared first so
         the old socket's close event cannot trigger a second,
         competing reconnect. */
      var old = S.ws;
      S.ws = null;
      S.ready = false;
      S.resumedOnce = true;
      try { if (old) old.close(); } catch (e) {}
      connect();
      return;
    }
    if (msg.toolCall) { handleToolCall(msg.toolCall); return; }
    if (msg.toolCallCancellation) return;
    var sc = msg.serverContent;
    if (!sc) return;
    if (sc.inputTranscription && sc.inputTranscription.text) {
      S.userBuf += sc.inputTranscription.text;
    }
    if (sc.outputTranscription && sc.outputTranscription.text) {
      S.modelBuf += sc.outputTranscription.text;
    }
    if (sc.interrupted) {
      flushPlayback();
      setSpeaking(false);
    }
    if (sc.modelTurn && sc.modelTurn.parts) {
      for (var i = 0; i < sc.modelTurn.parts.length; i++) {
        var part = sc.modelTurn.parts[i];
        if (part.inlineData && part.inlineData.data) playChunk(part.inlineData.data);
      }
    }
    if (sc.turnComplete) {
      var userText = S.userBuf.trim();
      var modelText = S.modelBuf.trim();
      S.userBuf = ''; S.modelBuf = '';
      if (userText) emit('onUserText', userText);
      if (modelText) emit('onModelText', modelText);
      emit('onEmotion', 'Happy');
      /* the gate reopens by itself once the scheduled audio drains
         (see setSpeaking / the drain timer in playChunk) */
    }
  }

  function handleToolCall(toolCall) {
    var responses = [];
    var calls = toolCall.functionCalls || [];
    for (var i = 0; i < calls.length; i++) {
      var fc = calls[i];
      var result = { result: 'ok' };
      if (fc.name === 'show_section') {
        var section = fc.args && fc.args.section;
        var allowed = ['about', 'stack', 'experience', 'work', 'certificates', 'contact', 'hero'];
        if (allowed.indexOf(section) !== -1) emit('onSection', section);
        else result = { result: 'unknown section' };
      } else {
        result = { result: 'unknown function' };
      }
      responses.push({ id: fc.id, name: fc.name, response: result });
    }
    if (responses.length) sendJson({ toolResponse: { functionResponses: responses } });
  }

  function sendJson(obj) {
    if (S && S.ws && S.ws.readyState === WebSocket.OPEN) {
      try { S.ws.send(JSON.stringify(obj)); } catch (e) {}
    }
  }

  /* ───────────── playback: streamed 24 kHz PCM, gapless ───────────── */
  function playCtx() {
    if (!sharedPlayCtx) unlock();
    if (sharedPlayCtx && sharedPlayCtx.state === 'suspended' && sharedPlayCtx.resume) sharedPlayCtx.resume();
    return sharedPlayCtx;
  }
  function playChunk(b64) {
    var ctx = playCtx();
    var pcm = int16FromB64(b64);
    if (!pcm.length) return;
    var buf = ctx.createBuffer(1, pcm.length, OUT_RATE);
    var data = buf.getChannelData(0);
    for (var i = 0; i < pcm.length; i++) data[i] = pcm[i] / 32768;
    var src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    var startAt = Math.max(ctx.currentTime + 0.03, S.playNext || 0);
    try { src.start(startAt); } catch (e) { return; }
    S.playNext = startAt + buf.duration;
    S.playSources.push(src);
    src.onended = function () {
      var ix = S.playSources.indexOf(src);
      if (ix !== -1) S.playSources.splice(ix, 1);
    };
    setSpeaking(true);
    armDrainTimer();
  }
  function armDrainTimer() {
    if (!S) return;
    clearTimeout(S.speakTimer);
    var ctx = sharedPlayCtx;
    if (!ctx) return;
    var wait = Math.max(0, (S.playNext - ctx.currentTime) * 1000) + 120;
    S.speakTimer = setTimeout(function () {
      if (!S || S.stopped) return;
      if (!S.playSources.length) setSpeaking(false);
      else armDrainTimer();
    }, wait);
  }
  function flushPlayback() {
    if (!S) return;
    for (var i = 0; i < S.playSources.length; i++) {
      try { S.playSources[i].stop(); } catch (e) {}
    }
    S.playSources = [];
    S.playNext = 0;
    clearTimeout(S.speakTimer);
  }
  function setSpeaking(on) {
    if (!S) return;
    if (S.speaking === on) return;
    S.speaking = on;
    emit('onEmotion', on ? 'Speaking' : 'Listening');
  }

  /* ───────────── capture: continuous 16 kHz PCM up ─────────────
     The gate: chunks are only sent while the assistant is NOT
     speaking. While it speaks the mic stream is held back entirely,
     so the assistant can never hear its own voice. A visitor tap
     (interrupt()) flushes playback and the gate opens again. */
  function gateOpen() {
    return S && !S.stopped && S.ready && !S.speaking;
  }
  function sendPcm(pcm, peak) {
    if (peak > 0.02) S.lastSpeechAt = Date.now();
    if (!gateOpen()) return;
    sendJson({
      realtimeInput: {
        audio: { data: b64FromInt16(pcm), mimeType: 'audio/pcm;rate=' + IN_RATE }
      }
    });
  }

  var WORKLET_SRC = [
    'class PaMic extends AudioWorkletProcessor {',
    '  constructor() { super(); this.acc = []; this.out = []; this.pos = 0; this.ratio = sampleRate / 16000; }',
    '  process(inputs) {',
    '    var input = inputs[0];',
    '    if (input && input[0]) {',
    '      var ch = input[0];',
    '      for (var i = 0; i < ch.length; i++) this.acc.push(ch[i]);',
    '      while (this.pos + 1 < this.acc.length) {',
    '        var idx = Math.floor(this.pos); var frac = this.pos - idx;',
    '        this.out.push(this.acc[idx] * (1 - frac) + this.acc[idx + 1] * frac);',
    '        this.pos += this.ratio;',
    '      }',
    '      var consumed = Math.floor(this.pos);',
    '      if (consumed > 0) { this.acc.splice(0, consumed); this.pos -= consumed; }',
    '      while (this.out.length >= 1600) {',
    '        var chunk = this.out.splice(0, 1600);',
    '        var pcm = new Int16Array(1600); var peak = 0;',
    '        for (var j = 0; j < 1600; j++) {',
    '          var v = Math.max(-1, Math.min(1, chunk[j]));',
    '          pcm[j] = v * 32767; if (Math.abs(v) > peak) peak = Math.abs(v);',
    '        }',
    '        this.port.postMessage({ pcm: pcm.buffer, peak: peak }, [pcm.buffer]);',
    '      }',
    '    }',
    '    return true;',
    '  }',
    '}',
    'registerProcessor("pa-mic", PaMic);'
  ].join('\n');

  function startCapture() {
    if (!S || S.stopped) return;
    navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    }).then(function (stream) {
      if (!S || S.stopped) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
      S.stream = stream;
      var AC = window.AudioContext || window.webkitAudioContext;
      var ctx = new AC();
      S.capCtx = ctx;
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
      var source = ctx.createMediaStreamSource(stream);
      S.capSource = source;
      if (ctx.audioWorklet && typeof ctx.audioWorklet.addModule === 'function') {
        var url = URL.createObjectURL(new Blob([WORKLET_SRC], { type: 'application/javascript' }));
        ctx.audioWorklet.addModule(url).then(function () {
          URL.revokeObjectURL(url);
          if (!S || S.stopped) return;
          var node = new AudioWorkletNode(ctx, 'pa-mic');
          node.port.onmessage = function (ev) {
            if (!S) return;
            sendPcm(new Int16Array(ev.data.pcm), ev.data.peak || 0);
          };
          source.connect(node);
          S.capNode = node;
          emit('onEmotion', 'Listening');
        }).catch(function () { scriptProcessorCapture(ctx, source); });
      } else {
        scriptProcessorCapture(ctx, source);
      }
      armIdleWatch();
    }).catch(function (err) {
      logLive('microphone unavailable: ' + (err && (err.name || err.message) ? (err.name || err.message) : 'permission denied'));
      fail('mic');
    });
  }

  /* Fallback capture for browsers without AudioWorklet (older
     Safari): ScriptProcessor with the same 16 kHz resampling. */
  function scriptProcessorCapture(ctx, source) {
    if (!S || S.stopped) return;
    var node = ctx.createScriptProcessor(4096, 1, 1);
    var ratio = ctx.sampleRate / IN_RATE;
    var acc = [], pos = 0;
    node.onaudioprocess = function (ev) {
      if (!S) return;
      var ch = ev.inputBuffer.getChannelData(0);
      var out = [];
      for (var i = 0; i < ch.length; i++) acc.push(ch[i]);
      while (pos + 1 < acc.length) {
        var idx = Math.floor(pos); var frac = pos - idx;
        out.push(acc[idx] * (1 - frac) + acc[idx + 1] * frac);
        pos += ratio;
      }
      var consumed = Math.floor(pos);
      if (consumed > 0) { acc.splice(0, consumed); pos -= consumed; }
      if (!out.length) return;
      var pcm = new Int16Array(out.length);
      var peak = 0;
      for (var j = 0; j < out.length; j++) {
        var v = Math.max(-1, Math.min(1, out[j]));
        pcm[j] = v * 32767; if (Math.abs(v) > peak) peak = Math.abs(v);
      }
      sendPcm(pcm, peak);
    };
    source.connect(node);
    node.connect(ctx.destination); /* ScriptProcessor only runs connected */
    S.capNode = node;
    emit('onEmotion', 'Listening');
  }

  function armIdleWatch() {
    clearInterval(S.idleTimer);
    S.idleTimer = setInterval(function () {
      if (!S || S.stopped) return;
      if (!S.speaking && Date.now() - S.lastSpeechAt > 60000) {
        var cb = S.cb;
        stop();
        if (cb && typeof cb.onEnd === 'function') {
          try { cb.onEnd('idle'); } catch (e) {}
        }
      }
    }, 5000);
  }

  /* ───────────── public API ───────────── */
  function start(cb, opts) {
    if (S) stop();
    S = freshState(cb);
    S.kickoff = (opts && opts.kickoff) || '';
    if (!supported()) { fail('unsupported'); return; }
    connect();
  }

  function stop() {
    if (!S) return;
    var st = S;
    S = null;
    st.stopped = true;
    clearInterval(st.idleTimer);
    clearTimeout(st.speakTimer);
    if (st.ws) { try { st.ws.close(); } catch (e) {} st.ws = null; }
    if (st.capNode) { try { st.capNode.disconnect(); } catch (e) {} }
    if (st.capSource) { try { st.capSource.disconnect(); } catch (e) {} }
    if (st.stream) { st.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); }
    if (st.capCtx) { try { st.capCtx.close(); } catch (e) {} }
    /* the shared playback context is NOT closed: it was unlocked by
       the visitor's tap and stays unlocked for the next session */
    for (var i = 0; i < st.playSources.length; i++) {
      try { st.playSources[i].stop(); } catch (e) {}
    }
  }

  /* The visitor's tap while the assistant is speaking: stop the
     voice at once and reopen the mic, so the visitor's next words
     reach the model and it barge in interrupts properly. */
  function interrupt() {
    if (!S || S.stopped) return;
    flushPlayback();
    setSpeaking(false);
    S.lastSpeechAt = Date.now();
  }

  window.PortfolioLive = {
    supported: supported,
    unlock: unlock,
    start: start,
    stop: stop,
    interrupt: interrupt,
    isActive: function () { return !!S && !S.stopped; },
    isSpeaking: function () { return !!S && S.speaking; }
  };
})();
