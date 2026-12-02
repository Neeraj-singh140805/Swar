import { Router, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { requireAuth, optionalAuth, AuthenticatedRequest } from '../middleware/auth.middleware';
import { SetuService } from '../services/setu.service';
import { setuRepo } from '../db/setuRepository';
import { AudioAnalysisService } from '../services/audioAnalysis.service';

export const setuRouter = Router();

// 1. Streaming chat endpoint (POST-based SSE)
setuRouter.post('/chat/stream', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  const { message, conversationId, audioAttachmentPath } = req.body;

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    res.status(400).json({ success: false, message: 'Message content is required.' });
    return;
  }

  // Set SSE response headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const abortController = new AbortController();
  // Abort only when client connection terminates before response ends
  res.on('close', () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  });

  const currentUser = req.user || {
    id: 'guest_' + (req.ip?.replace(/[^a-zA-Z0-9]/g, '') || 'musician'),
    email: 'guest@swar.music',
    username: 'guest',
    fullName: 'Guest Musician',
    role: 'USER' as any
  };

  const context = {
    userId: currentUser.id,
    userEmail: currentUser.email,
    username: currentUser.username,
    fullName: currentUser.fullName,
    conversationId
  };

  try {
    const generator = SetuService.chatStream(
      message.trim(),
      context,
      audioAttachmentPath,
      abortController.signal
    );

    for await (const chunk of generator) {
      if (abortController.signal.aborted) break;
      res.write(`event: ${chunk.event}\ndata: ${JSON.stringify(chunk.data)}\n\n`);
      (res as any).flush?.();
    }

    res.end();
  } catch (err: any) {
    console.error('[SETU Stream Error]', err);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: err.message || 'Stream processing failed' });
    } else {
      res.write(`event: error\ndata: ${JSON.stringify({ message: err.message || 'Stream error occurred' })}\n\n`);
      res.end();
    }
  }
});

// 2. List user's conversations
setuRouter.get('/conversations', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id || 'guest_user';
    const conversations = await setuRepo.getUserConversations(userId);
    res.json({
      success: true,
      data: conversations || []
    });
  } catch (err: any) {
    res.json({ success: true, data: [] });
  }
});

// 3. Get single conversation with full messages
setuRouter.get('/conversations/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const conversation = await setuRepo.getConversation(req.user!.id, req.params.id);
    if (!conversation) {
      res.status(404).json({ success: false, message: 'Conversation not found or access denied.' });
      return;
    }
    const messages = await setuRepo.getMessages(req.user!.id, req.params.id);
    res.json({
      success: true,
      data: {
        ...conversation,
        messages: messages || []
      }
    });
  } catch (err: any) {
    if (err.name === 'DatabaseUnavailableError') {
      res.status(503).json({ success: false, message: 'SETU persistence service is currently unavailable.' });
      return;
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

// 4. Delete a conversation
setuRouter.delete('/conversations/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const deleted = await setuRepo.deleteConversation(req.user!.id, req.params.id);
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Conversation not found or access denied.' });
      return;
    }
    res.json({ success: true, message: 'Conversation deleted successfully.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 5. Consequential Action: Confirm and Send Collaboration Proposal
setuRouter.post('/actions/:actionId/confirm', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const { actionId } = req.params;
  const { idempotencyKey } = req.body;

  try {
    const result = await SetuService.confirmPendingAction(actionId, req.user!.id, idempotencyKey);
    res.json({
      success: true,
      message: result.message,
      data: result.collaboration
    });
  } catch (err: any) {
    res.status(400).json({
      success: false,
      message: err.message || 'Failed to confirm action.'
    });
  }
});

// 6. Audio Analysis Endpoint
setuRouter.post('/analyze-audio', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { filename, audioBase64 } = req.body;

    if (!filename || !audioBase64) {
      res.status(400).json({
        success: false,
        message: 'Both filename and audioBase64 data are required for analysis.'
      });
      return;
    }

    const tempDir = process.env.VERCEL
      ? path.join('/tmp', 'swar-uploads', 'temp_audio')
      : path.resolve(__dirname, '../../uploads/temp_audio');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const safeExt = path.extname(filename).toLowerCase();
    const tempFilePath = path.join(tempDir, `audio_${Date.now()}_${Math.random().toString(36).slice(2, 7)}${safeExt}`);

    // Decode base64
    const buffer = Buffer.from(audioBase64, 'base64');
    fs.writeFileSync(tempFilePath, buffer);

    try {
      const result = await AudioAnalysisService.analyze(tempFilePath);
      res.json(result);
    } finally {
      // Clean up temporary file
      if (fs.existsSync(tempFilePath)) {
        try { fs.unlinkSync(tempFilePath); } catch {}
      }
    }
  } catch (err: any) {
    console.error('[Audio Analysis Error]', err);
    res.status(500).json({
      success: false,
      error: `Analysis failed: ${err.message}`
    });
  }
});
