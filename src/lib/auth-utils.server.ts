
// src/lib/auth-utils.server.ts
import { cookies } from 'next/headers';
import type { User } from '@prisma/client'; // Assuming User type from Prisma

const USER_STORAGE_KEY = 'mediQuickCurrentUser'; // Must match AuthProvider

/**
 * Retrieves the current user from cookies on the server side.
 * This is a simplified way to access "session" data without a full auth library.
 * Relies on AuthProvider setting user data in localStorage, which is then
 * assumed to be mirrored or made accessible via cookies if needed server-side.
 *
 * IMPORTANT: For this to work robustly server-side, you'd typically have middleware
 * that reads from localStorage (on client navigation) or a login mechanism that
 * sets an HTTP-only cookie that the server can read.
 *
 * This basic version just checks a cookie that might be set by client-side JS,
 * or you might adapt it if you implement a cookie-based session.
 * For now, it simulates getting user from a "session" cookie.
 */
export async function getServerSessionUser(): Promise<User | null> {
  const cookieStore = cookies();
  const userCookie = cookieStore.get(USER_STORAGE_KEY);

  if (userCookie && userCookie.value) {
    try {
      const user: User = JSON.parse(userCookie.value);
      // You might want to re-validate this user against the DB here for security
      // For example: const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
      // if (!dbUser) return null;
      return user;
    } catch (error) {
      console.error("Error parsing user cookie:", error);
      return null;
    }
  }
  // Fallback or if you directly want to use localStorage from AuthProvider (only works client-side for that provider)
  // This function, being server-side, cannot access client's localStorage directly.
  // If AuthProvider solely uses localStorage, this server function will only find user if a cookie is also set.
  return null;
}
