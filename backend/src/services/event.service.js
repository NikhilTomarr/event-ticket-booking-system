function createEvent(db, data) {
  const { event_code, name, venue, category, date_time, ticket_price, seats_available } = data;

  if (
    !event_code ||
    !name ||
    !venue ||
    !category ||
    !date_time ||
    ticket_price === undefined ||
    seats_available === undefined
  ) {
    const err = new Error('All event fields are required');
    err.statusCode = 400;
    throw err;
  }

  if (Number(ticket_price) < 0 || Number(seats_available) < 0) {
    const err = new Error('Ticket price and seats available cannot be negative');
    err.statusCode = 400;
    throw err;
  }

  // Unique event_code check
  const existing = db.prepare('SELECT id FROM events WHERE event_code = ?').get(event_code);
  if (existing) {
    const err = new Error('Event code already exists');
    err.statusCode = 409;
    throw err;
  }

  const stmt = db.prepare(`
    INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(
    event_code,
    name,
    venue,
    category,
    date_time,
    Number(ticket_price),
    Number(seats_available)
  );

  return db.prepare('SELECT * FROM events WHERE id = ?').get(result.lastInsertRowid);
}

function getUpcomingEvents(db) {
  const now = new Date().toISOString();
  return db
    .prepare('SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC')
    .all(now);
}

function searchEvents(db, filters = {}) {
  const conditions = [];
  const params = [];

  if (filters.name) {
    conditions.push('name LIKE ?');
    params.push(`%${filters.name}%`);
  }

  if (filters.venue) {
    conditions.push('venue LIKE ?');
    params.push(`%${filters.venue}%`);
  }

  if (filters.category) {
    conditions.push('LOWER(category) = LOWER(?)');
    params.push(filters.category);
  }

  if (filters.minPrice !== undefined && filters.minPrice !== '') {
    const minPrice = Number(filters.minPrice);
    if (!Number.isNaN(minPrice)) {
      conditions.push('ticket_price >= ?');
      params.push(minPrice);
    }
  }

  if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
    const maxPrice = Number(filters.maxPrice);
    if (!Number.isNaN(maxPrice)) {
      conditions.push('ticket_price <= ?');
      params.push(maxPrice);
    }
  }

  if (filters.startDate) {
    conditions.push('date_time >= ?');
    params.push(filters.startDate);
  }

  if (filters.endDate) {
    conditions.push('date_time <= ?');
    params.push(filters.endDate);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `SELECT * FROM events ${whereClause} ORDER BY date_time ASC`;

  return db.prepare(sql).all(params);
}

function updateEvent(db, id, updates) {
  const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(id);
  if (!existing) {
    const err = new Error('Event not found');
    err.statusCode = 404;
    throw err;
  }

  // Agar event_code change ho raha hai toh uniqueness check karo
  if (updates.event_code && updates.event_code !== existing.event_code) {
    const duplicate = db
      .prepare('SELECT id FROM events WHERE event_code = ? AND id != ?')
      .get(updates.event_code, id);
    if (duplicate) {
      const err = new Error('Event code already exists');
      err.statusCode = 409;
      throw err;
    }
  }

  const updated = {
    event_code: updates.event_code ?? existing.event_code,
    name: updates.name ?? existing.name,
    venue: updates.venue ?? existing.venue,
    category: updates.category ?? existing.category,
    date_time: updates.date_time ?? existing.date_time,
    ticket_price: updates.ticket_price !== undefined ? Number(updates.ticket_price) : existing.ticket_price,
    seats_available:
      updates.seats_available !== undefined ? Number(updates.seats_available) : existing.seats_available
  };

  db.prepare(`
    UPDATE events
    SET event_code = ?, name = ?, venue = ?, category = ?, date_time = ?, ticket_price = ?, seats_available = ?
    WHERE id = ?
  `).run(
    updated.event_code,
    updated.name,
    updated.venue,
    updated.category,
    updated.date_time,
    updated.ticket_price,
    updated.seats_available,
    id
  );

  return db.prepare('SELECT * FROM events WHERE id = ?').get(id);
}

function deleteEvent(db, id) {
  const existing = db.prepare('SELECT id FROM events WHERE id = ?').get(id);
  if (!existing) {
    const err = new Error('Event not found');
    err.statusCode = 404;
    throw err;
  }

  db.prepare('DELETE FROM events WHERE id = ?').run(id);
  return { message: 'Event deleted successfully' };
}

module.exports = {
  createEvent,
  getUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent
};