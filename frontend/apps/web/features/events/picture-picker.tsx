import { useState } from "react";
import { ImagePlus } from "lucide-react";
import { useLanguage } from "../../i18n/language";
import { Trouble } from "./dialog";
import type { Draft } from "./draft";
import { fill } from "./model";
import { lookOf, picturesFor, shrink } from "./pictures";

export function PhotoInput({
  label,
  add,
  chosen,
}: {
  label: string;
  add?: boolean;
  chosen: (photo: string) => void;
}) {
  const e = useLanguage().t.events;
  const [trouble, fail] = useState<string | null>(null);
  return (
    <>
      <label className={add ? "ev-pick ev-add" : "ev-again"}>
        <input
          type="file"
          accept="image/*"
          onChange={(event) => {
            const input = event.target;
            const file = input.files?.[0];
            if (!file) return;
            void shrink(file).then((result) => {
              input.value = "";
              if ("photo" in result) {
                fail(null);
                chosen(result.photo);
              } else fail(e[result.trouble]);
            });
          }}
        />
        {add && <ImagePlus />}
        {label}
      </label>
      {trouble && <Trouble text={trouble} />}
    </>
  );
}

export function PicturePicker({
  draft,
  set,
}: {
  draft: Draft;
  set: (change: Partial<Draft>) => void;
}) {
  const e = useLanguage().t.events;
  const own = draft.photo;
  return (
    <div className="ev-pictures">
      <div role="group" aria-label={e.picture}>
        {picturesFor(draft.kind).map((code, i) => {
          const look = lookOf(code, draft.slug);
          return (
            <button
              key={code}
              type="button"
              className={"ev-pick " + look.fit}
              aria-label={fill(e.pictureName, { n: i + 1 })}
              aria-pressed={!draft.withPhoto && draft.picture === code}
              style={{ background: look.bg }}
              onClick={() => set({ picture: code, withPhoto: false })}
            >
              <span style={{ backgroundImage: `url(${look.src})` }} />
            </button>
          );
        })}
        {own ? (
          <button
            type="button"
            className="ev-pick photo"
            aria-label={e.ownPhoto}
            aria-pressed={draft.withPhoto}
            onClick={() => set({ withPhoto: true })}
          >
            <span style={{ backgroundImage: `url("${own}")` }} />
          </button>
        ) : (
          <PhotoInput
            add
            label={e.ownPhoto}
            chosen={(photo) => set({ photo, withPhoto: true })}
          />
        )}
      </div>
      {own && (
        <div className="ev-photo-note">
          <PhotoInput
            label={e.otherPhoto}
            chosen={(photo) => set({ photo, withPhoto: true })}
          />
          <small>{e.photoNote}</small>
        </div>
      )}
    </div>
  );
}
