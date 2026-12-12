/** Pipeline stages an application moves through, in display order. */
export const APPLICATION_STATUSES = [
  'wishlist',
  'applied',
  'interviewing',
  'offer',
  'rejected',
  'withdrawn',
];

/** Statuses where the user is still waiting on (or working towards) an outcome. */
export const ACTIVE_STATUSES = ['wishlist', 'applied', 'interviewing', 'offer'];

/** Statuses that mean the company has responded to a submitted application. */
export const RESPONDED_STATUSES = ['interviewing', 'offer', 'rejected'];

export const WORK_MODES = ['onsite', 'hybrid', 'remote'];

export const SORT_OPTIONS = {
  recent: { updatedAt: -1 },
  oldest: { updatedAt: 1 },
  applied: { appliedAt: -1 },
  followUp: { followUpAt: 1 },
  company: { company: 1 },
};
