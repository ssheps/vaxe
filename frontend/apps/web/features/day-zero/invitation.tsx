import { useRef, useState } from "react";
import { Copy, Check } from "lucide-react";
import { useLanguage } from "../../i18n/language";
import { dayText } from "./messages";

export function Invitation({
  draft,
  cancel,
}: {
  draft: string;
  cancel: () => void;
}) {
  const { locale } = useLanguage();
  const text = dayText[locale];
  const input = useRef<HTMLTextAreaElement>(null);
  const [message, setMessage] = useState(draft);
  const [status, setStatus] = useState<
    "idle" | "copying" | "copied" | "manual"
  >("idle");
  async function copy() {
    const area = input.current;
    if (!area) return;
    setStatus("copying");
    try {
      await navigator.clipboard.writeText(message);
      if (area.value === message) setStatus("copied");
    } catch {
      if (area.isConnected && area.value === message) {
        area.focus();
        area.select();
        setStatus("manual");
      }
    }
  }
  return (
    <>
      <h2 id="modal-title">{text.invite}</h2>
      <textarea
        ref={input}
        value={message}
        aria-label={text.message}
        maxLength={500}
        rows={5}
        onChange={(event) => {
          setMessage(event.target.value);
          setStatus("idle");
        }}
      />
      <p className="explain">{text.private}</p>
      <div className="choices">
        <button
          className="primary"
          disabled={!message.trim() || status === "copying"}
          onClick={copy}
        >
          {status === "copied" ? <Check /> : <Copy />}
          {text.copy}
        </button>
        <button className="soft" onClick={cancel}>
          {text.cancel}
        </button>
      </div>
      <div className="feedback" role="status">
        {status === "copied"
          ? text.copied
          : status === "manual"
            ? text.manual
            : ""}
      </div>
    </>
  );
}
