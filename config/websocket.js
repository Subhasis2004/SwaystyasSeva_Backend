const WebSocket = require('ws');

let wss = null;
// Map: clientId -> { ws, patientId, role, isAlive }
const clients = new Map();
let clientIdCounter = 0;

const initWebSocket = (server) => {
  wss = new WebSocket.Server({ server });

  // Heartbeat interval — ping every 30s, remove dead connections
  const heartbeat = setInterval(() => {
    clients.forEach((clientData, clientId) => {
      const { ws } = clientData;
      if (!clientData.isAlive) {
        ws.terminate();
        clients.delete(clientId);
        return;
      }
      clientData.isAlive = false;
      ws.ping();
    });
  }, 30000);

  wss.on('close', () => clearInterval(heartbeat));

  wss.on('connection', (ws, req) => {
    const clientId = ++clientIdCounter;
    clients.set(clientId, { ws, patientId: null, role: null, isAlive: true });

    // Send connected confirmation
    safeSend(ws, { type: 'CONNECTED', data: { message: 'Connected to MediCore HMS', timestamp: new Date().toISOString() } });

    ws.on('pong', () => {
      const c = clients.get(clientId);
      if (c) c.isAlive = true;
    });

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        handleClientMessage(clientId, ws, msg);
      } catch (_) { /* ignore malformed */ }
    });

    ws.on('close', () => {
      clients.delete(clientId);
    });

    ws.on('error', (err) => {
      console.error(`[WS] Client ${clientId} error:`, err.message);
      clients.delete(clientId);
    });

    console.log(`[WS] Client ${clientId} connected — total: ${clients.size}`);
  });

  console.log('[WS] WebSocket server initialized');
  return wss;
};

const handleClientMessage = (clientId, ws, msg) => {
  const clientData = clients.get(clientId);
  if (!clientData) return;

  switch (msg.type) {
    case 'SUBSCRIBE':
      clientData.patientId = msg.patientId || null;
      clientData.role = msg.role || 'patient';
      safeSend(ws, { type: 'SUBSCRIBED', data: { patientId: msg.patientId, role: msg.role } });
      break;
    case 'PING':
      safeSend(ws, { type: 'PONG', data: { timestamp: new Date().toISOString() } });
      break;
    default:
      break;
  }
};

const safeSend = (ws, payload) => {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
};

// Broadcast to ALL connected clients
const broadcast = (type, data) => {
  const payload = JSON.stringify({ type, data });
  clients.forEach(({ ws }) => {
    if (ws.readyState === WebSocket.OPEN) ws.send(payload);
  });
};

// Broadcast only to a specific patient
const broadcastToPatient = (patientId, type, data) => {
  const payload = JSON.stringify({ type, data });
  clients.forEach((clientData) => {
    if (clientData.patientId === patientId && clientData.ws.readyState === WebSocket.OPEN) {
      clientData.ws.send(payload);
    }
  });
};

// Broadcast only to admin clients
const broadcastToAdmins = (type, data) => {
  const payload = JSON.stringify({ type, data });
  clients.forEach((clientData) => {
    if (clientData.role === 'admin' && clientData.ws.readyState === WebSocket.OPEN) {
      clientData.ws.send(payload);
    }
  });
};

const getConnectedCount = () => clients.size;

module.exports = { initWebSocket, broadcast, broadcastToPatient, broadcastToAdmins, getConnectedCount };
