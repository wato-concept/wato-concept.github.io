/* The Transformation — two real photographs of the same man, one renderer.
   THE PAST → THE BREAKING POINT → THE TRANSFORMATION → THE PRESENT
   WebGL2 fragment shader (no library). Both portraits are aligned on the pupils
   with a similarity transform only (scale + rotation + shift): the faces are never
   stretched or reshaped. Falls back to CSS masks when WebGL2 or CORS is unavailable.
   To swap in an authentic early photograph later, change PAST below (file + pupils). */
(() => {
  const THUMB = (h, f, w) => `https://upload.wikimedia.org/wikipedia/commons/thumb/${h}/${encodeURIComponent(f)}/${w}px-${encodeURIComponent(f)}`;

  // Pupil positions measured on the 1280px renditions (x, y in px).
  /* The opening: the cover portrait (use pending authorization from the rights holder) and an
     AI-assisted visual reconstruction of an addiction-era reference photograph, credited as such. */
  const NOW = {   // AFTER: BroadStreet 2020 cover (same portrait as the lenticular "after"), photo area only
    src: 'https://broadstreetpublishing.com/wp-content/uploads/2020/10/9781734283402-scaled.jpg',
    w: 1812, h: 2560, crop: [113, 330, 1583, 1840], eyes: [[748.8, 931.3], [1044.7, 931.3]]
  };
  const PAST = {  // BEFORE: AI-assisted visual reconstruction of the addiction-era reference photograph (supplied by Marcos, 05/12/2026)
    src: 'assets/before-ai-reconstruction.webp',
    w: 1086, h: 1448, crop: [0, 0, 1086, 1448], eyes: [[488.1, 611.4], [723.9, 626.9]]
  };
  // logical space = the crop, in source px; eyes are converted into it
  [NOW, PAST].forEach(p => { p.eyes = p.eyes.map(([x, y]) => [x - p.crop[0], y - p.crop[1]]); });
  const size = p => [p.crop[2], p.crop[3]];

  /* similarity: present px → past px */
  function similarity() {
    const [a1, a2] = NOW.eyes, [b1, b2] = PAST.eyes;
    const va = [a2[0] - a1[0], a2[1] - a1[1]], vb = [b2[0] - b1[0], b2[1] - b1[1]];
    const s = Math.hypot(...vb) / Math.hypot(...va);
    const th = Math.atan2(vb[1], vb[0]) - Math.atan2(va[1], va[0]);
    const c = s * Math.cos(th), si = s * Math.sin(th);
    const tx = b1[0] - (c * a1[0] - si * a1[1]);
    const ty = b1[1] - (si * a1[0] + c * a1[1]);
    return { A0: [c, -si, tx], A1: [si, c, ty], s, th };
  }
  const focusNow = () => [(NOW.eyes[0][0] + NOW.eyes[1][0]) / 2, (NOW.eyes[0][1] + NOW.eyes[1][1]) / 2];

  function load(p) {
    const urls = [p.src];
    return new Promise((res, rej) => {
      const tryAt = i => {
        if (i >= urls.length) return rej(new Error('image'));
        const im = new Image();
        im.crossOrigin = 'anonymous';
        im.decoding = 'async';
        im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => res(im));
        im.onerror = () => tryAt(i + 1);
        im.src = urls[i];
      };
      tryAt(0);
    });
  }

  /* ───────────────────────── shader ───────────────────────── */
  const VS = `#version 300 es
  in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

  const FS = `#version 300 es
  precision highp float;
  uniform sampler2D uPast, uNow;
  uniform vec2 uRes, uNowSize, uPastSize, uFocus, uFaceUv, uPtr;
  uniform vec4 uNowCrop, uPastCrop; /* crop origin xy, full image size zw */
  uniform vec2 uTear; /* direction of the tear (unit vector, screen space, y down) */
  uniform vec3 uA0, uA1;
  uniform float uZoom, uReveal, uBreak, uMorph, uClarity, uTime;
  out vec4 o;

  float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
  float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return v; }

  vec2 nowPx(vec2 uv){
    float s = max(uRes.x/uNowSize.x, uRes.y/uNowSize.y);
    vec2 off = (uRes - uNowSize*s) * vec2(.5,.2);
    vec2 p = (uv*uRes - off)/s;
    return uFocus + (p - uFocus)/uZoom;
  }
  float inside(vec2 t){ vec2 e = smoothstep(vec2(0.), vec2(.03), t) * smoothstep(vec2(0.), vec2(.03), 1.-t); return e.x*e.y; }

  void main(){
    vec2 uv = vec2(gl_FragCoord.x/uRes.x, 1. - gl_FragCoord.y/uRes.y);
    float asp = uRes.x/uRes.y;

    /* THE FRACTURE — a diagonal tear in time.
       A hairline crack runs through the face along the diagonal, then the tear opens
       (unevenly, like torn paper) and the present is revealed behind it, lit cold from within. */
    vec2 q = (uv - uFaceUv) * vec2(asp, 1.);
    vec2 tdir = uTear, nrm = vec2(-tdir.y, tdir.x);
    float along = dot(q, tdir), across = dot(q, nrm);
    float ragA = (fbm(vec2(along*2.2, 3.1)) - .5)*.15 + (fbm(vec2(along*13., 7.7)) - .5)*.032 + (noise(vec2(along*95., 1.3)) - .5)*.007;
    float ragB = (fbm(vec2(along*2.6, 11.4)) - .5)*.17 + (fbm(vec2(along*15., 2.2)) - .5)*.034 + (noise(vec2(along*110., 5.9)) - .5)*.007;
    float crackReach = smoothstep(uBreak*1.3, uBreak*1.3 - .14, abs(along + .05));
    float k = uMorph;
    float wA = pow(k, 1.5)*1.05, wB = pow(k, 1.15)*1.9;          /* the two lips of the tear */
    float dA = across + ragA + wA;                                /* >0: past the lower lip */
    float dB = wB - (across + ragA*.35 + ragB*.65);               /* >0: before the upper lip */
    float aa = 1.5/uRes.y;
    float m = smoothstep(-aa, aa, dA) * smoothstep(-aa, aa, dB) * step(.0005, k);
    m = clamp(max(m, smoothstep(.93, 1., uMorph)), 0., 1.);
    float inGap = min(dA, dB);                                    /* distance to nearest lip, inside */
    float outA = max(-dA, 0.), outB = max(-dB, 0.);
    float outD = (k > .0005) ? min(dA < 0. ? outA : 9., dB < 0. ? outB : 9.) : 9.;
    float hair = across + ragA;                                   /* the crack before it opens */
    float n = fbm(uv*vec2(3.2, 4.4) + vec2(0., uTime*.02));
    float live = 1. - smoothstep(.75, 1., uMorph);

    /* depth: the torn past lifts toward the camera at the lips */
    float lift = exp(-outD*22.)*live;
    vec2 dP = nrm*vec2(1./asp, 1.)*.0035*lift*(dA < 0. ? -1. : 1.) + vec2(0., -.002)*lift;

    vec2 pp0 = nowPx(uv + dP + uPtr*.003);
    vec2 pp  = vec2(dot(uA0, vec3(pp0, 1.)), dot(uA1, vec3(pp0, 1.)));
    vec2 tP = (uPastCrop.xy + pp)/uPastCrop.zw;
    vec2 pn = nowPx(uv + uPtr*.009);
    vec2 tN = (uNowCrop.xy + pn)/uNowCrop.zw;
    vec2 inP = pp/uPastSize;

    vec3 past = textureLod(uPast, tP, 0.).rgb * inside(inP);
    vec3 now  = textureLod(uNow,  tN, 0.).rgb;
    vec3 nowB = textureLod(uNow,  tN, 3.).rgb;

    /* THE PAST — warm, aged, quietly desaturated, introspective */
    float Lp = dot(past, vec3(.299, .587, .114));
    vec3 pg = mix(vec3(Lp), past, .62) * vec3(1.04, .96, .84);
    pg = smoothstep(.05, .97, pg)*.88 + .025;
    float r = length((uv - uFaceUv - vec2(-.03, .04))*vec2(asp, 1.));
    float pool = smoothstep(uReveal*1.25, uReveal*1.25 - .62, r + (n - .5)*.28);
    pg *= pool * mix(1.06, .38, smoothstep(.12, .9, r));
    float g = hash(floor(uv*uRes/1.5) + fract(uTime*7.)*91.) - .5;
    pg += g*.06*pool;
    pg *= 1. - .35*exp(-outD*55.)*live;                           /* shadow cast by the lifted edge */

    /* THE PRESENT — cool, clean, sophisticated light */
    vec3 ng = now + (now - nowB)*.3*uClarity;
    float Ln = dot(ng, vec3(.299, .587, .114));
    ng = mix(vec3(Ln), ng, mix(.4, 1., uClarity));
    ng = mix(ng*vec3(.86, .96, 1.08), ng, uClarity*.6);           /* arrives cold, settles natural */
    ng *= mix(.7, 1., uClarity);

    vec3 col = mix(pg, ng, m);

    /* the tear is physical, not light: a photographic print torn in two.
       Before it opens, a crease in the emulsion; once open, the paper's raw core shows at the lips,
       uneven and fibrous, and each lip casts a soft shadow on the present beneath it. No glow. */
    float early = 1. - smoothstep(0., .1, k);
    float crease = exp(-abs(hair)*1100.)*crackReach*uBreak*early;
    col *= 1. - .5*crease;                                                   /* the crease darkens the print */
    col = mix(col, vec3(.9, .87, .8)*Lp*1.4, exp(-max(hair, 0.)*2600.)*crackReach*uBreak*early*.35); /* its raised edge */
    col *= 1. - .42*exp(-max(inGap, 0.)*70.)*m*live;                          /* shadow of the lips on the present */
    float fib = .55 + .45*noise(vec2(along*240., 4.)) * (.6 + .4*noise(vec2(along*31., 9.)));
    float wLo = (.0009 + .0022*fbm(vec2(along*7., 2.))) * fib;              /* the lip torn toward us: a wide, ragged core */
    float wHi = (.0004 + .0009*fbm(vec2(along*9., 6.))) * fib;              /* the other lip: a thin cut of paper */
    float rimLo = (dA < 0.) ? 1. - smoothstep(wLo*.4, wLo, outA) : 0.;
    float rimHi = (dB < 0.) ? 1. - smoothstep(wHi*.4, wHi, outB) : 0.;
    float rim = max(rimLo, rimHi*.8) * step(.0005, k) * live;
    vec3 paper = vec3(.86, .83, .77) * (.82 + .18*noise(vec2(along*400., across*400.)));
    col = mix(col, paper * mix(.55, 1., pool), rim*.9);
    o = vec4(col, 1.);
  }`;

  function makeGL(canvas, imgs) {
    const REC = /[?&]v=rec/.test(location.search);  // demo recording: WebKit snapshots skip WebGL, so mirror it into an <img>
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: REC });
    if (!gl) return null;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const tex = (im, unit) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };
    tex(imgs.past, 0); tex(imgs.now, 1);
    const U = n => gl.getUniformLocation(pr, n);
    const u = Object.fromEntries(['uTear', 'uNowCrop', 'uPastCrop', 'uPast', 'uNow', 'uRes', 'uNowSize', 'uPastSize', 'uFocus', 'uFaceUv', 'uPtr', 'uA0', 'uA1', 'uZoom', 'uReveal', 'uBreak', 'uMorph', 'uClarity', 'uTime'].map(n => [n, U(n)]));
    gl.uniform1i(u.uPast, 0); gl.uniform1i(u.uNow, 1);
    const S = similarity();
    gl.uniform3f(u.uA0, ...S.A0); gl.uniform3f(u.uA1, ...S.A1);
    gl.uniform2f(u.uNowSize, ...size(NOW)); gl.uniform2f(u.uPastSize, ...size(PAST));
    gl.uniform2f(u.uFocus, ...focusNow());
    gl.uniform4f(u.uNowCrop, NOW.crop[0], NOW.crop[1], NOW.w, NOW.h);
    gl.uniform4f(u.uPastCrop, PAST.crop[0], PAST.crop[1], PAST.w, PAST.h);

    return {
      resize(w, h) {
        canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h);
        gl.uniform2f(u.uRes, w, h);
        gl.uniform2f(u.uFaceUv, ...faceUv(w, h));
        { const a = w / h, v = a < .8 ? [-.36, 1] : [-.58, 1], l = Math.hypot(...v); gl.uniform2f(u.uTear, v[0] / l, v[1] / l); }
      },
      draw(s, t) {
        gl.uniform1f(u.uZoom, s.zoom); gl.uniform1f(u.uReveal, s.reveal); gl.uniform1f(u.uBreak, s.brk);
        gl.uniform1f(u.uMorph, s.morph); gl.uniform1f(u.uClarity, s.clarity); gl.uniform1f(u.uTime, t);
        gl.uniform2f(u.uPtr, s.px, s.py);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (REC) { let m = canvas.nextElementSibling; if (!m || m.className !== 'hero__glrec') { m = new Image(); m.className = 'hero__glrec'; m.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:0'; canvas.after(m); } m.src = canvas.toDataURL('image/jpeg', .92); }
      }
    };
  }

  // where the eyes land inside the element (object-fit: cover; object-position: 50% 20%)
  function faceUv(w, h) {
    const [nw, nh] = size(NOW), s = Math.max(w / nw, h / nh);
    const ox = (w - nw * s) * .5, oy = (h - nh * s) * .2, f = focusNow();
    return [(ox + f[0] * s) / w, (oy + f[1] * s) / h];
  }

  /* ───────────────────── public interface ───────────────────── */
  window.Transformation = {
    PAST, NOW, faceUv,
    /* mount(figure) → controller with .state (tween it) and .render() */
    async mount(figure, { mobile = false } = {}) {
      const media = figure.querySelector('.hero__media');
      const canvas = document.createElement('canvas');
      canvas.className = 'hero__gl'; canvas.setAttribute('aria-hidden', 'true');
      const state = { reveal: 0, brk: 0, morph: 0, clarity: 0, zoom: 1.0, px: 0, py: 0 };
      let imgs;
      try { imgs = { past: await load(PAST), now: await load(NOW) }; }
      catch (e) { return cssMode(figure, state); }
      let r;
      try { r = makeGL(canvas, imgs); } catch (e) { console.warn('[transformation]', e); r = null; }
      if (!r) return cssMode(figure, state);
      media.appendChild(canvas);
      figure.classList.add('is-gl');

      const dprCap = mobile ? 1.5 : 2;
      const fit = () => {
        const b = media.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, dprCap);
        const k = Math.min(1, 1700 / (b.width * d));
        r.resize(Math.max(2, Math.round(b.width * d * k)), Math.max(2, Math.round(b.height * d * k)));
        dirty = true; kick();
      };
      let dirty = true, visible = true, raf = 0, t0 = performance.now(), lastLive = 0;
      new ResizeObserver(fit).observe(media);
      new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(figure);
      // the past keeps breathing (grain, light flicker) at ~24 fps; the present only redraws on change
      const loop = now => {
        raf = 0;
        const live = visible && state.morph < .999 && state.reveal > 0;
        if (dirty || (live && now - lastLive > 41)) {
          r.draw(state, (now - t0) / 1000); dirty = false; lastLive = now;
        }
        if (live) kick();
      };
      const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
      fit(); kick();
      return { mode: 'gl', state, render() { dirty = true; kick(); } };
    }
  };

  /* CSS fallback: same choreography with masks, no shader */
  function cssMode(figure, state) {
    const media = figure.querySelector('.hero__media');
    const past = new Image();
    past.className = 'hero__past'; past.alt = ''; past.setAttribute('aria-hidden', 'true');
    past.src = THUMB(PAST.hash, PAST.file, 1280);
    const seam = document.createElement('i'); seam.className = 'hero__seam'; seam.setAttribute('aria-hidden', 'true');
    media.append(past, seam);
    figure.classList.add('is-css');
    const S = similarity(), [pw, ph] = size(PAST);
    const place = () => {
      const b = media.getBoundingClientRect(), [nw, nh] = size(NOW), s = Math.max(b.width / nw, b.height / nh);
      const ox = (b.width - nw * s) * .5, oy = (b.height - nh * s) * .2;
      // inverse similarity (past px → present px), then cover fit
      const det = S.A0[0] * S.A1[1] - S.A0[1] * S.A1[0];
      const ia = S.A1[1] / det, ib = -S.A0[1] / det, ic = -S.A1[0] / det, id = S.A0[0] / det;
      const itx = -(ia * S.A0[2] + ib * S.A1[2]), ity = -(ic * S.A0[2] + id * S.A1[2]);
      past.style.width = pw + 'px'; past.style.height = ph + 'px';
      past.style.transform = `matrix(${ia * s},${ic * s},${ib * s},${id * s},${ox + itx * s},${oy + ity * s})`;
      const f = faceUv(b.width, b.height);
      media.style.setProperty('--fx', (f[0] * 100).toFixed(2) + '%');
      media.style.setProperty('--fy', (f[1] * 100).toFixed(2) + '%');
    };
    new ResizeObserver(place).observe(media); place();
    return {
      mode: 'css', state,
      render() {
        media.style.setProperty('--reveal', state.reveal);
        media.style.setProperty('--brk', state.brk);
        media.style.setProperty('--morph', state.morph);
        media.style.setProperty('--clarity', state.clarity);
        media.style.setProperty('--zoom', state.zoom);
      }
    };
  }
})();
