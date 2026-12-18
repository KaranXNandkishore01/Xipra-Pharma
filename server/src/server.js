const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const config = require('./config/env');
const { connectDB } = require('./config/db');

const server = http.createServer(app);

// Real-time Socket.IO Server
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

io.on('connection', (socket) => {
  console.log(`[Socket.IO] Client connected: ${socket.id}`);

  socket.on('join_room', (room) => {
    socket.join(room);
    console.log(`[Socket.IO] Socket ${socket.id} joined room ${room}`);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
  });
});

// Broadcast helper for domain events
global.broadcastEvent = (event, data) => {
  if (io) {
    io.emit(event, data);
  }
};

const startServer = async () => {
  await connectDB();

  server.listen(config.PORT, '0.0.0.0', () => {
    console.log('================================================================');
    console.log(`🚀 XIPRA Pharma, Pipariya ERP Server running on port ${config.PORT}`);
    console.log(`📍 Base API: http://localhost:${config.PORT}/api/v1`);
    console.log(`🏢 Branch: ${config.DEFAULT_BRANCH_ID} (Pipariya, Madhya Pradesh)`);
    console.log('================================================================');
  });
};

startServer().catch((err) => {
  console.error('[Startup Error]:', err);
  process.exit(1);
});
