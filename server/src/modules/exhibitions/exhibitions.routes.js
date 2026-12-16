import { API_ROUTES } from '@app/shared';
import { Router } from 'express';
import { authOptional } from '../../common/middleware/authOptional.js';
import { validate } from '../../common/middleware/validate.js';
import * as exhibitionsController from './exhibitions.controller.js';
import { catalogSchemas, exhibitionSchemas, mapSchemas } from './exhibitions.schema.js';

const ROUTES = API_ROUTES.CATALOG;

export const exhibitionsRouter = Router();

exhibitionsRouter.get(
  ROUTES.EXHIBITIONS,
  authOptional,
  validate(catalogSchemas),
  exhibitionsController.list,
);
// /map подключается раньше /:id, иначе слово «map» было бы принято за идентификатор.
exhibitionsRouter.get(ROUTES.EXHIBITIONS_MAP, validate(mapSchemas), exhibitionsController.map);
exhibitionsRouter.get(
  ROUTES.EXHIBITION,
  authOptional,
  validate(exhibitionSchemas),
  exhibitionsController.getById,
);
