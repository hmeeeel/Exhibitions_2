import { API_ROUTES } from '@app/shared';
import { Router } from 'express';
import * as categoriesController from './categories.controller.js';

export const categoriesRouter = Router();

categoriesRouter.get(API_ROUTES.CATALOG.CATEGORIES, categoriesController.list);
