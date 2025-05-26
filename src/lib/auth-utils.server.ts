
// src/lib/auth-utils.server.ts
import { cookies } from 'next/headers';
import type { User } from '@prisma/client';
import prisma from '@/lib/db'; // Import Prisma client

const USER_STORAGE_KEY = 'mediQuickCurrentUser'; // Must match AuthProvider

/**
 * Retrieves the current user from cookies on the server side.
 * Validates the user against the database.
 */
export async function getServerSessionUser(): Promise<User | null> {
  const cookieStore = cookies();
  const userCookie = cookieStore.get(USER_STORAGE_KEY);

  if (userCookie && userCookie.value) {
    try {
      const potentialUser: Partial<User> = JSON.parse(userCookie.value);
      
      // Validate essential fields and check against DB
      if (potentialUser && potentialUser.id && potentialUser.email) {
        const dbUser = await prisma.user.findUnique({ 
          where: { id: potentialUser.id } 
        });
        
        // Ensure user exists in DB and email matches (basic validation)
        if (dbUser && dbUser.email === potentialUser.email) {
          return dbUser;
        } else {
          // User in cookie doesn't match DB or doesn't exist, clear the invalid cookie
          // Note: Modifying cookies directly here is not ideal in a strict server component context
          // This action should ideally happen in middleware or an API route after redirecting.
          // For now, we'll just return null. The client-side AuthProvider will eventually clear its side.
          console.warn(`User ID ${potentialUser.id} from cookie not found or email mismatch in DB.`);
          return null;
        }
      }
      return null;
    } catch (error) {
      console.error("Error parsing or validating user cookie:", error);
      // Consider clearing the cookie here too if possible, similar to above.
      return null;
    }
  }
  return null;
}
