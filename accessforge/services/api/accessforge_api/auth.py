"""Reviewer and admin authentication.

Two ways in:
- CommunityForge single sign-in: the community service signs a short-lived token with the
  shared ROUTES_SSO_SECRET and sets it as the ``cf_routes`` cookie; it carries the account's
  routes id and roles.
- Pre-shared reviewer keys stored only as SHA-256 digests (kept for scripts; the web app no
  longer asks for one).
"""

import base64
import hmac
import json
import time
from collections.abc import Mapping
from dataclasses import dataclass
from hashlib import sha256
from hmac import compare_digest
from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, Request

from .report_limits import record_failed_sign_in, refuse_locked_out

COOKIE_NAME = "accessforge_reviewer"
SSO_COOKIE_NAME = "cf_routes"
SESSION_SECONDS = 8 * 60 * 60
DIGEST_HEX_LENGTH = 64
BEARER_PREFIX = "Bearer "
SAFE_METHODS = frozenset({"GET", "HEAD", "OPTIONS"})
REVIEW_ROLES = frozenset({"reviewer", "admin"})


@dataclass(frozen=True)
class Identity:
    """Who is calling and what they may do."""

    id: UUID
    roles: frozenset[str]


def _b64decode(part: str) -> bytes:
    return base64.urlsafe_b64decode(part + "=" * (-len(part) % 4))


def verify_sso_token(
    token: str, secret: bytes, now: float | None = None
) -> Identity | None:
    """Check a ``payload.signature`` token from the community service; None if anything is off."""
    payload_part, _, signature_part = token.partition(".")
    if not payload_part or not signature_part:
        return None
    expected = hmac.new(secret, payload_part.encode(), sha256).digest()
    try:
        if not compare_digest(expected, _b64decode(signature_part)):
            return None
        payload = json.loads(_b64decode(payload_part))
        expires = float(payload["exp"])
        subject = UUID(str(payload["sub"]))
        roles = frozenset(str(role) for role in payload.get("roles", []))
    except (ValueError, TypeError, KeyError, json.JSONDecodeError):
        return None
    if expires < (time.time() if now is None else now):
        return None
    return Identity(id=subject, roles=roles)


def parse_reviewer_keys(value: str) -> Mapping[str, UUID]:
    """Parse ``reviewer-uuid:sha256-hex`` pairs; raw keys are never configured."""
    keys: dict[str, UUID] = {}
    for entry in filter(None, (part.strip() for part in value.split(","))):
        reviewer, _, digest = entry.partition(":")
        digest = digest.lower()
        if len(digest) != DIGEST_HEX_LENGTH or set(digest) - set("0123456789abcdef"):
            raise ValueError("REVIEWER_KEYS entries must be uuid:sha256-hex")
        try:
            keys[digest] = UUID(reviewer)
        except ValueError as error:
            raise ValueError("REVIEWER_KEYS entries must be uuid:sha256-hex") from error
    return keys


def reviewer_for_key(key: str, keys: Mapping[str, UUID]) -> UUID | None:
    digest = sha256(key.encode()).hexdigest()
    match: UUID | None = None
    # Compare against every configured digest so timing does not reveal which matched.
    for known, reviewer in keys.items():
        if compare_digest(digest, known):
            match = reviewer
    return match


def _cookie_allowed(request: Request) -> bool:
    # Cookie credentials are sent automatically, so refuse cross-site mutations.
    # SameSite=Strict already blocks them; this covers browsers that send the header.
    fetch_site = request.headers.get("Sec-Fetch-Site", "same-origin")
    return request.method in SAFE_METHODS or fetch_site == "same-origin"


def _presented_key(request: Request) -> str | None:
    header = request.headers.get("Authorization", "")
    if header.startswith(BEARER_PREFIX):
        return header.removeprefix(BEARER_PREFIX)
    key = request.cookies.get(COOKIE_NAME)
    if key is None or not _cookie_allowed(request):
        return None
    return key


def _sso_identity(request: Request) -> Identity | None:
    secret: bytes | None = getattr(request.app.state, "sso_secret", None)
    token = request.cookies.get(SSO_COOKIE_NAME)
    if not secret or token is None or not _cookie_allowed(request):
        return None
    return verify_sso_token(token, secret)


def authenticate(request: Request) -> Identity | None:
    """The caller's identity from single sign-in, else from a reviewer key; None if neither.

    A wrong reviewer key fails closed with 401 and counts toward the sign-in lockout.
    Signed tokens can't be guessed, so only key attempts go through the lockout.
    """
    identity = _sso_identity(request)
    if identity is not None:
        return identity
    key = _presented_key(request)
    if key is None:
        return None
    refuse_locked_out(request)
    reviewer = reviewer_for_key(key, request.app.state.reviewer_keys)
    if reviewer is None:
        record_failed_sign_in(request)
        raise HTTPException(401)
    return Identity(id=reviewer, roles=frozenset({"reviewer"}))


def _require(request: Request, allowed: frozenset[str]) -> UUID:
    identity = authenticate(request)
    if identity is None:
        refuse_locked_out(request)
        record_failed_sign_in(request)
        raise HTTPException(401)
    if not identity.roles & allowed:
        # Signed in, but this account has not been given the role.
        raise HTTPException(403)
    return identity.id


def require_reviewer(request: Request) -> UUID:
    """Bind the request to a reviewer (or admin) identity or fail closed with 401/403."""
    return _require(request, REVIEW_ROLES)


def require_admin(request: Request) -> UUID:
    """Bind the request to an admin identity or fail closed with 401/403."""
    return _require(request, frozenset({"admin"}))


def optional_reviewer(request: Request) -> UUID | None:
    """The reviewer, or None for anonymous callers and signed-in members without the role.

    Public pages use this, so a member is treated like any visitor; wrong keys still count.
    """
    identity = authenticate(request)
    if identity is None or not identity.roles & REVIEW_ROLES:
        return None
    return identity.id


Reviewer = Annotated[UUID, Depends(require_reviewer)]
MaybeReviewer = Annotated[UUID | None, Depends(optional_reviewer)]
Admin = Annotated[UUID, Depends(require_admin)]
