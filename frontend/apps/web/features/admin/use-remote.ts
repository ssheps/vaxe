import { useEffect, useState } from "react";
import { ApiError } from "./api";

export type Remote<T> =
  | { status: "loading" | "locked" | "missing" | "error" }
  | { status: "ready"; data: T };

/** `load` has to be stable: a new function means another request. */
export function useRemote<T>(
  load: (signal: AbortSignal) => Promise<T>,
  revision: number,
): Remote<T> {
  const [answer, setAnswer] = useState<{
    load: typeof load;
    revision: number;
    state: Remote<T>;
  }>();
  useEffect(() => {
    const controller = new AbortController();
    const show = (state: Remote<T>) => {
      if (!controller.signal.aborted) setAnswer({ load, revision, state });
    };
    load(controller.signal).then(
      (data) => show({ status: "ready", data }),
      (reason: unknown) => {
        const code = reason instanceof ApiError ? reason.status : 0;
        show({
          status: code === 401 ? "locked" : code === 404 ? "missing" : "error",
        });
      },
    );
    return () => controller.abort();
  }, [load, revision]);
  return answer?.load === load && answer.revision === revision
    ? answer.state
    : { status: "loading" };
}
