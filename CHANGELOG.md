# Changelog

## 0.6.2

- The button to the carrier's page, the device's link, and the calendar and to-do entries open web addresses only
  (`http` or `https`); anything else the server might send is ignored.
- A push call with a malformed signature is refused cleanly.
- Diagnostics show only a fixed list of parcel fields (status, carrier, dates and a few flags) and hide everything
  else, also fields added by a newer server; they can be downloaded for an entry that failed to load.
- Reload the browser page once after updating.

## 0.6.1

- **The parcel card** keeps the header and the expected delivery in view; the shipment details, the button to the
  carrier's page and the history open with **Details**. `show_details: true` keeps them always open.
- **The BoxBlip card**: a tap on a parcel opens its details, the carrier's page and the history right below the row;
  another tap closes them.
- Reload the browser page once after updating.

## 0.6.0

- **The parcel card** (`custom:boxblip-parcel-card`): one parcel as the BoxBlip app shows it, the header in the
  carrier's colours with the status and the four steps, the expected delivery with the carrier's time window, the
  last day at a pickup point, the store, the shipment details, a button to the carrier's page and the history of
  every scan. With several parcels, chips tinted in each carrier's colour pick the one to show. Visual editor, your
  theme and language, nothing to install. Reload the browser page once after updating.
- The parcel's status sensor has new attributes: `shop`, `eta_has_time`, `eta_source` and, for the card, `events`
  (the scans, newest first) and `details` (the carrier's details). `events` and `details` are not saved in the
  history database. They need an up-to-date BoxBlip server; with an older one they are empty.
- Diagnostics also hide stores, scans and details.
- Existing entities, ids, events and automations are unchanged.

## 0.5.0

- **The BoxBlip card** (`custom:boxblip-card`): your parcels on a dashboard with a progress bar, the carrier, the
  last place and the expected day, the ones that need you first. It comes with the integration (nothing to install),
  has a visual editor and follows your theme and language. Reload the browser page once after updating.
- **To pick up** to-do list (`todo.boxblip_to_pick_up`): the incoming parcels waiting at a pickup point, due on
  their last day. Read-only.
- **Pick up by**: a date sensor on the parcel's device (`sensor.<parcel>_pickup_until`), the `pickup_until`
  attribute of the status sensor and the same field in the `boxblip_parcel_updated` event, for a parcel at a pickup
  point whose last day the carrier said. Needs an up-to-date BoxBlip server; without it the list has no due dates.
- **Four blueprints**, importable with one tap from the README: notify when a parcel changes status, announce a
  parcel on a speaker, light on while a delivery is expected, remind me of parcels to pick up.
- German, French and Spanish translations.
- `dashboards/mushroom.yaml`: the parcels on the way as Mushroom cards, for dashboards that use Mushroom and
  auto-entities.
- `docs/API.md`: the read-only interface behind the code, for other platforms and scripts.
- Existing entities, ids and automations are unchanged.

## 0.4.0

- Several accounts at one store: each parcel that has a store account gets a **Store account** entity
  (`sensor.<parcel>_account`, for example `Amazon · Casa`), shown on its device page, so two accounts at the same
  store can be told apart without opening the attributes. Parcels without an account get no new entity; existing
  entities, ids and the `account` attribute are unchanged.
- Setup and README: the BoxBlip app's section is now called **Stores and email** (Italian: **Negozi ed email**),
  no longer *Import*; the instructions for getting the code say so.
- README: what to check when every parcel's account stays empty.

## 0.3.0

- Several accounts at one store: each parcel imported from one of them has an `account` attribute (for example
  `Amazon · Casa`), also in the `boxblip_parcel_updated` event; the On the way counter has a `by_account` attribute
  with the parcels on the way per account. Needs an up-to-date BoxBlip app; parcels without an account and
  older servers keep working (the attribute is empty).
- Dashboard: each row names its store account, the summary counts the parcels on the way per account and a new
  *Per account* card lists them under each account (hidden when no parcel has an account).
- Diagnostics also hide account names.
- README: voice announcements on Alexa, Google Nest and HomePod when a parcel is out for delivery; a card and
  templates for the parcels of one store account.

## 0.2.0

First public release.

- One device per parcel, linked to a BoxBlip account device, with status, expected delivery, last update, last
  event, last place, carrier and tracking number.
- Counters (on the way, out for delivery, to pick up, delivered today, problems), "Delivery today" binary sensor
  and "Next delivery" sensor.
- Delivery calendar with the expected delivery window of every incoming parcel.
- `boxblip_parcel_updated` event on every status change and `boxblip.refresh` action.
- Optional instant updates through a signed webhook (Home Assistant Cloud or a public https address).
- Ready-made dashboard in `dashboards/boxblip.yaml`.
- Diagnostics with personal data redacted. English and Italian translations.
