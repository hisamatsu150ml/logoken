// 健康診断の項目と判定。
// 範囲は厚生労働省「標準的な健診・保健指導プログラム」の保健指導判定値・受診勧奨判定値。
// 印(*)の項目は日本人間ドック・予防医療学会の2026年度判定区分(A の範囲と D の範囲)。
// 数値の項目: [キー, 名前, 単位, 小数, 入力できる範囲, 基準内の範囲, 受診の目安(以下, 以上)]。範囲は [男性, 女性] で分けられる。
const both = x => [x, x];
const TESTS = [
  ['からだ', [
    ['height', '身長', 'cm', 1, [120, 220]], ['weight', '体重', 'kg', 1, [25, 250]],
    ['bmi', 'BMI', '', 1, null, both([18.5, 24.9])], ['waist', '腹囲', 'cm', 1, [40, 200], [[null, 84.9], [null, 89.9]]]]],
  ['血圧', [
    ['sbp', '血圧（上）', 'mmHg', 0, [50, 280], both([null, 129]), both([null, 140])], ['dbp', '血圧（下）', 'mmHg', 0, [30, 180], both([null, 84]), both([null, 90])]]],
  ['脂質', [
    ['ldl', 'LDL（悪玉）コレステロール', 'mg/dL', 0, [10, 500], both([60, 119]), both([null, 140])], ['hdl', 'HDL（善玉）コレステロール', 'mg/dL', 0, [5, 200], both([40, null])],
    ['tg', '中性脂肪', 'mg/dL', 0, [10, 5000], both([null, 149]), both([null, 300])], ['nonhdl', 'Non-HDLコレステロール', 'mg/dL', 0, [10, 600], both([null, 149]), both([null, 170])]]],
  ['血糖', [
    ['glu', '空腹時血糖', 'mg/dL', 0, [30, 800], both([70, 99]), both([null, 126])], ['a1c', 'HbA1c', '%', 1, [3, 20], both([null, 5.5]), both([null, 6.5])]]],
  ['肝臓', [
    ['ast', 'AST（GOT）', 'U/L', 0, [1, 5000], both([null, 30]), both([null, 51])], ['alt', 'ALT（GPT）', 'U/L', 0, [1, 5000], both([null, 30]), both([null, 51])],
    ['ggt', 'γ-GTP', 'U/L', 0, [1, 5000], both([null, 50]), both([null, 101])]]],
  ['腎臓・尿酸', [
    ['cre', 'クレアチニン', 'mg/dL', 2, [.1, 20], [[null, 1], [null, .7]], [[null, 1.3], [null, 1]]], ['egfr', 'eGFR', '', 1, [1, 200], both([60, null]), both([44.9, null])],
    ['ua', '尿酸', 'mg/dL', 1, [.1, 20], both([2.1, 7]), both([null, 9])]]],
  ['血液', [
    ['hb', 'ヘモグロビン（血色素）', 'g/dL', 1, [3, 25], [[13.1, null], [12.1, null]], [[12, null], [11, null]]],
    ['wbc', '白血球', '×10³/µL', 1, [.5, 100], both([3.1, 8.4]), both([3, 10])], ['plt', '血小板', '万/µL', 1, [.5, 100], both([14.5, 32.9]), both([9.9, 40])]]],
  ['尿', [['upro', '尿たんぱく', 'urine'], ['uglu', '尿糖', 'urine'], ['uocc', '尿潜血', 'urine']]],
  ['そのほかの検査', [['xray', '胸部X線', 'find'], ['ecg', '心電図', 'find'], ['stomach', '胃の検査', 'find'], ['fobt', '便潜血', 'find'], ['eye', '眼底', 'find']]]
];
const PICKS = { urine: ['−', '±', '＋', '2＋', '3＋'], find: ['異常なし', '所見あり'] };
const ALLTESTS = TESTS.flatMap(g => g[1]);
const LEVEL = { ok: '基準内', warn: '注意', alert: '受診の目安' };

const bmiOf = x => x.height && x.weight ? Math.round(x.weight / (x.height / 100) ** 2 * 10) / 10 : null;
const testValue = (t, x) => t[0] === 'bmi' ? bmiOf(x) : x[t[0]] ?? null;
function testLevel(t, v, sex) {
  if (v == null) return null;
  const s = sex === 'm' ? 0 : 1;
  if (t[2] === 'find') return v === '異常なし' ? 'ok' : 'warn';
  if (t[2] === 'urine') { const i = PICKS.urine.indexOf(v); return i <= 0 ? 'ok' : i >= 3 && t[0] !== 'uglu' ? 'alert' : 'warn'; }
  if (!t[5]) return null;
  const [lo, hi] = t[5][s], [LO, HI] = t[6]?.[s] || [];
  if ((LO != null && v <= LO) || (HI != null && v >= HI)) return 'alert';
  return (lo != null && v < lo) || (hi != null && v > hi) ? 'warn' : 'ok';
}
function testRange(t, sex) {
  if (t[2] === 'urine') return '−';
  if (!t[5]) return '';
  const [lo, hi] = t[5][sex === 'm' ? 0 : 1], d = t[3];
  return lo != null && hi != null ? `${lo.toFixed(d)}〜${hi.toFixed(d)}` : lo != null ? `${lo.toFixed(d)}以上` : `${hi.toFixed(d)}以下`;
}
