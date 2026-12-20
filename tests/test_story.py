import pytest
from pydantic import ValidationError

from school.lesson import plan
from school.story import Board, Plan, Scene, arrange

from .story_samples import EXAMPLES, example


@pytest.mark.parametrize("key", EXAMPLES)
def test_examples(key):
    _, board = example(key)
    assert Board.model_validate_json(board.model_dump_json()) == board
    assert 3 <= len(board.scenes) <= 8
    assert len({shot.presenter for shot in board.scenes}) >= 2


@pytest.mark.parametrize(
    "subject,text,visual,who",
    [
        ("Maths", "Shade 3/4 of the pizza.", "fraction", "robot"),
        ("गणित", "यह कोण ६० अंश का है।", "angle", "robot"),
        ("भूगोल", "जलचक्र समजून घेऊया.", "water", "elephant"),
        ("History", "Compare 1947 and 1950.", "timeline", "owl"),
        ("Music", "Look at these sound waves.", "sound", "robot"),
        ("Art", "Mix RGB light.", "colours", "elephant"),
        ("Computing", "Read → Add → Display", "steps", "robot"),
        ("French", "What did you hear?", "question", "cat"),
        ("English", "Read this passage.", "host", "cat"),
        ("Geography", "Read this passage.", "host", "elephant"),
        ("History", "On 12/05/2020 we read a diary.", "host", "owl"),
    ],
)
def test_suggestions(subject, text, visual, who):
    board = arrange(Plan(subject=subject, script=text))
    assert board.script == text
    assert [(s.visual, s.presenter) for s in board.scenes] == [(visual, who)]


@pytest.mark.parametrize(
    "visual,label",
    [
        ("fraction", "1/0"),
        ("fraction", "18/19"),
        ("fraction", "4/3"),
        ("angle", "181"),
        ("angle", "-5"),
        ("angle", "65°°"),
        ("steps", "a||b"),
        ("timeline", "a|b|c|d|e"),
        ("compare", "a|b|c"),
        ("question", ""),
        ("focus", ""),
        ("other", "something"),
    ],
)
def test_bad_diagram(visual, label):
    with pytest.raises(ValidationError):
        Scene(narration="Student example", visual=visual, label=label)


def test_structure():
    text = "One. Two? Three!\nRead the text.\nNow what?"
    board = arrange(Plan(subject="English", script=text, presenter="owl"))
    assert len(board.scenes) == 3 and board.script == text
    assert all(s.presenter == "owl" for s in board.scenes)
    many = arrange(Plan(subject="Languages", script=" ".join(["Repeat."] * 12)))
    assert len(many.scenes) == 8 and many.script.count("Repeat.") == 12
    for invalid in [[], board.scenes * 3, [Scene(narration="word " * 80)] * 2]:
        with pytest.raises(ValidationError):
            Board(subject="English", scenes=invalid)


def test_source_example():
    line = "A verb can express an action."
    extra = "For example, the word run shows an action."
    result = plan(
        dict(
            language="English",
            subject="Grammar",
            title="Grammar",
            class_id=1,
            edition="1",
        ),
        "Explain verbs",
        dict(
            answer=line,
            sources=[
                dict(
                    text=line + " " + extra + " A different topic follows.",
                    page=1,
                    id=3,
                )
            ],
        ),
    )
    assert result["script"].splitlines()[1:3] == [line, extra]
    assert "verbs" in result["script"].splitlines()[0]
    assert "different topic" not in result["script"]
