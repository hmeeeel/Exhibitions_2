import { BCRYPT_COST } from '@app/shared';
import bcrypt from 'bcryptjs';

export function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_COST);
}

export function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}

let dummyHashPromise;

export async function imitatePasswordCheck(password) {
  dummyHashPromise ??= hashPassword('timing-protection');
  await verifyPassword(password, await dummyHashPromise);
}
