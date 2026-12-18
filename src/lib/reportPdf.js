import { api } from "@/redux/baseApi";

// Saved reports use an owner-scoped ID. Guest matches exist only in this browser.
function guestSummary(summary) {
  const rows = (values = []) => values.map(([name, score, , facts]) => [name, score, facts ?? ""]);
  const partners = summary.partners.map(({ name, details, dosha, starNumber, signNumber }) => ({
    name, dosha, starNumber, signNumber,
    details: details.map(([key, value]) => [key, value == null ? null : String(value)]),
  }));
  return {
    partners, score: summary.score, maximum: summary.maximum, percentage: summary.percentage,
    rating: summary.rating, south: summary.south, beeja: summary.beeja, kshetra: summary.kshetra,
    kootas: rows(summary.kootas), additional: rows(summary.additional), porutham: rows(summary.porutham),
  };
}

export async function requestReportPdf(type, id, language, { summary, signal } = {}) {
  const guest = type === "marriage-matches" && !id;
  if (!guest && !id) throw new Error("Choose a report first.");
  for (let attempt = 0; ; attempt++) {
    try {
      const { data } = await api.request({
        method: guest ? "post" : "get",
        url: guest ? "/astrology/marriage-match/pdf" : `/user/astrology/${type}/${id}/pdf`,
        params: { language },
        data: guest ? { summary: guestSummary(summary) } : undefined,
        headers: { Accept: "application/pdf, application/json", "Content-Type": "application/json" },
        responseType: "blob", signal, timeout: 90000,
      });
      if (await data.slice(0, 5).text() !== "%PDF-") throw new Error("Invalid PDF");
      return data;
    } catch (error) {
      const status = error.response?.status;
      if (status === 503 && attempt < 2 && !signal?.aborted) {
        await new Promise(resolve => setTimeout(resolve, 3000 + Math.random() * 1000));
        continue;
      }
      if (status === 401) throw new Error("Please sign in again to view this PDF.");
      if (status === 409) throw new Error("This language is still being prepared. Please try again shortly.");
      if (status === 429 || status === 503) throw new Error("PDF service is busy. Please try again in a moment.");
      throw new Error("Could not open the PDF. Check your connection and try again.");
    }
  }
}

export function downloadReportPdf(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}
