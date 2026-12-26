export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/video") {
      if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
      const supabaseUrl = env.VITE_SUPABASE_URL;
      const supabaseKey = env.VITE_SUPABASE_ANON_KEY;
      if (!supabaseUrl || !supabaseKey) return Response.json({ error: "Account authentication is not configured." }, { status: 500 });
      const auth = request.headers.get("Authorization") || "";
      const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
      if (!token) return Response.json({ error: "Please sign in to generate videos." }, { status: 401 });
      try {
        const check = await fetch(supabaseUrl + "/auth/v1/user", { headers: { apikey: supabaseKey, Authorization: "Bearer " + token } });
        if (!check.ok) return Response.json({ error: "Your session has expired. Please sign in again." }, { status: 401 });
        const raw = await request.text();
        if (raw.length > 20000) return Response.json({ error: "The video request is too large." }, { status: 413 });
        const body = JSON.parse(raw);
        const prompt = typeof body.prompt === "string" ? body.prompt.trim().slice(0, 5000) : "";
        const duration = Number(body.duration);
        const aspect = ["16:9", "9:16", "1:1", "4:3"].includes(body.aspect_ratio) ? body.aspect_ratio : "16:9";
        if (prompt.length < 12) return Response.json({ error: "Please provide a more detailed video prompt." }, { status: 400 });
        if (![5, 8, 10, 15].includes(duration)) return Response.json({ error: "Choose a supported video duration." }, { status: 400 });
        if (!env.VIDEO_GENERATION_API_URL || !env.VIDEO_GENERATION_API_KEY) {
          return Response.json({ error: "The video studio is ready, but no video-generation provider is connected yet. Add VIDEO_GENERATION_API_URL and VIDEO_GENERATION_API_KEY as Cloudflare runtime secrets after choosing a compatible provider." }, { status: 503 });
        }
        const providerResponse = await fetch(env.VIDEO_GENERATION_API_URL, {
          method: "POST",
          headers: { Authorization: "Bearer " + env.VIDEO_GENERATION_API_KEY, "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt, duration, aspect_ratio: aspect,
            style: String(body.style || "Cinematic").slice(0, 60),
            image_url: typeof body.image_url === "string" ? body.image_url.slice(0, 2000) : undefined,
            character: body.character && typeof body.character === "object" ? {
              name: String(body.character.name || "").slice(0, 100),
              description: String(body.character.description || "").slice(0, 1000),
              appearance: String(body.character.appearance || "").slice(0, 1000)
            } : undefined
          }),
          signal: AbortSignal.timeout(25000)
        });
        const providerText = await providerResponse.text();
        let result;
        try { result = JSON.parse(providerText); } catch { return Response.json({ error: "The video provider returned an unreadable response." }, { status: 502 }); }
        if (!providerResponse.ok) return Response.json({ error: String(result.error?.message || result.error || "The video provider could not accept this request.").slice(0, 300) }, { status: 502 });
        return Response.json({
          id: result.id || result.request_id || null,
          status: result.status || "submitted",
          video_url: result.video_url || result.output?.video_url || result.url || null,
          provider_response: result.status || "Request accepted"
        });
      } catch (error) {
        return Response.json({ error: error?.name === "TimeoutError" ? "The video provider took too long to respond. Please try again." : "The video generation service encountered an error." }, { status: 500 });
      }
    }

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
        let openAIDiagnostic = "";
        if (!openAIKey) openAIDiagnostic = "Cloudflare Worker cannot see OPENAI_API_KEY. Add it as a runtime Secret for this Worker and production environment.";
        else if (!openAIModel) openAIDiagnostic = "Cloudflare Worker cannot see OPENAI_MODEL. Add it as a runtime Text variable for this Worker and production environment.";

        // Try OpenAI first and retain a safe, user-readable reason if it fails.
        if (openAIKey && openAIModel) {
          aiResponse = await fetch("https://api.openai.com/v1/responses", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${openAIKey}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              model: openAIModel,
              input: messagesForAI.map((message) => ({
                role: message.role === "system" ? "developer" : message.role,
                content: [{ type: "input_text", text: message.content }]
              })),
              max_output_tokens: 16384
            })
          });
          if (aiResponse.ok) {
            selectedEngine = "OpenAI API";
            selectedModel = openAIModel;
          } else {
            let errorInfo = {};
            try {
              const errorBody = await aiResponse.clone().json();
              errorInfo = errorBody?.error || {};
            } catch {}
            const code = String(errorInfo.code || errorInfo.type || "").toLowerCase();
            const status = aiResponse.status;
            if (status === 401) openAIDiagnostic = "OpenAI rejected the API key (401). Check that the secret is current and copied correctly.";
            else if (status === 403) openAIDiagnostic = "OpenAI denied this request (403). Check project permissions and model access.";
            else if (status === 404) openAIDiagnostic = "OpenAI could not find the configured model (404). Check OPENAI_MODEL.";
            else if (status === 429 && (code.includes("insufficient_quota") || code.includes("billing"))) openAIDiagnostic = "OpenAI API quota or billing limit reached (429). Check API billing and usage limits.";
            else if (status === 429) openAIDiagnostic = "OpenAI rate limit reached (429). Wait briefly and try again.";
            else if (status === 400) openAIDiagnostic = "OpenAI rejected the request (400). The model or request settings may be unsupported.";
            else if (status >= 500) openAIDiagnostic = "OpenAI is temporarily unavailable (" + status + ").";
            else openAIDiagnostic = "OpenAI request failed (HTTP " + status + ").";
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
        const openAIText = typeof result.output_text === "string"
          ? result.output_text
          : (result.output || []).flatMap(item => item.content || []).filter(item => item.type === "output_text").map(item => item.text || "").join("\\n");
        const replyText = selectedEngine === "OpenAI API"
          ? openAIText
          : result.choices?.[0]?.message?.content;
        return Response.json({
          reply: replyText || "No response received.",
          engine: selectedEngine,
          model: result.model || selectedModel,
          fallbackUsed: selectedEngine !== "OpenAI API" && Boolean(openAIKey && openAIModel),
          openAIDiagnostic: selectedEngine !== "OpenAI API" ? openAIDiagnostic : ""
        });
      } catch {
        return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
      }
    }

    const assetResponse = await env.ASSETS.fetch(request);
    const contentType = assetResponse.headers.get("Content-Type") || "";
    const headers = new Headers(assetResponse.headers);

    // Always revalidate the app document so phones do not keep an old HTML
    // shell that points at an earlier JavaScript/CSS release.
    if (url.pathname === "/" || url.pathname.endsWith(".html") || contentType.includes("text/html")) {
      headers.set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
      headers.set("Pragma", "no-cache");
      headers.set("Expires", "0");
    }

    // Make the service-worker script revalidate on every update check.
    if (url.pathname === "/sw.js") {
      headers.set("Cache-Control", "no-cache, no-store, must-revalidate, max-age=0");
    }

    return new Response(assetResponse.body, {
      status: assetResponse.status,
      statusText: assetResponse.statusText,
      headers
    });
  }
};
