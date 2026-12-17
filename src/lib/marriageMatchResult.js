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

const readings = {
  Varna: ["Shared values can help you honour each other's traditions.", "Family customs may differ. Decide which traditions matter most to each of you."],
  Vashya: ["The reading favours mutual cooperation.", "One partner may prefer to lead. Agree on how both voices will be heard."],
  Gana: ["Your temperaments are traditionally considered harmonious.", "Different reactions under stress deserve attention. Agree on how to pause and return to a disagreement."],
  "Dina / Tara": ["The birth-star pairing favours a shared daily rhythm.", "Your rhythms may differ. Make room for both rest and time together."],
  Yoni: ["This pairing suggests ease in expressing affection.", "Discuss comfort, consent and affection without assuming identical needs."],
  "Graha Maitri": ["The Moon-sign rulers suggest ease in understanding each other.", "You may approach decisions differently. Check what the other person meant before responding."],
  Bhakoot: ["The Moon-sign relationship favours shared household goals.", "A zero here flags a traditional Bhakoot Dosha. Review family priorities and shared commitments together."],
  Nadi: ["The traditional Nadi check is satisfied.", "A zero here flags Nadi Dosha in this calculation. A full chart review can examine exceptions."],
};

export function gunaReading(rows) {
  return rows.map(([name, score, meaning, facts, prompt]) => {
    const [points, max] = score.split("/").map(Number);
    const level = points === max ? "Full" : points > 0 ? "Partial" : "Review";
    const advice = readings[name]?.[points === max ? 0 : 1];
    return { name, score, meaning, facts, level, advice: advice || prompt, points, max };
  });
}

export function doshaReading(partner, language = "en") {
  const hindi = language === "hi";
  const themes = ["pride and recognition", "conflict and impatience", "patience and responsibility", "uncertainty and changing expectations"];
  const scores = partner.dosha.slice(0, 4).map(([, value]) => value == null ? NaN : Number(value));
  const peak = Math.max(...scores);
  if (!Number.isFinite(peak)) return hindi ? "सभी ग्रहों के अंक उपलब्ध नहीं हैं।" : "Some planet scores are unavailable.";
  if (!peak) return hindi ? "इस गणना में चारों के अंक शून्य हैं।" : "All four planet scores are zero in this chart.";
  if (hindi) {
    const notes = ["सूर्य · सम्मान की अपेक्षाओं", "मंगल · मतभेद सुलझाने के तरीकों", "शनि · धैर्य और जिम्मेदारियों", "राहु–केतु · बदलती अपेक्षाओं"];
    return scores.flatMap((score, i) => score === peak ? [`${notes[i]} पर बात करें। इस घटक के ${score} अंक हैं।`] : []).join(" ");
  }
  return scores.flatMap((score, i) => score === peak ? [`${partner.dosha[i][0]} has the highest score (${score}). You may find it helpful to talk about ${themes[i]}.`] : []).join(" ");
}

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
      starNumber: chart?.nakshatra_number,
      signNumber: chart?.raasi_number,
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
    beeja: result.beeja_rasi,
    kshetra: result.kshetra_rasi,
    percentage: score.percentage,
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
