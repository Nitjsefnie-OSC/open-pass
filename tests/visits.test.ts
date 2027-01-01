import { describe, expect, it } from "vitest";
import { KEEP, readDiary, SAME_VISIT, visit, type Diary, type Seen } from "@/lib/visits";

const DAY = 864e5, had = (stamps: number, badges: number | null = 2, merges = 10): Seen => ({ stamps, badges, merges });
/** Opens the same passport again and again, and gives the news of every time. */
const open = (...times: [at: number, now: Seen][]) => {
  let diary: Diary = {};
  return times.map(([at, now]) => {
    const v = visit(diary, "Ana", now, at);
    diary = readDiary(JSON.stringify(v.diary)); // as the browser keeps it
    return v.news;
  });
};

describe("what's new since the last visit", () => {
  it("says nothing the first time, or when nothing changed", () => expect(open([0, had(3)], [DAY, had(3)])).toEqual([null, null]));

  it("counts what was added", () => expect(open([0, had(3, 2, 10)], [DAY, had(5, 3, 14)])[1]).toEqual({ stamps: 2, badges: 1, merges: 4 }));

  it("still says it after a reload, and not on the next visit", () => {
    expect(open([0, had(3)], [DAY, had(5)], [DAY + 60_000, had(5)], [3 * DAY, had(5)]).map((n) => n?.stamps)).toEqual([undefined, 2, 2, undefined]);
  });

  it("treats a first visit with a reload as one visit", () => expect(open([0, had(3)], [SAME_VISIT - 1, had(4)])).toEqual([null, null]));

  it("never calls a number new because it dipped and came back", () => expect(open([0, had(5)], [DAY, had(3)], [2 * DAY, had(5)])).toEqual([null, null, null]));

  it("doesn't count badges GitHub didn't answer for", () => {
    expect(open([0, had(3, null)], [DAY, had(3, 4)])).toEqual([null, null]);
    expect(open([0, had(3, 4)], [DAY, had(3, null)], [2 * DAY, had(3, 5)])[2]).toMatchObject({ badges: 1 });
  });

  it("keeps people apart, however their name is written", () => {
    const first = visit({}, "Ana", had(1), 0).diary;
    expect(visit(first, "ANA", had(2), DAY).news).toMatchObject({ stamps: 1 });
    expect(visit(first, "bo", had(9), DAY).news).toBeNull();
    expect(visit(first, "constructor", had(9), DAY).news).toBeNull();
  });

  it("forgets the passport not opened for longest", () => {
    let diary: Diary = {};
    for (let i = 0; i <= KEEP; i++) diary = visit(diary, `p${i}`, had(1), i * DAY).diary;
    expect(Object.keys(diary)).toHaveLength(KEEP);
    expect(diary).not.toHaveProperty("p0");
  });

  it.each([null, "", "nope", "[]", "null", '{"ana":null}', '{"ana":{"at":1}}', '{"ana":{"at":1,"seen":{"stamps":"<b>","badges":1,"merges":1},"before":null}}'])("starts over from a diary that reads %s", (raw) => expect(readDiary(raw)).toEqual({}));
});
