// レシピの文章から、材料・分量・グラム数を読み取る。
// dict: ingredients.json の [名前の配列, 食品番号の配列, {単位: g}]、find: 名前から食品を探す関数。
function recipeReader(dict, find) {
  const bare = s => norm(s).replace(/[()（）\[\]「」\s]/g, '');
  const names = new Map();
  for (const [ns, codes, units] of dict) for (const n of ns) names.set(bare(n), { codes, units, head: ns[0] });
  const long = [...names.keys()].filter(k => k.length > 1).sort((a, b) => b.length - a.length);

  const NUM = '(?:\\d+(?:\\.\\d+)?と\\d+/\\d+|\\d+ \\d+/\\d+|\\d+/\\d+|\\d+(?:\\.\\d+)?|\\.\\d+|半)';
  const RANGE = `(${NUM})(?:\\s*[~〜-]\\s*(${NUM}))?`;
  const VAGUE = /(少々|少量|適量|適宜|お好みで|お好みの量|ひとつまみ|ふたつまみ|一つまみ|\d+つまみ)/;
  const RULES = [
    [new RegExp(RANGE + '\\s*(kg|キログラム|g|グラム)', 'i'), 1, 3],
    [new RegExp(RANGE + '\\s*(ml|cc|l|リットル)(?![a-z])', 'i'), 1, 3],
    [new RegExp('(大さじ|大匙|おおさじ|大(?=\\s*\\d)|小さじ|小匙|こさじ|小(?=\\s*\\d)|カップ)\\s*' + RANGE), 2, 1],
    [new RegExp(RANGE + '\\s*(カップ|cm|センチ|人前|合|斤|個|コ|こ|ケ|本|枚|玉|株|束|袋|パック|缶|丁|片|かけ|切れ|房|尾|匹|杯|膳|節|腹|皿|箱)'), 1, 3],
    [new RegExp(`(半)(分|丁|玉|個|本|株|束|袋|パック|缶)`), 1, 2]
  ];
  const num = s => {
    if (s === '半') return .5;
    const m = s.match(/^(?:(\d+(?:\.\d+)?)[と ])?(\d+)\/(\d+)$/);
    return m ? (Number(m[1]) || 0) + (Number(m[3]) ? m[2] / m[3] : 0) : Number(s);
  };

  // 分量の部分を取り出す。グラム表記があればそれを優先。
  function quantity(s) {
    for (const [re, iNum, iUnit] of RULES) {
      const m = s.match(re);
      if (!m) continue;
      let n = num(m[iNum]);
      const top = iNum === 1 && iUnit === 3 ? m[2] : iNum === 2 ? m[3] : null;
      if (top) n = (n + num(top)) / 2;
      const unit = m[iUnit], after = s.slice(m.index + m[0].length).match(/^と(半分|1\/2)/);
      if (after) n += .5;
      return { n, unit, text: m[0], at: m.index };
    }
    const v = s.match(VAGUE);
    return v ? { n: 1, unit: v[0], text: v[0], at: v.index, vague: true } : null;
  }
  function grams(q, units = {}) {
    const u = q.unit.toLowerCase(), T = units.T;
    if (q.vague) {
      if (/つまみ/.test(u)) return (units.つまみ ?? units.少々 ?? .5) * (/^ふた/.test(u) ? 2 : parseInt(u) || 1);
      return /少/.test(u) ? units.少々 ?? 0 : units.適量 ?? units.少々 ?? 0;
    }
    if (/^(kg|キロ)/.test(u)) return q.n * 1000;
    if (/^(g|グラム)/.test(u)) return q.n;
    if (/^(l|リットル)$/.test(u)) return q.n * 1000 * (units.カップ ? units.カップ / 200 : (T || 15) / 15);
    if (/^(ml|cc)$/.test(u)) return q.n * (units.カップ ? units.カップ / 200 : (T || 15) / 15);
    if (/^(大|お)/.test(u)) return q.n * (T || 15);
    if (/^(小|こさじ)/.test(u)) return q.n * (T || 15) / 3;
    if (u === 'カップ') return q.n * (units.カップ || (T ? T * 40 / 3 : 200));
    const same = { コ: '個', こ: '個', ケ: '個', センチ: 'cm', 片: 'かけ', かけ: '片', 尾: '匹', 匹: '尾', 分: '個' };
    const w = units[q.unit] ?? units[same[q.unit]] ?? (q.unit === '分' ? units.本 ?? units.玉 ?? units.株 ?? units.丁 ?? units.袋 : undefined);
    return w == null ? null : q.n * w;
  }
  function match(name) {
    const full = bare(name), cut = bare(name.replace(/\([^)]*\)/g, '')), key = /皮なし|皮無し|倍濃縮/.test(full) ? full.replace('皮無し', '皮なし') : cut || full;
    if (!key) return null;
    const hit = names.get(key) || names.get(long.find(k => key.includes(k)));
    if (names.has(key)) return { ...hit, sure: true };
    const food = find(key);
    if (hit && (!food || long.find(k => key.includes(k)).length >= key.length / 2)) return { ...hit, sure: true };
    if (food) return { codes: [food], units: {}, sure: false };
    return hit ? { ...hit, sure: false } : null;
  }

  // 1つの文章 → { serves, rows, skipped }
  return function read(text, fix = {}, own = {}) {
    let serves = null; const rows = [], skipped = [], count = {};
    for (const raw of text.split(/\n/)) {
      let line = raw.replace(/(\d)([½¼¾⅓⅔⅛])/g, '$1と$2').normalize('NFKC').replace(/⁄/g, '/').replace(/[\t ]+/g, ' ').trim();
      if (!line) continue;
      const people = line.match(/(\d+)(?:\s*[~〜-]\s*\d+)?\s*(?:人分|人前|人份)/);
      if (people && !/[g個本枚]\s*$/.test(line) && line.replace(people[0], '').replace(/[材料分量作りやすい()【】\[\]:・\s]/g, '') === '') { serves = +people[1]; continue; }
      if (/^[【\[]?(作り方|手順|つくり方)/.test(line)) break;
      line = line.replace(/^(?:[★☆●○◎◆◇■□▲△▼▽※*•·・\-]+|[A-DＡ-Ｄ]\s*(?=[^\sa-z0-9])|\([A-D]\)|\[[A-D]\])\s*/, '');
      const each = /各/.test(line);
      const parts = each ? [line] : line.split(/、|,(?!\d)/).map(s => s.trim()).filter(Boolean);
      const last = parts.length > 1 ? quantity(parts.at(-1)) : null;
      for (const part of parts) {
        let q = quantity(part);
        const base = (q ? part.slice(0, q.at) + ' ' + part.slice(q.at + q.text.length) : part).replace(/各/g, '').replace(/\(\s*(?:約|正味)?\s*\)/g, '');
        if (!q && last?.vague) q = last;
        const pieces = each ? base.split(/[・、,&+]/) : /^塩\s*・/.test(base) ? ['塩こしょう'] : [base];
        for (let name of pieces) {
          // グラム以外の分量も書いてあるときは、名前から取り除く
          if (q) for (let extra; (extra = quantity(name)) && !extra.vague;) name = name.slice(0, extra.at) + name.slice(extra.at + extra.text.length);
          name = name.replace(/[…:=]+|\.{2,}|・{2,}/g, ' ').replace(/(約|程度|くらい|ぐらい|\(\s*\)|分$)/g, '').replace(/\s+/g, ' ').trim();
          if (!name) continue;
          const id = bare(name), nth = count[id] = (count[id] || 0) + 1, key = id + '#' + nth;
          const m = fix[id] ? { ...(match(name) || {}), codes: [fix[id]], sure: true } : match(name);
          if (!q && !fix[id] && !names.has(id)) { skipped.push(name); continue; }
          if (!q && (m?.units?.適量 ?? m.units?.少々) != null) q = { n: 1, unit: '適量', text: '', vague: true };
          let g = q ? grams(q, m?.units) : null;
          const typed = own[key] != null;
          if (typed) g = own[key];
          rows.push({ key, id, name, qty: q?.text || '', codes: m?.codes || null, sure: !!m?.sure, vague: !!q?.vague, typed, g: g == null ? null : Math.round(g * 10) / 10 });
        }
      }
    }
    return { serves, rows, skipped };
  };
}
