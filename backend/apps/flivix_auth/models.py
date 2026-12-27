from django.db import models
from django.contrib.auth.models import User

# Create your models here.

class Profile(models.Model):
    google_sub = models.CharField()
    avatar_url = models.URLField()
    user = models.OneToOneField(User,on_delete=models.CASCADE,related_name="profile")