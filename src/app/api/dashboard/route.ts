import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import Room from '@/models/Room';
import Transfer from '@/models/Transfer';
export async function GET() {
  const auth = await getAuthUser(); if (!auth) return NextResponse.json({ error:'Unauthorized' }, { status:401 });
  await connectDB();
  const [rooms, transfers, totalTransfers, totalRooms] = await Promise.all([
    Room.find({ 'participants.userId': auth.userId }).sort({ updatedAt:-1 }).limit(5).lean(),
    Transfer.find({ $or:[{senderId:auth.userId},{recipientIds:auth.userId}] }).sort({ createdAt:-1 }).limit(8).lean(),
    Transfer.countDocuments({ $or:[{senderId:auth.userId},{recipientIds:auth.userId}] }),
    Room.countDocuments({ 'participants.userId': auth.userId }),
  ]);
  return NextResponse.json({ rooms, transfers, totalTransfers, totalRooms });
}
