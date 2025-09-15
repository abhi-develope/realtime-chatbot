import { Groq } from "groq-sdk";
import "dotenv/config";
import readline from "readline";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const SERP_API_KEY = process.env.SERP_API_KEY;

// --- Web search helper ---
async function searchWeb(query) {
  const res = await fetch(
    `https://serpapi.com/search.json?q=${encodeURIComponent(
      query
    )}&api_key=${SERP_API_KEY}`
  );
  return res.json();
}

// --- CLI setup ---
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

// --- Ask Groq with optional web results ---
async function askGroq(question) {
  // Do a quick search
  const searchResults = await searchWeb(question);
  const condensedResults =
    searchResults.organic_results
      ?.slice(0, 3)
      .map((r) => `${r.title}: ${r.snippet}`)
      .join("\n") || "No results found";

  const chatCompletion = await groq.chat.completions.create({
    messages: [
      {
        role: "user",
        content: `Here are live search results:\n${condensedResults}\n\nNow answer this question: ${question}`,
      },
    ],
    model: "llama-3.1-8b-instant",
    temperature: 1,
    max_completion_tokens: 512,
  });

  return chatCompletion.choices[0].message.content;
}

// --- Q&A loop ---
async function startAgent() {
  console.log("🤖 Ask me anything! Type 'exit' to quit.\n");

  function nextQuestion() {
    rl.question("You: ", async (input) => {
      if (input.toLowerCase() === "exit") {
        console.log("👋 Exiting agent...");
        rl.close();
        return;
      }

      const answer = await askGroq(input);
      console.log(`Agent: ${answer}\n`);

      nextQuestion(); // continue loop
    });
  }

  nextQuestion();
}

startAgent();
