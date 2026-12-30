import { placard } from "./signs.js";
import { printCard } from "./result.js";
const key = "exit-error-exhibits-v1";
let photos = [],
  sort = false;
try {
  const data = JSON.parse(localStorage.getItem(key));
  if (Array.isArray(data))
    photos = data.filter((p) => p?.points?.length === 11).slice(0, 40);
} catch {}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(photos));
  } catch {}
}
export function collect(result, seed, combo) {
  photos.unshift({ ...result, seed, combo });
  if (photos.length > 40) {
    const i = photos.findLastIndex((p) => !p.favorite);
    photos.splice(i, 1);
  }
  save();
}
export function wall(el, count) {
  el.replaceChildren();
  for (let i = 1; i <= 10; i++) {
    const c = placard(i, i <= count, 0, undefined, 0.25);
    c.style.animationDelay = i * 0.21 + "s";
    if (i > count) c.classList.add("locked");
    el.append(c);
  }
}
export function exhibit(count, open) {
  const museum = document.querySelector("#museum"),
    list = museum.querySelector("#photos"),
    button = museum.querySelector("#sort");
  wall(museum.querySelector("#wall"), count);
  function populate() {
    button.textContent = sort ? "新着順に戻す" : "芸術点順に並べる";
    list.textContent = photos.length
      ? ""
      : "フリーで帰還すると、ここに看板が飾られます。";
    for (const p of [...photos].sort(
      (a, b) =>
        Number(!!b.favorite) - Number(!!a.favorite) ||
        (sort ? b.art - a.art : 0),
    )) {
      const article = document.createElement("article"),
        label = document.createElement("div"),
        thumb = printCard(p, p.seed, 0.2),
        fav = document.createElement("button"),
        png = document.createElement("button");
      label.textContent =
        "STAGE " +
        p.seed +
        "　" +
        p.shots +
        "投　Lv." +
        p.rings +
        "　" +
        p.combo +
        " COMBO\n綺麗さ " +
        p.beauty +
        "　芸術点 " +
        p.art +
        "\n" +
        p.comment;
      fav.textContent = p.favorite ? "★ お気に入り" : "☆ 登録";
      fav.onclick = () => {
        p.favorite = !p.favorite;
        save();
        populate();
      };
      png.textContent = "PNG";
      png.onclick = () => open(p);
      article.append(thumb, label, fav, png);
      list.append(article);
    }
  }
  button.onclick = () => {
    sort = !sort;
    populate();
  };
  populate();
  museum.showModal();
}
