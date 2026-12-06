export function isEmail(v: string) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
export function validateRegister(data: {name?:string; email?:string; password?:string; confirmPassword?:string}) {
  const errors: Record<string,string> = {};
  if (!data.name || data.name.trim().length < 2) errors.name = 'Full name must be at least 2 characters.';
  if (!data.email || !isEmail(data.email)) errors.email = 'Enter a valid email address.';
  if (!data.password || data.password.length < 8) errors.password = 'Password must be at least 8 characters.';
  if (data.password !== data.confirmPassword) errors.confirmPassword = 'Passwords do not match.';
  return errors;
}
export function validateRoomCode(code: string) { return /^[A-Z0-9]{6}$/.test(code.toUpperCase().trim()); }
export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  const arr = new Uint32Array(6);
  crypto.getRandomValues(arr);
  for (let i=0;i<6;i++) out += chars[arr[i]%chars.length];
  return out;
}
