import { jsPDF } from "jspdf";
import { drawAstroGanesh, frameAstroPdfPage, pdfColors } from "./astroPdfTheme";
import regularUrl from "@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-400-normal.woff2?url";
import boldUrl from "@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-600-normal.woff2?url";

const { ink, gold, plum, frame } = pdfColors;
const bottom = 265, scale = 7;
let fontPromise;
let measureContext;
const measuredWidths = new Map();
const pdfCache = new Map();
const hindiTitles = {
  "career-mastery": "करियर और दशमांश विश्लेषण", "business-aptitude": "व्यवसाय और उद्यमिता विश्लेषण",
  "job-or-business": "नौकरी या अपना व्यवसाय", "government-career": "सरकारी सेवा और करियर",
  "marriage-destiny": "विवाह और नवांश विश्लेषण", "romantic-blueprint": "प्रेम और संबंधों की शैली",
  "ideal-partner": "जीवनसाथी के गुण", "spousal-bond": "वैवाहिक संबंध और विकास",
  "wealth-creation": "धन निर्माण और संसाधन", "dhana-yogas": "धन योग और समृद्धि",
  "personal-growth": "व्यक्तित्व और बौद्धिक विकास",
};
const labels = {
  en: { contents: "Inside your report", overview: "Your chart at a glance", personal: "Your personal reading", evidence: "What your birth chart shows", reading: "Your reading", steps: "Steps you can take", continued: "continued", fields: ["Name", "Birth date", "Birth time", "Birthplace", "Ascendant", "Moon sign", "Sun sign", "Nakshatra"] },
  hi: { contents: "इस रिपोर्ट में", overview: "आपकी जन्म कुंडली एक नज़र में", personal: "आपका व्यक्तिगत विश्लेषण", evidence: "आपकी जन्म कुंडली क्या बताती है", reading: "आपका विश्लेषण", steps: "आप क्या कर सकते हैं", continued: "जारी", fields: ["नाम", "जन्म तिथि", "जन्म समय", "जन्म स्थान", "लग्न", "चंद्र राशि", "सूर्य राशि", "नक्षत्र"] },
};
const clean = (value) => String(value ?? "").replace(/\bsaved\b\s*/gi, "").replace(/\b(?:in|from)\s+your\s+account\b/gi, "").replace(/\s+([.,;:])/g, "$1");
const hasUnicode = (value) => Array.from(String(value)).some((character) => character.codePointAt(0) > 255);

async function fonts() {
  fontPromise ??= Promise.all([
    new FontFace("Deep Hindi", `url(${regularUrl})`, { weight: "400" }).load(),
    new FontFace("Deep Hindi", `url(${boldUrl})`, { weight: "600" }).load(),
  ]).then((faces) => faces.forEach((face) => document.fonts.add(face))).catch((error) => {
    fontPromise = undefined;
    throw error;
  });
  await fontPromise;
}

function measure(pdf, value, size, bold) {
  const key = `${size}:${bold}:${value}`;
  if (measuredWidths.has(key)) return measuredWidths.get(key);
  let width;
  if (!hasUnicode(value)) {
    pdf.setFont("helvetica", bold ? "bold" : "normal"); pdf.setFontSize(size);
    width = pdf.getTextWidth(String(value));
  } else {
    measureContext ??= document.createElement("canvas").getContext("2d");
    measureContext.font = `${bold ? 600 : 400} ${size * 0.3528 * scale}px "Deep Hindi", sans-serif`;
    width = measureContext.measureText(String(value)).width / scale;
  }
  if (measuredWidths.size > 3000) measuredWidths.clear();
  measuredWidths.set(key, width);
  return width;
}

function draw(pdf, value, x, y, size = 10, bold = false, color = ink, align = "left") {
  const text = String(value ?? "");
  if (!hasUnicode(text)) {
    pdf.setFont("helvetica", bold ? "bold" : "normal"); pdf.setFontSize(size); pdf.setTextColor(color);
    pdf.text(text, x, y, { align }); return;
  }
  const width = measure(pdf, text, size, bold);
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width * scale) + 10;
  canvas.height = Math.ceil(size * scale * 0.65);
  const ctx = canvas.getContext("2d");
  ctx.font = `${bold ? 600 : 400} ${size * 0.3528 * scale}px "Deep Hindi", sans-serif`;
  ctx.textBaseline = "middle"; ctx.fillStyle = color; ctx.fillText(text, 5, canvas.height * 0.53);
  const offset = align === "right" ? width : align === "center" ? width / 2 : 0;
  pdf.addImage(canvas.toDataURL("image/png"), "PNG", x - offset - 5 / scale, y - canvas.height / scale * 0.65, canvas.width / scale, canvas.height / scale, undefined, "FAST");
}

function wrap(pdf, value, width, size, bold = false) {
  const lines = [];
  for (const block of String(value ?? "").split(/\r?\n/)) {
    let line = "";
    for (const word of block.trim().split(/\s+/)) {
      if (line && measure(pdf, `${line} ${word}`, size, bold) > width) { lines.push(line); line = word; }
      else line = line ? `${line} ${word}` : word;
    }
    lines.push(line);
  }
  return lines;
}
function write(pdf, value, x, y, width = 164, size = 11, leading = 6, bold = false, color = ink) {
  const lines = wrap(pdf, value, width, size, bold);
  lines.forEach((line, index) => draw(pdf, line, x, y + index * leading, size, bold, color));
  return y + lines.length * leading;
}
const heading = (pdf, value, y, size = 17) => write(pdf, value, 24, y, 162, size, size * 0.48, true, plum) + 5;
function drawFrame(pdf, report, language) {
  frameAstroPdfPage(pdf);
  draw(pdf, "ASTROTRING.COM", 24, 23, 9, true, gold);
  draw(pdf, `${report.birth_snapshot?.name || "Your"} · ${language === "hi" ? "वैदिक रिपोर्ट" : "Deep Vedic Reports"}`, 186, 23, 8, true, gold, "right");
  pdf.setDrawColor(frame);
  pdf.line(24, 28, 186, 28);
  pdf.line(24, 272, 186, 272);
}

export async function createDeepVedicPdf(report, language = "en") {
  const content = language === "hi" ? report?.content_hi : report?.content;
  if (report?.status !== "ready" || content?.chapters?.length !== 10) throw new Error("The report is not ready yet.");
  const cacheKey = `${report.id}:${language}`;
  if (report.id && pdfCache.has(cacheKey)) return pdfCache.get(cacheKey);
  if (language === "hi" || hasUnicode(JSON.stringify([report.birth_snapshot, content]))) await fonts();
  const copy = labels[language], pdf = new jsPDF({ unit: "mm", format: "a4", compress: true, putOnlyUsedFonts: true });
  pdf.setProperties({ title: `${report.birth_snapshot?.name || "Your"} ${report.title}`, author: "ASTROTRING.COM" });
  const name = report.birth_snapshot?.name || "Your";
  drawFrame(pdf, report, language);
  await drawAstroGanesh(pdf, 41, 68);
  draw(pdf, name, 105, 124, 20, true, gold, "center");
  let y = 139;
  for (const line of wrap(pdf, language === "hi" ? hindiTitles[report.slug] || report.title : report.title, 150, 24, true)) {
    draw(pdf, line, 105, y, 24, true, plum, "center");
    y += 11;
  }
  draw(pdf, language === "hi" ? "व्यक्तिगत वैदिक रिपोर्ट" : "Personalized Deep Vedic Report", 105, y + 3, 12, true, gold, "center");
  pdf.setDrawColor(frame); pdf.line(60, y + 12, 150, y + 12);
  draw(pdf, copy.contents, 105, y + 23, 11, true, plum, "center");
  content.chapters.forEach((chapter, index) => {
    const column = index < 5 ? 0 : 1;
    const row = index % 5;
    write(pdf, `${String(index + 1).padStart(2, "0")}  ${clean(chapter.title)}`, column ? 110 : 29, y + 34 + row * 14, 72, 8.5, 4.5);
  });

  pdf.addPage(); drawFrame(pdf, report, language);
  y = heading(pdf, copy.overview, 46, 22);
  const birth = report.birth_snapshot || {}, chart = report.chart_snapshot || {};
  const fields = [name, birth.date, birth.time, birth.place, chart.ascendant, chart.moon_sign, chart.sun_sign, chart.nakshatra];
  fields.forEach((value, index) => { if (value) { draw(pdf, copy.fields[index], 23, y, 10, true, gold); y = write(pdf, value, 79, y, 106, 11, 6) + 8; } });
  y = Math.max(y + 8, 179); heading(pdf, copy.personal, y, 16);
  write(pdf, language === "hi" ? "आपकी जन्म कुंडली के अनुसार, आगे के अध्याय इस विषय से जुड़े गुण, जीवन के अनुभव और निर्णयों को समझाते हैं। हर अध्याय में कुंडली के संकेत और व्यावहारिक मार्गदर्शन दिया गया है।" : "According to your birth chart, the chapters ahead explore the strengths, patterns and choices connected with this topic. Each chapter explains the chart factors and offers practical guidance.", 23, y + 16, 164, 10, 6);

  content.chapters.forEach((chapter, index) => {
    pdf.addPage(); drawFrame(pdf, report, language);
    y = heading(pdf, `${String(index + 1).padStart(2, "0")}  ${clean(chapter.title)}`, 45, 19);
    const nextPage = () => { pdf.addPage(); drawFrame(pdf, report, language); y = heading(pdf, `${clean(chapter.title)} (${copy.continued})`, 44, 16); };
    const section = (title) => { if (y + 18 > bottom) nextPage(); y = heading(pdf, title, y + 7, 13); };
    const paragraph = (value, size = 10.5) => {
      for (const line of wrap(pdf, clean(value), 160, size)) {
        if (y + 6 > bottom) nextPage();
        draw(pdf, line, 25, y, size); y += 5.8;
      }
      y += 4;
    };
    section(copy.evidence);
    for (const evidence of chapter.evidence || []) paragraph(`-  ${evidence}`, 10);
    section(copy.reading);
    for (const part of String(chapter.reading).split(/\n\s*\n/)) paragraph(part);
    section(copy.steps);
    for (const suggestion of chapter.guidance || []) paragraph(`-  ${suggestion}`, 10);
  });
  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    pdf.setPage(page);
    draw(pdf, `${page} / ${pages}`, 186, 278, 8, false, gold, "right");
  }
  const blob = pdf.output("blob");
  if (report.id) {
    if (pdfCache.size >= 6) pdfCache.delete(pdfCache.keys().next().value);
    pdfCache.set(cacheKey, blob);
  }
  return blob;
}
