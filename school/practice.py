"""Self-reported practice is independent of assessed work."""

from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from .auth import database, require, student

router = APIRouter(prefix="/api/practice")


class Round(BaseModel):
    profile: UUID
    round_id: UUID
    game: Literal["chess", "mate", "match", "target", "order"]
    tries: int = Field(ge=1, le=1000000)
    hints: int = Field(ge=0, le=1000000)
    outcome: Literal["solved", "white", "black", "draw"]


@router.get("")
def summary(u=student, db=Depends(database)):
    return db.execute(
        """select game, count(*) as rounds,
        min(tries) filter (where hints=0 and outcome='solved') as best
        from practice where student=%s group by game""",
        (u["id"],),
    ).fetchall()


@router.post("")
def record(x: Round, u=student, db=Depends(database)):
    require(x.profile == u["practice_id"], "Sign in with your original account.", 403)
    require((x.game == "chess") == (x.outcome != "solved"), "Unexpected result.", 422)
    db.execute(
        """insert into practice(student,round_id,game,tries,hints,outcome)
       values(%s,%s,%s,%s,%s,%s) on conflict(student,round_id) do nothing""",
        (u["id"], x.round_id, x.game, x.tries, x.hints, x.outcome),
    )
    return {"ok": True}
