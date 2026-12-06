// PeerLink E2EE - AES-256-GCM + ECDH P-256
// DESIGN (honest, auditable):
// 1. Each peer generates an EPHEMERAL ECDH P-256 keypair per room join. Private key NEVER leaves the browser.
// 2. Public keys are exchanged via the signaling server (Socket.IO). Server sees only public keys -
//    it cannot derive the shared secret without a private key. MITM by a malicious server is possible
//    in theory, so the UI shows a fingerprint (SHA-256 of peer public key) for out-of-band verification.
//    This is the same trust model as Signal's safety numbers / ZRTP SAS.
// 3. KEK = SHA256( ECDH_shared_secret ). One KEK per peer pair.
// 4. Per FILE, sender generates a fresh random 256-bit file key. File chunks are encrypted with that
//    file key (AES-256-GCM, unique 12-byte IV per chunk). The file key itself is WRAPPED (AES-GCM
//    encrypted) with the pairwise KEK and sent over the DataChannel - NEVER via the signaling server,
//    NEVER in plaintext, NEVER stored in MongoDB.
// 5. Receiver unwraps the file key with its KEK, decrypts chunks, reassembles, SHA-256 verifies.
// 6. Transport adds DTLS (WebRTC built-in) on top - defence in depth, NOT claimed as E2EE by itself.
export const CHUNK_SIZE = 16 * 1024; // 16 KiB per spec
const enc = new TextEncoder(); const dec = new TextDecoder();
export function bufToB64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s=''; for (let i=0;i<bytes.length;i++) s+=String.fromCharCode(bytes[i]);
  return btoa(s);
}
export function b64ToBuf(b64: string): Uint8Array {
  const s = atob(b64); const out = new Uint8Array(s.length);
  for (let i=0;i<s.length;i++) out[i]=s.charCodeAt(i);
  return out;
}
export async function generateECDHKeyPair(): Promise<CryptoKeyPair> {
  return crypto.subtle.generateKey({ name:'ECDH', namedCurve:'P-256' }, false, ['deriveBits']);
}
export async function exportPublicKey(key: CryptoKey): Promise<string> {
  const jwk = await crypto.subtle.exportKey('jwk', key);
  return bufToB64(enc.encode(JSON.stringify(jwk)));
}
export async function importPublicKey(b64: string): Promise<CryptoKey> {
  const jwk = JSON.parse(dec.decode(b64ToBuf(b64)));
  return crypto.subtle.importKey('jwk', jwk, { name:'ECDH', namedCurve:'P-256' }, false, []);
}
export async function deriveKEK(ownPrivate: CryptoKey, peerPublic: CryptoKey): Promise<CryptoKey> {
  const bits = await crypto.subtle.deriveBits({ name:'ECDH', public: peerPublic }, ownPrivate, 256);
  const hashed = await crypto.subtle.digest('SHA-256', bits);
  return crypto.subtle.importKey('raw', hashed, { name:'AES-GCM', length:256 }, false, ['encrypt','decrypt']);
}
export async function fingerprintOfPublicKey(b64: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', b64ToBuf(b64));
  const hex = Array.from(new Uint8Array(hash)).map(b=>b.toString(16).padStart(2,'0')).join('');
  return hex.slice(0,32).toUpperCase().match(/.{4}/g)!.join(' ');
}
export async function generateFileKey(): Promise<{key: CryptoKey; raw: Uint8Array}> {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  const key = await crypto.subtle.importKey('raw', raw as BufferSource, {name:'AES-GCM', length:256}, false, ['encrypt','decrypt']);
  return { key, raw };
}
export async function importFileKey(raw: Uint8Array): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', raw as BufferSource, {name:'AES-GCM', length:256}, false, ['encrypt','decrypt']);
}
export async function wrapFileKey(kek: CryptoKey, fileKeyRaw: Uint8Array): Promise<{wrapped: string; iv: string}> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const wrapped = await crypto.subtle.encrypt({name:'AES-GCM', iv: iv as BufferSource}, kek, fileKeyRaw as BufferSource);
  return { wrapped: bufToB64(wrapped), iv: bufToB64(iv) };
}
export async function unwrapFileKey(kek: CryptoKey, wrappedB64: string, ivB64: string): Promise<CryptoKey> {
  const raw = await crypto.subtle.decrypt({name:'AES-GCM', iv: b64ToBuf(ivB64) as BufferSource}, kek, b64ToBuf(wrappedB64) as BufferSource);
  return importFileKey(new Uint8Array(raw));
}
// IV per chunk: 4 bytes chunk-index + 8 bytes random -> unique under same file key, receiver can verify index
export function makeChunkIV(index: number): Uint8Array {
  const iv = new Uint8Array(12);
  const view = new DataView(iv.buffer); view.setUint32(0, index);
  crypto.getRandomValues(iv.subarray(4));
  return iv;
}
export async function encryptChunk(fileKey: CryptoKey, plaintext: Uint8Array, index: number): Promise<{ciphertext: Uint8Array; iv: Uint8Array}> {
  const iv = makeChunkIV(index);
  const ct = await crypto.subtle.encrypt({name:'AES-GCM', iv: iv as BufferSource}, fileKey, plaintext as BufferSource);
  return { ciphertext: new Uint8Array(ct), iv };
}
export async function decryptChunk(fileKey: CryptoKey, ciphertext: Uint8Array, iv: Uint8Array): Promise<Uint8Array> {
  const pt = await crypto.subtle.decrypt({name:'AES-GCM', iv: iv as BufferSource}, fileKey, ciphertext as BufferSource);
  return new Uint8Array(pt);
}
export async function sha256Hex(data: ArrayBuffer | Uint8Array): Promise<string> {
  const buf = data instanceof Uint8Array ? data.buffer.slice(data.byteOffset, data.byteOffset+data.byteLength) : data;
  const hash = await crypto.subtle.digest('SHA-256', buf as ArrayBuffer);
  return Array.from(new Uint8Array(hash)).map(b=>b.toString(16).padStart(2,'0')).join('');
}
export async function sha256OfFile(file: File): Promise<string> {
  // WebCrypto has no streaming digest, so hash via one arrayBuffer read.
  // Transfer itself IS chunked/streamed (see file-transfer.ts) - hashing is a pre-flight step.
  const buf = await file.arrayBuffer();
  return sha256Hex(buf);
}
