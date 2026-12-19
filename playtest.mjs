import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 360, height: 240 } });
  p.setDefaultTimeout(25000);
  p.on("pageerror", (e) => console.error("PAGE ERROR", e));
  p.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
  await p.addInitScript(() => {
    let events = new Map(),
      n = 0,
      ts = 0;
    window.requestAnimationFrame = (f) => {
      events.set(++n, f);
      return n;
    };
    window.cancelAnimationFrame = (id) => events.delete(id);
    window.resetClock = () => (ts = 0);
    window.advance = (count) => {
      if (!ts) ts = performance.now();
      for (let i = 0; i < count; i++) {
        window.skip = i !== count - 1;
        ts += 60;
        let a = events;
        events = new Map();
        for (const f of a.values()) f(ts);
      }
    };
  });
  if (process.env.FAST)
    await p.addInitScript(() => {
      for (let name of [
        "drawArrays",
        "drawElements",
        "drawElementsInstanced",
        "drawArraysInstanced",
      ]) {
        let draw = WebGL2RenderingContext.prototype[name];
        WebGL2RenderingContext.prototype[name] = function (...args) {
          if (!window.skip) return draw.apply(this, args);
        };
      }
    });
  if (process.env.CHEM)
    await p.addInitScript(() =>
      localStorage.setItem(
        "helix-save-1",
        JSON.stringify({ step: 4, bag: [0], records: [] }),
      ),
    );
  await p.goto(process.env.BASE || "http://localhost:5173");
  await p.waitForTimeout(500);
  const click = async (name) => {
    await p
      .getByRole("button", { name: new RegExp("^" + name + "$", "i") })
      .first()
      .evaluate((el) => el.click());
    await p.waitForTimeout(130);
    if (name.includes("checkpoint") || name === "Continue")
      await p.evaluate(() => window.resetClock());
  };
  const step = async (n = 2, ...keys) => {
    for (let k of keys) await p.keyboard.down(k);
    await p.evaluate((count) => window.advance(count), n);
    for (let k of keys) await p.keyboard.up(k);
    await p.waitForTimeout(65);
  };
  const hud = async () => {
    let s = await p.locator("main").innerText();
    console.log(s.replaceAll("\n", " "));
    return s;
  };
  const check = async (s) =>
    assert.ok((await hud()).toLowerCase().includes(s.toLowerCase()), s);
  const shot = async () => {
    await p.waitForTimeout(250);
    await p.screenshot({ path: "preview.jpg" });
  };
  if (!process.env.CHEM) {
    await check("New Game");
    await click("EN");
    await click("العربية");
    await check("لعبة جديدة");
    await click("عربي");
    await click("English");
    await click("New Game");
    await step();
    await shot();
    await check("scanner");
    await step(22, "w");
    await check("E Field scanner");
    await step(2, "e");
    await check("cable");
    await step(1, "i");
    await check("Equipment");
    await step(1, "p");
    await step(39, "w");
    await step(38, "a");
    await check("Power cable");
    await step(1, "e");
    await check("12 V cable");
    await step(73, "d");
    await step(1, "e");
    await check("overload");
    await step(7, "d");
    await step(1, "e");
    await check("lockdown");
    await step(1, "p");
    await click("Main menu");
    await click("Continue");
    await step();
    await check("Airlock");
    await step(2, "q");
    await check("Investigating");
    await step(44, "a", "Shift");
    await hud();
    await step(32);
    await hud();
    await step(22, "d", "Shift");
    await step(24, "s", "Shift");
    await step(33);
    await hud();
    await step(1, "p");
    await click("Restart checkpoint");
    await step(7, "d", "Shift");
    await step(37, "w", "Shift");
    await step(8, "a", "Shift");
    await step(7, "w", "Shift");
    await step(22, "a", "Shift");
    await step(10, "w", "Shift");
    await step(1, "e");
    await p.waitForTimeout(220);
    await check("Chemistry Wing");
    await shot();
    await step(21, "w", "Shift");
  } else {
    await click("Continue");
    await step();
  }
  const run = async (k, n) => step(n, k, "Shift"),
    use = async () => {
      await hud();
      await step(1, "e");
      await hud();
    };
  await run("w", 22);
  await run("a", 25);
  await run("w", 16);
  await use();
  await check("Analyze the sample");
  await run("s", 13);
  await run("d", 47);
  await run("w", 13);
  await use();
  await check("Spectrum");
  await run("d", 4);
  await run("w", 12);
  await run("a", 34);
  await run("w", 8);
  await use();
  await check("Ventilation restored");
  await run("d", 8);
  await run("w", 11);
  await use();
  await check("Optics & Energy");
  await run("w", 24);
  await run("a", 8);
  await run("w", 19);
  await run("a", 3);
  await use();
  await use();
  await use();
  await run("d", 22);
  await use();
  await use();
  await use();
  await check("Activate backup");
  await run("a", 11);
  await run("w", 30);
  await use();
  await check("Enter the reactor");
  await run("w", 16);
  await use();
  await check("Central reactor");
  await run("w", 36);
  await run("a", 28);
  await run("w", 10);
  await use();
  await check("Replace the damaged");
  await run("s", 10);
  await run("d", 53);
  await run("w", 12);
  await use();
  await check("Redirect");
  await run("w", 19);
  await run("a", 36);
  await use();
  await use();
  await use();
  await check("Restart the reactor");
  await run("d", 11);
  await run("w", 20);
  await use();
  await p.waitForTimeout(300);
  await check("Signal restored");
} finally {
  await browser.close();
}
