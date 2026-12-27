import jwt
from jwt import PyJWKClient
from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from rest_framework import authentication, exceptions
from .models import Profile

User = get_user_model()

# Initialize once at module level so keys are cached in memory
jwks_client = PyJWKClient(settings.SUPABASE_JWKS_URL)


class SupabaseJWTAuthentication(authentication.BaseAuthentication):
    def authenticate(self, request):
        auth_header = request.headers.get("Authorization")
        if not auth_header or not auth_header.startswith("Bearer "):
            return None

        token = auth_header.split(" ")[1]

        try:
            signing_key = jwks_client.get_signing_key_from_jwt(token)
            payload = jwt.decode(
                token,
                signing_key.key,
                algorithms=["ES256"],
                audience="authenticated",
                issuer=f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1",
            )
        except jwt.ExpiredSignatureError:
            raise exceptions.AuthenticationFailed("Supabase token expired.")
        except jwt.PyJWKClientError:
            raise exceptions.AuthenticationFailed("Unable to verify token signing key.")
        except jwt.InvalidTokenError:
            raise exceptions.AuthenticationFailed("Invalid Supabase token.")

        supabase_uid = payload.get("sub")
        email = payload.get("email")
        user_meta = payload.get("user_metadata", {})

        if not supabase_uid or not email:
            raise exceptions.AuthenticationFailed("Token missing user identity claims.")

        avatar_url = user_meta.get("avatar_url") or user_meta.get("picture", "")
        full_name = user_meta.get("full_name") or user_meta.get("name", "")

        # 1. Fast path: Existing user
        profile = Profile.objects.select_related("user").filter(supabase_id=supabase_uid).first()
        if profile:
            if avatar_url and profile.avatar_url != avatar_url:
                profile.avatar_url = avatar_url
                profile.save(update_fields=["avatar_url"])
            return (profile.user, token)

        # 2. Upsert path: First-time Google login/register
        try:
            with transaction.atomic():
                unique_username = f"{email.split('@')[0]}_{str(supabase_uid)[:6]}"
                user, _ = User.objects.get_or_create(
                    email=email,
                    defaults={
                        "username": unique_username,
                        "first_name": full_name.split(" ")[0] if full_name else "",
                    },
                )
                Profile.objects.create(
                    user=user,
                    supabase_id=supabase_uid,
                    avatar_url=avatar_url,
                )
                return (user, token)
        except IntegrityError:
            # Handles parallel first-time requests cleanly
            profile = Profile.objects.select_related("user").get(supabase_id=supabase_uid)
            return (profile.user, token)
