import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY;
export const isGeminiConfigured = 
  !!apiKey && 
  apiKey !== 'PASTE_KEY_HERE' && 
  apiKey.trim() !== '';

console.log(`[Gemini Client] Startup Check - Gemini key exists: ${isGeminiConfigured}`);

// Centralized Gemini Client instance
export const geminiClient = isGeminiConfigured 
  ? new GoogleGenerativeAI(apiKey!) 
  : null;

export const GEMINI_CANDIDATE_MODELS = ['gemini-2.5-flash', 'gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-2.0-flash'];

/**
 * Helper to fetch a configured generative model.
 * Uses gemini-2.5-flash as the default model.
 */
export function getGeminiModel(modelName: string = 'gemini-2.5-flash') {
  if (!geminiClient) {
    return null;
  }
  console.log(`[Gemini Client] Model initialized: ${modelName}`);
  return geminiClient.getGenerativeModel({ model: modelName });
}

