from django.contrib.auth import get_user_model
from rest_framework import serializers

User = get_user_model()

class UserSerializer(serializers.ModelSerializer):
    avatar_url = serializers.URLField(source="profile.avatar_url", read_only=True)
    supabase_id = serializers.UUIDField(source="profile.supabase_id", read_only=True)

    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "avatar_url", "supabase_id"]
