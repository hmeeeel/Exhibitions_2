import { API_ROUTES } from '@app/shared';
import { Router } from 'express';
import { validate } from '../../common/middleware/validate.js';
import * as citiesController from './cities.controller.js';
import { getCitySchemas, listCitiesSchemas } from './cities.schema.js';

export const citiesRouter = Router();

citiesRouter.get(API_ROUTES.CATALOG.CITIES, validate(listCitiesSchemas), citiesController.list);
citiesRouter.get(API_ROUTES.CATALOG.CITY, validate(getCitySchemas), citiesController.getById);
