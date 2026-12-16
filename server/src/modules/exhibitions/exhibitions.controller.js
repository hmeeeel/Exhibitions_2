import * as exhibitionsService from './exhibitions.service.js';

export async function list(req, res) {
  const { query } = req.valid;
  // req.user есть, если пользователь вошёл (authOptional), - тогда в карточках будет isSaved.
  const page = await exhibitionsService.listCatalog(query, req.user?.id);
  res.json(page);
}

export async function map(req, res) {
  const { query } = req.valid;
  const result = await exhibitionsService.listMapMarkers(query);
  res.json(result);
}

export async function getById(req, res) {
  const { params } = req.valid;
  const exhibition = await exhibitionsService.getExhibition(params.id, req.user?.id);
  res.json({ exhibition });
}
