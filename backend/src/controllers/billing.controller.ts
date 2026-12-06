import { type NextFunction, type Request, type Response } from 'express';
import { type CreateCheckoutSessionInput, type CreatePortalSessionInput } from '../shared/index.js';
import { getRawBody, getRequestAuth, requireRequestTenant } from '../lib/request-context.js';
import {
  createBillingCheckoutSession,
  createCustomerPortalSession,
  getWorkspaceSubscription,
  handleStripeWebhook,
} from '../services/billing.service.js';
import { sendSuccess } from '../utils/response.js';

export async function getSubscriptionController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const subscription = await getWorkspaceSubscription(tenant.workspaceId);
    sendSuccess(res, subscription);
  } catch (error) {
    next(error);
  }
}

export async function createCheckoutSessionController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const auth = getRequestAuth(req);
    const result = await createBillingCheckoutSession(
      tenant.workspaceId,
      auth?.email ?? 'billing@teamforge.local',
      req.body as CreateCheckoutSessionInput,
    );
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
}

export async function createCustomerPortalController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const result = await createCustomerPortalSession(
      tenant.workspaceId,
      req.body as CreatePortalSessionInput,
    );
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
}

export async function stripeWebhookController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await handleStripeWebhook(getRawBody(req), req.header('stripe-signature'));
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
}
