import { NOTIFICATION_TYPES, SOCKET_EVENTS } from '../shared/index.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderNotificationEmail } from '../emails/notification-emails.js';

const { prismaMock, emitToUserMock, queueEmailMock, sendPushMock } = vi.hoisted(() => ({
  prismaMock: {
    notification: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    notificationPreference: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
    member: {
      findFirst: vi.fn(),
    },
  },
  emitToUserMock: vi.fn(),
  queueEmailMock: vi.fn().mockResolvedValue('direct'),
  sendPushMock: vi.fn().mockResolvedValue({ sentCount: 0, removedCount: 0 }),
}));

vi.mock('../lib/prisma.js', () => ({
  prisma: prismaMock,
  createTenantPrisma: vi.fn(),
  pingDatabase: vi.fn(),
}));

vi.mock('../socket/emitter.js', () => ({
  emitToChannel: vi.fn(),
  emitToWorkspace: vi.fn(),
  emitToUser: emitToUserMock,
  getSocketServer: vi.fn(),
  setSocketServer: vi.fn(),
}));

vi.mock('./email.service.js', () => ({
  sendTransactionalEmail: vi.fn(),
  queueNotificationEmail: queueEmailMock,
  notifyLeaveRequested: vi.fn(),
  notifyLeaveReviewed: vi.fn(),
  notifyReviewCycleAssigned: vi.fn(),
  notifyOnboardingAssigned: vi.fn(),
  notifyLeadAssigned: vi.fn(),
}));

vi.mock('./web-push.service.js', () => ({
  isWebPushConfigured: () => false,
  getWebPushConfig: vi.fn(),
  subscribePushNotifications: vi.fn(),
  unsubscribePushNotifications: vi.fn(),
  sendWebPushToMember: sendPushMock,
}));

import {
  dispatchMemberNotification,
  getNotificationPreferences,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  updateNotificationPreferences,
} from './notifications.service.js';

describe('notifications.service', () => {
  const workspaceId = '550e8400-e29b-41d4-a716-446655440000';
  const memberId = '550e8400-e29b-41d4-a716-446655440010';
  const userId = '550e8400-e29b-41d4-a716-446655440020';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists notifications with unread counts and marks items read', async () => {
    const now = new Date('2026-12-05T00:00:00.000Z');
    prismaMock.notification.findMany.mockResolvedValue([
      {
        id: 'notif-1',
        workspaceId,
        memberId,
        type: NOTIFICATION_TYPES.LEAVE_REVIEWED,
        title: 'Leave approved',
        body: 'Your request was approved',
        href: '/hr',
        payload: {},
        readAt: null,
        createdAt: now,
      },
    ]);
    prismaMock.notification.count.mockResolvedValueOnce(1).mockResolvedValueOnce(1);

    const listed = await listNotifications(workspaceId, memberId, { page: 1, limit: 20 });
    expect(listed.items).toHaveLength(1);
    expect(listed.unreadCount).toBe(1);
    expect(listed.items[0]?.isRead).toBe(false);

    prismaMock.notification.findFirst.mockResolvedValue({
      id: 'notif-1',
      workspaceId,
      memberId,
      type: NOTIFICATION_TYPES.LEAVE_REVIEWED,
      title: 'Leave approved',
      body: 'Your request was approved',
      href: '/hr',
      payload: {},
      readAt: null,
      createdAt: now,
    });
    prismaMock.notification.update.mockResolvedValue({
      id: 'notif-1',
      workspaceId,
      memberId,
      type: NOTIFICATION_TYPES.LEAVE_REVIEWED,
      title: 'Leave approved',
      body: 'Your request was approved',
      href: '/hr',
      payload: {},
      readAt: now,
      createdAt: now,
    });

    const singleRead = await markNotificationRead(workspaceId, memberId, 'notif-1');
    expect(singleRead.isRead).toBe(true);

    prismaMock.notification.updateMany.mockResolvedValue({ count: 3 });
    const allRead = await markAllNotificationsRead(workspaceId, memberId);
    expect(allRead.markedCount).toBe(3);
  });

  it('merges default channel preferences and persists per-event toggles', async () => {
    prismaMock.notificationPreference.findMany.mockResolvedValue([
      {
        eventType: NOTIFICATION_TYPES.CHAT_MENTION,
        inAppEnabled: true,
        emailEnabled: true,
        pushEnabled: false,
      },
    ]);

    const merged = await getNotificationPreferences(workspaceId, memberId);
    const mentionPref = merged.find((p) => p.eventType === NOTIFICATION_TYPES.CHAT_MENTION);
    expect(mentionPref?.emailEnabled).toBe(true);
    expect(mentionPref?.pushEnabled).toBe(false);

    prismaMock.notificationPreference.upsert.mockResolvedValue({});
    await updateNotificationPreferences(workspaceId, memberId, {
      preferences: [
        {
          eventType: NOTIFICATION_TYPES.CHAT_MENTION,
          inAppEnabled: true,
          emailEnabled: false,
          pushEnabled: true,
        },
      ],
    });
    expect(prismaMock.notificationPreference.upsert).toHaveBeenCalledTimes(1);
  });

  it('routes dispatched notifications according to channel preferences (in-app, email, push)', async () => {
    const now = new Date('2026-12-05T00:00:00.000Z');
    prismaMock.member.findFirst.mockResolvedValue({
      id: memberId,
      userId,
      user: { email: 'alice@example.com', firstName: 'Alice', lastName: 'Admin' },
    });
    prismaMock.notificationPreference.findUnique.mockResolvedValue({
      eventType: NOTIFICATION_TYPES.LEAD_ASSIGNED,
      inAppEnabled: true,
      emailEnabled: false,
      pushEnabled: true,
    });
    prismaMock.notification.create.mockResolvedValue({
      id: 'notif-2',
      workspaceId,
      memberId,
      type: NOTIFICATION_TYPES.LEAD_ASSIGNED,
      title: 'Lead assigned: Acme',
      body: 'Assigned to you',
      href: '/leads',
      payload: {},
      readAt: null,
      createdAt: now,
    });

    const dispatched = await dispatchMemberNotification({
      workspaceId,
      memberId,
      type: NOTIFICATION_TYPES.LEAD_ASSIGNED,
      title: 'Lead assigned: Acme',
      body: 'Assigned to you',
      href: '/leads',
    });

    expect(dispatched?.id).toBe('notif-2');
    expect(emitToUserMock).toHaveBeenCalledWith(userId, SOCKET_EVENTS.NOTIFICATION_NEW, dispatched);
    expect(sendPushMock).toHaveBeenCalledTimes(1);
    expect(queueEmailMock).not.toHaveBeenCalled();
  });

  it('renders React Email templates cleanly with HTML and plain-text output', async () => {
    const rendered = await renderNotificationEmail({
      type: NOTIFICATION_TYPES.REVIEW_ASSIGNED,
      title: 'Q4 Performance Review Ready',
      body: 'Please submit your peer feedback before Dec 15.',
      href: '/hr/reviews',
      actorName: 'HR Ops',
    });

    expect(rendered.subject).toBe('Q4 Performance Review Ready');
    expect(rendered.html).toContain('TeamForge');
    expect(rendered.html).toContain('Open Performance Review');
    expect(rendered.text).toContain('Please submit your peer feedback');
  });
});
