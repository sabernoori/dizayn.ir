export function autoplay(root, advance, delay) {
  const controller = new AbortController();
  const { signal } = controller;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let timer, visible = false, hovering = false, touching = false;
  function schedule() {
    clearTimeout(timer);
    if (signal.aborted || !visible || document.hidden || reduced.matches ||
        hovering || touching || root.matches(":focus-within")) return;
    timer = setTimeout(() => {
      advance();
      schedule();
    }, delay);
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= .2;
    schedule();
  }, {threshold:[0,.2]});
  observer.observe(root);
  root.addEventListener("pointerenter", e => {
    hovering = e.pointerType === "mouse";
    schedule();
  }, {signal});
  root.addEventListener("pointerleave", () => {hovering=false; schedule()}, {signal});
  root.addEventListener("pointerdown", () => {touching=true; schedule()}, {signal});
  for (const event of ["pointerup","pointercancel"]) {
    window.addEventListener(event, () => {
      if (touching) {touching=false; schedule()}
    }, {signal});
  }
  root.addEventListener("focusin", schedule, {signal});
  root.addEventListener("focusout", () => queueMicrotask(schedule), {signal});
  root.addEventListener("scroll", schedule, {capture:true, passive:true, signal});
  reduced.addEventListener("change", schedule, {signal});
  document.addEventListener("visibilitychange", schedule, {signal});
  document.addEventListener("astro:before-swap", () => {
    controller.abort();
    observer.disconnect();
    clearTimeout(timer);
  }, {once:true});
}
