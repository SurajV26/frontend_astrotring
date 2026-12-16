import { jsPDF } from "jspdf";
import ganeshUrl from "../assets/forecast-ganesh.svg?url";
import { monthlyReading } from "./monthlyReading";
import regularFont from "@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-400-normal.woff2?url";
import boldFont from "@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-600-normal.woff2?url";
import { astrologyName, forecastLabels, forecastMonthName } from "@/lib/forecastLanguage";

const ink = "#27223a";
const plum = "#3e2947";
const gold = "#956831";
const frame = "#c6a36f";
const light = "#fff9ec";
const pageWidth = 210;
const pageHeight = 297;
const margin = 24;
const columnWidth = pageWidth - margin * 2;
const bottom = 265;
const rasterScale = 7;
let fontRequest;

function normalized(text) {
  return String(text ?? "").replace(/[\u2010-\u2015]/g, "-").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, "...");
}

function needsUnicode(text) {
  return Array.from(normalized(text)).some((character) => character.codePointAt(0) > 255);
}

function loadFonts() {
  if (!fontRequest) {
    fontRequest = Promise.all([
      new FontFace("Forecast Hindi", `url(${regularFont})`, { weight: "400" }).load(),
      new FontFace("Forecast Hindi", `url(${boldFont})`, { weight: "600" }).load(),
    ]).then((faces) => faces.forEach((face) => document.fonts.add(face))).catch((error) => {
      fontRequest = undefined;
      throw error;
    });
  }
  return fontRequest;
}

function star(doc, x, y, size) {
  doc.lines([[size, size], [-size, size], [-size, -size], [size, -size]], x, y - size, [1, 1], "S", true);
}

function framePage(doc) {
  doc.setFillColor(light);
  doc.rect(0, 0, pageWidth, pageHeight, "F");
  constellation(doc, pageWidth / 2, pageHeight / 2);
  doc.setDrawColor(frame);
  doc.setLineWidth(0.5);
  doc.rect(10, 10, 190, 277);
  doc.setLineWidth(0.2);
  doc.rect(13, 13, 184, 271);
  for (const x of [16, 194]) {
    for (const y of [16, 281]) {
      star(doc, x, y, 2.8);
      doc.circle(x, y, 0.55, "S");
    }
  }
}

function constellation(doc, x, y) {
  doc.setDrawColor("#f4e8cf");
  doc.setLineWidth(0.35);
  for (const radius of [28, 44, 58]) doc.circle(x, y, radius);
  for (let step = 0; step < 12; step += 1) {
    const angle = step * Math.PI / 6;
    const dx = 2 * Math.cos(angle);
    const dy = 2 * Math.sin(angle);
    doc.line(x + dx * 22, y + dy * 22, x + dx * 27, y + dy * 27);
    doc.circle(x + dx * 17, y + dy * 17, 0.7);
  }
  star(doc, x, y, 16);
  star(doc, x, y, 8);
  star(doc, x - 74, y - 34, 4);
  star(doc, x + 74, y + 32, 4);
}

class ForecastPages {
  constructor(doc, report, language) {
    this.doc = doc;
    this.report = report;
    this.language = language;
    this.copy = forecastLabels(language);
  }

  page(title, first = false) {
    if (!first) this.doc.addPage();
    framePage(this.doc);
    this.y = 40;
    this.textAt("ASTROTRING.COM", margin, 23, { size: 9, bold: true, color: gold });
    if (!first) this.textAt(String(this.report.year), pageWidth - margin, 23, { size: 9, bold: true, color: gold, align: "right" });
    this.doc.setDrawColor(frame);
    this.doc.line(margin, 28, pageWidth - margin, 28);
    if (title) this.write(title, { size: 23, bold: true, color: plum, gap: 6 });
  }

  font(size, bold) {
    return `${bold ? 600 : 400} ${size * 0.3528 * rasterScale}px "Forecast Hindi", sans-serif`;
  }

  measure(text, size, bold) {
    if (!needsUnicode(text)) {
      this.doc.setFont("helvetica", bold ? "bold" : "normal");
      this.doc.setFontSize(size);
      return this.doc.getTextWidth(text);
    }
    this.measureCanvas ??= document.createElement("canvas");
    const ctx = this.measureCanvas.getContext("2d");
    ctx.font = this.font(size, bold);
    return ctx.measureText(text).width / rasterScale;
  }

  textAt(text, x, y, { size = 11, bold = false, color = ink, align = "left" } = {}) {
    if (!needsUnicode(text)) {
      this.doc.setFont("helvetica", bold ? "bold" : "normal");
      this.doc.setFontSize(size);
      this.doc.setTextColor(color);
      this.doc.text(text, x, y, { align, baseline: "middle" });
      return;
    }

    const width = this.measure(text, size, bold);
    this.lineCanvas ??= document.createElement("canvas");
    const canvas = this.lineCanvas;
    canvas.width = Math.ceil(width * rasterScale) + 8;
    canvas.height = Math.ceil(size * 0.68 * rasterScale);
    const ctx = canvas.getContext("2d");
    ctx.font = this.font(size, bold);
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(text, 4, canvas.height * 0.54);
    const offset = align === "right" ? width : align === "center" ? width / 2 : 0;
    const height = canvas.height / rasterScale;
    this.doc.addImage(canvas.toDataURL("image/png"), "PNG", x - offset - 4 / rasterScale, y - height / 2, canvas.width / rasterScale, height, undefined, "FAST");
  }

  lines(value, maxWidth, size, bold) {
    return normalized(value).split(/\r?\n/).flatMap((paragraph) => {
      let line = "";
      const lines = [];
      for (const word of paragraph.trim().split(/\s+/)) {
        if (line && this.measure(`${line} ${word}`, size, bold) > maxWidth) {
          lines.push(line);
          line = "";
        }
        if (this.measure(word, size, bold) > maxWidth) {
          const graphemes = new Intl.Segmenter(this.copy.locale, { granularity: "grapheme" }).segment(word);
          for (const { segment } of graphemes) {
            if (line && this.measure(line + segment, size, bold) > maxWidth) {
              lines.push(line);
              line = "";
            }
            line += segment;
          }
        } else {
          line = line ? `${line} ${word}` : word;
        }
      }
      lines.push(line);
      return lines;
    });
  }

  ensure(height) {
    if (this.y + height > bottom) this.page();
  }

  write(value, options = {}) {
    const { size = 11, bold = false, color = ink, gap = 4, align = "left", maxWidth = columnWidth } = options;
    const height = Math.max(5.5, size * 0.53);
    const x = align === "center" ? pageWidth / 2 : margin;
    for (const line of this.lines(value, maxWidth, size, bold)) {
      this.ensure(height);
      if (line) this.textAt(line, x, this.y, { size, bold, color, align });
      this.y += height;
    }
    this.y += gap;
  }

  paragraph(title, text) {
    this.ensure(20);
    this.write(title, { size: 13, bold: true, color: plum, gap: 2 });
    this.write(text);
  }

  footer() {
    const pages = this.doc.getNumberOfPages();
    for (let page = 1; page <= pages; page += 1) {
      this.doc.setPage(page);
      this.doc.setDrawColor(frame);
      this.doc.line(margin, 272, pageWidth - margin, 272);
      this.textAt(`${page} / ${pages}`, pageWidth - margin, 278, { size: 8, color: gold, align: "right" });
    }
  }
}

export async function createYearlyForecastPdf(report, onPage) {
  const language = report.language ?? "en";
  const { birth, chart, content, year } = report;
  if (language === "hi" || [birth.name, birth.place].some(needsUnicode)) await loadFonts();

  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true, putOnlyUsedFonts: true });
  doc.setProperties({ title: `${birth.name} ${forecastLabels(language).title} ${year}`, author: "ASTROTRING.COM" });
  if (report.created_at) doc.setCreationDate(new Date(report.created_at));
  const book = new ForecastPages(doc, report, language);
  const copy = book.copy;

  book.page(null, true);
  const ganesh = new Image();
  ganesh.src = ganeshUrl;
  await ganesh.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 960;
  canvas.getContext("2d").drawImage(ganesh, 0, 0, 960, 960);
  doc.addImage(canvas.toDataURL("image/png"), "PNG", 71, 41, 68, 68);
  book.y = 120;
  book.write(birth.name, { size: 20, color: gold, bold: true, align: "center", gap: 5 });
  book.write(copy.title, { size: 29, bold: true, color: plum, align: "center", maxWidth: 145, gap: 7 });
  book.write(String(year), { size: 22, bold: true, color: gold, align: "center", gap: 12 });
  book.write(copy.contents, { size: 11, bold: true, color: plum, align: "center" });
  book.write([copy.chart, copy.themesTitle, copy.months, ...(content.remedies?.length ? [copy.remedies] : [])].join("  ·  "), { size: 10, align: "center" });

  book.page(copy.overview);
  book.paragraph(copy.birth, `${birth.date}  |  ${birth.time}  |  ${birth.place}`);
  const chartFacts = Object.entries({ ...copy.chartLabels, nakshatra_lord: language === "hi" ? "नक्षत्र स्वामी" : "Nakshatra lord" }).filter(([key]) => chart[key]);
  if (chartFacts.length) {
    book.paragraph(copy.chart, chartFacts.map(([key, label]) => `${label}: ${astrologyName(chart[key], language)}`).join("  ·  "));
  }
  book.write(content.overview, { size: 12 });

  for (const [key, title] of Object.entries(copy.themes)) {
    book.ensure(34);
    book.paragraph(title, content.themes[key]);
  }

  for (const month of content.months) {
    book.page(null);
    book.y = 36;
    book.write(forecastMonthName(month.month, language), { size: 18, bold: true, color: plum, gap: 2 });
    if (month.title) book.write(month.title, { size: 13, bold: true, color: gold, gap: 2 });
    book.write(month.text, { size: 10, gap: 3 });
    const transit = report.transits?.find((entry) => entry.month === Number(month.month));
    const planets = transit?.planets?.filter((entry) => ["Jupiter", "Saturn", "Rahu", "Ketu"].includes(entry.planet));
    const hindi = language === "hi";
    if (transit?.events?.length) {
      const events = transit.events.slice(0, 4).map((event) => {
        const sign = astrologyName(event.sign, language);
        const change = event.from !== event.sign ? astrologyName(event.from, language) + " - " + sign :
          event.retrograde ? (hindi ? "वक्री" : "retrograde") : (hindi ? "मार्गी" : "direct");
        return `${event.date.slice(-2)}  ${astrologyName(event.planet, language)}  ·  ${change}`;
      });
      book.write(hindi ? "गोचर में प्रमुख बदलाव" : "Key transit changes", { size: 11, bold: true, color: gold, gap: 1 });
      book.write(events.join("     /     "), { size: 10 });
    } else if (planets?.length) {
      const summary = planets.map(({ planet, sign }) => `${astrologyName(planet, language)} - ${astrologyName(sign, language)}`).join("  ·  ");
      book.write(`${copy.transit} · ${transit.date} · ${summary}`, { size: 9, bold: true, color: gold, gap: 2 });
    }
    if (!month.career && month.action) book.write(month.action, { size: 10, bold: true });
    const reading = monthlyReading(month, transit, language, content.remedies);
    const sections = Object.entries(copy.monthly);
    sections.push(["action", hindi ? "वैदिक उपाय" : "Vedic Remedies"]);
    const width = 78;
    let rows;
    for (const size of [10.5, 10, 9.5, 9]) {
      rows = [];
      for (let offset = 0; offset < sections.length; offset += 2) {
        const cards = sections.slice(offset, offset + 2).map(([key, label]) => ({
          key, label, lines: book.lines(reading[key], width - 11, size),
        }));
        const spacing = size * 0.44;
        const height = 14 + Math.max(...cards.map(card => card.lines.length)) * spacing;
        rows.push({ cards, height, spacing, size });
      }
      if (rows.reduce((y, row) => y + row.height + 4, book.y) <= bottom) break;
    }
    for (const { cards, height, spacing, size } of rows) {
      if (book.y + height > bottom) book.page(forecastMonthName(month.month, language));
      cards.forEach(({ key, label, lines }, index) => {
        const x = margin + index * (width + 6);
        doc.setFillColor(key === "action" ? "#faebcc" : key === "opportunity" ? "#eaf3ec" : "#fffdf8");
        doc.setDrawColor("#e9d9bc");
        doc.roundedRect(x, book.y - 2, width, height, 2, 2, "FD");
        book.textAt(label, x + 5.5, book.y + 5, { size: 11, bold: true, color: plum });
        lines.forEach((line, i) => book.textAt(line, x + 5.5, book.y + 12 + i * spacing, { size }));
      });
      book.y += height + 4;
    }
    if (onPage) {
      onPage(Number(month.month));
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  if (content.remedies?.length) {
    book.page(copy.remedies);
    for (const remedy of content.remedies) book.paragraph(remedy.title, `${remedy.practice}\n${remedy.reason}`);
  }

  book.footer();
  return doc;
}

export async function createMarriageMatchPdf(summary) {
  if (needsUnicode(JSON.stringify(summary))) await loadFonts();
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  doc.setProperties({ title: "Marriage Match", author: "Astrotring" });
  const book = new ForecastPages(doc, { year: "Kundli Milan" }, "en");
  book.page("Marriage Match", true);
  book.write(summary.partners.map((partner) => partner.name).join(" & "), { size: 16, bold: true });
  book.paragraph("Compatibility score", [`${summary.score} / ${summary.maximum}`, summary.rating].filter(Boolean).join(" · "));
  for (const partner of summary.partners) {
    book.paragraph(`${partner.role} · ${partner.name}`, partner.details.map(([label, value]) => `${label}: ${value ?? "—"}`).join("\n"));
    book.paragraph("Dosha scores", partner.dosha.map(([label, value]) => `${label}: ${value ?? "—"}`).join("   ·   "));
  }
  if (summary.kootas.length || summary.porutham.length) {
    if (summary.kootas.length) {
      book.page("Ashtakoota");
      book.write(`${summary.score} of ${summary.maximum} points · ${(100 * summary.score / summary.maximum).toFixed(1)}%`, { color: gold, bold: true });
      for (const [label, value, meaning, facts, prompt] of summary.kootas) {
        book.ensure(33);
        book.write(`${label}   ·   ${value}`, { size: 12, bold: true, color: plum, gap: 1 });
        book.write([[meaning, facts].filter(Boolean).join("  ·  "), prompt].filter(Boolean).join("\n"), { size: 10 });
      }
    }
    if (summary.additional?.length || summary.porutham.length) {
      book.page("Porutham");
      for (const [title, rows] of [["Additional factors", summary.additional], ["South Indian Porutham", summary.porutham]]) {
        if (!rows?.length) continue;
        book.write(title, { size: 14, bold: true, color: plum });
        if (rows === summary.porutham && summary.south) book.write(`${summary.south.matched_count} / ${summary.south.total_porutham} matched · ${summary.south.percentage}% · ${summary.south.rating}`);
        for (const [label, value, meaning, facts] of rows) book.write([label, value, meaning, facts].filter(Boolean).join("  ·  "), { size: 10 });
      }
    }
  }
  return doc;
}
