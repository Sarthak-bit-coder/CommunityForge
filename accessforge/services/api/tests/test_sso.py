"""CommunityForge single sign-in: tokens the community service signs, checked here."""

import base64
import hashlib
import hmac
import json
import time
from uuid import UUID, uuid4

import pytest
from conftest import UNIT_DATABASE_URL
from fastapi import FastAPI
from fastapi.testclient import TestClient
from test_api import application

from accessforge_api.auth import Identity, verify_sso_token
from accessforge_api.config import Settings
from accessforge_api.main import create_app

SECRET = b"shared-test-secret"
ACCOUNT = uuid4()


def b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def token(
    roles: list[str],
    *,
    secret: bytes = SECRET,
    exp: float | None = None,
    sub: UUID = ACCOUNT,
) -> str:
    """Same format as community/app.py sign_routes_token."""
    payload = b64(
        json.dumps(
            {"sub": str(sub), "roles": roles, "exp": exp or time.time() + 3600},
            separators=(",", ":"),
        ).encode()
    )
    return (
        f"{payload}.{b64(hmac.new(secret, payload.encode(), hashlib.sha256).digest())}"
    )


def sso_app() -> FastAPI:
    return create_app(
        Settings(
            database_url=UNIT_DATABASE_URL,
            routes_sso_secret=SECRET.decode(),
            _env_file=None,
        )
    )


def test_valid_token_names_the_account_and_its_roles() -> None:
    assert verify_sso_token(token(["reviewer"]), SECRET) == Identity(
        id=ACCOUNT, roles=frozenset({"reviewer"})
    )


@pytest.mark.parametrize(
    "bad",
    [
        token(["admin"], secret=b"another-secret"),
        token(["admin"], exp=time.time() - 1),
        token(["reviewer"]).replace(".", ".x", 1),
        token(["reviewer"]).split(".")[0],
        "",
        "not-a-token.at-all",
    ],
)
def test_forged_expired_or_broken_tokens_are_refused(bad: str) -> None:
    assert verify_sso_token(bad, SECRET) is None


def test_tampered_roles_break_the_signature() -> None:
    payload, signature = token(["reviewer"]).split(".")
    raised = b64(
        json.dumps(
            {"sub": str(ACCOUNT), "roles": ["admin"], "exp": time.time() + 3600}
        ).encode()
    )
    assert verify_sso_token(f"{raised}.{signature}", SECRET) is None
    assert verify_sso_token(f"{payload}.{signature}", SECRET) is not None


def test_reviewer_session_comes_from_the_account_cookie() -> None:
    with TestClient(sso_app()) as client:
        client.cookies.set("cf_routes", token(["reviewer"]))
        session = client.get("/reviewer/session")
        assert session.status_code == 200
        assert session.json()["data"] == {
            "reviewer_id": str(ACCOUNT),
            "roles": ["reviewer"],
        }


def test_member_without_the_role_is_forbidden_not_unauthenticated() -> None:
    with TestClient(sso_app()) as client:
        client.cookies.set("cf_routes", token([]))
        assert client.get("/reviewer/session").status_code == 403
        client.cookies.set("cf_routes", token([], exp=time.time() - 1))
        assert client.get("/reviewer/session").status_code == 401


def test_admin_counts_as_a_reviewer_and_cross_site_writes_are_refused() -> None:
    with TestClient(sso_app()) as client:
        client.cookies.set("cf_routes", token(["admin"]))
        session = client.get("/reviewer/session")
        assert session.json()["data"]["roles"] == ["admin"]
        forged = client.post(
            f"/reports/{uuid4()}/reviews",
            json={"status": "verified", "reason": "Site visit"},
            headers={"Sec-Fetch-Site": "cross-site"},
        )
        assert forged.status_code == 401


def test_single_sign_in_is_off_without_the_shared_secret() -> None:
    with TestClient(application()) as client:
        client.cookies.set("cf_routes", token(["admin"]))
        assert client.get("/reviewer/session").status_code == 401
