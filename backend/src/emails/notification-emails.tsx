import { render } from '@react-email/render';
import { Text } from '@react-email/components';
import { NOTIFICATION_TYPES, type NotificationType } from '../shared/index.js';
import { env } from '../config/env.js';
import { BaseEmailLayout } from './base-layout.js';

export interface RenderNotificationEmailInput {
  type: NotificationType;
  title: string;
  body: string;
  href?: string | null;
  actorName?: string;
}

export interface RenderedEmailOutput {
  subject: string;
  html: string;
  text: string;
}

const TYPE_ACTION_LABELS: Record<NotificationType, string> = {
  [NOTIFICATION_TYPES.CHAT_MENTION]: 'Reply in Chat',
  [NOTIFICATION_TYPES.LEAVE_REQUESTED]: 'Review Leave Request',
  [NOTIFICATION_TYPES.LEAVE_REVIEWED]: 'View Leave Portal',
  [NOTIFICATION_TYPES.REVIEW_ASSIGNED]: 'Open Performance Review',
  [NOTIFICATION_TYPES.ONBOARDING_ASSIGNED]: 'Open Onboarding Checklist',
  [NOTIFICATION_TYPES.LEAD_ASSIGNED]: 'Open Lead Pipeline',
  [NOTIFICATION_TYPES.KB_PUBLISHED]: 'Read Knowledge Base Page',
  [NOTIFICATION_TYPES.SYSTEM]: 'Open TeamForge',
};

function resolveActionUrl(href?: string | null): string {
  const base = env.FRONTEND_URL.replace(/\/+$/, '');
  if (!href) {
    return `${base}/dashboard`;
  }
  if (href.startsWith('http://') || href.startsWith('https://')) {
    return href;
  }
  return `${base}${href.startsWith('/') ? href : `/${href}`}`;
}

export async function renderNotificationEmail(
  input: RenderNotificationEmailInput,
): Promise<RenderedEmailOutput> {
  const actionLabel = TYPE_ACTION_LABELS[input.type];
  const actionUrl = resolveActionUrl(input.href);

  const element = (
    <BaseEmailLayout
      previewText={input.title}
      heading={input.title}
      actionLabel={actionLabel}
      actionUrl={actionUrl}
    >
      {input.actorName ? <Text style={actorTextStyle}>Triggered by {input.actorName}</Text> : null}
      <Text style={paragraphStyle}>{input.body}</Text>
    </BaseEmailLayout>
  );

  const [html, text] = await Promise.all([render(element), render(element, { plainText: true })]);

  return {
    subject: input.title,
    html,
    text,
  };
}

const actorTextStyle = {
  color: '#4f46e5',
  fontSize: '12px',
  fontWeight: '600',
  margin: '0 0 8px',
  textTransform: 'uppercase' as const,
};

const paragraphStyle = {
  color: '#374151',
  fontSize: '14px',
  lineHeight: '22px',
  margin: '0',
};
