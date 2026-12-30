import { useState } from "react";
import { useLanguage } from "../../i18n/language";
import { EventDialog, StepTitle } from "./dialog";
import { fill, isMember } from "./model";
import { SignIn } from "./sign-in";
import { useMe } from "./use-me";

export function AccountButton({ leaving }: { leaving: () => void }) {
  const e = useLanguage().t.events;
  const { me, leave } = useMe();
  const [open, show] = useState(false);
  const account = me?.account;
  const member = isMember(me);
  if (!me) return null;
  return (
    <>
      <button className="account ev-account" onClick={() => show(true)}>
        {account?.name ?? e.signIn}
      </button>
      {open && (
        <EventDialog
          size="step"
          label={member ? e.accountTitle : e.signInTitle}
          close={() => show(false)}
        >
          {account && member ? (
            <div className="ev-step">
              <StepTitle>{account.name}</StepTitle>
              <p>{fill(e.accountNote, { email: account.email })}</p>
              <button
                className="ev-line ev-wide"
                onClick={() => {
                  show(false);
                  void leave();
                }}
              >
                {e.signOut}
              </button>
            </div>
          ) : (
            <SignIn
              title={e.signInTitle}
              note={e.signInNote}
              returnTo={window.location.pathname + window.location.search}
              leaving={leaving}
              done={() => show(false)}
            />
          )}
        </EventDialog>
      )}
    </>
  );
}
