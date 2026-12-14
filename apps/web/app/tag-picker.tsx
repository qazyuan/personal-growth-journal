"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createTag, fetchTagCatalog } from "../lib/api";
import { parseTagInput } from "../lib/tags";

const DEFAULT_TAGS = ["生活", "学习", "情感", "灵感"];

export function TagPicker({ value, onChange, disabled = false }: {
  value: string; onChange: (value: string) => void; disabled?: boolean;
}) {
  const [options, setOptions] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dialogError, setDialogError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const dialogTitle = useId();
  let selected: string[] = [];
  try { selected = parseTagInput(value); } catch { /* Preserve draft for correction. */ }
  const all = [...new Set([...DEFAULT_TAGS, ...options, ...selected])];
  useEffect(() => {
    let active = true;
    void fetchTagCatalog().then(
      ({ tags }) => {
        if (active) setOptions((current) => [...new Set([...tags, ...current])]);
      },
      () => { if (active) setError("暂时无法读取自定义标签"); },
    );
    return () => { active = false; };
  }, [attempt]);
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
    <div className="tag-picker-options" role="group" aria-label="标签（选填）">
      {all.map((tag) => {
        const pressed = selected.includes(tag);
        return <button type="button" key={tag} aria-pressed={pressed}
          disabled={disabled || (!pressed && selected.length >= 10)}
          onClick={() => toggle(tag)}>{tag}</button>;
      })}
      <button className="tag-picker-add" type="button" aria-label="新增标签" aria-haspopup="dialog"
        disabled={disabled || selected.length >= 10} onClick={() => {
          setName(""); setDialogError(""); dialog.current?.showModal();
        }}>＋ 新增</button>
    </div>
    {selected.length >= 10 ? <small role="status">最多选择 10 个标签</small> : null}
    {error ? <div className="tag-picker-error"><span role="status">{error}</span>
      <button className="text-button" type="button" onClick={() => {
        setError(""); setAttempt((current) => current + 1);
      }}>重试</button>
    </div> : null}
    <dialog className="tag-create-dialog" ref={dialog} aria-labelledby={dialogTitle} onCancel={(event) => { if (saving) event.preventDefault(); }}>
      <form onSubmit={(event) => { event.preventDefault(); void add(); }}>
        <h3 id={dialogTitle}>新增标签</h3>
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
