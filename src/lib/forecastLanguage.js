const languages = {
  en: {
    locale: "en-IN",
    title: "Personalized Yearly Forecast",
    chart: "Birth chart",
    overview: "Your year at a glance",
    themesTitle: "Yearly themes",
    themes: { career: "Career and study", relationships: "Relationships", finances: "Finances", wellbeing: "Wellbeing" },
    chartLabels: { ascendant: "Ascendant", moon_sign: "Moon sign", sun_sign: "Sun sign", nakshatra: "Nakshatra", nakshatra_pada: "Pada" },
    transit: "Transit snapshot",
    focus: "Practical focus",
    remedies: "Personalized remedies",
    birth: "Birth details",
    preparedFor: "Prepared for",
    contents: "Inside your forecast",
    months: "January to December",
    source: "Astrotring",
    monthly: { career: "Career", business: "Business", finances: "Finances", relationships: "Relationships", wellbeing: "Health & Vitality", opportunity: "Opportunities & Peak Dates", caution: "Challenges & Caution Dates" },
  },
  hi: {
    locale: "hi-IN",
    title: "व्यक्तिगत वार्षिक भविष्यफल",
    chart: "जन्म कुंडली",
    overview: "वर्ष की मुख्य झलक",
    themesTitle: "वर्ष के प्रमुख विषय",
    themes: { career: "करियर और पढ़ाई", relationships: "रिश्ते", finances: "आर्थिक स्थिति", wellbeing: "स्वास्थ्य और संतुलन" },
    chartLabels: { ascendant: "लग्न", moon_sign: "चंद्र राशि", sun_sign: "सूर्य राशि", nakshatra: "नक्षत्र", nakshatra_pada: "चरण" },
    transit: "गोचर की स्थिति",
    focus: "इस महीने का सुझाव",
    remedies: "व्यक्तिगत उपाय",
    birth: "जन्म विवरण",
    preparedFor: "जिनके लिए तैयार किया गया",
    contents: "इस रिपोर्ट में",
    months: "जनवरी से दिसंबर",
    source: "Astrotring",
    monthly: { career: "करियर", business: "व्यवसाय", finances: "धन और बचत", relationships: "रिश्ते", wellbeing: "स्वास्थ्य और ऊर्जा", opportunity: "अवसर और प्रमुख तिथियाँ", caution: "चुनौतियाँ और सावधानी की तिथियाँ" },
  },
};

const hindiAstrology = {
  Aries: "मेष", Taurus: "वृषभ", Gemini: "मिथुन", Cancer: "कर्क", Leo: "सिंह", Virgo: "कन्या",
  Libra: "तुला", Scorpio: "वृश्चिक", Sagittarius: "धनु", Capricorn: "मकर", Aquarius: "कुंभ", Pisces: "मीन",
  Sun: "सूर्य", Moon: "चंद्र", Mars: "मंगल", Mercury: "बुध", Jupiter: "गुरु", Venus: "शुक्र", Saturn: "शनि", Rahu: "राहु", Ketu: "केतु",
  Ashwini: "अश्विनी", Bharani: "भरणी", Krittika: "कृत्तिका", Rohini: "रोहिणी", Mrigashira: "मृगशिरा",
  Ardra: "आर्द्रा", Punarvasu: "पुनर्वसु", Pushya: "पुष्य", Ashlesha: "आश्लेषा", Magha: "मघा",
  "Purva Phalguni": "पूर्व फाल्गुनी", "Uttara Phalguni": "उत्तर फाल्गुनी", Hasta: "हस्त", Chitra: "चित्रा", Swati: "स्वाती",
  Vishakha: "विशाखा", Anuradha: "अनुराधा", Jyeshtha: "ज्येष्ठा", Mula: "मूल", Moola: "मूल",
  "Purva Ashadha": "पूर्वाषाढ़ा", "Uttara Ashadha": "उत्तराषाढ़ा", Shravana: "श्रवण", Dhanishta: "धनिष्ठा",
  Shatabhisha: "शतभिषा", "Purva Bhadrapada": "पूर्व भाद्रपद", "Uttara Bhadrapada": "उत्तर भाद्रपद", Revati: "रेवती",
};

export function forecastLabels(language) {
  return languages[language] ?? languages.en;
}

export function astrologyName(value, language) {
  return language === "hi" ? hindiAstrology[value] ?? value : value;
}

export function forecastMonthName(month, language) {
  return new Intl.DateTimeFormat(forecastLabels(language).locale, { month: "long", timeZone: "UTC" })
    .format(new Date(Date.UTC(2000, month - 1, 1)));
}
