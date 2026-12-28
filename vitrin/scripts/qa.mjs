import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
const folder = process.env.OUT || "./screenshots";
mkdirSync(folder, { recursive: true });
for (const [width, height] of [
  [1440, 900],
  [1280, 720],
  [390, 844],
]) {
  const p = await b.newPage({ viewport: { width, height } });
  p.on("pageerror", (e) => console.log(e.message))
    .on("response", (r) => {
      if (r.status() >= 400) console.log(r.status(), r.url());
    })
    .on("requestfailed", (r) => console.log(r.failure(), r.url()));
  await p.goto(process.env.URL || "http://localhost:3200", {
    waitUntil: "networkidle",
    timeout: 90000,
  });
  await p.waitForFunction(
    () => document.querySelector(".planet .globe>canvas").style.opacity === "0",
  );
  await p.waitForTimeout(1000);
  console.log(
    width,
    await p.evaluate(() => [
      document.body.scrollWidth,
      document.body.scrollHeight,
      !!document.querySelector(".globe div canvas"),
    ]),
  );
  for (const id of [
    "bas",
    "problem",
    "yontem",
    "lab",
    "strip",
    "platform",
    "filiz",
    "sonuclar",
    "mense",
    "paketler",
    "teknoloji",
    "end",
    "demo",
  ]) {
    await p.evaluate((id) => {
      let el = document.querySelector(
        ["lab", "strip", "end"].includes(id) ? "." + id : "#" + id,
      );
      scrollTo(
        0,
        id === "bas"
          ? 0
          : el.getBoundingClientRect().top +
              scrollY -
              (["problem", "platform"].includes(id) ? -60 : 96),
      );
    }, id);
    await p.waitForTimeout(800);
    await p.screenshot({ path: folder + "/" + width + "-" + id + ".png" });
    if (process.env.QUICK) break;
  }
  await p.close();
  if (process.env.QUICK) break;
}
await b.close();
