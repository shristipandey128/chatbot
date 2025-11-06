import dotenv from "dotenv";
dotenv.config();
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function run() {
  try {
    console.log("Testing Gemini client...");
    const r = await ai.models.generateContent({
      model: "gemini-2.5-flash", // try gemini-1.5 if this fails
      contents: "Say hello in one short line."
    });
    console.log("Raw result:", r);
    if (r?.response?.text) console.log("Text:", r.response.text());
    else if (r?.text) console.log("Text:", r.text);
    else console.log("No text field, full obj:", JSON.stringify(r));
  } catch (e) {
    console.error("Gemini client error:", e);
  }
}
run();
