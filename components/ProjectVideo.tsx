"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { Project } from "@/data/projects";
import { prepareVideo } from "./prepareVideo";

export function ProjectVideo({ media, decorative = false }: { media: Project["media"]; decorative?: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaClassName = media.fit === "contain" ? "image-cover image-contain" : "image-cover";

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !media.videoSrc) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const step = video.closest<HTMLElement>(".project-step");
    const stack = step?.closest<HTMLElement>(".project-stack");
    let visible = false;
    let disposed = false;

    const available = () => {
      const behindModal = document.body.classList.contains("modal-open") && !video.closest("dialog[open]");
      return visible && !reducedMotion.matches && !document.hidden && !behindModal &&
        !step?.dataset.covered && !stack?.dataset.scrolling;
    };

    function updatePlayback() {
      if (!video) return;
      if (!available()) {
        video.pause();
        if (reducedMotion.matches) delete video.dataset.playing;
        return;
      }

      if (!video.paused) return;
      video.muted = true;
      void video.play().then(() => {
        // A scroll can cover the card while an asynchronous play request settles.
        if (disposed || !available()) video.pause();
      }).catch((error) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        // Autoplay can be blocked by a device's power/data policy; retain the poster.
        if (!disposed) delete video.dataset.playing;
      });
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updatePlayback();
    });
    observer.observe(video);

    const preload = prepareVideo(video, reducedMotion);

    const modalObserver = new MutationObserver(updatePlayback);
    modalObserver.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    if (step) modalObserver.observe(step, { attributes: true, attributeFilter: ["data-covered"] });
    if (stack) modalObserver.observe(stack, { attributes: true, attributeFilter: ["data-scrolling"] });
    reducedMotion.addEventListener("change", updatePlayback);
    document.addEventListener("visibilitychange", updatePlayback);

    return () => {
      disposed = true;
      observer.disconnect();
      preload.disconnect();
      modalObserver.disconnect();
      reducedMotion.removeEventListener("change", updatePlayback);
      document.removeEventListener("visibilitychange", updatePlayback);
      video.pause();
    };
  }, [media.videoSrc]);

  return (
    <>
      <Image
        className={mediaClassName}
        src={media.src}
        alt={decorative ? "" : media.alt}
        width={media.width ?? 1600}
        height={media.height ?? 1178}
        sizes="(max-width: 900px) 100vw, 65vw"
        loading={decorative ? "lazy" : "eager"}
        style={{ objectPosition: media.position }}
      />
      <video
        ref={videoRef}
        className={`${mediaClassName} project-video`}
        width={media.width ?? 1600}
        height={media.height ?? 1178}
        src={media.videoSrc}
        poster={media.src}
        preload="none"
        muted
        loop
        playsInline
        controls={false}
        disablePictureInPicture
        tabIndex={-1}
        aria-hidden="true"
        style={{ objectPosition: media.position }}
        onPlaying={(event) => { event.currentTarget.dataset.playing = "true"; }}
        onError={(event) => { delete event.currentTarget.dataset.playing; }}
      />
    </>
  );
}
