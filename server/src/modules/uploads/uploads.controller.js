// Контроллер загрузки изображений.
import * as uploadsService from "./uploads.service.js";

export async function uploadImage(req, res) {
  const url = await uploadsService.saveImage(req.body);
  res.status(201).json({ url });
}
