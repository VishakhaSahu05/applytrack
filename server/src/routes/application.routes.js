import { Router } from 'express';
import * as applications from '../controllers/application.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createApplicationSchema,
  listApplicationsQuery,
  updateApplicationSchema,
} from '../validators/application.schemas.js';
import { objectIdParam } from '../validators/common.js';

export const applicationRouter = Router();

applicationRouter.use(requireAuth);

applicationRouter
  .route('/')
  .get(validate({ query: listApplicationsQuery }), applications.list)
  .post(validate({ body: createApplicationSchema }), applications.create);

// Registered before "/:id" so "stats" is not treated as an id.
applicationRouter.get('/stats', applications.stats);

applicationRouter
  .route('/:id')
  .get(validate({ params: objectIdParam }), applications.getOne)
  .patch(validate({ params: objectIdParam, body: updateApplicationSchema }), applications.update)
  .delete(validate({ params: objectIdParam }), applications.remove);
