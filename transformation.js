/* The Transformation — two real photographs of the same man, one renderer.
   THE PAST → THE BREAKING POINT → THE TRANSFORMATION → THE PRESENT
   WebGL2 fragment shader (no library). Both portraits are aligned on the pupils
   with a similarity transform only (scale + rotation + shift): the faces are never
   stretched or reshaped. Falls back to CSS masks when WebGL2 or CORS is unavailable.
   To swap in an authentic early photograph later, change PAST below (file + pupils). */
(() => {
  const THUMB = (h, f, w) => `https://upload.wikimedia.org/wikipedia/commons/thumb/${h}/${encodeURIComponent(f)}/${w}px-${encodeURIComponent(f)}`;

  // Pupil positions measured on the 1280px renditions (x, y in px).
  const NOW = {
    hash: 'b/ba', file: 'Mike_Lindell_(53511570723)(cropped)(1).jpg',
    w: 2106, h: 2808, eyes: [[535.4, 608.9], [781.0, 610.4]]
  };
  const PAST = {
    hash: 'b/b4', file: 'Mike_Lindell_by_Gage_Skidmore.jpg',
    w: 2160, h: 2792, eyes: [[305.0, 569.0], [520.5, 553.0]]
  };
  const L = 1280; // logical width the pupils were measured at
  const size = p => [L, L * p.h / p.w];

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

  function load(p, w) {
    const urls = [THUMB(p.hash, p.file, w), THUMB(p.hash, p.file, w).replace('upload.wikimedia.org', 'thumb.wikimedia.org')];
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
  float inside(vec2 t){ vec2 e = smoothstep(vec2(0.), vec2(.015), t) * smoothstep(vec2(0.), vec2(.015), 1.-t); return e.x*e.y; }

  void main(){
    vec2 uv = vec2(gl_FragCoord.x/uRes.x, 1. - gl_FragCoord.y/uRes.y);
    float asp = uRes.x/uRes.y;

    /* the fault line: an organic tear through the middle of the face */
    float y = uv.y;
    float seam = uFaceUv.x + (y - uFaceUv.y)*.085
               + (fbm(vec2(y*2.6, 1.7)) - .5)*.075
               + (noise(vec2(y*30., 3.1)) - .5)*.010;
    float d = (uv.x - seam)*asp, ad = abs(d), side = sign(d);

    /* the crack travels outward from the eyes */
    float reach = smoothstep(uBreak*1.15, uBreak*1.15 - .12, abs(y - uFaceUv.y));

    /* transformation front: opens from the seam, ragged like torn paper, lit from inside */
    float n = fbm(uv*vec2(3.2, 4.4) + vec2(0., uTime*.025));
    float front = pow(uMorph, 1.7)*1.8;
    float m = 1. - smoothstep(front - .09, front + .015, ad + (n - .5)*.42*(1. - uMorph*.6));
    m *= step(.0005, uMorph);
    m = max(m, smoothstep(.92, 1., uMorph));
    float edge = clamp(m*(1. - m)*4., 0., 1.);

    /* depth: the two halves of the past drift apart at the break */
    float open = uBreak*(1. - smoothstep(0., .5, uMorph));
    vec2 shift = side*vec2(.0045, -.0018)*open*reach;
    vec2 flow = vec2(fbm(uv*5.5 + uTime*.04), fbm(uv*5.5 + 7.3 - uTime*.04)) - .5;
    vec2 disp = flow*edge*.03 + shift;

    vec2 pp0 = nowPx(uv + disp + uPtr*.004);
    vec2 pp  = vec2(dot(uA0, vec3(pp0, 1.)), dot(uA1, vec3(pp0, 1.)));
    vec2 tP = pp/uPastSize;
    vec2 tN = nowPx(uv + disp*.55 + uPtr*.010)/uNowSize;

    float lod = edge*3.2;
    vec3 past = textureLod(uPast, tP, lod).rgb * inside(tP);
    vec3 now  = textureLod(uNow,  tN, lod*.7).rgb;
    vec3 nowB = textureLod(uNow,  tN, 3.).rgb;

    /* THE PAST: an analog print, warm and faded, lit from one side */
    float Lp = dot(past, vec3(.299, .587, .114));
    vec3 pg = mix(vec3(Lp), vec3(Lp)*vec3(1.06, .98, .86), .75);
    pg = smoothstep(.04, .96, pg)*.9 + .03;
    float r = length((uv - uFaceUv - vec2(-.05, .02))*vec2(asp, 1.));
    float pool = smoothstep(uReveal*1.25, uReveal*1.25 - .6, r + (n - .5)*.3);
    pg *= pool * mix(1.12, .42, smoothstep(.08, .85, r));
    float g = hash(floor(uv*uRes/1.5) + fract(uTime*7.)*91.) - .5;
    pg += g*.085*pool;
    pg *= .96 + .04*noise(vec2(uTime*3., 0.));              /* projector breath */

    /* THE PRESENT: clarity, the cover's cool light */
    vec3 ng = now + (now - nowB)*.55*uClarity;
    float Ln = dot(ng, vec3(.299, .587, .114));
    ng = mix(vec3(Ln), ng, mix(.25, .66, uClarity));
    ng = (ng - .5)*mix(.92, 1.1, uClarity) + .5;
    ng *= mix(.62, .93, uClarity);

    vec3 col = mix(pg, ng, m);

    /* light: through the fault line, then along the opening edge */
    vec3 halo = vec3(.43, .88, 1.);
    float flick = .86 + .14*noise(vec2(y*38., uTime*1.6));
    float seamL = (exp(-ad*170.)*1.15 + exp(-ad*26.)*.2) * reach * flick * uBreak * (1. - smoothstep(.15, .7, uMorph));
    col += halo*seamL;
    col += halo*edge*edge*.18*(1. - smoothstep(.55, 1., uMorph));
    col += vec3(.9, .97, 1.)*exp(-ad*420.)*reach*uBreak*(1. - uMorph)*.7;  /* white-hot core */

    o = vec4(col, 1.);
  }`;

  function makeGL(canvas, imgs) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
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
    const u = Object.fromEntries(['uPast', 'uNow', 'uRes', 'uNowSize', 'uPastSize', 'uFocus', 'uFaceUv', 'uPtr', 'uA0', 'uA1', 'uZoom', 'uReveal', 'uBreak', 'uMorph', 'uClarity', 'uTime'].map(n => [n, U(n)]));
    gl.uniform1i(u.uPast, 0); gl.uniform1i(u.uNow, 1);
    const S = similarity();
    gl.uniform3f(u.uA0, ...S.A0); gl.uniform3f(u.uA1, ...S.A1);
    gl.uniform2f(u.uNowSize, ...size(NOW)); gl.uniform2f(u.uPastSize, ...size(PAST));
    gl.uniform2f(u.uFocus, ...focusNow());

    return {
      resize(w, h) {
        canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h);
        gl.uniform2f(u.uRes, w, h);
        gl.uniform2f(u.uFaceUv, ...faceUv(w, h));
      },
      draw(s, t) {
        gl.uniform1f(u.uZoom, s.zoom); gl.uniform1f(u.uReveal, s.reveal); gl.uniform1f(u.uBreak, s.brk);
        gl.uniform1f(u.uMorph, s.morph); gl.uniform1f(u.uClarity, s.clarity); gl.uniform1f(u.uTime, t);
        gl.uniform2f(u.uPtr, s.px, s.py);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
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
      try { imgs = { past: await load(PAST, mobile ? 960 : 1280), now: await load(NOW, mobile ? 960 : 1280) }; }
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
