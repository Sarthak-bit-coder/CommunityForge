"""Routes admin: moderation, audit log and feedback, all behind the admin role."""

from datetime import UTC, datetime
from unittest.mock import patch
from uuid import uuid4

from fastapi.testclient import TestClient
from test_sso import sso_app, token

from accessforge_api.admin import AdminReport, AuditEntry, FeedbackEntry
from accessforge_api.schemas import BarrierType, VerificationStatus

NOW = datetime(2026, 11, 28, tzinfo=UTC)
REPORT = AdminReport(
    id=uuid4(),
    type=BarrierType.obstruction,
    state=VerificationStatus.unverified,
    description="Spam link",
    created_at=NOW,
    hidden_at=None,
    hidden_reason=None,
)


def test_admin_routes_refuse_visitors_members_and_reviewers() -> None:
    with TestClient(sso_app()) as client:
        assert client.get("/admin/reports").status_code == 401
        for roles in ([], ["reviewer"]):
            client.cookies.set("cf_routes", token(roles))
            assert client.get("/admin/reports").status_code == 403
            assert client.get("/admin/reviews").status_code == 403
            hide = client.post(f"/admin/reports/{REPORT.id}/hide", json={"reason": "x"})
            assert hide.status_code == 403


def test_admin_lists_reports_and_hides_one_with_a_reason() -> None:
    with (
        patch("accessforge_api.admin.list_admin_reports", return_value=(REPORT,)),
        patch("accessforge_api.admin.count_hidden", return_value=0),
        patch("accessforge_api.admin.set_hidden", return_value=True) as set_hidden,
        TestClient(sso_app()) as client,
    ):
        client.cookies.set("cf_routes", token(["admin"]))
        listed = client.get("/admin/reports")
        assert listed.status_code == 200
        assert listed.headers["Cache-Control"] == "private, no-store"
        assert listed.json()["data"][0]["description"] == "Spam link"

        blank = client.post(f"/admin/reports/{REPORT.id}/hide", json={"reason": "  "})
        assert blank.status_code == 422
        hidden = client.post(
            f"/admin/reports/{REPORT.id}/hide", json={"reason": " Spam "}
        )
        assert hidden.status_code == 204
        assert set_hidden.call_args.args[1:] == (
            REPORT.id,
            set_hidden.call_args.args[2],
            "Spam",
        )
        assert client.post(f"/admin/reports/{REPORT.id}/unhide").status_code == 204
        assert set_hidden.call_args.args[3] is None


def test_hiding_a_missing_report_is_404() -> None:
    with (
        patch("accessforge_api.admin.set_hidden", return_value=False),
        TestClient(sso_app()) as client,
    ):
        client.cookies.set("cf_routes", token(["admin"]))
        missing = client.post(f"/admin/reports/{uuid4()}/hide", json={"reason": "Spam"})
        assert missing.status_code == 404


def test_admin_reads_the_audit_log_and_feedback() -> None:
    entry = AuditEntry(
        id=uuid4(),
        report_id=REPORT.id,
        reviewer_id=uuid4(),
        from_state=VerificationStatus.unverified,
        to_state=VerificationStatus.confirmed,
        reason="Site visit",
        reviewed_at=NOW,
    )
    note = FeedbackEntry(id=uuid4(), topic="data", message="Ramp fixed", created_at=NOW)
    with (
        patch("accessforge_api.admin.list_audit", return_value=(entry,)),
        patch("accessforge_api.admin.list_feedback", return_value=(note,)),
        TestClient(sso_app()) as client,
    ):
        client.cookies.set("cf_routes", token(["admin"]))
        assert client.get("/admin/reviews").json()["data"][0]["reason"] == "Site visit"
        assert (
            client.get("/admin/feedback").json()["data"][0]["message"] == "Ramp fixed"
        )
