"""Optional debug logger. Appends one NDJSON line per call when AGENT_DEBUG_LOG names a file; otherwise does nothing."""
import json
import os
import time


def agent_dbg(location: str, message: str, data: dict, hypothesis_id: str, run_id: str = "pre-fix") -> None:
    log_path = os.getenv("AGENT_DEBUG_LOG")
    if not log_path:
        return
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
        with open(log_path, "a", encoding="utf-8") as fh:
            fh.write(json.dumps(rec) + "\n")
    except Exception:
        pass
