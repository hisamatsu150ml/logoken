// バーコードの読み取り。読み取りの部品(zbar.js)と番号の表(jan.json)は、初めて使うときだけ読む。
// カメラの映像も写真も端末の中だけで調べ、どこにも送らない。
const Scan = (() => {
  let stream = null, turn = 0, partJob = null, janJob = null;
  const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; return h.toString(36).padStart(7, '0'); };
  const part = () => partJob ||= new Promise((ok, ng) => { const s = document.createElement('script'); s.src = 'zbar.js'; s.onload = () => ok(zbarWasm); s.onerror = ng; document.head.append(s); }).catch(e => { partJob = null; throw e; });
  // jan.json は「前の番号との差(36進) + 商品のキーの短い目印7文字」を並べた文字列。build_jan.py が作る。
  const table = () => janJob ||= fetch('jan.json').then(r => { if (!r.ok) throw new Error('jan.json'); return r.json(); }).then(t => {
    const m = new Map(); let n = 0;
    for (const x of t.split(',')) m.set(n += parseInt(x.slice(0, -7), 36), x.slice(-7));
    return m;
  }).catch(e => { janJob = null; throw e; });
  // 商品のバーコード(JAN・UPC)として正しければ数にそろえて返す。最後の1桁は確認用。
  function code(s) {
    s = String(s ?? '').normalize('NFKC').replace(/\D/g, '');
    if (![8, 12, 13].includes(s.length) || !+s) return null;
    const d = [...s].reverse().map(Number), sum = d.slice(1).reduce((a, n, i) => a + n * (i % 2 ? 1 : 3), 0);
    return (10 - sum % 10) % 10 === d[0] ? +s : null;
  }
  // 書籍や雑誌、値引きシールなどの、商品ではないバーコード。
  const other = n => /^(97[789]|19[12])/.test(String(n).padStart(13, '0'));
  async function read(src, w, h, sx = 0, sy = 0, sw = w, sh = h) {
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    c.width = w; c.height = h; x.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
    for (const s of await (await part()).scanImageData(x.getImageData(0, 0, w, h))) {
      const n = /EAN|UPC/.test(s.typeName) ? code(s.decode()) : null;
      if (n && !other(n)) return n;
    }
    return null;
  }
  function stop() { turn++; stream?.getTracks().forEach(t => t.stop()); stream = null; }
  // 映像を読み続け、同じ番号が2回つづいたら found に渡す。
  async function start(video, found) {
    stop();
    const me = turn, s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } });
    if (me !== turn) { s.getTracks().forEach(t => t.stop()); return; }
    stream = s; video.srcObject = s; await video.play();
    await part();
    let last = null;
    while (me === turn) {
      const vw = video.videoWidth, vh = video.videoHeight;
      if (vw && !document.hidden) {
        const k = Math.min(1, 960 / Math.max(vw, vh)), n = await read(video, Math.round(vw * k), Math.round(vh * k), 0, 0, vw, vh);
        if (me !== turn) return;
        if (n && n === last) { stop(); return found(n); }
        last = n;
      }
      await new Promise(r => setTimeout(r, 90));
    }
  }
  async function photo(file) {
    const url = URL.createObjectURL(file), img = new Image();
    try {
      img.src = url; await img.decode();
      const big = Math.max(img.naturalWidth, img.naturalHeight);
      for (const size of [1600, 1000, 2600, 600]) {
        const k = Math.min(1, size / big), n = await read(img, Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k), 0, 0, img.naturalWidth, img.naturalHeight);
        if (n) return n;
      }
      return null;
    } finally { URL.revokeObjectURL(url); }
  }
  return { start, stop, photo, code, mark: async n => (await table()).get(n), fnv, warm: () => Promise.allSettled([part(), table()]) };
})();
