require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');

const connectDB = require('./config/db');
const { initWebSocket } = require('./config/websocket');
const { startSimulation, stopAllSimulations } = require('./services/wsService');
const errorHandler = require('./middleware/errorHandler');

// Route imports
const authRoutes        = require('./routes/auth');
const vitalsRoutes      = require('./routes/vitals');
const appointmentRoutes = require('./routes/appointments');
const doctorRoutes      = require('./routes/doctors');
const patientRoutes     = require('./routes/patients');
const wardRoutes        = require('./routes/wards');
const reportRoutes      = require('./routes/reports');
const historyRoutes     = require('./routes/history');
const analyticsRoutes   = require('./routes/analytics');

const PORT = process.env.PORT || 4000;

// ── Express App ───────────────────────────────────────────────────
const app = express();

// Security
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// CORS — allow React frontend
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Compression & parsing
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging (dev only)
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Ensure uploads directory exists
const uploadsDir = path.resolve(process.env.UPLOAD_PATH || './uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// ── Routes ────────────────────────────────────────────────────────
app.use('/api/auth',         authRoutes);
app.use('/api/vitals',       vitalsRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/doctors',      doctorRoutes);
app.use('/api/patients',     patientRoutes);
app.use('/api/wards',        wardRoutes);
app.use('/api/reports',      reportRoutes);
app.use('/api/history',      historyRoutes);
app.use('/api/analytics',    analyticsRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'MediCore HMS API is running.',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    env: process.env.NODE_ENV || 'development',
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: `Route ${req.originalUrl} not found.` });
});

// Global error handler (must be last)
app.use(errorHandler);

// ── HTTP + WebSocket Server ───────────────────────────────────────
const server = http.createServer(app);
initWebSocket(server);

// ── Start ─────────────────────────────────────────────────────────
const start = async () => {
  await connectDB();

  server.listen(PORT, () => {
    console.log('');
    console.log('╔══════════════════════════════════════════════╗');
    console.log('║        MediCore HMS — API Server v1.0        ║');
    console.log('╠══════════════════════════════════════════════╣');
    console.log(`║  REST  →  http://localhost:${PORT}               ║`);
    console.log(`║  WS    →  ws://localhost:${PORT}                 ║`);
    console.log('╠══════════════════════════════════════════════╣');
    console.log('║  Endpoints:                                  ║');
    console.log(`║  POST   /api/auth/login                      ║`);
    console.log(`║  GET    /api/vitals/:patientId               ║`);
    console.log(`║  POST   /api/vitals  (sensor)                ║`);
    console.log(`║  GET    /api/doctors                         ║`);
    console.log(`║  GET    /api/appointments                    ║`);
    console.log(`║  GET    /api/wards                           ║`);
    console.log(`║  GET    /api/analytics/overview              ║`);
    console.log(`║  GET    /api/health                          ║`);
    console.log('╚══════════════════════════════════════════════╝');
    console.log('');

    // Start built-in vitals simulation for demo patient
    startSimulation('P-4821');
    console.log('[SIM] Auto-simulation started for patient P-4821');
    console.log('');
  });
};

start().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

// ── Graceful Shutdown ─────────────────────────────────────────────
const shutdown = async (signal) => {
  console.log(`\n[${signal}] Graceful shutdown initiated...`);
  stopAllSimulations();
  server.close(async () => {
    const mongoose = require('mongoose');
    await mongoose.disconnect();
    console.log('MongoDB disconnected. Server closed. Goodbye.');
    process.exit(0);
  });
  setTimeout(() => { console.error('Forced shutdown.'); process.exit(1); }, 10000);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));
process.on('uncaughtException', (err) => { console.error('Uncaught Exception:', err); shutdown('uncaughtException'); });
process.on('unhandledRejection', (reason) => { console.error('Unhandled Rejection:', reason); });

module.exports = { app, server };
