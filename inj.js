// Chỉ app Android dùng: chạy trong khung nhúng instagram.com, trước mã của trang.
// Báo cho app biết trong khung là gì, dọn lại hình, và tự phát video không tiếng.
(() => {
  if (window.top === window || window.vuDaChay || !/(^|\.)instagram\.com$/.test(location.hostname)) return;
  window.vuDaChay = true;
  const say = (vu, x) => parent.postMessage({vu, ...x}, '*');
  const css = t => { const s = document.createElement('style'); s.textContent = t; (document.head || document.documentElement).append(s) };
  const im = v => { if (!v.muted) v.muted = true; if (v.volume) v.volume = 0 };
  for (const n of ['play', 'playing', 'volumechange']) document.addEventListener(n, e => im(e.target), true);
  document.addEventListener('ended', e => { e.target.currentTime = 0; e.target.play().catch(() => {}) }, true);

  let vid = null, want = false, done = false;
  const nut = () => document.querySelector('[aria-label="Play"]');
  const go = () => { im(vid); vid.play().catch(() => nut()?.click()) };
  const chay = () => { if (vid) want && !document.hidden ? go() : vid.pause() };
  addEventListener('message', e => { if (e.source === parent && e.data && 'vuChay' in e.data) { want = !!e.data.vuChay; chay() } });
  document.addEventListener('visibilitychange', chay);

  const rong = x => x.getBoundingClientRect().width > innerWidth * .6;
  const xem = () => {
    if (done || !document.body) return;
    const t = document.body.textContent;
    if (/may be broken, or the post may have been removed/.test(t)) { done = true; return say('blocked') }
    if (/Watch on Instagram/.test(t)) { done = true; return say('watch') }
    // Instagram tự ghi loại bài. Chưa thấy nhãn thì chờ, không đoán: đoán sai có thể khiến hình tốt bị xóa.
    const loai = document.querySelector('[data-media-type]')?.dataset.mediaType;
    const nhieu = loai === 'GraphSidecar', v = document.querySelector('video');
    const i = [...document.images].find(x => rong(x) && x.complete && x.naturalWidth);
    if (loai === 'GraphVideo') {
      if (!v) return;
      const r = v.videoWidth ? v.videoHeight / v.videoWidth : i ? i.naturalHeight / i.naturalWidth : 0;
      if (!r) return;
      done = true; vid = v; v.playsInline = true; im(v);
      // Video chiếm trọn khung, giữ đúng tỉ lệ gốc.
      css('html,body{overflow:hidden!important;height:100%!important;background:#000!important}video{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;object-fit:contain!important;z-index:2147483647!important;background:#000!important}');
      v.addEventListener('click', e => { e.stopPropagation(); v.paused ? go() : v.pause() }, true);
      say('video', {r}); return chay();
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
