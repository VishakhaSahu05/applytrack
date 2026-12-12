import mongoose from 'mongoose';
import { APPLICATION_STATUSES, WORK_MODES } from '../constants.js';
import { toJSONOptions } from './toJSON.js';

const statusChangeSchema = new mongoose.Schema(
  {
    status: { type: String, enum: APPLICATION_STATUSES, required: true },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const applicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: String, required: true, trim: true, maxlength: 100 },
    position: { type: String, required: true, trim: true, maxlength: 120 },
    status: { type: String, enum: APPLICATION_STATUSES, default: 'wishlist' },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    workMode: { type: String, enum: [...WORK_MODES, null], default: null },
    jobUrl: { type: String, trim: true, maxlength: 2048, default: null },
    appliedAt: { type: Date, default: null },
    followUpAt: { type: Date, default: null },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
    statusHistory: { type: [statusChangeSchema], default: [] },
  },
  { timestamps: true, toJSON: toJSONOptions },
);

// Supports the common "my applications, filtered by status, newest first" query.
applicationSchema.index({ user: 1, status: 1, updatedAt: -1 });
// Supports the dashboard's upcoming follow-up lookup.
applicationSchema.index({ user: 1, followUpAt: 1 });

export const Application = mongoose.model('Application', applicationSchema);
