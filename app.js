{
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const at = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const shift = (s, n) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d); };
const today = () => iso(new Date());
const jp = s => { const d = at(s); return `${d.getMonth() + 1}月${d.getDate()}日(${'日月火水木金土'[d.getDay()]})`; };
const f0 = n => Math.round(n).toLocaleString('ja-JP');
const fx = (n, d) => Number(n).toLocaleString('ja-JP', { minimumFractionDigits: d, maximumFractionDigits: d });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const numIn = v => { const t = String(v ?? '').normalize('NFKC').replace(/[,\s]/g, ''), n = Number(t); return t && Number.isFinite(n) ? n : null; };

const MEALS = ['朝食', '昼食', '夕食', '間食'], SHARE = [.25, .35, .35, .15], FILL = ['#ffc94d', '#6bbdec', '#8d8be0', '#ff9db4'];
const PICS = [ // 朝日、昼の空、月、クッキー（176×140）
  '<path d="M106 40V24M64 58 52 46M148 58l12-12" stroke="#ff9d3c" stroke-width="9" stroke-linecap="round"/><circle cx="106" cy="104" r="52" fill="#ff9d3c"/><path d="M-10 122c56-24 120-20 196 4v30H-10Z" fill="#f2b233"/>',
  '<circle cx="134" cy="38" r="28" fill="#fff3b0"/><path d="M44 150a28 28 0 0 1 10-54 38 38 0 0 1 70-8 32 32 0 0 1 60 14v48Z" fill="#fff"/>',
  '<path d="M112 18a52 52 0 1 1-54 74 56 56 0 0 0 54-74Z" fill="#fff0a8"/><g fill="#fff"><circle cx="34" cy="40" r="5"/><circle cx="154" cy="12" r="5"/><circle cx="70" cy="12" r="3"/></g><path d="M-10 134c60-12 130-10 196 0v20H-10Z" fill="#6967c4"/>',
  '<circle cx="118" cy="86" r="58" fill="#d99a5b"/><circle cx="112" cy="80" r="51" fill="#e9b377"/><g fill="#6b3f26"><circle cx="96" cy="58" r="8"/><circle cx="132" cy="56" r="8"/><circle cx="106" cy="92" r="8"/><circle cx="142" cy="90" r="8"/><circle cx="78" cy="86" r="6"/></g>'
];
// 運動の種類と強さ（メッツ）。数値は「身体活動のメッツ表」（2024 Adult Compendium 日本語版など）
const SPORT_GROUPS = [
  ['歩く・走る', [['歩く（ふつう）', 3], ['歩く（速歩き）', 4.3], ['歩く（とても速く）', 5.5], ['犬の散歩', 3], ['ノルディックウォーキング（速め）', 8.5], ['階段を上る', 6.8], ['階段を下りる', 3.5], ['ハイキング', 5.3], ['登山（荷物を背負う）', 7], ['ジョギング', 7], ['ランニング（時速7km）', 7.8], ['ランニング（時速8km）', 8.3], ['ランニング（時速10km）', 9.3], ['ランニング（時速11km）', 11]]],
  ['自転車', [['自転車（ゆっくり）', 4], ['自転車（ふつう）', 6.8], ['電動アシスト自転車', 6], ['エアロバイク', 6.8], ['スピンバイク', 9]]],
  ['ジム・筋トレ', [['筋トレ', 3.5], ['筋トレ（きつめ）', 6], ['自重トレーニング', 3], ['腹筋・プランク', 2.8], ['腕立て・懸垂', 3.8], ['クロストレーナー', 5], ['ローイングマシン', 7.3], ['ステアクライマー', 9.3], ['HIIT', 7], ['なわとび（ゆっくり）', 8.3], ['なわとび（ふつう）', 11.8], ['フラフープ', 5.8], ['トランポリン', 6.3], ['ボクササイズ（サンドバッグ）', 5.8], ['キックボクシング', 7.3]]],
  ['ヨガ・体操・ダンス', [['ヨガ', 2.5], ['パワーヨガ', 4], ['ピラティス', 2.8], ['ストレッチ', 2.3], ['ラジオ体操', 4], ['太極拳', 3.3], ['エアロビクス', 7.3], ['エアロビクス（軽め）', 4.8], ['ズンバ', 6.5], ['フラダンス', 4.5], ['社交ダンス（ゆっくり）', 3], ['バレエ・ジャズダンス', 5], ['体を動かすゲーム', 4]]],
  ['水泳・水の運動', [['水泳（ゆっくりクロール）', 5.8], ['水泳（クロール）', 8], ['水泳（平泳ぎ）', 5.3], ['水泳（背泳ぎ）', 4.8], ['水中ウォーキング', 4.8], ['アクアビクス', 5.5], ['サーフィン', 3], ['SUP', 6.5], ['カヤック', 5], ['シュノーケリング', 5], ['スキューバダイビング', 5.8]]],
  ['球技・スポーツ', [['テニス', 6.8], ['バドミントン', 5.5], ['卓球', 4], ['バレーボール', 4], ['バスケットボール', 7.5], ['サッカー', 7], ['フットサル', 7.8], ['野球・ソフトボール', 5], ['キャッチボール', 2.5], ['ゴルフ（歩いて回る）', 4.3], ['ゴルフ（カート）', 3.5], ['ゴルフの練習場', 3.5], ['ボウリング', 3.8], ['ボルダリング', 5.8], ['剣道', 6.5], ['柔道・空手', 10.3], ['乗馬', 5.5], ['スケートボード', 5], ['ローラースケート', 7], ['アイススケート', 7], ['スキー・スノーボード', 6.3]]],
  ['家事・ふだんの動き', [['掃除', 3.3], ['掃除機をかける', 3], ['庭の手入れ', 3.8], ['草むしり', 4.5], ['雪かき', 5.3], ['子どもと遊ぶ', 3.5], ['ペットと遊ぶ', 2.8]]]
];
const SPORTS = SPORT_GROUPS.flatMap(g => g[1]);
const PALS = [[1.5, '低い（座っている時間がほとんど）'], [1.75, 'ふつう（通勤・家事・軽い運動あり）'], [2, '高い（立ち仕事や運動の習慣あり）']];
const CUTS = [[0, '使わない'], ...[100, 200, 300, 400, 500, 600, 700, 800].map(k => [k, `−${k}kcal`])];
const PACES = [[0, '今の体重を保つ'], [.5, '月0.5kg（ゆっくり）'], [1, '月1kg（標準）'], [1.5, '月1.5kg'], [2, '月2kg（きつめ）']];

let store, foods = [], menus = [], brands = [], profile = null, ready = { me: false, days: false };
const days = new Map(), weights = {}, mine = new Map(), watched = new Set();
let date = today(), draft = {}, oldest = shift(today(), -120), range = 90, body = 'w', span = 7, pending = false;
let recipe = null, readRecipe; // recipe: 入力中のレシピ
const checks = new Map(); let check = null; // checks: 健診の結果(受けた日ごと)。check: 入力中 { id: 編集する日 | null }
let build = null; // build: 作成・編集中のマイセット
let sheet = { tab: 'find', meal: 0, cat: '', q: '', max: 40, scope: '', shop: '' };

// ---------- 計算 ----------
const itemsOf = d => Object.entries(days.get(d)?.items || {}).filter(e => e[1]?.v).map(([id, x]) => ({ id, ...x })).sort((a, b) => a.t - b.t);
const sportsOf = d => Object.entries(days.get(d)?.ex || {}).filter(e => e[1]?.k != null).map(([id, x]) => ({ id, ...x })).sort((a, b) => a.t - b.t);
const total = xs => xs.reduce((s, x) => addv(s, x.v, x.q), zero());
function weightList() {
  return Object.values(weights).flatMap(y => Object.entries(y || {})).filter(e => e[1]?.w).map(([d, x]) => ({ d, ...x })).sort((a, b) => a.d < b.d ? -1 : 1);
}
function weightOn(d) {
  let w = null;
  for (const x of weightList()) { if (x.d > d) break; w = x.w; }
  return w ?? weightList()[0]?.w ?? profile.start;
}
// チートデイの予定。食事を記録した過去の日は、そのとき決まっていたほう（ch）を変えない。
const dayNo = d => Math.round(at(d) / 864e5);
let cheatMemo = null;
function cheatPlan(p) {
  const now = today(), first = [shift(p.cheat, 14), shift(p.cheatOn, 1)].sort()[1], ws = weightList(), hits = new Set();
  let last = '';
  const look = d => { // d の前日までの2週間から間隔を決める。チートデイの後3日間は水分で増えるので、体重を見ない。
    if (d < first) return { every: 14, why: 'first', rate: null };
    const from = shift(d, -14), w = ws.filter(x => x.d >= from && x.d < d && !(last && x.d > last && x.d <= shift(last, 3))).map(x => [dayNo(x.d), x.w]), ate = [];
    for (let x = from; x < d; x = shift(x, 1)) { const v = total(itemsOf(x))[0], tg = days.get(x)?.tg; if (v && tg) ate.push(v / (tg + sportsOf(x).reduce((s, a) => s + a.k, 0))); }
    const e = energy(p, weightOn(d), d);
    return cheatEvery(w, ate.length >= 5 ? ate.reduce((s, x) => s + x, 0) / ate.length : null, (e.tdee - e.kcal) * 7 / KG_KCAL);
  };
  const fixed = d => p.cheatNext >= d && !(last >= p.cheatNext) ? p.cheatNext : null; // 本人が選んだ日を優先する
  for (let d = p.cheatOn; d <= now; d = shift(d, 1)) {
    const rec = days.get(d);
    const hit = d < now && rec?.tg ? rec.ch : fixed(d) ? d === fixed(d) : last ? d >= shift(last, 7) && d >= shift(last, look(d).every) : d >= first;
    if (hit) { hits.add(d); last = d; }
  }
  const next = shift(now, 1), r = look(next), auto = fixed(next) || (last ? shift(last, r.every) : first);
  return { hits, ...r, next: auto > next ? auto : next, fixed: !!fixed(next) };
}
const cheats = () => cheatMemo?.day === today() ? cheatMemo : cheatMemo = { day: today(), ...(profile.cheat ? cheatPlan(profile) : { hits: new Set() }) };
const cheatOk = e => !e.thin && e.gap > 0.05 && e.tdee - e.kcal >= 100; // 減量中だけ使う
function plan(d = today()) {
  const e = energy(profile, weightOn(d), d);
  return profile.cheat && cheats().hits.has(d) && cheatOk(e) ? { ...e, kcal: e.tdee, cheat: true } : e;
}
function dayInfo(d) {
  const items = itemsOf(d), ex = sportsOf(d), v = total(items), e = plan(d);
  const base = (d !== today() && days.get(d)?.tg) || e.kcal, burned = ex.reduce((s, x) => s + x.k, 0), kcal = base + burned;
  const rs = ranges(profile, e.age, kcal);
  return { d, e, cheat: !!(d !== today() && days.get(d)?.tg ? days.get(d).ch : e.cheat), items, ex, v, base, burned, kcal, rs, score: items.length ? score(v, rs) : null };
}

// ---------- 保存 ----------
let toastTimer; const toastBox = $('#toast');
const toastHost = () => small.open ? small : dlg.open ? dlg : document.body; // いちばん手前の画面に出す
function toast(msg, undo) {
  const t = toastBox;
  toastHost().append(t);
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button">元に戻す</button>' : ''}`;
  t.hidden = false;
  if (undo) $('button', t).onclick = () => { t.hidden = true; undo(); };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, undo ? 7000 : 3500);
}
async function save(job, msg, undo) {
  try { await job(); if (msg) toast(msg, undo); return true; }
  catch (e) { console.error(e); toast(e?.code === 'quota_exceeded' ? '保存容量がいっぱいです' : '保存できませんでした。通信を確認してもう一度お試しください'); return false; }
}
const patchDay = (d, data) => store.patch('days', d, { d, ...(days.get(d)?.tg && d !== today() ? {} : goalOf(d)), ...data });
const goalOf = d => { cheatMemo = null; const e = plan(d); return { tg: e.kcal, ch: e.cheat ? 1 : 0 }; };
const saveWeight = (d, x) => store.patch('weights', d.slice(0, 4), { days: { [d]: x } });
function addItems(list, meal, d, msg) {
  const ids = {}, t = Date.now();
  list.forEach((x, i) => { ids[uid() + i] = { m: meal, n: x.n, u: x.u, q: x.q, v: x.v, k: x.k || 'h:' + x.n, t: t + i, ...(x.s ? { s: x.s } : {}) }; });
  const gone = Object.fromEntries(Object.keys(ids).map(k => [k, null]));
  return save(() => patchDay(d, { items: ids }), msg, () => save(() => patchDay(d, { items: gone })));
}

// ---------- 画面の描画 ----------
const view = $('#view');
function render() {
  cheatMemo = null;
  const a = document.activeElement;
  if (view.contains(a) && a.matches('input,select,textarea')) { pending = true; return; }
  pending = false;
  if (!ready.me || !menus.length) return;
  let tab = location.hash.slice(1);
  if (!['day', 'sets', 'weight', 'health', 'report', 'goal'].includes(tab)) tab = 'day';
  if (!profile) tab = 'goal';
  document.querySelectorAll('#nav a').forEach(x => x.getAttribute('href') === '#' + (tab === 'health' ? 'weight' : tab) ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
  $('#nav').hidden = !profile; document.body.dataset.tab = tab;
  view.innerHTML = { day: dayView, sets: setsView, weight: weightView, health: healthView, report: reportView, goal: goalView }[tab]();
  view.querySelectorAll('[id]').forEach(e => { if (e.id in draft && e.matches('input,select')) e.type === 'checkbox' ? e.checked = draft[e.id] : e.value = draft[e.id]; });
  if (tab === 'weight') drawWeight();
  if (tab === 'report') drawCharts();
  if (tab === 'goal') preview();
  if (tab === 'sets') drawRecipe();
}
const word = { ok: '適正', low: '不足', high: 'とりすぎ' };
function goalText([lo, hi], i) {
  const [, u, d] = NUT[i];
  return lo != null && hi != null ? `${fx(lo, d)}〜${fx(hi, d)}${u}` : lo != null ? `${fx(lo, d)}${u}以上` : `${fx(hi, d)}${u}${i === 6 ? '未満' : '以下'}`;
}
function nutRows(v, rs) {
  return NUT.map(([n, u, d], i) => {
    const [lo, hi] = rs[i], j = judge(v[i], rs[i]), max = (hi ?? lo) * 1.45, p = x => Math.min(100, x / max * 100);
    return `<div class="nut"><b>${n}</b><div class="bar ${j}"><u style="left:${p(lo ?? 0)}%;right:${100 - (hi == null ? 100 : p(hi))}%"></u><s style="width:${p(v[i])}%"></s></div><span class="st ${j}">${word[j]}</span><small>${fx(v[i], d)}${u}<span class="sub"> ／ 目安 ${goalText(rs[i], i)}</span></small></div>`;
  }).join('');
}
function advice(x) {
  const { v, rs, items, kcal } = x, out = [], left = kcal - v[0], past = x.d < today();
  const top = i => items.map(a => [a.n, (a.v[i] || 0) * a.q]).sort((a, b) => b[1] - a[1])[0];
  if (v[0] > rs[0][1]) { const t = top(0); out.push([`エネルギーが${f0(v[0] - kcal)}kcal多めです`, `いちばん多いのは「${t[0]}」の${f0(t[1])}kcalです。`]); }
  for (const i of [6, 2, 4]) if (out.length < 2 && judge(v[i], rs[i]) === 'high') {
    const t = top(i); out.push([`${NUT[i][0]}が${fx(v[i] - rs[i][1], 1)}${NUT[i][1]}多めです`, `いちばん多いのは「${t[0]}」の${fx(t[1], 1)}${NUT[i][1]}です。`]);
  }
  const short = [1, 5, 7, 8, 9, 10, 11, 12, 13].map(i => [i, v[i] / rs[i][0]]).filter(a => a[1] < 1).sort((a, b) => a[1] - b[1]).slice(0, 2);
  const cap = Math.max(120, Math.min(left, 300));
  for (const [i] of short) {
    const picks = menus.filter(m => ['主菜（肉）', '主菜（魚）', '卵・大豆', '副菜・野菜', '果物', '乳製品', '汁物'].includes(m.cat) && m.v[0] <= cap && m.v[6] <= 1.5)
      .sort((a, b) => b.v[i] - a.v[i]).slice(0, 3);
    const u = NUT[i];
    out.push([`${u[0]}があと${fx(rs[i][0] - v[i], u[2])}${u[1]}`, `${picks.map(m => `${m.n}（${fx(m.v[i], u[2])}${u[1]}）`).join('、')}${past ? 'などで補えます。' : 'を足すと近づきます。'}`]);
  }
  if (!out.length) out.push(['目安の範囲に収まっています', 'この調子で続けましょう。']);
  return out.map(([a, b]) => `<li><b>${esc(a)}</b>${esc(b)}</li>`).join('');
}

function dayView() {
  const x = dayInfo(date), now = date === today(), left = x.kcal - x.v[0], j = judge(x.v[0], x.rs[0]), n = x.items.length;
  const head = !n ? ['今日の目標', x.kcal] : now ? (left >= 0 ? ['今日あと食べられる量', left] : ['今日の目標を超えた量', -left])
    : [{ ok: 'この日のエネルギーは適正でした', low: 'この日は不足ぎみでした', high: 'この日は食べすぎでした' }[j], x.v[0]];
  if (!n && !now) head[0] = 'この日の目標';
  const w = Object.values(weights).find(y => y?.[date])?.[date];
  const cheat = x.cheat ? `<p class="cheat"><b>チートデイ</b>体重を保つ量まで食べられる日です。</p>` : now && profile.cheat && cheatOk(x.e) ? `<p class="cheat soon">次のチートデイは${jp(cheats().next)}</p>` : '';
  const meals = MEALS.map((m, i) => {
    const xs = x.items.filter(a => a.m === i), k = total(xs)[0];
    return `<div class="meal c${i}"><div class="row"><h3>${m} <span class="num">${f0(k)}</span><small> kcal</small></h3>
      ${xs.length ? `<button type="button" class="link" data-do="set" data-i="${i}">セットに登録</button>` : `<button type="button" class="link" data-do="copy" data-i="${i}">前回と同じ</button>`}
      <button type="button" class="link" data-do="open" data-i="${i}">追加</button></div>
      <ul class="items bars">${xs.map(a => `<li><button type="button" class="it" data-do="edit" data-id="${a.id}"><b>${esc(a.n)}</b><span class="num">${f0(a.v[0] * a.q)}<small> kcal</small></span><small>${amount(a)}</small></button><button type="button" class="x" data-do="del" data-id="${a.id}" aria-label="${esc(a.n)}を削除">×</button></li>`).join('')}</ul></div>`;
  }).join('');
  return `<section class="band">
    <div class="date"><button type="button" data-do="move" data-i="-1" aria-label="前の日">‹</button><label class="pick">${jp(date)}<input type="date" id="jump" aria-label="日付を選ぶ" value="${date}" max="${today()}"></label><button type="button" data-do="move" data-i="1" aria-label="次の日" ${now ? 'disabled hidden' : ''}>›</button>${now ? '' : '<button type="button" class="today" data-do="today">今日へ</button>'}</div>
    <div class="top"><div class="lead"><h1>${head[0]}</h1><div class="bigs"><p class="big num">${f0(head[1])}<i>kcal</i></p><p class="pt num" aria-label="${now ? '今日の点数' : 'この日の点数'}${n ? x.score + '点' : 'はまだありません'}">${n ? x.score : '−'}<small>点</small></p></div>
      <div class="meter" role="img" aria-label="目標の${f0(x.v[0] / x.kcal * 100)}%">${MEALS.map((m, i) => `<b style="width:${total(x.items.filter(a => a.m === i))[0] / Math.max(x.kcal, x.v[0]) * 100}%;background:${FILL[i]}"></b>`).join('')}</div>
      <p class="facts"><span>食べた量 ${f0(x.v[0])}kcal</span><span>目標 ${f0(x.kcal)}kcal${now && profile.cut && x.e.kcal < x.e.usual ? `（−${f0(x.e.usual - x.e.kcal)}モード）` : ''}${x.burned ? `（運動 +${f0(x.burned)}）` : ''}</span></p>${cheat}</div>
    <div class="bento">${MEALS.map((m, i) => {
      const xs = x.items.filter(a => a.m === i), k = total(xs)[0];
      return `<button type="button" class="m${i}" data-do="open" data-i="${i}" aria-label="${m}に追加${xs.length ? `。いま${f0(k)}kcal` : ''}"><svg viewBox="0 0 176 140" aria-hidden="true">${PICS[i]}</svg><span>${m}</span><strong>${xs.length ? `${f0(k)}<i>kcal</i>` : 'まだ'}</strong><u class="plus"></u></button>`;
    }).join('')}</div></div></section>
  <div class="wrap cols"><div>
    <section class="sect"><h2>食べたもの</h2>${meals}</section>
    <section class="sect"><div class="row"><h2>運動</h2><button type="button" class="link" data-do="hk">ヘルスケアから取り込む</button><button type="button" class="link" data-do="sport">追加</button></div>
      <ul class="items bars cx">${x.ex.map(a => `<li><span class="it"><b>${esc(a.n)}</b><span class="num">${f0(a.k)}<small> kcal</small></span><small>${a.min}分</small></span><button type="button" class="x" data-do="delx" data-id="${a.id}" aria-label="${esc(a.n)}を削除">×</button></li>`).join('') || '<li class="empty">運動を記録すると、消費分だけ目標が増えます。</li>'}</ul></section>
    <section class="sect"><h2>体重</h2><form class="grid" data-form="weight" style="margin-top:10px">${weightFields(w)}</form></section>
  </div>
  <section class="sect"><div class="row"><h2>${now ? '今日の栄養バランス' : '1日の判定'}</h2>${n ? `<span class="score num">${x.score}<i>点</i></span>` : ''}</div>
    ${n ? `<p class="sub">${now ? 'ここまでに食べた分での判定です。' : ''}緑の帯が適正の範囲です。${x.items.some(a => a.k?.startsWith('b:')) ? '店や市販の商品は、公表されていない栄養素を0として数えるので、実際より少なめに出ます。' : ''}</p><ul class="adv">${advice(x)}</ul>` : '<p class="empty">食事を追加すると、適正かどうかを判定します。</p>'}
    ${nutRows(x.v, x.rs)}</section></div>`;
}
const num2 = n => +n.toFixed(2);
const amount = a => {
  if (a.u === 'g') return `${f0(a.q * 100)}g`;
  if (a.q === 1) return esc(a.u);
  const ms = measures(a.u), half = m => Math.abs(a.q * m.per * 2 - Math.round(a.q * m.per * 2)) < .02, w = ms.find(m => /^(g|ml)$/.test(m.u));
  const m = !half(ms[0]) && w || ms[0], n = m === w ? Math.round(a.q * m.per) : num2(a.q * m.per);
  return m.bare ? `${esc(a.u)} × ${n}` : esc(m.pre ? m.u + n : n + m.u);
};
const weightFields = w => `<label>体重（kg）<input id="w-kg" inputmode="decimal" autocomplete="off" placeholder="${fx(weightOn(date), 1)}" value="${w?.w ?? ''}" required></label>
  <label>体脂肪率（%・任意）<input id="w-fat" inputmode="decimal" autocomplete="off" value="${w?.f ?? ''}"></label><button class="pri full">${jp(date)}の体重を保存</button>`;

// ---------- レシピ ----------
const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
// 食品の全データは大きいので、検索やレシピを初めて開いたときに読む。
let foodsJob = null;
function needFoods() {
  return foodsJob ||= Promise.all([get('foods.json'), get('ingredients.json'), get('goods.json').catch(e => { console.error(e); return []; })]).then(([f, ing, wide]) => {
    const by = brands.byKey, more = wide.flatMap(brandItems); for (const x of more) by.set(x.k, x); brands = brands.concat(more); brands.byKey = by;
    const list = f.map(([c, n, g, ...v]) => ({ n, g, u: 'g', q: 1, v, k: 'f:' + c, s: norm(n) }));
    list.byCode = new Map(f.map(r => [r[0], r.slice(3)])); list.names = new Map(f.map(r => [r[0], r[1]])); foods = list;
    readRecipe = recipeReader(ing, k => { const x = findFoods(k)[0]; return x && codeOf(x); }, goodsBy, guessSnack);
    if (dlg.open && sheet.tab === 'find' && $('#a-list')) drawHits();
    drawRecipe(); if (document.activeElement?.id === 'r-text') drawPick();
  }).catch(e => { console.error(e); foodsJob = null; toast('食品データを読み込めませんでした。通信を確認して、開き直してください'); });
}
function findFoods(q) {
  const ok = searcher(q), k = norm(q.trim());
  const rare = x => (/親・|和牛|交雑|中型種|二次品目|脂身 |赤肉|冷凍|素揚げ|天ぷら|夏採り|冬採り|（凝固剤/.test(x.n) ? 2 : 0) + (/ 生$/.test(x.n) ? 0 : 1);
  const rank = x => x.s.split(' ').includes(k) ? -1 : x.s.startsWith(k) ? 0 : x.s.includes(k) ? 1 : 2;
  const xs = foods.filter(x => ok(x.s)), meat = /肉/.test(q) ? xs.filter(x => x.g === 11) : [];
  return (meat.length ? meat : xs).sort((a, b) => rank(a) - rank(b) || rare(a) - rare(b) || a.n.length - b.n.length);
}
const goodsBy = k => { if (k.startsWith('c:')) { const x = mine.get(k.slice(2)); return x && { n: x.n, u: x.u, v: x.v, k, q: 1 }; } return brands.byKey?.get(k) || menus.byKey?.get(k); };
// レシピに入れられるもの。編集中のレシピ自身と、数値だけで入れた記録は除く。
const usable = x => x.k && (x.k.startsWith('f:') || (x.k !== 'c:' + recipe?.id && goodsBy(x.k)));
const packed = s => norm(s).replace(/[\s・＆&'!()]/g, '');
// レシピに書いた名前が市販のお菓子ならそのキー。食品成分表にある名前は食品のほうを使う。
function guessSnack(name) {
  const k = packed(name); if (k.length < 2) return null;
  if (foods.some(x => x.s.startsWith(k) || x.s.split(' ').includes(k))) return null;
  return brands.find(x => /お菓子|完全栄養食|調味料|冷凍食品/.test(x.cat) && packed(x.name).startsWith(k))?.k || null;
}
// レシピの材料の候補。食品・メニュー・店や市販の商品をまとめて探す。
function candidates(q, max) {
  const k = norm(q.trim()), ok = searcher(q); if (!k) return [];
  const rank = x => { const s = norm(x.name || x.n); return s.startsWith(k) ? 0 : s.includes(k) ? 1 : 2; };
  const some = [findFoods(q), myList().filter(x => ok(norm(x.n)) && usable(x)), menus.filter(x => ok(x.s)), brands.filter(x => ok(x.s))].flatMap((xs, src) => xs.map((x, i) => ({ x, r: rank(x), src, i })));
  return some.sort((a, b) => a.r - b.r || a.src - b.src || a.i - b.i).slice(0, max).map(a => a.x);
}
const candidateRow = (x, act) => `<li><button type="button" class="it" data-do="${act}" data-i="${esc(x.k)}"><b>${esc(x.name || x.n)}</b><span class="num">${f0(x.v[0])}<small> kcal</small></span><small>${x.shop ? esc(x.shop) + '　' : ''}${x.u === 'g' ? '100gあたり' : esc(x.u)}</small></button></li>`;
const codeOf = x => +x.k.slice(2);
const foodVec = codes => codes.reduce((s, c) => addv(s, foods.byCode.get(c), 1 / codes.length), zero());
function cook() {
  const out = readRecipe(recipe.text, recipe.fix, recipe.grams), serves = recipe.serves || out.serves || 1;
  let all = zero(), open = 0;
  for (const x of out.rows) { x.v = x.prod ? goodsBy(x.prod).v : x.codes ? foodVec(x.codes) : null; x.f = x.g == null ? 0 : x.g / (x.prod ? x.per : 100); if (x.v && x.g != null) all = addv(all, x.v, x.f); else open++; }
  return { ...out, serves, all, one: addv(zero(), all, 1 / serves), open, done: out.rows.length - open };
}
function recipeView() {
  return `<section class="band" id="r-sum"></section>
  <div class="wrap cols"><section class="sect"><h2>レシピ</h2><form class="grid" data-form="recipe" style="margin-top:12px">
      <label class="full">料理の名前<input id="r-n" autocomplete="off" maxlength="60" placeholder="例：うちの肉じゃが" value="${esc(recipe.n)}"></label>
      <button type="button" class="sec full" data-do="recipeadd" style="min-height:48px">食品をさがして入れる</button>
      <div class="full" style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" class="sec" data-do="recipeweb" style="flex:1 1 140px;min-height:48px">クックパッドでさがす</button><button type="button" class="sec" data-do="recipepaste" style="flex:1 1 140px;min-height:48px">コピーした材料を貼る</button></div>
      <label class="full">材料と分量（1行に1つ。名前を入れると候補が出ます）<textarea id="r-text" rows="${Math.max(4, recipe.text.split('\n').length + 1)}" placeholder="豚こま 200g&#10;じゃがいも 3個&#10;玉ねぎ 1/2個&#10;しょうゆ 大さじ2&#10;砂糖 大さじ1&#10;サラダ油 小さじ1">${esc(recipe.text)}</textarea></label>
      <ul class="items foods full" id="r-pick" aria-label="食品の候補" hidden></ul>
      <label class="full">何人分<input id="r-serves" inputmode="decimal" autocomplete="off" value="${recipe.serves || ''}" placeholder="1"></label>
      <button type="button" class="sec" data-do="recipecancel" style="min-height:48px">やめる</button><button class="pri">${recipe.id ? '変更を保存' : build ? 'セットに入れる' : 'この料理を登録'}</button></form></section>
    <section class="sect"><h2>計算の内訳</h2><p class="sub">量は直せます。食品が違うときは「変更」から選び直せます。</p><div id="r-rows"></div></section></div>`;
}
function drawRecipe(rows = true) {
  if (!recipe || !$('#r-sum')) return;
  if (!foods.length) { needFoods(); $('#r-sum').innerHTML = `<h1>${recipe.id ? 'レシピを編集' : 'レシピから作る'}</h1><p>食品データを読み込んでいます</p>`; return; }
  const c = cook();
  $('#r-serves').placeholder = c.serves;
  $('#r-sum').innerHTML = `<h1>${recipe.id ? 'レシピを編集' : 'レシピから作る'}</h1><p class="big num" style="font-size:clamp(48px,13vw,76px);line-height:1.05">${f0(c.one[0])}<i>kcal／1人分</i></p>
    <p class="facts">${[1, 2, 3, 6].map(i => `<span>${NUT[i][0]} ${fx(c.one[i], 1)}g</span>`).join('')}<span>全量（${+c.serves.toFixed(2)}人分）${f0(c.all[0])}kcal</span></p>${c.open ? `<p style="font-weight:700;margin-top:6px">まだ計算に入っていない材料が${c.open}つあります。</p>` : ''}`;
  if (!rows) { for (const x of c.rows) { const e = document.querySelector(`[data-k="${CSS.escape(x.key)}"]`); if (e) e.textContent = x.v && x.g != null ? f0(x.v[0] * x.f) + 'kcal' : '—'; } return; }
  $('#r-rows').innerHTML = `<ul class="items">${c.rows.map((x, i) => `<li class="ing"><div><b>${esc(x.name)} <small>${esc(x.qty)}</small></b><small>${x.prod ? esc(`${goodsBy(x.prod).n}（${x.per}${x.unit}で${f0(x.v[0])}kcal）`) : x.codes ? esc(x.codes.map(k => k ? foods.names.get(k) : '水（0kcal）').join('＋')) : '<span class="err">食品が見つかりません</span>'}</small>${!x.v ? '' : x.g == null ? `<small class="err">${x.prod ? '数' : 'グラム数'}を入力してください</small>` : (x.sure ? '' : '<small class="low">近い食品で計算しています</small>') + (x.auto ? `<small class="low">量がないので${x.g}${x.unit}で計算しています</small>` : '')}</div>
      <button type="button" class="link" data-do="swap" data-id="${esc(x.id)}" data-n="${esc(x.name)}">${x.v ? '変更' : '選ぶ'}</button>
      <label><input id="rg-${i}" data-g="${esc(x.key)}" inputmode="decimal" autocomplete="off" aria-label="${esc(x.name)}の${x.prod ? `量（${x.unit}）` : 'グラム数'}" value="${x.g ?? ''}">${esc(x.unit || 'g')}</label><span class="num" data-k="${esc(x.key)}">${x.v && x.g != null ? f0(x.v[0] * x.f) + 'kcal' : '—'}</span></li>`).join('') || '<li class="empty">材料を入力すると、ここに1つずつ表示します。</li>'}</ul>
    ${c.skipped.length ? `<p class="sub" style="margin-top:8px">分量がないので計算していない行：${esc(c.skipped.join('、'))}</p>` : ''}
    ${c.rows.length ? '<p class="sub" style="margin-top:8px">個数やさじは標準的な重さで換算した目安です。捨てるゆで汁や、残した煮汁の分は引いていません。</p>' : ''}`;
}
const newRecipe = (n = '') => ({ id: null, n, text: '', serves: null, fix: {}, grams: {} });
let swapping = null;
function drawSwap() { const xs = candidates($('#sw-q').value, 40); $('#sw-list').innerHTML = xs.map(x => candidateRow(x, 'swapto')).join('') || '<li class="empty">見つかりません。別の言い方で探してください。</li>'; }
// 材料の欄で入力中の行に合う食品を、分量を書く前から下に出す。
let typing = null;
function drawPick() {
  const t = $('#r-text'), ul = $('#r-pick'); if (!t || !ul || !foods.length) return;
  t.rows = Math.max(4, t.value.split('\n').length + 1);
  const at = t.value.lastIndexOf('\n', t.selectionStart - 1) + 1, end = (t.value + '\n').indexOf('\n', at), line = t.value.slice(at, end), { name, qty, known } = readRecipe.split(line);
const xs = !name || (known && qty) || readRecipe.chosen(line.normalize('NFKC').trim(), recipe.fix) ? [] : candidates(name, 8);
  typing = { at, end, name, qty }; ul.hidden = !xs.length;
  if (dlg.open || small.open) return;
  sheet = { forRecipe: true, inline: true, tab: 'find', q: name, meal: 0 }; hits = xs.map(x => { const p = qty && x.u !== 'g' && readRecipe.pieces(x.u, qty); return p && p.n ? { ...x, q: p.n / p.per } : x; });
  ul.innerHTML = hits.map((x, i) => hitRow(x, i, false, '材料')).join('');
}
// ほかのサイトで写した材料を入れる。前後の余分な文章は取り除く。
function pasteRecipe(s, last) {
  const t = $('#r-text'); if (!t) return;
  if (last) t.setSelectionRange(t.value.length, t.value.length);
  const text = readRecipe ? readRecipe.clean(s) : s, head = t.value.slice(0, t.selectionStart), tail = t.value.slice(t.selectionEnd);
  recipe.text = head + (head && !head.endsWith('\n') ? '\n' : '') + text + (tail && !tail.startsWith('\n') ? '\n' : '') + tail;
  t.value = recipe.text; t.rows = Math.max(4, recipe.text.split('\n').length + 1); $('#r-pick').hidden = true;
  drawRecipe();
}
// 選んだ食品を、材料の欄に「名前 分量」の1行として入れる。入力中の行から選んだときは、その行と入れ替える。
function addToRecipe(x, q, m = measures(x.u)[0]) {
  let name = x.name || x.n, id = readRecipe.bare(name);
  const food = x.k.startsWith('f:'), val = food ? +x.k.slice(2) : x.k;
  if (recipe.fix[id] && recipe.fix[id] !== val) id = readRecipe.bare(name = x.n);
  recipe.fix[id] = val;
  const n = num2(q * m.per), line = `${name} ${m.pre ? m.u + n : n + m.u}`, text = recipe.text, at = sheet.inline ? typing.at : text.length, end = sheet.inline ? typing.end : text.length;
  const nth = text.slice(0, at).split('\n').filter(l => readRecipe.chosen(l.normalize('NFKC').trim(), { [id]: val })).length + 1; delete recipe.grams[`${id}#${nth}`];
  const head = text.slice(0, at), tail = text.slice(end);
  recipe.text = head + (head && !head.endsWith('\n') ? '\n' : '') + line + (tail || '\n');
  toast(`${x.name || x.n}（${amount({ ...x, q })}）を材料に入れました`);
  const t = $('#r-text'); if (t) { t.value = recipe.text; t.rows = Math.max(4, recipe.text.split('\n').length + 1); $('#r-pick').hidden = true; }
  drawRecipe();
}

function setsView() {
  if (recipe) return recipeView();
  if (build) return buildView();
  const sets = myList(), often = history(-1).filter(x => !x.k?.startsWith('c:')).slice(0, 12);
  return `<section class="band"><h1>マイセット</h1><p style="font-weight:500">「追加」を押して食事を選ぶと、${date === today() ? '今日' : jp(date)}の記録に入ります。</p></section>
  <div class="wrap cols"><section class="sect"><div class="row"><h2>登録したセット</h2></div><div class="row two"><button type="button" class="pri" data-do="newset">セットを作る</button><button type="button" class="pri" data-do="newrecipe">レシピから作る</button></div>
    <ul class="items bars">${sets.map(x => `<li class="set"><div><b>${esc(x.n)}</b><small>${x.items ? esc(x.items.map(a => a.n).join('、')) : esc(x.u) + (x.recipe ? '・自分のレシピ' : '')}</small><span class="num">${f0(x.v[0])}<small> kcal</small></span>
      <button type="button" class="link" data-do="${x.recipe ? 'editrecipe' : x.items ? 'editset' : 'myedit'}" data-id="${x.id}">編集</button><button type="button" class="link" data-do="mydel" data-id="${x.id}">削除</button></div>
      <button type="button" class="pri" data-do="addset" data-id="${x.id}" aria-label="${esc(x.n)}を追加">追加</button></li>`).join('') || '<li class="empty">よく食べる組み合わせは「セットを作る」から登録できます。検索にない自分の料理は「レシピから作る」で計算できます。食事のページの「セットに登録」なら、食べた記録からそのまま作れます。</li>'}</ul></section>
  <section class="sect"><h2>よく食べるもの</h2><p class="sub">記録が多い順です。前回と同じ量で追加します。</p>
    <ul class="items bars">${often.map(x => `<li class="set"><div><b>${esc(x.n)}</b><small>${amount(x)}</small><span class="num">${f0(x.v[0] * x.q)}<small> kcal</small></span></div><button type="button" class="sec" data-do="again" data-id="${esc(x.k || x.n)}" aria-label="${esc(x.n)}を追加">追加</button></li>`).join('') || '<li class="empty">食事を記録すると、ここに自動で並びます。</li>'}</ul></section></div>`;
}
function buildView() {
  const v = total(build.items);
  return `<section class="band"><h1>${build.id ? 'セットを編集' : '新しいセット'}</h1><p class="big num" style="font-size:clamp(48px,13vw,76px);line-height:1.05">${f0(v[0])}<i>kcal</i></p>
    <p class="facts">${[1, 2, 3, 6].map(i => `<span>${NUT[i][0]} ${fx(v[i], 1)}g</span>`).join('')}</p></section>
  <div class="wrap" style="max-width:720px;margin-inline:auto;padding-inline:16px"><form data-form="build"><label>セットの名前<input id="b-n" autocomplete="off" maxlength="60" placeholder="例：いつもの朝食" value="${esc(build.n)}"></label>
    <div class="row" style="margin-top:22px"><h2>中身</h2></div><div class="row two"><button type="button" class="sec" data-do="buildadd">検索して選ぶ</button><button type="button" class="sec" data-do="newrecipe">レシピから作る</button></div>
    <ul class="items bars">${build.items.map((a, i) => `<li><button type="button" class="it" data-do="buildedit" data-i="${i}"><b>${esc(a.n)}</b><span class="num">${f0(a.v[0] * a.q)}<small> kcal</small></span><small>${amount(a)}</small></button><button type="button" class="x" data-do="builddel" data-i="${i}" aria-label="${esc(a.n)}を外す">×</button></li>`).join('') || '<li class="empty">「検索して選ぶ」から、いつも一緒に食べるものを入れてください。</li>'}</ul>
    <div class="row" style="margin-top:22px"><button type="button" class="sec" data-do="buildcancel" style="flex:1;min-height:48px">やめる</button><button class="pri" style="flex:2">${build.id ? '変更を保存' : 'セットを登録'}</button></div></form></div>`;
}

// 「からだ」のタブの中で、体重と健診を切り替える。
const bodyTabs = t => `<div class="seg" role="group" aria-label="からだの記録">${[['weight', '体重'], ['health', '健康診断']].map(([k, n]) => `<a href="#${k}" ${t === k ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</div>`;
function weightView() {
  const xs = weightList(), last = xs.at(-1), e = plan(), w = weights[date.slice(0, 4)]?.[date];
  const ago = last && xs.filter(x => x.d <= shift(last.d, -30)).at(-1), diff = ago ? last.w - ago.w : null;
  const togo = e.gap;
  return `<section class="band">${bodyTabs('weight')}<div class="row"><h1>${!last ? '体重を記録するとグラフになります' : Math.abs(togo) < .05 ? '目標体重に届いています' : `目標まであと${fx(Math.abs(togo), 1)}kg`}</h1></div>
    <div class="chips" role="group" aria-label="表示">${[[30, '1か月'], [90, '3か月'], [365, '1年'], [0, 'すべて']].map(([n, t]) => `<button type="button" data-do="range" data-i="${n}" aria-pressed="${range === n}">${t}</button>`).join('')}<button type="button" data-do="body" aria-pressed="${body === 'f'}">体脂肪率</button></div>
    <svg class="chart" id="wchart" role="img" aria-label="${body === 'f' ? '体脂肪率' : '体重'}の推移"></svg><p id="wtip" style="min-height:26px;font-weight:500">${xs.length ? 'グラフに触れると、その日の値が出ます。太い線は7日間の平均です。' : ''}</p></section>
  <div class="wrap cols"><section class="sect"><h2>記録する</h2><form class="grid" data-form="weight" style="margin-top:10px"><label class="full">日付<input type="date" id="jump" value="${date}" max="${today()}"></label>${weightFields(w)}</form>
    <div class="keys"><div>いまの体重<strong>${fx(weightOn(today()), 1)}<i>kg</i></strong></div><div>BMI<strong>${fx(e.bmi, 1)}</strong></div><div>30日前との差<strong>${diff == null ? '—' : (diff > 0 ? '+' : '') + fx(diff, 1) + '<i>kg</i>'}</strong></div></div></section>
  <section class="sect"><h2>これまでの記録</h2><ul class="items">${xs.slice(-30).reverse().map(x => `<li><button type="button" class="it" data-do="pickw" data-id="${x.d}"><b>${jp(x.d)}</b><span class="num">${fx(x.w, 1)}<small> kg${x.f ? `　${fx(x.f, 1)}%` : ''}</small></span></button><button type="button" class="x" data-do="delw" data-id="${x.d}" aria-label="${jp(x.d)}の体重を削除">×</button></li>`).join('') || '<li class="empty">まだ記録がありません。</li>'}</ul></section></div>`;
}
function drawWeight() {
  const svg = $('#wchart'); if (!svg) return;
  const key = body, all = weightList().filter(x => x[key]), W = svg.clientWidth, H = svg.clientHeight, L = 40, R = 14, T = 16, B = 28;
  const end = at(today()).getTime(), DAY = 864e5, from = range ? end - range * DAY : all.length ? Math.min(at(all[0].d).getTime(), end - 7 * DAY) : end - 30 * DAY;
  const pts = all.map(x => ({ ...x, t: at(x.d).getTime() })), avg = pts.map(p => { const q = pts.filter(o => o.t <= p.t && o.t > p.t - 7 * DAY); return { t: p.t, v: q.reduce((s, o) => s + o[key], 0) / q.length }; });
  const vis = pts.filter(p => p.t >= from), goal = key === 'w' ? profile.goal : null;
  const vals = vis.map(p => p[key]).concat(goal ?? [], vis.length ? [] : [key === 'w' ? weightOn(today()) : 20]);
  let lo = Math.min(...vals), hi = Math.max(...vals); const padv = Math.max(.6, (hi - lo) * .1); lo -= padv; hi += padv;
  const X = t => L + (t - from) / (end - from || 1) * (W - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const step = [.5, 1, 2, 5, 10, 20].find(s => (hi - lo) / s <= 6) || 50; let g = '';
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".18"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${+v.toFixed(1)}</text>`;
  const n = W < 500 ? 3 : 6;
  for (let i = 0; i <= n; i++) { const t = from + (end - from) * i / n, d = new Date(t); g += `<text x="${X(t)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === n ? 'end' : 'middle'}">${end - from > 400 * DAY ? d.getFullYear() + '/' : ''}${d.getMonth() + 1}/${d.getDate()}</text>`; }
  if (goal) g += `<line x1="${L}" x2="${W - R}" y1="${Y(goal)}" y2="${Y(goal)}" stroke="var(--red)" stroke-width="2" stroke-dasharray="7 6"/><text x="${W - R}" y="${Y(goal) - 7}" text-anchor="end" style="fill:var(--red);font-weight:700">目標 ${fx(goal, 1)}kg</text>`;
  const line = avg.filter(p => p.t >= from).map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)} ${Y(p.v).toFixed(1)}`).join('');
  g += `<path d="${line}" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`;
  g += vis.map(p => `<circle cx="${X(p.t)}" cy="${Y(p[key])}" r="${vis.length > 120 ? 2 : 4}" fill="var(--yolk)" stroke="currentColor" stroke-width="2"/>`).join('');
  svg.innerHTML = g + '<circle id="wdot" r="7" fill="var(--btn)" hidden/>';
  svg.onpointermove = svg.onpointerdown = ev => {
    if (!vis.length) return;
    const x = ev.clientX - svg.getBoundingClientRect().left, p = vis.reduce((a, b) => Math.abs(X(b.t) - x) < Math.abs(X(a.t) - x) ? b : a);
    const dot = $('#wdot'); dot.removeAttribute('hidden'); dot.setAttribute('cx', X(p.t)); dot.setAttribute('cy', Y(p[key]));
    $('#wtip').textContent = `${jp(p.d)}　${fx(p.w, 1)}kg${p.f ? `　体脂肪率 ${fx(p.f, 1)}%` : ''}`;
  };
}

// ---------- 集計 ----------
const RADAR = [[0, 'エネルギー'], [1, 'たんぱく質'], [2, '脂質'], [3, '炭水化物'], [5, '食物繊維'], [8, 'カルシウム'], [9, '鉄'], [13, 'ビタミンC']];
const md = d => `${+d.slice(5, 7)}/${+d.slice(8)}`;
// from〜to（両端を含む）の記録をまとめる。画面とPDFの両方で使う。
function summary(from, to, byMonth) {
  const list = []; for (let d = from; d <= to; d = shift(d, 1)) list.push(dayInfo(d));
  const has = list.filter(x => x.items.length), n = has.length;
  const avg = has.reduce((s, x) => addv(s, x.v, 1 / n), zero()), kcal = n ? has.reduce((s, x) => s + x.kcal, 0) / n : plan(to).kcal, rs = ranges(profile, plan(to).age, kcal);
  const mealAvg = xs => MEALS.map((_, m) => xs.reduce((s, x) => s + total(x.items.filter(a => a.m === m))[0], 0) / xs.length);
  const size = list.length > 45 ? Math.ceil(list.length / 13 / 7) * 7 : 1, bars = [];
  const months = [];
  if (byMonth) for (let m = from.slice(0, 7); m <= to.slice(0, 7); m = monthOf(m + '-01', 1)) {
    const xs = has.filter(x => x.d.startsWith(m)), w = weightList().filter(x => x.d.startsWith(m)), k = xs.length;
    months.push({ id: m, n: k, kcal: k && xs.reduce((s, x) => s + x.v[0], 0) / k, score: k && xs.reduce((s, x) => s + x.score, 0) / k, good: xs.filter(x => judge(x.v[0], x.rs[0]) === 'ok').length, w: w.length ? w.reduce((s, x) => s + x.w, 0) / w.length : null });
    bars.push({ label: +m.slice(5) + '月', from: m, to: m, n: k, parts: k ? mealAvg(xs) : null });
  }
  else for (let i = list.length; i > 0; i -= size) { const part = list.slice(Math.max(0, i - size), i), xs = part.filter(x => x.items.length); bars.unshift({ label: md(part[0].d), from: part[0].d, to: part.at(-1).d, n: xs.length, parts: xs.length ? mealAvg(xs) : null }); }
  const week = [1, 2, 3, 4, 5, 6, 0].map(w => { const xs = has.filter(x => at(x.d).getDay() === w); return { label: '日月火水木金土'[w], v: xs.length ? xs.reduce((s, x) => s + x.v[0], 0) / xs.length : 0 }; });
  const foods = new Map(); for (const x of has) for (const a of x.items) { const f = foods.get(a.n) || { n: a.n, k: 0, c: 0 }; f.k += a.v[0] * a.q; f.c++; foods.set(a.n, f); }
  const ws = weightList(), win = ws.filter(x => x.d >= from && x.d <= to);
  const pos = d => list.length > 1 ? Math.round((at(d) - at(from)) / 864e5) / (list.length - 1) : 1;
  return { from, to, list, has, n, avg, kcal, rs, bars, size, week, pos, months, top: [...foods.values()].sort((a, b) => b.k - a.k).slice(0, 6),
    good: has.filter(x => judge(x.v[0], x.rs[0]) === 'ok').length, score: n ? has.reduce((s, x) => s + x.score, 0) / n : 0, win,
    wpts: win.map(x => { const q = ws.filter(o => o.d <= x.d && o.d > shift(x.d, -7)); return { x: pos(x.d), raw: x.w, v: q.reduce((s, o) => s + o.w, 0) / q.length, d: x.d }; }),
    radar: RADAR.map(([i, name]) => ({ i, name, v: avg[i] / (i ? rs[i][0] : kcal) })) };
}
// グラフの中身。draw(pen, 幅, 高さ, 文字の大きさ)
const pfcRows = S => [[1, 'たんぱく質', 4, 20], [2, '脂質', 9, 30], [3, '炭水化物', 4, 65]].map(([i, name, k]) => {
  const e = S.avg[1] * 4 + S.avg[2] * 9 + S.avg[3] * 4 || 1, share = S.avg[i] * k / e * 100, zone = [S.rs[i][0] * k / S.kcal * 100, S.rs[i][1] * k / S.kcal * 100];
  return { name, note: `${f0(share)}%（目安 ${f0(zone[0])}〜${f0(zone[1])}%）`, v: share, max: i === 3 ? 100 : 50, zone };
});
const lineLabels = S => S.months.length > 1 ? [S.months[0], S.months.at(-1)].map(m => +m.id.slice(5) + '月') : S.list.length > 1 ? [S.from, shift(S.from, Math.floor((S.list.length - 1) / 2)), S.to].filter((d, i, a) => a.indexOf(d) === i).map(md) : [md(S.to)];
const DRAW = {
  stack: (S, pen, W, H, z) => Charts.stack(pen, W, H, S.bars, S.kcal, z),
  radar: (S, pen, W, H, z) => Charts.radar(pen, W, H, S.radar, S.prev, z),
  score: (S, pen, W, H, z) => Charts.line(pen, W, H, S.months.length ? S.months.filter(m => m.n).map(m => ({ x: S.months.length > 1 ? S.months.indexOf(m) / (S.months.length - 1) : 1, v: m.score })) : S.has.map(x => ({ x: S.pos(x.d), v: x.score })), { lo: 0, hi: 100, unit: '点', labels: lineLabels(S), size: z }),
  weight: (S, pen, W, H, z) => {
    const vs = S.wpts.flatMap(p => [p.v, p.raw]).concat(profile.goal), lo = Math.min(...vs), hi = Math.max(...vs), g = Math.max(.6, (hi - lo) * .12);
    return Charts.line(pen, W, H, S.wpts, { lo: lo - g, hi: hi + g, goal: profile.goal, unit: 'kg', digits: 1, dots: S.wpts.length <= 100, labels: lineLabels(S), size: z });
  },
  week: (S, pen, W, H, z) => Charts.bars(pen, W, H, S.week, z),
  pfc: (S, pen, W, H, z) => Charts.rows(pen, W, pfcRows(S), z),
  top: (S, pen, W, H, z) => { const all = S.has.reduce((s, x) => s + x.v[0], 0) || 1, cut = pen.cut || ((s, w) => { const n = Math.floor(w / z); return s.length > n ? s.slice(0, n - 1) + '…' : s; }); return Charts.rows(pen, W, S.top.map(f => ({ name: cut(f.n, W - z * 9.5, z, true), note: `${f0(f.k)}kcal・${f.c}回`, v: f.k, max: S.top[0].k })), z); }
};
const TIPS = {
  stack: (S, i) => { const b = S.bars[i]; return (b.from === b.to ? jp(b.from) : `${md(b.from)}〜${md(b.to)}の平均`) + (b.parts ? `　${f0(b.parts.reduce((a, c) => a + c, 0))}kcal（${MEALS.map((m, k) => `${m[0]}${f0(b.parts[k])}`).join('・')}）` : '　記録なし'); },
  score: (S, i) => { const x = S.has[i]; return `${jp(x.d)}　${x.score}点`; },
  weight: (S, i) => { const p = S.wpts[i]; return p ? `${jp(p.d)}　${fx(p.raw, 1)}kg（7日平均 ${fx(p.v, 1)}kg）` : ''; }
};
let shown = null;
function drawCharts() {
  if (!shown || !view.contains($('[data-chart]'))) return;
  view.querySelectorAll('[data-chart]').forEach(svg => {
    const k = svg.dataset.chart, W = svg.clientWidth, H = +svg.dataset.h || (k === 'top' ? shown.top.length : 3) * 14 * 3.3, pen = svgPen();
    const map = DRAW[k](shown, pen, W, H, H === +svg.dataset.h ? 13 : 14);
    svg.setAttribute('height', H); svg.innerHTML = pen.out.join('');
    if (TIPS[k]) svg.onpointermove = svg.onpointerdown = ev => { const t = $(`[data-tip="${k}"]`); t.textContent = TIPS[k](shown, map.at(ev.clientX - svg.getBoundingClientRect().left)); };
  });
}
const MEAL_LEGEND = () => `<p class="legend">${MEALS.map((m, i) => `<span><i class="sw" style="background:var(--c-m${i})"></i>${m}</span>`).join('')}</p>`;
function reportView() {
  const end = shift(today(), -1), S = shown = summary(shift(today(), -span), end), n = S.n;
  const chips = `<div class="chips" role="group" aria-label="期間">${[[7, '7日間'], [30, '30日間'], [90, '90日間']].map(([k, t]) => `<button type="button" data-do="span" data-i="${k}" aria-pressed="${span === k}">${t}</button>`).join('')}</div>`;
  const pdf = pdfButtons();
  if (!n) { shown = null; return `<section class="band"><h1>この期間の食事記録はまだありません</h1>${chips}${pdf}</section><div class="wrap"><p class="empty">食事を記録した日が、翌日からここに集計されます。</p></div>`; }
  const before = span < 90 ? summary(shift(today(), -span * 2), shift(today(), -span - 1)) : null;
  S.prev = before?.n >= 3 ? before.radar.map(a => a.v) : null;
  const wd = S.win.length > 1 ? S.win.at(-1).w - S.win[0].w : null, far = S.radar.filter(a => a.v < 1 && judge(S.avg[a.i], S.rs[a.i]) === 'low').sort((a, b) => a.v - b.v).slice(0, 2);
  const chart = (k, h, label) => `<svg data-chart="${k}" ${h ? `data-h="${h}"` : ''} role="img" aria-label="${label}"></svg>`;
  return `<section class="band"><h1>記録した${n}日のうち、${S.good}日がエネルギー適正</h1>${chips}
    <div class="keys"><div>1日の平均<strong>${f0(S.avg[0])}<i>kcal</i></strong></div><div>平均点<strong>${f0(S.score)}<i>点</i></strong></div><div>体重の変化<strong>${wd == null ? '—' : (wd > 0 ? '+' : '') + fx(wd, 1) + '<i>kg</i>'}</strong></div><div>食塩<strong>${fx(S.avg[6], 1)}<i>g／日</i></strong></div></div>${pdf}</section>
  <div class="wrap cards">
    <section class="sect"><h2>カロリーの推移</h2>${S.size > 1 ? `<p class="sub">${S.size}日ごとの平均です。</p>` : ''}${chart('stack', 250, `1日ごとの摂取カロリー。平均${f0(S.avg[0])}kcal、目標${f0(S.kcal)}kcal`)}${MEAL_LEGEND()}<p class="tip sub" data-tip="stack">グラフに触れると、その日の値が出ます。</p></section>
    <section class="sect"><h2>栄養バランス</h2><p class="sub">${far.length ? `${far.map(a => a.name).join('と')}が目安に届いていません。` : '目安に届いています。'}緑の点線が目安（100%）です。</p>${chart('radar', 330, S.radar.map(a => `${a.name}${f0(a.v * 100)}%`).join('、'))}<p class="legend"><span><i class="ln" style="color:var(--c-main)"></i>この${span}日間</span>${S.prev ? `<span><i class="ln" style="border-top-style:dotted"></i>その前の${span}日間</span>` : ''}</p></section>
    <section class="sect"><h2>点数の推移</h2>${chart('score', 200, `点数の推移。平均${f0(S.score)}点`)}<p class="tip sub" data-tip="score"></p></section>
    <section class="sect"><h2>体重の推移</h2>${S.wpts.length ? chart('weight', 220, '体重の推移') + '<p class="tip sub" data-tip="weight">点は記録した体重、線は7日間の平均です。</p>' : '<p class="empty">この期間の体重の記録はありません。</p>'}</section>
    <section class="sect"><h2>三大栄養素の割合</h2><p class="sub">カロリーのうち、どこからとったかの割合です。緑の帯が目安です。</p>${chart('pfc', 0, pfcRows(S).map(r => r.name + r.note).join('、'))}</section>
    <section class="sect"><h2>曜日ごとの平均</h2><p class="sub">1日あたりのkcal</p>${chart('week', 190, S.week.map(w => `${w.label}曜${f0(w.v)}kcal`).join('、'))}</section>
    <section class="sect"><h2>カロリーの多かった食べもの</h2>${chart('top', 0, S.top.map(f => `${esc(f.n)}${f0(f.k)}kcal`).join('、'))}</section>
    <section class="sect"><h2>栄養素の平均</h2>${nutRows(S.avg, S.rs)}</section>
    <section class="sect"><h2>日ごとの記録</h2><ul class="items">${S.has.slice(-14).reverse().map(x => { const j = judge(x.v[0], x.rs[0]); return `<li><button type="button" class="it" data-do="goday" data-id="${x.d}"><b>${jp(x.d)} <span class="st ${j}">${word[j]}</span></b><span class="num">${f0(x.v[0])}<small> kcal　${x.score}点</small></span></button></li>`; }).join('')}</ul></section></div>`;
}

// ---------- まとめPDF（月ごと・年ごと） ----------
const KEEP = 18; // さかのぼれる月数
const monthOf = (d, n = 0) => { const x = at(d.slice(0, 7) + '-01'); x.setMonth(x.getMonth() + n); return iso(x).slice(0, 7); };
const lastDay = m => shift(monthOf(m + '-01', 1) + '-01', -1);
const hasLog = (from, to) => [...days.keys()].some(d => d >= from && d <= to && itemsOf(d).length) || weightList().some(x => x.d >= from && x.d <= to);
const period = id => id.length === 4 ? { id, year: true, from: id + '-01-01', to: [id + '-12-31', today()].sort()[0], name: `${id}年の総まとめ` }
  : { id, year: false, from: id + '-01', to: lastDay(id), name: `${+id.slice(0, 4)}年${+id.slice(5)}月のまとめ` };
// 終わった月だけを新しい順に。記録のない月は出さない。
const monthList = () => [...Array(KEEP)].map((_, i) => period(monthOf(today(), -1 - i))).filter(p => hasLog(p.from, p.to));
// 1年分は12月になったら出す。年が明けても、その12月が18か月の中にある間は残す。
const yearList = () => { const y = +today().slice(0, 4), out = []; if (today().slice(5, 7) === '12') out.push(y); for (let i = y - 1; `${i}-12` >= monthOf(today(), -KEEP); i--) out.push(i); return out.map(i => period(String(i))); };
let pastJob = null, loadedFrom = oldest;
const loadPast = () => pastJob ||= (async () => {
  const from = [monthOf(today(), -KEEP - 1) + '-01', ...yearList().map(p => p.from)].sort()[0];
  if (from < oldest) for (const r of await store.all('days', shift(from, -1))) if (r.id < oldest) days.set(r.id, r.data);
  if (from < loadedFrom) loadedFrom = from;
})().catch(e => { pastJob = null; throw e; });
const saveBtns = (p, label) => `<button type="button" class="${label ? 'pri' : 'sec'}" data-do="pdf" data-id="${p.id}" aria-label="${p.name}を保存">${label || '保存'}</button>`;
function pdfButtons() {
  const last = period(monthOf(today(), -1)), y = today().slice(5, 7) === '12' ? period(today().slice(0, 4)) : null;
  return `<div class="pdfs">${y ? `<div>${saveBtns(y, `${y.name}をPDFで保存`)}</div>` : ''}${hasLog(last.from, last.to) ? `<div>${saveBtns(last, `${+last.id.slice(5)}月のまとめをPDFで保存`)}</div>` : ''}<div><button type="button" class="sec" data-do="pdflist">これまでのまとめ（18か月分）</button></div></div>`;
}
async function openPdfList() {
  small.innerHTML = '<div class="row"><h2>まとめをPDFで保存</h2><button type="button" class="close" data-do="close">閉じる</button></div><p class="sub">1か月が終わると、その月のまとめが増えます。</p><ul class="items" id="pdf-list"><li class="empty">記録を集めています</li></ul>';
  small.showModal();
  const ul = $('#pdf-list');
  try { await loadPast(); } catch (e) { console.error(e); ul.innerHTML = '<li class="empty">記録を読み込めませんでした。通信を確認して、開き直してください。</li>'; return; }
  const ps = [...yearList().filter(p => hasLog(p.from, p.to)), ...monthList()];
  ul.innerHTML = ps.map(p => {
    let n = 0; for (const d of days.keys()) if (d >= p.from && d <= p.to && itemsOf(d).length) n++;
    return `<li class="pdfrow"><div><b>${p.name}</b><small>食事の記録 ${n}日${p.year && p.to === today() ? '（今日まで）' : ''}</small></div>${saveBtns(p)}</li>`;
  }).join('') || '<li class="empty">まだ終わった月の記録がありません。月が変わると、ここに出ます。</li>';
}
async function savePdf(id) {
  const p = period(id); let made;
  try {
    await loadPast();
    const S = summary(p.from, p.to, p.year), b = p.year ? summary(`${id - 1}-01-01`, `${id - 1}-12-31`, true) : summary(monthOf(p.from, -1) + '-01', shift(p.from, -1));
    S.prev = b.n >= 3 && b.from >= loadedFrom ? b.radar.map(a => a.v) : null; S.prevName = p.year ? '前の年' : '前の月';
    made = { ...await Pdf.make(p.name, d => pdfPages(d, S, p)), name: `${p.name}.pdf` };
  } catch (e) { console.error(e); return toast('PDFを作れませんでした。通信を確認して、もう一度お試しください'); }
  if (window.claude?.use) {
    const dl = await claude.use('downloads');
    if (!dl?.save) return toast('この画面では保存できません。ブラウザで開いてお試しください');
    try { await dl.save({ filename: made.name, data: made.blob }); toast(`${p.name}を保存しました`); }
    catch (e) { if (e?.code !== 'declined') toast(e?.code === 'host_unavailable' ? 'このアプリでは保存できません。ブラウザで開いてお試しください' : e?.code === 'rate_limited' ? '少し待ってから、もう一度押してください' : '保存できませんでした。もう一度お試しください'); }
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(made.blob); a.download = made.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function pdfPages(d, S, p) {
  const L = d.M, R = d.W - d.M, CW = R - L, half = (CW - 28) / 2, X2 = L + half + 28;
  const title = (x, y, t, note) => { d.text(x, y + 14, t, { size: 14, bold: true }); if (note) d.text(x, y + 28, note, { size: 8.5, col: 'sub' }); };
  const put = (k, x, y, w, h, z = 9) => d.shift(x, y, () => DRAW[k](S, d, w, h, z));
  const none = (x, y, t) => d.text(x, y, t, { size: 10, col: 'sub' });
  d.rect(0, 0, d.W, 96, '#ffd45c'); d.text(L, 46, p.name, { size: 22, bold: true });
  d.text(L, 70, `${dateY(S.from)}〜${dateY(S.to)}　食事を記録した日 ${S.n}日／${S.list.length}日`, { size: 11 });
  const wd = S.win.length > 1 ? S.win.at(-1).w - S.win[0].w : null, sign = v => (v > 0 ? '+' : '') + fx(v, 1);
  const keys = [['1日の平均', S.n ? f0(S.avg[0]) + 'kcal' : '—'], ['1日の目標', f0(S.kcal) + 'kcal'], ['平均点', S.n ? f0(S.score) + '点' : '—'], ['エネルギー適正', `${S.good}日`], ['体重の変化', wd == null ? '—' : sign(wd) + 'kg']], kw = (CW - 32) / 5;
  keys.forEach(([a, b], i) => { const x = L + i * (kw + 8); d.rect(x, 116, kw, 48, 'soft', 10); d.text(x + 10, 133, a, { size: 9, col: 'sub' }); d.text(x + 10, 153, b, { size: 15, bold: true }); });
  title(L, 186, p.year ? 'カロリーの推移（月ごとの1日平均）' : 'カロリーの推移');
  if (S.n) {
    put('stack', L, 210, CW, 180);
    MEALS.forEach((m, i) => { const x = L + 42 + i * 52; d.rect(x, 398, 9, 9, 'm' + i, 2); d.text(x + 13, 406.5, m, { size: 9 }); });
    title(L, 436, '栄養バランス', '緑の点線が目安（100%）'); put('radar', L, 472, half, 250);
    d.line([[L, 738], [L + 16, 738]], 'main', 2.5); d.text(L + 21, 741, p.year ? 'この年' : 'この月', { size: 9 });
    if (S.prev) { d.line([[L + 66, 738], [L + 82, 738]], 'sub', 2, { dash: '2 5' }); d.text(L + 87, 741, S.prevName, { size: 9 }); }
    title(X2, 436, '三大栄養素の割合', '緑の帯が目安'); put('pfc', X2, 476, half, 0, 10);
    title(X2, 600, '曜日ごとの平均（kcal）'); put('week', X2, 622, half, 110, 8.5);
  } else none(L, 224, 'この期間の食事の記録はありません。');
  d.page();
  title(L, 40, p.year ? '点数の推移（月ごとの平均）' : '点数の推移'); S.n ? put('score', L, 62, half, 150) : none(L, 78, '食事の記録はありません。');
  title(X2, 40, '体重の推移'); S.wpts.length ? put('weight', X2, 62, half, 150) : none(X2, 78, '体重の記録はありません。');
  if (S.n) {
    title(L, 238, '栄養素の1日平均', '緑の帯が目安の範囲');
    NUT.forEach(([n, u, k], i) => {
      const [lo, hi] = S.rs[i], j = judge(S.avg[i], S.rs[i]), y = 288 + i * 18, bx = L + 82, bw = 210, X = v => Math.min(1, v / ((hi ?? lo) * 1.45)) * bw;
      d.text(L, y, n, { size: 9.5, bold: true }); d.rect(bx, y - 8, bw, 9, 'soft', 4.5);
      d.rect(bx + X(lo ?? 0), y - 8, (hi == null ? bw : X(hi)) - X(lo ?? 0), 9, 'zone', 2); d.rect(bx, y - 5.5, X(S.avg[i]), 4, { ok: 'ok', low: 'low', high: 'red' }[j], 2);
      d.text(bx + bw + 62, y, fx(S.avg[i], k) + u, { size: 9.5, at: 'end' }); d.text(bx + bw + 72, y, `目安 ${goalText(S.rs[i], i)}`, { size: 8.5, col: 'sub' }); d.text(R, y, word[j], { size: 9, at: 'end', col: { ok: 'ok', low: 'low', high: 'red' }[j] });
    });
    title(L, 552, 'カロリーの多かった食べもの'); put('top', L, 576, CW, 0, 10);
  }
  if (!p.year) return;
  d.page(); title(L, 40, '月ごとのまとめ');
  const cols = [['月', 0], ['記録した日', 100], ['平均カロリー', 190], ['平均点', 260], ['適正の日', 330], ['平均体重', 410], ['前の月との差', CW]];
  cols.forEach(([t, x], i) => d.text(L + x, 78, t, { size: 9, col: 'sub', at: i ? 'end' : 'start' })); d.line([[L, 85], [R, 85]], 'ink', 1);
  let before = null;
  S.months.forEach((m, i) => {
    const y = 104 + i * 24, w = m.w, cells = [`${+m.id.slice(5)}月`, `${m.n}日`, m.n ? f0(m.kcal) + 'kcal' : '—', m.n ? f0(m.score) + '点' : '—', m.n ? `${m.good}日` : '—', w ? fx(w, 1) + 'kg' : '—', w && before ? sign(w - before) + 'kg' : '—'];
    cells.forEach((t, k) => d.text(L + cols[k][1], y, t, { size: 10.5, at: k ? 'end' : 'start', bold: !k })); d.line([[L, y + 8], [R, y + 8]], 'line', .6); if (w) before = w;
  });
}

function goalView() {
  const p = profile || {}, opt = (xs, v) => xs.map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t}</option>`).join('');
  return `<section class="band">${profile ? '<h1>目標と設定</h1>' : '<h1>まず、あなたに合うカロリーを計算します</h1><p>入力した内容は、あなただけが見られます。</p>'}<div id="plan"></div></section>
  <div class="wrap cols"><section class="sect"><h2>からだと目標</h2><form class="grid" data-form="profile" style="margin-top:12px">
    <label>性別<select id="p-sex">${opt([['m', '男性'], ['f', '女性']], p.sex || 'm')}</select></label><label>生年月日<input id="p-birth" type="date" min="1920-01-01" max="${shift(today(), -18 * 366)}" value="${p.birth || ''}" required></label>
    <label>身長（cm）<input id="p-height" inputmode="decimal" autocomplete="off" value="${p.height || ''}" required></label>
    ${profile ? `<label>目標体重（kg）<input id="p-goal" inputmode="decimal" autocomplete="off" value="${p.goal}" required></label>` : `<label>今の体重（kg）<input id="p-now" inputmode="decimal" autocomplete="off" required></label><label class="full">目標体重（kg）<input id="p-goal" inputmode="decimal" autocomplete="off" required></label>`}
    <label class="full">ふだんの活動量<select id="p-pal">${opt(PALS, p.pal || 1.5)}</select></label><label class="full">体重を変えるペース<select id="p-pace">${opt(PACES, p.pace ?? 1)}</select></label>
    <label class="full">推奨カロリーを下げるモード<select id="p-cut" aria-describedby="p-cutnote">${opt(CUTS, p.cut || 0)}</select></label><p id="p-cutnote" class="sub full">このアプリが計算した1日の推奨カロリーから、選んだ分を引いて表示します。下限は${f0(CUT_MIN)}kcalです。</p>
    <label class="full">チートデイモード<select id="p-cheat" aria-describedby="p-cheatnote">${opt([['', '使わない'], ['1', '使う（周期は自動）']], p.cheat ? '1' : '')}</select></label>
    <label class="cheatrow">減量を始めた日<input id="p-cfrom" type="date" max="${today()}" value="${p.cheat || today()}"></label><label class="cheatrow">次の日を指定（任意）<input id="p-cnext" type="date" min="${today()}" value="${p.cheatNext >= today() ? p.cheatNext : ''}"></label><p id="p-cheatnote" class="sub full"></p>
    <label class="full" id="p-prow" style="display:flex;align-items:center;gap:10px;font-weight:500"><input id="p-period" type="checkbox" style="width:24px;min-height:24px;margin:0" ${p.period ? 'checked' : ''}>月経がある（鉄の目安に使います）</label>
    <p id="p-err" class="err full" role="alert"></p><button class="pri full">${profile ? '変更を保存' : 'この目標で始める'}</button></form></section>
  <section class="sect"><h2>${profile ? 'データと計算' : '計算のしかた'}</h2>
    ${store.place === 'drive' ? `<details open><summary>Googleドライブ</summary><p id="g-state">${esc(driveState())}</p><p class="sub">あなたのGoogleドライブの中の、このアプリ専用の見えない場所に、小さく圧縮して保存しています。1時間ほどたつと、「Googleとつなぎ直す」のボタンが出ることがあります。</p><div class="row" style="margin:8px 0"><button type="button" class="sec" data-do="gsync">いま同期する</button><button type="button" class="sec" data-do="glogout">この端末からログアウト</button></div><p><a href="privacy.html">プライバシーポリシー</a></p></details>` : ''}
    ${profile ? `<details><summary>バックアップと復元</summary><p class="sub">全記録を文字データにします。コピーしてメモなどに保管できます。</p><div class="row" style="margin:8px 0"><button type="button" class="sec" data-do="export">全記録を取り出す</button><button type="button" class="sec" data-do="copyall">コピー</button><button type="button" class="sec" data-do="import">貼り付けた記録を戻す</button></div><textarea id="dump" rows="5" aria-label="バックアップの文字データ"></textarea></details>` : ''}
    <details ${profile ? '' : 'open'}><summary>目標カロリー</summary><p>基礎代謝（国立健康・栄養研究所の式）に活動量を掛けて、1日に使うエネルギーを出します。減量中は体脂肪1kgを約7,200kcalとして差し引き、基礎代謝は下回らないようにします（「推奨カロリーを下げるモード」を使うときは下回ることがあります）。体重を記録すると自動で計算し直します。</p></details>
    <details><summary>チートデイ</summary><p>その日だけ目標を「体重を保つ量」に戻します。間隔は、直近2週間の体重の減り方と食べた量を見て、7・10・14・21日から選びます。チートデイの後3日間は、水分で体重が増えやすいので計算に入れません。周期の決め方はこのアプリ独自のもので、代謝が上がることを保証するものではありません。</p></details>
    <details><summary>栄養素の判定と点数</summary><p>「日本人の食事摂取基準（2025年版）」の18歳以上の値を使います。エネルギーは目標の±10%を適正とします。点数はこのアプリ独自の計算で、妊娠・授乳中や治療中の方の基準には対応していません。</p></details>
    <details><summary>健診の判定</summary><p>厚生労働省「標準的な健診・保健指導プログラム」の判定値と比べます。クレアチニン・尿酸・白血球・血小板と、LDL・血糖の低い側、尿検査は日本人間ドック・予防医療学会の2026年度判定区分を使います。診断ではなく目安です。</p></details>
    <details><summary>食品データ</summary><p>食品は文部科学省「日本食品標準成分表（八訂）増補2023年」を加工して使用しています（液体のホエイだけは米国農務省 FoodData Central の値）。メニューの値は、一般的な材料と分量から計算したおおよその値です。</p><p>コンビニ・お菓子・外食の商品は、2026年12月までに店やメーカーの公表値と公開データ（tabedata-mcp、kalori）から集めました。スーパーなどの市販品は、だれでも登録できる公開データベース <a href="https://jp.openfoodfacts.org/" target="_blank" rel="noopener">Open Food Facts</a>（ODbL 1.0）から、日本の商品だけを取り出したものです。商品の入れ替えや改定で変わるので、パッケージの表示と違うときは「数値で入力」を使ってください。</p><p>バーコードの読み取りには <a href="https://github.com/undecaf/zbar-wasm" target="_blank" rel="noopener">zbar-wasm</a>（LGPL-2.1-or-later）を、変更せずに使っています。カメラの映像と写真は端末の中だけで調べ、保存も送信もしません。</p></details>
  </section></div>`;
}
function readProfile() {
  const g = id => $('#p-' + id), p = { sex: g('sex').value, birth: g('birth').value, height: numIn(g('height').value), goal: numIn(g('goal').value), pal: +g('pal').value, pace: +g('pace').value, cut: +g('cut').value, period: g('sex').value === 'f' && g('period').checked, start: profile ? profile.start : numIn(g('now').value) };
  const on = g('cheat').value, from = g('cfrom').value, next = g('cnext').value;
  Object.assign(p, { cheat: on ? from || today() : null, cheatOn: on ? (profile?.cheat && profile.cheatOn) || today() : null, cheatNext: on ? next || (profile?.cheatNext < today() ? profile.cheatNext : null) || null : null });
  const now = profile ? weightOn(today()) : p.start;
  let err = '';
  if (!p.birth || !p.height || !p.goal || !now) err = 'empty';
  else if (ageOn(p.birth, today()) < 18) err = '18歳以上の基準で計算するため、18歳未満では使えません。';
  else if (p.height < 120 || p.height > 220) err = '身長はcmで入力してください（例 165）。';
  else if (now < 25 || now > 250 || p.goal > 250) err = '体重はkgで入力してください（例 60.5）。';
  else if (p.cheat > today() || p.cheatNext && next && next < today()) err = 'チートデイの日付を確認してください。始めた日は今日まで、次の日は今日以降で選べます。';
  else { const min = Math.ceil(18.5 * (p.height / 100) ** 2 * 10) / 10; if (p.goal < min) err = `目標体重は${fx(min, 1)}kg以上にしてください。それより軽いと、やせすぎ（BMI 18.5未満）になります。`; }
  return { p, now, err };
}
const CHEAT_WHY = {
  first: () => '最初の2週間は様子を見ます。', data: () => '体重の記録がまだ少ないので、2週間おきにしています。週に3回ほど量ると、減り方に合わせて変わります。',
  fast: r => `1週間に${fx(r, 1)}kgと減り方が速いので、1週間おきにしています。`, good: () => '予定どおりに減っているので、2週間おきにしています。',
  slow: () => '予定より減り方がゆるやかなので、10日おきにしています。', stall: () => '目標に近い量で食べていても体重が止まっているので、1週間おきにしています。',
  over: () => 'ふだんの日に目標を超えることが多いので、3週間おきに延ばしています。'
};
function cheatNote(p, e) {
  if (!p.cheat) return '減量を始めて2週間たったころから、体重を保つ量まで食べられる日を入れます。周期は体重の動きと食べた量から自動で決めます。';
  if (!cheatOk(e)) return e.thin ? '今の体重がやせの範囲（BMI 18.5以下）なので、チートデイは入れずに表示します。' : '減量中の設定のときだけ動きます。目標体重と、ペースか「下げるモード」を設定してください。';
  const r = profile ? cheatPlan(p) : { why: 'first', next: shift(today(), 14) }, now = r.hits?.has(today());
  return `${now ? '今日はチートデイです。' : ''}次は${jp(r.next)}の予定で、その日の目標は約${f0(e.tdee)}kcalです。${r.fixed ? 'その後は自動で決めます。' : ''}${CHEAT_WHY[r.why](r.rate)}`;
}
function preview() {
  const { p, now, err } = readProfile(), box = $('#plan');
  $('#p-prow').hidden = p.sex !== 'f'; document.querySelectorAll('.cheatrow').forEach(x => { x.hidden = !p.cheat; });
  $('#p-cheatnote').textContent = err ? '' : cheatNote(p, energy(p, now, today()));
  $('#p-err').textContent = err === 'empty' ? '' : err;
  if (err) { box.innerHTML = err === 'empty' ? '' : '<p>入力内容を確認してください。</p>'; return; }
  const e = energy(p, now, today()), every = p.cheat && cheatOk(e) && profile ? cheatPlan(p).every : 0;
  const when = e.days ? new Date(Date.now() + e.days * (every ? every / (every - 1) : 1) * 864e5) : null; // チートデイの分だけ遅くなる
  const low = p.cut && (e.thin ? '今の体重がやせの範囲（BMI 18.5以下）なので、下げずに表示しています。' : e.floored ? `ふだんの推奨${f0(e.usual)}kcalから下げ、下限の${f0(CUT_MIN)}kcalで止めています。` : `ふだんの推奨${f0(e.usual)}kcalから${p.cut}kcal下げています。${e.kcal < e.bmr ? `基礎代謝より${f0(e.bmr - e.kcal)}kcal少ない量です。体調が悪いときは下げ幅を小さくしてください。` : ''}`);
  const say = p.cut ? `${low}${when ? `${when.getFullYear()}年${when.getMonth() + 1}月ごろに${fx(p.goal, 1)}kgになる計算です。` : ''}`
    : e.floored && e.pace < .05 ? '基礎代謝を下回るため、食事だけでの減量はすすめません。活動量を増やすのがおすすめです。'
    : when ? `${when.getFullYear()}年${when.getMonth() + 1}月ごろに${fx(p.goal, 1)}kgになる計算です。${e.floored ? `基礎代謝を下回らないよう、ペースは月${fx(e.pace, 1)}kgに抑えています。` : ''}`
    : Math.abs(e.gap) <= .05 ? '目標体重に届いているので、維持するカロリーです。' : p.pace ? '今の体重を保つカロリーです。' : '今の体重を保つカロリーです。';
  box.innerHTML = `<p style="margin-top:8px;font-weight:700">1日の目標</p><p class="num" style="font-size:clamp(48px,13vw,76px);line-height:1.05">${f0(e.kcal)}<span style="font-size:.36em"> kcal</span></p><p style="font-weight:500">${say}</p>
    <p class="facts" style="margin-top:8px"><span>体重を保つ量 ${f0(e.tdee)}kcal</span><span>基礎代謝 ${f0(e.bmr)}kcal</span><span>BMI ${fx(e.bmi, 1)}</span><span>標準体重 ${fx(e.ideal, 1)}kg</span></p>`;
}

// ---------- ヘルスケアの運動の取り込み ----------
let hkList = null;
const HK = 'ロゴケン運動'; // ショートカットの名前
function openHk() {
  hkList = null;
  const phone = /iPhone|iPad/.test(navigator.userAgent);
  small.innerHTML = `<div class="row" style="flex-wrap:nowrap"><h2>ヘルスケアの運動を取り込む</h2><button type="button" class="close" data-do="close">閉じる</button></div>
    <div id="hk-in"><p class="sub">iPhoneで使えます。はじめての人は、下の「最初の設定」を先にしてください。</p>
    <ol class="hkgo"><li>${phone ? `<a class="sec" href="shortcuts://run-shortcut?name=${encodeURIComponent(HK)}">ショートカットを動かす</a>` : `iPhoneで、ショートカット「${HK}」を動かす`}</li><li><button type="button" class="pri" data-do="hkpaste">コピーした運動を読み込む</button></li></ol>
    <textarea id="hk-text" rows="2" aria-label="コピーした運動" placeholder="読み込めないときは、ここを長押ししてペースト"></textarea><p id="hk-err" class="err" role="alert"></p>
    <details class="hkset"><summary>最初の設定（1回だけ）</summary><ol>
      <li>無料アプリ<a class="link" href="https://apps.apple.com/jp/app/actions/id1586435171" target="_blank" rel="noopener">Actions</a>を入れる（iOS 26以上）。iPhone標準のショートカットだけでは、運動の記録を取り出せないためです。</li>
      <li>「ショートカット」アプリで＋を押し、名前を「${HK}」にする。</li>
      <li>「Find Workout」を検索して追加する。フィルタを追加して、Start Date（開始日）を過去7日以内にする。</li>
      <li>「各項目を繰り返す」を追加する。</li>
      <li>繰り返しの中に「テキスト」を入れ、変数「繰り返しの項目」を4つ、1つずつ改行して入れる。それぞれを押して、上から Start Date（開始）、End Date（終了）、Type（種類）、Active Calories（消費カロリー）に変える。</li>
      <li>「繰り返しの終了」の下に「テキストを結合」を入れ、対象を「繰り返しの結果」、区切りを「改行」にする。</li>
      <li>最後に「クリップボードにコピー」を入れる。</li>
      <li>再生ボタンで1回動かし、ヘルスケアの読み取りを許可する。</li></ol><p class="sub">項目の名前は、アプリの版によって少し違うことがあります。</p></details></div><div id="hk-out"></div>`;
  small.showModal(); small.scrollTop = 0;
}
function readHk(s) {
  if (typeof Workout === 'undefined') return toast('アプリを開き直してから、もう一度お試しください');
  const all = Workout.read(s), xs = all.filter(x => iso(new Date(x.start)) >= oldest);
  if (!xs.length) { $('#hk-err').textContent = all.length ? '取り込めるのは、最近120日の運動だけです。' : s.trim() ? '運動を読み取れませんでした。先にショートカットを動かしてください。' : 'コピーした運動がありません。先にショートカットを動かしてください。'; return; }
  hkList = xs.map((x, i) => {
    const d = iso(new Date(x.start)), had = days.get(d)?.ex || {}, k = x.kcal ?? burn(x.mets, x.min, weightOn(d));
    const done = had[x.id]?.k != null, note = done ? '取り込み済み' : x.id in had ? '前に削除した運動' : sportsOf(d).some(a => !a.h && (a.n === x.n || a.n.startsWith(x.n))) ? '同じ運動を手で入力済み' : xs.slice(0, i).some(y => y.end > x.start) ? 'ほかの運動と時間が重なっています' : '';
    return { ...x, d, k, done, note, on: !note };
  });
  drawHk();
}
function drawHk() {
  const n = hkList.filter(x => x.on).length, hm = t => { const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
  $('#hk-in').hidden = true;
  $('#hk-out').innerHTML = `<ul class="items bars cx hklist">${hkList.map((x, i) => `<li><label class="check"><input type="checkbox" data-hk="${i}" ${x.on ? 'checked' : ''} ${x.done ? 'disabled' : ''}><span class="hkt"><b>${esc(x.n)}</b><small>${jp(x.d)} ${hm(x.start)}　${x.min}分</small>${x.note ? `<small class="hkn">${x.note}</small>` : ''}</span><span class="num">${f0(x.k)}<small> kcal${x.kcal == null ? '（計算）' : ''}</small></span></label></li>`).join('')}</ul>
    <button type="button" class="pri" style="width:100%;margin-top:14px" data-do="hkadd" ${n ? '' : 'disabled'}>${n ? `${n}件を記録に入れる` : '新しい運動はありません'}</button>`;
}
async function addHk() {
  const xs = hkList.filter(x => x.on && !x.done), by = {}, gone = {};
  for (const x of xs) { (by[x.d] ||= {})[x.id] = { n: x.n, min: x.min, k: x.k, t: x.start, h: 1 }; (gone[x.d] ||= {})[x.id] = null; }
  const put = o => save(async () => { for (const d in o) await patchDay(d, { ex: o[d] }); });
  if (xs.length && await put(by)) { small.close(); toast(`運動を${xs.length}件取り込みました`, () => put(gone)); }
}

// ---------- 健康診断 ----------
const showTest = (t, v) => typeof v === 'number' ? fx(v, t[3]) : esc(v);

function healthView() {
  const xs = [...checks.values()].sort((a, b) => a.d < b.d ? 1 : -1), sex = profile.sex;
  if (check) return healthForm();
  const add = '<button type="button" class="pri" data-do="newcheck">結果を登録</button>';
  if (!xs.length) return `<section class="band">${bodyTabs('health')}<h1>健康診断の結果を残しましょう</h1><p style="margin:6px 0 14px">年に1度の結果を登録すると、基準との比較と、前の年からの変化が見られます。</p>${add}</section><div class="wrap"><p class="empty">わかる項目だけで登録できます。過去の結果も、受けた日を選べば入れられます。</p></div>`;
  const last = xs[0], of = (x, t) => testLevel(t, testValue(t, x.x || {}), sex);
  const bad = ALLTESTS.map(t => [t, of(last, t)]).filter(a => a[1] === 'warn' || a[1] === 'alert').sort((a, b) => (a[1] === 'warn') - (b[1] === 'warn'));
  const rows = TESTS.map(([g, ts]) => {
    const use = ts.filter(t => xs.some(x => testValue(t, x.x || {}) != null));
    return use.length ? `<tr class="g"><th scope="rowgroup" colspan="${xs.length + 1}">${g}</th></tr>` + use.map(t => `<tr><th scope="row">${t[1]}<small>${[t[2] in PICKS ? '' : t[2], testRange(t, sex) && '基準 ' + testRange(t, sex)].filter(Boolean).join('　')}</small></th>${xs.map(x => {
      const v = testValue(t, x.x || {}), l = of(x, t);
      return v == null ? '<td class="sub">—</td>' : `<td><b class="num">${showTest(t, v)}</b>${l === 'ok' ? `<small class="lv-ok">${LEVEL.ok}</small>` : l ? `<button type="button" class="lv lv-${l}" data-do="tip" data-k="${t[0]}" data-id="${x.d}" aria-label="${t[1]}、${x.d.slice(0, 4)}年、${LEVEL[l]}。気をつけることを見る">${LEVEL[l]}</button>` : ''}</td>`;
    }).join('')}</tr>`).join('') : '';
  }).join('');
  return `<section class="band">${bodyTabs('health')}<h1>${last.d.slice(0, 4)}年の健診${bad.length ? '' : ALLTESTS.some(t => of(last, t)) ? 'は' : ''}${bad.length ? `、気をつけたい項目が${bad.length}個` : ALLTESTS.some(t => of(last, t)) ? 'すべて基準内でした' : 'を登録済み'}</h1>
    <p class="facts" style="margin:6px 0 14px"><span>受けた日 ${dateY(last.d)}</span>${last.grade ? `<span>総合判定 ${esc(last.grade)}</span>` : ''}</p>${add}</section>
  <div class="wrap">${bad.length ? `<section class="sect"><h2>気をつけたい項目</h2><p class="sub">押すと、食べものや生活で気をつけることが見られます。</p><ul class="items bars tips">${bad.map(([t, l]) => `<li><button type="button" class="it" data-do="tip" data-k="${t[0]}" data-id="${last.d}"><b>${t[1]}</b><span class="num">${showTest(t, testValue(t, last.x))}<small> ${t[2] in PICKS ? '' : t[2]}</small></span><small>${testRange(t, sex) ? `基準は${testRange(t, sex)}` : '結果の紙の説明を確認してください'}　<span class="lv-${l}">${LEVEL[l]}</span></small></button></li>`).join('')}</ul></section>` : ''}
  <section class="sect"><h2>年ごとの比較</h2><div class="tbl" tabindex="0" role="region" aria-label="年ごとの比較"><table><thead><tr><th scope="col">項目</th>${xs.map(x => `<th scope="col"><span class="num">${x.d.slice(0, 4)}</span><small>${+x.d.slice(5, 7)}/${+x.d.slice(8)}</small></th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
    <p class="sub" style="margin-top:12px">「注意」「受診の目安」は公的な基準との比較で、診断ではありません。結果の紙に書かれた判定と医師の説明を優先してください。</p></section>
  <section class="sect"><h2>登録した結果</h2><ul class="items">${xs.map(x => `<li><div style="flex:1;padding:12px 0"><b>${dateY(x.d)}</b>${[x.place, x.note].filter(Boolean).map(s => `<small style="display:block;white-space:pre-wrap;overflow-wrap:anywhere">${esc(s)}</small>`).join('')}</div><button type="button" class="link" data-do="editcheck" data-id="${x.d}" aria-label="${dateY(x.d)}の結果を編集">編集</button><button type="button" class="link" data-do="delcheck" data-id="${x.d}" aria-label="${dateY(x.d)}の結果を削除">削除</button></li>`).join('')}</ul></section></div>`;
}
// 「注意」「受診の目安」を押したときの説明
function openTip(k, d) {
  const x = checks.get(d)?.x || {}, t = ALLTESTS.find(a => a[0] === k), v = testValue(t, x), sex = profile.sex, l = testLevel(t, v, sex), a = testTip(t, v, sex);
  if (!a) return;
  const range = testRange(t, sex), gap = testGap(t, v, sex, x), list = (h, xs) => xs.length ? `<h3>${h}</h3><ul>${xs.map(s => `<li>${s}</li>`).join('')}</ul>` : '';
  small.innerHTML = `<div class="row" style="flex-wrap:nowrap"><h2>${t[1]}</h2><button type="button" class="close" data-do="close">閉じる</button></div>
    <div class="tipbox"><p class="tipv"><span class="num">${showTest(t, v)}<small> ${t[2] in PICKS ? '' : t[2]}</small></span><b class="lv-${l}">${LEVEL[l]}</b></p><p class="sub">${dateY(d)}の結果${range ? `　基準は${range}` : ''}</p>${gap ? `<p>${gap}</p>` : ''}
    ${a.why ? `<p class="why">${a.why}</p>` : ''}${list('食べもの', a.food)}${list('生活', a.life)}<div class="doc"><h3>受診・再検査</h3><p>${a.doc}</p></div>
    <p class="sub">厚生労働省の健診・保健指導の資料などをもとにした一般的な目安で、診断ではありません。治療中や妊娠中の人は、医師の指示を優先してください。</p></div>`;
  small.showModal(); small.scrollTop = 0;
}
const dateY = d => `${+d.slice(0, 4)}年${+d.slice(5, 7)}月${+d.slice(8)}日`;

function healthForm() {
  const r = checks.get(check.id) || {}, x = r.x || (check.id ? {} : { height: profile.height });
  const field = t => t[0] === 'bmi' ? '' : t[2] in PICKS
    ? `<label>${t[1]}<select id="k-${t[0]}"><option value="">未入力</option>${PICKS[t[2]].map(o => `<option ${x[t[0]] === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`
    : `<label>${t[1]}${t[2] ? `<small> ${t[2]}</small>` : ''}<input id="k-${t[0]}" inputmode="decimal" autocomplete="off" value="${x[t[0]] ?? ''}"></label>`;
  return `<section class="band"><h1>${check.id ? '健診の結果を編集' : '健診の結果を登録'}</h1><p>結果の紙を見ながら、わかる項目だけ入れてください。空欄のままで構いません。</p></section>
  <div class="wrap"><form data-form="check"><section class="sect"><div class="grid2"><label>受けた日<input id="k-d" type="date" max="${today()}" value="${r.d || today()}" required></label>
    <label>総合判定<input id="k-grade" autocomplete="off" maxlength="30" placeholder="例：B、要経過観察" value="${esc(r.grade || '')}"></label><label class="full">受けた場所<input id="k-place" autocomplete="off" maxlength="60" value="${esc(r.place || '')}"></label></div></section>
    ${TESTS.map(([g, ts]) => `<section class="sect"><h2>${g}</h2>${g === '血液' ? '<p class="sub">白血球が6200、血小板が250（×10³）のような書き方でも、単位をそろえて保存します。</p>' : ''}<div class="grid2">${ts.map(field).join('')}</div></section>`).join('')}
    <section class="sect"><h2>メモ</h2><textarea id="k-note" rows="4" maxlength="2000" aria-label="メモ" placeholder="所見、医師に言われたこと、ほかの検査の値など">${esc(r.note || '')}</textarea></section>
    <p id="k-err" class="err" role="alert"></p>
    <div class="row" style="margin-top:16px"><button type="button" class="sec" data-do="closecheck" style="flex:1">やめる</button><button class="pri" style="flex:2">${check.id ? '変更を保存' : '登録'}</button></div></form></div>`;
}
// 入力欄を読む。err があれば保存しない。
function readCheck() {
  const x = {}, val = id => $('#k-' + id).value.trim(); let n = 0;
  for (const t of ALLTESTS) {
    if (t[0] === 'bmi') continue;
    const s = val(t[0]);
    if (!s) { x[t[0]] = null; continue; }
    if (t[2] in PICKS) x[t[0]] = s;
    else {
      let v = numIn(s);
      if (t[0] === 'wbc' && v > 100) v /= 1000;
      if (t[0] === 'plt' && v > 100) v /= v > 5000 ? 10000 : 10;
      if (v == null || v < t[4][0] || v > t[4][1]) return { err: `${t[1]}の値を確認してください（${t[4][0]}〜${t[4][1]}${t[2]}）。`, at: t[0] };
      x[t[0]] = +v.toFixed(2);
    }
    if (t[0] !== 'height') n++;
  }
  const d = val('d');
  if (!d || d > today()) return { err: '受けた日を今日までの日付で入力してください。', at: 'd' };
  if (d !== check.id && checks.has(d)) return { err: 'その日の結果はもう登録されています。一覧の「編集」から直してください。', at: 'd' };
  if (!n && !val('note') && !val('grade')) return { err: '検査の値を1つ以上入力してください。', at: 'weight' };
  return { rec: { d, x, grade: val('grade'), place: val('place'), note: val('note'), t: Date.now() } };
}

// ---------- 食事の追加 ----------
const dlg = $('#add'), small = $('#small');
let hits = [], picked = null;
function openAdd(meal, forSet, forRecipe) {
  sheet = { forSet, forRecipe, tab: 'find', meal, cat: '', q: '', max: 40, scope: '', shop: '' };
  dlg.innerHTML = `<div class="dh"><div class="row"><h2>${forRecipe ? '材料に入れるものを選ぶ' : forSet ? 'セットに入れるものを選ぶ' : '食べたものを追加'}</h2><button type="button" class="close" data-do="close">閉じる</button></div>
    <div class="chips" role="group" aria-label="どの食事か" id="a-meals"></div></div>
    <div class="db"><div class="chips" role="group" aria-label="入力方法" id="a-tabs"></div><div id="a-body"></div></div>`;
  drawAdd(); dlg.showModal(); needFoods();
}
function drawAdd() {
  $('#a-meals').innerHTML = sheet.forRecipe ? '' : sheet.forSet ? `<span class="sub">いま${build.items.length}品・${f0(total(build.items)[0])}kcal</span>` : MEALS.map((m, i) => `<button type="button" data-do="meal" data-i="${i}" aria-pressed="${sheet.meal === i}">${m}</button>`).join('');
  $('#a-tabs').innerHTML = [['find', 'さがす'], ['mine', 'マイセット'], ['hand', '数値で入力']].filter(([k]) => k !== 'hand' || !sheet.forRecipe).map(([k, t]) => `<button type="button" data-do="tab" data-id="${k}" aria-pressed="${sheet.tab === k}">${t}</button>`).join('');
  const b = $('#a-body');
  if (sheet.tab === 'find') {
    b.innerHTML = `<div class="find"><input id="a-q" type="search" enterkeyhint="search" autocomplete="off" placeholder="例：親子丼、ファミチキ、サイゼ ドリア" aria-label="食品・メニューを検索" value="${esc(sheet.q)}"><button type="button" class="sec" data-do="scan">${BARS}バーコード</button></div><div class="chips" id="a-cats"></div><div class="chips" id="a-shops" role="group" aria-label="店・メーカー"></div><ul class="items" id="a-list"></ul>`;
    drawHits();
  } else if (sheet.tab === 'mine') { b.innerHTML = '<ul class="items" id="a-list"></ul>'; drawHits(); }
  else b.innerHTML = handForm();
}
function handForm(x) {
  const f = [[0, 'エネルギー（kcal）', 1], [1, 'たんぱく質（g）'], [2, '脂質（g）'], [3, '炭水化物（g）'], [6, '食塩相当量（g）'], [5, '食物繊維（g）'], [8, 'カルシウム（mg）'], [9, '鉄（mg）']];
  return `<form class="grid" data-form="hand" data-id="${x?.id || ''}" style="margin-top:10px"><p class="sub full">${!x && sheet.jan ? `バーコード ${janText(sheet.jan)} の商品として、マイセットに登録します。次からは読み取るだけで出ます。` : ''}パッケージの栄養成分表示から入力できます。空欄の栄養素は0として計算します。</p>
    <label class="full">名前<input id="h-n" autocomplete="off" maxlength="60" value="${esc(x?.n)}" required></label><label class="full">量の呼び方<input id="h-u" autocomplete="off" maxlength="20" value="${esc(x?.u || '1食')}" required></label>
    ${f.map(([i, t, r]) => `<label>${t}<input id="h-${i}" data-n="${i}" inputmode="decimal" autocomplete="off" value="${x ? +(x.v[i] || 0).toFixed(2) : ''}" ${r ? 'required' : ''}></label>`).join('')}
    ${x || sheet.forSet || sheet.jan ? '' : '<label class="full" style="display:flex;align-items:center;gap:10px;font-weight:500"><input id="h-keep" type="checkbox" checked style="width:24px;min-height:24px;margin:0">マイセットにも登録する</label>'}
    <button class="pri full">${x ? '変更を保存' : '追加'}</button></form>`;
}
function history(meal = sheet.meal) {
  const m = new Map();
  for (const [d, day] of days) for (const x of Object.values(day.items || {})) if (x?.v) {
    const key = x.k || x.n, o = m.get(key) || { n: x.n, u: x.u, v: x.v, k: x.k, q: x.q, t: 0, s: 0 };
    if (x.t > o.t) Object.assign(o, { q: x.q, t: x.t, v: x.v });
    o.s += (x.m === meal ? 3 : 1) * (d > shift(today(), -14) ? 2 : 1); m.set(key, o);
  }
  return [...m.values()].sort((a, b) => b.s - a.s || b.t - a.t);
}
const myList = () => {
  const used = {};
  for (const day of days.values()) for (const x of new Set(Object.values(day.items || {}).filter(Boolean).map(x => x.s || (x.k?.startsWith('c:') ? x.k.slice(2) : null)))) if (x) used[x] = (used[x] || 0) + 1;
  return [...mine].map(([id, x]) => ({ id, n: x.n, u: x.u, v: x.v, q: 1, k: 'c:' + id, t: x.t, items: x.items, recipe: x.recipe, own: true, used: used[id] || 0 })).sort((a, b) => b.used - a.used || b.t - a.t);
};
const setRec = (n, xs) => ({ n, u: '1食', v: total(xs).map(a => +a.toFixed(3)), items: xs.map(x => ({ n: x.n, u: x.u, q: x.q, v: x.v, k: x.k || 'h:' + x.n })), t: Date.now() });
// 中身のあるセットは1品ずつに分ける。記録したあとで量を直せるように。
const spread = (x, q = 1) => x.items?.length ? x.items.map(a => ({ ...a, q: a.q * q, s: x.id })) : [{ ...x, q }];
const KINDS = ['コンビニ', 'スーパー・市販品', 'お菓子', 'チャージ・完全栄養食', '冷凍食品', '市販の調味料・食材', 'イオン トップバリュ', 'ドンキ 情熱価格', '西友 みなさまのお墨付き', '成城石井', 'ファミレス', '外食チェーン', 'カフェ'];
// brands.json の1店分を検索用の形にする。公表されていない栄養素は miss に入れ、値は0。
const ALIAS = [[/おむすび|^手巻 |^直巻 |^味付/, 'おにぎり'], [/おにぎり/, 'おむすび'], [/鮭|しゃけ/, '鮭 さけ しゃけ'], [/唐揚げ|から揚げ|からアゲ/, 'からあげ'], [/牛めし/, '牛丼'], [/ポテトチップス/, 'ぽてち'], [/じゃがビー/, 'jagabee'], [/ゆで卵|ゆでたまご/, 'ゆで卵 ゆでたまご']];
function brandItems({ n: shop, k: cat, a, i }) {
  return i.map(([name, size, ...r]) => {
    // goods.json の量は数字。正はg、負はml、0と-1は100あたりの値。
    const wide = typeof size === 'number', u = !wide ? size : size === 0 ? 'g' : size === -1 ? '100ml' : `1食(${Math.abs(size)}${size < 0 ? 'ml' : 'g'})`;
    const v = zero(), miss = []; [0, 1, 2, 3, 6].forEach((k, j) => { r[j] == null ? miss.push(k) : v[k] = r[j]; });
    return { n: name.startsWith(shop) ? name : `${shop} ${name}`, name, shop, cat, u, q: u === 'g' && !wide ? .3 : 1, v, miss, wide, est: !!r[5], k: `b:${shop}:${name}`, s: norm([name, shop, a, cat, (shop + name).replace(/[\s・＆&'’!！（）()]/g, ''), ...ALIAS.filter(x => x[0].test(name)).map(x => x[1])].join(' ')) };
  });
}
// 候補の1行。食事に追加する画面とレシピの両方で使う。
function hitRow(x, i, grid, to) {
  const f = foodIcon(x), sub = x.items ? esc(x.items.map(a => a.n).join('、')) : (x.shop ? esc(x.shop) + '　' : '') + (x.u === 'g' && !grid ? '100gあたり' : amount(x)) + (x.miss?.includes(1) ? '　カロリーのみ' : '');
  return `<li${grid ? ` style="--t:${f[1]}"` : ''}><button type="button" class="it" data-do="pick" data-i="${i}">${iconSvg(f)}<b>${esc(x.name || x.n)}</b><span class="ln"><small>${sub}</small><span class="num">${f0(x.v[0] * (x.u === 'g' && !grid ? 1 : x.q))}<small> kcal</small></span></span></button><button type="button" class="plus" data-do="quick" data-i="${i}" aria-label="${esc(x.name || x.n)}を${to}に追加"></button></li>`;
}
function drawHits() {
  const list = $('#a-list'); if (!list) return;
  let note = '';
  if (sheet.tab === 'mine') { hits = myList(); note = 'まだありません。「マイセット」のページで登録できます。'; }
  else {
    const q = norm(sheet.q.trim()), chip = (act, k, t, on) => `<button type="button" data-do="${act}" data-id="${esc(k)}" aria-pressed="${on}">${esc(t)}</button>`;
    let shops = [];
    if (q) {
      const ok = searcher(sheet.q), rank = x => x.s.startsWith(q) ? norm(x.name || x.n) === q ? -1 : 0 : x.s.includes(q) ? 1 : 2;
      const own = [...myList().filter(x => ok(norm(x.n))), ...menus.filter(x => ok(x.s)).sort((a, b) => (a.cat === '調味料') - (b.cat === '調味料') || rank(a) - rank(b))];
      const shop = brands.filter(x => ok(x.s)).sort((a, b) => a.wide - b.wide || rank(a) - rank(b) || (a.wide ? a.name.length - b.name.length : 0)), raw = findFoods(sheet.q);
      const kinds = KINDS.filter(k => shop.some(x => x.cat === k));
      if (sheet.scope && sheet.scope !== '食品' && !kinds.includes(sheet.scope)) sheet.scope = '';
      hits = sheet.scope === '食品' ? [...own, ...raw] : sheet.scope ? shop.filter(x => x.cat === sheet.scope) : [...own, ...shop.filter(x => !x.wide), ...raw.slice(0, 8), ...shop.filter(x => x.wide), ...raw.slice(8)];
      $('#a-cats').innerHTML = kinds.length ? [['', 'すべて'], ['食品', '食品・メニュー'], ...kinds.map(k => [k, k])].map(([k, t]) => chip('scope', k, t, sheet.scope === k)).join('') : '';
      note = '見つかりません。別の言い方で探すか、下のボタンから登録できます。';
    } else {
      $('#a-cats').innerHTML = [['', 'よく食べる'], ...[...KINDS, ...new Set(menus.map(m => m.cat))].map(c => [c, c])].map(([k, t]) => chip('cat', k, t, sheet.cat === k)).join('');
      if (KINDS.includes(sheet.cat)) {
        const all = brands.filter(x => x.cat === sheet.cat);
        shops = [...new Set(all.map(x => x.shop))].slice(0, 60);
        hits = sheet.shop ? all.filter(x => x.shop === sheet.shop) : all;
      } else if (sheet.cat) hits = menus.filter(m => m.cat === sheet.cat);
      else { hits = history(); note = 'よく食べるものがここに並びます。上の欄で検索するか、分類から選んでください。'; }
    }
    const bar = $('#a-shops'), left = bar.scrollLeft;
    bar.hidden = !shops.length;
    bar.innerHTML = shops.length ? [['', 'すべて'], ...shops.map(k => [k, k])].map(([k, t]) => chip('shop', k, t, sheet.shop === k)).join('') : '';
    bar.scrollLeft = left;
  }
  if (sheet.forRecipe) hits = hits.filter(usable);
  const grid = sheet.tab === 'find' && !sheet.q.trim() && !sheet.cat, to = sheet.forRecipe ? '材料' : sheet.forSet ? 'セット' : MEALS[sheet.meal];
  list.className = 'items foods' + (grid ? ' tiles' : sheet.tab === 'mine' ? ' bars' : '');
  list.innerHTML = hits.slice(0, sheet.max).map((x, i) => hitRow(x, i, grid, to)).join('')
    + (hits.length > sheet.max ? '<li><button type="button" class="link" data-do="more">さらに表示</button></li>' : '') || `<li class="empty">${note}</li>`;
  if (sheet.tab === 'find' && sheet.q.trim() && !sheet.forRecipe) list.insertAdjacentHTML('beforeend', '<li><button type="button" class="link" data-do="torecipe">自分の料理をレシピから計算する</button></li>');
}
function openAmount(x, id) {
  const b = brands.byKey.get(x.k);
  picked = { ...x, id, s: x.s || (x.items && x.id), day: date }; const ms = measures(x.u);
  picked.ms = ms; picked.m = ms.find(m => { const n = x.q * m.per; return Math.abs(n - Math.round(n * 2) / 2) < .01; }) || ms[0];
  const val = num2(x.q * picked.m.per);
  small.innerHTML = `<form data-form="amount"><h2>${esc(x.n)}</h2><p class="sub" id="q-t"></p>${b ? `<p class="sub">${b.wide ? 'みんなで登録する公開データ（Open Food Facts）の値です。パッケージの表示と違うことがあります。' : b.est ? '公開データをまとめた値です。' : '店やメーカーの公表値です。'}${b.miss.length ? `${b.miss.map(i => NUT[i][0]).join('・')}は不明なので0で計算します。` : ''}</p>` : ''}
    <div class="qty"><button type="button" data-do="step" data-i="-1" aria-label="減らす">−</button><input id="q" inputmode="decimal" autocomplete="off" value="${val}"><button type="button" data-do="step" data-i="1" aria-label="増やす">＋</button></div>
    <div class="chips" id="q-us" role="group" aria-label="数え方"></div><div class="chips" id="q-ns"></div>
    ${id && !x.inSet ? `<label style="margin-top:8px">食事<select id="q-meal">${MEALS.map((m, i) => `<option value="${i}" ${i === x.m ? 'selected' : ''}>${m}</option>`).join('')}</select></label>` : ''}
    <div class="pv" id="pv"></div><div class="row"><button type="button" class="sec" data-do="close" style="flex:1">やめる</button><button class="pri" style="flex:2">${id != null ? '変更を保存' : sheet.forRecipe ? '材料に入れる' : sheet.forSet ? 'セットに入れる' : `${MEALS[sheet.meal]}に追加`}</button></div></form>`;
  drawUnit(); showAmount(); small.showModal();
}
const qNow = () => { const n = numIn($('#q').value); return n > 0 ? n / picked.m.per : null; };
const PIECE = /^(枚|粒|本|切れ|ピース|貫)$/;
const stepOf = m => /^(g|ml)$/.test(m.u) ? 10 : PIECE.test(m.u) ? 1 : .5;
// 数え方に合わせて、見出し・単位の切り替え・よく使う数のボタンを描く。
function drawUnit() {
  const { m, ms } = picked, w = /^(g|ml)$/.test(m.u), few = PIECE.test(m.u);
  const ns = m.u === 'g' ? [30, 50, 80, 100, 150, 200] : w ? [50, 100, 150, 200, 300, 500] : few ? [...new Set([1, 2, 3, 5, m.per])].filter(n => n >= 1).sort((a, b) => a - b) : [.5, 1, 1.5, 2, 3];
  $('#q-t').textContent = picked.u === 'g' ? '食べる部分の重さ（g）' : w ? `食べた量（${m.u}）` : m.bare ? `${picked.u}を1とした量` : `食べた数（${m.u}）`;
  $('#q').setAttribute('aria-label', $('#q-t').textContent);
  $('#q-ns').innerHTML = ns.map(n => `<button type="button" data-do="q" data-i="${n}">${n === .5 ? '半分' : esc(m.bare ? '×' + n : m.pre ? m.u + n : n + m.u)}</button>`).join('');
  $('#q-us').innerHTML = ms.length > 1 ? ms.map((x, i) => `<button type="button" data-do="unit" data-i="${i}" aria-pressed="${x === m}">${esc(x.bare ? '×' : x.u)}で入れる</button>`).join('') : '';
}
function showAmount() {
  const q = qNow(), v = addv(zero(), picked.v, q || 0), miss = brands.byKey.get(picked.k)?.miss || [];
  $('#pv').innerHTML = `<strong>${f0(v[0])} kcal</strong>` + [1, 2, 3, 6].map(i => `<span>${NUT[i][0]} ${miss.includes(i) ? '不明' : fx(v[i], 1) + 'g'}</span>`).join('');
}

// マイセットの「追加」。どの食事に入れるかを選ぶ。
let asked = null;
function askMeal(x, list) {
  asked = { x, list, day: date };
  small.innerHTML = `<div class="row"><h2>${esc(x.n)}</h2><button type="button" class="close" data-do="close">閉じる</button></div><p class="sub">${date === today() ? '今日' : jp(date)}のどの食事に追加しますか？（${f0(total(list)[0])}kcal）</p>
    <div class="ask">${MEALS.map((m, i) => `<button type="button" class="m${i}" data-do="addto" data-i="${i}">${m}</button>`).join('')}</div>`;
  small.showModal();
}

// ---------- バーコード ----------
const BARS = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 8V5h3M18 5h3v3M21 16v3h-3M6 19H3v-3M7.5 9v6M11 9v6M13.5 9v6M17 9v6"/></svg>';
const janText = n => String(n).padStart(n < 1e8 ? 8 : 13, '0');
function openScan() {
  Scan.warm(); needFoods();
  small.innerHTML = `<div class="row"><h2>バーコードを読み取る</h2><button type="button" class="close" data-do="close">閉じる</button></div>
    <div class="cam"><video id="s-v" playsinline muted></video><i></i></div><p class="sub" id="s-t" role="status">カメラを準備しています</p>
    <label class="sec file">写真から読み取る<input id="s-f" type="file" accept="image/*"></label>
    <form data-form="jan" class="row"><input id="s-n" inputmode="numeric" autocomplete="off" maxlength="20" aria-label="バーコードの数字" placeholder="バーコードの下の数字"><button class="pri">さがす</button></form>`;
  small.showModal();
  const say = t => { if ($('#s-t')) $('#s-t').textContent = t; }, v = $('#s-v'), off = t => { v.parentNode.hidden = true; say(t); };
  if (!navigator.mediaDevices?.getUserMedia) return off('この画面ではカメラを使えません。写真か数字で探せます。');
  v.onplaying = () => say('商品のバーコードを枠の中に写してください。映像は端末の中だけで調べます。');
  Scan.start(v, foundJan).catch(e => { console.error(e); Scan.stop(); off(e.name === 'NotAllowedError' ? 'カメラが許可されていません。ブラウザの設定でカメラを許可するか、写真か数字で探してください。' : 'カメラを使えませんでした。写真か数字で探せます。'); });
}
// 自分で登録した商品を先に探し、なければ公開データから探す。
async function foundJan(n) {
  Scan.stop();
  let x = myList().find(a => mine.get(a.id).jan === n);
  if (!x) {
    if ($('#s-t')) $('#s-t').textContent = `${janText(n)} を調べています`;
    let mark; try { [mark] = await Promise.all([Scan.mark(n), needFoods()]); if (!foods.length) throw new Error('foods'); } catch (e) { console.error(e); return toast('商品のデータを読み込めませんでした。通信を確認してください'); }
    if (mark && !brands.byMark) brands.byMark = new Map(brands.map(b => [Scan.fnv(b.k.slice(2)), b]));
    x = mark && brands.byMark.get(mark);
  }
  if (!small.open || !$('#s-t')) return;
  small.close();
  if (x) { sheet.jan = null; openAmount(x); if (!sheet.forRecipe) $('#small form .row').insertAdjacentHTML('beforebegin', `<button type="button" class="link" data-do="janhand" data-i="${n}" style="margin-top:8px">違う商品のときは、数値を入力して登録する</button>`); return; }
  if (sheet.forRecipe) return toast('まだ登録がない商品です。名前で探してください');
  handJan(n); toast('まだ登録がない商品です。1回入力すると、次から読み取れます');
}
const handJan = n => { sheet.jan = n; sheet.tab = 'hand'; drawAdd(); };
small.addEventListener('close', () => { if (!small.open || !$('#s-v')) Scan.stop(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && small.open && $('#s-v')) small.close(); });

// ---------- 操作 ----------
const doing = {
  open: b => openAdd(+b.dataset.i),
  close: b => b.closest('dialog').close(),
  scan: () => openScan(),
  janhand: b => { small.close(); handJan(+b.dataset.i); },
  move: b => { const d = shift(date, +b.dataset.i); if (d <= today()) go(d); },
  today: () => go(today()),
  goday: b => { go(b.dataset.id); location.hash = 'day'; },
  meal: b => { sheet.meal = +b.dataset.i; drawAdd(); },
  tab: b => { sheet.tab = b.dataset.id; sheet.jan = null; sheet.max = 40; drawAdd(); },
  cat: b => { sheet.cat = b.dataset.id; sheet.shop = ''; sheet.scope = ''; sheet.q = ''; sheet.max = 40; $('#a-q').value = ''; const x = $('#a-cats').scrollLeft; drawHits(); $('#a-cats').scrollLeft = x; },
  shop: b => { sheet.shop = b.dataset.id; sheet.max = 40; drawHits(); },
  scope: b => { sheet.scope = b.dataset.id; sheet.max = 40; drawHits(); },
  more: () => { sheet.max += 60; drawHits(); },
  // ＋は、前回と同じ量（はじめてなら1つ分か100g）ですぐ追加する。
  quick: b => once(b, async () => {
    const x = hits[+b.dataset.i], q = x.q || 1;
    if (sheet.forRecipe) return addToRecipe(x, q);
    if (sheet.forSet) { build.items.push(...spread(x, q).map(({ n, u, q, v, k }) => ({ n, u, q, v, k }))); drawAdd(); toast(`${x.n}をセットに入れました`); }
    else await addItems(spread(x, q), sheet.meal, date, `${x.name || x.n}（${amount({ ...x, q })}）を${MEALS[sheet.meal]}に追加しました`);
  }),
  pick: b => { const x = hits[+b.dataset.i]; openAmount(x); },
  unit: b => { const q = qNow() || 1; picked.m = picked.ms[+b.dataset.i]; $('#q').value = num2(q * picked.m.per); drawUnit(); showAmount(); },
  step: b => { const el = $('#q'), s = stepOf(picked.m); el.value = Math.max(s, +((numIn(el.value) || 0) + s * b.dataset.i).toFixed(2)); showAmount(); },
  q: b => { $('#q').value = b.dataset.i; showAmount(); },
  edit: b => { sheet.forSet = sheet.forRecipe = false; const x = days.get(date).items[b.dataset.id]; openAmount(x, b.dataset.id); },
  del: b => { const id = b.dataset.id, d = date, x = days.get(d).items[id]; save(() => patchDay(d, { items: { [id]: null } }), `${x.n}を削除しました`, () => save(() => patchDay(d, { items: { [id]: x } }))); },
  delx: b => { const id = b.dataset.id, d = date, x = days.get(d).ex[id]; save(() => patchDay(d, { ex: { [id]: null } }), `${x.n}を削除しました`, () => save(() => patchDay(d, { ex: { [id]: x } }))); },
  copy: b => {
    const m = +b.dataset.i, d = [...days.keys()].filter(k => k < date).sort().reverse().find(k => itemsOf(k).some(x => x.m === m));
    if (!d) return toast(`前の${MEALS[m]}の記録がありません`);
    const xs = itemsOf(d).filter(x => x.m === m); addItems(xs, m, date, `${jp(d)}の${MEALS[m]}から${xs.length}品を追加しました`);
  },
  set: b => {
    const m = +b.dataset.i;
    small.innerHTML = `<form data-form="set" data-id="${m}" class="grid"><h2 class="full">${MEALS[m]}をセットで保存</h2><p class="sub full">次から「マイセット」で、まとめて1回で追加できます。</p><label class="full">名前<input id="s-n" autocomplete="off" maxlength="60" value="いつもの${MEALS[m]}" required></label><button type="button" class="sec" data-do="close">やめる</button><button class="pri">保存</button></form>`;
    small.showModal();
  },
  hk: openHk,
  hkpaste: async () => {
    let s = $('#hk-text').value; if (!s.trim()) try { s = await navigator.clipboard.readText(); } catch { $('#hk-text').focus(); return toast('下の欄を長押しして、ペーストしてください'); }
    readHk(s);
  },
  hkadd: b => once(b, addHk),
  sport: () => {
    small.innerHTML = `<form data-form="sport" class="grid"><h2 class="full">運動を追加</h2><label class="full">種類<select id="x-k">${SPORT_GROUPS.map(([g, xs]) => `<optgroup label="${g}">${xs.map(s => `<option value="${SPORTS.indexOf(s)}">${s[0]}</option>`).join('')}</optgroup>`).join('')}</select></label><label class="full">時間（分）<input id="x-min" inputmode="numeric" autocomplete="off" value="30" required></label><p id="x-pv" class="full num" style="font-size:26px"></p><button type="button" class="sec" data-do="close">やめる</button><button class="pri">追加</button></form>`;
    sportPv(); small.showModal();
  },
  tip: b => openTip(b.dataset.k, b.dataset.id),
  myedit: b => { small.innerHTML = '<h2>登録した食品を編集</h2>' + handForm({ id: b.dataset.id, ...mine.get(b.dataset.id) }); small.showModal(); },
  mydel: b => { const id = b.dataset.id, x = mine.get(id); save(() => store.remove('foods', id), `${x.n}を削除しました`, () => save(() => store.patch('foods', id, x))); },
  addset: b => { const x = myList().find(a => a.id === b.dataset.id); askMeal(x, spread(x)); },
  again: b => { const x = history(-1).find(a => (a.k || a.n) === b.dataset.id); askMeal(x, [x]); },
  addto: b => { const { x, list, day } = asked, m = +b.dataset.i; return once(b, async () => { if (await addItems(list, m, day, `${x.n}を${MEALS[m]}に追加しました`)) small.close(); }); },
  newset: () => { build = { id: null, n: '', items: [] }; delete draft['b-n']; render(); scrollTo(0, 0); },
  editset: b => { const x = mine.get(b.dataset.id); build = { id: b.dataset.id, n: x.n, items: x.items.map(a => ({ ...a })) }; delete draft['b-n']; render(); scrollTo(0, 0); },
  buildadd: () => openAdd(0, true),
  buildedit: b => { sheet.forSet = true; sheet.forRecipe = false; openAmount({ ...build.items[+b.dataset.i], inSet: true }, +b.dataset.i); },
  builddel: b => { build.items.splice(+b.dataset.i, 1); render(); },
  newrecipe: () => { if (build) build.n = draft['b-n'] ?? build.n; recipe = newRecipe(); render(); scrollTo(0, 0); },
  torecipe: () => { if (build) build.n = draft['b-n'] ?? build.n; recipe = newRecipe(sheet.q.trim()); dlg.close(); if (location.hash === '#sets') render(); else location.hash = 'sets'; scrollTo(0, 0); },
  editrecipe: b => { const x = mine.get(b.dataset.id); recipe = { ...newRecipe(x.n), ...JSON.parse(x.recipe), id: b.dataset.id, n: x.n }; render(); scrollTo(0, 0); },
  recipecancel: () => { recipe = null; render(); scrollTo(0, 0); },
  swap: b => {
    swapping = b.dataset.id;
    small.innerHTML = `<div class="row"><h2>${esc(b.dataset.n)}の食品を選ぶ</h2><button type="button" class="close" data-do="close">閉じる</button></div><input id="sw-q" type="search" autocomplete="off" aria-label="食品を検索" value="${esc(b.dataset.n.replace(/\(.*/, ''))}"><ul class="items" id="sw-list"></ul>`;
    drawSwap(); small.showModal();
  },
  swapto: b => {
    const k = b.dataset.i; recipe.fix[swapping] = k.startsWith('f:') ? +k.slice(2) : k;
    for (const g in recipe.grams) if (g.startsWith(swapping + '#')) delete recipe.grams[g];
    small.close(); drawRecipe();
  },
  recipeweb: () => { const n = $('#r-n').value.trim(); window.open('https://cookpad.com/jp' + (n ? '/search/' + encodeURIComponent(n) : ''), '_blank', 'noopener'); },
  recipepaste: async () => {
    let s = ''; try { s = await navigator.clipboard.readText(); } catch { }
    if (s.trim()) pasteRecipe(s, true); else { toast('材料の欄を長押しして、ペーストしてください'); $('#r-text')?.focus(); }
  },
  recipeadd: () => openAdd(0, false, true),
  buildcancel: () => { build = null; delete draft['b-n']; render(); scrollTo(0, 0); },
  range: b => { range = +b.dataset.i; render(); },
  gsync: b => once(b, async () => { try { store.info().state === 'login' ? await store.login() : await store.sync(true); toast('同期しました'); } catch (e) { loginError(e); } showSync(); }),
  glogout: b => once(b, async () => { try { await store.logout(); location.reload(); } catch (e) { loginError(e); } }),
  pdflist: () => openPdfList(),
  pdf: b => once(b, () => savePdf(b.dataset.id)),
  body: () => { body = body === 'w' ? 'f' : 'w'; render(); },
  span: b => { span = +b.dataset.i; render(); },
  pickw: b => { go(b.dataset.id); $('#w-kg').focus(); },
  delw: b => { const d = b.dataset.id, x = weights[d.slice(0, 4)][d]; save(() => saveWeight(d, null), `${jp(d)}の体重を削除しました`, () => save(() => saveWeight(d, x))); },
  newcheck: () => { clearCheck(); check = { id: null }; render(); scrollTo(0, 0); },
  editcheck: b => { clearCheck(); check = { id: b.dataset.id }; render(); scrollTo(0, 0); },
  closecheck: () => { clearCheck(); render(); scrollTo(0, 0); },
  delcheck: b => { const id = b.dataset.id, x = checks.get(id); save(() => store.remove('checks', id), `${dateY(id)}の結果を削除しました`, () => save(() => store.patch('checks', id, x))); },
  export: async () => {
    await save(async () => {
      const [me, ds, ws, fs, cs] = await Promise.all(['me', 'days', 'weights', 'foods', 'checks'].map(c => store.all(c)));
      $('#dump').value = JSON.stringify({ app: 'meal-log', v: 1, me, days: ds, weights: ws, foods: fs, checks: cs });
    }, '全記録を取り出しました');
  },
  copyall: async () => { const t = $('#dump'); if (!t.value) return toast('先に「全記録を取り出す」を押してください'); try { await navigator.clipboard.writeText(t.value); toast('コピーしました'); } catch { t.focus(); t.select(); toast('選択したので、手動でコピーしてください'); } },
  import: async () => {
    let j; try { j = JSON.parse($('#dump').value); if (j.app !== 'meal-log') throw 0; } catch { return toast('このアプリのバックアップではないようです'); }
    document.activeElement.blur();
    await save(async () => { for (const c of ['foods', 'weights', 'checks', 'days', 'me']) for (const r of j[c] || []) await store.patch(c, r.id, r.data); }, '記録を戻しました');
  }
};
const clearCheck = () => { check = null; for (const k in draft) if (k.startsWith('k-')) delete draft[k]; };
const once = async (b, job) => { b.disabled = true; try { await job(); } finally { b.disabled = false; } };
const sportPv = () => { const s = SPORTS[+$('#x-k').value], n = numIn($('#x-min').value) || 0; $('#x-pv').textContent = `約${f0(burn(s[1], n, weightOn(date)))}kcal`; return s; };
function go(d) {
  date = d; delete draft['w-kg']; delete draft['w-fat'];
  if (d < oldest && !watched.has(d) && watched.size < 40) { watched.add(d); store.watchDoc('days', d, r => { days.set(r.id, r.data); render(); }, lost); }
  document.activeElement?.blur?.(); render();
}
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b) return; if (view.contains(b)) document.activeElement?.blur?.(); doing[b.dataset.do](b); });
let readTimer;
document.addEventListener('paste', e => {
  const s = e.target.id === 'r-text' ? e.clipboardData?.getData('text/plain') : '';
  if (s && readRecipe && /\n/.test(s.trim())) { e.preventDefault(); pasteRecipe(s); }
  if (e.target.id === 'hk-text') setTimeout(() => readHk(e.target.value));
});
document.addEventListener('input', e => {
  const id = e.target.id;
  if (id === 'a-q') { sheet.q = e.target.value; if (!sheet.q.trim()) sheet.scope = ''; sheet.max = 40; drawHits(); }
  else if (id === 'q') showAmount();
  else if (id.startsWith('x-')) sportPv();
  else if (id === 'sw-q') drawSwap();
  else if (e.target.dataset.g) { const n = numIn(e.target.value); if (n >= 0 && n !== null) recipe.grams[e.target.dataset.g] = n; else delete recipe.grams[e.target.dataset.g]; drawRecipe(false); }
  else if (id === 'r-n') recipe.n = e.target.value;
  else if (id === 'r-text') { recipe.text = e.target.value; clearTimeout(readTimer); readTimer = setTimeout(drawRecipe, 250); drawPick(); }
  else if (id === 'r-serves') { const n = numIn(e.target.value); recipe.serves = n > 0 ? n : null; drawRecipe(false); }
  else if (view.contains(e.target) && !['jump', 'dump'].includes(id)) { draft[id] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; if (id.startsWith('p-')) preview(); }
});
document.addEventListener('change', async e => {
  if (e.target.dataset.hk) { hkList[+e.target.dataset.hk].on = e.target.checked; return drawHk(); }
  if (e.target.id === 's-f' && e.target.files[0]) {
    const f = e.target.files[0]; e.target.value = ''; $('#s-t').textContent = '写真を調べています';
    try { const n = await Scan.photo(f); if (n) return foundJan(n); } catch (x) { console.error(x); }
    if ($('#s-t')) $('#s-t').textContent = '写真からバーコードを読み取れませんでした。まっすぐ大きく写すか、数字を入れてください。';
    return;
  } if (e.target.dataset.g) setTimeout(() => { if (!document.activeElement?.dataset?.g) drawRecipe(); }, 300); if (e.target.id === 'jump' && e.target.value && e.target.value <= today()) go(e.target.value); });
document.addEventListener('focusin', e => { if (e.target.matches('input[inputmode]')) e.target.select(); });
view.addEventListener('focusout', () => setTimeout(() => { if (pending) render(); }, 300));
[dlg, small].forEach(d => { let out = false; const off = e => { const r = d.getBoundingClientRect(); return e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
  d.addEventListener('pointerdown', e => { out = off(e); }); d.addEventListener('click', e => { if (out && off(e)) d.close(); }); d.addEventListener('close', () => { toastHost().append(toastBox); if (d === dlg) render(); }); });

document.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, kind = f.dataset.form, btn = $('.pri', f);
  btn.disabled = true;
  try {
    if (kind === 'jan') {
      const n = Scan.code($('#s-n').value); if (!n) return toast('バーコードの数字を確認してください（13桁か8桁）');
      await foundJan(n);
    } else if (kind === 'amount') {
      const q = qNow(); if (!q || q > 100) return toast('量を数字で入力してください');
      const { inSet, day, m: _, ms, ...x } = picked;
      if (sheet.forRecipe) { addToRecipe(x, q, _); small.close(); return; }
      if (sheet.forSet) {
        if (inSet) { build.items[x.id].q = q; small.close(); render(); return; }
        build.items.push(...spread(x, q).map(({ n, u, q, v, k }) => ({ n, u, q, v, k })));
        small.close(); drawAdd(); toast(`${x.n}をセットに入れました`); return;
      }
      if (x.id) { const m = +$('#q-meal').value; if (await save(() => patchDay(day, { items: { [x.id]: { q, m } } }), '変更しました')) small.close(); }
      else if (await addItems(spread({ ...x, id: x.s }, q), sheet.meal, day, `${x.n}を追加しました`)) { small.close(); drawHits(); }
    } else if (kind === 'hand') {
      const id = f.dataset.id, v = id ? [...mine.get(id).v] : zero(); let bad = false;
      f.querySelectorAll('[data-n]').forEach(i => { const n = i.value.trim() ? numIn(i.value) : 0; if (n == null || n < 0) bad = true; v[+i.dataset.n] = n; });
      if (bad) return toast('栄養素は0以上の数字で入力してください');
      const rec = { n: $('#h-n', f).value.trim(), u: $('#h-u', f).value.trim(), v, t: Date.now() };
      if (!rec.n) return toast('名前を入力してください');
      if (id) { if (await save(() => store.patch('foods', id, rec), '変更しました')) { small.close(); } return; }
      if (sheet.forSet) {
        let k = 'h:' + rec.n;
        if (sheet.jan) { const nid = uid(); if (!await save(() => store.patch('foods', nid, { ...rec, jan: sheet.jan }))) return; k = 'c:' + nid; sheet.jan = null; sheet.tab = 'find'; }
        build.items.push({ ...rec, q: 1, k }); f.reset(); drawAdd(); toast(`${rec.n}をセットに入れました`); return;
      }
      const nid = uid(), keep = !!sheet.jan || $('#h-keep').checked;
      if (sheet.jan) rec.jan = sheet.jan;
      if (await addItems([{ ...rec, q: 1, k: keep ? 'c:' + nid : 'h:' + rec.n }], sheet.meal, date, `${rec.n}を追加しました`)) { if (keep) await save(() => store.patch('foods', nid, rec)); f.reset(); if (sheet.jan) { sheet.jan = null; sheet.tab = 'find'; drawAdd(); } }
    } else if (kind === 'recipe') {
      if (!foods.length) { needFoods(); return toast('食品データを読み込んでいます。少し待ってから押してください'); }
      if (!recipe.n.trim()) return toast('料理の名前を入力してください');
      const n = recipe.n.trim(), c = cook(), id = recipe.id || uid();
      
      if (!c.done) return toast('材料と分量を入力してください');
      if (c.open) return toast(`計算に入っていない材料が${c.open}つあります。食品かグラム数を入れるか、その行を消してください`);
      document.activeElement.blur();
      const { text, serves, fix, grams } = recipe, v = c.one.map(a => +a.toFixed(3));
      if (await save(() => store.patch('foods', id, { n, u: '1人分', v, recipe: JSON.stringify({ text, serves: serves || c.serves, fix, grams }), t: Date.now() }), `${n}を${recipe.id ? '変更' : '登録'}しました`)) {
        if (build && !recipe.id) build.items.push({ n, u: '1人分', q: 1, v, k: 'c:' + id });
        recipe = null; render(); scrollTo(0, 0);
      }
    } else if (kind === 'build') {
      const n = $('#b-n').value.trim(), id = build.id || uid();
      if (!n) return toast('セットの名前を入力してください');
      if (!build.items.length) return toast('中身を1品以上選んでください');
      document.activeElement.blur();
      if (await save(() => store.patch('foods', id, setRec(n, build.items)), `${n}を${build.id ? '変更' : '登録'}しました`)) { build = null; delete draft['b-n']; render(); scrollTo(0, 0); }
    } else if (kind === 'set') {
      const xs = itemsOf(date).filter(x => x.m === +f.dataset.id), n = $('#s-n').value.trim();
      if (n && await save(() => store.patch('foods', uid(), setRec(n, xs)), `${n}をマイセットに登録しました`)) small.close();
    } else if (kind === 'sport') {
      const min = numIn($('#x-min').value); if (!min || min < 1 || min > 1440) return toast('時間を分で入力してください');
      const s = sportPv();
      if (await save(() => patchDay(date, { ex: { [uid()]: { n: s[0], min, k: burn(s[1], min, weightOn(date)), t: Date.now() } } }), `${s[0]}を追加しました`)) small.close();
    } else if (kind === 'weight') {
      const w = numIn($('#w-kg').value), ft = $('#w-fat').value.trim() ? numIn($('#w-fat').value) : null;
      if (!w || w < 25 || w > 250) return toast('体重はkgで入力してください（例 60.5）');
      if ($('#w-fat').value.trim() && !(ft >= 3 && ft <= 70)) return toast('体脂肪率は3〜70で入力してください');
      document.activeElement.blur();
      if (await save(() => saveWeight(date, { w, f: ft }), `${jp(date)}の体重を保存しました`)) { delete draft['w-kg']; delete draft['w-fat']; render(); if (days.has(today())) await save(() => patchDay(today(), {})); }
    } else if (kind === 'check') {
      const { rec, err, at } = readCheck(), old = check.id;
      $('#k-err').textContent = err || '';
      if (err) { $('#k-' + at).focus(); return toast(err); }
      document.activeElement.blur();
      if (await save(async () => { await store.patch('checks', rec.d, rec); if (old && old !== rec.d) await store.remove('checks', old); }, `${dateY(rec.d)}の結果を${old ? '変更' : '登録'}しました`)) { clearCheck(); render(); scrollTo(0, 0); }
    } else if (kind === 'profile') {
      const { p, err } = readProfile();
      if (err) { $('#p-err').textContent = err === 'empty' ? '空いている欄を数字で入力してください。' : err; return; }
      document.activeElement.blur();
      const first = !profile;
      if (await save(async () => { if (first) await saveWeight(today(), { w: p.start }); await store.patch('me', 'profile', p); }, first ? '目標を設定しました' : '変更を保存しました')) {
        for (const k in draft) if (k.startsWith('p-')) delete draft[k];
        if (days.get(today())) await save(() => store.patch('days', today(), goalOf(today())));
        if (first) location.hash = 'day'; scrollTo(0, 0); render();
      }
    }
  } finally { btn.disabled = false; }
});
addEventListener('hashchange', () => { document.activeElement?.blur?.(); scrollTo(0, 0); render(); });
new ResizeObserver(() => { drawWeight(); drawCharts(); }).observe(view);
let lastToday = today();
// 日付が変わったら、開いたままでも今日の画面に進める。入力中は終わるまで待つ。
const nextDay = () => { const t = today(); if (document.hidden || t === lastToday || dlg.open || small.open || !profile) return; if (date === lastToday) date = t; lastToday = t; render(); };
document.addEventListener('visibilitychange', nextDay); setInterval(nextDay, 30000); [dlg, small].forEach(d => d.addEventListener('close', nextDay));

// ---------- Googleログイン（GitHub版） ----------
const LOGIN_NG = { popup: 'ログインの小窓が開けませんでした。ブラウザの設定で、このサイトのポップアップを許可してください', closed: 'ログインが途中で閉じられました', scope: 'Googleドライブへの保存を許可すると使えます。もう一度ログインして、チェックを入れてください', offline: '通信を確認してください', broken: 'ドライブの記録ファイルが読めません。ファイルを書き換えていないか確認してください', unsent: 'まだドライブに送っていない記録があります。先に「いま同期する」を押してください' };
const loginError = e => { console.error(e); toast(e.code === 'other' ? `この端末は${e.message}の記録を使っています。同じアカウントでログインしてください` : LOGIN_NG[e.code] || 'Googleにつながりませんでした。もう一度お試しください'); };
const googleLogin = async () => { try { await store.login(); return true; } catch (e) { loginError(e); return false; } };
function loginView() {
  document.body.dataset.tab = 'sets'; $('#nav').hidden = true;
  view.innerHTML = `<section class="band" style="min-height:70vh;display:grid;align-content:center;gap:16px"><h1><svg class="lg2" role="img" aria-label="ロゴケン"><use href="#lg2"/></svg></h1><p>Googleでログインすると、スマホでもパソコンでも同じ記録を使えます。</p><p class="sub" style="color:inherit">記録は、あなたのGoogleドライブの中の、このアプリ専用の場所に保存します。ドライブのほかのファイルは見られません。</p><div><button type="button" class="pri" id="glogin">Googleでログイン</button></div><p class="sub"><a href="privacy.html" style="color:inherit">プライバシーポリシー</a></p></section>`;
  return new Promise(ok => { $('#glogin').onclick = e => once(e.currentTarget, async () => { if (await googleLogin()) ok(); }); });
}
const syncText = () => { const i = store.info(); return i.state === 'login' ? 'Googleとつなぎ直す' : i.state === 'wait' ? '未送信の記録があるか、通信できません。あとで自動で送ります' : ''; };
function showSync() { const b = $('#sync'), s = store.info().state; b.textContent = syncText(); b.hidden = s === 'ok'; b.disabled = s === 'wait'; if ($('#g-state')) $('#g-state').textContent = driveState(); }
const driveState = () => { const i = store.info(), t = i.at && new Date(i.at); return `${i.email || ''}　最後の同期 ${t ? `${t.getMonth() + 1}/${t.getDate()} ${t.getHours()}:${pad(t.getMinutes())}` : 'まだ'}`; };
$('#sync').onclick = e => once(e.currentTarget, async () => { if (await googleLogin()) toast('Googleドライブとつながりました'); }).then(showSync);

// ---------- 起動 ----------
const notice = m => { const n = $('#notice'); n.textContent = m || ''; n.hidden = !m; };
const lost = e => { console.error(e); notice('記録とのつながりが切れました。ページを開き直してください。'); };
async function boot(old) {
  if (old?.date) { date = old.date; draft = old.draft || {}; build = old.build || null; check = old.check || null; recipe = old.recipe || null; }
  window.claude?.hot?.snapshot(() => ({ date, draft, build, recipe, check }));
  const slow = setTimeout(() => notice('記録の読み込みに時間がかかっています。通信を確認してください。'), 10000);
  try {
    const [m, br, s] = await Promise.all([get('menus.json'), get('brands.json'), Store.open()]);
    menus = m.map(([n, y, u, cat, v]) => ({ n, u, cat, q: 1, v, k: 'm:' + n, s: norm(n + ' ' + y) })); menus.byKey = new Map(menus.map(x => [x.k, x]));
    brands = br.flatMap(brandItems); brands.byKey = new Map(brands.map(x => [x.k, x]));
    store = s;
  } catch (e) { console.error(e); clearTimeout(slow); view.innerHTML = '<p class="wait">データを読み込めませんでした。ページを開き直してください。</p>'; return; }
  if (!store) { clearTimeout(slow); view.innerHTML = '<p class="wait">記録の保存先につながりません。claude.aiにログインしてから開いてください。</p>'; return; }
  if (store.place === 'drive') { clearTimeout(slow); notice(''); if (store.needLogin()) await loginView(); $('#sync').hidden = false; store.onState(showSync); }
  const live = cached => { if (!cached) { clearTimeout(slow); notice(''); } };
  store.watch('me', null, (rows, cached) => { profile = rows.find(r => r.id === 'profile')?.data || null; if (profile || !cached) ready.me = true; live(cached); render(); }, lost);
  store.watch('days', oldest, rows => { const seen = new Set(rows.map(r => r.id)); for (const k of days.keys()) if (k >= oldest && !seen.has(k)) days.delete(k); rows.forEach(r => days.set(r.id, r.data)); render(); }, lost);
  store.watch('weights', null, rows => { for (const k in weights) delete weights[k]; rows.forEach(r => weights[r.id] = r.data.days); render(); }, lost);
  store.watch('checks', null, rows => { checks.clear(); rows.forEach(r => checks.set(r.id, r.data)); render(); }, lost);
  store.watch('foods', null, rows => { mine.clear(); rows.forEach(r => mine.set(r.id, r.data)); if (dlg.open && sheet.tab === 'mine') drawHits(); render(); }, lost);
}
// GitHub版では、一度読んだアプリの部品を端末に残し、次からは通信せずに開く。
if (!window.claude?.use && GOOGLE_CLIENT_ID && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.error);
window.claude?.hot?.ready ? claude.hot.ready(boot) : boot(window.claude?.hot?.data);
}
