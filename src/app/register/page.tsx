"use client";
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { refresh } = useAuth();
  const set = (k: string, v: string) => setForm({ ...form, [k]: v });

  async function submit(e: any) {
    e.preventDefault();
    setBusy(true);
    const r = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) { setErrors(j.errors || { general: j.error }); return; }
    await refresh();
    router.push('/dashboard');
  }

  const errStyle = { color: '#FCA5A5', fontSize: 13 };

  return (
    <div className="authWrap">
      <div className="card authCard" style={{ padding: 28 }}>
        <div className="logo" style={{ textAlign: 'center', fontSize: 28 }}>Peer<span>Link</span> 🔗</div>
        <h1 style={{ textAlign: 'center', margin: '6px 0' }}>Create your account</h1>
        <p style={{ textAlign: 'center', color: '#A1A1B8', marginTop: 0 }}>
          Join a room, connect directly, send encrypted files.
        </p>

        <form onSubmit={submit} style={{ display: 'grid', gap: 12, marginTop: 16 }}>
          <label style={{ fontSize: 13, color: '#A1A1B8', fontWeight: 600 }}>Full name</label>
          <input className="input" placeholder="e.g. Muaz Khalil" value={form.name} onChange={(e) => set('name', e.target.value)} required />
          {errors.name && <small style={errStyle}>{errors.name}</small>}

          <label style={{ fontSize: 13, color: '#A1A1B8', fontWeight: 600 }}>Email</label>
          <input className="input" placeholder="you@example.com" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} required />
          {errors.email && <small style={errStyle}>{errors.email}</small>}

          <label style={{ fontSize: 13, color: '#A1A1B8', fontWeight: 600 }}>Password</label>
          <input className="input" placeholder="Password (min 8 characters)" type="password" value={form.password} onChange={(e) => set('password', e.target.value)} required />
          {errors.password && <small style={errStyle}>{errors.password}</small>}

          <label style={{ fontSize: 13, color: '#A1A1B8', fontWeight: 600 }}>Confirm password</label>
          <input className="input" placeholder="Repeat password" type="password" value={form.confirmPassword} onChange={(e) => set('confirmPassword', e.target.value)} required />
          {errors.confirmPassword && <small style={errStyle}>{errors.confirmPassword}</small>}

          {errors.general && (
            <div style={{ color: '#FCA5A5', fontSize: 14, background: 'rgba(220,38,38,.15)', padding: '10px 12px', borderRadius: 10 }}>
              {errors.general}
            </div>
          )}

          <button className="btn" disabled={busy} style={{ marginTop: 4 }}>
            {busy ? 'Creating…' : 'Create account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', fontSize: 14 }}>
          Already have an account? <Link href="/login">Log in</Link>
        </p>

        <div style={{ marginTop: 8, padding: 12, borderRadius: 12, background: 'rgba(168,85,247,.12)', border: '1px solid rgba(168,85,247,.25)', fontSize: 12, color: '#C7C7D6', textAlign: 'center', lineHeight: 1.5 }}>
          🔒 Your password is hashed with bcrypt. Your files are encrypted before they leave your device.
        </div>
      </div>
    </div>
  );
}