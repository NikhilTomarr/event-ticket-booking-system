const express = require('express');
const cors = require('cors');

function createApp(db) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Database ko app mein store kar rahe hain taaki routes/controllers use kar sakein
  app.set('db', db);

  // Health check route
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  return app;
}

module.exports = { createApp };