import { describe, it, expect } from 'vitest';
import { generateECDHKeyPair, exportPublicKey, importPublicKey, deriveKEK, generateFileKey, wrapFileKey, unwrapFileKey, encryptChunk, decryptChunk, sha256Hex } from '@/lib/crypto';
describe('E2EE', ()=>{
  it('ECDH + wrap + AES-GCM round-trip', async ()=>{
    const a = await generateECDHKeyPair(); const b = await generateECDHKeyPair();
    const aPub = await exportPublicKey(a.publicKey); const bPub = await exportPublicKey(b.publicKey);
    const kekA = await deriveKEK(a.privateKey, await importPublicKey(bPub));
    const kekB = await deriveKEK(b.privateKey, await importPublicKey(aPub));
    const { raw } = await generateFileKey();
    const wrapped = await wrapFileKey(kekA, raw);
    const unwrapped = await unwrapFileKey(kekB, wrapped.wrapped, wrapped.iv);
    const plain = new TextEncoder().encode('hello peerlink - secret file chunk');
    const { ciphertext, iv } = await encryptChunk(unwrapped, plain, 0);
    const out = await decryptChunk(unwrapped, ciphertext, iv);
    expect(new TextDecoder().decode(out)).toBe('hello peerlink - secret file chunk');
  });
  it('SHA-256 is deterministic', async ()=>{
    const h1 = await sha256Hex(new TextEncoder().encode('abc')); const h2 = await sha256Hex(new TextEncoder().encode('abc'));
    expect(h1).toBe(h2); expect(h1.length).toBe(64);
  });
  it('tampered chunk fails GCM auth', async ()=>{
    const a = await generateECDHKeyPair(); const b = await generateECDHKeyPair();
    const kek = await deriveKEK(a.privateKey, b.publicKey);
    // Use file key directly for this unit test
    const { key } = await generateFileKey();
    const { ciphertext, iv } = await encryptChunk(key, new TextEncoder().encode('data'), 0);
    ciphertext[0] ^= 1;
    await expect(decryptChunk(key, ciphertext, iv)).rejects.toThrow();
  });
});
