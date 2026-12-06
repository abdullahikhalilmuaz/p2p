"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
export interface User { id: string; name: string; email: string; createdAt: string; }
interface Ctx { user: User | null; loading: boolean; refresh: ()=>Promise<void>; logout: ()=>Promise<void>; }
const AuthCtx = createContext<Ctx>({ user:null, loading:true, refresh: async()=>{}, logout: async()=>{} });
export function AuthProvider({children}:{children:ReactNode}) {
  const [user,setUser]=useState<User|null>(null); const [loading,setLoading]=useState(true);
  const refresh = async()=>{ try{ const r=await fetch('/api/auth/me'); if(r.ok){ const j=await r.json(); setUser(j.user);} else setUser(null);}catch{setUser(null);} finally{setLoading(false);} };
  useEffect(()=>{ refresh(); },[]);
  const logout = async()=>{ await fetch('/api/auth/logout',{method:'POST'}); setUser(null); window.location.href='/login'; };
  return <AuthCtx.Provider value={{user,loading,refresh,logout}}>{children}</AuthCtx.Provider>;
}
export const useAuth = ()=>useContext(AuthCtx);
