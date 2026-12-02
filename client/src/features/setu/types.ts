export interface MatchedArtistCard {
  id: string;
  userId: string;
  username: string;
  fullName: string;
  primaryProfession: string;
  city?: string;
  country?: string;
  genres: string[];
  avatarUrl?: string;
  audioPreview?: string | null;
  bioSnippet?: string;
}

export interface CollabProposalDetails {
  recipientId: string;
  recipientUsername: string;
  recipientFullName: string;
  recipientProfession: string;
  projectTitle: string;
  projectConcept: string;
  targetGenre: string;
  roleRequested: string;
  collaborationType: 'REMOTE' | 'IN_STUDIO' | 'HYBRID';
  compensationType: 'ROYALTY_SPLIT' | 'PAID' | 'UNPAID_PASSION' | 'REVENUE_SHARE';
  budget?: string;
  timeline?: string;
  expectedContribution?: string;
}

export interface PendingActionCard {
  id: string;
  actionType: string;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'EXPIRED';
  expiresAt: string;
  idempotencyKey?: string;
  proposal: CollabProposalDetails;
}

export interface AudioAnalysisCard {
  success: boolean;
  filename?: string;
  durationSeconds?: number;
  analyzedDurationSeconds?: number;
  bpm?: {
    estimated: number;
    candidateAlternatives: number[];
    confidenceDescription: string;
  };
  key?: {
    estimated: string;
    scaleType: string;
    alternative: string;
    note: string;
  };
  acousticProfile?: {
    energy: string;
    timbre: string;
    meanRmsEnergy: number;
    spectralCentroidHz: number;
    spectralRolloffHz: number;
    zeroCrossingRate: number;
  };
  moodTags?: string[];
  disclaimer?: string;
  error?: string;
}

export interface SetuMessageItem {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  isStreaming?: boolean;
  toolStatus?: string;
  artistCards?: MatchedArtistCard[];
  pendingAction?: PendingActionCard;
  audioAnalysis?: AudioAnalysisCard;
  error?: string;
}

export interface SetuConversationSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount?: number;
}
