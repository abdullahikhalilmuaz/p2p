import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import Room from '@/models/Room';
export async function GET(_: Request, { params }: { params: Promise<{code:string}> }) {
  const auth = await getAuthUser(); if (!auth) return NextResponse.json({ error:'Unauthorized' }, { status:401 });
  const { code } = await params; await connectDB();
  const room = await Room.findOne({ roomCode: code.toUpperCase() });
  if (!room) return NextResponse.json({ error:'Room not found.' }, { status:404 });
  if (room.status!=='active') return NextResponse.json({ error:'This room is closed.' }, { status:410 });
  const isMember = room.participants.some((p:any)=>p.userId.toString()===auth.userId);
  if (!isMember) return NextResponse.json({ error:'You are not a member of this room. Join with the room code first.' }, { status:403 });
  return NextResponse.json({ room });
}
