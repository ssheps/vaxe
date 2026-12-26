/** The common drawing: for a scene that could not be loaded. */
export function Sketch({ dark }: { dark: boolean }) {
  const image = `url(/sketchbook-${dark ? "night" : "day"}.svg)`;
  return <div className="panorama" style={{ backgroundImage: image }} />;
}
