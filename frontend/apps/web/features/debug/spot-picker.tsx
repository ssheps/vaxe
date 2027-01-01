import { Select } from "../select/select";
import type { Debug } from "./debug";
import { places, spotOf } from "./world";

const options = places.map(({ key, spot, country }) => ({
  value: key,
  label: spot.name,
  detail: country,
}));

/** Puts the guest into any city: the server answers as if the browser were there. */
export function SpotPicker({
  debug: { spot, returning },
  change,
  kept,
  keep,
}: {
  debug: Debug;
  change: (next: Partial<Debug>) => void;
  /** The place outlives a reload. */
  kept: boolean;
  keep: (on: boolean) => void;
}) {
  return (
    <fieldset className="debug-spot">
      <legend>Где я</legend>
      <Select
        label="Город или страна"
        bare
        placeholder="Настоящее место"
        search="Такого места в списке нет"
        options={options}
        value={places.find((place) => place.spot === spot)?.key ?? null}
        onChange={(key) => change({ spot: spotOf(key) })}
      />
      {spot && (
        <button type="button" onClick={() => change({ spot: null })}>
          Вернуть настоящее место
        </button>
      )}
      <label>
        <input
          type="checkbox"
          checked={kept}
          onChange={(e) => keep(e.target.checked)}
        />
        Запомнить место
      </label>
      <small>Останется после перезагрузки, пока галочка стоит.</small>
      <label>
        <input
          type="checkbox"
          checked={returning}
          onChange={(e) => change({ returning: e.target.checked })}
        />
        Уже был в нашем городе
      </label>
      <small>
        С галочкой неподдерживаемое место оставит последний наш город, как при
        поездке или ВПН. Без неё покажет карточку «ещё не доехали».
      </small>
    </fieldset>
  );
}
