import { z } from "zod";

export const GOAL_YEAR = 2027;

/** Photos disponibles dans public/goals/photos (Unsplash, licence libre). */
export const GOAL_PHOTOS = [
  "appartement", "salon", "japon", "bali", "thailande", "canada", "bureau", "marathon",
  "livres", "cafe", "citron", "halteres", "musculation", "barre", "acrobatie", "piscine",
  "fauteuils", "carnet", "aube", "danse", "peinture", "golf", "atelier", "bourse",
  "reseau", "montre", "marche", "amis", "randonnee", "saut",
] as const;

export type GoalPhoto = (typeof GOAL_PHOTOS)[number];
export type GoalSize = "BIG" | "SMALL";

export interface GoalDto {
  id: string;
  title: string;
  size: GoalSize;
  category: string | null;
  photo: string;
  steps: string[];
  target: number;
  progress: number;
  unit: string | null;
  note: string | null;
}

export const goalSelect = {
  id: true,
  title: true,
  size: true,
  category: true,
  photo: true,
  steps: true,
  target: true,
  progress: true,
  unit: true,
  note: true,
} as const;

export const MAX_GOALS = 100;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    // Une clé absente reste absente : un PATCH partiel ne doit rien effacer
    .transform((v) => (v === undefined ? undefined : v || null));

export const goalInputSchema = z.object({
  title: z.string().trim().min(1).max(120),
  size: z.enum(["BIG", "SMALL"]),
  category: optionalText(40),
  photo: z.enum(GOAL_PHOTOS),
  steps: z.array(z.string().trim().min(1).max(80)).max(20),
  target: z.number().int().min(1).max(1000),
  unit: optionalText(20),
});

export type GoalInput = z.input<typeof goalInputSchema>;

export const goalPatchSchema = goalInputSchema.partial().extend({
  progress: z.number().int().min(0).max(1000).optional(),
  note: optionalText(300).optional(),
});

export function isDone(goal: Pick<GoalDto, "progress" | "target">) {
  return goal.progress >= goal.target;
}

/** Nombre de jours avant (positif) ou depuis (négatif ou nul) le 1er janvier. */
export function daysUntilYear(now: Date): number {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" })
    .format(now)
    .split("-")
    .map(Number);
  return Math.round((Date.UTC(GOAL_YEAR, 0, 1) - Date.UTC(y, m - 1, d)) / 86_400_000);
}

const normalise = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

/**
 * Lit une liste collée, une ligne par objectif :
 *
 *   # Grandes lignes
 *   Courir un marathon | marathon | 10 km > Semi > Marathon
 *   Lire 12 livres | livres | 12 livres
 *   # Corps
 *   Apprendre à nager | piscine
 *
 * Les lignes sous « Grandes lignes » sont les grands objectifs ; tout autre
 * titre devient la catégorie des petits.
 */
export function parseGoalList(text: string): GoalInput[] {
  const goals: GoalInput[] = [];
  let size: GoalSize = "SMALL";
  let category: string | null = null;

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;

    if (line.startsWith("#")) {
      const heading = line.replace(/^#+/, "").trim();
      const isBig = /^(grandes? lignes?|big goals?)$/.test(normalise(heading));
      size = isBig ? "BIG" : "SMALL";
      category = isBig ? null : heading.slice(0, 40) || null;
      continue;
    }

    const [head, ...options] = line.split("|").map((part) => part.trim());
    const title = head.replace(/^[-*•]\s+/, "").slice(0, 120);
    if (!title) continue;

    const goal: GoalInput = {
      title,
      size,
      category,
      photo: GOAL_PHOTOS[goals.length % GOAL_PHOTOS.length],
      steps: [],
      target: 1,
      unit: null,
    };
    for (const option of options) {
      const photo = GOAL_PHOTOS.find((p) => p === normalise(option));
      const count = option.match(/^(\d{1,4})\s+(.+)$/);
      if (photo) {
        goal.photo = photo;
      } else if (option.includes(">")) {
        goal.steps = option.split(">").map((s) => s.trim().slice(0, 80)).filter(Boolean).slice(0, 20);
        goal.target = Math.max(1, goal.steps.length);
      } else if (count) {
        goal.target = Math.min(1000, Math.max(1, Number(count[1])));
        goal.unit = count[2].slice(0, 20);
      }
    }
    goals.push(goal);
  }
  return goals;
}
