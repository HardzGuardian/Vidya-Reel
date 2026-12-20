"""Original smoke fixtures. These do not replace a teacher-labelled evaluation set."""

import pytest

from school.lesson import concept, evidence, plan

SAMPLES = [
    (
        "English",
        "inertia",
        "What is inertia?",
        "Inertia is resistance to a change in motion.",
    ),
    (
        "English",
        "evaporation",
        "Explain evaporation",
        "Evaporation changes liquid water into water vapour.",
    ),
    (
        "English",
        "circuit",
        "What is a closed circuit?",
        "A closed circuit provides a path for electric current.",
    ),
    (
        "English",
        "plant",
        "Explain photosynthesis",
        "In photosynthesis plants use light energy to make sugar.",
    ),
    (
        "Hindi",
        "inertia",
        "जड़त्व क्या है?",
        "गति में परिवर्तन का विरोध करने के गुण को जड़त्व कहते हैं।",
    ),
    (
        "Hindi",
        "evaporation",
        "वाष्पीकरण क्या है?",
        "वाष्पीकरण में पानी की सतह से पानी भाप बनता है।",
    ),
    (
        "Hindi",
        "circuit",
        "बंद परिपथ क्या है?",
        "बंद परिपथ में विद्युत धारा के लिए रास्ता पूरा होता है।",
    ),
    (
        "Hindi",
        "plant",
        "प्रकाश संश्लेषण क्या है?",
        "प्रकाश संश्लेषण में पौधे प्रकाश की ऊर्जा से शर्करा बनाते हैं।",
    ),
    (
        "Marathi",
        "inertia",
        "जडत्व म्हणजे काय?",
        "वस्तूच्या गतीतील बदलाला विरोध करण्याच्या गुणधर्मास जडत्व म्हणतात.",
    ),
    (
        "Marathi",
        "evaporation",
        "बाष्पीभवन म्हणजे काय?",
        "द्रवाच्या पृष्ठभागावरील पाण्याची वाफ होण्याच्या प्रक्रियेला बाष्पीभवन म्हणतात.",
    ),
    (
        "Marathi",
        "circuit",
        "बंद परिपथ म्हणजे काय?",
        "बंद परिपथात विद्युतप्रवाहासाठी मार्ग पूर्ण असतो.",
    ),
    (
        "Marathi",
        "plant",
        "प्रकाशसंश्लेषण म्हणजे काय?",
        "प्रकाशसंश्लेषणात वनस्पती प्रकाशाच्या ऊर्जेने साखर तयार करतात.",
    ),
]


@pytest.mark.parametrize("lang,scene,query,line", SAMPLES)
def test_lesson(lang, scene, query, line):
    assert concept(line) == scene and evidence(query, line) == [line]
    result = plan(
        dict(language=lang, class_id=1, subject="Science", title="Book", edition="1"),
        query,
        dict(answer=line, sources=[dict(text=line, page=3, id=12)]),
    )
    assert result["script"].splitlines()[1] == line and result["scene"] == scene
    assert result["draft"]["source"].endswith("p. 3")
    assert result["draft"]["kind"] == "Apply"
    for q in result["quizzes"]:
        assert len({q[k] for k in "ABC" if q[k].strip()}) == 3
        assert 0 <= q["correct"] <= 2 and q["explanation"]


@pytest.mark.parametrize(
    "line",
    [
        "Inertia",
        "Inertia. Section 3.",
        "Inertia ??? � � � � 98",
        "पाठ १ जडत्व",
        "जड़त्व क्या है?",
        "The nucleus contains protons and neutrons.",
    ],
)
def test_bad_source(line):
    assert not evidence("Explain inertia", line)
