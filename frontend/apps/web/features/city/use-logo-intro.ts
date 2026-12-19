import { useLayoutEffect, useRef } from "react";

export function useLogoIntro() {
  const target = useRef<SVGUseElement>(null);
  const intro = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const mark = target.current;
    const layer = intro.current;
    const star = layer?.querySelector("svg");
    const veil = layer?.querySelector("span");
    const logo = mark?.ownerSVGElement;
    if (!mark || !logo || !layer || !star || !veil) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    layer.hidden = false;
    if (
      motion.matches ||
      window.scrollY > 0 ||
      getComputedStyle(layer).visibility === "hidden" ||
      !star.clientWidth
    ) {
      layer.hidden = true;
      return;
    }

    // Use the logo's viewBox even while the external SVG is loading.
    const crop = star.viewBox.baseVal;
    const rect = logo.getBoundingClientRect();
    const unit = rect.width / logo.viewBox.baseVal.width;
    const x =
      rect.left + (crop.x + crop.width / 2) * unit - layer.clientWidth / 2;
    const y = rect.top + rect.height / 2 - layer.clientHeight / 2;
    const scale = (crop.width * unit) / star.getBoundingClientRect().width;
    const timing = { delay: 280, duration: 820, fill: "both" } as const;
    const flight = star.animate(
      [
        { transform: "translate(0, 0) rotate(0deg) scale(1)" },
        {
          transform: `translate(${x}px, ${y}px) rotate(360deg) scale(${scale})`,
        },
      ],
      { ...timing, easing: "cubic-bezier(.45, 0, .18, 1)" },
    );
    const fade = veil.animate(
      { opacity: [1, 0] },
      { ...timing, easing: "ease-in-out" },
    );
    const hideMark = mark.animate({ opacity: [0, 0] }, timing);
    const controller = new AbortController();
    const finish = () => {
      controller.abort();
      layer.hidden = true;
      flight.cancel();
      fade.cancel();
      hideMark.cancel();
    };
    const options = { signal: controller.signal };
    flight.addEventListener("finish", finish, options);
    motion.addEventListener("change", finish, options);
    for (const event of ["resize", "scroll", "pointerdown", "keydown"]) {
      window.addEventListener(event, finish, options);
    }
    return finish;
  }, []);

  return { target, intro };
}
