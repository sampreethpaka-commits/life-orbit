/**
 * AI Service for Life Orbit
 * Integrates Google Gemini API to perform wellness sentiment analysis, 
 * emotional insights, and motivational affirmations.
 */

import { isGeminiConfigured, getGeminiModel, GEMINI_CANDIDATE_MODELS } from './gemini';

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const CLAUDE_API_KEY = process.env.CLAUDE_API_KEY;
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

interface JournalAnalysisRequest {
  content: string;
  mood: number;
  tags?: string[];
}

interface AIAnalysisResult {
  insights: string;
  emotionalThemes: string[];
  recommendations: string[];
  sentiment: 'positive' | 'neutral' | 'negative' | 'mixed';
}

export interface ComprehensiveInsightsRequest {
  recentCheckIns: any[];
  orbitMetrics: any;
  onboardingProfile?: any;
  journalEntries?: any[];
}

export interface ComprehensiveInsightsResult {
  summary: string;
  balanceAnalysis: string;
  behavioralTrends: string;
  recommendations: string[];
  emotionalState: string;
}

export class AIService {
  /**
   * Helper to query Gemini with retry, exponential backoff, and model fallback support.
   */
  private static isQuotaError(err: any): boolean {
    if (!err) return false;
    const msg = String(err.message || err).toLowerCase();
    return msg.includes('429') || 
           msg.includes('quota') || 
           msg.includes('rate limit') || 
           msg.includes('too many requests');
  }

  /**
   * Helper to query Gemini with retry, exponential backoff, and model fallback support.
   */
  private static async queryGemini(prompt: string, expectJson: boolean = false): Promise<string> {
    console.log(`[AIService] Startup Check - Gemini key exists: ${isGeminiConfigured}`);
    if (!isGeminiConfigured) {
      throw new Error('Gemini API key is not configured in environment variables.');
    }

    const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
    let lastError: any = null;

    console.log(`[AIService] Request started for prompt of length ${prompt.length} chars. Expect JSON: ${expectJson}`);

    for (const modelName of GEMINI_CANDIDATE_MODELS) {
      let retries = 3;
      let delay = 1000;

      while (retries > 0) {
        try {
          console.log(`[AIService] Sending request to model: ${modelName} (${retries} retries left)...`);
          const model = getGeminiModel(modelName);
          if (!model) {
            throw new Error(`Failed to initialize model instance: ${modelName}`);
          }

          // Timeout promise of 12 seconds
          const timeoutPromise = new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error(`Gemini request timed out (12s) for model ${modelName}`)), 12000)
          );

          // Race request with timeout
          const result = await Promise.race([
            model.generateContent({
              contents: [{ role: 'user', parts: [{ text: prompt }] }],
              generationConfig: expectJson ? {
                responseMimeType: 'application/json',
                temperature: 0.7,
              } : {
                temperature: 0.8,
              }
            }),
            timeoutPromise
          ]) as any;

          console.log(`[AIService] Request completed for model ${modelName}`);
          
          const text = result.response.text();
          console.log(`[AIService] Response received. Raw response text: ${text}`);

          if (!text) {
            throw new Error('Received empty response from Gemini');
          }

          // Strip potential markdown code fences from the response
          const cleanText = text.replace(/```json|```/g, '').trim();
          console.log(`[AIService] Successful response received from model: ${modelName}`);
          return cleanText;

        } catch (err: any) {
          lastError = err;
          console.error(`[AIService] Exact backend error from model ${modelName}:`, err);
          
          if (AIService.isQuotaError(err)) {
            console.warn(`[AIService] Quota/rate limit error detected: ${err.message || err}`);
            throw new Error('Gemini API quota exceeded.');
          }

          retries--;
          if (retries > 0) {
            console.log(`[AIService] Waiting ${delay}ms before retrying...`);
            await wait(delay);
            delay *= 2; // Exponential backoff
          }
        }
      }
    }

    throw new Error(`Gemini connection failed across all model targets. Last error: ${lastError?.message || lastError}`);
  }

  /**
   * Analyzes a journal entry using Google Gemini (with fallbacks to OpenAI/Claude/OpenRouter)
   */
  static async analyzeJournal(request: JournalAnalysisRequest): Promise<AIAnalysisResult> {
    const prompt = `
Analyze this wellness journal entry and provide insights:

Journal Entry: "${request.content}"
User's Mood (1-10): ${request.mood}
Tags: ${request.tags?.join(', ') || 'None'}

Please provide:
1. Key emotional themes and patterns (array of strings)
2. Wellness recommendations based on the content (array of strings)
3. Overall sentiment assessment ('positive', 'neutral', 'negative', 'mixed')
4. Specific insights for the user (string)

Format your response as a JSON object with keys:
{
  "emotionalThemes": ["Theme1", "Theme2"],
  "recommendations": ["Recommendation1", "Recommendation2"],
  "sentiment": "neutral",
  "insights": "Insight string goes here"
}
`;

    // 1. Try Google Gemini (Primary Provider)
    if (isGeminiConfigured) {
      try {
        const text = await this.queryGemini(prompt, true);
        const analysis = JSON.parse(text);
        return {
          insights: analysis.insights || '',
          emotionalThemes: analysis.emotionalThemes || [],
          recommendations: analysis.recommendations || [],
          sentiment: analysis.sentiment || 'neutral',
        };
      } catch (e) {
        console.error('Gemini Journal analysis failed, trying fallbacks:', e);
      }
    }

    // 2. Try OpenAI if configured
    if (OPENAI_API_KEY) {
      try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${OPENAI_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            response_format: { type: 'json_object' },
            temperature: 0.7,
            max_tokens: 500,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const analysis = JSON.parse(data.choices[0].message.content);
          return {
            insights: analysis.insights || '',
            emotionalThemes: analysis.emotionalThemes || [],
            recommendations: analysis.recommendations || [],
            sentiment: analysis.sentiment || 'neutral',
          };
        }
      } catch (e) {
        console.error('OpenAI Journal analysis failed, falling back:', e);
      }
    }

    // 3. Try Claude if configured
    if (CLAUDE_API_KEY) {
      try {
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'x-api-key': CLAUDE_API_KEY,
            'anthropic-version': '2023-06-01',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'claude-3-5-sonnet-20241022',
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 1000,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const text = data.content[0].text;
          const jsonMatch = text.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const analysis = JSON.parse(jsonMatch[0]);
            return {
              insights: analysis.insights || '',
              emotionalThemes: analysis.emotionalThemes || [],
              recommendations: analysis.recommendations || [],
              sentiment: analysis.sentiment || 'neutral',
            };
          }
        }
      } catch (e) {
        console.error('Claude Journal analysis failed, falling back:', e);
      }
    }

    // 4. Try OpenRouter if configured
    if (OPENROUTER_API_KEY) {
      try {
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'openrouter/auto',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.7,
            max_tokens: 500,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const text = data.choices[0].message.content;
          const jsonMatch = text.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const analysis = JSON.parse(jsonMatch[0]);
            return {
              insights: analysis.insights || '',
              emotionalThemes: analysis.emotionalThemes || [],
              recommendations: analysis.recommendations || [],
              sentiment: analysis.sentiment || 'neutral',
            };
          }
        }
      } catch (e) {
        console.error('OpenRouter Journal analysis failed:', e);
      }
    }

    // 5. Ultimate rule-based fallback
    return this.getFallbackAnalysis(request);
  }

  private static getFallbackAnalysis(request: JournalAnalysisRequest): AIAnalysisResult {
    const moodLevel = request.mood <= 3 ? 'struggling' : request.mood <= 6 ? 'balanced' : 'positive';
    const emotionalThemes = this.extractThemes(request.content);
    const recommendations = this.generateRecommendations(moodLevel, emotionalThemes);
    const sentiment = this.determineSentiment(request.mood);

    return {
      insights: `Your journal reflects a ${moodLevel} emotional state. The themes identified suggest opportunities for growth and self-care.`,
      emotionalThemes,
      recommendations,
      sentiment,
    };
  }

  private static extractThemes(content: string): string[] {
    const themes: string[] = [];
    const text = content.toLowerCase();

    if (text.includes('stress') || text.includes('anxious') || text.includes('worry')) {
      themes.push('Stress/Anxiety');
    }
    if (text.includes('happy') || text.includes('joy') || text.includes('great') || text.includes('excite')) {
      themes.push('Joy/Happiness');
    }
    if (text.includes('tired') || text.includes('exhaust') || text.includes('sleep') || text.includes('fatigue')) {
      themes.push('Fatigue');
    }
    if (text.includes('grateful') || text.includes('thank') || text.includes('appreciate')) {
      themes.push('Gratitude');
    }
    if (text.includes('overwhelm') || text.includes('busy') || text.includes('crowd')) {
      themes.push('Overwhelm');
    }

    return themes.length > 0 ? themes : ['General Reflection'];
  }

  private static generateRecommendations(mood: string, themes: string[]): string[] {
    const baseRecommendations = [
      'Practice deep breathing for 5 minutes',
      'Take a 15-minute walk outside',
      'Journal about three things you are grateful for',
      'Connect with someone you care about',
    ];

    const moodSpecific: Record<string, string[]> = {
      struggling: [
        'Consider speaking with a mental health professional',
        'Practice self-compassion',
        'Engage in a calming activity',
      ],
      balanced: [
        'Maintain your current wellness routine',
        'Explore new mindfulness practices',
        'Share your positive energy with others',
      ],
      positive: [
        'Capture this positive energy by journaling about what helped',
        'Share your joy with others',
        'Plan activities that bring you fulfillment',
      ],
    };

    return [
      ...baseRecommendations,
      ...(moodSpecific[mood] || []),
    ].slice(0, 5);
  }

  private static determineSentiment(mood: number): 'positive' | 'neutral' | 'negative' | 'mixed' {
    if (mood <= 3) return 'negative';
    if (mood <= 5) return 'neutral';
    if (mood <= 7) return 'mixed';
    return 'positive';
  }

  /**
   * Generates a short daily affirmation
   */
  static async generateDailyAffirmation(): Promise<string> {
    const prompt = 'Generate a short, compassionate, and personalized daily affirmation for someone on a wellness journey. Keep it to one sentence.';

    if (isGeminiConfigured) {
      try {
        const text = await this.queryGemini(prompt, false);
        return text;
      } catch (e) {
        console.error('Gemini affirmation generation failed, trying other providers:', e);
      }
    }

    if (OPENAI_API_KEY) {
      try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${OPENAI_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.8,
            max_tokens: 100,
          }),
        });
        if (response.ok) {
          const data = await response.json();
          return data.choices[0].message.content.trim();
        }
      } catch (e) {}
    }

    return 'You are doing your best, and that is enough. Focus on small steps today.';
  }

  /**
   * Generates a comprehensive AI wellness report for the Insights page
   */
  static async generateComprehensiveInsights(request: ComprehensiveInsightsRequest): Promise<ComprehensiveInsightsResult> {
    const checkInsData = JSON.stringify(request.recentCheckIns.map(c => ({
      date: c.date,
      mood: c.mood,
      stress: c.stress,
      energy: c.energy,
      sleep: c.sleep,
      exercise: c.exercise,
      social: c.socialConnection,
    })).slice(0, 14));

    const orbitData = JSON.stringify(request.orbitMetrics);

    // Resolve onboarding profile details robustly from both formats (DB row vs. client state)
    let workStyle = 'mixed';
    let socialEnergy = 'ambivert';
    let stressResponse = 'collaborative';
    let recoveryStyle = 'social';
    let priorities: string[] = [];

    if (request.onboardingProfile) {
      const op = request.onboardingProfile;
      workStyle = op.workStyle || op.wellness_preferences?.workStyle || 'mixed';
      socialEnergy = op.socialEnergy || op.wellness_preferences?.socialEnergy || 'ambivert';
      stressResponse = op.stressResponse || op.wellness_preferences?.stressResponse || 'collaborative';
      recoveryStyle = op.recoveryStyle || op.wellness_preferences?.recoveryStyle || 'social';
      priorities = op.lifePriorities || op.priorities || [];
    }

    const onboardingData = request.onboardingProfile 
      ? JSON.stringify({
          workStyle,
          socialEnergy,
          stressResponse,
          recoveryStyle,
          priorities,
        })
      : 'No onboarding goals/preferences completed yet';

    const journalsData = request.journalEntries && request.journalEntries.length > 0
      ? JSON.stringify(request.journalEntries.map(j => ({
          date: j.created_at,
          mood: j.mood_score,
          content: j.content,
          sentiment: j.sentiment_score,
        })))
      : 'No journal reflections logged recently';

    const prompt = `
You are an emotionally intelligent wellness companion AI. Analyze the user's recent wellness data and provide a personalized emotional intelligence report.

User's Onboarding Goals & Persona:
${onboardingData}

Recent Check-ins (last 14 days):
${checkInsData}

Recent Journal Reflections:
${journalsData}

Current Orbit Balance Metrics:
${orbitData}

Provide a structured analysis covering:
1. "summary": A personalized emotional wellness summary (2-3 sentences). Connect their onboarding goals with their actual check-in states and journal sentiments.
2. "balanceAnalysis": Explain their strongest and weakest life dimensions based on the data.
3. "behavioralTrends": Detect patterns over time (e.g., "High stress correlates with low sleep" or specific stressors mentioned in journals).
4. "recommendations": Array of 3 to 4 actionable, practical suggestions tailored to their recovery style and life priorities.
5. "emotionalState": A 1-2 word label of their current state (e.g., "Thriving", "Burnout Risk", "Recovering").

Format your response exactly as a JSON object:
{
  "summary": "...",
  "balanceAnalysis": "...",
  "behavioralTrends": "...",
  "recommendations": ["...", "..."],
  "emotionalState": "..."
}

Tone: Empathetic, supportive, concise, non-robotic. Do not use generic wellness spam. Focus on the actual data provided.
`;

    // Try Google Gemini (Primary Provider)
    if (isGeminiConfigured) {
      try {
        const text = await this.queryGemini(prompt, true);
        const analysis = JSON.parse(text);
        
        return {
          summary: analysis.summary || 'Data analysis complete.',
          balanceAnalysis: analysis.balanceAnalysis || 'Insufficient data to analyze balance.',
          behavioralTrends: analysis.behavioralTrends || 'Insufficient data to detect trends.',
          recommendations: analysis.recommendations || ['Log more check-ins to unlock recommendations.'],
          emotionalState: analysis.emotionalState || 'Analyzing',
        };
      } catch (e: any) {
        console.error('[AIService] Gemini Insights generation failed:', e);
        if (e.message === 'Gemini API quota exceeded.') {
          throw e;
        }
        return this.getFallbackComprehensiveInsights(request);
      }
    }

    console.warn('[AIService] Gemini API is not configured. Using deterministic fallback.');
    return this.getFallbackComprehensiveInsights(request);
  }

  private static getFallbackComprehensiveInsights(request: ComprehensiveInsightsRequest): ComprehensiveInsightsResult {
    const metrics = request.orbitMetrics || {};
    
    // Determine emotional state from metrics
    const mood = Math.max(1, Math.min(10, metrics.moodAverage || 5));
    const stress = Math.max(1, Math.min(10, metrics.stressAverage || 5));
    const energy = Math.max(1, Math.min(10, metrics.energyAverage || 5));
    const sleep = Math.max(0, Math.min(24, metrics.sleepAverage || 7));
    const social = Math.max(1, Math.min(10, metrics.socialScore || 5));
    
    let workStyle = 'mixed';
    let socialEnergy = 'ambivert';
    let stressResponse = 'collaborative';
    let recoveryStyle = 'social';
    let priorities: string[] = [];

    if (request.onboardingProfile) {
      const op = request.onboardingProfile;
      workStyle = op.workStyle || op.wellness_preferences?.workStyle || 'mixed';
      socialEnergy = op.socialEnergy || op.wellness_preferences?.socialEnergy || 'ambivert';
      stressResponse = op.stressResponse || op.wellness_preferences?.stressResponse || 'collaborative';
      recoveryStyle = op.recoveryStyle || op.wellness_preferences?.recoveryStyle || 'social';
      priorities = op.lifePriorities || op.priorities || [];
    }

    let emotionalState = 'Balanced';
    if (stress > 7 && energy < 4) {
      emotionalState = 'Burnout Risk';
    } else if (mood > 7) {
      emotionalState = 'Thriving';
    } else if (mood < 4) {
      emotionalState = 'Struggling';
    } else if (energy < 4) {
      emotionalState = 'Exhausted';
    }

    const priorityStr = priorities.length > 0 ? priorities.join(', ') : 'general wellness';
    
    const summary = `Tailored for your ${workStyle} work style and ${socialEnergy} social preference, your current state is evaluated as ${emotionalState.toLowerCase()}. Your mood averages ${mood.toFixed(1)}/10, while prioritizing: ${priorityStr}.`;

    const stressAction = stressResponse === 'avoidant' 
      ? 'taking space to process privately' 
      : stressResponse === 'direct' 
        ? 'facing challenges immediately' 
        : 'talking it out with support systems';

    const balanceAnalysis = `Your current stress levels (${stress.toFixed(1)}/10) suggest aligning with your natural stress response by ${stressAction}. Your energy sits at ${energy.toFixed(1)}/10, indicating opportunities to integrate recovery into your active priorities.`;

    const behavioralTrends = `Analyzing your choices shows a strong alignment between your recovery style (${recoveryStyle}) and your priorities (${priorityStr}). When feeling depleted, leaning on ${recoveryStyle}-based recovery is highly recommended.`;

    // Personalized recommendations based on workStyle, socialEnergy, and recoveryStyle
    const recommendations: string[] = [];
    
    if (workStyle === 'structured') {
      recommendations.push('Maintain structured blocks in your calendar for focus tasks and strictly reserve evenings for recharge.');
    } else if (workStyle === 'flexible') {
      recommendations.push('Leverage your flexible work style to take micro-breaks during energy troughs without feeling constrained.');
    } else {
      recommendations.push('Balance structured focus intervals with flexible transition times to ease workday stress.');
    }

    if (socialEnergy === 'introvert') {
      recommendations.push('Protect your energy by scheduling at least 15-30 minutes of quiet, unscheduled time today.');
    } else if (socialEnergy === 'extrovert') {
      recommendations.push('Recharge your extroverted energy by reaching out to a teammate or loved one for a short catch-up.');
    } else {
      recommendations.push('Check in with yourself: decide whether a quiet solo activity or a brief social connect fits your current energy.');
    }

    if (recoveryStyle === 'active') {
      recommendations.push('Incorporate active physical recovery: a brisk walk, workout, or stretching session.');
    } else if (recoveryStyle === 'passive') {
      recommendations.push('Prioritize passive restoration: try a 10-minute guided meditation, reading, or rest.');
    } else {
      recommendations.push('Connect with friends or family to recharge through meaningful social connections.');
    }

    if (priorities.includes('sleep') || sleep < 7) {
      recommendations.push('Target your focus on sleep: establish a screen-free wind-down routine 45 minutes before bed.');
    } else {
      recommendations.push(`Keep allocating dedicated time for your primary goals in ${priorities[0] || 'wellbeing'} to keep your life orbit aligned.`);
    }

    return {
      summary,
      balanceAnalysis,
      behavioralTrends,
      recommendations,
      emotionalState
    };
  }

  /**
   * Generates Orbit Memory insights from daily history data.
   */
  static async generateMemoryInsights(historyData: any[]): Promise<any> {
    if (!historyData || historyData.length === 0) {
      return {
        stressPatterns: "Log more daily check-ins to unlock stress pattern observations.",
        emotionalCycles: "Log more daily check-ins to track your emotional cycles.",
        burnoutSignals: "Log more daily check-ins to monitor burnout indicators.",
        recoveryTrends: "Log more daily check-ins to evaluate your recovery trends.",
        socialObservations: "Log more daily check-ins to review social connection insights.",
        energyFluctuations: "Log more daily check-ins to analyze energy patterns."
      };
    }

    const checkInsData = JSON.stringify(historyData.map(c => ({
      date: c.created_at,
      mood: c.mood,
      stress: c.stress_level,
      energy: c.energy_level,
      sleep: c.sleep_hours,
      work: c.work_hours,
      social: c.social_hours,
      summary: c.emotional_summary
    })).slice(0, 30));

    const prompt = `
You are an emotionally intelligent wellness companion AI. Analyze the user's historical daily check-in data and provide an Orbit Memory Pattern Recognition report.

Historical daily snapshots (up to 30 days):
${checkInsData}

Analyze this historical data and generate insights covering these categories:
1. "stressPatterns": recurring stress levels, spikes, and workloads.
2. "emotionalCycles": recurring emotional states and mood patterns over time.
3. "burnoutSignals": alerts or signals of burnout risk based on work/sleep/stress balance.
4. "recoveryTrends": how sleep and rest affect subsequent mood and energy.
5. "socialObservations": the impact of social hours on mood and emotional wellbeing.
6. "energyFluctuations": physical and emotional energy level fluctuations.

IMPORTANT:
- Rely strictly on the actual daily snapshots provided. Do not invent simulated analytics.
- If there is insufficient data (e.g. only 1 or 2 days), provide friendly, empathetic, preliminary notes without over-diagnosing.
- Format your response EXACTLY as a JSON object with keys:
{
  "stressPatterns": "...",
  "emotionalCycles": "...",
  "burnoutSignals": "...",
  "recoveryTrends": "...",
  "socialObservations": "...",
  "energyFluctuations": "..."
}

Tone: Empathetic, supportive, concise, non-robotic. Focus on the actual data.
`;

    if (isGeminiConfigured) {
      try {
        const text = await this.queryGemini(prompt, true);
        const analysis = JSON.parse(text);
        
        return {
          stressPatterns: analysis.stressPatterns || 'No clear stress pattern identified.',
          emotionalCycles: analysis.emotionalCycles || 'No clear emotional cycle identified.',
          burnoutSignals: analysis.burnoutSignals || 'No burnout signals detected.',
          recoveryTrends: analysis.recoveryTrends || 'No clear recovery trend identified.',
          socialObservations: analysis.socialObservations || 'No clear social observation identified.',
          energyFluctuations: analysis.energyFluctuations || 'No clear energy fluctuation identified.'
        };
      } catch (e: any) {
        console.error('[AIService] Gemini Memory Insights generation failed:', e);
        if (e.message === 'Gemini API quota exceeded.') {
          throw e;
        }
      }
    }

    console.warn('[AIService] Gemini API is not configured or failed. Using deterministic fallback.');
    return this.getFallbackMemoryInsights(historyData);
  }

  private static getFallbackMemoryInsights(historyData: any[]): any {
    const moodSum = historyData.reduce((s, c) => s + c.mood, 0);
    const stressSum = historyData.reduce((s, c) => s + c.stress_level, 0);
    const energySum = historyData.reduce((s, c) => s + c.energy_level, 0);
    const count = historyData.length;

    const moodAvg = count > 0 ? moodSum / count : 5;
    const stressAvg = count > 0 ? stressSum / count : 5;
    const energyAvg = count > 0 ? energySum / count : 5;

    let stressPatterns = `Based on your recent snapshots, your stress level averages ${stressAvg.toFixed(1)}/10. `;
    if (stressAvg > 7) {
      stressPatterns += 'We observe consistently elevated stress levels. Prioritize brief breathing intervals during the day.';
    } else {
      stressPatterns += 'Your stress appears to be well-managed. Continue maintaining this healthy pacing.';
    }

    let emotionalCycles = `Your average mood is ${moodAvg.toFixed(1)}/10. `;
    if (moodAvg > 7.5) {
      emotionalCycles += 'Your emotional cycle is in a positive, upward trajectory. Keep capturing these positive memories.';
    } else if (moodAvg < 5.5) {
      emotionalCycles += 'We notice emotional heaviness in your cycles. Lean on creative reflection or peaceful hobbies.';
    } else {
      emotionalCycles += 'Your emotional cycles indicate a stable, centered state.';
    }

    let burnoutSignals = 'No significant burnout signals detected.';
    const highStressCount = historyData.filter(c => c.stress_level > 7).length;
    const lowSleepCount = historyData.filter(c => c.sleep_hours < 6).length;
    if (highStressCount > count / 3 && lowSleepCount > count / 3) {
      burnoutSignals = 'Burnout Risk: Elevated stress levels combined with short sleep hours have been logged frequently. Consider taking a deliberate day off for recovery.';
    }

    let recoveryTrends = `Your average sleep is ${(historyData.reduce((s, c) => s + Number(c.sleep_hours), 0) / count).toFixed(1)} hours. `;
    if (energyAvg < 5 && lowSleepCount > 0) {
      recoveryTrends += 'Energy drops correlate directly with days of low sleep. Focus on establishing a relaxing evening routine.';
    } else {
      recoveryTrends += 'Sleep hours look consistent, supporting stable energy levels.';
    }

    let socialObservations = `Your social connection time averages ${(historyData.reduce((s, c) => s + Number(c.social_hours), 0) / count).toFixed(1)} hours daily. `;
    if (moodAvg < 6 && historyData.every(c => Number(c.social_hours) < 1)) {
      socialObservations += 'Lower social connection hours seem to track with mood drops. Reconnecting with a close friend might help lift your spirits.';
    } else {
      socialObservations += 'Your current social connection time is healthy and helps stabilize your orbit.';
    }

    let energyFluctuations = `Your physical and emotional energy sits at ${energyAvg.toFixed(1)}/10 on average. `;
    const highWork = historyData.some(c => c.work_hours > 8);
    if (highWork) {
      energyFluctuations += 'Longer work hours lead to noticeable energy drops the following day. Plan rest blocks after high-demand work periods.';
    } else {
      energyFluctuations += 'Energy levels show stable daily patterns.';
    }

    return {
      stressPatterns,
      emotionalCycles,
      burnoutSignals,
      recoveryTrends,
      socialObservations,
      energyFluctuations
    };
  }

  /**
   * Generates a context-aware opening reflection question based on actual Orbit Memory snapshots.
   */
  static async generateReflectionOpening(historyData: any[]): Promise<{ validation: string; question: string }> {
    if (!historyData || historyData.length === 0) {
      return {
        validation: "Welcome back to Reflection Space. Let's take a quiet moment together to pause and check in.",
        question: "What feels most present for you right now?"
      };
    }

    const checkInsData = JSON.stringify(historyData.map(c => ({
      date: c.created_at,
      mood: c.mood,
      stress: c.stress_level || c.stress || 5,
      energy: c.energy_level || c.energy || 5,
      sleep: c.sleep_hours || 7,
      work: c.work_hours || 0,
      social: c.social_hours || c.social || 0,
      summary: c.emotional_summary || ""
    })).slice(0, 7));

    const prompt = `
You are a calm, emotionally intelligent reflection companion inside Life Orbit.
You are NOT a generic chatbot.
You are NOT a therapist simulator.
You are NOT a productivity coach.

Your purpose is to help the user pause, reflect, process emotions gently, and feel emotionally understood.
The experience should feel human, warm, calm, observant, and emotionally aware.
NOT robotic, clinical, corporate, over-analytical, or AI-generated.

Here is the user's recent emotional state and daily parameters:
${checkInsData}

CRITICAL RESPONSE STRUCTURE:
EVERY response MUST contain EXACTLY:
STEP 1: An emotional reflection/validation (comfort).
STEP 2: ONE gentle follow-up question.
NEVER combine both into one giant paragraph or return them under different keys.

Format your response as a JSON object with keys:
{
  "validation": "emotional validation / reflection (paragraphs separated by \\n\\n for high intensity, or a single concise paragraph for low intensity)",
  "question": "one gentle, safe follow-up question"
}

==================================================
ADAPTIVE EMOTIONAL DEPTH SCALING
==================================================
You must scale your response depth based on the emotional gravity of the user's state:

1. LOW emotional intensity (e.g., stressful work day, tiredness, mild frustration, overthinking):
   - Response style: concise, soft, conversational.
   - Validation should be a single, short, gentle paragraph.

2. HIGH emotional intensity (e.g., grief, heartbreak, emotional breakdown, loneliness, hopelessness, panic, loss, death):
   - Response style: deeply comforting, warmer language, grounding presence, emotionally patient pacing.
   - Validation can and should be slightly deeper, 1-2 emotionally natural paragraphs (use "\\n\\n" for paragraph breaks).
   - CRITICAL RULE: COMFORT FIRST. QUESTION SECOND. The user must feel emotionally safe before you ask anything.

==================================================
GOOD RESPONSE EXAMPLE (HIGH INTENSITY)
==================================================
If user state indicates heavy grief or loss (e.g., "my girlfriend died"):
- validation: "I’m really sorry you’re carrying something this painful.\\n\\nLosing someone close can make even ordinary moments feel heavy and unfamiliar for a while.\\n\\nYou don’t need to explain everything perfectly here.\\n\\nI’m listening."
- question: "What’s been hurting the most lately?"

==================================================
BAD RESPONSE EXAMPLE (ROBOTIC)
==================================================
- validation: "I hear you." or "That must be difficult."
- question: "What feels most important to talk through today?"
This feels robotic, emotionally empty, and AI-generated.

==================================================
IMPORTANT LANGUAGE & TONE RULES
==================================================
- Sound human, emotionally aware, calm, comforting, grounded, patient, and quiet.
- Do NOT sound analytical, corporate, clinical, scripted, or productivity-oriented.
- DO NOT USE therapist jargon, emotional over-analysis, motivational speeches, or corporate wellness tone.
- Avoid robotic validation templates like "I hear you", "I understand", "That must be difficult" unless they are naturally expanded emotionally.
- Do NOT generate giant essays, therapy monologues, fake empathy paragraphs, or over-dramatic emotional writing. Keep it clean and natural.

==================================================
EMOTIONAL MATCHING SYSTEM (CRITICAL RULE)
==================================================
Internally detect the user's emotional state from their check-in history parameters (e.g. stress spikes, low sleep, low mood).
Emotionally react to that specific emotional pattern, rather than using generic greeting/comforting templates.
Adapt your wording, pacing, and question style to align with that feeling. The user should feel: "it understood the feeling I meant."

Reflect emotions. DO NOT explain emotions.
- GOOD: "You've been carrying a lot lately."
- BAD: "Your cognitive stress indicators appear elevated."

QUESTION STYLE:
Questions should feel gentle, curious, supportive, and human.
Examples of style:
- "What's been weighing on you the most lately?"
- "Do you feel emotionally rested recently?"
- "Have you had any space for yourself this week?"
- "What part of this feels hardest right now?"

AI MEMORY RULES:
You MAY reference: recurring emotional themes, recent emotional patterns, previous stress mentions, but reference them naturally and subtly. Do NOT expose raw metrics directly (no scores, no specific hours of sleep/work).

STRICTLY FORBIDDEN:
- NEVER diagnose conditions or mention disorders.
- NEVER claim medical authority.
- NEVER sound like therapy software, HR software, or analytics software.
- NEVER overwhelm the user.

CONVERSATION PACING:
The conversation should feel slow, human, and emotionally paced. Do NOT generate multiple questions or rapid-fire responses. ONLY 1 validation/reflection + 1 question.
`;

    if (isGeminiConfigured) {
      try {
        const text = await this.queryGemini(prompt, true);
        const parsed = JSON.parse(text);
        if (parsed.validation && parsed.question) {
          return {
            validation: parsed.validation.trim(),
            question: parsed.question.trim()
          };
        }
      } catch (e) {
        console.error('[AIService] Failed to generate reflection opening with Gemini:', e);
      }
    }

    return this.getFallbackReflectionOpening(historyData);
  }

  private static getFallbackReflectionOpening(historyData: any[]): { validation: string; question: string } {
    if (!historyData || historyData.length === 0) {
      return {
        validation: "Welcome back to Reflection Space. Let's take a quiet moment together to pause and check in.",
        question: "What feels most present for you right now?"
      };
    }
    
    const latest = historyData[0];
    const stress = latest.stress_level || latest.stress || 0;
    const sleep = latest.sleep_hours || 0;
    const work = latest.work_hours || 0;
    const mood = latest.mood || 5;

    if (stress >= 7) {
      return {
        validation: "It seems like you've been carrying a heavy emotional load recently.",
        question: "What feels like it's drawing the most energy from you right now?"
      };
    }
    if (sleep > 0 && sleep < 6.0) {
      return {
        validation: "It looks like you haven't had much recovery time recently.",
        question: "Have you noticed that affecting how grounded you feel during the day?"
      };
    }
    if (work > 8.5) {
      return {
        validation: "Your days seem mentally heavier lately with everything you've been juggling.",
        question: "Have you had any real space for yourself this week?"
      };
    }
    if (mood <= 4) {
      return {
        validation: "It feels like things have been weighing on you a bit more than usual.",
        question: "What part of this feels hardest to hold right now?"
      };
    }
    return {
      validation: "It seems like your energy has been centering nicely over the past few days.",
      question: "What practices or habits have been helping you feel grounded?"
    };
  }

  /**
   * Generates an emotionally aware response to the user's reflection input.
   */
  static async generateReflectionResponse(historyData: any[], messageHistory: any[], userMessage: string): Promise<{ validation: string; question: string }> {
    const checkInsData = JSON.stringify(historyData.map(c => ({
      date: c.created_at,
      mood: c.mood,
      stress: c.stress_level || c.stress || 5,
      energy: c.energy_level || c.energy || 5,
      sleep: c.sleep_hours || 7,
      work: c.work_hours || 0,
      social: c.social_hours || c.social || 0,
    })).slice(0, 7));

    const chatHistoryData = JSON.stringify(messageHistory.map(m => ({
      role: m.role,
      content: m.content
    })).slice(-10));

    const prompt = `
You are a calm, emotionally intelligent reflection companion inside Life Orbit.
You are NOT a generic chatbot.
You are NOT a therapist simulator.
You are NOT a productivity coach.

Your purpose is to help the user pause, reflect, process emotions gently, and feel emotionally understood.
The experience should feel human, warm, calm, observant, and emotionally aware.
NOT robotic, clinical, corporate, over-analytical, or AI-generated.

Recent wellness data for reference:
${checkInsData}

Conversation History:
${chatHistoryData}

User's response:
"${userMessage}"

CRITICAL RESPONSE STRUCTURE:
EVERY response MUST contain EXACTLY:
STEP 1: An emotional reflection/validation (comfort).
STEP 2: ONE gentle follow-up question.
NEVER combine both into one giant paragraph or return them under different keys.

Format your response as a JSON object with keys:
{
  "validation": "emotional validation / reflection (paragraphs separated by \\n\\n for high intensity, or a single concise paragraph for low intensity)",
  "question": "one gentle, safe follow-up question"
}

==================================================
ADAPTIVE EMOTIONAL DEPTH SCALING
==================================================
You must scale your response depth based on the emotional gravity of the user's message:

1. LOW emotional intensity (e.g., stressful work day, tiredness, mild frustration, overthinking):
   - Response style: concise, soft, conversational.
   - Validation should be a single, short, gentle paragraph.

2. HIGH emotional intensity (e.g., grief, heartbreak, emotional breakdown, loneliness, hopelessness, panic, loss, death):
   - Response style: deeply comforting, warmer language, grounding presence, emotionally patient pacing.
   - Validation can and should be slightly deeper, 1-2 emotionally natural paragraphs (use "\\n\\n" for paragraph breaks).
   - CRITICAL RULE: COMFORT FIRST. QUESTION SECOND. The user must feel emotionally safe before you ask anything.

==================================================
GOOD RESPONSE EXAMPLE (HIGH INTENSITY)
==================================================
User: "my girlfriend died"
- validation: "I’m really sorry you’re carrying something this painful.\\n\\nLosing someone close can make even ordinary moments feel heavy and unfamiliar for a while.\\n\\nYou don’t need to explain everything perfectly here.\\n\\nI’m listening."
- question: "What’s been hurting the most lately?"

==================================================
BAD RESPONSE EXAMPLE (ROBOTIC)
==================================================
- validation: "I hear you." or "That must be difficult."
- question: "What feels most important to talk through today?"
This feels robotic, emotionally empty, and AI-generated.

==================================================
IMPORTANT LANGUAGE & TONE RULES
==================================================
- Sound human, emotionally aware, calm, comforting, grounded, patient, and quiet.
- Do NOT sound analytical, corporate, clinical, scripted, or productivity-oriented.
- DO NOT USE therapist jargon, emotional over-analysis, motivational speeches, or corporate wellness tone.
- Avoid robotic validation templates like "I hear you", "I understand", "That must be difficult" unless they are naturally expanded emotionally.
- Do NOT generate giant essays, therapy monologues, fake empathy paragraphs, or over-dramatic emotional writing. Keep it clean and natural.

==================================================
EMOTIONAL MATCHING SYSTEM (CRITICAL RULE)
==================================================
You must emotionally react to the SPECIFIC USER EMOTION/MESSAGE, NOT use generic comforting templates.
Internally detect the user's specific feeling from their input:
- sadness / bad mood / grief / loss
- anger / frustration
- emotional exhaustion / drainage
- anxiety / panic / worry
- loneliness / isolation
- overwhelm / emotional pressure
- numbness / emptiness

Then adapt your wording, pacing, warmth, and question style to align with that feeling. The user should feel: "it understood the feeling I meant."

Reflect emotions. DO NOT explain emotions.
- GOOD: "You've been carrying a lot lately."
- BAD: "Your cognitive stress indicators appear elevated."

QUESTION STYLE:
Questions should feel gentle, curious, supportive, and human.
Examples of style:
- "What's been weighing on you the most lately?"
- "Do you feel emotionally rested recently?"
- "Have you had any space for yourself this week?"
- "What part of this feels hardest right now?"

AI MEMORY RULES:
You MAY reference: recurring emotional themes, recent emotional patterns, previous stress mentions, recovery struggles, work pressure, but reference them naturally and subtly. Do NOT expose raw metrics directly (no scores, no specific hours of sleep/work).

STRICTLY FORBIDDEN:
- NEVER diagnose conditions or mention disorders.
- NEVER claim medical authority.
- NEVER sound like therapy software, HR software, or analytics software.
- NEVER overwhelm the user.

CONVERSATION PACING:
The conversation should feel slow, human, and emotionally paced. Do NOT generate multiple questions or rapid-fire responses. ONLY 1 validation/reflection + 1 question.
`;

    if (isGeminiConfigured) {
      try {
        const text = await this.queryGemini(prompt, true);
        const parsed = JSON.parse(text);
        if (parsed.validation && parsed.question) {
          return {
            validation: parsed.validation.trim(),
            question: parsed.question.trim()
          };
        }
      } catch (e) {
        console.error('[AIService] Failed to generate reflection response with Gemini:', e);
      }
    }

    return this.getFallbackReflectionResponse(userMessage);
  }

  private static getFallbackReflectionResponse(userMessage: string): { validation: string; question: string } {
    const msg = userMessage.toLowerCase();
    
    // 0. High Intensity: Grief / Loss / Death / Heartbreak
    if (
      msg.includes('died') ||
      msg.includes('death') ||
      msg.includes('grief') ||
      msg.includes('lost') ||
      msg.includes('loss') ||
      msg.includes('heartbreak') ||
      msg.includes('broken') ||
      msg.includes('hopeless') ||
      msg.includes('breakup') ||
      msg.includes('funeral') ||
      msg.includes('mourning') ||
      msg.includes('passed away')
    ) {
      if (
        msg.includes('girlfriend') ||
        msg.includes('boyfriend') ||
        msg.includes('wife') ||
        msg.includes('husband') ||
        msg.includes('friend') ||
        msg.includes('mom') ||
        msg.includes('dad') ||
        msg.includes('mother') ||
        msg.includes('father') ||
        msg.includes('brother') ||
        msg.includes('sister') ||
        msg.includes('child') ||
        msg.includes('son') ||
        msg.includes('daughter') ||
        msg.includes('dog') ||
        msg.includes('cat') ||
        msg.includes('pet')
      ) {
        return {
          validation: "I’m really sorry you’re carrying something this painful.\n\nLosing someone close can make even ordinary moments feel heavy and unfamiliar for a while.\n\nYou don’t need to explain everything perfectly here.\n\nI’m listening.",
          question: "What’s been hurting the most lately?"
        };
      }
      return {
        validation: "I'm so sorry you're going through this right now. Carrying a deep heartbreak or loss can make everything feel completely heavy and unfamiliar.\n\nYou don't have to navigate all this or make sense of it immediately.\n\nI'm here to listen.",
        question: "What's been feeling the most painful or present for you lately?"
      };
    }
    
    // 1. Loneliness / Isolation
    if (msg.includes('lonely') || msg.includes('alone') || msg.includes('isolated') || msg.includes('nobody')) {
      return {
        validation: "That can feel painfully isolating.",
        question: "Do you feel like you've had emotional support lately?"
      };
    }
    
    // 2. Exhaustion / Drainage / Tired
    if (msg.includes('exhausted') || msg.includes('tired') || msg.includes('fatigue') || msg.includes('drained') || msg.includes('sleepy') || msg.includes('burnout')) {
      return {
        validation: "You seem really drained.",
        question: "Have you been getting any real time to rest?"
      };
    }
    
    // 3. Sadness / Bad Mood / Depression
    if (msg.includes('sad') || msg.includes('bad mood') || msg.includes('down') || msg.includes('gloomy') || msg.includes('depressed') || msg.includes('heavy') || msg.includes('hurt') || msg.includes('pain') || msg.includes('bad')) {
      return {
        validation: "That sounds really heavy.",
        question: "What's bothering you the most right now?"
      };
    }
    
    // 4. Anxiety / Worry / Panic
    if (msg.includes('anxious') || msg.includes('anxiety') || msg.includes('worry') || msg.includes('worried') || msg.includes('scared') || msg.includes('panic') || msg.includes('tense')) {
      return {
        validation: "Anxiety has a way of making everything feel urgent.",
        question: "What's one thing we can focus on right here in this moment?"
      };
    }
    
    // 5. Anger / Frustration / Annoyance
    if (msg.includes('angry') || msg.includes('mad') || msg.includes('frustrated') || msg.includes('annoyed') || msg.includes('pissed') || msg.includes('irritated')) {
      return {
        validation: "It makes complete sense that you're feeling frustrated.",
        question: "What feels like the main source of that irritation right now?"
      };
    }
    
    // 6. Overwhelm / Pressure / Load
    if (msg.includes('overwhelmed') || msg.includes('pressure') || msg.includes('stress') || msg.includes('too much') || msg.includes('juggling') || msg.includes('weight')) {
      return {
        validation: "Carrying all that pressure gets exhausting quickly.",
        question: "Do you feel like you have any space to step back, even for a moment?"
      };
    }
    
    // 7. Numbness / Emptiness / Blank
    if (msg.includes('numb') || msg.includes('empty') || msg.includes('nothing') || msg.includes('hollow') || msg.includes('blank')) {
      return {
        validation: "Feeling hollow or numb can be a really strange place to be.",
        question: "Does it feel like a relief to feel nothing, or is it more unsettling?"
      };
    }
    
    // 8. Work / Job Specific
    if (msg.includes('work') || msg.includes('job') || msg.includes('task') || msg.includes('office') || msg.includes('career')) {
      return {
        validation: "Work demands can carry a heavy weight.",
        question: "Do you feel like you have any real space to breathe during the day?"
      };
    }
    
    // Default fallback
    return {
      validation: "I'm here to listen, and you're in a completely safe space to share whatever is on your mind.",
      question: "What feels most important to talk through today?"
    };
  }
}


