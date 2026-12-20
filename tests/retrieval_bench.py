"""Measure warm retrieval only, without generation, against synthetic pages."""

from statistics import median, quantiles
from time import perf_counter

import rag
from school.books import search
from school.lesson import evidence
from school.store import connect, migrate

from .support import isolate
from .test_lessons import SAMPLES


def run():
    folder = isolate()
    migrate()
    negatives = {
        "English": "How do stars form?",
        "Hindi": "तारे कैसे बनते हैं?",
        "Marathi": "तारे कसे तयार होतात?",
    }
    with connect() as db:
        db.execute(
            "insert into accounts(name,username,role,status,password_hash) values('Benchmark','bench','teacher','disabled','disabled')"
        )
        db.execute("insert into classes(title,teacher,code) values('Test',1,'TEST')")
        times = []
        for bid, lang in enumerate(negatives, 1):
            rows = [r for r in SAMPLES if r[0] == lang]
            db.execute(
                "insert into books(class_id,title,edition,subject,language) values(1,'Science','Test','Science',%s)",
                (lang,),
            )
            for i, (_, _, _q, line) in enumerate(rows, 1):
                db.execute("insert into pages values(%s,%s,%s)", (bid, i, line))
                db.execute(
                    "insert into passages(book,page,body,embedding) values(%s,%s,%s,%s::vector)",
                    (bid, i, line, str(rag.embed([line])[0].tolist())),
                )
            for page, q in [
                *[(i, r[2]) for i, r in enumerate(rows, 1)],
                (None, negatives[lang]),
            ]:
                start = perf_counter()
                hits = [h for h in search(db, bid, q) if evidence(q, h["text"])]
                times.append(1000 * (perf_counter() - start))
                found = hits[0]["page"] if hits else None
                print(lang, page, found)
                assert page == found, q
        print(
            f"n={len(times)} median={median(times):.1f} ms p95={quantiles(times, n=100, method='inclusive')[94]:.1f} ms"
        )
        db.rollback()
    folder.cleanup()


if __name__ == "__main__":
    run()
