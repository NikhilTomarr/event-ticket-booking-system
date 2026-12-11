const request = require('supertest');
const { createDatabase } = require('../src/db/database');
const { createApp } = require('../src/app');

describe('Events API (/api/events)', () => {
  let db;
  let app;
  let adminToken;
  let userToken;

  beforeEach(async () => {
    db = createDatabase(':memory:');
    app = createApp(db);

    // Ek Admin aur ek Normal User register + login kar lete hain
    await request(app).post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'password123',
      role: 'admin'
    });
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'password123'
    });
    adminToken = adminLogin.body.token;

    await request(app).post('/api/auth/register').send({
      name: 'Normal User',
      email: 'user@example.com',
      password: 'password123',
      role: 'user'
    });
    const userLogin = await request(app).post('/api/auth/login').send({
      email: 'user@example.com',
      password: 'password123'
    });
    userToken = userLogin.body.token;
  });

  afterEach(() => {
    db.close();
  });

  const sampleEvent = {
    event_code: 'CONC-2027-01',
    name: 'Arijit Singh Live',
    venue: 'Delhi Stadium',
    category: 'concert',
    date_time: '2027-05-15T19:00:00Z',
    ticket_price: 1500,
    seats_available: 100
  };

  test('GET /api/events - should reject unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/events');
    expect(res.statusCode).toBe(401);
  });

  test('POST /api/events - admin can create an event (201)', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent);

    expect(res.statusCode).toBe(201);
    expect(res.body.event).toHaveProperty('id');
    expect(res.body.event.event_code).toBe('CONC-2027-01');
  });

  test('POST /api/events - normal user cannot create an event (403)', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(sampleEvent);

    expect(res.statusCode).toBe(403);
  });

  test('POST /api/events - should reject duplicate event_code (409)', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent);

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...sampleEvent, name: 'Another Concert' });

    expect(res.statusCode).toBe(409);
  });

  test('GET /api/events - should return only upcoming events', async () => {
    // Future event
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent);

    // Past event
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...sampleEvent,
        event_code: 'PAST-2020-01',
        name: 'Old Event',
        date_time: '2020-01-01T10:00:00Z'
      });

    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.events.length).toBe(1);
    expect(res.body.events[0].event_code).toBe('CONC-2027-01');
  });

  test('GET /api/events/search - should filter by category and price range', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent);

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        event_code: 'TECH-2027-02',
        name: 'JS Conf',
        venue: 'Bangalore',
        category: 'conference',
        date_time: '2027-06-20T09:00:00Z',
        ticket_price: 500,
        seats_available: 200
      });

    const res = await request(app)
      .get('/api/events/search?category=conference&maxPrice=1000')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.events.length).toBe(1);
    expect(res.body.events[0].name).toBe('JS Conf');
  });

  test('PUT /api/events/:id - admin can update an event', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent);

    const eventId = created.body.event.id;
    const res = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Arijit Singh Live - Updated', ticket_price: 2000 });

    expect(res.statusCode).toBe(200);
    expect(res.body.event.name).toBe('Arijit Singh Live - Updated');
    expect(res.body.event.ticket_price).toBe(2000);
  });

  test('DELETE /api/events/:id - admin can delete an event', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent);

    const eventId = created.body.event.id;
    const res = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
  });
});