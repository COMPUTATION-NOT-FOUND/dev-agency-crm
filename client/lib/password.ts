import bcrypt from "bcrypt"

const ROUNDS = 10

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, ROUNDS)
}

// Accounts made before hashing was added still hold the plain password; accept those too.
export async function checkPassword(plain: string, stored: string | null | undefined): Promise<boolean> {
  if (!stored) return false
  if (stored.startsWith("$2")) return bcrypt.compare(plain, stored)
  return plain === stored
}
