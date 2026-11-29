"""Admin-only moderation and audit views for the Routes side of CommunityForge.

Every route needs the admin role, which only the community service grants (through
single sign-in) to someone signed in with an admin authenticator code.
"""

from datetime import UTC, datetime
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import AwareDatetime, Field
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from .auth import Admin
from .database import get_session
from .models import Barrier, Feedback, Report, ReportReview
from .responses import Envelope
from .schemas import (
    DESCRIPTION_MAX_LENGTH,
    BarrierType,
    FrozenInput,
    VerificationStatus,
)

router = APIRouter(prefix="/admin", tags=["admin"])
DatabaseSession = Annotated[Session, Depends(get_session)]
MAX_ROWS = 200


class AdminReport(FrozenInput):
    id: UUID
    type: BarrierType
    state: VerificationStatus
    description: str
    created_at: AwareDatetime
    hidden_at: AwareDatetime | None
    hidden_reason: str | None


class HideInput(FrozenInput):
    reason: Annotated[
        str, Field(min_length=1, max_length=DESCRIPTION_MAX_LENGTH, pattern=r"\S")
    ]


class AuditEntry(FrozenInput):
    id: UUID
    report_id: UUID
    reviewer_id: UUID
    from_state: VerificationStatus
    to_state: VerificationStatus
    reason: str
    reviewed_at: AwareDatetime


class FeedbackEntry(FrozenInput):
    id: UUID
    topic: str
    message: str
    created_at: AwareDatetime


def list_admin_reports(session: Session, limit: int) -> tuple[AdminReport, ...]:
    rows = session.execute(
        select(Report, Barrier)
        .join(Barrier, Report.barrier_id == Barrier.id)
        .order_by(Report.created_at.desc(), Report.id.desc())
        .limit(limit)
    ).all()
    return tuple(
        AdminReport(
            id=report.id,
            type=barrier.type,
            state=barrier.state,
            description=report.description,
            created_at=report.created_at,
            hidden_at=report.hidden_at,
            hidden_reason=report.hidden_reason,
        )
        for report, barrier in rows
    )


def set_hidden(
    session: Session, report_id: UUID, admin: UUID, reason: str | None
) -> bool:
    """Hide (reason given) or unhide (None) a report; False when it doesn't exist."""
    with session.begin():
        changed = session.execute(
            update(Report)
            .where(Report.id == report_id)
            .values(
                hidden_at=datetime.now(UTC) if reason else None,
                hidden_reason=reason,
                hidden_by=admin if reason else None,
            )
            .returning(Report.id)
        ).scalar_one_or_none()
    return changed is not None


def list_audit(session: Session, limit: int) -> tuple[AuditEntry, ...]:
    rows = session.scalars(
        select(ReportReview)
        .order_by(ReportReview.reviewed_at.desc(), ReportReview.id.desc())
        .limit(limit)
    )
    return tuple(
        AuditEntry(
            id=row.id,
            report_id=row.report_id,
            reviewer_id=row.reviewer_id,
            from_state=VerificationStatus(row.from_state),
            to_state=VerificationStatus(row.to_state),
            reason=row.reason,
            reviewed_at=row.reviewed_at,
        )
        for row in rows
    )


def list_feedback(session: Session, limit: int) -> tuple[FeedbackEntry, ...]:
    rows = session.scalars(
        select(Feedback)
        .order_by(Feedback.created_at.desc(), Feedback.id.desc())
        .limit(limit)
    )
    return tuple(
        FeedbackEntry(
            id=row.id, topic=row.topic, message=row.message, created_at=row.created_at
        )
        for row in rows
    )


def count_hidden(session: Session) -> int:
    return int(
        session.scalar(select(func.count()).where(Report.hidden_at.is_not(None))) or 0
    )


def _private(response: Response) -> None:
    # Admin views carry unmoderated text and reviewer ids; never cache them.
    response.headers["Cache-Control"] = "private, no-store"


Limit = Annotated[int, Query(ge=1, le=MAX_ROWS)]


@router.get("/reports", response_model=Envelope[tuple[AdminReport, ...]])
def admin_reports(
    _: Admin, session: DatabaseSession, response: Response, limit: Limit = 50
) -> Envelope[tuple[AdminReport, ...]]:
    _private(response)
    return Envelope(
        data=list_admin_reports(session, limit), meta={"hidden": count_hidden(session)}
    )


@router.post("/reports/{report_id}/hide", status_code=204)
def hide_report(
    report_id: UUID, payload: HideInput, admin: Admin, session: DatabaseSession
) -> None:
    if not set_hidden(session, report_id, admin, payload.reason.strip()):
        raise HTTPException(404)


@router.post("/reports/{report_id}/unhide", status_code=204)
def unhide_report(report_id: UUID, admin: Admin, session: DatabaseSession) -> None:
    if not set_hidden(session, report_id, admin, None):
        raise HTTPException(404)


@router.get("/reviews", response_model=Envelope[tuple[AuditEntry, ...]])
def audit_log(
    _: Admin, session: DatabaseSession, response: Response, limit: Limit = 100
) -> Envelope[tuple[AuditEntry, ...]]:
    _private(response)
    return Envelope(data=list_audit(session, limit))


@router.get("/feedback", response_model=Envelope[tuple[FeedbackEntry, ...]])
def feedback_inbox(
    _: Admin, session: DatabaseSession, response: Response, limit: Limit = 100
) -> Envelope[tuple[FeedbackEntry, ...]]:
    _private(response)
    return Envelope(data=list_feedback(session, limit))
