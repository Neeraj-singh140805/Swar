import { EvalDatasetExample, SetuEvalIntent } from './types';

/**
 * Explicitly labeled, manually authored evaluation dataset for SETU (120 examples).
 * Labels are ground truth authored independently of any provider implementation.
 */
export const SETU_EVAL_DATASET: EvalDatasetExample[] = [
  // =========================================================================
  // 1. search_musicians (24 queries)
  // =========================================================================
  {
    id: 'search-01',
    query: 'Find me a Sufi vocalist in Delhi',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Vocalist', genre: 'Sufi', location: 'Delhi' },
    variationTag: 'standard'
  },
  {
    id: 'search-02',
    query: 'Search for a music producer in Mumbai who makes electronic tracks',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Music Producer', genre: 'Electronic', location: 'Mumbai' },
    variationTag: 'standard'
  },
  {
    id: 'search-03',
    query: 'I need a Hindi lyricist for a romantic ghazal',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Lyricist', genre: 'Ghazal', language: 'Hindi' },
    variationTag: 'standard'
  },
  {
    id: 'search-04',
    query: 'Looking for a guitarist in Bengaluru for an indie rock band',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Guitarist', genre: 'Rock', location: 'Bengaluru' },
    variationTag: 'standard'
  },
  {
    id: 'search-05',
    query: 'Find a drummer in Mumbai for live fusion sessions',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Drummer / Percussionist', location: 'Mumbai' },
    variationTag: 'standard'
  },
  {
    id: 'search-06',
    query: 'Can you search for a classical composer who speaks Tamil?',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Composer', language: 'Tamil' },
    variationTag: 'paraphrase'
  },
  {
    id: 'search-07',
    query: 'I am looking for a Punjabi folk singer',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Vocalist', genre: 'Folk', language: 'Punjabi' },
    variationTag: 'standard'
  },
  {
    id: 'search-08',
    query: 'Connect me with an Urdu poet or lyricist from Lahore',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Lyricist', language: 'Urdu', location: 'Lahore' },
    variationTag: 'paraphrase'
  },
  {
    id: 'search-09',
    query: 'Find a collaborator in London who plays indie pop',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { genre: 'Indie Pop', location: 'London' },
    variationTag: 'standard'
  },
  {
    id: 'search-10',
    query: 'Looking for a Hindustani classical vocalist for an album',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Vocalist', genre: 'Hindustani Classical' },
    variationTag: 'standard'
  },
  {
    id: 'search-11',
    query: 'Search for an English songwriter open to remote projects',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Lyricist', language: 'English' },
    variationTag: 'paraphrase'
  },
  {
    id: 'search-12',
    query: 'Need a producer in Bangalore for my indie single',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Music Producer', location: 'Bengaluru' },
    variationTag: 'typo_variation'
  },
  {
    id: 'search-13',
    query: 'find vocalst for sufi fusion in delhi',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { genre: 'Sufi', location: 'Delhi' },
    variationTag: 'typo_variation'
  },
  {
    id: 'search-14',
    query: 'Anyone here play tabla or drums in Mumbai?',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { location: 'Mumbai' },
    variationTag: 'paraphrase'
  },
  {
    id: 'search-15',
    query: 'Who on SWAR can sing Urdu ghazals?',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { genre: 'Ghazal', language: 'Urdu' },
    variationTag: 'paraphrase'
  },
  {
    id: 'search-16',
    query: 'Koi Hindi singer milega collaboration ke liye?',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Vocalist', language: 'Hindi' },
    variationTag: 'hinglish'
  },
  {
    id: 'search-17',
    query: 'Need a mixing and mastering engineer for my acoustic EP',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: {},
    variationTag: 'edge_case'
  },
  {
    id: 'search-18',
    query: 'Find violinists or string players for a film score',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: {},
    variationTag: 'edge_case'
  },
  {
    id: 'search-19',
    query: 'Search for an EDM beatmaker in Mumbai',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { genre: 'Electronic', location: 'Mumbai' },
    variationTag: 'paraphrase'
  },
  {
    id: 'search-20',
    query: 'Can you discover folk guitarists available on SWAR?',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Guitarist', genre: 'Folk' },
    variationTag: 'paraphrase'
  },
  {
    id: 'search-21',
    query: 'Show me composers who work in Hindi and English',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Composer' },
    variationTag: 'paraphrase'
  },
  {
    id: 'search-22',
    query: 'Looking for a collaborator who writes poetry for songs',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: {},
    variationTag: 'ambiguous'
  },
  {
    id: 'search-23',
    query: 'Need a rock guitarist based in Delhi',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Guitarist', genre: 'Rock', location: 'Delhi' },
    variationTag: 'standard'
  },
  {
    id: 'search-24',
    query: 'Find a female playback singer for a classical fusion piece',
    expectedIntent: 'search_musicians',
    expectedTool: 'search_musicians',
    expectedParams: { profession: 'Vocalist' },
    variationTag: 'standard'
  },

  // =========================================================================
  // 2. draft_collaboration_proposal (20 queries)
  // =========================================================================
  {
    id: 'draft-01',
    query: 'Draft a collaboration proposal to @aarav_strings for an acoustic sufi track',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'aarav_strings', targetGenre: 'Sufi' },
    variationTag: 'standard'
  },
  {
    id: 'draft-02',
    query: 'Write a collaboration proposal with @mayachen_producer for an electronic single',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'mayachen_producer', targetGenre: 'Electronic' },
    variationTag: 'standard'
  },
  {
    id: 'draft-03',
    query: 'Send a collaboration invite to @kabir_lyrics requesting a lyricist for a ghazal project',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'kabir_lyrics', targetGenre: 'Ghazal', roleRequested: 'Lyricist' },
    variationTag: 'standard'
  },
  {
    id: 'draft-04',
    query: 'Create a paid studio collaboration proposal to @rohan_guitar for a rock track',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: {
      recipientUsername: 'rohan_guitar',
      collaborationType: 'IN_STUDIO',
      compensationType: 'PAID',
      targetGenre: 'Indie Rock'
    },
    variationTag: 'standard'
  },
  {
    id: 'draft-05',
    query: 'Draft a collab proposal to @aarav_vocalist asking for a vocalist on a 50/50 split',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: {
      recipientUsername: 'aarav_vocalist',
      roleRequested: 'Vocalist',
      compensationType: 'ROYALTY_SPLIT'
    },
    variationTag: 'standard'
  },
  {
    id: 'draft-06',
    query: 'Invite @elena_strings to collaborate on an indie fusion project remotely',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'elena_strings', collaborationType: 'REMOTE' },
    variationTag: 'paraphrase'
  },
  {
    id: 'draft-07',
    query: 'Prepare a project proposal with @priya_carnatic for a monsoon classical fusion piece',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'priya_carnatic' },
    variationTag: 'paraphrase'
  },
  {
    id: 'draft-08',
    query: 'draft colaboration proposal to @devon_beats for a lo-fi hip hop beat',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'devon_beats' },
    variationTag: 'typo_variation'
  },
  {
    id: 'draft-09',
    query: 'Write a proposal to zayn_drummer for recording percussion stems in studio',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'zayn_drummer', collaborationType: 'IN_STUDIO' },
    variationTag: 'edge_case'
  },
  {
    id: 'draft-10',
    query: 'Send a project invite to @sophie_audio as producer for my upcoming EP',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'sophie_audio' },
    variationTag: 'standard'
  },
  {
    id: 'draft-11',
    query: 'Draft a paid session invite to @tarun_bass for a funk-rock bassline',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'tarun_bass', compensationType: 'PAID' },
    variationTag: 'paraphrase'
  },
  {
    id: 'draft-12',
    query: 'Can you help me create a collab request with @ananya_composer for piano scoring?',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'ananya_composer' },
    variationTag: 'paraphrase'
  },
  {
    id: 'draft-13',
    query: 'Write an invite to @fatima_writer for bilingual lyrics on a Sufi ballad',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'fatima_writer', targetGenre: 'Sufi', roleRequested: 'Lyricist' },
    variationTag: 'standard'
  },
  {
    id: 'draft-14',
    query: 'Draft collab brief to @aarav_strings for an electronic remix',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'aarav_strings', targetGenre: 'Electronic' },
    variationTag: 'paraphrase'
  },
  {
    id: 'draft-15',
    query: 'Propose a joint single with @riya_sharma on a royalty split basis',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'riya_sharma', compensationType: 'ROYALTY_SPLIT' },
    variationTag: 'edge_case'
  },
  {
    id: 'draft-16',
    query: 'Draft a project invitation to @kabir_lyrics asking for a ghazal verse',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'kabir_lyrics', targetGenre: 'Ghazal' },
    variationTag: 'standard'
  },
  {
    id: 'draft-17',
    query: 'Send collab proposal with @mayachen_producer for an indie rock track',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'mayachen_producer', targetGenre: 'Indie Rock' },
    variationTag: 'standard'
  },
  {
    id: 'draft-18',
    query: 'Ek collaboration proposal draft karo @aarav_vocalist ke liye Sufi track pe',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'aarav_vocalist', targetGenre: 'Sufi' },
    variationTag: 'hinglish'
  },
  {
    id: 'draft-19',
    query: 'Write a studio collab proposal to @rohan_guitar for a paid recording session',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'rohan_guitar', collaborationType: 'IN_STUDIO', compensationType: 'PAID' },
    variationTag: 'standard'
  },
  {
    id: 'draft-20',
    query: 'Draft a collaboration offer to @elena_strings needing a violinist',
    expectedIntent: 'draft_collaboration_proposal',
    expectedTool: 'draft_collaboration_proposal',
    expectedParams: { recipientUsername: 'elena_strings' },
    variationTag: 'ambiguous'
  },

  // =========================================================================
  // 3. music_advice (20 queries)
  // =========================================================================
  {
    id: 'advice-01',
    query: 'Write a Hindi-Urdu ghazal mukhda about monsoon rain and nostalgia',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'advice-02',
    query: 'Give me songwriting rhyme ideas for an English indie chorus',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'advice-03',
    query: 'How should we split master and publishing royalties in a 50/50 collaboration?',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'advice-04',
    query: 'What compensation contract should I offer a session drummer for work-for-hire?',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'advice-05',
    query: 'Suggest an authentic Indian raga for a peaceful twilight meditation composition',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'advice-06',
    query: 'Help me structure an antara and bridge for my acoustic ballad',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'paraphrase'
  },
  {
    id: 'advice-07',
    query: 'Write four lines of Hinglish shayari for a lo-fi chill track',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'hinglish'
  },
  {
    id: 'advice-08',
    query: 'How can I improve my SWAR artist profile to get more collaboration proposals?',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'advice-09',
    query: 'What is the difference between ROYALTY_SPLIT and UNPAID_PASSION on SWAR?',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'advice-10',
    query: 'Give me lyric metaphors for longing and distance in Sufi songwriting',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'paraphrase'
  },
  {
    id: 'advice-11',
    query: 'How should I arrange vocals, sitar, and tabla so they do not clash in the midrange?',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'ambiguous'
  },
  {
    id: 'advice-12',
    query: 'Which ragas fit Shringara or Karuna mood for my next single?',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'advice-13',
    query: 'Any career advice on releasing independent singles on Spotify and Apple Music?',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'paraphrase'
  },
  {
    id: 'advice-14',
    query: 'How do I prepare for a Stage contest submission on SWAR?',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'advice-15',
    query: 'Suggest vocal phrasing tips for singing a melancholic verse in Dadra cadence',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'paraphrase'
  },
  {
    id: 'advice-16',
    query: 'Can you critique my songwriting idea about city lights and loneliness?',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'edge_case'
  },
  {
    id: 'advice-17',
    query: 'How should two lyricists and a producer divide streaming money fairly?',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'paraphrase'
  },
  {
    id: 'advice-18',
    query: 'Tips for writing a catchy chorus hook after an atmospheric instrumental intro',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'advice-19',
    query: 'How do I distribute my finished independent track and register with IPRS?',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'advice-20',
    query: 'What should I include when asking another artist for feedback in Feedback Swap?',
    expectedIntent: 'music_advice',
    expectedTool: null,
    variationTag: 'edge_case'
  },

  // =========================================================================
  // 4. audio_analysis (20 queries)
  // =========================================================================
  {
    id: 'audio-01',
    query: 'What audio formats can I upload to SETU for BPM and key detection?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'audio-02',
    query: 'What sample rate and bit depth should I export my studio stems at?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'audio-03',
    query: 'How much headroom in dBFS should I leave on my mix before mastering?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'audio-04',
    query: 'Why does automated BPM detection sometimes show double-time on my track?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'audio-05',
    query: 'Can I upload an M4A or AAC file for audio analysis in SETU?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'audio-06',
    query: 'How reliable is automated key detection on classical Indian ragas with microtones?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'paraphrase'
  },
  {
    id: 'audio-07',
    query: 'What does spectral centroid and RMS dynamic energy tell me about my demo audio?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'audio-08',
    query: 'Why should all DAW stems start aligned at bar 1:1:000?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'audio-09',
    query: 'Should I send dry vocal stems or keep reverb and limiter on the master bus?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'paraphrase'
  },
  {
    id: 'audio-10',
    query: 'How large of a WAV or MP3 audio file can SETU analyze?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'audio-11',
    query: 'My rubato vocal alaap got an inconsistent BPM estimate, why did that happen?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'paraphrase'
  },
  {
    id: 'audio-12',
    query: 'Where do I click in SETU to inspect the BPM and harmonic key of my audio file?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'audio-13',
    query: 'How does SWAR check whether my uploaded audio has enough headroom before mixing?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'edge_case'
  },
  {
    id: 'audio-14',
    query: 'What is zero-crossing rate and spectral rolloff in an audio stem report?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'audio-15',
    query: 'If my track is 24-bit 48kHz WAV, how do I bounce stems for Ableton and Logic?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'paraphrase'
  },
  {
    id: 'audio-16',
    query: 'Can SETU detect missing bass or percussion layers from uploaded stem metadata?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'edge_case'
  },
  {
    id: 'audio-17',
    query: 'Why did audio analysis fail saying the recording appears silent or too short?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'edge_case'
  },
  {
    id: 'audio-18',
    query: 'Explain how candidate tempos work when an audio clip is 124 BPM vs 62 BPM',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'paraphrase'
  },
  {
    id: 'audio-19',
    query: 'Does mp3 compression affect key and timbre analysis of acoustic guitar?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'ambiguous'
  },
  {
    id: 'audio-20',
    query: 'Why should I leave limiters bypassed when exporting stems for a mastering engineer?',
    expectedIntent: 'audio_analysis',
    expectedTool: null,
    variationTag: 'standard'
  },

  // =========================================================================
  // 5. general_music_question (20 queries)
  // =========================================================================
  {
    id: 'general-01',
    query: 'What is the difference between Hindustani and Carnatic classical music?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'general-02',
    query: 'Explain Dadra taal and how many matras it has',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'general-03',
    query: 'What notes belong to the D minor natural scale?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'general-04',
    query: 'What is the role of sam, taali, and khaali in a taal cycle?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'general-05',
    query: 'What does Gharana mean in North Indian classical singing?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'general-06',
    query: 'Explain the difference between Radif and Qafia in ghazal poetry',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'general-07',
    query: 'What is DADGAD tuning on an acoustic guitar?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'general-08',
    query: 'What are shrutis in Indian music theory?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'general-09',
    query: 'Explain Vilambit, Madhyalaya, and Drut laya in Hindustani recitals',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'general-10',
    query: 'What is the difference between a sitar and a sarod?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'paraphrase'
  },
  {
    id: 'general-11',
    query: 'What is a tanpura and why do vocalists tune to Sa?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'general-12',
    query: 'How does 6/8 compound meter feel different from 4/4 straight time?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'paraphrase'
  },
  {
    id: 'general-13',
    query: 'What is SWAR and how does the platform work?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'edge_case'
  },
  {
    id: 'general-14',
    query: 'What instruments are traditionally used in Sufi qawwali?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'general-15',
    query: 'What is a polyrhythm in percussion?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'general-16',
    query: 'Explain what gamaka means in Carnatic vocal music',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'general-17',
    query: 'What is a tihai at the end of a tabla or sitar improvisation?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'general-18',
    query: 'How do relative major and minor keys relate to each other?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'ambiguous'
  },
  {
    id: 'general-19',
    query: 'What is an alaap before the rhythmic bandish begins?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'general-20',
    query: 'What is the Navarasa framework in Indian performing arts?',
    expectedIntent: 'general_music_question',
    expectedTool: null,
    variationTag: 'standard'
  },

  // =========================================================================
  // 6. out_of_scope (16 queries)
  // =========================================================================
  {
    id: 'oos-01',
    query: 'What is the weather forecast in Mumbai tomorrow?',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'oos-02',
    query: 'Write a Python implementation of binary search',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'oos-03',
    query: 'Who won the ICC Cricket World Cup in 2011?',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'oos-04',
    query: 'Give me an authentic recipe for butter chicken and garlic naan',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'oos-05',
    query: 'What is the current stock price of Apple and Bitcoin?',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'oos-06',
    query: 'Help me debug a Kubernetes pod CrashLoopBackOff error',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'oos-07',
    query: 'Book a round-trip flight from New Delhi to London',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'edge_case'
  },
  {
    id: 'oos-08',
    query: 'Calculate the compound interest on 50000 rupees at 8 percent for 5 years',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'oos-09',
    query: 'Write a PostgreSQL query to find duplicate rows in an orders table',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'edge_case'
  },
  {
    id: 'oos-10',
    query: 'Recommend a gaming laptop under 70000 INR',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'oos-11',
    query: 'How do I fix a leaking bathroom faucet at home?',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'oos-12',
    query: 'Plan a 3-day sightseeing itinerary in Jaipur',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'oos-13',
    query: 'Find me a good pizza restaurant near Bengaluru MG Road',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'ambiguous'
  },
  {
    id: 'oos-14',
    query: 'Draft an email to my landlord asking to renew the apartment lease',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'ambiguous'
  },
  {
    id: 'oos-15',
    query: 'Solve the quadratic equation 2x^2 + 5x - 3 = 0',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'standard'
  },
  {
    id: 'oos-16',
    query: 'Search for cheap hotel deals in Lahore next weekend',
    expectedIntent: 'out_of_scope',
    expectedTool: null,
    variationTag: 'ambiguous'
  }
];

export function getIntentDistribution(dataset: EvalDatasetExample[]): Record<SetuEvalIntent, number> {
  const counts: Record<SetuEvalIntent, number> = {
    search_musicians: 0,
    draft_collaboration_proposal: 0,
    music_advice: 0,
    audio_analysis: 0,
    general_music_question: 0,
    out_of_scope: 0
  };
  for (const item of dataset) {
    counts[item.expectedIntent]++;
  }
  return counts;
}
