import {
  languages,
  season,
  type CityConfig,
  type Config,
  type Template,
  type Text,
} from "./model";

const parts = [
  ["morning", "Утро и день"],
  ["evening", "Вечер"],
  ["night", "Ночь"],
] as const;

export function ConfigView({
  city,
  reload,
}: {
  city: CityConfig;
  reload: () => void;
}) {
  const { config } = city;
  const updated =
    city.updatedAt &&
    new Intl.DateTimeFormat("ru", {
      dateStyle: "long",
      timeStyle: "short",
    }).format(new Date(city.updatedAt));
  return (
    <article>
      <header className="admin-head">
        <h1>{city.name}</h1>
        <button className="admin-button" onClick={reload}>
          Обновить
        </button>
      </header>
      <dl className="admin-facts">
        <Fact name="Страна">{city.country}</Fact>
        <Fact name="Гостям">{city.open ? "Открыт" : "Закрыт"}</Fact>
        <Fact name="Часовой пояс">{city.timeZone ?? "Не задан"}</Fact>
        {config && (
          <>
            <Fact name="Сцена">{config.scene ?? "Типовая"}</Fact>
            <Fact name="Версия">{city.version}</Fact>
            <Fact name="Изменён">{updated}</Fact>
          </>
        )}
      </dl>
      {config ? (
        <Contents config={config} month={city.month} />
      ) : (
        <p>
          Конфига нет: гости видят только «Своё событие». Создайте файл{" "}
          <code>backend/resources/city-configs/{city.slug}.json</code> и
          выполните <code>make city-configs</code>.
        </p>
      )}
    </article>
  );
}

function Contents({ config, month }: { config: Config; month: number }) {
  const inSeason = (template: Template) => template.months.includes(month);
  const label = (code: string) => {
    const found = config.templates.find((t) => t.code === code);
    return found && inSeason(found) ? [found.label.ru] : [];
  };
  return (
    <>
      <section>
        <h2>Что видит гость сейчас</h2>
        <dl className="admin-order">
          {parts.map(([part, name]) => (
            <div key={part}>
              <dt>{name}</dt>
              <dd>
                <ol>
                  {config.order[part].flatMap(label).map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                  <li>Своё событие</li>
                </ol>
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <section>
        <h2>Шаблоны событий: {config.templates.length}</h2>
        {config.templates.map((template) => (
          <section
            key={template.code}
            className="admin-template"
            data-off={inSeason(template) ? undefined : ""}
          >
            <h3>
              {template.label.ru} <code>{template.code}</code>
            </h3>
            <p>
              {template.time === "dawn" ? "На рассвете" : template.time}
              {" · "}
              {season(template.months)}
              {template.light && " · с подсказкой о свете"}
              {!inSeason(template) && <strong>Сейчас скрыт: не сезон</strong>}
            </p>
            <Texts
              name={"Тексты шаблона " + template.label.ru}
              rows={[
                ["Карточка", template.label],
                ["Название", template.title],
                ...template.phrases.map((phrase, i): [string, Text] => [
                  "Фраза " + (i + 1),
                  phrase,
                ]),
              ]}
            />
          </section>
        ))}
      </section>
      <section>
        <h2>Места: {config.places.length}</h2>
        {config.places.length > 0 ? (
          <Texts
            name="Места"
            rows={config.places.map((place, i) => [
              <a
                key="map"
                href={`https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lng}#map=17/${place.lat}/${place.lng}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`${i + 1}. На карте: ${place.name.ru}`}
              >
                {i + 1}. На карте
              </a>,
              place.name,
            ])}
          />
        ) : (
          <p>Быстрых мест нет.</p>
        )}
      </section>
      <details>
        <summary>Исходный JSON</summary>
        <pre tabIndex={0} aria-label="Исходный JSON">
          {JSON.stringify(config.raw, null, 2)}
        </pre>
      </details>
    </>
  );
}

function Fact({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Texts({
  name,
  rows,
}: {
  name: string;
  rows: [React.ReactNode, Text][];
}) {
  return (
    <div className="admin-scroll" tabIndex={0} role="region" aria-label={name}>
      <table>
        <thead>
          <tr>
            <td />
            {languages.map((language) => (
              <th key={language} scope="col">
                {language.toUpperCase()}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {/* A config is replaced as a whole, its rows have no identity of their own. */}
          {rows.map(([title, text], i) => (
            <tr key={i}>
              <th scope="row">{title}</th>
              {languages.map((language) => (
                <td key={language} lang={language}>
                  {text[language]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
