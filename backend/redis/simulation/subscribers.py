import redis
import json


r  = redis.Redis(host="localhost",port=6379,db=0,decode_responses=True)

pubsub = r.pubsub()

print("LISTENINGGG notifications ---")

pubsub.subscribe("notifications")

print("LISTENINGGG notifications")


for message in pubsub.listen():
    if message["type"] == "message":
        
        
        print("MESSAGE",message)


        raw_data = message["data"]
        parsed = json.loads(raw_data)

        print(f"NEW EVENT : {parsed}")
