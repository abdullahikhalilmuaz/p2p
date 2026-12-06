import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import Room from '@/models/Room';
import Message from '@/models/Message';
async function checkMembership(code: string, userId: string) {
  await connectDB();
  const room = await Room.findOne({ roomCode: code.toUpperCase() });
  if (!room) return { error:'Room not found.', status:404, room:null };
  if (!room.participants.some((p:any)=>p.userId.toString()===userId)) return { error:'Not a member of this room.', status:403, room:null };
  return { room, error:null, status:200 };
}
export async function GET(_: Request, { params }: { params: Promise<{code:string}> }) {
  const auth = await getAuthUser(); if (!auth) return NextResponse.json({ error:'Unauthorized' }, { status:401 });
  const { code } = await params;
  const chk = await checkMembership(code, auth.userId); if (chk.error) return NextResponse.json({ error: chk.error }, { status: chk.status });
  const messages = await Message.find({ roomCode: code.toUpperCase() }).sort({ createdAt:1 }).limit(200).lean();
  return NextResponse.json({ messages });
}
export async function POST(req: Request, { params }: { params: Promise<{code:string}> }) {
  const auth = await getAuthUser(); if (!auth) return NextResponse.json({ error:'Unauthorized' }, { status:401 });
  const { code } = await params;
  const chk = await checkMembership(code, auth.userId); if (chk.error) return NextResponse.json({ error: chk.error }, { status: chk.status });
  const { message } = await req.json();
  if (!message || typeof message!=='string' || !message.trim() || message.length>2000) return NextResponse.json({ error:'Message must be 1-2000 characters.' }, { status:400 });
  const msg = await Message.create({ roomId: chk.room!._id, roomCode: code.toUpperCase(), senderId: auth.userId, senderName: auth.name, message: message.trim() });
  return NextResponse.json({ message: msg }, { status: 201 });
}
