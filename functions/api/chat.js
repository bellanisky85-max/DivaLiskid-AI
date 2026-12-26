export async function onRequestPost(context) {
  const { request, env } = context;

  const json = (data, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
    });

  try {
    const apiKey = env.OPENROUTER_API_KEY;
    const supabaseUrl = env.VITE_SUPABASE_URL;
    const supabaseKey = env.VITE_SUPABASE_ANON_KEY;

    if (!apiKey || !supabaseUrl || !supabaseKey) {
      return json({ error: "Server configuration is incomplete. Check the AI provider and Supabase variables." }, 500);
    }

    const authHeader = request.headers.get("Authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!token) return json({ error: "Please sign in first." }, 401);

    const userCheck = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: supabaseKey, Authorization: `Bearer ${token}` }
    });
    if (!userCheck.ok) return json({ error: "Your session is invalid. Please sign in again." }, 401);

    const body = await request.json();
    const messages = body.messages;
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 20) {
      return json({ error: "Invalid messages. Please start a new chat and try again." }, 400);
    }

    const safeMessages = messages.map(message => ({
      role: message.role === "assistant" ? "assistant" : "user",
      content: String(message.content || "").slice(0, 8000)
    }));

    const systemMessage = {
      role: "system",
      content: `You are DivaLiskid AI, a helpful all-in-one AI assistant.
Your name is DivaLiskid AI. Be intelligent, friendly, accurate and respectful.
Help with research, coding, mathematics, writing, creativity and productivity.
Explain your answers clearly. For coding requests, provide complete usable code when asked, split into clearly named files when appropriate, and explain how to run it.
Be honest about your capabilities.
Never claim to access a device, account, file or service unless an authorized tool actually provides that access.
Never request or expose passwords, banking credentials or private authentication secrets.
Only support device features through transparent, explicit user consent and platform-approved permissions.
Do not claim to perform actions you have not performed.`
    };

    let aiResponse;
    try {
      aiResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "X-Title": "DivaLiskid AI"
        },
        body: JSON.stringify({
          model: "openrouter/free",
          messages: [systemMessage, ...safeMessages],
          max_tokens: 16384,
          stream: true
        }),
        signal: AbortSignal.timeout(120000)
      });
    } catch (error) {
      if (error?.name === "TimeoutError" || error?.name === "AbortError") {
        return json({ error: "The AI provider took too long to start or respond. Please try again." }, 504);
      }
      return json({ error: "Could not reach the AI provider. Check the server deployment and try again." }, 502);
    }

    if (!aiResponse.ok) {
      const responseText = await aiResponse.text();
      let result = {};
      try { result = JSON.parse(responseText); } catch {}
      const providerMessage = result?.error?.message;
      if (aiResponse.status === 429) {
        return json({ error: "The free AI model is busy or rate-limited right now. Please wait a little and try again." }, 429);
      }
      if (aiResponse.status === 401 || aiResponse.status === 403) {
        return json({ error: "The AI provider rejected the API key. Check OPENROUTER_API_KEY in your server settings." }, 502);
      }
      return json({
        error: providerMessage
          ? `The AI provider returned an error: ${String(providerMessage).slice(0, 240)}`
          : `The AI provider could not complete the request (HTTP ${aiResponse.status}). Please try again.`
      }, 502);
    }

    if (!aiResponse.body) return json({ error: "The AI provider did not supply a live response stream." }, 502);

    // Forward the provider's SSE stream directly so the browser can render tokens immediately.
    return new Response(aiResponse.body, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no"
      }
    });
  } catch (error) {
    return json({
      error: error?.name === "SyntaxError"
        ? "The request was not valid JSON. Please start a new chat and try again."
        : "The chat server encountered an unexpected error. Please try again."
    }, 500);
  }
}
