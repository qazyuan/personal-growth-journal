"use client";

import { useRef, useState } from "react";
import { createTag, fetchTagCatalog } from "../lib/api";
import { parseTagInput } from "../lib/tags";

const DEFAULT_TAGS = ["生活", "工作", "学习", "读书", "情绪", "关系", "健康", "灵感"];

export function TagPicker({ value, onChange, disabled = false }: {
  value: string; onChange: (value: string) => void; disabled?: boolean;
}) {
  const [options, setOptions] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dialogError, setDialogError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  let selected: string[] = [];
  try { selected = parseTagInput(value); } catch { /* Preserve draft for correction. */ }
  const all = [...new Set([...DEFAULT_TAGS, ...options, ...selected])];
  async function load() {
    setLoading(true); setError("");
    try { setOptions((await fetchTagCatalog()).tags); }
    catch (error) { setError(error instanceof Error ? error.message : "读取失败"); }
    finally { setLoading(false); }
  }
  function toggle(tag: string) {
    if (selected.includes(tag)) onChange(selected.filter((item) => item !== tag).join("，"));
    else if (selected.length < 10) onChange([...selected, tag].join("，"));
  }
  async function add() {
    setSaving(true); setDialogError("");
    try {
      const result = await createTag(name);
      setOptions((current) => [...new Set([...current, result.name])]);
      if (!selected.includes(result.name) && selected.length < 10) onChange([...selected, result.name].join("，"));
      setQuery("");
      dialog.current?.close();
    } catch (error) { setDialogError(error instanceof Error ? error.message : "保存失败"); }
    finally { setSaving(false); }
  }
  return <div className="tag-picker">
    <details onToggle={(event) => { if (event.currentTarget.open) void load(); }}>
      <summary>标签{selected.length ? ` · 已选 ${selected.length} 个` : "（选填）"}</summary>
      <div className="tag-picker-menu">
        <label>查找标签<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索或新增标签" disabled={disabled} /></label>
        {loading ? <p role="status">正在读取标签……</p> : null}
        {error ? <p role="alert">{error}<button type="button" onClick={() => void load()}>重试</button></p> : null}
        <div className="tag-picker-options">
          {all.filter((tag) => tag.includes(query.trim())).map((tag) => <label key={tag}>
            <input type="checkbox" checked={selected.includes(tag)} disabled={disabled || (!selected.includes(tag) && selected.length >= 10)} onChange={() => toggle(tag)} />{tag}
          </label>)}
        </div>
        {!all.some((tag) => tag.includes(query.trim())) ? <p>没有匹配的标签，可以新增。</p> : null}
        <button type="button" disabled={disabled || selected.length >= 10} onClick={() => {
          setName(query.trim()); setDialogError(""); dialog.current?.showModal();
        }}>新增标签</button>
        <small>可多选，最多 10 个</small>
      </div>
    </details>
    <div className="tag-list">{selected.map((tag) => <button className="tag-chip" type="button" key={tag} disabled={disabled} aria-label={`移除标签：${tag}`} onClick={() => toggle(tag)}>{tag} ×</button>)}</div>
    <dialog className="tag-create-dialog" ref={dialog} onCancel={(event) => { if (saving) event.preventDefault(); }}>
      <form onSubmit={(event) => { event.preventDefault(); void add(); }}>
        <h3>新增标签</h3>
        <label>标签名称<input value={name} maxLength={30} required autoFocus disabled={saving} onChange={(event) => setName(event.target.value)} /></label>
        <p>最多 30 字。保存后可在其他日记中选择。</p>
        {dialogError ? <p role="alert">{dialogError}</p> : null}
        <div className="tag-list">
          <button type="button" disabled={saving} onClick={() => dialog.current?.close()}>取消</button>
          <button type="submit" disabled={saving || !name.trim()}>{saving ? "保存中" : "保存"}</button>
        </div>
      </form>
    </dialog>
  </div>;
}
