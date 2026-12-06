import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  LEAVE_REQUEST_STATUSES,
  type GoogleCalendarStatusDto,
  type GoogleCalendarSyncResultDto,
  type SyncGoogleCalendarInput,
  type UpdateGoogleCalendarSettingsInput,
} from '../shared/index.js';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { BadRequestError } from '../utils/errors.js';

interface OAuthStatePayload {
  workspaceId: string;
  memberId: string;
  ts: number;
}

interface GoogleTokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface GoogleUserInfoResponse {
  email?: string;
}

export function isGoogleCalendarOAuthConfigured(): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

function getOAuthStateSecret(): string {
  return env.GOOGLE_CLIENT_SECRET ?? env.CLERK_SECRET_KEY ?? 'teamforge-dev-calendar-secret';
}

export function signCalendarOAuthState(payload: OAuthStatePayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = createHmac('sha256', getOAuthStateSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyCalendarOAuthState(token: string): OAuthStatePayload {
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) {
    throw new BadRequestError('Invalid Google OAuth state token');
  }
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expected = createHmac('sha256', getOAuthStateSecret()).update(encoded).digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    throw new BadRequestError('Invalid Google OAuth state signature');
  }

  const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as unknown;
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    typeof (parsed as OAuthStatePayload).workspaceId !== 'string' ||
    typeof (parsed as OAuthStatePayload).memberId !== 'string' ||
    typeof (parsed as OAuthStatePayload).ts !== 'number'
  ) {
    throw new BadRequestError('Malformed Google OAuth state payload');
  }

  const statePayload = parsed as OAuthStatePayload;
  if (Date.now() - statePayload.ts > 15 * 60 * 1000) {
    throw new BadRequestError('Google OAuth session expired');
  }
  return statePayload;
}

export async function getGoogleCalendarStatus(
  workspaceId: string,
  memberId: string,
): Promise<GoogleCalendarStatusDto> {
  const conn = await prisma.googleCalendarConnection.findUnique({
    where: {
      workspaceId_memberId: {
        workspaceId,
        memberId,
      },
    },
  });

  return {
    oauthConfigured: isGoogleCalendarOAuthConfigured(),
    connected: Boolean(conn),
    googleEmail: conn?.googleEmail ?? null,
    calendarId: conn?.calendarId ?? 'primary',
    syncLeaves: conn ? conn.syncLeaves : true,
    syncHolidays: conn ? conn.syncHolidays : true,
    lastSyncedAt: conn?.lastSyncedAt ? conn.lastSyncedAt.toISOString() : null,
    lastSyncError: conn?.lastSyncError ?? null,
    lastSyncedCount: conn?.lastSyncedCount ?? 0,
    tokenExpiresAt: conn?.tokenExpiresAt ? conn.tokenExpiresAt.toISOString() : null,
  };
}

export function buildGoogleCalendarConnectUrl(workspaceId: string, memberId: string): string {
  if (!isGoogleCalendarOAuthConfigured() || !env.GOOGLE_CLIENT_ID) {
    throw new BadRequestError(
      'Google Calendar OAuth2 credentials (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET) are not configured',
    );
  }

  const state = signCalendarOAuthState({
    workspaceId,
    memberId,
    ts: Date.now(),
  });

  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: env.GOOGLE_REDIRECT_URI,
    response_type: 'code',
    access_type: 'offline',
    prompt: 'consent',
    scope:
      'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/userinfo.email',
    state,
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function handleGoogleCalendarOAuthCallback(
  code: string,
  state: string,
): Promise<string> {
  if (!isGoogleCalendarOAuthConfigured() || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    throw new BadRequestError('Google Calendar OAuth2 is not configured on this server');
  }

  const { workspaceId, memberId } = verifyCalendarOAuthState(state);

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: env.GOOGLE_REDIRECT_URI,
      grant_type: 'authorization_code',
    }),
  });

  const tokenData = (await tokenRes.json()) as GoogleTokenResponse;
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new BadRequestError(
      tokenData.error_description ?? tokenData.error ?? 'Failed to exchange Google OAuth code',
    );
  }

  let googleEmail: string | null = null;
  const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  if (userInfoRes.ok) {
    const info = (await userInfoRes.json()) as GoogleUserInfoResponse;
    googleEmail = info.email ?? null;
  }

  const expiresInSeconds = tokenData.expires_in ?? 3600;
  const tokenExpiresAt = new Date(Date.now() + expiresInSeconds * 1000);

  await prisma.googleCalendarConnection.upsert({
    where: {
      workspaceId_memberId: {
        workspaceId,
        memberId,
      },
    },
    create: {
      workspaceId,
      memberId,
      googleEmail,
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token ?? null,
      tokenExpiresAt,
    },
    update: {
      googleEmail,
      accessToken: tokenData.access_token,
      ...(tokenData.refresh_token ? { refreshToken: tokenData.refresh_token } : {}),
      tokenExpiresAt,
      lastSyncError: null,
    },
  });

  const baseFrontend = env.FRONTEND_URL.replace(/\/+$/, '');
  return `${baseFrontend}/settings/notifications?gcal=connected`;
}

export async function updateGoogleCalendarSettings(
  workspaceId: string,
  memberId: string,
  input: UpdateGoogleCalendarSettingsInput,
): Promise<GoogleCalendarStatusDto> {
  const existing = await prisma.googleCalendarConnection.findUnique({
    where: {
      workspaceId_memberId: {
        workspaceId,
        memberId,
      },
    },
  });

  if (!existing) {
    throw new BadRequestError('Connect a Google Calendar account first before saving settings');
  }

  await prisma.googleCalendarConnection.update({
    where: { id: existing.id },
    data: {
      ...(input.calendarId !== undefined ? { calendarId: input.calendarId } : {}),
      ...(input.syncLeaves !== undefined ? { syncLeaves: input.syncLeaves } : {}),
      ...(input.syncHolidays !== undefined ? { syncHolidays: input.syncHolidays } : {}),
    },
  });

  return getGoogleCalendarStatus(workspaceId, memberId);
}

export async function disconnectGoogleCalendar(
  workspaceId: string,
  memberId: string,
): Promise<GoogleCalendarStatusDto> {
  await prisma.googleCalendarConnection.deleteMany({
    where: { workspaceId, memberId },
  });

  return getGoogleCalendarStatus(workspaceId, memberId);
}

function addDaysIso(isoDate: string, days: number): string {
  const ms = Date.parse(`${isoDate}T00:00:00.000Z`) + days * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

function sanitizeGoogleEventId(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
}

interface CalendarSyncEvent {
  uid: string;
  googleEventId: string;
  summary: string;
  description: string;
  startDate: string;
  endExclusiveDate: string;
}

export function buildCalendarIcsFeed(events: readonly CalendarSyncEvent[]): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TeamForge//Leave & Holiday Calendar//EN',
    'CALSCALE:GREGORIAN',
  ];

  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  for (const event of events) {
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${event.uid}@teamforge.app`);
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART;VALUE=DATE:${event.startDate.replace(/-/g, '')}`);
    lines.push(`DTEND;VALUE=DATE:${event.endExclusiveDate.replace(/-/g, '')}`);
    lines.push(`SUMMARY:${event.summary.replace(/[\r\n]/g, ' ')}`);
    lines.push(`DESCRIPTION:${event.description.replace(/[\r\n]/g, ' ')}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

async function refreshAccessTokenIfNeeded(conn: {
  id: string;
  accessToken: string;
  refreshToken: string | null;
  tokenExpiresAt: Date;
}): Promise<string> {
  if (conn.tokenExpiresAt.getTime() > Date.now() + 60_000) {
    return conn.accessToken;
  }
  if (!conn.refreshToken || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return conn.accessToken;
  }

  const refreshRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      refresh_token: conn.refreshToken,
      grant_type: 'refresh_token',
    }),
  });

  const data = (await refreshRes.json()) as GoogleTokenResponse;
  if (!refreshRes.ok || !data.access_token) {
    return conn.accessToken;
  }

  await prisma.googleCalendarConnection.update({
    where: { id: conn.id },
    data: {
      accessToken: data.access_token,
      tokenExpiresAt: new Date(Date.now() + (data.expires_in ?? 3600) * 1000),
    },
  });

  return data.access_token;
}

async function upsertGoogleCalendarEvent(
  accessToken: string,
  calendarId: string,
  event: CalendarSyncEvent,
): Promise<void> {
  const encodedCal = encodeURIComponent(calendarId);
  const body = JSON.stringify({
    id: event.googleEventId,
    summary: event.summary,
    description: event.description,
    start: { date: event.startDate },
    end: { date: event.endExclusiveDate },
  });

  const patchRes = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodedCal}/events/${event.googleEventId}`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body,
    },
  );

  if (patchRes.ok) {
    return;
  }

  if (patchRes.status === 404) {
    const insertRes = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodedCal}/events`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body,
      },
    );
    if (insertRes.ok) {
      return;
    }
  }

  const errorText = await patchRes.text().catch(() => '');
  throw new BadRequestError(
    `Google Calendar API error (${patchRes.status}): ${errorText.slice(0, 180)}`,
  );
}

export async function syncGoogleCalendar(
  workspaceId: string,
  memberId: string,
  input: SyncGoogleCalendarInput = {},
): Promise<GoogleCalendarSyncResultDto> {
  const conn = await prisma.googleCalendarConnection.findUnique({
    where: {
      workspaceId_memberId: {
        workspaceId,
        memberId,
      },
    },
  });

  const includeLeaves = input.syncLeaves ?? (conn ? conn.syncLeaves : true);
  const includeHolidays = input.syncHolidays ?? (conn ? conn.syncHolidays : true);
  const calendarId = input.calendarId ?? conn?.calendarId ?? 'primary';

  const [approvedLeaves, holidays] = await Promise.all([
    includeLeaves
      ? prisma.leaveRequest.findMany({
          where: {
            workspaceId,
            memberId,
            deletedAt: null,
            status: LEAVE_REQUEST_STATUSES.APPROVED,
          },
          include: {
            leaveType: { select: { name: true } },
          },
          orderBy: { startDate: 'asc' },
          take: 100,
        })
      : Promise.resolve([]),
    includeHolidays
      ? prisma.holiday.findMany({
          where: {
            workspaceId,
            deletedAt: null,
          },
          orderBy: { date: 'asc' },
          take: 100,
        })
      : Promise.resolve([]),
  ]);

  const events: CalendarSyncEvent[] = [
    ...approvedLeaves.map((lv) => ({
      uid: `leave-${lv.id}`,
      googleEventId: sanitizeGoogleEventId(`tfleave${lv.id}`),
      summary: `Out of Office: ${lv.leaveType.name}`,
      description: lv.reason,
      startDate: lv.startDate,
      endExclusiveDate: addDaysIso(lv.endDate, 1),
    })),
    ...holidays.map((hol) => ({
      uid: `holiday-${hol.id}`,
      googleEventId: sanitizeGoogleEventId(`tfhol${hol.id}`),
      summary: `Holiday: ${hol.name}`,
      description:
        hol.description ??
        (hol.isRegional && hol.region ? `Region: ${hol.region}` : 'Workspace Holiday'),
      startDate: hol.date,
      endExclusiveDate: addDaysIso(hol.date, 1),
    })),
  ];

  const syncedAt = new Date();

  if (conn && isGoogleCalendarOAuthConfigured()) {
    try {
      const accessToken = await refreshAccessTokenIfNeeded(conn);
      for (const evt of events) {
        await upsertGoogleCalendarEvent(accessToken, calendarId, evt);
      }

      await prisma.googleCalendarConnection.update({
        where: { id: conn.id },
        data: {
          calendarId,
          syncLeaves: includeLeaves,
          syncHolidays: includeHolidays,
          lastSyncedAt: syncedAt,
          lastSyncedCount: events.length,
          lastSyncError: null,
        },
      });

      return {
        syncedEvents: events.length,
        leavesSynced: approvedLeaves.length,
        holidaysSynced: holidays.length,
        mode: 'google_api',
        icsContent: null,
        lastSyncedAt: syncedAt.toISOString(),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Google Calendar sync failed';
      await prisma.googleCalendarConnection.update({
        where: { id: conn.id },
        data: {
          lastSyncError: message.slice(0, 290),
        },
      });
      throw error;
    }
  }

  return {
    syncedEvents: events.length,
    leavesSynced: approvedLeaves.length,
    holidaysSynced: holidays.length,
    mode: 'ics_preview',
    icsContent: buildCalendarIcsFeed(events),
    lastSyncedAt: syncedAt.toISOString(),
  };
}
