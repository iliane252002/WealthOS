import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { goalInputSchema, goalSelect, MAX_GOALS } from "@/lib/goals";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const goals = await db.goal.findMany({
    where: { userId: session.user.id },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    select: goalSelect,
  });
  return NextResponse.json(goals);
}

const createSchema = z.object({ goals: z.array(goalInputSchema).min(1).max(MAX_GOALS) });

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const userId = session.user.id;
  const { _count, _max } = await db.goal.aggregate({
    where: { userId },
    _count: true,
    _max: { position: true },
  });
  if (_count + parsed.data.goals.length > MAX_GOALS) {
    return NextResponse.json({ error: "Too many goals" }, { status: 400 });
  }

  const start = (_max.position ?? -1) + 1;
  const { count } = await db.goal.createMany({
    data: parsed.data.goals.map((goal, i) => ({
      ...goal,
      target: goal.steps.length || goal.target,
      userId,
      position: start + i,
    })),
  });
  return NextResponse.json({ count }, { status: 201 });
}
