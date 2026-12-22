"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { ArrowLeft, Check, Plus } from "lucide-react";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { daysUntilYear, GOAL_PHOTOS, GOAL_YEAR, isDone, type GoalDto } from "@/lib/goals";
import { GoalForm } from "./goal-form";
import { GoalSheet } from "./goal-sheet";
import { ImportSheet } from "./import-sheet";
import { useGoals } from "./use-goals";

type Open = { kind: "goal" | "edit"; id: string } | { kind: "new" | "import" } | null;

export const photoUrl = (photo: string) => `/goals/photos/${photo}.webp`;

function subscribeToDay(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

function countdown(days: number, t: (key: TranslationKey) => string) {
  if (days === 1) return t("goals.startsTomorrow");
  if (days > 1) return t("goals.starts").replace("{n}", String(days));
  const day = 1 - days;
  return day > 365 ? t("goals.over") : t("goals.day").replace("{n}", String(day));
}

export function GoalsBoard({ initialGoals, initialDays }: { initialGoals: GoalDto[]; initialDays: number }) {
  const { t } = useI18n();
  const { goals, loadFailed, update, create, remove } = useGoals(initialGoals);
  const [open, setOpen] = useState<Open>(null);
  const [editing, setEditing] = useState(false);
  const days = useSyncExternalStore(subscribeToDay, () => daysUntilYear(new Date()), () => initialDays);

  const big = goals.filter((g) => g.size === "BIG");
  const small = goals.filter((g) => g.size === "SMALL");
  const categories = [...new Set(small.map((g) => g.category ?? ""))];
  const done = goals.filter(isDone).length;
  const selected = open && "id" in open ? goals.find((g) => g.id === open.id) : undefined;

  const setProgress = (goal: GoalDto, progress: number) => update.mutate({ id: goal.id, patch: { progress } });
  const close = () => setOpen(null);
  // Le collage d'accueil : les photos des objectifs, complétées pour remplir la grille
  const mosaic = [...new Set([...[...big, ...small].map((g) => g.photo), ...GOAL_PHOTOS])].slice(0, 12);

  return (
    <main className="goals-page">
      <header className="goals-hero">
        <div className="goals-mosaic" aria-hidden>
          {mosaic.map((photo) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={photo} src={photoUrl(photo)} alt="" />
          ))}
        </div>
        <nav className="goals-bar">
          <Link href="/" aria-label={t("goals.back")} className="goals-round">
            <ArrowLeft size={20} />
          </Link>
          <button onClick={() => setOpen({ kind: "new" })} aria-label={t("goals.add")} className="goals-round">
            <Plus size={22} />
          </button>
        </nav>
        <div className="goals-title">
          <h1>{GOAL_YEAR}</h1>
          <p>
            {goals.length > 0 && (
              <>
                <strong>
                  {t("goals.count").replace("{n}", String(done)).replace("{x}", String(goals.length))}
                </strong>
                {", "}
              </>
            )}
            {countdown(days, t)}
          </p>
        </div>
      </header>

      {loadFailed && <p className="goals-notice">{t("goals.errorLoad")}</p>}

      {goals.length === 0 && (
        <section className="goals-empty">
          <h2>{t("goals.emptyTitle")}</h2>
          <p>{t("goals.emptyText")}</p>
          <button className="goals-primary" onClick={() => setOpen({ kind: "import" })}>{t("goals.paste")}</button>
          <button className="goals-quiet" onClick={() => setOpen({ kind: "new" })}>{t("goals.add")}</button>
        </section>
      )}

      {big.length > 0 && (
        <section aria-labelledby="goals-big">
          <h2 id="goals-big" className="goals-heading">{t("goals.big")}</h2>
          <ul className="goals-big">
            {big.map((goal) => (
              <BigCard
                key={goal.id}
                goal={goal}
                onOpen={() => setOpen({ kind: "goal", id: goal.id })}
                onNext={() => setProgress(goal, goal.progress + 1)}
              />
            ))}
          </ul>
        </section>
      )}

      {categories.map((category, i) => (
        <section key={category}>
          <div className="goals-heading-row">
            <h2 className="goals-heading">{category || t("goals.other")}</h2>
            {i === 0 && (
              <button className="goals-quiet" aria-pressed={editing} onClick={() => setEditing(!editing)}>
                {t(editing ? "goals.editDone" : "goals.edit")}
              </button>
            )}
          </div>
          <ul className="goals-small">
            {small
              .filter((g) => (g.category ?? "") === category)
              .map((goal) => {
                const simple = goal.target === 1;
                const toggles = simple && !editing;
                return (
                  <li key={goal.id}>
                    <button
                      className="goals-tile"
                      data-done={isDone(goal)}
                      data-editing={editing}
                      aria-pressed={toggles ? isDone(goal) : undefined}
                      onClick={() =>
                        toggles ? setProgress(goal, isDone(goal) ? 0 : 1) : setOpen({ kind: "goal", id: goal.id })
                      }
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photoUrl(goal.photo)} alt="" loading="lazy" />
                      <span className="goals-check" aria-hidden>
                        {isDone(goal) ? <Check size={16} strokeWidth={3} /> : null}
                      </span>
                      <span className="goals-tile-text">
                        {goal.title}
                        {!simple && <small>{goal.progress} / {goal.target}</small>}
                      </span>
                    </button>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}

      {open?.kind === "goal" && selected && (
        <GoalSheet
          key={selected.id}
          goal={selected}
          onClose={close}
          onEdit={() => setOpen({ kind: "edit", id: selected.id })}
          onProgress={(progress) => setProgress(selected, progress)}
          onNote={(note) => update.mutate({ id: selected.id, patch: { note } })}
        />
      )}
      {(open?.kind === "new" || (open?.kind === "edit" && selected)) && (
        <GoalForm
          key={selected?.id ?? "new"}
          goal={selected}
          categories={categories.filter(Boolean)}
          onClose={close}
          onImport={() => setOpen({ kind: "import" })}
          onSave={async (input) => {
            if (selected) await update.mutateAsync({ id: selected.id, patch: input });
            else await create.mutateAsync([input]);
          }}
          onDelete={selected ? () => remove.mutateAsync(selected.id) : undefined}
        />
      )}
      {open?.kind === "import" && (
        <ImportSheet onClose={close} onImport={(list) => create.mutateAsync(list)} />
      )}

      <div role="alert" className="goals-toast-area">
        {update.isError && (
          <button className="goals-toast" onClick={() => update.reset()}>{t("goals.errorSave")}</button>
        )}
      </div>
    </main>
  );
}

function BigCard({ goal, onOpen, onNext }: { goal: GoalDto; onOpen: () => void; onNext: () => void }) {
  const { t } = useI18n();
  const done = isDone(goal);
  const nextStep = goal.steps[goal.progress];

  return (
    <li className="goals-card" data-done={done}>
      <button className="goals-card-open" onClick={onOpen}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photoUrl(goal.photo)}
          alt=""
          // La photo reprend ses couleurs à mesure que l'objectif avance
          style={{ "--life": goal.progress / goal.target } as React.CSSProperties}
        />
        <span className="goals-card-title">{goal.title}</span>
      </button>
      <div className="goals-card-foot">
        <div className="goals-card-status">
          <Progress goal={goal} />
          <p>
            {done
              ? t("goals.done")
              : nextStep
                ? t("goals.next").replace("{x}", nextStep)
                : `${goal.progress} / ${goal.target} ${goal.unit ?? ""}`}
          </p>
        </div>
        {!done && (
          <button className="goals-validate" onClick={onNext} aria-label={`${t("goals.validate")} : ${nextStep ?? goal.title}`}>
            {goal.steps.length > 0 || goal.target === 1 ? <Check size={22} /> : <Plus size={22} />}
          </button>
        )}
      </div>
    </li>
  );
}

function Progress({ goal }: { goal: GoalDto }) {
  if (goal.target > 24) {
    return (
      <div className="goals-line" aria-hidden>
        <i style={{ width: `${(goal.progress / goal.target) * 100}%` }} />
      </div>
    );
  }
  return (
    <div className="goals-segments" aria-hidden>
      {Array.from({ length: goal.target }, (_, i) => (
        <i key={i} data-on={i < goal.progress} />
      ))}
    </div>
  );
}
