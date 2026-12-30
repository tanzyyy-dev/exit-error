// Titles derive from lifetime bests, so changing a label never loses an unlock.
export const titles = [
  ["wins", 1, "定時退社", "初めて帰還"],
  ["aces", 1, "一投入魂", "ホールインワン"],
  ["bestRun", 3, "非常口の常連", "3回連続ホールインワン"],
  ["bestRun", 5, "誘導灯いらず", "5回連続ホールインワン"],
  ["bestRun", 10, "標識の申し子", "10回連続ホールインワン"],
  ["combo", 5, "反発期", "5コンボ"],
  ["combo", 20, "着地拒否", "20コンボ"],
  ["combo", 50, "床は都市伝説", "50コンボ"],
  ["combo", 100, "物理法則の退職届", "100コンボ"],
  ["links", 100, "跳ねる公務員", "累計100コンボ分の連鎖"],
  ["rings", 50, "輪の収集家", "累計50リング"],
  ["full", 1, "寄り道の達人", "全リングを集めて帰還"],
  ["art", 95, "標識美術館入り", "芸術点95以上"],
  ["wins", 30, "避難訓練の先生", "累計30回帰還"],
];
function milestones(key, unit, values, names, secret = false) {
  names
    .split(" ")
    .forEach((name, i) =>
      titles.push([key, values[i], name, unit.replace("#", values[i]), secret]),
    );
}
milestones("wins", "累計#回帰還", [100, 500], "帰宅のプロ 非常口勤務歴10年");
milestones(
  "level",
  "Lv.#に到達",
  [1, 3, 5, 6, 8, 9],
  "はじめての弾性 ゴム人間見習い ゴムの申し子 弾性限界突破 人型引退 完全なる非常事態",
);
milestones(
  "speed",
  "秒速#mを突破",
  [36, 48, 60],
  "ぴゅんぴゅん 音速退社 物理エンジンの天敵",
);
milestones(
  "bounces",
  "反発を累計#回",
  [10, 50, 200, 500],
  "壁との親交 都市型ピンボール 反発係数の反抗期 永久機関",
);
milestones(
  "altitude",
  "高度#mに到達",
  [20, 35, 50],
  "床アレルギー 重力との不仲 航空法を確認中",
);
milestones(
  "combo",
  "#コンボ",
  [10, 30, 75],
  "連鎖反応の申し子 人間ピンボール 超弾性コンボ",
);
milestones(
  "spin",
  "一投で合計#回転",
  [3, 9, 18, 35],
  "首都高スピン 空中大回転 空中ヨガ講師 全身むち打ち",
);
milestones(
  "length",
  "腰から手足・頭まで#m",
  [3, 5, 7, 9],
  "伸びすぎ注意 びろろ〜ん ゴムの限界 手足の所在不明",
);
milestones(
  "snaps",
  "フックから累計#回発射",
  [1, 10, 50],
  "人間パチンコ 胴体の有給休暇 身長測定不能",
);
milestones(
  "inverted",
  "逆さで#回帰還",
  [1, 5, 20],
  "逆さま出勤 逆立ち退社 人型という概念",
);
milestones(
  "art",
  "芸術点#以上",
  [70, 85, 100],
  "前衛的避難 標識界のピカソ 芸術は爆発だ",
);
milestones("beauty", "綺麗さ#以上", [40, 60], "看板デザイン担当 正常な異常");
milestones(
  "abstract",
  "綺麗さ10以下で#回帰還",
  [1, 10],
  "誰がこの看板を許可した 人類には早すぎた標識",
);
milestones(
  "photos",
  "記念写真を#回開く",
  [1, 10, 50],
  "非常口写真家 珍ポーズ収集家 巡回展開催",
);
milestones(
  "shots",
  "一つの街で#投",
  [10, 25, 50, 100],
  "帰る気ありますか？ 残業確定 終電を逃した人 有給消化中",
);
milestones("back", "後方へ累計#投", [3, 20], "方向音痴 逆方向の天才");
milestones(
  "fails",
  "一投勝負で累計#回失敗",
  [1, 10, 30, 100],
  "もう一度だけ 床掃除担当 壁との関係が悪化 失敗の専門家",
);
milestones("attempts", "一投勝負に挑戦", [1], "初めての一発勝負");
milestones(
  "cleared",
  "ステージ#帰還",
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  "トイレに直行 着替えは一瞬 横断歩道の優等生 泳げるゴム人間 人力自転車 スロープの達人 手荷物扱い 本日のおすすめ 雪山の軟体生物 おかえりなさい",
);
milestones(
  "sweep",
  "01から失敗なしで#面連続",
  [3, 6, 10],
  "残機いらず ピタゴラスの申し子 奇跡の10連続",
);
milestones("perfect", "初投クリアした面数 #", [10], "完璧なるピクトグラム");
for (const [key, name, description] of [
  ["lastLife", "崖っぷちの標識", "最後の1機で帰還"],
  ["elastic", "バインバイン", "Lv.9で10コンボ"],
  ["backWin", "後ろ向きな成功", "後方発射から帰還"],
  ["ricochet", "非常識反射", "一投で反発球とフックを体験"],
  ["nakedAce", "抜け道の達人", "リングなしで一投帰還"],
  ["twist", "帰宅困難芸術家", "逆さで芸術点95以上"],
])
  titles.push([key, 1, name, description, true]);
export function loadStats(raw) {
  let saved;
  try {
    saved = JSON.parse(raw);
  } catch {}
  return Object.fromEntries(
    [...new Set(titles.map((t) => t[0])), "mask", "run"].map((k) => [
      k,
      Number.isSafeInteger(saved?.[k]) && saved[k] > 0 ? saved[k] : 0,
    ]),
  );
}
export function updateStats(stats, event) {
  const locked = titles.filter(([k, n]) => stats[k] < n);
  for (const [key, value] of Object.entries(event.best || {}))
    stats[key] = Math.max(stats[key], Math.floor(value));
  for (const key of event.add || []) stats[key]++;
  if (event.clear) {
    stats.cleared = Math.max(stats.cleared, event.clear);
    if (event.lives === 1) stats.lastLife = 1;
    if (event.lives === 3) stats.mask |= 1 << (event.clear - 1);
    stats.perfect = stats.mask.toString(2).split("1").length - 1;
  }
  if (event.combo) {
    stats.combo = Math.max(stats.combo, event.combo);
    stats.links++;
    if (event.ring) stats.rings++;
  }
  if (event.win) {
    stats.wins++;
    stats.run = event.ace ? stats.run + 1 : 0;
    if (event.ace) stats.aces++;
    stats.bestRun = Math.max(stats.bestRun, stats.run);
    stats.art = Math.max(stats.art, event.art);
    if (event.full) stats.full++;
  }
  if (event.miss) stats.run = 0;
  return locked.filter(([k, n]) => stats[k] >= n);
}
