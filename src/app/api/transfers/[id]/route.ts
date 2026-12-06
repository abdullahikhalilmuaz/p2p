import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import Transfer from '@/models/Transfer';
export async function PATCH(req: Request, { params }: { params: Promise<{id:string}> }) {
  const auth = await getAuthUser(); if (!auth) return NextResponse.json({ error:'Unauthorized' }, { status:401 });
  const { id } = await params; const body = await req.json();
  await connectDB();
  const t = await Transfer.findById(id);
  if (!t) return NextResponse.json({ error:'Transfer not found.' }, { status:404 });
  const isParty = t.senderId.toString()===auth.userId || t.recipientIds.some((r:any)=>r.toString()===auth.userId);
  if (!isParty) return NextResponse.json({ error:'Forbidden.' }, { status:403 });
  if (body.transferStatus && ['pending','in-progress','completed','failed','interrupted'].includes(body.transferStatus)) t.transferStatus = body.transferStatus;
  if (body.integrityStatus && ['pending','passed','failed'].includes(body.integrityStatus)) t.integrityStatus = body.integrityStatus;
  if (t.transferStatus==='completed' || t.transferStatus==='failed') t.completedAt = new Date();
  await t.save();
  return NextResponse.json({ transfer: t });
}
