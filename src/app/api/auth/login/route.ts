import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/db';
import User from '@/models/User';
import { signToken, COOKIE_NAME, authCookieOptions } from '@/lib/auth';
export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    await connectDB();
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    const token = signToken({ userId: user._id.toString(), email: user.email, name: user.name });
    const res = NextResponse.json({ user: { id: user._id, name: user.name, email: user.email, createdAt: user.createdAt } });
    res.cookies.set(COOKIE_NAME, token, authCookieOptions());
    return res;
  } catch { return NextResponse.json({ error: 'Login failed.' }, { status: 500 }); }
}
