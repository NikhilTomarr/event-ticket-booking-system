const authService = require('../services/auth.service');

function register(req, res) {
  try {
    const db = req.app.get('db');
    const user = authService.registerUser(db, req.body);
    res.status(201).json({ message: 'User registered successfully', user });
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

function login(req, res) {
  try {
    const db = req.app.get('db');
    const result = authService.loginUser(db, req.body);
    res.status(200).json(result);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

module.exports = { register, login };