# PeerLink - Decentralized P2P File Transfer with End-to-End Encryption
Modern, Apple-inspired web app: Next.js 16 + React 19 + TypeScript + MongoDB Atlas + WebRTC + Socket.IO + AES-256-GCM + SHA-256.

## Features (all real, no simulation)
- JWT + bcrypt auth, HttpOnly cookies, protected pages & APIs
- Rooms with 6-char codes, host / participants, close / leave, persisted in MongoDB
- WebRTC mesh: offer/answer + ICE via Socket.IO signaling, STUN + optional TURN
- Files via RTCDataChannel, chunked at **16 KiB**, backpressure via `bufferedAmountLow`, per-transfer isolation
- **Genuine E2EE:** ephemeral ECDH P-256 per room, per-file random AES-256-GCM key wrapped with pairwise KEK, sent over DataChannel only. Server sees only ECDH *public* keys. Fingerprint (SHA-256 of peer public key) shown for out-of-band verification. DTLS is defence-in-depth, not claimed as E2EE.
- SHA-256 integrity: sender hash in file-meta, receiver re-hashes reassembled plaintext, badge passed/failed. Incomplete transfers are never reported as success.
- Room chat via DataChannel (+ persisted metadata via API), transfer history from MongoDB, profile.

## Quick start (Windows)
```powershell
# 1. Clone / copy this folder to the second computer too
# 2. Install
npm install
# 3. Configure - copy example and fill your Atlas URI + a long JWT secret
copy .env.example .env.local
# Edit .env.local:
#   MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/peerlink?retryWrites=true&w=majority
#   JWT_SECRET=<long random string, min 32 chars>
#   NEXT_PUBLIC_APP_URL=http://localhost:3000
#   NEXT_PUBLIC_STUN_SERVER=stun:stun.l.google.com:19302
#   # TURN_* optional - leave blank if you have no TURN server
# 4. Run
npm run dev
# Open http://localhost:3000
# 5. Production build check
npm run build
npm start
# 6. Tests
npm test
```

## Demo (2 browsers / 2 computers)
1. Computer A: register, log in, Create Room, copy code.
2. Computer B: register/login as second user, Join Room with code.
3. Wait for peer + fingerprint to appear (ECDH done).
4. Computer A: Select files to send -> watch progress.
5. Computer B: Download received file, check SHA-256 `passed` badge, check History.
6. Chat in the room, then log out / log back in to confirm persistence.
> For two computers on the same LAN, set `NEXT_PUBLIC_APP_URL=http://<computer-A-LAN-IP>:3000` on both and open that URL. If peers are behind symmetric NATs, configure TURN (`TURN_SERVER_URL` etc.) - otherwise P2P may fail. See Settings page.

## Project structure
```
server.js                  # Next.js + Socket.IO signaling (relays opaque signals only)
src/app/                   # App Router pages + API routes
src/app/api/               # auth, rooms, messages, transfers, profile, turn, dashboard
src/models/                # Mongoose: User, Room, Message, Transfer
src/lib/                   # db, auth, validation, crypto (E2EE), webrtc (mesh), file-transfer (chunking)
src/components/  src/context/  src/app/rooms/[code]/  # Room UI with P2P, chat, progress
__tests__/                 # vitest: crypto + validation
```

## Security notes - read before your viva
- **Key exchange:** ECDH public keys go via signaling; private keys never leave the browser. A malicious signaling server could in theory MITM by substituting public keys - that is why fingerprints are displayed. This is the same model as Signal safety numbers. Do NOT claim the server is untrusted without verification; say "E2EE with fingerprint verification".
- **File keys:** never sent to the server, never in MongoDB, never plaintext. Only the wrapped key (AES-GCM with KEK) travels over the DataChannel.
- **File contents:** never stored on the server, never in MongoDB. Only metadata (name, size, type, SHA-256, status) is stored.
- **Passwords:** bcrypt hash only.
- **Chunk size:** 16 KiB plaintext per spec. Wire size ~16,412 B (IV + GCM tag). Backpressure prevents buffer bloat.

## Troubleshooting
- `MONGODB_URI not set` -> fill `.env.local` and restart `npm run dev`.
- Peer never appears -> both browsers must be on the same server (same `NEXT_PUBLIC_APP_URL` host) and both joined the same room code.
- `DataChannel not open` -> wait for ICE to complete; check STUN/TURN; try same Wi-Fi / disable VPN.
- Build fails on `crypto` -> ensure Node 20+ (`node -v`).
