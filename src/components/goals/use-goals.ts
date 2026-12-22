"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { GoalDto, GoalInput } from "@/lib/goals";

const KEY = ["goals"];

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
  });
  // Session expirée : le middleware renvoie la page de connexion en 200
  if (!res.ok || res.redirected) throw new Error(`${res.status}`);
  return res.json();
}

export type GoalPatch = Partial<GoalInput> & { progress?: number; note?: string };

export function useGoals(initialData: GoalDto[]) {
  const client = useQueryClient();

  const query = useQuery({
    queryKey: KEY,
    queryFn: () => request<GoalDto[]>("/api/goals"),
    initialData,
    refetchOnWindowFocus: true, // l'app installée reste ouverte des jours
  });

  // Les écritures passent une par une : deux appuis rapides gardent leur ordre.
  // networkMode "always" : hors ligne, l'échec se voit au lieu d'attendre.
  const shared = { scope: { id: "goals" }, networkMode: "always" as const };

  const optimistic = async (change: (goals: GoalDto[]) => GoalDto[]) => {
    await client.cancelQueries({ queryKey: KEY });
    client.setQueryData<GoalDto[]>(KEY, (goals) => change(goals ?? []));
  };
  const refresh = () => client.invalidateQueries({ queryKey: KEY });

  const update = useMutation({
    ...shared,
    mutationKey: ["goal-write"],
    mutationFn: ({ id, patch }: { id: string; patch: GoalPatch }) =>
      request<GoalDto>(`/api/goals/${id}`, { method: "PATCH", body: JSON.stringify(patch) }),
    onMutate: async ({ id, patch }) => {
      const before = client.getQueryData<GoalDto[]>(KEY)?.find((g) => g.id === id);
      await optimistic((goals) => goals.map((g) => (g.id === id ? ({ ...g, ...patch } as GoalDto) : g)));
      return { before };
    },
    onError: (_error, { id }, context) => {
      const before = context?.before;
      if (before) {
        client.setQueryData<GoalDto[]>(KEY, (goals) => goals?.map((g) => (g.id === id ? before : g)));
      }
    },
    onSettled: () => {
      if (client.isMutating({ mutationKey: ["goal-write"] }) === 1) return refresh();
    },
  });

  const create = useMutation({
    ...shared,
    mutationFn: (goals: GoalInput[]) =>
      request<{ count: number }>("/api/goals", { method: "POST", body: JSON.stringify({ goals }) }),
    onSuccess: refresh,
  });

  const remove = useMutation({
    ...shared,
    mutationFn: (id: string) => request(`/api/goals/${id}`, { method: "DELETE" }),
    onSuccess: refresh,
  });

  return { goals: query.data, loadFailed: query.isError, update, create, remove };
}
