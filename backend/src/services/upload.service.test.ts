import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestError, ForbiddenError, UnauthorizedError } from '../utils/errors.js';

const { fsMock, channelAccessMock } = vi.hoisted(() => ({
  fsMock: {
    mkdir: vi.fn(),
    writeFile: vi.fn(),
    readFile: vi.fn(),
  },
  channelAccessMock: {
    assertChannelAccess: vi.fn(),
  },
}));

vi.mock('node:fs/promises', () => ({
  default: fsMock,
}));

vi.mock('./channel.service.js', () => channelAccessMock);

import {
  createLocalUploadToken,
  createPresignedUpload,
  readLocalUpload,
  resolveSafeLocalUploadPath,
  sanitizeUploadFileName,
  saveLocalUpload,
  verifyLocalUploadToken,
} from './upload.service.js';

describe('upload service helpers & storage flow', () => {
  const workspaceId = '550e8400-e29b-41d4-a716-446655440000';
  const channelId = '550e8400-e29b-41d4-a716-446655440010';
  const memberId = '550e8400-e29b-41d4-a716-446655440020';

  beforeEach(() => {
    vi.clearAllMocks();
    channelAccessMock.assertChannelAccess.mockResolvedValue({
      channel: { id: channelId, workspaceId },
      membership: { id: 'cm-1' },
    });
  });

  it('sanitizeUploadFileName strips path segments and unsafe characters', () => {
    expect(sanitizeUploadFileName('../../secret plan (v1).pdf')).toBe('secret-plan-v1-.pdf');
    expect(sanitizeUploadFileName('///')).toBe('attachment');
  });

  it('resolveSafeLocalUploadPath prevents directory traversal outside uploads directory', () => {
    expect(() => resolveSafeLocalUploadPath('../etc/passwd')).toThrow(BadRequestError);
    expect(() => resolveSafeLocalUploadPath('ws/../secret/file.png')).toThrow(BadRequestError);
    expect(resolveSafeLocalUploadPath(`${workspaceId}/${channelId}/abc-doc.png`)).toContain(
      channelId,
    );
  });

  it('createLocalUploadToken and verifyLocalUploadToken detect tampering and expiry', () => {
    const validToken = createLocalUploadToken({
      key: `${workspaceId}/${channelId}/test.png`,
      workspaceId,
      channelId,
      mimeType: 'image/png',
      size: 1024,
      exp: Date.now() + 60_000,
    });

    const verified = verifyLocalUploadToken(validToken);
    expect(verified.workspaceId).toBe(workspaceId);

    const tampered = `${validToken.slice(0, -4)}xxxx`;
    expect(() => verifyLocalUploadToken(tampered)).toThrow(UnauthorizedError);

    const expiredToken = createLocalUploadToken({
      key: `${workspaceId}/${channelId}/test.png`,
      workspaceId,
      channelId,
      mimeType: 'image/png',
      size: 1024,
      exp: Date.now() - 1000,
    });
    expect(() => verifyLocalUploadToken(expiredToken)).toThrow(UnauthorizedError);
  });

  it('createPresignedUpload falls back to local signed endpoints when S3 is unconfigured', async () => {
    const result = await createPresignedUpload(workspaceId, memberId, {
      channelId,
      fileName: 'diagram.png',
      mimeType: 'image/png',
      size: 2048,
    });

    expect(result.storage).toBe('local');
    expect(result.method).toBe('PUT');
    expect(result.uploadUrl).toContain('/api/v1/uploads/local/');
    expect(result.publicUrl).toContain('/api/v1/uploads/files/');
    expect(result.publicUrl).toContain('?sig=');

    const token = result.uploadUrl.split('/api/v1/uploads/local/')[1] ?? '';
    await saveLocalUpload(token, Buffer.from('png-binary'));
    expect(fsMock.writeFile).toHaveBeenCalledTimes(2);
  });

  it('readLocalUpload rejects cross-workspace access when reading without signature', async () => {
    const key = `${workspaceId}/${channelId}/asset.png`;
    await expect(
      readLocalUpload(key, { workspaceId: '550e8400-e29b-41d4-a716-446655440099' }),
    ).rejects.toThrow(ForbiddenError);
  });
});
