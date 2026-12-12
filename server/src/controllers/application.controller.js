import * as applicationService from '../services/application.service.js';

export async function list(req, res) {
  res.json(await applicationService.listApplications(req.user.id, req.valid.query));
}

export async function create(req, res) {
  const application = await applicationService.createApplication(req.user.id, req.valid.body);
  res.status(201).json({ application });
}

export async function getOne(req, res) {
  const application = await applicationService.getApplication(req.user.id, req.valid.params.id);
  res.json({ application });
}

export async function update(req, res) {
  const application = await applicationService.updateApplication(
    req.user.id,
    req.valid.params.id,
    req.valid.body,
  );
  res.json({ application });
}

export async function remove(req, res) {
  await applicationService.deleteApplication(req.user.id, req.valid.params.id);
  res.status(204).end();
}

export async function stats(req, res) {
  res.json(await applicationService.getStats(req.user.id));
}
