"""The dashboard cards: served by the integration and loaded by the frontend."""

from __future__ import annotations

import json
from pathlib import Path
import re

from pytest_homeassistant_custom_component.common import MockConfigEntry
from pytest_homeassistant_custom_component.test_util.aiohttp import AiohttpClientMocker
from pytest_homeassistant_custom_component.typing import ClientSessionGenerator

from custom_components.boxblip.const import STATUSES
from custom_components.boxblip.frontend import (
    CARD_FILE,
    CARD_URL,
    PARCEL_CARD_FILE,
    PARCEL_CARD_URL,
)
from homeassistant.core import HomeAssistant

from .conftest import make_body, mock_parcels, setup_entry

INTEGRATION = Path(__file__).parents[1] / "custom_components" / "boxblip"
CARD = (INTEGRATION / "frontend" / CARD_FILE).read_text(encoding="utf-8")
PARCEL_CARD = (INTEGRATION / "frontend" / PARCEL_CARD_FILE).read_text(encoding="utf-8")
ANDROID_BRANDS = (
    Path(__file__).parents[2]
    / "android/app/src/main/java/com/danielemessi/boxblip/ui/CarrierBrand.kt"
)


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
    response = await client.get(PARCEL_CARD_URL)
    assert response.status == 200
    assert "boxblip-parcel-card" in await response.text()

    assert await hass.config_entries.async_reload(mock_config_entry.entry_id)
    assert (await client.get(CARD_URL)).status == 200
    assert (await client.get(PARCEL_CARD_URL)).status == 200


def test_card_version_matches_manifest() -> None:
    """The version the card prints is the integration's."""
    manifest = json.loads((INTEGRATION / "manifest.json").read_text(encoding="utf-8"))
    for card in (CARD, PARCEL_CARD):
        match = re.search(r'const VERSION = "([^"]+)";', card)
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
    """The five languages have the same texts, in both cards."""
    for card in (CARD, PARCEL_CARD):
        body = re.search(r"const TEXTS = \{(.*?)\n\};", card, re.S)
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
    for card in (CARD, PARCEL_CARD):
        assert "innerHTML" not in card
        assert "insertAdjacentHTML" not in card
        assert "outerHTML" not in card


def _block(card: str, name: str) -> str:
    body = re.search(rf"const {name} = \{{(.*?)\n\}};", card, re.S)
    assert body is not None, name
    return body.group(1)


def test_parcel_card_knows_every_status() -> None:
    """Every status has a step, an order, an icon and a colour in both themes."""
    for block in ("STAGE_OF", "STATUS_ICONS"):
        found = set(re.findall(r"^\s*(\w+):", _block(PARCEL_CARD, block), re.M))
        assert found == set(STATUSES), block
    colors = _block(PARCEL_CARD, "STATUS_COLORS")
    for theme in ("light", "dark"):
        part = re.search(rf"{theme}: \{{(.*?)\}}", colors, re.S)
        assert part is not None, theme
        assert set(re.findall(r"^\s*(\w+):", part.group(1), re.M)) == set(STATUSES)
    order = re.search(r"const ORDER = \[(.*?)\];", PARCEL_CARD, re.S)
    assert order is not None
    assert set(re.findall(r'"(\w+)"', order.group(1))) == set(STATUSES)


def test_parcel_card_labels_every_detail_the_server_sends() -> None:
    """Each detail key of the server's list has a label in every language."""
    keys = set(
        re.findall(r"^  (\w+): \"mdi:", _block(PARCEL_CARD, "DETAIL_ICONS"), re.M)
    )
    assert keys == {
        "sender_reference",
        "sender_city",
        "goods",
        "service",
        "pieces",
        "weight_kg",
        "volume_m3",
        "arrival_branch",
        "import_charges",
        "dpd_parcel_number",
    }
    for key in keys:
        assert PARCEL_CARD.count(f"    d_{key}:") == 5, key


def test_parcel_card_colours_match_the_app() -> None:
    """The carriers' colours are the app's (colours only: no logos, no store tiles)."""
    if not ANDROID_BRANDS.exists():  # the public repo has no app
        return
    app = {
        (keys, primary.lower(), on.lower())
        for keys, primary, on in re.findall(
            r"listOf\(([^)]*)\) to b\(0x(\w{6}), 0x(\w{6})",
            ANDROID_BRANDS.read_text(encoding="utf-8"),
        )
        if "-store" not in keys
    }
    card = set(re.findall(r"\[\[([^\]]*)\], 0x(\w{6}), 0x(\w{6})\]", PARCEL_CARD))
    assert card == app


def test_parcel_card_details_open_with_a_button() -> None:
    """The details wait behind Details unless show_details keeps them open."""
    assert '{ name: "show_details", selector: { boolean: {} } }' in PARCEL_CARD
    assert "show_details: false" in PARCEL_CARD
    assert 'el("button", "toggle")' in PARCEL_CARD
    assert 'setAttribute("aria-expanded"' in PARCEL_CARD


def test_card_row_opens_the_parcel_details_inline() -> None:
    """A row of the BoxBlip card opens the parcel card's details below it."""
    assert 'document.createElement("boxblip-parcel-card")' in CARD
    assert "embedded: true" in CARD
    assert "hass-more-info" in CARD  # without the parcel card, Home Assistant's dialog
