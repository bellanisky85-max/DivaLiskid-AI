import React, { useState } from "react";
import { supabase } from "./supabase.js";

const API_PATH = "/api/self-improvement/inspect";
const PROPOSAL_PATH = "/api/self-improvement/proposal";

export default function SelfImprovementWorkspace() {
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState("");
  const [files, setFiles] = useState([]);
  const [commit, setCommit] = useState("");
  const [engine, setEngine] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [task, setTask] = useState("");
  const [proposalLoading, setProposalLoading] = useState(false);
  const [proposal, setProposal] = useState(null);

  async function accessToken() {
    const { data, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !data || !data.session || !data.session.access_token) throw new Error("Please sign in again before using self-improvement.");
    return data.session.access_token;
  }

  async function inspectRepository() {
    if (loading || proposalLoading) return;
    setLoading(true); setError(""); setStatus("Connecting to the repository…"); setReport("");
    try {
      const token = await accessToken();
      const response = await fetch(API_PATH, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ action: "inspect" }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Repository inspection could not be completed.");
      setReport(result.report || "Inspection completed without a report.");
      setFiles(Array.isArray(result.files) ? result.files : []);
      setCommit(result.commit || "");
      setEngine(result.engine || "DivaLiskid Core");
      setStatus("Inspection completed. No repository files were changed.");
    } catch (err) { setError(err.message || "Unable to inspect the repository."); setStatus(""); }
    finally { setLoading(false); }
  }

  async function generateProposal() {
    if (proposalLoading || loading) return;
    setProposalLoading(true); setError(""); setStatus("Reading current source and preparing a reviewable diff…"); setProposal(null);
    try {
      const token = await accessToken();
      const response = await fetch(PROPOSAL_PATH, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ action: "propose", task }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "A code proposal could not be generated.");
      setProposal(result);
      setStatus(result.patch ? "Proposal generated. Review the diff; no repository files were changed." : "No safe code diff was produced. Read the explanation before trying a narrower request.");
    } catch (err) { setError(err.message || "Unable to generate a code proposal."); setStatus(""); }
    finally { setProposalLoading(false); }
  }

  return <div className="self-improve">
    <div className="self-improve-intro">
      <div className="self-improve-kicker">DIVA SELF-IMPROVEMENT ENGINE</div>
      <h2>Let Diva inspect and improve its own codebase</h2>
      <p>Inspect the actual GitHub repository, then ask Diva to prepare a focused code-change proposal from the current source.</p>
      <div className="self-improve-boundary"><strong>Approval boundary:</strong> this stage is proposal-only. It cannot write to GitHub, create commits, merge changes or deploy. Proposed lines must be reviewed and tested before a later approval step.</div>
      <button className="self-improve-run" onClick={inspectRepository} disabled={loading || proposalLoading}>{loading ? "Inspecting repository…" : "Inspect DivaLiskid AI repository"}</button>
      {status && <p className="self-improve-status" role="status">{status}</p>}
      {error && <div className="self-improve-error" role="alert">{error}</div>}
    </div>
    <section className="self-improve-report">
      <div className="self-improve-report-head"><div><span>CODE IMPROVEMENT PROPOSAL</span><h3>What should Diva improve?</h3></div><span className="self-improve-readonly">No live edits</span></div>
      <label className="self-improve-task-label" htmlFor="diva-improve-task">Describe the feature or fix</label>
      <textarea id="diva-improve-task" className="self-improve-task" value={task} onChange={event => setTask(event.target.value)} maxLength={2000} placeholder="Example: Improve the self-improvement workspace so I can review proposed changes clearly on my phone." />
      <button className="self-improve-run" onClick={generateProposal} disabled={proposalLoading || loading || task.trim().length < 12}>{proposalLoading ? "Preparing proposal…" : "Generate code proposal"}</button>
      {proposal && <div className="self-improve-proposal">
        <div className="self-improve-report-head"><div><span>REVIEW BEFORE APPROVAL</span><h3>Proposed change</h3></div><span className="self-improve-readonly">{proposal.risk} risk</span></div>
        <p className="self-improve-report-body">{proposal.summary}</p>
        <div className="self-improve-meta"><span>{proposal.engine}</span><span>Base: {(proposal.baseCommit || "").slice(0, 12)}</span><span>{proposal.files ? proposal.files.length : 0} file(s)</span></div>
        {proposal.files && proposal.files.length > 0 && <p className="self-improve-report-body"><strong>Files:</strong> {proposal.files.join(", ")}</p>}
        {proposal.tests && proposal.tests.length > 0 && <div className="self-improve-files"><strong>Suggested tests (not yet run)</strong><ul>{proposal.tests.map((item, index) => <li key={index}>{item}</li>)}</ul></div>}
        {proposal.patch ? <><strong className="self-improve-diff-title">Proposed diff</strong><pre className="self-improve-diff">{proposal.patch}</pre></> : <p className="self-improve-status">No code changes were proposed. Refine the request or inspect the explanation above.</p>}
        <div className="self-improve-boundary"><strong>Not applied:</strong> this AI-generated diff is unverified. It has not been run through tests and has not changed GitHub or the live app.</div>
      </div>}
    </section>
    {report && <section className="self-improve-report">
      <div className="self-improve-report-head"><div><span>INSPECTION REPORT</span><h3>Prioritized upgrade findings</h3></div><span className="self-improve-readonly">Read only</span></div>
      <div className="self-improve-meta"><span>{engine}</span>{commit && <span>Base commit: {commit.slice(0, 12)}</span>}</div>
      <div className="self-improve-report-body">{report}</div>
      <div className="self-improve-files"><strong>Files actually inspected</strong><ul>{files.map(file => <li key={file.path}><code>{file.path}</code><span>{file.bytes} bytes</span></li>)}</ul></div>
    </section>}
    <div className="self-improve-next"><strong>Next stage: isolated branch, automated checks and approval</strong><p>The next upgrade will validate a proposal, apply it only to a disposable development branch, run project tests and build, preserve the base revision for rollback, and present a draft pull request for your separate approval. Live deployment remains a separate approval.</p></div>
  </div>;
}
