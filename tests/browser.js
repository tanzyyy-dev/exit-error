import { readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { generate } from "../src/world.js";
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
      await page.addInitScript(() => {
        const connect = AudioNode.prototype.connect;
        AudioNode.prototype.connect = function (target, ...args) {
          if (target === this.context.destination && !window.meter) {
            const meter = this.context.createAnalyser();
            connect.call(this, meter);
            window.meter = meter;
            window.peak = 0;
            const data = new Float32Array(meter.fftSize);
            setInterval(() => {
              meter.getFloatTimeDomainData(data);
              for (const x of data)
                window.peak = Math.max(window.peak, Math.abs(x));
            }, 40);
          }
          return connect.call(this, target, ...args);
        };
      });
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
      await page.locator("#start").waitFor();
      await snap(mobile ? "phone-launch-screen" : "launch-screen");
      assert.equal(await page.evaluate(() => !!window.meter), false);
      if (mobile) await page.locator("#start").tap();
      else await page.locator("#start").click();
      await page.waitForTimeout(450);
      assert.equal(await page.locator("#intro").isVisible(), true);
      assert.equal(await page.locator("#shots").textContent(), "00");
      assert.ok(
        await page.evaluate(
          () => window.meter?.context.state === "running" && window.peak > 0.01,
        ),
      );
      await snap(mobile ? "phone-intro" : "intro");
      // The two startup tones have ended. Check the score before the first drag.
      await page.evaluate(() => {
        window.peak = 0;
      });
      await page.waitForTimeout(420);
      const introPeak = await page.evaluate(() => window.peak);
      console.log("intro music peak", introPeak);
      assert.ok(introPeak > 0.005 && introPeak < 1);
      await page.locator("#intro").waitFor({ state: "hidden", timeout: 8000 });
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
          await page.locator("body > canvas").evaluate((el) => {
            for (const [type, x, y] of [
              ["pointerdown", 200, 430],
              ["pointermove", 172, 596],
              ["pointerup", 172, 596],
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
          const gl = document
            .querySelector("body > canvas")
            .getContext("webgl2");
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
      const peak = await page.evaluate(() => window.peak);
      console.log("audio peak", peak);
      assert.ok(peak > 0.01 && peak < 1);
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
      await page.locator("#music").click();
      assert.match(await page.locator("#music").innerText(), /OFF/);
      await page.locator("#music").click();
      await page.locator("#close").click();
      await page.locator("#audio").click();
      assert.equal(
        await page.locator("#audio").getAttribute("aria-pressed"),
        "false",
      );
      await page.locator("#audio").click();
      if (mobile) {
        await page.setViewportSize({ width: 402, height: 874 });
        await page.waitForTimeout(450);
      }
      await page.locator("#reset").click();
      await page.waitForTimeout(500);
      await page.mouse.move(360, 400);
      await page.mouse.down();
      await page.mouse.move(35, 400);
      await page.mouse.up();
      await page.waitForFunction(
        () => document.querySelector("#toast").textContent.includes("BOING!"),
        null,
        { timeout: 5000 },
      );
      await snap(mobile ? "phone-rail" : "rail");
      await page.locator("#reset").click();
      await page.waitForTimeout(600);
      await page.mouse.move(200, 240);
      await page.mouse.down();
      await page.mouse.move(200, 570);
      await page.waitForTimeout(500);
      assert.match(await page.locator("#hint").innerText(), /185%/);
      await snap(mobile ? "phone-power" : "power");
      await page.mouse.up();
      await page.waitForTimeout(720);
      await snap(mobile ? "phone-launch" : "launch");
      await page.locator("#stage").click();
      await page.locator("#retry").click();
      await page.waitForTimeout(450);
      const x = mobile ? 200 : 600,
        y = mobile ? 400 : 360;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 24, y + 168 * (mobile ? 1 : 1.16));
      await page.mouse.up();
      await page.waitForFunction(
        () => document.querySelector("#count").textContent === "2/9",
        null,
        { timeout: 6000 },
      );
      await page.waitForTimeout(300);
      await snap(mobile ? "phone-wobble" : "wobble");
      await page.locator("#show").waitFor({ timeout: 10000 });
      await page.waitForTimeout(900);
      await snap(mobile ? "phone-show" : "show");
      await page.locator("section").waitFor();
      assert.match(await page.locator("section").innerText(), /1 SHOT/);
      await snap(mobile ? "phone-ace" : "ace");
      const activate = (selector) =>
        mobile ? page.locator(selector).tap() : page.locator(selector).click();
      await activate("#save");
      const image = page.locator("#export img");
      await image.evaluate((img) => img.decode());
      assert.deepEqual(
        await image.evaluate((img) => [img.naturalWidth, img.naturalHeight]),
        [1080, 1260],
      );
      await snap(mobile ? "phone-export" : "export");
      const download = page.waitForEvent("download", { timeout: 5000 });
      await activate("#download");
      assert.match(
        (await download).suggestedFilename(),
        /^EXIT-ERROR-00000-\d+pt\.png$/,
      );
      await activate("#dismiss");
      const path =
        "output/playwright/" + (mobile ? "phone-card" : "card") + ".png";
      await (await download).saveAs(path);
      const png = await readFile(path);
      assert.equal(png.readUInt32BE(16), 1080);
      assert.equal(png.readUInt32BE(20), 1260);
      const clock = await page.evaluateHandle(() => window.meter.context);
      const next = page.locator("section .shuffle");
      if (mobile) await next.tap();
      else await next.click();
      await page.waitForFunction(
        () =>
          document
            .querySelector("#stage")
            ?.textContent.match(/STAGE (?!00000)\d{5}/),
        null,
        { timeout: 8000 },
      );
      await page.waitForTimeout(500);
      await snap(mobile ? "phone-shuffle" : "shuffle");
      // Sample the new city's music before any further gesture, after the fanfare.
      await page.evaluate(() => {
        window.peak = 0;
      });
      await page.waitForTimeout(850);
      const musicPeak = await page.evaluate((ctx) => {
        if (ctx !== window.meter.context || ctx.state !== "running") return 0;
        return window.peak;
      }, clock);
      assert.ok(musicPeak > 0.005 && musicPeak < 1);
      console.log("next city music peak", musicPeak);
      console.log("ace + shuffle", await page.locator("#stage").innerText());
      const id = Number(new URL(page.url()).hash.slice(7));
      const stage = generate(id);
      const [gx, , gz] = stage.goal;
      assert.ok(Math.hypot(gx - 10, gz + 56) >= 13);
      const angle = Math.atan2(gx, 2 - gz);
      const pull = mobile ? 284 : 325;
      await page.mouse.move(x, 220);
      await page.mouse.down();
      await page.mouse.move(
        x - Math.sin(angle) * pull,
        220 + Math.cos(angle) * pull,
      );
      await page.waitForTimeout(450);
      await snap(mobile ? "phone-bank" : "bank");
      await page.mouse.up();
      await page.waitForFunction(
        () => document.querySelector("#toast").textContent.includes("ドカン"),
        null,
        { timeout: 5000 },
      );
      await page.locator("#stage").click();
      await page.locator("#retry").click();
      await page.waitForTimeout(400);
      const length = mobile ? 165 : 190;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x - (length * stage.rings[0][0]) / 14, y + length);
      await page.mouse.up();
      await page.locator("section").waitFor({ timeout: 13000 });
      assert.match(await page.locator("section").innerText(), /1 SHOT/);
      await snap(mobile ? "phone-relay" : "relay");
      await page.locator("#honors").click();
      assert.match(
        await page.locator("#records").innerText(),
        /ホールインワン 2 回/,
      );
      assert.ok((await page.locator("#badges .earned").count()) >= 2);
      await snap(mobile ? "phone-titles" : "titles");
      await page.locator("#resume").click();
      await page.reload();
      await page.locator("#startAudio").click();
      assert.equal(
        await page.locator("#startAudio").getAttribute("aria-pressed"),
        "false",
      );
      await page.reload();
      await page.locator("#start").click();
      assert.equal(
        await page.locator("#audio").getAttribute("aria-pressed"),
        "false",
      );
      assert.equal(await page.evaluate(() => !!window.meter), false);
      await page.locator("#honors").click();
      assert.match(
        await page.locator("#records").innerText(),
        /ホールインワン 2 回/,
      );
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
    }
  }
} finally {
  await server.close();
}
