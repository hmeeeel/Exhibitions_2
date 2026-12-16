// Загрузка и раздача изображений (обложки выставок).
// Загружать может вошедший пользователь с подтверждённым адресом (как и подавать заявку);
// смотреть — кто угодно: обложки опубликованных выставок видят и гости.
import { API_ROUTES, IMAGE_UPLOAD } from "@app/shared";
import express, { Router } from "express";
import { authRequired } from "../../common/middleware/authRequired.js";
import { uploadLimiter } from "../../common/middleware/rateLimit.js";
import { requireVerified } from "../../common/middleware/requireVerified.js";
import * as uploadsController from "./uploads.controller.js";
import { uploadDir } from "./uploads.service.js";

export const uploadsRouter = Router();

// Сохранённый файл не меняется (имя случайное), поэтому браузер может хранить его долго.
const FILE_CACHE_MAX_AGE = "30d";

uploadsRouter.post(
  API_ROUTES.UPLOADS.IMAGES,
  authRequired,
  requireVerified,
  uploadLimiter,
  // Тело — сам файл. Общий express.json его не трогает (другой Content-Type), а здесь он
  // читается целиком в Buffer; больше maxBytes — ошибка 413 (её переводит errorHandler).
  express.raw({
    type: Object.keys(IMAGE_UPLOAD.types),
    limit: IMAGE_UPLOAD.maxBytes,
  }),
  uploadsController.uploadImage,
);

uploadsRouter.use(
  API_ROUTES.UPLOADS.FILES,
  express.static(uploadDir, {
    index: false,
    immutable: true,
    maxAge: FILE_CACHE_MAX_AGE,
    // Браузер не должен «угадывать» тип файла и выполнять его как страницу или скрипт.
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Security-Policy", "default-src 'none'");
    },
  }),
);
