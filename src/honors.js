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
export function loadStats(raw) {
  let saved;
  try {
    saved = JSON.parse(raw);
  } catch {}
  return Object.fromEntries(
    [
      "wins",
      "aces",
      "run",
      "bestRun",
      "combo",
      "links",
      "rings",
      "full",
      "art",
    ].map((k) => [
      k,
      Number.isSafeInteger(saved?.[k]) && saved[k] > 0 ? saved[k] : 0,
    ]),
  );
}
export function updateStats(stats, event) {
  const locked = titles.filter(([k, n]) => stats[k] < n);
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
