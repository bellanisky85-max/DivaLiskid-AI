
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") {
        return Response.json(
          { error: "Method not allowed" },
          { status: 405 }
        );
      }

      const apiKey = env.OPENROUTER_API_KEY;
      const supabaseUrl = env.VITE_SUPABASE_URL;
      const supabaseKey = env.VITE_SUPABASE_ANON_KEY;

      if (!apiKey || !supabaseUrl || !supabaseKey) {
        return Response.json(
          { error: "Server configuration is incomplete." },
          { status: 500 }
        );
      }

      const auth = request.headers.get("Authorization") || "";
      const token = auth.startsWith("Bearer ")
        ? auth.slice(7)
        : "";

      if (!token) {
        return Response.json(
          { error: "Please sign in first." },
          { status: 401 }
        );
      }

      try {
        const userCheck = await fetch(
          `${supabaseUrl}/auth/v1/user`,
          {
            headers: {
              apikey: supabaseKey,
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (!userCheck.ok) {
          return Response.json(
            { error: "Please sign in again." },
            { status: 401 }
          );
        }

        const body = await request.json();
        const messages = body.messages;

        if (
          !Array.isArray(messages) ||
          messages.length === 0 ||
          messages.length > 20
        ) {
          return Response.json(
            { error: "Invalid messages." },
            { status: 400 }
          );
        }

        const safeMessages = messages.map(message => ({
          role: message.role === "assistant"
            ? "assistant"
            : "user",
          content: String(message.content || "").slice(0, 8000)
        }));

        const systemMessage = {
          role: "system",
          content: `You are DivaLiskid AI, an intelligent all-in-one AI assistant.

Help users with research, programming, mathematics, writing, creativity, technology, business and productivity.

Be friendly, intelligent, direct and honest.
Never claim to have performed actions you have not performed.
Respect user privacy and permissions.
Never request or expose passwords, banking credentials or private device information.
Explain limitations honestly and offer safe alternatives.

Your name is DivaLiskid AI.`
        };

        const aiResponse = await fetch(
          "https://openrouter.ai/api/v1/chat/completions",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
              "X-Title": "DivaLiskid AI"
            },
            body: JSON.stringify({
              model: "openrouter/free",
              messages: [
                systemMessage,
                ...safeMessages
              ],
              max_tokens: 1200
            })
          }
        );

        const result = await aiResponse.json();

        if (!aiResponse.ok) {
          return Response.json(
            { error: "The AI service is temporarily unavailable." },
            { status: 502 }
          );
        }

        return Response.json({
          reply:
            result.choices?.[0]?.message?.content ||
            "No response received."
        });

      } catch {
        return Response.json(
          { error: "Something went wrong. Please try again." },
          { status: 500 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};
