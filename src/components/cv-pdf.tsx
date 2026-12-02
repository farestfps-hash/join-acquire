import { Document, Page, Text, View, pdf } from "@react-pdf/renderer";
import { awardText, entryHasContent, type CV, type CVEntry } from "@/lib/cv";
import { pdfStyles, registerPdfFonts } from "@/lib/pdf-styles";

export function CVDocument({ cv }: { cv: CV }) {
  registerPdfFonts(); const s = pdfStyles();
  function Entries({ title, rows, education = false }: { title: string; rows: CVEntry[]; education?: boolean }) {
    const entries = rows.filter(entryHasContent); if (!entries.length) return null;
    return <View><Text style={s.section} minPresenceAhead={30}>{title}</Text>{entries.map(e => <View key={e.id} style={s.entry} wrap={false}>
      {!education && e.role.trim() && <Text style={s.bold}>{e.role.trim()}</Text>}
      <View style={s.row}><Text style={s.title}>{[e.name.trim(), education ? e.location.trim() : ""].filter(Boolean).join(", ")}</Text><Text style={s.date}>{[e.start.trim(), e.end.trim()].filter(Boolean).join(" – ")}</Text></View>
      {e.bullets.filter(b => b.trim()).map((b, i) => <View key={i} style={s.bullet}><Text style={s.marker}>●</Text><Text style={s.bulletText}>{b.trim()}</Text></View>)}
    </View>)}</View>;
  }
  const tests = cv.tests.filter(t => t.label.trim() || t.score.trim());
  const awards = cv.awards.filter(a => awardText(a));
  return <Document title={`${cv.full_name || "Student"} — CV`} author="" creator="Join&Acquire CV Builder">
    <Page size="A4" style={s.page}>
      <Text style={s.name}>{cv.full_name.trim().toUpperCase() || "NAME SURNAME"}</Text>
      {[cv.phone, cv.email, cv.linkedin_url].some(v => v.trim()) && <Text style={s.contact}>{[cv.phone, cv.email, cv.linkedin_url].map(v => v.trim()).filter(Boolean).join(" | ")}</Text>}
      <Entries title="EDUCATION" rows={cv.education} education />
      {tests.length > 0 && <View><Text style={s.section} minPresenceAhead={24}>TEST SCORES</Text>{tests.map(t => <View key={t.id} style={s.row} wrap={false}><Text><Text style={s.bold}>{t.label}</Text>{t.score ? `: ${t.score}` : ""}</Text><Text style={s.date}>{t.date}</Text></View>)}</View>}
      <Entries title="SPECIAL ACADEMIC PROGRAMS" rows={cv.programs} />
      <Entries title="INTERNSHIPS" rows={cv.internships} />
      <Entries title="EXTRACURRICULAR INVOLVEMENTS" rows={cv.activities} />
      {awards.length > 0 && <View><Text style={s.section} minPresenceAhead={24}>AWARDS/HONORS</Text>{awards.map(a => <View key={a.id} style={s.bullet} wrap={false}><Text style={s.marker}>●</Text><Text style={s.bulletText}>{awardText(a)}{a.level && <Text style={s.italic}>{` - ${a.level}`}</Text>}</Text></View>)}</View>}
      {(cv.technical.trim() || cv.soft.trim()) && <View><Text style={s.section} minPresenceAhead={24}>SKILLS</Text>{cv.technical.trim() && <Text><Text style={s.bold}>Technical: </Text>{cv.technical}</Text>}{cv.soft.trim() && <Text><Text style={s.bold}>Soft: </Text>{cv.soft}</Text>}</View>}
    </Page>
  </Document>;
}
export async function generateCV(cv: CV) { return pdf(<CVDocument cv={cv} />).toBlob(); }