export function createCardFilter(container) {
  const cards = [...container.children];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let animations = [];

  return async function filter(matches, animate = true) {
    const motion = animate && !reducedMotion.matches;
    const opacity = getComputedStyle(container).opacity;
    animations.forEach(animation => animation.cancel());
    animations = [];

    if (motion) {
      const fade = container.animate([{ opacity }, { opacity: 0 }], {
        duration: 140,
        easing: "ease-in",
        fill: "forwards",
      });
      animations.push(fade);
      // A newer selection cancels the previous filter before it changes the grid.
      try {
        await fade.finished;
      } catch {
        return;
      }
      fade.cancel();
    }

    const previousHeight = container.offsetHeight;
    for (const card of cards) card.hidden = !matches(card);
    container.scrollLeft = 0;
    if (!motion) return;

    const easing = "cubic-bezier(.22,.74,.22,1)";
    const height = container.offsetHeight;
    if (previousHeight !== height) {
      animations.push(container.animate(
        [{ height: previousHeight + "px" }, { height: height + "px" }],
        { duration: 360, easing }
      ));
    }
    cards.filter(card => !card.hidden).forEach((card, index) => {
      animations.push(card.animate([
        { opacity: 0, transform: "translateY(12px)" },
        { opacity: 1, transform: "translateY(0)" },
      ], { duration: 420, delay: Math.min(index, 5) * 45, easing, fill: "backwards" }));
    });
  };
}
