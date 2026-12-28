import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "screenshots";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const [width, height] of [
    [1440, 900],
    [1280, 720],
    [390, 844],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 700,
      isMobile: width < 700,
    });
    const errors = [];
    p.on("pageerror", (e) => {
      console.log(e);
      errors.push(e.message);
    })
      .on("console", (m) => {
        if (m.type() === "error") {
          console.log(m.text());
          errors.push(m.text());
        }
      })
      .on("response", (r) => {
        if (r.status() >= 400) errors.push(r.url());
      })
      .on("requestfailed", (r) => errors.push(r.url()));
    p.setDefaultTimeout(120000);
    await p.goto(process.env.URL || "http://localhost:3400/Agromax/#bas", {
      waitUntil: "networkidle",
    });
    await p.waitForSelector(".studio.on canvas", { timeout: 45000 });
    const shot = async (name) => {
      await p.waitForTimeout(450);
      const state = await p.evaluate(() => [
        document.body.scrollWidth,
        document.body.scrollHeight,
        { ...document.querySelector(".studio canvas").dataset },
      ]);
      console.log(width, name, state, errors);
      assert.equal(state[0], width);
      await p.screenshot({ path: out + "/" + width + "-" + name + ".png" });
    };
    await p.waitForTimeout(1800);
    await shot("acilis");
    if (width === 1440 && !process.env.SHORT) {
      async function drag(x, y, X, Y) {
        await p.mouse.move(x, y);
        await p.mouse.down();
        await p.mouse.move(X, Y, { steps: 2 });
        await p.waitForTimeout(1200);
      }
      const reset = async () => {
        await p.dispatchEvent(".reset", "click");
        await p.waitForFunction(
          () =>
            document.querySelector(".studio canvas").dataset.drone === "rest",
          {},
          { timeout: 120000 },
        );
      };
      await drag(250, 636, 492, 198);
      await shot("yuksek");
      await p.mouse.up();
      await shot("donus");
      await p.waitForFunction(
        () => document.querySelector(".studio canvas").dataset.drone === "rest",
        null,
        { timeout: 120000 },
      );
      await shot("inis");
      await drag(250, 636, 730, 580);
      await p.mouse.up();
      await p.waitForSelector(".telemetry.show");
      await p.waitForTimeout(1000);
      await shot("analiz");
      await reset();
      await drag(1188, 704, 1195, 482);
      await p.mouse.up();
      await p.waitForFunction(
        () => +document.querySelector(".studio canvas").dataset.lean >= 74,
      );
      await p.waitForTimeout(1200);
      await shot("muhur");
      await drag(250, 636, 275, 487);
      await p.mouse.up();
      await p.waitForTimeout(1200);
      await shot("duvar");
    }
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await browser.close();
}
