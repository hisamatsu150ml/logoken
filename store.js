// 保存先。claude.ai 上では本人専用のデータベース、GitHub版ではGoogleドライブ（config.js の設定があるとき）、どちらでもなければこの端末の中。
const Store = (() => {
  const wait = {};
  const inTurn = (k, f) => wait[k] = (wait[k] || Promise.resolve()).catch(() => {}).then(f);
  const merge = (a, b) => {
    const o = { ...a };
    for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? merge(o[k] && typeof o[k] === 'object' ? o[k] : {}, b[k]) : b[k];
    return o;
  };

  function local() {
    const KEY = 'meal-log-v1', subs = [];
    let all = {};
    try { all = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
    const list = c => Object.entries(all[c] || {}).map(([id, data]) => ({ id, data }));
    const save = c => { localStorage.setItem(KEY, JSON.stringify(all)); subs.filter(s => s[0] === c).forEach(s => s[1](list(c))); };
    return {
      place: 'local',
      watch(c, from, cb) { subs.push([c, cb]); cb(list(c)); },
      watchDoc() {},
      async patch(c, id, data) { (all[c] ||= {})[id] = merge(all[c][id] || {}, data); save(c); },
      async remove(c, id) { delete all[c]?.[id]; save(c); },
      async all(c) { return list(c); }
    };
  }

  function cloud(db, uid) {
    const base = 'data/users/' + uid;
    const col = c => db.collection(c === 'me' ? base : base + '/lists/' + c);
    const known = new Set(), row = d => ({ id: d.id, data: d.data() });
    return {
      place: 'cloud',
      watch(c, from, cb, fail) {
        const q = from ? col(c).where('d', '>=', from) : col(c);
        q.onSnapshot(s => { s.docs.forEach(d => known.add(c + '/' + d.id)); cb(s.docs.map(row), s.metadata.fromCache); }, fail);
      },
      watchDoc(c, id, cb, fail) { col(c).doc(id).onSnapshot(s => { if (s.exists) { known.add(c + '/' + id); cb(row(s)); } }, fail); },
      patch(c, id, data) {
        const ref = col(c).doc(id), k = c + '/' + id;
        return inTurn(k, async () => {
          if (!known.has(k)) {
            const s = await ref.get();
            if (!s.exists && s.metadata.fromCache) throw { code: 'unavailable' };
            if (!s.exists) { await ref.set(data); known.add(k); return; }
            known.add(k);
          }
          await ref.update(data);
        });
      },
      remove(c, id) { return inTurn(c + '/' + id, async () => { await col(c).doc(id).delete(); known.delete(c + '/' + id); }); },
      // days は after より後の日だけに絞れる。
      async all(c, after = '') {
        const out = [];
        for (let last = after; ;) {
          const s = await (c === 'days' ? col(c).where('d', '>', last).orderBy('d') : col(c)).limit(500).get();
          out.push(...s.docs.map(row));
          if (c !== 'days' || s.docs.length < 500) return out;
          last = s.docs.at(-1).data().d;
        }
      }
    };
  }

  return {
    merge,
    async open() {
      if (!window.claude?.use) return GOOGLE_CLIENT_ID ? Drive.open() : local();
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      const uid = await user?.id();
      return db && uid ? cloud(db, uid) : null;
    }
  };
})();
