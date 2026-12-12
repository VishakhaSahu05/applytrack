import mongoose from 'mongoose';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { Application } from '../src/models/Application.js';
import { addDays, startOfUtcDay } from '../src/utils/dates.js';
import { app, createLoggedInAgent, validApplication } from './helpers.js';

let agent;
let user;

beforeEach(async () => {
  ({ agent, user } = await createLoggedInAgent());
});

const createApp = (overrides) =>
  agent.post('/api/applications').send(validApplication(overrides)).expect(201);

describe('authentication', () => {
  it('requires a session for every application endpoint', async () => {
    const id = new mongoose.Types.ObjectId().toString();
    await request(app).get('/api/applications').expect(401);
    await request(app).post('/api/applications').send(validApplication()).expect(401);
    await request(app).get('/api/applications/stats').expect(401);
    await request(app).patch(`/api/applications/${id}`).send({ status: 'applied' }).expect(401);
    await request(app).delete(`/api/applications/${id}`).expect(401);
  });
});

describe('POST /api/applications', () => {
  it('creates an application with defaults and an initial history entry', async () => {
    const res = await createApp({ company: '  Acme Corp  ' });
    const { application } = res.body;

    expect(application).toMatchObject({
      company: 'Acme Corp',
      position: 'Frontend Engineer',
      status: 'wishlist',
      appliedAt: null,
      user: user.id,
    });
    expect(application.statusHistory).toHaveLength(1);
    expect(application.statusHistory[0].status).toBe('wishlist');
    expect(application).not.toHaveProperty('_id');

    expect(await Application.countDocuments()).toBe(1);
  });

  it('defaults appliedAt to today when created with status "applied"', async () => {
    const res = await createApp({ status: 'applied' });
    expect(res.body.application.appliedAt).toBe(startOfUtcDay().toISOString());
  });

  it('returns 400 with details for missing and invalid fields', async () => {
    const res = await agent
      .post('/api/applications')
      .send({ status: 'maybe', jobUrl: 'javascript:alert(1)', appliedAt: '2999-01-01' })
      .expect(400);

    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(
      expect.arrayContaining(['company', 'position', 'status', 'jobUrl', 'appliedAt']),
    );
  });

  it('rejects fields the client must not set (mass assignment)', async () => {
    const otherUserId = new mongoose.Types.ObjectId().toString();
    const res = await agent
      .post('/api/applications')
      .send(validApplication({ user: otherUserId, statusHistory: [] }))
      .expect(400);

    expect(res.body.error.details[0].message).toMatch(/Unrecognized key/);
    expect(await Application.countDocuments()).toBe(0);
  });

  it('returns 400 for a malformed JSON body', async () => {
    const res = await agent
      .post('/api/applications')
      .set('Content-Type', 'application/json')
      .send('{"company": "Acme",')
      .expect(400);

    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});

describe('GET /api/applications', () => {
  beforeEach(async () => {
    await createApp({ company: 'Alpha', position: 'React Developer', status: 'applied' });
    await createApp({ company: 'Beta', position: 'Node Engineer', status: 'interviewing' });
    await createApp({ company: 'Gamma', position: 'C++ Developer', status: 'applied' });
  });

  it("lists only the current user's applications with pagination metadata", async () => {
    const other = await createLoggedInAgent();
    await other.agent.post('/api/applications').send(validApplication()).expect(201);

    const res = await agent.get('/api/applications').expect(200);
    expect(res.body.items).toHaveLength(3);
    expect(res.body.pagination).toEqual({ page: 1, limit: 10, total: 3, totalPages: 1 });
  });

  it('filters by status', async () => {
    const res = await agent.get('/api/applications?status=applied').expect(200);
    expect(res.body.items.map((a) => a.company).sort()).toEqual(['Alpha', 'Gamma']);
  });

  it('searches company/position case-insensitively and treats regex characters literally', async () => {
    const byCompany = await agent.get('/api/applications?search=bEtA').expect(200);
    expect(byCompany.body.items.map((a) => a.company)).toEqual(['Beta']);

    const literal = await agent.get(`/api/applications?search=${encodeURIComponent('c++')}`);
    expect(literal.status).toBe(200);
    expect(literal.body.items.map((a) => a.company)).toEqual(['Gamma']);

    const unbalanced = await agent.get(`/api/applications?search=${encodeURIComponent('(')}`);
    expect(unbalanced.status).toBe(200);
    expect(unbalanced.body.items).toHaveLength(0);
  });

  it('paginates without overlapping pages', async () => {
    const page1 = await agent.get('/api/applications?limit=2&page=1').expect(200);
    const page2 = await agent.get('/api/applications?limit=2&page=2').expect(200);

    expect(page1.body.items).toHaveLength(2);
    expect(page2.body.items).toHaveLength(1);
    expect(page1.body.pagination.totalPages).toBe(2);
    const ids = [...page1.body.items, ...page2.body.items].map((a) => a.id);
    expect(new Set(ids).size).toBe(3);
  });

  it('sorts by company name', async () => {
    const res = await agent.get('/api/applications?sort=company').expect(200);
    expect(res.body.items.map((a) => a.company)).toEqual(['Alpha', 'Beta', 'Gamma']);
  });

  it('validates query parameters', async () => {
    const res = await agent.get('/api/applications?limit=500&sort=random&page=0').expect(400);
    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['limit', 'sort', 'page']));
  });
});

describe('GET/PATCH/DELETE /api/applications/:id', () => {
  it('returns one application', async () => {
    const { body } = await createApp();
    const res = await agent.get(`/api/applications/${body.application.id}`).expect(200);
    expect(res.body.application.company).toBe('Acme Corp');
  });

  it('returns 400 for a malformed id and 404 for an unknown id', async () => {
    await agent.get('/api/applications/not-an-id').expect(400);
    await agent.get(`/api/applications/${new mongoose.Types.ObjectId()}`).expect(404);
  });

  it("hides other users' applications behind a 404", async () => {
    const { body } = await createApp();
    const intruder = await createLoggedInAgent();
    const url = `/api/applications/${body.application.id}`;

    await intruder.agent.get(url).expect(404);
    await intruder.agent.patch(url).send({ company: 'Hacked' }).expect(404);
    await intruder.agent.delete(url).expect(404);

    const stillThere = await agent.get(url).expect(200);
    expect(stillThere.body.application.company).toBe('Acme Corp');
  });

  it('records status changes in the history and sets appliedAt', async () => {
    const { body } = await createApp();
    const url = `/api/applications/${body.application.id}`;

    const applied = await agent.patch(url).send({ status: 'applied' }).expect(200);
    expect(applied.body.application.appliedAt).toBe(startOfUtcDay().toISOString());

    const interviewing = await agent.patch(url).send({ status: 'interviewing' }).expect(200);
    expect(interviewing.body.application.statusHistory.map((h) => h.status)).toEqual([
      'wishlist',
      'applied',
      'interviewing',
    ]);

    // Saving the same status again must not add a duplicate history entry.
    const unchanged = await agent
      .patch(url)
      .send({ status: 'interviewing', notes: 'Round 2' })
      .expect(200);
    expect(unchanged.body.application.statusHistory).toHaveLength(3);
    expect(unchanged.body.application.notes).toBe('Round 2');
  });

  it('can clear optional fields by sending empty values', async () => {
    const { body } = await createApp({
      jobUrl: 'https://example.com/job',
      followUpAt: '2027-01-01',
    });
    const res = await agent
      .patch(`/api/applications/${body.application.id}`)
      .send({ jobUrl: '', followUpAt: '' })
      .expect(200);

    expect(res.body.application.jobUrl).toBeNull();
    expect(res.body.application.followUpAt).toBeNull();
  });

  it('rejects an empty update', async () => {
    const { body } = await createApp();
    await agent.patch(`/api/applications/${body.application.id}`).send({}).expect(400);
  });

  it('deletes an application', async () => {
    const { body } = await createApp();
    const url = `/api/applications/${body.application.id}`;

    await agent.delete(url).expect(204);
    await agent.get(url).expect(404);
    await agent.delete(url).expect(404);
    expect(await Application.countDocuments()).toBe(0);
  });
});

describe('GET /api/applications/stats', () => {
  it('returns zeroed stats for a new user', async () => {
    const res = await agent.get('/api/applications/stats').expect(200);
    expect(res.body).toMatchObject({
      total: 0,
      submitted: 0,
      responseRate: 0,
      overdueFollowUps: 0,
    });
    expect(res.body.byStatus).toEqual({
      wishlist: 0,
      applied: 0,
      interviewing: 0,
      offer: 0,
      rejected: 0,
      withdrawn: 0,
    });
  });

  it('aggregates counts, response rate and follow-ups for the current user only', async () => {
    const today = startOfUtcDay();
    const iso = (days) => addDays(today, days).toISOString();

    await createApp({ status: 'wishlist', followUpAt: iso(1) });
    await createApp({ status: 'applied', followUpAt: iso(-3) }); // overdue
    await createApp({ status: 'applied', followUpAt: iso(30) }); // outside the 7-day window
    await createApp({ status: 'interviewing', followUpAt: iso(0) });
    await createApp({ status: 'rejected', followUpAt: iso(-1) }); // closed: not overdue

    const other = await createLoggedInAgent();
    await other.agent.post('/api/applications').send(validApplication({ status: 'offer' }));

    const res = await agent.get('/api/applications/stats').expect(200);

    expect(res.body.total).toBe(5);
    expect(res.body.byStatus).toMatchObject({
      wishlist: 1,
      applied: 2,
      interviewing: 1,
      offer: 0,
      rejected: 1,
    });
    expect(res.body.submitted).toBe(4);
    expect(res.body.responseRate).toBe(50); // interviewing + rejected out of 4 submitted
    expect(res.body.active).toBe(4);
    expect(res.body.overdueFollowUps).toBe(1);
    expect(res.body.upcomingFollowUps.map((a) => a.status)).toEqual(['interviewing', 'wishlist']);
    expect(res.body.recent).toHaveLength(5);
  });

  it('counts wishlist-only applications as active but not submitted', async () => {
    const today = startOfUtcDay();
    const iso = (days) => addDays(today, days).toISOString();

    await createApp({ status: 'wishlist', followUpAt: iso(-2) }); // overdue
    await createApp({ status: 'wishlist', followUpAt: iso(3) });
    await createApp({ status: 'wishlist' }); // no follow-up date

    const res = await agent.get('/api/applications/stats').expect(200);

    expect(res.body).toMatchObject({
      total: 3,
      submitted: 0,
      responseRate: 0, // nothing submitted: guarded, not NaN
      active: 3,
      overdueFollowUps: 1,
    });
    expect(res.body.byStatus).toEqual({
      wishlist: 3,
      applied: 0,
      interviewing: 0,
      offer: 0,
      rejected: 0,
      withdrawn: 0,
    });
    expect(res.body.upcomingFollowUps.map((a) => a.followUpAt)).toEqual([iso(3)]);
  });

  it('counts closed applications as submitted but not active or due for follow-up', async () => {
    const today = startOfUtcDay();
    const iso = (days) => addDays(today, days).toISOString();

    await createApp({ status: 'rejected', followUpAt: iso(-3) });
    await createApp({ status: 'rejected', followUpAt: iso(2) }); // inside the 7-day window
    await createApp({ status: 'withdrawn', followUpAt: iso(-1) });

    const res = await agent.get('/api/applications/stats').expect(200);

    expect(res.body).toMatchObject({
      total: 3,
      submitted: 3,
      responseRate: 67, // 2 rejections out of 3 submitted; withdrawn is not a response
      active: 0,
      overdueFollowUps: 0,
    });
    expect(res.body.byStatus).toMatchObject({ rejected: 2, withdrawn: 1 });
    expect(res.body.upcomingFollowUps).toEqual([]);
    expect(res.body.recent.map((a) => a.status).sort()).toEqual([
      'rejected',
      'rejected',
      'withdrawn',
    ]);
  });

  it('counts an offer as a response that is still active', async () => {
    const today = startOfUtcDay();
    const iso = (days) => addDays(today, days).toISOString();

    await createApp({ status: 'offer', followUpAt: iso(-1) }); // overdue
    await createApp({ status: 'applied' });

    const res = await agent.get('/api/applications/stats').expect(200);

    expect(res.body).toMatchObject({
      total: 2,
      submitted: 2,
      responseRate: 50, // the offer, out of 2 submitted
      active: 2,
      overdueFollowUps: 1,
    });
  });

  it('treats follow-ups from today through the end of day 7 as upcoming', async () => {
    const today = startOfUtcDay();
    const iso = (days) => addDays(today, days).toISOString();
    const endOfDay7 = new Date(addDays(today, 8).getTime() - 1).toISOString();

    await createApp({ status: 'applied', followUpAt: iso(8) });
    await createApp({ status: 'applied', followUpAt: endOfDay7 });
    await createApp({ status: 'applied', followUpAt: iso(7) });
    await createApp({ status: 'applied', followUpAt: iso(0) }); // due today: upcoming, not overdue

    const res = await agent.get('/api/applications/stats').expect(200);

    expect(res.body.upcomingFollowUps.map((a) => a.followUpAt)).toEqual([
      iso(0),
      iso(7),
      endOfDay7,
    ]);
    expect(res.body.overdueFollowUps).toBe(0);
  });

  it('returns only the five soonest upcoming follow-ups, in date order', async () => {
    const today = startOfUtcDay();
    const iso = (days) => addDays(today, days).toISOString();

    for (const days of [6, 2, 0, 5, 3, 1]) {
      await createApp({ status: 'applied', followUpAt: iso(days) });
    }

    const res = await agent.get('/api/applications/stats').expect(200);

    expect(res.body.upcomingFollowUps.map((a) => a.followUpAt)).toEqual([0, 1, 2, 3, 5].map(iso));
  });

  it('lists the five most recently updated applications, newest first', async () => {
    const { body } = await createApp({ company: 'Edited' });
    for (const company of ['B', 'C', 'D', 'E', 'F']) await createApp({ company });
    await agent
      .patch(`/api/applications/${body.application.id}`)
      .send({ notes: 'Sent a follow-up email' })
      .expect(200);

    const res = await agent.get('/api/applications/stats').expect(200);
    const companies = res.body.recent.map((a) => a.company);
    const updatedAt = res.body.recent.map((a) => a.updatedAt);

    expect(companies).toHaveLength(5); // 6 applications, capped at 5
    expect(companies).toContain('Edited'); // created first, but updated last
    expect(updatedAt).toEqual([...updatedAt].sort().reverse());
  });

  it("leaves other users' follow-ups and recent applications out", async () => {
    const today = startOfUtcDay();
    const iso = (days) => addDays(today, days).toISOString();
    const other = await createLoggedInAgent();
    for (const days of [-1, 1]) {
      await other.agent
        .post('/api/applications')
        .send(validApplication({ status: 'applied', followUpAt: iso(days) }))
        .expect(201);
    }

    const res = await agent.get('/api/applications/stats').expect(200);

    expect(res.body.overdueFollowUps).toBe(0);
    expect(res.body.upcomingFollowUps).toEqual([]);
    expect(res.body.recent).toEqual([]);
  });
});

describe('general API behaviour', () => {
  it('responds to the health check', async () => {
    await request(app).get('/api/health').expect(200, { status: 'ok' });
  });

  it('returns a JSON 404 for unknown API routes', async () => {
    const res = await request(app).get('/api/nope').expect(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
