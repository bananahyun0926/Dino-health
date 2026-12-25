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
      if (video.readyState < 2 || video.currentTime === lastTime || now - lastDraw < 40) return;
      lastTime = video.currentTime;
      lastDraw = now;
      const w = Math.min(560, video.videoWidth), h = Math.round(w * video.videoHeight / video.videoWidth);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      Object.assign(canvas.style, { left: video.offsetLeft + 'px', top: video.offsetTop + 'px', width: video.offsetWidth + 'px', height: video.offsetHeight + 'px' });
      try {
        ctx.drawImage(video, 0, 0, w, h);
        ctx.putImageData(keyOut(ctx.getImageData(0, 0, w, h)), 0, 0);
      } catch (e) { video.style.opacity = ''; canvas.remove(); video.isConnected && (lastTime = -1); return; }
      canvas.style.filter = getComputedStyle(video).filter; // 테마 색 연동
      video.style.opacity = '0';
    };
    requestAnimationFrame(tick);
  }
  const scan = () => document.querySelectorAll('video[src*="dino_"]').forEach(attach);
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  scan();
})();
