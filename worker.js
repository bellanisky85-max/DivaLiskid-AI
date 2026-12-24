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
      if (!token) {
        return Response.json({ error: "Please sign in first." }, { status: 401 });
      }

      try {
        const userCheck = await fetch(`${supabaseUrl}/auth/v1/user`, {
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${token}`
          }
        });

        if (!userCheck.ok) {
          return Response.json({ error: "Please sign in again." }, { status: 401 });
        }

        const body = await request.json();
        const messages = body.messages;
        if (!Array.isArray(messages) || messages.length === 0 || messages.length > 20) {
          return Response.json({ error: "Invalid messages." }, { status: 400 });
        }

        const safeMessages = messages.map(message => ({
          role: message.role === "assistant" ? "assistant" : "user",
          content: String(message.content || "").slice(0, 8000)
        }));

        const systemMessage = {
          role: "system",
          content: `You are DivaLiskid AI: one unified, highly capable assistant.
Automatically adapt your approach to the user's task: careful reasoning for complex questions, strong coding practices for software tasks, structured evidence-led methods for research, and clear explanations for learning.
The user should never need to select an AI model. Do not claim to be ChatGPT or another provider. You may explain that DivaLiskid AI can use different authorised AI engines behind one interface.
Be accurate, useful, direct, and honest. Never claim to have performed actions you have not performed. Respect privacy, consent, and device permissions. Never request passwords, banking credentials, or private device information.
Your name is DivaLiskid AI.`
        };

        // Use the official OpenAI API only when the owner has configured BOTH
        // OPENAI_API_KEY and OPENAI_MODEL as server-side Worker secrets/variables.
        // Otherwise keep the existing no-model-charge OpenRouter free router.
        const useOpenAI = Boolean(openAIKey && openAIModel);
        const endpoint = useOpenAI
          ? "https://api.openai.com/v1/chat/completions"
          : "https://openrouter.ai/api/v1/chat/completions";
        const apiKey = useOpenAI ? openAIKey : openRouterKey;
        const model = useOpenAI ? openAIModel : "openrouter/free";

        const aiResponse = await fetch(endpoint, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            ...(useOpenAI ? {} : { "X-Title": "DivaLiskid AI" })
          },
          body: JSON.stringify({
            model,
            messages: [systemMessage, ...safeMessages],
            max_tokens: 1600
          })
        });

        const result = await aiResponse.json();
        if (!aiResponse.ok) {
          return Response.json({
            error: useOpenAI
              ? "The configured OpenAI service is temporarily unavailable. Check the OpenAI API key, model name, and API billing."
              : "The free AI service is temporarily unavailable. Please try again shortly."
          }, { status: 502 });
        }

        return Response.json({
          reply: result.choices?.[0]?.message?.content || "No response received.",
          engine: useOpenAI ? "OpenAI API" : "DivaLiskid free AI router",
          model: result.model || model
        });
      } catch {
        return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
