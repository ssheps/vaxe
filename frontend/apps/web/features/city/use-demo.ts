import { initial, parseDemo, type Demo } from "./model";
import { useLocalState } from "../use-local-state";

export function useDemo(key: string) {
  const {
    value: demo,
    save,
    damaged,
    offline,
  } = useLocalState(key, initial, parseDemo);
  function update(patch: Partial<Demo>) {
    save({ ...demo, ...patch });
  }
  return { demo, update, damaged, offline };
}
