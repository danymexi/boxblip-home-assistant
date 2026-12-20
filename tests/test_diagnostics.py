"""Diagnostics redact personal data."""

from __future__ import annotations

import json

from pytest_homeassistant_custom_component.common import MockConfigEntry
from pytest_homeassistant_custom_component.test_util.aiohttp import AiohttpClientMocker

from custom_components.boxblip.diagnostics import async_get_config_entry_diagnostics
from homeassistant.const import CONF_URL
from homeassistant.core import HomeAssistant

from .conftest import (
    TOKEN,
    WEBHOOK_ID,
    make_body,
    make_parcel,
    mock_parcels,
    setup_entry,
)


async def test_diagnostics_redacted(
    hass: HomeAssistant,
    aioclient_mock: AiohttpClientMocker,
    mock_config_entry: MockConfigEntry,
) -> None:
    """Only the fields on the allow-list are shown; the rest is hidden."""
    mock_parcels(
        aioclient_mock,
        make_body(
            [
                make_parcel(
                    "p1",
                    name="Scarpe",
                    display_name="Scarpe",
                    account="Amazon · Casa",
                    shop="Negozio di prova",
                    events=[
                        {
                            "time": "2026-11-17T08:00:00Z",
                            "text": "Left the hub",
                            "location": "Roma",
                        }
                    ],
                    details=[{"key": "sender_reference", "value": "ORD-0001"}],
                    pickup_until="2026-11-25",
                    eta={
                        "start": "2026-11-19T08:00:00Z",
                        "end": "2026-11-19T12:00:00Z",
                        "has_time": True,
                        "source": "carrier",
                    },
                    # A field this version does not know: hidden, not passed on.
                    recipient_note="Citofono Rossi",
                    unknown_flag=None,
                )
            ],
            problems=1,
        ),
    )
    await setup_entry(hass, mock_config_entry)

    diag = await async_get_config_entry_diagnostics(hass, mock_config_entry)
    dumped = json.dumps(diag, default=str)
    for secret in (
        TOKEN,
        WEBHOOK_ID,
        "Scarpe",
        "TRKp1",
        "Arrived at depot",
        "Milano",
        "carrier.example",
        "Amazon · Casa",
        "Negozio di prova",
        "Left the hub",
        "Roma",
        "ORD-0001",
        "Citofono Rossi",
    ):
        assert secret not in dumped, secret

    parcel = diag["data"]["parcels"][0]
    assert parcel["id"] == "p1"
    assert parcel["status"] == "in_transit"
    assert parcel["carrier"] == {"code": "brt", "name": "BRT"}
    assert parcel["last_event"] == {
        "time": "2026-11-18T08:00:00Z",
        "text": "**REDACTED**",
        "location": "**REDACTED**",
    }
    assert parcel["eta"] == {
        "start": "2026-11-19T08:00:00Z",
        "end": "2026-11-19T12:00:00Z",
        "has_time": True,
        "source": "carrier",
    }
    shown = {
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
        "last_event",
    }
    assert parcel["status_text"] == "In Transit"
    assert parcel["active"] is True
    assert parcel["added_at"] == "2026-11-15T10:00:00Z"
    assert parcel["pickup_until"] == "2026-11-25"
    assert parcel["delivered_at"] is None
    assert parcel["unknown_flag"] is None  # nothing to hide in "no value"
    for key, value in parcel.items():
        if key not in shown and value is not None:
            assert value == "**REDACTED**", key
    for key in (
        "name",
        "display_name",
        "tracking_number",
        "tracking_url",
        "account",
        "shop",
        "events",
        "details",
        "recipient_note",
    ):
        assert parcel[key] == "**REDACTED**", key
    assert diag["data"]["summary"]["problems"] == 1
    assert diag["entry"]["data"][CONF_URL] == "https://api-boxblip.daniele-messi.com"
    assert diag["push"] == {
        "enabled": False,
        "active": False,
        "via_cloud": False,
        "refused_reason": None,
    }
    assert diag["coordinator"]["last_update_success"] is True


async def test_diagnostics_redacts_custom_server(
    hass: HomeAssistant,
    aioclient_mock: AiohttpClientMocker,
) -> None:
    """A self-hosted server address is redacted too."""
    entry = MockConfigEntry(
        domain="boxblip",
        data={"token": TOKEN, CONF_URL: "http://127.0.0.1:8000", "webhook_id": "x"},
        options={"push": False},
    )
    aioclient_mock.get(
        "http://127.0.0.1:8000/v1/ha/parcels", json=make_body([]), headers={}
    )
    await setup_entry(hass, entry)
    diag = await async_get_config_entry_diagnostics(hass, entry)
    assert diag["entry"]["data"][CONF_URL] == "**REDACTED**"


async def test_diagnostics_of_an_entry_that_is_not_loaded(
    hass: HomeAssistant,
    mock_config_entry: MockConfigEntry,
) -> None:
    """Without a coordinator (setup failed or disabled) the entry is still shown."""
    mock_config_entry.add_to_hass(hass)

    diag = await async_get_config_entry_diagnostics(hass, mock_config_entry)

    assert set(diag) == {"entry"}
    assert diag["entry"]["options"] == {"push": False, "delivered_days": 3}
    assert diag["entry"]["data"][CONF_URL] == "https://api-boxblip.daniele-messi.com"
    dumped = json.dumps(diag, default=str)
    assert TOKEN not in dumped
    assert WEBHOOK_ID not in dumped
