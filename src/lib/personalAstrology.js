import { api } from "@/redux/baseApi";

const basePath = "/user/astrology";
const jsonHeaders = { Accept: "application/json", "Content-Type": "application/json" };

export async function fetchAstrology(path, { signal, params } = {}) {
  const response = await api.get(`${basePath}/${path}`, { signal, params, headers: jsonHeaders, timeout: 20000 });
  return response.data;
}

export async function createAstrology(path, payload = {}) {
  const response = await api.post(`${basePath}/${path}`, payload, { headers: jsonHeaders, timeout: 145000 });
  return response.data.data;
}

export async function fetchBirthLocations(query, signal) {
  const url = new URL("https://jagannatha-hora-359167915530.europe-west1.run.app/location/autocomplete");
  url.search = new URLSearchParams({ q: query.trim(), limit: "8" });
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error("Could not load birthplace suggestions. Please try again.");
  const { results } = await response.json();
  return results ?? [];
}

export async function createGuestMarriageMatch(payload) {
  const response = await api.post("/astrology/marriage-match", payload, { headers: jsonHeaders, timeout: 30000 });
  return response.data.data;
}

export function startYearlyReport(id) {
  return api.post(`${basePath}/yearly-reports/${id}/start`, {}, { headers: jsonHeaders, timeout: 480000 });
}

export function astrologyError(error) {
  const data = error.response?.data;
  return Object.values(data?.errors ?? {}).flat()[0] || data?.message || "Could not load astrology data. Please try again.";
}

