import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { PERMISSIONS, localUploadParamsSchema, presignUploadSchema } from '../shared/index.js';
import {
  localUploadController,
  presignUploadController,
  serveLocalUploadController,
} from '../controllers/upload.controller.js';
import { requirePermission } from '../middleware/permissions.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

const fileParamsSchema = z.object({
  workspaceId: z.string().uuid(),
  channelId: z.string().uuid(),
  fileName: z.string().trim().min(1).max(255),
});

export interface UploadRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createUploadRouter(deps: UploadRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  router.post(
    '/presign',
    deps.authMiddleware,
    tenantMiddleware,
    requirePermission(PERMISSIONS.CHAT_WRITE),
    validateRequest({ body: presignUploadSchema }),
    asyncHandler(presignUploadController),
  );

  router.put(
    '/local/:token',
    validateRequest({ params: localUploadParamsSchema }),
    asyncHandler(localUploadController),
  );

  router.get(
    '/files/:workspaceId/:channelId/:fileName',
    validateRequest({ params: fileParamsSchema }),
    (req, res, next) => {
      if (typeof req.query['sig'] === 'string' && req.query['sig'].length > 0) {
        next();
        return;
      }

      deps.authMiddleware(req, res, (authErr) => {
        if (authErr) {
          next(authErr);
          return;
        }
        tenantMiddleware(req, res, (tenantErr) => {
          if (tenantErr) {
            next(tenantErr);
            return;
          }
          requirePermission(PERMISSIONS.CHAT_READ)(req, res, next);
        });
      });
    },
    asyncHandler(serveLocalUploadController),
  );

  return router;
}
