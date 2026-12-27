import assert from "node:assert/strict";
import { chromium } from "playwright-core";

// Run against the local production build. Sample actual rendered frames in
// both directions, without tying correctness to the machine's refresh rate.
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, height] of [[1710, 1014], [1440, 814], [1280, 720], [900, 820], [390, 844]]) {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 2,
      isMobile: width <= 900,
      hasTouch: width <= 900,
    });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("http://127.0.0.1:4321/");
    await page.waitForSelector(".scene[data-render]", { state: "attached" });
    await page.evaluate(() => document.fonts.ready);

    const result = await page.evaluate(async () => {
      const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
      const steps = Array.from(document.querySelectorAll(".project-step"));
      const pin = parseFloat(getComputedStyle(steps[0]).top);
      const cards = steps.map(step => {
        const card = step.querySelector(".project-card");
        const title = card.querySelector(".project-name");
        const rect = card.getBoundingClientRect();
        const name = title.getBoundingClientRect();
        return { card, title, start: rect.top - pin, x: name.left, height: name.height, dy: name.top - rect.top };
      });
      const positions = [];
      const owners = [];
      let drift = 0;
      const end = cards.at(-1).start + 48;
      const start = cards[0].start - innerHeight;
      // Include the release near the footer as well as the stationary pins.
      for (let frame = 0; frame <= 240; frame++) {
        const progress = 1 - Math.abs(1 - frame / 120);
        scrollTo({ top: start + progress * (end - start), behavior: "instant" });
        await nextFrame();
        const selected = steps.filter(step => step.hasAttribute("data-highlighted"));
        if (selected.length > 1) throw new Error("Two cards own the same highlight");
        const owner = steps.indexOf(selected[0]);
        if (owners.at(-1) !== owner) owners.push(owner);
        const release = cards.at(-1).start - scrollY;
        for (const { card, title, start, x, dy } of cards) {
          const rect = card.getBoundingClientRect();
          const name = title.getBoundingClientRect();
          const expected = pin + Math.min(Math.max(0, start - scrollY), release);
          drift = Math.max(drift, Math.abs(rect.top - expected),
            Math.abs(name.left - x), Math.abs(name.top - rect.top - dy));
        }
        if (frame === 120) {
          positions.push(...cards.map(({ card }) => card.getBoundingClientRect().top));
          if (Array.from(document.querySelectorAll(".project-step video")).some(video => !video.paused)) {
            throw new Error("A hidden player was still running at the footer");
          }
        }
      }
      return { owners, positions, drift, offsets: cards.slice(-4).map(({ x, dy, height }) => [x, dy, height]) };
    });
    const order = Array.from(result.positions.keys());
    assert.deepEqual(result.owners, [-1, ...order, ...order.slice(0, -1).reverse(), -1]);
    assert.ok(result.drift < 0.5, `Card or title drifted by ${result.drift}px`);
    assert.equal(new Set(result.positions).size, 1, "Cards must release together");
    if (width > 900) {
      for (const offset of result.offsets) assert.deepEqual(offset, result.offsets[0]);
    }
    assert.deepEqual(errors, []);
    console.log(`${width}×${height} · ${order.length} cards · max drift ${result.drift}px`);
    await page.close();
  }
} finally {
  await browser.close();
}
