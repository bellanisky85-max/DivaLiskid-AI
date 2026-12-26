function json(data, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

function isSafeEndpoint(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) return false;
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return false;
    if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host)) return false;
    const match = host.match(/^172\.(\d+)\./);
    if (match && Number(match[1]) >= 16 && Number(match[1]) <= 31) return false;
    if (host.includes(":") || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

function toBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function encryptSecret(secret, passphrase) {
  const material = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(passphrase));
  const key = await crypto.subtle.importKey("raw", material, "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(secret));
  const packed = new Uint8Array(iv.length + ciphertext.byteLength);
  packed.set(iv, 0);
  packed.set(new Uint8Array(ciphertext), iv.length);
  return toBase64(packed);
}

async function requireAdmin(request, env) {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return { error: json({ error: "Please sign in first." }, 401) };
  if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY || !env.DIVA_CONFIG_ENCRYPTION_KEY) {
    return { error: json({ error: "Admin AI configuration is not complete. The Supabase service-role and encryption secrets must be configured on this Cloudflare Worker." }, 503) };
  }
  const response = await fetch(env.VITE_SUPABASE_URL + "/auth/v1/user", {
    headers: { apikey: env.VITE_SUPABASE_ANON_KEY, Authorization: "Bearer " + token },
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) return { error: json({ error: "Your session is invalid. Please sign in again." }, 401) };
  const user = await response.json();
  if (user?.app_metadata?.role !== "admin") return { error: json({ error: "Only an authorized DivaLiskid administrator can manage AI models." }, 403) };
  return { user };
}

async function dbRequest(env, path, options = {}) {
  return fetch(env.VITE_SUPABASE_URL + "/rest/v1/" + path, {
    ...options,
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY,
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    signal: AbortSignal.timeout(15000)
  });
}

async function writeAudit(env, userId, action, targetId, details = {}) {
  await dbRequest(env, "diva_admin_audit_log", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ actor_user_id: userId, action, target_type: "ai_model", target_id: targetId || null, details })
  });
}


const builtInCatalog = [
  { id: "deepseek-v4.1-flash", name: "DeepSeek V4.1 Flash", provider: "Cloudflare Workers AI", model: "@cf/deepseek-ai/deepseek-v4.1-flash-1214", tasks: ["general","coding","research","planning"], category: "Reasoning", description: "Advanced reasoning and long-horizon agent workflows." },
  { id: "glm-5.3", name: "GLM 5.3", provider: "Cloudflare Workers AI", model: "@cf/zai-org/glm-5.3", tasks: ["general","coding","research","planning"], category: "Coding", description: "Agentic coding, reasoning and structured tool workflows." },
  { id: "qwen3.8-27b", name: "Qwen 3.8 27B", provider: "Cloudflare Workers AI", model: "@cf/qwen/qwen3.8-27b", tasks: ["general","coding","research","learning"], category: "Multimodal", description: "General assistant model with vision and multilingual capabilities." },
  { id: "flux-2-klein-4b", name: "FLUX.2 Klein 4B", provider: "Cloudflare Workers AI", model: "@cf/black-forest-labs/flux-2-klein-4b", tasks: ["image_creation"], category: "Image", description: "Fast image generation and editing model." }
];
\nconst allowedTasks = new Set(["general", "coding", "research", "image_creation", "video_creation", "audio_creation", "document_work", "learning", "planning"]);

function validateModel(input, requireKey = true) {
  const name = String(input?.name || "").trim();
  const provider = String(input?.provider || "").trim();
  const model = String(input?.model || "").trim();
  const baseUrl = String(input?.baseUrl || "").trim();
  const apiKey = String(input?.apiKey || "").trim();
  const tasks = Array.isArray(input?.tasks) ? [...new Set(input.tasks.filter(task => allowedTasks.has(task)))] : [];
  if (!name || name.length > 100 || !provider || provider.length > 80 || !model || model.length > 200) return { error: "Enter a model name, provider name and model identifier." };
  if (!isSafeEndpoint(baseUrl)) return { error: "Use a public HTTPS OpenAI-compatible Chat Completions endpoint. Local, private-network and non-HTTPS URLs are not allowed." };
  if (requireKey && (!apiKey || apiKey.length > 4096)) return { error: "Enter a valid API key (maximum 4,096 characters)." };
  if (input?.tasks && (!Array.isArray(input.tasks) || input.tasks.some(task => !allowedTasks.has(task)))) return { error: "One or more selected task categories are invalid." };
  return { value: { name, provider, model, baseUrl, apiKey, tasks, enabled: Boolean(input?.enabled), priority: Math.max(1, Math.min(10000, Number.parseInt(input?.priority, 10) || 100)) } };
}

async function handleAiModels(request, env, user) {
  const url = new URL(request.url);
  const idMatch = url.pathname.match(/^\/api\/admin\/ai-models\/([0-9a-f-]{36})$/i);
  if (request.method === "GET" && url.pathname.endsWith("/catalog")) {
    const response = await dbRequest(env, "diva_ai_models?select=model&source=eq.cloudflare_workers_ai");
    if (!response.ok) return json({ error: "Could not check installed models." }, 502);
    const installed = new Set((await response.json()).map(item => item.model));
    return json({ models: builtInCatalog.map(item => ({ ...item, installed: installed.has(item.model) })) });
  }
  if (request.method === "POST" && url.pathname.endsWith("/install")) {
    let input;
    try { input = await request.json(); } catch { return json({ error: "Invalid install request." }, 400); }
    const item = builtInCatalog.find(model => model.id === input?.catalogId);
    if (!item) return json({ error: "That model is not in the approved built-in catalogue." }, 404);
    const existing = await dbRequest(env, "diva_ai_models?select=id,name,provider,model,base_url,enabled,tasks,priority,source&model=eq." + encodeURIComponent(item.model) + "&limit=1");
    if (!existing.ok) return json({ error: "Could not check the model library." }, 502);
    const [found] = await existing.json();
    if (found) return json({ model: found, alreadyInstalled: true });
    const response = await dbRequest(env, "diva_ai_models", {
      method: "POST", headers: { Prefer: "return=representation" },
      body: JSON.stringify({ name: item.name, provider: item.provider, model: item.model, base_url: null, api_key_ciphertext: null, source: "cloudflare_workers_ai", enabled: true, tasks: item.tasks, priority: 100 })
    });
    if (!response.ok) return json({ error: "Could not add this model. Apply the model-store database migration and retry." }, 502);
    const [created] = await response.json();
    await writeAudit(env, user.id, "ai_model.installed", created.id, { name: item.name, model: item.model, source: "cloudflare_workers_ai" });
    return json({ model: created, installed: true }, 201);
  }
  if (request.method === "GET" && !idMatch) {
    const response = await dbRequest(env, "diva_ai_models?select=id,name,provider,model,base_url,enabled,tasks,priority,source,created_at,updated_at&order=priority.asc,created_at.asc");
    if (!response.ok) return json({ error: "Could not load the owner-managed model registry." }, 502);
    return json({ models: await response.json() });
  }
  if (request.method === "POST" && !idMatch) {
    const raw = await request.text();
    if (raw.length > 16000) return json({ error: "The model configuration is too large." }, 413);
    let input;
    try { input = JSON.parse(raw); } catch { return json({ error: "Invalid JSON request." }, 400); }
    const validated = validateModel(input, true);
    if (validated.error) return json({ error: validated.error }, 400);
    const item = validated.value;
    const encrypted = await encryptSecret(item.apiKey, env.DIVA_CONFIG_ENCRYPTION_KEY);
    const response = await dbRequest(env, "diva_ai_models", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ name: item.name, provider: item.provider, model: item.model, base_url: item.baseUrl, api_key_ciphertext: encrypted, enabled: item.enabled, tasks: item.tasks, priority: item.priority })
    });
    if (!response.ok) return json({ error: "The model could not be saved. Check that the AI model registry migration has been applied." }, 502);
    const [created] = await response.json();
    await writeAudit(env, user.id, "ai_model.created", created.id, { name: created.name, provider: created.provider, enabled: created.enabled });
    const { api_key_ciphertext, ...safe } = created;
    return json({ model: safe }, 201);
  }
  if (idMatch && request.method === "PATCH") {
    const raw = await request.text();
    if (raw.length > 16000) return json({ error: "The model update is too large." }, 413);
    let input;
    try { input = JSON.parse(raw); } catch { return json({ error: "Invalid JSON request." }, 400); }
    const allowed = {};
    if (input.name !== undefined) allowed.name = String(input.name).trim().slice(0, 100);
    if (input.provider !== undefined) allowed.provider = String(input.provider).trim().slice(0, 80);
    if (input.model !== undefined) allowed.model = String(input.model).trim().slice(0, 200);
    if (input.baseUrl !== undefined) {
      if (!isSafeEndpoint(input.baseUrl)) return json({ error: "Use a public HTTPS endpoint." }, 400);
      allowed.base_url = String(input.baseUrl).trim();
    }
    if (input.enabled !== undefined) allowed.enabled = Boolean(input.enabled);
    if (input.tasks !== undefined) {
      if (!Array.isArray(input.tasks) || input.tasks.some(task => !allowedTasks.has(task))) return json({ error: "Invalid task categories." }, 400);
      allowed.tasks = [...new Set(input.tasks)];
    }
    if (input.priority !== undefined) allowed.priority = Math.max(1, Math.min(10000, Number.parseInt(input.priority, 10) || 100));
    if (input.apiKey !== undefined && String(input.apiKey).trim()) {
      if (String(input.apiKey).length > 4096) return json({ error: "API key is too long." }, 400);
      allowed.api_key_ciphertext = await encryptSecret(String(input.apiKey).trim(), env.DIVA_CONFIG_ENCRYPTION_KEY);
    }
    if (!Object.keys(allowed).length) return json({ error: "No valid changes were supplied." }, 400);
    const response = await dbRequest(env, "diva_ai_models?id=eq." + idMatch[1], {
      method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(allowed)
    });
    if (!response.ok) return json({ error: "Could not update this model." }, 502);
    const [updated] = await response.json();
    if (!updated) return json({ error: "Model not found." }, 404);
    await writeAudit(env, user.id, "ai_model.updated", updated.id, { changedFields: Object.keys(allowed).filter(key => key !== "api_key_ciphertext") });
    const { api_key_ciphertext, ...safe } = updated;
    return json({ model: safe });
  }
  if (idMatch && request.method === "DELETE") {
    const response = await dbRequest(env, "diva_ai_models?id=eq." + idMatch[1], { method: "DELETE", headers: { Prefer: "return=representation" } });
    if (!response.ok) return json({ error: "Could not remove this model." }, 502);
    const [deleted] = await response.json();
    if (!deleted) return json({ error: "Model not found." }, 404);
    await writeAudit(env, user.id, "ai_model.deleted", deleted.id, { name: deleted.name, provider: deleted.provider });
    return json({ success: true });
  }
  return json({ error: "Method not allowed." }, 405);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      if (!url.pathname.startsWith("/api/admin/ai-models")) return json({ error: "Not found." }, 404);
      const auth = await requireAdmin(request, env);
      if (auth.error) return auth.error;
      try { return await handleAiModels(request, env, auth.user); }
      catch { return json({ error: "The admin model service encountered an error. Please retry." }, 500); }
    }
    return env.ASSETS.fetch(request);
  }
};
