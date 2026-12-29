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
              (window.pauseQR &&
                state?.turning === "true" &&
                Number(state.yaw) > window.startYaw + 1.6) ||
              (window.captureArc &&
                state?.drone === "returning" &&
                Number(state.x) < -0.9)
            ) {
              window.paused = true;
              raf(step);
            } else fn(t);
          });
      });
    await p.goto(process.env.URL || "http://localhost:3400/Agromax/#bas", {
      waitUntil: "networkidle",
    });
    await p.waitForSelector(".studio.on canvas", { timeout: 120000 });
    const state = () =>
      p.evaluate(() => ({
        ...document.querySelector(".studio canvas").dataset,
        labels: [...document.querySelectorAll(".objectNames button")]
          .filter(
            (b) =>
              getComputedStyle(b).visibility === "visible" &&
              b.getBoundingClientRect().left >= 0 &&
              b.getBoundingClientRect().right <= innerWidth,
          )
          .map((b) => b.textContent.slice(0, 2)),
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
      const opacity = [
        "acilis",
        "tek-tik",
        "inis",
        "masa",
        "sifirla",
        "yerinde",
        "son",
      ].includes(name)
        ? "1"
        : "0";
      await p.waitForFunction(
        (op) =>
          getComputedStyle(document.querySelector(".lead")).opacity === op,
        opacity,
        { polling: 160 },
      );
      const data = await state();
      console.log(width, name, JSON.stringify(data));
      assert.equal(data.width, width);
      assert.equal(data.opacity, opacity);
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
    assert.deepEqual(first.labels, ["02", "01", "03"]);
    assert(
      +first.orbitY >
        Math.max(first.leadBottom, first.menuBottom) +
          Math.min(width * 0.052, height * 0.045),
    );
    if (width === 1440 && !process.env.SHORT) {
      const phase = process.env.PHASE || "all";
      if (phase === "all" || phase === "sat") {
        await drag(720, +first.orbitY, 810, 310);
        assert(Math.abs(+(await shot("sarsilma")).tilt) > 0.1);
        await p.mouse.up();
        await wait("tilt", "0.000");
        await p.mouse.click(720, +first.orbitY);
        await wait("satellite", "on");
        await p.waitForFunction(
          () =>
            Number(document.querySelector(".studio canvas").dataset.orbitY) <=
            172,
        );
        assert((await shot("spektral")).card);
        await p.mouse.click(720, 171);
        await wait("satellite", "off");
        await wait("orbitY", first.orbitY);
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
        const scan = await shot("tarama");
        assert(!scan.card && +scan.orbitY < 245);
        const metric = await p.evaluate(async () => {
          const stamps = await new Promise((resolve) => {
            const frames = [],
              o = new MutationObserver(() => {
                frames.push(performance.now());
                if (frames.length >= 13) {
                  o.disconnect();
                  resolve(frames);
                }
              });
            o.observe(document.querySelector(".studio canvas"), {
              attributes: true,
              attributeFilter: ["data-height"],
            });
          });
          return {
            samples: stamps.length - 1,
            durationMs: Math.round(stamps.at(-1) - stamps[0]),
            fps: (12000 / (stamps.at(-1) - stamps[0])).toFixed(2),
          };
        });
        console.log("timing", JSON.stringify(metric));
        await p.dispatchEvent(".reset", "click");
        await wait("drone", "rest");
        await shot("sifirla");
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
        await p.evaluate(() => {
          window.pauseQR = true;
          window.startYaw =
            +document.querySelector(".studio canvas").dataset.yaw;
          window.paused = false;
        });
        await p.mouse.dblclick(1188, 716);
        await wait("turning", "true");
        await p.waitForFunction(() => window.paused, null, { polling: 180 });
        await shot("tam-tur");
        await p.evaluate(() => (window.pauseQR = false));
        await wait("turning", "false");
        await wait("focus", "false");
      }
      if (phase === "all" || phase === "qr" || phase === "contact") {
        await drag(1188, 716, 730, 506);
        await shot("parsel");
        await p.mouse.up();
        await wait("seal", "rest");
        assert.equal(+(await shot("masa")).groundGap, 0);
        await p.dispatchEvent(".reset", "click");
        await p.waitForFunction(
          () => {
            const s = document.querySelector(".studio canvas").dataset;
            return s.seal === "rest" && s.moved === "false" && s.qx === "5.20";
          },
          {},
          { polling: 250 },
        );
        await shot("yerinde");
      }
      if (phase === "all" || phase === "wall" || phase === "contact") {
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
        await p.dispatchEvent(".reset", "click");
        await wait("drone", "rest");
        await wait("seal", "rest");
        await shot("son");
      }
    }
    if (width === 390 && !process.env.SHORT) {
      await p.touchscreen.tap(195, +first.orbitY);
      await wait("satellite", "on");
      await p.waitForFunction(
        () => +document.querySelector(".studio canvas").dataset.orbitY < 203,
      );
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
