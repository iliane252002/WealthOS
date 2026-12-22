"use client";

import { useState } from "react";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { GOAL_PHOTOS, type GoalDto, type GoalInput, type GoalPhoto, type GoalSize } from "@/lib/goals";
import { photoUrl } from "./goals-board";
import { Sheet } from "./sheet";

type Tracking = "once" | "steps" | "count";

interface Props {
  goal?: GoalDto;
  categories: string[];
  onClose: () => void;
  onImport: () => void;
  onSave: (input: GoalInput) => Promise<void>;
  onDelete?: () => Promise<unknown>;
}

export function GoalForm({ goal, categories, onClose, onImport, onSave, onDelete }: Props) {
  const { t } = useI18n();
  const [title, setTitle] = useState(goal?.title ?? "");
  const [size, setSize] = useState<GoalSize>(goal?.size ?? "SMALL");
  const [category, setCategory] = useState(goal?.category ?? "");
  const [photo, setPhoto] = useState<GoalPhoto>((goal?.photo as GoalPhoto) ?? GOAL_PHOTOS[0]);
  const [tracking, setTracking] = useState<Tracking>(
    goal?.steps.length ? "steps" : goal && goal.target > 1 ? "count" : "once"
  );
  const [steps, setSteps] = useState(goal?.steps.join("\n") ?? "");
  const [target, setTarget] = useState(goal && goal.target > 1 ? String(goal.target) : "12");
  const [unit, setUnit] = useState(goal?.unit ?? "");
  const [confirming, setConfirming] = useState(false);
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");

  async function run(action: () => Promise<unknown>) {
    setState("saving");
    try {
      await action();
      onClose();
    } catch {
      setState("error");
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const list =
      tracking === "steps" ? steps.split("\n").map((s) => s.trim().slice(0, 80)).filter(Boolean).slice(0, 20) : [];
    run(() =>
      onSave({
        title,
        size,
        category: size === "SMALL" ? category : null,
        photo,
        steps: list,
        target: tracking === "count" ? Number(target) : Math.max(1, list.length),
        unit: tracking === "count" ? unit : null,
      })
    );
  }

  return (
    <Sheet title={t(goal ? "goals.edit" : "goals.add")} onClose={onClose}>
      <form onSubmit={submit} className="goals-form">
        <label className="goals-field">
          {t("goals.name")}
          <input required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>

        <Choice
          legend={t("goals.size")}
          value={size}
          onChange={setSize}
          options={[["BIG", "goals.sizeBig"], ["SMALL", "goals.sizeSmall"]]}
        />

        {size === "SMALL" && (
          <label className="goals-field">
            {t("goals.category")}
            <input maxLength={40} list="goal-categories" value={category} onChange={(e) => setCategory(e.target.value)} />
            <datalist id="goal-categories">
              {categories.map((c) => <option key={c} value={c} />)}
            </datalist>
          </label>
        )}

        <Choice
          legend={t("goals.tracking")}
          value={tracking}
          onChange={setTracking}
          options={[["once", "goals.trackOnce"], ["steps", "goals.trackSteps"], ["count", "goals.trackCount"]]}
        />
        {tracking === "steps" && (
          <label className="goals-field">
            {t("goals.stepsHint")}
            <textarea required rows={5} value={steps} onChange={(e) => setSteps(e.target.value)} />
          </label>
        )}
        {tracking === "count" && (
          <div className="goals-pair">
            <label className="goals-field">
              {t("goals.target")}
              <input
                required
                type="number"
                inputMode="numeric"
                min={2}
                max={1000}
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              />
            </label>
            <label className="goals-field">
              {t("goals.unit")}
              <input maxLength={20} value={unit} onChange={(e) => setUnit(e.target.value)} />
            </label>
          </div>
        )}

        <fieldset className="goals-photos">
          <legend>{t("goals.photo")}</legend>
          <div>
            {GOAL_PHOTOS.map((p) => (
              <label key={p}>
                <input type="radio" name="photo" checked={photo === p} onChange={() => setPhoto(p)} aria-label={p} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoUrl(p)} alt="" loading="lazy" />
              </label>
            ))}
          </div>
        </fieldset>

        {state === "error" && <p role="alert" className="goals-error">{t("goals.errorSave")}</p>}
        <button className="goals-primary" disabled={state === "saving"}>{t("goals.save")}</button>
        {!goal && (
          <button type="button" className="goals-quiet" onClick={onImport}>{t("goals.paste")}</button>
        )}
        {onDelete && (
          <button
            type="button"
            className="goals-quiet goals-danger"
            disabled={state === "saving"}
            onClick={() => (confirming ? run(onDelete) : setConfirming(true))}
          >
            {t(confirming ? "goals.deleteConfirm" : "goals.delete")}
          </button>
        )}
      </form>
    </Sheet>
  );
}

function Choice<T extends string>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string;
  value: T;
  options: [T, TranslationKey][];
  onChange: (value: T) => void;
}) {
  const { t } = useI18n();
  return (
    <fieldset className="goals-choice">
      <legend>{legend}</legend>
      <div>
        {options.map(([option, label]) => (
          <button key={option} type="button" aria-pressed={value === option} onClick={() => onChange(option)}>
            {t(label)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
