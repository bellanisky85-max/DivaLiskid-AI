
export default async (request) => {
  if (request.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405 }
    );
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

  if (!apiKey || !supabaseUrl || !supabaseKey) {
    return new Response(
      JSON.stringify({ error: "Server configuration is incomplete." }),
      { status: 500 }
    );
  }

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7)
    : "";

  if (!token) {
    return new Response(
      JSON.stringify({ error: "Please sign in first." }),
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
      return new Response(
        JSON.stringify({ error: "Your session is invalid. Please sign in again." }),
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
      return new Response(
        JSON.stringify({ error: "Invalid messages." }),
        { status: 400 }
      );
    }

    const safeMessages = messages.map((message) => ({
      role: message.role === "assistant" ? "assistant" : "user",
      content: String(message.content || "").slice(0, 8000)
    }));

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
          messages: safeMessages,
          max_tokens: 1200
        })
      }
    );

    const result = await aiResponse.json();

    if (!aiResponse.ok) {
      return new Response(
        JSON.stringify({ error: "The AI service is temporarily unavailable." }),
        { status: 502 }
      );
    }

    return new Response(
      JSON.stringify({
        reply: result.choices?.[0]?.message?.content || "No response received."
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" }
      }
    );
  } catch {
    return new Response(
      JSON.stringify({ error: "Something went wrong. Please try again." }),
      { status: 500 }
    );
  }
};
