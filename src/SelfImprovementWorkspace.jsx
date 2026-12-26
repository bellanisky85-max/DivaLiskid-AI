import React, { useState } from "react";
import { supabase } from "./supabase.js";

const API_PATH = "/api/self-improvement/inspect";

export default function SelfImprovementWorkspace() {
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState("");
  const [files, setFiles] = useState([]);
  const [commit, setCommit] = useState("");
  const [engine, setEngine] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  async function inspectRepository() {
    if (loading) return;
    setLoading(true);
    setError("");
    setStatus("Checking your signed-in account and connecting to the repository…");
    setReport("");
    try {
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !data?.session?.access_token) {
        throw new Error("Please sign in again before inspecting the repository.");
      }
      const response = await fetch(API_PATH, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + data.session.access_token
        },
        body: JSON.stringify({ action: "inspect" })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Repository inspection could not be completed.");
      setReport(result.report || "The inspection completed without a report.");
      setFiles(Array.isArray(result.files) ? result.files : []);
      setCommit(result.commit || "");
      setEngine(result.engine || "DivaLiskid Core");
      setStatus("Inspection completed. No repository files were changed.");
    } catch (err) {
      setError(err.message || "Unable to inspect the repository.");
      setStatus("");
    } finally {
      setLoading(false);
    }
  }

  return <div className="self-improve">
    <div className="self-improve-intro">
      <div className="self-improve-kicker">DIVA SELF-IMPROVEMENT ENGINE</div>
      <h2>Let Diva inspect its own codebase</h2>
      <p>This connects the workspace to the actual DivaLiskid AI GitHub repository. It reads selected source and configuration files, then asks the available free AI engine to prepare a prioritized engineering review.</p>
      <div className="self-improve-boundary"><strong>Read-only inspection:</strong> this action cannot edit files, create commits, merge changes or deploy. Proposed changes must be reviewed and explicitly approved in a later step.</div>
      <button className="self-improve-run" onClick={inspectRepository} disabled={loading}>
        {loading ? "Inspecting repository…" : "Inspect DivaLiskid AI repository"}
      </button>
      {status && <p className="self-improve-status" role="status">{status}</p>}
      {error && <div className="self-improve-error" role="alert">{error}</div>}
    </div>
    {report && <section className="self-improve-report">
      <div className="self-improve-report-head"><div><span>INSPECTION REPORT</span><h3>Prioritized upgrade findings</h3></div><span className="self-improve-readonly">Read only</span></div>
      <div className="self-improve-meta"><span>{engine}</span>{commit && <span>Base commit: {commit.slice(0, 12)}</span>}</div>
      <div className="self-improve-report-body">{report}</div>
      <div className="self-improve-files"><strong>Files actually inspected</strong><ul>{files.map(file => <li key={file.path}><code>{file.path}</code><span>{file.bytes} bytes</span></li>)}</ul></div>
    </section>}
    <div className="self-improve-next">
      <strong>Next stage: reviewed code proposals</strong>
      <p>After repository inspection is working, the next upgrade is a patch-review flow: generate a proposed diff, run checks on an isolated branch, show every changed line, and let you approve a draft pull request. Production deployment stays separate and requires your approval.</p>
    </div>
  </div>;
}
