"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function JoinRoom() {
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function join(e: any) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const r = await fetch(`/api/rooms/${code.toUpperCase()}/join`, {
      method: "POST",
    });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) {
      setErr(j.error || "Could not join");
      return;
    }
    router.push(`/rooms/${code.toUpperCase()}`);
  }

  const cleanCode = code.toUpperCase().trim();
  const isComplete = cleanCode.length === 6;
  // QR contains exactly the code that is typed - scanning it shows the code
  const qrUrl = isComplete
    ? `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=10&bgcolor=ffffff&color=000000&data=${encodeURIComponent(cleanCode)}`
    : "";

  return (
    <div className="card" style={{ maxWidth: 560, margin: "0 auto" }}>
      <h1 style={{ margin: "0 0 6px" }}>Join a room</h1>
      <p style={{ color: "#A1A1B8", marginTop: 0 }}>
        Enter the 6-character code shared by the host.
      </p>

      <form onSubmit={join} style={{ display: "grid", gap: 12 }}>
        <input
          className="input"
          placeholder="e.g. K7Q2XA"
          value={code}
          onChange={(e) =>
            setCode(
              e.target.value
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, "")
                .slice(0, 6),
            )
          }
          maxLength={6}
          style={{
            textTransform: "uppercase",
            letterSpacing: 6,
            fontSize: 22,
            textAlign: "center",
            fontWeight: 700,
          }}
          required
        />
        {err && <div style={{ color: "#FCA5A5" }}>{err}</div>}
        <button className="btn" disabled={busy || !isComplete}>
          {busy ? "Joining…" : "Join room"}
        </button>
      </form>

      {/* QR CODE - shows the code that is typed */}
      <div
        style={{
          marginTop: 20,
          padding: 16,
          borderRadius: 16,
          background: "rgba(255,255,255,.05)",
          border: "1px solid rgba(255,255,255,.10)",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontSize: 12,
            letterSpacing: 1.5,
            color: "#A1A1B8",
            fontWeight: 700,
          }}
        >
          QR CODE FOR THIS CODE
        </div>

        {isComplete ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrUrl}
              alt={`QR code for room code ${cleanCode}`}
              width={180}
              height={180}
              style={{
                marginTop: 12,
                borderRadius: 12,
                background: "#fff",
                padding: 6,
              }}
            />
            <div
              style={{
                marginTop: 10,
                fontSize: 20,
                fontWeight: 800,
                letterSpacing: 6,
              }}
            >
              {cleanCode}
            </div>
            <div style={{ fontSize: 13, color: "#A1A1B8", marginTop: 4 }}>
              Scan this QR to see the code:{" "}
              <b style={{ color: "#fff" }}>{cleanCode}</b>
            </div>
          </>
        ) : (
          <>
            <div
              style={{
                width: 180,
                height: 180,
                margin: "12px auto 0",
                borderRadius: 12,
                display: "grid",
                placeItems: "center",
                background: "rgba(255,255,255,.06)",
                border: "1px dashed rgba(255,255,255,.20)",
                color: "#A1A1B8",
                fontSize: 13,
                padding: 16,
              }}
            >
              Type the full 6-character code to generate its QR
            </div>
            <div style={{ marginTop: 10, fontSize: 13, color: "#A1A1B8" }}>
              {cleanCode ? `Typing: ${cleanCode}` : "Waiting for code…"}
            </div>
          </>
        )}
      </div>

      <p
        style={{
          fontSize: 13,
          color: "#8B8B9E",
          marginTop: 14,
          textAlign: "center",
        }}
      >
        Tip: The host can also show this same QR from the Create Room page.
      </p>
    </div>
  );
}
