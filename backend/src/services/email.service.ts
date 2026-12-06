import { NOTIFICATION_TYPES, type NotificationType } from '../shared/index.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { renderNotificationEmail } from '../emails/notification-emails.js';
import { enqueueEmailNotification } from '../jobs/email-queue.js';

export interface SendEmailInput {
  to: readonly string[];
  subject: string;
  html: string;
  text: string;
}

export async function sendTransactionalEmail(input: SendEmailInput): Promise<void> {
  const recipients = Array.from(
    new Set(input.to.map((email) => email.trim().toLowerCase()).filter(Boolean)),
  );
  if (recipients.length === 0) {
    return;
  }

  if (!env.RESEND_API_KEY || env.NODE_ENV === 'test') {
    logger.info(
      { to: recipients, subject: input.subject },
      'Email notification logged (Resend API key not configured)',
    );
    return;
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: recipients,
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      logger.warn(
        { status: response.status, errorText, subject: input.subject },
        'Resend email API returned non-2xx response',
      );
    }
  } catch (error) {
    logger.warn({ err: error, subject: input.subject }, 'Failed to deliver email notification');
  }
}

export async function queueNotificationEmail(params: {
  to: readonly string[];
  type: NotificationType;
  title: string;
  body: string;
  href?: string | null;
  actorName?: string;
}): Promise<'queued' | 'direct'> {
  if (params.to.length === 0) {
    return 'direct';
  }

  const rendered = await renderNotificationEmail({
    type: params.type,
    title: params.title,
    body: params.body,
    href: params.href,
    actorName: params.actorName,
  });

  return enqueueEmailNotification(
    {
      to: params.to,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    },
    sendTransactionalEmail,
  );
}

export async function notifyLeaveRequested(params: {
  requesterName: string;
  leaveTypeName: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  approverEmails: readonly string[];
}): Promise<void> {
  await queueNotificationEmail({
    to: params.approverEmails,
    type: NOTIFICATION_TYPES.LEAVE_REQUESTED,
    title: `Leave request from ${params.requesterName} (${params.leaveTypeName})`,
    body: `${params.requesterName} requested ${params.days} day(s) of ${params.leaveTypeName} (${params.startDate} to ${params.endDate}). Reason: ${params.reason}`,
    href: '/hr/approvals',
    actorName: params.requesterName,
  });
}

export async function notifyLeaveReviewed(params: {
  requesterName: string;
  requesterEmail: string;
  leaveTypeName: string;
  startDate: string;
  endDate: string;
  days: number;
  status: 'approved' | 'rejected';
  reviewerName: string;
  comment: string | null;
}): Promise<void> {
  const verb = params.status === 'approved' ? 'approved' : 'rejected';
  const commentSuffix = params.comment ? ` Comment: ${params.comment}` : '';
  await queueNotificationEmail({
    to: [params.requesterEmail],
    type: NOTIFICATION_TYPES.LEAVE_REVIEWED,
    title: `Leave request ${verb}: ${params.leaveTypeName} (${params.startDate})`,
    body: `Hi ${params.requesterName}, your ${params.leaveTypeName} request (${params.startDate} to ${params.endDate}, ${params.days} day(s)) was ${verb} by ${params.reviewerName}.${commentSuffix}`,
    href: '/hr',
    actorName: params.reviewerName,
  });
}

export async function notifyReviewCycleAssigned(params: {
  cycleName: string;
  startDate: string;
  endDate: string;
  recipientEmails: readonly string[];
}): Promise<void> {
  await queueNotificationEmail({
    to: params.recipientEmails,
    type: NOTIFICATION_TYPES.REVIEW_ASSIGNED,
    title: `Performance review assigned: ${params.cycleName}`,
    body: `You have been assigned feedback tasks in the "${params.cycleName}" performance review cycle (${params.startDate} to ${params.endDate}).`,
    href: '/hr/reviews',
  });
}

export async function notifyOnboardingAssigned(params: {
  checklistTitle: string;
  memberName: string;
  recipientEmail: string;
  itemCount: number;
  startDate: string;
}): Promise<void> {
  await queueNotificationEmail({
    to: [params.recipientEmail],
    type: NOTIFICATION_TYPES.ONBOARDING_ASSIGNED,
    title: `Onboarding checklist assigned: ${params.checklistTitle}`,
    body: `Hi ${params.memberName}, your onboarding checklist "${params.checklistTitle}" (${params.itemCount} tasks, start date ${params.startDate}) is ready in TeamForge.`,
    href: '/hr/onboarding',
  });
}

export async function notifyLeadAssigned(params: {
  leadName: string;
  company: string | null;
  stageName: string;
  assigneeName: string;
  assigneeEmail: string;
}): Promise<void> {
  const companySuffix = params.company ? ` (${params.company})` : '';
  await queueNotificationEmail({
    to: [params.assigneeEmail],
    type: NOTIFICATION_TYPES.LEAD_ASSIGNED,
    title: `Lead assigned: ${params.leadName}${companySuffix}`,
    body: `Hi ${params.assigneeName}, you have been assigned to lead "${params.leadName}"${companySuffix} currently in stage ${params.stageName}.`,
    href: '/leads',
  });
}
