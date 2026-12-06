import type { PageStatus } from '../constants/kb.js';
import type { HrPersonDto } from './hr.js';

export type KbPersonDto = HrPersonDto;

export interface KbTemplateDto {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  category: string;
  contentHtml: string;
  contentMarkdown: string;
  isSystem: boolean;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PageSummaryDto {
  id: string;
  workspaceId: string;
  title: string;
  slug: string;
  icon: string | null;
  parentId: string | null;
  teamId: string | null;
  teamName: string | null;
  status: PageStatus;
  isPinnedAnnouncement: boolean;
  announcementExpiresAt: string | null;
  versionCount: number;
  authorId: string | null;
  author: KbPersonDto | null;
  updatedById: string | null;
  updatedBy: KbPersonDto | null;
  reviewerId: string | null;
  reviewer: KbPersonDto | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PageTreeNodeDto extends PageSummaryDto {
  children: PageTreeNodeDto[];
}

export interface PageVersionDto {
  id: string;
  workspaceId: string;
  pageId: string;
  versionNumber: number;
  title: string;
  contentHtml: string;
  contentMarkdown: string;
  changeSummary: string | null;
  createdById: string | null;
  createdBy: KbPersonDto | null;
  createdAt: string;
}

export interface PageDiffLineDto {
  type: 'unchanged' | 'added' | 'removed';
  lineNumberOld: number | null;
  lineNumberNew: number | null;
  text: string;
}

export interface PageVersionDiffDto {
  pageId: string;
  fromVersion: {
    id: string;
    versionNumber: number;
    title: string;
    createdAt: string;
  } | null;
  toVersion: {
    id: string;
    versionNumber: number;
    title: string;
    createdAt: string;
  };
  titleChanged: boolean;
  lines: PageDiffLineDto[];
}

export interface PageCommentDto {
  id: string;
  workspaceId: string;
  pageId: string;
  authorId: string;
  author: KbPersonDto;
  parentCommentId: string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface PageDetailDto extends PageSummaryDto {
  contentHtml: string;
  contentMarkdown: string;
  versions: PageVersionDto[];
  comments: PageCommentDto[];
}

export interface PageSearchResultDto {
  id: string;
  title: string;
  slug: string;
  teamId: string | null;
  teamName: string | null;
  status: PageStatus;
  snippet: string;
  updatedAt: string;
}

export interface AnnouncementDto {
  id: string;
  title: string;
  slug: string;
  icon: string | null;
  teamId: string | null;
  teamName: string | null;
  excerpt: string;
  announcementExpiresAt: string | null;
  publishedAt: string | null;
  updatedAt: string;
  author: KbPersonDto | null;
}
