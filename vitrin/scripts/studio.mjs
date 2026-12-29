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
    [768, 1024],
    [390, 844],
  ]) {
    if (process.env.WIDTH && width !== Number(process.env.WIDTH)) continue;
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
        leadBottom: document.querySelector(".lead").getBoundingClientRect()
          .bottom,
        menuBottom: document
          .querySelector("header .bar")
          .getBoundingClientRect().bottom,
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
      assert.equal(data.opacity, "1");
      assert.equal(data.card, data.satellite === "on");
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
    const first = await shot("acilis");
    assert(
      +first.orbitY >
        Math.max(first.leadBottom, first.menuBottom) +
          Math.min(width * 0.052, height * 0.045),
    );
    if (width === 1440 && !process.env.SHORT) {
      const phase = process.env.PHASE || "all";
      if (phase === "all" || phase === "sat") {
        await drag(720, 382, 810, 355);
        assert(Math.abs(+(await shot("sarsilma")).tilt) > 0.1);
        await p.mouse.up();
        await wait("tilt", "0.000");
        await p.mouse.click(720, 382);
        await wait("satellite", "on");
        assert((await shot("spektral")).card);
        await p.mouse.click(720, 382);
        await wait("satellite", "off");
      }
      if (phase === "all" || phase === "drone") {
        await drag(250, 652, 720, 578);
        await wait("drone", "drag");
        await shot("surukle");
        await p.mouse.up();
        await wait("drone", "scan");
        await p.waitForFunction(
          () => +document.querySelector(".studio canvas").dataset.height > 2.57,
        );
        assert(!(await shot("tarama")).card);
        await p.dispatchEvent(".reset", "click");
        await wait("drone", "rest");
        await drag(250, 652, 1068, 410);
        await wait("drone", "drag");
        await shot("dis");
        await p.evaluate(() => (window.captureArc = true));
        await p.mouse.up();
        await p.waitForFunction(() => window.paused, null, { polling: 200 });
        assert.equal((await shot("donus")).drone, "returning");
        await p.evaluate(() => (window.captureArc = false));
        await wait("drone", "rest");
        await shot("inis");
      }
      if (phase === "all" || phase === "qr") {
        await p.mouse.click(1188, 716);
        const tap = await shot("tek-tik");
        assert.equal(tap.lean, "0");
        assert.equal(tap.seal, "rest");
        await p.keyboard.down("Shift");
        await drag(1188, 716, 1268, 716);
        const spin = await shot("dondur");
        assert(Math.abs(+spin.yaw - +tap.yaw) > 0.5);
        await p.mouse.up();
        await p.keyboard.up("Shift");
        await p.waitForTimeout(600);
        await p.mouse.dblclick(1188, 716);
        await wait("turning", "true");
        await shot("tam-tur");
        await wait("turning", "false");
        await drag(1188, 716, 730, 506);
        await shot("parsel");
        await p.mouse.up();
        await wait("seal", "rest");
        assert.equal(+(await shot("masa")).groundGap, 0);
        await p.dispatchEvent(".reset", "click");
        await wait("seal", "rest");
      }
      if (phase === "all" || phase === "wall") {
        await drag(1188, 716, 1195, 495);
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
        await drag(250, 652, 275, 564);
        await p.mouse.up();
        await wait("drone", "wall_lean");
        await p.waitForFunction(
          () => +document.querySelector(".studio canvas").dataset.z < -2.21,
        );
        const wall = await shot("duvar");
        assert(+wall.lean === 75 && Math.abs(+wall.wallGap) < 0.015);
      }
    }
    if (width === 390 && !process.env.SHORT) {
      await p.touchscreen.tap(195, 464);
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
