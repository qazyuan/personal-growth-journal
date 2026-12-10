"use client";

import { useState } from "react";
import type { EntryDto } from "@journal/contracts";
import { request } from "../lib/api";
import type { ExpressionFeedback, ExpressionPractice } from "../lib/expression-practice";

export function ExpressionPracticePanel({ entry }: { entry: EntryDto }) {
  const [open, setOpen] = useState(false);
  const [firstDraft, setFirstDraft] = useState("");
  const [revision, setRevision] = useState("");
  const [feedback, setFeedback] = useState<ExpressionFeedback | null>(null);
  const [practices, setPractices] = useState<ExpressionPractice[]>([]);
  const [busy, setBusy] = useState<"feedback" | "save" | null>(null);
  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [saved, setSaved] = useState(false);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const endpoint = `/api/entries/${encodeURIComponent(entry.id)}`;

  async function loadHistory() {
    setHistoryError("");
    try {
      const result = await request<{ practices: ExpressionPractice[] }>(endpoint);
      setPractices(result.practices);
    } catch (error) {
      setHistoryError(error instanceof Error ? error.message : "读取练习失败");
    }
  }

  async function submit(action: "feedback" | "save") {
    if (busy || !firstDraft.trim()) return;
    setBusy(action);
    setError("");
    setSaved(false);
    const id = attemptId ?? crypto.randomUUID();
    if (action === "save") setAttemptId(id);
    try {
      const result = await request<{ feedback?: ExpressionFeedback }>(endpoint, {
        method: "POST",
        body: JSON.stringify({ action, id, firstDraft, revision, feedback }),
      });
      if (action === "feedback") {
        setFeedback(result.feedback ?? null);
      } else {
        setFirstDraft("");
        setRevision("");
        setFeedback(null);
        setAttemptId(null);
        setSaved(true);
        await loadHistory();
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "操作失败，请重试");
    } finally {
      setBusy(null);
    }
  }

  return <div className="expression-practice">
    <button className="text-button" type="button" aria-expanded={open} onClick={() => {
      setOpen(!open);
      if (!open) void loadHistory();
    }}>{open ? "收起练习" : "练表达"}</button>
    {open ? <section className="expression-panel" aria-label="一句话说清楚">
      <h3>一句话说清楚</h3>
      <details><summary>查看原文</summary><p className="history-entry-content">{entry.content}</p></details>
      <label>如果对方只能记住一句话，你最想让对方听懂什么？
        <textarea rows={3} maxLength={500} value={firstDraft} disabled={Boolean(busy)} readOnly={Boolean(feedback)}
          onChange={(event) => { setFirstDraft(event.target.value); setAttemptId(null); setSaved(false); }} />
      </label>
      {feedback ? <div className="expression-feedback"><p>{feedback.observation}</p><p>{feedback.question}</p></div> : null}
      <label>改写（选填）
        <textarea rows={2} maxLength={500} value={revision} disabled={Boolean(busy)} onChange={(event) => {
          setRevision(event.target.value);
          setAttemptId(null);
        }} />
      </label>
      <small>可以小声读一遍，看看哪里说起来拗口。</small>
      {!feedback ? <small>点击「看反馈」会把原文和初稿发送给 AI。</small> : null}
      <div className="tag-list">
        {!feedback ? <button className="text-button" type="button" disabled={Boolean(busy) || !firstDraft.trim()} onClick={() => void submit("feedback")}>
          {busy === "feedback" ? "正在生成反馈…" : "看反馈"}
        </button> : null}
        <button className="text-button" type="button" disabled={Boolean(busy) || !firstDraft.trim()} onClick={() => void submit("save")}>
          {busy === "save" ? "保存中…" : "保存练习"}
        </button>
      </div>
      {error ? <p role="alert">{error}</p> : null}
      {saved ? <p role="status">练习已保存</p> : null}
      {historyError ? <p role="status">{historyError}</p> : null}
      {practices.length ? <details>
        <summary>回看练习</summary>
        {practices.map((practice) => <details key={practice.id}>
          <summary>{new Date(practice.created_at).toLocaleString("zh-CN")} · {practice.first_draft.slice(0, 24)}</summary>
          <p>初稿：{practice.first_draft}</p>
          {practice.feedback ? <><p>{practice.feedback.observation}</p><p>{practice.feedback.question}</p></> : null}
          {practice.revision ? <p>改写：{practice.revision}</p> : null}
        </details>)}
      </details> : null}
    </section> : null}
  </div>;
}
