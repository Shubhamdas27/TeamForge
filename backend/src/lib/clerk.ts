import { createClerkClient, verifyToken } from '@clerk/backend';
import { env } from '../config/env.js';

export interface VerifiedClerkClaims {
  clerkId: string;
  email?: string;
}

export interface TokenVerifier {
  verify(token: string): Promise<VerifiedClerkClaims>;
}

const clerkClient = env.CLERK_SECRET_KEY
  ? createClerkClient({
      secretKey: env.CLERK_SECRET_KEY,
      publishableKey: env.CLERK_PUBLISHABLE_KEY,
    })
  : null;

export const clerkTokenVerifier: TokenVerifier = {
  async verify(token: string): Promise<VerifiedClerkClaims> {
    if (!env.CLERK_SECRET_KEY) {
      throw new Error('CLERK_SECRET_KEY is not configured');
    }

    const payload = await verifyToken(token, {
      secretKey: env.CLERK_SECRET_KEY,
    });

    const clerkId = payload.sub;
    let email = typeof payload['email'] === 'string' ? payload['email'] : undefined;

    if (!email && clerkClient) {
      const user = await clerkClient.users.getUser(clerkId);
      email = user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId)?.emailAddress;
      if (!email) {
        email = user.emailAddresses[0]?.emailAddress;
      }
    }

    return { clerkId, email };
  },
};
