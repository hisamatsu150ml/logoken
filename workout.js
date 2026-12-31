// iPhoneのヘルスケアの運動を、コピーした文字から読み取る。形は2つ。
// 表: 無料アプリ「Health Export - Workout to CSV」のCopy。1行に1件、タブ区切りで、日付、開始時刻、種類、時間、消費カロリー…。
// 縦: ショートカットなど。1件につき、開始日時、終了日時、種類、消費カロリーを1行ずつ。順番の違い、区切りの | 、足りない行があっても読む。
const Workout = (() => {
  // ヘルスケアの種類の名前 → ロゴケンの運動の名前と強さ(メッツ)。強さはカロリーがないときの計算にだけ使う。
  const KINDS = [
    ['walk(ing)?|ウォーキング', 'ウォーキング', 3.8], ['(treadmill )?run(ning)?|ランニング', 'ランニング', 8.3], ['hik(e|ing)|ハイキング', 'ハイキング', 5.3], ['(cycl(e|ing)|bik(e|ing)|bike ride)|サイクリング|自転車', '自転車', 6.8],
    ['functional strength.*|機能的.*', '自重トレーニング', 3], ['(traditional )?strength.*|.*筋力トレーニング|筋トレ|ウエイト.*|ウェイト.*', '筋トレ', 3.5], ['core training|体幹.*|コア.*', '体幹トレーニング', 2.8],
    ['(high[- ]intensity interval training.*|hiit)|高強度インターバル.*', 'HIIT', 7], ['mixed cardio|mixed metabolic.*|.*カーディオ', '有酸素運動', 5], ['cross training|クロストレーニング', 'クロストレーニング', 5], ['elliptical|エリプティカル|楕円.*', 'クロストレーナー', 5],
    ['row(ing|er)?|ローイング|ボート.*', 'ローイング', 7.3], ['stairs?|stair ?climbing|step training|階段.*|ステア.*|ステップ.*', '階段・ステップ', 6.8], ['jump rope|縄跳び|なわとび', 'なわとび', 8.3], ['yoga|ヨガ', 'ヨガ', 2.5], ['pilates|ピラティス', 'ピラティス', 2.8],
    ['flexibility|柔軟.*|ストレッチ', 'ストレッチ', 2.3], ['cooldown|preparation and recovery|クールダウン|準備.*', 'クールダウン', 2.3], ['mind and body|心と体', '心と体', 2.3], ['tai ?chi|太極拳', '太極拳', 3.3], ['(cardio |social )?dance|barre|.*ダンス', 'ダンス', 5],
    ['swim(ming)?|水泳|スイミング', '水泳', 5.8], ['water fitness|水中.*', '水中の運動', 5.5], ['surfing.*|サーフィン', 'サーフィン', 3], ['paddle sports|パドル.*', 'パドルスポーツ', 5], ['underwater diving|ダイビング', 'ダイビング', 5.8],
    ['tennis|テニス', 'テニス', 6.8], ['badminton|バドミントン', 'バドミントン', 5.5], ['table tennis|卓球', '卓球', 4], ['volleyball|バレーボール', 'バレーボール', 4], ['basketball|バスケットボール', 'バスケットボール', 7.5], ['soccer|サッカー', 'サッカー', 7],
    ['baseball|野球', '野球', 5], ['softball|ソフトボール', 'ソフトボール', 5], ['golf|ゴルフ', 'ゴルフ', 4.3], ['bowling|ボウリング', 'ボウリング', 3.8], ['climbing|クライミング', 'クライミング', 5.8], ['martial arts|武道|格闘技', '武道', 6.5],
    ['boxing|ボクシング', 'ボクシング', 5.8], ['kickboxing|キックボクシング', 'キックボクシング', 7.3], ['equestrian.*|乗馬', '乗馬', 5.5], ['skating.*|スケート', 'スケート', 7], ['snowboarding|スノーボード', 'スノーボード', 6.3], ['.*skiing|.*スキー', 'スキー', 6.3],
    ['fitness gaming|.*ゲーム', '体を動かすゲーム', 4], ['play|遊び', '体を動かす遊び', 3.5], ['other|その他', 'その他の運動', 3.5]
  ].map(([re, n, mets]) => [new RegExp(`^(${re})$`, 'i'), n, mets]);
  function kind(s) {
    const t = s.replace(/^HKWorkoutActivityType/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^(indoor|outdoor|pool|open water|室内|屋内|屋外|プール|オープンウォーター)[\s・]*/i, '').replace(/[（(].*[)）]$/, '').trim();
    const k = KINDS.find(k => k[0].test(t));
    return k ? { n: k[1], mets: k[2] } : { n: s.slice(0, 40), mets: 3.5 };
  }
  // 日時。日本語、英語、ISOのどの書き方でも読む。年がなければいちばん近い過去の年にする。
  function when(s, now) {
    if (!/\d{1,2}[:時]\d{2}|\d時/.test(s)) return null;
    let m = /^(?:(\d{4})\s*[年\/.-]\s*)?(\d{1,2})\s*[月\/.-]\s*(\d{1,2})\s*日?(?:\s*[(（]?[日月火水木金土](?:曜日?)?[)）]?)?[\s,、]*(午前|午後)?\s*(\d{1,2})[:時](\d{2})?(?:分)?(?::(\d{2}))?秒?$/.exec(s);
    if (m) {
      let h = +m[5]; if (m[4]) h = h % 12 + (m[4] === '午後' ? 12 : 0);
      const make = y => { const d = new Date(y, m[2] - 1, +m[3], h, +(m[6] || 0), +(m[7] || 0)); return d.getMonth() === m[2] - 1 && d.getDate() === +m[3] && h < 24 ? d : null; };
      if (m[1]) return make(+m[1]);
      const d = make(now.getFullYear()); return d && d > +now + 864e5 ? make(now.getFullYear() - 1) : d;
    }
    if (!/\d{4}/.test(s) || !/[a-z]{3}|\d-\d\d-\d\dT|^\d{4}-/i.test(s)) return null;
    const d = new Date(s.replace(/\s+at\s+/i, ' ').replace(/([+-]\d\d)(\d\d)$/, '$1:$2')); return isNaN(d) ? null : d;
  }
  // 時間の長さ(分)。「0:32:10」「32分」「1時間5分」「1920 s」など
  function span(s) {
    let m = /^(?:(\d+):)?(\d{1,3}):(\d{2})(?:\.\d+)?$/.exec(s); if (m) return (+(m[1] || 0) * 3600 + m[2] * 60 + +m[3]) / 60;
    m = /^(?:(\d+)\s*(?:時間|hours?|hrs?|h)[\s,]*)?(?:([\d.]+)\s*(?:分|minutes?|mins?|m)[\s,]*)?(?:([\d.,]+)\s*(?:秒|seconds?|secs?|s))?$/i.exec(s);
    return m && m[0] ? +(m[1] || 0) * 60 + +(m[2] || 0) + (m[3] || '0').replace(/,/g, '') / 60 : null;
  }
  function energy(s) { const m = /^([\d,]+(?:\.\d+)?)\s*(kcal|cal|キロカロリー|カロリー|kj|キロジュール)?$/i.exec(s); return m ? m[1].replace(/,/g, '') * (/^(kj|キロジュール)$/i.test(m[2] || '') ? 1 / 4.184 : 1) : null; }

  // 表の日付と時刻。月と日の順があいまいなときは、今にいちばん近い過去の日にする。
  const MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
  function day(s, now) {
    const make = (y, m, d) => { y = +y < 100 ? 2000 + +y : +y; const t = new Date(y, m - 1, +d); return t.getMonth() === m - 1 && t.getDate() === +d && t <= now ? t : null; };
    let m = /^(\d{4})\D{1,2}(\d{1,2})\D{1,2}(\d{1,2})/.exec(s); if (m) return make(m[1], +m[2], m[3]);
    const w = /[a-z]{3,}/gi, k = (s.match(w) || []).map(a => MON.indexOf(a.slice(0, 3).toLowerCase())).find(i => i >= 0), ns = s.match(/\d+/g) || [];
    if (k != null) return ns.length > 1 ? make(ns[1], k + 1, ns[0]) : ns.length ? make(now.getFullYear(), k + 1, ns[0]) || make(now.getFullYear() - 1, k + 1, ns[0]) : null;
    m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/.exec(s); if (!m) return null;
    return [make(m[3], +m[1], m[2]), make(m[3], +m[2], m[1])].filter(Boolean).sort((a, b) => b - a)[0] || null;
  }
  function clock(s) {
    const m = /^(午前|午後)?\s*(\d{1,2})[:時.](\d{2})(?:分)?(?::\d{2})?(?:\.\d+)?\s*(am|pm|a\.m\.|p\.m\.)?/i.exec(s); if (!m) return null;
    const pm = m[1] === '午後' || /^p/i.test(m[4] || ''), h = m[1] || m[4] ? m[2] % 12 + (pm ? 12 : 0) : +m[2]; return h < 24 && m[3] < 60 ? h * 60 + +m[3] : null;
  }
  // 表の時間の長さ。単位は見出しからも読む。「32:10」は分:秒、「1:05」は時間:分とみなす。
  function long(s, head) {
    let m = /^(\d{1,2}):(\d{2})$/.exec(s); if (m) return +m[1] < 5 ? m[1] * 60 + +m[2] : +m[1] + m[2] / 60;
    m = /^[\d,]+(\.\d+)?$/.exec(s); if (!m) return span(s);
    const n = +s.replace(/,/g, ''); return /sec|秒|\(s\)/i.test(head) || n > 1440 ? n / 60 : /hour|hr|時間|\(h\)/i.test(head) ? n * 60 : n;
  }
  function table(text, now) {
    const rows = text.split(/[\n\r]+/).map(l => l.split('\t').map(c => c.replace(/[\u200e\u200f]/g, '').replace(/\s+/g, ' ').trim().replace(/^"(.*)"$/, '$1'))).filter(r => r.length >= 4);
    const h = rows.findIndex(r => r.some(c => /^(workout )?(type|activity)|duration|種類|時間/i.test(c)) && !r.some(c => day(c, now))), head = rows[h] || [], find = re => head.findIndex(c => re.test(c));
    let D = 0, T = 1, K = 2, L = 3, A = 4;
    if (h >= 0) { D = find(/date|日付/i); T = find(/^(start|time|開始)/i); K = find(/type|activity|^workout$|種類/i); L = find(/duration|^時間/i); A = find(/active|消費/i); if (A < 0) A = find(/calor|energy|kcal/i); }
    if (D < 0) D = T; if (D < 0 || L < 0) return [];
    return rows.slice(h + 1).map(r => {
      const d = day(r[D] || '', now), t = clock(r[T] || '') ?? clock((r[D] || '').replace(/^\S*\d{4}\S*\s+(at )?/, '')), min = long(r[L] || '', head[L] || ''); if (!d || t == null || !(min > 0)) return null;
      const kj = /kj/i.test(head[A] || ''), e = energy(r[A] || ''); d.setMinutes(t);
      return { start: d, min, type: r[K], kcal: e == null ? undefined : kj ? e / 4.184 : e };
    }).filter(Boolean);
  }

  function read(text, now = new Date()) {
    text = String(text).normalize('NFKC');
    const out = /\t/.test(text) ? table(text, now) : []; let x = null;
    if (!out.length)
    for (const raw of text.split(/[\n\r\t|]+/)) {
      const s = raw.replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/\s+/g, ' ').trim(); if (!s) continue;
      const d = when(s, now);
      if (d) { if (x && !x.end) x.end = d; else out.push(x = { start: d }); continue; }
      if (!x) continue;
      const e = energy(s), m = e == null ? span(s) : null;
      if (e != null) x.kcal ??= e; else if (m != null) x.min ??= m; else if (!x.type && !/^[\d.,]+\s*(km|m|mi|キロメートル|メートル|bpm|拍\/分)$/i.test(s)) x.type = s;
    }
    return out.map(x => {
      const len = x.end ? (x.end - x.start) / 6e4 : null, min = Math.round(x.min > 0 && (len == null || x.min <= len + 1) ? x.min : len ?? 0), k = kind(x.type || 'その他');
      return { id: 'h' + Math.floor(x.start / 6e4).toString(36), start: +x.start, end: +x.start + min * 6e4, min, n: k.n, mets: k.mets, kcal: x.kcal > 0 && x.kcal <= 10000 ? Math.round(x.kcal) : null };
    }).filter((x, i, xs) => x.min >= 1 && x.min <= 1440 && x.start <= +now && xs.findIndex(y => y.id === x.id) === i).sort((a, b) => a.start - b.start);
  }
  return { read };
})();
