"use client";
import { useState } from "react";

export default function Settings() {
  const [stun, setStun] = useState(
    process.env.NEXT_PUBLIC_STUN_SERVER || "stun:stun.l.google.com:19302",
  );

  return (
    <div className="card" style={{ maxWidth: 640 }}>
      <h1 style={{ margin: "0 0 6px" }}>Settings</h1>
      <p style={{ color: "#A1A1B8", lineHeight: 1.6 }}>
        Connection settings are read from environment variables. TURN
        credentials are server-side only and are fetched via the authenticated{" "}
        <code
          style={{
            background: "rgba(255,255,255,.10)",
            padding: "2px 6px",
            borderRadius: 6,
          }}
        >
          /api/turn
        </code>{" "}
        endpoint - they are never baked into the client bundle.
      </p>

      <label style={{ fontSize: 13, color: "#A1A1B8", fontWeight: 600 }}>
        STUN server (NEXT_PUBLIC_STUN_SERVER)
      </label>
      <input
        className="input"
        value={stun}
        onChange={(e) => setStun(e.target.value)}
        style={{ marginTop: 6 }}
      />

      <p
        style={{
          fontSize: 13,
          color: "#A1A1B8",
          marginTop: 12,
          lineHeight: 1.6,
        }}
      >
        To use TURN in production, set{" "}
        <code
          style={{
            background: "rgba(255,255,255,.10)",
            padding: "2px 6px",
            borderRadius: 6,
          }}
        >
          TURN_SERVER_URL
        </code>
        ,{" "}
        <code
          style={{
            background: "rgba(255,255,255,.10)",
            padding: "2px 6px",
            borderRadius: 6,
          }}
        >
          TURN_USERNAME
        </code>{" "}
        and{" "}
        <code
          style={{
            background: "rgba(255,255,255,.10)",
            padding: "2px 6px",
            borderRadius: 6,
          }}
        >
          TURN_CREDENTIAL
        </code>{" "}
        in{" "}
        <code
          style={{
            background: "rgba(255,255,255,.10)",
            padding: "2px 6px",
            borderRadius: 6,
          }}
        >
          .env.local
        </code>{" "}
        and restart. Without TURN, peers behind symmetric NATs may fail to
        connect - this is a network limitation, not a bug in the WebRTC code.
      </p>

      <div
        className="card"
        style={{
          marginTop: 16,
          background: "rgba(168,85,247,.12)",
          border: "1px solid rgba(168,85,247,.25)",
        }}
      >
        <b>🔒 How E2EE works in PeerLink</b>
        <ul
          style={{
            fontSize: 14,
            lineHeight: 1.7,
            paddingLeft: 18,
            marginBottom: 0,
            color: "#D4D4E0",
          }}
        >
          <li>Each peer generates an ephemeral ECDH P-256 keypair per room.</li>
          <li>
            Public keys are exchanged via signaling; private keys never leave
            the browser.
          </li>
          <li>
            A fresh AES-256-GCM file key is generated per file, wrapped with the
            pairwise KEK, and sent over the DataChannel.
          </li>
          <li>
            Chunks are encrypted with that file key (16 KiB chunks, unique IV
            per chunk).
          </li>
          <li>
            Receiver decrypts, reassembles, and SHA-256 verifies. Fingerprint
            shown in the room lets you verify the peer out-of-band.
          </li>
        </ul>
      </div>
    </div>
  );
}
