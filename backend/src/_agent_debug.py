"""Session debug logger. Appends one NDJSON line per call."""
import json
import time

LOG_PATH = "/media/shiva/New Volume/SecureAgent_SOC/.cursor/debug-a62433.log"


def agent_dbg(location: str, message: str, data: dict, hypothesis_id: str, run_id: str = "pre-fix") -> None:
    try:
        rec = {
            "sessionId": "a62433",
            "timestamp": int(time.time() * 1000),
            "location": location,
            "message": message,
            "data": data,
            "hypothesisId": hypothesis_id,
            "runId": run_id,
        }
        with open(LOG_PATH, "a", encoding="utf-8") as fh:
            fh.write(json.dumps(rec) + "\n")
    except Exception:
        pass
