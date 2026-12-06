import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import {
  DEFAULT_BILLING_PLANS,
  DEFAULT_KB_TEMPLATES,
  DEFAULT_LEAD_SCORING_RULES,
  DEFAULT_LEAVE_TYPES,
  DEFAULT_PIPELINE_STAGES,
  DEFAULT_ROLE_PERMISSIONS,
  SYSTEM_ROLES,
} from '../src/shared/index.js';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const demoUser = await prisma.user.upsert({
    where: { clerkId: 'user_seed_demo_admin' },
    update: {},
    create: {
      clerkId: 'user_seed_demo_admin',
      email: 'admin@teamforge.local',
      firstName: 'Demo',
      lastName: 'Admin',
    },
  });

  const demoWorkspace = await prisma.workspace.upsert({
    where: { slug: 'demo-workspace' },
    update: {},
    create: {
      name: 'Demo Workspace',
      slug: 'demo-workspace',
      timezone: 'UTC',
      plan: 'free',
    },
  });

  const roleEntries = Object.values(SYSTEM_ROLES);
  let superAdminRoleId = '';

  for (const roleName of roleEntries) {
    const role = await prisma.role.upsert({
      where: {
        workspaceId_name: {
          workspaceId: demoWorkspace.id,
          name: roleName,
        },
      },
      update: {},
      create: {
        workspaceId: demoWorkspace.id,
        name: roleName,
        description: `Default ${roleName} system role`,
        isSystem: true,
        permissions: [...DEFAULT_ROLE_PERMISSIONS[roleName]],
      },
    });

    if (roleName === SYSTEM_ROLES.SUPER_ADMIN) {
      superAdminRoleId = role.id;
    }
  }

  const member = await prisma.member.upsert({
    where: {
      workspaceId_userId: {
        workspaceId: demoWorkspace.id,
        userId: demoUser.id,
      },
    },
    update: {},
    create: {
      workspaceId: demoWorkspace.id,
      userId: demoUser.id,
      roleId: superAdminRoleId,
    },
  });

  const existingRootTeam = await prisma.team.findFirst({
    where: { workspaceId: demoWorkspace.id, name: 'General', deletedAt: null },
  });

  if (!existingRootTeam) {
    const generalTeam = await prisma.team.create({
      data: {
        workspaceId: demoWorkspace.id,
        name: 'General',
        description: 'Workspace-wide root team',
      },
    });

    await prisma.teamMember.create({
      data: {
        workspaceId: demoWorkspace.id,
        teamId: generalTeam.id,
        memberId: member.id,
      },
    });

    const existingGeneralChannel = await prisma.channel.findFirst({
      where: {
        workspaceId: demoWorkspace.id,
        slug: 'general',
        deletedAt: null,
      },
      select: { id: true },
    });

    if (!existingGeneralChannel) {
      await prisma.channel.create({
        data: {
          workspaceId: demoWorkspace.id,
          teamId: generalTeam.id,
          name: 'general',
          slug: 'general',
          topic: 'Company-wide announcements and general discussion',
          type: 'public',
          createdById: member.id,
          members: {
            create: {
              workspaceId: demoWorkspace.id,
              memberId: member.id,
            },
          },
        },
      });
    }

    const leaveTypeCount = await prisma.leaveType.count({
      where: { workspaceId: demoWorkspace.id, deletedAt: null },
    });
    if (leaveTypeCount === 0) {
      await prisma.leaveType.createMany({
        data: DEFAULT_LEAVE_TYPES.map((lt) => ({
          workspaceId: demoWorkspace.id,
          name: lt.name,
          code: lt.code,
          defaultAllocation: lt.defaultAllocation,
          color: lt.color,
          isPaid: lt.isPaid,
          requiresApproval: lt.requiresApproval,
        })),
      });
    }
  }

  const stageCount = await prisma.pipelineStage.count({
    where: { workspaceId: demoWorkspace.id, deletedAt: null },
  });
  if (stageCount === 0) {
    await prisma.pipelineStage.createMany({
      data: DEFAULT_PIPELINE_STAGES.map((stage) => ({
        workspaceId: demoWorkspace.id,
        name: stage.name,
        slug: stage.slug,
        color: stage.color,
        position: stage.position,
        isDefault: stage.isDefault,
        isWon: stage.isWon,
        isLost: stage.isLost,
      })),
    });
  }

  const scoringRuleCount = await prisma.leadScoringRule.count({
    where: { workspaceId: demoWorkspace.id, deletedAt: null },
  });
  if (scoringRuleCount === 0) {
    await prisma.leadScoringRule.createMany({
      data: DEFAULT_LEAD_SCORING_RULES.map((rule) => ({
        workspaceId: demoWorkspace.id,
        name: rule.name,
        field: rule.field,
        operator: rule.operator,
        value: rule.value,
        points: rule.points,
        isActive: true,
      })),
    });
  }

  const kbTemplateCount = await prisma.template.count({
    where: { workspaceId: demoWorkspace.id, deletedAt: null },
  });
  if (kbTemplateCount === 0) {
    await prisma.template.createMany({
      data: DEFAULT_KB_TEMPLATES.map((tpl) => ({
        workspaceId: demoWorkspace.id,
        name: tpl.name,
        description: tpl.description,
        category: tpl.category,
        contentHtml: tpl.contentHtml,
        contentMarkdown: tpl.contentMarkdown,
        isSystem: true,
        createdById: member.id,
      })),
    });
  }

  let freePlanId = '';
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
      },
    });
    if (planDef.slug === 'free') {
      freePlanId = plan.id;
    }
  }

  if (freePlanId) {
    await prisma.subscription.upsert({
      where: { workspaceId: demoWorkspace.id },
      update: {},
      create: {
        workspaceId: demoWorkspace.id,
        planId: freePlanId,
        planSlug: 'free',
        status: 'active',
      },
    });
  }
}

main()
  .catch((error: unknown) => {
    process.stderr.write(`Seed failed: ${String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
