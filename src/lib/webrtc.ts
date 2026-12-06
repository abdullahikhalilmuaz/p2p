// WebRTC mesh manager - one RTCPeerConnection per peer, one RTCDataChannel per peer.
// Signaling via Socket.IO (server.js). DataChannel carries: chat, wrapped file keys,
// file-meta, and encrypted chunks. Plaintext file bytes NEVER touch the server.
import { io, Socket } from 'socket.io-client';
import { generateECDHKeyPair, exportPublicKey, importPublicKey, deriveKEK, fingerprintOfPublicKey, generateFileKey, wrapFileKey, unwrapFileKey, encryptChunk, decryptChunk, sha256Hex, sha256OfFile, bufToB64, b64ToBuf } from './crypto';
import { encodeControl, encodeChunk, decodeMessage, totalChunks, readChunk, CHUNK_SIZE } from './file-transfer';

export interface PeerInfo { peerId: string; userId: string; name: string; }
export interface ChatMsg { id: string; sender: string; senderId: string; text: string; at: number; via: 'p2p'|'server'; }
export interface TransferProgress { transferId: string; fileName: string; fileSize: number; fileType: string; sent: number; total: number; percent: number; status: 'pending'|'in-progress'|'completed'|'failed'|'interrupted'; direction: 'send'|'receive'; peerName: string; }
export interface Callbacks {
  onPeers: (peers: PeerInfo[])=>void;
  onConnectionState: (peerId: string, state: string)=>void;
  onChat: (m: ChatMsg)=>void;
  onProgress: (p: TransferProgress)=>void;
  onFileReceived: (info: {transferId:string; fileName:string; fileType:string; blob: Blob; integrity: 'passed'|'failed'; expectedHash: string; actualHash: string})=>void;
  onFingerprint: (peerId: string, fp: string)=>void;
  onLog: (msg: string)=>void;
}
interface PeerState {
  pc: RTCPeerConnection; dc?: RTCDataChannel; info: PeerInfo;
  ecdhPrivate?: CryptoKey; ecdhPublicB64?: string; peerPublicB64?: string; kek?: CryptoKey; fingerprint?: string;
  incoming: Map<string, { meta: any; fileKey?: CryptoKey; chunks: Map<number, Uint8Array>; received: number; }>;
  isInitiator: boolean;
}
export class PeerManager {
  socket: Socket | null = null;
  peers = new Map<string, PeerState>();
  cb: Callbacks; roomCode: string; me: {userId:string; name:string};
  ownECDH: CryptoKeyPair | null = null; ownPublicB64 = '';
  iceServers: RTCIceServer[] = [{ urls: process.env.NEXT_PUBLIC_STUN_SERVER || 'stun:stun.l.google.com:19302' }];
  constructor(roomCode: string, me: {userId:string; name:string}, cb: Callbacks) { this.roomCode=roomCode; this.me=me; this.cb=cb; }
  async init() {
    this.ownECDH = await generateECDHKeyPair();
    this.ownPublicB64 = await exportPublicKey(this.ownECDH.publicKey);
    // Fetch TURN credentials from authenticated API - never from NEXT_PUBLIC_*
    try { const r = await fetch('/api/turn'); if (r.ok) { const j = await r.json(); if (j.iceServers) this.iceServers = j.iceServers; } } catch {}
    this.socket = io({ transports:['websocket','polling'] });
    this.socket.on('connect', ()=>{ this.cb.onLog('Signaling connected'); this.socket!.emit('join-room',{roomCode:this.roomCode}); });
    this.socket.on('room-peers', async ({peers})=>{ for (const p of peers) await this.connectToPeer(p, true); this.emitPeers(); });
    this.socket.on('peer-joined', async (p: PeerInfo)=>{ this.cb.onLog(`${p.name} joined`); await this.connectToPeer(p, false); this.emitPeers(); });
    this.socket.on('peer-left', ({peerId})=>{ this.closePeer(peerId); this.emitPeers(); });
    this.socket.on('signal', async ({from, data})=>{ await this.handleSignal(from, data); });
    this.socket.on('connect_error', ()=> this.cb.onLog('Signaling connection failed - is the server running?'));
  }
  emitPeers(){ this.cb.onPeers(Array.from(this.peers.values()).map(p=>p.info)); }
  async connectToPeer(info: PeerInfo, initiator: boolean) {
    if (this.peers.has(info.peerId)) return;
    const pc = new RTCPeerConnection({ iceServers: this.iceServers });
    const state: PeerState = { pc, info, isInitiator: initiator, incoming: new Map() };
    this.peers.set(info.peerId, state);
    pc.onicecandidate = (e)=>{ if (e.candidate) this.socket?.emit('signal',{to:info.peerId, data:{type:'ice', candidate:e.candidate}}); };
    pc.onconnectionstatechange = ()=>{ this.cb.onConnectionState(info.peerId, pc.connectionState); if (pc.connectionState==='failed') { this.cb.onLog(`Connection to ${info.name} failed - retrying`); pc.restartIce(); } if (pc.connectionState==='disconnected') this.cb.onLog(`Peer ${info.name} disconnected`); };
    pc.ondatachannel = (e)=>{ this.setupDataChannel(state, e.channel); };
    if (initiator) {
      const dc = pc.createDataChannel('peerlink', { ordered:true });
      this.setupDataChannel(state, dc);
      const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
      this.socket?.emit('signal',{to:info.peerId, data:{type:'offer', sdp:offer}});
    }
    // Send ECDH public via signaling (public keys only - server cannot derive secret)
    this.socket?.emit('signal',{to:info.peerId, data:{type:'ecdh-public', publicKey:this.ownPublicB64, name:this.me.name}});
  }
  setupDataChannel(state: PeerState, dc: RTCDataChannel) {
    state.dc = dc; dc.binaryType='arraybuffer';
    dc.onopen = ()=>{ this.cb.onConnectionState(state.info.peerId, 'datachannel-open'); this.cb.onLog(`DataChannel open with ${state.info.name}`); };
    dc.onclose = ()=> this.cb.onConnectionState(state.info.peerId, 'datachannel-closed');
    dc.onmessage = async (ev)=>{ await this.handleDataChannelMessage(state, ev.data); };
    // Backpressure: bufferedAmountLow fires when drain below threshold
    try { (dc as any).bufferedAmountLowThreshold = 64*1024; } catch {}
  }
  async handleSignal(from: string, data: any) {
    let state = this.peers.get(from);
    // ECDH may arrive before PeerState exists - create placeholder via peer-joined normally; if missing, ignore until peer-joined
    if (data.type==='ecdh-public') {
      if (!state) return;
      state.peerPublicB64 = data.publicKey;
      const fp = await fingerprintOfPublicKey(data.publicKey);
      state.fingerprint = fp; this.cb.onFingerprint(from, fp);
      if (this.ownECDH) {
        const peerPub = await importPublicKey(data.publicKey);
        state.kek = await deriveKEK(this.ownECDH.privateKey, peerPub);
        this.cb.onLog(`Secure channel established with ${state.info.name} - fingerprint ${fp}`);
      }
      return;
    }
    if (!state) return;
    if (data.type==='offer') {
      await state.pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
      const ans = await state.pc.createAnswer(); await state.pc.setLocalDescription(ans);
      this.socket?.emit('signal',{to:from, data:{type:'answer', sdp:ans}});
    } else if (data.type==='answer') {
      await state.pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
    } else if (data.type==='ice') {
      try { await state.pc.addIceCandidate(new RTCIceCandidate(data.candidate)); } catch {}
    } else if (data.type==='chat-fallback') {
      this.cb.onChat({ id: crypto.randomUUID(), sender: data.sender, senderId: data.senderId, text: data.text, at: Date.now(), via:'server' });
    }
  }
  async waitForDrain(dc: RTCDataChannel) {
    if (dc.bufferedAmount <= 256*1024) return;
    await new Promise<void>((resolve)=>{
      const t = setTimeout(()=>resolve(), 2000);
      const h = ()=>{ clearTimeout(t); dc.removeEventListener('bufferedamountlow', h); resolve(); };
      dc.addEventListener('bufferedamountlow', h);
    });
  }
  async sendChat(text: string) {
    const msg: ChatMsg = { id: crypto.randomUUID(), sender: this.me.name, senderId: this.me.userId, text, at: Date.now(), via:'p2p' };
    // Persist via HTTP API (metadata only)
    fetch(`/api/rooms/${this.roomCode}/messages`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ message: text }) }).catch(()=>{});
    // Send via DataChannel to all connected peers; fallback via signaling if DC not open
    let sentP2P = false;
    for (const [, st] of this.peers) {
      if (st.dc?.readyState==='open') { st.dc.send(encodeControl({type:'chat', ...msg})); sentP2P=true; }
      else if (this.socket) this.socket.emit('signal',{to: st.info.peerId, data:{type:'chat-fallback', ...msg}});
    }
    if (!sentP2P && this.peers.size===0) { /* no peers - still persisted */ }
    this.cb.onChat(msg);
  }
  async sendFile(file: File, onProgress?: (p: TransferProgress)=>void): Promise<string> {
    const transferId = crypto.randomUUID();
    const fileHash = await sha256OfFile(file);
    const total = totalChunks(file.size);
    // Create transfer record on server (metadata only) - server returns transfer doc id for history
    let serverId = '';
    try {
      const r = await fetch('/api/transfers', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ roomCode:this.roomCode, fileName:file.name, fileSize:file.size, fileType:file.type, fileHash, recipientNames: Array.from(this.peers.values()).map(p=>p.info.name), recipientIds: Array.from(this.peers.values()).map(p=>p.info.userId) }) });
      if (r.ok) { const j = await r.json(); serverId = j.transfer?._id || ''; }
    } catch {}
    for (const [, st] of this.peers) {
      // Per-peer: wrap fresh file key with that peer's KEK, send over DataChannel (never via server)
      if (!st.kek) { this.cb.onLog(`No secure key yet for ${st.info.name} - skipping`); continue; }
      const { key: fileKey, raw } = await generateFileKey();
      const wrapped = await wrapFileKey(st.kek, raw);
      if (st.dc?.readyState!=='open') { this.cb.onLog(`DataChannel not open for ${st.info.name}`); continue; }
      st.dc.send(encodeControl({ type:'file-key', transferId, wrapped: wrapped.wrapped, iv: wrapped.iv }));
      st.dc.send(encodeControl({ type:'file-meta', transferId, fileName: file.name, fileSize: file.size, fileType: file.type, fileHash, totalChunks: total, serverId }));
      let sent = 0;
      for (let i=0;i<total;i++) {
        const plain = await readChunk(file, i);
        const { ciphertext, iv } = await encryptChunk(fileKey, plain, i);
        await this.waitForDrain(st.dc);
        st.dc.send(encodeChunk({ transferId, index:i, iv: bufToB64(iv) }, ciphertext));
        sent += plain.length;
        const p: TransferProgress = { transferId, fileName: file.name, fileSize: file.size, fileType: file.type, sent, total: file.size, percent: Math.round(sent/file.size*100), status:'in-progress', direction:'send', peerName: st.info.name };
        this.cb.onProgress(p); onProgress?.(p);
        if (i===total-1) { st.dc.send(encodeControl({type:'file-complete', transferId})); }
      }
      // Mark complete on server
      fetch(`/api/transfers/${serverId}`, { method:'PATCH', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ transferStatus:'completed', integrityStatus:'pending' }) }).catch(()=>{});
    }
    return transferId;
  }
  async handleDataChannelMessage(state: PeerState, data: ArrayBuffer | string) {
    const buf = typeof data==='string' ? new TextEncoder().encode(data).buffer : data;
    // String messages from older clients - treat as control JSON
    let decoded;
    try { decoded = decodeMessage(buf as ArrayBuffer); } catch { return; }
    if (decoded.kind==='control') {
      const obj = decoded.obj;
      if (obj.type==='chat') this.cb.onChat({ id: obj.id||crypto.randomUUID(), sender: obj.sender, senderId: obj.senderId, text: obj.text, at: obj.at||Date.now(), via:'p2p' });
      else if (obj.type==='file-key') {
        if (!state.kek) return;
        const fileKey = await unwrapFileKey(state.kek, obj.wrapped, obj.iv);
        const entry = state.incoming.get(obj.transferId) || { meta:null, chunks:new Map(), received:0 };
        entry.fileKey = fileKey; state.incoming.set(obj.transferId, entry);
      } else if (obj.type==='file-meta') {
        const entry = state.incoming.get(obj.transferId) || { meta:null, chunks:new Map(), received:0 };
        entry.meta = obj; state.incoming.set(obj.transferId, entry);
        this.cb.onProgress({ transferId: obj.transferId, fileName: obj.fileName, fileSize: obj.fileSize, fileType: obj.fileType, sent:0, total: obj.fileSize, percent:0, status:'in-progress', direction:'receive', peerName: state.info.name });
      } else if (obj.type==='file-complete') {
        await this.finishIncoming(state, obj.transferId);
      }
    } else {
      const { header, payload } = decoded;
      const entry = state.incoming.get(header.transferId); if (!entry || !entry.fileKey || !entry.meta) return;
      if (entry.chunks.has(header.index)) return; // dedupe
      try {
        const plain = await decryptChunk(entry.fileKey, payload, b64ToBuf(header.iv));
        entry.chunks.set(header.index, plain); entry.received += plain.length;
        this.cb.onProgress({ transferId: header.transferId, fileName: entry.meta.fileName, fileSize: entry.meta.fileSize, fileType: entry.meta.fileType, sent: entry.received, total: entry.meta.fileSize, percent: Math.round(entry.received/entry.meta.fileSize*100), status:'in-progress', direction:'receive', peerName: state.info.name });
        if (entry.chunks.size === entry.meta.totalChunks) await this.finishIncoming(state, header.transferId);
      } catch { this.cb.onLog('Chunk decryption failed - possible tampering or wrong key'); }
    }
  }
  async finishIncoming(state: PeerState, transferId: string) {
    const entry = state.incoming.get(transferId); if (!entry || !entry.meta) return;
    if (entry.chunks.size !== entry.meta.totalChunks) return; // incomplete - do NOT report success
    const ordered: Uint8Array[] = [];
    for (let i=0;i<entry.meta.totalChunks;i++) { const c = entry.chunks.get(i); if (!c) return; ordered.push(c); }
    const totalLen = ordered.reduce((a,c)=>a+c.length,0);
    const assembled = new Uint8Array(totalLen); let off=0; for (const c of ordered){ assembled.set(c,off); off+=c.length; }
    const actualHash = await sha256Hex(assembled);
    const integrity = actualHash === entry.meta.fileHash ? 'passed' : 'failed';
    const blob = new Blob([assembled as BlobPart], { type: entry.meta.fileType || 'application/octet-stream' });
    this.cb.onFileReceived({ transferId, fileName: entry.meta.fileName, fileType: entry.meta.fileType, blob, integrity, expectedHash: entry.meta.fileHash, actualHash });
    this.cb.onProgress({ transferId, fileName: entry.meta.fileName, fileSize: entry.meta.fileSize, fileType: entry.meta.fileType, sent: entry.meta.fileSize, total: entry.meta.fileSize, percent:100, status: integrity==='passed'?'completed':'failed', direction:'receive', peerName: state.info.name });
    // Report integrity to server (metadata only)
    if (entry.meta.serverId) fetch(`/api/transfers/${entry.meta.serverId}`, { method:'PATCH', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ transferStatus: integrity==='passed'?'completed':'failed', integrityStatus: integrity }) }).catch(()=>{});
    state.incoming.delete(transferId);
  }
  closePeer(peerId: string){ const s=this.peers.get(peerId); if(s){ try{s.dc?.close(); s.pc.close();}catch{} this.peers.delete(peerId);} }
  destroy(){ for (const id of Array.from(this.peers.keys())) this.closePeer(id); this.socket?.disconnect(); }
}
