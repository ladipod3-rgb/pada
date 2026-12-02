import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

const KEY_LENGTH = 32;
const OPTIONS: ScryptOptions = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function derive(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password.normalize("NFKC"), salt, KEY_LENGTH, OPTIONS, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

/**
 * Pass undefined when the account does not exist: the work is still done, so response
 * time does not reveal which emails are registered.
 */
export async function verifyPassword(password: string, stored: string | undefined) {
  const [saltHex, keyHex] = (stored ?? "").split(":");
  const salt = Buffer.from(saltHex ?? "", "hex");
  const expected = Buffer.from(keyHex ?? "", "hex");
  const actual = await derive(password, salt.length ? salt : Buffer.alloc(16));
  return expected.length === KEY_LENGTH && timingSafeEqual(actual, expected);
}
