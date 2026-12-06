"use client";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";

export default function Profile() {
  const { user, refresh } = useAuth();
  const [name, setName] = useState("");
  const [currentPassword, setCurrent] = useState("");
  const [newPassword, setNew] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function save(e: any) {
    e.preventDefault();
    setMsg("");
    setErr("");
    const r = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name || undefined,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      }),
    });
    const j = await r.json();
    if (!r.ok) {
      setErr(j.error);
      return;
    }
    setMsg("Profile updated.");
    setCurrent("");
    setNew("");
    await refresh();
  }

  if (!user) return <div className="card">Please log in.</div>;

  const initial = (user.name?.[0] || "U").toUpperCase();

  return (
    <div className="grid grid2">
      <div className="card">
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 999,
              display: "grid",
              placeItems: "center",
              fontSize: 22,
              fontWeight: 800,
              color: "#fff",
              background: "linear-gradient(135deg,#A855F7,#7C3AED)",
              flexShrink: 0,
            }}
          >
            {initial}
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24 }}>Profile</h1>
            <div style={{ fontSize: 13, color: "#A1A1B8" }}>
              Your PeerLink account
            </div>
          </div>
        </div>

        <div style={{ marginTop: 20, display: "grid", gap: 12 }}>
          <div
            style={{
              padding: "12px 14px",
              borderRadius: 12,
              background: "rgba(255,255,255,.05)",
              border: "1px solid rgba(255,255,255,.08)",
            }}
          >
            <div style={{ fontSize: 12, color: "#A1A1B8" }}>Name</div>
            <b>{user.name}</b>
          </div>
          <div
            style={{
              padding: "12px 14px",
              borderRadius: 12,
              background: "rgba(255,255,255,.05)",
              border: "1px solid rgba(255,255,255,.08)",
            }}
          >
            <div style={{ fontSize: 12, color: "#A1A1B8" }}>Email</div>
            <b style={{ wordBreak: "break-all" }}>{user.email}</b>
          </div>
          <div
            style={{
              padding: "12px 14px",
              borderRadius: 12,
              background: "rgba(255,255,255,.05)",
              border: "1px solid rgba(255,255,255,.08)",
            }}
          >
            <div style={{ fontSize: 12, color: "#A1A1B8" }}>
              Account created
            </div>
            <b>{new Date(user.createdAt).toLocaleString()}</b>
          </div>
        </div>

        <p
          style={{
            fontSize: 13,
            color: "#A1A1B8",
            marginTop: 16,
            lineHeight: 1.5,
          }}
        >
          🔒 Password is stored only as a bcrypt hash. It is never stored or
          shown in plaintext.
        </p>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Update profile</h3>
        <form onSubmit={save} style={{ display: "grid", gap: 12 }}>
          <div>
            <label style={{ fontSize: 13, color: "#A1A1B8", fontWeight: 600 }}>
              Display name
            </label>
            <input
              className="input"
              placeholder={user.name}
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{ marginTop: 6 }}
            />
          </div>
          <div>
            <label style={{ fontSize: 13, color: "#A1A1B8", fontWeight: 600 }}>
              Current password{" "}
              <span style={{ fontWeight: 400 }}>(to change password)</span>
            </label>
            <input
              className="input"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrent(e.target.value)}
              style={{ marginTop: 6 }}
            />
          </div>
          <div>
            <label style={{ fontSize: 13, color: "#A1A1B8", fontWeight: 600 }}>
              New password
            </label>
            <input
              className="input"
              type="password"
              value={newPassword}
              onChange={(e) => setNew(e.target.value)}
              style={{ marginTop: 6 }}
            />
          </div>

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
          {msg && (
            <div
              style={{
                color: "#6EE7B7",
                fontSize: 14,
                background: "rgba(16,185,129,.15)",
                padding: "10px 12px",
                borderRadius: 10,
              }}
            >
              ✓ {msg}
            </div>
          )}

          <button className="btn">Save changes</button>
        </form>
      </div>
    </div>
  );
}
