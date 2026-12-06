import { WebPushError, sendNotification, setVapidDetails } from 'web-push';
import type {
  NotificationType,
  RegisterPushSubscriptionInput,
  WebPushConfigDto,
} from '../shared/index.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { prisma } from '../lib/prisma.js';

let vapidInitialized = false;

export function isWebPushConfigured(): boolean {
  return Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);
}

function ensureVapidConfigured(): boolean {
  if (!isWebPushConfigured() || !env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
    return false;
  }
  if (!vapidInitialized) {
    setVapidDetails(env.VAPID_SUBJECT, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
    vapidInitialized = true;
  }
  return true;
}

export async function getWebPushConfig(
  workspaceId: string,
  memberId: string,
): Promise<WebPushConfigDto> {
  const subscriptionCount = await prisma.pushSubscription.count({
    where: { workspaceId, memberId },
  });

  return {
    configured: isWebPushConfigured(),
    publicKey: env.VAPID_PUBLIC_KEY ?? null,
    subscriptionCount,
  };
}

export async function subscribePushNotifications(
  workspaceId: string,
  memberId: string,
  input: RegisterPushSubscriptionInput,
): Promise<WebPushConfigDto> {
  const existing = await prisma.pushSubscription.findFirst({
    where: {
      workspaceId,
      memberId,
      endpoint: input.endpoint,
    },
    select: { id: true },
  });

  if (existing) {
    await prisma.pushSubscription.update({
      where: { id: existing.id },
      data: {
        p256dh: input.keys.p256dh,
        auth: input.keys.auth,
        userAgent: input.userAgent ?? null,
      },
    });
  } else {
    await prisma.pushSubscription.create({
      data: {
        workspaceId,
        memberId,
        endpoint: input.endpoint,
        p256dh: input.keys.p256dh,
        auth: input.keys.auth,
        userAgent: input.userAgent ?? null,
      },
    });
  }

  return getWebPushConfig(workspaceId, memberId);
}

export async function unsubscribePushNotifications(
  workspaceId: string,
  memberId: string,
  endpoint: string,
): Promise<WebPushConfigDto> {
  await prisma.pushSubscription.deleteMany({
    where: {
      workspaceId,
      memberId,
      endpoint,
    },
  });

  return getWebPushConfig(workspaceId, memberId);
}

export async function sendWebPushToMember(
  workspaceId: string,
  memberId: string,
  payload: {
    notificationId?: string;
    type: NotificationType;
    title: string;
    body: string;
    href?: string | null;
  },
): Promise<{ sentCount: number; removedCount: number }> {
  const subscriptions = await prisma.pushSubscription.findMany({
    where: { workspaceId, memberId },
    select: { id: true, endpoint: true, p256dh: true, auth: true },
  });

  if (subscriptions.length === 0) {
    return { sentCount: 0, removedCount: 0 };
  }

  if (!ensureVapidConfigured() || env.NODE_ENV === 'test') {
    logger.info(
      { workspaceId, memberId, count: subscriptions.length, title: payload.title },
      'Web Push skipped (VAPID keys unconfigured or test mode)',
    );
    return { sentCount: 0, removedCount: 0 };
  }

  const serializedPayload = JSON.stringify({
    id: payload.notificationId ?? null,
    type: payload.type,
    title: payload.title,
    body: payload.body,
    url: payload.href ?? '/dashboard',
  });

  let sentCount = 0;
  let removedCount = 0;

  for (const sub of subscriptions) {
    try {
      await sendNotification(
        {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth,
          },
        },
        serializedPayload,
      );
      sentCount += 1;
    } catch (error) {
      if (error instanceof WebPushError && (error.statusCode === 404 || error.statusCode === 410)) {
        await prisma.pushSubscription.delete({ where: { id: sub.id } });
        removedCount += 1;
      } else {
        logger.warn({ err: error, subscriptionId: sub.id }, 'Failed to send Web Push notification');
      }
    }
  }

  return { sentCount, removedCount };
}
