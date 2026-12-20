"""Diagnostics for BoxBlip, with personal data redacted."""

from __future__ import annotations

from dataclasses import asdict
from typing import Any

from homeassistant.components.diagnostics import REDACTED, async_redact_data
from homeassistant.const import CONF_TOKEN, CONF_URL
from homeassistant.core import HomeAssistant

from .const import CONF_WEBHOOK_ID, DEFAULT_URL
from .coordinator import BoxBlipConfigEntry, BoxBlipCoordinator

TO_REDACT_ENTRY = {CONF_TOKEN, CONF_WEBHOOK_ID}
# What a parcel may show in a diagnostics file. Everything else is hidden, including
# fields a newer server adds before this list knows them: names, numbers, links,
# store accounts, scans and details can identify a person or a purchase.
PARCEL_KEEP = {
    "id",
    "status",
    "status_text",
    "active",
    "carrier",
    "eta",
    "added_at",
    "updated_at",
    "delivered_at",
    "outgoing",
    "archived",
    "shared",
    "pickup_until",
}
EVENT_KEEP = {"time"}


def _keep(raw: dict[str, Any], keep: set[str]) -> dict[str, Any]:
    return {
        key: (value if key in keep or value is None else REDACTED)
        for key, value in raw.items()
    }


def _redact_parcel(raw: dict[str, Any]) -> dict[str, Any]:
    parcel = _keep(raw, PARCEL_KEEP)
    if isinstance(last_event := raw.get("last_event"), dict):
        parcel["last_event"] = _keep(last_event, EVENT_KEEP)
    return parcel


async def async_get_config_entry_diagnostics(
    hass: HomeAssistant, entry: BoxBlipConfigEntry
) -> dict[str, Any]:
    """Return diagnostics for a config entry."""
    entry_data = async_redact_data(dict(entry.data), TO_REDACT_ENTRY)
    # The default server is public; a custom one could identify the user.
    if entry_data.get(CONF_URL) not in (None, DEFAULT_URL):
        entry_data[CONF_URL] = REDACTED
    about_entry = {"data": entry_data, "options": dict(entry.options)}
    # An entry that is not loaded (setup failed, disabled) has no coordinator.
    coordinator: BoxBlipCoordinator | None = getattr(entry, "runtime_data", None)
    if coordinator is None:
        return {"entry": about_entry}
    data = coordinator.data
    push = coordinator.push
    return {
        "entry": about_entry,
        "coordinator": {
            "last_update_success": coordinator.last_update_success,
            "last_exception": repr(coordinator.last_exception)
            if coordinator.last_exception
            else None,
            "language": coordinator.language,
        },
        "push": {
            "enabled": push is not None,
            "active": push.active if push else False,
            "via_cloud": push.via_cloud if push else False,
            "refused_reason": push.refused_reason if push else None,
        },
        "data": {
            "summary": asdict(data.response.summary) if data else None,
            "delivered_days": data.response.delivered_days if data else None,
            "parcels": [_redact_parcel(p.raw) for p in data.parcels.values()]
            if data
            else [],
        },
    }
