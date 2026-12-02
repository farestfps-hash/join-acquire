import { Font, StyleSheet } from "@react-pdf/renderer";
import regular from "@/assets/fonts/Tinos-Regular.asset.json";
import bold from "@/assets/fonts/Tinos-Bold.asset.json";
import italic from "@/assets/fonts/Tinos-Italic.asset.json";
import boldItalic from "@/assets/fonts/Tinos-BoldItalic.asset.json";

let registered = false;
export function registerPdfFonts() {
  if (registered) return;
  Font.register({ family: "Tinos", fonts: [
    { src: regular.url, fontWeight: 400 }, { src: bold.url, fontWeight: 700 },
    { src: italic.url, fontWeight: 400, fontStyle: "italic" }, { src: boldItalic.url, fontWeight: 700, fontStyle: "italic" },
  ] });
  Font.registerHyphenationCallback(word => [word]);
  registered = true;
}
export function pdfStyles() {
  const tokens = getComputedStyle(document.documentElement);
  const ink = tokens.getPropertyValue("--pdf-ink").trim();
  return StyleSheet.create({
    page: { padding: 36, fontFamily: "Tinos", fontSize: 10, lineHeight: 1.15, color: ink, backgroundColor: tokens.getPropertyValue("--pdf-paper").trim() },
    name: { textAlign: "center", fontSize: 14, fontWeight: 700, marginBottom: 3 },
    contact: { textAlign: "center", fontSize: 10, marginBottom: 8 },
    section: { fontWeight: 700, borderTopWidth: 0.5, borderBottomWidth: 0.5, borderColor: ink, paddingVertical: 2, marginTop: 6, marginBottom: 4 },
    entry: { marginBottom: 4 }, row: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
    title: { fontWeight: 700, flex: 1 }, date: { fontStyle: "italic", maxWidth: "42%", textAlign: "right" },
    bold: { fontWeight: 700 }, italic: { fontStyle: "italic" },
    bullet: { flexDirection: "row", gap: 6, paddingLeft: 5, marginTop: 1 }, marker: { width: 7 }, bulletText: { flex: 1 },
  });
}