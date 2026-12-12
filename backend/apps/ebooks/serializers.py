from rest_framework import serializers
class CreateEbookPromptSerialzer(serializers.Serializer):
    prompt = serializers.CharField()
    