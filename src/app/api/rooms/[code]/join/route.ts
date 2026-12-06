import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import Room from '@/models/Room';
export async function POST(_: Request, { params }: { params: Promise<{code:string}> }) {
  const auth = await getAuthUser(); if (!auth) return NextResponse.json({ error:'Unauthorized' }, { status:401 });
  const { code } = await params; await connectDB();
  const room = await Room.findOne({ roomCode: code.toUpperCase() });
  if (!room) return NextResponse.json({ error:'Invalid room code. Check the code and try again.' }, { status:404 });
  if (room.status!=='active') return NextResponse.json({ error:'This room is closed.' }, { status:410 });
  const already = room.participants.some((p:any)=>p.userId.toString()===auth.userId);
  if (!already) { room.participants.push({ userId: auth.userId as any, name: auth.name, joinedAt: new Date() }); await room.save(); }
  return NextResponse.json({ room });
}
