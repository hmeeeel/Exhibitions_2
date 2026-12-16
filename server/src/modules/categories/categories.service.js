import * as categoriesRepo from './categories.repo.js';

export function listCategories() {
  return categoriesRepo.findAllCategories();
}
