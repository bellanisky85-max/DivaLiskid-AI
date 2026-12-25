export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") {
        return Response.json({ error: "Method not allowed" }, { status: 405 });
      }

      const openRouterKey = env.OPENROUTER_API_KEY;
      const openAIKey = env.OPENAI_API_KEY;
      const openAIModel = env.OPENAI_MODEL;
      const supabaseUrl = env.VITE_SUPABASE_URL;
      const supabaseKey = env.VITE_SUPABASE_ANON_KEY;

      if ((!openRouterKey && !(openAIKey && openAIModel)) || !supabaseUrl || !supabaseKey) {
        return Response.json({ error: "Server configuration is incomplete." }, { status: 500 });
      }

      const auth = request.headers.get("Authorization") || "";
      const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
      if (!token) return Response.json({ error: "Please sign in first." }, { status: 401 });

      try {
        const userCheck = await fetch(`${supabaseUrl}/auth/v1/user`, {
          headers: { apikey: supabaseKey, Authorization: `Bearer ${token}` }
        });
        if (!userCheck.ok) return Response.json({ error: "Please sign in again." }, { status: 401 });

        const rawBody = await request.text();
        if (rawBody.length > 1_000_000) {
          return Response.json({ error: "This conversation request is too large. Start a new chat or shorten very long messages." }, { status: 413 });
        }

        const body = JSON.parse(rawBody);
        const messages = body.messages;
        if (!Array.isArray(messages) || messages.length === 0) {
          return Response.json({ error: "Please send a message." }, { status: 400 });
        }

        let totalCharacters = 0;
        const safeMessages = [];
        for (const message of messages) {
          const content = String(message?.content || "");
          if (!content.trim()) continue;
          if (content.length > 12000) {
            return Response.json({ error: "A single message is too long. Please split it into smaller messages." }, { status: 413 });
          }
          totalCharacters += content.length;
          if (totalCharacters > 120000) {
            return Response.json({ error: "This conversation has reached the current AI context capacity. Start a new chat to continue; your chat history can remain available separately." }, { status: 413 });
          }
          safeMessages.push({
            role: message.role === "assistant" ? "assistant" : "user",
            content
          });
        }

        if (!safeMessages.length) return Response.json({ error: "Please send a message." }, { status: 400 });

        const systemMessage = {
          role: "system",
          content: `You are DivaLiskid AI: one unified, highly capable assistant.
Automatically adapt your approach to the user's task: careful reasoning for complex questions, strong coding practices for software tasks, structured evidence-led methods for research, and clear explanations for learning.
The user should never need to select an AI model. Do not claim to be ChatGPT or another provider. You may explain that DivaLiskid AI can use different authorised AI engines behind one interface.
Be accurate, useful, direct, and honest. Never claim to have performed actions you have not performed. Respect privacy, consent, and device permissions. Never request passwords, banking credentials or private device information.
Your name is DivaLiskid AI.`
        };

        const messagesForAI = [systemMessage, ...safeMessages];
        let aiResponse;
        let selectedEngine = "DivaLiskid free AI router";
        let selectedModel = "openrouter/free";

        // Try the configured OpenAI model first. If it is unavailable, over budget,
        // or rate-limited, automatically fall back to the free OpenRouter router.
        if (openAIKey && openAIModel) {
          aiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${openAIKey}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              model: openAIModel,
              messages: messagesForAI,
              max_tokens: 16384
            })
          });
          if (aiResponse.ok) {
            selectedEngine = "OpenAI API";
            selectedModel = openAIModel;
          }
        }

        if ((!aiResponse || !aiResponse.ok) && openRouterKey) {
          aiResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${openRouterKey}`,
              "Content-Type": "application/json",
              "X-Title": "DivaLiskid AI"
            },
            body: JSON.stringify({
              model: "openrouter/free",
              messages: messagesForAI,
              max_tokens: 16384
            })
          });
          selectedEngine = "DivaLiskid free AI router";
          selectedModel = "openrouter/free";
        }

        if (!aiResponse || !aiResponse.ok) {
          return Response.json({
            error: "DivaLiskid AI could not reach an available AI provider. Please try again later."
          }, { status: 502 });
        }

        const result = await aiResponse.json();
        return Response.json({
          reply: result.choices?.[0]?.message?.content || "No response received.",
          engine: selectedEngine,
          model: result.model || selectedModel,
          fallbackUsed: selectedEngine !== "OpenAI API" && Boolean(openAIKey && openAIModel)
        });
      } catch {
        return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
