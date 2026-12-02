import { QuizQuestion, DailyMicroChallenge } from '../../../shared/types';

export interface GenreFixture {
  quizQuestions: QuizQuestion[];
  microChallenge: {
    title: string;
    instructions: string;
    constraints: {
      durationMaxSec?: number;
      language?: string;
      keyOrRaga?: string;
      notes?: string;
    };
    submissionType: 'audio' | 'text' | 'both';
  };
}

export const FALLBACK_GENRE_FIXTURES: Record<string, GenreFixture> = {
  Hindustani: {
    quizQuestions: [
      {
        id: 'hind-fb-1',
        question: 'Which of the following ragas belongs to the Kafi Thaat and is traditionally performed during the late afternoon or early night?',
        options: ['Raga Bhimpalasi', 'Raga Yaman', 'Raga Bhairav', 'Raga Todi'],
        correctAnswerIndex: 0,
        explanation: 'Raga Bhimpalasi belongs to the Kafi Thaat (Ga, Ni komal) and is traditionally performed in the late afternoon (third prahar).',
        difficulty: 'Intermediate',
        category: 'raga/scale',
        sourceHint: 'Bhatkhande Kramik Pustak Malika, Vol. 3'
      },
      {
        id: 'hind-fb-2',
        question: 'In Teentaal, which beat (matra) carries the "Khali" (wave)?',
        options: ['Matra 5', 'Matra 9', 'Matra 13', 'Matra 1'],
        correctAnswerIndex: 1,
        explanation: 'Teentaal has 16 beats divided 4-4-4-4. The Sam is on 1, Tali on 5 and 13, and the Khali falls on beat 9.',
        difficulty: 'Beginner',
        category: 'rhythm/taal',
        sourceHint: 'Standard Hindustani Tala Shastra'
      },
      {
        id: 'hind-fb-3',
        question: 'Which ancient musical treatise first formalized the 22 Shrutis system and the concept of Grama-Murchhana?',
        options: ['Brihaddeshi by Matanga', 'Natyashastra by Bharata Muni', 'Sangita Ratnakara by Sarangadeva', 'Swaramela Kalanidhi'],
        correctAnswerIndex: 1,
        explanation: 'Bharata Muni’s Natyashastra (circa 200 BCE – 200 CE) Chapter 28 outlines the 22 Shrutis using the Sarana Chatushtayi experiment.',
        difficulty: 'Advanced',
        category: 'theory',
        sourceHint: 'Natyashastra, Chapter 28'
      },
      {
        id: 'hind-fb-4',
        question: 'What is the drone-providing wooden stringed instrument indispensable to Hindustani classical vocal performance?',
        options: ['Sarangi', 'Tanpura (Tambura)', 'Dilruba', 'Santoor'],
        correctAnswerIndex: 1,
        explanation: 'The Tanpura provides the fundamental tonic (Sa-Pa or Sa-Ma) and harmonic resonance continuously during recitals.',
        difficulty: 'Beginner',
        category: 'instrument',
        sourceHint: 'Indian Musicological Society Glossary'
      },
      {
        id: 'hind-fb-5',
        question: 'Which legendary maestro was court musician to Emperor Akbar and a pioneer of the Gwalior Dhrupad tradition?',
        options: ['Miyan Tansen', 'Amir Khusrau', 'Swami Haridas', 'Baiju Bawra'],
        correctAnswerIndex: 0,
        explanation: 'Miyan Tansen was one of the Navaratnas (Nine Jewels) in Emperor Akbar’s court and created seminal ragas like Miyan ki Todi and Darbari Kanada.',
        difficulty: 'Beginner',
        category: 'history and artists',
        sourceHint: 'Ain-i-Akbari by Abu\'l-Fazl'
      }
    ],
    microChallenge: {
      title: 'Midnight Darbari Meend Exploration',
      instructions: 'Record a 30 to 60-second vocal or instrumental phrase capturing the deep, slow oscillations (andolan) on Komal Ga and Komal Dha in the lower octave (Mandra Saptak).',
      constraints: {
        durationMaxSec: 60,
        keyOrRaga: 'Raga Darbari Kanada',
        notes: 'Focus on gravity, breath control, and unbroken glide (meend).'
      },
      submissionType: 'audio'
    }
  },

  Carnatic: {
    quizQuestions: [
      {
        id: 'carn-fb-1',
        question: 'In the 72 Melakarta system devised by Venkatamakhin, what is the 29th Melakarta raga?',
        options: ['Mayamalavagowla', 'Kharaharapriya', 'Dheerasankarabharanam', 'Kalyani'],
        correctAnswerIndex: 2,
        explanation: 'The 29th Melakarta is Dheerasankarabharanam, corresponding to the Western Major scale (Bilawal Thaat).',
        difficulty: 'Intermediate',
        category: 'raga/scale',
        sourceHint: 'Chaturdandi Prakasika by Venkatamakhin'
      },
      {
        id: 'carn-fb-2',
        question: 'Which percussion instrument in Carnatic music is an earthenware clay pot with brass fillings?',
        options: ['Mridangam', 'Ghatam', 'Kanjira', 'Morsing'],
        correctAnswerIndex: 1,
        explanation: 'The Ghatam is a specially tempered baked clay pot played with fingers, thumbs, palms, and the bellies of both hands.',
        difficulty: 'Beginner',
        category: 'instrument',
        sourceHint: 'Sangita Sampradaya Pradarsini'
      },
      {
        id: 'carn-fb-3',
        question: 'Who among the following comprises the venerable "Musical Trinity" (Trimurti) of Carnatic music?',
        options: [
          'Tyagaraja, Muthuswami Dikshitar, and Syama Sastri',
          'Purandara Dasa, Kanaka Dasa, and Annamacharya',
          'Swathi Thirunal, Patnam Subramania Iyer, and Gopalakrishna Bharati',
          'Papanasam Sivan, Muthiah Bhagavathar, and Koteeswara Iyer'
        ],
        correctAnswerIndex: 0,
        explanation: 'Saint Tyagaraja, Muthuswami Dikshitar, and Syama Sastri were 18th-century contemporaries in Thanjavur who revolutionized Carnatic composition.',
        difficulty: 'Beginner',
        category: 'history and artists',
        sourceHint: 'Madras Music Academy Chronicles'
      },
      {
        id: 'carn-fb-4',
        question: 'What is the structure of the most common Carnatic Tala: Adi Tala (Chaturasra Jati Triputa Tala)?',
        options: ['Laghu (4) + Dhrutam (2) + Dhrutam (2) = 8 beats', 'Laghu (3) + Dhrutam (2) = 5 beats', 'Dhrutam (2) + Anudhrutam (1) = 3 beats', 'Laghu (7) + Dhrutam (2) = 9 beats'],
        correctAnswerIndex: 0,
        explanation: 'Adi Tala comprises one Chaturasra Laghu (clap and 3 finger counts = 4) and two Dhrutams (clap and wave = 2 + 2), totaling 8 aksharas.',
        difficulty: 'Beginner',
        category: 'rhythm/taal',
        sourceHint: 'Carnatic Tala Prakarana'
      },
      {
        id: 'carn-fb-5',
        question: 'What is the improvisational format where a vocalist or instrumentalist invents melodic patterns using solfa swara syllables?',
        options: ['Alapana', 'Neraval', 'Kalpanaswara', 'Tanam'],
        correctAnswerIndex: 2,
        explanation: 'Kalpanaswara (swaraprastara) is the structured improvisation using solfege syllables (Sa, Ri, Ga, Ma, Pa, Dha, Ni) fitted strictly into the tala cycle.',
        difficulty: 'Intermediate',
        category: 'theory',
        sourceHint: 'Musicological Studies in South Indian Music'
      }
    ],
    microChallenge: {
      title: 'Kalyani Korvai Sprint',
      instructions: 'Construct and perform a short 3-part rhythmic cadence (trikalam or makutam) in Adi Tala concluding precisely on the Sam (Beat 1). Audio submission or written notation accepted.',
      constraints: {
        durationMaxSec: 45,
        keyOrRaga: 'Mecha Kalyani (65th Melakarta)',
        notes: 'Keep the 3-part repetition symmetrical with distinct pause intervals (karvai).'
      },
      submissionType: 'both'
    }
  },

  Sufi: {
    quizQuestions: [
      {
        id: 'sufi-fb-1',
        question: 'Which 13th-century polymath and disciple of Hazrat Nizamuddin Auliya is hailed as the father of Qawwali and inventor of the Tarana?',
        options: ['Amir Khusrau', 'Bulleh Shah', 'Baba Farid', 'Shah Abdul Latif Bhittai'],
        correctAnswerIndex: 0,
        explanation: 'Hazrat Amir Khusrau (1253–1325 CE) fused Persian and Hindavi idioms to inaugurate the spiritual Qawwali assembly at Nizamuddin Dargah.',
        difficulty: 'Beginner',
        category: 'history and artists',
        sourceHint: 'Tuhfat-us-Sighar by Amir Khusrau'
      },
      {
        id: 'sufi-fb-2',
        question: 'What is the primary spiritual objective of the Sema (sacred listening assembly) in Sufi musical philosophy?',
        options: ['Intellectual debate', 'Wajd (spiritual ecstasy and divine remembrance)', 'Technical vocal exhibition', 'Court entertainment'],
        correctAnswerIndex: 1,
        explanation: 'In Sufi metaphysics, Sema is designed to lead the seeker into Wajd (spiritual absorption) through Zikr (remembrance of the Divine).',
        difficulty: 'Intermediate',
        category: 'theory',
        sourceHint: 'Kashf al-Mahjub by Ali Hujwiri (Data Ganj Bakhsh)'
      },
      {
        id: 'sufi-fb-3',
        question: 'Which Punjabi Sufi poet penned the immortal mystic verse "Bullah Ki Jaana Main Kaun"?',
        options: ['Sultan Bahu', 'Bulleh Shah', 'Waris Shah', 'Khwaja Ghulam Farid'],
        correctAnswerIndex: 1,
        explanation: 'Hazrat Bulleh Shah (1680–1757) composed Kafi verses interrogating the ego and seeking union with Murshid Shah Inayat.',
        difficulty: 'Beginner',
        category: 'lyrics and poetry',
        sourceHint: 'Kafian Bulleh Shah'
      },
      {
        id: 'sufi-fb-4',
        question: 'In traditional Qawwali ensembles, what vocal technique is used by the lead singer when repeating and expanding a mystic couplet dynamically?',
        options: ['Gira-bandi (knotting/improvisatory insertion)', 'Vilambit Khyal', 'Taan-bazi', 'Sargam'],
        correctAnswerIndex: 0,
        explanation: 'Gira-bandi is the art of spontaneously weaving related couplets (gira) from different poets that amplify the spiritual emotion of the main verse.',
        difficulty: 'Advanced',
        category: 'theory',
        sourceHint: 'The Sufi Qawwali Tradition: Studies in Ethnomusicology'
      },
      {
        id: 'sufi-fb-5',
        question: 'Which instrument, characterized as a reed flute played by the Mevlevi Dervishes, symbolizes the soul separated from its source?',
        options: ['Ney', 'Duduk', 'Rabab', 'Kamancheh'],
        correctAnswerIndex: 0,
        explanation: 'The Ney (reed flute) opens Jalaluddin Rumi’s Masnavi: "Listen to the reed how it complains, telling a tale of separations."',
        difficulty: 'Intermediate',
        category: 'instrument',
        sourceHint: 'Masnavi-i Ma\'navi by Mevlana Rumi'
      }
    ],
    microChallenge: {
      title: 'Spiritual Zikr Clapping & Vocal Hook',
      instructions: 'Record a rhythmic chant (30-50 seconds) combining dual-hand percussive clapping with a repetitive melodic invocation exploring longing and devotion.',
      constraints: {
        durationMaxSec: 50,
        notes: 'Emphasize dynamic tempo acceleration (shitab) while maintaining steady groove.'
      },
      submissionType: 'audio'
    }
  },

  Ghazal: {
    quizQuestions: [
      {
        id: 'ghaz-fb-1',
        question: 'In classical Urdu/Persian Ghazal prosody, what is the repeating refrain word or phrase at the end of each couplet called?',
        options: ['Qafiya', 'Radif', 'Matla', 'Maqta'],
        correctAnswerIndex: 1,
        explanation: 'The Radif is the exact word or phrase repeated at the conclusion of both lines of the opening couplet (Matla) and the second line of every subsequent sher.',
        difficulty: 'Beginner',
        category: 'lyrics and poetry',
        sourceHint: 'Ilm-e-Arooz (Urdu Poetics Manual)'
      },
      {
        id: 'ghaz-fb-2',
        question: 'What is the rhyming word immediately preceding the Radif called in Ghazal meter?',
        options: ['Qafiya', 'Behr', 'Takhallis', 'Misra'],
        correctAnswerIndex: 0,
        explanation: 'The Qafiya is the rhyming pattern (e.g. Raaz, Nawaaz, Saaz) that directly precedes the constant Radif.',
        difficulty: 'Beginner',
        category: 'lyrics and poetry',
        sourceHint: 'Dars-e-Balaghat'
      },
      {
        id: 'ghaz-fb-3',
        question: 'Which iconic maestro is universally reverenced as the "Shahenshah-e-Ghazal" (King of Ghazal)?',
        options: ['Mehdi Hassan', 'Jagjit Singh', 'Ghulam Ali', 'Talat Mahmood'],
        correctAnswerIndex: 0,
        explanation: 'Khan Sahib Mehdi Hassan (1927–2012) revolutionized Ghazal gayaki by anchoring it rigorously in classical Hindustani ragas.',
        difficulty: 'Beginner',
        category: 'history and artists',
        sourceHint: 'All India Radio Archives'
      },
      {
        id: 'ghaz-fb-4',
        question: 'What is the opening couplet of a Ghazal that establishes the meter, Qafiya, and Radif called?',
        options: ['Maqta', 'Matla', 'Husn-e-Matla', 'Fard'],
        correctAnswerIndex: 1,
        explanation: 'The Matla is the first sher where both hemistiches (misra-e-oola and misra-e-sani) share the rhyming Qafiya and Radif.',
        difficulty: 'Intermediate',
        category: 'theory',
        sourceHint: 'A History of Urdu Literature'
      },
      {
        id: 'ghaz-fb-5',
        question: 'Which master poet of Old Delhi wrote: "Dil hi to hai na sang-o-khisht dard se bhar na aaye kyon"?',
        options: ['Mir Taqi Mir', 'Mirza Asadullah Khan Ghalib', 'Allama Iqbal', 'Faiz Ahmad Faiz'],
        correctAnswerIndex: 1,
        explanation: 'Mirza Ghalib (1797–1869) composed this iconic ghazal questioning the restraint of human sorrow.',
        difficulty: 'Intermediate',
        category: 'lyrics and poetry',
        sourceHint: 'Diwan-e-Ghalib'
      }
    ],
    microChallenge: {
      title: 'Original Two-Line Sher Composition',
      instructions: 'Write or vocalize an original 2-line couplet (Sher) respecting a consistent Radif and Qafiya. Text submission or melodious acoustic vocalization accepted.',
      constraints: {
        language: 'Hindi / Urdu / Hindustani',
        notes: 'Ensure both lines adhere to a shared rhythmic cadence (wazn).'
      },
      submissionType: 'both'
    }
  },

  'Indie pop': {
    quizQuestions: [
      {
        id: 'ind-fb-1',
        question: 'What chord progression, famously built on I - V - vi - IV, forms the harmonic backbone of countless contemporary acoustic and indie anthems?',
        options: ['The "Four Chord" Pop Progression', 'Twelve-Bar Blues', 'Coltrane Changes', 'Rhythm Changes'],
        correctAnswerIndex: 0,
        explanation: 'The I - V - vi - IV progression (e.g. C - G - Am - F) is the ubiquitous harmonic sequence defining popular acoustic songwriting.',
        difficulty: 'Beginner',
        category: 'theory',
        sourceHint: 'Contemporary Harmonic Analysis for Songwriters'
      },
      {
        id: 'ind-fb-2',
        question: 'What acoustic guitar technique involves slapping the low strings or body with the thumb to generate a kick-drum pulse while picking chords?',
        options: ['Percussive Fingerstyle', 'Sweep Picking', 'Tremolo Picking', 'Chicken Pickin'],
        correctAnswerIndex: 0,
        explanation: 'Percussive fingerstyle (popularized by modern indie acoustic guitarists) treats the guitar body as both a polyphonic instrument and drum kit.',
        difficulty: 'Intermediate',
        category: 'instrument',
        sourceHint: 'Acoustic Guitar Magazine Masterclass Series'
      },
      {
        id: 'ind-fb-3',
        question: 'In indie production, what recording device is intentionally utilized to produce analog saturation, hiss, and warm nostalgic flutter?',
        options: ['Cassette Tape Recorder / 4-Track', '192kHz Digital Interface', 'Auto-Tune Pro', 'Phase Inverter'],
        correctAnswerIndex: 0,
        explanation: 'Vintage cassette four-tracks (like the Tascam Portastudio) are staples of indie and bedroom pop aesthetics for organic tape compression.',
        difficulty: 'Beginner',
        category: 'theory',
        sourceHint: 'Tape Op: The Creative Music Recording Magazine'
      },
      {
        id: 'ind-fb-4',
        question: 'What dynamic songwriting section contrasts with the verse and chorus by introducing a fresh chord sequence and emotional pivot before the final climax?',
        options: ['Bridge (Middle Eight)', 'Outro', 'Pre-chorus', 'Intro hook'],
        correctAnswerIndex: 0,
        explanation: 'The Bridge or Middle Eight provides harmonic contrast, narrative revelation, and renewed momentum heading into the climactic chorus.',
        difficulty: 'Beginner',
        category: 'theory',
        sourceHint: 'Songwriting Secrets of the Beatles'
      },
      {
        id: 'ind-fb-5',
        question: 'Which indie movement in South Asia emerged during the 1990s as a vibrant television and cassette alternative to mainstream film playback singing?',
        options: ['Indipop (Lucky Ali, Euphoria, Colonial Cousins)', 'Bombay Jazz Club', 'Carnatic Progressive', 'Dhrupad Revival'],
        correctAnswerIndex: 0,
        explanation: 'The 1990s Indipop explosion brought singer-songwriters like Lucky Ali and bands like Euphoria to national cultural prominence.',
        difficulty: 'Intermediate',
        category: 'history and artists',
        sourceHint: 'Indian Popular Music: History and Aesthetics'
      }
    ],
    microChallenge: {
      title: 'Acoustic 4-Bar Hook Sprint',
      instructions: 'Compose and record a catchy 20-40 second indie vocal hook over an acoustic instrument or finger-snap groove. Must include a memorable melodic lift.',
      constraints: {
        durationMaxSec: 40,
        notes: 'Prioritize melodic intimacy and raw room acoustics over heavy processing.'
      },
      submissionType: 'audio'
    }
  }
};

// Generic fallback for genres not explicitly detailed above
export function getFallbackFixture(genre: string): GenreFixture {
  return FALLBACK_GENRE_FIXTURES[genre] || getGenericFallbackFixture(genre);
}

export function getGenericFallbackFixture(genre: string): GenreFixture {
  return {
    quizQuestions: [
      {
        id: `${genre.toLowerCase().replace(/\s+/g, '-')}-fb-1`,
        question: `In ${genre} music, what is the term for the fundamental pitch or tonal center around which melodic lines revolve?`,
        options: ['Tonic (Sa / Key Center)', 'Dominant', 'Subdominant', 'Diminished Fifth'],
        correctAnswerIndex: 0,
        explanation: `The tonic represents the tonal resting place and harmonic foundation across ${genre} traditions.`,
        difficulty: 'Beginner',
        category: 'theory',
        sourceHint: 'Universal Musical Acoustics Treatise'
      },
      {
        id: `${genre.toLowerCase().replace(/\s+/g, '-')}-fb-2`,
        question: `Which element distinguishes live ${genre} performance from pre-recorded electronic tracks?`,
        options: ['Spontaneous improvisation and human micro-timing', 'Strict quantization to a grid', 'Absence of dynamics', 'Static pitch correction'],
        correctAnswerIndex: 0,
        explanation: 'Organic micro-timing (swing, rubato) and spontaneous melodic ornamentation define acoustic and improvisational vitality.',
        difficulty: 'Intermediate',
        category: 'theory',
        sourceHint: 'Ethnomusicology and Performance Practice Studies'
      },
      {
        id: `${genre.toLowerCase().replace(/\s+/g, '-')}-fb-3`,
        question: `What rhythmic device involves accenting weak or unexpected beats against the established pulse in ${genre}?`,
        options: ['Syncopation', 'Monophony', 'Equal Temperament', 'Dissonance'],
        correctAnswerIndex: 0,
        explanation: 'Syncopation displaces regular accents to create rhythmic tension, bounce, and groove.',
        difficulty: 'Beginner',
        category: 'rhythm/taal',
        sourceHint: 'Rhythm and Meter Handbook'
      },
      {
        id: `${genre.toLowerCase().replace(/\s+/g, '-')}-fb-4`,
        question: `How are traditional scales categorized in modal music systems relevant to ${genre}?`,
        options: ['By specific interval formulas and parent modes', 'Solely by tempo', 'By the physical weight of instruments', 'By song duration'],
        correctAnswerIndex: 0,
        explanation: 'Modal systems classify scales based on step-intervals (tones, semitones, microtones) and their ascending/descending rules.',
        difficulty: 'Intermediate',
        category: 'raga/scale',
        sourceHint: 'Comparative Modal Systems'
      },
      {
        id: `${genre.toLowerCase().replace(/\s+/g, '-')}-fb-5`,
        question: `What is the role of oral transmission (Guru-Shishya / Ustad-Shagird / apprentice tradition) in ${genre}?`,
        options: ['Preserving subtle nuances, ornamentation, and lineage secrets', 'Replacing all practice', 'Automating audio mixing', 'Standardizing western notation'],
        correctAnswerIndex: 0,
        explanation: 'Oral lineage transmission preserves microtonal nuances, breath control, and stylistic phrasing that cannot be captured in static sheet music.',
        difficulty: 'Beginner',
        category: 'history and artists',
        sourceHint: 'Oral Traditions in Global Music Heritage'
      }
    ],
    microChallenge: {
      title: `${genre} Expressive Solo Phrase`,
      instructions: `Record a 30-60 second performance or vocal melody exploring the soulful emotional core (bhaav) of ${genre}.`,
      constraints: {
        durationMaxSec: 60,
        notes: 'Focus on purity of tone, dynamic phrasing, and emotional conviction.'
      },
      submissionType: 'audio'
    }
  };
}
