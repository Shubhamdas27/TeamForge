import { type Prisma, type PrismaClient } from '@prisma/client';
import {
  CHANNEL_TYPES,
  type ChannelDto,
  type ChannelParticipantDto,
  type ChannelType,
  type CreateChannelInput,
  type CreateDmInput,
  type ListChannelsQuery,
  type UpdateChannelInput,
} from '../shared/index.js';
import { prisma } from '../lib/prisma.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors.js';

type DbClient = PrismaClient | Prisma.TransactionClient;

export function formatDbUserName(user: {
  firstName: string | null;
  lastName: string | null;
  email: string;
}): string {
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
  return fullName || user.email;
}

const participantInclude = {
  member: {
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          avatarUrl: true,
        },
      },
    },
  },
} as const;

export function slugifyChannelName(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

  return slug.length > 0 ? slug : 'channel';
}

export function buildDirectMessageKey(memberIds: string[]): string {
  return Array.from(new Set(memberIds)).sort().join(':');
}

function toParticipantDto(row: {
  memberId: string;
  joinedAt: Date;
  member: {
    deletedAt: Date | null;
    user: {
      id: string;
      firstName: string | null;
      lastName: string | null;
      email: string;
      avatarUrl: string | null;
    };
  };
}): ChannelParticipantDto {
  return {
    memberId: row.memberId,
    userId: row.member.user.id,
    name: formatDbUserName(row.member.user),
    email: row.member.user.email,
    avatarUrl: row.member.user.avatarUrl,
    joinedAt: row.joinedAt.toISOString(),
  };
}

export async function resolveUniqueChannelSlug(
  workspaceId: string,
  desiredName: string,
  excludeChannelId?: string,
  db: DbClient = prisma,
): Promise<string> {
  const baseSlug = slugifyChannelName(desiredName);
  let candidate = baseSlug;
  let suffix = 2;

  for (;;) {
    const existing = await db.channel.findFirst({
      where: {
        workspaceId,
        slug: candidate,
        deletedAt: null,
        ...(excludeChannelId ? { id: { not: excludeChannelId } } : {}),
      },
      select: { id: true },
    });
    if (!existing) {
      return candidate;
    }
    const suffixText = `-${suffix}`;
    candidate = `${baseSlug.slice(0, 96 - suffixText.length)}${suffixText}`;
    suffix += 1;
  }
}

export async function ensureWorkspaceGeneralChannel(
  workspaceId: string,
  memberId?: string,
  db: DbClient = prisma,
): Promise<string> {
  const existingGeneral = await db.channel.findFirst({
    where: {
      workspaceId,
      slug: 'general',
      deletedAt: null,
    },
    select: { id: true },
  });

  if (existingGeneral) {
    if (memberId) {
      await db.channelMember.upsert({
        where: {
          channelId_memberId: {
            channelId: existingGeneral.id,
            memberId,
          },
        },
        update: {},
        create: {
          workspaceId,
          channelId: existingGeneral.id,
          memberId,
        },
      });
    }
    return existingGeneral.id;
  }

  const rootTeam = await db.team.findFirst({
    where: {
      workspaceId,
      parentTeamId: null,
      deletedAt: null,
    },
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  });

  const channel = await db.channel.create({
    data: {
      workspaceId,
      teamId: rootTeam?.id ?? null,
      name: 'general',
      slug: 'general',
      topic: 'Company-wide announcements and general discussion',
      type: CHANNEL_TYPES.PUBLIC,
      createdById: memberId ?? null,
      ...(memberId
        ? {
            members: {
              create: {
                workspaceId,
                memberId,
              },
            },
          }
        : {}),
    },
    select: { id: true },
  });

  return channel.id;
}

export async function ensureTeamChannel(
  workspaceId: string,
  teamId: string,
  teamName: string,
  createdById?: string,
): Promise<void> {
  const existing = await prisma.channel.findFirst({
    where: {
      workspaceId,
      teamId,
      deletedAt: null,
    },
    select: { id: true },
  });
  if (existing) {
    return;
  }

  const slug = await resolveUniqueChannelSlug(workspaceId, teamName);
  await prisma.channel.create({
    data: {
      workspaceId,
      teamId,
      name: slug,
      slug,
      topic: `${teamName} team channel`,
      type: CHANNEL_TYPES.PUBLIC,
      createdById: createdById ?? null,
      ...(createdById
        ? {
            members: {
              create: {
                workspaceId,
                memberId: createdById,
              },
            },
          }
        : {}),
    },
  });
}

export async function assertChannelAccess(
  workspaceId: string,
  channelId: string,
  memberId: string,
) {
  const channel = await prisma.channel.findFirst({
    where: {
      id: channelId,
      workspaceId,
      deletedAt: null,
    },
    include: {
      team: { select: { name: true } },
      _count: { select: { members: true } },
    },
  });

  if (!channel) {
    throw new NotFoundError('Channel');
  }

  const membership = await prisma.channelMember.findUnique({
    where: {
      channelId_memberId: {
        channelId,
        memberId,
      },
    },
  });

  if (channel.type !== CHANNEL_TYPES.PUBLIC && !membership) {
    throw new ForbiddenError('You do not have access to this channel');
  }

  return { channel, membership };
}

export async function ensureChannelMembership(
  workspaceId: string,
  channelId: string,
  memberId: string,
) {
  const { channel, membership } = await assertChannelAccess(workspaceId, channelId, memberId);
  if (membership) {
    return { channel, membership };
  }

  const createdMembership = await prisma.channelMember.upsert({
    where: {
      channelId_memberId: {
        channelId,
        memberId,
      },
    },
    update: {},
    create: {
      workspaceId,
      channelId,
      memberId,
    },
  });

  return { channel, membership: createdMembership };
}

async function computeUnreadCount(
  workspaceId: string,
  channelId: string,
  memberId: string,
  lastReadAt: Date | null,
): Promise<number> {
  if (!lastReadAt) {
    return 0;
  }

  return prisma.message.count({
    where: {
      workspaceId,
      channelId,
      deletedAt: null,
      threadParentId: null,
      authorId: { not: memberId },
      createdAt: { gt: lastReadAt },
    },
  });
}

export async function listMemberChannels(
  workspaceId: string,
  memberId: string,
  query: ListChannelsQuery = { includeArchived: false },
): Promise<ChannelDto[]> {
  const existingCount = await prisma.channel.count({
    where: { workspaceId, deletedAt: null },
  });
  if (existingCount === 0) {
    await ensureWorkspaceGeneralChannel(workspaceId, memberId);
  }

  const channels = await prisma.channel.findMany({
    where: {
      workspaceId,
      deletedAt: null,
      ...(query.includeArchived ? {} : { isArchived: false }),
      ...(query.teamId ? { teamId: query.teamId } : {}),
      OR: [{ type: CHANNEL_TYPES.PUBLIC }, { members: { some: { memberId } } }],
    },
    include: {
      team: { select: { name: true } },
      _count: { select: { members: true } },
      members: {
        where: { memberId },
        select: { lastReadAt: true, memberId: true },
      },
    },
    orderBy: [{ type: 'asc' }, { slug: 'asc' }],
  });

  const dmChannelIds = channels
    .filter((ch) => ch.type === CHANNEL_TYPES.DM || ch.type === CHANNEL_TYPES.GROUP_DM)
    .map((ch) => ch.id);

  const dmParticipantsMap = new Map<string, ChannelParticipantDto[]>();
  if (dmChannelIds.length > 0) {
    const dmMembers = await prisma.channelMember.findMany({
      where: {
        workspaceId,
        channelId: { in: dmChannelIds },
      },
      include: participantInclude,
      orderBy: { joinedAt: 'asc' },
    });
    for (const row of dmMembers) {
      if (row.member.deletedAt) {
        continue;
      }
      const list = dmParticipantsMap.get(row.channelId) ?? [];
      list.push(toParticipantDto(row));
      dmParticipantsMap.set(row.channelId, list);
    }
  }

  const lastMessageRows =
    channels.length > 0
      ? await prisma.message.groupBy({
          by: ['channelId'],
          where: {
            workspaceId,
            channelId: { in: channels.map((ch) => ch.id) },
            deletedAt: null,
          },
          _max: { createdAt: true },
        })
      : [];

  const lastMessageMap = new Map<string, Date | null>();
  for (const row of lastMessageRows) {
    lastMessageMap.set(row.channelId, row._max.createdAt);
  }

  const unreadCounts = await Promise.all(
    channels.map(async (ch) => {
      const myMembership = ch.members[0] ?? null;
      return computeUnreadCount(workspaceId, ch.id, memberId, myMembership?.lastReadAt ?? null);
    }),
  );

  return channels.map((ch, index) => {
    const myMembership = ch.members[0] ?? null;
    const lastMessageAt = lastMessageMap.get(ch.id) ?? null;

    return {
      id: ch.id,
      workspaceId: ch.workspaceId,
      teamId: ch.teamId,
      teamName: ch.team?.name ?? null,
      name: ch.name,
      slug: ch.slug,
      topic: ch.topic,
      type: ch.type as ChannelType,
      dmKey: ch.dmKey,
      isArchived: ch.isArchived,
      isMember: Boolean(myMembership),
      memberCount: ch._count.members,
      unreadCount: unreadCounts[index] ?? 0,
      lastReadAt: myMembership ? myMembership.lastReadAt.toISOString() : null,
      lastMessageAt: lastMessageAt ? lastMessageAt.toISOString() : null,
      participants: dmParticipantsMap.get(ch.id) ?? [],
      createdById: ch.createdById,
      createdAt: ch.createdAt.toISOString(),
      updatedAt: ch.updatedAt.toISOString(),
    };
  });
}

export async function getChannelDetail(
  workspaceId: string,
  channelId: string,
  memberId: string,
): Promise<ChannelDto> {
  const { channel, membership } = await assertChannelAccess(workspaceId, channelId, memberId);

  const [memberRows, unreadCount, lastMsg] = await Promise.all([
    prisma.channelMember.findMany({
      where: { workspaceId, channelId },
      include: participantInclude,
      orderBy: { joinedAt: 'asc' },
    }),
    computeUnreadCount(workspaceId, channelId, memberId, membership?.lastReadAt ?? null),
    prisma.message.findFirst({
      where: { workspaceId, channelId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    }),
  ]);

  const participants = memberRows
    .filter((row) => !row.member.deletedAt)
    .map((row) => toParticipantDto(row));

  return {
    id: channel.id,
    workspaceId: channel.workspaceId,
    teamId: channel.teamId,
    teamName: channel.team?.name ?? null,
    name: channel.name,
    slug: channel.slug,
    topic: channel.topic,
    type: channel.type as ChannelType,
    dmKey: channel.dmKey,
    isArchived: channel.isArchived,
    isMember: Boolean(membership),
    memberCount: channel._count.members,
    unreadCount,
    lastReadAt: membership ? membership.lastReadAt.toISOString() : null,
    lastMessageAt: lastMsg ? lastMsg.createdAt.toISOString() : null,
    participants,
    createdById: channel.createdById,
    createdAt: channel.createdAt.toISOString(),
    updatedAt: channel.updatedAt.toISOString(),
  };
}

export async function createChannel(
  workspaceId: string,
  creatorMemberId: string,
  input: CreateChannelInput,
): Promise<ChannelDto> {
  if (input.teamId) {
    const team = await prisma.team.findFirst({
      where: { id: input.teamId, workspaceId, deletedAt: null },
      select: { id: true },
    });
    if (!team) {
      throw new BadRequestError('Team not found in workspace');
    }
  }

  const uniqueMemberIds = Array.from(new Set([creatorMemberId, ...(input.memberIds ?? [])]));
  const validMembers = await prisma.member.findMany({
    where: {
      workspaceId,
      id: { in: uniqueMemberIds },
      deletedAt: null,
    },
    select: { id: true },
  });

  if (validMembers.length !== uniqueMemberIds.length) {
    throw new BadRequestError('One or more selected members were not found in this workspace');
  }

  const slug = await resolveUniqueChannelSlug(workspaceId, input.name);
  const channel = await prisma.channel.create({
    data: {
      workspaceId,
      teamId: input.teamId ?? null,
      name: slug,
      slug,
      topic: input.topic ?? null,
      type: input.type ?? CHANNEL_TYPES.PUBLIC,
      createdById: creatorMemberId,
      members: {
        create: uniqueMemberIds.map((id) => ({
          workspaceId,
          memberId: id,
        })),
      },
    },
    select: { id: true },
  });

  return getChannelDetail(workspaceId, channel.id, creatorMemberId);
}

export async function createOrGetDirectMessage(
  workspaceId: string,
  currentMemberId: string,
  input: CreateDmInput,
): Promise<ChannelDto> {
  const participantIds = Array.from(new Set([currentMemberId, ...input.memberIds]));
  if (participantIds.length < 2) {
    throw new BadRequestError('Select at least one other workspace member');
  }

  const validMembers = await prisma.member.findMany({
    where: {
      workspaceId,
      id: { in: participantIds },
      deletedAt: null,
    },
    include: {
      user: { select: { firstName: true, lastName: true, email: true } },
    },
  });

  if (validMembers.length !== participantIds.length) {
    throw new BadRequestError('One or more selected members were not found in this workspace');
  }

  const dmKey = buildDirectMessageKey(participantIds);
  const existing = await prisma.channel.findFirst({
    where: {
      workspaceId,
      dmKey,
      deletedAt: null,
    },
    select: { id: true },
  });

  if (existing) {
    return getChannelDetail(workspaceId, existing.id, currentMemberId);
  }

  const type = participantIds.length === 2 ? CHANNEL_TYPES.DM : CHANNEL_TYPES.GROUP_DM;
  const otherNames = validMembers
    .filter((m) => m.id !== currentMemberId)
    .map((m) => formatDbUserName(m.user))
    .join(', ');
  const displayName = (input.name ?? (otherNames || 'Direct Message')).slice(0, 80);
  const slug = await resolveUniqueChannelSlug(workspaceId, `dm-${displayName}`);

  const created = await prisma.channel.create({
    data: {
      workspaceId,
      name: displayName,
      slug,
      type,
      dmKey,
      createdById: currentMemberId,
      members: {
        create: participantIds.map((id) => ({
          workspaceId,
          memberId: id,
        })),
      },
    },
    select: { id: true },
  });

  return getChannelDetail(workspaceId, created.id, currentMemberId);
}

export async function updateChannel(
  workspaceId: string,
  channelId: string,
  memberId: string,
  hasModeratePermission: boolean,
  input: UpdateChannelInput,
): Promise<ChannelDto> {
  const { channel } = await assertChannelAccess(workspaceId, channelId, memberId);
  if (channel.type === CHANNEL_TYPES.DM || channel.type === CHANNEL_TYPES.GROUP_DM) {
    throw new BadRequestError('Direct message channels cannot be updated');
  }

  if (channel.createdById !== memberId && !hasModeratePermission) {
    throw new ForbiddenError('Only the channel creator or chat moderators can update this channel');
  }

  if (channel.slug === 'general' && input.isArchived) {
    throw new BadRequestError('Cannot archive the #general channel');
  }

  if (channel.slug === 'general' && input.name && slugifyChannelName(input.name) !== 'general') {
    throw new BadRequestError('Cannot rename the #general channel');
  }

  const nextSlug =
    input.name !== undefined
      ? await resolveUniqueChannelSlug(workspaceId, input.name, channel.id)
      : undefined;

  await prisma.channel.update({
    where: { id: channel.id },
    data: {
      ...(nextSlug ? { name: nextSlug, slug: nextSlug } : {}),
      ...(input.topic !== undefined ? { topic: input.topic } : {}),
      ...(input.isArchived !== undefined ? { isArchived: input.isArchived } : {}),
    },
  });

  return getChannelDetail(workspaceId, channel.id, memberId);
}

export async function softDeleteChannel(
  workspaceId: string,
  channelId: string,
  memberId: string,
  hasModeratePermission: boolean,
): Promise<void> {
  const { channel } = await assertChannelAccess(workspaceId, channelId, memberId);
  if (channel.slug === 'general') {
    throw new BadRequestError('Cannot delete the #general channel');
  }
  if (channel.type === CHANNEL_TYPES.DM || channel.type === CHANNEL_TYPES.GROUP_DM) {
    throw new BadRequestError('Direct message channels cannot be deleted');
  }
  if (channel.createdById !== memberId && !hasModeratePermission) {
    throw new ForbiddenError('Only the channel creator or chat moderators can delete this channel');
  }

  await prisma.channel.update({
    where: { id: channel.id },
    data: { deletedAt: new Date() },
  });
}

export async function joinPublicChannel(
  workspaceId: string,
  channelId: string,
  memberId: string,
): Promise<ChannelDto> {
  const { channel } = await assertChannelAccess(workspaceId, channelId, memberId);
  if (channel.type !== CHANNEL_TYPES.PUBLIC) {
    throw new ForbiddenError('Only public channels can be joined directly');
  }

  await prisma.channelMember.upsert({
    where: {
      channelId_memberId: {
        channelId,
        memberId,
      },
    },
    update: {},
    create: {
      workspaceId,
      channelId,
      memberId,
    },
  });

  return getChannelDetail(workspaceId, channelId, memberId);
}

export async function addChannelMember(
  workspaceId: string,
  channelId: string,
  requesterId: string,
  hasModeratePermission: boolean,
  targetMemberId: string,
): Promise<ChannelDto> {
  const { channel, membership } = await assertChannelAccess(workspaceId, channelId, requesterId);
  if (channel.type === CHANNEL_TYPES.DM) {
    throw new BadRequestError('Cannot add members to a 1:1 direct message');
  }

  if (channel.type === CHANNEL_TYPES.PRIVATE && !membership && !hasModeratePermission) {
    throw new ForbiddenError('Insufficient permission to add members to this channel');
  }

  const targetMember = await prisma.member.findFirst({
    where: {
      id: targetMemberId,
      workspaceId,
      deletedAt: null,
    },
    select: { id: true },
  });
  if (!targetMember) {
    throw new NotFoundError('Target workspace member');
  }

  await prisma.channelMember.upsert({
    where: {
      channelId_memberId: {
        channelId,
        memberId: targetMemberId,
      },
    },
    update: {},
    create: {
      workspaceId,
      channelId,
      memberId: targetMemberId,
    },
  });

  return getChannelDetail(workspaceId, channelId, requesterId);
}

export async function removeChannelMember(
  workspaceId: string,
  channelId: string,
  requesterId: string,
  hasModeratePermission: boolean,
  targetMemberId: string,
): Promise<void> {
  const { channel } = await assertChannelAccess(workspaceId, channelId, requesterId);
  if (channel.slug === 'general') {
    throw new BadRequestError('Cannot leave the #general channel');
  }
  if (channel.type === CHANNEL_TYPES.DM) {
    throw new BadRequestError('Cannot leave a 1:1 direct message');
  }

  if (
    requesterId !== targetMemberId &&
    channel.createdById !== requesterId &&
    !hasModeratePermission
  ) {
    throw new ForbiddenError('Insufficient permission to remove channel member');
  }

  await prisma.channelMember.deleteMany({
    where: {
      workspaceId,
      channelId,
      memberId: targetMemberId,
    },
  });
}

export async function markChannelRead(
  workspaceId: string,
  channelId: string,
  memberId: string,
  lastReadAtIso?: string,
): Promise<{ channelId: string; lastReadAt: string }> {
  await ensureChannelMembership(workspaceId, channelId, memberId);
  const readTimestamp = lastReadAtIso ? new Date(lastReadAtIso) : new Date();

  const updated = await prisma.channelMember.update({
    where: {
      channelId_memberId: {
        channelId,
        memberId,
      },
    },
    data: {
      lastReadAt: readTimestamp,
    },
    select: { lastReadAt: true },
  });

  return {
    channelId,
    lastReadAt: updated.lastReadAt.toISOString(),
  };
}
