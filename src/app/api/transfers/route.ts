import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import Room from '@/models/Room';
import Transfer from '@/models/Transfer';
export async function GET() {
  const auth = await getAuthUser(); if (!auth) return NextResponse.json({ error:'Unauthorized' }, { status:401 });
  await connectDB();
  const transfers = await Transfer.find({ $or:[{senderId:auth.userId},{recipientIds:auth.userId}] }).sort({ createdAt:-1 }).limit(200).lean();
  return NextResponse.json({ transfers });
}
export async function POST(req: Request) {
  const auth = await getAuthUser(); if (!auth) return NextResponse.json({ error:'Unauthorized' }, { status:401 });
  const { roomCode, fileName, fileSize, fileType, fileHash, recipientNames, recipientIds } = await req.json();
  if (!roomCode || !fileName || typeof fileSize!=='number' || !fileHash) return NextResponse.json({ error:'Missing file metadata.' }, { status:400 });
  if (!/^[a-f0-9]{64}$/.test(fileHash)) return NextResponse.json({ error:'Invalid SHA-256 hash.' }, { status:400 });
  if (fileSize<=0 || fileSize>2*1024*1024*1024) return NextResponse.json({ error:'File size must be between 1 byte and 2 GB.' }, { status:400 });
  await connectDB();
  const room = await Room.findOne({ roomCode: roomCode.toUpperCase(), status:'active' });
  if (!room) return NextResponse.json({ error:'Room not found.' }, { status:404 });
  if (!room.participants.some((p:any)=>p.userId.toString()===auth.userId)) return NextResponse.json({ error:'Not a member of this room.' }, { status:403 });
  const transfer = await Transfer.create({ senderId: auth.userId, senderName: auth.name, recipientIds: recipientIds||[], recipientNames: recipientNames||[], roomId: room._id, roomCode: roomCode.toUpperCase(), fileName, fileSize, fileType: fileType||'', fileHash, encryptionAlgorithm:'AES-256-GCM', transferStatus:'in-progress', integrityStatus:'pending' });
  return NextResponse.json({ transfer }, { status:201 });
}
