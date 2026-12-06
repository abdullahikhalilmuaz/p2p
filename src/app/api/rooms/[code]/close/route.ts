import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import Room from '@/models/Room';
export async function POST(_: Request, { params }: { params: Promise<{code:string}> }) {
  const auth = await getAuthUser(); if (!auth) return NextResponse.json({ error:'Unauthorized' }, { status:401 });
  const { code } = await params; await connectDB();
  const room = await Room.findOne({ roomCode: code.toUpperCase() });
  if (!room) return NextResponse.json({ error:'Room not found.' }, { status:404 });
  if (room.hostId.toString()!==auth.userId) return NextResponse.json({ error:'Only the host can close this room.' }, { status:403 });
  room.status='closed'; await room.save();
  return NextResponse.json({ ok:true });
}
