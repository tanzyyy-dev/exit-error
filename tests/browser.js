import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { preview } from "vite";
const server = await preview({ preview: { host: "127.0.0.1" } });
try {
  for (const mobile of [false, true]) {
    const browser = await (mobile ? webkit : chromium).launch({
      headless: true,
      ...(mobile && process.env.WK ? { executablePath: process.env.WK } : {}),
    });
    try {
      const page = await browser.newPage({
        viewport: mobile
          ? { width: 402, height: 874 }
          : { width: 1280, height: 800 },
        hasTouch: mobile,
        isMobile: mobile,
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(
        process.env.STANDALONE
          ? new URL("../dist/EXIT-ERROR.html", import.meta.url).href
          : server.resolvedUrls.local[0],
      );
      const snap = (name) =>
        page.screenshot({
          path: "output/playwright/" + name + ".png",
          timeout: 5000,
        });
      await page.waitForTimeout(750);
      await snap(mobile ? "phone" : "start");

      if (!mobile) {
        await page.mouse.move(620, 400);
        await page.mouse.down();
        await page.mouse.move(586, 600);
        await page.waitForTimeout(600);
        await snap("aim");
      } else await page.touchscreen.tap(200, 400);
      await page.evaluate(() => {
        window.times = [];
        function tick(t) {
          times.push(t);
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
      for (let i = 0; i < 3; i++) {
        if (!mobile) {
          if (i) {
            await page.mouse.move(620, 400);
            await page.mouse.down();
            await page.mouse.move(586, 600);
          }
          await page.mouse.up();
        } else {
          await page.locator("canvas").evaluate((el) => {
            for (const [type, x, y] of [
              ["pointerdown", 200, 430],
              ["pointermove", 166, 630],
              ["pointerup", 166, 630],
            ]) {
              el.dispatchEvent(
                new PointerEvent(type, {
                  pointerId: 1,
                  pointerType: "touch",
                  clientX: x,
                  clientY: y,
                  bubbles: true,
                }),
              );
            }
          });
        }
        if (i < 2)
          await page.waitForFunction(
            (m) => parseInt(document.querySelector("strong").textContent) <= m,
            i ? 25 : 42,
            { timeout: 8000 },
          );
      }
      await page.locator("section").waitFor({ timeout: 8000 });

      console.log(
        mobile ? "webkit" : "chromium",
        await page.evaluate(() => {
          const gl = document.querySelector("canvas").getContext("webgl2");
          const ext = gl.getExtension("WEBGL_debug_renderer_info");
          return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown";
        }),
        "result",
        await page.locator("section").innerText(),
        await page.evaluate(
          () => (1000 * (times.length - 1)) / (times.at(-1) - times[0]),
        ),
      );
      await snap(mobile ? "phone-win" : "win");
      await page.locator("#again").click();
      await page.waitForTimeout(450);
      assert.equal(await page.locator("#shots").innerText(), "00");
      if (!mobile) {
        await page.setViewportSize({ width: 820, height: 1180 });
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true });
        for (const [type, x, y] of [
          ["touchStart", 410, 480],
          ["touchMove", 348, 605],
          ["touchEnd"],
        ]) {
          await cdp.send("Input.dispatchTouchEvent", {
            type,
            touchPoints: x ? [{ x, y }] : [],
          });
          if (type === "touchMove") {
            await page.waitForTimeout(550);
            await snap("tablet");
          }
        }
        await page.waitForFunction(
          () => document.querySelector("#shots").textContent === "01",
          null,
          { timeout: 3000 },
        );
        await page.waitForTimeout(900);
        await snap("touch");
      }
      if (mobile) {
        await page.setViewportSize({ width: 874, height: 402 });
        await page.waitForTimeout(650);
        await snap("landscape");
      }
      await page.locator("#reset").click();
      await page.waitForFunction(
        () => document.querySelector("strong").textContent === "59m",
        null,
        { timeout: 3000 },
      );
      await page.locator("#help").click();
      await page.locator("#close").click();
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
    }
  }
} finally {
  await server.close();
}
