# The BoxBlip read-only interface

The code you create in the BoxBlip app (**Stores and email › Home Assistant › Connect Home Assistant**, it starts
with `bbha_`) is a read-only key. The Home Assistant integration uses it, and so can anything else that makes web
requests: Node-RED, n8n, Homey, openHAB, a shell script.

- It can read your parcels and set one webhook address. It cannot add, change or delete anything.
- There is one code per person. Creating a new one in the app switches the old one off.
- Treat it as a password: anyone who has it can read your parcel list.

Base address: `https://api-boxblip.daniele-messi.com`. Send the code in every request:

```
Authorization: Bearer bbha_…
```

## Read the parcels

```
GET /v1/ha/parcels?lang=en&delivered_days=3&tz=Europe/Rome
```

| Parameter | Default | Meaning |
|---|---|---|
| `lang` | from `Accept-Language`, else `en` | Language of `status_text` and of the event texts: `en`, `it`, `de`, `fr`, `es`. |
| `delivered_days` | `3` | Delivered, returned and expired parcels stay in the list for this many days (0 to 30). |
| `tz` | the phone's time zone | An IANA time zone, used for "today" in the summary. |

```json
{
  "parcels": [
    {
      "id": "p_ab12…",
      "name": "Shoes",
      "display_name": "Shoes",
      "tracking_number": "1234567890",
      "carrier": {"code": "brt", "name": "BRT"},
      "status": "out_for_delivery",
      "status_text": "Out for delivery",
      "active": true,
      "last_event": {"time": "2026-12-18T08:00:00Z", "text": "Out for delivery", "location": "Milano"},
      "eta": {"start": "2026-12-18T09:00:00Z", "end": "2026-12-18T11:00:00Z", "has_time": true,
              "source": "carrier"},
      "added_at": "2026-12-15T10:00:00Z",
      "updated_at": "2026-12-18T08:00:00Z",
      "delivered_at": null,
      "tracking_url": "https://…",
      "outgoing": false,
      "archived": false,
      "shared": false,
      "account": null,
      "shop": "Example Shop",
      "events": [
        {"time": "2026-12-18T08:00:00Z", "text": "Out for delivery", "location": "Milano",
         "status": "out_for_delivery"}
      ],
      "details": [{"key": "goods", "value": "Shoes"}, {"key": "weight_kg", "value": "1,2"}]
    }
  ],
  "summary": {"on_the_way": 1, "out_for_delivery": 1, "to_pick_up": 0, "delivered_today": 0, "problems": 0},
  "delivered_days": 3
}
```

- `id` is stable for a parcel and means nothing outside this interface.
- `status` is one of `pending`, `info_received`, `in_transit`, `out_for_delivery`, `available_for_pickup`,
  `delivered`, `exception`, `returned`, `expired`. New ones may be added: treat an unknown one as "unknown".
- `name` is the name you gave the parcel, or `null`; `display_name` is never empty.
- `last_event` and `eta` are `null` when there is none. `eta.has_time` says whether the carrier gave a time slot
  or only days.
- `account` is the store account a parcel came from (`Amazon · Home`), only when the app has several accounts at
  the same store.
- `eta.source` says where the estimate comes from: `carrier` (the carrier's own), `user` (set by hand in the app),
  `personal`, `zone` or `history` (from past deliveries: the person's own, those to their postcode area,
  everybody's), `late` (later than usual) or `null` (a rough estimate).
- `events` are the scans, newest first, at most 30, as `last_event` plus their `status` (`null` if unknown).
  `details` are what the carrier says about the shipment, as `key`/`value`: `sender_reference`, `sender_city`,
  `goods`, `service`, `pieces`, `weight_kg`, `volume_m3`, `arrival_branch`, `import_charges`, `dpd_parcel_number`
  (more keys may come). `shop` is the shop the parcel comes from, or `null`. All three are empty for a gift, and
  the webhook leaves `events` and `details` out.
- `pickup_until` (`"2026-12-20"`) and `shipment_group` appear only on the parcels they apply to: the last day at
  a pickup point when the carrier said it, and an id shared by the parcels of one combined shipment.
- More fields may be added. Ignore the ones you do not know.

Never returned: addresses, where a parcel waits for pickup, pickup or delivery codes, other data from your
connected stores. A parcel in gift mode comes without name, carrier, event text and link.

The counts alone: `GET /v1/ha/summary?tz=Europe/Rome` answers `{"summary": {…}}`.

### Ask only for changes

Every answer has an `ETag` header. Send it back as `If-None-Match` and the server answers `304 Not Modified` with
no body while nothing changed. Please do: it is how to read often without loading the server.

### Limits and errors

| Status | Meaning | What to do |
|---|---|---|
| `401` | The code is wrong or was switched off. | Create a new one in the app. |
| `429` | Too many requests: 30 in 5 minutes or 240 in an hour per code. | Wait for the seconds in `Retry-After`. Reading every 5 minutes stays far below. |
| `503` | The interface is switched off on the server for now. | Try again later (`Retry-After`). |

## Be told when a status changes

One https address per code can be registered; the server calls it when a parcel's status changes.

```
PUT /v1/ha/webhook
{"url": "https://example.org/hooks/boxblip", "lang": "en"}
```

`DELETE /v1/ha/webhook` removes it. The address must be public, `https`, on port 443, 8123 or 8443, without user
name, password or fragment; otherwise the answer is `422` with a `reason` (`not_https`, `bad_port`,
`private_address`, `unresolvable`, `bad_url`).

**If Home Assistant uses the same code with Instant updates on, the webhook is Home Assistant's**: registering
another address takes it away. Read with `ETag` from the other platform instead, or turn Instant updates off in
the integration's options.

The call is a `POST` with this JSON body, where `parcel` is one item of the list above:

```json
{"event": "parcel_updated", "old_status": "in_transit", "new_status": "out_for_delivery",
 "parcel": {…}, "sent_at": "2026-12-18T08:00:05Z"}
```

and these headers:

| Header | Content |
|---|---|
| `X-Boxblip-Event` | `parcel_updated` |
| `X-Boxblip-Timestamp` | Unix time in seconds, as text |
| `X-Boxblip-Signature` | `sha256=` and the HMAC-SHA256, in hex, of `<timestamp>.<body>` |

Check the signature before trusting a call. The key is the SHA-256 of `boxblip-ha-webhook:v1:` followed by your
code; refuse calls older than 5 minutes.

```python
import hashlib, hmac, time


def is_from_boxblip(code: str, timestamp: str, body: bytes, signature: str) -> bool:
    key = hashlib.sha256(b"boxblip-ha-webhook:v1:" + code.encode()).digest()
    expected = (
        "sha256="
        + hmac.new(key, timestamp.encode() + b"." + body, "sha256").hexdigest()
    )
    return (
        hmac.compare_digest(expected, signature)
        and abs(time.time() - int(timestamp)) < 300
    )
```

Answer with any `2xx` within 5 seconds; the body is not read. A call that fails is tried three times. After ten
changes in a row that could not be delivered the webhook is switched off: register it again to turn it back on.

## Example: a shell script

```sh
curl -s -H "Authorization: Bearer $BOXBLIP_CODE" \
  "https://api-boxblip.daniele-messi.com/v1/ha/parcels?lang=en" \
  | jq -r '.parcels[] | select(.active) | "\(.display_name): \(.status_text)"'
```
