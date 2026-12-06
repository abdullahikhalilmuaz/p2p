"use client";
import { useEffect, useState } from 'react';
export function useToast(){ const [msg,setMsg]=useState(''); const show=(m:string)=>{setMsg(m); setTimeout(()=>setMsg(''),3500);}; const el = msg ? <div className="toast">{msg}</div> : null; return {show, el}; }
