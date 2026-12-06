"use client";
import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { PeerManager, PeerInfo, ChatMsg, TransferProgress } from "@/lib/webrtc";

interface ReceivedFile {
  transferId: string;
  fileName: string;
  fileType: string;
  url: string;
  integrity: "passed" | "failed";
  expectedHash: string;
  actualHash: string;
}

export default function RoomPage() {
  const { code } = useParams() as { code: string };
  const { user, loading } = useAuth();
  const router = useRouter();
  const [room, setRoom] = useState<any>(null);
  const [err, setErr] = useState("");
  const [peers, setPeers] = useState<PeerInfo[]>([]);
  const [conn, setConn] = useState<Record<string, string>>({});
  const [fingerprints, setFingerprints] = useState<Record<string, string>>({});
  const [chats, setChats] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [progress, setProgress] = useState<Record<string, TransferProgress>>(
    {},
  );
  const [received, setReceived] = useState<ReceivedFile[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [isHost, setIsHost] = useState(false);
  const mgrRef = useRef<PeerManager | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Load room + persisted chat history
  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push("/login");
      return;
    }
    fetch(`/api/rooms/${code}`).then(async (r) => {
      const j = await r.json();
      if (!r.ok) {
        setErr(j.error || "Room not found");
        return;
      }
      setRoom(j.room);
      setIsHost(j.room.hostId === user.id);
    });
    fetch(`/api/rooms/${code}/messages`)
      .then((r) => r.json())
      .then((j) => {
        if (j.messages)
          setChats(
            j.messages.map((m: any) => ({
              id: m._id,
              sender: m.senderName,
              senderId: m.senderId,
              text: m.message,
              at: new Date(m.createdAt).getTime(),
              via: "server" as const,
            })),
          );
      })
      .catch(() => {});
  }, [user, loading, code]);

  // Start PeerManager once user is known
  useEffect(() => {
    if (!user || !room) return;
    const mgr = new PeerManager(
      code,
      { userId: user.id, name: user.name },
      {
        onPeers: (p) => setPeers(p),
        onConnectionState: (peerId, state) =>
          setConn((prev) => ({ ...prev, [peerId]: state })),
        onChat: (m) => setChats((prev) => [...prev, m]),
        onProgress: (p) =>
          setProgress((prev) => ({ ...prev, [p.transferId + p.direction]: p })),
        onFileReceived: (info) => {
          const url = URL.createObjectURL(info.blob);
          setReceived((prev) => [
            ...prev,
            {
              transferId: info.transferId,
              fileName: info.fileName,
              fileType: info.fileType,
              url,
              integrity: info.integrity,
              expectedHash: info.expectedHash,
              actualHash: info.actualHash,
            },
          ]);
        },
        onFingerprint: (peerId, fp) =>
          setFingerprints((prev) => ({ ...prev, [peerId]: fp })),
        onLog: (m) =>
          setLogs((prev) =>
            [`${new Date().toLocaleTimeString()} ${m}`, ...prev].slice(0, 30),
          ),
      },
    );
    mgrRef.current = mgr;
    mgr.init();
    return () => {
      mgr.destroy();
      mgrRef.current = null;
    };
  }, [user, room, code]);

  async function sendChat(e: any) {
    e.preventDefault();
    if (!chatInput.trim()) return;
    await mgrRef.current?.sendChat(chatInput.trim());
    setChatInput("");
  }
  async function sendFiles(files: FileList | null) {
    if (!files) return;
    if (peers.length === 0) {
      alert(
        "No peers connected yet. Open this room on a second device/browser and join with the same code.",
      );
      return;
    }
    for (const f of Array.from(files)) {
      await mgrRef.current?.sendFile(f);
    }
  }
  async function leave() {
    await fetch(`/api/rooms/${code}/leave`, { method: "POST" });
    mgrRef.current?.destroy();
    router.push("/dashboard");
  }
  async function closeRoom() {
    if (!confirm("Close this room for everyone?")) return;
    await fetch(`/api/rooms/${code}/close`, { method: "POST" });
    router.push("/dashboard");
  }

  if (err)
    return (
      <div className="card">
        <h2>{err}</h2>
        <button className="btn" onClick={() => router.push("/dashboard")}>
          Back to dashboard
        </button>
      </div>
    );
  if (!room) return <div className="card">Loading room…</div>;

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=120x120&margin=8&bgcolor=ffffff&color=000000&data=${encodeURIComponent(room.roomCode)}`;

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 16,
          alignItems: "flex-start",
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>Room {room.roomCode}</h1>
          <p style={{ color: "#A1A1B8", margin: "6px 0" }}>
            Host: {room.hostName} · {room.participants?.length} participant(s) ·
            Share this code to invite others
          </p>
          <div
            style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}
          >
            <button
              className="btn btn-ghost"
              onClick={() => navigator.clipboard.writeText(room.roomCode)}
            >
              📋 Copy code
            </button>
            <button className="btn btn-ghost" onClick={leave}>
              Leave
            </button>
            {isHost && (
              <button className="btn btn-danger" onClick={closeRoom}>
                Close room
              </button>
            )}
          </div>
        </div>
        <div
          style={{
            textAlign: "center",
            background: "rgba(255,255,255,.05)",
            border: "1px solid rgba(255,255,255,.10)",
            borderRadius: 16,
            padding: 12,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrUrl}
            alt={`QR for ${room.roomCode}`}
            width={110}
            height={110}
            style={{ borderRadius: 10, background: "#fff", padding: 4 }}
          />
          <div style={{ fontSize: 12, color: "#A1A1B8", marginTop: 4 }}>
            Scan to see code
            <br />
            <b style={{ color: "#fff", letterSpacing: 2 }}>{room.roomCode}</b>
          </div>
        </div>
      </div>

      <div className="grid grid2" style={{ marginTop: 16 }}>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Participants &amp; connection</h3>
          <div style={{ display: "grid", gap: 8 }}>
            <div
              style={{
                padding: 12,
                background: "rgba(168,85,247,.15)",
                border: "1px solid rgba(168,85,247,.30)",
                borderRadius: 14,
              }}
            >
              <b>{user?.name} (you)</b> <span className="badge green">You</span>
            </div>
            {peers.map((p) => (
              <div
                key={p.peerId}
                style={{
                  padding: 12,
                  background: "rgba(255,255,255,.05)",
                  border: "1px solid rgba(255,255,255,.10)",
                  borderRadius: 14,
                }}
              >
                <b>{p.name}</b>{" "}
                <span className="badge">{conn[p.peerId] || "connecting…"}</span>
                <div
                  style={{
                    fontSize: 12,
                    color: "#A1A1B8",
                    marginTop: 6,
                    wordBreak: "break-all",
                  }}
                >
                  E2EE fingerprint:{" "}
                  <code style={{ color: "#E9D5FF" }}>
                    {fingerprints[p.peerId] || "exchanging keys…"}
                  </code>
                  <br />
                  Verify this fingerprint with your peer out-of-band (e.g. read
                  it aloud). If it differs, do not send sensitive files.
                </div>
              </div>
            ))}
            {peers.length === 0 && (
              <p style={{ color: "#A1A1B8", fontSize: 14 }}>
                No other peers yet. Open PeerLink in another browser / computer,
                log in as a second user, and join with code{" "}
                <b>{room.roomCode}</b>. The WebRTC connection is established
                automatically.
              </p>
            )}
          </div>
          <h4 style={{ marginTop: 18 }}>
            File Sharing (WebRTC DataChannel · AES-256-GCM · 16 KiB chunks)
          </h4>
          <input
            ref={fileRef}
            type="file"
            multiple
            style={{ display: "none" }}
            onChange={(e) => {
              sendFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <button className="btn" onClick={() => fileRef.current?.click()}>
            📎 Select files to send
          </button>
          <p style={{ fontSize: 13, color: "#A1A1B8" }}>
            Files are encrypted on your device before transmission. They are
            chunked (16 KiB), sent directly peer-to-peer, and never uploaded to
            the server.
          </p>
          <div style={{ display: "grid", gap: 12 }}>
            {Object.values(progress).map((p: any) => (
              <div
                key={p.transferId + p.direction}
                style={{
                  border: "1px solid rgba(255,255,255,.10)",
                  background: "rgba(255,255,255,.04)",
                  borderRadius: 14,
                  padding: 12,
                }}
              >
                <b>
                  {p.direction === "send" ? "↑ Sending" : "↓ Receiving"}{" "}
                  {p.fileName}
                </b>{" "}
                <span className="badge">{p.status}</span>
                <div style={{ fontSize: 13, color: "#A1A1B8" }}>
                  {p.peerName} · {p.percent}% · {(p.sent / 1024).toFixed(1)} /{" "}
                  {(p.total / 1024).toFixed(1)} KB
                </div>
                <div className="progress" style={{ marginTop: 8 }}>
                  <div style={{ width: `${p.percent}%` }} />
                </div>
              </div>
            ))}
          </div>
          <h4>Received files</h4>
          {received.length === 0 ? (
            <p style={{ color: "#A1A1B8", fontSize: 14 }}>
              No files received yet.
            </p>
          ) : (
            received.map((f) => (
              <div
                key={f.transferId}
                style={{
                  padding: 12,
                  border: "1px solid rgba(255,255,255,.10)",
                  background: "rgba(255,255,255,.04)",
                  borderRadius: 14,
                  marginBottom: 8,
                }}
              >
                <b>{f.fileName}</b>{" "}
                <span
                  className={
                    "badge " + (f.integrity === "passed" ? "green" : "red")
                  }
                >
                  SHA-256 {f.integrity}
                </span>
                <div
                  style={{
                    fontSize: 12,
                    color: "#A1A1B8",
                    wordBreak: "break-all",
                  }}
                >
                  Expected: {f.expectedHash}
                  <br />
                  Actual: {f.actualHash}
                </div>
                <a
                  className="btn btn-ghost"
                  href={f.url}
                  download={f.fileName}
                  style={{ display: "inline-block", marginTop: 10 }}
                >
                  ⬇ Download
                </a>
              </div>
            ))
          )}
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Room Chat</h3>
          <p style={{ fontSize: 13, color: "#A1A1B8" }}>
            Messages travel over the P2P DataChannel when connected; metadata is
            persisted so history survives refresh.
          </p>
          <div className="chatBox">
            {chats.map((m) => (
              <div
                key={m.id}
                className={"msg" + (m.senderId === user?.id ? " me" : "")}
              >
                <div style={{ fontSize: 12, opacity: 0.8 }}>
                  {m.sender} · {new Date(m.at).toLocaleTimeString()}
                </div>
                {m.text}
              </div>
            ))}
          </div>
          <form
            onSubmit={sendChat}
            style={{ display: "flex", gap: 8, marginTop: 10 }}
          >
            <input
              className="input"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Type a message…"
            />
            <button className="btn">Send</button>
          </form>
          <h4 style={{ marginTop: 18 }}>Connection log</h4>
          <div
            style={{
              fontSize: 12,
              color: "#A1A1B8",
              maxHeight: 140,
              overflow: "auto",
              background: "rgba(0,0,0,.25)",
              borderRadius: 12,
              padding: 10,
            }}
          >
            {logs.map((l, i) => (
              <div key={i}>{l}</div>
            ))}
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h4 style={{ marginTop: 0 }}>File Sharing / Room Chat - how to demo</h4>
        <ol
          style={{
            fontSize: 14,
            lineHeight: 1.7,
            color: "#D4D4E0",
            marginBottom: 0,
          }}
        >
          <li>On computer A, you are in this room.</li>
          <li>
            On computer B (or another browser), log in as a second user and join
            with code <b>{room.roomCode}</b>.
          </li>
          <li>
            Wait for the peer to appear above with a fingerprint - that means
            ECDH key exchange succeeded.
          </li>
          <li>
            Select a file. Watch real-time progress, then download it on
            computer B and check the SHA-256 badge.
          </li>
        </ol>
      </div>
    </div>
  );
}
