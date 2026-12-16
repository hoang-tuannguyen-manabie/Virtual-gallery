import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateId(byteLength = 8): string {
  return randomBytes(byteLength).toString("hex");
}

export function generateRoomCode(length = 6): string {
  const bytes = randomBytes(length);
  let code = "";
  for (let i = 0; i < length; i++) {
    code += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
  }
  return code;
}

export function createSalt(): string {
  return randomBytes(16).toString("hex");
}

export function hashPin(pin: string, salt: string): string {
  return scryptSync(pin.trim(), salt, 32).toString("hex");
}

export function verifyPin(pin: string, salt: string, expectedHash: string): boolean {
  const candidate = scryptSync(pin.trim(), salt, 32);
  const expected = Buffer.from(expectedHash, "hex");
  if (candidate.length !== expected.length) {
    return false;
  }
  return timingSafeEqual(candidate, expected);
}
