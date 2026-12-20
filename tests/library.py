import pymupdf


def check_library(t, s):
    book = pymupdf.open()
    book.new_page().insert_text((40, 50), "Liquids evaporate faster in warm air.")
    book.new_page().insert_text(
        (40, 50),
        "Inertia is resistance to a change in motion. An object at rest stays at rest unless acted on by a net force.",
    )
    pages = t.post(
        "/api/books/extract",
        files={"file": ("science.pdf", book.tobytes())},
        data={"language": "English"},
    ).json()["pages"]
    assert len(pages) == 2
    data = dict(
        class_id=1,
        language="English",
        title="Science",
        edition="Test",
        subject="Physics",
        pages=pages,
    )
    assert s.post("/api/books", json=data).status_code == 403
    indexed = t.post("/api/books", json=data).json()
    assert indexed["suggestion"].startswith("Explain ")
    bid = indexed["id"]
    url = f"/api/books/{bid}"
    q = dict(question="What is inertia?")
    assert s.get("/api/books").json() == []
    assert s.post(url + "/ask", json=q).status_code == 404
    assert t.put(url, json={"shared": True}).is_success
    reply = s.post(url + "/ask", json=q).json()
    assert (
        reply["sources"][0]["page"] == 2
        and reply["answer"] in pages[1]
        and "draft" not in reply
    )
    assert (
        s.post(url + "/ask", json={"question": "Who won the world cup?"}).status_code
        == 422
    )
    assert (
        t.post(url + "/ask", json=q).json()["draft"]["passage"]
        == reply["sources"][0]["id"]
    )
    generated = t.post(url + "/ask", json=q).json()
    assert generated["answer"] in generated["script"]
    assert (
        generated["scene"] == "inertia" and "trolley" in generated["draft"]["question"]
    )
    draft = generated["quizzes"][1]
    assert draft["ABC"[draft["correct"]]].casefold() == "inertia"
    assert t.delete(url).is_success
    assert s.get(url + "/pages/2").status_code == 404
