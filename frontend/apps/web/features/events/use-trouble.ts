import { useLanguage } from "../../i18n/language";

/** Turns a reason from the server into words. */
export function useTrouble() {
  const words: Record<string, string> = useLanguage().t.eventErrors;
  return (reason: string) => words[reason] ?? words.offline ?? "";
}
