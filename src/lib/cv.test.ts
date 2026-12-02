import { describe, expect, it } from "vitest";
import { ACTIVITY_BULLET_LIMIT, ACTIVITY_LIMIT, AWARD_LIMIT, CV_MAX_AGE, checkImpact, cvSchema, emptyCV, hasPlaceholders, rankText, reorder, restoreDraft } from "./cv";
describe("CV rules", () => {
  it("flags a bullet without digits", () => { expect(checkImpact("Led a school team").noNumber).toBe(true); expect(checkImpact("Led 6 students").strong).toBe(true); });
  it("flags the three weak opening phrases", () => { for (const b of ["Responsible for 4 events", "Helped 5 people", "Worked on 2 projects"]) expect(checkImpact(b).weak).toBe(true); });
  it("flags more than 220 characters", () => { expect(checkImpact("a".repeat(220)).tooLong).toBe(false); expect(checkImpact("a".repeat(221)).tooLong).toBe(true); });
  it("blocks X and Y placeholders anywhere", () => { const cv = emptyCV(); cv.technical = "[X]"; expect(hasPlaceholders(cv)).toBe(true); cv.technical = "[Y]"; expect(hasPlaceholders(cv)).toBe(true); cv.technical = "Python"; expect(hasPlaceholders(cv)).toBe(false); });
  it("formats rank 2 of 80 as top 2.5%", () => { expect(rankText("2", "80")).toBe("ranked 2nd out of 80 participants (top 2.5%)"); });
  it("expires drafts at 24 hours", () => { const raw = JSON.stringify({ version: 1, owner: "u", createdAt: 100, cv: emptyCV() }); expect(restoreDraft(raw, 100 + CV_MAX_AGE - 1, "u")).not.toBeNull(); expect(restoreDraft(raw, 100 + CV_MAX_AGE, "u")).toBeNull(); });
  it("never restores another account's draft", () => { expect(restoreDraft(JSON.stringify({ version: 1, owner: "a", createdAt: 100, cv: emptyCV() }), 101, "b")).toBeNull(); });
  it("limits activities to 8", () => { expect(ACTIVITY_LIMIT).toBe(8); const e = { id: "1", name: "", role: "", location: "", start: "", end: "", bullets: [] }; expect(cvSchema.safeParse({ ...emptyCV(), activities: Array.from({ length: 9 }, () => e) }).success).toBe(false); });
  it("limits activity bullets to 3", () => { expect(ACTIVITY_BULLET_LIMIT).toBe(3); expect(cvSchema.safeParse({ ...emptyCV(), activities: [{ id: "1", name: "", role: "", location: "", start: "", end: "", bullets: ["1", "2", "3", "4"] }] }).success).toBe(false); });
  it("limits awards to 10", () => { expect(AWARD_LIMIT).toBe(10); const a = { id: "1", name: "", date: "", level: "", rank: "", out_of: "", override: "" }; expect(cvSchema.safeParse({ ...emptyCV(), awards: Array.from({ length: 11 }, () => a) }).success).toBe(false); });
  it("moves items without losing them", () => { expect(reorder(["a", "b", "c"], 1, -1)).toEqual(["b", "a", "c"]); expect(reorder(["a", "b"], 0, -1)).toEqual(["a", "b"]); });
});