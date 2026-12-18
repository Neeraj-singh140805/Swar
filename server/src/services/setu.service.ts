import { z } from 'zod';
import { db } from '../db/database';
import { setuRepo } from '../db/setuRepository';
import { LLMFactory } from './llm/llmFactory';
import { LLMMessage, LLMToolDefinition } from './llm/llmProvider.interface';
import { AudioAnalysisService } from './audioAnalysis.service';
import { SWAR_PLATFORM_KNOWLEDGE } from './platformKnowledge';

// In-memory fallback cache for development/offline mode when PostgreSQL socket is not connected
const fallbackPendingActions = new Map<string, {
  id: string;
  userId: string;
  conversationId: string;
  actionType: string;
  actionPayload: any;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'EXPIRED';
  expiresAt: Date;
  idempotencyKey?: string;
}>();

// Zod validation schemas for SETU Tools
export const searchMusiciansSchema = z.object({
  query: z.string().optional().default(''),
  profession: z.string().optional().default('ALL'),
  genre: z.string().optional().default('ALL'),
  location: z.string().optional().default('ALL'),
  language: z.string().optional().default('ALL'),
  remoteOnly: z.boolean().optional().default(false)
});

export const draftCollabSchema = z.object({
  recipientUsername: z.string().min(1, 'Recipient username is required'),
  projectTitle: z.string().min(3, 'Project title must be at least 3 characters'),
  projectConcept: z.string().min(5, 'Project concept must be at least 5 characters'),
  targetGenre: z.string().min(2, 'Target genre is required'),
  roleRequested: z.string().min(2, 'Requested role is required'),
  collaborationType: z.enum(['REMOTE', 'IN_STUDIO', 'HYBRID']).default('REMOTE'),
  compensationType: z.enum(['ROYALTY_SPLIT', 'PAID', 'UNPAID_PASSION', 'REVENUE_SHARE']).default('ROYALTY_SPLIT'),
  budget: z.string().optional(),
  timeline: z.string().optional(),
  expectedContribution: z.string().optional()
});

export const SETU_TOOLS: LLMToolDefinition[] = [
  {
    name: 'search_musicians',
    description: 'Searches the SWAR musician collective for artists by profession, genre, location, language, and search query.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Free-text search query, e.g. "hindi vocalist", "indie drummer"' },
        profession: { type: 'string', description: 'Primary profession, e.g. "Vocalist", "Music Producer", "Lyricist", "Guitarist"' },
        genre: { type: 'string', description: 'Musical genre, e.g. "Sufi", "Indie Pop", "Hindustani Classical", "Rock"' },
        location: { type: 'string', description: 'City or country, e.g. "Mumbai", "Delhi", "Bengaluru"' },
        language: { type: 'string', description: 'Language, e.g. "Hindi", "Urdu", "Punjabi", "English"' },
        remoteOnly: { type: 'boolean', description: 'Whether to restrict to artists open to remote collaboration' }
      }
    }
  },
  {
    name: 'draft_collaboration_proposal',
    description: 'Drafts a structured collaboration proposal for an artist in the collective. NOTE: This creates a pending action card for the user to review and confirm; it does NOT send immediately.',
    parameters: {
      type: 'object',
      properties: {
        recipientUsername: { type: 'string', description: 'The unique SWAR username of the recipient musician' },
        projectTitle: { type: 'string', description: 'Title of the collaborative musical project' },
        projectConcept: { type: 'string', description: 'Concept, story, and sonic vision for the track' },
        targetGenre: { type: 'string', description: 'Primary genre of the project' },
        roleRequested: { type: 'string', description: 'Role requested from the collaborator (e.g. Vocalist, Lyricist)' },
        collaborationType: { type: 'string', enum: ['REMOTE', 'IN_STUDIO', 'HYBRID'] },
        compensationType: { type: 'string', enum: ['ROYALTY_SPLIT', 'PAID', 'UNPAID_PASSION', 'REVENUE_SHARE'] },
        budget: { type: 'string', description: 'Proposed budget or split details (e.g. "50/50 Master Split", "₹15,000")' },
        timeline: { type: 'string', description: 'Expected completion timeline (e.g. "3 weeks")' },
        expectedContribution: { type: 'string', description: 'Specific deliverables requested (e.g. 24-bit 48kHz vocal stems)' }
      },
      required: ['recipientUsername', 'projectTitle', 'projectConcept', 'targetGenre', 'roleRequested']
    }
  }
];

export interface SetuStreamContext {
  userId: string;
  userEmail: string;
  username: string;
  fullName: string;
  conversationId?: string;
}

export class SetuService {
  /**
   * Orchestrates streaming conversation with SETU
   */
  public static async *chatStream(
    userMessage: string,
    context: SetuStreamContext,
    audioAttachmentPath?: string,
    signal?: AbortSignal
  ): AsyncGenerator<{ event: string; data: any }, void, unknown> {
    const user = {
      id: context.userId,
      email: context.userEmail,
      username: context.username,
      fullName: context.fullName
    };

    // 1. Get or create conversation
    let conversationId = context.conversationId;
    let pastMessages: Array<{ role: string; content: string }> = [];

    try {
      if (conversationId) {
        const conv = await setuRepo.getConversation(user.id, conversationId);
        if (!conv) {
          conversationId = undefined;
        } else {
          const msgs = await setuRepo.getMessages(user.id, conversationId);
          pastMessages = msgs.map(m => ({ role: m.role.toLowerCase(), content: m.content }));
        }
      }

      if (!conversationId) {
        const titleSnippet = userMessage.slice(0, 40).trim() || 'Musical Collaboration';
        const newConv = await setuRepo.createConversation(user.id, titleSnippet);
        conversationId = newConv.id;
      }

      // Persist user message in DB
      await setuRepo.addMessage({
        conversationId,
        userId: user.id,
        role: 'USER' as any,
        content: userMessage
      });
    } catch (dbErr) {
      if (!conversationId) {
        conversationId = `temp_conv_${Date.now()}`;
      }
    }

    // 2. Build system prompt including platform knowledge and user context
    const systemPrompt = `You are SETU (सेतु), the intelligent AI music collaboration assistant for the SWAR music collective.
${SWAR_PLATFORM_KNOWLEDGE}

CURRENT USER CONTEXT:
- Name: ${user.fullName} (@${user.username})
- User ID: ${user.id}

INSTRUCTIONS:
1. Speak with warmth, deep musical empathy, and artistic respect.
2. For artist searches, execute the \`search_musicians\` tool with appropriate criteria.
3. For collaboration proposals, use the \`draft_collaboration_proposal\` tool. Always emphasize that proposals are drafted as review cards and require explicit human confirmation.
4. For songwriting, provide vivid imagery, evocative rhyming schemes, and clear structure (Mukhda, Antara, Chorus, Bridge).
5. For audio questions, explain stem standards (24-bit 48kHz WAV, -6dB headroom) and scientific uncertainty in automated BPM/key detection.
`;

    // 3. Assemble LLM conversation context
    const llmMessages: LLMMessage[] = [
      { role: 'system', content: systemPrompt }
    ];

    // Append past messages (keep last 8 turns)
    const recentPast = pastMessages.slice(-8);
    for (const msg of recentPast) {
      const role = msg.role === 'assistant' ? 'assistant' : msg.role === 'tool' ? 'tool' : 'user';
      llmMessages.push({ role, content: msg.content });
    }

    // Append latest user message
    llmMessages.push({ role: 'user', content: userMessage });

    const provider = LLMFactory.getProvider();
    let accumulatedAssistantText = '';
    let executedToolCalls: Array<{ toolName: string; result: any; pendingAction?: any }> = [];

    try {
      // First generation pass
      const stream = provider.streamChat(llmMessages, SETU_TOOLS, { signal });

      for await (const chunk of stream) {
        if (signal?.aborted) return;

        if (chunk.type === 'token') {
          accumulatedAssistantText += chunk.content;
          yield { event: 'token', data: { content: chunk.content } };
        } else if (chunk.type === 'tool_call') {
          const { id, name, arguments: args } = chunk.toolCall;
          yield { event: 'tool_start', data: { toolName: name, toolCallId: id } };

          // Execute tool
          const toolExecResult = await this.executeTool(name, args, user, conversationId);
          executedToolCalls.push({
            toolName: name,
            result: toolExecResult.result,
            pendingAction: toolExecResult.pendingAction
          });

          yield {
            event: 'tool_result',
            data: {
              toolName: name,
              toolCallId: id,
              data: toolExecResult.result
            }
          };

          if (toolExecResult.pendingAction) {
            yield {
              event: 'pending_action',
              data: toolExecResult.pendingAction
            };
          }

          // Append tool execution to conversation for second LLM pass
          llmMessages.push({
            role: 'assistant',
            content: '',
            toolCalls: [chunk.toolCall]
          });

          llmMessages.push({
            role: 'tool',
            name,
            toolCallId: id,
            content: JSON.stringify(toolExecResult.result)
          });

          // Second pass: let model explain tool result
          const followUpStream = provider.streamChat(llmMessages, undefined, { signal });
          for await (const followUpChunk of followUpStream) {
            if (signal?.aborted) return;
            if (followUpChunk.type === 'token') {
              accumulatedAssistantText += followUpChunk.content;
              yield { event: 'token', data: { content: followUpChunk.content } };
            }
          }
        } else if (chunk.type === 'error') {
          yield { event: 'error', data: { message: chunk.error } };
        }
      }

      // Persist assistant response in DB
      let assistantMsgId = `msg_${Date.now()}`;
      try {
        if (conversationId && accumulatedAssistantText) {
          const saved = await setuRepo.addMessage({
            conversationId,
            userId: user.id,
            role: 'ASSISTANT' as any,
            content: accumulatedAssistantText,
            toolCalls: executedToolCalls.length > 0 ? { tools: executedToolCalls } : undefined
          });
          assistantMsgId = saved.id;
        }
      } catch {
        // Continue even if DB write fails
      }

      yield {
        event: 'done',
        data: {
          conversationId,
          messageId: assistantMsgId,
          timestamp: new Date().toISOString()
        }
      };

    } catch (err: any) {
      if (err.name === 'AbortError') return;
      yield { event: 'error', data: { message: err.message || 'Error communicating with SETU assistant.' } };
    }
  }

  /**
   * Executes structured tool calls with parameter validation
   */
  private static async executeTool(
    name: string,
    rawArgs: any,
    user: { id: string; username: string; fullName: string },
    conversationId?: string
  ): Promise<{ result: any; pendingAction?: any }> {
    switch (name) {
      case 'search_musicians': {
        const validated = searchMusiciansSchema.safeParse(rawArgs);
        if (!validated.success) {
          return { result: { success: false, error: validated.error.message } };
        }

        // 1. Initial pass: strict match
        let queryRes = db.getMusicians({
          query: validated.data.query,
          profession: validated.data.profession,
          genre: validated.data.genre,
          location: validated.data.location,
          language: validated.data.language,
          remoteOnly: validated.data.remoteOnly
        });

        let musicians = queryRes.profiles || [];
        let matches = musicians.filter(m => m.userId !== user.id);

        // 2. If no matches and a query string was passed, retry with structured filters only
        if (matches.length === 0 && validated.data.query) {
          queryRes = db.getMusicians({
            query: '',
            profession: validated.data.profession,
            genre: validated.data.genre,
            location: validated.data.location,
            language: validated.data.language,
            remoteOnly: false
          });
          matches = (queryRes.profiles || []).filter(m => m.userId !== user.id);
        }

        // 3. If still no matches, relax genre restriction while matching profession
        if (matches.length === 0 && validated.data.profession && validated.data.profession !== 'ALL') {
          queryRes = db.getMusicians({
            query: '',
            profession: validated.data.profession,
            genre: 'ALL',
            location: 'ALL',
            language: 'ALL',
            remoteOnly: false
          });
          matches = (queryRes.profiles || []).filter(m => m.userId !== user.id);
        }

        // 4. If still no matches, present active creative collective members
        if (matches.length === 0) {
          queryRes = db.getMusicians({ query: '', profession: 'ALL', genre: 'ALL', location: 'ALL', language: 'ALL' });
          matches = (queryRes.profiles || []).filter(m => m.userId !== user.id);
        }

        // Format artist cards
        const artistCards = matches
          .slice(0, 6)
          .map(m => ({
            id: m.id,
            userId: m.userId,
            username: m.username,
            fullName: m.fullName,
            primaryProfession: m.primaryProfession,
            city: m.city,
            country: m.country,
            genres: m.genres,
            avatarUrl: m.avatarUrl,
            audioPreview: m.portfolio?.find(p => p.type === 'AUDIO' && p.url)?.url || null,
            bioSnippet: m.bio ? m.bio.slice(0, 100) + '...' : ''
          }));

        return {
          result: {
            success: true,
            totalFound: artistCards.length,
            results: artistCards
          }
        };
      }

      case 'draft_collaboration_proposal': {
        const validated = draftCollabSchema.safeParse(rawArgs);
        if (!validated.success) {
          return { result: { success: false, error: validated.error.message } };
        }

        const data = validated.data;
        const recipient = db.getMusicianByUsername(data.recipientUsername);
        if (!recipient) {
          return {
            result: {
              success: false,
              error: `Musician with username '@${data.recipientUsername}' could not be found in the SWAR collective.`
            }
          };
        }

        if (recipient.userId === user.id) {
          return {
            result: {
              success: false,
              error: 'You cannot send a collaboration proposal to your own profile.'
            }
          };
        }

        // Prepare pending action with 15-minute expiration
        const pendingPayload = {
          recipientId: recipient.userId,
          recipientUsername: recipient.username,
          recipientFullName: recipient.fullName,
          recipientProfession: recipient.primaryProfession,
          projectTitle: data.projectTitle,
          projectConcept: data.projectConcept,
          targetGenre: data.targetGenre,
          roleRequested: data.roleRequested,
          collaborationType: data.collaborationType,
          compensationType: data.compensationType,
          budget: data.budget || '50% Master / 50% Publishing',
          timeline: data.timeline || '3 weeks',
          expectedContribution: data.expectedContribution || 'Audio stems and co-writing'
        };

        const actionId = `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const idempotencyKey = `idemp_${Date.now()}_${actionId}`;
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

        try {
          if (conversationId && !conversationId.startsWith('temp_')) {
            const dbAction = await setuRepo.createPendingAction({
              userId: user.id,
              conversationId,
              actionType: 'SEND_COLLABORATION_PROPOSAL' as any,
              payload: pendingPayload,
              idempotencyKey,
              ttlMinutes: 15
            });
            if (dbAction) {
              return {
                result: {
                  success: true,
                  message: `Proposal to @${recipient.username} has been drafted. Review and confirm to dispatch.`,
                  pendingActionId: dbAction.id,
                  details: pendingPayload
                },
                pendingAction: {
                  id: dbAction.id,
                  actionType: dbAction.actionType,
                  status: dbAction.status,
                  expiresAt: dbAction.expiresAt.toISOString(),
                  idempotencyKey: dbAction.idempotencyKey,
                  proposal: pendingPayload
                }
              };
            }
          }
        } catch {
          // If database is unavailable, continue with in-memory fallback
        }

        // Fallback storage
        fallbackPendingActions.set(actionId, {
          id: actionId,
          userId: user.id,
          conversationId: conversationId || 'temp_conv',
          actionType: 'SEND_COLLABORATION_PROPOSAL',
          actionPayload: pendingPayload,
          status: 'PENDING',
          expiresAt,
          idempotencyKey
        });

        const actionCard = {
          id: actionId,
          actionType: 'SEND_COLLABORATION_PROPOSAL',
          status: 'PENDING',
          expiresAt: expiresAt.toISOString(),
          idempotencyKey,
          proposal: pendingPayload
        };

        return {
          result: {
            success: true,
            message: `Proposal to @${recipient.username} has been drafted. Review and confirm to dispatch.`,
            pendingActionId: actionCard.id,
            details: pendingPayload
          },
          pendingAction: actionCard
        };
      }

      default:
        return { result: { success: false, error: `Unknown tool '${name}'` } };
    }
  }

  /**
   * Confirms a consequential pending action and creates the actual database records
   */
  public static async confirmPendingAction(actionId: string, userId: string, idempotencyKey?: string) {
    let actionPayload: any = null;
    let actionType: string = 'SEND_COLLABORATION_PROPOSAL';

    // 1. Try DB first
    try {
      const dbAction = await setuRepo.getPendingAction(userId, actionId);
      if (dbAction) {
        if (dbAction.status === 'CONFIRMED') {
          throw new Error('Action is already confirmed.');
        }
        if (dbAction.status !== 'PENDING') {
          throw new Error(`Action is already ${dbAction.status.toLowerCase()}.`);
        }
        if (dbAction.expiresAt < new Date()) {
          throw new Error('This proposal action has expired. Please ask SETU to draft a fresh proposal.');
        }

        const confirmRes = await setuRepo.confirmPendingAction(userId, actionId, dbAction.idempotencyKey);
        if (confirmRes.isAlreadyConfirmed) {
          throw new Error('Action is already confirmed.');
        }
        actionPayload = dbAction.payload;
        actionType = dbAction.actionType;
      }
    } catch (dbErr: any) {
      if (dbErr.message?.includes('already confirmed')) {
        throw dbErr;
      }
      // If DB error, proceed to check fallback cache
    }

    // 2. If not found in DB, check fallback
    if (!actionPayload) {
      const fallback = fallbackPendingActions.get(actionId);
      if (!fallback || fallback.userId !== userId) {
        throw new Error('Pending action not found or access denied.');
      }
      if (fallback.status === 'CONFIRMED') {
        throw new Error('Action is already confirmed.');
      }
      if (fallback.status !== 'PENDING') {
        throw new Error(`Action is already ${fallback.status.toLowerCase()}.`);
      }
      if (fallback.expiresAt < new Date()) {
        fallback.status = 'EXPIRED';
        throw new Error('This proposal action has expired. Please ask SETU to draft a fresh proposal.');
      }

      fallback.status = 'CONFIRMED';
      actionPayload = fallback.actionPayload;
      actionType = fallback.actionType;
    }

    // Consequential Action Execution: Send Collaboration Request
    if (actionType === 'SEND_COLLABORATION_PROPOSAL') {
      const createdCollab = await db.createCollabRequestAsync({
        senderId: userId,
        recipientId: actionPayload.recipientId,
        projectTitle: actionPayload.projectTitle,
        projectConcept: actionPayload.projectConcept,
        targetGenre: actionPayload.targetGenre,
        roleRequested: actionPayload.roleRequested,
        collaborationType: actionPayload.collaborationType,
        compensationType: actionPayload.compensationType,
        budget: actionPayload.budget,
        timeline: actionPayload.timeline,
        expectedContribution: actionPayload.expectedContribution
      });

      // Send platform notification to recipient
      db.createNotification({
        userId: actionPayload.recipientId,
        type: 'COLLAB_RECEIVED',
        title: 'New Collaboration Proposal via SETU',
        message: `${actionPayload.projectTitle} - collaboration request received.`,
        link: '/dashboard/collaborations'
      });

      return {
        success: true,
        message: `Collaboration request successfully sent to @${actionPayload.recipientUsername}!`,
        collaboration: createdCollab
      };
    }

    throw new Error(`Unsupported action type: ${actionType}`);
  }
}
