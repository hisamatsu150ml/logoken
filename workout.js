// iPhoneのヘルスケアの運動を、「ショートカット」でコピーした文字から読み取る。
// 1件につき、開始日時、終了日時、種類、消費カロリーを1行ずつ。順番の違い、区切りの | やタブ、足りない行があっても読めるようにする。
const Workout = (() => {
  // ヘルスケアの種類の名前 → ロゴケンの運動の名前と強さ(メッツ)。強さはカロリーがないときの計算にだけ使う。
  const KINDS = [
    ['walking|ウォーキング', 'ウォーキング', 3.8], ['running|ランニング', 'ランニング', 8.3], ['hiking|ハイキング', 'ハイキング', 5.3], ['cycling|サイクリング|自転車', '自転車', 6.8],
    ['functional strength.*|機能的.*', '自重トレーニング', 3], ['(traditional )?strength.*|.*筋力トレーニング|筋トレ|ウエイト.*|ウェイト.*', '筋トレ', 3.5], ['core training|体幹.*|コア.*', '体幹トレーニング', 2.8],
    ['(high intensity interval training|hiit)|高強度インターバル.*', 'HIIT', 7], ['mixed cardio|mixed metabolic.*|.*カーディオ', '有酸素運動', 5], ['cross training|クロストレーニング', 'クロストレーニング', 5], ['elliptical|エリプティカル|楕円.*', 'クロストレーナー', 5],
    ['rowing|ローイング|ボート.*', 'ローイング', 7.3], ['stairs?|stair ?climbing|step training|階段.*|ステア.*|ステップ.*', '階段・ステップ', 6.8], ['jump rope|縄跳び|なわとび', 'なわとび', 8.3], ['yoga|ヨガ', 'ヨガ', 2.5], ['pilates|ピラティス', 'ピラティス', 2.8],
    ['flexibility|柔軟.*|ストレッチ', 'ストレッチ', 2.3], ['cooldown|preparation and recovery|クールダウン|準備.*', 'クールダウン', 2.3], ['mind and body|心と体', '心と体', 2.3], ['tai ?chi|太極拳', '太極拳', 3.3], ['(cardio |social )?dance|barre|.*ダンス', 'ダンス', 5],
    ['swimming|水泳|スイミング', '水泳', 5.8], ['water fitness|水中.*', '水中の運動', 5.5], ['surfing.*|サーフィン', 'サーフィン', 3], ['paddle sports|パドル.*', 'パドルスポーツ', 5], ['underwater diving|ダイビング', 'ダイビング', 5.8],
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

  function read(text, now = new Date()) {
    const out = []; let x = null;
    for (const raw of String(text).normalize('NFKC').split(/[\n\r\t|]+/)) {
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
