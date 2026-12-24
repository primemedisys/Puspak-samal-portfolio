# Python AI Voice Agent – Integration Specification

For the maintainers of `primemedisys/Orthopedic-AI-Voice-Assistant` (FastAPI).
This is the exact contract the Express backend (`src/services/pythonAgentService.js`) already speaks.
Nothing needs to change on the Express side when these endpoints are added – each feature switches
on automatically once its path appears in the service's `/openapi.json`.

## 0. Current state (checked against commit `ebcddc0`)

| Endpoint | Exists | Used by Express |
|---|---|---|
| `GET /health` | ✅ | Connection status in the dashboard |
| `GET /openapi.json` (FastAPI default) | ✅ | Capability detection |
| `POST /chat/start`, `/chat/message`, `/chat/end` | ✅ | **Live Chat** – staff hold AI-assistant conversations on a patient's behalf; also the **website chat widget** (visitor gives name + phone, Express relays each message; nothing is answered without the Python service) |
| `POST /api/v1/calls/outbound/bulk` | ❌ | Bulk calling |
| `GET /api/v1/calls/{call_id}` | ❌ | Status / transcript / summary (polling fallback, manual refresh) |
| `GET /api/v1/calls/{call_id}/recording` | ❌ | Recording playback (proxied, Phase 8) |
| `PUT/DELETE /api/v1/knowledge/{external_id}` | ❌ | AI Training → "Send to AI" |
| Webhook to Express (call events) | ❌ | Real-time call status |
| API-key authentication | ❌ | Required before exposing the service beyond localhost |

## 1. Authentication (Express → Python)

Every request from Express carries:

```
X-API-Key: <PYTHON_AGENT_API_KEY>
Content-Type: application/json
```

Please reject requests without the correct key with `401`. Keep `/health` public if monitors need it.
Also restrict CORS (`allow_origins=["*"]` today) – browsers never call the Python service directly.

## 2. Response envelope

The existing `{ "status": "success", "message": "...", "data": { ... } }` envelope is fine – Express reads
`data` when present, otherwise the body itself. Errors: normal HTTP status codes (`4xx`/`5xx`) with
`detail` or `message`.

## 3. Outbound / bulk calls

`POST /api/v1/calls/outbound/bulk`

```json
{
  "batch_id": "0b6f6c1e-0d9f-4e1a-9a55-6f1c2b0d8f11",
  "calls": [
    {
      "external_patient_id": "6b06ab7fd30c055f8215e6c3",
      "external_call_ref": "6b06ac01d30c055f8215e701",
      "name": "Ramesh Das",
      "phone": "+919437110000",
      "language": "or",
      "purpose": "post_op_check",
      "context": { "patient_code": "PS-000001", "treatment": "Osteoarthritis knee", "surgery": "Total knee replacement" }
    }
  ]
}
```

- `language`: `or` | `hi` | `en`. `purpose`: `follow_up` | `post_op_check` | `appointment_reminder` | `general`.
- At most 200 calls per request. `phone` is always E.164.
- `external_call_ref` is Express's call id – please store it and echo it back in webhooks.

Response `200`:

```json
{
  "batch_id": "0b6f6c1e-…",
  "accepted": [{ "external_patient_id": "6b06ab7f…", "call_id": "CA1234" }],
  "rejected": [{ "external_patient_id": "6b06ab80…", "reason": "number on DND list" }]
}
```

Rules Express relies on:

- Only patients listed in `accepted` (with a `call_id`) are treated as queued. Anything missing is marked
  failed – so please list every patient in either `accepted` or `rejected`.
- `accepted` means the call is queued on your side, not that it was answered.
- The request must be safe to process once; Express already guarantees it never sends the same
  `external_call_ref` twice.

## 4. Call status

`GET /api/v1/calls/{call_id}`

```json
{
  "call_id": "CA1234",
  "external_call_ref": "6b06ac01d30c055f8215e701",
  "status": "completed",
  "started_at": "2026-11-25T10:02:11Z",
  "ended_at": "2026-11-25T10:05:40Z",
  "duration_s": 209,
  "urgency": "routine",
  "outcome": "Patient reports reduced pain; walking with support",
  "summary": "…",
  "follow_up_recommendation": "Review in clinic next week",
  "failure_reason": null,
  "transcript": [
    { "role": "assistant", "text": "Namaskar, this is the AI assistant from Dr. Puspak Samal's clinic…", "at": "2026-11-25T10:02:12Z" },
    { "role": "user", "text": "…", "at": "2026-11-25T10:02:20Z" }
  ],
  "recording_available": false
}
```

- `status`: `queued` | `ringing` | `in_progress` | `completed` | `failed` | `no_answer` | `busy` | `cancelled`.
- Only `status` is required; send the other fields when you have them. Express stores exactly what you send.
- `transcript[].role`: `assistant` (AI) or `user` (patient). Max 500 turns, 4,000 characters each.
- Once a call reaches `completed`/`failed`/`no_answer`/`busy`/`cancelled`, Express ignores later non-final updates.

Note: today the service deliberately stores summaries but **not** transcripts or recordings
("privacy by default"). Storing them needs the doctor's consent policy – the greeting already says the call
may be recorded.

## 5. Webhook: call events (Python → Express)

`POST {EXPRESS_API}/api/v1/integrations/python/call-events`

Send the same object as §4 whenever a call's status changes (at minimum when it starts and when it ends).
Batching is allowed: `{ "events": [ {…}, {…} ] }` (max 200).

Signature (required):

```
X-Webhook-Timestamp: <unix seconds>
X-Webhook-Signature: sha256=<hex HMAC-SHA256(PYTHON_WEBHOOK_SECRET, "<timestamp>.<raw request body>")>
```

- The timestamp must be within 5 minutes of Express's clock (replay protection).
- Sign the **exact bytes** you send.
- Express answers `200` with a per-event result (`updated` / `ignored` with a reason) for any correctly signed
  request – including unknown calls – so you do not need to retry those. Retry on `5xx` or network errors.
- `401` = bad signature or timestamp; `503` = Express has no webhook secret configured.

Python example:

```python
import hashlib, hmac, json, time, httpx

def send_call_event(event: dict) -> None:
    body = json.dumps(event, separators=(",", ":")).encode()
    ts = str(int(time.time()))
    sig = hmac.new(settings.EXPRESS_WEBHOOK_SECRET.encode(), ts.encode() + b"." + body, hashlib.sha256).hexdigest()
    httpx.post(
        f"{settings.EXPRESS_API_URL}/api/v1/integrations/python/call-events",
        content=body,
        headers={"Content-Type": "application/json", "X-Webhook-Timestamp": ts, "X-Webhook-Signature": f"sha256={sig}"},
        timeout=10,
    ).raise_for_status()
```

If the webhook is not implemented, Express polls `GET /api/v1/calls/{call_id}` for active calls every
`CALL_SYNC_INTERVAL_SEC` (default 60 s). Calls with no update for `CALL_STALE_HOURS` (default 24) are marked
failed with that reason so the patient can be called again.

## 6. Recording

`GET /api/v1/calls/{call_id}/recording` → audio stream (`audio/mpeg` or `audio/wav`), `404` if none.
Express streams it to logged-in staff only (Range requests are forwarded so the player can seek); the URL is never
exposed to browsers and responses are sent with `Cache-Control: private, no-store`. Set `recording_available: true`
in the call status / webhook once a recording exists.

## 6a. Chat (already used)

Express calls the existing `POST /chat/start` → `{ call_id, reply }`, `POST /chat/message` → `{ reply, urgency, verified, action }`
and `POST /chat/end` → `{ summary }`. `action: "transfer"` or `urgency: "emergency"` raises a red alert for staff.
Please add the same `X-API-Key` check here. Note: the agent looks callers up in the Python service's own `patients`
table, so patients that exist only in the dashboard are treated as new callers.

## 7. AI knowledge

The doctor writes educational content in the dashboard (topic, category, question, answer).

`PUT /api/v1/knowledge/{external_id}` (create or replace; `external_id` = Express's id)

```json
{ "topic": "Knee Replacement", "category": "Joint replacement", "question": "What is the recovery process?", "answer": "…", "updated_at": "2026-11-25T09:00:00Z" }
```

Response: `{ "external_id": "…", "status": "synced" }` once stored and available to the agent
(`"accepted"` if it is stored but not yet live). Anything else is shown to the doctor as "Sync failed".

`DELETE /api/v1/knowledge/{external_id}` → `204` (or `404` if it doesn't exist).

Suggested approach: keep these entries alongside `data/clinic_info.json` FAQs and reload them without a
restart. The agent must keep its existing rules – it never diagnoses or prescribes, whatever the content says.

## 8. Checklist

- [ ] `X-API-Key` check on all non-health endpoints; restrict CORS
- [ ] `POST /api/v1/calls/outbound/bulk` (Plivo/Twilio outbound dial using the existing voice session)
- [ ] `GET /api/v1/calls/{call_id}`
- [ ] Webhook sender with the HMAC signature above
- [ ] `PUT` / `DELETE /api/v1/knowledge/{external_id}`
- [ ] `GET /api/v1/calls/{call_id}/recording` (only if recordings are enabled and consented)
- [ ] Share with the Express side: `PYTHON_AGENT_URL`, `PYTHON_AGENT_API_KEY`, `PYTHON_WEBHOOK_SECRET`

The connection and each capability can be checked live in the dashboard under **Settings → AI integration**.
