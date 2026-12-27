from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from .serializers import UserSerializer

class AuthSyncView(APIView):
    """
    Single Login/Register Upsert Endpoint (POST /api/auth/sync/)
    Frontend calls this immediately after Supabase Google OAuth succeeds.
    """
    def post(self, request):
        # SupabaseJWTAuthentication has already validated the token and upserted request.user
        serializer = UserSerializer(request.user)
        return Response(serializer.data, status=status.HTTP_200_OK)

class MeView(APIView):
    """
    Current User Info Endpoint (GET /api/auth/me/)
    """
    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data, status=status.HTTP_200_OK)
