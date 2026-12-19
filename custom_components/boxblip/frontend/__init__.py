"""The BoxBlip dashboard cards: served by the integration, loaded on every dashboard.

boxblip-card.js is the list of parcels, boxblip-parcel-card.js one parcel as the app
shows it.
"""

from __future__ import annotations

from pathlib import Path

from homeassistant.components.http import (  # type: ignore[attr-defined]
    StaticPathConfig,
)
from homeassistant.core import HomeAssistant

from ..const import DOMAIN, LOGGER

CARD_FILE = "boxblip-card.js"
CARD_URL = f"/{DOMAIN}/{CARD_FILE}"
PARCEL_CARD_FILE = "boxblip-parcel-card.js"
PARCEL_CARD_URL = f"/{DOMAIN}/{PARCEL_CARD_FILE}"
CARDS = ((CARD_URL, CARD_FILE), (PARCEL_CARD_URL, PARCEL_CARD_FILE))
DATA_REGISTERED = f"{DOMAIN}_card_registered"


async def async_register_card(hass: HomeAssistant, version: str) -> None:
    """Serve the cards and ask the frontend to load them. Runs once per start."""
    if hass.data.get(DATA_REGISTERED):
        return
    hass.data[DATA_REGISTERED] = True
    await hass.http.async_register_static_paths(
        [
            StaticPathConfig(url, str(Path(__file__).parent / file), False)
            for url, file in CARDS
        ]
    )
    if "frontend" not in hass.config.components:
        # No dashboards to load it into (a headless setup). The file is still served.
        LOGGER.debug("Frontend not loaded: the BoxBlip cards are served but not added")
        return
    from homeassistant.components.frontend import (  # noqa: PLC0415
        add_extra_js_url,
    )

    # The version in the address makes browsers fetch the new file after an update.
    for url, _ in CARDS:
        add_extra_js_url(hass, f"{url}?v={version}")
