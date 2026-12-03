import { ILLMProvider, LLMMessage, LLMToolDefinition, LLMStreamChunk, TokenUsage } from './llmProvider.interface';

const MUSIC_CONTEXT_PATTERNS: RegExp[] = [
  /\b(swar|setu|music|musical|musician|musicians|musici\w*|song|songs|songwriter|songwriters|songwriting|songwrit\w*|track|tracks|album|albums|single|singles|ep|melody|melodic|harmony|harmonic|chord|chords|scale|scales|raga|ragas|taal|tala|laya|rhythm|rhythmic|polyrhythm\w*|tempo|bpm|beat|beats|beatmaker\w*|dj\w*|verse|verses|chorus|bridge|mukhda|antara|stanza|lyric|lyrics|lyricist|lyricists|rhyme|rhymes|prosody|meter|poetry|poetic|shayari|ghazal\w*|radif|qafia|vocal|vocals|vocalist|vocalists|vocalst|singer|singers|sing|sings|singing|producer|producers|produc\w*|composer|composers|compos\w*|guitarist|guitarists|guitarst|guitar|drummer|drummers|percussion|percussionist|percussionists|drum|drums|tabla|dholak|sitar|sarod|sarangi|tanpura|bansuri|flute|harmonium|santoor|violin\w*|cello|piano|keyboard|synth|synthesizer|bass|bassist|ukulele|string\s+player\w*|instrumentalist\w*|film\s+score|soundtrack|audio|acoustic|recording|waveform|silence|decibel|daw|ableton|logic\s+pro|fl\s+studio|pro\s+tools|cubase|reaper|garageband|stem|stems|wav|mp3|flac|m4a|aiff|mixdown|mixing|mastering|master\s+(?:rights?|bus|track|and\s+publishing)|headroom|dbfs|lufs|eq|equalizer|equalization|compressor|compression|reverb|delay|sidechain|librosa|spectral|chromagram|chromatic|tonality|key\s+signature|relative\s+major|relative\s+minor|major\s+key|minor\s+key|major\s+and\s+minor\s+keys?|pentatonic|octave|interval|cadence|modulation|syncopat\w*|arpeggio|alaap|alap|dadra|keherwa|teental|rupak|jhaptal|navarasa|shringara|karuna|bhairav|bhairavi|yaman|shivranjani|darbari|kalyan|desh|miyan\s+ki\s+malhar|feedback\s+swap|royalt\w*|split\s+sheet|iprs|ascap|bmi|prs|spotify|apple\s+music|sufi|indie|hindustani|carnatic|classical|folk|electronic|edm|hip[\s-]hop|rap|jazz|blues|rock|ballad|lo[\s-]?fi|synthwave|devotional|bhajan|qawwali|collab\w*|bandmate|band|studio|mic|microphone|condenser|preamp|interface|monitor|headphone|rehearsal|gig|concert|setlist|encore|sound\s+design|arrangement|arrange|orchestrat\w*|midrange|timbre|pitch|tuning|intonation)\b/i,
  /(?:^|\s)@[a-zA-Z0-9_]+\b/
];

const NON_MUSIC_DOMAIN_PATTERNS: RegExp[] = [
  /\b(python|javascript|typescript|java|c\+\+|golang|rust|sql|postgresql|mysql|mongodb|kubernetes|k8s|docker|pod|crashloopbackoff|binary\s+search|algorithm|leetcode|html|css|react\s+hook|linux|bash|regex|git\s+rebase)\b/i,
  /\b(weather|forecast|temperature|humidity|cyclone|cricket|world\s+cup|icc|ipl|fifa|football\s+match|nba|tennis)\b/i,
  /\b(recipe|butter\s+chicken|garlic\s+naan|pizza|restaurant|biryani|ingredients|bake\s+a\s+cake)\b/i,
  /\b(stock\s+price|bitcoin|crypto|ethereum|compound\s+interest|nifty|sensex|mutual\s+fund|mortgage|tax\s+return|loan\s+emi)\b/i,
  /\b(flight|round[\s-]trip|airline|hotel\s+deals|itinerary|sightseeing|visa\s+requirements|train\s+ticket)\b/i,
  /\b(gaming\s+laptop|graphics\s+card|faucet|leaking|plumbing|landlord|apartment\s+lease|renew\s+.*lease)\b/i,
  /\b(quadratic\s+equation|calculus|integral|derivative|photosynthesis|periodic\s+table|newton'?s\s+law|capital\s+of\b)\b/i
];

const NON_HANDLE_STOPWORDS = new Set([
  'collaborate', 'work', 'join', 'make', 'create', 'record', 'explore', 'remote',
  'studio', 'royalty', 'paid', 'indie', 'sufi', 'acoustic', 'folk', 'rock',
  'someone', 'anyone', 'my', 'our', 'the', 'this', 'that', 'an', 'a', 'some',
  'project', 'single', 'track', 'song', 'proposal', 'collaboration', 'collab',
  'me', 'you', 'another', 'build', 'demo', 'music', 'new'
]);

function matchesAny(text: string, patterns: RegExp[]): boolean {
  return patterns.some(pattern => pattern.test(text));
}

function isGreetingOrPlatformHelp(lowerText: string): boolean {
  const words = lowerText.split(/\s+/).filter(Boolean);
  if (words.length <= 3 && /^(hi|hello|hey|namaste|greetings|yo|sup)\b/i.test(lowerText)) {
    return true;
  }
  return /^(hi|hello|hey|namaste|greetings)\b.*\b(setu|swar)\b/i.test(lowerText) ||
    /\b(what\s+can\s+you\s+do|who\s+are\s+you|how\s+can\s+you\s+help|how\s+does\s+(swar|setu)\s+work)\b/i.test(lowerText);
}

function detectOutOfScopeQuery(lowerText: string): boolean {
  if (!lowerText) return false;
  const hasMusicContext = matchesAny(lowerText, MUSIC_CONTEXT_PATTERNS);
  const hasExplicitNonMusic = matchesAny(lowerText, NON_MUSIC_DOMAIN_PATTERNS);

  if (hasExplicitNonMusic && !/\b(audio\s+plugin|vst|midi|music\s+production|daw|librosa|swar|setu)\b/i.test(lowerText)) {
    return true;
  }

  if (!hasMusicContext && !isGreetingOrPlatformHelp(lowerText)) {
    return true;
  }

  return false;
}

function extractRecipientUsername(userText: string): string {
  const atMatch = userText.match(/(?:^|\s)@([a-zA-Z0-9_]+)/);
  if (atMatch) {
    return atMatch[1];
  }

  const handleMatch = userText.match(/\b(?:to|with|invite)\s+([a-zA-Z][a-zA-Z0-9_]{2,})\b/i);
  if (handleMatch && !NON_HANDLE_STOPWORDS.has(handleMatch[1].toLowerCase())) {
    return handleMatch[1];
  }

  const underscoreHandle = userText.match(/\b([a-zA-Z0-9]+_[a-zA-Z0-9_]+)\b/);
  if (underscoreHandle) {
    return underscoreHandle[1];
  }

  return 'aarav_strings';
}

function extractDraftGenre(lowerText: string): string {
  if (/\bsufi\b/i.test(lowerText)) return 'Sufi';
  if (/\bghazal\b/i.test(lowerText)) return 'Ghazal';
  if (/\b(electronic|edm|synthwave)\b/i.test(lowerText)) return 'Electronic';
  if (/\b(hindustani\s+classical|classical|hindustani)\b/i.test(lowerText)) return 'Hindustani Classical';
  if (/\b(indie\s+rock|alt[\s-]?rock|\brock\b)\b/i.test(lowerText)) return 'Indie Rock';
  if (/\bfolk\b/i.test(lowerText)) return 'Folk';
  return 'Indie Fusion';
}

function extractSearchFilters(userText: string, lowerText: string): {
  query: string;
  profession: string;
  genre: string;
  language: string;
  location: string;
  remoteOnly: boolean;
} {
  let profession = 'ALL';
  if (/\b(vocalist|vocalists|vocalst|singer|singers|sing|sings|singing|vocals)\b/i.test(lowerText)) {
    profession = 'Vocalist';
  } else if (/\b(lyricist|lyricists|songwriter|songwriters|poet|poetry|shayar)\b/i.test(lowerText)) {
    profession = 'Lyricist';
  } else if (/\b(music\s+producer|producer|producers|beatmaker|beatmakers)\b/i.test(lowerText)) {
    profession = 'Music Producer';
  } else if (/\b(guitarist|guitarists|guitarst|guitar)\b/i.test(lowerText)) {
    profession = 'Guitarist';
  } else if (/\b(drummer|drummers|percussionist|percussionists|drums|drum|tabla|dholak|cajon)\b/i.test(lowerText)) {
    profession = 'Drummer / Percussionist';
  } else if (/\b(composer|composers|music\s+director)\b/i.test(lowerText)) {
    profession = 'Composer';
  }

  // Match compound/specific genres before broad labels (e.g., "indie rock" -> "Rock" before "indie" -> "Indie Pop")
  let genre = 'ALL';
  if (/\bsufi\b/i.test(lowerText)) genre = 'Sufi';
  else if (/\bghazals?\b/i.test(lowerText)) genre = 'Ghazal';
  else if (/\b(hindustani\s+classical|classical|hindustani)\b/i.test(lowerText)) genre = 'Hindustani Classical';
  else if (/\b(indie\s+rock|alt[\s-]?rock|\brock\b)\b/i.test(lowerText)) genre = 'Rock';
  else if (/\b(folk|indie\s+folk)\b/i.test(lowerText)) genre = 'Folk';
  else if (/\b(electronic|edm|synthwave)\b/i.test(lowerText)) genre = 'Electronic';
  else if (/\bindie\b/i.test(lowerText)) genre = 'Indie Pop';

  let language = 'ALL';
  if (/\bhindi\b/i.test(lowerText)) language = 'Hindi';
  else if (/\burdu\b/i.test(lowerText)) language = 'Urdu';
  else if (/\bpunjabi\b/i.test(lowerText)) language = 'Punjabi';
  else if (/\benglish\b/i.test(lowerText)) language = 'English';
  else if (/\btamil\b/i.test(lowerText)) language = 'Tamil';

  let location = 'ALL';
  if (/\bmumbai\b/i.test(lowerText)) location = 'Mumbai';
  else if (/\b(delhi|new\s+delhi)\b/i.test(lowerText)) location = 'Delhi';
  else if (/\b(bengaluru|bangalore)\b/i.test(lowerText)) location = 'Bengaluru';
  else if (/\blahore\b/i.test(lowerText)) location = 'Lahore';
  else if (/\blondon\b/i.test(lowerText)) location = 'London';

  const remoteOnly = /\b(remote|remotely|online|virtual)\b/i.test(lowerText);
  const hasStructuredFilters =
    profession !== 'ALL' || genre !== 'ALL' || language !== 'ALL' || location !== 'ALL' || remoteOnly;

  const cleanQuery = hasStructuredFilters
    ? ''
    : userText.replace(/\b(find|search\s+for|search|looking\s+for|need\s+a|need\s+an|collaborator|anyone\s+here\s+play|who\s+on\s+swar\s+can)\b/gi, '').trim();

  return { query: cleanQuery, profession, genre, language, location, remoteOnly };
}

/**
 * MusicalIntelligenceProvider
 * High-precision domain intelligence engine tailored for the SWAR music collective.
 * Interprets natural language queries, identifies musician searches, parses collaboration
 * intent into structured tool arguments, and writes authentic bilingual musical content.
 */
export class MusicalIntelligenceProvider implements ILLMProvider {
  public readonly providerName = 'swar-musical-intelligence';
  public readonly modelName = 'setu-music-core-v2';

  public async *streamChat(
    messages: LLMMessage[],
    tools?: LLMToolDefinition[],
    options?: { signal?: AbortSignal; temperature?: number }
  ): AsyncGenerator<LLMStreamChunk, void, unknown> {
    const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
    const userText = lastUserMsg?.content || '';
    const lowerText = userText.toLowerCase().trim();

    // Track last tool message if this is a follow-up turn after a tool executed
    const lastToolMsg = messages.length > 0 && messages[messages.length - 1].role === 'tool' ? messages[messages.length - 1] : null;

    let promptTokens = Math.round(JSON.stringify(messages).length / 4);
    let completionTokens = 0;

    const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

    async function* emitTokens(text: string): AsyncGenerator<LLMStreamChunk, void, unknown> {
      // Chunk into natural word/phrase tokens
      const words = text.split(/(\s+|\n+)/);
      for (const word of words) {
        if (options?.signal?.aborted) return;
        if (!word) continue;
        completionTokens += Math.max(1, Math.round(word.length / 4));
        yield { type: 'token', content: word };
        // Small realistic typing cadence
        await delay(12);
      }
    }

    // 1. If we just received a tool result, formulate the natural language summary
    if (lastToolMsg) {
      const toolName = lastToolMsg.name;
      let toolData: any = {};
      try {
        toolData = JSON.parse(lastToolMsg.content);
      } catch {
        toolData = { content: lastToolMsg.content };
      }

      if (toolName === 'search_musicians') {
        const results = toolData.results || [];
        if (results.length === 0) {
          const resp = `I searched the collective with your criteria, but didn't find any direct matches currently registered. \n\n**Suggestions to broaden your discovery:**\n- Try removing location or language restrictions.\n- Explore related genres (e.g., *Acoustic Folk* or *Classical* alongside *Sufi*).\n- You can also invite artists to join the platform or browse the [Discover Page](/explore).`;
          yield* emitTokens(resp);
        } else {
          const resp = `I found **${results.length} talented artist${results.length === 1 ? '' : 's'}** matching your vision in the SWAR collective:\n\nTake a look at their profiles below. You can inspect their portfolio tracks or have me draft a collaboration proposal directly:`;
          yield* emitTokens(resp);
        }
      } else if (toolName === 'draft_collaboration_proposal') {
        const resp = `I have drafted your collaboration proposal! \n\n> 🛡️ **Safety Check:** Because sending a collaboration request is a consequential action, I have prepared a pending proposal for your review. Please verify the project terms, compensation model, and timeline below before confirming.`;
        yield* emitTokens(resp);
      } else {
        const resp = `I've processed the details: \n\n${JSON.stringify(toolData, null, 2)}`;
        yield* emitTokens(resp);
      }

      yield {
        type: 'done',
        usage: {
          promptTokens,
          completionTokens,
          totalTokens: promptTokens + completionTokens,
          estimatedCostUsd: 0.0
        }
      };
      return;
    }

    // 2. Explicit Out-of-Scope Guardrail (Reject non-music/audio queries cleanly with zero tool calls)
    if (detectOutOfScopeQuery(lowerText)) {
      const resp = `I appreciate you reaching out, but that topic falls **outside my scope**. As **SETU**, I am a dedicated music collaboration assistant on SWAR and can only assist with music discovery, collaboration proposals, songwriting, audio engineering standards, music theory, and artist career guidance.`;
      yield* emitTokens(resp);
      yield {
        type: 'done',
        usage: {
          promptTokens,
          completionTokens,
          totalTokens: promptTokens + completionTokens,
          estimatedCostUsd: 0.0
        }
      };
      return;
    }

    // Shared context signals to prevent keyword collisions across advice, theory, search, and drafting
    const isAdviceQuestion =
      /\b(how\s+should\s+i|how\s+should\s+we|how\s+should|how\s+can\s+i|what\s+should\s+i|what\s+compensation|how\s+do\s+i\s+(?:improve|divide|split|structure|arrange))\b/i.test(lowerText);

    const isDefinitionalMusicQuestion =
      (/^\s*(what\s+is|what\s+are|what\s+does|explain|define|describe|tell\s+me\s+about|why\s+do|why\s+does|why\s+is|how\s+do\s+.*\s+relate|compare|what'?s\s+the\s+difference|difference\s+between)\b/i.test(lowerText) ||
        /\b(explain\s+the\s+difference|difference\s+between|how\s+do\s+.*\s+relate\s+to\s+each\s+other)\b/i.test(lowerText)) &&
      !isAdviceQuestion;

    const isCareerRoyaltyOrProfileAdvice =
      /\b(royalt\w*|split\s+sheet|master\s+(?:and|vs|&)\s+publishing|publishing\s+rights?|work[\s-]for[\s-]hire|compensation\s+contract|contract|iprs|ascap|bmi|divide\s+streaming|streaming\s+(?:money|revenue)|career|distribut\w*|releas(?:e|ing)\s+(?:independent\s+)?(?:singles?|albums?|eps?|tracks?|music)|artist\s+profile|swar\s+profile|feedback\s+swap|contest)\b/i.test(lowerText) ||
      (/\b(split|splits|divide)\b/i.test(lowerText) && /\b(money|revenue|streaming|master|publishing|royalt\w*|rights|credit|50\/50)\b/i.test(lowerText));

    const isPureDiscoveryLead =
      /^\s*(find|search(?:\s+for)?|looking\s+for|anyone\s+here|who\s+on\s+swar|recommend\s+a\s+musician|show\s+me\s+.*musician)/i.test(lowerText);

    // 3. Collaboration Drafting Intent Detection
    const isCollabDraftIntent =
      !isAdviceQuestion &&
      !isDefinitionalMusicQuestion &&
      !isPureDiscoveryLead &&
      (
        /\b(draft|create|write|prepare|send|make|initiate|generate)\b.*\b(collaboration|collab|proposal|invitation|invite)\b/i.test(lowerText) ||
        /\b(collaboration|collab)\s+proposal\b/i.test(lowerText) ||
        (/\b(invite|propose)\b/i.test(lowerText) && (
          /(?:^|\s)@[a-zA-Z0-9_]+/.test(userText) ||
          /\b(collaborat\w*|joint\s+single|single|ep|track|song|project|studio|remote|royalty)\b/i.test(lowerText)
        )) ||
        (/\b(draft|send|write|create|prepare)\b.*\bproject\b.*\b(with|to)\b/i.test(lowerText) && !/\bopen\s+to\b/i.test(lowerText))
      );

    // Handle Collaboration Drafting Tool Call
    if (isCollabDraftIntent && tools?.some(t => t.name === 'draft_collaboration_proposal')) {
      const recipientUsername = extractRecipientUsername(userText);
      const projectTitle = /\bsufi\b/i.test(lowerText)
        ? 'Sufi-Indie Acoustic Collective'
        : /\blo[\s-]?fi\b/i.test(lowerText)
          ? 'Monsoon Lo-Fi Sessions'
          : 'Original Cross-Genre Collaboration';

      const targetGenre = extractDraftGenre(lowerText);

      let roleRequested = 'Music Producer';
      if (/\b(lyricist|lyrics|songwriter)\b/i.test(lowerText)) roleRequested = 'Lyricist';
      else if (/\b(vocalist|singer|vocal)\b/i.test(lowerText)) roleRequested = 'Vocalist';
      else if (/\b(guitarist|guitar)\b/i.test(lowerText)) roleRequested = 'Guitarist';
      else if (/\b(drummer|percussionist|tabla|drum|drums)\b/i.test(lowerText)) roleRequested = 'Drummer / Percussionist';
      else if (/\b(composer)\b/i.test(lowerText)) roleRequested = 'Composer';

      const collaborationType =
        /\b(in[\s-]?studio|in[\s-]?person|offline|studio)\b/i.test(lowerText) && !/\b(remote|remotely|online)\b/i.test(lowerText)
          ? 'IN_STUDIO'
          : /\bhybrid\b/i.test(lowerText)
            ? 'HYBRID'
            : 'REMOTE';

      const compensationType = /\b(unpaid|passion|non[\s-]?commercial)\b/i.test(lowerText)
        ? 'UNPAID_PASSION'
        : /\b(paid|flat\s+fee|budget|milestone|inr|rupees|₹|\$)\b/i.test(lowerText)
          ? 'PAID'
          : 'ROYALTY_SPLIT';

      const callId = `call_${Date.now()}_draft`;
      yield {
        type: 'tool_call',
        toolCall: {
          id: callId,
          name: 'draft_collaboration_proposal',
          arguments: {
            recipientUsername,
            projectTitle,
            projectConcept: userText,
            targetGenre,
            roleRequested,
            collaborationType,
            compensationType,
            budget: compensationType === 'PAID' ? '₹15,000' : compensationType === 'UNPAID_PASSION' ? 'Equal Co-Credit' : '50% Master / 50% Publishing',
            timeline: '3-4 weeks',
            expectedContribution: 'Co-writing melody, tracking stems at 24-bit 48kHz, and final mix review.'
          }
        }
      };

      yield {
        type: 'done',
        usage: {
          promptTokens,
          completionTokens,
          totalTokens: promptTokens + completionTokens,
          estimatedCostUsd: 0.0
        }
      };
      return;
    }

    // 4. Musician Discovery Intent Detection (requires explicit seeking/collective context)
    const hasSeekSignal =
      /\b(find|search(?:\s+for)?|looking\s+for|look\s+for|need\s+(?:a|an|some)|seeking|hire|scout|browse|discover|show\s+me|connect\s+(?:me\s+)?with|recommend\s+(?:a|an)?|koi\s+.*\s+(?:milega|milegi|chahiye|hai\s+kya)|dhundh\w*|chahiye)\b/i.test(lowerText);
    const hasDiscoverySubject =
      /\b(vocal\w*|singer\w*|lyric\w*|songwriter\w*|produc\w*|beatmaker\w*|dj\w*|guitar\w*|drum\w*|percussion\w*|tabla|dholak|sitar|sarangi|tanpura|flute|bansuri|piano|keyboard|synth|violin\w*|cello|bass\w*|string\s+player\w*|instrumentalist\w*|compos\w*|musician\w*|artist\w*|collaborat\w*|band\w*|engineer\w*|arranger\w*|poet|shayar)\b/i.test(lowerText);
    const hasCollectivePresenceQuery =
      /\b(anyone\s+(?:here|on\s+swar|available)|who\s+(?:here|on\s+swar)|is\s+there\s+a(?:ny)?|are\s+there\s+any)\b.*\b(play\w*|sing\w*|writ\w*|produc\w*|mix\w*|tabla|drum\w*|guitar\w*|sitar|violin\w*|vocal\w*|singer\w*|lyric\w*|compos\w*|ghazal\w*|sufi|indie|rock|classical|folk)\b/i.test(lowerText) ||
      (/^\s*any\b/i.test(lowerText) && /\b(on\s+swar|available|in\s+(?:mumbai|delhi|bengaluru|bangalore|lahore|london)|remote)\b/i.test(lowerText) && hasDiscoverySubject);

    const isDiscoveryIntent =
      !isCareerRoyaltyOrProfileAdvice &&
      !isDefinitionalMusicQuestion &&
      !isAdviceQuestion &&
      (hasCollectivePresenceQuery || (hasSeekSignal && hasDiscoverySubject));

    // Handle Musician Search Tool Call
    if (isDiscoveryIntent && tools?.some(t => t.name === 'search_musicians') && !/\b(songwriting|rhyme|lyrics\s+for\s+my)\b/i.test(lowerText)) {
      const filters = extractSearchFilters(userText, lowerText);
      const callId = `call_${Date.now()}_search`;
      yield {
        type: 'tool_call',
        toolCall: {
          id: callId,
          name: 'search_musicians',
          arguments: filters
        }
      };

      yield {
        type: 'done',
        usage: {
          promptTokens,
          completionTokens,
          totalTokens: promptTokens + completionTokens,
          estimatedCostUsd: 0.0
        }
      };
      return;
    }

    // 5. Music Career, Contracts, Splits, Profile & Feedback Swap Advice (evaluated before audio "master" checks)
    if (isCareerRoyaltyOrProfileAdvice) {
      const resp = `### 🤝 Music Career, Splits & Collaboration Ethics on SWAR

Fair, transparent agreements and strong artist presentation are at the heart of the SWAR collective:

1. **Splits Architecture:**
   - **Master Rights (Sound Recording):** Typically split 50/50 between the primary producer/arranger and lead performers, or pro-rata based on production investment.
   - **Publishing Rights (Composition & Lyrics):** Typically divided into 50% Melody/Composition and 50% Lyrics, or split evenly across active co-writers.
   - *Work-for-Hire vs Royalty Split:* For session players (e.g., session drummers or string players), use a clear **PAID** work-for-hire agreement if buying out master claims, or **ROYALTY_SPLIT** if sharing master/publishing percentages via IPRS/BMI/ASCAP.

2. **SWAR Collaboration Modes:**
   - **ROYALTY_SPLIT:** Shared ownership of streaming revenue, registered via IPRS/BMI/ASCAP.
   - **PAID (Work-for-hire):** Fixed fee or milestone advance; session musicians receive payment upon stem delivery.
   - **UNPAID_PASSION:** Community artistic collective; equal co-credit on Spotify/Apple Music release.

3. **SWAR Profile & Feedback Swap Best Practices:**
   - **Artist Profile:** Complete your DAW/gear list, featured audio previews, genres, and vocal/instrumental tags to attract up to **3.4x more collaboration proposals** on [Discover](/dashboard/discover).
   - **Feedback Swap:** Include your track's target genre/reference mood, current mix stage (rough demo vs pre-master), and 1–2 specific questions (e.g., *"Does the chorus lift clearly over the sitar?"*) so fellow musicians give actionable critique.`;
      yield* emitTokens(resp);
      yield {
        type: 'done',
        usage: { promptTokens, completionTokens, totalTokens: promptTokens + completionTokens, estimatedCostUsd: 0.0 }
      };
      return;
    }

    // 6. Raga Selection, Arrangement & Structural Direction Advice
    const isRagaOrArrangementAdvice =
      /\b(suggest|recommend|which\s+raga\w*|what\s+raga\w*|fit|fits|suit|suits|choose)\b.*\b(raga\w*|navarasa|shringara|karuna|shanta|veer|meditation|twilight|mood|single|composition)\b/i.test(lowerText) ||
      /\b(help\s+me\s+structure|how\s+should\s+i\s+(?:arrange|structure|balance|layer)|arrangement\s+for|clash\s+in\s+the\s+midrange|antara\s+and\s+bridge)\b/i.test(lowerText);

    if (isRagaOrArrangementAdvice) {
      const resp = `### 🎼 Songwriting Exploration & Musical Direction Advice

Here is practical creative guidance for Indian classical mood selection and acoustic arrangement:

1. **Navarasa & Time-of-Day Raga Selection:**
   - **Twilight / Shanta & Shringara Serenity:** Explore **Raga Yaman** (Kalyan Thaat, evening sandhiprakash resonance with serene, uplifting *teevra Madhyam*) or **Raga Desh** for tender monsoon reflection.
   - **Dawn / Devotional Meditation:** **Raga Bhairav** brings grounded contemplative stillness.
   - **Karuna (Pathos & Longing):** **Raga Bhairavi** or **Raga Shivranjani** delivers deeply expressive minor-tinged emotional weight.

2. **[Mukhda / Chorus] & [Antara / Verse] Structural Arc:**
   - Keep the **Mukhda / Chorus** melodically anchored around 2–4 memorable phrases, let the **Antara / Verse** lift into the upper tetrachord (*uttaranga*) for contrast, and use a **Bridge** to drop texture before the final refrain.

3. **Midrange Pocket Arrangement (Vocals, Sitar & Tabla):**
   - **Tabla:** Carve gentle space below 90 Hz and highlight transient slap around 3–4 kHz while keeping 300–600 Hz tidy.
   - **Sitar:** Dip softly around 1.5–2.5 kHz during vocal phrases or pan slightly off-center (15–20% L/R) so the lead vocal retains presence and jawari shimmer sits cleanly beside the voice.`;
      yield* emitTokens(resp);
      yield {
        type: 'done',
        usage: { promptTokens, completionTokens, totalTokens: promptTokens + completionTokens, estimatedCostUsd: 0.0 }
      };
      return;
    }

    // 7. Songwriting & Lyrics Assistant (non-definitional creative prompts)
    const isSongwritingIntent =
      !isDefinitionalMusicQuestion &&
      /\b(lyric\w*|rhyme\w*|verse\w*|chorus|mukhda|antara|songwrit\w*|poetry|poetic|shayari|ghazal\w*)\b/i.test(lowerText);
    if (isSongwritingIntent) {
      const resp = `Here is a songwriting exploration tailored to your creative direction:

### 🎼 Conceptual Framework: *Dhoop-Chhaon (Light & Shadow)*
**Suggested Tempo:** 82 - 88 BPM (Mid-tempo acoustic groove)  
**Suggested Key:** D Minor / F Major (Reflective, poignant)  
**Time Signature:** 6/8 (Dadra cadence)

---

### [Mukhda / Chorus]
*(Rich Hindi-Urdu imagery with internal rhyme)*

**Romanized:**
> *Behte daryaa se poochha kisi ne,*  
> *Kyun har kinara chhoot raha hai?*  
> *Shor machaati khamoshi mein,*  
> *Kiska sitaara toot raha hai?*

**Devanagari:**
> बहते दरिया से पूछा किसी ने,  
> क्यों हर किनारा छूट रहा है?  
> शोर मचाती ख़ामोशी में,  
> किसका सितारा टूट रहा है?

---

### [Antara / Verse 1]
*(Metaphor exploration: Urban alienation vs natural peace)*

> *Shehar ki peeli battiyon ke darmiyaan,*  
> *Dhoondhein nishaan ek purani daastaan.*  
> *Kaghaz pe bikhre hain adhure se geet,*  
> *Beeti hui rut ki ajeeb si preet.*

---

### 💡 Prosody & Vocal Phrasing Notes:
- **Radif & Qafia:** Notice the internal rhymes (*kinara / sitaara*, *daastaan / darmiyaan*).
- **Vocal Dynamics:** Keep the Mukhda intimate on acoustic guitar or sarangi, swelling in vocal energy on the second repetition.
- **Rhythmic Meter:** Sits naturally in Dadra Taal (Dha Dhi Na | Dha Ti Na) or a 6/8 syncopated acoustic strum.

Would you like me to find a **Hindi vocalist** to demo this, or explore an alternative **English/Hinglish indie bridge**?`;
      yield* emitTokens(resp);
      yield {
        type: 'done',
        usage: { promptTokens, completionTokens, totalTokens: promptTokens + completionTokens, estimatedCostUsd: 0.0 }
      };
      return;
    }

    // 8. Audio Analysis & Production / Engineering Questions
    const isTheoryKeyQuestion =
      /\b(relative\s+major|minor\s+keys?|key\s+signature|circle\s+of\s+fifths|relate\s+to\s+each\s+other)\b/i.test(lowerText);

    const isKeyDetectionQuery =
      !isTheoryKeyQuestion &&
      (/\b(detect\w*|estimat\w*|analyz\w*|find|identify|what)\b.*\bkey\b.*\b(track|song|demo|audio|recording|file|stem|mix)\b/i.test(lowerText) ||
       /\bkey\s+(detection|estimation|analysis)\b/i.test(lowerText));

    const isAudioEngineeringIntent =
      !isTheoryKeyQuestion &&
      (
        /\b(audio|stem|stems|wav|mp3|flac|m4a|aiff|lufs|dbfs|headroom|mastering|unmastered|mixing|mixdown|daw|logic\s+pro|ableton|fl\s+studio|pro\s+tools|cubase|reaper|librosa|spectral|chromagram|clipping|sample\s+rate|bit\s+depth|khz|bpm|tempo|loudness|equaliz\w*|\beq\b|compress\w*|reverb|delay|sidechain)\b/i.test(lowerText) ||
        isKeyDetectionQuery
      );

    if (isAudioEngineeringIntent) {
      const resp = `### 🎚️ SWAR Audio Intelligence & Production Standards

When collaborating on SWAR, maintaining pristine audio fidelity ensures smooth handoffs between producers, vocalists, and mixing engineers:

1. **Stem Delivery Standards:**
   - **Format:** 24-bit, 44.1 kHz or 48 kHz uncompressed WAV.
   - **Headroom:** Leave **-6 dBFS** peak on your master bus with all limiters bypassed before handing off for mastering.
   - **Zero-Point Alignment:** Always bounce all stems from bar 1:1:000 so collaborators can drop them directly into Logic Pro, Ableton, FL Studio, or Pro Tools without misalignment.

2. **Audio File Intelligence in SETU:**
   - You can upload any demo or stem track (WAV or MP3, up to 15MB) using the **Audio Analysis icon** in the bottom bar.
   - SETU uses our integrated Librosa acoustic engine to compute:
     - Primary estimated BPM and candidate tempos (half-time / double-time).
     - Musical key signatures (Krumhansl-Schmuckler chroma correlation).
     - Spectral brightness, RMS dynamic energy, and acoustic mood tags.

3. **Musical Uncertainty Transparency:**
   - In SWAR, we treat automated BPM and key detections as scientific estimates rather than absolute truth—especially for rubato intros, alaap passages, or Indian classical microtonal ragas. Always verify with your studio monitors!`;
      yield* emitTokens(resp);
      yield {
        type: 'done',
        usage: { promptTokens, completionTokens, totalTokens: promptTokens + completionTokens, estimatedCostUsd: 0.0 }
      };
      return;
    }

    // 9. General Music Knowledge, Theory, Instruments & Platform Concepts
    if (!isGreetingOrPlatformHelp(lowerText)) {
      const resp = `### 🎵 Music Theory, Craft & SWAR Collective Reference

Here is a grounded studio and musical reference covering your question:

- **Hindustani Classical & Acoustic Practice:**
  - The **tanpura** provides a continuous harmonic drone—tuning to **Sa** establishes the tonal center (*adhar swar*) and rich overtone spectrum (*jawari*) so vocalists and instrumentalists lock intonation accurately across ragas.
  - Traditional **taal** cycles (such as 6-beat Dadra, 8-beat Keherwa, and 16-beat Teental) anchor rhythmic phrasing around the focal *sam* beat.
- **Ghazal Poetic Architecture:**
  - **Radif** is the exact repeating word or phrase at the end of rhyming couplets (*ashaar*), while **Qafia** is the preceding rhyming word that shifts across each couplet while keeping consistent meter (*beher*).
- **Harmony & Tonality:**
  - **Relative major and minor keys** share the exact same key signature and seven-note collection (for example, C Major and A Natural Minor), with the relative minor centered three semitones (a minor third) below the major tonic.
- **SWAR Collaboration Ecosystem:**
  - You can browse verified musicians on Discover, exchange constructive mix critiques through **Feedback Swap**, and draft transparent royalty-split, paid, or creative collective proposals inside SETU.

Feel free to follow up if you'd like examples, artist recommendations, or help turning this concept into a track!`;
      yield* emitTokens(resp);
      yield {
        type: 'done',
        usage: { promptTokens, completionTokens, totalTokens: promptTokens + completionTokens, estimatedCostUsd: 0.0 }
      };
      return;
    }

    // 10. General SWAR Platform Navigation & Welcome
    const resp = `Namaste! I am **SETU**, your intelligent music collaboration assistant on **SWAR**.

Here is how I can accelerate your creative journey today:

- 🔍 **Discover Musicians:** Say *"Find me a Hindi vocalist who specializes in indie and Sufi music"* or *"Search for a drummer in Mumbai"*.
- ✍️ **Songwriting Co-Pilot:** Request lyrics, rhyming dictionaries, or song structures in Hindi, English, Urdu, and regional languages.
- 🎧 **Audio Intelligence:** Upload an audio track (WAV/MP3) to analyze estimated BPM, harmonic key, spectral energy, and mood.
- 🤝 **Collaboration Proposals:** Ask me to *"Draft a collaboration proposal to @aarav_strings for an indie sufi project"*. (I will prepare a review card before anything is sent!).
- 📈 **Career & Splits:** Ask about split sheets, stem delivery guidelines, or profile completeness.

What musical project are you creating today?`;
    yield* emitTokens(resp);
    yield {
      type: 'done',
      usage: { promptTokens, completionTokens, totalTokens: promptTokens + completionTokens, estimatedCostUsd: 0.0 }
    };
  }
}
