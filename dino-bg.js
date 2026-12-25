// 공룡 영상의 배경을 실시간으로 투명 처리
(() => {
  // 가장자리 색과 비슷하면서 가장자리에 이어진 픽셀을 지움
  function keyOut(img) {
    const { data: d, width: w, height: h } = img;
    let r = 0, g = 0, b = 0, n = 0;
    for (let x = 0; x < w; x += 4) { const i = x * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    r /= n; g /= n; b /= n;
    const lum = (r + g + b) / 3;
    // 0 = 확실한 배경, 1 = 확실한 공룡/기구. 밝고 채도가 낮을수록 배경
    const score = p => {
      const i = p * 4, R = d[i], G = d[i + 1], B = d[i + 2];
      const chroma = Math.max(R, G, B) - Math.min(R, G, B);
      const dark = lum - (R + G + B) / 3;
      return Math.max(0, Math.min(1, Math.max((chroma - 22) / 14, (dark - 38) / 40)));
    };
    const seen = new Uint8Array(w * h), stack = [];
    // 공룡 윤곽을 3px 부풀려 좁은 틈으로 배경 판정이 새는 것을 막음
    const solid = new Uint8Array(w * h);
    for (let p = 0; p < w * h; p++) if (score(p) >= 1)
      for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const q = p + y * w + x; if (q >= 0 && q < w * h) solid[q] = 1; }
    const push = p => { if (!seen[p] && !solid[p]) { seen[p] = 1; stack.push(p); } };
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
    while (stack.length) {
      const p = stack.pop(), x = p % w;
      if (x > 0) push(p - 1);
      if (x < w - 1) push(p + 1);
      if (p >= w) push(p - w);
      if (p < w * (h - 1)) push(p + w);
    }
    for (let k = 0; k < 3; k++) { // 부풀린 만큼 배경을 다시 넓힘
      const edge = [];
      for (let p = 0; p < w * h; p++) if (!seen[p] && score(p) < 1 && (seen[p - 1] || seen[p + 1] || seen[p - w] || seen[p + w])) edge.push(p);
      edge.forEach(p => { seen[p] = 1; });
    }
    for (let p = 0; p < w * h; p++) if (seen[p]) { const a = score(p); d[p * 4 + 3] = a < 0.25 ? 0 : Math.round(255 * a); }
    return img;
  }
  window.keyDinoFrame = keyOut;

  // 테마 색은 바꾸되, 밝은 붉은색(자극 부위)은 원래 색 유지
  function paint(img, filter) {
    const deg = +((/hue-rotate\(([\d.]+)deg/.exec(filter) || [])[1] || 0);
    if (!deg) return img;
    const sat = +((/saturate\(([\d.]+)/.exec(filter) || [])[1] || 1);
    const c = Math.cos(deg * Math.PI / 180), n = Math.sin(deg * Math.PI / 180), d = img.data;
    const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const R = d[i], G = d[i + 1], B = d[i + 2];
      const max = Math.max(R, G, B), diff = max - Math.min(R, G, B);
      let keep = 0;
      if (max === R && diff > 0) {
        const h = 60 * (G - B) / diff; // 빨강 = 0도
        keep = clamp((h + 75) / 25) * clamp((40 - h) / 14) * clamp((diff / max - 0.05) / 0.08) * clamp((max - 158) / 30);
      }
      if (keep === 1) continue;
      const r = R * (.213 + c * .787 - n * .213) + G * (.715 - c * .715 - n * .715) + B * (.072 - c * .072 + n * .928);
      const g = R * (.213 - c * .213 + n * .143) + G * (.715 + c * .285 + n * .14) + B * (.072 - c * .072 - n * .283);
      const b = R * (.213 - c * .213 - n * .787) + G * (.715 - c * .715 + n * .715) + B * (.072 + c * .928 + n * .072);
      const l = .213 * r + .715 * g + .072 * b, t = 1 - keep;
      d[i] = R * keep + (l + (r - l) * sat) * t;
      d[i + 1] = G * keep + (l + (g - l) * sat) * t;
      d[i + 2] = B * keep + (l + (b - l) * sat) * t;
    }
    return img;
  }
  window.paintDino = paint;

  // 목록의 미리보기 그림도 같은 방식으로 색 적용
  const cache = {};
  function tint(el) {
    const src = el.dataset.src || el.getAttribute('src');
    if (!src || !/dino_.*\.jpg/.test(src)) return;
    el.style.filter = '';
    const filter = getComputedStyle(el).filter, key = src + filter;
    if (el.dataset.tint === key) { el.style.filter = 'none'; return; }
    if (!/hue-rotate/.test(filter)) { delete el.dataset.tint; if (el.dataset.src) el.src = src; return; }
    cache[key] = cache[key] || new Promise((ok, fail) => {
      const im = new Image();
      im.onload = () => {
        const cv = document.createElement('canvas');
        cv.width = 240; cv.height = Math.round(240 * im.height / im.width);
        const x = cv.getContext('2d');
        x.drawImage(im, 0, 0, cv.width, cv.height);
        try { x.putImageData(paint(x.getImageData(0, 0, cv.width, cv.height), filter), 0, 0); ok(cv.toDataURL('image/jpeg', .85)); } catch (e) { fail(e); }
      };
      im.onerror = fail;
      im.src = src;
    });
    cache[key].then(url => { el.dataset.src = src; el.dataset.tint = key; el.src = url; el.style.filter = 'none'; }, () => {});
  }

  function attach(video) {
    if (video.dataset.keyed) return;
    video.dataset.keyed = '1';
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    canvas.style.cssText = 'position:absolute;pointer-events:none;object-fit:contain';
    video.after(canvas);
    let lastTime = -1, lastDraw = 0;
    const tick = now => {
      if (!video.isConnected) return canvas.remove();
      requestAnimationFrame(tick);
      const theme = document.documentElement.dataset.pastel || '';
      if (theme !== canvas.dataset.theme) lastTime = -1; // 일시정지 중에도 색 갱신
      if (video.readyState < 2 || video.currentTime === lastTime || now - lastDraw < 40) return;
      lastTime = video.currentTime;
      lastDraw = now;
      canvas.dataset.theme = theme;
      const w = Math.min(560, video.videoWidth), h = Math.round(w * video.videoHeight / video.videoWidth);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      Object.assign(canvas.style, { left: video.offsetLeft + 'px', top: video.offsetTop + 'px', width: video.offsetWidth + 'px', height: video.offsetHeight + 'px' });
      try {
        ctx.drawImage(video, 0, 0, w, h);
        ctx.putImageData(paint(keyOut(ctx.getImageData(0, 0, w, h)), getComputedStyle(video).filter), 0, 0);
      } catch (e) { video.style.opacity = ''; canvas.remove(); video.isConnected && (lastTime = -1); return; }
      video.style.opacity = '0';
    };
    requestAnimationFrame(tick);
  }
  const scan = () => {
    document.querySelectorAll('video[src*="dino_"]').forEach(attach);
    document.querySelectorAll('img.dino-motion').forEach(tint);
  };
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  new MutationObserver(scan).observe(document.documentElement, { attributes: true, attributeFilter: ['data-pastel'] });
  scan();
})();
