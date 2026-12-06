import { type Prisma } from '@prisma/client';
import {
  NOTIFICATION_EVENT_CATALOG,
  SOCKET_EVENTS,
  type CreateNotificationInput,
  type ListNotificationsQuery,
  type NotificationDto,
  type NotificationPreferenceDto,
  type NotificationType,
  type NotificationsListResultDto,
  type UpdateNotificationPreferencesInput,
} from '../shared/index.js';
import { logger } from '../config/logger.js';
import { prisma } from '../lib/prisma.js';
import { emitToUser } from '../socket/emitter.js';
import { NotFoundError } from '../utils/errors.js';
import { formatDbUserName } from './channel.service.js';
import { queueNotificationEmail } from './email.service.js';
import { sendWebPushToMember } from './web-push.service.js';

function toNotificationDto(row: {
  id: string;
  workspaceId: string;
  memberId: string;
  type: string;
  title: string;
  body: string;
  href: string | null;
  payload: Prisma.JsonValue;
  readAt: Date | null;
  createdAt: Date;
}): NotificationDto {
  const payloadObj =
    typeof row.payload === 'object' && row.payload !== null && !Array.isArray(row.payload)
      ? (row.payload as Record<string, unknown>)
      : {};

  return {
    id: row.id,
    workspaceId: row.workspaceId,
    memberId: row.memberId,
    type: row.type as NotificationType,
    title: row.title,
    body: row.body,
    href: row.href,
    payload: payloadObj,
    isRead: row.readAt !== null,
    readAt: row.readAt ? row.readAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listNotifications(
  workspaceId: string,
  memberId: string,
  query: ListNotificationsQuery,
): Promise<NotificationsListResultDto> {
  const skip = (query.page - 1) * query.limit;
  const where: Prisma.NotificationWhereInput = {
    workspaceId,
    memberId,
    ...(query.unreadOnly ? { readAt: null } : {}),
  };

  const [rows, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }],
      skip,
      take: query.limit,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({
      where: {
        workspaceId,
        memberId,
        readAt: null,
      },
    }),
  ]);

  return {
    items: rows.map(toNotificationDto),
    unreadCount,
    meta: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function markNotificationRead(
  workspaceId: string,
  memberId: string,
  notificationId: string,
): Promise<NotificationDto> {
  const existing = await prisma.notification.findFirst({
    where: { id: notificationId, workspaceId, memberId },
  });
  if (!existing) {
    throw new NotFoundError('Notification not found');
  }

  if (existing.readAt) {
    return toNotificationDto(existing);
  }

  const updated = await prisma.notification.update({
    where: { id: existing.id },
    data: { readAt: new Date() },
  });

  return toNotificationDto(updated);
}

export async function markAllNotificationsRead(
  workspaceId: string,
  memberId: string,
): Promise<{ markedCount: number }> {
  const result = await prisma.notification.updateMany({
    where: {
      workspaceId,
      memberId,
      readAt: null,
    },
    data: {
      readAt: new Date(),
    },
  });

  return { markedCount: result.count };
}

export async function getNotificationPreferences(
  workspaceId: string,
  memberId: string,
): Promise<NotificationPreferenceDto[]> {
  const savedRows = await prisma.notificationPreference.findMany({
    where: { workspaceId, memberId },
  });
  const savedByType = new Map(savedRows.map((row) => [row.eventType, row]));

  return NOTIFICATION_EVENT_CATALOG.map((meta) => {
    const saved = savedByType.get(meta.type);
    return {
      eventType: meta.type,
      label: meta.label,
      description: meta.description,
      inAppEnabled: saved ? saved.inAppEnabled : meta.defaultInApp,
      emailEnabled: saved ? saved.emailEnabled : meta.defaultEmail,
      pushEnabled: saved ? saved.pushEnabled : meta.defaultPush,
    };
  });
}

export async function updateNotificationPreferences(
  workspaceId: string,
  memberId: string,
  input: UpdateNotificationPreferencesInput,
): Promise<NotificationPreferenceDto[]> {
  await Promise.all(
    input.preferences.map((pref) =>
      prisma.notificationPreference.upsert({
        where: {
          workspaceId_memberId_eventType: {
            workspaceId,
            memberId,
            eventType: pref.eventType,
          },
        },
        create: {
          workspaceId,
          memberId,
          eventType: pref.eventType,
          inAppEnabled: pref.inAppEnabled,
          emailEnabled: pref.emailEnabled,
          pushEnabled: pref.pushEnabled,
        },
        update: {
          inAppEnabled: pref.inAppEnabled,
          emailEnabled: pref.emailEnabled,
          pushEnabled: pref.pushEnabled,
        },
      }),
    ),
  );

  return getNotificationPreferences(workspaceId, memberId);
}

export interface DispatchNotificationParams {
  workspaceId: string;
  memberId: string;
  type: NotificationType;
  title: string;
  body: string;
  href?: string | null;
  actorName?: string;
  payload?: Prisma.InputJsonObject;
  skipEmail?: boolean;
}

export async function dispatchMemberNotification(
  params: DispatchNotificationParams,
): Promise<NotificationDto | null> {
  const member = await prisma.member.findFirst({
    where: { id: params.memberId, workspaceId: params.workspaceId, deletedAt: null },
    select: {
      id: true,
      userId: true,
      user: { select: { email: true, firstName: true, lastName: true } },
    },
  });
  if (!member) {
    return null;
  }

  const savedPref = await prisma.notificationPreference.findUnique({
    where: {
      workspaceId_memberId_eventType: {
        workspaceId: params.workspaceId,
        memberId: params.memberId,
        eventType: params.type,
      },
    },
  });

  const meta = NOTIFICATION_EVENT_CATALOG.find((item) => item.type === params.type);
  const inAppEnabled = savedPref ? savedPref.inAppEnabled : (meta?.defaultInApp ?? true);
  const emailEnabled = savedPref ? savedPref.emailEnabled : (meta?.defaultEmail ?? false);
  const pushEnabled = savedPref ? savedPref.pushEnabled : (meta?.defaultPush ?? false);

  let createdDto: NotificationDto | null = null;

  if (inAppEnabled) {
    const created = await prisma.notification.create({
      data: {
        workspaceId: params.workspaceId,
        memberId: params.memberId,
        type: params.type,
        title: params.title,
        body: params.body,
        href: params.href ?? null,
        payload: params.payload ?? {},
      },
    });
    createdDto = toNotificationDto(created);
    emitToUser(member.userId, SOCKET_EVENTS.NOTIFICATION_NEW, createdDto);
  }

  if (pushEnabled) {
    await sendWebPushToMember(params.workspaceId, params.memberId, {
      notificationId: createdDto?.id,
      type: params.type,
      title: params.title,
      body: params.body,
      href: params.href ?? null,
    });
  }

  if (emailEnabled && !params.skipEmail && member.user.email) {
    await queueNotificationEmail({
      to: [member.user.email],
      type: params.type,
      title: params.title,
      body: params.body,
      href: params.href ?? null,
      actorName: params.actorName,
    });
  }

  return createdDto;
}

export async function dispatchMemberNotificationsSafe(
  workspaceId: string,
  memberIds: readonly string[],
  input: Omit<DispatchNotificationParams, 'workspaceId' | 'memberId'>,
): Promise<void> {
  const uniqueIds = Array.from(new Set(memberIds.filter(Boolean)));
  for (const recipientId of uniqueIds) {
    try {
      await dispatchMemberNotification({
        workspaceId,
        memberId: recipientId,
        ...input,
      });
    } catch (error) {
      logger.warn(
        { err: error, workspaceId, recipientId, type: input.type },
        'Non-fatal notification dispatch failure',
      );
    }
  }
}

export async function createManualNotification(
  workspaceId: string,
  actorMemberId: string,
  input: CreateNotificationInput,
): Promise<NotificationDto> {
  const targetMemberId = input.memberId ?? actorMemberId;
  const target = await prisma.member.findFirst({
    where: { id: targetMemberId, workspaceId, deletedAt: null },
    select: {
      id: true,
      user: { select: { firstName: true, lastName: true, email: true } },
    },
  });
  if (!target) {
    throw new NotFoundError('Recipient member not found');
  }

  const created = await dispatchMemberNotification({
    workspaceId,
    memberId: target.id,
    type: input.type,
    title: input.title,
    body: input.body,
    href: input.href ?? null,
    actorName: formatDbUserName(target.user),
  });

  if (created) {
    return created;
  }

  const persisted = await prisma.notification.create({
    data: {
      workspaceId,
      memberId: target.id,
      type: input.type,
      title: input.title,
      body: input.body,
      href: input.href ?? null,
    },
  });
  return toNotificationDto(persisted);
}
