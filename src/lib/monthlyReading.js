import { astrologyName } from "./forecastLanguage";

const houses = [
  ["personal priorities", "निजी प्राथमिकताएँ"], ["income and values", "आय और मूल्य"],
  ["communication", "संवाद"], ["home life", "घर परिवार"], ["creative work", "रचनात्मक कार्य"],
  ["daily routines", "दिनचर्या"], ["partnerships", "साझेदारी"], ["shared commitments", "साझी ज़िम्मेदारियाँ"],
  ["learning", "अध्ययन"], ["public responsibilities", "सार्वजनिक ज़िम्मेदारियाँ"],
  ["networks and gains", "संपर्क और लाभ"], ["rest and reflection", "विश्राम और आत्मचिंतन"],
];

const subjects = {
  career: ["Saturn", "Agree on one measurable milestone with your manager before taking on another responsibility.", "नई ज़िम्मेदारी लेने से पहले अपने अधिकारी से एक स्पष्ट लक्ष्य और समय तय करें।"],
  business: ["Mercury", "Confirm what a client expects in writing, including who approves changes and when the work is due.", "ग्राहक से काम की सीमा, बदलाव की मंज़ूरी और समय सीमा लिखित में तय करें।"],
  finances: ["Jupiter", "Compare planned expenses with actual spending. Look closely at recurring costs before making a new commitment.", "तय बजट और वास्तविक खर्च की तुलना करें। नई ज़िम्मेदारी लेने से पहले नियमित खर्च देखें।"],
  relationships: ["Venus", "Make time for a conversation about what feels supportive. Ask for one specific change and listen to your partner's priorities.", "साथ बैठकर पूछें कि किस तरह का सहयोग ज़रूरी है। अपनी एक अपेक्षा बताकर साथी की बात भी सुनें।"],
  wellbeing: ["Mars", "Notice when your energy drops during the day. Leave a short break between demanding tasks and protect your usual rest time.", "देखें कि दिन में कब थकान बढ़ती है। कठिन कामों के बीच थोड़ा विराम लें और आराम का समय तय रखें।"],
};

const focusByHouse = [
  ["Set one personal priority before agreeing to more work.", "नया काम लेने से पहले अपनी प्राथमिकता तय करें।"],
  ["Put an upper limit on the time or money you can commit.", "समय या खर्च की सीमा पहले तय करें।"],
  ["Follow up a verbal promise with a short written note.", "मौखिक सहमति की लिखित पुष्टि करें।"],
  ["Check how a change in plans affects your household.", "योजना बदलने से घर पर क्या असर होगा, यह देखें।"],
  ["Try a small experiment before committing to a bigger project.", "बड़ी शुरुआत से पहले छोटा प्रयोग करें।"],
  ["Adjust one recurring task that keeps disrupting your schedule.", "दिनचर्या में बार-बार आने वाली एक बाधा को कम करें।"],
  ["Agree on what each person will take responsibility for.", "तय करें कि किसकी क्या ज़िम्मेदारी होगी।"],
  ["Review shared obligations and make a backup plan.", "साझी ज़िम्मेदारियों के लिए वैकल्पिक योजना रखें।"],
  ["Ask someone experienced to review your assumptions.", "अपनी योजना पर किसी अनुभवी व्यक्ति की राय लें।"],
  ["Make the expected outcome and deadline clear to everyone involved.", "सभी को अपेक्षित परिणाम और समय सीमा स्पष्ट करें।"],
  ["Reconnect with someone who shares your goal.", "अपने लक्ष्य से जुड़े पुराने संपर्क से बात करें।"],
  ["Leave time to finish pending work before starting something new.", "नया काम शुरू करने से पहले अधूरे काम निपटाएँ।"],
];

export function monthlyReading(month, transit, language, remedies) {
  const hi = language === "hi";
  const data = { ...month };
  const planets = transit?.planets ?? [];
  for (const [key, [name, en, hindi]] of Object.entries(subjects)) {
    const planet = planets.find(item => item.planet === name);
    const house = planet?.house_from_moon;
    const theme = houses[house - 1];
    const sign = astrologyName(planet?.sign, language);
    const context = theme && sign ? (hi
      ? `${astrologyName(name, language)} ${sign} में, चंद्रमा से भाव ${house} · ${theme[1]}`
      : `${name} in ${sign}, house ${house} from your Moon · ${theme[0]}`) : "";
    const focus = focusByHouse[house - 1]?.[hi ? 1 : 0];
    const advice = [hi ? hindi : en, focus].filter(Boolean).join(" ");
    data[key] = [context, month[key] || advice].filter(Boolean).join("\n");
  }
  for (const [key, favourable] of [["opportunity", true], ["caution", false]]) {
    if (data[key]) continue;
    const event = transit?.events?.find(item => item.effective_favourable === favourable);
    const planet = event ?? planets.find(item => item.effective_favourable === favourable);
    const date = event?.date ?? transit?.date;
    const observation = planet && date ? `${date} · ${astrologyName(planet.planet, language)} / ${astrologyName(planet.sign, language)}` : "";
    const note = favourable
      ? (hi ? "रुके हुए प्रस्ताव पर दोबारा बात करें।" : "Revisit a proposal that has been waiting for a response.")
      : (hi ? "समय सीमा और शर्तें दोबारा जाँचें।" : "Double-check deadlines and terms before confirming plans.");
    const missing = hi ? "सटीक दिन उपलब्ध नहीं है।" : "No exact date in this reading.";
    const snapshot = hi ? "मध्य माह का गोचर, सटीक दिन उपलब्ध नहीं है।" : "Mid-month observation only. No exact date available.";
    data[key] = [observation, event ? "" : observation ? snapshot : missing, note].filter(Boolean).join("\n");
  }
  if (!month.career) {
    const remedy = remedies?.length ? remedies[(month.month - 1) % remedies.length] : null;
    data.action = remedy?.practice || (hi ? "सुबह कुछ समय शांत बैठकर अपने संकल्प पर ध्यान दें।" : "Sit quietly at sunrise and reflect on one intention for the day.");
  }
  return data;
}
