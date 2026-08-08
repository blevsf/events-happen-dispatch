"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function DriverLoginForm() {
  const router = useRouter();
  const [drivers, setDrivers] = useState([]);
  const [driverId, setDriverId] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/drivers/public")
      .then((r) => r.json())
      .then((d) => {
        setDrivers(d.drivers || []);
        if (d.drivers?.[0]) setDriverId(d.drivers[0].id);
      });
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/driver-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ driverId, pin }),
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
            <div className="brand-sub">Driver sign-in</div>
          </div>
        </div>
        {error && <div className="login-error">{error}</div>}
        <div className="field" style={{ marginBottom: 14 }}>
          <label>Your name</label>
          <select value={driverId} onChange={(e) => setDriverId(e.target.value)} required>
            {drivers.length === 0 && <option value="">No drivers set up yet</option>}
            {drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="field" style={{ marginBottom: 16 }}>
          <label>PIN</label>
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="Your PIN"
            required
          />
        </div>
        <button className="btn btn-primary btn-block" type="submit" disabled={busy || !driverId}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <div className="login-foot">Dispatcher? Go to <a href="/dispatch">the dispatcher sign-in</a> instead.</div>
      </form>
    </div>
  );
}
