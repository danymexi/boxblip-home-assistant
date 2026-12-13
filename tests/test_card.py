"""The dashboard card: served by the integration and loaded by the frontend."""

from __future__ import annotations

import json
from pathlib import Path
import re

from pytest_homeassistant_custom_component.common import MockConfigEntry
from pytest_homeassistant_custom_component.test_util.aiohttp import AiohttpClientMocker
from pytest_homeassistant_custom_component.typing import ClientSessionGenerator

from custom_components.boxblip.const import STATUSES
from custom_components.boxblip.frontend import CARD_FILE, CARD_URL
from homeassistant.core import HomeAssistant

from .conftest import make_body, mock_parcels, setup_entry

INTEGRATION = Path(__file__).parents[1] / "custom_components" / "boxblip"
CARD = (INTEGRATION / "frontend" / CARD_FILE).read_text(encoding="utf-8")


async def test_card_is_served(
    hass: HomeAssistant,
    aioclient_mock: AiohttpClientMocker,
    mock_config_entry: MockConfigEntry,
    hass_client_no_auth: ClientSessionGenerator,
) -> None:
    """The file is reachable once the integration is set up, also twice."""
    mock_parcels(aioclient_mock, make_body([]))
    await setup_entry(hass, mock_config_entry)

    client = await hass_client_no_auth()
    response = await client.get(CARD_URL)
    assert response.status == 200
    assert "boxblip-card" in await response.text()

    assert await hass.config_entries.async_reload(mock_config_entry.entry_id)
    assert (await client.get(CARD_URL)).status == 200


def test_card_version_matches_manifest() -> None:
    """The version the card prints is the integration's."""
    manifest = json.loads((INTEGRATION / "manifest.json").read_text(encoding="utf-8"))
    match = re.search(r'const VERSION = "([^"]+)";', CARD)
    assert match is not None
    assert match.group(1) == manifest["version"]


def test_card_knows_every_status() -> None:
    """Every status has a progress step, an order and an icon."""
    for block in ("STEP_OF", "ICONS"):
        body = re.search(rf"const {block} = \{{(.*?)\}};", CARD, re.S)
        assert body is not None, block
        assert set(re.findall(r"^\s*(\w+):", body.group(1), re.M)) == set(STATUSES)
    order = re.search(r"const ORDER = \[(.*?)\];", CARD, re.S)
    assert order is not None
    assert set(re.findall(r'"(\w+)"', order.group(1))) == set(STATUSES)


def test_card_texts_complete() -> None:
    """The five languages have the same texts."""
    body = re.search(r"const TEXTS = \{(.*?)\n\};", CARD, re.S)
    assert body is not None
    languages = dict(
        re.findall(r"^  (\w\w): \{(.*?)^  \},", body.group(1), re.S | re.M)
    )
    assert set(languages) == {"en", "it", "de", "fr", "es"}
    keys = {
        language: set(re.findall(r"^\s+(\w+):", text, re.M))
        for language, text in languages.items()
    }
    assert all(found == keys["en"] for found in keys.values())


def test_card_builds_no_markup_from_data() -> None:
    """Parcel names come from carriers and shops: they are set as text only."""
    assert "innerHTML" not in CARD
    assert "insertAdjacentHTML" not in CARD
