const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth.routes');
const eventRoutes = require('./routes/event.routes');

function createApp(db) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Database ko app mein store kar rahe hain
  app.set('db', db);

  // Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes);
  app.use('/api/events', eventRoutes);

  return app;
}

module.exports = { createApp };