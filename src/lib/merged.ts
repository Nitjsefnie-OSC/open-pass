import "server-only";
import { getDesign } from "./design/store";
import { forgetMerges, getPull } from "./github";
import { memo } from "./memo";
import { rejection } from "./passport";
import type { StampInput } from "./stamp/render";

// One merged pull request and the stamp it earned. This is what the GitHub
// Action in other projects asks about, so the rules stay in rejection().

type Pull = NonNullable<Awaited<ReturnType<typeof getPull>>>;
export type Merge = { pull: Pull; /** why it earns nothing, or null when it does */ why: string | null };

/** Null when GitHub doesn't know the pull request, or it isn't public. */
export async function readMerge(owner: string, repo: string, number: number): Promise<Merge | null> {
  const pull = await getPull(owner, repo, number);
  return pull && { pull, why: pull.merged ? rejection(pull) : "It isn't merged." };
}

/** The stamp of this one pull request. It carries its number instead of a count, which would need all their merges. */
export async function mergeStamp({ pull, why }: Merge): Promise<(StampInput & { login: string }) | null> {
  if (why) return null;
  return { login: pull.authorLogin, repo: pull.repo, kind: pull.kind, level: 1, count: 1, foot: `PULL REQUEST #${pull.number}`, date: pull.mergedAt, design: await getDesign(pull.repo, pull.ownerAvatar) };
}

const JUST_NOW = 15 * 60_000;
/**
 * Their passport may still be remembered from before this merge, and they are about to open it.
 * Only for a new merge, and once for each, so nobody can make us ask GitHub over and over.
 */
export async function makeRoom({ pull, why }: Merge) {
  if (why || Date.now() - Date.parse(pull.mergedAt) > JUST_NOW) return;
  await memo(`made-room:${pull.repo}#${pull.number}`.toLowerCase(), 2 * JUST_NOW, async () => forgetMerges(pull.authorLogin));
}
