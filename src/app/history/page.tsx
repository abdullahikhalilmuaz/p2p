"use client";
import { useEffect, useState } from 'react';

export default function History() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/transfers').then(r => r.json()).then(j => {
      setItems(j.transfers || []);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="card">Loading history…</div>;

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ margin: '0 0 6px' }}>Transfer History</h1>
          <p style={{ color: '#A1A1B8', marginTop: 0 }}>
            Loaded from MongoDB. File contents are never stored - only metadata.
          </p>
        </div>
        <span className="badge" style={{ fontSize: 13, padding: '6px 12px' }}>
          {items.length} transfer{items.length === 1 ? '' : 's'}
        </span>
      </div>

      {!items.length ? (
        <div style={{
          marginTop: 16, padding: 24, textAlign: 'center', borderRadius: 14,
          background: 'rgba(255,255,255,.05)', border: '1px dashed rgba(255,255,255,.15)',
          color: '#A1A1B8',
        }}>
          <div style={{ fontSize: 28 }}>📁</div>
          <div style={{ marginTop: 8, fontWeight: 600, color: '#fff' }}>No transfers yet.</div>
          <div style={{ fontSize: 13, marginTop: 4 }}>Join a room and send your first encrypted file.</div>
        </div>
      ) : (
        <div style={{ overflowX: 'auto', marginTop: 8 }}>
          <table className="table">
            <thead>
              <tr>
                <th>File</th>
                <th>Size</th>
                <th>Sender</th>
                <th>Room</th>
                <th>Date</th>
                <th>Status</th>
                <th>Integrity (SHA-256)</th>
              </tr>
            </thead>
            <tbody>
              {items.map((t: any) => (
                <tr key={t._id}>
                  <td>
                    <b>{t.fileName}</b>
                    <div style={{ fontSize: 12, color: '#A1A1B8' }}>{t.fileType || '—'} · {t.encryptionAlgorithm}</div>
                  </td>
                  <td>{(t.fileSize / 1024).toFixed(1)} KB</td>
                  <td>{t.senderName}</td>
                  <td><span className="badge">{t.roomCode}</span></td>
                  <td style={{ whiteSpace: 'nowrap' }}>{new Date(t.createdAt).toLocaleString()}</td>
                  <td><span className="badge">{t.transferStatus}</span></td>
                  <td>
                    <span className={'badge ' + (t.integrityStatus === 'passed' ? 'green' : t.integrityStatus === 'failed' ? 'red' : 'gray')}>
                      {t.integrityStatus === 'passed' ? '✓ ' : t.integrityStatus === 'failed' ? '✕ ' : ''}{t.integrityStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}