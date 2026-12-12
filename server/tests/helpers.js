import request from 'supertest';
import { createApp } from '../src/app.js';

export const app = createApp();

let counter = 0;

/** Registers a fresh user and returns a Supertest agent that keeps its session cookie. */
export async function createLoggedInAgent(overrides = {}) {
  counter += 1;
  const credentials = {
    name: 'Test User',
    email: `user${counter}@example.com`,
    password: 'Password123',
    ...overrides,
  };
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send(credentials).expect(201);
  return { agent, user: res.body.user, credentials };
}

export const validApplication = (overrides = {}) => ({
  company: 'Acme Corp',
  position: 'Frontend Engineer',
  ...overrides,
});
