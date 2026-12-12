import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { User } from '../src/models/User.js';
import { app, createLoggedInAgent } from './helpers.js';

const newUser = { name: 'Asha Verma', email: 'Asha@Example.com', password: 'Password123' };

describe('POST /api/auth/register', () => {
  it('creates a user, starts a session and never returns the password', async () => {
    const res = await request(app).post('/api/auth/register').send(newUser).expect(201);

    expect(res.body.user).toMatchObject({ name: 'Asha Verma', email: 'asha@example.com' });
    expect(res.body.user.id).toBeDefined();
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(res.body.user).not.toHaveProperty('password');

    const cookie = res.headers['set-cookie'][0];
    expect(cookie).toMatch(/^applytrack_token=/);
    expect(cookie).toMatch(/HttpOnly/i);

    const stored = await User.findOne({ email: 'asha@example.com' }).select('+passwordHash');
    expect(stored.passwordHash).not.toBe(newUser.password);
  });

  it('rejects a duplicate email (case-insensitive) with 409', async () => {
    await request(app).post('/api/auth/register').send(newUser).expect(201);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...newUser, email: 'ASHA@example.com' })
      .expect(409);

    expect(res.body.error.message).toMatch(/already exists/);
  });

  it('returns field-level validation errors', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: 'short' })
      .expect(400);

    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with valid credentials', async () => {
    const { credentials } = await createLoggedInAgent();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: credentials.email, password: credentials.password })
      .expect(200);

    expect(res.body.user.email).toBe(credentials.email);
    expect(res.headers['set-cookie'][0]).toMatch(/^applytrack_token=/);
  });

  it('uses the same message for an unknown email and a wrong password', async () => {
    const { credentials } = await createLoggedInAgent();

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: credentials.email, password: 'Wrong12345' })
      .expect(401);
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Wrong12345' })
      .expect(401);

    expect(wrongPassword.body.error.message).toBe('Invalid email or password');
    expect(unknownEmail.body.error.message).toBe('Invalid email or password');
  });
});

describe('session endpoints', () => {
  it('GET /me returns the current user when logged in', async () => {
    const { agent, user } = await createLoggedInAgent();
    const res = await agent.get('/api/auth/me').expect(200);
    expect(res.body.user.id).toBe(user.id);
  });

  it('GET /me returns 401 without a session or with a tampered token', async () => {
    await request(app).get('/api/auth/me').expect(401);
    await request(app).get('/api/auth/me').set('Cookie', 'applytrack_token=not.a.jwt').expect(401);
  });

  it('accepts a Bearer token as an alternative to the cookie', async () => {
    const res = await request(app).post('/api/auth/register').send(newUser).expect(201);
    const token = res.headers['set-cookie'][0].split(';')[0].split('=')[1];

    await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`).expect(200);
  });

  it('POST /logout clears the session cookie', async () => {
    const { agent } = await createLoggedInAgent();
    const res = await agent.post('/api/auth/logout').expect(204);

    expect(res.headers['set-cookie'][0]).toMatch(/applytrack_token=;/);
    await agent.get('/api/auth/me').expect(401);
  });

  it('rejects the token of a user that no longer exists', async () => {
    const { agent, user } = await createLoggedInAgent();
    await User.deleteOne({ _id: user.id });
    await agent.get('/api/auth/me').expect(401);
  });
});
