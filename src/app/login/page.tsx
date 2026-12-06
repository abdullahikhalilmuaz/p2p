"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { refresh } = useAuth();

  async function submit(e: any) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    const r = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) {
      setErr(j.error || "Login failed");
      return;
    }
    await refresh();
    router.push("/dashboard");
  }

  return (
    <div className="authWrap">
      <div className="card authCard" style={{ padding: 28 }}>
        <div className="logo" style={{ textAlign: "center", fontSize: 28 }}>
          Peer<span>Link</span> 🔗
        </div>
        <h1 style={{ textAlign: "center", margin: "6px 0" }}>Welcome back</h1>
        <p style={{ textAlign: "center", color: "#A1A1B8", marginTop: 0 }}>
          Log in to transfer files securely, peer to peer.
        </p>

        <form
          onSubmit={submit}
          style={{ display: "grid", gap: 12, marginTop: 16 }}
        >
          <label style={{ fontSize: 13, color: "#A1A1B8", fontWeight: 600 }}>
            Email
          </label>
          <input
            className="input"
            placeholder="you@example.com"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <label style={{ fontSize: 13, color: "#A1A1B8", fontWeight: 600 }}>
            Password
          </label>
          <input
            className="input"
            placeholder="••••••••"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {err && (
            <div
              style={{
                color: "#FCA5A5",
                fontSize: 14,
                background: "rgba(220,38,38,.15)",
                padding: "10px 12px",
                borderRadius: 10,
              }}
            >
              {err}
            </div>
          )}
          <button className="btn" disabled={busy} style={{ marginTop: 4 }}>
            {busy ? "Logging in…" : "Log in"}
          </button>
        </form>

        <p style={{ textAlign: "center", fontSize: 14 }}>
          No account? <Link href="/register">Create one</Link>
        </p>

        <div
          style={{
            marginTop: 16,
            padding: 12,
            borderRadius: 12,
            background: "rgba(168,85,247,.12)",
            border: "1px solid rgba(168,85,247,.25)",
            fontSize: 12,
            color: "#C7C7D6",
            textAlign: "center",
            lineHeight: 1.5,
          }}
        >
          🔒 Files are encrypted with AES-256-GCM before they leave your device.
          The server never sees plaintext files or keys.
        </div>
      </div>
    </div>
  );
}
