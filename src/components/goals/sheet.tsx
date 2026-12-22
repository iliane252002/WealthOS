"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useI18n } from "@/lib/i18n";

/** Panneau qui monte du bas ; <dialog> gère le focus et la touche Échap. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useI18n();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="goals-sheet"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="goals-sheet-body">
        <header>
          <h2>{title}</h2>
          <button type="button" className="goals-round" onClick={onClose} aria-label={t("goals.close")}>
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
