import { type NextFunction, type Request, type Response } from 'express';
import { type LocalUploadParams, type PresignUploadInput } from '../shared/index.js';
import { getRequestTenant, requireRequestTenant } from '../lib/request-context.js';
import {
  createPresignedUpload,
  readLocalUpload,
  saveLocalUpload,
} from '../services/upload.service.js';
import { BadRequestError } from '../utils/errors.js';
import { sendSuccess } from '../utils/response.js';

const UNSAFE_INLINE_MIME_TYPES = new Set([
  'image/svg+xml',
  'text/html',
  'application/xhtml+xml',
  'application/javascript',
  'text/javascript',
]);

export async function presignUploadController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const result = await createPresignedUpload(
      tenant.workspaceId,
      tenant.memberId,
      req.body as PresignUploadInput,
    );
    sendSuccess(res, result, 201);
  } catch (error) {
    next(error);
  }
}

export async function localUploadController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { token } = req.params as LocalUploadParams;
    if (!Buffer.isBuffer(req.body)) {
      throw new BadRequestError('Binary file body is required');
    }

    const result = await saveLocalUpload(token, req.body);
    sendSuccess(res, result, 200);
  } catch (error) {
    next(error);
  }
}

export async function serveLocalUploadController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { workspaceId, channelId, fileName } = req.params as {
      workspaceId: string;
      channelId: string;
      fileName: string;
    };
    const key = `${workspaceId}/${channelId}/${fileName}`;
    const tenant = getRequestTenant(req);
    const sig = typeof req.query['sig'] === 'string' ? req.query['sig'] : undefined;

    const file = await readLocalUpload(key, {
      ...(tenant?.workspaceId ? { workspaceId: tenant.workspaceId } : {}),
      ...(sig ? { sig } : {}),
    });

    const disposition = UNSAFE_INLINE_MIME_TYPES.has(file.mimeType.toLowerCase())
      ? 'attachment'
      : 'inline';
    const quotedName = file.fileName.replace(/"/g, '');

    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `${disposition}; filename="${quotedName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200).send(file.buffer);
  } catch (error) {
    next(error);
  }
}
