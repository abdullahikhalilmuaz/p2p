// Chunked transfer helpers. CHUNK_SIZE = 16 KiB per project spec.
// Rationale: 16 KiB keeps RTCDataChannel.bufferedAmount low, lets backpressure work,
// avoids jank / OOM on large files, and matches the original design. Wire size per
// chunk = 16 KiB plaintext + 12 B IV + 16 B GCM tag = ~16,412 B. Larger chunks (64 KiB)
// would be faster on localhost but risk buffer bloat; we keep 16 KiB and use
// bufferedAmountLow for flow control.
import { CHUNK_SIZE } from './crypto';
export { CHUNK_SIZE };
export function totalChunks(fileSize: number) { return Math.max(1, Math.ceil(fileSize / CHUNK_SIZE)); }
export async function readChunk(file: File, index: number): Promise<Uint8Array> {
  const start = index * CHUNK_SIZE; const end = Math.min(start + CHUNK_SIZE, file.size);
  const blob = file.slice(start, end);
  return new Uint8Array(await blob.arrayBuffer());
}
// Framing for DataChannel binary messages:
// [0]=1 (binary) | [1..4]=header JSON byte length (BE uint32) | header JSON | payload
// Header for chunks: { transferId, index, iv (b64) }
// Control messages (JSON) are sent as: [0]=0 | UTF-8 JSON bytes
export function encodeControl(obj: unknown): Uint8Array {
  const json = new TextEncoder().encode(JSON.stringify(obj));
  const out = new Uint8Array(1 + json.length); out[0]=0; out.set(json,1); return out;
}
export function encodeChunk(header: {transferId:string; index:number; iv:string}, payload: Uint8Array): Uint8Array {
  const h = new TextEncoder().encode(JSON.stringify(header));
  const out = new Uint8Array(1+4+h.length+payload.length);
  out[0]=1; new DataView(out.buffer).setUint32(1, h.length);
  out.set(h,5); out.set(payload, 5+h.length); return out;
}
export function decodeMessage(data: ArrayBuffer): { kind:'control'; obj:any } | { kind:'chunk'; header:any; payload:Uint8Array } {
  const bytes = new Uint8Array(data);
  if (bytes[0]===0) return { kind:'control', obj: JSON.parse(new TextDecoder().decode(bytes.subarray(1))) };
  const hLen = new DataView(bytes.buffer, bytes.byteOffset).getUint32(1);
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(5,5+hLen)));
  return { kind:'chunk', header, payload: bytes.slice(5+hLen) };
}
