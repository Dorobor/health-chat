const messagesEl = document.getElementById("chatMessages");
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");

const emergencyPatterns = [
  /chest pain|pressure in chest|heart attack/i,
  /trouble breathing|can.?t breathe|shortness of breath|struggling to breathe/i,
  /stroke|face drooping|slurred speech|weakness on one side/i,
  /severe bleeding|bleeding won.?t stop|coughing blood|vomiting blood/i,
  /seizure|passed out|unconscious/i,
  /suicidal|self-harm|kill myself/i,
  /anaphylaxis|swollen tongue|throat closing/i
];

const conditionRules = [
  {
    name: "Common cold or viral upper respiratory infection",
    keywords: ["sore throat", "runny nose", "cough", "congestion", "sneezing"],
    advice: "Rest, fluids, and symptom relief may help. Seek care if fever is high, symptoms worsen, or breathing becomes difficult."
  },
  {
    name: "Flu or COVID-like viral illness",
    keywords: ["fever", "body aches", "chills", "fatigue", "dry cough", "headache"],
    advice: "Consider testing if relevant, isolate if contagious illness is possible, hydrate, and seek care for worsening breathing, dehydration, or persistent high fever."
  },
  {
    name: "Migraine or tension headache",
    keywords: ["headache", "light sensitivity", "nausea", "throbbing", "pressure"],
    advice: "Hydration, rest, and usual over-the-counter medication may help if safe for you. New severe headache, neurologic symptoms, or headache after injury needs urgent evaluation."
  },
  {
    name: "Stomach bug or food-related illness",
    keywords: ["vomiting", "diarrhea", "stomach pain", "nausea", "cramps"],
    advice: "Focus on fluids and watch for dehydration. Blood in stool, severe abdominal pain, or inability to keep fluids down should be assessed urgently."
  },
  {
    name: "Urinary tract irritation or infection",
    keywords: ["burning urination", "pain urinating", "frequent urination", "pelvic pain", "urgency"],
    advice: "A clinician may need to test your urine. Fever, back pain, pregnancy, or vomiting can mean more urgent evaluation is needed."
  },
  {
    name: "Allergy symptoms",
    keywords: ["itchy eyes", "sneezing", "runny nose", "rash", "hives"],
    advice: "Avoid likely triggers and consider standard allergy treatment if usually safe for you. Rapid swelling or breathing issues is an emergency."
  }
];

addMessage("bot",
  "Describe your symptoms, age, how long this has been happening, and anything severe.\n\n" +
  "I can give basic triage guidance, but I cannot diagnose you or replace a clinician."
);

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const input = userInput.value.trim();
  if (!input) {
    return;
  }

  addMessage("user", input);
  const reply = evaluateSymptoms(input);
  addMessage("bot", reply);
  userInput.value = "";
});

function addMessage(role, text) {
  const message = document.createElement("article");
  message.className = `message ${role}`;
  message.textContent = text;
  messagesEl.appendChild(message);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function evaluateSymptoms(input) {
  const normalized = input.toLowerCase();

  if (emergencyPatterns.some((pattern) => pattern.test(normalized))) {
    return [
      "This could be an emergency based on what you described.",
      "Please call emergency services or go to the nearest emergency department now.",
      "Do not rely on this chat for emergency symptoms."
    ].join("\n\n");
  }

  const matchedConditions = conditionRules.filter((rule) =>
    rule.keywords.some((keyword) => normalized.includes(keyword))
  );

  const riskFlags = collectRiskFlags(normalized);
  const likelyConditions = matchedConditions.length > 0
    ? matchedConditions.slice(0, 2).map((rule) => `- ${rule.name}`)
    : ["- Symptoms are not specific enough for a likely pattern match."];

  const advice = matchedConditions.length > 0
    ? matchedConditions.slice(0, 2).map((rule) => `- ${rule.advice}`)
    : ["- Monitor symptoms closely and consider medical evaluation if they persist, worsen, or interfere with eating, drinking, breathing, or daily function."];

  return [
    "This is not a diagnosis, but here is a cautious first-pass assessment.",
    `Possible patterns:\n${likelyConditions.join("\n")}`,
    `Risk level: ${riskFlags.level}`,
    `Recommended next steps:\n${advice.join("\n")}`,
    riskFlags.notes.length > 0 ? `Why I flagged caution:\n${riskFlags.notes.map((note) => `- ${note}`).join("\n")}` : "",
    "If symptoms are getting worse, you are pregnant, immunocompromised, very elderly, or this concerns a child, contact a clinician promptly."
  ].filter(Boolean).join("\n\n");
}

function collectRiskFlags(normalized) {
  const notes = [];
  let level = "Self-care may be reasonable if symptoms are mild.";

  if (/\b\d+\s*(day|days|week|weeks)\b/i.test(normalized)) {
    const longDuration = /([2-9]\s*weeks|[7-9]\s*days|\d{2,}\s*days)/i.test(normalized);
    if (longDuration) {
      notes.push("Symptoms may have been present for a prolonged period.");
      level = "Non-urgent medical review is reasonable.";
    }
  }

  if (/high fever|103|104|dehydrated|can't keep fluids down|severe pain|worsening/i.test(normalized)) {
    notes.push("You mentioned severity markers that may need prompt clinical review.");
    level = "Same-day urgent care should be considered.";
  }

  if (/pregnant|pregnancy|baby|infant|child|elderly|immunocompromised|cancer treatment/i.test(normalized)) {
    notes.push("Higher-risk age or medical context can lower the threshold for professional care.");
    level = "Medical review is recommended sooner rather than later.";
  }

  return { level, notes };
}
