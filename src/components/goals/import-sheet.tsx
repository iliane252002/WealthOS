"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { parseGoalList, type GoalInput } from "@/lib/goals";
import { Sheet } from "./sheet";

export function ImportSheet({
  onClose,
  onImport,
}: {
  onClose: () => void;
  onImport: (goals: GoalInput[]) => Promise<unknown>;
}) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");
  const goals = parseGoalList(text);

  async function submit() {
    setState("saving");
    try {
      await onImport(goals);
      onClose();
    } catch {
      setState("error");
    }
  }

  return (
    <Sheet title={t("goals.paste")} onClose={onClose}>
      <label className="goals-field">
        {t("goals.pasteHint")}
        <textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      {state === "error" && <p role="alert" className="goals-error">{t("goals.errorSave")}</p>}
      <button className="goals-primary" disabled={goals.length === 0 || state === "saving"} onClick={submit}>
        {t("goals.import").replace("{n}", String(goals.length))}
      </button>
    </Sheet>
  );
}
