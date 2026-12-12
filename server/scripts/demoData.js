import { Application } from '../src/models/Application.js';
import { User } from '../src/models/User.js';
import { addDays, startOfUtcDay } from '../src/utils/dates.js';

export const DEMO_USER = {
  name: 'Demo User',
  email: 'demo@applytrack.dev',
  password: 'Password123',
};

// [company, position, status, location, workMode, appliedDaysAgo, followUpInDays, notes]
const SAMPLE = [
  [
    'Northwind Labs',
    'Frontend Engineer',
    'interviewing',
    'Bengaluru',
    'hybrid',
    12,
    2,
    'Technical round on React performance. Revise memoization and profiling.',
  ],
  [
    'Contoso Health',
    'Full Stack Developer (MERN)',
    'applied',
    'Pune',
    'onsite',
    5,
    4,
    'Referred by a former colleague.',
  ],
  [
    'Fabrikam Pay',
    'Backend Engineer, Node.js',
    'offer',
    'Remote',
    'remote',
    30,
    3,
    'Offer received. Compare benefits before replying.',
  ],
  [
    'Tailspin Travel',
    'React Developer',
    'rejected',
    'Hyderabad',
    'hybrid',
    25,
    null,
    'Feedback: wanted more TypeScript experience.',
  ],
  [
    'Adatum Analytics',
    'Software Engineer I',
    'applied',
    'Gurugram',
    'onsite',
    9,
    -2,
    'No reply yet - follow-up is overdue.',
  ],
  [
    'Litware Cloud',
    'JavaScript Engineer',
    'wishlist',
    'Remote',
    'remote',
    null,
    6,
    'Apply after finishing the portfolio update.',
  ],
  [
    'Proseware Media',
    'UI Engineer',
    'interviewing',
    'Mumbai',
    'hybrid',
    15,
    1,
    'Design-system take-home due soon.',
  ],
  [
    'Wide World Importers',
    'MERN Stack Intern',
    'withdrawn',
    'Chennai',
    'onsite',
    40,
    null,
    'Withdrew: role was unpaid.',
  ],
  ['Blue Yonder Airlines', 'Node.js Developer', 'applied', 'Remote', 'remote', 3, 10, ''],
  [
    'Coho Vineyard',
    'Web Developer',
    'rejected',
    'Kolkata',
    'onsite',
    35,
    null,
    'Auto-rejection email.',
  ],
  [
    'Trey Research',
    'Associate Software Engineer',
    'wishlist',
    'Noida',
    'hybrid',
    null,
    null,
    'Opening expected next month.',
  ],
  [
    'Woodgrove Bank',
    'Full Stack Engineer',
    'applied',
    'Bengaluru',
    'hybrid',
    1,
    7,
    'Applied through the careers page.',
  ],
];

const HISTORY_PATH = {
  wishlist: ['wishlist'],
  applied: ['wishlist', 'applied'],
  interviewing: ['applied', 'interviewing'],
  offer: ['applied', 'interviewing', 'offer'],
  rejected: ['applied', 'rejected'],
  withdrawn: ['applied', 'withdrawn'],
};

/** Replaces the demo user's data with a realistic sample pipeline. */
export async function seedDemoData() {
  const existing = await User.findOne({ email: DEMO_USER.email });
  if (existing) {
    await Application.deleteMany({ user: existing._id });
    await existing.deleteOne();
  }

  const user = await User.create({
    name: DEMO_USER.name,
    email: DEMO_USER.email,
    passwordHash: await User.hashPassword(DEMO_USER.password),
  });

  const today = startOfUtcDay();
  const docs = SAMPLE.map(
    ([company, position, status, location, workMode, appliedAgo, followUpIn, notes]) => {
      const appliedAt = appliedAgo === null ? null : addDays(today, -appliedAgo);
      const start = appliedAt ?? addDays(today, -7);
      const path = HISTORY_PATH[status];
      return {
        user: user._id,
        company,
        position,
        status,
        location,
        workMode,
        jobUrl: `https://careers.example.com/${company.toLowerCase().replace(/\W+/g, '-')}`,
        appliedAt,
        followUpAt: followUpIn === null ? null : addDays(today, followUpIn),
        notes,
        statusHistory: path.map((s, i) => ({ status: s, changedAt: addDays(start, i * 3) })),
      };
    },
  );

  await Application.insertMany(docs);
  return { user, count: docs.length };
}
