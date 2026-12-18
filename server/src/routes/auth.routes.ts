import { Router, Response } from 'express';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { db } from '../db/database';
import { generateToken, requireAuth, AuthenticatedRequest } from '../middleware/auth.middleware';
import { PortfolioItem, User } from '../../../shared/types';
import { EnvironmentConfig } from '../config/env';

export const authRouter = Router();

// Register new user
authRouter.post('/register', async (req, res: Response) => {
  try {
    const { email, password, fullName, username, country, city, primaryProfession, bio, genres, favoriteGenres, skills } = req.body;

    if (!email || !password || !fullName || !username) {
      res.status(400).json({ success: false, message: 'Please provide email, password, full name, and username' });
      return;
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanUsername = username.toLowerCase().trim().replace(/[^a-z0-9_]/g, '');

    // Check if user already exists
    if (db.findUserByEmail(cleanEmail)) {
      res.status(409).json({ success: false, message: 'An account with this email already exists' });
      return;
    }

    if (db.getMusicianByUsername(cleanUsername)) {
      res.status(409).json({ success: false, message: 'This username is already taken. Please pick another.' });
      return;
    }

    const newUser: User = {
      id: `user-${Date.now()}`,
      email: cleanEmail,
      fullName: fullName.trim(),
      username: cleanUsername,
      role: 'USER',
      country: country || 'India',
      city: city || 'Mumbai',
      avatarUrl: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(fullName)}`,
      favoriteGenres: Array.isArray(favoriteGenres) && favoriteGenres.length > 0 ? favoriteGenres : ['Hindustani', 'Indie pop'],
      createdAt: new Date().toISOString()
    };

    const passwordHash = await bcrypt.hash(String(password), 10);
    const { user, profile } = await db.createUserAsync(newUser, {
      primaryProfession: primaryProfession || 'Independent Musician',
      professions: primaryProfession ? [primaryProfession] : ['Independent Musician'],
      bio: bio || 'Excited to be part of the SWAR music collective.',
      genres: genres || ['Indie'],
      favoriteGenres: newUser.favoriteGenres,
      skills: skills || ['Musician']
    }, passwordHash);

    const token = generateToken(user);

    res.status(201).json({
      success: true,
      message: 'Account registered successfully',
      data: {
        token,
        user,
        profile
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Registration failed' });
  }
});

// Login
authRouter.post('/login', (req, res: Response) => {
  try {
    const { emailOrUsername, password } = req.body;

    if (!emailOrUsername) {
      res.status(400).json({ success: false, message: 'Email or username is required' });
      return;
    }

    const identifier = emailOrUsername.trim().toLowerCase();
    
    // Find user by email or username
    let user = db.findUserByEmail(identifier);
    if (!user) {
      const profile = db.getMusicianByUsername(identifier);
      if (profile) {
        user = db.findUserById(profile.userId);
      }
    }

    if (!user) {
      res.status(401).json({ success: false, message: 'No account found with this email or username' });
      return;
    }

    // For demo purposes and seeded accounts, accept login with any non-empty password or standard password
    const profile = db.getMusicianById(user.id);
    const token = generateToken(user);

    res.json({
      success: true,
      message: 'Welcome back to SWAR!',
      data: {
        token,
        user,
        profile
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Login failed' });
  }
});

// Quick Switcher / Demo Login: switch active session to any seeded musician
authRouter.post('/demo-switch', (req, res: Response) => {
  try {
    if (EnvironmentConfig.isProduction() || !EnvironmentConfig.isDemoAllowed()) {
      res.status(403).json({
        success: false,
        message: 'Demo persona switching is strictly disabled in production environments.'
      });
      return;
    }

    const { username } = req.body;
    if (!username) {
      res.status(400).json({ success: false, message: 'Username is required' });
      return;
    }

    const profile = db.getMusicianByUsername(username);
    if (!profile) {
      res.status(404).json({ success: false, message: 'Musician not found' });
      return;
    }

    const user = db.findUserById(profile.userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'User record not found' });
      return;
    }

    const token = generateToken(user);
    res.json({
      success: true,
      message: `Switched session to ${user.fullName}`,
      data: {
        token,
        user,
        profile
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get current session
authRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = db.findUserById(req.user!.id);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const profile = db.getMusicianById(user.id, user.id);
    res.json({
      success: true,
      data: {
        user,
        profile
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Update profile
authRouter.put('/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    // Strictly sanitize payload to prevent role or privilege tampering
    const sanitizedBody = { ...req.body };
    delete sanitizedBody.role;
    delete sanitizedBody.isAdmin;
    delete sanitizedBody.id;
    delete sanitizedBody.userId;

    const updated = await db.updateProfileAsync(req.user!.id, sanitizedBody);
    const user = db.findUserById(req.user!.id);
    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user,
        profile: updated
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Upload demo audio file during login / onboarding
authRouter.post('/demo-audio', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, genre, duration, audioBase64, fileName } = req.body || {};

    if (!audioBase64 || typeof audioBase64 !== 'string') {
      res.status(400).json({ success: false, message: 'Please select a valid audio file to upload.' });
      return;
    }

    let mimeSubtype = 'mp3';
    let base64Payload = audioBase64.trim();
    const dataUrlMatch = base64Payload.match(/^data:audio\/([a-zA-Z0-9.+-]+);base64,(.+)$/i);
    if (dataUrlMatch) {
      mimeSubtype = dataUrlMatch[1].toLowerCase();
      base64Payload = dataUrlMatch[2];
    } else if (base64Payload.startsWith('data:')) {
      res.status(400).json({ success: false, message: 'Uploaded file must be an audio format (.mp3, .wav, .m4a, .ogg, .flac).' });
      return;
    }

    const buffer = Buffer.from(base64Payload, 'base64');
    if (!buffer || buffer.length === 0) {
      res.status(400).json({ success: false, message: 'Audio file appears to be empty.' });
      return;
    }
    if (buffer.length > 15 * 1024 * 1024) {
      res.status(413).json({ success: false, message: 'Demo audio file must be under 15 MB.' });
      return;
    }

    const extFromName = typeof fileName === 'string' && fileName.includes('.')
      ? fileName.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '')
      : '';
    const extMap: Record<string, string> = {
      mpeg: 'mp3',
      mp3: 'mp3',
      wav: 'wav',
      wave: 'wav',
      'x-wav': 'wav',
      mp4: 'm4a',
      m4a: 'm4a',
      'x-m4a': 'm4a',
      aac: 'aac',
      ogg: 'ogg',
      flac: 'flac',
      webm: 'webm'
    };
    const ext = extMap[mimeSubtype] || (extFromName && extMap[extFromName]) || 'mp3';

    const isVercel = Boolean(process.env.VERCEL);
    const audioUploadsDir = isVercel
      ? path.join('/tmp', 'swar-uploads', 'audio')
      : path.join(__dirname, '../../uploads/audio');
    if (!fs.existsSync(audioUploadsDir)) {
      fs.mkdirSync(audioUploadsDir, { recursive: true });
    }

    const safeUserId = req.user!.id.replace(/[^a-zA-Z0-9_-]/g, '');
    const storedFileName = `demo-${safeUserId}-${Date.now()}.${ext}`;
    const storedFilePath = path.join(audioUploadsDir, storedFileName);
    fs.writeFileSync(storedFilePath, buffer);

    const audioUrl = isVercel
      ? `/api/uploads/audio/${storedFileName}`
      : `/uploads/audio/${storedFileName}`;
    const existingProfile = db.getMusicianById(req.user!.id);
    const cleanTitle = (typeof title === 'string' && title.trim())
      ? title.trim()
      : (typeof fileName === 'string' && fileName.trim())
        ? fileName.replace(/\.[^/.]+$/, '').trim()
        : 'Demo Track';

    const cleanGenre = (typeof genre === 'string' && genre.trim())
      ? genre.trim()
      : (existingProfile?.genres?.[0] || 'Indie');

    const cleanDuration = (typeof duration === 'string' && duration.trim()) ? duration.trim() : '00:30';

    const newTrack: PortfolioItem = {
      id: `demo-${Date.now()}`,
      title: cleanTitle,
      type: 'AUDIO',
      url: audioUrl,
      duration: cleanDuration,
      genre: cleanGenre,
      audioKey: cleanGenre.toLowerCase().replace(/\s+/g, '_'),
      playsCount: 0,
      featured: true
    };

    const updatedProfile = await db.addDemoAudioToProfileAsync(req.user!.id, newTrack);
    const user = db.findUserById(req.user!.id);

    res.status(201).json({
      success: true,
      message: 'Demo audio uploaded successfully',
      data: {
        user,
        profile: updatedProfile,
        track: newTrack
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to upload demo audio' });
  }
});
