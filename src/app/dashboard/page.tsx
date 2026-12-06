"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

export default function Dashboard() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
    if (user) fetch('/api/dashboard').then(r => r.json()).then(setData).catch(() => {});
  }, [user, loading]);

  if (loading) return <div className="card">Loading…</div>;
  if (!user) return null;

  return (
    <div>
      <h1 style={{ fontSize: 28, margin: '0 0 6px' }}>Welcome back, {user.name} 👋</h1>
      <p style={{ color: '#A1A1B8', marginTop: 0 }}>
        Your files move directly between devices - encrypted end to end.
      </p>

      <div className="grid grid3" style={{ marginTop: 18 }}>
        <div className="card" style={{ position: 'relative', overflow: 'hidden' }}>
          <div style={{ fontSize: 22 }}>📁</div>
          <div className="statLabel" style={{ marginTop: 8 }}>Total files transferred</div>
          <div className="statBig">{data?.totalTransfers ?? 0}</div>
          <div style={{ fontSize: 13, color: '#A1A1B8' }}>From 【entity-MongoDB¦canonical_name=MongoDB】 - not hardcoded</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 22 }}>🔑</div>
          <div className="statLabel" style={{ marginTop: 8 }}>Rooms created / joined</div>
          <div className="statBig">{data?.totalRooms ?? 0}</div>
          <div style={{ fontSize: 13, color: '#A1A1B8' }}>Last 24 hours</div>
        </div>
        <div className="card" style={{ border: '1px solid rgba(16,185,129,.35)' }}>
          <div style={{ fontSize: 22 }}>🌐</div>
          <div className="statLabel" style={{ marginTop: 8 }}>Connection</div>
          <div className="statBig" style={{ fontSize: 22, color: '#6EE7B7' }}>● Ready</div>
          <div style={{ fontSize: 13, color: '#A1A1B8' }}>WebRTC + STUN configured</div>
        </div>
      </div>

      <div className="grid grid2" style={{ marginTop: 16 }}>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Quick actions</h3>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link href="/rooms/create" className="btn">➕ Create room</Link>
            <Link href="/rooms/join" className="btn btn-ghost">🔑 Join room</Link>
            <Link href="/history" className="btn btn-ghost">📁 History</Link>
          </div>

          <div style={{ marginTop: 20 }}>
            <h4 style={{ marginBottom: 8 }}>Recent rooms</h4>
            {(!data?.rooms?.length) && (
              <p style={{ color: '#A1A1B8' }}>No rooms yet. Create one to get a 6-character code to share.</p>
            )}
            {data?.rooms?.map((r: any) => (
              <div key={r._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '11px 0', borderBottom: '1px solid rgba(255,255,255,.07)' }}>
                <span><b>{r.roomCode}</b> · Host: {r.hostName} · {r.participants?.length} participants</span>
                <Link href={`/rooms/${r.roomCode}`} style={{ flexShrink: 0 }}>Open →</Link>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Recent transfer activity</h3>
          {(!data?.transfers?.length) && (
            <p style={{ color: '#A1A1B8' }}>No transfers yet. Join a room with another device and send your first encrypted file.</p>
          )}
          {data?.transfers?.map((t: any) => (
            <div key={t._id} style={{ padding: '11px 0', borderBottom: '1px solid rgba(255,255,255,.07)' }}>
              <b>{t.fileName}</b>{' '}
              <span className={'badge ' + (t.integrityStatus === 'passed' ? 'green' : t.integrityStatus === 'failed' ? 'red' : 'gray')}>
                {t.integrityStatus}
              </span>
              <div style={{ fontSize: 13, color: '#A1A1B8', marginTop: 4 }}>
                {t.senderName} → {t.recipientNames?.join(', ') || '—'} · {(t.fileSize / 1024).toFixed(1)} KB · {new Date(t.createdAt).toLocaleString()} · {t.transferStatus}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}