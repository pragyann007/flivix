from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase
from django.urls import resolve, reverse
from rest_framework import status
from rest_framework.test import APIRequestFactory

from ai.nodes.ebooks_generation_nodes import (
    conditional_router_after_chapter,
    conditional_router_after_outline,
    human_feedback_node,
)
from apps.ebooks.models import Ebook
from apps.ebooks.views import EbookOutlineApprovalView


class EbookOutlineApprovalViewTests(SimpleTestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.view = EbookOutlineApprovalView.as_view()

    def test_url_resolves_outline_approval(self):
        url = reverse("ebook-outline-approval", kwargs={"ebookId": 42})
        self.assertEqual(url, "/api/ebooks/42/outline_approval/")
        match = resolve(url)
        self.assertEqual(match.func.view_class, EbookOutlineApprovalView)

    @patch("apps.ebooks.views.get_object_or_404")
    def test_rejects_when_ebook_not_paused(self, mock_get_ebook):
        ebook = MagicMock(spec=Ebook, id=1, status=Ebook.Status.DRAFTING)
        mock_get_ebook.return_value = ebook

        request = self.factory.post("/api/ebooks/1/outline_approval", {"decision": "approve"}, format="json")
        response = self.view(request, ebookId=1)

        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)

    @patch("apps.ebooks.views.get_object_or_404")
    def test_rejects_invalid_decision(self, mock_get_ebook):
        ebook = MagicMock(spec=Ebook, id=1, status=Ebook.Status.PAUSED)
        mock_get_ebook.return_value = ebook

        request = self.factory.post("/api/ebooks/1/outline_approval", {"decision": "reject"}, format="json")
        response = self.view(request, ebookId=1)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    @patch("apps.ebooks.views.get_object_or_404")
    def test_revise_requires_revised_prompt(self, mock_get_ebook):
        ebook = MagicMock(spec=Ebook, id=1, status=Ebook.Status.PAUSED)
        mock_get_ebook.return_value = ebook

        request = self.factory.post("/api/ebooks/1/outline_approval", {"decision": "revise"}, format="json")
        response = self.view(request, ebookId=1)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    @patch("apps.ebooks.views.transaction.on_commit", side_effect=lambda fn: fn())
    @patch("apps.ebooks.views.transaction.atomic")
    @patch("apps.ebooks.views.resume_generation.delay")
    @patch("apps.ebooks.views.get_object_or_404")
    def test_approve_queues_resume_task(self, mock_get_ebook, mock_delay, mock_atomic, mock_on_commit):
        ebook = MagicMock(spec=Ebook, id=7, status=Ebook.Status.PAUSED)
        mock_get_ebook.return_value = ebook

        request = self.factory.post("/api/ebooks/7/outline_approval", {"decision": "approve"}, format="json")
        response = self.view(request, ebookId=7)

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertEqual(ebook.status, Ebook.Status.QUEUED)
        ebook.save.assert_called_once_with(update_fields=["status", "updated_at"])
        mock_delay.assert_called_once_with(7, {"decision": "approve", "revised_prompt": None})

    @patch("apps.ebooks.views.transaction.on_commit", side_effect=lambda fn: fn())
    @patch("apps.ebooks.views.transaction.atomic")
    @patch("apps.ebooks.views.resume_generation.delay")
    @patch("apps.ebooks.views.get_object_or_404")
    def test_revise_queues_resume_task_with_prompt(self, mock_get_ebook, mock_delay, mock_atomic, mock_on_commit):
        ebook = MagicMock(spec=Ebook, id=7, status=Ebook.Status.PAUSED)
        mock_get_ebook.return_value = ebook

        request = self.factory.post(
            "/api/ebooks/7/outline_approval",
            {"decision": "revise", "revised_prompt": "Add a chapter on testing"},
            format="json",
        )
        response = self.view(request, ebookId=7)

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        mock_delay.assert_called_once_with(
            7, {"decision": "revise", "revised_prompt": "Add a chapter on testing"}
        )


class HitlGraphRoutingTests(SimpleTestCase):
    @patch("ai.nodes.ebooks_generation_nodes.interrupt", return_value={"decision": "approve", "revised_prompt": None})
    @patch("ai.nodes.ebooks_generation_nodes.Ebook.objects")
    def test_human_feedback_approve(self, mock_objects, mock_interrupt):
        mock_objects.only.return_value.get.return_value = MagicMock(
            title="Test", short_description="Desc", outline=[]
        )
        result = human_feedback_node({"ebook_id": 1})
        self.assertEqual(result, {"human_stage": "outline_approved", "feedback": ""})
        self.assertEqual(conditional_router_after_outline(result), "approve")

    @patch(
        "ai.nodes.ebooks_generation_nodes.interrupt",
        return_value={"decision": "revise", "revised_prompt": "More examples"},
    )
    @patch("ai.nodes.ebooks_generation_nodes.Ebook.objects")
    def test_human_feedback_revise(self, mock_objects, mock_interrupt):
        mock_objects.only.return_value.get.return_value = MagicMock(
            title="Test", short_description="Desc", outline=[]
        )
        result = human_feedback_node({"ebook_id": 1})
        self.assertEqual(result, {"human_stage": "outline_revise", "feedback": "More examples"})
        self.assertEqual(conditional_router_after_outline(result), "revise")

    def test_conditional_router_after_chapter(self):
        self.assertEqual(conditional_router_after_chapter({"stage": "drafting_chapters"}), "next_chapter")
        self.assertEqual(conditional_router_after_chapter({"stage": "completed"}), "end")
        self.assertEqual(conditional_router_after_chapter({"stage": "failed", "retry_count": 1}), "next_chapter")
        self.assertEqual(conditional_router_after_chapter({"stage": "failed", "retry_count": 3}), "end")
