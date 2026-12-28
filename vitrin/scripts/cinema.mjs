import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
const dir = process.env.OUT || "screenshots";
mkdirSync(dir, { recursive: true });
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [1280, 720],
  ]) {
    const p = await b.newPage({ viewport: { width, height } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message))
      .on("requestfailed", (r) => errors.push(r.url()))
      .on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      })
      .on("response", (r) => {
        if (r.status() >= 400) errors.push(r.url());
      });
    await p.goto(process.env.URL || "http://localhost:3400/Agromax/", {
      waitUntil: "networkidle",
    });
    await p.waitForSelector(".studio.on canvas");
    async function shot(name, s, off = 110) {
      await p.evaluate(
        ([s, off]) => {
          const el = document.querySelector(s);
          scrollTo(0, el.getBoundingClientRect().top + scrollY - off);
        },
        [s, off],
      );
      await p.waitForTimeout(1050);
      await p.screenshot({ path: dir + "/" + width + "-" + name + ".png" });
      assert.equal(await p.evaluate(() => document.body.scrollWidth), width);
      console.log(name, width, errors);
    }
    await shot("hero", ".studio", 0);
    await shot("studio", ".core .exhibit:nth-child(2)", 140);
    await shot("kesif", ".chapter.pine", -height * 0.33);
    await shot(
      "drone",
      width === 390 ? ".lens" : "#drone .tag",
      width === 390 ? 230 : 116,
    );
    await p.dispatchEvent("#drone .choices button:last-child", "click");
    await p.dispatchEvent("#drone .cta", "click");
    await p.locator('#drone button:text("Uçuşu onayla")').waitFor();
    await p.dispatchEvent("#drone .cta", "click");
    await p.waitForSelector(".field canvas");
    await shot("rota", ".field", width === 390 ? 300 : 130);
    await shot("hasat", ".chapter.amber", -height * 0.36);
    await shot("pazar", ".supply", width === 390 ? 170 : 190);
    await p.waitForSelector(".supply canvas");
    await p.dispatchEvent(".sale .cta", "click");
    await shot("emanet", ".supply", width === 390 ? 88 : 153);
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await b.close();
}
