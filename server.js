// Load .env.local - custom server (node server.js) does not auto-load it
try {
  const { loadEnvConfig } = require('@next/env');
  loadEnvConfig(process.cwd());
} catch (e) {
  console.warn('Could not load .env.local', e.message);
}
// Custom server: Next.js + Socket.IO signaling. Signaling NEVER sees plaintext file bytes or E2EE keys.
// E2EE keys are ECDH public keys + wrapped file keys only. Plaintext file keys never go through this server.
const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const cookie = require('cookie');

const port = parseInt(process.env.PORT, 10) || 3000;
const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  });

  const io = new Server(httpServer, {
    cors: { origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000', credentials: true },
  });

  // Authenticate signaling socket from HttpOnly cookie - same JWT as HTTP API
  io.use((socket, nextFn) => {
    try {
      const cookies = cookie.parse(socket.handshake.headers.cookie || '');
      const token = cookies.peerlink_token;
      if (!token) return nextFn(new Error('unauthorized'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret-change-me');
      socket.data.user = { userId: decoded.userId, email: decoded.email, name: decoded.name };
      nextFn();
    } catch (e) { nextFn(new Error('unauthorized')); }
  });

  io.on('connection', (socket) => {
    socket.on('join-room', ({ roomCode }) => {
      if (!roomCode || typeof roomCode !== 'string') return;
      const code = roomCode.toUpperCase().trim();
      socket.join(code);
      socket.data.roomCode = code;
      // Notify existing peers
      socket.to(code).emit('peer-joined', { peerId: socket.id, userId: socket.data.user.userId, name: socket.data.user.name });
      // Send list of existing peers to newcomer
      const room = io.sockets.adapter.rooms.get(code) || new Set();
      const peers = Array.from(room).filter(id => id !== socket.id).map(id => {
        const s = io.sockets.sockets.get(id);
        return { peerId: id, userId: s?.data?.user?.userId, name: s?.data?.user?.name };
      });
      socket.emit('room-peers', { peers });
    });

    // Generic signal relay: offer / answer / ice-candidate / ecdh-public-key / wrapped-key / chat-fallback
    // Server relays opaque payloads, never decrypts them.
    socket.on('signal', ({ to, data }) => {
      if (!to || !data) return;
      io.to(to).emit('signal', { from: socket.id, userId: socket.data.user.userId, name: socket.data.user.name, data });
    });

    socket.on('leave-room', ({ roomCode }) => {
      if (roomCode) {
        socket.leave(roomCode.toUpperCase());
        socket.to(roomCode.toUpperCase()).emit('peer-left', { peerId: socket.id, userId: socket.data.user.userId });
      }
    });

    socket.on('disconnecting', () => {
      for (const room of socket.rooms) {
        if (room !== socket.id) socket.to(room).emit('peer-left', { peerId: socket.id, userId: socket.data.user?.userId });
      }
    });
  });

  httpServer.listen(port, () => console.log(`> PeerLink ready on http://localhost:${port}`));
});
