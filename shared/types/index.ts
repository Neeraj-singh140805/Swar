export type UserRole = 'USER' | 'ADMIN' | 'OWNER';

export type AvailabilityStatus =
  | 'AVAILABLE'
  | 'OPEN_TO_COLLAB'
  | 'WEEKENDS_ONLY'
  | 'CURRENTLY_BUSY'
  | 'BUSY';

export type ExperienceLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'PROFESSIONAL' | 'MASTER';

export type CollabRequestStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED';

export type CompensationType = 'UNPAID_PASSION' | 'PAID' | 'ROYALTY_SPLIT';

export interface User {
  id: string;
  email: string;
  fullName: string;
  username: string;
  role: UserRole;
  country: string;
  city: string;
  avatarUrl?: string;
  isDemoAccount?: boolean;
  isVerified?: boolean;
  isSuspended?: boolean;
  favoriteGenres?: string[];
  xp?: number;
  createdAt: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  type: 'AUDIO' | 'VIDEO' | 'LYRICS' | 'PRODUCTION';
  url: string;
  duration?: string;
  genre?: string;
  description?: string;
  audioKey?: string; // Musical archetype for Web Audio engine
  lyricsText?: string; // Formatted verses and meter annotations
  meterNotes?: string; // Prosody & Meter annotations
  productionBpm?: number; // Tempo for producers / beat makers
  productionKey?: string; // e.g. "D Minor", "F# Major"
  stemsIncluded?: boolean; // Whether raw stems are available
  playsCount: number;
  featured?: boolean;
}

export interface PeerEndorsement {
  id: string;
  endorserName: string;
  endorserUsername: string;
  endorserAvatar: string;
  endorserProfession: string;
  quote: string;
  projectTitle: string;
}

export interface MusicianProfile {
  id: string;
  userId: string;
  fullName: string;
  username: string;
  avatarUrl: string;
  coverUrl: string;
  tagline: string;
  bio: string;
  primaryProfession: string;
  professions: string[];
  genres: string[];
  favoriteGenres?: string[];
  skills: string[];
  experienceLevel: ExperienceLevel;
  yearsOfExperience: number;
  country: string;
  city: string;
  languages: string[];
  availability: AvailabilityStatus;
  remoteAvailable: boolean;
  isDemoAccount: boolean;
  isVerified: boolean;
  socialLinks: {
    spotify?: string;
    youtube?: string;
    instagram?: string;
    soundcloud?: string;
  };
  portfolio: PortfolioItem[];
  endorsements: PeerEndorsement[];
  achievements: string[];
  badges?: any[];
  musicalInfluences?: string[];
  equipmentList?: string[];
  audioHookUrl?: string;
  audioHookDuration?: number;
  publicStems?: PublicStem[];
  lookingFor?: string;
  compensationPreference?: string;
  completedCollaborationsCount: number;
  followersCount: number;
  followingCount: number;
  isFollowing?: boolean;
  isFavourited?: boolean;
  xp?: number;
  rootSa?: string;
  vocalRange?: string;
  soundDna?: {
    genres: string[];
    tempoRange: [number, number];
    instruments: string[];
  };
  collaborationPreferences?: {
    seekingProfessions: string[];
    preferredDAW?: string;
    workingStyle: string;
    compensationPreference?: string;
  };
  updatedAt: string;
}

export interface PublicStem {
  id: string;
  title: string;
  instrument: string;
  keyOrRaga?: string;
  bpm?: number;
  url: string;
  duration?: string;
  downloadsCount?: number;
}

export interface CollabStem {
  id: string;
  name: string;
  role: string;
  version: string;
  url: string;
  size?: string;
  uploaderId: string;
  uploaderName: string;
  uploadedAt: string;
  bpm?: number;
  key?: string;
}

export interface CollabComment {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  timecodeSec: number;
  text: string;
  createdAt: string;
  resolved?: boolean;
  reply?: string;
}

export interface CollabChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  text: string;
  createdAt: string;
}

export interface CollabSplitSheet {
  masterSplit: {
    senderPercent: number;
    recipientPercent: number;
  };
  publishingSplit: {
    senderPercent: number;
    recipientPercent: number;
  };
  terms: string;
  senderSignedAt?: string;
  recipientSignedAt?: string;
  isFullySigned: boolean;
}

export interface CollabAttachment {
  name: string;
  url: string;
  type?: string;
  size?: string;
}

export interface CollaborationRequest {
  id: string;
  senderId: string;
  senderName?: string;
  sender: {
    id: string;
    fullName: string;
    username: string;
    avatarUrl: string;
    profession: string;
  };
  recipientId: string;
  recipientName?: string;
  recipient: {
    id: string;
    fullName: string;
    username: string;
    avatarUrl: string;
    profession: string;
  };
  projectTitle: string;
  projectConcept: string;
  targetGenre: string;
  roleRequested: string;
  collaborationType: 'REMOTE' | 'IN_STUDIO' | 'HYBRID';
  compensationType: CompensationType;
  budget?: string;
  deadline?: string;
  expectedContribution?: string;
  referenceLink?: string;
  attachments?: CollabAttachment[];
  timeline?: string;
  status: CollabRequestStatus;
  responseMessage?: string;
  stems?: CollabStem[];
  timecodeComments?: CollabComment[];
  splitSheet?: CollabSplitSheet;
  chatMessages?: CollabChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface CollabMatch {
  id: string;
  profile: MusicianProfile;
  matchScore: number; // 0 to 100 percentage
  matchReasons: string[];
  sharedGenres: string[];
  complementaryRoles: {
    userRole: string;
    matchedRole: string;
  };
  suggestedProposal: {
    projectTitle: string;
    projectConcept: string;
    targetGenre: string;
    roleRequested: string;
  };
  matchedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'COLLAB_RECEIVED' | 'COLLAB_ACCEPTED' | 'COLLAB_DECLINED' | 'COLLAB_CANCELLED' | 'FOLLOW';
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface DiscoverFilterParams {
  query?: string;
  profession?: string;
  genre?: string;
  experience?: string;
  location?: string;
  language?: string;
  availability?: string;
  remoteOnly?: boolean;
  sortBy?: 'relevance' | 'activity' | 'followers' | 'experience';
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  total?: number;
}

// ============================================================================
// DAILY AI-GENERATED CONTENT TYPES (Quiz, Micro-Challenge, Streaks)
// ============================================================================

export type DailyContentStatus = 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'AUTO_PUBLISHED';

export type QuestionCategory = 
  | 'raga/scale' 
  | 'instrument' 
  | 'theory' 
  | 'history and artists' 
  | 'lyrics and poetry' 
  | 'rhythm/taal';

export type QuestionDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctAnswerIndex?: number; // Strictly stripped before sending to client during play
  explanation: string;
  difficulty: QuestionDifficulty;
  category: QuestionCategory;
  sourceHint?: string;
  isFlaggedWrong?: boolean;
  flagReason?: string;
}

export interface DailyQuiz {
  id: string; // quiz-YYYY-MM-DD-<genre>
  date: string; // YYYY-MM-DD (UTC)
  genre: string;
  status: DailyContentStatus;
  model: string;
  generatedAt: string;
  questions: QuizQuestion[];
  isFallback?: boolean;
  tokenUsage?: { promptTokens: number; completionTokens: number; totalTokens: number };
}

export interface DailyMicroChallenge {
  id: string; // challenge-YYYY-MM-DD-<genre>
  date: string; // YYYY-MM-DD (UTC)
  genre: string;
  status: DailyContentStatus;
  model: string;
  generatedAt: string;
  title: string;
  instructions: string;
  constraints: {
    durationMaxSec?: number;
    language?: string;
    keyOrRaga?: string;
    notes?: string;
  };
  submissionType: 'audio' | 'text' | 'both';
  deadline: string; // ISO UTC
  isFallback?: boolean;
  tokenUsage?: { promptTokens: number; completionTokens: number; totalTokens: number };
}

export interface QuizAttempt {
  id: string;
  userId: string;
  username: string;
  quizId: string;
  date: string; // YYYY-MM-DD (UTC)
  genre: string;
  answers: Array<{ questionId: string; selectedIndex: number; isCorrect: boolean }>;
  score: number; // 0 to 5
  pointsEarned: number;
  streakBonus: number;
  completedAt: string;
}

export interface DailyEntry {
  id: string;
  challengeId: string;
  date: string; // YYYY-MM-DD (UTC)
  genre: string;
  userId: string;
  username: string;
  artistName: string;
  avatarUrl?: string;
  type: 'audio' | 'text';
  content: string; // Audio URL or text body
  submittedAt: string;
  votesCount: number;
  voterUserIds: string[];
}

export interface StreakBadge {
  id: string;
  name: string;
  days: number;
  earnedAt: string;
}

export interface UserStreak {
  userId: string;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string; // YYYY-MM-DD (UTC)
  completedDates: string[]; // List of YYYY-MM-DD (UTC)
  badges: StreakBadge[];
  totalQuizPoints: number;
  totalChallengePoints: number;
}

export interface GenerationLog {
  id: string;
  timestamp: string;
  genre: string;
  contentType: 'QUIZ' | 'CHALLENGE' | 'BOTH';
  model: string;
  status: 'SUCCESS' | 'RETRY' | 'FAILED' | 'CACHED' | 'FALLBACK';
  tokensUsed: number;
  error?: string;
}

export interface DailySettings {
  reviewMode: 'REVIEW_FIRST' | 'AUTO_PUBLISH';
  activeGenres: string[];
  allowedCategories: QuestionCategory[];
  allowedDifficulties: QuestionDifficulty[];
  isPaused: boolean;
  dailyGenerationLimit: number;
  claudeModel: string;
}

// ============================================================================
// PHASE 5: RELAY TRACKS, COLLECTIVE RADIO & RIYAZ ROOM TYPES
// ============================================================================

export interface RelayTrackLayer {
  id: string;
  layerIndex: number;
  title: string;
  instrument: string;
  artistId: string;
  artistName: string;
  artistUsername: string;
  artistAvatar?: string;
  audioUrl: string;
  duration?: string;
  waveformPeaks?: number[];
  createdAt: string;
}

export interface RelayTrack {
  id: string;
  title: string;
  genre: string;
  bpm: number;
  scaleOrRaga?: string;
  maxLayers: number;
  turnDurationHours: number;
  creatorId: string;
  creatorName: string;
  creatorAvatar?: string;
  currentTurnArtistId?: string;
  currentTurnDeadline?: string;
  status: 'IN_PROGRESS' | 'COMPLETED';
  layers: RelayTrackLayer[];
  releasedAt?: string;
  credits?: string[];
  playsCount: number;
  likesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface RadioTrack {
  id: string;
  title: string;
  artistName: string;
  artistUsername: string;
  artistAvatar?: string;
  genre: string;
  coverUrl?: string;
  audioUrl?: string;
  audioKey?: string;
  duration: string;
  source: 'COMMUNITY' | 'STAGE_WINNER' | 'RELAY' | 'LEGEND';
}

export interface TaalDefinition {
  id: string;
  name: string;
  devanagari: string;
  matras: number;
  vibhaags: number[];
  sam: number;
  taalis: number[];
  khaalis: number[];
  bols: string[];
}

// --- Phase 6: Engagement, Levels, XP, Feedback Swap, Activity & Spotlight ---

export type LevelTier = 'ROOKIE' | 'APPRENTICE' | 'PRACTITIONER' | 'PERFORMER' | 'VIRTUOSO' | 'MAESTRO';

export interface LevelInfo {
  tier: LevelTier;
  title: string;
  devanagari: string;
  levelNumber: number;
  minXp: number;
  maxXp: number;
  currentXp: number;
  xpInCurrentTier: number;
  xpNeededForNextTier: number;
  progressPercent: number;
  nextTierTitle?: string;
}

export interface PeerReview {
  id: string;
  reviewerId: string;
  reviewerName: string;
  reviewerUsername: string;
  reviewerAvatar?: string;
  ratings: {
    mix: number;
    melodyOrRaga: number;
    rhythm: number;
  };
  comments: string;
  createdAt: string;
}

export interface FeedbackItem {
  id: string;
  userId: string;
  artistName: string;
  artistUsername: string;
  artistAvatar?: string;
  title: string;
  genre: string;
  audioUrl: string;
  description?: string;
  reviewsGivenCount: number; // requires >= 2 reviews to activate / prioritize feedback swap
  reviewsReceived: PeerReview[];
  status: 'ACTIVE' | 'RESOLVED';
  createdAt: string;
}

export interface CommunityActivity {
  id: string;
  userId: string;
  userName: string;
  userUsername: string;
  userAvatar?: string;
  actionType: 'DAILY_QUIZ' | 'DAILY_CHALLENGE' | 'RELAY_LAYER' | 'RELAY_RELEASED' | 'COLLAB_SIGNED' | 'FEEDBACK_GIVEN' | 'LEVEL_UP';
  title: string;
  description: string;
  targetUrl?: string;
  createdAt: string;
}

export interface SpotlightConfig {
  spotlightArtistId?: string;
  spotlightCustomBio?: string;
  trackOfTheWeek?: {
    title: string;
    artistName: string;
    artistUsername?: string;
    artistAvatar?: string;
    genre: string;
    audioUrl: string;
    coverUrl?: string;
    description?: string;
    weekLabel?: string;
  };
  updatedAt: string;
}

// --- Phase 3 & 4: Opportunities Board & Listening Parties ---

export interface Opportunity {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar?: string;
  title: string;
  description: string;
  instruments: string[];
  genres: string[];
  deadline: string; // ISO date
  budget?: string; // e.g. "₹5,000" or "Unpaid / Split"
  status: 'OPEN' | 'CLOSED' | 'ARCHIVED';
  responsesCount: number;
  createdAt: string;
}

export interface OpportunityResponse {
  id: string;
  opportunityId: string;
  respondentId: string;
  respondentName: string;
  respondentUsername: string;
  respondentAvatar?: string;
  message: string;
  role: string;
  sampleUrl?: string;
  proposedFee?: string;
  createdAt: string;
}

export interface ListeningParty {
  id: string;
  hostId: string;
  hostName: string;
  hostAvatar?: string;
  title: string;
  trackTitle: string;
  trackAudioUrl: string;
  trackCoverUrl?: string;
  scheduledAt: string; // ISO UTC
  status: 'UPCOMING' | 'LIVE' | 'ENDED';
  attendeesCount: number;
  reactions: Array<{ id: string; emoji: string; count: number }>;
  chatMessages: Array<{ id: string; userId: string; username: string; text: string; sentAt: string }>;
}



