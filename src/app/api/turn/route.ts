import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
// Returns TURN config ONLY to authenticated users. TURN credentials are server-side env vars,
// never NEXT_PUBLIC_*. If no TURN is configured, returns STUN only.
export async function GET() {
  const auth = await getAuthUser();
  if (!auth) return NextResponse.json({ error:'Unauthorized' }, { status: 401 });
  const stun = process.env.NEXT_PUBLIC_STUN_SERVER || 'stun:stun.l.google.com:19302';
  const iceServers: any[] = [{ urls: stun }];
  if (process.env.TURN_SERVER_URL && process.env.TURN_USERNAME && process.env.TURN_CREDENTIAL) {
    iceServers.push({ urls: process.env.TURN_SERVER_URL, username: process.env.TURN_USERNAME, credential: process.env.TURN_CREDENTIAL });
  }
  return NextResponse.json({ iceServers });
}
