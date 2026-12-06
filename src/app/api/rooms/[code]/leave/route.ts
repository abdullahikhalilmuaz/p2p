import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import Room from '@/models/Room';
export async function POST(_: Request, { params }: { params: Promise<{code:string}> }) {
  const auth = await getAuthUser(); if (!auth) return NextResponse.json({ error:'Unauthorized' }, { status:401 });
  const { code } = await params; await connectDB();
  const room = await Room.findOne({ roomCode: code.toUpperCase() });
  if (!room) return NextResponse.json({ error:'Room not found.' }, { status:404 });
  room.participants = room.participants.filter((p:any)=>p.userId.toString()!==auth.userId);
  // If host leaves, promote first remaining participant or close if empty
  if (room.hostId.toString()===auth.userId) {
    if (room.participants.length>0) { room.hostId = room.participants[0].userId; room.hostName = room.participants[0].name; }
    else room.status='closed';
  }
  await room.save();
  return NextResponse.json({ ok:true, room });
}
