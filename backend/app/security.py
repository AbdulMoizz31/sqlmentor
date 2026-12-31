"""Checks that a login token really came from our Supabase project."""

from functools import lru_cache

import jwt

from app.config import get_settings
from app.errors import ApiError


@lru_cache
def _signing_keys() -> jwt.PyJWKClient:
    url = f"{get_settings().supabase_url.rstrip('/')}/auth/v1/.well-known/jwks.json"
    return jwt.PyJWKClient(url, cache_keys=True, timeout=10)


def user_id_from_token(token: str) -> str:
    try:
        claims = jwt.decode(
            token,
            _signing_keys().get_signing_key_from_jwt(token).key,
            # Naming the algorithm stops a token from choosing a weaker one.
            algorithms=["ES256"],
            audience="authenticated",
            issuer=f"{get_settings().supabase_url.rstrip('/')}/auth/v1",
            options={"require": ["exp", "sub", "aud", "iss"]},
            # Allows for a computer clock that is slightly wrong.
            leeway=10,
        )
    except jwt.PyJWKClientConnectionError as error:
        raise ApiError(503, "login_unavailable", "Login is not available. Try again.") from error
    except jwt.ImmatureSignatureError as error:
        # The token is new, so the clock on this computer must be slow.
        raise ApiError(
            503,
            "wrong_clock",
            "The server's clock is wrong. Sync its date and time, then try again.",
        ) from error
    except jwt.PyJWTError as error:
        raise ApiError(401, "not_logged_in", "Log in to continue.") from error
    return str(claims["sub"])
