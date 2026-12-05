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
  ).join('') + `<li>Book cover: <em>What Are the Odds?</em>, BroadStreet Publishing, 2020 — shown for identification only.</li>`;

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
  soundBtn.addEventListener('click', () => {
    const on = soundBtn.getAttribute('aria-pressed') !== 'true';
    if (on && !audio) audio = makeScore();
    if (audio) audio.set(on);
    soundBtn.setAttribute('aria-pressed', on);
    soundBtn.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
    $('.ui__lbl', soundBtn).textContent = on ? 'Sound on' : 'Sound off';
    root.classList.toggle('sound-on', on);
  });
  function makeScore() {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const master = ctx.createGain(); master.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = .4;
    lp.connect(master); master.connect(ctx.destination);
    // drone: D minor → opens to D major as the story turns
    const voices = [73.42, 110, 146.83, 174.61].map((f, i) => {
      const o = ctx.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = f;
      o.detune.value = (i - 1.5) * 4;
      const g = ctx.createGain(); g.gain.value = [.32, .18, .12, .08][i];
      o.connect(g); g.connect(lp); o.start();
      return { o, g, f };
    });
    // slow breathing LFO on the filter
    const lfo = ctx.createOscillator(); lfo.frequency.value = .05;
    const lfoG = ctx.createGain(); lfoG.gain.value = 180; lfo.connect(lfoG); lfoG.connect(lp.frequency); lfo.start();
    return {
      set(on) { ctx.resume(); master.gain.setTargetAtTime(on ? .16 : 0, ctx.currentTime, 1.2); },
      mood(t) { // t: 0 dark → 1 light
        const third = voices[3];
        third.o.frequency.setTargetAtTime(t > .5 ? 185 : 174.61, ctx.currentTime, 2); // F → F#
        lp.frequency.setTargetAtTime(380 + t * 1400, ctx.currentTime, 1.5);
      }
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
    transformationReady.then(start); setTimeout(start, 2500);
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
    } });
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
  }
})();
