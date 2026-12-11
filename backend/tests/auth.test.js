const request = require('supertest');
const { createDatabase } = require('../src/db/database');
const { createApp } = require('../src/app');

describe('Auth API (/api/auth)', () => {
  let db;
  let app;

  beforeEach(() => {
    db = createDatabase(':memory:');
    app = createApp(db);
  });

  afterEach(() => {
    db.close();
  });

  test('POST /api/auth/register - should register a new user and return 201', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Nikhil Tomar',
        email: 'nikhil@example.com',
        password: 'password123'
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.user).toHaveProperty('id');
    expect(res.body.user.email).toBe('nikhil@example.com');
    expect(res.body.user).not.toHaveProperty('password'); // Password response mein nahi aana chahiye
  });

  test('POST /api/auth/register - should reject duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'User 1',
      email: 'dup@example.com',
      password: 'password123'
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'User 2',
      email: 'dup@example.com',
      password: 'password456'
    });

    expect(res.statusCode).toBe(409);
  });

  test('POST /api/auth/login - should login valid user and return JWT token', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Nikhil',
      email: 'login@example.com',
      password: 'password123'
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'password123'
    });

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.email).toBe('login@example.com');
  });

  test('POST /api/auth/login - should reject wrong password with 401', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Nikhil',
      email: 'wrong@example.com',
      password: 'password123'
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'wrong@example.com',
      password: 'wrongpassword'
    });

    expect(res.statusCode).toBe(401);
  });
});