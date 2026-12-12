import { config } from '../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { DEMO_USER, seedDemoData } from './demoData.js';

await connectDatabase(config.mongoUri);
try {
  const { count } = await seedDemoData();
  console.log(`Seeded ${count} applications for ${DEMO_USER.email} / ${DEMO_USER.password}`);
} finally {
  await disconnectDatabase();
}
