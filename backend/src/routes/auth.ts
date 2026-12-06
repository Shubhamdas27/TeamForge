import { Router } from 'express';
import { clerkWebhookController } from '../controllers/auth.controller.js';
import { authRateLimiter } from '../middleware/rate-limit.js';
import { asyncHandler } from '../utils/async-handler.js';

export const authRouter: Router = Router();

authRouter.post('/webhook', authRateLimiter, asyncHandler(clerkWebhookController));
