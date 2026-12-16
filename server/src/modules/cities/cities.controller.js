import * as citiesService from './cities.service.js';

export async function list(req, res) {
  const { query } = req.valid;
  const items = await citiesService.listCities(query.withExhibitions);
  res.json({ items });
}

export async function getById(req, res) {
  const { params } = req.valid;
  const city = await citiesService.getCity(params.id);
  res.json({ city });
}
