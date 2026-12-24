import React, { useEffect, useState } from "react";
import { supabase } from "./supabase.js";

const BUCKET = "user-attachments";
const MAX_FILE_SIZE = 20 * 1024 * 1024;
const ACCEPTED_TYPES = new Set([
  "application/pdf",
  "text/plain",
  "text/csv",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation"
]);

function formatSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

export default function Attachments({ user }) {
  const [files, setFiles] = useState([]);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function loadFiles() {
    if (!supabase || !user?.id) return;
    setLoading(true);
    setError("");
    const { data, error: listError } = await supabase.storage
      .from(BUCKET)
      .list(user.id, { limit: 100, sortBy: { column: "created_at", order: "desc" } });
    if (listError) {
      setError(listError.message + " Check that the private storage bucket and policies have been created.");
    } else {
      setFiles((data || []).filter((item) => item.name && item.id));
    }
    setLoading(false);
  }

  useEffect(() => {
    loadFiles();
  }, [user?.id]);

  async function uploadFiles(event) {
    const chosen = Array.from(event.target.files || []);
    event.target.value = "";
    if (!chosen.length || !user?.id || !supabase) return;

    setBusy(true);
    setError("");
    setNotice("");
    let uploaded = 0;

    for (const file of chosen) {
      if (file.size > MAX_FILE_SIZE) {
        setError(file.name + " is larger than the 20 MB per-file limit.");
        continue;
      }
      if (!ACCEPTED_TYPES.has(file.type)) {
        setError(file.name + " has an unsupported file type. Use PDF, images, text, CSV, Word, Excel or PowerPoint.");
        continue;
      }

      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
      const objectPath = user.id + "/" + crypto.randomUUID() + "-" + safeName;
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(objectPath, file, { contentType: file.type, upsert: false });

      if (uploadError) {
        setError(uploadError.message);
      } else {
        uploaded += 1;
      }
    }

    if (uploaded) setNotice(uploaded + " file(s) uploaded to your private library.");
    setSelected([]);
    await loadFiles();
    setBusy(false);
  }

  async function downloadFile(file) {
    setError("");
    const { data, error: downloadError } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(user.id + "/" + file.name, 60);
    if (downloadError) {
      setError(downloadError.message);
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function deleteFile(file) {
    if (!window.confirm("Delete " + file.name + " from your private attachments?")) return;
    setError("");
    const { error: deleteError } = await supabase.storage
      .from(BUCKET)
      .remove([user.id + "/" + file.name]);
    if (deleteError) setError(deleteError.message);
    else setNotice("File deleted.");
    await loadFiles();
  }

  return (
    <section className="chat attachment-library">
      <h2>My Attachments</h2>
      <p className="empty">Your private file library, stored separately from ChatGPT attachments.</p>
      <div className="attachment-upload">
        <label htmlFor="attachment-picker">Choose files</label>
        <input
          id="attachment-picker"
          type="file"
          multiple
          accept=".pdf,.txt,.csv,.jpg,.jpeg,.png,.webp,.gif,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
          disabled={busy}
          onChange={uploadFiles}
        />
        <small>PDF, images, text, CSV, Word, Excel and PowerPoint · up to 20 MB each.</small>
      </div>
      {busy && <p className="empty">Uploading your files securely...</p>}
      {notice && <p className="attachment-notice" role="status">{notice}</p>}
      {error && <p className="attachment-error" role="alert">{error}</p>}
      <div className="attachment-list">
        <div className="attachment-list-heading">
          <strong>Your files</strong>
          <button type="button" onClick={loadFiles} disabled={loading}>Refresh</button>
        </div>
        {loading ? <p className="empty">Loading files...</p> : files.length === 0 ? (
          <p className="empty">No files uploaded yet.</p>
        ) : files.map((file) => (
          <div className="attachment-row" key={file.id}>
            <div className="attachment-info">
              <strong>{file.name}</strong>
              <small>{formatSize(file.metadata?.size || 0)}</small>
            </div>
            <button type="button" onClick={() => downloadFile(file)}>Open</button>
            <button type="button" onClick={() => deleteFile(file)}>Delete</button>
          </div>
        ))}
      </div>
      <p className="attachment-footnote">Only your signed-in account can access these files. This first version stores and retrieves files; AI reading and attaching them directly to a chat will be the next integration step. Storage is subject to your Supabase plan quota.</p>
    </section>
  );
}
