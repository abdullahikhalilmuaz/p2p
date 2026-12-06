"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function CreateRoom() {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);
  const router = useRouter();

  async function create() {
    setBusy(true);
    setErr('');
    setCopied(false);
    const r = await fetch('/api/rooms', { method: 'POST' });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) { setErr(j.error || 'Failed'); return; }
    setCode(j.room.roomCode);
  }

  async function copyCode() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // QR contains exactly the room code - scanning it shows the code
  const qrUrl = code
    ? `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=10&bgcolor=ffffff&color=000000&data=${encodeURIComponent(code)}`
    : '';

  return (
    <div className="card" style={{ maxWidth: 560, margin: '0 auto' }}>
      <h1 style={{ margin: '0 0 6px' }}>Create a room</h1>
      <p style={{ color: '#A1A1B8', marginTop: 0 }}>
        Create a private room and share its code. Only people with the code can join.
      </p>

      {!code ? (
        <>
          <button className="btn" onClick={create} disabled={busy} style={{ width: '100%' }}>
            {busy ? 'Creating…' : 'Create room'}
          </button>
          {err && <p style={{ color: '#FCA5A5' }}>{err}</p>}
        </>
      ) : (
        <>
          <div style={{
            background: 'rgba(168,85,247,.15)', padding: 18, borderRadius: 16,
            textAlign: 'center', border: '1px solid rgba(168,85,247,.30)',
          }}>
            <div style={{ fontSize: 12, letterSpacing: 1.5, color: '#A1A1B8', fontWeight: 700 }}>
              YOUR ROOM CODE
            </div>
            <div style={{ fontSize: 38, fontWeight: 800, letterSpacing: 8 }}>{code}</div>

            {/* QR CODE FOR THE HOST TO SHARE */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrUrl}
              alt={`QR code for room code ${code}`}
              width={180}
              height={180}
              style={{ marginTop: 12, borderRadius: 12, background: '#fff', padding: 6 }}
            />
            <div style={{ fontSize: 13, color: '#D4D4E0', marginTop: 8 }}>
              Show this QR to the other person - scanning it shows the code: <b style={{ color: '#fff' }}>{code}</b>
            </div>

            <button className="btn btn-ghost" onClick={copyCode} style={{ marginTop: 12 }}>
              {copied ? '✓ Copied!' : '📋 Copy code'}
            </button>
          </div>

          <button className="btn" style={{ marginTop: 14, width: '100%' }} onClick={() => router.push(`/rooms/${code}`)}>
            Enter room →
          </button>
          <button className="btn btn-ghost" style={{ marginTop: 8, width: '100%' }} onClick={() => { setCode(''); setCopied(false); }}>
            Create another code
          </button>
        </>
      )}

      <p style={{ fontSize: 13, color: '#8B8B9E', marginTop: 14, textAlign: 'center' }}>
        Rooms expire after 24 hours. The host can close a room at any time.
      </p>
    </div>
  );
}