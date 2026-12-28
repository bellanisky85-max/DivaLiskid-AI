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

async function decryptSecret(value, passphrase) {
  const packed = Uint8Array.from(atob(value || ""), char => char.charCodeAt(0));
  if (packed.length <= 12) throw new Error("Stored provider credential is invalid.");
  const iv = packed.slice(0, 12), ciphertext = packed.slice(12);
  const material = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(passphrase));
  const key = await crypto.subtle.importKey("raw", material, "AES-GCM", false, ["decrypt"]);
  const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
  return new TextDecoder().decode(plaintext);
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

async function requireSignedInUser(request, env) {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return { error: json({ error: "Please sign in first." }, 401) };
  if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) return { error: json({ error: "Runtime model configuration is not available." }, 503) };
  const response = await fetch(env.VITE_SUPABASE_URL + "/auth/v1/user", {
    headers: { apikey: env.VITE_SUPABASE_ANON_KEY, Authorization: "Bearer " + token },
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) return { error: json({ error: "Your session is invalid. Please sign in again." }, 401) };
  return { user: await response.json() };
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
  { id: "gemma-4-26b", name: "Gemma 4 26B A4B", provider: "Cloudflare Workers AI", model: "@cf/google/gemma-4-26b-a4b-it", tasks: ["general","coding","research","learning","planning"], category: "Reasoning", description: "First-party default inference model. Uses the Cloudflare Workers AI free daily allocation." },
  { id: "glm-4.7-flash", name: "GLM 4.7 Flash", provider: "Cloudflare Workers AI", model: "@cf/zai-org/glm-4.7-flash", tasks: ["general","coding","research","learning","planning"], category: "Coding", description: "Fast general and coding model listed among Workers AI free-plan options." },
  { id: "nemotron-3-120b", name: "NVIDIA Nemotron 3 120B", provider: "Cloudflare Workers AI", model: "@cf/nvidia/nemotron-3-120b-a12b", tasks: ["general","coding","research","planning"], category: "Reasoning", description: "Large open-weight model listed among Workers AI free-plan options." },
  { id: "qwen-3.8-27b", name: "Qwen 3.8 27B", provider: "Cloudflare Workers AI", model: "@cf/qwen/qwen3.8-27b", tasks: ["general","coding","research","learning"], category: "Multimodal", description: "General assistant model with vision and multilingual capabilities; check current account access." }
];
const savedSecretProviders = {
  gemini: { name: "Google Gemini 3.5 Flash-Lite", provider: "Google Gemini API", model: "gemini-3.5-flash-lite", source: "gemini_env", tasks: ["general","coding","research","learning","planning"] },
  openrouter: { name: "OpenRouter Free Models", provider: "OpenRouter", model: "openrouter/free", source: "openrouter_env", tasks: ["general","coding","research","learning","planning"] }
};
const allowedTasks = new Set(["general", "coding", "research", "image_creation", "video_creation", "audio_creation", "document_work", "learning", "planning"]);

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


async function readSelectedModel(env) {
  const settingResponse = await dbRequest(env, "diva_ai_runtime_settings?select=selected_model_id&singleton=eq.true&limit=1");
  if (!settingResponse.ok) {
    // Until the owner applies the new migration, preserve the first-party native default.
    if (settingResponse.status === 404) return null;
    throw new Error("Could not read runtime model settings.");
  }
  const [settings] = await settingResponse.json();
  if (!settings?.selected_model_id) return null;
  const modelResponse = await dbRequest(env, "diva_ai_models?select=id,name,provider,model,base_url,api_key_ciphertext,enabled,tasks,priority,source&id=eq." + encodeURIComponent(settings.selected_model_id) + "&limit=1");
  if (!modelResponse.ok) throw new Error("Could not read the selected model.");
  const [model] = await modelResponse.json();
  return model?.enabled ? model : null;
}

async function handleRuntime(request, env) {
  const url = new URL(request.url);
  const selected = await readSelectedModel(env);
  if (request.method === "GET" && url.pathname === "/api/runtime/model") {
    if (!selected) return json({ model: null });
    const { api_key_ciphertext, base_url, ...safe } = selected;
    return json({ model: safe });
  }
  if (request.method === "POST" && url.pathname === "/api/runtime/chat") {
    if (!selected || selected.source !== "external") return json({ error: "No enabled owner-selected external model is active." }, 409);
    const raw = await request.text();
    if (raw.length > 100000) return json({ error: "The chat request is too large." }, 413);
    let input;
    try { input = JSON.parse(raw); } catch { return json({ error: "Invalid chat request." }, 400); }
    if (!Array.isArray(input?.messages) || !input.messages.length || input.messages.length > 80) return json({ error: "Provide a valid conversation." }, 400);
    const messages = [];
    let total = 0;
    for (const item of input.messages) {
      const role = ["system", "user", "assistant"].includes(item?.role) ? item.role : "user";
      const content = String(item?.content || "");
      total += content.length;
      if (!content.trim() || content.length > 12000 || total > 100000) return json({ error: "A conversation message is invalid or too long." }, 413);
      messages.push({ role, content });
    }
    if (!selected.base_url || !selected.api_key_ciphertext || !env.DIVA_CONFIG_ENCRYPTION_KEY) return json({ error: "The selected external model is missing its endpoint or encrypted credential configuration." }, 503);
    const apiKey = await decryptSecret(selected.api_key_ciphertext, env.DIVA_CONFIG_ENCRYPTION_KEY);
    let base = selected.base_url;
    while (base.endsWith("/")) base = base.slice(0, -1);
    const endpoint = base.endsWith("/chat/completions") ? base : base + "/chat/completions";
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json", "X-Title": "DivaLiskid AI" },
      body: JSON.stringify({ model: selected.model, messages, max_tokens: 4096 }),
      signal: AbortSignal.timeout(40000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) return json({ error: String(data?.error?.message || data?.error || "The selected provider rejected the request.").slice(0, 300) }, 502);
    const content = data?.choices?.[0]?.message?.content;
    const reply = Array.isArray(content) ? content.map(part => typeof part === "string" ? part : String(part?.text || "")).join("\n").trim() : String(content || "").trim();
    if (!reply) return json({ error: "The selected provider returned an empty response." }, 502);
    return json({ reply, engine: "DivaLiskid Core → " + selected.provider + " · Owner selected", model: data.model || selected.model });
  }
  return json({ error: "Not found." }, 404);
}


async function readAiPolicy(env) {
  const response = await dbRequest(env, "diva_ai_policy_settings?select=policy&singleton=eq.true&limit=1");
  if (!response.ok) {
    if (response.status === 404) return null;
    throw new Error("Could not read AI policy settings.");
  }
  const [row] = await response.json();
  return row?.policy || null;
}
function validateAiPolicy(input) {
  const value = input && typeof input === "object" ? input : {};
  const categories = ["matureThemes","profanity","graphicViolence","dangerousActs","selfHarm","hateHarassment","privacy","misinformation","videoCompilation"];
  return {
    customRulesEnabled: value.customRulesEnabled !== false,
    categories: Object.fromEntries(categories.map(key => [key, value.categories?.[key] !== false])),
    refusalMessage: String(value.refusalMessage || "I can’t help with that request, but I can help with a safer alternative.").trim().slice(0, 500),
    updatedAt: new Date().toISOString()
  };
}
async function handleAdminWorkspace(request, env, user) {
  const url = new URL(request.url);
  if (url.pathname === "/api/admin/ai-policy") {
    if (request.method === "GET") return json({ policy: validateAiPolicy(await readAiPolicy(env) || {}) });
    if (request.method !== "PUT") return json({ error: "Method not allowed." }, 405);
    const raw = await request.text();
    if (raw.length > 5000) return json({ error: "Policy settings are too large." }, 413);
    let input;
    try { input = JSON.parse(raw); } catch { return json({ error: "Invalid policy settings." }, 400); }
    const policy = validateAiPolicy(input?.policy);
    const response = await dbRequest(env, "diva_ai_policy_settings?on_conflict=singleton", {
      method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify({ singleton: true, policy, updated_at: new Date().toISOString(), updated_by: user.id })
    });
    if (!response.ok) return json({ error: "Could not save AI policy settings. Apply the AI policy migration first." }, 502);
    await dbRequest(env, "diva_admin_audit_log", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ actor_user_id: user.id, action: "ai_policy.updated", target_type: "ai_policy", details: { customRulesEnabled: policy.customRulesEnabled, categories: policy.categories } }) });
    return json({ policy, saved: true });
  }
  if (url.pathname === "/api/admin/appearance") return handleAppAppearance(request, env, user);
  if (request.method !== "GET") return json({ error: "Method not allowed." }, 405);
  if (url.pathname === "/api/admin/overview") {
    const [users, conversations, messages, models, audit] = await Promise.all([
      fetch(env.VITE_SUPABASE_URL + "/auth/v1/admin/users?page=1&per_page=1", { headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY }, signal: AbortSignal.timeout(12000) }),
      dbRequest(env, "diva_conversations?select=id", { method: "HEAD", headers: { Prefer: "count=exact" } }),
      dbRequest(env, "diva_messages?select=id", { method: "HEAD", headers: { Prefer: "count=exact" } }),
      dbRequest(env, "diva_ai_models?select=id", { method: "HEAD", headers: { Prefer: "count=exact" } }),
      dbRequest(env, "diva_admin_audit_log?select=id", { method: "HEAD", headers: { Prefer: "count=exact" } })
    ]);
    const readCount = response => {
      const range = response.headers.get("content-range") || "";
      const total = range.split("/").pop();
      return total && total !== "*" ? Number(total) : null;
    };
    let userCount = null;
    if (users.ok) { const data = await users.json(); const total = users.headers.get("x-total-count") || users.headers.get("content-range")?.split("/").pop() || data.total; userCount = total && total !== "*" ? Number(total) : null; }
    return json({
      users: userCount,
      conversations: conversations.ok ? readCount(conversations) : null,
      messages: messages.ok ? readCount(messages) : null,
      models: models.ok ? readCount(models) : null,
      auditEvents: audit.ok ? readCount(audit) : null,
      checkedAt: new Date().toISOString()
    });
  }
  if (url.pathname === "/api/admin/users") {
    const page = Math.max(1, Math.min(100, Number.parseInt(url.searchParams.get("page") || "1", 10) || 1));
    const response = await fetch(env.VITE_SUPABASE_URL + "/auth/v1/admin/users?page=" + page + "&per_page=100", {
      headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY },
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) return json({ error: "Could not load the account directory from Supabase Auth." }, 502);
    const payload = await response.json();
    const users = (Array.isArray(payload.users) ? payload.users : []).map(item => ({
      id: item.id, createdAt: item.created_at || null, lastSignInAt: item.last_sign_in_at || null,
      confirmed: Boolean(item.email_confirmed_at || item.phone_confirmed_at),
      disabled: Boolean(item.banned_until && new Date(item.banned_until).getTime() > Date.now()),
      role: item.app_metadata?.role === "admin" ? "Administrator" : "User"
    }));
    return json({ users, page, hasMore: users.length === 100 });
  }
  if (url.pathname === "/api/admin/usage") {
    const [conversations, messages] = await Promise.all([
      dbRequest(env, "diva_conversations?select=id,created_at&order=created_at.desc&limit=100", {}),
      dbRequest(env, "diva_messages?select=id,role,created_at&order=created_at.desc&limit=100", {})
    ]);
    if (!conversations.ok || !messages.ok) return json({ error: "Usage records are unavailable. Confirm the app data migration is applied." }, 502);
    const c = await conversations.json(), m = await messages.json();
    const byDay = {};
    for (const row of [...c, ...m]) {
      const day = String(row.created_at || "").slice(0, 10);
      if (day) byDay[day] = (byDay[day] || 0) + 1;
    }
    return json({ recentConversations: c.length, recentMessages: m.length, dailyActivity: Object.entries(byDay).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,14).map(([date,events])=>({date,events})) });
  }
  if (url.pathname === "/api/admin/audit") {
    const response = await dbRequest(env, "diva_admin_audit_log?select=id,actor_user_id,action,target_type,target_id,details,created_at&order=created_at.desc&limit=100");
    if (!response.ok) return json({ error: "Could not load administrator audit history." }, 502);
    return json({ events: await response.json() });
  }
  if (url.pathname === "/api/admin/configuration") {
    const [selection, models] = await Promise.all([
      readSelectedModel(env),
      dbRequest(env, "diva_ai_models?select=id,name,provider,enabled,source&order=created_at.asc")
    ]);
    if (!models.ok) return json({ error: "Could not read application configuration." }, 502);
    const list = await models.json();
    return json({
      mainEngine: selection ? { id: selection.id, name: selection.name, provider: selection.provider, model: selection.model } : { id: "diva-native", name: "DivaLiskid Model Engine", provider: "Cloudflare Workers AI", model: "@cf/google/gemma-4-26b-a4b-it" },
      optionalModels: list.map(({id,name,provider,enabled,source})=>({id,name,provider,enabled,source})),
      controls: { ownerManagedProviders: true, credentialsStoredEncrypted: true, ordinaryUsersCanConfigureProviders: false }
    });
  }
  if (url.pathname === "/api/admin/integration-status") {
    return json({ mediaJobs: { available: false, reason: "No media-job table or connected media-job service is configured yet." }, devices: { available: false, reason: "No device-enrollment/session table is configured yet." } });
  }
  return json({ error: "Not found." }, 404);
}


async function readAppAppearance(env) {
  const response = await dbRequest(env, "diva_app_appearance?select=appearance&singleton=eq.true&limit=1");
  if (!response.ok) {
    if (response.status === 404) return null;
    throw new Error("Could not read app appearance settings.");
  }
  const [row] = await response.json();
  return row?.appearance || null;
}
function validateAppAppearance(input) {
  const value = input && typeof input === "object" ? input : {};
  const hex = v => /^#[0-9a-f]{6}$/i.test(String(v || ""));
  const oneOf = (v, values, fallback) => values.includes(v) ? v : fallback;
  return {
    theme: oneOf(value.theme, ["light","dark"], "light"),
    accent: "custom",
    accentColor: hex(value.accentColor) ? value.accentColor : "#111111",
    chatBackground: oneOf(value.chatBackground, ["white","grey","warm","dark"], "white"),
    surfaceColor: hex(value.surfaceColor) ? value.surfaceColor : "#ffffff",
    textColor: hex(value.textColor) ? value.textColor : "#202123",
    layout: oneOf(value.layout, ["modern","compact","classic"], "modern"),
    spacing: oneOf(value.spacing, ["compact","comfortable","spacious"], "comfortable"),
    sidebar: oneOf(value.sidebar, ["chatgpt","classic","minimal"], "chatgpt"),
    chatWidth: oneOf(value.chatWidth, ["wide","standard","narrow"], "wide"),
    bubbleStyle: oneOf(value.bubbleStyle, ["chatgpt","rounded","minimal","classic"], "chatgpt")
  };
}
async function handleAppAppearance(request, env, user) {
  if (request.method === "GET") return json({ appearance: await readAppAppearance(env) || validateAppAppearance({}) });
  if (request.method !== "PUT") return json({ error: "Method not allowed." }, 405);
  const raw = await request.text();
  if (raw.length > 10000) return json({ error: "Appearance settings are too large." }, 413);
  let input;
  try { input = JSON.parse(raw); } catch { return json({ error: "Invalid appearance settings." }, 400); }
  const appearance = validateAppAppearance(input?.appearance);
  const response = await dbRequest(env, "diva_app_appearance?on_conflict=singleton", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=representation" },
    body: JSON.stringify({ singleton: true, appearance, updated_at: new Date().toISOString(), updated_by: user.id })
  });
  if (!response.ok) return json({ error: "Could not publish appearance settings. Apply the global app appearance database migration first." }, 502);
  const [saved] = await response.json();
  return json({ appearance: saved?.appearance || appearance, updatedAt: saved?.updated_at || null });
}

async function handleAiModels(request, env, user) {
  const url = new URL(request.url);
  const idMatch = url.pathname.match(/^\/api\/admin\/ai-models\/([0-9a-f-]{36})$/i);
  if (url.pathname === "/api/admin/ai-models/selection" && request.method === "GET") {
    const selected = await readSelectedModel(env);
    return json({ selectedModelId: selected?.id || null, model: selected ? { id: selected.id, name: selected.name, provider: selected.provider, model: selected.model, source: selected.source } : null });
  }
  if (url.pathname === "/api/admin/ai-models/selection" && request.method === "PUT") {
    const raw = await request.text();
    if (raw.length > 2000) return json({ error: "Selection request is too large." }, 413);
    let input;
    try { input = JSON.parse(raw); } catch { return json({ error: "Invalid selection request." }, 400); }
    const modelId = input?.modelId === null || input?.modelId === "diva-native" ? null : String(input?.modelId || "");
    if (modelId && !/^[0-9a-f-]{36}$/i.test(modelId)) return json({ error: "Choose a valid model from the registry." }, 400);
    if (modelId) {
      const check = await dbRequest(env, "diva_ai_models?select=id,name,enabled&id=eq." + encodeURIComponent(modelId) + "&limit=1");
      if (!check.ok) return json({ error: "Could not verify the selected model." }, 502);
      const [item] = await check.json();
      if (!item || !item.enabled) return json({ error: "Only an enabled optional model can be selected." }, 400);
      const taskCheck = await dbRequest(env, "diva_ai_models?select=tasks&id=eq." + encodeURIComponent(modelId) + "&limit=1");
      if (!taskCheck.ok) return json({ error: "Could not verify the selected model's task capabilities." }, 502);
      const [taskModel] = await taskCheck.json();
      const chatTasks = ["general", "coding", "research", "learning", "planning"];
      if (Array.isArray(taskModel?.tasks) && taskModel.tasks.length && !taskModel.tasks.some(task => chatTasks.includes(task))) {
        return json({ error: "This model is configured for media tasks, not text chat. Choose a chat-capable model instead." }, 400);
      }
    }
    const update = await dbRequest(env, "diva_ai_runtime_settings?singleton=eq.true", {
      method: "PATCH", headers: { Prefer: "return=representation" },
      body: JSON.stringify({ selected_model_id: modelId, updated_by: user.id })
    });
    if (!update.ok) return json({ error: "Could not save model selection. Apply the runtime-selection migration in Supabase first." }, 502);
    await writeAudit(env, user.id, "ai_model.selection_changed", modelId, { selected_model_id: modelId });
    return json({ selectedModelId: modelId });
  }
  if (request.method === "GET" && url.pathname.endsWith("/catalog/openrouter-free")) {
    const response = await fetch("https://openrouter.ai/api/v1/models", { signal: AbortSignal.timeout(15000) });
    if (!response.ok) return json({ error: "OpenRouter's free-model catalogue is temporarily unavailable." }, 502);
    const payload = await response.json();
    const models = (Array.isArray(payload?.data) ? payload.data : [])
      .filter(item => typeof item?.id === "string" && item.id.endsWith(":free") && Number(item?.pricing?.prompt) === 0 && Number(item?.pricing?.completion) === 0)
      .map(item => ({ id: item.id, name: item.name || item.id, description: String(item.description || "Free-variant model on OpenRouter. Availability and rate limits are controlled by OpenRouter.").slice(0, 240), contextLength: item.context_length || null }))
      .sort((a,b) => a.name.localeCompare(b.name));
    return json({ models: [{ id: "openrouter/free", name: "OpenRouter Free Models Router", description: "Automatically chooses from currently available free models.", contextLength: null }, ...models] });
  }
  if (request.method === "POST" && url.pathname.endsWith("/connect-provider")) {
    let input;
    try { input = await request.json(); } catch { return json({ error: "Invalid provider connection request." }, 400); }
    const item = savedSecretProviders[input?.providerId];
    if (!item) return json({ error: "That saved provider is not available." }, 404);
    const existing = await dbRequest(env, "diva_ai_models?select=id,name,provider,model,enabled,tasks,priority,source&model=eq." + encodeURIComponent(item.model) + "&source=eq." + encodeURIComponent(item.source) + "&limit=1");
    if (!existing.ok) return json({ error: "Could not check the model library." }, 502);
    const [found] = await existing.json();
    if (found) return json({ model: found, alreadyInstalled: true });
    const response = await dbRequest(env, "diva_ai_models", {
      method: "POST", headers: { Prefer: "return=representation" },
      body: JSON.stringify({ name: item.name, provider: item.provider, model: item.model, base_url: null, api_key_ciphertext: null, source: item.source, enabled: true, tasks: item.tasks, priority: 100 })
    });
    if (!response.ok) return json({ error: "Could not connect this saved provider. Confirm its existing Cloudflare Worker secret is configured." }, 502);
    const [created] = await response.json();
    await writeAudit(env, user.id, "ai_model.provider_connected", created.id, { provider: item.provider, source: item.source });
    return json({ model: created, installed: true }, 201);
  }
  if (request.method === "POST" && url.pathname.endsWith("/connect-all-free")) {
    const connected = [];
    for (const [providerId, item] of Object.entries(savedSecretProviders)) {
      const existing = await dbRequest(env, "diva_ai_models?select=id,name,provider,model,enabled,tasks,priority,source&model=eq." + encodeURIComponent(item.model) + "&source=eq." + encodeURIComponent(item.source) + "&limit=1");
      if (!existing.ok) return json({ error: "Could not check the model library while connecting " + item.provider + ".", connected }, 502);
      const [found] = await existing.json();
      if (found) {
        if (!found.enabled) {
          const enabled = await dbRequest(env, "diva_ai_models?id=eq." + encodeURIComponent(found.id), {
            method: "PATCH", headers: { Prefer: "return=representation" },
            body: JSON.stringify({ enabled: true, tasks: item.tasks })
          });
          if (!enabled.ok) return json({ error: "Could not enable " + item.provider + ".", connected }, 502);
          const [updated] = await enabled.json();
          connected.push({ id: updated.id, name: updated.name, provider: updated.provider, model: updated.model, source: updated.source, alreadyInstalled: true });
        } else {
          connected.push({ id: found.id, name: found.name, provider: found.provider, model: found.model, source: found.source, alreadyInstalled: true });
        }
        continue;
      }
      const response = await dbRequest(env, "diva_ai_models", {
        method: "POST", headers: { Prefer: "return=representation" },
        body: JSON.stringify({ name: item.name, provider: item.provider, model: item.model, base_url: null, api_key_ciphertext: null, source: item.source, enabled: true, tasks: item.tasks, priority: 100 })
      });
      if (!response.ok) return json({ error: "Could not connect " + item.provider + ". Confirm the saved API key is available on the main Cloudflare Worker.", connected }, 502);
      const [created] = await response.json();
      await writeAudit(env, user.id, "ai_model.provider_connected", created.id, { provider: item.provider, source: item.source });
      connected.push({ id: created.id, name: created.name, provider: created.provider, model: created.model, source: created.source, alreadyInstalled: false });
    }
    return json({ connected, selectedModelUnchanged: true, message: "Gemini and OpenRouter free integrations are enabled. The primary DivaLiskid Model Engine selection was not changed." });
  }
  if (request.method === "POST" && url.pathname.endsWith("/install-openrouter-free")) {
    let input;
    try { input = await request.json(); } catch { return json({ error: "Invalid free-model request." }, 400); }
    const modelId = String(input?.modelId || "");
    if (!(modelId === "openrouter/free" || /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+:free$/.test(modelId))) return json({ error: "Choose a current free-variant model from OpenRouter." }, 400);
    const catalogResponse = await fetch("https://openrouter.ai/api/v1/models", { signal: AbortSignal.timeout(15000) });
    if (!catalogResponse.ok) return json({ error: "OpenRouter's free-model catalogue is temporarily unavailable." }, 502);
    const catalogData = await catalogResponse.json();
    const found = modelId === "openrouter/free" ? { id: modelId, name: "OpenRouter Free Models Router" } : (catalogData?.data || []).find(item => item.id === modelId && Number(item?.pricing?.prompt) === 0 && Number(item?.pricing?.completion) === 0);
    if (!found) return json({ error: "That model is no longer listed as a free OpenRouter model." }, 404);
    const existing = await dbRequest(env, "diva_ai_models?select=id,name,provider,model,enabled,tasks,priority,source&model=eq." + encodeURIComponent(modelId) + "&source=eq.openrouter_env&limit=1");
    if (!existing.ok) return json({ error: "Could not check the model library." }, 502);
    const [already] = await existing.json();
    if (already) return json({ model: already, alreadyInstalled: true });
    const response = await dbRequest(env, "diva_ai_models", {
      method: "POST", headers: { Prefer: "return=representation" },
      body: JSON.stringify({ name: found.name || modelId, provider: "OpenRouter", model: modelId, base_url: null, api_key_ciphertext: null, source: "openrouter_env", enabled: true, tasks: ["general","coding","research","learning","planning"], priority: 100 })
    });
    if (!response.ok) return json({ error: "Could not add this OpenRouter model." }, 502);
    const [created] = await response.json();
    await writeAudit(env, user.id, "ai_model.free_model_installed", created.id, { provider: "OpenRouter", model: modelId });
    return json({ model: created, installed: true }, 201);
  }
  if (request.method === "GET" && url.pathname.endsWith("/catalog")) {
    const response = await dbRequest(env, "diva_ai_models?select=model&source=eq.cloudflare_workers_ai");
    if (!response.ok) return json({ error: "Could not check installed models." }, 502);
    const installed = new Set((await response.json()).map(item => item.model));
    return json({ models: builtInCatalog.map(item => ({ ...item, installed: installed.has(item.model) || item.id === "gemma-4-26b" })) });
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
    const currentSelection = await dbRequest(env, "diva_ai_runtime_settings?select=selected_model_id&singleton=eq.true&limit=1");
    if (currentSelection.ok) {
      const [setting] = await currentSelection.json();
      if (setting?.selected_model_id === idMatch[1]) {
        const preview = await request.clone().json().catch(() => ({}));
        if (preview.enabled === false) return json({ error: "This model is currently selected for chat. Switch back to DivaLiskid Model Engine before disabling it." }, 409);
        const chatTasks = ["general", "coding", "research", "learning", "planning"];
        if (Array.isArray(preview.tasks) && preview.tasks.length && !preview.tasks.some(task => chatTasks.includes(task))) {
          return json({ error: "This model is currently selected for chat. Keep at least one text-chat task enabled or switch to DivaLiskid Model Engine first." }, 409);
        }
      }
    }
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
    const currentSelection = await dbRequest(env, "diva_ai_runtime_settings?select=selected_model_id&singleton=eq.true&limit=1");
    if (currentSelection.ok) {
      const [setting] = await currentSelection.json();
      if (setting?.selected_model_id === idMatch[1]) return json({ error: "This model is currently selected for chat. Switch back to DivaLiskid Model Engine before removing it." }, 409);
    }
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
    // Runtime routes are deployed on the separate admin Worker and serve the main app.
    if (url.pathname === "/api/runtime/appearance" && request.method === "OPTIONS") return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Access-Control-Max-Age":"86400"}});
    if (url.pathname === "/api/runtime/ai-policy" && request.method === "GET") { try { const policy = validateAiPolicy(await readAiPolicy(env) || {}); return new Response(JSON.stringify({policy}),{headers:{"Content-Type":"application/json","Cache-Control":"no-store","Access-Control-Allow-Origin":"*"}}); } catch { return new Response(JSON.stringify({error:"AI policy settings are temporarily unavailable."}),{status:500,headers:{"Content-Type":"application/json","Access-Control-Allow-Origin":"*"}}); } }
    if (url.pathname === "/api/runtime/appearance" && request.method === "GET") {
      try { const appearance = await readAppAppearance(env) || validateAppAppearance({}); return new Response(JSON.stringify({appearance}),{headers:{"Content-Type":"application/json","Cache-Control":"no-store","Access-Control-Allow-Origin":"*"}}); }
      catch { return new Response(JSON.stringify({error:"App appearance is temporarily unavailable."}),{status:500,headers:{"Content-Type":"application/json","Access-Control-Allow-Origin":"*"}}); }
    }
    if (url.pathname.startsWith("/api/runtime/")) {
      const auth = await requireSignedInUser(request, env);
      if (auth.error) return auth.error;
      try { return await handleRuntime(request, env); }
      catch { return json({ error: "The selected runtime model could not be loaded or executed." }, 500); }
    }
    if (url.pathname.startsWith("/api/")) {
      if (!url.pathname.startsWith("/api/admin/")) return json({ error: "Not found." }, 404);
      const auth = await requireAdmin(request, env);
      if (auth.error) return auth.error;
      try { if (url.pathname.startsWith("/api/admin/ai-models")) return await handleAiModels(request, env, auth.user); return await handleAdminWorkspace(request, env, auth.user); }
      catch { return json({ error: "The admin model service encountered an error. Please retry." }, 500); }
    }
    return env.ASSETS.fetch(request);
  }
};
