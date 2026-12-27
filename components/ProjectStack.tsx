"use client";

import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { projects, type Project } from "@/data/projects";
import { ProjectCard } from "./ProjectCard";
import { ProjectModal } from "./ProjectModal";

export function ProjectStack() {
  preload("/fonts/GeistVF.woff", { as: "font", type: "font/woff", crossOrigin: "anonymous" });
  preload("/fonts/GeistMonoVF.woff", { as: "font", type: "font/woff", crossOrigin: "anonymous" });
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const stackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stack = stackRef.current;
    if (!stack) return;
    const steps = Array.from(stack.querySelectorAll<HTMLElement>(".project-step"));
    if (!steps.length) return;
    const cards = steps.map((step) => step.querySelector<HTMLElement>(".project-card")!);
    const films = cards.map((card) => card.querySelector(".project-visual-with-film video"));
    const mediaInsets = steps.map(() => 0);
    let highlighted = -1;
    let frame = 0;
    let rowHeight = 0;
    let cardHeight = 0;
    let stickyTop = 0;
    let line = 0;
    let previousTop: number | undefined;
    let resumeTimer = 0;

    const measure = () => {
      // The grid gives every row the same height, including the gap. Measure
      // when sizes change, never from an animating poster or a pinned offset.
      rowHeight = stack.getBoundingClientRect().height / steps.length;
      cardHeight = cards[0].getBoundingClientRect().height;
      films.forEach((film, i) => {
        if (film) mediaInsets[i] = film.getBoundingClientRect().top - cards[i].getBoundingClientRect().top;
      });
      // On short screens allow the card to scroll far enough to expose the
      // links and footer before it pins. The inset never changes on scroll.
      stack.style.setProperty("--card-height", cardHeight + "px");
      stickyTop = Number.parseFloat(getComputedStyle(steps[0]).top) || 0;
      const visibleTop = Math.max(0, stickyTop);
      line = (visibleTop + Math.min(window.innerHeight, stickyTop + cardHeight)) / 2;
      schedule();
    };

    const update = () => {
      frame = 0;
      // One read from the non-sticky parent. Do all writes after it so a
      // highlight change never forces another layout in the same frame.
      const start = stack.getBoundingClientRect().top;
      // Ignore isolated subpixel nudges. Once a scroll has started, include
      // its final small steps so a loop cannot resume and immediately pause.
      const movement = previousTop === undefined ? 0 : Math.abs(start - previousTop);
      if (movement > 1 || (resumeTimer && movement > 0)) {
        if (!resumeTimer) stack.dataset.scrolling = "true";
        window.clearTimeout(resumeTimer);
        resumeTimer = window.setTimeout(() => {
          delete stack.dataset.scrolling;
          resumeTimer = 0;
        }, 140);
      }
      previousTop = start;
      for (let i = 0; i < steps.length - 1; i++) {
        const step = steps[i];
        const covered = step.dataset.covered === "true";
        const exposed = start + (i + 1) * rowHeight - Math.max(0, stickyTop + mediaInsets[i]);
        // Pause as soon as the next card hides the video. A small reversal
        // at the pin must not repeatedly restart a film and seek back to zero.
        const hide = exposed <= (covered ? 48 : 0.5);
        if (hide === covered) continue;
        if (hide) step.dataset.covered = "true";
        else delete step.dataset.covered;
      }

      let next = highlighted;
      const buffer = 16;
      while (next + 1 < steps.length && start + (next + 1) * rowHeight <= line - buffer) next++;
      while (next >= 0 && start + next * rowHeight > line + buffer) next--;
      if (start + (steps.length - 1) * rowHeight + cardHeight <= stickyTop) next = -1;
      if (next === highlighted) return;

      if (highlighted >= 0) delete steps[highlighted].dataset.highlighted;
      if (next >= 0) steps[next].dataset.highlighted = "true";
      highlighted = next;
    };

    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(update);
    }

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    const observer = new ResizeObserver(measure);
    observer.observe(stack);
    films.forEach((film) => { if (film) observer.observe(film); });
    measure();

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      window.clearTimeout(resumeTimer);
      delete stack.dataset.scrolling;
      stack.style.removeProperty("--card-height");
      steps.forEach((step) => {
        delete step.dataset.highlighted;
        delete step.dataset.covered;
      });
    };
  }, []);

  return (
    <section className="projects-section" id="projects" aria-labelledby="projects-title">
      <header className="projects-heading">
        <div>
          <p className="eyebrow">Selected work</p>
          <h2 id="projects-title">Projects</h2>
        </div>
        <p className="projects-instruction">Scroll to explore · Select a project to open</p>
      </header>
      <div className="project-stack" ref={stackRef}>
        {projects.map((project, index) => (
          <ProjectCard project={project} index={index} key={project.slug} onOpen={() => setActiveProject(project)} />
        ))}
      </div>
      {activeProject ? <ProjectModal project={activeProject} onClose={() => setActiveProject(null)} /> : null}
    </section>
  );
}
