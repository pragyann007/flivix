import json
import redis

r = redis.Redis(host="localhost", port=6379, db=1)
keys = [k for k in r.keys("celery-task-meta-*")]
print("count:", len(keys))
rows = []
for k in keys:
    v = json.loads(r.get(k))
    rows.append(v)
rows.sort(key=lambda x: str(x.get("date")))
for v in rows[-8:]:
    print("----", v.get("status"), v.get("date"), v.get("task_id"), v.get("name"))
    res = v.get("result")
    print("result:", str(res)[:1500])
    tb = v.get("traceback")
    if tb:
        print("traceback tail:", tb[-1500:])
