import { ERROR_CODES } from '@app/shared';
import { AppError } from '../../common/AppError.js';
import * as citiesRepo from './cities.repo.js';

export function listCities(withExhibitions) {
  return citiesRepo.findCities(withExhibitions);
}

export async function getCity(cityId) {
  const city = await citiesRepo.findCityById(cityId);
  if (!city) throw new AppError(404, ERROR_CODES.NOT_FOUND);
  return city;
}
