"""The BoxBlip dashboard card: served by the integration, loaded on every dashboard."""

from __future__ import annotations

from pathlib import Path

from homeassistant.components.http import (  # type: ignore[attr-defined]
    StaticPathConfig,
)
from homeassistant.core import HomeAssistant

from ..const import DOMAIN, LOGGER

CARD_FILE = "boxblip-card.js"
CARD_URL = f"/{DOMAIN}/{CARD_FILE}"
DATA_REGISTERED = f"{DOMAIN}_card_registered"


async def async_register_card(hass: HomeAssistant, version: str) -> None:
    """Serve the card and ask the frontend to load it. Runs once per start."""
    if hass.data.get(DATA_REGISTERED):
        return
    hass.data[DATA_REGISTERED] = True
    await hass.http.async_register_static_paths(
        [StaticPathConfig(CARD_URL, str(Path(__file__).parent / CARD_FILE), False)]
    )
    if "frontend" not in hass.config.components:
        # No dashboards to load it into (a headless setup). The file is still served.
        LOGGER.debug("Frontend not loaded: the BoxBlip card is served but not added")
        return
    from homeassistant.components.frontend import (  # noqa: PLC0415
        add_extra_js_url,
    )

    # The version in the address makes browsers fetch the new file after an update.
    add_extra_js_url(hass, f"{CARD_URL}?v={version}")
