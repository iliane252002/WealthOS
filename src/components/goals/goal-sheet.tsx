"use client";

import { useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { isDone, type GoalDto } from "@/lib/goals";
import { Sheet } from "./sheet";

interface Props {
  goal: GoalDto;
  onClose: () => void;
  onEdit: () => void;
  onProgress: (progress: number) => void;
  onNote: (note: string) => void;
}

export function GoalSheet({ goal, onClose, onEdit, onProgress, onNote }: Props) {
  const { t } = useI18n();
  const [note, setNote] = useState(goal.note ?? "");

  const saveNote = () => {
    if (note.trim() !== (goal.note ?? "")) onNote(note.trim());
  };
  const leave = (next: () => void) => {
    saveNote();
    next();
  };

  return (
    <Sheet title={goal.title} onClose={() => leave(onClose)}>
      {goal.steps.length > 0 ? (
        <ol className="goals-steps">
          {goal.steps.map((step, i) => {
            const on = i < goal.progress;
            return (
              <li key={i}>
                <button aria-pressed={on} onClick={() => onProgress(on ? i : i + 1)}>
                  <span className="goals-check" data-on={on} aria-hidden>
                    {on && <Check size={16} strokeWidth={3} />}
                  </span>
                  {step}
                </button>
              </li>
            );
          })}
        </ol>
      ) : goal.target === 1 ? (
        <button className="goals-primary" aria-pressed={isDone(goal)} onClick={() => onProgress(isDone(goal) ? 0 : 1)}>
          {t(isDone(goal) ? "goals.done" : "goals.validate")}
        </button>
      ) : (
        <div className="goals-counter">
          <button
            className="goals-round"
            aria-label={t("goals.less")}
            disabled={goal.progress === 0}
            onClick={() => onProgress(goal.progress - 1)}
          >
            <Minus size={22} />
          </button>
          <p aria-live="polite">
            <strong>{goal.progress}</strong> / {goal.target} {goal.unit}
          </p>
          <button
            className="goals-round"
            aria-label={t("goals.more")}
            disabled={isDone(goal)}
            onClick={() => onProgress(goal.progress + 1)}
          >
            <Plus size={22} />
          </button>
        </div>
      )}

      <label className="goals-field">
        {t("goals.note")}
        <textarea
          rows={2}
          maxLength={300}
          value={note}
          placeholder={t("goals.notePlaceholder")}
          onChange={(e) => setNote(e.target.value)}
          onBlur={saveNote}
        />
      </label>
      <button className="goals-quiet" onClick={() => leave(onEdit)}>{t("goals.edit")}</button>
    </Sheet>
  );
}
