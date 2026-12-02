import { z } from "zod";

export const CV_DRAFT_KEY = "join-acquire-cv";
export const CV_MAX_AGE = 24 * 60 * 60 * 1000;
export const ACTIVITY_LIMIT = 8;
export const AWARD_LIMIT = 10;
export const ACTIVITY_BULLET_LIMIT = 3;
const text = z.string().max(3000);
const entrySchema = z.object({ id: z.string(), name: text, role: text, location: text, start: text, end: text, bullets: z.array(text).max(20) });
const awardSchema = z.object({ id: z.string(), name: text, date: text, level: z.enum(["", "Regional", "National", "International"]), rank: text, out_of: text, override: text });
export const cvSchema = z.object({
  full_name: text, phone: text, email: text, linkedin_url: text,
  education: z.array(entrySchema).max(20), tests: z.array(z.object({ id: z.string(), label: text, score: text, date: text })).max(30),
  programs: z.array(entrySchema).max(20), internships: z.array(entrySchema).max(20),
  activities: z.array(entrySchema.extend({ bullets: z.array(text).max(ACTIVITY_BULLET_LIMIT) })).max(ACTIVITY_LIMIT),
  awards: z.array(awardSchema).max(AWARD_LIMIT), technical: text, soft: text,
});
export type CV = z.infer<typeof cvSchema>;
export type CVEntry = z.infer<typeof entrySchema>;
export type CVAward = z.infer<typeof awardSchema>;
export type EntrySection = "education" | "programs" | "internships" | "activities";
export function emptyCV(): CV { return { full_name: "", phone: "", email: "", linkedin_url: "", education: [], tests: [], programs: [], internships: [], activities: [], awards: [], technical: "", soft: "" }; }
export function emptyEntry(): CVEntry { return { id: crypto.randomUUID(), name: "", role: "", location: "", start: "", end: "", bullets: [""] }; }
export function emptyAward(): CVAward { return { id: crypto.randomUUID(), name: "", date: "", level: "", rank: "", out_of: "", override: "" }; }
export const METRICS = ["[X] people reached", "[X]% growth", "$[X] raised", "ranked [X]/[Y]", "[X] hours/week", "[X] weeks", "[X] events", "[X] teams mentored"];
export const BULLET_EXAMPLES = [
  "Led a 6-person team to build a school recycling tracker used by 400+ students; cut sorting errors by 35% over 8 weeks.",
  "Raised $2.5K+ from 3 local sponsors; organized 12 events reaching 5K+ people and 40K+ online views.",
  "Mentored 15 junior students; ran 4 prep camps (60+ hours) and 90% of mentees advanced to the regional round.",
  "Conducted a 10-week research project; analyzed 25+ peer-reviewed papers and wrote a 15-page report under mentor supervision.",
];
export function checkImpact(bullet: string) {
  const digit = /\d/.test(bullet);
  const strong = /^(led|raised|mentored|conducted|built|created|developed|organized|launched|founded|managed|increased|reduced|achieved|designed|analyzed|trained|implemented|coordinated|published|won|taught|produced|delivered)\b/i.test(bullet.trim());
  return { noNumber: !digit, weak: /^(responsible for|helped|worked on)\b/i.test(bullet.trim()), tooLong: bullet.length > 220, strong: strong && digit };
}
export function hasPlaceholders(cv: CV) { return /\[(?:X|Y)\]/i.test(JSON.stringify(cv)); }
export function ordinal(n: number) { const mod = n % 100; return `${n}${mod >= 11 && mod <= 13 ? "th" : n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th"}`; }
export function rankText(rank: string, outOf: string) {
  const r = Number(rank), total = Number(outOf);
  if (!Number.isInteger(r) || !Number.isInteger(total) || r < 1 || total < r) return "";
  return `ranked ${ordinal(r)} out of ${total} participants (top ${(r / total * 100).toFixed(1)}%)`;
}
export function awardText(award: CVAward) { return award.override.trim() || [award.name.trim(), rankText(award.rank, award.out_of), award.date.trim()].filter(Boolean).join(", "); }
export function reorder<T>(rows: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= rows.length) return rows;
  const result = [...rows]; const item = result.splice(index, 1)[0];
  if (item === undefined) return rows;
  result.splice(target, 0, item); return result;
}
export function restoreDraft(raw: string | null, now: number, owner: string): CV | null {
  if (!raw) return null;
  try {
    const saved = z.object({ version: z.literal(1), owner: z.string(), createdAt: z.number(), cv: cvSchema }).parse(JSON.parse(raw));
    return saved.owner === owner && now >= saved.createdAt && now - saved.createdAt < CV_MAX_AGE ? saved.cv : null;
  } catch { return null; }
}
export function estimateLines(cv: CV) {
  let lines = 4;
  for (const key of ["education", "programs", "internships", "activities"] as const) {
    const entries = cv[key].filter(entryHasContent);
    if (entries.length) lines += 3;
    for (const e of entries) lines += (e.role ? 2 : 1) + Math.ceil((e.name.length + e.location.length) / 75) + e.bullets.filter(b => b.trim()).reduce((n, b) => n + Math.ceil(b.length / 100), 0) + 1;
  }
  if (cv.tests.some(t => t.label || t.score)) lines += 3 + cv.tests.length;
  if (cv.awards.some(a => awardText(a))) lines += 3 + cv.awards.reduce((n, a) => n + Math.ceil((awardText(a).length + a.level.length) / 100), 0);
  if (cv.technical || cv.soft) lines += 4 + Math.ceil((cv.technical.length + cv.soft.length) / 100);
  return lines;
}
export function entryHasContent(e: CVEntry) { return Boolean(e.name.trim() || e.role.trim() || e.location.trim() || e.bullets.some(b => b.trim())); }
export function cvFilename(name: string) { return `CV_${name.trim().replace(/[^\p{L}\p{N}\s-]/gu, "").replace(/\s+/g, "_") || "Student"}.pdf`; }
export function exampleCV(): CV {
  const cv = emptyCV(); cv.full_name = "Alex Example";
  cv.education = [{ ...emptyEntry(), name: "Fictional River School", location: "Example City", start: "September 2021", end: "June 2026", bullets: ["GPA: 3.9/4.0; ranked 2nd out of 80 students."] }];
  cv.tests = [{ id: crypto.randomUUID(), label: "IELTS", score: "7.5/9", date: "October 2025" }];
  cv.programs = [{ ...emptyEntry(), name: "Fictional Research Academy", start: "June 2025", end: "August 2025", bullets: [BULLET_EXAMPLES[3] ?? ""] }];
  cv.activities = BULLET_EXAMPLES.slice(0, 3).map((bullet, i) => ({ ...emptyEntry(), role: ["Team Leader", "Fundraising Coordinator", "Peer Mentor"][i] ?? "Leader", name: "Fictional Student Initiative", start: "June 2025", end: "Present", bullets: [bullet] }));
  cv.awards = [{ ...emptyAward(), name: "Regional Informatics Olympiad: Silver Medal", date: "2025", level: "Regional", rank: "4", out_of: "120" }];
  cv.technical = "Python, Excel, data analysis"; cv.soft = "Team leadership, public speaking"; return cv;
}