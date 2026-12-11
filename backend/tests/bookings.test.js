const request = require('supertest');
const { createDatabase } = require('../src/db/database');
const { createApp } = require('../src/app');

describe('Bookings API (/api/events/:id/book, /add-seats & /api/bookings)', () => {
  let db;
  let app;
  let adminToken;
  let user1Token;
  let user2Token;
  let futureEventId;
  let pastEventId;

  beforeEach(async () => {
    db = createDatabase(':memory:');
    app = createApp(db);

    // Admin register + login
    await request(app).post('/api/auth/register').send({
      name: 'Admin',
      email: 'admin@example.com',
      password: 'password123',
      role: 'admin'
    });
    adminToken = (await request(app).post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'password123'
    })).body.token;

    // User 1 register + login
    await request(app).post('/api/auth/register').send({
      name: 'User One',
      email: 'user1@example.com',
      password: 'password123'
    });
    user1Token = (await request(app).post('/api/auth/login').send({
      email: 'user1@example.com',
      password: 'password123'
    })).body.token;

    // User 2 register + login
    await request(app).post('/api/auth/register').send({
      name: 'User Two',
      email: 'user2@example.com',
      password: 'password123'
    });
    user2Token = (await request(app).post('/api/auth/login').send({
      email: 'user2@example.com',
      password: 'password123'
    })).body.token;

    // Ek future event aur ek past event create kar lete hain
    const futureRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        event_code: 'FUT-2027-01',
        name: 'Coldplay India',
        venue: 'Mumbai',
        category: 'concert',
        date_time: '2027-11-20T18:00:00Z',
        ticket_price: 2500,
        seats_available: 10
      });
    futureEventId = futureRes.body.event.id;

    const pastRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        event_code: 'OLD-2020-01',
        name: 'Old Expo',
        venue: 'Delhi',
        category: 'conference',
        date_time: '2020-01-10T10:00:00Z',
        ticket_price: 500,
        seats_available: 10
      });
    pastEventId = pastRes.body.event.id;
  });

  afterEach(() => {
    db.close();
  });

  test('POST /api/events/:id/book - should book tickets, calculate total_price, and reduce seats', async () => {
    const res = await request(app)
      .post(`/api/events/${futureEventId}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 3 });

    expect(res.statusCode).toBe(201);
    expect(res.body.booking.tickets).toBe(3);
    expect(res.body.booking.total_price).toBe(7500);
    expect(res.body.booking.status).toBe('confirmed');

    // Verify seats reduced from 10 to 7
    const event = db.prepare('SELECT seats_available FROM events WHERE id = ?').get(futureEventId);
    expect(event.seats_available).toBe(7);
  });

  test('POST /api/events/:id/book - should reject invalid ticket counts (0, decimal, > available)', async () => {
    const resZero = await request(app)
      .post(`/api/events/${futureEventId}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 0 });
    expect(resZero.statusCode).toBe(400);

    const resDecimal = await request(app)
      .post(`/api/events/${futureEventId}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 2.5 });
    expect(resDecimal.statusCode).toBe(400);

    const resTooMany = await request(app)
      .post(`/api/events/${futureEventId}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 15 });
    expect(resTooMany.statusCode).toBe(400);

    // Seats unchanged honi chahiye still 10
    const event = db.prepare('SELECT seats_available FROM events WHERE id = ?').get(futureEventId);
    expect(event.seats_available).toBe(10);
  });

  test('POST /api/events/:id/book - should reject booking for a past event (400)', async () => {
    const res = await request(app)
      .post(`/api/events/${pastEventId}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 2 });

    expect(res.statusCode).toBe(400);
  });

  test('POST /api/events/:id/add-seats - admin can add seats, normal user gets 403', async () => {
    const userRes = await request(app)
      .post(`/api/events/${futureEventId}/add-seats`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ seats: 20 });
    expect(userRes.statusCode).toBe(403);

    const adminRes = await request(app)
      .post(`/api/events/${futureEventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 20 });
    expect(adminRes.statusCode).toBe(200);
    expect(adminRes.body.event.seats_available).toBe(30);
  });

  test('GET /api/bookings/me - should return only the logged-in user bookings', async () => {
    await request(app)
      .post(`/api/events/${futureEventId}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 2 });

    const res1 = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${user1Token}`);
    expect(res1.statusCode).toBe(200);
    expect(res1.body.bookings.length).toBe(1);

    const res2 = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${user2Token}`);
    expect(res2.statusCode).toBe(200);
    expect(res2.body.bookings.length).toBe(0);
  });

  test('POST /api/bookings/:id/cancel - owner can cancel, seats return, and double cancel fails', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${futureEventId}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 4 });
    const bookingId = bookRes.body.booking.id;

    // Dusra user cancel nahi kar sakta (403)
    const otherUserCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(otherUserCancel.statusCode).toBe(403);

    // Owner cancel karega (200)
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(cancelRes.statusCode).toBe(200);
    expect(cancelRes.body.booking.status).toBe('cancelled');

    // Seats wapas 10 ho jani chahiye
    const event = db.prepare('SELECT seats_available FROM events WHERE id = ?').get(futureEventId);
    expect(event.seats_available).toBe(10);

    // Dobara cancel karne par 400 error aana chahiye
    const doubleCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(doubleCancel.statusCode).toBe(400);
  });
});