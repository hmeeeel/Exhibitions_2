import { randomUUID } from 'node:crypto';
import { REQUEST_ID_PATTERN } from '@app/shared';

const REQUEST_ID_HEADER = 'X-Request-Id';

export const requestId = (req, res, next) => {
  const fromHeader = req.get(REQUEST_ID_HEADER);
  req.id = fromHeader && REQUEST_ID_PATTERN.test(fromHeader) ? fromHeader : randomUUID();
  res.setHeader(REQUEST_ID_HEADER, req.id);
  next();
};
