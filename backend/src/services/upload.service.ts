import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  type PresignKbUploadInput,
  type PresignUploadInput,
  type PresignUploadResultDto,
} from '../shared/index.js';
import { env } from '../config/env.js';
import { assertChannelAccess } from './channel.service.js';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../utils/errors.js';

const LOCAL_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
const UPLOAD_TTL_SECONDS = 300;
const MAX_LOCAL_UPLOAD_BYTES = 10 * 1024 * 1024;

interface LocalUploadTokenPayload {
  key: string;
  workspaceId: string;
  channelId: string;
  mimeType: string;
  size: number;
  exp: number;
}

interface StoredUploadMeta {
  mimeType: string;
  workspaceId: string;
}

let cachedS3Client: S3Client | null = null;

function getS3Client(): S3Client | null {
  if (!env.AWS_ACCESS_KEY_ID || !env.AWS_SECRET_ACCESS_KEY || !env.S3_BUCKET_NAME) {
    return null;
  }

  cachedS3Client ??= new S3Client({
    region: env.AWS_REGION,
    credentials: {
      accessKeyId: env.AWS_ACCESS_KEY_ID,
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
    },
  });

  return cachedS3Client;
}

export function isS3StorageConfigured(): boolean {
  return Boolean(env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY && env.S3_BUCKET_NAME);
}

export function sanitizeUploadFileName(fileName: string): string {
  const baseName = path.basename(fileName).trim();
  const normalized = baseName
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (!normalized) {
    return 'attachment';
  }
  return normalized.slice(0, 100);
}

export function buildUploadObjectKey(
  workspaceId: string,
  channelId: string,
  fileName: string,
): string {
  const safeName = sanitizeUploadFileName(fileName);
  return `${workspaceId}/${channelId}/${crypto.randomUUID()}-${safeName}`;
}

function getSigningSecret(): string {
  return env.CLERK_SECRET_KEY ?? 'teamforge-dev-upload-signing-secret';
}

function signPayload(encodedPayload: string): string {
  return crypto.createHmac('sha256', getSigningSecret()).update(encodedPayload).digest('base64url');
}

export function createLocalUploadToken(payload: LocalUploadTokenPayload): string {
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signPayload(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export function signLocalFileRead(key: string): string {
  return signPayload(`read:${key}`);
}

export function verifyLocalFileReadSignature(key: string, signature: string): boolean {
  const expectedSignature = signLocalFileRead(key);
  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  return sigBuf.length === expectedBuf.length && crypto.timingSafeEqual(sigBuf, expectedBuf);
}

export function verifyLocalUploadToken(token: string): LocalUploadTokenPayload {
  const parts = token.split('.');
  if (parts.length !== 2) {
    throw new UnauthorizedError('Invalid upload token format');
  }
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) {
    throw new UnauthorizedError('Invalid upload token');
  }

  const expectedSignature = signPayload(encodedPayload);
  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSignature, 'utf8');

  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    throw new UnauthorizedError('Invalid upload token signature');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  } catch {
    throw new UnauthorizedError('Malformed upload token payload');
  }

  const candidate = parsed as Partial<LocalUploadTokenPayload>;
  if (
    typeof candidate.key !== 'string' ||
    typeof candidate.workspaceId !== 'string' ||
    typeof candidate.channelId !== 'string' ||
    typeof candidate.mimeType !== 'string' ||
    typeof candidate.size !== 'number' ||
    typeof candidate.exp !== 'number'
  ) {
    throw new UnauthorizedError('Incomplete upload token payload');
  }

  if (Date.now() > candidate.exp) {
    throw new UnauthorizedError('Upload token has expired');
  }

  return candidate as LocalUploadTokenPayload;
}

export function resolveSafeLocalUploadPath(key: string): string {
  const normalizedKey = key.replace(/\\/g, '/').replace(/^\/+/, '');
  const segments = normalizedKey.split('/');
  if (
    segments.length !== 3 ||
    segments.some((segment) => segment === '..' || segment === '.' || !segment)
  ) {
    throw new BadRequestError('Invalid upload object key');
  }

  const targetPath = path.resolve(LOCAL_UPLOAD_DIR, ...segments);
  const relative = path.relative(LOCAL_UPLOAD_DIR, targetPath);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new BadRequestError('Invalid upload object path');
  }

  return targetPath;
}

async function issueScopedPresignedUpload(
  workspaceId: string,
  folderId: string,
  input: { fileName: string; mimeType: string; size: number },
): Promise<PresignUploadResultDto> {
  const key = buildUploadObjectKey(workspaceId, folderId, input.fileName);
  const s3Client = getS3Client();

  if (s3Client && env.S3_BUCKET_NAME) {
    const command = new PutObjectCommand({
      Bucket: env.S3_BUCKET_NAME,
      Key: key,
      ContentType: input.mimeType,
      ContentLength: input.size,
    });
    const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: UPLOAD_TTL_SECONDS });
    const publicUrl = `https://${env.S3_BUCKET_NAME}.s3.${env.AWS_REGION}.amazonaws.com/${key}`;

    return {
      uploadUrl,
      publicUrl,
      key,
      method: 'PUT',
      headers: { 'Content-Type': input.mimeType },
      storage: 's3',
      expiresIn: UPLOAD_TTL_SECONDS,
    };
  }

  if (env.NODE_ENV === 'production') {
    throw new BadRequestError('Object storage (S3) is not configured for production uploads');
  }

  const token = createLocalUploadToken({
    key,
    workspaceId,
    channelId: folderId,
    mimeType: input.mimeType,
    size: input.size,
    exp: Date.now() + UPLOAD_TTL_SECONDS * 1000,
  });

  const prefix = env.API_PUBLIC_URL ? env.API_PUBLIC_URL.replace(/\/$/, '') : '';
  const readSig = signLocalFileRead(key);
  return {
    uploadUrl: `${prefix}/api/v1/uploads/local/${token}`,
    publicUrl: `${prefix}/api/v1/uploads/files/${key}?sig=${readSig}`,
    key,
    method: 'PUT',
    headers: { 'Content-Type': input.mimeType },
    storage: 'local',
    expiresIn: UPLOAD_TTL_SECONDS,
  };
}

export async function createPresignedUpload(
  workspaceId: string,
  memberId: string,
  input: PresignUploadInput,
): Promise<PresignUploadResultDto> {
  await assertChannelAccess(workspaceId, input.channelId, memberId);
  return issueScopedPresignedUpload(workspaceId, input.channelId, input);
}

export async function createKbPresignedUpload(
  workspaceId: string,
  input: PresignKbUploadInput,
): Promise<PresignUploadResultDto> {
  const folderId = input.pageId ?? workspaceId;
  return issueScopedPresignedUpload(workspaceId, folderId, input);
}

export async function saveLocalUpload(
  token: string,
  buffer: Buffer,
): Promise<{ key: string; size: number; mimeType: string }> {
  if (env.NODE_ENV === 'production') {
    throw new ForbiddenError('Local dev upload endpoint is disabled in production');
  }

  const payload = verifyLocalUploadToken(token);
  if (buffer.length === 0) {
    throw new BadRequestError('Uploaded file body cannot be empty');
  }
  if (buffer.length > MAX_LOCAL_UPLOAD_BYTES) {
    throw new BadRequestError('Uploaded file exceeds 10 MB limit');
  }

  const targetPath = resolveSafeLocalUploadPath(payload.key);
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, buffer);

  const meta: StoredUploadMeta = {
    mimeType: payload.mimeType,
    workspaceId: payload.workspaceId,
  };
  await fs.writeFile(`${targetPath}.meta.json`, JSON.stringify(meta), 'utf8');

  return {
    key: payload.key,
    size: buffer.length,
    mimeType: payload.mimeType,
  };
}

export async function readLocalUpload(
  key: string,
  authScope: { workspaceId?: string; sig?: string },
): Promise<{ buffer: Buffer; mimeType: string; fileName: string }> {
  const targetPath = resolveSafeLocalUploadPath(key);
  const keyWorkspaceId = key.replace(/\\/g, '/').split('/')[0];

  if (authScope.sig) {
    if (!verifyLocalFileReadSignature(key, authScope.sig)) {
      throw new ForbiddenError('Invalid file read signature');
    }
  } else if (authScope.workspaceId) {
    if (keyWorkspaceId !== authScope.workspaceId) {
      throw new ForbiddenError('Cannot access attachment outside active workspace');
    }
  } else {
    throw new UnauthorizedError('Authentication or valid file signature required');
  }

  try {
    const buffer = await fs.readFile(targetPath);
    let mimeType = 'application/octet-stream';
    try {
      const rawMeta = await fs.readFile(`${targetPath}.meta.json`, 'utf8');
      const parsedMeta = JSON.parse(rawMeta) as Partial<StoredUploadMeta>;
      if (parsedMeta.mimeType) {
        mimeType = parsedMeta.mimeType;
      }
    } catch {
      // Fallback to application/octet-stream when sidecar metadata file is missing
    }

    return {
      buffer,
      mimeType,
      fileName: path.basename(targetPath),
    };
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === 'ENOENT') {
      throw new NotFoundError('Attachment file');
    }
    throw error;
  }
}
