const eventService = require('../services/event.service');

function create(req, res) {
  try {
    const db = req.app.get('db');
    const event = eventService.createEvent(db, req.body);
    res.status(201).json({ message: 'Event created successfully', event });
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

function getAllUpcoming(req, res) {
  try {
    const db = req.app.get('db');
    const events = eventService.getUpcomingEvents(db);
    res.status(200).json({ events });
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

function search(req, res) {
  try {
    const db = req.app.get('db');
    const events = eventService.searchEvents(db, req.query);
    res.status(200).json({ events });
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

function update(req, res) {
  try {
    const db = req.app.get('db');
    const event = eventService.updateEvent(db, req.params.id, req.body);
    res.status(200).json({ message: 'Event updated successfully', event });
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

function remove(req, res) {
  try {
    const db = req.app.get('db');
    const result = eventService.deleteEvent(db, req.params.id);
    res.status(200).json(result);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

module.exports = { create, getAllUpcoming, search, update, remove };