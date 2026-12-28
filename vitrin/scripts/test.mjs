import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--disable-webgl"] });
try {
  for (const [width, height] of [
    [390, 844],
    [1280, 720],
    [1440, 900],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message))
      .on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      })
      .on("response", (r) => {
        if (r.status() >= 400) errors.push(r.url());
      });
    await p.goto(process.env.URL || "http://localhost:3400/Agromax/", {
      waitUntil: "networkidle",
    });
    await p.waitForSelector('[aria-label="Oynat"]', { state: "attached" });
    const hh = await p.locator(".hero").evaluate((e) => e.offsetHeight);
    console.log(width, hh);
    assert(
      await p.evaluate(() =>
        document
          .querySelector(".globe canvas")
          .getContext("2d")
          .getImageData(0, 0, 800, 800)
          .data.some((x) => x > 0),
      ),
    );
    assert.equal(await p.locator(".stage .plate img").count(), 2);
    assert.equal(await p.locator(".universe details").count(), 15);
    for (const s of [
      ".mobileTabs button",
      ".lab .tabs button",
      ".core button",
      ".question",
      "#sonuclar button",
      ".universe summary",
      "#matris summary",
    ]) {
      for (const el of await p.locator(s).all()) {
        await el.dispatchEvent("click");
        assert.equal(await p.evaluate(() => document.body.scrollWidth), width);
      }
    }
    await p.dispatchEvent("#paketler article:nth-child(4) a", "click");
    await p.fill("[name=name]", "Test");
    await p.fill("[name=mail]", "test@example.org");
    await p.click("form button");
    assert.match(await p.locator("pre").innerText(), /Kooperatif/);
    console.log(width, errors);
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await b.close();
}
