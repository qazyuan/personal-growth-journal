"use client";

import { useRef, useState } from "react";
import { createTag, fetchTagCatalog } from "../lib/api";
import { parseTagInput } from "../lib/tags";

const DEFAULT_TAGS = ["生活", "学习", "情感", "灵感"];

export function TagPicker({ value, onChange, disabled = false }: {
  value: string; onChange: (value: string) => void; disabled?: boolean;
}) {
  const [options, setOptions] = useState<string[]>([]);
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
      dialog.current?.close();
    } catch (error) { setDialogError(error instanceof Error ? error.message : "保存失败"); }
    finally { setSaving(false); }
  }
  return <div className="tag-picker">
    <details onToggle={(event) => { if (event.currentTarget.open) void load(); }}>
      <summary>标签{selected.length ? ` · 已选 ${selected.length} 个` : "（选填）"}</summary>
      <div className="tag-picker-menu">
        {loading ? <p role="status">正在读取标签……</p> : null}
        {error ? <p role="alert">{error}<button type="button" onClick={() => void load()}>重试</button></p> : null}
        <div className="tag-picker-options">
          {all.map((tag) => <label key={tag}>
            <input type="checkbox" checked={selected.includes(tag)} disabled={disabled || (!selected.includes(tag) && selected.length >= 10)} onChange={() => toggle(tag)} />{tag}
          </label>)}
        </div>
        <button type="button" disabled={disabled || selected.length >= 10} onClick={() => {
          setName(""); setDialogError(""); dialog.current?.showModal();
        }}>新增</button>
      </div>
    </details>
    <div className="tag-list">{selected.map((tag) => <button className="tag-chip" type="button" key={tag} disabled={disabled} aria-label={`移除标签：${tag}`} onClick={() => toggle(tag)}>{tag} ×</button>)}</div>
    <dialog className="tag-create-dialog" ref={dialog} onCancel={(event) => { if (saving) event.preventDefault(); }}>
      <form onSubmit={(event) => { event.preventDefault(); void add(); }}>
        <h3>新增标签</h3>
        <label>标签名称<input value={name} maxLength={30} required autoFocus disabled={saving} onChange={(event) => setName(event.target.value)} /></label>
        {dialogError ? <p role="alert">{dialogError}</p> : null}
        <div className="tag-dialog-actions">
          <button type="button" disabled={saving} onClick={() => dialog.current?.close()}>取消</button>
          <button type="submit" disabled={saving || !name.trim()}>{saving ? "保存中" : "保存"}</button>
        </div>
      </form>
    </dialog>
  </div>;
}
