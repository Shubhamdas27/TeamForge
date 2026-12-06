import type { FeedbackCategory } from '../constants/feedback.js';

export interface FeedbackDto {
  id: string;
  workspaceId: string;
  memberId: string;
  category: FeedbackCategory;
  rating: number | null;
  message: string;
  pagePath: string | null;
  createdAt: string;
}
