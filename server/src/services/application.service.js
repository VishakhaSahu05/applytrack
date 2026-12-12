import mongoose from 'mongoose';
import {
  ACTIVE_STATUSES,
  APPLICATION_STATUSES,
  RESPONDED_STATUSES,
  SORT_OPTIONS,
} from '../constants.js';
import { Application } from '../models/Application.js';
import { ApiError } from '../utils/ApiError.js';
import { addDays, startOfUtcDay } from '../utils/dates.js';
import { escapeRegex } from '../utils/escapeRegex.js';

const UPCOMING_WINDOW_DAYS = 7;

/**
 * Every query in this module is scoped by `userId`. A user asking for someone
 * else's application gets a 404 (not a 403), so ids of other users' data are
 * not even confirmed to exist.
 */
async function findOwned(userId, id) {
  const application = await Application.findOne({ _id: id, user: userId });
  if (!application) throw ApiError.notFound('Application not found');
  return application;
}

export async function listApplications(userId, { status, search, sort, page, limit }) {
  const filter = { user: userId };
  if (status) filter.status = status;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ company: pattern }, { position: pattern }, { location: pattern }];
  }

  const [items, total] = await Promise.all([
    Application.find(filter)
      .sort({ ...SORT_OPTIONS[sort], _id: -1 }) // _id breaks ties so pages never overlap
      .skip((page - 1) * limit)
      .limit(limit),
    Application.countDocuments(filter),
  ]);

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function createApplication(userId, data) {
  const now = new Date();
  return Application.create({
    ...data,
    user: userId,
    appliedAt: data.appliedAt ?? (data.status === 'applied' ? startOfUtcDay(now) : null),
    statusHistory: [{ status: data.status, changedAt: now }],
  });
}

export function getApplication(userId, id) {
  return findOwned(userId, id);
}

export async function updateApplication(userId, id, changes) {
  const application = await findOwned(userId, id);
  const previousStatus = application.status;

  application.set(changes);

  if (changes.status && changes.status !== previousStatus) {
    application.statusHistory.push({ status: changes.status, changedAt: new Date() });

    // Moving to "applied" without a date most likely means "applied today".
    if (changes.status === 'applied' && !application.appliedAt) {
      application.appliedAt = startOfUtcDay();
    }
  }

  // save() (rather than findOneAndUpdate) runs schema validators on the full document.
  return application.save();
}

export async function deleteApplication(userId, id) {
  const result = await Application.deleteOne({ _id: id, user: userId });
  if (result.deletedCount === 0) throw ApiError.notFound('Application not found');
}

export async function getStats(userId) {
  const userObjectId = new mongoose.Types.ObjectId(String(userId));
  const today = startOfUtcDay();
  const followUpFilter = { user: userObjectId, status: { $in: ACTIVE_STATUSES } };

  const [statusCounts, upcomingFollowUps, overdueFollowUps, recent] = await Promise.all([
    Application.aggregate([
      { $match: { user: userObjectId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.find({
      ...followUpFilter,
      followUpAt: { $gte: today, $lt: addDays(today, UPCOMING_WINDOW_DAYS + 1) },
    })
      .sort({ followUpAt: 1 })
      .limit(5),
    Application.countDocuments({ ...followUpFilter, followUpAt: { $lt: today } }),
    Application.find({ user: userObjectId }).sort({ updatedAt: -1 }).limit(5),
  ]);

  const byStatus = Object.fromEntries(APPLICATION_STATUSES.map((status) => [status, 0]));
  for (const { _id, count } of statusCounts) byStatus[_id] = count;

  const total = Object.values(byStatus).reduce((sum, n) => sum + n, 0);
  const submitted = total - byStatus.wishlist;
  const responded = RESPONDED_STATUSES.reduce((sum, status) => sum + byStatus[status], 0);

  return {
    total,
    byStatus,
    active: ACTIVE_STATUSES.reduce((sum, status) => sum + byStatus[status], 0),
    submitted,
    // Share of submitted applications that got any answer (interview, offer or rejection).
    responseRate: submitted === 0 ? 0 : Math.round((responded / submitted) * 100),
    upcomingFollowUps,
    overdueFollowUps,
    recent,
  };
}
