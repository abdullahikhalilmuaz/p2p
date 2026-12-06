import { describe, it, expect } from 'vitest';
import { validateRegister, generateRoomCode, validateRoomCode } from '@/lib/validation';
describe('validation', ()=>{
  it('rejects bad registration', ()=>{ expect(Object.keys(validateRegister({name:'A',email:'bad',password:'short',confirmPassword:'x'})).length).toBeGreaterThan(0); });
  it('accepts good registration', ()=>{ expect(validateRegister({name:'Ada Lovelace',email:'ada@example.com',password:'password123',confirmPassword:'password123'})).toEqual({}); });
  it('room codes are 6 chars and valid', ()=>{ const c=generateRoomCode(); expect(c.length).toBe(6); expect(validateRoomCode(c)).toBe(true); expect(validateRoomCode('bad!')).toBe(false); });
});
