import OpenAI from "openai";

if (!process.env.OPENAI_API_KEY) {
  throw new Error(
    "OPENAI_API_KEY must be set. Did you forget to add the secret?",
  );
}

export const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/** OpenAI TTS voices (tts-1) */
export const TTS_VOICES = [
  "alloy",
  "echo",
  "fable",
  "onyx",
  "nova",
  "shimmer",
] as const;
export type TtsVoice = (typeof TTS_VOICES)[number];

export function isTtsVoice(value: string): value is TtsVoice {
  return (TTS_VOICES as readonly string[]).includes(value);
}
