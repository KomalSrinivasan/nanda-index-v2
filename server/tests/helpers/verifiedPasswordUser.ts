import { getSql } from '../../src/db/client.js';
import { createUserWithPassword, type User } from '../../src/db/queries/users.js';

/** A password account that has opened its verification link, so it can sign in (#143). */
export async function createVerifiedPasswordUser(email: string, passwordHash: string, displayName: string | null): Promise<User> {
  const user = await createUserWithPassword(email, passwordHash, displayName);
  await getSql()`UPDATE users SET email_verified = TRUE WHERE id = ${user.id}`;
  return { ...user, emailVerified: true };
}
