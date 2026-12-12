from rest_framework.views import APIView
from django.http import JsonResponse
from rest_framework.response import Response
from rest_framework import status
import os
from rest_framework.parsers import FormParser,JSONParser,MultiPartParser
from knowledge.service import process_file,extract_text_from_file
from .tasks import test_task

class EbookView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    def get(self, request):
        return Response({"message": "Hello, this is the Ebook API!"})

    def post(self,request):

        prompt = request.data.get("prompt")

        if not prompt :
            return Response({"message":"Prompt must be given to generate ebooks"},status=status.HTTP_400_BAD_REQUEST)

        # Call the Celery task
        test_task.delay(prompt)
        
        return Response({"message": "Ebook generation task has been initiated."}, status=status.HTTP_202_ACCEPTED)
        # resources_files = request.FILES.getlist("files")

        # context_resources = []
        
    
        # for file in resources_files:
        #     file_path=process_file(uploaded_file=file)

        #     try:
        #         docs = extract_text_from_file(file_path=file_path)

        #         file_text = "\n".join([doc.page_content for doc in docs])

        #         context_resources.append(f"---Source:{file.name} ---\n {file_text}")

        #     finally:
        #         if file_path and os.path.exists(file_path):
        #             os.remove(file_path)

        # context_resources_text = "\n\n".join(context_resources) 
        
        


    

            
                


                


