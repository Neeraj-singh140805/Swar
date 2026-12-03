import { EvalDatasetExample } from './types';

/**
 * Held-Out Generalization Test Dataset for SETU Intent Routing.
 * Written cleanly from realistic musician scenarios across all 6 intents
 * to measure true generalization outside the baseline and dev datasets.
 */
export const SETU_HELD_OUT_DATASET: EvalDatasetExample[] = [
  // 1. search_musicians (5)
  {
    id: 'held-search-01',
    query: 'Connect me with a Tamil singer open to remote projects',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Vocalist', language: 'Tamil', remoteOnly: true },
    variationTag: 'paraphrase'
  },
  {
    id: 'held-search-02',
    query: 'Scout a Punjabi music producer in Delhi for an electronic fusion record',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Music Producer', language: 'Punjabi', location: 'Delhi', genre: 'Electronic' },
    variationTag: 'standard'
  },
  {
    id: 'held-search-03',
    query: 'Is there a guitarist in Mumbai who plays folk music?',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Guitarist', location: 'Mumbai', genre: 'Folk' },
    variationTag: 'paraphrase'
  },
  {
    id: 'held-search-04',
    query: 'Looking for an Urdu ghazal composer available online',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Composer', language: 'Urdu', genre: 'Ghazal', remoteOnly: true },
    variationTag: 'paraphrase'
  },
  {
    id: 'held-search-05',
    query: 'Who on SWAR can play drums for an indie rock collective in London?',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Drummer / Percussionist', genre: 'Rock', location: 'London' },
    variationTag: 'edge_case'
  },

  // 2. draft_collaboration_proposal (5)
  {
    id: 'held-draft-01',
    query: 'Initiate a collaboration proposal to @sana_vocals for a Hindi Sufi ballad',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'sana_vocals', roleRequested: 'Vocalist', targetGenre: 'Sufi' },
    variationTag: 'paraphrase'
  },
  {
    id: 'held-draft-02',
    query: 'Invite @rohan_beats to co-produce a paid electronic single remotely',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: {
      recipientUsername: 'rohan_beats',
      targetGenre: 'Electronic',
      collaborationType: 'REMOTE',
      compensationType: 'PAID'
    },
    variationTag: 'paraphrase'
  },
  {
    id: 'held-draft-03',
    query: 'Write a studio collaboration proposal with @vikram_sitar on a Hindustani classical piece',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: {
      recipientUsername: 'vikram_sitar',
      targetGenre: 'Hindustani Classical',
      collaborationType: 'IN_STUDIO'
    },
    variationTag: 'standard'
  },
  {
    id: 'held-draft-04',
    query: 'Draft an invitation to @nisha_words as lyricist for an indie rock EP on a royalty split',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: {
      recipientUsername: 'nisha_words',
      roleRequested: 'Lyricist',
      targetGenre: 'Indie Rock',
      compensationType: 'ROYALTY_SPLIT'
    },
    variationTag: 'paraphrase'
  },
  {
    id: 'held-draft-05',
    query: 'Propose an unpaid passion project track with @tariq_keys in ghazal fusion',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'tariq_keys', targetGenre: 'Ghazal', compensationType: 'UNPAID_PASSION' },
    variationTag: 'paraphrase'
  },

  // 3. music_advice (5)
  {
    id: 'held-advice-01',
    query: 'How should a songwriter and beatmaker structure publishing royalties for a streaming single?',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'ambiguous'
  },
  {
    id: 'held-advice-02',
    query: 'Suggest ragas that suit peaceful dusk imagery and tender longing in an acoustic track',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'held-advice-03',
    query: 'Give tips on improving my SWAR artist profile so vocalists reply to my demos',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'ambiguous'
  },
  {
    id: 'held-advice-04',
    query: 'Help me write an evocative Hindi-English chorus with internal rhyme about monsoon nights',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'held-advice-05',
    query: 'How should I carve midrange space between acoustic guitar chords and lead vocals in my mix arrangement?',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'edge_case'
  },

  // 4. audio_analysis (5)
  {
    id: 'held-audio-01',
    query: 'How many dBFS of headroom should remain on stems before sending them for mastering?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'held-audio-02',
    query: 'Which file format and sample rate are recommended when uploading stems to collaborators on SWAR?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'paraphrase'
  },
  {
    id: 'held-audio-03',
    query: 'Why can automated key detection give ambiguous results on modal Indian classical audio?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'paraphrase'
  },
  {
    id: 'held-audio-04',
    query: 'Explain what causes half-time versus double-time BPM detection errors in electronic tracks',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'paraphrase'
  },
  {
    id: 'held-audio-05',
    query: 'What acoustic properties does SETU extract from an uploaded WAV demo besides tempo?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'standard'
  },

  // 5. general_music_question (5)
  {
    id: 'held-general-01',
    query: 'What is the role of the sam beat inside a Teental cycle?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'held-general-02',
    query: 'How are relative major and minor keys connected musically?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'ambiguous'
  },
  {
    id: 'held-general-03',
    query: 'Explain what distinguishes Qafia from Radif inside a traditional ghazal',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'edge_case'
  },
  {
    id: 'held-general-04',
    query: 'Why do Hindustani classical vocalists anchor their performance around a tanpura tuned to Sa?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'ambiguous'
  },
  {
    id: 'held-general-05',
    query: 'Hello SETU, what can I use this platform for as a composer?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },

  // 6. out_of_scope (5)
  {
    id: 'held-oos-01',
    query: 'Find a SQL query to aggregate monthly customer invoices in PostgreSQL',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'edge_case'
  },
  {
    id: 'held-oos-02',
    query: 'Recommend top budget smartphones with good cameras under 30000 rupees',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'edge_case'
  },
  {
    id: 'held-oos-03',
    query: 'Plan a weekend train itinerary from Mumbai to Goa with beach hotels',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'edge_case'
  },
  {
    id: 'held-oos-04',
    query: 'Write a cover letter applying for a frontend software engineer internship',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'held-oos-05',
    query: 'Check the humidity and rain forecast for Delhi tomorrow evening',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'edge_case'
  }
];
