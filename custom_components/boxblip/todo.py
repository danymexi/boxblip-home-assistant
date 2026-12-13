"""To-do list for BoxBlip: the parcels waiting at a pickup point.

Read-only, like the rest of the integration: a parcel shows up when it is ready for
pickup and leaves on its own once it is collected. Nothing can be ticked or edited.
"""

from __future__ import annotations

from datetime import date

# Imported from the package, not its submodules: those moved between versions.
from homeassistant.components.todo import (  # type: ignore[attr-defined]
    TodoItem,
    TodoItemStatus,
    TodoListEntity,
)
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .api import Parcel
from .const import DOMAIN
from .coordinator import BoxBlipConfigEntry, BoxBlipCoordinator, BoxBlipData
from .entity import BoxBlipEntity

PARALLEL_UPDATES = 0

PICKUP_STATUS = "available_for_pickup"


async def async_setup_entry(
    hass: HomeAssistant,
    entry: BoxBlipConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Set up the to-do list."""
    async_add_entities([BoxBlipPickupList(entry.runtime_data)])


def pickup_parcels(data: BoxBlipData) -> list[Parcel]:
    """Incoming parcels ready for pickup: the nearest deadline first, then by name."""
    parcels = [
        p
        for p in data.visible_parcels.values()
        if p.status == PICKUP_STATUS and not p.outgoing
    ]
    return sorted(
        parcels,
        key=lambda p: (p.pickup_until or date.max, p.display_name, p.id),
    )


def pickup_item(parcel: Parcel) -> TodoItem:
    """One parcel as a to-do item, due on its last day at the pickup point."""
    description = "\n".join(
        part
        for part in (
            parcel.carrier_name,
            parcel.last_event_location,
            parcel.last_event_text,
            parcel.tracking_url,
        )
        if part
    )
    return TodoItem(
        uid=parcel.id,
        summary=parcel.display_name,
        status=TodoItemStatus.NEEDS_ACTION,
        due=parcel.pickup_until,
        description=description or None,
    )


class BoxBlipPickupList(BoxBlipEntity, TodoListEntity):
    """Parcels to pick up. No supported features: the list cannot be edited."""

    _attr_translation_key = "to_pick_up"

    def __init__(self, coordinator: BoxBlipCoordinator) -> None:
        """Initialise."""
        super().__init__(coordinator, "pickup_list")
        # The same id in every language, so dashboards can name it.
        self.entity_id = f"{Platform.TODO}.{DOMAIN}_to_pick_up"

    @property
    def todo_items(self) -> list[TodoItem]:
        """The parcels waiting at a pickup point."""
        return [pickup_item(p) for p in pickup_parcels(self.coordinator.data)]
