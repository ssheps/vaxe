import { useState, type FormEvent } from "react";
import { ApiError, signIn } from "./api";
import { explain } from "./text";

export function SignIn({ done }: { done: () => void }) {
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await signIn(token.trim());
      done();
    } catch (reason) {
      setError(
        reason instanceof ApiError && reason.status === 401
          ? "Ключ не подошёл."
          : explain(reason),
      );
      setBusy(false);
    }
  }
  return (
    <form className="docs-notice" onSubmit={submit}>
      <h1>vaxe-doc</h1>
      <label>
        Ключ доступа
        <input
          type="password"
          autoComplete="current-password"
          required
          value={token}
          onChange={(event) => setToken(event.target.value)}
        />
      </label>
      <p>Это DOCS_API_KEY из backend/.env.local.</p>
      {error && <p role="alert">{error}</p>}
      <button className="docs-primary" disabled={busy}>
        Войти
      </button>
    </form>
  );
}
