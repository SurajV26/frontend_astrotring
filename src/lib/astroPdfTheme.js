import ganeshUrl from "../assets/forecast-ganesh.svg?url";

export const pdfColors = {
  ink: "#27223a",
  plum: "#3e2947",
  gold: "#956831",
  frame: "#c6a36f",
  light: "#fff9ec",
};

function star(doc, x, y, size) {
  doc.lines([[size, size], [-size, size], [-size, -size], [size, -size]], x, y - size, [1, 1], "S", true);
}

export function frameAstroPdfPage(doc) {
  doc.setFillColor(pdfColors.light);
  doc.rect(0, 0, 210, 297, "F");
  doc.setDrawColor("#f4e8cf");
  doc.setLineWidth(0.35);
  const x = 105, y = 148.5;
  for (const radius of [28, 44, 58]) doc.circle(x, y, radius);
  for (let step = 0; step < 12; step += 1) {
    const angle = (step * Math.PI) / 6;
    const dx = 2 * Math.cos(angle), dy = 2 * Math.sin(angle);
    doc.line(x + dx * 22, y + dy * 22, x + dx * 27, y + dy * 27);
    doc.circle(x + dx * 17, y + dy * 17, 0.7);
  }
  star(doc, x, y, 16);
  star(doc, x, y, 8);
  star(doc, x - 74, y - 34, 4);
  star(doc, x + 74, y + 32, 4);
  doc.setDrawColor(pdfColors.frame);
  doc.setLineWidth(0.5);
  doc.rect(10, 10, 190, 277);
  doc.setLineWidth(0.2);
  doc.rect(13, 13, 184, 271);
}

let ganeshPromise;
async function ganeshPng() {
  ganeshPromise ??= (async () => {
    const image = new Image();
    image.src = ganeshUrl;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 640;
    canvas.getContext("2d").drawImage(image, 0, 0, 640, 640);
    return canvas.toDataURL("image/png");
  })().catch((error) => { ganeshPromise = undefined; throw error; });
  return ganeshPromise;
}

export async function drawAstroGanesh(doc, top, size) {
  doc.addImage(await ganeshPng(), "PNG", (210 - size) / 2, top, size, size, "astrotring-ganesh", "FAST");
}
