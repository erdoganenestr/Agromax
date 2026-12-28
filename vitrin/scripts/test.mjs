import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--disable-webgl"] });
try {
  for (const width of [390, 1280, 1440]) {
    const height = width === 390 ? 844 : width === 1280 ? 720 : 900;
    const p = await b.newPage({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message))
      .on("response", (r) => {
        if (r.status() >= 400) errors.push(r.url());
      })
      .on("requestfailed", (r) => errors.push(r.url()));
    await p.goto(process.env.URL || "http://localhost:3200", {
      waitUntil: "networkidle",
    });
    await p.waitForSelector('[aria-label="Oynat"]');
    assert(
      await p.evaluate(() =>
        document
          .querySelector(".globe canvas")
          .getContext("2d")
          .getImageData(0, 0, 800, 800)
          .data.some((x) => x > 0),
      ),
    );
    const click = async (selector) =>
      p.locator(selector).first().click({ timeout: 5000 });
    for (const sel of [
      ".planet .tabs",
      ".analytics .tabs",
      ".lab .tabs",
      "#sonuclar .tabs",
    ]) {
      for (const btn of await p.locator(sel + " button").all()) {
        await btn.click();
        assert.equal(await btn.getAttribute("aria-pressed"), "true");
      }
    }
    await click(".question:nth-of-type(3)");
    assert.match(await p.locator(".chain").innerText(), /don olası/);
    for (const [id, count] of [
      ["problem", 3],
      ["platform", 6],
    ]) {
      for (let i = 0; i < count; i++) {
        await p.evaluate(
          ([id, count, i]) => {
            const e = document.getElementById(id);
            scrollTo(
              0,
              e.offsetTop +
                ((e.offsetHeight - innerHeight) * (i + 0.5)) / count,
            );
          },
          [id, count, i],
        );
        await p.waitForTimeout(200);
        const state = await p.evaluate((id) => {
          const e = document.getElementById(id);
          return [
            e.querySelector(".pager").innerText.trim(),
            e.querySelector(".tag").getBoundingClientRect().top -
              document.querySelector(".bar").getBoundingClientRect().bottom,
            e.querySelector(".pager").getBoundingClientRect().bottom <=
              innerHeight,
            document.body.scrollWidth,
          ];
        }, id);
        console.log(width, id, ...state);
        assert(
          state[0].startsWith("0" + (i + 1)) &&
            state[1] >= 0 &&
            state[2] &&
            state[3] === width,
        );
        if (id === "platform" && i !== 1)
          await click(".exhibit .tabs button:last-child");
      }
    }
    await click("#paketler article:nth-child(4) a");
    assert.equal(await p.locator("form select").inputValue(), "3");
    await p.fill("[name=name]", "Test");
    await p.fill("[name=mail]", "test@example.org");
    await click("form button");
    assert.match(await p.locator("pre").innerText(), /Kooperatif/);
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await b.close();
}
