export function labelSwitch(button: HTMLButtonElement) {
  const day = document.documentElement.dataset.theme === "light";
  button.setAttribute("aria-label", day ? "Turn the light off" : "Turn the light on");
  button.setAttribute("aria-pressed", String(day));
  button.title = day ? "Pull for dark" : "Pull for light";
}

let running: ViewTransition | undefined;

export function reveal(button: HTMLButtonElement, reduceMotion: boolean) {
  const root = document.documentElement;
  const next = root.dataset.theme === "light" ? "dark" : "light";
  const day = next === "light";
  const apply = () => {
    root.dataset.theme = next;
    root.style.colorScheme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", day ? "#f6f7f9" : "#030303");
    try { localStorage.setItem("pa-theme", next); } catch { /* Private browsing. */ }
    labelSwitch(button);
    window.dispatchEvent(new Event("cvport:theme"));
  };

  running?.skipTransition();
  if (reduceMotion || !document.startViewTransition || !CSS.supports("selector(::view-transition-new(root))")) {
    apply();
    return;
  }

  // Use the actual rebounding bulb position, including any lateral swing.
  const rect = button.getBoundingClientRect();
  const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
  const r = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)));
  const clip = (radius: number) => "circle(" + radius + "px at " + x + "px " + y + "px)";
  const transition = document.startViewTransition(apply);
  running = transition;
  transition.ready.then(() => {
    root.animate({
      clipPath: day ? [clip(0), clip(r)] : [clip(r), clip(0)],
    }, {
      duration: day ? 900 : 700,
      easing: day ? "cubic-bezier(.23,1,.32,1)" : "cubic-bezier(.77,0,.175,1)",
      fill: "both",
      pseudoElement: day ? "::view-transition-new(root)" : "::view-transition-old(root)",
    });
  }).catch(() => {
    // A superseding click, resize, or hidden tab may skip the animation.
    // The browser still runs its update callback.
    transition.skipTransition();
  });
  transition.finished.then(() => {
    if (running === transition) running = undefined;
  });
}
