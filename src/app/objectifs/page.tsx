import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { daysUntilYear, goalSelect, type GoalDto } from "@/lib/goals";
import { GoalsBoard } from "@/components/goals/goals-board";

export default async function GoalsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/objectifs");

  const goals = await db.goal.findMany({
    where: { userId: session.user.id },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    select: goalSelect,
  });

  return <GoalsBoard initialGoals={goals as GoalDto[]} initialDays={daysUntilYear(new Date())} />;
}
