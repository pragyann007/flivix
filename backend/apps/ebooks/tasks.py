from celery import shared_task
import time


@shared_task
def test_task(test_param):
    # Simulate a long-running task
    time.sleep(15)
   
    print(f"Test task executed successfully with parameter: {test_param}")