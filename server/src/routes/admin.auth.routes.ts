import { Router, Request, Response } from 'express';
import { 
  ADMIN_COOKIE_NAME,
  checkAdminRateLimit, 
  recordFailedAdminAttempt, 
  clearAdminRateLimit, 
  verifyAdminCredentials, 
  issueAdminToken, 
  requireAdminSession,
  AdminAuthenticatedRequest 
} from '../middleware/adminAuth.middleware';

export const adminAuthRouter = Router();

// Helper to extract client IP
function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || '127.0.0.1';
}

/**
 * POST /api/admin/login
 * Strictly verifies Admin Name, Password, and Secret Key.
 * Rejects with identical generic errors to prevent enumeration or field probing.
 * Rate limited to 5 attempts per 15 minutes with a 30-minute progressive lockout.
 */
adminAuthRouter.post('/login', async (req: Request, res: Response): Promise<void> => {
  const clientIp = getClientIp(req);

  // 1. Check IP rate limit and lockout status
  const rateLimitStatus = checkAdminRateLimit(clientIp);
  if (!rateLimitStatus.allowed) {
    const minutesLeft = Math.ceil(rateLimitStatus.remainingLockoutMs / (60 * 1000));
    res.status(429).json({
      success: false,
      message: `Too many failed attempts. Account locked. Try again in ${minutesLeft} minutes.`
    });
    return;
  }

  try {
    const { adminName, password, secretKey } = req.body;

    // All three credentials must be provided
    if (!adminName || !password || !secretKey) {
      await recordFailedAdminAttempt(clientIp, String(adminName || ''));
      res.status(401).json({
        success: false,
        message: 'Invalid credentials. All admin fields are required.'
      });
      return;
    }

    // 2. Constant-time validation against environment hashes
    const verification = await verifyAdminCredentials(
      String(adminName).trim(),
      String(password),
      String(secretKey)
    );

    if (!verification.success) {
      const lockoutMs = await recordFailedAdminAttempt(clientIp, String(adminName).trim());
      if (lockoutMs > 0) {
        res.status(429).json({
          success: false,
          message: 'Too many failed attempts. Account locked for 30 minutes.'
        });
        return;
      }

      res.status(401).json({
        success: false,
        message: 'Invalid credentials. Please verify your admin credentials.'
      });
      return;
    }

    // 3. Success: Reset rate limit and issue secure admin session
    clearAdminRateLimit(clientIp);
    const token = issueAdminToken(String(adminName).trim());

    const isProduction = process.env.NODE_ENV === 'production';
    const twoHoursInMs = 2 * 60 * 60 * 1000;

    // Set httpOnly, Secure, SameSite=Strict cookie
    res.cookie(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: twoHoursInMs,
      path: '/'
    });

    console.log(`[SECURITY AUDIT] 👑 Platform Owner logged in successfully: ${adminName} from IP: ${clientIp}`);

    res.json({
      success: true,
      message: 'Admin session established successfully.',
      data: {
        adminName: String(adminName).trim(),
        role: 'OWNER',
        expiresIn: 7200, // 2 hours in seconds
        token // Provided for client environments where cookies are restricted
      }
    });
  } catch (err: any) {
    console.error('[Admin Auth Error]', err);
    res.status(500).json({
      success: false,
      message: 'Authentication service encountered an error.'
    });
  }
});

/**
 * POST /api/admin/logout
 * Clears the admin session cookie and terminates access.
 */
adminAuthRouter.post('/logout', (req: Request, res: Response) => {
  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/'
  });

  res.json({
    success: true,
    message: 'Admin session logged out successfully.'
  });
});

/**
 * GET /api/admin/session
 * Verifies if the client has an active, valid admin session.
 */
adminAuthRouter.get('/session', requireAdminSession, (req: AdminAuthenticatedRequest, res: Response) => {
  res.json({
    success: true,
    authenticated: true,
    data: {
      adminName: req.admin?.adminName,
      role: 'OWNER',
      issuedAt: req.admin?.issuedAt
    }
  });
});
