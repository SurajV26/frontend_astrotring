import { jsPDF } from "jspdf";
import ganeshUrl from "../assets/forecast-ganesh.svg?url";
import regularUrl from "@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-400-normal.woff2?url";
import boldUrl from "@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-600-normal.woff2?url";

const ink = "#24243e", gold = "#a57334", bottom = 266, scale = 7;
let fontPromise;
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
  ]).then((faces) => faces.forEach((face) => document.fonts.add(face)));
  await fontPromise;
}

function measure(pdf, value, size, bold) {
  if (!hasUnicode(value)) {
    pdf.setFont("helvetica", bold ? "bold" : "normal"); pdf.setFontSize(size);
    return pdf.getTextWidth(String(value));
  }
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.font = `${bold ? 600 : 400} ${size * 0.3528 * scale}px "Deep Hindi", sans-serif`;
  return ctx.measureText(String(value)).width / scale;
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
const heading = (pdf, value, y, size = 17) => write(pdf, value, 23, y, 164, size, size * 0.48, true, "#442f4f") + 5;

async function ganeshImage() {
  const image = new Image(); image.src = ganeshUrl; await image.decode();
  const canvas = document.createElement("canvas"); canvas.width = 480; canvas.height = 480;
  canvas.getContext("2d").drawImage(image, 0, 0, 480, 480);
  return canvas.toDataURL("image/png");
}
function frame(pdf, report, page, language) {
  pdf.setFillColor("#fffaf0"); pdf.rect(0, 0, 210, 297, "F");
  pdf.setDrawColor("#f4e8d2"); pdf.setLineWidth(0.3);
  for (const radius of [27, 43, 58]) pdf.circle(105, 148, radius);
  pdf.setDrawColor("#c9a46a"); pdf.setLineWidth(0.45); pdf.rect(11, 11, 188, 275);
  pdf.setLineWidth(0.18); pdf.rect(14, 14, 182, 269);
  draw(pdf, "ASTROTRING.COM", 22, 24, 8, true, gold);
  draw(pdf, `${report.birth_snapshot?.name || "Your"} · ${language === "hi" ? "वैदिक रिपोर्ट" : "Deep Vedic Reports"}`, 188, 24, 8, true, gold, "right");
  pdf.line(22, 29, 188, 29); pdf.line(22, 273, 188, 273);
  draw(pdf, String(page), 188, 280, 7, false, gold, "right");
}

export async function createDeepVedicPdf(report, language = "en") {
  const content = language === "hi" ? report?.content_hi : report?.content;
  if (report?.status !== "ready" || content?.chapters?.length !== 10) throw new Error("The report is not ready yet.");
  if (language === "hi") await fonts();
  const copy = labels[language], pdf = new jsPDF({ unit: "mm", format: "a4" });
  const name = report.birth_snapshot?.name || "Your";
  frame(pdf, report, 1, language);
  pdf.addImage(await ganeshImage(), "PNG", 82, 48, 46, 46);
  let y = heading(pdf, language === "hi" ? hindiTitles[report.slug] || report.title : report.title, 119, 26);
  y = write(pdf, language === "hi" ? `${name} के लिए वैदिक ज्योतिष रिपोर्ट` : `A Deep Vedic Report prepared for ${name}`, 23, y + 3, 164, 14, 8);
  pdf.setDrawColor("#c9a46a"); pdf.line(59, y + 9, 151, y + 9);
  write(pdf, language === "hi" ? "आपकी जन्म कुंडली के अनुसार · दस विस्तृत अध्याय · व्यक्तिगत मार्गदर्शन" : "According to your birth chart · Ten detailed chapters · Personal guidance", 31, y + 24, 148, 10, 6);
  pdf.setFillColor("#fff1d8"); pdf.roundedRect(29, 185, 152, 76, 4, 4, "F");
  draw(pdf, copy.contents, 37, 197, 11, true, "#442f4f");
  content.chapters.forEach((chapter, index) => draw(pdf, `${String(index + 1).padStart(2, "0")}   ${clean(chapter.title)}`, 37, 205 + index * 5.2, 8.5));

  pdf.addPage(); frame(pdf, report, 2, language);
  y = heading(pdf, copy.overview, 46, 22);
  const birth = report.birth_snapshot || {}, chart = report.chart_snapshot || {};
  const fields = [name, birth.date, birth.time, birth.place, chart.ascendant, chart.moon_sign, chart.sun_sign, chart.nakshatra];
  fields.forEach((value, index) => { if (value) { draw(pdf, copy.fields[index], 23, y, 10, true, gold); y = write(pdf, value, 79, y, 106, 11, 6) + 8; } });
  y = Math.max(y + 8, 179); heading(pdf, copy.personal, y, 16);
  write(pdf, language === "hi" ? "आपकी जन्म कुंडली के अनुसार, आगे के अध्याय इस विषय से जुड़े गुण, जीवन के अनुभव और निर्णयों को समझाते हैं। हर अध्याय में कुंडली के संकेत और व्यावहारिक मार्गदर्शन दिया गया है।" : "According to your birth chart, the chapters ahead explore the strengths, patterns and choices connected with this topic. Each chapter explains the chart factors and offers practical guidance.", 23, y + 16, 164, 10, 6);

  let pageNumber = 2;
  content.chapters.forEach((chapter, index) => {
    pdf.addPage(); frame(pdf, report, ++pageNumber, language);
    y = heading(pdf, `${String(index + 1).padStart(2, "0")}  ${clean(chapter.title)}`, 45, 19);
    const nextPage = () => { pdf.addPage(); frame(pdf, report, ++pageNumber, language); y = heading(pdf, `${clean(chapter.title)} (${copy.continued})`, 44, 16); };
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
  return pdf.output("blob");
}
