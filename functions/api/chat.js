export async function onRequestPost(context) {
  const { request, env } = context;

  const json = (data, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" }
    });

  try {
    const apiKey = env.OPENROUTER_API_KEY;
    const supabaseUrl = env.VITE_SUPABASE_URL;
    const supabaseKey = env.VITE_SUPABASE_ANON_KEY;

    if (!apiKey || !supabaseUrl || !supabaseKey) {
      return json({ error: "Server configuration is incomplete." }, 500);
    }

    const authHeader = request.headers.get("Authorization") || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7)
      : "";

    if (!token) {
      return json({ error: "Please sign in first." }, 401);
    }

    const userCheck = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${token}`
      }
    });

    if (!userCheck.ok) {
      return json({ error: "Your session is invalid. Please sign in again." }, 401);
    }

    const body = await request.json();
    const messages = body.messages;

    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 20) {
      return json({ error: "Invalid messages." }, 400);
    }

    const safeMessages = messages.map((message) => ({
      role: message.role === "assistant" ? "assistant" : "user",
      content: String(message.content || "").slice(0, 8000)
    }));

    const systemMessage = {
      role: "system",
      content: `You are DivaLiskid AI, a helpful all-in-one AI assistant.
Your name is DivaLiskid AI. Be intelligent, friendly, accurate and respectful.
Help with research, coding, mathematics, writing, creativity and productivity.
Explain your answers clearly. Be honest about your capabilities.
Never claim to access a device, account, file or service unless an authorized tool actually provides that access.
Never request or expose passwords, banking credentials or private authentication secrets.
Only support device features through transparent, explicit user consent and platform-approved permissions.
Do not claim to perform actions you have not performed.`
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
          messages: [systemMessage, ...safeMessages],
          max_tokens: 1200
        })
      }
    );

    const responseText = await aiResponse.text();
    let result;

    try {
      result = JSON.parse(responseText);
    } catch {
      return json({ error: "The AI service returned an invalid response." }, 502);
    }

    if (!aiResponse.ok) {
      return json({ error: "The AI service is temporarily unavailable." }, 502);
    }

    const reply = result.choices?.[0]?.message?.content;

    if (!reply) {
      return json({ error: "The AI did not return a reply. Please try again." }, 502);
    }

    return json({ reply });
  } catch {
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}
