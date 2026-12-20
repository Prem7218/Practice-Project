const { GoogleGenAI } = require("@google/genai");

const SYSTEM_INSTRUCTION = `Classify the user's expense into exactly ONE word from: Food, Housing, Utilities, Health, Entertainment, Transportation, Other.
No punctuation, no explanations. Default to "Other" if unclear.`;

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

const getGeminiResponse = async (ask) => {
    try {
      const response = await ai.models.generateContent({
          model: "gemini-3.5-flash-lite",
          contents: ask,
          config: {
              systemInstruction: SYSTEM_INSTRUCTION,
              temperature: 0,
              maxOutputTokens: 5,
          }
      });

      return response.text?.trim() || "Other";
    
    } catch (error) {
        console.error(error);
        return "Other";
    }
};

module.exports = { getGeminiResponse };