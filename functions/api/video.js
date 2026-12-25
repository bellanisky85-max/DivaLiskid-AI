export async function onRequestPost({ request, env }) {
  const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  try {
    const supabaseUrl = env.VITE_SUPABASE_URL;
    const supabaseKey = env.VITE_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseKey) return json({ error: "Account authentication is not configured." }, 500);
    const auth = request.headers.get("Authorization") || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
    if (!token) return json({ error: "Please sign in to generate videos." }, 401);
    const check = await fetch(supabaseUrl + "/auth/v1/user", { headers: { apikey: supabaseKey, Authorization: "Bearer " + token } });
    if (!check.ok) return json({ error: "Your session has expired. Please sign in again." }, 401);
    const body = await request.json();
    const prompt = typeof body.prompt === "string" ? body.prompt.trim().slice(0, 5000) : "";
    const duration = Number(body.duration);
    const aspect = ["16:9", "9:16", "1:1", "4:3"].includes(body.aspect_ratio) ? body.aspect_ratio : "16:9";
    if (prompt.length < 12) return json({ error: "Please provide a more detailed video prompt." }, 400);
    if (![5, 8, 10, 15].includes(duration)) return json({ error: "Choose a supported video duration." }, 400);
    if (!env.VIDEO_GENERATION_API_URL || !env.VIDEO_GENERATION_API_KEY) {
      return json({ error: "The video studio is ready, but no video-generation provider is connected yet. Add VIDEO_GENERATION_API_URL and VIDEO_GENERATION_API_KEY as Cloudflare runtime secrets after choosing a compatible provider." }, 503);
    }
    const providerResponse = await fetch(env.VIDEO_GENERATION_API_URL, {
      method: "POST",
      headers: { "Authorization": "Bearer " + env.VIDEO_GENERATION_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, duration, aspect_ratio: aspect, style: String(body.style || "Cinematic").slice(0, 60), image_url: typeof body.image_url === "string" ? body.image_url.slice(0, 2000) : undefined, character: body.character && typeof body.character === "object" ? { name: String(body.character.name || "").slice(0, 100), description: String(body.character.description || "").slice(0, 1000), appearance: String(body.character.appearance || "").slice(0, 1000) } : undefined }),
      signal: AbortSignal.timeout(25000)
    });
    const raw = await providerResponse.text();
    let result;
    try { result = JSON.parse(raw); } catch { return json({ error: "The video provider returned an unreadable response." }, 502); }
    if (!providerResponse.ok) return json({ error: String(result.error?.message || result.error || "The video provider could not accept this request.").slice(0, 300) }, 502);
    return json({ id: result.id || result.request_id || null, status: result.status || "submitted", video_url: result.video_url || result.output?.video_url || result.url || null, provider_response: result.status || "Request accepted" });
  } catch (error) {
    return json({ error: error?.name === "TimeoutError" ? "The video provider took too long to respond. Please try again." : "The video generation service encountered an error." }, 500);
  }
}
