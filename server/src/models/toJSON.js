/**
 * Shared serialisation options: expose `id` instead of `_id`, drop `__v`.
 * Keeps the API response shape independent of MongoDB internals.
 */
export const toJSONOptions = {
  virtuals: true,
  versionKey: false,
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    return ret;
  },
};
