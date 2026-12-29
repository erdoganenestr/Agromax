import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--disable-webgl"] });
try {
  for (const [width, height] of [
    [390, 844],
    [1280, 720],
    [768, 1024],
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
    await p.waitForSelector(".studio.still");
    await p
      .locator('header a[href="#platform"]')
      .first()
      .evaluate((a) => a.click());
    await p.waitForTimeout(850);
    const layout = await p.evaluate(() => ({
      menu: document.querySelector("header .bar").getBoundingClientRect()
        .bottom,
      tag: document.querySelector("#platform .tag").getBoundingClientRect().top,
      page: document.body.scrollHeight,
      width: document.body.scrollWidth,
    }));
    console.log(width, layout);
    assert(layout.tag >= layout.menu && layout.tag < height * 0.55);
    assert.equal(layout.width, width);
    if (process.env.OUT)
      await p.screenshot({
        path: process.env.OUT + "/" + width + "-platform.png",
      });
    const hh = await p.locator(".studio").evaluate((e) => e.offsetHeight);
    console.log(width, hh);
    assert(
      await p
        .locator(".studio")
        .evaluate((e) =>
          getComputedStyle(e).backgroundImage.includes("studio.webp"),
        ),
    );
    await p
      .locator(".core .exhibit")
      .first()
      .getByText("12 mm gece sulama", { exact: true })
      .click();
    assert.equal(
      await p
        .locator(".core .exhibit:first-child [aria-pressed=true]")
        .innerText(),
      "12 mm gece sulama",
    );
    await p.locator("#matris summary").click();
    await p.waitForSelector('#matris summary[aria-expanded="true"]');
    await p.locator("#matris summary").click();
    await p.waitForSelector('#matris summary[aria-expanded="false"]');
    await p.locator("footer .logo").click();
    await p.waitForFunction(() => scrollY < 2);
    assert.equal(await p.locator(".stage .plate img").count(), 2);
    assert.equal(await p.locator(".universe details").count(), 15);
    const feature = p.locator(".universe summary").first();
    for (const open of [true, false]) {
      await feature.dispatchEvent("click");
      await p.waitForFunction(
        (value) =>
          document
            .querySelector(".universe summary")
            .getAttribute("aria-expanded") === value,
        String(open),
      );
      assert.equal(
        await feature.locator("span").innerText(),
        open ? "−" : "＋",
      );
    }
    console.log("Akordeon, sekme, logo, matris OK");
    for (const s of [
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
