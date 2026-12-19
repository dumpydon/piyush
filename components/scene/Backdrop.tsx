"use client";

import Lenis from "lenis";
import { useEffect, useRef } from "react";
import { createRenderer } from "./renderer";

const themeEvent = "cvport:theme";

export function Backdrop() {
  const container = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const backdrop = container.current!;
    const canvas = canvasRef.current!;
    const root = document.documentElement;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = matchMedia("(pointer: coarse)");
    const pointer = { x: innerWidth * .85, y: innerHeight * .3 };
    const target = { ...pointer };
    let lens: ReturnType<typeof createRenderer> = null;
    let lenis: Lenis | undefined;
    let frame = 0, previous = performance.now(), elapsed = 0, column = 0;
    let modal = document.body.classList.contains("modal-open");

    function fallbackScroll() {
      if (lens) return;
      const scale = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1_400_000 / (innerWidth * innerHeight)));
      const offset = reduce.matches ? 0 : scrollY * .00022 * scale * innerHeight;
      backdrop.style.setProperty("--field-y", offset + "px");
    }

    function fallback() {
      cancelAnimationFrame(frame);
      lens?.dispose();
      lens = null;
      backdrop.dataset.render = "css";
      fallbackScroll();
    }

    function paint(now: number) {
      frame = 0;
      if (!lens || document.hidden || modal) return;
      try {
        if (!lens.ready()) {
          frame = requestAnimationFrame(paint);
          return;
        }
        const dt = Math.min(.05, Math.max(0, (now - previous) / 1000));
        previous = now;
        if (!reduce.matches) elapsed += dt;
        const ease = 1 - Math.exp(-3 * dt);
        pointer.x += (target.x - pointer.x) * ease;
        pointer.y += (target.y - pointer.y) * ease;
        lens.draw({
          time: 12 + elapsed,
          intro: reduce.matches ? 1 : 1 - (1 - Math.min(1, elapsed / 1.6)) ** 3,
          scroll: reduce.matches ? 0 : window.scrollY,
          x: pointer.x, y: pointer.y, column,
          light: root.dataset.theme === "light",
        });
        if (backdrop.dataset.render !== "webgl") backdrop.dataset.render = "webgl";
        if (!reduce.matches) frame = requestAnimationFrame(paint);
      } catch {
        fallback();
      }
    }

    // During a View Transition the texture must have its new palette before
    // the browser takes the second snapshot, not one animation frame later.
    function redraw() {
      cancelAnimationFrame(frame);
      previous = performance.now();
      paint(previous);
    }
    function resize() {
      const width = window.innerWidth, height = window.innerHeight;
      const middle = parseFloat(getComputedStyle(root).fontSize) * 49;
      column = width - middle < 120 ? 0 : middle;
      backdrop.dataset.narrow = String(column === 0);
      if (lens && !lens.resize(width, height)) fallback();
      fallbackScroll();
      redraw();
    }
    function initialize() {
      try {
        lens = createRenderer(canvas);
        if (!lens) fallback();
      } catch {
        fallback();
      }
      resize();
    }
    function lost(e: Event) {
      e.preventDefault();
      fallback();
    }
    function move(e: PointerEvent) {
      if (!reduce.matches) {
        target.x = e.clientX;
        target.y = e.clientY;
      }
    }
    function modalChange() {
      modal = document.body.classList.contains("modal-open");
      if (modal) lenis?.stop();
      else lenis?.start();
      redraw();
    }
    function configureScroll() {
      lenis?.destroy();
      lenis = undefined;
      if (!reduce.matches && !coarse.matches) {
        lenis = new Lenis({
          lerp: .09, wheelMultiplier: .95, autoRaf: true, anchors: { offset: -24 },
        });
        if (modal) lenis.stop();
      }
      fallbackScroll();
      redraw();
    }

    initialize();
    configureScroll();
    const observer = new MutationObserver(modalChange);
    observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", initialize);
    document.addEventListener("visibilitychange", redraw);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", fallbackScroll, { passive: true });
    window.addEventListener(themeEvent, redraw);
    reduce.addEventListener("change", configureScroll);
    coarse.addEventListener("change", configureScroll);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      lenis?.destroy();
      lens?.dispose();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", initialize);
      document.removeEventListener("visibilitychange", redraw);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", fallbackScroll);
      window.removeEventListener(themeEvent, redraw);
      reduce.removeEventListener("change", configureScroll);
      coarse.removeEventListener("change", configureScroll);
    };
  }, []);

  return (
    <div ref={container} aria-hidden="true" className="scene">
      <div className="scene-fallback" />
      <canvas ref={canvasRef} />
    </div>
  );
}
