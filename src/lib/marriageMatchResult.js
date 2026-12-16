const meanings = {
  varna: ["Varna", "Values and mutual respect", "Which family traditions would each of you like to keep?"],
  vasiya: ["Vashya", "Mutual influence", "How will you make decisions when your preferences differ?"],
  gana: ["Gana", "Temperament", "Talk about whether you prefer space or an immediate conversation after a disagreement."],
  dina_tara: ["Dina / Tara", "Birth-star alignment", "Compare your daily routines and how you recharge."],
  yoni: ["Yoni", "Affection and physical comfort", "Share what feels comfortable and how you communicate boundaries."],
  raasi_adhipathi: ["Graha Maitri", "Friendship between Moon-sign rulers", "Which kind of support do you want on a difficult day?"],
  raasi_bahut: ["Bhakoot", "Relative positions of the Moon signs", "Compare your ideas about home, work and shared expenses."],
  naadi: ["Nadi", "Traditional birth-star grouping", "Discuss family expectations directly. This score cannot predict fertility or health."],
  mahendra: ["Mahendra", "Family support and growth"],
  vedha: ["Vedha", "Absence of a traditional star obstruction"],
  rajju: ["Rajju", "Different Rajju groups in the two birth stars"],
  sthree_dheerga: ["Stree Deergha", "Distance between the two birth stars"],
  dina: ["Dina", "Daily rhythm and birth stars"],
  raasi: ["Rashi", "Compatibility between the two Moon signs"],
};

function poruthamResult(factor) {
  const matched = typeof factor === "boolean" ? factor : factor?.result;
  if (factor?.quality) return factor.quality;
  if (typeof matched !== "boolean") return "—";
  return matched ? "Matched" : "Not matched";
}

export function describeMatch(match) {
  const { result } = match;
  const score = result.north_indian.overall_compatibility;
  const factors = (values, format) =>
    Object.entries(values ?? {}).map(([key, value]) => {
      const id = key.replace(/_porutham$/, "");
      const [title, meaning, prompt] = meanings[id] ?? [id.replaceAll("_", " "), value?.description];
      const facts = Object.entries(value ?? {}).flatMap(([field, detail]) => {
        if (field.startsWith("boy_")) return ["Groom · " + detail];
        if (field.startsWith("girl_")) return ["Bride · " + detail];
        if (field === "tara_category" || field === "quality") return [detail];
        return [];
      });
      const level = value?.max_score ? (value.score === value.max_score ? "Full points" : value.score > 0 ? "Partial match" : "No points") : "";
      return [title, format(value), meaning, [level, ...facts].filter(Boolean).join("  /  "), prompt];
    });
  const partners = ["boy", "girl"].map((key) => {
    const birth = match[key];
    const chart = result[key];
    const dosha = result[`${key}_dosha_data`];
    return {
      role: key === "boy" ? "Groom" : "Bride",
      name: birth.name,
      details: [
        ["Date of birth", birth.date],
        ["Time of birth", birth.time],
        ["Birthplace", birth.place],
        ["Nakshatra", chart?.nakshatra_name],
        ...(chart?.pada_number ? [["Pada", chart.pada_number]] : []),
        ["Rashi", chart?.raasi_name],
      ],
      dosha: [
        ["Sun", dosha?.sun_dosha],
        ["Mars", dosha?.mars_dosha],
        ["Saturn", dosha?.saturn_dosha],
        ["Rahu–Ketu", dosha?.rahu_ketu_dosha],
        ["Total", dosha?.total_dosha],
      ],
    };
  });
  return {
    partners,
    score: score.total_score,
    maximum: score.max_possible_score ?? 36,
    rating: score.rating,
    south: result.south_indian?.overall_compatibility,
    additional: factors(result.north_indian.four_additional_porutham, poruthamResult),
    kootas: factors(
      result.north_indian.eight_koota_porutham,
      (factor) => `${factor.score} / ${factor.max_score}`
    ),
    porutham: factors(result.south_indian?.ten_porutham, poruthamResult),
  };
}
