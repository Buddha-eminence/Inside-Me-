import { GoogleGenAI } from "@google/genai";
import { SleepLog, ScreenTimeLog, CommunicationSample, PsycheReport } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function analyzePsyche(
  sleepLogs: SleepLog[],
  screenLogs: ScreenTimeLog[],
  commSamples: CommunicationSample[]
): Promise<Partial<PsycheReport>> {
  const prompt = `
    Analyze the following psychological status data:
    
    SLEEP PATTERNS:
    ${sleepLogs.map(l => `- Date: ${l.date}, Duration: ${l.durationHours}h, Quality: ${l.quality}/10`).join('\n')}
    
    SCREEN TIME:
    ${screenLogs.map(l => `- Date: ${l.date}, Total: ${l.totalMinutes}min, Top Apps: ${l.topApps.join(', ')}`).join('\n')}
    
    COMMUNICATION SAMPLES:
    ${commSamples.map(s => `- Text: "${s.text}", Context: ${s.context}`).join('\n')}
    
    Provide a psychological analysis in JSON format with these exact keys:
    summary (string), sleepInsight (string), screenTimeInsight (string), commInsight (string), advice (string), moodScore (integer 1-100).
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error("Gemini analysis failed:", error);
    throw error;
  }
}

export async function getEmotionalSupport(
  message: string,
  history: { role: string; content: string }[]
): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: message,
      config: {
        systemInstruction: "You are an empathetic emotional aid assistant. Provide support, validate feelings, and offer constructive grounded advice.",
      },
    });

    return response.text || "I'm here for you. Tell me more about how you're feeling.";
  } catch (error) {
    console.error("Gemini support failed:", error);
    return "I'm having a bit of trouble processing that, but I'm listening. Please continue.";
  }
}
