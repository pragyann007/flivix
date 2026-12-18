import json
import time 
import redis


r =redis.Redis(host="localhost",port=6379,db=0,decode_responses=True)


print("Heavy work")
time.sleep(2)

event_payload = {
    "user_id": 101,
    "status": "completed",
    "message": "PDF completion done",
}

receeivers_count = r.publish("notifications",json.dumps(event_payload))
print(f"EVENT Published {receeivers_count}")