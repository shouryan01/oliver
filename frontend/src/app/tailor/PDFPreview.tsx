"use client";

import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  PDFDownloadLink,
  Font,
} from "@react-pdf/renderer";
import { type TailoredResume } from "@/lib/api";

// Register Lato fonts (Deedy standard)
Font.register({
  family: "Lato",
  fonts: [
    { src: "https://fonts.gstatic.com/s/lato/v24/S6uyw4BMUTPHjx4wXg.woff2", fontWeight: 400 },
    { src: "https://fonts.gstatic.com/s/lato/v24/S6u9w4BMUTPHh6UVSwiPGQ.woff2", fontWeight: 700 },
    { src: "https://fonts.gstatic.com/s/lato/v24/S6u8w4BMUTPHh30wWyWqFCU.woff2", fontStyle: "italic" },
  ],
});

Font.register({
  family: "Open Sans",
  fonts: [
    { src: "https://fonts.gstatic.com/s/opensans/v40/memSYaGs126MiZpBA-UvWbX2vVnXBbObj2OVZyOOSr4dVJWUgsiH0B4g.woff2", fontWeight: 400 },
  ],
});

const s = StyleSheet.create({
  page: {
    fontFamily: "Open Sans",
    fontSize: 10,
    padding: "36pt 42pt",
    color: "#1a1a1a",
    lineHeight: 1.15,
    backgroundColor: "#ffffff",
  },
  name: {
    fontFamily: "Lato",
    fontSize: 22,
    fontWeight: 700,
    textAlign: "center",
    letterSpacing: 1.5,
    color: "#111",
    marginBottom: 3,
  },
  links: {
    fontSize: 8.5,
    textAlign: "center",
    color: "#444",
    marginBottom: 12,
  },
  divider: {
    borderBottomWidth: 1.5,
    borderBottomColor: "#222",
    marginBottom: 8,
  },
  sectionHeader: {
    fontFamily: "Lato",
    fontSize: 11,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    color: "#111",
    marginTop: 10,
    marginBottom: 4,
  },
  roleHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  roleTitle: { fontFamily: "Lato", fontSize: 10.5, fontWeight: 700 },
  roleDate: { fontSize: 9, color: "#555" },
  company: { fontFamily: "Lato", fontSize: 9.5, fontStyle: "italic", color: "#333", marginBottom: 3 },
  bullet: { fontSize: 9.5, lineHeight: 1.25, marginBottom: 2.5, paddingLeft: 10 },
  bulletDot: { position: "absolute", left: 0, top: 2 },
  skillRow: { flexDirection: "row", marginBottom: 3 },
  skillCat: { fontFamily: "Lato", fontSize: 9.5, fontWeight: 700, width: 70, color: "#111" },
  skillVal: { fontSize: 9.5, flex: 1, color: "#333" },
  eduLine: { flexDirection: "row", justifyContent: "space-between", marginBottom: 2 },
  eduName: { fontFamily: "Lato", fontSize: 11, fontWeight: 700 },
  eduDeg: { fontSize: 9.5, fontStyle: "italic", color: "#444" },
});

interface PDFDocProps {
  tailored: TailoredResume;
  candidateName?: string;
  github?: string;
  linkedin?: string;
  location?: string;
}

function DeedyDocument({ tailored, candidateName = "Your Name", github, linkedin, location }: PDFDocProps) {
  const linkParts = [github && `github.com/${github}`, linkedin && `linkedin.com/in/${linkedin}`, location].filter(Boolean);

  return (
    <Document>
      <Page size="LETTER" style={s.page}>
        {/* Header */}
        <Text style={s.name}>{candidateName.toUpperCase()}</Text>
        <Text style={s.links}>{linkParts.join("  |  ")}</Text>
        <View style={s.divider} />

        {/* Experience */}
        {tailored.experience.length > 0 && (
          <View>
            <Text style={s.sectionHeader}>Experience</Text>
            {tailored.experience.map((role, i) => (
              <View key={i} style={{ marginBottom: 8 }}>
                <View style={s.roleHeader}>
                  <Text style={s.roleTitle}>{role.role}</Text>
                  <Text style={s.roleDate}>{role.date_range}</Text>
                </View>
                <Text style={s.company}>{role.company}</Text>
                {role.bullets.map((b, j) => (
                  <View key={j} style={{ position: "relative" }}>
                    <Text style={s.bullet}>• {b.text}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        )}

        {/* Projects */}
        {tailored.projects.length > 0 && (
          <View>
            <Text style={s.sectionHeader}>Projects</Text>
            {tailored.projects.map((proj, i) => (
              <View key={i} style={{ marginBottom: 8 }}>
                <View style={s.roleHeader}>
                  <Text style={s.roleTitle}>{proj.role || proj.company}</Text>
                  <Text style={s.roleDate}>{proj.date_range}</Text>
                </View>
                {proj.bullets.map((b, j) => (
                  <Text key={j} style={s.bullet}>• {b.text}</Text>
                ))}
              </View>
            ))}
          </View>
        )}

        {/* Skills */}
        {Object.keys(tailored.skills_section).length > 0 && (
          <View>
            <Text style={s.sectionHeader}>Skills</Text>
            {Object.entries(tailored.skills_section).map(([cat, skills]) => (
              <View key={cat} style={s.skillRow}>
                <Text style={s.skillCat}>{cat}:</Text>
                <Text style={s.skillVal}>{skills.join(", ")}</Text>
              </View>
            ))}
          </View>
        )}
      </Page>
    </Document>
  );
}

interface ButtonProps {
  tailored: TailoredResume;
  candidateName?: string;
}

export default function PDFDownloadButton({ tailored, candidateName }: ButtonProps) {
  return (
    <PDFDownloadLink
      document={<DeedyDocument tailored={tailored} candidateName={candidateName} />}
      fileName={`tailor-resume-${Date.now()}.pdf`}
    >
      {({ loading }) => (
        <button
          id="pdf-download-btn"
          disabled={loading}
          className="px-5 py-2.5 rounded-xl font-semibold text-sm transition-all disabled:opacity-50"
          style={{ background: "linear-gradient(135deg, #6366f1, #818cf8)", color: "#fff" }}
        >
          {loading ? "Rendering PDF…" : "⬇ Download Deedy PDF"}
        </button>
      )}
    </PDFDownloadLink>
  );
}
