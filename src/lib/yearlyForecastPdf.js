import { jsPDF } from "jspdf";
import { gunaReading, doshaReading } from "./marriageMatchResult";
import { hindiFactor, hindiTerm } from "./matchHindi";
import ganeshUrl from "../assets/forecast-ganesh.svg?url";
import { monthlyReading } from "./monthlyReading";
import regularFont from "@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-400-normal.woff2?url";
import boldFont from "@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-600-normal.woff2?url";
import {
  astrologyName,
  forecastLabels,
  forecastMonthName,
} from "@/lib/forecastLanguage";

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
  return String(text ?? "")
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...");
}

function needsUnicode(text) {
  return Array.from(normalized(text)).some(
    (character) => character.codePointAt(0) > 255,
  );
}

function loadFonts() {
  if (!fontRequest) {
    fontRequest = Promise.all([
      new FontFace("Forecast Hindi", `url(${regularFont})`, {
        weight: "400",
      }).load(),
      new FontFace("Forecast Hindi", `url(${boldFont})`, {
        weight: "600",
      }).load(),
    ])
      .then((faces) => faces.forEach((face) => document.fonts.add(face)))
      .catch((error) => {
        fontRequest = undefined;
        throw error;
      });
  }
  return fontRequest;
}

function star(doc, x, y, size) {
  doc.lines(
    [
      [size, size],
      [-size, size],
      [-size, -size],
      [size, -size],
    ],
    x,
    y - size,
    [1, 1],
    "S",
    true,
  );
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
}

function constellation(doc, x, y) {
  doc.setDrawColor("#f4e8cf");
  doc.setLineWidth(0.35);
  for (const radius of [28, 44, 58]) doc.circle(x, y, radius);
  for (let step = 0; step < 12; step += 1) {
    const angle = (step * Math.PI) / 6;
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
    this.textAt("ASTROTRING.COM", margin, 23, {
      size: 9,
      bold: true,
      color: gold,
    });
    const heading = this.report.birth
      ? `${this.report.birth.name} ${this.copy.title} ${this.report.year}`
      : String(this.report.year);
    const size = Math.max(
      7,
      Math.min(9, (9 * 118) / this.measure(heading, 9, true)),
    );
    const lines = this.lines(heading, 118, size, true);
    lines.forEach((line, index) =>
      this.textAt(
        line,
        pageWidth - margin,
        23 + (index - (lines.length - 1) / 2) * 3.2,
        { size, bold: true, color: gold, align: "right" },
      ),
    );
    this.doc.setDrawColor(frame);
    this.doc.line(margin, 28, pageWidth - margin, 28);
    if (title) this.write(title, { size: 23, bold: true, color: plum, gap: 6 });
  }

  font(size, bold) {
    return `${bold ? 600 : 400} ${
      size * 0.3528 * rasterScale
    }px "Forecast Hindi", sans-serif`;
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

  textAt(
    text,
    x,
    y,
    { size = 11, bold = false, color = ink, align = "left" } = {},
  ) {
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
    const offset =
      align === "right" ? width : align === "center" ? width / 2 : 0;
    const height = canvas.height / rasterScale;
    this.doc.addImage(
      canvas.toDataURL("image/png"),
      "PNG",
      x - offset - 4 / rasterScale,
      y - height / 2,
      canvas.width / rasterScale,
      height,
      undefined,
      "FAST",
    );
  }

  lines(value, maxWidth, size, bold) {
    return normalized(value)
      .split(/\r?\n/)
      .flatMap((paragraph) => {
        let line = "";
        const lines = [];
        for (const word of paragraph.trim().split(/\s+/)) {
          if (line && this.measure(`${line} ${word}`, size, bold) > maxWidth) {
            lines.push(line);
            line = "";
          }
          if (this.measure(word, size, bold) > maxWidth) {
            const graphemes = new Intl.Segmenter(this.copy.locale, {
              granularity: "grapheme",
            }).segment(word);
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
    const {
      size = 11,
      bold = false,
      color = ink,
      gap = 4,
      align = "left",
      maxWidth = columnWidth,
    } = options;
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
      this.textAt(`${page} / ${pages}`, pageWidth - margin, 278, {
        size: 8,
        color: gold,
        align: "right",
      });
    }
  }
}

async function drawGanesh(doc, top, size) {
  const ganesh = new Image();
  ganesh.src = ganeshUrl;
  await ganesh.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 960;
  canvas.getContext("2d").drawImage(ganesh, 0, 0, 960, 960);
  doc.addImage(canvas.toDataURL("image/png"), "PNG", (pageWidth - size) / 2, top, size, size);
}

export async function createYearlyForecastPdf(report, onPage) {
  const language = report.language ?? "en";
  const { birth, chart, content, year } = report;
  if (language === "hi" || [birth.name, birth.place].some(needsUnicode))
    await loadFonts();

  const doc = new jsPDF({
    unit: "mm",
    format: "a4",
    compress: true,
    putOnlyUsedFonts: true,
  });
  doc.setProperties({
    title: `${birth.name} ${forecastLabels(language).title} ${year}`,
    author: "ASTROTRING.COM",
  });
  if (report.created_at) doc.setCreationDate(new Date(report.created_at));
  const book = new ForecastPages(doc, report, language);
  const copy = book.copy;

  book.page(null, true);
  await drawGanesh(doc, 41, 68);
  book.y = 120;
  book.write(birth.name, {
    size: 20,
    color: gold,
    bold: true,
    align: "center",
    gap: 5,
  });
  book.write(copy.title, {
    size: 29,
    bold: true,
    color: plum,
    align: "center",
    maxWidth: 145,
    gap: 7,
  });
  book.write(String(year), {
    size: 22,
    bold: true,
    color: gold,
    align: "center",
    gap: 12,
  });
  book.write(copy.contents, {
    size: 11,
    bold: true,
    color: plum,
    align: "center",
  });
  book.write(
    [
      copy.chart,
      copy.themesTitle,
      copy.months,
      ...(content.remedies?.length ? [copy.remedies] : []),
    ].join("  ·  "),
    { size: 10, align: "center" },
  );

  book.page(copy.overview);
  book.paragraph(
    copy.birth,
    `${birth.date}  |  ${birth.time}  |  ${birth.place}`,
  );
  const chartFacts = Object.entries({
    ...copy.chartLabels,
    nakshatra_lord: language === "hi" ? "नक्षत्र स्वामी" : "Nakshatra lord",
  }).filter(([key]) => chart[key]);
  if (chartFacts.length) {
    book.paragraph(
      copy.chart,
      chartFacts
        .map(
          ([key, label]) => `${label}: ${astrologyName(chart[key], language)}`,
        )
        .join("  ·  "),
    );
  }
  book.write(content.overview, { size: 12 });

  for (const [key, title] of Object.entries(copy.themes)) {
    book.ensure(34);
    book.paragraph(title, content.themes[key]);
  }

  for (const month of content.months) {
    book.page(null);
    book.y = 36;
    book.write(forecastMonthName(month.month, language), {
      size: 18,
      bold: true,
      color: plum,
      gap: 2,
    });
    if (month.title)
      book.write(month.title, { size: 13, bold: true, color: gold, gap: 2 });
    book.write(month.text, { size: 10, gap: 3 });
    const transit = report.transits?.find(
      (entry) => entry.month === Number(month.month),
    );
    const planets = transit?.planets?.filter((entry) =>
      ["Jupiter", "Saturn", "Rahu", "Ketu"].includes(entry.planet),
    );
    const hindi = language === "hi";
    if (transit?.events?.length) {
      const events = transit.events.slice(0, 4).map((event) => {
        const sign = astrologyName(event.sign, language);
        const change =
          event.from !== event.sign
            ? astrologyName(event.from, language) + " - " + sign
            : event.retrograde
            ? hindi
              ? "वक्री"
              : "retrograde"
            : hindi
            ? "मार्गी"
            : "direct";
        return `${event.date.slice(-2)}  ${astrologyName(
          event.planet,
          language,
        )}  ·  ${change}`;
      });
      book.write(hindi ? "गोचर में प्रमुख बदलाव" : "Key transit changes", {
        size: 11,
        bold: true,
        color: gold,
        gap: 1,
      });
      book.write(events.join("     /     "), { size: 10 });
    } else if (planets?.length) {
      const summary = planets
        .map(
          ({ planet, sign }) =>
            `${astrologyName(planet, language)} - ${astrologyName(
              sign,
              language,
            )}`,
        )
        .join("  ·  ");
      book.write(`${copy.transit} · ${transit.date} · ${summary}`, {
        size: 9,
        bold: true,
        color: gold,
        gap: 2,
      });
    }
    if (!month.career && month.action)
      book.write(month.action, { size: 10, bold: true });
    const reading = monthlyReading(month, transit, language, content.remedies);
    const sections = Object.entries(copy.monthly);
    sections.push(["action", hindi ? "वैदिक उपाय" : "Vedic Remedies"]);
    const width = 78;
    let rows;
    for (const size of [10.5, 10, 9.5, 9]) {
      rows = [];
      for (let offset = 0; offset < sections.length; offset += 2) {
        const cards = sections
          .slice(offset, offset + 2)
          .map(([key, label]) => ({
            key,
            label,
            lines: book.lines(reading[key], width - 11, size),
          }));
        const spacing = size * 0.44;
        const height =
          14 + Math.max(...cards.map((card) => card.lines.length)) * spacing;
        rows.push({ cards, height, spacing, size });
      }
      if (rows.reduce((y, row) => y + row.height + 4, book.y) <= bottom) break;
    }
    const free =
      bottom - book.y - rows.reduce((sum, row) => sum + row.height + 4, 0);
    const extra = Math.max(0, free / rows.length);
    for (const { cards, height: minimum, spacing, size } of rows) {
      const height = minimum + extra;
      if (book.y + height > bottom)
        book.page(forecastMonthName(month.month, language));
      cards.forEach(({ key, label, lines }, index) => {
        const x = margin + index * (width + 6);
        doc.setFillColor(
          key === "action"
            ? "#faebcc"
            : key === "opportunity"
            ? "#eaf3ec"
            : "#fffdf8",
        );
        doc.setDrawColor("#e9d9bc");
        doc.roundedRect(x, book.y - 2, width, height, 2, 2, "FD");
        const top = book.y + (height - 14 - lines.length * spacing) / 2;
        book.textAt(label, x + 5.5, top + 5, {
          size: 11,
          bold: true,
          color: plum,
        });
        lines.forEach((line, i) =>
          book.textAt(line, x + 5.5, top + 12 + i * spacing, { size }),
        );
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
    for (const remedy of content.remedies)
      book.paragraph(remedy.title, `${remedy.practice}\n${remedy.reason}`);
  }

  book.footer();
  return doc;
}

export async function createMarriageMatchPdf(summary, language = "en") {
  const hi = language === "hi";
  if (hi || needsUnicode(JSON.stringify(summary))) await loadFonts();
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const title = hi ? "कुंडली मिलान" : "Marriage Match";
  const names = summary.partners.map((p) => p.name).join(" - ");
  doc.setProperties({ title: names + " · " + title, author: "ASTROTRING.COM" });
  const book = new ForecastPages(doc, { year: title }, language);
  const term = (value) => (hi ? hindiTerm(value) : value);
  const reading = gunaReading(summary.kootas);
  const percent = summary.percentage != null ? summary.percentage + "%" : summary.maximum
    ? ((100 * summary.score) / summary.maximum).toFixed(1) + "%"
    : "";
  const section = (label, parts) => {
    const lines = parts.filter(Boolean);
    const height = lines.reduce(
      (total, line) =>
        total + book.lines(line, columnWidth, 11, false).length * 5.83 + 2,
      16,
    );
    book.ensure(Math.min(height, 210));
    book.write(label, { size: 13, bold: true, color: plum, gap: 2 });
    for (const line of lines) book.write(line, { gap: 2 });
    book.y += 3;
  };
  book.page(null, true);
  await drawGanesh(doc, 33, 50);
  const center = { bold: true, align: "center" };
  book.y = 90;
  book.write(title, { ...center, size: 17, color: gold, gap: 3 });
  let nameSize = 25;
  while (nameSize > 10 && book.lines(names, 158, nameSize, true).length > 2) nameSize--;
  book.write(names, { ...center, size: nameSize, color: plum, maxWidth: 158, gap: 5 });
  const top = book.y;
  doc.setFillColor("#fff0cd");
  doc.setDrawColor(frame);
  doc.roundedRect(margin, top, columnWidth, 39, 4, 4, "FD");
  book.textAt(hi ? "अष्टकूट गुण मिलान" : "Ashtakoota Guna Points", 105, top + 7, { ...center, size: 12, color: gold });
  book.textAt(`${summary.score} / ${summary.maximum}`, 105, top + 19, { ...center, size: 26, color: plum });
  book.textAt([percent, term(summary.rating)].filter(Boolean).join("  ·  "), 105, top + 31, { ...center, size: 12 });
  book.y = top + 47;
  book.write(hi
    ? "आठ कूटों के अलग-अलग अंक जोड़कर कुल गुण बनते हैं। कम अंक वाले विषयों पर शांति से बात करें।"
    : "The eight scores below add up to your Guna points. Use the lower scores to start a conversation about what matters to you both.", { size: 10, align: "center", gap: 5 });
  for (const [level, label] of [
    ["Full", hi ? "पूरे अंक" : "Full points"],
    ["Partial", hi ? "आंशिक मेल" : "Partial match"],
    ["Review", hi ? "ध्यान देने योग्य विषय" : "Areas to explore together"],
  ]) {
    const items = reading.flatMap((item, i) =>
      item.level === level
        ? [
            (hi ? hindiFactor(summary.kootas[i])[0] : item.name) +
              " (" +
              item.score +
              ")",
          ]
        : [],
    );
    if (items.length) {
      book.ensure(18);
      book.write(label, { size: 11, bold: true, color: gold, gap: 1 });
      book.write(items.join("  ·  "), { size: 10, gap: 4 });
    }
  }
  const south = summary.south;
  const southScore =
    south &&
    [
      `${south.matched_count} / ${south.total_porutham}`,
      south.percentage != null && south.percentage + "%",
      term(south.rating),
    ]
      .filter(Boolean)
      .join("  ·  ");
  if (south)
    section(hi ? "दक्षिण भारतीय मिलान" : "South Indian match", [
      southScore,
      hi
        ? "पोरुतम की गिनती अलग होती है। इसे गुणों में नहीं जोड़ा जाता।"
        : "Porutham counts the checks that match. It is separate from the Guna score.",
    ]);
  book.page(hi ? "दोनों जन्म कुंडलियाँ" : "Your birth charts");
  book.write(hi ? "राशि जन्म के समय चंद्रमा की स्थिति बताती है। नक्षत्र आकाश के 27 भागों में से एक है। हर नक्षत्र के चार चरण होते हैं। ये क्रमांक हैं, मिलान के अंक नहीं।" :
    "Your Rashi is the sign the Moon occupied at birth. Your Nakshatra shows which of 27 smaller sections the Moon was in. Each Nakshatra has four parts called Padas. These numbers show positions, not points.");
  for (const partner of summary.partners) {
    section(
      term(partner.role) + " · " + partner.name,
      partner.details.map(
        ([label, value]) =>
          term(label) +
          "  ·  " +
          (["Rashi", "Nakshatra"].includes(label)
            ? astrologyName(term(value ?? "—"), language)
            : value ?? "—") +
          (label === "Rashi" && partner.signNumber ? ` (${partner.signNumber}/12)` : "") +
          (label === "Nakshatra" && partner.starNumber ? ` (${partner.starNumber}/27)` : ""),
      ),
    );
  }
  if (summary.beeja || summary.kshetra) {
    section(hi ? "बीज राशि और क्षेत्र राशि" : "Beeja Rashi and Kshetra Rashi", [
      [summary.beeja && (hi ? "बीज राशि · " : "Beeja Rashi · ") + term(summary.beeja),
       summary.kshetra && (hi ? "क्षेत्र राशि · " : "Kshetra Rashi · ") + term(summary.kshetra)].filter(Boolean).join("    /    "),
      hi ? "परंपरा में ये परिवार और संतान से जुड़े दो अलग संकेत हैं। इनसे गर्भधारण या स्वास्थ्य का निष्कर्ष नहीं निकाला जा सकता।" :
        "These are separate traditional signs used when discussing family life. They do not tell you whether you can have children or predict anyone's health.",
    ]);
  }
  book.page(hi ? "ग्रह दोष की तुलना" : "Understanding the Dosha scores");
  for (const partner of summary.partners) {
    book.write(partner.name, { bold: true, color: gold, size: 14 });
    section(hi ? "ग्रहों के दोष अंक" : "Planet scores", [
      partner.dosha
        .map(([label, value]) => term(label) + " " + (value ?? "—"))
        .join("   /   "),
      doshaReading(partner, language),
    ]);
  }
  const planetNotes = [
    ["Sun", "Respect and recognition. When a decision affects both families, ask each other whose views need to be heard.", "सम्मान और पहचान। दोनों परिवारों से जुड़े निर्णय में पहले तय करें कि किन लोगों की राय लेनी है।"],
    ["Mars", "How you handle strong feelings. If a conversation gets heated, decide when to pause and when to return to it.", "तेज़ भावनाएँ और मतभेद। बहस बढ़ने पर थोड़ी देर रुकें और तय करें कि बात कब पूरी करेंगे।"],
    ["Saturn", "Patience and shared duties. Talk about how you would divide everyday work during a busy week.", "धैर्य और ज़िम्मेदारी। व्यस्त दिनों में घर के काम और देखभाल की ज़िम्मेदारियाँ कैसे बाँटेंगे?"],
    ["Rahu–Ketu", "Changes and expectations. Discuss how you would handle a sudden move, a new job or a change of plans.", "बदलाव और अपेक्षाएँ। नौकरी या रहने की जगह अचानक बदलने पर आप एक दूसरे की मदद कैसे करेंगे?"],
  ];
  for (const [planet, english, hindi] of planetNotes) {
    const comparison = summary.partners.map(p => term(p.role) + " " + (p.dosha.find(([name]) => name === planet)?.[1] ?? "—"));
    section(term(planet) + "   ·   " + comparison.join("   /   "), [hi ? hindi : english]);
  }
  book.write(
    hi
      ? "दोष अंक दोनों कुंडलियों के लिए अलग हैं। इन्हें गुणों में से घटाया नहीं जाता।"
      : "Dosha points describe each birth chart separately. They are not deducted from your Guna score.",
  );
  const checks = {
    Mahendra: ["How would you support each other when family duties grow?", "परिवार की जिम्मेदारियाँ बढ़ने पर आप एक दूसरे की मदद कैसे करेंगे?"],
    Vedha: ["This checks a traditional pairing of birth stars. Talk about what tends to interrupt your plans and how you can handle it together.", "इसमें जन्म नक्षत्रों के बीच पारंपरिक बाधा देखी जाती है। योजनाओं में रुकावट आए तो मिलकर कैसे संभालेंगे?"],
    Rajju: ["The body-part names describe star groups. They are symbolic and do not predict lifespan.", "शरीर के अंगों के नाम नक्षत्र समूहों के प्रतीक हैं। इनसे जीवन की अवधि तय नहीं होती।"],
    "Stree Deergha": ["This compares the distance between birth stars. Ask what helps each partner feel secure at home.", "इसमें नक्षत्रों के बीच की दूरी देखी जाती है। घर में सुरक्षित महसूस करने के लिए दोनों को क्या चाहिए?"],
    Dina: ["Compare your daily schedules and choose a regular time to spend together.", "अपनी दिनचर्या देखकर साथ समय बिताने की आदत बनाएं।"],
    Gana: ["When one person needs quiet and the other wants to talk, agree on a time to reconnect.", "अगर एक को शांति और दूसरे को बातचीत चाहिए तो दोबारा बात करने का समय तय करें।"],
    Yoni: ["Ask how each of you prefers to show affection and what feels comfortable.", "स्नेह जताने के तरीकों और आपसी सहजता पर खुलकर बात करें।"],
    Rashi: ["Discuss the kind of home you want and how you will plan for shared expenses.", "अपने भावी घर और साझा खर्चों की योजना पर चर्चा करें।"],
    "Graha Maitri": ["When opinions differ, try describing each other's point of view before deciding.", "राय अलग हो तो निर्णय से पहले एक दूसरे का पक्ष अपने शब्दों में समझें।"],
    Vashya: ["Choose which decisions to make together and where each person needs independence.", "तय करें कि कौन से निर्णय साथ लेने हैं और कहाँ अपनी पसंद की आज़ादी चाहिए।"],
  };
  for (const [rows, heading, isGuna] of [
    [
      summary.kootas,
      hi ? "आठ कूटों का अर्थ" : "The eight areas of your match",
      true,
    ],
    [
      summary.additional,
      hi ? "अन्य चार पहलू" : "Four additional checks",
      false,
    ],
    [summary.porutham, hi ? "दस पोरुतम" : "The ten Porutham checks", false],
  ]) {
    if (!rows?.length) continue;
    book.page(heading);
    if (rows === summary.additional) book.write(hi ? "ये चार जाँच 36 गुणों से अलग हैं। पोरुतम में भी इनके नाम आते हैं। इन्हें दो बार न जोड़ें।" : "These four checks sit outside the 36 Guna points. They also appear in Porutham, so count them only once.");
    if (rows === summary.porutham && southScore) {
      book.write(southScore, { bold: true, color: gold });
      book.write(hi ? "अष्टकूट में हर कूट का भार अलग है। पोरुतम में सफल जाँचों की गिनती होती है। इसलिए दोनों के प्रतिशत अलग हो सकते हैं।" :
        "Ashtakoota gives each area a different weight. Porutham counts how many checks match. The same pair can have very different percentages in these two systems.");
      if (typeof south.minimum_porutham_satisfied === "boolean") {
        book.write(south.minimum_porutham_satisfied
          ? (hi ? "न्यूनतम पोरुतम शर्त पूरी हुई।" : "The minimum Porutham condition is met.")
          : (hi ? "न्यूनतम पोरुतम शर्त पूरी नहीं हुई। यह कुल संख्या से अलग जाँच है।" : "The minimum Porutham condition is not met. This is a separate check from the total number of matches."), { bold: true });
      }
    }
    rows.forEach((row, index) => {
      const item = isGuna ? reading[index] : null;
      const [name, score, meaning, facts, advice, prompt] = hi
        ? hindiFactor(row, item?.level)
        : [row[0], row[1], row[2], row[3], item?.advice, row[4]];
      const points = [
        meaning,
        facts,
        !isGuna && checks[row[0]]?.[hi ? 1 : 0],
        isGuna && item.max > 0 && (hi
          ? `इस कूट में ${item.max} में से ${item.points} गुण मिले। कुल ${summary.maximum} गुणों में इसका हिस्सा ${item.max} है।`
          : `This area carries ${item.max} of the ${summary.maximum} possible points. It adds ${item.points} to your total of ${summary.score}.`),
        advice,
        prompt !== advice && prompt,
      ].filter(Boolean).map(text => book.lines(text, columnWidth - 7, 11, false));
      const height = points.reduce((sum, lines) => sum + lines.length * 6 + 2, 19);
      if (book.y + height > bottom) book.page(heading);
      const label = `${index + 1}.  ${name}`;
      const mark = isGuna ? score + (hi ? " अंक" : " points") : score;
      doc.setFillColor("#faebcc");
      doc.roundedRect(margin, book.y - 4, columnWidth, 11, 2, 2, "F");
      book.textAt(label, margin + 4, book.y + 1.5, { size: 12, bold: true, color: plum });
      book.textAt(mark, pageWidth - margin - 4, book.y + 1.5, { size: 11, bold: true, color: gold, align: "right" });
      book.y += 13;
      for (const lines of points) {
        doc.setFillColor(gold);
        doc.circle(margin + 2, book.y, 0.8, "F");
        for (const line of lines) {
          book.textAt(line, margin + 7, book.y);
          book.y += 6;
        }
        book.y += 2;
      }
      book.y += 6;
    });
  }
  book.footer();
  return doc;
}
