import { supabase } from "./supabase.js";

export async function listConversations(userId) {
  if (!supabase || !userId) return [];
  const { data, error } = await supabase
    .from("diva_conversations")
    .select("id,title,updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(40);
  if (error) throw error;
  return data || [];
}

export async function loadConversation(conversationId, userId) {
  if (!supabase || !conversationId || !userId) return [];
  const { data, error } = await supabase
    .from("diva_messages")
    .select("id,role,content,created_at")
    .eq("conversation_id", conversationId)
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(500);
  if (error) throw error;
  return (data || []).map(({ role, content }) => ({ role, content }));
}

export async function createConversation(userId, firstMessage) {
  if (!supabase || !userId) return null;
  const title = String(firstMessage || "New chat").replace(/\s+/g, " ").trim().slice(0, 76) || "New chat";
  const { data, error } = await supabase
    .from("diva_conversations")
    .insert({ user_id: userId, title })
    .select("id,title,updated_at")
    .single();
  if (error) throw error;
  return data;
}

export async function appendConversationMessage(conversationId, userId, role, content) {
  if (!supabase || !conversationId || !userId || !content) return;
  const { error } = await supabase.from("diva_messages").insert({
    conversation_id: conversationId,
    user_id: userId,
    role: role === "assistant" ? "assistant" : "user",
    content: String(content).slice(0, 120000)
  });
  if (error) throw error;
  const { error: updateError } = await supabase
    .from("diva_conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId)
    .eq("user_id", userId);
  if (updateError) throw updateError;
}
