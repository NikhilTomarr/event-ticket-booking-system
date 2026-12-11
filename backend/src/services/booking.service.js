function bookTickets(db, { userId, eventId, tickets }) {
  // Whole number >= 1 check
  if (
    typeof tickets !== 'number' ||
    !Number.isInteger(tickets) ||
    tickets < 1
  ) {
    const err = new Error('Tickets must be a whole number of at least 1');
    err.statusCode = 400;
    throw err;
  }

  // Atomic transaction: seats deduct aur booking save ek saath honge
  const runTransaction = db.transaction(() => {
    const event = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
    if (!event) {
      const err = new Error('Event not found');
      err.statusCode = 404;
      throw err;
    }

    // Past event check
    if (new Date(event.date_time) <= new Date()) {
      const err = new Error('Cannot book tickets for a past event');
      err.statusCode = 400;
      throw err;
    }

    // Conditional UPDATE: overbooking rokne ke liye
    const updateRes = db
      .prepare(
        'UPDATE events SET seats_available = seats_available - ? WHERE id = ? AND seats_available >= ?'
      )
      .run(tickets, eventId, tickets);

    if (updateRes.changes === 0) {
      const err = new Error('Not enough seats available');
      err.statusCode = 400;
      throw err;
    }

    const totalPrice = event.ticket_price * tickets;
    const insertRes = db
      .prepare(`
        INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
        VALUES (?, ?, ?, ?, 'confirmed')
      `)
      .run(userId, eventId, tickets, totalPrice);

    return db
      .prepare('SELECT * FROM bookings WHERE id = ?')
      .get(insertRes.lastInsertRowid);
  });

  return runTransaction.immediate();
}

function addSeats(db, { eventId, seats }) {
  if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1) {
    const err = new Error('Seats to add must be a whole number of at least 1');
    err.statusCode = 400;
    throw err;
  }

  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
  if (!event) {
    const err = new Error('Event not found');
    err.statusCode = 404;
    throw err;
  }

  db.prepare(
    'UPDATE events SET seats_available = seats_available + ? WHERE id = ?'
  ).run(seats, eventId);

  return db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
}

function getUserBookings(db, userId) {
  return db
    .prepare(`
      SELECT b.*, e.name AS event_name, e.event_code, e.venue, e.category, e.date_time AS event_date_time
      FROM bookings b
      JOIN events e ON b.event_id = e.id
      WHERE b.user_id = ?
      ORDER BY b.booked_at DESC
    `)
    .all(userId);
}

function cancelBooking(db, { bookingId, userId }) {
  const runTransaction = db.transaction(() => {
    const booking = db
      .prepare('SELECT * FROM bookings WHERE id = ?')
      .get(bookingId);

    if (!booking) {
      const err = new Error('Booking not found');
      err.statusCode = 404;
      throw err;
    }

    // Sirf booking owner hi cancel kar sakta hai
    if (booking.user_id !== userId) {
      const err = new Error('Forbidden: you can only cancel your own booking');
      err.statusCode = 403;
      throw err;
    }

    // Event start hone se pehle hi cancel ho sakta hai
    const event = db
      .prepare('SELECT date_time FROM events WHERE id = ?')
      .get(booking.event_id);
    if (event && new Date(event.date_time) <= new Date()) {
      const err = new Error('Cannot cancel a booking after the event has started');
      err.statusCode = 400;
      throw err;
    }

    // Double-cancellation guard
    const cancelRes = db
      .prepare(
        "UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'confirmed'"
      )
      .run(bookingId);

    if (cancelRes.changes === 0) {
      const err = new Error('Booking is already cancelled');
      err.statusCode = 400;
      throw err;
    }

    // Seats wapas event mein add karo
    db.prepare(
      'UPDATE events SET seats_available = seats_available + ? WHERE id = ?'
    ).run(booking.tickets, booking.event_id);

    return db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
  });

  return runTransaction.immediate();
}

module.exports = {
  bookTickets,
  addSeats,
  getUserBookings,
  cancelBooking
};