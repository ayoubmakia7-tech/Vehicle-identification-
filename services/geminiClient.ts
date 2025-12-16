import { GoogleGenAI } from "@google/genai";

/**
 * Singleton instance of the GoogleGenAI client.
 * This ensures the client is initialized only once throughout the application's lifecycle,
 * improving performance and providing a single point of configuration.
 */
export const aiClient = new GoogleGenAI({ apiKey: process.env.API_KEY });
