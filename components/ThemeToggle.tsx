"use client";

import { useEffect, useRef } from "react";
import { Bulb } from "./scene/Bulb";
import { anchor, Pendulum } from "./scene/pendulum";
import { labelSwitch, reveal } from "./scene/reveal";

export function ThemeToggle() {
  const holder = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const cordRef = useRef<SVGPolylineElement>(null);

  useEffect(() => {
    const button = buttonRef.current!;
    const stage = holder.current!;
    const cord = cordRef.current!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let rope = new Pendulum();
    let raf = 0, previous = performance.now();
    let drag: { id: number; x: number; y: number; dx: number; dy: number; moved: boolean; armed: boolean } | null = null;
    let skipClick = false, lastX: number | undefined;
    const position = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    function measure() {
      rope.bounds(stage.getBoundingClientRect(), document.documentElement.clientWidth);
    }
    function draw() {
      const { x, y, line, angle } = rope.pose;
      cord.setAttribute("points", line);
      button.style.transform = "translate(" + (x - 22) + "px," + (y - 22) + "px) rotate(" + angle + "rad)";
    }
    function tick(now: number) {
      const change = rope.step((now - previous) / 1000, now);
      previous = now;
      draw();
      if (change) reveal(button, reduce.matches);
      raf = rope.asleep ? 0 : requestAnimationFrame(tick);
    }
    function wake() {
      if (!raf && !reduce.matches) {
        previous = performance.now();
        raf = requestAnimationFrame(tick);
      }
    }
    function reset() {
      cancelAnimationFrame(raf);
      raf = 0;
      rope = new Pendulum();
      drag = null;
      measure();
      draw();
    }
    function down(event: PointerEvent) {
      if (event.button !== 0 || !event.isPrimary || drag) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      measure();
      const { x, y } = position(event);
      const end = rope.end;
      drag = { id: event.pointerId, x, y, dx: x - end.x, dy: y - end.y, armed: false, moved: false };
      skipClick = false;
      rope.pull(end.x, end.y);
      wake();
    }
    function move(event: PointerEvent) {
      if (event.pointerId !== drag?.id) return;
      const { x, y } = position(event);
      drag.moved ||= Math.hypot(x - drag.x, y - drag.y) > 4;
      drag.armed = rope.pull(anchor + (x - drag.dx - anchor) * .6, y - drag.dy);
      button.toggleAttribute("data-armed", drag.armed);
    }
    function up(event: PointerEvent) {
      if (event.pointerId !== drag?.id) return;
      const change = drag.moved && drag.armed;
      skipClick = drag.moved;
      drag = null;
      button.removeAttribute("data-armed");
      button.releasePointerCapture(event.pointerId);
      rope.release(performance.now(), change && !reduce.matches);
      if (change && reduce.matches) reveal(button, true);
      wake();
    }
    function cancel(event: PointerEvent) {
      if (event.pointerId !== drag?.id) return;
      drag = null;
      button.removeAttribute("data-armed");
      rope.release(performance.now(), false);
      wake();
    }
    function click(event: MouseEvent) {
      // A drag also dispatches a click; keyboard activation has detail=0.
      if (skipClick && event.detail !== 0) {
        skipClick = false;
        return;
      }
      if (reduce.matches) return reveal(button, true);
      rope.tug(performance.now());
      wake();
    }
    function hover(event: PointerEvent) {
      if (drag || event.pointerType === "touch" || reduce.matches || scrollY > 174) return;
      const p = position(event);
      const dx = p.x - (lastX ?? p.x);
      lastX = p.x;
      if (!dx || p.y < -10 || p.y > 174 || Math.abs(p.x - anchor) > 152) return;
      // Include the glass itself: its center is 20px below the final joint.
      const pose = rope.pose;
      if (Math.abs(pose.x - p.x) < 14 && Math.abs(pose.y - p.y) < 16) {
        Object.assign(p, rope.end);
      }
      if (rope.nudge(Math.max(-14, Math.min(14, dx)) * .35, p)) wake();
    }
    labelSwitch(button);
    reset();
    button.addEventListener("pointerdown", down);
    button.addEventListener("pointermove", move);
    button.addEventListener("pointerup", up);
    button.addEventListener("pointercancel", cancel);
    button.addEventListener("lostpointercapture", cancel);
    button.addEventListener("click", click);
    window.addEventListener("pointermove", hover, { passive: true });
    window.addEventListener("resize", measure);
    reduce.addEventListener("change", reset);
    let firstVisit = true;
    try { firstVisit = !localStorage.getItem("pa-theme"); } catch {}
    const hint = window.setTimeout(() => {
      if (firstVisit && !reduce.matches && !drag && !scrollY && rope.nudge(5)) wake();
    }, 900);

    return () => {
      clearTimeout(hint);
      cancelAnimationFrame(raf);
      button.removeEventListener("pointerdown", down);
      button.removeEventListener("pointermove", move);
      button.removeEventListener("pointerup", up);
      button.removeEventListener("pointercancel", cancel);
      button.removeEventListener("lostpointercapture", cancel);
      button.removeEventListener("click", click);
      window.removeEventListener("pointermove", hover);
      window.removeEventListener("resize", measure);
      reduce.removeEventListener("change", reset);
    };
  }, []);

  return (
    <div className="lamp-stage">
      <div className="pendant" ref={holder}>
        <svg aria-hidden="true" viewBox="0 0 332 174">
          <defs>
            <linearGradient id="cord-gradient" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="88">
              <stop stopColor="var(--cord-1)" />
              <stop offset=".34" stopColor="var(--cord-2)" />
              <stop offset=".7" stopColor="var(--cord-3)" />
              <stop offset="1" stopColor="var(--cord-4)" />
            </linearGradient>
          </defs>
          <polyline ref={cordRef} points="166,0 166,68" stroke="url(#cord-gradient)" fill="none" strokeLinejoin="round" />
        </svg>
        <button
          ref={buttonRef} className="theme-toggle" type="button"
          aria-label="Turn the light on" aria-pressed="false" title="Pull for light"
        >
          <Bulb />
        </button>
      </div>
    </div>
  );
}
