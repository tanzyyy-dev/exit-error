import { solutions, circuit } from "./inputs.js";
// Drive the offline build through the public pointer controls. Advance the
// animation clock explicitly so crossing windows are reproducible on slow GPUs.
import { chromium, webkit } from "playwright";
import { course } from "../src/course.js";
import assert from "node:assert/strict";
const browser = await (process.env.WK ? webkit : chromium).launch(
  process.env.WK ? { executablePath: process.env.WK } : {},
);
try {
  const page = await browser.newPage({
    viewport: { width: 402, height: 874 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  await page.addInitScript(() => {
    let clock = 1000,
      queue = [];
    window.requestAnimationFrame = (cb) => queue.push(cb);
    window.advance = (frames, delta) => {
      for (let i = 0; i < frames; i++) {
        clock += delta;
        const q = queue;
        queue = [];
        for (const fn of q) fn(clock);
      }
    };
  });
  await page.goto(new URL("../dist/EXIT-ERROR.html", import.meta.url).href);
  const click = (selector) =>
    page.evaluate((s) => document.querySelector(s).click(), selector);
  const advance = (n, d = 1000 / 15) =>
    page.evaluate(([n, d]) => window.advance(n, d), [n, d]);
  const snap = (name) =>
    page.screenshot({
      path: "output/playwright/tour-" + name + ".png",
      timeout: 5000,
    });
  await snap("title");
  await click("#challenge");
  await snap("menu");
  assert.equal(
    await page
      .locator("#courses .close:visible, #courses .home:visible")
      .count(),
    1,
  );
  assert.equal(
    await page.locator("#courses .close").textContent(),
    "タイトルに戻る",
  );
  await click("#list button:last-child");
  assert.ok(await page.locator("#depart").isDisabled());
  assert.equal(await page.locator("#stopName").innerText(), "非常口");
  await click("#courses .close");
  assert.ok(await page.locator("#launch").isVisible());
  await click("#challenge");
  await click("#list button");
  await click("#depart");
  const drag = async (x, y) => {
    await page.mouse.move(200, 345);
    await page.mouse.down();
    await page.mouse.move(200 - x * 160.8, 345 + y * 160.8);
  };
  for (let i = 1; i <= 10; i++) {
    const [delay, r] = solutions[i - 1],
      m = course(i).machines[0],
      a = Math.atan2(m.x, 2 - m.z);
    await advance(1, 1);
    await drag(r * Math.sin(a), r * Math.cos(a));
    if (delay) await advance(delay * 4, 1000 / 24);
    else await advance(1, 1);
    await snap(i + "-aim");
    await page.mouse.up();
    for (let n = 0; n < 22; n++) {
      await advance(15);
      if (n === 0 || n === 2 || (i === 1 && n >= 5)) await snap(i + "-" + n);
      if (await page.evaluate(() => !document.querySelector("section").hidden))
        break;
      if (
        await page.evaluate(
          () => document.querySelector("#shots").textContent !== "♥♥♥",
        )
      )
        break;
    }
    console.log(
      i,
      await page.locator("#level").textContent(),
      await page.locator("#toast").textContent(),
    );
    if (i === 1) await page.waitForTimeout(520);
    await snap(i + "-result");
    assert.ok(await page.locator("section").isVisible());
    if (i === 1) {
      await click("#replay");
      await advance(26);
      await snap("replay");
      await advance(150);
      assert.ok(await page.locator("#stop").isHidden());
    }
    if (i !== 10) await click("#next");
  }
  await page.waitForTimeout(2900);
  await advance(2);
  await page.waitForTimeout(3900);
  await advance(2);
  await snap("ending");
  await click("#ending .home");
  await click("#gallery");
  await snap("museum");
  assert.equal(await page.locator("#wall canvas:not(.locked)").count(), 10);
  await click("#museum .close");
  await click("#challenge");
  await click("#list button");
  await click("#depart");
  for (let i = 0; i < 3; i++) {
    await drag(0.72, 0.26);
    await page.mouse.up();
    await advance(55);
    if (i === 0) {
      await click("#stage");
      await snap("paused");
      assert.ok(await page.locator("#courses .home").isVisible());
      assert.equal(
        await page.locator("#courses .close").textContent(),
        "プレイを続ける",
      );
      await click("#courses .close");
      await advance(2);
      assert.equal(await page.locator("#shots").textContent(), "♥♥");
    }
  }
  assert.ok(await page.locator("#lost").isVisible());
  await click("#continue");
  await advance(2);
  assert.equal(await page.locator("#shots").textContent(), "♥♥♥");
  await click("#stage");
  await click("#courses .home");
  await click("#start");
  await advance(2);
  await drag(-0.146, 1.04);
  await page.mouse.up();
  await advance(130);
  assert.ok(await page.locator("section").isVisible());
  await page.waitForTimeout(550);
  await snap("free-result");
  assert.equal(await page.locator("section .primary:visible").count(), 1);
  await click("#bestClip");
  await advance(40);
  await snap("highlight");
  await advance(120);
  assert.ok(await page.locator("#stop").isHidden());
  await click("section .home");
  await page.reload();
  await click("#gallery");
  await click("#sort");
  await click("#photos article button");
  await snap("favorite");
  await click("#photos article button:last-child");
  await page.locator("#export img").evaluate(async (img) => {
    if (!img.src) await new Promise((resolve) => (img.onload = resolve));
    await img.decode();
    if (img.naturalWidth !== 1080) throw Error("font/card");
  });
  assert.equal(await page.locator("#wall canvas:not(.locked)").count(), 10);
  assert.equal(await page.locator("#dismiss").textContent(), "美術館に戻る");
  await click("#dismiss");
  await click("#museum .close");
  await click("#start");
  await advance(1);
  for (const [i, [x, z, ticks]] of circuit.entries()) {
    await drag(x, -z);
    await page.mouse.up();
    await advance(Math.floor(ticks / 6), 50);
    if (ticks % 6) await advance(1, ((ticks % 6) * 1000) / 120);
    if (i === 8) await snap("max");
  }
  await advance(30);
  await snap("max-result");
  assert.match(await page.locator("section").innerText(), /9 RINGS/);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
