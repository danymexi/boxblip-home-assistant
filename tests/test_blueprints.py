"""The automation blueprints: valid, and the notification one end to end."""

from __future__ import annotations

from pathlib import Path
import shutil

import pytest
from pytest_homeassistant_custom_component.common import async_mock_service

from homeassistant.components.blueprint import BLUEPRINT_SCHEMA
from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component
from homeassistant.util import yaml as yaml_util

BLUEPRINTS = Path(__file__).parents[1] / "blueprints" / "automation" / "boxblip"
NAMES = (
    "courier_light",
    "parcel_announcement",
    "parcel_notification",
    "pickup_reminder",
)
SOURCE = (
    "https://github.com/danymexi/boxblip-home-assistant/blob/main/"
    "blueprints/automation/boxblip/"
)


def test_all_blueprints_are_listed() -> None:
    """A new file gets its tests."""
    assert sorted(p.stem for p in BLUEPRINTS.glob("*.yaml")) == sorted(NAMES)


@pytest.mark.parametrize("name", NAMES)
def test_blueprint_schema(name: str) -> None:
    """Home Assistant accepts the file, and it says where it comes from."""
    data = yaml_util.load_yaml_dict(str(BLUEPRINTS / f"{name}.yaml"))
    BLUEPRINT_SCHEMA(data)
    blueprint = data["blueprint"]
    assert blueprint["domain"] == "automation"
    assert blueprint["name"].startswith("BoxBlip: ")
    assert blueprint["source_url"] == f"{SOURCE}{name}.yaml"
    for key, field in blueprint["input"].items():
        assert field.get("name"), key
        assert "selector" in field, key


def _event(**changes: object) -> dict:
    data: dict = {
        "config_entry_id": "entry",
        "parcel_id": "p1",
        "name": "Shoes",
        "display_name": "Shoes",
        "tracking_number": "1234567890",
        "carrier": "BRT",
        "carrier_code": "brt",
        "old_status": "in_transit",
        "new_status": "out_for_delivery",
        "status_text": "Out for delivery",
        "last_event": {
            "time": "2026-11-18T08:00:00Z",
            "text": "x",
            "location": "Milano",
        },
        "eta": None,
        "tracking_url": "https://carrier.example/track/p1",
        "outgoing": False,
        "account": None,
        "pickup_until": None,
    }
    data.update(changes)
    return data


def _install(config_dir: str, name: str) -> None:
    target = Path(config_dir) / "blueprints" / "automation" / "boxblip"
    target.mkdir(parents=True, exist_ok=True)
    shutil.copy(BLUEPRINTS / f"{name}.yaml", target / f"{name}.yaml")


async def _use(hass: HomeAssistant, name: str, inputs: dict) -> None:
    await hass.async_add_executor_job(_install, hass.config.config_dir, name)
    assert await async_setup_component(
        hass,
        "automation",
        {
            "automation": {
                "use_blueprint": {"path": f"boxblip/{name}.yaml", "input": inputs}
            }
        },
    )
    await hass.async_block_till_done()
    assert hass.states.async_entity_ids("automation"), "automation not created"


async def test_parcel_notification(hass: HomeAssistant) -> None:
    """Chosen statuses of incoming parcels notify; the rest stays silent."""
    phone = async_mock_service(hass, "notify", "mobile_app_phone")
    await _use(
        hass, "parcel_notification", {"notify_action": "notify.mobile_app_phone"}
    )

    hass.bus.async_fire("boxblip_parcel_updated", _event())
    await hass.async_block_till_done()
    assert len(phone) == 1
    assert phone[0].data == {
        "title": "BoxBlip",
        "message": "Shoes: Out for delivery · Milano",
        "data": {
            "tag": "boxblip-p1",
            "url": "https://carrier.example/track/p1",
            "clickAction": "https://carrier.example/track/p1",
        },
    }

    hass.bus.async_fire("boxblip_parcel_updated", _event(new_status="in_transit"))
    hass.bus.async_fire("boxblip_parcel_updated", _event(outgoing=True))
    await hass.async_block_till_done()
    assert len(phone) == 1

    hass.bus.async_fire(
        "boxblip_parcel_updated",
        _event(new_status="delivered", status_text="Delivered", last_event=None),
    )
    await hass.async_block_till_done()
    assert phone[1].data["message"] == "Shoes: Delivered"


async def test_parcel_notification_other_target(hass: HomeAssistant) -> None:
    """A target that is not the mobile app gets no app-only extras."""
    other = async_mock_service(hass, "notify", "family")
    await _use(
        hass,
        "parcel_notification",
        {"notify_action": "notify.family", "direction": "all", "title": "Parcels"},
    )
    hass.bus.async_fire("boxblip_parcel_updated", _event(outgoing=True))
    await hass.async_block_till_done()
    assert len(other) == 1
    assert other[0].data["title"] == "Parcels"
    assert other[0].data["data"] == {}


async def test_parcel_announcement(hass: HomeAssistant) -> None:
    """Speaks for incoming parcels out for delivery."""
    speak = async_mock_service(hass, "tts", "speak")
    await _use(
        hass,
        "parcel_announcement",
        {
            "tts_entity": "tts.voice",
            "speakers": ["media_player.kitchen"],
            "not_before": "00:00:00",
            "not_after": "23:59:59",
        },
    )
    hass.bus.async_fire("boxblip_parcel_updated", _event())
    hass.bus.async_fire("boxblip_parcel_updated", _event(new_status="delivered"))
    await hass.async_block_till_done()
    assert len(speak) == 1
    assert speak[0].data["message"] == "Shoes: Out for delivery"
    assert speak[0].data["media_player_entity_id"] == ["media_player.kitchen"]
