import { jsPDF } from "jspdf";
import ganeshUrl from "../assets/forecast-ganesh.svg?url";

const WIDTH = 210;
const BOTTOM = 266;
const ink = "#24243e";
const gold = "#a57334";

function readerCopy(value) {
  return String(value ?? "")
    .replace(/\bsaved\b\s*/gi, "")
    .replace(/\b(?:in|from)\s+your\s+account\b/gi, "")
    .replace(/\s+([.,;:])/g, "$1");
}

async function ganeshImage() {
  const image = new Image();
  image.src = ganeshUrl;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 480;
  canvas.getContext("2d").drawImage(image, 0, 0, 480, 480);
  return canvas.toDataURL("image/png");
}

function frame(pdf, report, number) {
  pdf.setFillColor("#fffaf0");
  pdf.rect(0, 0, 210, 297, "F");
  pdf.setDrawColor("#f4e8d2");
  pdf.setLineWidth(0.3);
  for (const radius of [27, 43, 58]) pdf.circle(105, 148, radius);
  pdf.setDrawColor("#c9a46a");
  pdf.setLineWidth(0.45);
  pdf.rect(11, 11, 188, 275);
  pdf.setLineWidth(0.18);
  pdf.rect(14, 14, 182, 269);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8);
  pdf.setTextColor(gold);
  pdf.text("ASTROTRING.COM", 22, 24);
  pdf.text(`${report.birth_snapshot?.name || "Your"} · Deep Vedic Reports`, 188, 24, { align: "right" });
  pdf.line(22, 29, 188, 29);
  pdf.line(22, 273, 188, 273);
  pdf.setFontSize(7);
  pdf.text(String(number), 188, 280, { align: "right" });
}

function write(pdf, text, x, y, width = 166, size = 11, leading = 6) {
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(size);
  pdf.setTextColor(ink);
  const lines = pdf.splitTextToSize(String(text ?? ""), width);
  pdf.text(lines, x, y);
  return y + lines.length * leading;
}

function heading(pdf, text, y, size = 17) {
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(size);
  pdf.setTextColor("#442f4f");
  const lines = pdf.splitTextToSize(text, 164);
  pdf.text(lines, 23, y);
  return y + lines.length * (size * 0.43) + 5;
}

export async function createDeepVedicPdf(report) {
  if (report?.status !== "ready" || report?.content?.chapters?.length !== 10) throw new Error("The report is not ready yet.");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const name = report.birth_snapshot?.name || "Your";
  frame(pdf, report, 1);
  const symbol = await ganeshImage();
  pdf.addImage(symbol, "PNG", 82, 48, 46, 46);
  let y = heading(pdf, report.title, 119, 26);
  y = write(pdf, `A Deep Vedic Report prepared for ${name}`, 23, y + 3, 164, 14, 8);
  pdf.setDrawColor("#c9a46a");
  pdf.line(59, y + 9, 151, y + 9);
  write(pdf, "According to your birth chart · Ten detailed chapters · Personal guidance", 31, y + 24, 148, 10, 6);
  pdf.setFillColor("#fff1d8");
  pdf.roundedRect(29, 185, 152, 76, 4, 4, "F");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);
  pdf.setTextColor("#442f4f");
  pdf.text("Inside your report", 37, 197);
  report.content.chapters.forEach((chapter, index) => {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.5);
    pdf.setTextColor(ink);
    pdf.text(`${String(index + 1).padStart(2, "0")}   ${readerCopy(chapter.title)}`, 37, 205 + index * 5.2);
  });

  pdf.addPage();
  frame(pdf, report, 2);
  y = heading(pdf, "Your chart at a glance", 46, 22);
  const birth = report.birth_snapshot || {};
  const chart = report.chart_snapshot || {};
  for (const [label, value] of [
    ["Name", name], ["Birth date", birth.date], ["Birth time", birth.time], ["Birthplace", birth.place],
    ["Ascendant", chart.ascendant], ["Moon sign", chart.moon_sign], ["Sun sign", chart.sun_sign],
    ["Nakshatra", chart.nakshatra],
  ]) {
    if (!value) continue;
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.setTextColor(gold);
    pdf.text(label.toUpperCase(), 23, y);
    y = write(pdf, value, 79, y, 106, 11, 6) + 8;
  }
  y = Math.max(y + 8, 179);
  heading(pdf, "Your personal reading", y, 16);
  write(pdf, "According to your birth chart, the chapters ahead explore the strengths, patterns and choices connected with this topic. Each chapter explains the chart factors and offers practical guidance.", 23, y + 16, 164, 10, 6);

  let pageNumber = 2;
  report.content.chapters.forEach((chapter, index) => {
    pdf.addPage();
    pageNumber += 1;
    frame(pdf, report, pageNumber);
    y = heading(pdf, `${String(index + 1).padStart(2, "0")}  ${chapter.title}`, 45, 19);
    const nextPage = () => {
      pdf.addPage();
      pageNumber += 1;
      frame(pdf, report, pageNumber);
      y = heading(pdf, `${chapter.title} (continued)`, 44, 16);
    };
    const sectionTitle = (title) => {
      if (y + 18 > BOTTOM) nextPage();
      y = heading(pdf, title, y + 7, 13);
    };
    const paragraph = (text, size = 10.5) => {
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(size);
      pdf.setTextColor(ink);
      const lines = pdf.splitTextToSize(String(text ?? ""), 160);
      for (const line of lines) {
        if (y + 6 > BOTTOM) nextPage();
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(size);
        pdf.setTextColor(ink);
        pdf.text(line, 25, y);
        y += 5.8;
      }
      y += 4;
    };
    sectionTitle("What your birth chart shows");
    for (const evidence of chapter.evidence || []) {
      paragraph(`-  ${readerCopy(evidence)}`, 10);
    }
    sectionTitle("Your reading");
    for (const paragraph of readerCopy(chapter.reading).split(/\n\s*\n/)) {
      // Keep every line within the decorative border, even for a longer reading.
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10.5);
      for (const line of pdf.splitTextToSize(paragraph, 160)) {
        if (y + 6 > BOTTOM) nextPage();
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10.5);
        pdf.setTextColor(ink);
        pdf.text(line, 25, y);
        y += 5.8;
      }
      y += 6;
    }
    sectionTitle("Steps you can take");
    for (const suggestion of chapter.guidance || []) {
      paragraph(`-  ${readerCopy(suggestion)}`, 10);
    }
  });
  return pdf.output("blob");
}
