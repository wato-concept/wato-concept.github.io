/* What Are the Odds? — experience engine
   GSAP + ScrollTrigger for scroll cinematography, Lenis for smooth scroll.
   Everything degrades: no JS → static page; reduced motion → final states. */
(() => {
  const root = document.documentElement;
  // the story always opens on the past
  if ('scrollRestoration' in history && !location.hash) { history.scrollRestoration = 'manual'; scrollTo(0, 0); }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = () => matchMedia('(max-width: 820px)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ─── Photo register (Wikimedia Commons, verified licenses) ─── */
  const FP = (f, w = 900) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}?width=${w}`;
  const PAGE = f => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f)}`;
  const PHOTOS = [
    { f: 'Mike_Lindell_(53511570723)(cropped)(1).jpg', date: 'January 2024', by: 'Gage Skidmore', lic: 'CC BY-SA 2.0', use: 'The Transformation · Now' },
    { f: 'Mike_Lindell_(53809176191)(cropped).jpg', date: 'June 2024', by: 'Gage Skidmore', lic: 'CC BY-SA 2.0', use: 'Act III' },
    { f: 'Mike_Lindell_by_Gage_Skidmore.jpg', date: 'June 2020', by: 'Gage Skidmore', lic: 'CC BY-SA 3.0', use: 'Act IV · The Transformation · Then' },
    { f: 'Mike_Lindell_2023_by_Gage_Skidmore.jpg', date: 'July 2023', by: 'Gage Skidmore', lic: 'CC BY-SA 2.0', use: 'Act VI' },
    { f: 'Mike_Lindell_2022_(52044060954)_(cropped).jpg', date: 'May 2022', by: 'Matt Johnson', lic: 'CC BY 2.0', use: 'Epilogue' },
    { f: 'Mike_Lindell_CPAC_2020.jpg', date: 'February 2020', by: 'Jared Holt (Jaredlholt)', lic: 'CC BY-SA 4.0', use: 'Archive' },
    { f: 'Mike_Lindell_(52586800704)_(cropped).jpg', date: 'December 2022', by: 'Gage Skidmore', lic: 'CC BY-SA 2.0', use: 'Archive' },
    { f: 'Mike_Lindell_(53511531888)_(cropped).jpg', date: 'January 2024', by: 'Gage Skidmore', lic: 'CC BY-SA 2.0', use: 'Archive' },
    { f: 'Mike_Lindell_by_Gage_Skidmore_2.jpg', date: 'February 2025', by: 'Gage Skidmore', lic: 'CC BY-SA 3.0', use: 'Archive' },
    { f: 'Mike_Lindell_(52586975600).jpg', date: 'December 2022', by: 'Gage Skidmore', lic: 'CC BY-SA 2.0', use: 'Archive' },
    { f: 'Mike_Lindell_(54351518394).jpg', date: 'February 2025', by: 'Gage Skidmore', lic: 'CC BY-SA 2.0', use: 'Archive' },
    { f: 'Mike_Lindell_(52043863673)_(cropped).jpg', date: 'May 2022', by: 'Matt Johnson', lic: 'CC BY 2.0', use: 'Archive' },
  ];
  const ARCHIVE_ORDER = [5, 2, 4, 11, 6, 9, 3, 7, 0, 1, 8, 10];

  /* Archive grid */
  const grid = $('#archiveGrid');
  ARCHIVE_ORDER.forEach(i => {
    const p = PHOTOS[i];
    const fig = document.createElement('figure');
    fig.className = 'arc';
    fig.tabIndex = 0;
    fig.setAttribute('role', 'button');
    fig.setAttribute('aria-label', `Open photograph: Mike Lindell, ${p.date}`);
    fig.innerHTML = `<img src="${FP(p.f, 700)}" alt="Mike Lindell, ${p.date}" loading="lazy" width="700" height="933"><figcaption><b>Mike Lindell · ${p.date}</b>${p.by} · ${p.lic}</figcaption>`;
    const open = () => openLightbox(p);
    fig.addEventListener('click', open);
    fig.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    grid.appendChild(fig);
  });

  /* Credits list */
  $('#creditsList').innerHTML = PHOTOS.map(p =>
    `<li><a href="${PAGE(p.f)}" target="_blank" rel="noopener">${p.f.replace(/_/g, ' ')}</a> — ${p.by}, ${p.date}, ${p.lic}. <span style="opacity:.6">${p.use}.</span></li>`
  ).join('') + `<li>Book cover: <em>What Are the Odds?</em>, BroadStreet Publishing, 2020 — shown for identification only.</li>`
    + `<li>Opening · Before: AI-assisted visual reconstruction of an addiction-era reference photograph. Not an original historical photograph.</li>`
    + `<li>Opening · After: cover portrait of <em>What Are the Odds?</em> — use pending authorization from the rights holder.</li>`
    + `<li>Opening score · original composition for this concept, performed with open-licensed recorded instruments (CC0): VSCO 2 Community Edition by Versilian Studios (orchestral percussion, cello and violin sections, horns, trumpets, trombones) and Emilyguitar by Karoryfer Samples (electric guitar).</li>`;

  /* Dialogs */
  const lb = $('#lightbox');
  function openLightbox(p) {
    $('img', lb).src = FP(p.f, 1600);
    $('img', lb).alt = `Mike Lindell, ${p.date}`;
    $('figcaption', lb).innerHTML = `Mike Lindell · ${p.date}<br>Photo: ${p.by} · <a href="${PAGE(p.f)}" target="_blank" rel="noopener">${p.lic} · Wikimedia Commons</a>`;
    lb.showModal();
  }
  $$('dialog').forEach(d => {
    d.addEventListener('click', e => { if (e.target === d || e.target.hasAttribute('data-close')) d.close(); });
  });
  $('#creditsBtn').addEventListener('click', () => $('#credits').showModal());

  /* Chapters overlay */
  const idxBtn = $('#indexBtn'), chapters = $('#chapters');
  const toggleIdx = (open) => {
    chapters.hidden = !open;
    idxBtn.setAttribute('aria-expanded', open);
    idxBtn.textContent = open ? 'Close' : 'Chapters';
    if (open) $('a', chapters).focus();
  };
  idxBtn.addEventListener('click', () => toggleIdx(chapters.hidden));
  chapters.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a) return;
    e.preventDefault();
    toggleIdx(false);
    goTo(a.getAttribute('href'));
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !chapters.hidden) { toggleIdx(false); idxBtn.focus(); } });

  /* Sound: an original generative score (WebAudio), off by default */
  let audio = null;
  const soundBtn = $('#soundBtn');
  let chose = false;
  // iPhone: let the score play even with the ringer switch on silent (Audio Session API, Safari 16.4+),
  // and wake the audio route on older iOS with a silent media element played inside the gesture.
  const unlockIOS = () => {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    try { const a = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='); a.playsInline = true; a.play().catch(() => {}); } catch (e) {}
  };
  soundBtn.addEventListener('click', () => {
    chose = true;
    const on = soundBtn.getAttribute('aria-pressed') !== 'true';
    if (on) unlockIOS();
    if (on && !audio) audio = makeScore();
    if (on && audio) audio.story(storyP);
    if (audio) audio.set(on);
    soundBtn.setAttribute('aria-pressed', on);
    soundBtn.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
    $('.ui__lbl', soundBtn).textContent = on ? 'Sound on' : 'Sound off';
    root.classList.toggle('sound-on', on);
  });
  // the score is part of the film: it starts with the visitor's first tap, click or key
  // (browsers allow audio only after a gesture), unless they have already used the sound control
  const firstGesture = e => {
    ['pointerup', 'keydown', 'touchend'].forEach(t => removeEventListener(t, firstGesture, true));
    if (!chose && !soundBtn.contains(e.target)) soundBtn.click();
  };
  ['pointerup', 'keydown', 'touchend'].forEach(t => addEventListener(t, firstGesture, true));
  let storyP = reduced ? 1 : 0;
  function makeScore() {
    /* CINEMATIC TRIUMPH — an original score for the opening, composed for this concept.
       120 BPM, D. Recorded instruments only (open-licensed samples, see assets/score/LICENSES.md):
       orchestral percussion, cello and violin sections (spiccato and sustain), horns, trumpets, trombones,
       and a real electric guitar driven through an amp-style drive.
       THE PAST: the engine starts (spiccato, muted guitar, kick) · THE FRACTURE: the build (timpani,
       rising brass, snare roll swelling with the scroll) · THE REVEAL: impact on the next beat and the
       full theme, brass and strings over a rock pulse. Sections follow the hero timeline. */
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    const N = n => { const m = /^([A-G])([#b]?)(-?\d)$/.exec(n); return 12 * (+m[3] + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };

    // mix: buses → glue compressor → out, with a short bright room
    const master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = .01; comp.release.value = .25;
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .1;
    const stage = ctx.createGain(); stage.gain.value = .5;   // the dramatic arc: quiet engine → build → full
    master.connect(stage); stage.connect(comp); comp.connect(lim); lim.connect(ctx.destination);
    const hall = ctx.createConvolver();
    { const len = ctx.sampleRate * 2.6, ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4); }
      hall.buffer = ir; }
    const wet = ctx.createGain(); wet.gain.value = .22; hall.connect(wet); wet.connect(master);
    const bus = (dry, send) => { const g = ctx.createGain(); g.gain.value = dry; g.connect(master); const s2 = ctx.createGain(); s2.gain.value = send; g.connect(s2); s2.connect(hall); return g; };
    const drums = bus(1, .25), strings = bus(.9, .45), brass = bus(.85, .55), pads = bus(.6, .6);
    // guitar: real DI notes → high-pass → drive → cabinet-style low-pass, kept discreet in the mix
    const gtr = bus(.42, .2);
    const gHP = ctx.createBiquadFilter(); gHP.type = 'highpass'; gHP.frequency.value = 85;
    const drive = ctx.createWaveShaper(); { const k = 9, n = 2048, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); } drive.curve = c; drive.oversample = '4x'; }
    const cab = ctx.createBiquadFilter(); cab.type = 'lowpass'; cab.frequency.value = 3600; cab.Q.value = .8;
    const mid = ctx.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 900; mid.gain.value = -4; mid.Q.value = .9;
    const pre = ctx.createGain(); pre.gain.value = 2.2;
    pre.connect(gHP); gHP.connect(drive); drive.connect(cab); cab.connect(mid); mid.connect(gtr);

    const BANK = {};
    const FILES = {
      px: ['kick1', 'kick2', 'snare1', 'snare2', 'snare3', 'roll', 'crash1', 'crash2'],
      tm: ['As1', 'Cs2', 'F2', 'Fs2'],
      cs: ['C2', 'E2', 'G2', 'B2', 'D3', 'F3', 'A3', 'C4', 'E4', 'G4', 'B4', 'D5', 'F5'],
      gt: ['E2', 'Fs2', 'A2', 'C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5', 'C6', 'D6', 'Cs2'],
      vs: ['G3', 'A3', 'B3', 'D4', 'Fs4', 'A4', 'C5', 'E5', 'G5', 'B5', 'D6'],
      hn: ['A1', 'C2', 'Ds2', 'G2', 'As2', 'D3', 'F3', 'A3', 'C4', 'D5', 'F5'],
      tp: ['F3', 'A3', 'C4', 'Ds4', 'G4', 'As4', 'D5', 'F5', 'A5', 'C6'],
      tb: ['F2', 'Ds2', 'As2', 'D3', 'F3', 'C4', 'Cs4', 'Ds4', 'F4'],
      vc: ['C2', 'E2', 'G2', 'B2', 'D3', 'F3', 'A3', 'C4', 'E4', 'G4', 'B4', 'D5', 'F5'],
      vn: ['G3', 'A3', 'B3', 'D4', 'Fs4', 'A4', 'C5', 'E5', 'G5', 'B5', 'D6']
    };
    // robust loading: a few files at a time, each retried; one failed sample never silences the score
    const one = async (ins, n) => {
      for (let k = 0; k < 3; k++) {
        try {
          const r = await fetch(`assets/score/${ins}_${n}.m4a`); if (!r.ok) throw new Error(r.status);
          const ab = await r.arrayBuffer();
          const buf = await new Promise((ok, no) => ctx.decodeAudioData(ab, ok, no));
          (BANK[ins] = BANK[ins] || []).push({ n, m: ins === 'px' ? 0 : N(n.replace('s', '#')), buf }); return;
        } catch (e) { await new Promise(w => setTimeout(w, 400 * (k + 1))); }
      }
    };
    const load = async list => { const q = list.flatMap(ins => FILES[ins].map(n => [ins, n]));
      await Promise.all(Array.from({ length: 5 }, async () => { while (q.length) await one(...q.shift()); })); };
    const coreReady = load(['px', 'cs', 'gt', 'tm']);                         // the engine first
    const ready = coreReady.then(() => load(['hn', 'tp', 'tb', 'vs', 'vc', 'vn']));   // the orchestra joins as it arrives

    function play(ins, m, t, dest, gain, dur, atk = .005, rel = .12, rate = 1) {
      const l = BANK[ins]; if (!l || !l.length) return null;
      let z = l[0]; for (const c of l) if (Math.abs(c.m - m) < Math.abs(z.m - m)) z = c;
      const src = ctx.createBufferSource(); src.buffer = z.buf; src.playbackRate.value = rate * Math.pow(2, (m - z.m) / 12);
      const g = ctx.createGain(); src.connect(g); g.connect(dest);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + atk);
      if (dur) { g.gain.setValueAtTime(gain, t + Math.max(atk, dur)); g.gain.linearRampToValueAtTime(0, t + dur + rel); src.start(t); src.stop(t + dur + rel + .05); }
      else src.start(t);
      return g;
    }
    const hit = (name, t, gain, dur) => { const l = BANK.px; if (!l) return; const z = l.find(c => c.n === name); if (!z) return;
      const src = ctx.createBufferSource(); src.buffer = z.buf; const g = ctx.createGain(); g.gain.value = gain; src.connect(g); g.connect(drums); src.start(t);
      if (dur) { g.gain.setValueAtTime(gain, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .15); src.stop(t + dur + .2); } };
    const kick = (t, v) => hit(Math.random() < .5 ? 'kick1' : 'kick2', t, .9 * v, .45);
    const snare = (t, v) => hit(['snare1', 'snare2', 'snare3'][Math.random() * 3 | 0], t, .55 * v);
    const timp = (n, t, v) => play('tm', N(n), t, drums, .9 * v, 1.6, .003, .6);
    const power = (root, t, dur, v, muted) => {      // root + fifth + octave, played as a guitarist would
      const m = N(root); [0, 7, 12].forEach((iv, i) => play('gt', m + iv, t + i * .004, pre, (muted ? .5 : .62) * v, dur, .002, muted ? .05 : .25));
    };
    const spic = (ins, n, t, v) => play(ins, N(n), t, strings, .5 * v, .16, .003, .08);
    const longNote = (ins, n, t, dur, v, dest) => play(ins, N(n), t, dest, v, dur, .25, .5);

    // a snare roll that swells as the visitor approaches the reveal
    let rollSrc = null, rollGain = null;
    function rollTo(level) {
      if (!BANK.px) return;
      if (level > .01 && !rollSrc) { const z = BANK.px.find(c => c.n === 'roll'); if (!z) return;
        rollSrc = ctx.createBufferSource(); rollSrc.buffer = z.buf; rollSrc.loop = true; rollSrc.loopStart = .3; rollSrc.loopEnd = z.buf.duration - .3;
        rollGain = ctx.createGain(); rollGain.gain.value = 0; rollSrc.connect(rollGain); rollGain.connect(drums); rollSrc.start(); }
      if (rollGain) rollGain.gain.setTargetAtTime(level * .28, ctx.currentTime, .15);
      if (level <= .01 && rollSrc) { const s0 = rollSrc; setTimeout(() => { try { s0.stop(); } catch (e) {} }, 600); rollSrc = null; }
    }

    // ─── the music ───
    const BPM = 120, STEP = 60 / BPM / 4;                       // sixteenth notes
    const MUSIC = {
      past:    { chords: ['D2', 'D2', 'Bb1', 'C2'] },
      build:   { chords: ['Bb1', 'C2', 'G1', 'A1'], horns: [['D4', 'F4'], ['E4', 'G4'], ['D4', 'G4'], ['C#4', 'E4']] },
      triumph: { chords: ['D2', 'A1', 'G1', 'Bb1'],
        theme: [ [[0, 'A4', 6], [6, 'D5', 2], [8, 'F#5', 8]],
                 [[0, 'E5', 6], [6, 'C#5', 2], [8, 'A4', 8]],
                 [[0, 'B4', 4], [4, 'D5', 4], [8, 'G5', 8]],
                 [[0, 'F5', 6], [6, 'G5', 2], [8, 'G5', 4], [12, 'E5', 4]] ],
        voicing: [['D4', 'F#4', 'A4'], ['C#4', 'E4', 'A4'], ['B3', 'D4', 'G4'], ['Bb3', 'D4', 'F4']] }
    };
    const third = { D: 'F#', A: 'C#', G: 'B', Bb: 'D', C: 'E' };
    const up = (n, k) => { const m = N(n) + k; return ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][m % 12] + (Math.floor(m / 12) - 1); };
    let section = 'past', bar = 0, step = 0, nextT = 0, timer = 0, playing = false, p = storyP, intro = 0;
    const sectionFor = v => v < .1 ? 'past' : v < .4 ? 'build' : 'triumph';

    function scheduleStep(t) {
      const want = sectionFor(p);
      // move to the build on a bar line; the reveal lands on the very next beat
      if (want !== section && (step === 0 || (want === 'triumph' && step % 4 === 0))) {
        if (want === 'triumph') { impact(t); stage.gain.cancelScheduledValues(t); stage.gain.setValueAtTime(1, t); }
        else if (want === 'past') stage.gain.setTargetAtTime(.5, t, .8);
        section = want; bar = 0; step = 0; rollTo(0);
      }
      const M = MUSIC[section], root = M.chords[bar % 4], bt = step / 4;
      const r = root.replace(/\d/, ''), bass = up(root, 12), oct = up(root, 24);
      const lift = Math.min(1, .55 + intro * .08);
      if (section === 'past') {
        if (step % 2 === 0) spic('cs', step % 8 === 6 ? oct : bass, t, .8 * lift);
        if (step % 2 === 0) power(up(root, 12), t, STEP * 1.6, .55 * lift, true);
        if (step === 0 || step === 8) kick(t, .55 * lift);
        if (step === 10 && bar % 2 === 1) kick(t, .4);
      }
      if (section === 'build') {
        spic('cs', step % 4 === 2 ? oct : bass, t, .85);
        if (step % 2 === 0) spic('vs', up(root, [24, 31, 36, 28][(step / 2) % 4] + (r === 'A' && step > 8 ? 0 : 0)), t, .55);
        if (step % 2 === 0) power(up(root, 12), t, STEP * 1.6, .7, true);
        if (step === 0) { timp(root, t, .8); kick(t, .8); }
        if (step === 8) kick(t, .65);
        if (bar % 4 === 3 && step >= 8) snare(t, .22 + (step - 8) * .04);     // a fill into the next phrase
        if (step === 0 && M.horns) M.horns[bar % 4].forEach(n => longNote('hn', n, t, STEP * 15, .32, brass));
        if (step === 0) longNote('tb', up(root, 12), t, STEP * 15, .28, brass);
        if (step === 0) longNote('vc', bass, t, STEP * 15, .3, pads);
      }
      if (section === 'triumph') {
        spic('cs', step % 4 === 2 ? oct : bass, t, .9);
        if (step % 2 === 0) spic('vs', up(root, [24, 28, 31, 36][(step / 2) % 4] - (r === 'Bb' || r === 'G' ? 0 : 0)), t, .6);
        if (step % 2 === 0) power(up(root, 12), t, STEP * 1.7, .62, true);
        if (step === 0) power(up(root, 12), t, STEP * 7, .8, false);
        if (step === 0 || step === 6 || step === 8 || step === 11) kick(t, step === 0 ? 1 : .75);
        if (step === 4 || step === 12) snare(t, 1);
        if (step === 0 && bar % 4 === 0) hit('crash2', t, .5);
        if (step === 0) timp(root, t, .7);
        // bar 4 of the phrase: Bb then C, the lift back home to D
        const chordNow = (bar % 4 === 3 && step >= 8) ? 'C2' : root;
        if (step === 0 || (bar % 4 === 3 && step === 8)) {
          const v = bar % 4 === 3 && step === 8 ? ['C4', 'E4', 'G4'] : M.voicing[bar % 4];
          v.forEach(n => longNote('hn', n, t, STEP * (bar % 4 === 3 ? 7 : 15), .34, brass));
          longNote('tb', up(chordNow, 12), t, STEP * (bar % 4 === 3 ? 7 : 15), .34, brass);
          v.forEach(n => longNote('vn', up(n, 12), t, STEP * (bar % 4 === 3 ? 7 : 15), .2, pads));
          longNote('vc', up(chordNow, 12), t, STEP * (bar % 4 === 3 ? 7 : 15), .32, pads);
        }
        M.theme[bar % 4].forEach(([s0, n, len]) => { if (s0 === step) { longNote('tp', n, t, STEP * len - .04, .42, brass); longNote('hn', up(n, -12), t, STEP * len - .04, .26, brass); } });
      }
      step++; if (step === 16) { step = 0; bar++; intro++; }
    }
    function impact(t) {   // the impossible, overcome: everything lands together on the beat
      hit('crash1', t, .8); kick(t, 1.1); timp('D2', t, 1); timp('D2', t + .004, .5);
      power('D3', t, STEP * 12, 1, false);
      ['D3', 'A3', 'D4', 'F#4'].forEach(n => longNote('hn', n, t, STEP * 14, .4, brass));
      longNote('tb', 'D3', t, STEP * 14, .45, brass);
    }
    function tick() {
      if (section === 'build') rollTo(Math.max(0, Math.min(1, (p - .26) / .14)));
      while (nextT < ctx.currentTime + .25) { scheduleStep(nextT); nextT += STEP; }
    }
    function colour() {
      if (section === 'build') { rollTo(Math.max(0, Math.min(1, (p - .26) / .14)));
        stage.gain.setTargetAtTime(.55 + .2 * Math.min(1, (p - .1) / .3), ctx.currentTime, .3); }
    }
    return {
      set(on) {
        ctx.resume();
        if (on && !playing) { playing = true; coreReady.then(() => { if (!playing) return; nextT = Math.max(nextT, ctx.currentTime + .08); tick(); timer = setInterval(tick, 40); }); }
        if (!on && playing) { playing = false; clearInterval(timer); rollTo(0); setTimeout(() => { if (!playing) ctx.suspend(); }, 1600); }
        master.gain.setTargetAtTime(on ? .5 : 0, ctx.currentTime, on ? .4 : .5);
      },
      story(v) { p = Math.max(0, Math.min(1, v)); colour(); },
      mood(t) { this.story(t < .5 ? .05 : .85); },
      ready
    };
  }

  /* Film grain */
  const cv = $('.grain');
  if (cv && !reduced) {
    const g = cv.getContext('2d');
    const S = 140; cv.width = S; cv.height = S;
    const img = g.createImageData(S, S);
    let last = 0;
    const loop = t => {
      if (t - last > 70) {
        last = t;
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255 | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
        g.putImageData(img, 0, 0);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    cv.style.imageRendering = 'pixelated';
  }

  /* Split the title into characters */
  $$('.hero__title .word').forEach(w => {
    w.innerHTML = [...w.textContent].map(c => `<span class="ch">${c}</span>`).join('');
  });

  /* ─── Without GSAP: show final states, keep the page whole ─── */
  const ready = () => window.gsap && window.ScrollTrigger;
  let goTo = (h) => { const el = $(h); el && el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); };

  function staticFallback() {
    root.classList.remove('js');
    root.classList.add('reduced');
    $$('.hero__portrait').forEach(e => e.style.setProperty('--r', '100%'));
    $$('.a3__pin').forEach(e => e.style.setProperty('--o', 1));
    $$('.a2__lines li').forEach(e => { e.style.opacity = 1; e.style.filter = 'none'; e.style.position = 'relative'; });
    $('.a2__lines').style.height = 'auto';
    initRailBasic();
  }

  function initRailBasic() {
    const fill = $('.rail');
    const secs = $$('[data-chapter]');
    const update = () => {
      const p = scrollY / (document.documentElement.scrollHeight - innerHeight);
      fill.style.setProperty('--p', Math.min(1, Math.max(0, p)).toFixed(4));
      let cur = secs[0];
      secs.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .5) cur = s; });
      setChapter(cur);
    };
    addEventListener('scroll', update, { passive: true }); update();
  }
  let lastChap = null;
  function setChapter(sec) {
    if (!sec || sec === lastChap) return;
    lastChap = sec;
    const [n, name] = sec.dataset.chapter.split('|');
    $('.rail__num').textContent = n;
    $('.rail__name').innerHTML = name;
    document.body.classList.toggle('on-light', sec.id === 'act-4');
  }

  document.body.classList.remove('is-loading');
  if (!ready() || reduced) staticFallback(); else init();

  /* ═══════════════════════════════════════════════════════ */
  function init() {
    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);

    /* Smooth scroll */
    let lenis = null;
    if (window.Lenis) {
      lenis = new Lenis({ lerp: .085, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      goTo = (h) => lenis.scrollTo(h, { duration: 2.2, easing: t => 1 - Math.pow(1 - t, 4) });
      $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
        if (a.closest('#chapters')) return;
        e.preventDefault(); goTo(a.getAttribute('href'));
      }));
    }

    /* ─── OPENING: the past rises out of the dark (never blocks scrolling) ─── */
    const portrait = $('.hero__portrait');
    const stage = $('.hero__stage');
    gsap.set(portrait, { '--r': '0%' });
    let tf = null;                                   // the transformation renderer, once ready
    const S = { reveal: 0, brk: 0, morph: 0, clarity: 0, zoom: 1.0, px: 0, py: 0 };
    const push = () => { if (tf) { Object.assign(tf.state, S); tf.render(); } };
    const transformationReady = window.Transformation
      ? Transformation.mount(portrait, { mobile: mobile() }).then(c => { tf = c; push(); ScrollTrigger.addEventListener('refresh', push); return c; }).catch(() => null)
      : Promise.resolve(null);

    const intro = gsap.timeline({ defaults: { ease: 'expo.out' }, paused: true });
    intro
      .to('.frame__t, .frame__b', { scale: 1, duration: 1.8, ease: 'power3.inOut' }, 0)
      .to('.frame__l, .frame__r', { scale: 1, duration: 1.8, ease: 'power3.inOut' }, .15)
      .fromTo(portrait, { '--r': '0%' }, { '--r': '100%', duration: 3.2, ease: 'power2.inOut' }, .3)
      .fromTo(S, { reveal: 0 }, { reveal: 1, duration: 3.6, ease: 'power2.inOut', onUpdate: push }, .3)
      .fromTo('.hero__media', { scale: 1.1 }, { scale: 1, duration: 4.2, ease: 'power2.out' }, .3)
      // the intro owns --in*, the scroll owns --o: they multiply, so neither overrides the other
      .fromTo(stage, { '--in1': 0 }, { '--in1': 1, duration: 1.8 }, 1.9)
      .fromTo('.hero__beat--1 p', { y: 24 }, { y: 0, duration: 1.8 }, 1.9)
      .fromTo(stage, { '--in2': 0 }, { '--in2': 1, duration: 1.4 }, 2.6)
      .fromTo(stage, { '--in3': 0 }, { '--in3': 1, duration: 1.4 }, 3);
    // start once both photographs are in (or after 2.5s, whichever comes first)
    let started = false;
    const start = () => { if (!started) { started = true; intro.play(0); } };
    transformationReady.then(start); setTimeout(start, 9000);
    // if the visitor scrolls during the intro, finish it quickly
    const skip = () => { if (intro.progress() < 1) { start(); intro.timeScale(3.5); } removeEventListener('wheel', skip); removeEventListener('touchmove', skip); };
    addEventListener('wheel', skip, { passive: true }); addEventListener('touchmove', skip, { passive: true });

    /* Pointer parallax: the room stays alive */
    if (matchMedia('(pointer: fine)').matches) {
      const qx = gsap.quickTo('.hero__media', 'x', { duration: 1.6, ease: 'power3' });
      const qy = gsap.quickTo('.hero__media', 'y', { duration: 1.6, ease: 'power3' });
      const sx = gsap.quickTo(S, 'px', { duration: 1.8, ease: 'power3', onUpdate: push });
      const sy = gsap.quickTo(S, 'py', { duration: 1.8, ease: 'power3', onUpdate: push });
      const hx = gsap.quickTo('.hero__halo', 'x', { duration: 2.2, ease: 'power3' });
      const tx = gsap.quickTo('.hero__type', 'x', { duration: 2, ease: 'power3' });
      addEventListener('pointermove', e => {
        const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
        qx(nx * -10); qy(ny * -7); sx(nx); sy(ny); hx(nx * 26); tx(nx * 8);
        $('.a2__spot').style.setProperty('--sx', `${50 + nx * 40}%`);
        $('.a2__spot').style.setProperty('--sy', `${50 + ny * 40}%`);
      });
    }

    const mm = gsap.matchMedia();

    /* ─── THE TRANSFORMATION, conducted by the scroll ───
       0–1 the past · 1–3 the breaking point · 3–6.4 the transformation
       6.4–8.4 the present (title) · 8.4–10 the halo collapses into Act I */
    gsap.set('.hero__halo', { '--hs': 0 });
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
      trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: 1.1,
    }, onUpdate() { storyP = this.progress(); audio && audio.story(storyP); } });
    tl
      .to(S, { zoom: 1.045, duration: 3, ease: 'sine.inOut', onUpdate: push }, 0)
      .fromTo('.hero__cue', { '--o': 1 }, { '--o': 0, duration: .5 }, 0)
      .fromTo('.hero__beat--1', { '--o': 1, y: 0 }, { '--o': 0, y: -24, duration: .7, ease: 'power1.in' }, .7)
      // the breaking point
      .to(S, { brk: 1, duration: 2, ease: 'power2.inOut', onUpdate: push }, 1)
      .fromTo('.hero__beat--2', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .7, ease: 'power2.out' }, 1.5)
      .to('.hero__beat--2', { opacity: 0, y: -24, duration: .6, ease: 'power1.in' }, 3.1)
      .fromTo('.hero__credit--then', { '--o': 1 }, { '--o': 0, duration: .6 }, 3.2)
      // the transformation
      .to(S, { morph: 1, duration: 3.4, ease: 'power1.inOut', onUpdate: push }, 3)
      .to(S, { zoom: 1, duration: 3, ease: 'sine.inOut', onUpdate: push }, 3.4)
      .fromTo('.hero__beat--3', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .7, ease: 'power2.out' }, 3.7)
      .to('.hero__beat--3', { opacity: 0, y: -24, duration: .6, ease: 'power1.in' }, 5.7)
      .to(S, { clarity: 1, duration: 2.2, ease: 'power2.out', onUpdate: push }, 4.4)
      .to('.hero__layer--grade', { opacity: .42, duration: 2 }, 4.6)
      .to('.hero__layer--light', { opacity: 1, duration: 2 }, 4.8)
      .to('.hero__halo', { '--hs': 1, duration: 2.6, ease: 'power2.out' }, 4.2)
      .fromTo('.hero__ring', { opacity: 0, '--rs': .4 }, { opacity: 1, '--rs': 1, duration: 2, ease: 'power2.out' }, 5)
      // the present: the cover comes alive
      .fromTo('.hero__eyebrow span', { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .6, ease: 'power2.out' }, 6.3)
      .fromTo('.hero__title .ch', { opacity: 0, yPercent: 38, filter: 'blur(14px)' },
        { opacity: 1, yPercent: 0, filter: 'blur(0px)', duration: .8, ease: 'power2.out', stagger: { each: .05 } }, 6.4)
      .fromTo('.hero__sub', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .6, ease: 'power2.out' }, 7.1)
      .fromTo('.hero__cta', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .6, ease: 'power2.out' }, 7.3)
      .to('.hero__credit--now', { opacity: 1, duration: .6 }, 7.2)
      // exit: the halo collapses to a single point
      .fromTo('.hero__type', { yPercent: 0, opacity: 1 }, { yPercent: -18, opacity: 0, duration: 1, ease: 'power1.in', immediateRender: false }, 8.4)
      .to('.hero__title', { letterSpacing: '.12em', duration: 1.6 }, 8.4)
      .fromTo('.hero__credit--now', { opacity: 1 }, { opacity: 0, duration: .4, immediateRender: false }, 8.4)
      .fromTo(portrait, { '--rx': 1 }, { '--rx': 0, duration: .95, ease: 'power2.in' }, 8.5)
      .fromTo(portrait, { '--xs': 1 }, { '--xs': 1.12, duration: 1.6 }, 8.4)
      .fromTo('.hero__halo', { '--hs': 1 }, { '--hs': .015, duration: 1.2, ease: 'power3.in', immediateRender: false }, 8.6)
      .fromTo('.hero__ring', { '--rs': 1, opacity: 1 }, { '--rs': .02, opacity: 0, duration: 1.2, ease: 'power3.in', immediateRender: false }, 8.6)
      .fromTo('.hero__bridge', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .4, ease: 'power2.out' }, 9.4)
      .to('.hero__bridge', { opacity: 0, duration: .2 }, 9.8);

    /* ─── ACT I: memory, slow camera ─── */
    gsap.to('.a1__year', { yPercent: 30, ease: 'none', scrollTrigger: { trigger: '.act-1', start: 'top bottom', end: 'bottom top', scrub: true } });
    $$('.act-1 .act__title, .a1__text p, .archive-slot').forEach(el => {
      gsap.fromTo(el, { clipPath: 'inset(0 0 100% 0)', y: 40 }, {
        clipPath: 'inset(0 0 0% 0)', y: 0, duration: 1.6, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 88%' }
      });
    });
    $$('.archive-slot__plate').forEach(el => {
      gsap.fromTo(el, { backgroundPosition: '0 0, 0 0' }, { backgroundPosition: '0 0, 0 120px', ease: 'none', scrollTrigger: { trigger: el, scrub: true } });
    });

    /* ─── ACT II: words emerge from darkness, one at a time ─── */
    const lines = $$('.a2__lines li');
    const a2 = gsap.timeline({ scrollTrigger: { trigger: '.act-2', start: 'top top', end: 'bottom bottom', scrub: 1.2,
      onUpdate: s => audio && audio.mood(0) } });
    a2.fromTo('.a2__head', { opacity: 0, filter: 'blur(10px)' }, { opacity: 1, filter: 'blur(0px)', duration: .6 });
    lines.forEach((li, i) => {
      a2.to(li, { opacity: 1, filter: 'blur(0px)', duration: .6, ease: 'power2.out' }, i === 0 ? '>-0.2' : '>')
        .to(li, { opacity: i === lines.length - 1 ? 1 : 0, filter: i === lines.length - 1 ? 'blur(0px)' : 'blur(10px)', duration: .5, ease: 'power2.in' }, '>+0.35');
    });
    a2.to('.a2__spot', { scale: .4, opacity: .4, duration: 1 }, 0).to('.a2__spot', { scale: .1, opacity: .2, duration: 1 }, '>');

    /* ─── ACT III: THE APERTURE — one point of light becomes the whole frame ─── */
    const pin3 = $('.a3__pin');
    gsap.timeline({ scrollTrigger: { trigger: '.act-3', start: 'top top', end: 'bottom bottom', scrub: 1.4,
      onUpdate: s => audio && audio.mood(s.progress) } })
      .fromTo('.a3__beat--1', { opacity: 0, scale: .92 }, { opacity: 1, scale: 1, duration: .25 }, 0)
      .fromTo(pin3, { '--o': 0 }, { '--o': 1, duration: 1, ease: 'power2.inOut' }, .12)
      .to('.a3__beat--1', { opacity: 0, scale: 1.25, duration: .25 }, .38)
      .fromTo('.a3__beat--2', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .2 }, .6)
      .fromTo('.a3__beat--3', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .2 }, .82)
      .to({}, { duration: .2 });

    /* ─── ACT IV: light, opened by the halo ─── */
    gsap.fromTo('.a4__portrait', { '--m': .2 }, { '--m': 1.4, ease: 'power2.out', scrollTrigger: { trigger: '.a4__portrait', start: 'top 85%', end: 'center 45%', scrub: 1 } });
    gsap.fromTo('.a4__portrait img', { yPercent: -8 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.act-4', scrub: true } });
    $$('.act-4 .act__title, .a4__text p').forEach(el => gsap.fromTo(el, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));

    /* ─── ACT V: horizontal journey through the years (desktop) ─── */
    mm.add('(min-width: 821px)', () => {
      const track = $('.a5__track');
      const dist = () => track.scrollWidth - innerWidth;
      const hTween = gsap.to(track, { x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: '.a5__pin', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 } });
      $$('.tl__year', track).forEach(y => gsap.fromTo(y, { yPercent: 40, opacity: .15 }, { yPercent: 0, opacity: 1, ease: 'power2.out',
        scrollTrigger: { trigger: y.parentElement, containerAnimation: hTween, start: 'left 85%', end: 'left 45%', scrub: true } }));
    });
    mm.add('(max-width: 820px)', () => {
      $$('.tl').forEach(el => gsap.fromTo(el, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%' } }));
    });

    /* ─── ARCHIVE: the field rises from depth to the page ─── */
    mm.add('(min-width: 821px)', () => {
      gsap.fromTo('.archive__grid', { '--rx': '28deg', '--tz': '-180px' }, { '--rx': '0deg', '--tz': '0px', ease: 'none',
        scrollTrigger: { trigger: '.archive__field', start: 'top 95%', end: 'top 15%', scrub: 1 } });
    });
    $$('.arc').forEach((el, i) => gsap.fromTo(el, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.6, ease: 'expo.out', delay: (i % 4) * .08, scrollTrigger: { trigger: el, start: 'top 92%' } }));

    /* ─── ACT VI: silence, presence ─── */
    gsap.fromTo('.a6__portrait img', { yPercent: -10, scale: 1.08 }, { yPercent: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: '.act-6', scrub: true } });
    $$('.a6__text > *').forEach((el, i) => gsap.fromTo(el, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1.6, ease: 'expo.out', delay: i * .08, scrollTrigger: { trigger: '.a6__text', start: 'top 80%' } }));

    /* ─── EPILOGUE: the cover, rebuilt ─── */
    gsap.timeline({ scrollTrigger: { trigger: '.ep__cover', start: 'top 75%', end: 'center center', scrub: 1 } })
      .fromTo('.ep__frame', { scale: .82, opacity: 0, filter: 'brightness(.3)' }, { scale: 1, opacity: 1, filter: 'brightness(1)', ease: 'power2.out' })
      .fromTo('.ep__img', { yPercent: 12 }, { yPercent: 0, ease: 'power2.out' }, 0);
    $$('.ep__book > *, .foot > *').forEach(el => gsap.fromTo(el, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));

    /* ─── Rail: progress + chapter ─── */
    const rail = $('.rail');
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => rail.style.setProperty('--p', s.progress.toFixed(4)) });
    $$('[data-chapter]').forEach(sec => ScrollTrigger.create({
      trigger: sec, start: 'top 50%', end: 'bottom 50%',
      onToggle: s => s.isActive && setChapter(sec)
    }));

    addEventListener('resize', () => ScrollTrigger.refresh());
    document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
    /* review aid: ?p=0.34 opens the opening at that point of the transformation */
    const rp = /[?&]p=([\d.]+)/.exec(location.search);
    if (rp) setTimeout(() => { const h = $('.hero'); const y = (h.offsetHeight - innerHeight) * +rp[1]; lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y); ScrollTrigger.update(); }, 5200);
  }
})();
