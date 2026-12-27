import { useState, type FormEvent } from "react";
import { ApiError, signIn } from "./api";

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
          : "Не удалось войти. Попробуйте ещё раз.",
      );
      setBusy(false);
    }
  }
  return (
    <main className="admin-notice">
      <form onSubmit={submit}>
        <h1>Админка vaxe</h1>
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
        <p>
          Это ADMIN_KEY из backend/.env.local. Если его там нет, подойдёт ключ
          vaxe-doc, DOCS_API_KEY.
        </p>
        {error && <p role="alert">{error}</p>}
        <button className="admin-primary" disabled={busy}>
          Войти
        </button>
      </form>
    </main>
  );
}
