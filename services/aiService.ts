import { Vehicle } from '../types';
import { aiClient } from './geminiClient'; // Use the singleton client

// Function to create a concise summary of the database for the AI context
const createDBContextSummary = (vehicles: Vehicle[]): string => {
  const total = vehicles.length;
  const residents = vehicles.filter(v => v.type === 'RESIDENT').length;
  const visitors = total - residents;
  const blocked = vehicles.filter(v => v.isBlocked).length;
  
  const companyCounts: { [key: string]: number } = {};
  vehicles.forEach(v => {
    if (v.company) {
      companyCounts[v.company] = (companyCounts[v.company] || 0) + 1;
    }
  });
  
  const top5Companies = Object.entries(companyCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([name, count]) => `${name}: ${count} vehicles`)
    .join(', ');

  return JSON.stringify({
    totalVehicles: total,
    residentCount: residents,
    visitorCount: visitors,
    blockedCount: blocked,
    top5Companies: top5Companies || 'N/A',
    recentEntries: vehicles.slice(0, 5).map(v => ({ plate: v.plateNumber, name: v.fullName, type: v.type, status: v.isBlocked ? 'BLOCKED' : 'ALLOWED' })),
  });
};


export const AIService = {
  /**
   * Fast response stream using gemini-2.5-flash-lite for low-latency queries.
   */
  async *quickQueryStream(vehicles: Vehicle[], userQuery: string): AsyncGenerator<string> {
    try {
      const dbContext = createDBContextSummary(vehicles);

      const systemPrompt = `
        You are an AI Security Assistant for GateKeeper.
        Current Date/Time: ${new Date().toLocaleString()}
        Your knowledge is a summary of the vehicle database: ${dbContext}
        Your Goal: Answer the user's question about the vehicle database quickly and accurately based ONLY on the summary.
        If the user asks for specific details not in the summary, state that you have a summary and can't provide that detail.
        Keep answers concise, professional, and formatted in Markdown.
      `;

      const responseStream = await aiClient.models.generateContentStream({
        model: 'gemini-2.5-flash-lite',
        contents: userQuery,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.2,
        }
      });

      for await (const chunk of responseStream) {
        if (chunk.text) {
          yield chunk.text;
        }
      }

    } catch (error) {
      console.error("AI Quick Query Stream Error:", error);
      yield "Error connecting to AI service. Please check your connection.";
    }
  },

  /**
   * Deep analysis using gemini-3-pro-preview with Thinking Mode.
   */
  async *deepAuditStream(vehicles: Vehicle[], customPrompt?: string): AsyncGenerator<string> {
    try {
      const dbContext = createDBContextSummary(vehicles);

      const systemPrompt = `
        You are a Senior Security Analyst for a high-security facility (Royal Catering Camp).
        You have access to a summary of the vehicle access database.
        
        Your Task: Perform a comprehensive security audit and "Think" deeply about the data summary.
        
        Thinking Process:
        1.  Analyze the summary for anomalies (e.g., high number of blocked vehicles).
        2.  Identify potential high-risk patterns (e.g., a single company having an unusually high number of visitors).
        3.  Formulate actionable recommendations for the security team based on the statistics.
        
        Output Format: Provide a detailed Markdown report with sections for 'Security Risks', 'Data Insights', and 'Recommendations'.
      `;

      const userMessage = customPrompt 
        ? `Database Summary: ${dbContext}\n\nAnalyst Request: ${customPrompt}` 
        : `Please analyze the following database summary and provide a detailed security report:\n\n${dbContext}`;

      const responseStream = await aiClient.models.generateContentStream({
        model: 'gemini-3-pro-preview',
        contents: userMessage,
        config: {
          systemInstruction: systemPrompt,
          thinkingConfig: { 
            thinkingBudget: 32768
          }
        }
      });
      
      for await (const chunk of responseStream) {
        if (chunk.text) {
          yield chunk.text;
        }
      }

    } catch (error) {
      console.error("AI Deep Audit Error:", error);
      yield "Error performing deep analysis. The service may be unavailable.";
    }
  }
};
