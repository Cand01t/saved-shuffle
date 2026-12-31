// Chỉ app Android dùng: chạy trong khung nhúng instagram.com, trước mã của trang.
// Báo cho app biết trong khung là gì, dọn lại hình, và tự phát video không tiếng.
(() => {
  if (window.top === window || window.vuDaChay || !/(^|\.)instagram\.com$/.test(location.hostname)) return;
  window.vuDaChay = true;
  const say = (vu, x) => parent.postMessage({vu, ...x}, '*');
  const css = t => { const s = document.createElement('style'); s.textContent = t; (document.head || document.documentElement).append(s) };
  const im = v => { if (!v.muted) v.muted = true; if (v.volume) v.volume = 0 };
  for (const n of ['play', 'playing', 'volumechange']) document.addEventListener(n, e => im(e.target), true);
  document.addEventListener('ended', e => { if (e.target === vid && want) say('het'); e.target.currentTime = 0; e.target.play().catch(() => {}) }, true);

  let vid = null, want = false, done = false, moi = false, san = false, tam = false; // tam: người dùng chạm để dừng
  const nghi = () => HTMLMediaElement.prototype.pause.call(vid);
  const nut = () => document.querySelector('[aria-label="Play"],[aria-label="Phát"]');
  const go = () => { im(vid); vid.play().catch(() => nut()?.click()) };
  const chay = () => { if (vid) want && !document.hidden ? tam || go() : nghi() };
  // Mồi: phát một chớp rồi dừng ngay ở khung đầu, để video đã tải sẵn, tới lượt là chạy liền.
  const moiSan = () => { if (!vid || !moi || want || san || document.hidden) return; im(vid); vid.preload = 'auto'; vid.play().then(() => { if (!want) nghi() }).catch(() => {}) };
  addEventListener('message', e => {
    if (e.source !== parent || !e.data) return;
    if ('vuChay' in e.data) { want = !!e.data.vuChay; tam = false; chay() }
    if (e.data.vuMoi) { moi = true; moiSan() }
  });
  document.addEventListener('visibilitychange', chay);
  // Canh video đang tới lượt: đứng hình 2,5 giây thì cứu dần, phát lại, nhảy qua chỗ kẹt, rồi nạp lại từ đầu.
  let cu = -1, dung = 0, cuu = 0;
  setInterval(() => {
    if (!vid || !want || tam || document.hidden || vid.seeking) { dung = 0; cu = -1; return }
    if (vid.currentTime !== cu) { if (cu >= 0 && dung === 0) cuu = 0; cu = vid.currentTime; dung = 0; return }
    if (++dung < (vid.readyState >= 3 ? 5 : 40)) return; // chưa đủ dữ liệu là do mạng: chờ 20 giây rồi mới cứu
    dung = 0; const b = cuu++ % 3;
    if (b === 0) { nghi(); go() } else if (b === 1) { vid.currentTime = Math.min(vid.currentTime + .1, (vid.duration || 1) - .1); go() } else { vid.load(); go() }
  }, 500);

  // Một hình kèm nhạc: Instagram gói thành video nhưng mọi khung hình đều như nhau.
  // Bước 1 đọc mục lục mp4 (64 KB): video đứng yên thì các khung phụ gần như rỗng. Bước 2, chỉ khi nghi ngờ, so pixel ở 7 thời điểm.
  const nhe = async u => {
    let n = 65536, b, m;
    for (let lan = 0; !m; lan++) {
      if (lan > 2 || n > 1e6) return false;
      b = new DataView(await (await fetch(u, {headers: {Range: `bytes=0-${n - 1}`}})).arrayBuffer());
      for (let p = 0; p + 8 <= b.byteLength;) { const s = b.getUint32(p); if (s < 8) return false; if (b.getUint32(p + 4) === 0x6d6f6f76) { m = [p + 8, p + s]; break } p += s }
      if (!m) return false;
      if (m[1] > b.byteLength) { if (b.byteLength < n) return false; n = m[1]; m = 0 }
    }
    const con = ([a, e]) => { const o = []; while (a + 8 <= e) { const s = b.getUint32(a); if (s < 8) break; o.push([String.fromCharCode(...[4, 5, 6, 7].map(i => b.getUint8(a + i))), [a + 8, a + s]]); a += s } return o };
    const tim = (x, ...k) => { for (const t of k) { x = con(x).find(c => c[0] === t)?.[1]; if (!x) return } return x[0] };
    for (const [t, x] of con(m)) {
      if (t !== 'trak' || b.getUint32(tim(x, 'mdia', 'hdlr') + 8) !== 0x76696465) continue;
      const z = tim(x, 'mdia', 'minf', 'stbl', 'stsz'), k = tim(x, 'mdia', 'minf', 'stbl', 'stss'), chinh = new Set(), C = [], P = [];
      if (!z || !k || b.getUint32(z + 4)) return false;
      for (let i = 0, c = b.getUint32(k + 4); i < c; i++) chinh.add(b.getUint32(k + 8 + 4 * i) - 1);
      for (let i = 0, c = b.getUint32(z + 8); i < c; i++) (chinh.has(i) ? C : P).push(b.getUint32(z + 12 + 4 * i));
      return P.length > 9 && P.sort((a, b) => a - b)[Math.floor(P.length * .9)] < .05 * C.reduce((a, b) => a + b, 0) / C.length;
    }
    return false;
  };
  const motHinh = async u => {
    if (!await nhe(u)) return false;
    const v = document.createElement('video'), c = document.createElement('canvas'), x = c.getContext('2d', {willReadFrequently: true}); let goc;
    try {
      v.crossOrigin = 'anonymous'; v.muted = true; v.preload = 'auto'; v.src = u; c.width = 90; c.height = 160;
      await new Promise((o, l) => { v.onloadeddata = o; v.onerror = l });
      for (const q of [.05, .2, .35, .5, .65, .8, .95]) {
        await new Promise((o, l) => { v.onseeked = o; v.onerror = l; v.currentTime = v.duration * q });
        x.drawImage(v, 0, 0, 90, 160); const d = x.getImageData(0, 0, 90, 160).data; if (!goc) { goc = d; continue }
        let khac = 0; for (let j = 1; j < d.length; j += 4) if (Math.abs(d[j] - goc[j]) > 24) khac++;
        if (khac > 14400 * .02) return false;
      }
      return true;
    } finally { v.removeAttribute('src'); v.load() }
  };

  const rong = x => x.getBoundingClientRect().width > innerWidth * .6;
  const xem = () => {
    if (done || !document.body) return;
    const t = document.body.textContent;
    if (/may be broken, or the post may have been removed|có thể bị hỏng, hoặc có thể bài viết này đã bị gỡ/.test(t)) { done = true; return say('blocked') }
    if (/Watch on Instagram/.test(t)) { done = true; return say('watch') }
    // Instagram tự ghi loại bài. Chưa thấy nhãn thì chờ, không đoán: đoán sai có thể khiến hình tốt bị xóa.
    const loai = document.querySelector('[data-media-type]')?.dataset.mediaType;
    const nhieu = loai === 'GraphSidecar', v = document.querySelector('video');
    const i = [...document.images].find(x => rong(x) && x.complete && x.naturalWidth);
    if (loai === 'GraphVideo') {
      // Không có video mà ô hình lại có chữ ("Watch on Instagram", "Xem trên Instagram"…): chỉ xem được trên Instagram. Không dựa vào ngôn ngữ của máy.
      if (!v && document.readyState === 'complete' && document.querySelector('a.EmbeddedMedia')?.textContent.trim()) { done = true; return say('watch') }
      if (!v) return;
      const r = v.videoWidth ? v.videoHeight / v.videoWidth : i ? i.naturalHeight / i.naturalWidth : 0;
      if (!r) return;
      done = true; vid = v; v.playsInline = true; im(v);
      // Video chiếm trọn khung, giữ đúng tỉ lệ gốc.
      css('html,body{overflow:hidden!important;height:100%!important;background:#000!important}video{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;object-fit:contain!important;z-index:2147483647!important;background:#000!important}');
      v.addEventListener('click', e => { e.stopPropagation(); tam = !v.paused; tam ? nghi() : go() }, true);
      v.loop = false; // để đếm được từng lượt phát
      v.pause = () => {}; // trình phát của Instagram đôi khi tự dừng video vừa chạy: bỏ qua
      v.addEventListener('pause', () => setTimeout(() => { if (want && !tam && v.paused && !v.ended) chay() }, 200));
      v.addEventListener('playing', () => { if (!san) { san = true; say('san') } });
      // Quá 3,5 giây chưa kết luận được thì cứ coi là reel.
      Promise.race([motHinh(v.currentSrc || v.src).catch(() => false), new Promise(o => setTimeout(o, 3500))]).then(tinh => { say('video', {r, tinh: !!tinh}); chay(); moiSan() });
      return;
    }
    if ((loai === 'GraphImage' || nhieu && document.querySelector('li')) && i && i.srcset && document.readyState === 'complete') { // đợi giao diện Instagram nạp xong, đo sớm sẽ sai tỉ lệ
      const b = i.getBoundingClientRect(), keo = !nhieu && getComputedStyle(i).objectFit === 'fill';
      done = true;
      // Bài nhiều hình bị phóng cho đầy khung nên mất cạnh: hiện trọn tấm hình.
      if (nhieu) css('li img{object-fit:contain!important;background:#000!important}');
      say('image', {w: Math.max(...[...i.srcset.matchAll(/ (\d+)w/g)].map(m => +m[1])), s: keo ? (i.naturalHeight / i.naturalWidth) / (b.height / b.width) : 1, nhieu});
    } else if (nhieu && v && document.querySelector('li') && document.readyState === 'complete') { done = true; say('image', {w: 0, s: 1, nhieu}) }
  };
  const iv = setInterval(() => { xem(); if (done) clearInterval(iv) }, 80);
  setTimeout(() => clearInterval(iv), 15000);
})();
