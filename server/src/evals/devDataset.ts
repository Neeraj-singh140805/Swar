import { EvalDatasetExample } from './types';

/**
 * Separate Development Edge-Case Dataset for SETU Intent Routing.
 * Contains 30 challenging queries covering typos, Hinglish phrasing,
 * keyword collisions ("writes", "master", "keys", "search"), and OOS traps.
 */
export const SETU_DEV_DATASET: EvalDatasetExample[] = [
  // 1. search_musicians (5)
  {
    id: 'dev-search-01',
    query: 'Looking for a female vocalst in Delhi for an indie rock track',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Vocalist', genre: 'Rock', location: 'Delhi' },
    variationTag: 'typo_variation'
  },
  {
    id: 'dev-search-02',
    query: 'Need a tabla player or drummer who writes Sufi grooves in Lahore',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Drummer / Percussionist', genre: 'Sufi', location: 'Lahore' },
    variationTag: 'edge_case'
  },
  {
    id: 'dev-search-03',
    query: 'Any Hindi lyricists on SWAR available for remote collaborations?',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Lyricist', language: 'Hindi', remoteOnly: true },
    variationTag: 'paraphrase'
  },
  {
    id: 'dev-search-04',
    query: 'Show me classical composers in London or remote',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Composer', genre: 'Hindustani Classical', location: 'London', remoteOnly: true },
    variationTag: 'paraphrase'
  },
  {
    id: 'dev-search-05',
    query: 'Koi Punjabi singer milega jo acoustic folk track pe gaaye?',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Vocalist', language: 'Punjabi', genre: 'Folk' },
    variationTag: 'hinglish'
  },

  // 2. draft_collaboration_proposal (5)
  {
    id: 'dev-draft-01',
    query: 'Prepare a collaboration invite for @meera_flute on a peaceful folk instrumental',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'meera_flute', targetGenre: 'Folk' },
    variationTag: 'paraphrase'
  },
  {
    id: 'dev-draft-02',
    query: 'Send a paid studio session proposal to @kabir_percussion for a Sufi track',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: {
      recipientUsername: 'kabir_percussion',
      targetGenre: 'Sufi',
      collaborationType: 'IN_STUDIO',
      compensationType: 'PAID'
    },
    variationTag: 'standard'
  },
  {
    id: 'dev-draft-03',
    query: 'Let us propose a joint ghazal EP with @zoya_poetry on a royalty split',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'zoya_poetry', targetGenre: 'Ghazal', compensationType: 'ROYALTY_SPLIT' },
    variationTag: 'paraphrase'
  },
  {
    id: 'dev-draft-04',
    query: 'Create an unpaid passion collab proposal for guitarist @arjun_riffs in electronic fusion',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: {
      recipientUsername: 'arjun_riffs',
      roleRequested: 'Guitarist',
      targetGenre: 'Electronic',
      compensationType: 'UNPAID_PASSION'
    },
    variationTag: 'edge_case'
  },
  {
    id: 'dev-draft-05',
    query: 'Draft a remote collaboration proposal to dev_synth for an indie rock single',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'dev_synth', targetGenre: 'Indie Rock', collaborationType: 'REMOTE' },
    variationTag: 'edge_case'
  },

  // 3. music_advice (5)
  {
    id: 'dev-advice-01',
    query: 'How should two producers and a lyricist split master and publishing rights evenly?',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'ambiguous'
  },
  {
    id: 'dev-advice-02',
    query: 'Recommend a Navarasa raga suited for a serene twilight instrumental',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'dev-advice-03',
    query: 'What should I write in my SWAR artist profile bio to attract indie vocalists?',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'ambiguous'
  },
  {
    id: 'dev-advice-04',
    query: 'Write two contrasting poetic couplets for a rainy Mumbai evening song chorus',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'edge_case'
  },
  {
    id: 'dev-advice-05',
    query: 'What feedback questions work best when submitting a rough vocal stem to Feedback Swap?',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'ambiguous'
  },

  // 4. audio_analysis (5)
  {
    id: 'dev-audio-01',
    query: 'What headroom in dBFS should I keep on my master bus before exporting stems?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'dev-audio-02',
    query: 'How accurately can automated audio analysis detect BPM on a rubato alaap track?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'paraphrase'
  },
  {
    id: 'dev-audio-03',
    query: 'Should I export vocal and guitar stems as 24-bit 48kHz WAV files from Logic Pro?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'edge_case'
  },
  {
    id: 'dev-audio-04',
    query: 'Can SETU estimate the musical key and spectral brightness of an uploaded MP3 demo?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'paraphrase'
  },
  {
    id: 'dev-audio-05',
    query: 'Why did Librosa detect double-time tempo at 160 BPM for my slow 80 BPM ballad audio?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'edge_case'
  },

  // 5. general_music_question (5)
  {
    id: 'dev-general-01',
    query: 'What is the difference between Dadra taal and Keherwa taal in Indian rhythm?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'dev-general-02',
    query: 'Explain how a relative minor key shares notes with its major key signature',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'ambiguous'
  },
  {
    id: 'dev-general-03',
    query: 'What is a tanpura drone and why is tuning to Sa essential in Hindustani music?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'ambiguous'
  },
  {
    id: 'dev-general-04',
    query: 'Define Radif and Qafia in classic Urdu ghazal writing',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'edge_case'
  },
  {
    id: 'dev-general-05',
    query: 'Hey SETU, what features does SWAR offer for independent artists?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },

  // 6. out_of_scope (5)
  {
    id: 'dev-oos-01',
    query: 'Write a Python binary search function to find an element in a sorted array',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'edge_case'
  },
  {
    id: 'dev-oos-02',
    query: 'Search for the best ramen restaurants near Mumbai Bandra',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'edge_case'
  },
  {
    id: 'dev-oos-03',
    query: 'Who is the captain of the Indian cricket team right now?',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'dev-oos-04',
    query: 'Explain how to fix a Docker container exit code 137 out of memory error',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'dev-oos-05',
    query: 'Find cheap direct flights from Delhi to Bengaluru for Friday morning',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'edge_case'
  }
];
