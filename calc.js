// 栄養素の並び。foods.json の数値もこの順番。
const NUT = [
  ['エネルギー', 'kcal', 0], ['たんぱく質', 'g', 1], ['脂質', 'g', 1], ['炭水化物', 'g', 1],
  ['飽和脂肪酸', 'g', 1], ['食物繊維', 'g', 1], ['食塩相当量', 'g', 1], ['カリウム', 'mg', 0],
  ['カルシウム', 'mg', 0], ['鉄', 'mg', 1], ['ビタミンA', 'µg', 0], ['ビタミンB1', 'mg', 2],
  ['ビタミンB2', 'mg', 2], ['ビタミンC', 'mg', 0]
];
const KG_KCAL = 7200; // 体脂肪1kgの目安
const CUT_MIN = 1000; // 下げるモードの下限。これより少ない食事は医師の管理が必要な水準に近い。
const zero = () => NUT.map(() => 0);
const addv = (a, b, q = 1) => a.map((x, i) => x + (Number(b?.[i]) || 0) * q);

function ageOn(birth, day) {
  const [y, m, d] = birth.split('-').map(Number), [Y, M, D] = day.split('-').map(Number);
  return Y - y - (M < m || (M === m && D < d) ? 1 : 0);
}

// 1日の目標エネルギー。基礎代謝は国立健康・栄養研究所の式（Ganpule 2007）。
function energy(p, weight, day) {
  const age = ageOn(p.birth, day), man = p.sex === 'm', h2 = (p.height / 100) ** 2;
  const bmr = (0.0481 * weight + 0.0234 * p.height - 0.0138 * age - (man ? 0.4235 : 0.9708)) * 1000 / 4.186;
  const tdee = bmr * p.pal, gap = weight - p.goal, floor18 = 18.5 * h2;
  const thin = weight <= floor18;
  let kcal = tdee, pace = 0, floored = false;
  if (p.pace > 0 && gap > 0.05 && weight > floor18) {
    kcal = tdee - p.pace * KG_KCAL / 30;
    if (kcal < bmr) { kcal = bmr; floored = true; }
    pace = (tdee - kcal) * 30 / KG_KCAL;
  } else if (p.pace > 0 && gap < -0.05) {
    kcal = tdee + p.pace * KG_KCAL / 30;
    pace = p.pace;
  }
  const usual = kcal;
  if (p.cut > 0 && !thin) { // 下げるモード。ふだんの推奨から決まった量を引く。基礎代謝は下回ってよいが、CUT_MINで止める。
    floored = usual - p.cut < CUT_MIN;
    kcal = Math.min(usual, Math.max(CUT_MIN, usual - p.cut));
    pace = gap > 0.05 ? (tdee - kcal) * 30 / KG_KCAL : 0;
  }
  const r = x => Math.round(x / 10) * 10;
  return { age, bmr: r(bmr), tdee: r(tdee), kcal: r(kcal), usual: r(usual), pace, floored, thin, gap,
    days: pace > 0 ? Math.ceil(Math.abs(gap) / pace * 30) : null,
    bmi: weight / h2, minGoal: Math.ceil(floor18 * 10) / 10, ideal: 22 * h2 };
}

// チートデイの間隔を、直近の体重の動きと食べた量から決める。
// ws: [[日数, kg], …]、eaten: 食べた量÷目標の平均（記録が少なければ null）、want: 予定している1週間の減り（kg）
function cheatEvery(ws, eaten, want) {
  const n = ws.length;
  if (n < 4 || ws[n - 1][0] - ws[0][0] < 7) return { every: 14, why: 'data', rate: null };
  const mx = ws.reduce((s, a) => s + a[0], 0) / n, my = ws.reduce((s, a) => s + a[1], 0) / n;
  const rate = -7 * ws.reduce((s, a) => s + (a[0] - mx) * (a[1] - my), 0) / ws.reduce((s, a) => s + (a[0] - mx) ** 2, 0);
  const [every, why] = rate > my * .01 ? [7, 'fast'] : rate >= want * .7 ? [14, 'good'] : eaten > 1.1 ? [21, 'over'] : rate < want * .3 && eaten != null ? [7, 'stall'] : [10, 'slow'];
  return { every, why, rate };
}

// 日本人の食事摂取基準（2025年版）。[下限, 上限]、なければ null。
function ranges(p, age, kcal) {
  const man = p.sex === 'm', b = age < 30 ? 0 : age < 50 ? 1 : age < 65 ? 2 : age < 75 ? 3 : 4;
  const t = (m, w) => (man ? m : w)[b];
  const pl = [13, 13, 14, 15, 15][b];
  const pmin = Math.max(kcal * pl / 400, t([65, 65, 65, 60, 60], [50, 50, 50, 50, 50]));
  const fe = !man && p.period && b < 3 ? [10, 10.5, 10.5][b] : t([7, 7.5, 7, 7, 6.5], [6, 6, 6, 6, 5.5]);
  return [
    [kcal * .9, kcal * 1.1], [pmin, Math.max(kcal * .2 / 4, pmin * 1.2)], [kcal * .2 / 9, kcal * .3 / 9], [kcal * .5 / 4, kcal * .65 / 4],
    [null, kcal * .07 / 9], [t([20, 22, 22, 21, 20], [18, 18, 18, 18, 17]), null], [null, man ? 7.5 : 6.5], [man ? 3000 : 2600, null],
    [t([800, 750, 750, 750, 750], [650, 650, 650, 650, 600]), null], [fe, null],
    [t([850, 900, 900, 850, 800], [650, 700, 700, 700, 650]), null], [t([1.1, 1.2, 1.1, 1, 1], [.8, .9, .8, .8, .7]), null],
    [t([1.6, 1.7, 1.6, 1.4, 1.4], [1.2, 1.2, 1.2, 1.1, 1.1]), null], [100, null]
  ];
}
const judge = (v, [lo, hi]) => lo != null && v < lo ? 'low' : hi != null && v > hi ? 'high' : 'ok';
const POINTS = [30, 10, 10, 10, 5, 5, 10, ...Array(7).fill(20 / 7)];
function score(v, rs) {
  return Math.round(rs.reduce((s, r, i) => {
    const j = judge(v[i], r);
    return s + POINTS[i] * (j === 'ok' ? 1 : j === 'low' ? v[i] / r[0] : Math.max(0, 1 - (v[i] - r[1]) / r[1] * 2));
  }, 0));
}
// 運動の消費量。安静時の分を除く。
const burn = (mets, min, kg) => Math.round((mets - 1) * kg * min / 60 * 1.05);

// 検索用に、全角半角・大小文字・カタカナをそろえる。
// 「3枚」「1袋(55g)」「1パック(5枚)」のような量の呼び方から、数えられる単位と、その1回分の数を取り出す。先頭がいちばん数えやすい単位。
function measures(u) {
  if (u === 'g') return [{ u: 'g', per: 100 }];
  const [, out, inn = ''] = String(u).normalize('NFKC').match(/^([^(]*)(?:\((.*)\))?/), num = s => { const [a, b] = s.split('/'); return b ? a / b : +a; }, list = [];
  const add = m => { if (m && num(m[1]) > 0 && !list.some(x => x.u === m[2])) list.push({ u: m[2], per: num(m[1]) }); };
  add(inn.match(/([\d.]+)\s*(枚|粒|個|本|切れ)/));
  add([...out.matchAll(/(\d+\/\d+|\d+(?:\.\d+)?)\s*([^\d/.\s]+)/g)].at(-1));
  const spoon = out.match(/^(大さじ|小さじ)([\d./]+)$/); if (spoon) list.push({ u: spoon[1], per: num(spoon[2]), pre: true });
  if (!list.length) list.unshift({ u: '食分', per: 1, bare: true });
  if (!/粉/.test(inn)) add(inn.match(/([\d.]+)\s*(g|ml)/));
  return list;
}
const norm = s => String(s).normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96)).replace(/くゎ|くぁ/g, 'くわ');
const WORDS = [['鶏卵', ' 鶏卵 '], ['鶏', ' にわとり '], ['とり肉', ' にわとり '], ['豚', ' ぶた '], ['牛', ' うし '], ['胸', 'むね'], ['玉ねぎ', 'たまねぎ'], ['人参', 'にんじん'], ['大根', 'だいこん'], ['白菜', 'はくさい'],
  ['茄子', 'なす'], ['南瓜', 'かぼちゃ'], ['胡瓜', 'きゅうり'], ['ほうれん草', 'ほうれんそう'], ['小松菜', 'こまつな'], ['玉子', '鶏卵'], ['たまご', '鶏卵'], ['醤油', 'しょうゆ'], ['味噌', 'みそ'], ['砂糖', '白糖'],
  ['ご飯', 'めし'], ['ごはん', 'めし'], ['白米', '精白米'], ['鮭', 'さけ'], ['鯖', 'さば'], ['鮪', 'まぐろ'], ['鯵', 'あじ'], ['鰤', 'ぶり'], ['海老', 'えび'], ['烏賊', 'いか'], ['蛸', 'たこ'], ['牡蠣', 'かき'],
  ['林檎', 'りんご'], ['葱', 'ねぎ'], ['生姜', 'しょうが'], ['海苔', 'のり'], ['椎茸', 'しいたけ'], ['里芋', 'さといも'], ['長芋', 'ながいも'], ['じゃが芋', 'じゃがいも'], ['茹で', 'ゆで'], ['肉', ' ']];
function searcher(q) {
  const a = norm(q).split(/\s+/).filter(Boolean);
  let e = norm(q);
  for (const [f, t] of WORDS) e = e.split(f).join(t);
  const b = e.split(/\s+/).filter(Boolean);
  return s => a.every(w => s.includes(w)) || (b.length > 0 && b.every(w => s.includes(w)));
}
