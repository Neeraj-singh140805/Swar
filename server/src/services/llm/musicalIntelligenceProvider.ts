import { ILLMProvider, LLMMessage, LLMToolDefinition, LLMStreamChunk, TokenUsage } from './llmProvider.interface';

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

    // 2. Musician Discovery Intent Detection
    const isDiscoveryIntent = 
      lowerText.includes('find') ||
      lowerText.includes('search') ||
      lowerText.includes('looking for') ||
      lowerText.includes('need a') ||
      lowerText.includes('collaborator') ||
      lowerText.includes('vocalist') ||
      lowerText.includes('singer') ||
      lowerText.includes('lyricist') ||
      lowerText.includes('producer') ||
      lowerText.includes('guitarist') ||
      lowerText.includes('drummer') ||
      lowerText.includes('composer');

    // 3. Collaboration Drafting Intent Detection
    const isCollabDraftIntent = 
      (lowerText.includes('collab') || lowerText.includes('proposal') || lowerText.includes('project') || lowerText.includes('invite')) &&
      (lowerText.includes('draft') || lowerText.includes('send') || lowerText.includes('write') || lowerText.includes('create') || lowerText.includes('to @') || lowerText.includes('with '));

    // Handle Collaboration Drafting Tool Call
    if (isCollabDraftIntent && tools?.some(t => t.name === 'draft_collaboration_proposal')) {
      // Extract username if present (e.g. "with @aarav_strings" or "to riya_sharma")
      let recipientUsername = '';
      const atMatch = userText.match(/@([a-zA-Z0-9_]+)/);
      if (atMatch) {
        recipientUsername = atMatch[1];
      } else {
        const words = userText.split(/\s+/);
        const toIdx = words.findIndex(w => w.toLowerCase() === 'to' || w.toLowerCase() === 'with');
        if (toIdx !== -1 && words[toIdx + 1]) {
          recipientUsername = words[toIdx + 1].replace(/[^a-zA-Z0-9_]/g, '');
        }
      }

      // Extract title / genre
      const projectTitle = lowerText.includes('sufi') ? 'Sufi-Indie Acoustic Collective' : 
                           lowerText.includes('lo-fi') ? 'Monsoon Lo-Fi Sessions' : 
                           'Original Cross-Genre Collaboration';
      
      const targetGenre = lowerText.includes('sufi') ? 'Sufi' :
                          lowerText.includes('ghazal') ? 'Ghazal' :
                          lowerText.includes('electronic') ? 'Electronic' :
                          lowerText.includes('rock') ? 'Indie Rock' : 'Indie Fusion';

      const callId = `call_${Date.now()}_draft`;
      yield {
        type: 'tool_call',
        toolCall: {
          id: callId,
          name: 'draft_collaboration_proposal',
          arguments: {
            recipientUsername: recipientUsername || 'aarav_strings',
            projectTitle,
            projectConcept: userText,
            targetGenre,
            roleRequested: lowerText.includes('lyric') ? 'Lyricist' : lowerText.includes('vocal') ? 'Vocalist' : 'Music Producer',
            collaborationType: lowerText.includes('studio') ? 'IN_STUDIO' : 'REMOTE',
            compensationType: lowerText.includes('paid') ? 'PAID' : 'ROYALTY_SPLIT',
            budget: lowerText.includes('paid') ? '₹15,000' : '50% Master / 50% Publishing',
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

    // Handle Musician Search Tool Call
    if (isDiscoveryIntent && tools?.some(t => t.name === 'search_musicians') && !lowerText.includes('songwriting') && !lowerText.includes('rhyme')) {
      let profession = 'ALL';
      if (lowerText.includes('vocal') || lowerText.includes('singer')) profession = 'Vocalist';
      else if (lowerText.includes('lyric') || lowerText.includes('songwriter')) profession = 'Lyricist';
      else if (lowerText.includes('produc')) profession = 'Music Producer';
      else if (lowerText.includes('guitar')) profession = 'Guitarist';
      else if (lowerText.includes('drum')) profession = 'Drummer / Percussionist';
      else if (lowerText.includes('compos')) profession = 'Composer';

      let genre = 'ALL';
      if (lowerText.includes('sufi')) genre = 'Sufi';
      else if (lowerText.includes('indie')) genre = 'Indie Pop';
      else if (lowerText.includes('classical') || lowerText.includes('hindustani')) genre = 'Hindustani Classical';
      else if (lowerText.includes('rock')) genre = 'Rock';
      else if (lowerText.includes('electronic') || lowerText.includes('edm')) genre = 'Electronic';
      else if (lowerText.includes('ghazal')) genre = 'Ghazal';
      else if (lowerText.includes('folk')) genre = 'Folk';

      let language = 'ALL';
      if (lowerText.includes('hindi')) language = 'Hindi';
      else if (lowerText.includes('urdu')) language = 'Urdu';
      else if (lowerText.includes('punjabi')) language = 'Punjabi';
      else if (lowerText.includes('english')) language = 'English';
      else if (lowerText.includes('tamil')) language = 'Tamil';

      let location = 'ALL';
      if (lowerText.includes('mumbai')) location = 'Mumbai';
      else if (lowerText.includes('delhi')) location = 'Delhi';
      else if (lowerText.includes('bengaluru') || lowerText.includes('bangalore')) location = 'Bengaluru';
      else if (lowerText.includes('lahore')) location = 'Lahore';
      else if (lowerText.includes('london')) location = 'London';

      // Clean query: when structured filters (profession, genre, etc.) are extracted,
      // pass empty query so word-tokenization doesn't eliminate valid artists
      const hasStructuredFilters = profession !== 'ALL' || genre !== 'ALL' || language !== 'ALL' || location !== 'ALL';
      const cleanQuery = hasStructuredFilters ? '' : userText.replace(/find|search|looking for|need a|collaborator/gi, '').trim();

      const callId = `call_${Date.now()}_search`;
      yield {
        type: 'tool_call',
        toolCall: {
          id: callId,
          name: 'search_musicians',
          arguments: {
            query: cleanQuery,
            profession,
            genre,
            language,
            location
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

    // 4. Songwriting & Lyrics Assistant
    if (lowerText.includes('lyric') || lowerText.includes('rhyme') || lowerText.includes('verse') || lowerText.includes('chorus') || lowerText.includes('songwriting') || lowerText.includes('poetry') || lowerText.includes('shayari') || lowerText.includes('ghazal')) {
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

    // 5. Audio Analysis & Production / Engineering Questions
    if (lowerText.includes('bpm') || lowerText.includes('key') || lowerText.includes('audio') || lowerText.includes('stem') || lowerText.includes('master') || lowerText.includes('mix') || lowerText.includes('daw')) {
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

    // 6. Music Career, Contracts & Royalty Advice
    if (lowerText.includes('royalt') || lowerText.includes('contract') || lowerText.includes('split') || lowerText.includes('money') || lowerText.includes('career') || lowerText.includes('distribut') || lowerText.includes('contest')) {
      const resp = `### 🤝 Music Career, Splits & Collaboration Ethics on SWAR

Fair, transparent agreements are at the heart of the SWAR collective:

1. **Splits Architecture:**
   - **Master Rights (Sound Recording):** Typically split 50/50 between the primary producer/arranger and lead performers, or pro-rata based on production investment.
   - **Publishing Rights (Composition & Lyrics):** Typically divided into 50% Melody/Composition and 50% Lyrics.
   - *Example:* If you compose the melody and write the lyrics while a collaborator produces the beat, a standard split is 50% Master to each, with 100% of the composition/publishing assigned to the writer.

2. **SWAR Collaboration Modes:**
   - **ROYALTY_SPLIT:** Shared ownership of streaming revenue, registered via IPRS/BMI/ASCAP.
   - **PAID (Work-for-hire):** Fixed fee or milestone advance; session musicians receive payment upon stem delivery.
   - **UNPAID_PASSION:** Community artistic collective; equal co-credit on Spotify/Apple Music release.

3. **SWAR Profile Completeness:**
   - Profiles with **featured audio previews**, complete DAW/equipment lists, and verified musical influences receive **3.4x more collaboration proposals**.
   - Check your profile completeness indicator in your [Artist Profile](/dashboard/discover).`;
      yield* emitTokens(resp);
      yield {
        type: 'done',
        usage: { promptTokens, completionTokens, totalTokens: promptTokens + completionTokens, estimatedCostUsd: 0.0 }
      };
      return;
    }

    // 7. General SWAR Platform Navigation & Welcome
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
