"""The pickup to-do list and the pickup deadline."""

from __future__ import annotations

from datetime import date

from pytest_homeassistant_custom_component.common import MockConfigEntry
from pytest_homeassistant_custom_component.test_util.aiohttp import AiohttpClientMocker

from custom_components.boxblip.api import Parcel
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError

from .conftest import make_body, make_parcel, mock_parcels, setup_entry

LIST = "todo.boxblip_to_pick_up"


async def _items(hass: HomeAssistant) -> list[dict]:
    response = await hass.services.async_call(
        "todo",
        "get_items",
        {"entity_id": LIST},
        blocking=True,
        return_response=True,
    )
    return response[LIST]["items"]


async def test_pickup_list(
    hass: HomeAssistant,
    aioclient_mock: AiohttpClientMocker,
    mock_config_entry: MockConfigEntry,
) -> None:
    """Incoming parcels ready for pickup, the nearest last day first."""
    mock_parcels(
        aioclient_mock,
        make_body(
            [
                make_parcel("p1", "available_for_pickup", display_name="Later"),
                make_parcel(
                    "p2",
                    "available_for_pickup",
                    display_name="Friday",
                    pickup_until="2026-11-20",
                ),
                make_parcel(
                    "p3",
                    "available_for_pickup",
                    display_name="Thursday",
                    pickup_until="2026-11-19",
                ),
                make_parcel("p4", "available_for_pickup", outgoing=True),
                make_parcel("p5", "in_transit"),
                make_parcel("p6", "available_for_pickup", archived=True),
            ]
        ),
    )
    await setup_entry(hass, mock_config_entry)

    assert hass.states.get(LIST).state == "3"
    items = await _items(hass)
    assert [item["summary"] for item in items] == ["Thursday", "Friday", "Later"]
    assert items[0]["uid"] == "p3"
    assert items[0]["status"] == "needs_action"
    assert items[0]["due"] == "2026-11-19"
    assert "due" not in items[2]
    assert items[0]["description"] == (
        "BRT\nMilano\nArrived at depot\nhttps://carrier.example/track/p3"
    )


async def test_pickup_list_is_read_only(
    hass: HomeAssistant,
    aioclient_mock: AiohttpClientMocker,
    mock_config_entry: MockConfigEntry,
) -> None:
    """Nothing can be added, ticked or removed from Home Assistant."""
    mock_parcels(aioclient_mock, make_body([make_parcel("p1", "available_for_pickup")]))
    await setup_entry(hass, mock_config_entry)

    for action, data in (
        ("add_item", {"item": "Something"}),
        ("update_item", {"item": "p1", "status": "completed"}),
        ("remove_item", {"item": "p1"}),
    ):
        try:
            await hass.services.async_call(
                "todo", action, {"entity_id": LIST, **data}, blocking=True
            )
        except (HomeAssistantError, ServiceValidationError):
            continue
        raise AssertionError(f"todo.{action} was accepted")
    assert len(await _items(hass)) == 1


async def test_pickup_until_sensor(
    hass: HomeAssistant,
    aioclient_mock: AiohttpClientMocker,
    mock_config_entry: MockConfigEntry,
) -> None:
    """A parcel with a last day gets a date sensor; the others get none."""
    mock_parcels(
        aioclient_mock,
        make_body(
            [
                make_parcel("p1", "available_for_pickup", pickup_until="2026-11-20"),
                make_parcel("p2", "available_for_pickup"),
            ]
        ),
    )
    await setup_entry(hass, mock_config_entry)

    state = hass.states.get("sensor.boxblip_name_p1_pickup_until")
    assert state.state == "2026-11-20"
    assert state.attributes["device_class"] == "date"
    assert hass.states.get("sensor.boxblip_name_p2_pickup_until") is None
    status = hass.states.get("sensor.boxblip_name_p1")
    assert status.attributes["pickup_until"] == date(2026, 11, 20)
    assert hass.states.get("sensor.boxblip_name_p2").attributes["pickup_until"] is None


def test_pickup_until_parsing() -> None:
    """A day, a timestamp, nothing, rubbish."""

    def parsed(value: object) -> date | None:
        parcel = Parcel.from_dict({"id": "p", "pickup_until": value})
        assert parcel is not None
        return parcel.pickup_until

    assert parsed("2026-11-20") == date(2026, 11, 20)
    assert parsed("2026-11-20T00:00:00Z") == date(2026, 11, 20)
    assert parsed(None) is None
    assert parsed("soon") is None
    assert parsed(20261120) is None
