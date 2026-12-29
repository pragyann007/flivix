import asyncio
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")
import django

django.setup()

from asgiref.sync import sync_to_async
from django.db import close_old_connections, connections

from apps.ebooks.models import Ebook


def read():
    return Ebook.objects.filter(id=23).values_list("status", flat=True).first()


def make_stale():
    # Runs in the same thread as read(), so it touches that thread's connection.
    conn = connections["default"]
    conn.ensure_connection()
    conn.connection.close()
    return conn.connection.closed


async def main():
    print("first read:", await sync_to_async(read)())
    print("made stale in executor thread:", await sync_to_async(make_stale)())

    try:
        print("plain:", await sync_to_async(read)())
    except Exception as exc:
        print("plain FAILED:", type(exc).__name__, exc)

    def wrapped():
        close_old_connections()
        try:
            return read()
        finally:
            close_old_connections()

    try:
        print("with close_old_connections:", await sync_to_async(wrapped)())
    except Exception as exc:
        print("fixed FAILED:", type(exc).__name__, exc)


asyncio.run(main())
