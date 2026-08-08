import Link from "next/link";

export default function Home() {
  return (
    <div className="login-wrap">
      <div className="login-card" style={{ textAlign: "center" }}>
        <div className="login-brand" style={{ justifyContent: "center" }}>
          <div className="brand-mark">EH</div>
          <div style={{ textAlign: "left" }}>
            <div className="brand-name">Events Happen</div>
            <div className="brand-sub">Dispatch</div>
          </div>
        </div>
        <p style={{ color: "var(--text-secondary)", fontSize: 13.5, margin: "0 0 20px" }}>
          Choose how you're signing in.
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <Link href="/dispatch" className="btn btn-primary btn-block">
            Dispatcher login
          </Link>
          <Link href="/driver" className="btn btn-block">
            Driver login
          </Link>
        </div>
      </div>
    </div>
  );
}
