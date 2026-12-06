import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/db';
import User from '@/models/User';
import { signToken, COOKIE_NAME, authCookieOptions } from '@/lib/auth';
import { validateRegister } from '@/lib/validation';
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const errors = validateRegister(body);
    if (Object.keys(errors).length) return NextResponse.json({ errors }, { status: 400 });
    await connectDB();
    const existing = await User.findOne({ email: body.email.toLowerCase().trim() });
    if (existing) return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    const passwordHash = await bcrypt.hash(body.password, 12);
    const user = await User.create({ name: body.name.trim(), email: body.email.toLowerCase().trim(), passwordHash });
    const token = signToken({ userId: user._id.toString(), email: user.email, name: user.name });
    const res = NextResponse.json({ user: { id: user._id, name: user.name, email: user.email, createdAt: user.createdAt } });
    res.cookies.set(COOKIE_NAME, token, authCookieOptions());
    return res;
  } catch (e:any) { return NextResponse.json({ error: 'Registration failed. Please try again.' }, { status: 500 }); }
}
