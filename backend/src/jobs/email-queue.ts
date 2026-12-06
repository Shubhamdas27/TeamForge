import { Queue, Worker, type Job } from 'bullmq';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export const EMAIL_QUEUE_NAME = 'teamforge-email-notifications';

export interface EmailNotificationJobData {
  to: readonly string[];
  subject: string;
  html: string;
  text: string;
}

export type EmailSenderFn = (input: EmailNotificationJobData) => Promise<void>;

let emailQueue: Queue<EmailNotificationJobData> | null = null;
let emailWorker: Worker<EmailNotificationJobData> | null = null;
let registeredSender: EmailSenderFn | null = null;

export function registerEmailSender(sender: EmailSenderFn): void {
  registeredSender = sender;
}

function getOrCreateEmailQueue(): Queue<EmailNotificationJobData> | null {
  if (!env.REDIS_URL || env.NODE_ENV === 'test') {
    return null;
  }

  if (!emailQueue) {
    emailQueue = new Queue<EmailNotificationJobData>(EMAIL_QUEUE_NAME, {
      connection: {
        url: env.REDIS_URL,
        maxRetriesPerRequest: null,
      },
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: 100,
        removeOnFail: 200,
      },
    });
  }

  return emailQueue;
}

export function startNotificationWorkers(sender: EmailSenderFn): void {
  registerEmailSender(sender);

  if (!env.REDIS_URL || env.NODE_ENV === 'test' || emailWorker) {
    return;
  }

  emailWorker = new Worker<EmailNotificationJobData>(
    EMAIL_QUEUE_NAME,
    async (job: Job<EmailNotificationJobData>) => {
      if (registeredSender) {
        await registeredSender(job.data);
      }
    },
    {
      connection: {
        url: env.REDIS_URL,
        maxRetriesPerRequest: null,
      },
      concurrency: 5,
    },
  );

  emailWorker.on('failed', (job, error) => {
    logger.warn(
      { err: error, jobId: job?.id, subject: job?.data.subject },
      'BullMQ email notification job failed',
    );
  });
}

export async function stopNotificationWorkers(): Promise<void> {
  if (emailWorker) {
    await emailWorker.close();
    emailWorker = null;
  }
  if (emailQueue) {
    await emailQueue.close();
    emailQueue = null;
  }
}

export async function enqueueEmailNotification(
  data: EmailNotificationJobData,
  fallbackSender: EmailSenderFn,
): Promise<'queued' | 'direct'> {
  if (data.to.length === 0) {
    return 'direct';
  }

  const queue = getOrCreateEmailQueue();
  if (!queue) {
    await fallbackSender(data);
    return 'direct';
  }

  try {
    await queue.add('send-email', data);
    return 'queued';
  } catch (error) {
    logger.warn({ err: error, subject: data.subject }, 'BullMQ enqueue failed; sending directly');
    await fallbackSender(data);
    return 'direct';
  }
}
