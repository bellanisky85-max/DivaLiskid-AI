import React, { useEffect, useState } from "react";
import { supabase } from "./supabase.js";

const REPOSITORIES_PATH = "/api/github/repositories";
const API_PATH = "/api/self-improvement/inspect";
const PROPOSAL_PATH = "/api/self-improvement/proposal";
const APPLY_PATH = "/api/self-improvement/apply";
const CHECKS_PATH = "/api/self-improvement/checks";

export default function SelfImprovementWorkspace() {
  const [loading, setLoading] = useState(false);
  const [repositories, setRepositories] = useState([]);
  const [selectedRepository, setSelectedRepository] = useState("");
  const [repositoryLoading, setRepositoryLoading] = useState(false);
  const [report, setReport] = useState("");
  const [files, setFiles] = useState([]);
  const [commit, setCommit] = useState("");
  const [engine, setEngine] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [task, setTask] = useState("");
  const [proposalLoading, setProposalLoading] = useState(false);
  const [applyLoading, setApplyLoading] = useState(false);
  const [applyResult, setApplyResult] = useState(null);
  const [proposal, setProposal] = useState(null);
  const [checks, setChecks] = useState(null);
  const [checksLoading, setChecksLoading] = useState(false);

  async function accessToken() {
    const { data, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !data || !data.session || !data.session.access_token) throw new Error("Please sign in again before using self-improvement.");
    return data.session.access_token;
  }


  async function loadRepositories() {
    if (repositoryLoading) return;
    setRepositoryLoading(true); setError("");
    try {
      const token = await accessToken();
      const response = await fetch(REPOSITORIES_PATH, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: "{}" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "GitHub repositories could not be loaded.");
      const items = Array.isArray(result.repositories) ? result.repositories : [];
      setRepositories(items);
      setSelectedRepository(current => current || result.defaultRepository || items[0]?.full_name || "");
      setStatus(items.length + " accessible GitHub repositories found.");
    } catch (err) { setError(err.message || "Unable to load GitHub repositories."); }
    finally { setRepositoryLoading(false); }
  }

  useEffect(() => { loadRepositories(); }, []);

  async function inspectRepository() {
    if (loading || proposalLoading) return;
    setLoading(true); setError(""); setStatus("Connecting to the repository…"); setReport("");
    try {
      const token = await accessToken();
      const response = await fetch(API_PATH, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ action: "inspect", repository: selectedRepository }) });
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
      const response = await fetch(PROPOSAL_PATH, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ action: "propose", task, repository: selectedRepository }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "A code proposal could not be generated.");
      setProposal(result);
      setStatus(result.patch ? "Proposal generated. Review the diff; no repository files were changed." : "No safe code diff was produced. Read the explanation before trying a narrower request.");
    } catch (err) { setError(err.message || "Unable to generate a code proposal."); setStatus(""); }
    finally { setProposalLoading(false); }
  }


  async function applyReviewedProposal() {
    if (!proposal || !proposal.patch || applyLoading) return;
    const accepted = window.confirm("Apply this proposal to a separate GitHub branch and open a draft pull request? The live app will not change or deploy.");
    if (!accepted) return;
    setApplyLoading(true); setError(""); setApplyResult(null); setStatus("Applying the reviewed diff to an isolated branch…");
    try {
      const token = await accessToken();
      const response = await fetch(APPLY_PATH, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ action: "apply-reviewed-proposal", patch: proposal.patch, baseCommit: proposal.baseCommit, summary: proposal.summary, repository: proposal.repository || selectedRepository, baseBranch: proposal.baseBranch || proposal.branch })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The proposal could not be applied.");
      setApplyResult(result);
      setStatus("Draft pull request created. Production has not been changed or deployed.");
    } catch (err) {
      setError(err.message || "Unable to apply the proposal.");
      setStatus("");
    } finally { setApplyLoading(false); }
  }

  async function refreshAutomatedChecks() {
    if (!applyResult?.branch || checksLoading) return;
    setChecksLoading(true); setError("");
    try {
      const token = await accessToken();
      const response = await fetch(CHECKS_PATH, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ action: "status", repository: selectedRepository, branch: applyResult.branch })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Automated check results could not be loaded.");
      setChecks(result);
    } catch (err) { setError(err.message || "Unable to retrieve automated check results."); }
    finally { setChecksLoading(false); }
  }


  return <div className="self-improve">
    <div className="self-improve-intro">
      <div className="self-improve-kicker">DIVA SELF-IMPROVEMENT ENGINE</div>
      <h2>Let Diva inspect and improve its own codebase</h2>
      <p>Inspect the actual GitHub repository, then ask Diva to prepare a focused code-change proposal from the current source.</p>
      <div className="self-improve-repository-picker">
        <label htmlFor="diva-github-repository">GitHub repository</label>
        <div className="self-improve-repository-controls">
          <select id="diva-github-repository" value={selectedRepository} onChange={event => setSelectedRepository(event.target.value)} disabled={repositoryLoading || repositories.length === 0}>
            {repositories.length === 0 && <option value="">No repositories loaded</option>}
            {repositories.map(repo => <option key={repo.full_name} value={repo.full_name}>{repo.full_name}{repo.private ? " · private" : ""}{repo.permissions?.push ? " · write" : " · read-only"}</option>)}
          </select>
          <button type="button" onClick={loadRepositories} disabled={repositoryLoading}>{repositoryLoading ? "Loading…" : "Refresh"}</button>
        </div>
        <small>{repositories.length} repositories available to this GitHub token. Write actions require repository write permission.</small>
      </div>
      <div className="self-improve-boundary"><strong>Approval boundary:</strong> proposals do not change GitHub until you approve them. After approval, Diva creates an isolated branch and draft pull request. GitHub Actions then runs the automated test suite and production build on that branch; it does not deploy. Merging and production deployment remain separate approvals.</div>
      <button className="self-improve-run" onClick={inspectRepository} disabled={loading || proposalLoading || !selectedRepository}>{loading ? "Inspecting repository…" : "Inspect selected repository"}</button>
      {status && <p className="self-improve-status" role="status">{status}</p>}
      {error && <div className="self-improve-error" role="alert">{error}</div>}
    </div>
    <section className="self-improve-report">
      <div className="self-improve-report-head"><div><span>CODE IMPROVEMENT PROPOSAL</span><h3>What should Diva improve?</h3></div><span className="self-improve-readonly">No live edits</span></div>
      <label className="self-improve-task-label" htmlFor="diva-improve-task">Describe the feature or fix</label>
      <textarea id="diva-improve-task" className="self-improve-task" value={task} onChange={event => setTask(event.target.value)} maxLength={2000} placeholder="Example: Improve the self-improvement workspace so I can review proposed changes clearly on my phone." />
      <button className="self-improve-run" onClick={generateProposal} disabled={proposalLoading || loading || task.trim().length < 12 || !selectedRepository}>{proposalLoading ? "Preparing proposal…" : "Generate code proposal"}</button>

      {proposal && proposal.patch && <button className="self-improve-run" onClick={applyReviewedProposal} disabled={applyLoading || proposalLoading || loading}>{applyLoading ? "Creating isolated branch…" : "Apply reviewed proposal & open draft PR"}</button>}
      {applyResult && <div className="self-improve-boundary" role="status"><strong>Draft PR #{applyResult.pullRequest.number} created.</strong> Branch: <code>{applyResult.branch}</code>. GitHub Actions runs the tests and build in an isolated runner; this Worker only retrieves the real results. Production remains unchanged. <a href={applyResult.pullRequest.url} target="_blank" rel="noreferrer">Review draft pull request</a> · <a href={applyResult.pullRequest.url + "/checks"} target="_blank" rel="noreferrer">View checks on GitHub</a></div>}
      {applyResult && <button className="self-improve-run" type="button" onClick={refreshAutomatedChecks} disabled={checksLoading}>{checksLoading ? "Checking results…" : "Refresh automated test results"}</button>}
      {checks && <div className="self-improve-boundary" role="status"><strong>Automated verification: {checks.overall.toUpperCase()}</strong><p>{checks.message}</p><ul>{checks.checks.map((check, index) => <li key={check.name + index}>{check.name}: {check.status}{check.conclusion ? " · " + check.conclusion : ""}{check.url ? <> · <a href={check.url} target="_blank" rel="noreferrer">Open logs</a></> : null}</li>)}</ul><small>Read from GitHub check runs. DivaLiskid did not merge or deploy this branch.</small></div>}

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
    <div className="self-improve-next"><strong>Verification stage: isolated branch and automated checks</strong><p>When you approve a proposal, Diva applies it to a separate branch and opens a draft pull request. GitHub Actions runs <code>npm test</code> and <code>npm run build</code> against that proposed branch. These checks report actual results in the pull request; they do not merge changes or deploy the live app. Review the diff and successful checks before deciding whether to merge.</p></div>
  </div>;
}
