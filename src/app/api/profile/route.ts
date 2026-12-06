import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getAuthUser } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import User from '@/models/User';
export async function PATCH(req: Request) {
  const auth = await getAuthUser(); if (!auth) return NextResponse.json({ error:'Unauthorized' }, { status:401 });
  const { name, currentPassword, newPassword } = await req.json();
  await connectDB();
  const user = await User.findById(auth.userId);
  if (!user) return NextResponse.json({ error:'User not found.' }, { status:404 });
  if (name) { if (typeof name!=='string' || name.trim().length<2) return NextResponse.json({ error:'Name must be at least 2 characters.' }, { status:400 }); user.name = name.trim(); }
  if (newPassword) {
    if (!currentPassword) return NextResponse.json({ error:'Current password is required to change password.' }, { status:400 });
    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) return NextResponse.json({ error:'Current password is incorrect.' }, { status:401 });
    if (newPassword.length<8) return NextResponse.json({ error:'New password must be at least 8 characters.' }, { status:400 });
    user.passwordHash = await bcrypt.hash(newPassword, 12);
  }
  await user.save();
  return NextResponse.json({ user: { id: user._id, name: user.name, email: user.email, createdAt: user.createdAt } });
}
