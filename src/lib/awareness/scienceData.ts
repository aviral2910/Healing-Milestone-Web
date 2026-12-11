import type { AwarenessLanguage, EmergencyScienceInfo, ScienceDepth } from "./types";

const DEFAULT_REF = "AHA / Red Cross / WHO First-Aid Guidelines";

type RawScienceInfo = Omit<EmergencyScienceInfo, "reference"> & { reference?: string };

const SIMPLE_EN: Record<string, RawScienceInfo> = {
  'cpr_adult': {
    bodyMechanism:
        'Think of your heart as a pump that pushes fresh oxygen-rich blood to your brain every second. During cardiac arrest, that pump suddenly stops. Without fresh blood, brain cells start getting permanently hurt in just 4 to 6 minutes — often before an ambulance can arrive.',
    facts: [
      {
        action: 'Why push 5–6 cm deep on the chest?',
        reason:
            'Your heart sits right behind the middle breastbone and in front of your backbone. When you push down firmly, you literally squeeze the heart between those two bones — acting as a manual pump that sends blood up to the brain.',
      },
      {
        action: 'Why let the chest rise all the way back up?',
        reason:
            'When you release your hands, the chest springs back like a sponge. That creates gentle suction inside the chest that pulls fresh blood back into the heart so your next push actually has blood to pump.',
      },
      {
        action: 'Why 100–120 pushes every minute?',
        reason:
            'Pushing too slow lets blood pressure drop to zero between beats. Pushing too fast doesn\'t give the heart time to refill. Around 2 pushes per second hits the sweet spot that keeps the brain alive.',
      },
      {
        action: 'Why use an AED machine as soon as it arrives?',
        reason:
            'CPR keeps blood moving, like keeping a car rolling, while the AED is the key that restarts the engine. It gives a controlled electric reset so the heart can beat on its own again.',
      },
    ],
    mythBuster:
        'You don\'t need to check for a pulse first — even trained doctors struggle to feel a weak pulse in a panic, and every wasted second costs the brain oxygen.',
  },
  'choking_adult': {
    bodyMechanism:
        'Food or a small object gets stuck in the windpipe — the narrow tube that carries air to your lungs. Because air can\'t get in or out, oxygen in the blood drops fast, and a person can pass out within a couple of minutes.',
    facts: [
      {
        action: 'Why lean them forward and hit between the shoulder blades?',
        reason:
            'Leaning forward uses gravity so the object falls toward the mouth instead of deeper down. Sharp blows send a shockwave through the chest that shakes the stuck piece loose.',
      },
      {
        action: 'Why pull inward and upward just above the belly button?',
        reason:
            'Even when you\'re choking, there is still trapped air inside your lungs. Pulling up under the ribs pushes the breathing muscle upward, squeezing that trapped air like a pop-gun to blast the object out.',
      },
    ],
    mythBuster:
        'Never poke your fingers blindly into someone\'s throat — the shape of the tongue and throat easily pushes a stuck piece of food even deeper down, like pushing a cork into a bottle.',
  },
  'stroke_fast': {
    bodyMechanism:
        'Your brain needs a constant flow of blood like a city needs electricity. In most strokes, a tiny blood clot blocks one of the brain\'s blood pipes. Every minute that pipe stays blocked, nearly 2 million brain cells starve and die.',
    facts: [
      {
        action: 'Why check Face, Arm, and Speech (FAST)?',
        reason:
            'Different sides of the brain control your smile, your arms, and your speech. When blood stops reaching one spot, those exact abilities suddenly stop working — usually on one side of the body.',
      },
      {
        action: 'Why write down the exact time symptoms started?',
        reason:
            'Hospital doctors have special medicines that can dissolve the clot and restore blood flow — but those medicines are only safe if given within a few hours of when symptoms first began.',
      },
    ],
    mythBuster:
        'Never give aspirin during a suspected stroke — about 1 in 7 strokes happen because a blood vessel burst and is bleeding inside the brain, and aspirin makes bleeding much worse.',
  },
  'severe_bleeding': {
    bodyMechanism:
        'Your body only has about 5 liters of blood to carry oxygen everywhere. If too much leaks out quickly, blood pressure crashes and organs start shutting down. Your blood has natural "repair glue" (clotting cells), but it needs stillness and pressure to seal a tear.',
    facts: [
      {
        action: 'Why press hard and steadily right on the wound?',
        reason:
            'Pressing firmly pinches the torn blood pipes shut — just like stepping on a leaking garden hose — slowing the flow enough for your body\'s natural repair glue to form a plug.',
      },
      {
        action: 'Why stack new cloth on top instead of removing soaked cloth?',
        reason:
            'That soaked cloth is already stuck to the fresh, jelly-like plug your body is building. Ripping it off tears the plug right open and makes bleeding start all over again.',
      },
    ],
    mythBuster:
        'Covering a bleeding person with a blanket isn\'t just for comfort — when the body gets cold, its natural blood-clotting glue stops working properly.',
  },
  'anaphylaxis': {
    bodyMechanism:
        'In a severe allergy, the body\'s defense system overreacts to a harmless food, medicine, or sting. It floods the body with emergency chemicals that make blood pipes leaky (causing blood pressure to crash) and make the throat swell up like a puffed-up balloon.',
    facts: [
      {
        action: 'Why inject epinephrine into the outer mid-thigh?',
        reason:
            'The outer thigh has a big muscle with lots of blood flow, so the medicine enters your body in seconds. Epinephrine quickly shrinks the swollen throat and tightens leaky blood pipes to bring blood pressure back up.',
      },
      {
        action: 'Why lie flat with legs slightly raised?',
        reason:
            'When blood pressure drops, blood pools in the legs. Raising the legs lets gravity help send that blood back up to the heart and brain so the person doesn\'t faint.',
      },
    ],
    mythBuster:
        'Regular allergy pills (like Cetirizine) take 30 to 60 minutes to work and cannot open a swollen airway — only an epinephrine shot acts fast enough to save a life.',
  },
  'burns_scalds': {
    bodyMechanism:
        'Think of a burn like a hot metal pan taken off the stove — even after you turn off the flame, the pan stays hot and keeps cooking anything touching it. Skin holds onto heat the same way, continuing to damage deeper healthy layers for minutes.',
    facts: [
      {
        action: 'Why hold under cool running water for 20 full minutes?',
        reason:
            'A quick splash only cools the top surface. Twenty minutes of cool (not icy) running water pulls trapped heat all the way out of the deeper skin layers, stopping further damage and reducing scars.',
      },
      {
        action: 'Why cover loosely with clean plastic wrap (cling film)?',
        reason:
            'Burned skin has exposed, raw nerve endings — even air blowing over it hurts terribly. Clean plastic wrap shields those nerves from air and germs without sticking to the wet burn.',
      },
    ],
    mythBuster:
        'Never put ice, butter, oil, or toothpaste on a burn: ice freezes and kills fragile skin, while butter and toothpaste trap the heat inside and cause infection.',
  },
  'seizures_fainting': {
    bodyMechanism:
        'Your brain runs on tiny electrical signals. A seizure is like a sudden, temporary electrical storm where too many brain signals fire at once, making the body stiffen or shake. Once the storm passes, the brain feels exhausted and muscles go limp.',
    facts: [
      {
        action: 'Why roll them onto their side once shaking stops?',
        reason:
            'When someone is limp and unconscious on their back, their tongue can relax backward and block breathing, or saliva can pool in the throat. Turning them on their side lets gravity keep the airway open and fluids drain out.',
      },
      {
        action: 'Why check the clock and time the seizure?',
        reason:
            'Most seizures stop on their own in 1 to 2 minutes. If the electrical storm lasts longer than 5 minutes, the brain runs out of energy and needs urgent hospital medicine to stop it.',
      },
    ],
    mythBuster:
        'It is physically impossible for someone to swallow their own tongue. Forcing a spoon, cloth, or your fingers into their mouth only breaks their teeth or hurts their jaw.',
  },
  'heart_attack_signs': {
    bodyMechanism:
        'A heart attack is a "plumbing problem" — a fatty buildup inside a heart blood pipe cracks, and a blood clot blocks fresh oxygen from reaching part of the heart muscle. Unlike cardiac arrest, the heart is usually still beating, so fast action saves heart muscle.',
    facts: [
      {
        action: 'Why must the person sit still and not walk around?',
        reason:
            'Walking or climbing stairs makes the heart beat faster and demand more oxygen — which is dangerous when the pipe feeding the heart is blocked. Sitting still protects the heart muscle.',
      },
      {
        action: 'Why chew (not swallow) a regular aspirin if advised?',
        reason:
            'Chewing lets the aspirin melt quickly through the lining of the mouth into the blood, stopping blood cells from clumping together and making the clot bigger.',
      },
    ],
    mythBuster:
        'Heart attacks don\'t always feel like a movie-style clutching chest pain — women, older adults, and people with diabetes often feel indigestion, jaw/back ache, cold sweat, or sudden exhaustion.',
  },
  'infant_choking_cpr': {
    bodyMechanism:
        'A baby\'s windpipe is as narrow as a drinking straw, so even a tiny piece of food can block it. Also, a baby\'s ribs are soft and don\'t protect their belly organs (like the liver) the way adult ribs do.',
    facts: [
      {
        action: 'Why hold the baby\'s head lower than their chest?',
        reason:
            'Tilting the baby downward lets gravity work on your side so each back blow helps the stuck object slide out toward the mouth.',
      },
      {
        action: 'Why use 2 fingers on the chest instead of belly pushes?',
        reason:
            'Squeezing a baby\'s soft belly can bruise or tear their liver. Gentle 2-finger pushes on the center of the chest safely push air out of the lungs without harming belly organs.',
      },
    ],
    mythBuster:
        'In babies, the heart almost never stops on its own — it usually stops because they couldn\'t breathe first. That is why gentle rescue puffs of air matter so much in infant CPR.',
  },
  'asthma_attack': {
    bodyMechanism:
        'During an asthma attack, the tiny air tubes inside the lungs swell up, fill with thick mucus, and get squeezed tight by surrounding muscles — making breathing feel like trying to breathe through a pinched straw.',
    facts: [
      {
        action: 'Why sit upright and lean slightly forward?',
        reason:
            'Lying flat presses your belly against your lungs. Sitting upright and leaning slightly forward opens up the chest and lets your shoulder and neck muscles help pull air in.',
      },
      {
        action: 'Why take 1 puff at a time with slow breaths in between?',
        reason:
            'Rescue inhaler medicine relaxes the squeezed muscles around the air tubes within minutes. Spacing the puffs lets the first puff open the tubes slightly so the next puff reaches even deeper.',
      },
    ],
    mythBuster:
        'Daily "preventer" inhalers only calm swelling slowly over days and will not open tight airways during a sudden attack — always use the quick-relief rescue inhaler.',
  },
  'diabetic_hypoglycemia': {
    bodyMechanism:
        'Sugar (glucose) is the main fuel your brain runs on every second. When blood sugar drops too low, the brain sends out alarm signals (causing shaking and cold sweat) and then starts slowing down (causing confusion or fainting).',
    facts: [
      {
        action: 'Why give 15 grams of plain, fast sugar (juice or glucose)?',
        reason:
            'Simple liquid sugar doesn\'t need heavy digestion — it passes straight through the stomach wall into the blood in about 10 to 15 minutes to refuel the brain.',
      },
      {
        action: 'Why wait 15 minutes before giving more sugar?',
        reason:
            'It takes about 15 minutes for the sugar you just gave to show up in the blood. Giving too much too fast can cause blood sugar to spike way too high later.',
      },
    ],
    mythBuster:
        'Chocolate, biscuits, and ice cream are poor choices in a low-sugar emergency — their fat slows down the stomach and delays the sugar from reaching the brain.',
  },
  'snake_bite': {
    bodyMechanism:
        'Most snake venom doesn\'t shoot straight into fast blood veins — it enters slow fluid channels right under the skin. Those slow channels only pump fluid forward when your muscles move and squeeze them.',
    facts: [
      {
        action: 'Why keep the person completely still and splint the limb?',
        reason:
            'If the person walks or panics, moving muscles pump venom straight toward the heart and lungs. Keeping the limb completely still slows that pump down and buys crucial hours to reach a hospital.',
      },
      {
        action: 'Why remove rings, bangles, and watches right away?',
        reason:
            'Snake venom causes the bitten arm or leg to swell up fast. Metal rings or tight bands can trap blood and crush skin as the limb swells.',
      },
    ],
    mythBuster:
        'Cutting the bite or trying to suck out venom with your mouth does not work — venom binds to tissue immediately, and cutting only causes severe infection and extra bleeding.',
  },
  'spinal_injury': {
    bodyMechanism:
        'Your backbone is a stack of protective rings guarding the spinal cord — the main electrical cable connecting your brain to your arms and legs. After a heavy fall or crash, one of those rings may be cracked and loose.',
    facts: [
      {
        action: 'Why hold the head and neck completely still in a straight line?',
        reason:
            'If a cracked neck bone shifts or twists even a little, its sharp edge can pinch or cut the delicate nerve cable inside, which can cause permanent paralysis.',
      },
      {
        action: 'Why leave a motorcycle helmet on?',
        reason:
            'Pulling a tight helmet off forces the head and neck to bend and twist. Paramedics have special techniques to remove helmets safely without moving the neck.',
      },
    ],
    mythBuster:
        'If an accident victim stops breathing, saving their life with CPR still comes first — lack of oxygen kills in minutes, so carefully start CPR rather than waiting.',
  },
};

const SIMPLE_HI: Record<string, RawScienceInfo> = {
  'cpr_adult': {
    bodyMechanism:
        'अपने दिल को एक पंप की तरह समझें जो हर सेकंड दिमाग तक ताज़ा ऑक्सीजन वाला खून पहुंचाता है। कार्डियक अरेस्ट में यह पंप अचानक रुक जाता है। बिना ताज़े खून के सिर्फ 4 से 6 मिनट में दिमाग की कोशिकाओं को स्थायी नुकसान शुरू हो जाता है — अक्सर एम्बुलेंस पहुंचने से पहले ही।',
    facts: [
      {
        action: 'छाती को 5–6 सेमी गहरा क्यों दबाते हैं?',
        reason:
            'आपका दिल बीच वाली छाती की हड्डी और रीढ़ की हड्डी के बीच स्थित होता है। जब आप मजबूती से नीचे दबाते हैं, तो दिल इन दोनों हड्डियों के बीच दबता है और हाथ से पंप की तरह दिमाग तक खून भेजता है।',
      },
      {
        action: 'हर दबाव के बाद छाती को पूरा ऊपर क्यों आने दें?',
        reason:
            'हाथ ढीला छोड़ने पर छाती स्पंज की तरह वापस ऊपर उठती है। इससे अंदर हल्का खिंचाव बनता है जो अगले दबाव के लिए दिल में फिर से खून भर देता है।',
      },
      {
        action: 'हर मिनट 100–120 दबाव क्यों?',
        reason:
            'बहुत धीरे दबाने से खून का दबाव गिर जाता है और बहुत तेज दबाने से दिल को दोबारा भरने का समय नहीं मिलता। एक सेकंड में लगभग 2 दबाव सबसे सही गति है।',
      },
      {
        action: 'AED मशीन आते ही उपयोग क्यों करें?',
        reason:
            'CPR खून को चलाए रखता है (जैसे कार को धक्का देकर चलाना), जबकि AED इंजन को दोबारा स्टार्ट करने की चाबी है — यह दिल की धड़कन को फिर से सामान्य लय में लाता है।',
      },
    ],
    mythBuster:
        'पहले नाड़ी (पल्स) ढूंढने में समय बर्बाद न करें — घबराहट में कमजोर नाड़ी महसूस करना बहुत कठिन होता है और हर सेकंड दिमाग की ऑक्सीजन कम होती जाती है।',
  },
  'choking_adult': {
    bodyMechanism:
        'खाने का टुकड़ा या कोई छोटी चीज़ सांस की नली में फंस जाती है, जिससे फेफड़ों तक हवा जाना बंद हो जाता है। खून में ऑक्सीजन तेजी से गिरती है और कुछ ही मिनटों में व्यक्ति बेहोश हो सकता है।',
    facts: [
      {
        action: 'आगे झुकाकर कंधों के बीच क्यों थपथपाते हैं?',
        reason:
            'आगे झुकने से गुरुत्वाकर्षण मदद करता है ताकि फंसी चीज़ नीचे जाने की बजाय मुंह की ओर आए। तेज थपकी से छाती में कंपन होता है जो अटके टुकड़े को हिला देता है।',
      },
      {
        action: 'नाभि के ऊपर अंदर-ऊपर की ओर क्यों दबाते हैं?',
        reason:
            'गला घुटने पर भी फेफड़ों में थोड़ी हवा बची रहती है। पसलियों के नीचे ऊपर की ओर दबाने से सांस की मांसपेशी ऊपर उठती है और फंसी हुई हवा पिचकारी की तरह उस टुकड़े को बाहर फेंक देती है।',
      },
    ],
    mythBuster:
        'बिना देखे गले में उंगली कभी न डालें — जीभ और गले की बनावट ऐसी होती है कि ऊपर से धक्का देने पर फंसी चीज़ बोतल के कॉर्क की तरह और अंदर चली जाती है।',
  },
  'stroke_fast': {
    bodyMechanism:
        'दिमाग को लगातार खून चाहिए, जैसे किसी शहर को बिजली। ज़्यादातर स्ट्रोक में खून का एक छोटा थक्का दिमाग की किसी नस को बंद कर देता है। जितनी देर यह नस बंद रहती है, हर मिनट लगभग 20 लाख दिमाग की कोशिकाएं दम तोड़ने लगती हैं।',
    facts: [
      {
        action: 'चेहरा, हाथ और बोली (FAST) क्यों जांचते हैं?',
        reason:
            'दिमाग के अलग-अलग हिस्से आपकी मुस्कान, हाथ उठाने और बोलने को नियंत्रित करते हैं। जब किसी हिस्से में खून रुकता है, तो शरीर के एक तरफ ये काम अचानक रुक जाते हैं।',
      },
      {
        action: 'लक्षण शुरू होने का सटीक समय क्यों लिखते हैं?',
        reason:
            'अस्पताल में थक्का घोलने वाली विशेष दवाएं होती हैं — लेकिन वे दवाएं लक्षण शुरू होने के कुछ ही घंटों के भीतर सुरक्षित रूप से दी जा सकती हैं।',
      },
    ],
    mythBuster:
        'स्ट्रोक के संदेह में एस्पिरिन न दें — लगभग 7 में से 1 स्ट्रोक दिमाग के अंदर नस फटने (खून बहने) से होता है, और एस्पिरिन उस रक्तस्राव को और बढ़ा देती है।',
  },
  'severe_bleeding': {
    bodyMechanism:
        'शरीर में लगभग 5 लीटर ही खून होता है जो हर अंग तक ऑक्सीजन ले जाता है। बहुत सारा खून जल्दी बह जाने से ब्लड प्रेशर गिर जाता है और अंग काम करना बंद करने लगते हैं। खून में प्राकृतिक "मरम्मत गोंद" (थक्का) होता है, लेकिन उसे काम करने के लिए शांति और दबाव चाहिए।',
    facts: [
      {
        action: 'घाव पर सीधा और मजबूत दबाव क्यों डालते हैं?',
        reason:
            'मजबूत दबाव फटी हुई नसों को पिचकाकर बंद कर देता है — ठीक वैसे ही जैसे बहते पाइप पर पैर रखकर पानी रोकते हैं — ताकि शरीर का प्राकृतिक थक्का घाव को सील कर सके।',
      },
      {
        action: 'भीगे कपड़े को हटाए बिना ऊपर नया कपड़ा क्यों रखते हैं?',
        reason:
            'खून से भीगा कपड़ा उस ताज़े, जेली जैसे थक्के से चिपक चुका होता है जो घाव को बंद कर रहा है। उसे उखाड़ने से थक्का टूट जाता है और खून फिर बहने लगता है।',
      },
    ],
    mythBuster:
        'घायल को कंबल से ढकना सिर्फ आराम के लिए नहीं है — शरीर ठंडा पड़ने पर खून जमाने वाला प्राकृतिक तंत्र ठीक से काम करना बंद कर देता है।',
  },
  'anaphylaxis': {
    bodyMechanism:
        'गंभीर एलर्जी में शरीर की सुरक्षा प्रणाली किसी सामान्य भोजन, दवा या डंक पर ज़रूरत से ज़्यादा प्रतिक्रिया करती है। इससे ऐसे रसायन निकलते हैं जो नसों को ढीला कर देते हैं (जिससे बीपी गिर जाता है) और गले को गुब्बारे की तरह फुला देते हैं।',
    facts: [
      {
        action: 'जांघ के बाहरी हिस्से में एपिनेफ्रिन क्यों लगाते हैं?',
        reason:
            'जांघ के बाहरी हिस्से की बड़ी मांसपेशी में खून का बहाव बहुत तेज होता है, जिससे दवा सेकंडों में शरीर में पहुंचती है, गले की सूजन घटाती है और बीपी को वापस संभालती है।',
      },
      {
        action: 'पैर थोड़ा ऊपर उठाकर सीधा क्यों लिटाते हैं?',
        reason:
            'बीपी गिरने पर खून पैरों में जमा होने लगता है। पैर ऊपर करने से गुरुत्वाकर्षण खून को दिल और दिमाग की ओर वापस भेजने में मदद करता है।',
      },
    ],
    mythBuster:
        'सामान्य एलर्जी की गोलियां असर करने में 30 से 60 मिनट लेती हैं और सूजे हुए गले को नहीं खोल सकतीं — केवल एपिनेफ्रिन इंजेक्शन ही तुरंत जान बचाता है।',
  },
  'burns_scalds': {
    bodyMechanism:
        'जली हुई त्वचा को उस गर्म तवे की तरह समझें जिसे चूल्हे से उतार दिया गया हो — आग बंद होने के बाद भी तवा गर्म रहता है और अंदर पकाता रहता है। त्वचा भी गर्मी को अंदर रोक लेती है और मिनटों तक अंदरूनी परतों को नुकसान पहुंचाती रहती है।',
    facts: [
      {
        action: 'पूरे 20 मिनट तक ठंडे बहते पानी में क्यों रखते हैं?',
        reason:
            'थोड़ा सा पानी डालने से केवल ऊपरी सतह ठंडी होती है। 20 मिनट तक बहता सामान्य ठंडा पानी अंदर फंसी सारी गर्मी को बाहर खींच लेता है, जिससे घाव गहरा नहीं होता और निशान कम पड़ते हैं।',
      },
      {
        action: 'साफ क्लिंग फिल्म से हल्के से क्यों ढकते हैं?',
        reason:
            'जली त्वचा की खुली नसों पर हवा लगने से भी बहुत दर्द होता है। साफ क्लिंग फिल्म बिना चिपके हवा और कीटाणुओं को दूर रखती है।',
      },
    ],
    mythBuster:
        'बर्फ, मक्खन, तेल या टूथपेस्ट कभी न लगाएं: बर्फ नाजुक त्वचा को जमाकर नष्ट करती है, जबकि मक्खन और टूथपेस्ट गर्मी को अंदर कैद कर संक्रमण फैलाते हैं।',
  },
  'seizures_fainting': {
    bodyMechanism:
        'हमारा दिमाग हल्के बिजली के संकेतों से चलता है। दौरा दिमाग में आए एक छोटे बिजली के तूफ़ान जैसा होता है, जिसमें बहुत सारे संकेत एक साथ निकलते हैं और शरीर कांपने लगता है। तूफ़ान थमने पर दिमाग थक जाता है और शरीर ढीला पड़ जाता है।',
    facts: [
      {
        action: 'झटके रुकने पर करवट (Recovery Position) क्यों लिटाते हैं?',
        reason:
            'बेहोशी में पीठ के बल लेटने पर जीभ पीछे गिरकर सांस रोक सकती है या लार गले में अटक सकती है। करवट करने से गुरुत्वाकर्षण सांस का रास्ता खुला रखता है।',
      },
      {
        action: 'घड़ी देखकर दौरे का समय क्यों गिनते हैं?',
        reason:
            'ज़्यादातर दौरे 1–2 मिनट में खुद रुक जाते हैं। यदि यह 5 मिनट से ज़्यादा चले, तो दिमाग की ऊर्जा खत्म होने लगती है और अस्पताल की दवा ज़रूरी हो जाती है।',
      },
    ],
    mythBuster:
        'कोई इंसान अपनी जीभ कभी नहीं निगल सकता। मुंह में चम्मच, कपड़ा या उंगली डालने से केवल दांत टूटते हैं या जबड़े में चोट लगती है।',
  },
  'heart_attack_signs': {
    bodyMechanism:
        'हार्ट अटैक एक "पाइपलाइन जाम" की समस्या है — दिल को खून देने वाली नस में जमी चर्बी चटक जाती है और वहां थक्का बन जाता है। इसमें दिल अभी धड़क रहा होता है, इसलिए जल्दी मदद मिलने पर दिल की मांसपेशी को बचाया जा सकता है।',
    facts: [
      {
        action: 'व्यक्ति को शांत बैठाना और चलने न देना क्यों ज़रूरी है?',
        reason:
            'चलने या सीढ़ियां चढ़ने से दिल तेजी से धड़कता है और उसे ज़्यादा ऑक्सीजन चाहिए होती है — जो बंद नस में बेहद खतरनाक है। शांत बैठने से दिल सुरक्षित रहता है।',
      },
      {
        action: 'सलाह मिलने पर एस्पिरिन निगलने की जगह चबाने को क्यों कहते हैं?',
        reason:
            'चबाने से एस्पिरिन मुंह की झिल्ली से ही तेजी से खून में मिल जाती है और खून के थक्के को और बड़ा होने से रोकती है।',
      },
    ],
    mythBuster:
        'हार्ट अटैक में हमेशा फिल्मों जैसा सीने का तेज दर्द नहीं होता — महिलाओं, बुजुर्गों और डायबिटीज वाले लोगों में गैस जैसा भारीपन, जबड़े/पीठ में दर्द, ठंडा पसीना या अचानक थकान हो सकती है।',
  },
  'infant_choking_cpr': {
    bodyMechanism:
        'शिशु की सांस की नली पीने के स्ट्रॉ जितनी पतली होती है, इसलिए छोटा सा टुकड़ा भी उसे बंद कर सकता है। साथ ही, शिशु की पसलियां मुलायम होती हैं और पेट के अंगों (जैसे लिवर) को पूरी तरह ढक नहीं पातीं।',
    facts: [
      {
        action: 'थपकी देते समय शिशु का सिर छाती से नीचे क्यों रखते हैं?',
        reason:
            'नीचे झुकाने से गुरुत्वाकर्षण मदद करता है ताकि हर थपकी पर फंसी चीज़ आसानी से बाहर की ओर फिसल सके।',
      },
      {
        action: 'पेट की जगह छाती पर 2 उंगलियों से दबाव क्यों देते हैं?',
        reason:
            'शिशु के नरम पेट को दबाने से लिवर को चोट लग सकती है। छाती के बीच 2 उंगलियों का हल्का दबाव सुरक्षित रूप से फेफड़ों की हवा से रुकावट बाहर निकालता है।',
      },
    ],
    mythBuster:
        'शिशुओं में दिल अपने आप कम ही रुकता है — अक्सर यह सांस रुकने के कारण होता है। इसलिए शिशु CPR में हल्की बचाव फूंकें बहुत महत्वपूर्ण होती हैं।',
  },
  'asthma_attack': {
    bodyMechanism:
        'अस्थमा अटैक में फेफड़ों की छोटी हवा की नलियां सूज जाती हैं, उनमें बलगम भर जाता है और बाहर की मांसपेशियां उन्हें कसकर दबा देती हैं — जिससे सांस लेना वैसा लगता है जैसे किसी पिचके हुए स्ट्रॉ से हवा खींच रहे हों।',
    facts: [
      {
        action: 'सीधे बैठकर हल्का आगे क्यों झुकते हैं?',
        reason:
            'सीधे लेटने से पेट फेफड़ों पर दबाव डालता है। सीधे बैठकर हल्का आगे झुकने से फेफड़ों को फैलने की पूरी जगह मिलती है और कंधे की मांसपेशियां भी मदद करती हैं।',
      },
      {
        action: 'हर पफ के बीच रुककर धीमी सांस क्यों लेते हैं?',
        reason:
            'रेस्क्यू इनहेलर नलियों की जकड़न को मिनटों में खोलता है। अंतराल रखकर पफ लेने से पहला पफ रास्ता थोड़ा खोलता है ताकि अगला पफ फेफड़ों में और अंदर तक जा सके।',
      },
    ],
    mythBuster:
        'रोज़ाना लेने वाला प्रिवेंटर इनहेलर सूजन को धीरे-धीरे कई दिनों में कम करता है — अचानक अटैक में हमेशा तुरंत राहत वाला रेस्क्यू इनहेलर ही काम आता है।',
  },
  'diabetic_hypoglycemia': {
    bodyMechanism:
        'शुगर (ग्लूकोज) हमारे दिमाग का मुख्य ईंधन है। जब खून में शुगर बहुत कम हो जाती है, तो शरीर खतरे की घंटी बजाता है (कंपकंपी और ठंडा पसीना), और फिर दिमाग की शक्ति कम होने लगती है (भ्रम या बेहोशी)।',
    facts: [
      {
        action: '15 ग्राम सादा, तेज शुगर (जूस या ग्लूकोज) क्यों देते हैं?',
        reason:
            'तरल और सरल शुगर को पचने में समय नहीं लगता — यह 10 से 15 मिनट में सीधे पेट से खून में पहुंचकर दिमाग को दोबारा ईंधन दे देती है।',
      },
      {
        action: 'दोबारा शुगर देने से पहले 15 मिनट इंतज़ार क्यों करते हैं?',
        reason:
            'दी गई शुगर को खून में दिखने में लगभग 15 मिनट लगते हैं। जल्दी-जल्दी ज़्यादा मीठा देने से बाद में शुगर बहुत अधिक बढ़ सकती है।',
      },
    ],
    mythBuster:
        'चॉकलेट, बिस्कुट या आइसक्रीम में चिकनाई (फैट) होती है जो पेट में पचने की गति धीमी कर देती है — ये कम शुगर की आपात स्थिति में बहुत देर से असर करते हैं।',
  },
  'snake_bite': {
    bodyMechanism:
        'ज़्यादातर सांपों का जहर सीधे तेज़ खून की नसों में नहीं, बल्कि त्वचा के नीचे धीमी बहने वाली पानी जैसी नलियों में जाता है। वे नलियां तभी आगे बढ़ती हैं जब आपकी मांसपेशियां हिलती हैं।',
    facts: [
      {
        action: 'पीड़ित को बिल्कुल स्थिर रखना और अंग न हिलाना क्यों ज़रूरी है?',
        reason:
            'चलने या घबराने से मांसपेशियां पंप की तरह जहर को दिल और फेफड़ों की ओर धकेलती हैं। अंग को स्थिर रखने से जहर का फैलना बहुत धीमा हो जाता है और अस्पताल पहुंचने का कीमती समय मिल जाता है।',
      },
      {
        action: 'अंगूठी, चूड़ियां और घड़ी तुरंत क्यों उतारनी चाहिए?',
        reason:
            'सांप के जहर से काटे गए हिस्से में तेजी से सूजन आती है। तंग गहने सूजन के साथ खून का बहाव रोक सकते हैं।',
      },
    ],
    mythBuster:
        'घाव को ब्लेड से काटना या मुंह से जहर चूसना बेअसर है — जहर तुरंत ऊतकों में घुल जाता है, और काटने से केवल गंभीर संक्रमण और अधिक रक्तस्राव होता है।',
  },
  'spinal_injury': {
    bodyMechanism:
        'हमारी रीढ़ की हड्डी सुरक्षा छल्लों की एक श्रृंखला है जिसके अंदर मुख्य नसों का केबल (स्पाइनल कॉर्ड) होता है — यही दिमाग से हाथ-पैरों तक संदेश पहुंचाता है। तेज गिरने या एक्सीडेंट के बाद इनमें से कोई छल्ला चटककर ढीला हो सकता है।',
    facts: [
      {
        action: 'सिर और गर्दन को सीधी रेखा में स्थिर क्यों पकड़े रहते हैं?',
        reason:
            'यदि चटकी हुई हड्डी ज़रा भी खिसकती या मुड़ती है, तो उसका नुकीला किनारा अंदर के नसों के केबल को दबा या काट सकता है, जिससे स्थायी लकवा हो सकता है।',
      },
      {
        action: 'बाइक हेलमेट क्यों नहीं उतारना चाहिए?',
        reason:
            'कसा हुआ हेलमेट खींचने से गर्दन झटके से मुड़ती है। मेडिकल टीम बिना गर्दन हिलाए हेलमेट उतारने के विशेष तरीके जानती है।',
      },
    ],
    mythBuster:
        'यदि घायल की सांस बंद हो जाए, तो जान बचाने के लिए सावधानी से CPR शुरू करना फिर भी पहली प्राथमिकता है — ऑक्सीजन की कमी कुछ ही मिनटों में जान ले सकती है।',
  },
};

const CLINICAL_EN: Record<string, RawScienceInfo> = {
  'cpr_adult': {
    bodyMechanism:
        'Cardiac arrest (commonly triggered by ventricular fibrillation or pulseless VT) halts cardiac output. Without perfusion, cerebral ATP depletes within 4–6 minutes, causing irreversible hypoxic-ischemic encephalopathy.',
    facts: [
      {
        action: '5–6 cm sternal compression depth',
        reason:
            'Generates intrathoracic pressure and direct cardiac compression between the sternum and thoracic vertebrae, producing ~25–30% of normal cardiac output and sustaining coronary perfusion pressure (CPP ≥15 mmHg).',
      },
      {
        action: 'Complete chest wall recoil',
        reason:
            'Negative intrathoracic pressure during passive decompression drives venous return to the right atrium and ventricular filling prior to the next systole.',
      },
      {
        action: '100–120 compressions/min & early defibrillation',
        reason:
            'Balances stroke volume and diastolic filling time; biphasic AED defibrillation depolarizes chaotic myocardial cells simultaneously so the SA node can resume organized sinus rhythm.',
      },
    ],
    mythBuster:
        'Lay rescuers should not delay CPR for carotid pulse palpation — pulse checks have <55% sensitivity under stress and significantly increase no-flow time.',
    reference: 'American Heart Association (AHA) & ERC Adult BLS Guidelines',
  },
  'choking_adult': {
    bodyMechanism:
        'Complete supraglottic or laryngeal foreign-body airway obstruction (FBAO) prevents alveolar ventilation, causing rapid arterial hypoxemia, hypercapnia, and hypoxic arrest.',
    facts: [
      {
        action: '5 interscapular back blows',
        reason:
            'Creates abrupt intrathoracic pressure transients and mechanical vibration along the tracheobronchial tree to dislodge the impacted bolus.',
      },
      {
        action: 'Subdiaphragmatic abdominal thrusts',
        reason:
            'Elevates the diaphragm rapidly, compressing residual lung volume (FRC + RV) to generate an artificial cough peak expiratory pressure.',
      },
    ],
    mythBuster:
        'Blind digital sweeps risk impacting the foreign body further into the glottic aperture or causing mucosal trauma.',
    reference: 'AHA & Red Cross Airway Obstruction First-Aid Protocol',
  },
  'stroke_fast': {
    bodyMechanism:
        'Acute ischemic stroke (~85% of cases) occludes a cerebral artery, creating an infarcted core surrounded by an electrically silent but potentially salvageable ischemic penumbra (~1.9 million neurons lost/min).',
    facts: [
      {
        action: 'FAST neurological screen',
        reason:
            'Detects focal motor cortex, corticobulbar, or Broca/Wernicke territory deficits corresponding to middle or anterior cerebral artery occlusion.',
      },
      {
        action: 'Documenting Last Known Well (LKW) time',
        reason:
            'Determines eligibility for IV thrombolysis (alteplase/tenecteplase within 4.5h) or mechanical thrombectomy (up to 24h with perfusion imaging).',
      },
    ],
    mythBuster:
        'Antiplatelets (aspirin) are contraindicated pre-CT because ~15% of strokes are intracerebral or subarachnoid hemorrhages.',
    reference: 'AHA/ASA Acute Ischemic Stroke Guidelines',
  },
  'severe_bleeding': {
    bodyMechanism:
        'Acute loss of >15–30% circulating blood volume precipitates hypovolemic/hemorrhagic shock, tissue hypoperfusion, lactic acidosis, and the lethal triad (hypothermia, acidosis, coagulopathy).',
    facts: [
      {
        action: 'Sustained direct pressure & hemostatic layering',
        reason:
            'Reduces transmural vascular pressure to allow primary platelet aggregation and secondary fibrin cross-linking without shearing fragile clots.',
      },
      {
        action: 'Proximal tourniquet for refractory extremity hemorrhage',
        reason:
            'Occludes arterial inflow proximal to the injury when direct pressure fails; noting application time prevents prolonged ischemic rhabdomyolysis.',
      },
    ],
    mythBuster:
        'Hypothermia (<35°C) impairs coagulation cascade enzyme kinetics and platelet function — active warming is hemostatically critical.',
    reference: 'ACS Stop the Bleed & Prehospital Trauma Life Support (PHTLS)',
  },
  'anaphylaxis': {
    bodyMechanism:
        'IgE-mediated mast cell and basophil degranulation releases histamine, tryptase, and leukotrienes, inducing systemic vasodilation, capillary leak (distributive shock), and laryngeal/bronchial edema.',
    facts: [
      {
        action: 'IM epinephrine in the anterolateral vastus lateralis',
        reason:
            'α1-adrenergic agonism restores systemic vascular resistance and reverses mucosal edema; β2-agonism bronchodilates; vastus lateralis provides peak plasma levels in ~8 min.',
      },
      {
        action: 'Supine positioning with lower-extremity elevation',
        reason:
            'Prevents "empty ventricle syndrome" and sudden cardiovascular collapse caused by orthostatic venous pooling during distributive shock.',
      },
    ],
    mythBuster:
        'H1/H2 antihistamines and corticosteroids have slow onset and do not reverse bronchospasm or distributive shock.',
    reference: 'World Allergy Organization (WAO) Anaphylaxis Guidelines',
  },
  'burns_scalds': {
    bodyMechanism:
        'Thermal injury transfers latent heat into the dermis, causing coagulative necrosis in the zone of coagulation surrounded by a vulnerable zone of stasis where microthrombosis can deepen the burn.',
    facts: [
      {
        action: '20 minutes of cool (12–18°C) running water',
        reason:
            'Dissipates retained dermal heat, preserves microcirculation in the zone of stasis, and limits inflammatory mediator release.',
      },
      {
        action: 'Polyvinyl chloride cling-film dressing',
        reason:
            'Protects exposed C-fiber nociceptors from air currents, reduces evaporative fluid loss, and forms an impermeable barrier against nosocomial pathogens.',
      },
    ],
    mythBuster:
        'Ice induces intense peripheral vasoconstriction, worsening dermal ischemia in the zone of stasis.',
    reference: 'International Society for Burn Injuries (ISBI) & ANZBA',
  },
  'seizures_fainting': {
    bodyMechanism:
        'A generalized tonic-clonic seizure results from paroxysmal hypersynchronous cortical discharges, followed by a postictal phase of neuronal exhaustion, hypotonia, and depressed airway reflexes.',
    facts: [
      {
        action: 'Lateral recovery positioning post-ictally',
        reason:
            'Prevents posterior tongue displacement and passive aspiration of oral secretions or emesis during postictal obtundation.',
      },
      {
        action: 'Monitoring duration (>5 min threshold)',
        reason:
            'Seizures exceeding 5 minutes meet operational criteria for status epilepticus, risking excitotoxic neuronal injury and requiring IV benzodiazepines.',
      },
    ],
    mythBuster:
        'Inserting oral objects does not prevent tongue biting (which occurs at tonic onset) and risks dental fracture or airway obstruction.',
    reference: 'International League Against Epilepsy (ILAE) & Epilepsy Foundation',
  },
  'heart_attack_signs': {
    bodyMechanism:
        'Acute coronary syndrome (ACS) arises from atherosclerotic plaque rupture and intracoronary thrombus formation, causing myocardial ischemia and progressive necrosis from subendocardium outward.',
    facts: [
      {
        action: 'Physical rest in semi-Fowler position',
        reason:
            'Minimizes sympathetic tone, heart rate, and myocardial oxygen consumption (MVO2) distal to the occluded coronary artery.',
      },
      {
        action: 'Chewed non-enteric-coated aspirin (300–325 mg)',
        reason:
            'Buccal absorption rapidly achieves irreversible COX-1 acetylation in platelets, inhibiting thromboxane A2-mediated thrombus propagation.',
      },
    ],
    mythBuster:
        'Diabetic autonomic neuropathy and sex-specific presentation frequently mask angina as epigastric discomfort, dyspnea, or diaphoresis.',
    reference: 'AHA/ACC Acute Coronary Syndromes Guidelines',
  },
  'infant_choking_cpr': {
    bodyMechanism:
        'Infants have a small-caliber airway (prone to complete obstruction by edema/solids), a prominent occiput, and a relatively large, unprotected liver extending below the costal margin.',
    facts: [
      {
        action: 'Head-down prone positioning for back blows',
        reason:
            'Combines gravitational drainage with percussive thoracic pressure spikes to clear subglottic obstructions.',
      },
      {
        action: '2-finger sternal thrusts instead of abdominal thrusts',
        reason:
            'Avoids hepatic or splenic laceration beneath the compliant infant ribcage while generating sufficient intrathoracic expulsion pressure.',
      },
    ],
    mythBuster:
        'Pediatric cardiac arrest is predominantly asphyxial rather than primary arrhythmic — early ventilation alongside compressions is essential.',
    reference: 'AHA Pediatric Basic Life Support (PBLS) Guidelines',
  },
  'asthma_attack': {
    bodyMechanism:
        'Acute asthma exacerbation involves bronchospasm, airway mucosal edema, and mucus plugging, causing severe expiratory flow limitation, air trapping (dynamic hyperinflation), and ventilation-perfusion mismatch.',
    facts: [
      {
        action: 'Upright tripod posture',
        reason:
            'Recruits accessory inspiratory muscles (sternocleidomastoid, scalenes) and optimizes diaphragmatic excursion.',
      },
      {
        action: 'Titrated short-acting β2-agonist (SABA) puffs',
        reason:
            'Activates bronchial smooth-muscle β2 receptors, increasing cAMP to induce bronchodilation; sequential puffs progressively improve distal aerosol deposition.',
      },
    ],
    mythBuster:
        'Inhaled corticosteroids (ICS) act via genomic anti-inflammatory pathways over days and provide no acute bronchodilation.',
    reference: 'GINA (Global Initiative for Asthma) Acute Care Guidelines',
  },
  'diabetic_hypoglycemia': {
    bodyMechanism:
        'Brain tissue lacks significant glycogen stores and depends on continuous glucose transport. Levels <70 mg/dL trigger autonomic counter-regulation (epinephrine) followed by neuroglycopenia (<54 mg/dL).',
    facts: [
      {
        action: '15 g rapid-acting simple carbohydrate',
        reason:
            'Monosaccharides/disaccharides undergo rapid intestinal absorption via SGLT1/GLUT2, restoring euglycemia within 10–15 minutes.',
      },
      {
        action: '15-minute recheck interval',
        reason:
            'Accounts for gastric emptying and capillary-venous equilibration lag, preventing iatrogenic rebound hyperglycemia.',
      },
    ],
    mythBuster:
        'Lipid-rich snacks delay gastric emptying via cholecystokinin release, blunting the acute glycemic rise needed in neuroglycopenia.',
    reference: 'American Diabetes Association (ADA) Standards of Care',
  },
  'snake_bite': {
    bodyMechanism:
        'Most snake venoms (hemotoxins, neurotoxins, cytotoxins) have high molecular weights and are initially absorbed via subcutaneous lymphatic channels rather than direct venous entry.',
    facts: [
      {
        action: 'Strict immobilization & splinting at/below heart level',
        reason:
            'Eliminates skeletal-muscle pumping of lymphatic vessels, markedly delaying systemic envenomation and neurotoxic/coagulopathic progression.',
      },
      {
        action: 'Early removal of constrictive jewelry',
        reason:
            'Metalloproteinases and phospholipases cause rapid capillary leak and compartment edema, risking circumferential tourniquet ischemia.',
      },
    ],
    mythBuster:
        'Incision and suction remove negligible venom while increasing secondary bacterial infection, tissue necrosis, and hemorrhage.',
    reference: 'WHO Guidelines for the Management of Snakebites',
  },
  'spinal_injury': {
    bodyMechanism:
        'High-energy axial loading, hyperflexion, or rotation can destabilize cervical/thoracolumbar vertebrae, risking primary mechanical cord compression or secondary ischemic cord injury.',
    facts: [
      {
        action: 'Manual in-line stabilization (MILS)',
        reason:
            'Maintains neutral anatomic alignment of the cervical spine, preventing bony fragments from encroaching on the spinal canal.',
      },
      {
        action: 'Leaving motorcycle helmets in place',
        reason:
            'Unassisted helmet removal induces uncontrolled cervical flexion/extension; trained two-person removal is required if airway access is needed.',
      },
    ],
    mythBuster:
        'Airway and circulation always supersede spinal precautions — hypoxic arrest occurs within minutes if CPR or airway opening is withheld.',
    reference: 'ATLS & Prehospital Spinal Motion Restriction Guidelines',
  },
};

const CLINICAL_HI: Record<string, RawScienceInfo> = {
  'cpr_adult': {
    bodyMechanism:
        'कार्डियक अरेस्ट (अक्सर वेंट्रिकुलर फाइब्रिलेशन या पल्सलेस VT से) में कार्डियक आउटपुट रुक जाता है। बिना परफ्यूजन के 4–6 मिनट में सेरेब्रल ATP समाप्त होकर अपरिवर्तनीय हाइपोक्सिक-इस्केमिक क्षति होती है।',
    facts: [
      {
        action: '5–6 सेमी स्टर्नल कम्प्रेशन गहराई',
        reason:
            'इंट्राथोरैसिक दबाव और स्टर्नम-रीढ़ के बीच सीधा हृदय दबाव उत्पन्न कर सामान्य कार्डियक आउटपुट का ~25–30% प्रदान करता है और कोरोनरी परफ्यूजन प्रेशर (CPP ≥15 mmHg) बनाए रखता है।',
      },
      {
        action: 'पूर्ण चेस्ट रिकॉइल',
        reason:
            'निष्क्रिय विस्तार से बनने वाला नकारात्मक इंट्राथोरैसिक दबाव दाएं एट्रियम में वीनस रिटर्न और अगली सिस्टोल के लिए वेंट्रिकुलर फिलिंग बढ़ाता है।',
      },
      {
        action: '100–120 दबाव/मिनट और प्रारंभिक डिफिब्रिलेशन',
        reason:
            'स्ट्रोक वॉल्यूम और डायस्टोलिक फिलिंग का संतुलन रखता है; बाइफेज़िक AED मायोकार्डियल कोशिकाओं को एक साथ डीपोलराइज कर साइनस रिदम बहाल करता है।',
      },
    ],
    mythBuster:
        'गैर-चिकित्सकीय बचावकर्ता को कैरोटिड पल्स जांचने में समय नहीं गंवाना चाहिए — तनाव में इसकी सटीकता 55% से कम होती है।',
    reference: 'American Heart Association (AHA) & ERC Adult BLS Guidelines',
  },
  'choking_adult': {
    bodyMechanism:
        'पूर्ण सुप्राग्लोटिक या लैरिंजियल फॉरेन-बॉडी ऑब्स्ट्रक्शन (FBAO) एल्वियोलर वेंटिलेशन को रोकता है, जिससे तीव्र हाइपोक्सीमिया, हाइपरकैप्निया और हाइपोक्सिक अरेस्ट होता है।',
    facts: [
      {
        action: '5 इंटरस्कैपुलर बैक ब्लोज़',
        reason:
            'इंट्राथोरैसिक दबाव में अचानक उछाल और यांत्रिक कंपन उत्पन्न कर फंसी वस्तु को ढीला करता है।',
      },
      {
        action: 'सबडायफ्राग्मैटिक एब्डॉमिनल थ्रस्ट्स',
        reason:
            'डायाफ्राम को तेजी से ऊपर उठाकर अवशिष्ट फेफड़ों की हवा (FRC + RV) को संपीड़ित करता है और कृत्रिम खांसी जैसा निष्कासन दबाव बनाता है।',
      },
    ],
    mythBuster:
        'ब्लाइंड डिजिटल स्वीप वस्तु को ग्लोटिक एपर्चर में और गहराई तक धकेल सकता है।',
    reference: 'AHA & Red Cross Airway Obstruction First-Aid Protocol',
  },
  'stroke_fast': {
    bodyMechanism:
        'एक्यूट इस्केमिक स्ट्रोक (~85% मामले) सेरेब्रल धमनी को बंद कर इन्फार्क्ट कोर और उसके चारों ओर इस्केमिक पेनम्ब्रा बनाता है (~19 लाख न्यूरॉन्स/मिनट क्षति)।',
    facts: [
      {
        action: 'FAST न्यूरोलॉजिकल स्क्रीनिंग',
        reason:
            'मध्य या अग्र सेरेब्रल धमनी अवरोध से जुड़े फोकल मोटर कॉर्टेक्स, कॉर्टिकोबल्बार या भाषा क्षेत्र के दोषों की तुरंत पहचान करता है।',
      },
      {
        action: 'Last Known Well (LKW) समय नोट करना',
        reason:
            'IV थ्रोम्बोलाइसिस (4.5 घंटे के भीतर) या मैकेनिकल थ्रोम्बेक्टॉमी (24 घंटे तक) की पात्रता निर्धारित करता है।',
      },
    ],
    mythBuster:
        'CT स्कैन से पहले एस्पिरिन वर्जित है क्योंकि ~15% स्ट्रोक इंट्रासेरेब्रल या सबअरैक्नॉइड रक्तस्राव के कारण होते हैं।',
    reference: 'AHA/ASA Acute Ischemic Stroke Guidelines',
  },
  'severe_bleeding': {
    bodyMechanism:
        '>15–30% रक्त की हानि हाइपोवोलेमिक/हेमोरेजिक शॉक, ऊतक हाइपोपरफ्यूजन, लैक्टिक एसिडोसिस और घातक ट्रायड (हाइपोथर्मिया, एसिडोसिस, कोएगुलोपैथी) उत्पन्न करती है।',
    facts: [
      {
        action: 'निरंतर सीधा दबाव और हीमोस्टैटिक लेयरिंग',
        reason:
            'ट्रांसम्यूरल वैस्कुलर प्रेशर घटाकर प्राथमिक प्लेटलेट एग्रीगेशन और द्वितीयक फाइब्रिन क्रॉस-लिंकिंग को सुरक्षित रखता है।',
      },
      {
        action: 'अनियंत्रित अंग रक्तस्राव में प्रॉक्सिमल टूर्निकेट',
        reason:
            'सीधे दबाव के विफल होने पर धमनी प्रवाह को अवरुद्ध करता है; समय नोट करना इस्केमिक रैबडोमायोलिसिस से बचाता है।',
      },
    ],
    mythBuster:
        'हाइपोथर्मिया (<35°C) कोएगुलेशन कैस्केड एंजाइम्स और प्लेटलेट कार्य को बाधित करता है — शरीर को गर्म रखना आवश्यक है।',
    reference: 'ACS Stop the Bleed & Prehospital Trauma Life Support (PHTLS)',
  },
  'anaphylaxis': {
    bodyMechanism:
        'IgE-मध्यस्थ मास्ट सेल और बेसोफिल डीग्रेनुलेशन से हिस्टामाइन व ल्यूकोट्रिएन्स निकलते हैं, जिससे सिस्टमिक वैसोडायलेशन, कैपिलरी लीक (डिस्ट्रीब्यूटिव शॉक) और लैरिंजियल एडिमा होता है।',
    facts: [
      {
        action: 'एंटेरोलेटरल वास्टस लेटरलिस में IM एपिनेफ्रिन',
        reason:
            'α1-एड्रीनर्जिक क्रिया वैस्कुलर रेजिस्टेंस बढ़ाती है और सूजन घटाती है; β2-क्रिया ब्रोंकोडायलेशन करती है (~8 मिनट में पीक प्लाज्मा स्तर)।',
      },
      {
        action: 'पैर ऊंचे कर सुपाइन स्थिति',
        reason:
            'डिस्ट्रीब्यूटिव शॉक में ऑर्थोस्टैटिक वीनस पूलिंग और "एम्प्टी वेंट्रिकल सिंड्रोम" से होने वाले कोलैप्स को रोकता है।',
      },
    ],
    mythBuster:
        'H1/H2 एंटीहिस्टामाइन और स्टेरॉयड धीमे असर करते हैं और ब्रोंकोस्पाज़्म या शॉक को तुरंत ठीक नहीं कर सकते।',
    reference: 'World Allergy Organization (WAO) Anaphylaxis Guidelines',
  },
  'burns_scalds': {
    bodyMechanism:
        'थर्मल चोट डर्मिस में गुप्त ऊष्मा छोड़ती है, जिससे कोएगुलेशन ज़ोन के चारों ओर स्टैसिस ज़ोन में माइक्रोथ्रोम्बोसिस से घाव गहरा हो सकता है।',
    facts: [
      {
        action: '20 मिनट तक 12–18°C बहता पानी',
        reason:
            'अवशिष्ट डर्मल ऊष्मा को बाहर निकालता है, स्टैसिस ज़ोन में माइक्रोसर्कुलेशन बचाता है और इन्फ्लेमेटरी मीडियाटर्स कम करता है।',
      },
      {
        action: 'PVC क्लिंग-फिल्म ड्रेसिंग',
        reason:
            'खुले C-फाइबर नोसिसेप्टर्स को हवा से बचाती है, वाष्पीकरण द्रव हानि कम करती है और जीवाणु अवरोध बनाती है।',
      },
    ],
    mythBuster:
        'बर्फ तीव्र पेरिफेरल वैसोकंस्ट्रिक्शन पैदा करती है जिससे स्टैसिस ज़ोन में डर्मल इस्केमिया बढ़ जाता है।',
    reference: 'International Society for Burn Injuries (ISBI) & ANZBA',
  },
  'seizures_fainting': {
    bodyMechanism:
        'जनरलाइज्ड टॉनिक-क्लोनिक दौरा पैरोक्सिस्मल हाइपरसिंक्रोनस कॉर्टिकल डिस्चार्ज से होता है, जिसके बाद पोस्टिक्टल अवस्था में हाइपोटोनिया और मंद एयरवे रिफ्लेक्स रहते हैं।',
    facts: [
      {
        action: 'पोस्टिक्टल लेटरल रिकवरी पोजिशन',
        reason:
            'चेतना मंद रहने के दौरान जीभ के पीछे गिरने और स्राव के एस्पिरेशन को रोकती है।',
      },
      {
        action: 'अवधि की निगरानी (>5 मिनट सीमा)',
        reason:
            '5 मिनट से अधिक का दौरा स्टेटस एपिलेप्टिकस के मानदंड में आता है, जिसमें एक्सिटोटॉक्सिक न्यूरोनल क्षति का खतरा रहता है।',
      },
    ],
    mythBuster:
        'मुंह में वस्तु डालना जीभ कटने से नहीं बचाता (जो टॉनिक शुरुआत में होता है) बल्कि दांत टूटने का खतरा बढ़ाता है।',
    reference: 'International League Against Epilepsy (ILAE) & Epilepsy Foundation',
  },
  'heart_attack_signs': {
    bodyMechanism:
        'एक्यूट कोरोनरी सिंड्रोम (ACS) एथेरोस्क्लेरोटिक प्लाक फटने और इंट्राकोरोनरी थ्रोम्बस बनने से होता है, जिससे सबएंडोकार्डियम से बाहर की ओर मायोकार्डियल इस्केमिया बढ़ता है।',
    facts: [
      {
        action: 'सेमी-फाउलर स्थिति में शारीरिक विश्राम',
        reason:
            'सिम्पैथेटिक टोन, हृदय गति और अवरुद्ध धमनी के आगे मायोकार्डियल ऑक्सीजन खपत (MVO2) को कम करता है।',
      },
      {
        action: 'चबाई हुई नॉन-एंटरिक एस्पिरिन (300–325 mg)',
        reason:
            'बकल अवशोषण द्वारा प्लेटलेट्स में COX-1 का अपरिवर्तनीय अवरोध कर थ्रोम्बोक्सेन A2 मध्यस्थ थक्का वृद्धि रोकती है।',
      },
    ],
    mythBuster:
        'डायबिटिक ऑटोनॉमिक न्यूरोपैथी और महिलाओं में एंजाइना अक्सर एपिगैस्ट्रिक बेचैनी, डिस्पनिया या पसीने के रूप में दिखता है।',
    reference: 'AHA/ACC Acute Coronary Syndromes Guidelines',
  },
  'infant_choking_cpr': {
    bodyMechanism:
        'शिशुओं की श्वासनली संकरी होती है, ऑक्सीपुट बड़ा होता है और कॉस्टल मार्जिन के नीचे लिवर अपेक्षाकृत असुरक्षित होता है।',
    facts: [
      {
        action: 'हेड-डाउन प्रोन पोजिशन में बैक ब्लोज़',
        reason:
            'सबग्लोटिक अवरोध को हटाने के लिए गुरुत्वाकर्षण और थोरैसिक दबाव उछाल का संयोजन करता है।',
      },
      {
        action: 'पेट के बजाय 2-उंगली स्टर्नल थ्रस्ट्स',
        reason:
            'लिवर या स्प्लीन लैसरेशन से बचाते हुए पर्याप्त इंट्राथोरैसिक निष्कासन दबाव उत्पन्न करता है।',
      },
    ],
    mythBuster:
        'शिशुओं में कार्डियक अरेस्ट मुख्यतः एस्फिक्सियल (श्वसन जनित) होता है — दबाव के साथ वेंटिलेशन अत्यंत आवश्यक है।',
    reference: 'AHA Pediatric Basic Life Support (PBLS) Guidelines',
  },
  'asthma_attack': {
    bodyMechanism:
        'तीव्र अस्थमा में ब्रोंकोस्पाज़्म, म्यूकोसल एडिमा और म्यूकस प्लगिंग से एक्सपिरेटरी फ्लो लिमिटेशन, डायनामिक हाइपरइन्फ्लेशन और V/Q मिसमैच होता है।',
    facts: [
      {
        action: 'सीधी ट्राइपॉड मुद्रा',
        reason:
            'सहायक श्वसन मांसपेशियों (स्टर्नोक्लीडोमैस्टॉइड, स्केलीन) को सक्रिय कर डायाफ्रामिक गति को बेहतर बनाती है।',
      },
      {
        action: 'टाइट्रेटेड शॉर्ट-एक्टिंग β2-एगोनिस्ट (SABA) पफ',
        reason:
            'ब्रोंकियल स्मूथ मसल β2 रिसेप्टर्स को सक्रिय कर cAMP बढ़ाती है और ब्रोंकोडायलेशन करती है।',
      },
    ],
    mythBuster:
        'इन्हेल्ड कॉर्टिकोस्टेरॉयड्स (ICS) जीनोमिक मार्ग से दिनों में सूजन घटाते हैं और तीव्र अटैक में ब्रोंकोडायलेशन नहीं करते।',
    reference: 'GINA (Global Initiative for Asthma) Acute Care Guidelines',
  },
  'diabetic_hypoglycemia': {
    bodyMechanism:
        'मस्तिष्क ऊतक में ग्लाइकोजन भंडार नगण्य होते हैं। <70 mg/dL स्तर पर ऑटोनॉमिक काउंटर-रेगुलेशन (एपिनेफ्रिन) और <54 mg/dL पर न्यूरोग्लाइकोपेनिया होता है।',
    facts: [
      {
        action: '15 ग्राम रैपिड-एक्टिंग सरल कार्बोहाइड्रेट',
        reason:
            'मोनो/डाइसैकेराइड SGLT1/GLUT2 के माध्यम से 10–15 मिनट में तेजी से अवशोषित होकर यूग्लाइसीमिया बहाल करते हैं।',
      },
      {
        action: '15 मिनट का पुनर्मूल्यांकन अंतराल',
        reason:
            'गैस्ट्रिक एम्प्टिंग और कैपिलरी-वीनस संतुलन समय का ध्यान रखकर रिबाउंड हाइपरग्लाइसीमिया से बचाता है।',
      },
    ],
    mythBuster:
        'लिपिड-युक्त खाद्य पदार्थ कोलेसिस्टोकाइनिन स्राव के माध्यम से गैस्ट्रिक एम्प्टिंग को धीमा कर ग्लाइसेमिक वृद्धि रोकते हैं।',
    reference: 'American Diabetes Association (ADA) Standards of Care',
  },
  'snake_bite': {
    bodyMechanism:
        'अधिकांश सर्प विष (हीमोटॉक्सिन, न्यूरोटॉक्सिन) उच्च आणविक भार वाले होते हैं और पहले सबक्यूटेनियस लिम्फैटिक चैनलों से अवशोषित होते हैं।',
    facts: [
      {
        action: 'अंग का पूर्ण स्थिरीकरण और स्प्लिंटिंग',
        reason:
            'कंकाल मांसपेशियों द्वारा लिम्फैटिक पंपिंग को रोककर सिस्टमिक एनवेनोमेशन को काफी धीमा करता है।',
      },
      {
        action: 'कसे हुए आभूषण जल्दी हटाना',
        reason:
            'मेटैलोप्रोटीनेज़ और फॉस्फोलाइपेज़ तेजी से कैपिलरी लीक और कम्पार्टमेंट एडिमा उत्पन्न करते हैं।',
      },
    ],
    mythBuster:
        'चीरा लगाने और चूसने से नगण्य विष निकलता है जबकि द्वितीयक जीवाणु संक्रमण और ऊतक नेक्रोसिस बढ़ता है।',
    reference: 'WHO Guidelines for the Management of Snakebites',
  },
  'spinal_injury': {
    bodyMechanism:
        'उच्च-ऊर्जा एक्सियल लोडिंग, हाइपरफ्लेक्सन या रोटेशन सर्वाइकल/थोराकोलम्बर कशेरुकाओं को अस्थिर कर मैकेनिकल या इस्केमिक कॉर्ड इंजरी पैदा कर सकता है।',
    facts: [
      {
        action: 'मैनुअल इन-लाइन स्टेबिलाइजेशन (MILS)',
        reason:
            'सर्वाइकल स्पाइन का तटस्थ संरेखण बनाए रखकर हड्डी के टुकड़ों को स्पाइनल कैनाल में जाने से रोकता है।',
      },
      {
        action: 'मोटरसाइकिल हेलमेट न उतारना',
        reason:
            'अप्रशिक्षित हेलमेट हटाने से अनियंत्रित सर्वाइकल फ्लेक्सन/एक्सटेंशन होता है।',
      },
    ],
    mythBuster:
        'एयरवे और सर्कुलेशन हमेशा स्पाइनल प्रिकॉशन से ऊपर हैं — CPR रोकने पर मिनटों में हाइपोक्सिक मृत्यु हो सकती है।',
    reference: 'ATLS & Prehospital Spinal Motion Restriction Guidelines',
  },
};

export function getEmergencyScience(
  guideId: string,
  language: AwarenessLanguage,
  depth: ScienceDepth = "simple"
): EmergencyScienceInfo | undefined {
  const map =
    depth === "clinical"
      ? language === "hi"
        ? CLINICAL_HI
        : CLINICAL_EN
      : language === "hi"
        ? SIMPLE_HI
        : SIMPLE_EN;
  const entry = map[guideId];
  if (!entry) return undefined;
  return {
    ...entry,
    reference: entry.reference ?? DEFAULT_REF,
  };
}
