const gap = 6;
const edge = 8;
/** Not a whole number of rows: a cut one shows that the list goes on. */
const tallest = 296;

/**
 * Puts the list at its field: below, or above when there is more room.
 * The keyboard of a phone takes a part of the window, so only the visible part counts.
 */
export function place(
  field: HTMLElement,
  panel: HTMLElement,
  list: HTMLElement,
) {
  const box = field.getBoundingClientRect();
  const page = document.documentElement;
  const top = window.visualViewport?.offsetTop ?? 0;
  const bottom = top + (window.visualViewport?.height ?? page.clientHeight);
  const below = bottom - box.bottom - gap - edge;
  const above = box.top - top - gap - edge;
  const up = below < Math.min(list.scrollHeight, tallest) && above > below;
  const { style } = panel;
  // A narrow field still gets readable options.
  style.width = Math.max(box.width, 190) + "px";
  list.style.maxHeight =
    Math.max(88, Math.min(tallest, up ? above : below)) + "px";
  style.top = up ? "auto" : box.bottom + gap + "px";
  style.bottom = up ? page.clientHeight - box.top + gap + "px" : "auto";
  const last = page.clientWidth - panel.offsetWidth - edge;
  style.left = Math.max(edge, Math.min(box.left, last)) + "px";
}
