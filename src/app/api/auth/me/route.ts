import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import User from '@/models/User';
export async function GET() {
  const auth = await getAuthUser();
  if (!auth) return NextResponse.json({ user: null }, { status: 401 });
  await connectDB();
  const user = await User.findById(auth.userId).select('name email createdAt updatedAt');
  if (!user) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user: { id: user._id, name: user.name, email: user.email, createdAt: user.createdAt } });
}
