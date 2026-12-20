"""Teacher-reviewable illustrations. Each entry has a hook, worked example and transfer question.
The first choice is correct. The service shuffles choices before presenting a draft.
"""

LESSONS = {
    "inertia": {
        "English": (
            "Why do you lean forward when a bus stops?",
            "The bus slows down. Your upper body keeps moving forward for a moment.",
            "A trolley stops suddenly. Which way does a loose ball on it tend to move?",
            [
                "Forward relative to the trolley",
                "Backward relative to the trolley",
                "It stops instantly with the trolley",
            ],
            "The ball was already moving. Inertia keeps it moving forward as the trolley slows down.",
        ),
        "Hindi": (
            "बस रुकते ही आप आगे क्यों झुकते हैं?",
            "बस धीमी होती है। आपके शरीर का ऊपरी हिस्सा कुछ पल आगे बढ़ता रहता है।",
            "चलती गाड़ी अचानक रुकी। उस पर रखी ढीली गेंद गाड़ी की तुलना में किधर जाएगी?",
            ["आगे की ओर", "पीछे की ओर", "गाड़ी के साथ तुरंत रुक जाएगी"],
            "गेंद पहले से चल रही थी। जड़त्व के कारण वह कुछ पल आगे बढ़ती रहती है।",
        ),
        "Marathi": (
            "बस थांबली की आपण पुढे का झुकतो?",
            "बसचा वेग कमी होतो. आपल्या शरीराचा वरचा भाग क्षणभर पुढे जात राहतो.",
            "चालती हातगाडी अचानक थांबली. तिच्यावरचा मोकळा चेंडू गाडीच्या मानाने कोणत्या दिशेने जाईल?",
            ["पुढे", "मागे", "गाडीसोबत लगेच थांबेल"],
            "चेंडू आधीच गतीत होता. जडत्वामुळे तो क्षणभर पुढे जात राहतो.",
        ),
    },
    "evaporation": {
        "English": (
            "Where does the water go when a puddle dries?",
            "Water molecules leave the surface and mix with the air as invisible vapour.",
            "Which change also happens when a wet shirt dries?",
            [
                "Liquid water becomes water vapour",
                "Water vapour becomes liquid",
                "Liquid water becomes ice",
            ],
            "The water escapes from the fabric as vapour. This is evaporation.",
        ),
        "Hindi": (
            "गड्ढे का पानी सूखने पर कहाँ जाता है?",
            "सतह से पानी के अणु निकलकर भाप के रूप में हवा में मिल जाते हैं।",
            "गीली कमीज सूखने पर पानी में क्या बदलाव होता है?",
            ["पानी भाप बनता है", "भाप पानी बनती है", "पानी बर्फ बनता है"],
            "कपड़े का पानी वाष्प बनकर हवा में मिल जाता है। इसे वाष्पीकरण कहते हैं।",
        ),
        "Marathi": (
            "डबके सुकल्यावर पाणी कुठे जाते?",
            "पृष्ठभागावरील पाण्याचे रेणू वाफेच्या रूपात हवेत मिसळतात.",
            "ओला शर्ट वाळताना पाण्यात कोणता बदल होतो?",
            ["पाण्याची वाफ होते", "वाफेचे पाणी होते", "पाण्याचा बर्फ होतो"],
            "कापडातील पाण्याची वाफ होऊन ती हवेत मिसळते. यालाच बाष्पीभवन म्हणतात.",
        ),
    },
    "circuit": {
        "English": (
            "How can one tiny gap turn off a light?",
            "Closing the switch completes a path from the cell, through the bulb and back.",
            "A wire comes loose in a simple battery and bulb circuit. What happens?",
            [
                "The bulb goes out",
                "The bulb gets brighter",
                "The bulb stays equally bright",
            ],
            "The loose wire breaks the only path for current, so the bulb goes out.",
        ),
        "Hindi": (
            "एक छोटा सा अंतर बल्ब को कैसे बुझा देता है?",
            "स्विच बंद करने पर सेल से बल्ब तक और वापस आने का रास्ता पूरा होता है।",
            "एक सेल और बल्ब वाले परिपथ में तार निकल जाए तो क्या होगा?",
            ["बल्ब बुझ जाएगा", "बल्ब और तेज जलेगा", "रोशनी उतनी ही रहेगी"],
            "तार निकलने से धारा का रास्ता टूट जाता है। इसलिए बल्ब बुझ जाता है।",
        ),
        "Marathi": (
            "एका छोट्या फटीमुळे दिवा कसा विझतो?",
            "कळ जोडली की विद्युतघटापासून दिव्यापर्यंत आणि परत जाणारा मार्ग पूर्ण होतो.",
            "एक विद्युतघट आणि दिवा असलेल्या परिपथात तार निसटली तर काय होईल?",
            ["दिवा विझेल", "दिवा अधिक तेजाने उजळेल", "प्रकाश तितकाच राहील"],
            "तार निसटल्यामुळे विद्युतप्रवाहाचा मार्ग तुटतो. त्यामुळे दिवा विझतो.",
        ),
    },
    "plant": {
        "English": (
            "Does a green leaf eat sunlight?",
            "Light supplies the energy. The leaf uses water and carbon dioxide to make sugar.",
            "Which pair supplies the raw materials for the leaf to make sugar?",
            ["Water and carbon dioxide", "Water and oxygen", "Oxygen and nitrogen"],
            "The plant uses light energy to turn water and carbon dioxide into sugar.",
        ),
        "Hindi": (
            "क्या हरी पत्ती धूप खाती है?",
            "धूप से ऊर्जा मिलती है। पत्ती पानी और कार्बन डाइऑक्साइड से शर्करा बनाती है।",
            "पत्ती शर्करा बनाने के लिए किन दो पदार्थों का उपयोग करती है?",
            ["पानी और कार्बन डाइऑक्साइड", "पानी और ऑक्सीजन", "ऑक्सीजन और नाइट्रोजन"],
            "प्रकाश की ऊर्जा से पौधा पानी और कार्बन डाइऑक्साइड से शर्करा बनाता है।",
        ),
        "Marathi": (
            "हिरवे पान सूर्यप्रकाश खाते का?",
            "प्रकाशातून ऊर्जा मिळते. पान पाणी आणि कार्बन डायऑक्साइडपासून साखर बनवते.",
            "साखर बनवण्यासाठी पान कोणते दोन पदार्थ वापरते?",
            ["पाणी आणि कार्बन डायऑक्साइड", "पाणी आणि ऑक्सिजन", "ऑक्सिजन आणि नायट्रोजन"],
            "प्रकाशाच्या ऊर्जेने वनस्पती पाणी आणि कार्बन डायऑक्साइडपासून साखर तयार करते.",
        ),
    },
}
