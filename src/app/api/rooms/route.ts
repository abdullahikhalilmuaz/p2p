import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import Room from '@/models/Room';
import Transfer from '@/models/Transfer';
import { generateRoomCode } from '@/lib/validation';
export async function GET() {
  const auth = await getAuthUser(); if (!auth) return NextResponse.json({ error:'Unauthorized' }, { status:401 });
  await connectDB();
  const rooms = await Room.find({ 'participants.userId': auth.userId, status:'active' }).sort({ updatedAt:-1 }).lean();
  const transferCount = await Transfer.countDocuments({ $or:[{senderId:auth.userId},{recipientIds:auth.userId}] });
  return NextResponse.json({ rooms, transferCount });
}
export async function POST(req: Request) {
  const auth = await getAuthUser(); if (!auth) return NextResponse.json({ error:'Unauthorized' }, { status:401 });
  await connectDB();
  let code = generateRoomCode();
  // Ensure uniqueness (retry on collision)
  for (let i=0;i<5;i++){ const ex = await Room.findOne({ roomCode: code, status:'active' }); if (!ex) break; code = generateRoomCode(); }
  const room = await Room.create({ roomCode: code, hostId: auth.userId, hostName: auth.name, participants:[{ userId: auth.userId, name: auth.name, joinedAt: new Date() }], status:'active' });
  return NextResponse.json({ room }, { status: 201 });
}
