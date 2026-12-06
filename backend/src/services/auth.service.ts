import { Webhook } from 'svix';
import { z } from 'zod';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { BadRequestError } from '../utils/errors.js';
import { acceptPendingWorkspaceInvites } from './member.service.js';

const clerkWebhookEventSchema = z.object({
  type: z.string(),
  data: z.object({
    id: z.string(),
    email_addresses: z
      .array(
        z.object({
          id: z.string(),
          email_address: z.string().email(),
        }),
      )
      .optional(),
    primary_email_address_id: z.string().nullable().optional(),
    first_name: z.string().nullable().optional(),
    last_name: z.string().nullable().optional(),
    image_url: z.string().nullable().optional(),
  }),
});

export interface ClerkWebhookHeaders {
  svixId?: string;
  svixTimestamp?: string;
  svixSignature?: string;
}

function resolvePrimaryEmail(data: z.infer<typeof clerkWebhookEventSchema>['data']): string | null {
  const addresses = data.email_addresses ?? [];
  if (data.primary_email_address_id) {
    const primary = addresses.find((entry) => entry.id === data.primary_email_address_id);
    if (primary) {
      return primary.email_address;
    }
  }
  return addresses[0]?.email_address ?? null;
}

export async function processClerkWebhook(
  rawBody: Buffer | undefined,
  headers: ClerkWebhookHeaders,
): Promise<{ handled: boolean; eventType: string }> {
  if (!env.CLERK_WEBHOOK_SECRET) {
    throw new BadRequestError('Webhook secret is not configured');
  }
  if (!rawBody) {
    throw new BadRequestError('Missing raw webhook payload');
  }
  if (!headers.svixId || !headers.svixTimestamp || !headers.svixSignature) {
    throw new BadRequestError('Missing Svix verification headers');
  }

  const webhook = new Webhook(env.CLERK_WEBHOOK_SECRET);
  let verifiedPayload: unknown;
  try {
    verifiedPayload = webhook.verify(rawBody.toString('utf8'), {
      'svix-id': headers.svixId,
      'svix-timestamp': headers.svixTimestamp,
      'svix-signature': headers.svixSignature,
    });
  } catch {
    throw new BadRequestError('Invalid Clerk webhook signature');
  }

  const event = clerkWebhookEventSchema.parse(verifiedPayload);
  const { type, data } = event;

  if (type === 'user.created' || type === 'user.updated') {
    const email = resolvePrimaryEmail(data);
    if (!email) {
      throw new BadRequestError('Clerk user payload does not contain an email address');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await prisma.user.upsert({
      where: { clerkId: data.id },
      update: {
        email: normalizedEmail,
        firstName: data.first_name ?? null,
        lastName: data.last_name ?? null,
        avatarUrl: data.image_url ?? null,
      },
      create: {
        clerkId: data.id,
        email: normalizedEmail,
        firstName: data.first_name ?? null,
        lastName: data.last_name ?? null,
        avatarUrl: data.image_url ?? null,
      },
    });
    await acceptPendingWorkspaceInvites(user.id, user.email);
    return { handled: true, eventType: type };
  }

  return { handled: false, eventType: type };
}
