// Googleログインと、Googleドライブへの保存。記録は圧縮したファイル1つにまとめ、このアプリ専用の見えない場所(appDataFolder)に置く。
// まずこの端末の中(IndexedDB)に書き、そのあとドライブへ送る。圏外やログイン切れでも記録でき、つながったときに送る。
const Drive = (() => {
  const SCOPE = 'https://www.googleapis.com/auth/drive.appdata', API = 'https://www.googleapis.com/drive/v3/files', UP = 'https://www.googleapis.com/upload/drive/v3/files';
  const TOKEN = 'meal-log-google-2', FILE = 'logoken.json.gz';
  const fail = (code, message = code) => Object.assign(new Error(message), { code });

  // ---- 端末の中 ----
  let idb;
  const openDb = () => new Promise((ok, no) => {
    const r = indexedDB.open('meal-log', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('ops', { autoIncrement: true }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  const tx = (names, mode, f) => new Promise((ok, no) => {
    const t = idb.transaction(names, mode), out = f(...[].concat(names).map(n => t.objectStore(n)));
    t.oncomplete = () => ok(out?.result); t.onerror = t.onabort = () => no(t.error);
  });
  const readOps = async () => { const [keys, vals] = await Promise.all([tx('ops', 'readonly', s => s.getAllKeys()), tx('ops', 'readonly', s => s.getAll())]); return keys.map((k, i) => ({ k, ...vals[i] })); };

  // ---- 記録 ----
  let base = { all: {} }, view = {}, subs = [], state = 'ok', listen = () => {};
  const apply = (all, ops) => {
    const out = { ...all };
    for (const c of new Set(ops.map(o => o.c))) out[c] = { ...out[c] };
    for (const o of ops) { const c = out[o.c]; if (o.del) delete c[o.id]; else c[o.id] = Store.merge(c[o.id] || {}, o.data); }
    return out;
  };
  const rows = c => Object.entries(view[c] || {}).map(([id, data]) => ({ id, data }));
  const fire = c => subs.filter(s => !c || s[0] === c).forEach(s => s[1](rows(s[0])));
  const setState = s => { state = s; listen(s); };
  async function write(op) {
    await tx('ops', 'readwrite', s => s.add(op));
    view = apply(view, [op]); fire(op.c);
    clearTimeout(write.t); write.t = setTimeout(sync, 1200);
  }

  // ---- ログイン ----
  let client, waiting;
  const token = () => { try { const t = JSON.parse(localStorage.getItem(TOKEN)); return t && t.exp > Date.now() ? t.t : null; } catch { return null; } };
  const loadGoogle = () => new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onerror = () => no(fail('offline'));
    s.onload = () => {
      client = google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID, scope: SCOPE, prompt: '', ...(base.email ? { login_hint: base.email } : {}),
        callback: r => {
          if (r.error || !google.accounts.oauth2.hasGrantedAllScopes(r, SCOPE)) return waiting?.no(fail('scope'));
          localStorage.setItem(TOKEN, JSON.stringify({ t: r.access_token, exp: Date.now() + (r.expires_in - 60) * 1000 })); waiting?.ok();
        },
        error_callback: e => waiting?.no(fail(e.type === 'popup_failed_to_open' ? 'popup' : 'closed'))
      }); ok();
    };
    document.head.append(s);
  });
  let google_ = null;
  const prepare = () => google_ ||= loadGoogle().catch(e => { google_ = null; throw e; });
  // ボタンを押したときに呼ぶ（ログインの小窓は、押した直後でないと開けない）。
  async function login() {
    if (!client) await prepare();
    await new Promise((ok, no) => { waiting = { ok, no }; client.requestAccessToken(); });
    const me = (await call('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)')).user.emailAddress;
    if (base.email && me !== base.email) { localStorage.removeItem(TOKEN); setState('login'); throw fail('other', base.email); }
    if (!base.email) { base.email = me; await keep(); }
    await sync(true);
  }

  // ---- ドライブ ----
  // 通信を減らすため、gzipで縮めて送る。読むときは先頭の印で見分ける。
  const through = (blob, t) => new Response(blob.stream().pipeThrough(t)).blob();
  const pack = j => through(new Blob([JSON.stringify(j)]), new CompressionStream('gzip'));
  async function unpack(buf) {
    const b = new Uint8Array(buf), blob = new Blob([b]);
    return JSON.parse(await (b[0] === 31 && b[1] === 139 ? await through(blob, new DecompressionStream('gzip')) : blob).text());
  }
  async function call(url, { method = 'GET', json, body, raw } = {}) {
    const t = token(); if (!t) { setState('login'); throw fail('login'); }
    let r;
    try { r = await fetch(url, { method, cache: 'no-store', headers: { Authorization: 'Bearer ' + t, ...(json ? { 'Content-Type': 'application/json' } : {}) }, body: json ? JSON.stringify(json) : body }); }
    catch { throw fail('offline'); }
    if (r.status === 401) { localStorage.removeItem(TOKEN); setState('login'); throw fail('login'); }
    if (!r.ok) throw fail(r.status === 404 ? 'gone' : 'drive', `Drive ${r.status}`);
    return raw ? r.arrayBuffer() : r.json();
  }
  const keep = () => tx('kv', 'readwrite', s => s.put(base, 'base'));
  const F = 'id,trashed,md5Checksum,size';
  const oldest = async (kind, space = 'appDataFolder') => (await call(`${API}?spaces=${space}&q=${encodeURIComponent(`appProperties has { key='mealLog' and value='${kind}' } and trashed = false`)}&orderBy=createdTime&pageSize=1&fields=files(${F})`)).files[0];
  // 前に使ったファイルが残っていればそれを、なければ印(appProperties)で探す。
  async function find(kind) {
    
    if (base[kind]) { try { const f = await call(`${API}/${base[kind]}?fields=${F}`); if (!f.trashed) return f; } catch (e) { if (e.code !== 'gone') throw e; } base[kind] = null; }
    const f = await oldest(kind);
    if (f) base[kind] = f.id;
    return f || null;
  }
  // 前の版は「ロゴケン」フォルダに保存していた。その記録を読む（読む許可がなければ、この端末にある分を使う）。
  async function legacy() {
    try {
      const f = await oldest('data', 'drive');
      if (!f?.md5Checksum || f.size === '0') return null;
      const j = await unpack(await call(`${API}/${f.id}?alt=media`, { raw: true }));
      return j.app === 'meal-log' ? j : null;
    } catch (e) { if (['offline', 'login'].includes(e.code)) throw e; return null; }
  }
  const send = (id, blob) => call(`${UP}/${id}?uploadType=media&fields=id,md5Checksum`, { method: 'PATCH', body: blob });

  let running = null, again = false, checked = false;
  function sync(loud) {
    if (running) { again = true; return loud ? running.then(() => sync(true)) : running; }
    running = (navigator.locks ? navigator.locks.request('meal-log-sync', once) : once())
      .then(() => setState('ok'), e => { if (e.code !== 'login') { console.error(e); setState('wait'); } if (loud) throw e; })
      .finally(() => { running = null; if (again) { again = false; setTimeout(sync, 300); } });
    return running;
  }
  async function once() {
    if (!token()) { setState('login'); throw fail('login'); }
    base = await tx('kv', 'readonly', s => s.get('base')) || base; // 別のタブが先に送っていることがある
    const ops = await readOps(); let start = base.all, seen = base.seen || {}, mig = !!base.mig;
    base.dev ||= crypto.randomUUID();
    const mine = s => (base.sent || []).filter(o => o.n > (s[base.dev] || 0)), moving = !base.hid;
    if (moving) { // フォルダから見えない場所への引っ越し。mig は、前の記録を移し終えた印。
      base = { ...base, data: null, md5: null };
      const o = await legacy();
      if (o) { seen = o.seen || {}; start = apply(o.all, mine(seen)); }
      mig = !!(o || base.at);
    }
    let f = await find('data'), join = false;
    // 2台で同時に使い始めると記録ファイルが2つできることがある。古いほうに合わせて1つにまとめる。
    if (f && !checked) { const one = await oldest('data'); if (one && one.id !== f.id) { join = true; f = one; base.data = one.id; } }
    const full = f?.md5Checksum && f.size !== '0'; // 作った直後で中身がまだないファイルは読まない
    let all = start, md5 = base.md5, lost = [];
    if (full && (moving || join || f.md5Checksum !== base.md5)) {
      const j = await unpack(await call(`${API}/${f.id}?alt=media`, { raw: true }));
      if (j.app !== 'meal-log') throw fail('broken');
      // もう1台がほぼ同時に書いて、この端末から送った分が消えていたら、送り直す。
      if (moving && mig && !j.mig) join = true; // 前の記録がまだ入っていないファイルなので、合わせる
      seen = join ? { ...seen, ...j.seen } : j.seen || {}; lost = join ? [] : mine(seen);
      all = join ? Store.merge(start, j.all) : j.all; md5 = f.md5Checksum; mig ||= !!j.mig;
    }
    let sent = base.sent || [];
    if (ops.length || lost.length || join || !full) {
      all = apply(all, [...lost, ...ops]);
      let n = base.n || 0; sent = [...sent, ...ops.map(({ k, ...o }) => ({ ...o, n: ++n }))].slice(-300);
      seen = { ...seen, [base.dev]: n };
      const id = f?.id || (base.data = (await call(API + '?fields=id', { method: 'POST', json: { name: FILE, mimeType: 'application/gzip', parents: ['appDataFolder'], appProperties: { mealLog: 'data' } } })).id);
      md5 = (await send(id, await pack({ app: 'meal-log', v: 2, all, seen, mig }))).md5Checksum;
    }
    base = { ...base, hid: 1, mig, all, md5, seen, sent, n: Math.max(base.n || 0, seen[base.dev] || 0), at: Date.now() };
    await tx(['kv', 'ops'], 'readwrite', (kv, o) => { kv.put(base, 'base'); ops.forEach(x => o.delete(x.k)); });
    checked = true;
    const next = apply(all, await readOps());
    if (JSON.stringify(next) !== JSON.stringify(view)) { view = next; fire(); }
  }

  async function open() {
    idb = await openDb();
    base = await tx('kv', 'readonly', s => s.get('base')) || base;
    view = apply(base.all, await readOps());
    prepare().catch(() => {});
    const wake = () => { if (!document.hidden && base.email) sync(); };
    document.addEventListener('visibilitychange', wake); addEventListener('online', wake); setInterval(wake, 300000);
    if (base.email) setTimeout(sync, 0);
    return {
      place: 'drive', login, sync, prepare,
      needLogin: () => !base.at,
      info: () => ({ email: base.email, at: base.at, state }),
      onState(f) { listen = f; f(state); },
      watch(c, from, cb) { subs.push([c, cb]); cb(rows(c)); },
      watchDoc() {},
      patch: (c, id, data) => write({ c, id, data }),
      remove: (c, id) => write({ c, id, del: 1 }),
      all: async c => rows(c),
      async logout(force) {
        if (!force && (await readOps()).length) throw fail('unsent');
        localStorage.removeItem(TOKEN); await tx(['kv', 'ops'], 'readwrite', (a, b) => { a.clear(); b.clear(); });
      }
    };
  }
  return { open };
})();
