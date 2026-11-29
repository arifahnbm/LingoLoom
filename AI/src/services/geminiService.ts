import { GoogleGenAI, Type } from '@google/genai';
import {
  AutoFillContext,
  AutoFillResponse,
  EvaluateAnswerResponse,
  EvaluateVerdict,
  MicroStoryResponse,
  StoryLevel,
  StoryWordInput,
} from '../types/ai';
import {
  generateMockAutoFill,
  generateMockEvaluateAnswer,
  generateMockMicroStory,
} from './mockService';

const DEFAULT_MODEL_NAME = process.env.GEMINI_MODEL || 'gemini-flash-lite-latest';

const DEPRECATED_MODELS = new Set([
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
  'gemini-1.5-flash',
]);

const FALLBACK_MODELS = [
  'gemini-flash-lite-latest',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-flash-latest',
];

export interface DynamicGeminiConfig {
  model?: string;
  apiKey?: string;
}

function getGeminiClient(overrideApiKey?: string): GoogleGenAI | null {
  const apiKey = overrideApiKey?.trim() || process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your-gemini-api-key') {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

function buildModelCandidates(requestedModel?: string): string[] {
  const preferred = requestedModel?.trim() || DEFAULT_MODEL_NAME;
  const list: string[] = [];

  if (preferred && !DEPRECATED_MODELS.has(preferred)) {
    list.push(preferred);
  }

  for (const m of FALLBACK_MODELS) {
    if (!list.includes(m)) {
      list.push(m);
    }
  }

  return list;
}

function parseJsonSafely<T>(rawText: string): T {
  const trimmed = rawText.trim();
  const cleaned = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

async function generateWithFallback(
  client: GoogleGenAI,
  models: string[],
  contents: string,
  config: Record<string, unknown>
): Promise<string> {
  let lastError: unknown = null;

  for (const model of models) {
    try {
      const response = await client.models.generateContent({
        model,
        contents,
        config,
      });

      if (response.text && response.text.trim()) {
        return response.text;
      }
      throw new Error(`Empty response from ${model}`);
    } catch (error) {
      lastError = error;
      const errMsg = error instanceof Error ? error.message : 'Unknown error';
      console.warn(
        `[Gemini Fallback] Model "${model}" gagal (${errMsg.slice(0, 120)}), mencoba model berikutnya...`
      );
    }
  }

  throw lastError || new Error('Semua model Gemini gagal merespons.');
}

function normalizeAcceptedMeanings(items: unknown): string[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of items) {
    if (typeof raw !== 'string') continue;
    const cleaned = raw.trim().toLowerCase();
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      result.push(cleaned);
    }
  }
  return result.slice(0, 8);
}

export async function generateAutoFill(
  word: string,
  context: AutoFillContext = 'daily',
  runtimeConfig?: DynamicGeminiConfig
): Promise<AutoFillResponse> {
  const cleanedWord = word.trim();
  const client = getGeminiClient(runtimeConfig?.apiKey);
  const modelCandidates = buildModelCandidates(runtimeConfig?.model);

  if (!client) {
    return generateMockAutoFill(cleanedWord, context);
  }

  const contextLabel: Record<AutoFillContext, string> = {
    daily: 'percakapan bahasa Inggris sehari-hari (daily life)',
    work: 'dunia kerja & komunikasi profesional (workplace)',
    academic: 'konteks akademik, riset, dan tulisan ilmiah (academic)',
  };

  const prompt = `Kamu adalah guru bahasa Inggris profesional untuk pembelajar Indonesia.
Berikan informasi kosa kata yang akurat, ringkas, dan mudah dipahami untuk kata atau frasa bahasa Inggris: "${cleanedWord}".
Fokus konteks contoh kalimat: ${contextLabel[context]}.

Aturan WAJIB:
- "word": penulisan kata/frasa bahasa Inggris yang benar (kapital di huruf pertama).
- "phonetic": transkripsi IPA yang akurat (misal /rɪˈzɪl.jənt/).
- "part_of_speech": jenis kata dalam bahasa Inggris (noun, verb, adjective, adverb, idiom, phrasal verb).
- "meaning_id": arti utama dalam bahasa Indonesia yang akurat, natural, jelas, dan langsung pada intinya.
- "accepted_meanings_id": array berisi 3 sampai 6 sinonim atau variasi arti bahasa Indonesia yang umum digunakan oleh pembelajar Indonesia, SEMUA dalam huruf kecil (contoh untuk "though": ["meskipun", "walaupun", "walau", "meski", "biarpun", "toh", "padahal"]).
- "synonyms": 3 sampai 4 sinonim bahasa Inggris yang relevan.
- "examples": tepat 2 contoh kalimat bahasa Inggris alami yang menggunakan "${cleanedWord}" beserta terjemahan bahasa Indonesia yang natural dan akurat.`;

  try {
    const text = await generateWithFallback(client, modelCandidates, prompt, {
      temperature: 0.3,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          word: { type: Type.STRING },
          phonetic: { type: Type.STRING },
          part_of_speech: { type: Type.STRING },
          meaning_id: { type: Type.STRING },
          accepted_meanings_id: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          synonyms: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          examples: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                en: { type: Type.STRING },
                id: { type: Type.STRING },
              },
              required: ['en', 'id'],
            },
          },
        },
        required: [
          'word',
          'phonetic',
          'part_of_speech',
          'meaning_id',
          'accepted_meanings_id',
          'synonyms',
          'examples',
        ],
      },
    });

    const parsed = parseJsonSafely<AutoFillResponse>(text);
    return {
      word: parsed.word || cleanedWord,
      phonetic: parsed.phonetic || '',
      part_of_speech: parsed.part_of_speech || 'word',
      meaning_id: parsed.meaning_id || '',
      accepted_meanings_id: normalizeAcceptedMeanings(parsed.accepted_meanings_id),
      synonyms: Array.isArray(parsed.synonyms) ? parsed.synonyms.slice(0, 5) : [],
      examples: Array.isArray(parsed.examples) ? parsed.examples.slice(0, 3) : [],
      source: 'gemini',
    };
  } catch (error) {
    console.error(
      '[AI Auto-Fill] Semua model Gemini gagal, fallback ke mock:',
      error instanceof Error ? error.message : 'Unknown Gemini error'
    );
    return generateMockAutoFill(cleanedWord, context);
  }
}

export async function generateMicroStory(
  words: StoryWordInput[],
  level: StoryLevel = 'intermediate',
  runtimeConfig?: DynamicGeminiConfig
): Promise<MicroStoryResponse> {
  const client = getGeminiClient(runtimeConfig?.apiKey);
  const modelCandidates = buildModelCandidates(runtimeConfig?.model);

  if (!client) {
    return generateMockMicroStory(words, level);
  }

  const wordListText = words
    .map((w, idx) => `${idx + 1}. "${w.word}" (arti: ${w.meaning_id})`)
    .join('\n');

  const levelGuide: Record<StoryLevel, string> = {
    beginner: 'A2-B1 (kalimat sederhana, jelas, kosakata sehari-hari yang ramah pemula)',
    intermediate: 'B1-B2 (alur menarik, kalimat mengalir natural untuk pembelajar menengah)',
    advanced: 'C1 (kaya ekspresi idiomatis dan nuansa bahasa yang elegan namun tetap enak dibaca)',
  };

  const prompt = `Kamu adalah penulis cerita edukatif bahasa Inggris untuk pembelajar Indonesia.
Buat satu micro-story pendek (120-180 kata) dalam bahasa Inggris yang menarik, hangat, dan mudah diingat dengan level ${levelGuide[level]}.

WAJIB masukkan SELURUH kata target berikut secara persis dan natural ke dalam "story_en":
${wordListText}

Aturan:
- "title": judul cerita singkat dalam bahasa Inggris.
- "story_en": cerita bahasa Inggris utuh (gunakan ejaan exact dari setiap kata target agar mudah di-highlight oleh antarmuka).
- "story_id": terjemahan bahasa Indonesia yang alami dan enak dibaca.
- "highlighted_words": daftar setiap kata target dengan:
  - "word": kata target persis seperti yang muncul di story_en
  - "meaning_id": arti bahasa Indonesia
  - "context_note": catatan singkat (1 kalimat bahasa Indonesia) menjelaskan nuansa penggunaan kata tersebut di dalam cerita ini.`;

  try {
    const text = await generateWithFallback(client, modelCandidates, prompt, {
      temperature: 0.7,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          story_en: { type: Type.STRING },
          story_id: { type: Type.STRING },
          highlighted_words: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                word: { type: Type.STRING },
                meaning_id: { type: Type.STRING },
                context_note: { type: Type.STRING },
              },
              required: ['word', 'meaning_id', 'context_note'],
            },
          },
        },
        required: ['title', 'story_en', 'story_id', 'highlighted_words'],
      },
    });

    const parsed = parseJsonSafely<MicroStoryResponse>(text);
    return {
      title: parsed.title || 'Contextual Micro-Story',
      story_en: parsed.story_en || '',
      story_id: parsed.story_id || '',
      highlighted_words: Array.isArray(parsed.highlighted_words) ? parsed.highlighted_words : [],
      source: 'gemini',
    };
  } catch (error) {
    console.error(
      '[AI Micro-Story] Semua model Gemini gagal, fallback ke mock:',
      error instanceof Error ? error.message : 'Unknown Gemini error'
    );
    return generateMockMicroStory(words, level);
  }
}

export async function evaluateAnswerWithGemini(
  wordEn: string,
  expectedId: string,
  userInput: string,
  runtimeConfig?: DynamicGeminiConfig
): Promise<EvaluateAnswerResponse> {
  const client = getGeminiClient(runtimeConfig?.apiKey);
  const modelCandidates = buildModelCandidates(runtimeConfig?.model);

  if (!client) {
    return generateMockEvaluateAnswer(wordEn, expectedId, userInput);
  }

  const prompt = `Kamu adalah evaluator semantik bahasa Inggris–Indonesia yang adil, teliti, dan suportif untuk aplikasi flashcard.
Evaluasi apakah jawaban pengguna ("user_input") merupakan terjemahan bahasa Indonesia yang tepat untuk kata/frasa bahasa Inggris "${wordEn}".

Data:
- Kata Inggris (word_en): "${wordEn}"
- Arti referensi di kartu (expected_id): "${expectedId}"
- Jawaban ketikan pengguna (user_input): "${userInput}"

Aturan penilaian WAJIB:
1. Kembalikan verdict = "synonym" jika user_input memiliki makna yang sama atau setara dalam bahasa Indonesia sebagai terjemahan "${wordEn}" (misalnya "walaupun" untuk "meskipun", "kolaborasi" untuk "bekerja sama", "cermat" untuk "sangat teliti"). Set correction = null.
2. Kembalikan verdict = "typo" jika user_input jelas merupakan salah ketik tidak disengaja dari arti bahasa Indonesia yang benar untuk "${wordEn}", lalu isi correction dengan ejaan bahasa Indonesia yang benar.
3. Kembalikan verdict = "wrong" jika artinya salah, melenceng, terlalu samar, atau tidak nyambung dengan "${wordEn}". Isi correction dengan arti singkat yang benar atau null.
4. Isi reason_id dengan 1 kalimat penjelasan singkat dalam bahasa Indonesia yang ramah dan jelas.`;

  try {
    const text = await generateWithFallback(client, modelCandidates, prompt, {
      temperature: 0.1,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          verdict: {
            type: Type.STRING,
            enum: ['synonym', 'typo', 'wrong'],
          },
          correction: {
            type: Type.STRING,
            nullable: true,
          },
          reason_id: {
            type: Type.STRING,
          },
        },
        required: ['verdict', 'reason_id'],
      },
    });

    const parsed = parseJsonSafely<{
      verdict?: string;
      correction?: string | null;
      reason_id?: string;
    }>(text);

    const verdict: EvaluateVerdict =
      parsed.verdict === 'synonym' || parsed.verdict === 'typo'
        ? parsed.verdict
        : 'wrong';

    return {
      verdict,
      correction: parsed.correction ? String(parsed.correction).trim() : null,
      reason_id:
        parsed.reason_id?.trim() ||
        (verdict === 'synonym'
          ? 'Jawabanmu adalah sinonim yang tepat dalam bahasa Indonesia.'
          : verdict === 'typo'
          ? 'Artinya benar, hanya ada sedikit salah ketik.'
          : 'Arti yang diketik belum sesuai dengan kata tersebut.'),
      source: 'gemini',
    };
  } catch (error) {
    console.error(
      '[AI Evaluate-Answer] Semua model Gemini gagal, fallback ke mock:',
      error instanceof Error ? error.message : 'Unknown Gemini error'
    );
    return generateMockEvaluateAnswer(wordEn, expectedId, userInput);
  }
}
