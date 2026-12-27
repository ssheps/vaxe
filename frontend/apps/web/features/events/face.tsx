const hues = ["#fbe3a4", "#cfe7de", "#e5e0f7", "#f9cfa9", "#f7c9c0", "#d5e6f5"];

/** The first letter instead of a portrait. The colour stays with the name. */
export function Face({ name }: { name: string }) {
  const letters = Array.from(name);
  const sum = letters.reduce(
    (n, letter) => n + (letter.codePointAt(0) ?? 0),
    0,
  );
  return (
    <span
      className="ev-ava"
      aria-hidden="true"
      style={{ background: hues[sum % hues.length] }}
    >
      {letters[0]?.toUpperCase()}
    </span>
  );
}
