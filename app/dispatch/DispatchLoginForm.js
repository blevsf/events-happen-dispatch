"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DispatchLoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/dispatch-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setBusy(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "Something went wrong.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={onSubmit}>
        <div className="login-brand">
          <div className="brand-mark">EH</div>
          <div>
            <div className="brand-name">Events Happen</div>
            <div className="brand-sub">Dispatcher sign-in</div>
          </div>
        </div>
        {error && <div className="login-error">{error}</div>}
        <div className="field" style={{ marginBottom: 16 }}>
          <label>Password</label>
          <input
            type="password"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Dispatch password"
            required
          />
        </div>
        <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <div className="login-foot">Driver? Go to <a href="/driver">the driver sign-in</a> instead.</div>
      </form>
    </div>
  );
}
