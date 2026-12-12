import { Router, type NextFunction, type Request, type Response } from 'express';
import { postMessageSchema, threadParamsSchema, type ThreadType } from '@creefi/shared-types';
import { requireAuth } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';
import { validateBody, validateParams } from '../middleware/validate';
import {
  listMessages,
  postMessage,
  threadContactState,
  threadHeader,
} from '../services/messaging';

/**
 * Chat — one router for both sides. CLAUDE.md Section 5 specifies the same gate
 * for the brand and creator routes, so they are the same route: a single
 * implementation cannot drift from itself.
 *
 * Access is decided entirely inside the messaging service, which calls
 * assertCanChat: the thread must be unlocked (Section 6.5) and the caller must
 * be one of its two parties. Role alone grants nothing here, and an admin is
 * not a party to anyone's conversation.
 */
export const chatRouter = Router();

const chatParties = [requireAuth, requireRole('brand', 'creator')] as const;

const params = (req: Request) =>
  req.params as unknown as { threadType: ThreadType; threadId: string };

chatRouter.get(
  '/chat/:threadType/:threadId/messages',
  ...chatParties,
  validateParams(threadParamsSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { threadType, threadId } = params(req);
      const { messages, parties } = await listMessages(threadType, threadId, req.user!);
      const [header, contactState] = await Promise.all([
        threadHeader(parties),
        threadContactState(threadType, threadId, parties, req.user!),
      ]);

      res.json({ messages, ...header, contactState });
    } catch (err) {
      next(err);
    }
  },
);

chatRouter.post(
  '/chat/:threadType/:threadId/messages',
  ...chatParties,
  validateParams(threadParamsSchema),
  validateBody(postMessageSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { threadType, threadId } = params(req);
      const message = await postMessage(
        threadType,
        threadId,
        req.user!,
        (req.body as { text: string }).text,
      );

      res.status(201).json({ message });
    } catch (err) {
      next(err);
    }
  },
);
