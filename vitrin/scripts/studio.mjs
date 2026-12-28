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
    // Hold the first mid-flight frame for the screenshot, without moving the drone.
    if (width === 1440)
      await p.addInitScript(() => {
        const raf = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = (fn) =>
          raf(function step(t) {
            const state = document.querySelector(".studio canvas")?.dataset;
            if (
              window.captureArc &&
              state?.drone === "returning" &&
              Number(state.x) < -0.9
            ) {
              window.paused = true;
              raf(step);
            } else fn(t);
          });
      });
    await p.goto(process.env.URL || "http://localhost:3400/Agromax/#bas", {
      waitUntil: "networkidle",
    });
    await p.waitForSelector(".studio.on canvas", { timeout: 45000 });
    const state = () =>
      p.evaluate(() => ({
        ...document.querySelector(".studio canvas").dataset,
        opacity: getComputedStyle(document.querySelector(".lead")).opacity,
        card: document.querySelector(".telemetry").classList.contains("show"),
        width: document.body.scrollWidth,
        page: document.body.scrollHeight,
      }));
    async function shot(name) {
      await p.waitForTimeout(550);
      const data = await state();
      console.log(width, name, JSON.stringify(data));
      assert.equal(data.width, width);
      await p.screenshot({ path: out + "/" + width + "-" + name + ".png" });
      return data;
    }
    const wait = async (key, value) =>
      p.waitForFunction(
        ([key, value]) =>
          document.querySelector(".studio canvas").dataset[key] === value,
        [key, value],
        { polling: 250 },
      );
    async function drag(x, y, tx, ty) {
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(tx, ty, { steps: 2 });
      await p.waitForTimeout(900);
    }
    await wait("drone", "rest");
    await p.waitForTimeout(1500);
    await shot("acilis");
    if (width === 1440 && !process.env.SHORT) {
      await drag(1250, 276, 1350, 220);
      assert(Math.abs(+(await shot("sarsilma")).tilt) > 0.1);
      await p.mouse.up();
      await wait("tilt", "0.000");
      await p.mouse.click(1250, 276);
      await wait("satellite", "on");
      assert((await shot("spektral")).card);
      await p.mouse.click(1250, 276);
      await wait("satellite", "off");
      assert(!(await state()).card);
      await drag(250, 636, 834, 505);
      const d = await shot("gecis");
      assert(!d.card && d.drone === "drag" && +d.x > 0.8);
      await p.evaluate(() => (window.captureArc = true));
      await p.mouse.up();
      await p.waitForFunction(() => window.paused, null, { polling: 200 });
      await wait("drone", "returning");
      assert(!(await shot("donus")).card);
      await p.evaluate(() => (window.captureArc = false));
      await wait("drone", "rest");
      const rest = await shot("inis");
      assert(rest.opacity === "1" && !rest.card);
      await drag(1188, 704, 730, 496);
      await shot("parsel");
      await p.mouse.up();
      await wait("seal", "rest");
      assert.equal(+(await shot("masa")).groundGap, 0);
      await p.dispatchEvent(".reset", "click");
      await wait("seal", "rest");
      await drag(1188, 704, 1195, 482);
      await p.mouse.up();
      await wait("lean", "75");
      await p.waitForFunction(
        () => {
          const d = document.querySelector(".studio canvas").dataset;
          return +d.groundGap === 0 && +d.wallGap === 0;
        },
        null,
        { polling: 300 },
      );
      await drag(250, 636, 275, 551);
      await p.mouse.up();
      await wait("drone", "wall_lean");
      await p.waitForFunction(
        () => getComputedStyle(document.querySelector(".lead")).opacity === "1",
        null,
        { polling: 200 },
      );
      const wall = await shot("duvar");
      assert(
        +wall.lean === 75 &&
          Math.abs(+wall.wallGap) < 0.015 &&
          wall.opacity === "1",
      );
      await p.mouse.click(275, 519);
      await wait("drone", "rest");
    }
    if (width === 390 && !process.env.SHORT) {
      await p.touchscreen.tap(301, 490);
      await wait("satellite", "on");
      await shot("spektral");
      await p.dispatchEvent(".reset", "click");
      await wait("satellite", "off");
    }
    console.log("errors", errors);
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await browser.close();
}
