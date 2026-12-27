// Fetch metadata just ahead of the card. A large scroll can skip right past
// it, so leave decoding and playback to the separate visibility observers.
export function prepareVideo(video: HTMLVideoElement, motion: MediaQueryList) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    if (!motion.matches && video.paused) video.preload = "metadata";
    observer.disconnect();
  }, { rootMargin: "320px 0px" });
  observer.observe(video);
  return observer;
}
