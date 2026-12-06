import { PrismaClient } from '@prisma/client';
import {
  ATTENDANCE_STATUSES,
  CHANNEL_TYPES,
  CUSTOM_FIELD_TYPES,
  DEFAULT_BILLING_PLANS,
  DEFAULT_KB_TEMPLATES,
  DEFAULT_LEAD_SCORING_RULES,
  DEFAULT_LEAVE_TYPES,
  DEFAULT_PIPELINE_STAGES,
  DEFAULT_ROLE_PERMISSIONS,
  INVITE_STATUSES,
  LEAD_ACTIVITY_TYPES,
  LEAD_SOURCES,
  LEAVE_REQUEST_STATUSES,
  NOTIFICATION_TYPES,
  ONBOARDING_STATUSES,
  PAGE_STATUSES,
  PAY_FREQUENCIES,
  PERMISSIONS,
  REVIEW_CYCLE_STATUSES,
  REVIEW_SUBMISSION_STATUSES,
  REVIEW_TYPES,
  SUBSCRIPTION_STATUSES,
  SYSTEM_ROLES,
  WORKSPACE_PLANS,
} from '../src/shared/index.js';

const prisma = new PrismaClient();

function demoUuid(group: number, index: number): string {
  const g = group.toString(16).padStart(4, '0');
  const i = index.toString(16).padStart(12, '0');
  return `de000000-${g}-4000-8000-${i}`;
}

function daysOffsetDate(daysOffset: number): Date {
  const date = new Date();
  date.setUTCHours(10, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + daysOffset);
  return date;
}

function isoDateOffset(daysOffset: number): string {
  return daysOffsetDate(daysOffset).toISOString().slice(0, 10);
}

function parseInviteEmailArg(): string | null {
  const arg = process.argv.find((entry) => entry.startsWith('--email='));
  if (!arg) {
    return null;
  }
  const value = arg.slice('--email='.length).trim().toLowerCase();
  return value.length > 0 ? value : null;
}

interface SeedMemberContext {
  workspaceId: string;
  members: {
    aarav: string;
    maya: string;
    sofia: string;
    david: string;
    liam: string;
    elena: string;
  };
  allMemberIds: readonly string[];
  teams: {
    hq: string;
    engineering: string;
    infra: string;
    frontend: string;
    peopleOps: string;
    revenue: string;
  };
  roles: {
    superAdmin: string;
  };
}

async function seedBillingPlansAndSubscription(workspaceId: string): Promise<void> {
  let proPlanId = '';
  for (const planDef of DEFAULT_BILLING_PLANS) {
    const plan = await prisma.plan.upsert({
      where: { slug: planDef.slug },
      update: {
        name: planDef.name,
        description: planDef.description,
        monthlyPriceCents: planDef.monthlyPriceCents,
        maxMembers: planDef.maxMembers,
        maxChannels: planDef.maxChannels,
        maxLeads: planDef.maxLeads,
        maxPages: planDef.maxPages,
        features: [...planDef.features],
        sortOrder: planDef.sortOrder,
        isActive: true,
      },
      create: {
        slug: planDef.slug,
        name: planDef.name,
        description: planDef.description,
        monthlyPriceCents: planDef.monthlyPriceCents,
        maxMembers: planDef.maxMembers,
        maxChannels: planDef.maxChannels,
        maxLeads: planDef.maxLeads,
        maxPages: planDef.maxPages,
        features: [...planDef.features],
        sortOrder: planDef.sortOrder,
        isActive: true,
      },
    });
    if (plan.slug === WORKSPACE_PLANS.PRO) {
      proPlanId = plan.id;
    }
  }

  if (proPlanId.length > 0) {
    const periodStart = daysOffsetDate(-12);
    const periodEnd = daysOffsetDate(18);
    await prisma.subscription.upsert({
      where: { workspaceId },
      update: {
        planId: proPlanId,
        planSlug: WORKSPACE_PLANS.PRO,
        status: SUBSCRIPTION_STATUSES.ACTIVE,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
      },
      create: {
        workspaceId,
        planId: proPlanId,
        planSlug: WORKSPACE_PLANS.PRO,
        status: SUBSCRIPTION_STATUSES.ACTIVE,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
        invoices: [
          {
            id: 'inv_acme_2026_current',
            number: 'TF-2026-0042',
            amountPaidCents: 2900,
            currency: 'usd',
            status: 'paid',
            paidAt: periodStart.toISOString(),
          },
        ],
      },
    });
  }
}

async function seedWorkspaceRolesAndMembers(): Promise<SeedMemberContext> {
  const workspace = await prisma.workspace.upsert({
    where: { slug: 'acme-cloud' },
    update: {
      name: 'Acme Cloud HQ',
      timezone: 'America/New_York',
      plan: WORKSPACE_PLANS.PRO,
      deletedAt: null,
    },
    create: {
      name: 'Acme Cloud HQ',
      slug: 'acme-cloud',
      timezone: 'America/New_York',
      plan: WORKSPACE_PLANS.PRO,
    },
  });

  await seedBillingPlansAndSubscription(workspace.id);

  const systemRoleIds: Record<string, string> = {};
  for (const roleName of Object.values(SYSTEM_ROLES)) {
    const role = await prisma.role.upsert({
      where: {
        workspaceId_name: {
          workspaceId: workspace.id,
          name: roleName,
        },
      },
      update: {
        permissions: [...DEFAULT_ROLE_PERMISSIONS[roleName]],
        isSystem: true,
        deletedAt: null,
      },
      create: {
        workspaceId: workspace.id,
        name: roleName,
        description: `System ${roleName.replace('_', ' ')} role`,
        isSystem: true,
        permissions: [...DEFAULT_ROLE_PERMISSIONS[roleName]],
      },
    });
    systemRoleIds[roleName] = role.id;
  }

  const customRoles = [
    {
      name: 'Engineering Lead',
      description: 'Leads architecture, sprint reviews, channels, and team approvals',
      permissions: [
        PERMISSIONS.WORKSPACE_READ,
        PERMISSIONS.MEMBERS_READ,
        PERMISSIONS.TEAMS_READ,
        PERMISSIONS.TEAMS_MANAGE,
        PERMISSIONS.ROLES_READ,
        PERMISSIONS.CHAT_READ,
        PERMISSIONS.CHAT_WRITE,
        PERMISSIONS.CHAT_MODERATE,
        PERMISSIONS.HR_READ_SELF,
        PERMISSIONS.HR_READ_TEAM,
        PERMISSIONS.HR_APPROVE_LEAVE,
        PERMISSIONS.KB_READ,
        PERMISSIONS.KB_WRITE,
        PERMISSIONS.KB_PUBLISH,
        PERMISSIONS.DASHBOARD_SELF,
        PERMISSIONS.DASHBOARD_TEAM,
      ],
    },
    {
      name: 'HR Manager',
      description: 'Manages leave approvals, attendance, payroll statements, reviews, and onboarding',
      permissions: [
        PERMISSIONS.WORKSPACE_READ,
        PERMISSIONS.MEMBERS_READ,
        PERMISSIONS.MEMBERS_INVITE,
        PERMISSIONS.TEAMS_READ,
        PERMISSIONS.ROLES_READ,
        PERMISSIONS.CHAT_READ,
        PERMISSIONS.CHAT_WRITE,
        PERMISSIONS.HR_READ_SELF,
        PERMISSIONS.HR_READ_TEAM,
        PERMISSIONS.HR_READ_ALL,
        PERMISSIONS.HR_APPROVE_LEAVE,
        PERMISSIONS.HR_MANAGE,
        PERMISSIONS.KB_READ,
        PERMISSIONS.KB_WRITE,
        PERMISSIONS.KB_PUBLISH,
        PERMISSIONS.DASHBOARD_SELF,
        PERMISSIONS.DASHBOARD_ALL,
      ],
    },
    {
      name: 'Sales Lead',
      description: 'Owns CRM Kanban pipeline stages, scoring rules, and revenue forecasts',
      permissions: [
        PERMISSIONS.WORKSPACE_READ,
        PERMISSIONS.MEMBERS_READ,
        PERMISSIONS.TEAMS_READ,
        PERMISSIONS.ROLES_READ,
        PERMISSIONS.CHAT_READ,
        PERMISSIONS.CHAT_WRITE,
        PERMISSIONS.HR_READ_SELF,
        PERMISSIONS.LEADS_READ,
        PERMISSIONS.LEADS_WRITE,
        PERMISSIONS.LEADS_MANAGE,
        PERMISSIONS.KB_READ,
        PERMISSIONS.KB_WRITE,
        PERMISSIONS.DASHBOARD_SELF,
        PERMISSIONS.DASHBOARD_TEAM,
      ],
    },
  ] as const;

  const customRoleIds: Record<string, string> = {};
  for (const roleDef of customRoles) {
    const role = await prisma.role.upsert({
      where: {
        workspaceId_name: {
          workspaceId: workspace.id,
          name: roleDef.name,
        },
      },
      update: {
        description: roleDef.description,
        permissions: [...roleDef.permissions],
        isSystem: false,
        deletedAt: null,
      },
      create: {
        workspaceId: workspace.id,
        name: roleDef.name,
        description: roleDef.description,
        permissions: [...roleDef.permissions],
        isSystem: false,
      },
    });
    customRoleIds[roleDef.name] = role.id;
  }

  const personas = [
    {
      key: 'aarav',
      clerkId: 'user_demo_acme_aarav',
      email: 'aarav.rao@acmecloud.io',
      firstName: 'Aarav',
      lastName: 'Rao',
      roleId: systemRoleIds[SYSTEM_ROLES.SUPER_ADMIN]!,
    },
    {
      key: 'maya',
      clerkId: 'user_demo_acme_maya',
      email: 'maya.lin@acmecloud.io',
      firstName: 'Maya',
      lastName: 'Lin',
      roleId: customRoleIds['Engineering Lead'] ?? systemRoleIds[SYSTEM_ROLES.MANAGER]!,
    },
    {
      key: 'sofia',
      clerkId: 'user_demo_acme_sofia',
      email: 'sofia.patel@acmecloud.io',
      firstName: 'Sofia',
      lastName: 'Patel',
      roleId: customRoleIds['HR Manager'] ?? systemRoleIds[SYSTEM_ROLES.MANAGER]!,
    },
    {
      key: 'david',
      clerkId: 'user_demo_acme_david',
      email: 'david.ortiz@acmecloud.io',
      firstName: 'David',
      lastName: 'Ortiz',
      roleId: customRoleIds['Sales Lead'] ?? systemRoleIds[SYSTEM_ROLES.MANAGER]!,
    },
    {
      key: 'liam',
      clerkId: 'user_demo_acme_liam',
      email: 'liam.brooks@acmecloud.io',
      firstName: 'Liam',
      lastName: 'Brooks',
      roleId: systemRoleIds[SYSTEM_ROLES.MEMBER]!,
    },
    {
      key: 'elena',
      clerkId: 'user_demo_acme_elena',
      email: 'elena.gomez@acmecloud.io',
      firstName: 'Elena',
      lastName: 'Gomez',
      roleId: systemRoleIds[SYSTEM_ROLES.MEMBER]!,
    },
  ] as const;

  const memberIds: Record<string, string> = {};
  for (const person of personas) {
    const user = await prisma.user.upsert({
      where: { clerkId: person.clerkId },
      update: {
        email: person.email,
        firstName: person.firstName,
        lastName: person.lastName,
      },
      create: {
        clerkId: person.clerkId,
        email: person.email,
        firstName: person.firstName,
        lastName: person.lastName,
      },
    });

    const member = await prisma.member.upsert({
      where: {
        workspaceId_userId: {
          workspaceId: workspace.id,
          userId: user.id,
        },
      },
      update: {
        roleId: person.roleId,
        deletedAt: null,
      },
      create: {
        workspaceId: workspace.id,
        userId: user.id,
        roleId: person.roleId,
      },
    });
    memberIds[person.key] = member.id;
  }

  const teamDefs = [
    {
      key: 'hq',
      id: demoUuid(1, 1),
      name: 'Acme Cloud HQ',
      description: 'All company members across Engineering, People Operations, and Revenue.',
      parentTeamId: null,
    },
    {
      key: 'engineering',
      id: demoUuid(1, 2),
      name: 'Engineering',
      description: 'Core platform services, security isolation, and React frontend architecture.',
      parentTeamId: demoUuid(1, 1),
    },
    {
      key: 'infra',
      id: demoUuid(1, 3),
      name: 'Platform Infra',
      description: 'PostgreSQL multi-tenant engine, Redis caching, and Socket.io realtime plane.',
      parentTeamId: demoUuid(1, 2),
    },
    {
      key: 'frontend',
      id: demoUuid(1, 4),
      name: 'Frontend Core',
      description: 'Design system, interactive Kanban workflows, and Marketing portal.',
      parentTeamId: demoUuid(1, 2),
    },
    {
      key: 'peopleOps',
      id: demoUuid(1, 5),
      name: 'People Operations',
      description: 'Leave approvals, holiday calendar, payroll governance, and onboarding.',
      parentTeamId: demoUuid(1, 1),
    },
    {
      key: 'revenue',
      id: demoUuid(1, 6),
      name: 'Revenue & GTM',
      description: 'Inbound qualification, enterprise proposals, and customer expansion.',
      parentTeamId: demoUuid(1, 1),
    },
  ] as const;

  for (const teamDef of teamDefs) {
    await prisma.team.upsert({
      where: { id: teamDef.id },
      update: {
        name: teamDef.name,
        description: teamDef.description,
        parentTeamId: teamDef.parentTeamId,
        deletedAt: null,
      },
      create: {
        id: teamDef.id,
        workspaceId: workspace.id,
        name: teamDef.name,
        description: teamDef.description,
        parentTeamId: teamDef.parentTeamId,
      },
    });
  }

  const allMembers = Object.values(memberIds);
  const teamAssignments: Array<{ teamId: string; memberId: string }> = [
    ...allMembers.map((mId) => ({ teamId: demoUuid(1, 1), memberId: mId })),
    { teamId: demoUuid(1, 2), memberId: memberIds['aarav']! },
    { teamId: demoUuid(1, 2), memberId: memberIds['maya']! },
    { teamId: demoUuid(1, 2), memberId: memberIds['liam']! },
    { teamId: demoUuid(1, 3), memberId: memberIds['aarav']! },
    { teamId: demoUuid(1, 3), memberId: memberIds['maya']! },
    { teamId: demoUuid(1, 4), memberId: memberIds['liam']! },
    { teamId: demoUuid(1, 5), memberId: memberIds['sofia']! },
    { teamId: demoUuid(1, 5), memberId: memberIds['aarav']! },
    { teamId: demoUuid(1, 6), memberId: memberIds['david']! },
    { teamId: demoUuid(1, 6), memberId: memberIds['elena']! },
  ];

  await prisma.teamMember.createMany({
    data: teamAssignments.map((item) => ({
      workspaceId: workspace.id,
      teamId: item.teamId,
      memberId: item.memberId,
    })),
    skipDuplicates: true,
  });

  const superAdminRoleId = systemRoleIds[SYSTEM_ROLES.SUPER_ADMIN]!;
  const inviteEmail = parseInviteEmailArg();
  if (inviteEmail) {
    const existingInvite = await prisma.workspaceInvite.findFirst({
      where: {
        workspaceId: workspace.id,
        email: inviteEmail,
        status: INVITE_STATUSES.PENDING,
      },
    });
    if (!existingInvite) {
      await prisma.workspaceInvite.create({
        data: {
          workspaceId: workspace.id,
          email: inviteEmail,
          roleId: superAdminRoleId,
          invitedById: memberIds['aarav']!,
          status: INVITE_STATUSES.PENDING,
          expiresAt: daysOffsetDate(30),
        },
      });
    }
  }

  return {
    workspaceId: workspace.id,
    members: {
      aarav: memberIds['aarav']!,
      maya: memberIds['maya']!,
      sofia: memberIds['sofia']!,
      david: memberIds['david']!,
      liam: memberIds['liam']!,
      elena: memberIds['elena']!,
    },
    allMemberIds: allMembers,
    teams: {
      hq: demoUuid(1, 1),
      engineering: demoUuid(1, 2),
      infra: demoUuid(1, 3),
      frontend: demoUuid(1, 4),
      peopleOps: demoUuid(1, 5),
      revenue: demoUuid(1, 6),
    },
    roles: {
      superAdmin: superAdminRoleId,
    },
  };
}

async function seedChatChannelsAndMessages(ctx: SeedMemberContext): Promise<void> {
  const { workspaceId, members, allMemberIds, teams } = ctx;
  const dmPair = [members.aarav, members.maya].sort();

  const channels = [
    {
      id: demoUuid(2, 1),
      name: 'general',
      slug: 'general',
      teamId: teams.hq,
      type: CHANNEL_TYPES.PUBLIC,
      dmKey: null,
      topic: 'Company-wide syncs, daily wins & Acme Cloud announcements',
      createdById: members.aarav,
    },
    {
      id: demoUuid(2, 2),
      name: 'announcements',
      slug: 'announcements',
      teamId: teams.hq,
      type: CHANNEL_TYPES.PUBLIC,
      dmKey: null,
      topic: 'Official product launches, customer milestones & executive updates',
      createdById: members.aarav,
    },
    {
      id: demoUuid(2, 3),
      name: 'engineering',
      slug: 'engineering',
      teamId: teams.engineering,
      type: CHANNEL_TYPES.PUBLIC,
      dmKey: null,
      topic: 'Architecture RFCs, Prisma tenant isolation & CI verification',
      createdById: members.maya,
    },
    {
      id: demoUuid(2, 4),
      name: 'people-ops',
      slug: 'people-ops',
      teamId: teams.peopleOps,
      type: CHANNEL_TYPES.PUBLIC,
      dmKey: null,
      topic: 'Leave requests, holiday schedule, Q4 performance reviews & onboarding',
      createdById: members.sofia,
    },
    {
      id: demoUuid(2, 5),
      name: 'enterprise-deals',
      slug: 'enterprise-deals',
      teamId: teams.revenue,
      type: CHANNEL_TYPES.PUBLIC,
      dmKey: null,
      topic: 'Mid-market & enterprise deal reviews, proposals & won expansions',
      createdById: members.david,
    },
    {
      id: demoUuid(2, 6),
      name: 'aarav-maya',
      slug: 'dm-aarav-maya',
      teamId: null,
      type: CHANNEL_TYPES.DM,
      dmKey: dmPair.join(':'),
      topic: null,
      createdById: members.aarav,
    },
  ] as const;

  for (const ch of channels) {
    await prisma.channel.upsert({
      where: { id: ch.id },
      update: {
        name: ch.name,
        slug: ch.slug,
        teamId: ch.teamId,
        type: ch.type,
        dmKey: ch.dmKey,
        topic: ch.topic,
        deletedAt: null,
      },
      create: {
        id: ch.id,
        workspaceId,
        name: ch.name,
        slug: ch.slug,
        teamId: ch.teamId,
        type: ch.type,
        dmKey: ch.dmKey,
        topic: ch.topic,
        createdById: ch.createdById,
      },
    });

    const participantIds = ch.type === CHANNEL_TYPES.DM ? dmPair : allMemberIds;
    await prisma.channelMember.createMany({
      data: participantIds.map((mId) => ({
        workspaceId,
        channelId: ch.id,
        memberId: mId,
      })),
      skipDuplicates: true,
    });
  }

  const messages = [
    {
      id: demoUuid(3, 1),
      channelId: demoUuid(2, 1),
      authorId: members.aarav,
      threadParentId: null,
      content:
        'Welcome to **Acme Cloud HQ** on TeamForge! Every chat channel, HR leave workflow, CRM deal, and wiki SOP now shares a single workspace.',
      isPinned: true,
      pinnedById: members.aarav,
      daysOffset: -2,
    },
    {
      id: demoUuid(3, 2),
      channelId: demoUuid(2, 1),
      authorId: members.liam,
      threadParentId: null,
      content:
        'Shipped the redesigned Executive Dashboard charts and KPI cards this morning — crisp `#1875EE` primary palette across all analytics views.',
      isPinned: false,
      pinnedById: null,
      daysOffset: -1,
    },
    {
      id: demoUuid(3, 3),
      channelId: demoUuid(2, 1),
      authorId: members.maya,
      threadParentId: demoUuid(3, 2),
      content: 'Verified responsive grid layout on 1440px and mobile — zero horizontal overflow.',
      isPinned: false,
      pinnedById: null,
      daysOffset: -1,
    },
    {
      id: demoUuid(3, 4),
      channelId: demoUuid(2, 2),
      authorId: members.aarav,
      threadParentId: null,
      content:
        'Milestone update: **Apex Financial** ($64,000 ARR) and **Cobalt Security** ($42,000 ARR) closed cleanly in Q4. Big kudos to @David Ortiz & @Elena Gomez!',
      isPinned: true,
      pinnedById: members.aarav,
      daysOffset: -2,
    },
    {
      id: demoUuid(3, 5),
      channelId: demoUuid(2, 3),
      authorId: members.maya,
      threadParentId: null,
      content:
        'Published updated `Production Incident Runbook v4` in Knowledge Base with PostgreSQL tenant verification checklist & Redis adapter failover commands.',
      isPinned: true,
      pinnedById: members.maya,
      daysOffset: -3,
    },
    {
      id: demoUuid(3, 6),
      channelId: demoUuid(2, 3),
      authorId: members.aarav,
      threadParentId: demoUuid(3, 5),
      content:
        'Pinned to #engineering! Also added `workspace_id` middleware trace checks in the Express gateway docs.',
      isPinned: false,
      pinnedById: null,
      daysOffset: -3,
    },
    {
      id: demoUuid(3, 7),
      channelId: demoUuid(2, 4),
      authorId: members.sofia,
      threadParentId: null,
      content:
        'Reminder: Q4 2026 Performance & Growth Cycle is active now. There are 3 pending PTO requests awaiting review in **HR Portal → Leaves**.',
      isPinned: false,
      pinnedById: null,
      daysOffset: 0,
    },
    {
      id: demoUuid(3, 8),
      channelId: demoUuid(2, 5),
      authorId: members.david,
      threadParentId: null,
      content:
        '**Veritas Health Tech** ($72,000 est.) moved to `Proposal` after technical review. Security questionnaire SLA due Friday.',
      isPinned: false,
      pinnedById: null,
      daysOffset: 0,
    },
    {
      id: demoUuid(3, 9),
      channelId: demoUuid(2, 5),
      authorId: members.elena,
      threadParentId: demoUuid(3, 8),
      content: 'Attached custom RBAC permission matrix export + sent SSO readiness FAQ.',
      isPinned: false,
      pinnedById: null,
      daysOffset: 0,
    },
    {
      id: demoUuid(3, 10),
      channelId: demoUuid(2, 6),
      authorId: members.maya,
      threadParentId: null,
      content: 'Hey Aarav — ready to walk through the multi-tenant isolation diagram before our afternoon board sync.',
      isPinned: false,
      pinnedById: null,
      daysOffset: 0,
    },
  ] as const;

  for (const msg of messages) {
    const timestamp = daysOffsetDate(msg.daysOffset);
    await prisma.message.upsert({
      where: { id: msg.id },
      update: {
        content: msg.content,
        isPinned: msg.isPinned,
        pinnedById: msg.pinnedById,
        pinnedAt: msg.isPinned ? timestamp : null,
        deletedAt: null,
      },
      create: {
        id: msg.id,
        workspaceId,
        channelId: msg.channelId,
        authorId: msg.authorId,
        threadParentId: msg.threadParentId,
        content: msg.content,
        isPinned: msg.isPinned,
        pinnedById: msg.pinnedById,
        pinnedAt: msg.isPinned ? timestamp : null,
        createdAt: timestamp,
      },
    });
  }

  const reactions = [
    { messageId: demoUuid(3, 1), memberId: members.maya, emoji: '🚀' },
    { messageId: demoUuid(3, 1), memberId: members.sofia, emoji: '👏' },
    { messageId: demoUuid(3, 4), memberId: members.david, emoji: '🎉' },
    { messageId: demoUuid(3, 4), memberId: members.elena, emoji: '🔥' },
    { messageId: demoUuid(3, 5), memberId: members.liam, emoji: '✅' },
  ] as const;

  for (const react of reactions) {
    await prisma.messageReaction.upsert({
      where: {
        messageId_memberId_emoji: {
          messageId: react.messageId,
          memberId: react.memberId,
          emoji: react.emoji,
        },
      },
      update: {},
      create: {
        workspaceId,
        messageId: react.messageId,
        memberId: react.memberId,
        emoji: react.emoji,
      },
    });
  }
}

async function seedHrData(ctx: SeedMemberContext): Promise<void> {
  const { workspaceId, members, allMemberIds } = ctx;
  const currentYear = new Date().getUTCFullYear();

  const leaveTypeIds: Record<string, string> = {};
  for (let i = 0; i < DEFAULT_LEAVE_TYPES.length; i += 1) {
    const lt = DEFAULT_LEAVE_TYPES[i]!;
    const id = demoUuid(4, i + 1);
    await prisma.leaveType.upsert({
      where: { id },
      update: {
        name: lt.name,
        code: lt.code,
        defaultAllocation: lt.defaultAllocation,
        color: lt.color,
        isPaid: lt.isPaid,
        requiresApproval: lt.requiresApproval,
        isActive: true,
        deletedAt: null,
      },
      create: {
        id,
        workspaceId,
        name: lt.name,
        code: lt.code,
        defaultAllocation: lt.defaultAllocation,
        color: lt.color,
        isPaid: lt.isPaid,
        requiresApproval: lt.requiresApproval,
        isActive: true,
      },
    });
    leaveTypeIds[lt.code] = id;
  }

  const usedMap: Record<string, Record<string, { used: number; pending: number }>> = {
    [members.liam]: { ANNUAL: { used: 3, pending: 2 } },
    [members.elena]: { PERSONAL: { used: 1, pending: 1 } },
    [members.david]: { ANNUAL: { used: 4, pending: 0 }, SICK: { used: 1, pending: 0 } },
    [members.maya]: { SICK: { used: 0, pending: 1 } },
  };

  for (const mId of allMemberIds) {
    for (const lt of DEFAULT_LEAVE_TYPES) {
      const ltId = leaveTypeIds[lt.code]!;
      const counters = usedMap[mId]?.[lt.code] ?? { used: 0, pending: 0 };
      await prisma.leaveBalance.upsert({
        where: {
          memberId_leaveTypeId_year: {
            memberId: mId,
            leaveTypeId: ltId,
            year: currentYear,
          },
        },
        update: {
          allocated: lt.defaultAllocation,
          used: counters.used,
          pending: counters.pending,
        },
        create: {
          workspaceId,
          memberId: mId,
          leaveTypeId: ltId,
          year: currentYear,
          allocated: lt.defaultAllocation,
          used: counters.used,
          pending: counters.pending,
        },
      });
    }
  }

  const leaveRequests = [
    {
      id: demoUuid(5, 1),
      memberId: members.liam,
      leaveTypeId: leaveTypeIds['ANNUAL']!,
      startDate: isoDateOffset(7),
      endDate: isoDateOffset(8),
      days: 2,
      reason: 'Short family trip — coverage handed off cleanly in #engineering.',
      status: LEAVE_REQUEST_STATUSES.PENDING,
      approverId: null,
      reviewComment: null,
    },
    {
      id: demoUuid(5, 2),
      memberId: members.elena,
      leaveTypeId: leaveTypeIds['PERSONAL']!,
      startDate: isoDateOffset(12),
      endDate: isoDateOffset(12),
      days: 1,
      reason: 'Attending sister graduation ceremony.',
      status: LEAVE_REQUEST_STATUSES.PENDING,
      approverId: null,
      reviewComment: null,
    },
    {
      id: demoUuid(5, 3),
      memberId: members.maya,
      leaveTypeId: leaveTypeIds['SICK']!,
      startDate: isoDateOffset(3),
      endDate: isoDateOffset(3),
      days: 1,
      reason: 'Scheduled dental procedure and follow-up recovery.',
      status: LEAVE_REQUEST_STATUSES.PENDING,
      approverId: null,
      reviewComment: null,
    },
    {
      id: demoUuid(5, 4),
      memberId: members.david,
      leaveTypeId: leaveTypeIds['ANNUAL']!,
      startDate: isoDateOffset(-14),
      endDate: isoDateOffset(-11),
      days: 4,
      reason: 'Autumn break recharge.',
      status: LEAVE_REQUEST_STATUSES.APPROVED,
      approverId: members.sofia,
      reviewComment: 'Approved — Q4 pipeline handoff confirmed with Elena.',
    },
    {
      id: demoUuid(5, 5),
      memberId: members.liam,
      leaveTypeId: leaveTypeIds['ANNUAL']!,
      startDate: isoDateOffset(-25),
      endDate: isoDateOffset(-23),
      days: 3,
      reason: 'Design conference travel and rest day.',
      status: LEAVE_REQUEST_STATUSES.APPROVED,
      approverId: members.maya,
      reviewComment: 'Approved, enjoy the conference!',
    },
    {
      id: demoUuid(5, 6),
      memberId: members.elena,
      leaveTypeId: leaveTypeIds['ANNUAL']!,
      startDate: isoDateOffset(1),
      endDate: isoDateOffset(5),
      days: 5,
      reason: 'Extended vacation overlap during quarter-close week.',
      status: LEAVE_REQUEST_STATUSES.REJECTED,
      approverId: members.david,
      reviewComment: 'Rescheduled for post-quarter close next week.',
    },
  ] as const;

  for (const lr of leaveRequests) {
    await prisma.leaveRequest.upsert({
      where: { id: lr.id },
      update: {
        startDate: lr.startDate,
        endDate: lr.endDate,
        days: lr.days,
        status: lr.status,
        approverId: lr.approverId,
        reviewComment: lr.reviewComment,
        reviewedAt: lr.approverId ? daysOffsetDate(-2) : null,
        deletedAt: null,
      },
      create: {
        id: lr.id,
        workspaceId,
        memberId: lr.memberId,
        leaveTypeId: lr.leaveTypeId,
        startDate: lr.startDate,
        endDate: lr.endDate,
        days: lr.days,
        reason: lr.reason,
        status: lr.status,
        approverId: lr.approverId,
        reviewComment: lr.reviewComment,
        reviewedAt: lr.approverId ? daysOffsetDate(-2) : null,
      },
    });
  }

  const holidays = [
    { id: demoUuid(6, 1), name: 'New Year Holiday', date: `${currentYear + 1}-01-01`, isRegional: false, region: null },
    { id: demoUuid(6, 2), name: 'Founders Recharge Day', date: isoDateOffset(19), isRegional: false, region: null },
    { id: demoUuid(6, 3), name: 'Winter Engineering Freeze', date: isoDateOffset(34), isRegional: false, region: null },
    { id: demoUuid(6, 4), name: 'Spring Wellness Day', date: `${currentYear + 1}-03-21`, isRegional: true, region: 'US / EU' },
  ] as const;

  for (const hol of holidays) {
    await prisma.holiday.upsert({
      where: { id: hol.id },
      update: {
        name: hol.name,
        date: hol.date,
        isRegional: hol.isRegional,
        region: hol.region,
        deletedAt: null,
      },
      create: {
        id: hol.id,
        workspaceId,
        name: hol.name,
        date: hol.date,
        isRegional: hol.isRegional,
        region: hol.region,
        description: 'Company observed workspace holiday.',
      },
    });
  }

  for (let dayOffset = -9; dayOffset <= 0; dayOffset += 1) {
    const dayDate = daysOffsetDate(dayOffset);
    const weekday = dayDate.getUTCDay();
    if (weekday === 0 || weekday === 6) {
      continue;
    }
    const iso = dayDate.toISOString().slice(0, 10);
    for (let idx = 0; idx < allMemberIds.length; idx += 1) {
      const mId = allMemberIds[idx]!;
      const isToday = dayOffset === 0;
      const isLate = (Math.abs(dayOffset) + idx) % 7 === 0;
      const clockIn = new Date(dayDate);
      clockIn.setUTCHours(isLate ? 9 : 8, isLate ? 45 : 55, 0, 0);
      const clockOut = isToday && idx < 4 ? null : new Date(dayDate);
      if (clockOut) {
        clockOut.setUTCHours(17, 30, 0, 0);
      }
      const totalMinutes = clockOut ? Math.round((clockOut.getTime() - clockIn.getTime()) / 60000) : 0;

      await prisma.attendance.upsert({
        where: {
          workspaceId_memberId_date: {
            workspaceId,
            memberId: mId,
            date: iso,
          },
        },
        update: {
          clockIn,
          clockOut,
          totalMinutes,
          status: isLate ? ATTENDANCE_STATUSES.LATE : ATTENDANCE_STATUSES.PRESENT,
        },
        create: {
          workspaceId,
          memberId: mId,
          date: iso,
          clockIn,
          clockOut,
          totalMinutes,
          status: isLate ? ATTENDANCE_STATUSES.LATE : ATTENDANCE_STATUSES.PRESENT,
        },
      });
    }
  }

  const payrollSpecs = [
    { memberId: members.aarav, baseSalary: 14500, bankLast4: '4821' },
    { memberId: members.maya, baseSalary: 13200, bankLast4: '9104' },
    { memberId: members.sofia, baseSalary: 9800, bankLast4: '3376' },
    { memberId: members.david, baseSalary: 11500, bankLast4: '7290' },
    { memberId: members.liam, baseSalary: 9400, bankLast4: '6012' },
    { memberId: members.elena, baseSalary: 8800, bankLast4: '1488' },
  ] as const;

  for (const spec of payrollSpecs) {
    const allowanceTotal = 450;
    const taxDeduction = Math.round(spec.baseSalary * 0.22);
    const netPay = spec.baseSalary + allowanceTotal - taxDeduction;
    await prisma.payroll.upsert({
      where: { memberId: spec.memberId },
      update: {
        baseSalary: spec.baseSalary,
        netPay,
        bankLast4: spec.bankLast4,
        deletedAt: null,
      },
      create: {
        workspaceId,
        memberId: spec.memberId,
        baseSalary: spec.baseSalary,
        currency: 'USD',
        payFrequency: PAY_FREQUENCIES.MONTHLY,
        allowances: [
          { label: 'Remote Workspace Stipend', amount: 250 },
          { label: 'Health & Wellness Benefit', amount: 200 },
        ],
        deductions: [{ label: 'Federal & Benefit Withholding', amount: taxDeduction }],
        netPay,
        bankLast4: spec.bankLast4,
        effectiveDate: isoDateOffset(-90),
        updatedById: members.sofia,
      },
    });
  }

  const activeCycle = await prisma.reviewCycle.upsert({
    where: { id: demoUuid(7, 1) },
    update: {
      name: 'Q4 2026 Performance & Growth Cycle',
      status: REVIEW_CYCLE_STATUSES.ACTIVE,
      startDate: isoDateOffset(-14),
      endDate: isoDateOffset(21),
      deletedAt: null,
    },
    create: {
      id: demoUuid(7, 1),
      workspaceId,
      name: 'Q4 2026 Performance & Growth Cycle',
      description: 'Quarterly goal alignment, peer feedback, and engineering/GTM career check-ins.',
      startDate: isoDateOffset(-14),
      endDate: isoDateOffset(21),
      status: REVIEW_CYCLE_STATUSES.ACTIVE,
      createdById: members.sofia,
    },
  });

  const reviews = [
    {
      revieweeId: members.liam,
      reviewerId: members.maya,
      reviewType: REVIEW_TYPES.MANAGER,
      status: REVIEW_SUBMISSION_STATUSES.SUBMITTED,
      rating: 5,
      strengths: 'Executed the Design.md dashboard refresh with crisp visual discipline.',
      improvements: 'Continue documenting UI tokens inside KB templates.',
      summary: 'Exceeds expectations across frontend velocity and quality.',
    },
    {
      revieweeId: members.elena,
      reviewerId: members.david,
      reviewType: REVIEW_TYPES.MANAGER,
      status: REVIEW_SUBMISSION_STATUSES.SUBMITTED,
      rating: 5,
      strengths: 'Closed Cobalt Security ahead of target timeline with zero legal escalations.',
      improvements: 'Share enterprise call playbooks more frequently in #enterprise-deals.',
      summary: 'Strong Q4 quota attainment and multi-stakeholder fluency.',
    },
    {
      revieweeId: members.liam,
      reviewerId: members.liam,
      reviewType: REVIEW_TYPES.SELF,
      status: REVIEW_SUBMISSION_STATUSES.PENDING,
      rating: null,
      strengths: null,
      improvements: null,
      summary: null,
    },
  ] as const;

  for (const rev of reviews) {
    await prisma.review.upsert({
      where: {
        cycleId_revieweeId_reviewerId_reviewType: {
          cycleId: activeCycle.id,
          revieweeId: rev.revieweeId,
          reviewerId: rev.reviewerId,
          reviewType: rev.reviewType,
        },
      },
      update: {
        status: rev.status,
        rating: rev.rating,
        strengths: rev.strengths,
        improvements: rev.improvements,
        summary: rev.summary,
        submittedAt: rev.status === REVIEW_SUBMISSION_STATUSES.SUBMITTED ? daysOffsetDate(-2) : null,
        deletedAt: null,
      },
      create: {
        workspaceId,
        cycleId: activeCycle.id,
        revieweeId: rev.revieweeId,
        reviewerId: rev.reviewerId,
        reviewType: rev.reviewType,
        status: rev.status,
        rating: rev.rating,
        strengths: rev.strengths,
        improvements: rev.improvements,
        summary: rev.summary,
        submittedAt: rev.status === REVIEW_SUBMISSION_STATUSES.SUBMITTED ? daysOffsetDate(-2) : null,
      },
    });
  }

  const onboardingList = await prisma.onboardingChecklist.upsert({
    where: { id: demoUuid(8, 1) },
    update: {
      title: 'Elena Gomez — Account Executive Ramp',
      status: ONBOARDING_STATUSES.IN_PROGRESS,
      deletedAt: null,
    },
    create: {
      id: demoUuid(8, 1),
      workspaceId,
      title: 'Elena Gomez — Account Executive Ramp',
      description: '30-60-90 day GTM setup covering CRM scoring, Slack/TeamForge norms, and payroll.',
      isTemplate: false,
      memberId: members.elena,
      assignedById: members.sofia,
      status: ONBOARDING_STATUSES.IN_PROGRESS,
      startDate: isoDateOffset(-10),
    },
  });

  const checklistSteps = [
    { id: demoUuid(9, 1), title: 'Complete bank & payroll profile', category: 'HR', done: true },
    { id: demoUuid(9, 2), title: 'Join #general & #enterprise-deals channels', category: 'Chat', done: true },
    { id: demoUuid(9, 3), title: 'Review CRM Lead Scoring Automation rules', category: 'CRM', done: true },
    { id: demoUuid(9, 4), title: 'Shadow Veritas Health proposal review call', category: 'Sales', done: false },
    { id: demoUuid(9, 5), title: 'Complete Q4 Peer Goal Alignment', category: 'Growth', done: false },
  ] as const;

  for (let i = 0; i < checklistSteps.length; i += 1) {
    const step = checklistSteps[i]!;
    await prisma.checklistItem.upsert({
      where: { id: step.id },
      update: {
        title: step.title,
        isCompleted: step.done,
      },
      create: {
        id: step.id,
        workspaceId,
        checklistId: onboardingList.id,
        title: step.title,
        category: step.category,
        sortOrder: i,
        dueDaysOffset: (i + 1) * 3,
        isCompleted: step.done,
        completedAt: step.done ? daysOffsetDate(-4) : null,
        completedById: step.done ? members.elena : null,
      },
    });
  }
}

async function seedLeadsPipeline(ctx: SeedMemberContext): Promise<void> {
  const { workspaceId, members } = ctx;

  const stageIds: Record<string, string> = {};
  for (let i = 0; i < DEFAULT_PIPELINE_STAGES.length; i += 1) {
    const st = DEFAULT_PIPELINE_STAGES[i]!;
    const id = demoUuid(10, i + 1);
    await prisma.pipelineStage.upsert({
      where: { id },
      update: {
        name: st.name,
        slug: st.slug,
        color: st.color,
        position: st.position,
        isDefault: st.isDefault,
        isWon: st.isWon,
        isLost: st.isLost,
        deletedAt: null,
      },
      create: {
        id,
        workspaceId,
        name: st.name,
        slug: st.slug,
        color: st.color,
        position: st.position,
        isDefault: st.isDefault,
        isWon: st.isWon,
        isLost: st.isLost,
      },
    });
    stageIds[st.slug] = id;
  }

  await prisma.customField.upsert({
    where: { id: demoUuid(11, 1) },
    update: { name: 'Industry', key: 'industry', deletedAt: null },
    create: {
      id: demoUuid(11, 1),
      workspaceId,
      name: 'Industry',
      key: 'industry',
      fieldType: CUSTOM_FIELD_TYPES.SELECT,
      options: ['Cloud SaaS', 'FinTech', 'HealthTech', 'Logistics', 'Robotics'],
      position: 0,
    },
  });

  await prisma.customField.upsert({
    where: { id: demoUuid(11, 2) },
    update: { name: 'Target Seats', key: 'target_seats', deletedAt: null },
    create: {
      id: demoUuid(11, 2),
      workspaceId,
      name: 'Target Seats',
      key: 'target_seats',
      fieldType: CUSTOM_FIELD_TYPES.NUMBER,
      position: 1,
    },
  });

  for (let i = 0; i < DEFAULT_LEAD_SCORING_RULES.length; i += 1) {
    const rule = DEFAULT_LEAD_SCORING_RULES[i]!;
    await prisma.leadScoringRule.upsert({
      where: { id: demoUuid(12, i + 1) },
      update: {
        name: rule.name,
        field: rule.field,
        operator: rule.operator,
        value: rule.value,
        points: rule.points,
        isActive: true,
        deletedAt: null,
      },
      create: {
        id: demoUuid(12, i + 1),
        workspaceId,
        name: rule.name,
        field: rule.field,
        operator: rule.operator,
        value: rule.value,
        points: rule.points,
        isActive: true,
      },
    });
  }

  const leads = [
    {
      id: demoUuid(13, 1),
      name: 'Nadia Vance',
      email: 'nadia@orbitcloud.io',
      company: 'Orbit Cloud Systems',
      title: 'VP Engineering',
      source: LEAD_SOURCES.WEBSITE,
      estimatedValue: 48000,
      stageSlug: 'qualified',
      assigneeId: members.david,
      score: 85,
      customFields: { industry: 'Cloud SaaS', target_seats: 120 },
      daysAgo: 6,
      wonDaysAgo: null,
    },
    {
      id: demoUuid(13, 2),
      name: 'Marcus Sterling',
      email: 'm.sterling@veritashealth.com',
      company: 'Veritas Health Tech',
      title: 'Head of IT & Compliance',
      source: LEAD_SOURCES.REFERRAL,
      estimatedValue: 72000,
      stageSlug: 'proposal',
      assigneeId: members.elena,
      score: 90,
      customFields: { industry: 'HealthTech', target_seats: 240 },
      daysAgo: 8,
      wonDaysAgo: null,
    },
    {
      id: demoUuid(13, 3),
      name: 'Claire Bennett',
      email: 'claire@northstarops.co',
      company: 'Northstar Logistics',
      title: 'Director of Operations',
      source: LEAD_SOURCES.OUTBOUND,
      estimatedValue: 36000,
      stageSlug: 'contacted',
      assigneeId: members.elena,
      score: 65,
      customFields: { industry: 'Logistics', target_seats: 85 },
      daysAgo: 4,
      wonDaysAgo: null,
    },
    {
      id: demoUuid(13, 4),
      name: 'Kenji Takahashi',
      email: 'kenji@heliosrobotics.ai',
      company: 'Helios Robotics',
      title: 'CTO',
      source: LEAD_SOURCES.WEBSITE,
      estimatedValue: 29500,
      stageSlug: 'new',
      assigneeId: members.david,
      score: 70,
      customFields: { industry: 'Robotics', target_seats: 55 },
      daysAgo: 1,
      wonDaysAgo: null,
    },
    {
      id: demoUuid(13, 5),
      name: 'Hannah Brooks',
      email: 'hannah@apexfinancial.io',
      company: 'Apex Financial',
      title: 'Chief Operating Officer',
      source: LEAD_SOURCES.REFERRAL,
      estimatedValue: 64000,
      stageSlug: 'won',
      assigneeId: members.david,
      score: 95,
      customFields: { industry: 'FinTech', target_seats: 180 },
      daysAgo: 20,
      wonDaysAgo: 3,
    },
    {
      id: demoUuid(13, 6),
      name: 'Owen Alvarez',
      email: 'owen@cobaltsecurity.dev',
      company: 'Cobalt Security',
      title: 'VP People & Workplace',
      source: LEAD_SOURCES.WEBSITE,
      estimatedValue: 42000,
      stageSlug: 'won',
      assigneeId: members.elena,
      score: 90,
      customFields: { industry: 'Cloud SaaS', target_seats: 110 },
      daysAgo: 24,
      wonDaysAgo: 9,
    },
    {
      id: demoUuid(13, 7),
      name: 'Priya Nair',
      email: 'priya@pulsebiolabs.org',
      company: 'PulseBio Labs',
      title: 'Chief of Staff',
      source: LEAD_SOURCES.EVENT,
      estimatedValue: 55000,
      stageSlug: 'proposal',
      assigneeId: members.david,
      score: 80,
      customFields: { industry: 'HealthTech', target_seats: 145 },
      daysAgo: 10,
      wonDaysAgo: null,
    },
    {
      id: demoUuid(13, 8),
      name: 'Lucas Meyer',
      email: 'lucas@novagrid.energy',
      company: 'NovaGrid Energy',
      title: 'Engineering Manager',
      source: LEAD_SOURCES.SOCIAL,
      estimatedValue: 19000,
      stageSlug: 'new',
      assigneeId: members.elena,
      score: 50,
      customFields: { industry: 'Cloud SaaS', target_seats: 40 },
      daysAgo: 2,
      wonDaysAgo: null,
    },
  ] as const;

  for (let i = 0; i < leads.length; i += 1) {
    const leadDef = leads[i]!;
    const createdAt = daysOffsetDate(-leadDef.daysAgo);
    const wonAt = leadDef.wonDaysAgo !== null ? daysOffsetDate(-leadDef.wonDaysAgo) : null;
    await prisma.lead.upsert({
      where: { id: leadDef.id },
      update: {
        name: leadDef.name,
        email: leadDef.email,
        company: leadDef.company,
        title: leadDef.title,
        stageId: stageIds[leadDef.stageSlug]!,
        estimatedValue: leadDef.estimatedValue,
        score: leadDef.score,
        assigneeId: leadDef.assigneeId,
        wonAt,
        deletedAt: null,
      },
      create: {
        id: leadDef.id,
        workspaceId,
        name: leadDef.name,
        email: leadDef.email,
        company: leadDef.company,
        title: leadDef.title,
        source: leadDef.source,
        estimatedValue: leadDef.estimatedValue,
        stageId: stageIds[leadDef.stageSlug]!,
        position: i,
        assigneeId: leadDef.assigneeId,
        score: leadDef.score,
        customFields: leadDef.customFields,
        createdById: members.david,
        createdAt,
        stageEnteredAt: createdAt,
        wonAt,
      },
    });
  }

  await prisma.leadActivity.upsert({
    where: { id: demoUuid(14, 1) },
    update: {},
    create: {
      id: demoUuid(14, 1),
      workspaceId,
      leadId: demoUuid(13, 2),
      actorId: members.elena,
      type: LEAD_ACTIVITY_TYPES.MEETING,
      content: 'Completed security architecture walkthrough covering workspace_id scoping and RBAC matrix.',
    },
  });

  await prisma.leadActivity.upsert({
    where: { id: demoUuid(14, 2) },
    update: {},
    create: {
      id: demoUuid(14, 2),
      workspaceId,
      leadId: demoUuid(13, 5),
      actorId: members.david,
      type: LEAD_ACTIVITY_TYPES.STAGE_CHANGED,
      content: 'Annual Pro MSA countersigned ($64,000 ARR) — moved to Won.',
    },
  });
}

async function seedKnowledgeBaseAndNotifications(ctx: SeedMemberContext): Promise<void> {
  const { workspaceId, members, teams } = ctx;

  for (let i = 0; i < DEFAULT_KB_TEMPLATES.length; i += 1) {
    const tpl = DEFAULT_KB_TEMPLATES[i]!;
    await prisma.template.upsert({
      where: { id: demoUuid(15, i + 1) },
      update: {
        name: tpl.name,
        description: tpl.description,
        category: tpl.category,
        contentHtml: tpl.contentHtml,
        contentMarkdown: tpl.contentMarkdown,
        deletedAt: null,
      },
      create: {
        id: demoUuid(15, i + 1),
        workspaceId,
        name: tpl.name,
        description: tpl.description,
        category: tpl.category,
        contentHtml: tpl.contentHtml,
        contentMarkdown: tpl.contentMarkdown,
        isSystem: true,
        createdById: members.aarav,
      },
    });
  }

  const pages = [
    {
      id: demoUuid(16, 1),
      title: 'Production Incident Runbook v4',
      slug: 'production-incident-runbook-v4',
      teamId: teams.engineering,
      status: PAGE_STATUSES.PUBLISHED,
      isPinnedAnnouncement: true,
      announcementExpiresAt: daysOffsetDate(30),
      contentHtml:
        '<h2>1. Severity Triage &amp; Tenant Isolation Verification</h2><p>Always confirm blast radius per <code>workspace_id</code> before rotating Redis keys or triggering failover.</p><ul><li>Check <code>/api/v1/health</code> database and Redis connectivity</li><li>Pin updates inside <strong>#engineering</strong> and create follow-up review</li></ul>',
      contentMarkdown:
        '## 1. Severity Triage & Tenant Isolation Verification\nAlways confirm blast radius per `workspace_id` before rotating Redis keys or triggering failover.',
      authorId: members.maya,
      reviewerId: members.aarav,
      versionCount: 2,
    },
    {
      id: demoUuid(16, 2),
      title: 'Remote Work, Holidays & PTO Policy',
      slug: 'remote-work-holidays-pto-policy',
      teamId: null,
      status: PAGE_STATUSES.PUBLISHED,
      isPinnedAnnouncement: false,
      announcementExpiresAt: null,
      contentHtml:
        '<h2>Flexible PTO &amp; Async Communication</h2><p>All full-time Acme Cloud members receive 18 annual paid days, 10 sick days, and 6 personal days. Submit leave requests via <strong>HR Portal &rarr; Leaves</strong> at least 5 business days ahead.</p>',
      contentMarkdown:
        '## Flexible PTO & Async Communication\nAll full-time Acme Cloud members receive 18 annual paid days, 10 sick days, and 6 personal days.',
      authorId: members.sofia,
      reviewerId: members.aarav,
      versionCount: 1,
    },
    {
      id: demoUuid(16, 3),
      title: 'Enterprise Security & Multi-Tenant Architecture FAQ',
      slug: 'enterprise-security-multi-tenant-faq',
      teamId: null,
      status: PAGE_STATUSES.IN_REVIEW,
      isPinnedAnnouncement: false,
      announcementExpiresAt: null,
      contentHtml:
        '<h2>Zero Cross-Tenant Data Leakage</h2><p>TeamForge derives tenant identity from Clerk-authenticated sessions paired with validated workspace membership middleware (<code>X-Workspace-Id</code>) and Prisma extensions scoping every query automatically.</p>',
      contentMarkdown:
        '## Zero Cross-Tenant Data Leakage\nTeamForge derives tenant identity from Clerk-authenticated sessions and scopes every Prisma query by workspaceId.',
      authorId: members.maya,
      reviewerId: members.aarav,
      versionCount: 1,
    },
    {
      id: demoUuid(16, 4),
      title: 'Q4 Enterprise Sales Playbook',
      slug: 'q4-enterprise-sales-playbook',
      teamId: teams.revenue,
      status: PAGE_STATUSES.DRAFT,
      isPinnedAnnouncement: false,
      announcementExpiresAt: null,
      contentHtml:
        '<h2>Discovery &amp; Qualification Criteria</h2><p>Prioritize accounts consolidating 3+ SaaS tools (Slack + HRIS + lightweight CRM). Highlight flat monthly per-workspace pricing.</p>',
      contentMarkdown:
        '## Discovery & Qualification Criteria\nPrioritize accounts consolidating 3+ SaaS tools. Highlight flat monthly per-workspace pricing.',
      authorId: members.david,
      reviewerId: null,
      versionCount: 1,
    },
  ] as const;

  for (const pageDef of pages) {
    const publishedAt =
      pageDef.status === PAGE_STATUSES.PUBLISHED ? daysOffsetDate(-5) : null;
    await prisma.page.upsert({
      where: { id: pageDef.id },
      update: {
        title: pageDef.title,
        status: pageDef.status,
        isPinnedAnnouncement: pageDef.isPinnedAnnouncement,
        announcementExpiresAt: pageDef.announcementExpiresAt,
        contentHtml: pageDef.contentHtml,
        contentMarkdown: pageDef.contentMarkdown,
        publishedAt,
        deletedAt: null,
      },
      create: {
        id: pageDef.id,
        workspaceId,
        teamId: pageDef.teamId,
        title: pageDef.title,
        slug: pageDef.slug,
        contentHtml: pageDef.contentHtml,
        contentMarkdown: pageDef.contentMarkdown,
        status: pageDef.status,
        versionCount: pageDef.versionCount,
        isPinnedAnnouncement: pageDef.isPinnedAnnouncement,
        announcementExpiresAt: pageDef.announcementExpiresAt,
        authorId: pageDef.authorId,
        updatedById: pageDef.authorId,
        reviewerId: pageDef.reviewerId,
        publishedAt,
      },
    });
  }

  await prisma.pageVersion.upsert({
    where: {
      pageId_versionNumber: {
        pageId: demoUuid(16, 1),
        versionNumber: 1,
      },
    },
    update: {},
    create: {
      workspaceId,
      pageId: demoUuid(16, 1),
      versionNumber: 1,
      title: 'Production Incident Runbook v3',
      contentHtml: '<h2>1. Severity Triage</h2><p>Initial production triage steps.</p>',
      contentMarkdown: '## 1. Severity Triage\nInitial production triage steps.',
      changeSummary: 'Initial baseline runbook',
      createdById: members.maya,
    },
  });

  await prisma.pageVersion.upsert({
    where: {
      pageId_versionNumber: {
        pageId: demoUuid(16, 1),
        versionNumber: 2,
      },
    },
    update: {},
    create: {
      workspaceId,
      pageId: demoUuid(16, 1),
      versionNumber: 2,
      title: 'Production Incident Runbook v4',
      contentHtml: pages[0].contentHtml,
      contentMarkdown: pages[0].contentMarkdown,
      changeSummary: 'Added tenant isolation check and pinned banner',
      createdById: members.maya,
    },
  });

  await prisma.comment.upsert({
    where: { id: demoUuid(17, 1) },
    update: {},
    create: {
      id: demoUuid(17, 1),
      workspaceId,
      pageId: demoUuid(16, 1),
      authorId: members.aarav,
      content: 'Reviewed and pinned across workspace for all on-call engineers.',
    },
  });

  const notifications = [
    {
      id: demoUuid(18, 1),
      memberId: members.aarav,
      type: NOTIFICATION_TYPES.LEAVE_REQUESTED,
      title: 'Pending PTO Request from Liam Brooks',
      body: 'Liam Brooks requested 2 days of Annual Leave starting next week.',
      href: '/hr/leaves',
    },
    {
      id: demoUuid(18, 2),
      memberId: members.aarav,
      type: NOTIFICATION_TYPES.KB_PUBLISHED,
      title: 'Wiki page ready for review',
      body: 'Maya Lin submitted "Enterprise Security & Multi-Tenant Architecture FAQ" for approval.',
      href: '/kb',
    },
    {
      id: demoUuid(18, 3),
      memberId: members.aarav,
      type: NOTIFICATION_TYPES.LEAD_ASSIGNED,
      title: 'High-value deal won ($64,000 ARR)',
      body: 'David Ortiz marked Apex Financial as Won in CRM Pipeline.',
      href: '/leads',
    },
  ] as const;

  for (const notif of notifications) {
    await prisma.notification.upsert({
      where: { id: notif.id },
      update: {
        title: notif.title,
        body: notif.body,
        href: notif.href,
      },
      create: {
        id: notif.id,
        workspaceId,
        memberId: notif.memberId,
        type: notif.type,
        title: notif.title,
        body: notif.body,
        href: notif.href,
      },
    });
  }
}

async function main(): Promise<void> {
  console.log('Seeding full-fledged working company: Acme Cloud HQ...');
  const ctx = await seedWorkspaceRolesAndMembers();
  await seedChatChannelsAndMessages(ctx);
  await seedHrData(ctx);
  await seedLeadsPipeline(ctx);
  await seedKnowledgeBaseAndNotifications(ctx);
  console.log('Acme Cloud HQ seeded successfully (workspace slug: acme-cloud).');
}

main()
  .catch((error: unknown) => {
    console.error('Company demo seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
