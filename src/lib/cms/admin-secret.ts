// Admin password hash, stored in the private R2 DATA bucket so it can be changed
// at runtime from the admin. Falls back to the ADMIN_PASSWORD_HASH secret (the
// initial password).
import bcrypt from 'bcryptjs'
import { AUTH_KEY, readDataJson, writeDataJson } from './storage'

export async function getPasswordHash(): Promise<string | null> {
  try {
    const parsed = await readDataJson<{ passwordHash?: string }>(AUTH_KEY)
    if (parsed?.passwordHash) return parsed.passwordHash
  } catch {
    // fall through to the secret
  }
  return process.env.ADMIN_PASSWORD_HASH || null
}

export async function setPasswordHash(plainPassword: string): Promise<void> {
  const hash = await bcrypt.hash(plainPassword, 10)
  await writeDataJson(AUTH_KEY, { passwordHash: hash })
}
