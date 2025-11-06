import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import path from "path";
import { fileURLToPath } from "url";    
dotenv.config();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(bodyParser.json());
// Serve static frontend files from "public"
app.use(express.static(path.join(__dirname, "public")));
// Optional: fallback to index.html for any unknown GET (useful for SPAs)
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});
// ✅ Initialize Gemini client using your API key
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY, 
});

// ✅ Guardrail function — check if the message is career-related using AI
async function isCareerRelated(userQuestion) {
  const prompt = `
    Determine if this question is related to careers, jobs, or education fields.
    Respond ONLY with "yes" or "no".
    Question: "${userQuestion}"
  `;

  const result = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
  });

  // robust extraction depending on SDK shape
  let reply = "";
  if (result?.response && typeof result.response.text === "function") {
    reply = result.response.text();
  } else if (typeof result?.text === "string") {
    reply = result.text;
  } else if (Array.isArray(result?.candidates) && result.candidates[0]?.content?.text) {
    reply = result.candidates[0].content.text;
  } else {
    reply = JSON.stringify(result);
  }

  return reply.toLowerCase().includes("yes");
}

// ✅ Chat endpoint
app.post("/chat", async (req, res) => {
  try {
    console.log("=== /chat called ===");
    console.log("Raw body:", JSON.stringify(req.body));

    const { message } = req.body || {};
    if (!message || String(message).trim().length === 0) {
      console.log("Validation failed: message missing");
      return res.status(400).json({ error: "Message required" });
    }

    // 1) Run classifier and log raw result
    console.log("Calling isCareerRelated()...");
    let allowed;
    try {
      allowed = await isCareerRelated(message);
      console.log("Classifier allowed (boolean):", allowed);
    } catch (cErr) {
      console.error("Classifier threw:", cErr);
      return res.status(500).json({ error: "Classifier error", details: String(cErr) });
    }

    if (!allowed) {
      console.log("Blocked by classifier.");
      return res.json({ response: "I can only answer career-related questions!" });
    }

    // 2) Generate an answer
    console.log("Calling Gemini to generate answer...");
    const genResult = await ai.models.generateContent({
      model: "gemini-2.5-flash", // change to "gemini-1.5" if your account doesn't allow 2.5
      contents: `You are a friendly career counselor for Class 10 students. Keep it short and actionable.\nUser: ${message}`
    });

    console.log("Raw generateContent result:", genResult);

    // 3) Robust extraction of text: support multiple SDK shapes
    let answerText = "";
    if (genResult?.response && typeof genResult.response.text === "function") {
      answerText = genResult.response.text();
    } else if (typeof genResult?.text === "string") {
      answerText = genResult.text;
    } else if (Array.isArray(genResult?.candidates) && genResult.candidates[0]?.content?.text) {
      answerText = genResult.candidates[0].content.text;
    } else if (Array.isArray(genResult?.candidates) && genResult.candidates[0]?.content) {
      // try stringify if content object exists
      answerText = JSON.stringify(genResult.candidates[0].content);
    } else {
      answerText = JSON.stringify(genResult);
    }

    console.log("Extracted answerText:", answerText);
    return res.json({ response: String(answerText) });
  } catch (err) {
    console.error("=== ERROR in /chat ===");
    console.error(err);
    if (err?.response) console.error("err.response:", err.response);
    return res.status(500).json({ error: "Something went wrong", details: err.message || String(err) });
  }
});


// ✅ Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
