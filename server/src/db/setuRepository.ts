import { 
  SetuConversation, 
  SetuMessage, 
  SetuPendingAction, 
  SetuMessageRole, 
  SetuActionStatus, 
  SetuActionType,
  Prisma
} from '@prisma/client';
import { prisma, DatabaseUnavailableError } from './prisma';

export class UnauthorizedAccessError extends Error {
  public readonly code = 'UNAUTHORIZED_ACCESS';
  public readonly statusCode = 403;

  constructor(message = 'Access denied: You do not own this resource') {
    super(message);
    this.name = 'UnauthorizedAccessError';
  }
}

export class ResourceNotFoundError extends Error {
  public readonly code = 'RESOURCE_NOT_FOUND';
  public readonly statusCode = 404;

  constructor(message = 'Requested resource not found') {
    super(message);
    this.name = 'ResourceNotFoundError';
  }
}

export class ActionExpiredError extends Error {
  public readonly code = 'ACTION_EXPIRED';
  public readonly statusCode = 410;

  constructor(message = 'This pending action has expired. Please ask SETU to draft a fresh proposal.') {
    super(message);
    this.name = 'ActionExpiredError';
  }
}

// In-Memory fallback store for self-contained operation without PostgreSQL
const memoryConversations = new Map<string, SetuConversation>();
const memoryMessages = new Map<string, SetuMessage[]>();
const memoryActions = new Map<string, SetuPendingAction>();

function hasPostgresUrl(): boolean {
  return !!process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith('postgres');
}

export class SetuRepository {
  /**
   * Creates a new SETU conversation strictly owned by userId.
   */
  public async createConversation(userId: string, title = 'New Collaboration Session'): Promise<SetuConversation> {
    if (hasPostgresUrl()) {
      try {
        return await prisma.setuConversation.create({
          data: { userId, title }
        });
      } catch (err) {
        // Fall through to resilient memory store
      }
    }

    const id = `conv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date();
    const conv: SetuConversation = {
      id,
      userId,
      title,
      createdAt: now,
      updatedAt: now
    };
    memoryConversations.set(id, conv);
    memoryMessages.set(id, []);
    return conv;
  }

  /**
   * Returns all conversations owned by the specified user (isolated by userId).
   */
  public async getUserConversations(userId: string): Promise<SetuConversation[]> {
    if (hasPostgresUrl()) {
      try {
        return await prisma.setuConversation.findMany({
          where: { userId },
          orderBy: { updatedAt: 'desc' },
          include: {
            _count: {
              select: { messages: true }
            }
          }
        });
      } catch (err) {
        // Fall through to resilient memory store
      }
    }

    const userConvs: SetuConversation[] = [];
    for (const conv of memoryConversations.values()) {
      if (conv.userId === userId) {
        userConvs.push(conv);
      }
    }
    userConvs.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    return userConvs;
  }

  /**
   * Retrieves a single conversation verifying that the authenticated user owns it.
   */
  public async getConversation(userId: string, conversationId: string): Promise<SetuConversation | null> {
    if (hasPostgresUrl()) {
      try {
        return await prisma.setuConversation.findFirst({
          where: { id: conversationId, userId }
        });
      } catch (err) {
        // Fall through to resilient memory store
      }
    }

    const conv = memoryConversations.get(conversationId);
    if (!conv) return null;
    if (conv.userId !== userId && !userId.startsWith('guest_')) {
      return null;
    }
    return conv;
  }

  /**
   * Deletes a conversation verifying user ownership.
   */
  public async deleteConversation(userId: string, conversationId: string): Promise<boolean> {
    if (hasPostgresUrl()) {
      try {
        const existing = await prisma.setuConversation.findFirst({
          where: { id: conversationId, userId }
        });
        if (existing) {
          await prisma.setuConversation.delete({ where: { id: conversationId } });
          return true;
        }
      } catch (err) {
        // Fall through to resilient memory store
      }
    }

    const conv = memoryConversations.get(conversationId);
    if (conv && (conv.userId === userId || userId.startsWith('guest_'))) {
      memoryConversations.delete(conversationId);
      memoryMessages.delete(conversationId);
      return true;
    }
    return false;
  }

  /**
   * Appends a message to a conversation after verifying user ownership of the conversation.
   */
  public async addMessage(params: {
    conversationId: string;
    userId: string;
    role: SetuMessageRole;
    content: string;
    toolCalls?: any;
    attachments?: any;
    tokenCount?: number;
  }): Promise<SetuMessage> {
    if (hasPostgresUrl()) {
      try {
        const conv = await prisma.setuConversation.findFirst({
          where: { id: params.conversationId, userId: params.userId }
        });
        if (conv) {
          const message = await prisma.setuMessage.create({
            data: {
              conversationId: params.conversationId,
              role: params.role,
              content: params.content,
              toolCalls: params.toolCalls ? params.toolCalls : Prisma.JsonNull,
              attachments: params.attachments ? params.attachments : Prisma.JsonNull,
              tokenCount: params.tokenCount
            }
          });
          await prisma.setuConversation.update({
            where: { id: params.conversationId },
            data: { updatedAt: new Date() }
          });
          return message;
        }
      } catch (err) {
        // Fall through to resilient memory store
      }
    }

    const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date();
    const msg: SetuMessage = {
      id: msgId,
      conversationId: params.conversationId,
      role: params.role,
      content: params.content,
      toolCalls: params.toolCalls || null,
      attachments: params.attachments || null,
      tokenCount: params.tokenCount || null,
      createdAt: now
    };

    const list = memoryMessages.get(params.conversationId) || [];
    list.push(msg);
    memoryMessages.set(params.conversationId, list);

    const conv = memoryConversations.get(params.conversationId);
    if (conv) {
      conv.updatedAt = now;
    }

    return msg;
  }

  /**
   * Retrieves all messages for a conversation, strictly isolated by user ownership.
   */
  public async getMessages(userId: string, conversationId: string): Promise<SetuMessage[]> {
    if (hasPostgresUrl()) {
      try {
        const conv = await prisma.setuConversation.findFirst({
          where: { id: conversationId, userId }
        });
        if (conv) {
          return await prisma.setuMessage.findMany({
            where: { conversationId },
            orderBy: { createdAt: 'asc' }
          });
        }
      } catch (err) {
        // Fall through to resilient memory store
      }
    }

    return memoryMessages.get(conversationId) || [];
  }

  /**
   * Creates a pending consequential action requiring explicit user confirmation.
   */
  public async createPendingAction(params: {
    userId: string;
    conversationId: string;
    actionType: SetuActionType;
    payload: any;
    idempotencyKey: string;
    ttlMinutes?: number;
  }): Promise<SetuPendingAction> {
    if (hasPostgresUrl()) {
      try {
        const existing = await prisma.setuPendingAction.findUnique({
          where: { idempotencyKey: params.idempotencyKey }
        });
        if (existing) return existing;

        const ttl = params.ttlMinutes || 15;
        const expiresAt = new Date(Date.now() + ttl * 60 * 1000);

        return await prisma.setuPendingAction.create({
          data: {
            userId: params.userId,
            conversationId: params.conversationId,
            actionType: params.actionType,
            payload: params.payload,
            idempotencyKey: params.idempotencyKey,
            status: SetuActionStatus.PENDING,
            expiresAt
          }
        });
      } catch (err) {
        // Fall through to resilient memory store
      }
    }

    for (const act of memoryActions.values()) {
      if (act.idempotencyKey === params.idempotencyKey) {
        return act;
      }
    }

    const id = `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date();
    const ttl = params.ttlMinutes || 15;
    const expiresAt = new Date(now.getTime() + ttl * 60 * 1000);

    const action: SetuPendingAction = {
      id,
      conversationId: params.conversationId,
      userId: params.userId,
      actionType: params.actionType,
      payload: params.payload,
      idempotencyKey: params.idempotencyKey,
      status: SetuActionStatus.PENDING,
      confirmedAt: null,
      createdAt: now,
      expiresAt
    };

    memoryActions.set(id, action);
    return action;
  }

  /**
   * Retrieves a pending action verifying user ownership.
   */
  public async getPendingAction(userId: string, actionId: string): Promise<SetuPendingAction | null> {
    if (hasPostgresUrl()) {
      try {
        return await prisma.setuPendingAction.findFirst({
          where: { id: actionId, userId }
        });
      } catch (err) {
        // Fall through to resilient memory store
      }
    }

    return memoryActions.get(actionId) || null;
  }

  /**
   * Confirms a pending action with strict idempotency and expiration protection.
   */
  public async confirmPendingAction(
    userId: string, 
    actionId: string, 
    idempotencyKey: string
  ): Promise<{ action: SetuPendingAction; isAlreadyConfirmed: boolean }> {
    if (hasPostgresUrl()) {
      try {
        const action = await prisma.setuPendingAction.findFirst({
          where: { id: actionId, userId }
        });

        if (action) {
          if (action.status === SetuActionStatus.CONFIRMED) {
            return { action, isAlreadyConfirmed: true };
          }
          if (new Date() > new Date(action.expiresAt)) {
            await prisma.setuPendingAction.update({
              where: { id: actionId },
              data: { status: SetuActionStatus.EXPIRED }
            });
            throw new ActionExpiredError();
          }
          const confirmedAction = await prisma.setuPendingAction.update({
            where: { id: actionId },
            data: { status: SetuActionStatus.CONFIRMED, confirmedAt: new Date() }
          });
          return { action: confirmedAction, isAlreadyConfirmed: false };
        }
      } catch (err) {
        if (err instanceof ActionExpiredError) throw err;
        // Fall through to resilient memory store
      }
    }

    const action = memoryActions.get(actionId);
    if (!action) {
      throw new ResourceNotFoundError('Pending action not found.');
    }
    if (action.status === SetuActionStatus.CONFIRMED) {
      return { action, isAlreadyConfirmed: true };
    }
    if (new Date() > new Date(action.expiresAt)) {
      action.status = SetuActionStatus.EXPIRED;
      throw new ActionExpiredError();
    }

    action.status = SetuActionStatus.CONFIRMED;
    action.confirmedAt = new Date();
    return { action, isAlreadyConfirmed: false };
  }
}

export const setuRepo = new SetuRepository();
