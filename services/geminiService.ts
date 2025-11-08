
import { GoogleGenAI, Type } from "@google/genai";
import type { AnalysisResult } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const model = "gemini-2.5-flash";

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: "A single, concise sentence summarizing the letter's purpose, like 'It's a bank statement from Chase' or 'This looks like junk mail from a local car dealership.'",
    },
    fullText: {
      type: Type.STRING,
      description: "The complete, unabridged text from the letter.",
    },
    calendarEvent: {
      type: [Type.OBJECT, Type.NULL],
      description: "Details of any event found in the letter. Null if no event is found.",
      properties: {
        title: { type: Type.STRING },
        date: { type: Type.STRING, description: "The date of the event in YYYY-MM-DD format." },
        time: { type: Type.STRING, description: "The time of the event in HH:MM format (24-hour)." },
        location: { type: Type.STRING, description: "The location of the event, if any." },
      },
    },
  },
  required: ["summary", "fullText", "calendarEvent"],
};

export const analyzeLetter = async (base64Image: string): Promise<AnalysisResult> => {
  const prompt = `You are an AI assistant designed for visually impaired users. Your goal is to quickly and accurately process this image of a letter. 
  First, provide a single, concise sentence summarizing the letter's purpose. 
  Then, provide the full text from the letter. 
  Finally, if the letter mentions a specific event, appointment, or deadline, extract the details into a structured calendar event format. If no event is found, the calendarEvent field must be null. 
  Respond ONLY with a valid JSON object matching the provided schema.`;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image,
            },
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      },
    });

    const jsonString = response.text;
    const parsedResult = JSON.parse(jsonString);
    
    // Basic validation
    if (!parsedResult.summary || !parsedResult.fullText) {
        throw new Error("Invalid response structure from AI");
    }

    return parsedResult as AnalysisResult;
  } catch (error) {
    console.error("Error analyzing letter with Gemini:", error);
    throw new Error("Failed to analyze the letter. Please try again.");
  }
};
