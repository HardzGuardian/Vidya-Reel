export const art = Object.values(
  import.meta.glob("./art/*.webp", { eager: true, import: "default" }),
);
export const people = ["Aarav Patil", "Ananya Joshi", "Neha Deshmukh"];
export const roles = ["Student", "Teacher", "Admin"];
export const langs = ["English", "Marathi", "Hindi"];
export const facts = [
  [
    "Gravitation",
    "Physics",
    "Why does the Moon stay in orbit?",
    "Gravity pulls objects with mass toward one another.",
    "The Moon moves forward while Earth’s gravity bends its path into an orbit.",
    "गुरुत्वाकर्षणामुळे वस्तू एकमेकांकडे ओढल्या जातात.",
    "गुरुत्वाकर्षण वस्तुओं को एक दूसरे की ओर खींचता है।",
  ],
  [
    "Newton’s Laws of Motion",
    "Physics",
    "Why do we lean forward when a bus stops?",
    "Inertia is the tendency of an object to resist a change in its motion.",
    "When the bus stops, your upper body tends to keep moving forward.",
    "जडत्वामुळे शरीर पुढे जाण्याचा प्रयत्न करते.",
    "जड़त्व के कारण शरीर आगे बढ़ता रहता है।",
  ],
  [
    "Structure of the Atom",
    "Chemistry",
    "What is inside an atom?",
    "The nucleus contains protons and usually neutrons.",
    "Electrons occupy regions around the nucleus.",
    "अणूच्या केंद्रकाभोवती इलेक्ट्रॉन असतात.",
    "परमाणु के नाभिक के चारों ओर इलेक्ट्रॉन होते हैं।",
  ],
  [
    "Photosynthesis",
    "Biology",
    "How do plants make food?",
    "Plants use light energy to make sugars from water and carbon dioxide.",
    "Oxygen is released during this process.",
    "प्रकाशसंश्लेषणात वनस्पती सूर्यप्रकाश वापरून अन्न तयार करतात.",
    "प्रकाश संश्लेषण में पौधे सूर्य के प्रकाश से भोजन बनाते हैं।",
  ],
  [
    "Current Electricity",
    "Physics",
    "What makes a bulb glow?",
    "Current is the rate of flow of electric charge.",
    "A closed circuit provides a continuous path for charge to flow.",
    "विद्युत प्रवाहासाठी बंद परिपथ आवश्यक आहे.",
    "विद्युत धारा के लिए बंद परिपथ आवश्यक है।",
  ],
  [
    "Chemical Reactions",
    "Chemistry",
    "What happens in a chemical reaction?",
    "Atoms rearrange to form new substances.",
    "A colour change or a gas forming may indicate a reaction.",
    "रासायनिक अभिक्रियेत नवीन पदार्थ तयार होतात.",
    "रासायनिक अभिक्रिया में नए पदार्थ बनते हैं।",
  ],
  [
    "DNA and Heredity",
    "Biology",
    "Why do families share traits?",
    "DNA carries genetic information.",
    "We inherit genetic information from our parents.",
    "डीएनएमध्ये आनुवंशिक माहिती असते.",
    "डीएनए में आनुवंशिक जानकारी होती है।",
  ],
];
export const samples = facts.map(([title, subject, ...lines], i) => ({
  id: i,
  title,
  subject,
  cover: i,
  language: langs[[0, 1, 2, 1, 0, 1, 2][i]],
  duration: [252, 208, 285, 172, 259, 195, 221][i],
  status: "Published",
  scenes: lines.slice(0, 3),
  chapter: [
    "Gravitation",
    "Laws of Motion",
    "Structure of the Atom",
    "Life Processes",
    "Current Electricity",
    "Chemical Reactions",
    "Heredity",
  ][i],
}));
export const initial = {
  lessons: [
    ...samples,
    { ...samples[1], id: 7, title: "Understanding Inertia", status: "Draft" },
    {
      ...samples[4],
      id: 8,
      title: "Electric Circuits",
      status: "Under review",
    },
  ],
  saved: [2, 4],
  downloads: [],
  progress: { 0: 55, 4: 100, 5: 100, 6: 100 },
  feedback: [
    {
      lesson: "Gravitation",
      text: "The orbit example helped me understand gravity.",
      score: 1,
    },
    {
      lesson: "Current Electricity",
      text: "Can we see a diagram with two bulbs?",
      score: -1,
    },
  ],
  books: [
    {
      name: "Science and Technology • Part 1",
      language: "Marathi",
      board: "Maharashtra State Board",
    },
    {
      name: "Science and Technology • Part 2",
      language: "Hindi",
      board: "Maharashtra State Board",
    },
  ],
  users: people.map((name, i) => ({ name, role: roles[i], active: true })),
  budget: 4000,
  spent: 1240,
  lang: "English",
  read: false,
};
export const time = (s) =>
  Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
export function download(l) {
  const safe = (t) => t.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
  const html =
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>body{max-width:740px;margin:5vw auto;padding:20px;color:#172c30;font:18px/1.6 system-ui}img{width:100%;border-radius:18px}</style><b>VidyaReel / Class 9 Science • Offline preview</b><h1>' +
    safe(l.title) +
    '</h1><img src="' +
    art[l.cover] +
    '">' +
    l.scenes
      .map((s, i) => "<p><b>0" + (i + 1) + "</b> " + safe(s) + "</p>")
      .join("");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  a.download = l.title + ".html";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
const regional = [
  [
    ["चंद्र पृथ्वीभोवती का फिरतो?", "पृथ्वीच्या गुरुत्वाकर्षणामुळे चंद्राचा मार्ग वक्र होतो."],
    [
      "चंद्रमा पृथ्वी की परिक्रमा क्यों करता है?",
      "पृथ्वी के गुरुत्वाकर्षण से चंद्रमा का रास्ता मुड़ता है।",
    ],
  ],
  [
    ["बस थांबली की आपण पुढे का झुकतो?", "बस थांबली तरी शरीराचा वरचा भाग पुढे सरकतो."],
    ["बस रुकने पर हम आगे क्यों झुकते हैं?", "बस रुकने पर भी शरीर का ऊपरी भाग आगे बढ़ता है।"],
  ],
  [
    ["अणूमध्ये काय असते?", "केंद्रकात प्रोटॉन आणि बहुतेक वेळा न्यूट्रॉन असतात."],
    ["परमाणु में क्या होता है?", "नाभिक में प्रोटॉन और आम तौर पर न्यूट्रॉन होते हैं।"],
  ],
  [
    ["वनस्पती अन्न कसे तयार करतात?", "या प्रक्रियेत प्राणवायू बाहेर पडतो."],
    ["पौधे भोजन कैसे बनाते हैं?", "इस प्रक्रिया में ऑक्सीजन निकलती है।"],
  ],
  [
    ["बल्ब कसा पेटतो?", "बंद परिपथातून विद्युत भार वाहतो."],
    ["बल्ब कैसे जलता है?", "बंद परिपथ विद्युत आवेश को बहने का मार्ग देता है।"],
  ],
  [
    ["रासायनिक अभिक्रियेत काय होते?", "रंग बदलणे हे अभिक्रियेचे लक्षण असू शकते."],
    ["रासायनिक अभिक्रिया में क्या होता है?", "रंग बदलना अभिक्रिया का संकेत हो सकता है।"],
  ],
  [
    [
      "कुटुंबातील व्यक्तींच्या गुणधर्मांत साम्य का असते?",
      "आपल्याला आईवडिलांकडून आनुवंशिक माहिती मिळते.",
    ],
    [
      "परिवार के सदस्यों में समान गुण क्यों होते हैं?",
      "हमें आनुवंशिक जानकारी माता-पिता से मिलती है।",
    ],
  ],
];
export function captions(l, lang) {
  if (
    !lang ||
    lang === "English" ||
    l.scenes.some((v, i) => v !== samples[l.cover].scenes[i])
  )
    return l.scenes;
  const index = lang === "Marathi" ? 0 : 1,
    [first, last] = regional[l.cover][index];
  return [first, facts[l.cover][5 + index], last];
}
export const posters = Object.values(
  import.meta.glob("./art/portrait*.webp", { eager: true, import: "default" }),
);
