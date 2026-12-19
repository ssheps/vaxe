import { useLanguage } from "../../i18n/language";
import { useRef, useLayoutEffect, type ReactNode } from "react";
import { ArrowRight, Plus, X } from "lucide-react";
import { initial, radii, type Demo, type Note } from "./model";
import { Compose, type Draft } from "./compose";
function Modal({
  children,
  close,
}: {
  children: ReactNode;
  close: () => void;
}) {
  const { t } = useLanguage();
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="sheet">
        <button className="circle dismiss" aria-label={t.close} onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}

export type Panel = "location" | "profile" | "founder" | "pulse" | Draft | Note;
type Props = {
  panel: Panel;
  setPanel: (value: Panel | null) => void;
  start: (idea?: string, interest?: string) => void;
  demo: Demo;
  update: (patch: Partial<Demo>) => void;
  resetFilters: () => void;
  bookmark: (note: Note) => ReactNode;
};
export function Panels({
  panel,
  setPanel,
  demo,
  update,
  resetFilters,
  start,
  bookmark,
}: Props) {
  const { t, locale } = useLanguage();
  const isDraft = typeof panel === "object" && "interest" in panel;
  return (
    <Modal key={isDraft ? "compose" : "detail"} close={() => setPanel(null)}>
      {panel === "location" && (
        <>
          <small>{t.location}</small>
          <h2 id="modal-title">{t.country}</h2>
          <p>{t.locationInfo}</p>
          <h3>{t.radius}</h3>
          <div className="radii">
            {radii.map((r) => (
              <button
                className="soft"
                aria-pressed={demo.radius === r}
                key={r}
                onClick={() => {
                  update({ radius: r });
                  setPanel(null);
                }}
              >
                {r} {t.km}
              </button>
            ))}
          </div>
        </>
      )}
      {panel === "profile" && (
        <>
          <small>vaxe · {t.demo}</small>
          <h2 id="modal-title">{demo.member ? t.yourProfile : t.signIn}</h2>
          <p>{t.profileInfo}</p>
          {demo.plans.length > 0 && <p>{t.badge}</p>}
          <button
            className="primary"
            onClick={() => {
              if (demo.member) {
                update(initial);
                resetFilters();
              } else update({ member: true });
              setPanel(null);
            }}
          >
            {demo.member ? t.logout : t.demoLogin}
          </button>
        </>
      )}
      {panel === "founder" && (
        <>
          <small>{t.firstPlan}</small>
          <h2 id="modal-title">{t.founder}</h2>
          <p>{t.founderInfo}</p>
          <p>{t.founderDemo}</p>
          <button className="primary" onClick={() => start()}>
            {t.first} <ArrowRight />
          </button>
        </>
      )}
      {panel === "pulse" && (
        <>
          <small>{t.about}</small>
          <h2 id="modal-title">{t.pulse}</h2>
          <p>{t.aboutInfo}</p>
          <button className="primary" onClick={() => setPanel(null)}>
            {t.back}
          </button>
        </>
      )}

      {isDraft && (
        <Compose
          draft={panel}
          demo={demo}
          create={(plan) => {
            update({ member: true, plans: [plan, ...demo.plans] });
            resetFilters();
            setPanel(null);
            window.scrollTo(0, 0);
          }}
        />
      )}
      {typeof panel === "object" && "paragraphs" in panel && (
        <>
          <small>{t.credit}</small>
          {panel.locale !== locale && (
            <p>
              {t.original} · {panel.locale.toUpperCase()}
            </p>
          )}
          <h2 lang={panel.locale} id="modal-title">
            {panel.title}
          </h2>
          {panel.paragraphs.map((paragraph, index) => (
            <p lang={panel.locale} key={panel.id + "-" + index}>
              {paragraph}
            </p>
          ))}
          <div className="actions">
            <button
              className="primary"
              onClick={() => start(panel.idea, panel.tags[0])}
            >
              <Plus />
              {t.company}
            </button>
            {bookmark(panel)}
          </div>
        </>
      )}
    </Modal>
  );
}
