/**
 * Zero-setup demo mode: starts an in-memory MongoDB, seeds a demo account
 * and runs the API against it. Data is lost when the process stops.
 */
import { randomBytes } from 'node:crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';

const mongo = await MongoMemoryServer.create();
process.env.MONGODB_URI = mongo.getUri('applytrack');
process.env.JWT_SECRET ||= randomBytes(32).toString('hex');

const { DEMO_USER, seedDemoData } = await import('./demoData.js');
await import('../src/server.js');

// server.js connects asynchronously; seed once the connection is open.
const { default: mongoose } = await import('mongoose');
await mongoose.connection.asPromise();
await seedDemoData();
console.log(`In-memory MongoDB ready. Demo login: ${DEMO_USER.email} / ${DEMO_USER.password}`);
// mongodb-memory-server stops its mongod child process when this process exits.
