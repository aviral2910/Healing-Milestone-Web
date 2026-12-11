import type { AwarenessLanguage, EmergencyCategory } from "./types";

export function getAwarenessStrings(language: AwarenessLanguage) {
  const isHi = language === "hi";
  return {
    isHi,
    searchHint: isHi
      ? "आपातकालीन गाइड खोजें (CPR, जलना, अस्थमा...)"
      : "Search emergencies (CPR, burns, asthma...)",
    cprCoach: isHi ? "CPR कोच" : "CPR Coach",
    disclaimer: isHi
      ? "AHA, WHO व Red Cross आधारित • केवल शैक्षिक संदर्भ"
      : "AHA, WHO & Red Cross guidelines • Educational reference only",
    firstAidTitle: isHi
      ? "प्राथमिक चिकित्सा और आपातकाल"
      : "First-Aid & Emergency",
    noGuidesFound: (query: string) =>
      isHi
        ? `"${query}" के लिए कोई आपातकालीन गाइड नहीं मिला।`
        : `No emergency guides found for "${query}".`,
    stepsSubtitle: (count: number) =>
      isHi
        ? `${count} चरण • हैंड्स-फ़्री वॉइस तैयार`
        : `${count} steps • Hands-free voice ready`,
    startGuidedSteps: isHi ? "गाइड शुरू करें" : "Guided Steps",
    avoidMistakes: isHi ? "ये गलतियाँ न करें" : "Avoid These Mistakes",
    whyItWorks: isHi ? "यह कैसे काम करता है" : "Why It Works",
    learnWhy: isHi ? "जानें" : "Read",
    whatsHappeningInBody: isHi
      ? "शरीर में क्या हो रहा है"
      : "What's Happening in the Body",
    whyEachStepWorks: isHi
      ? "हर कदम क्यों काम करता है"
      : "Why Each Action Works",
    mythBuster: isHi ? "भ्रम बनाम विज्ञान" : "Myth Buster",
    simpleMode: isHi ? "सरल भाषा" : "Simple",
    clinicalMode: isHi ? "चिकित्सीय" : "Clinical",
    guidelinesRef: isHi
      ? "दिशानिर्देश और संदर्भ"
      : "Guidelines & References",
    testYourself: isHi ? "अपना परीक्षण करें" : "Test Yourself",
    testPassed: isHi ? "परीक्षा उत्तीर्ण" : "Test Passed",
    retake: isHi ? "फिर से दें" : "Retake",
    retakeTest: isHi ? "परीक्षा फिर से दें" : "Retake Test",
    questionsCount: (count: number) =>
      isHi ? `${count} प्रश्न` : `${count} questions`,
    stepOf: (current: number, total: number) =>
      isHi ? `चरण ${current} / ${total}` : `STEP ${current} OF ${total}`,
    handsFreeSpeaking: isHi ? "हैंड्स-फ़्री बोल रहा है" : "Hands-Free Speaking",
    paused: isHi ? "रुका हुआ" : "Paused",
    pauseVoice: isHi ? "आवाज़ रोकें" : "Pause Voice",
    resumeVoice: isHi ? "आवाज़ जारी रखें" : "Resume Voice",
    switchToCpr: isHi
      ? "110 BPM CPR कोच पर जाएँ"
      : "Switch to 110 BPM CPR Coach",
    testTitle: (title: string) => (isHi ? `परीक्षण: ${title}` : `Test: ${title}`),
    questionOf: (current: number, total: number) =>
      isHi ? `प्रश्न ${current} / ${total}` : `QUESTION ${current} OF ${total}`,
    scoreLabel: (score: number, total: number) =>
      isHi ? `अंक: ${score}/${total}` : `Score: ${score}/${total}`,
    nextQuestion: isHi ? "अगला प्रश्न" : "Next Question",
    seeResults: isHi ? "परिणाम देखें" : "See Results",
    passedHeading: isHi ? "परीक्षा उत्तीर्ण!" : "Test Passed!",
    almostThereHeading: isHi ? "लगभग हो गया" : "Almost There",
    resultScore: (score: number, total: number) =>
      isHi
        ? `आपने ${total} में से ${score} प्रश्नों के सही उत्तर दिए।`
        : `You answered ${score} of ${total} questions correctly.`,
    passedDesc: isHi
      ? "बहुत बढ़िया! यह आपातकालीन गाइड अब अभ्यास के रूप में चिह्नित है।"
      : "Great job! This emergency guide is now marked as practiced.",
    failDesc: (total: number) =>
      isHi
        ? `इस गाइड को पास करने के लिए सभी ${total} प्रश्नों का सही उत्तर देना आवश्यक है।`
        : `All ${total} questions must be answered correctly to pass this guide.`,
    done: isHi ? "पूर्ण" : "Done",
    retryTest: isHi ? "पुनः प्रयास करें" : "Retry Test",
    reviewSteps: isHi ? "चरण फिर से देखें" : "Review Steps Again",
    handsOnly: isHi ? "केवल हाथ (Hands-Only)" : "Hands-Only",
    breaths302: isHi ? "30:2 श्वास" : "30:2 Breaths",
    continuousDesc: isHi
      ? "लगातार दबाव • कोई विराम नहीं"
      : "Continuous compressions • No pauses",
    breaths302Desc: isHi
      ? "30 दबाव • 2 बचाव श्वास के लिए 5 सेकंड का विराम"
      : "30 compressions • Pauses 5s for 2 rescue breaths",
    tapToStart: isHi ? "शुरू करने के लिए टैप करें" : "TAP TO START",
    push: isHi ? "दबाएँ" : "PUSH",
    giveTwoBreaths: isHi ? "2 हल्की बचाव श्वास दें" : "Give 2 gentle breaths",
    startBeat: isHi ? "110 BPM बीट शुरू करें" : "Start 110 BPM Beat",
    pauseCpr: isHi ? "CPR कोच रोकें" : "Pause CPR Coach",
    beatSound: isHi ? "बीट ध्वनि" : "Beat Sound",
    voice: isHi ? "आवाज़" : "Voice",
    categoryLabel: (category: EmergencyCategory) => {
      if (isHi) {
        switch (category) {
          case "cardiac":
            return "हृदय और CPR";
          case "breathing":
            return "श्वसन और घुटन";
          case "bleeding":
            return "रक्तस्राव और चोट";
          case "neurological":
            return "स्ट्रोक और दौरे";
          case "burns":
            return "जलना और झुलसना";
          case "allergy":
            return "एलर्जी";
        }
      }
      switch (category) {
        case "cardiac":
          return "Cardiac & CPR";
        case "breathing":
          return "Airway & Choking";
        case "bleeding":
          return "Bleeding & Trauma";
        case "neurological":
          return "Stroke & Seizures";
        case "burns":
          return "Burns & Scalds";
        case "allergy":
          return "Allergies";
      }
    },
    callEmergencyTitle: (num: string) =>
      isHi ? `आपातकालीन कॉल (${num})?` : `Call Emergency (${num})?`,
    callEmergencyBody: (num: string) =>
      isHi
        ? `यह आपके डिवाइस के डायलर में ${num} खोलेगा। शांत रहें और अपने स्थान की जानकारी दें।`
        : `This will open your device dialer for ${num}. Stay calm and share your exact location.`,
    callNow: (num: string) =>
      isHi ? `${num} पर अभी कॉल करें` : `Call ${num} Now`,
    changeRegion: isHi ? "क्षेत्र या नंबर बदलें" : "Change Region or Number",
    emergencyRegionLabel: isHi ? "आपातकालीन क्षेत्र" : "Emergency Region",
    customNumberHint: isHi ? "कस्टम नंबर (जैसे 108)" : "Custom number (e.g. 108)",
    save: isHi ? "सहेजें" : "Save",
    cancel: isHi ? "रद्द करें" : "Cancel",
    close: isHi ? "बंद करें" : "Close",
  };
}
