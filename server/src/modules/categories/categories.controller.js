import * as categoriesService from './categories.service.js';

export async function list(_req, res) {
  const items = await categoriesService.listCategories();
  res.json({ items });
}
