import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
const dest = process.env.OUT || "screenshots";
mkdirSync(dest, { recursive: true });
try {
  for (const [width, height] of [
    [1440, 900],
    [1280, 720],
    [390, 844],
  ]) {
    const p = await b.newPage({ viewport: { width, height } });
    const errs = [];
    p.on("console", (msg) => {
      if (msg.type() === "error") errs.push(msg.text());
    })
      .on("pageerror", (e) => errs.push(e.message))
      .on("requestfailed", (r) => errs.push(r.url()))
      .on("response", (r) => {
        if (r.status() >= 400) errs.push(r.url());
      });
    await p.goto(process.env.URL || "http://localhost:3400/Agromax/", {
      waitUntil: "networkidle",
    });
    await p.waitForSelector(".studio.on canvas");
    const at = async (s) => {
      await p.evaluate(
        (s) =>
          scrollTo(
            0,
            document.querySelector(s).getBoundingClientRect().top +
              scrollY -
              103,
          ),
        s,
      );
      await p.waitForTimeout(650);
    };
    async function snap(name, s) {
      if (s) await at(s);
      if (["drone", "pazar"].includes(name)) {
        await p.waitForSelector("#" + name + " .stage .plate img");
        await p.waitForTimeout(700);
      }
      await p.screenshot({ path: dest + "/" + width + "-" + name + ".png" });
      const w = await p.evaluate(() => document.body.scrollWidth);
      if (w > width) errs.push(name + " overflow " + w);
    }
    const hh = await p.locator(".studio").evaluate((e) => e.offsetHeight);
    console.log(width, hh);
    assert(hh <= height);
    await snap("hero");
    await snap("ikiz", ".core");
    await at("#filiz");
    await p.click(".report");
    await p.click('dialog button:text("Sonraki")');
    await p.locator("dialog img").evaluate((el) => el.decode());
    await snap("rapor");
    await p.click('dialog button:text("Kapat")');
    await snap("drone", width < 700 ? "#drone .stage" : "#drone .split");
    await p.click("#drone .choices button:last-child");
    await p.click("#drone button.cta");
    await p.click('#drone button:text("Uçuşu onayla")');
    await snap("mesh", width < 700 ? "#drone .checks" : "#drone .split");
    await snap("pazar", width < 700 ? "#pazar .stage" : "#pazar .tag");
    await snap("ticaret", width < 700 ? ".sale" : "#pazar .split");
    for (let k = 0; k < 5; k++) {
      await p.locator("#pazar .choices button").nth(k).dispatchEvent("click");
      for (let j = 0; j < 3; j++) await p.dispatchEvent(".sale .cta", "click");
      assert(await p.locator(".sale a").isVisible());
    }
    await snap("kartlar", "#platform .tag");
    for (const [i, el] of (await p.locator(".universe").all()).entries()) {
      await el.evaluate((e) =>
        scrollTo(0, e.getBoundingClientRect().top + scrollY - 106),
      );
      await p.waitForTimeout(700);
      await el.screenshot({ path: dest + "/" + width + "-grup" + i + ".png" });
    }
    await snap("pasaport", width < 700 ? ".pass" : "#mense .split");
    await at("#kim");
    await p.locator(".people button").nth(2).dispatchEvent("click");
    await snap("kim", "#kim");
    await p.dispatchEvent("#matris summary", "click");
    await snap("matris", "#matris");
    if (width < 700)
      await p
        .locator("#matris")
        .screenshot({ path: dest + "/390-tam-matris.png" });
    console.log(width, errs);
    assert.deepEqual(errs, []);
    await p.close();
  }
} finally {
  await b.close();
}
