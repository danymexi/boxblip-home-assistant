# BoxBlip for Home Assistant

[![Release](https://img.shields.io/github/v/release/danymexi/boxblip-home-assistant)](https://github.com/danymexi/boxblip-home-assistant/releases/latest)
[![HACS](https://img.shields.io/badge/HACS-default-41BDF5)](https://hacs.xyz)
[![Validate](https://github.com/danymexi/boxblip-home-assistant/actions/workflows/validate.yml/badge.svg)](https://github.com/danymexi/boxblip-home-assistant/actions/workflows/validate.yml)

A custom integration that shows your [BoxBlip](https://boxblip.daniele-messi.com) parcels in Home Assistant.

<p>
  <img src="docs/images/card-light.png" alt="The BoxBlip card, light theme" width="360">
  <img src="docs/images/card-dark.png" alt="The BoxBlip card, dark theme" width="360">
</p>

- **A card for your dashboard**: every parcel with its progress, the expected day and what to pick up. No setup.
- **One device per parcel** with its status, expected delivery, last event and place, plus counters for the home.
- **A delivery calendar** and a **to-do list** of the parcels waiting at a pickup point, with their last day.
- **Automations without YAML**: four blueprints (phone notification, speaker announcement, porch light, pickup
  reminder), an event on every status change and a "delivery today" sensor.
- In English, Italian, German, French and Spanish.

Home Assistant can only **read** your parcels. It cannot add, change or delete anything.

Step-by-step guide on the BoxBlip website: <https://boxblip.daniele-messi.com/home-assistant/>

*[Versione italiana più sotto](#italiano).*

## Requirements

- Home Assistant 2026.3 or newer (tested with 2026.10).
- The BoxBlip app, for [iPhone and iPad](https://apps.apple.com/app/id6831047758) or for [Android](https://play.google.com/store/apps/details?id=com.danielemessi.boxblip), with notifications enabled (that is how the server knows your parcels).

## Installation

### HACS (recommended)

BoxBlip is in the HACS default store:

1. In Home Assistant open **HACS** and search for **BoxBlip**.
2. Open it and tap **Download**.
3. Restart Home Assistant: **Settings › System**, then the power button in the top right corner › **Restart Home
   Assistant**.

HACS tells you when a new version is out; update from the same page and restart.

Already installed by hand? Follow the same steps: HACS replaces the folder and from then on manages updates. The
integration, its settings and your entities stay as they are.

BoxBlip does not show up in the search? Your HACS may not have refreshed its list yet. Add it as a custom repository:
the three dots in the top right corner of HACS › **Custom repositories**, paste
`https://github.com/danymexi/boxblip-home-assistant`, choose the type **Integration** and tap **Add**. Then search
for **BoxBlip** and continue from step 2.

[![Open your Home Assistant instance and open this repository in HACS.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=danymexi&repository=boxblip-home-assistant&category=integration)

### Manually

1. Download the source of the [latest release](https://github.com/danymexi/boxblip-home-assistant/releases/latest)
   and copy its folder `custom_components/boxblip` into `<your config>/custom_components/`, so that you end up
   with `<config>/custom_components/boxblip/manifest.json`.
2. Restart Home Assistant.

To update, replace the folder with the one from the new release and restart.

## Setup

1. In the BoxBlip app open **Settings › Connections › Home Assistant** and tap **Connect Home Assistant**. Copy the code (it starts
   with `bbha_`). It is shown only once; you can also scan it as a QR code from another device.
2. In Home Assistant go to **Settings › Devices & services › Add integration** and search for **BoxBlip**.
3. Paste the code. Leave *Server address* as it is unless you run your own BoxBlip server.

| Field | Description |
|---|---|
| Code | The `bbha_…` code from the app. Required. |
| Server address | Default `https://api-boxblip.daniele-messi.com`. Must be https (plain http is accepted only for `localhost` / `127.0.0.1`, for development). |

If the code is revoked (you generated a new one, disconnected, or deleted your data) Home Assistant shows a
**Reconfigure** notification: paste the new code there, nothing else changes. *Reconfigure* in the integration menu
lets you change code and server address at any time.

### Options

| Option | Default | Description |
|---|---|---|
| Instant updates | on | Lets the server notify Home Assistant on every status change (see [Push](#push-optional)). |
| Keep delivered parcels for (days) | 3 | Delivered, returned and expired parcels keep their sensor for this many days (0 to 30). |

## Devices and entities

BoxBlip shows up as one **BoxBlip** service device per account. Each parcel is its own device, connected to it, so
the device list, each device page and Home Assistant's automatic dashboard group everything by parcel.

**BoxBlip** (the account):

| Entity | Example id | Description |
|---|---|---|
| On the way | `sensor.boxblip_on_the_way` | Number of parcels on the way; attribute `by_account` counts them per store account (see "Several accounts at one store"). |
| Out for delivery | `sensor.boxblip_out_for_delivery` | Number of parcels out for delivery. |
| To pick up | `sensor.boxblip_to_pick_up` | Parcels waiting at a pickup point or locker. |
| Delivered today | `sensor.boxblip_delivered_today` | Parcels delivered today. |
| Problems | `sensor.boxblip_problems` | Parcels with a delivery problem. |
| Delivery today | `binary_sensor.boxblip_delivery_today` | On when an incoming parcel is out for delivery, or its expected delivery window ends today (Home Assistant time zone). Outgoing parcels are ignored. |
| Next delivery | `sensor.boxblip_next_delivery` | Date the next incoming parcel is expected by; attribute `parcels` lists which ones. |
| To pick up (list) | `todo.boxblip_to_pick_up` | To-do list of the incoming parcels waiting at a pickup point or locker, due on their last day when the carrier said it. Shows up in Home Assistant's To-do lists. Read-only: a parcel leaves the list when it is collected. |
| Deliveries | `calendar.boxblip_deliveries` | Calendar with the expected delivery window of every incoming parcel: a timed event when the carrier gives a time slot, all-day events otherwise. Shows up in Home Assistant's Calendar. |
| Last read (diagnostic) | `sensor.boxblip_last_read` | When the BoxBlip server last answered. |

The ids of the counters and of "Delivery today" follow your Home Assistant language (for example
`sensor.boxblip_in_arrivo` in Italian); the list, the next delivery, the calendar and the last read are the same in
every language.

**One device per parcel**, named like the parcel, with the carrier as manufacturer and a link to the carrier's
tracking page (*Visit*):

| Entity | Example id | Description |
|---|---|---|
| Status | `sensor.boxblip_shoes` | The parcel's status (an enum sensor, translated in the UI): `pending`, `info_received`, `in_transit`, `out_for_delivery`, `available_for_pickup`, `delivered`, `exception`, `returned`, `expired`. Its name is the parcel's name. |
| Expected by | `sensor.boxblip_shoes_expected_delivery` | Last day of the expected delivery window (attributes `window_start`, `window_end`, `has_time`). |
| Pick up by | `sensor.boxblip_shoes_pickup_until` | Last day to collect the parcel at the pickup point, when the carrier said it. Empty again once the parcel is collected. |
| Last update | `sensor.boxblip_shoes_last_update` | Time of the last tracking event. |
| Last event | `sensor.boxblip_shoes_last_event` | Text of the last tracking event. |
| Last place | `sensor.boxblip_shoes_location` | Where the last tracking event happened. |
| Store account | `sensor.boxblip_shoes_account` | The store account the parcel came from, for example `Amazon · Casa` (see "Several accounts at one store"). |
| Carrier (diagnostic) | `sensor.boxblip_shoes_carrier` | The carrier's name. |
| Tracking number (diagnostic) | `sensor.boxblip_shoes_tracking_number` | The tracking number (attribute `tracking_url`). |

A detail entity is created only once BoxBlip has that detail for the parcel (a parcel with no estimate yet has no
"Expected by" until one arrives). The status sensor keeps all details as attributes too: `name`, `display_name`,
`status_text` (localised), `carrier`, `carrier_code`, `tracking_number`, `last_event`, `last_event_time`,
`last_event_location`, `eta_start`, `eta_end`, `eta_has_time`, `eta_source`, `tracking_url`, `outgoing`, `shared`,
`account`, `pickup_until`, `added_at`, `delivered_at`, `shop`, and for the parcel card `events` (the scans, newest
first, at most 30) and `details` (the carrier's details as `key`/`value`). `events` and `details` are not saved in
Home Assistant's history database, so it does not grow with every scan.

### Several accounts at one store

When the app has more than one account at the same store (two Amazon accounts in one household, say), every parcel
one of them imported carries the account as the app names it, for example `Amazon · Casa` or `Amazon · Ufficio`
(the store and the name you gave the account in the app; rename it there and Home Assistant follows at the next
update). It is in:

- the parcel's **Store account** entity (`sensor.boxblip_shoes_account`), on its device page next to the carrier
  and the last event;
- the `account` attribute of the parcel's status sensor (`sensor.boxblip_shoes`) and of the
  `boxblip_parcel_updated` event;
- the `by_account` attribute of the On the way counter, for example `{"Amazon · Casa": 2, "Amazon · Ufficio": 1}`;
- the ready-made dashboard: each row names its account and a *Per account* card lists the parcels on the way under
  each account.

`account` is `null` for parcels you added by hand or from an e-mail, for shared parcels and for stores with a single
account in the app. The app sends the account names only while Home Assistant is connected; it needs an up-to-date
BoxBlip app and server (with older ones the attribute just stays empty). If every parcel's `account` is `null`
although you have two accounts at one store, check in the app that both accounts are on the same phone and that the
parcels' rows show the account's name there: the phone that reads the accounts is the one that tells Home Assistant.

Lifecycle:

- A parcel added in the app gets its device and entities at the next update, without a restart. Renaming it in the
  app renames the device.
- Delivered, returned and expired parcels stay for the number of days set in the options, then their device and
  entities are removed from Home Assistant.
- Archived parcels have no device; if you unarchive one, it comes back.
- A parcel device that is no longer on the list can also be deleted by hand from its device page.

Upgrading from 0.1 (everything on one device): the parcel sensors keep their entity ids and move to their
parcel's device; the new entities are added next to them. Nothing is renamed or duplicated, so automations keep
working. Only the shown name changes, from "BoxBlip Shoes" to "Shoes".

## The BoxBlip card

The integration brings its own card: nothing to install and nothing to configure. Edit a dashboard, **Add card**,
search for **BoxBlip**. It lists your parcels, the ones that need you first (out for delivery, to pick up, problems),
each with a progress bar, the carrier, the last place and the expected day or the last day for pickup. A tap on a
row opens the parcel's shipment details, the button to the carrier's page and the history right below it (another tap
closes them). It follows your theme, light or dark, and your language.

```yaml
type: custom:boxblip-card
```

| Option | Default | Description |
|---|---|---|
| `title` | `Parcels` (in your language) | The heading. `""` hides it. |
| `filter` | `all` | `all`, `incoming` or `outgoing`. |
| `show_delivered` | `true` | Also list delivered, returned and expired parcels (for the days set in the integration options). |
| `max` | none | Show at most this many parcels; the rest is counted in a last line. |
| `account` | none | Only the parcels of one store account, for example `Amazon · Casa`. |

All options are in the card's visual editor. The card does not appear in the list? Reload the browser page once
after installing or updating the integration.

## The parcel card

A second card shows one parcel the way the BoxBlip app does: the header in the carrier's colours with the status and
the four steps (prepared, on the way, out for delivery, delivered), the tracking number (a tap copies it), the
expected delivery with the carrier's time window when there is one ("Monday 21 December, 13:30 – 15:30", "Estimate
provided by the carrier"), the last day at a pickup point, the store, the shipment details the carrier gives (sender
reference, sender, contents, weight…), a button to the carrier's tracking page and the history of every scan. With
several parcels, a row of chips tinted in each carrier's colour picks the one to show. The header and the expected
delivery are always in view; the details, the button and the history open with **Details**. Search for **BoxBlip parcel**
in **Add card**. It follows your theme, light or dark, and your language.

```yaml
type: custom:boxblip-parcel-card
```

| Option | Default | Description |
|---|---|---|
| `entity` | none | One parcel (its status sensor, for example `sensor.boxblip_shoes`). Without it, every parcel with the chips to pick one. |
| `filter` | `all` | `all`, `incoming` or `outgoing`. |
| `show_delivered` | `false` | Also offer delivered, returned and expired parcels. |
| `show_details` | `false` | Keep the details, the carrier's page and the history always open, without **Details**. |
| `events` | `5` | Scans shown before **Show all**. |

The history, details and store need an up-to-date BoxBlip server; with an older one the card shows the rest. A
parcel in gift mode shows only its status and dates. Carriers are told apart by colour only: the card draws no logos.

### With Mushroom

If your dashboards use [Mushroom](https://github.com/piitaya/lovelace-mushroom),
[`dashboards/mushroom.yaml`](dashboards/mushroom.yaml) lists the parcels on the way as Mushroom cards, one per
parcel, with the status, the carrier and the last place. It needs Mushroom and
[auto-entities](https://github.com/thomasloven/lovelace-auto-entities), both from HACS: add a **Manual** card and
paste the file's content.

<img src="docs/images/mushroom.png" alt="BoxBlip parcels as Mushroom cards" width="420">

## Dashboard

[`dashboards/boxblip.yaml`](dashboards/boxblip.yaml) is a ready-made dashboard (sections view, built-in cards only).
It finds your parcels by itself and groups them: *In consegna oggi*, *In viaggio*, *Da ritirare*, *Problemi*,
*Consegnati di recente*, with a summary on top and the delivery calendar. Empty groups are hidden. Each parcel shows
its name, carrier, store account (when there is one), last event, place and time; tap the name to open the parcel's
device page. With several accounts at one store the summary counts the parcels on the way per account and a *Per
account* card lists them under each account. The labels are in Italian; change the quoted text to translate them.

To add it: **Settings › Dashboards › Add dashboard › New dashboard from scratch**, open the new dashboard, then
**pencil › three dots › Raw configuration editor**, paste the file's content and **Save**.

## Event: `boxblip_parcel_updated`

Fired on the Home Assistant bus when a parcel's status changes, with this data:

| Key | Example |
|---|---|
| `config_entry_id` | `01J…` |
| `parcel_id` | `p_ab12…` (stable) |
| `name` / `display_name` | `Shoes` / `Shoes` (`display_name` is never empty, e.g. `BRT ··7890`) |
| `tracking_number` | `1234567890` |
| `carrier` / `carrier_code` | `BRT` / `brt` |
| `old_status` / `new_status` | `in_transit` / `out_for_delivery` |
| `status_text` | `Out for delivery` (localised) |
| `last_event` | `{"time": "…Z", "text": "…", "location": "Milano"}` or `null` |
| `eta` | `{"start": "…Z", "end": "…Z", "has_time": false}` or `null` |
| `tracking_url` | carrier page or `null` |
| `outgoing` | `false` |
| `account` | `Amazon · Casa` or `null` (see "Several accounts at one store") |
| `pickup_until` | `2026-12-18` or `null`: the last day at the pickup point, when the carrier said it |

Rules:

- No events are fired for what is found at startup (or after a reload): only for changes seen afterwards.
- A parcel that shows up after startup fires once with `old_status: null`.
- Archived parcels and parcels that leave the list fire nothing.
- Changes are detected when Home Assistant reads the list (every 5 minutes, or right away with push). If a parcel goes
  through two statuses between two reads, only the last one is reported.

## Blueprints

Four ready automations. Tap a button, Home Assistant imports the blueprint, you pick your phone, speaker or light
and save. Texts come from BoxBlip in your Home Assistant language.

| Blueprint | What it does | |
|---|---|---|
| Notify when a parcel changes status | A notification for the statuses you choose (out for delivery, ready for pickup, delivered, problem). On the Home Assistant app a tap opens the carrier's tracking page. | [![Import blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2Fdanymexi%2Fboxblip-home-assistant%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fboxblip%2Fparcel_notification.yaml) |
| Announce a parcel on a speaker | Says it out loud on any `media_player` with any text-to-speech entity, only between the hours you set. | [![Import blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2Fdanymexi%2Fboxblip-home-assistant%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fboxblip%2Fparcel_announcement.yaml) |
| Light on while a delivery is expected | Turns a porch light on when a parcel is expected today and off when nothing more is expected or at a set time. | [![Import blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2Fdanymexi%2Fboxblip-home-assistant%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fboxblip%2Fcourier_light.yaml) |
| Remind me of parcels to pick up | Once a day, a notification when a parcel's last day at the pickup point is near. | [![Import blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2Fdanymexi%2Fboxblip-home-assistant%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fboxblip%2Fpickup_reminder.yaml) |

Without the buttons: **Settings › Automations & scenes › Blueprints › Import blueprint** and paste the address of a
file in [`blueprints/automation/boxblip`](blueprints/automation/boxblip). The message of each blueprint is a
template you can change; the variables it offers are listed next to the field.

## Action: `boxblip.refresh`

Reads your parcels now instead of waiting for the next update. Optional `config_entry_id` limits it to one account.

```yaml
action: boxblip.refresh
```

## Push (optional)

By default Home Assistant asks BoxBlip for your parcels every 5 minutes. With **Instant updates** on, and if Home
Assistant is reachable from the internet, the integration also registers a webhook and gives its address to the
BoxBlip server, which calls it when a status changes; Home Assistant then reads the list straight away.

- It uses the Home Assistant Cloud webhook if you have an active subscription, otherwise your **external URL**
  (Settings › System › Network). The address must be `https`, on port 443, 8123 or 8443, and public.
- Without a usable address the integration stays on polling and says nothing. If the server refuses the address,
  a warning with the reason is logged and polling continues.
- Every call is signed with a key derived from your code and must be less than 5 minutes old; anything else is
  rejected. The content of the call is never trusted: it only triggers a normal read.
- Turn it off in the integration options. Removing the integration unregisters the webhook.

The integration is declared as `cloud_polling` because polling is always on and push is only an accelerator.

## Examples

The [blueprints](#blueprints) cover the common cases without YAML. The examples below are for when you want to
write your own.

### Announcements on Alexa, Google Nest and HomePod

BoxBlip does not talk to speakers itself: these automations use integrations you may already have in Home Assistant.
Replace the entity ids with yours.

**Google Nest, Chromecast, HomePod and other speakers** that Home Assistant shows as a `media_player` (Google Cast,
Apple TV for HomePod, Sonos and so on), with any text-to-speech entity (`tts.home_assistant_cloud`,
`tts.google_translate_en_com`, …):

```yaml
automation:
  - alias: "Parcel out for delivery: announce"
    triggers:
      - trigger: event
        event_type: boxblip_parcel_updated
        event_data:
          new_status: out_for_delivery
    conditions:
      - condition: template
        value_template: "{{ not trigger.event.data.outgoing }}"
    actions:
      - action: tts.speak
        target:
          entity_id: tts.home_assistant_cloud
        data:
          media_player_entity_id: media_player.kitchen
          message: >
            {{ trigger.event.data.display_name }} is out for delivery
            with {{ trigger.event.data.carrier or 'the courier' }}.
```

**Amazon Echo (Alexa)** with the community integration Alexa Media Player (installed from HACS):

```yaml
automation:
  - alias: "Parcel out for delivery: Alexa"
    triggers:
      - trigger: event
        event_type: boxblip_parcel_updated
        event_data:
          new_status: out_for_delivery
    conditions:
      - condition: template
        value_template: "{{ not trigger.event.data.outgoing }}"
    actions:
      - action: notify.alexa_media
        data:
          target: media_player.kitchen_echo
          message: "{{ trigger.event.data.display_name }} is out for delivery."
          data:
            type: announce
```

Echo devices announce only with *Communications* enabled for them in the Alexa app, and stay silent in Do Not
Disturb.

### Notify when a parcel is ready at the pickup point

```yaml
automation:
  - alias: "Parcel ready for pickup"
    triggers:
      - trigger: event
        event_type: boxblip_parcel_updated
        event_data:
          new_status: available_for_pickup
    actions:
      - action: notify.mobile_app_my_phone
        data:
          title: "Ready for pickup"
          message: >
            {{ trigger.event.data.display_name }}
            {%- if trigger.event.data.last_event and trigger.event.data.last_event.location %}
            at {{ trigger.event.data.last_event.location }}
            {%- endif %}
          data:
            url: "{{ trigger.event.data.tracking_url }}"
```

### Turn on the porch light while a courier is expected

```yaml
automation:
  - alias: "Courier expected"
    triggers:
      - trigger: state
        entity_id: binary_sensor.boxblip_delivery_today
        to: "on"
    actions:
      - action: light.turn_on
        target:
          entity_id: light.porch
```

### Markdown card listing your parcels

```yaml
type: markdown
title: Parcels
content: >
  {% for e in integration_entities('boxblip') | select('match', 'sensor\\.')
     if state_attr(e, 'display_name') is not none %}
  **{{ state_attr(e, 'display_name') }}**: {{ state_attr(e, 'status_text') or states(e) }}
  {%- if state_attr(e, 'eta_end') %}, by {{ (state_attr(e, 'eta_end') | as_local).strftime('%a %d %b') }}{% endif %}
  {%- if state_attr(e, 'carrier') %} · {{ state_attr(e, 'carrier') }}{% endif %}
  {% else %}
  No parcels on the way.
  {% endfor %}
```

### Parcels of one store account

Replace `Amazon · Casa` with the account name you see in the `account` attribute.

```yaml
type: markdown
title: Amazon · Casa
content: >
  {% for e in integration_entities('boxblip') | select('match', 'sensor\\.')
     if state_attr(e, 'account') == 'Amazon · Casa' %}
  **{{ state_attr(e, 'display_name') }}**: {{ state_attr(e, 'status_text') or states(e) }}
  {% else %}
  Nothing on the way for this account.
  {% endfor %}
```

The same test works in automations, for example in a condition on the `boxblip_parcel_updated` event:
`{{ trigger.event.data.account == 'Amazon · Ufficio' }}`. How many parcels of one account are on the way:
`{{ (state_attr('sensor.boxblip_on_the_way', 'by_account') or {}).get('Amazon · Casa', 0) }}` (use your counter's
entity id: `sensor.boxblip_in_arrivo` in Italian).

### Entities card

```yaml
type: entities
title: BoxBlip
entities:
  - binary_sensor.boxblip_delivery_today
  - sensor.boxblip_on_the_way
  - sensor.boxblip_out_for_delivery
  - sensor.boxblip_to_pick_up
  - sensor.boxblip_problems
```

## Disconnecting

1. In Home Assistant: **Settings › Devices & services › BoxBlip › ⋮ › Delete**.
2. In the app: **Settings › Connections › Home Assistant › Disconnect Home Assistant**. The code stops working immediately.

**Delete my data** in the app also disconnects Home Assistant. If you only do step 2, Home Assistant asks for a new
code; if you only do step 1, the code keeps working until you disconnect it in the app.

## Privacy

- The code is read-only and specific to Home Assistant. It is stored in Home Assistant's config entry, like any
  other integration credential. Anyone with the code can read your parcel list, so treat it as a password and
  generate a new one if in doubt.
- What Home Assistant receives: for each parcel in transit or delivered in the last days, its name, tracking number,
  carrier, status, last tracking event (text, time, place), expected delivery window and carrier tracking link and,
  with several accounts at one store, the name of the account the parcel came from; for a parcel waiting at a
  pickup point, its last day there when the carrier said it; for the parcel card, the parcel's scans (text, time,
  place), the store it comes from and a few shipment details (sender reference, sender town, contents, service,
  pieces, weight, volume, arrival depot, import duties). Never addresses or your own town, where a parcel waits,
  pickup or delivery codes, or other data from connected stores.
- Home Assistant reads the list every 5 minutes (and on push, when enabled). The server only answers "nothing
  changed" when that is the case.
- Diagnostics downloads hide the code, webhook id, parcel names, tracking numbers, event texts and places, links,
  account names, stores, scans and shipment details.

## Other platforms

The code from the app is a plain read-only key for a small HTTP interface, so anything that can make a web request
can read your parcels: Node-RED, n8n, Homey, openHAB, a script. [docs/API.md](docs/API.md) describes it.

## Troubleshooting

- **The BoxBlip card is not in the card list**: reload the browser page (on the mobile app: Settings › Companion
  app › Debugging › Reset frontend cache), then look again.

- **"The code was not accepted"**: the code was revoked or mistyped. Generate a new one in the app.
- **Entities unavailable**: the server is unreachable, or Home Assistant access is switched off on the server. The
  integration keeps retrying every 5 minutes; no action is needed.
- **No instant updates**: check that Home Assistant has an https external URL reachable from the internet (or Home
  Assistant Cloud) and look for a "refused the push URL" warning in the logs.

## Issues and contributions

Report problems or ideas in the [issue tracker](https://github.com/danymexi/boxblip-home-assistant/issues). Attach
the diagnostics file (integration page › ⋮ › **Download diagnostics**): parcel names, tracking numbers and the code
are already removed from it.

## Development

```sh
uv venv -p 3.14 .venv
uv pip install -p .venv -r requirements-test.txt
.venv/bin/ruff check . && .venv/bin/ruff format --check .
.venv/bin/mypy custom_components/boxblip
.venv/bin/python -m pytest tests -q
```

Licensed under the [MIT License](LICENSE).

---

## Italiano

Integrazione personalizzata che mostra i tuoi pacchi di BoxBlip in Home Assistant: una scheda per la plancia con
l'avanzamento di ogni pacco, un dispositivo per ogni pacco con stato e dettagli, alcuni contatori, un calendario
delle consegne, la lista dei pacchi da ritirare con l'ultimo giorno utile, quattro automazioni pronte (blueprint),
un sensore "consegna oggi", un evento ogni volta che un pacco cambia stato e una dashboard pronta. In italiano,
inglese, tedesco, francese e spagnolo.
Home Assistant può solo **leggere** i pacchi: non può aggiungere, modificare o cancellare nulla.

Guida passo passo sul sito: <https://boxblip.daniele-messi.com/it/home-assistant/>

### Installazione

**Con HACS (consigliato)**: BoxBlip è nell'archivio predefinito di HACS.

1. In Home Assistant apri **HACS** e cerca **BoxBlip**.
2. Aprilo e tocca **Scarica**.
3. Riavvia Home Assistant: **Impostazioni › Sistema**, poi il pulsante di accensione in alto a destra › **Riavvia
   Home Assistant**.

HACS ti avvisa quando esce una nuova versione: aggiornala dalla stessa pagina e riavvia. Se l'avevi già installata a
mano, segui gli stessi passi: HACS sostituisce la cartella e l'integrazione, le impostazioni e le entità restano.

BoxBlip non compare nella ricerca? Il tuo HACS potrebbe non aver ancora aggiornato l'elenco. Aggiungilo come
repository personalizzato: i tre puntini in alto a destra in HACS › **Repository personalizzati**, incolla
`https://github.com/danymexi/boxblip-home-assistant`, scegli il tipo **Integrazione** e tocca **Aggiungi**. Poi cerca
**BoxBlip** e prosegui dal punto 2.

**A mano**: scarica il sorgente dell'[ultima versione](https://github.com/danymexi/boxblip-home-assistant/releases/latest),
copia la cartella `custom_components/boxblip` in `<config>/custom_components/` e riavvia Home Assistant.

### Configurazione

1. Nell'app BoxBlip apri **Impostazioni › Collegamenti › Home Assistant** e tocca **Collega Home Assistant**. Copia il codice
   (inizia con `bbha_`): viene mostrato una sola volta, ma puoi anche leggerlo come QR da un altro dispositivo.
2. In Home Assistant vai in **Impostazioni › Dispositivi e servizi › Aggiungi integrazione** e cerca **BoxBlip**.
3. Incolla il codice. Lascia l'indirizzo del server com'è, a meno che tu non usi un tuo server.

Se il codice viene revocato, Home Assistant chiede di ricollegare l'integrazione: basta incollare il nuovo codice.
Nelle opzioni puoi spegnere gli aggiornamenti immediati e scegliere per quanti giorni tenere i pacchi consegnati
(predefinito 3).

### Dispositivi ed entità

BoxBlip compare come un servizio **BoxBlip** per account, e ogni pacco è un dispositivo a sé collegato a quello: la
lista dei dispositivi, la pagina di ogni dispositivo e la dashboard automatica di Home Assistant sono ordinate per pacco.

- **BoxBlip** (l'account): i contatori **In arrivo**, **In consegna**, **Da ritirare**, **Consegnati oggi**,
  **Problemi**; **Consegna oggi** (`binary_sensor`, acceso se un pacco in arrivo è in consegna o la sua finestra di
  consegna finisce oggi); **Prossima consegna** (`sensor.boxblip_next_delivery`); il calendario **Consegne**
  (`calendar.boxblip_deliveries`, con la finestra di consegna prevista di ogni pacco in arrivo, visibile nel
  Calendario di Home Assistant); la lista **Da ritirare** (`todo.boxblip_to_pick_up`, i pacchi in arrivo fermi a un
  punto di ritiro o locker, con scadenza all'ultimo giorno utile quando il corriere lo dice; sola lettura, un pacco
  esce dalla lista quando viene ritirato); **Ultima lettura** (diagnostica).
- **Un dispositivo per pacco**, con il nome del pacco, il corriere come produttore e il link alla pagina di
  tracciamento (*Visita*): lo **stato** (con il nome del pacco, tradotto nell'interfaccia e con tutti i dettagli come
  attributi), **Consegna entro**, **Ritirare entro** (l'ultimo giorno al punto di ritiro, quando il corriere lo
  dice), **Ultimo aggiornamento**, **Ultimo evento**, **Ultimo luogo**, **Account del
  negozio** (solo per i pacchi che ne hanno uno) e, tra la diagnostica, **Corriere** e **Numero di tracciamento**. Un'entità di dettaglio nasce solo quando BoxBlip ha quel
  dato per il pacco.
- **Più account dello stesso negozio**: se nell'app hai più account dello stesso negozio (per esempio due account
  Amazon in casa), ogni pacco importato da uno di loro ha l'entità **Account del negozio**
  (`sensor.boxblip_scarpe_account`) e l'attributo `account` con il nome che l'app gli dà, per
  esempio `Amazon · Casa` o `Amazon · Ufficio` (anche nell'evento `boxblip_parcel_updated`), e il contatore **In
  arrivo** ha l'attributo `by_account` con i pacchi in viaggio per account. `account` è vuoto per i pacchi aggiunti a
  mano o da email, per quelli condivisi e per i negozi con un solo account. Serve l'app BoxBlip aggiornata. Se
  `account` è vuoto per tutti i pacchi anche se hai due account dello stesso negozio, controlla nell'app che i due
  account siano sullo stesso telefono e che le righe dei pacchi mostrino il nome dell'account: è il telefono che
  legge gli account a dirlo a Home Assistant.
  Una scheda con i pacchi di un solo account:
  `{% for e in integration_entities('boxblip') | select('match', 'sensor\\.') if state_attr(e, 'account') == 'Amazon · Casa' %}`
  (vedi l'esempio completo in inglese, "Parcels of one store account").
- I pacchi nuovi compaiono da soli; rinominarli nell'app rinomina il dispositivo; quelli consegnati restano per i
  giorni scelti e poi dispositivo ed entità vengono rimossi.
- Aggiornando dalla 0.1 (tutto su un solo dispositivo) i sensori dei pacchi tengono il loro `entity_id` e passano
  sul dispositivo del pacco: niente doppioni, le automazioni continuano a funzionare. Cambia solo il nome mostrato,
  da "BoxBlip Scarpe" a "Scarpe".

### La scheda BoxBlip

L'integrazione porta la sua scheda: non c'è niente da installare. Modifica una plancia, **Aggiungi scheda**, cerca
**BoxBlip**. Elenca i pacchi, prima quelli che ti riguardano subito (in consegna, da ritirare, problemi), ognuno con
la barra di avanzamento, il corriere, l'ultimo luogo e il giorno previsto o l'ultimo giorno per il ritiro. Toccando
una riga si aprono i dettagli del pacco. Segue il tema, chiaro o scuro, e la lingua.

```yaml
type: custom:boxblip-card
```

Opzioni (tutte anche nell'editor visuale): `title` (il titolo; `""` lo nasconde), `filter` (`all`, `incoming`,
`outgoing`), `show_delivered` (mostra anche i consegnati, predefinito `true`), `max` (quanti pacchi al massimo),
`account` (solo i pacchi di un account del negozio). Toccando un pacco si aprono subito sotto i dettagli della
spedizione, il pulsante per il sito del corriere e la cronologia; un altro tocco li chiude. Se la scheda non compare nell'elenco, ricarica una volta la
pagina del browser dopo aver installato o aggiornato l'integrazione.

### La scheda del pacco

Una seconda scheda mostra un pacco come l'app BoxBlip: l'intestazione nei colori del corriere con lo stato e i
quattro passi (preparato, in viaggio, in consegna, consegnato), il numero (toccandolo si copia), la consegna stimata
con la fascia oraria del corriere quando c'è («lunedì 21 dicembre, 13:30 – 15:30», «Stima fornita dal corriere»),
l'ultimo giorno al punto di ritiro, il negozio, i dettagli della spedizione (riferimento mittente, mittente,
contenuto, peso…), il pulsante per il sito del corriere e la cronologia. Con più pacchi, una fila di chip colorati
come il corriere sceglie quello da mostrare. L'intestazione e la consegna stimata sono sempre in vista; dettagli,
pulsante e cronologia si aprono con **Dettagli**. In **Aggiungi scheda** cerca **BoxBlip parcel**.

```yaml
type: custom:boxblip-parcel-card
```

Opzioni (tutte anche nell'editor visuale): `entity` (un solo pacco, il suo sensore di stato; senza, tutti con i
chip), `filter` (`all`, `incoming`, `outgoing`), `show_delivered` (anche i consegnati, predefinito `false`), `show_details` (dettagli sempre aperti,
senza **Dettagli**, predefinito `false`), `events`
(quanti eventi prima di **Mostra tutto**, predefinito 5). Cronologia, dettagli e negozio richiedono un server BoxBlip
aggiornato. I corrieri si distinguono solo per colore: la scheda non disegna loghi.

Se usi già [Mushroom](https://github.com/piitaya/lovelace-mushroom), [`dashboards/mushroom.yaml`](dashboards/mushroom.yaml)
mostra i pacchi in viaggio come schede Mushroom (servono Mushroom e auto-entities, entrambi da HACS): aggiungi una
scheda **Manuale** e incolla il contenuto del file.

### Automazioni pronte (blueprint)

Quattro automazioni da importare con un tocco dalla sezione inglese [Blueprints](#blueprints): notifica quando un
pacco cambia stato, annuncio su un altoparlante, luce accesa mentre è attesa una consegna, promemoria dei pacchi da
ritirare. Dopo l'importazione scegli il telefono, l'altoparlante o la luce e salvi. I testi arrivano da BoxBlip
nella lingua di Home Assistant; il messaggio è un modello che puoi cambiare.

### Dashboard

[`dashboards/boxblip.yaml`](dashboards/boxblip.yaml) è una dashboard pronta (vista a sezioni, solo schede standard).
Trova i pacchi da sola e li raggruppa in *In consegna oggi*, *In viaggio*, *Da ritirare*, *Problemi* e *Consegnati di
recente*, con un riepilogo in alto e il calendario delle consegne; i gruppi vuoti non si vedono. Per ogni pacco:
nome, corriere, account del negozio (se c'è), ultimo evento, luogo e ora; toccando il nome si apre la pagina del
dispositivo del pacco. Con più account dello stesso negozio il riepilogo conta i pacchi in viaggio per account e la
scheda *Per account* li elenca sotto ciascun account.

Per aggiungerla: **Impostazioni › Plance › Aggiungi plancia › Nuova plancia da zero**, apri la plancia nuova, poi
**matita › tre puntini › Editor di configurazione testuale**, incolla il contenuto del file e **Salva**.

### Evento e azione

- `boxblip_parcel_updated`: a ogni cambio di stato, con `old_status`, `new_status`, `display_name`, `carrier`,
  `tracking_number`, `last_event`, `eta`, `tracking_url` e gli altri campi descritti sopra. Non viene generato per la
  situazione trovata all'avvio; un pacco comparso dopo l'avvio genera un evento con `old_status: null`.
- `boxblip.refresh`: legge subito i pacchi senza aspettare il prossimo controllo.

### Annunci su Alexa, Google Nest e HomePod

Con le integrazioni che hai già in Home Assistant puoi far annunciare i pacchi in consegna (esempi completi nella
sezione inglese *Announcements on Alexa, Google Nest and HomePod*):

- **Google Nest, Chromecast, HomePod** e altri altoparlanti visti come `media_player` (Google Cast, Apple TV per
  HomePod, Sonos…): azione `tts.speak` con un'entità di sintesi vocale e `media_player_entity_id`.
- **Amazon Echo** con l'integrazione della comunità Alexa Media Player: azione `notify.alexa_media` con
  `target: media_player.<tuo_echo>` e `data: {type: announce}`. Serve *Comunicazioni* attivo per l'Echo nell'app
  Alexa.

L'attivatore è l'evento `boxblip_parcel_updated` con `new_status: out_for_delivery`.

### Aggiornamenti immediati (facoltativi)

Normalmente Home Assistant legge i pacchi ogni 5 minuti. Se Home Assistant è raggiungibile da internet con un
indirizzo https (o con Home Assistant Cloud), il server BoxBlip lo avvisa a ogni cambio di stato e la lettura
avviene subito. Ogni chiamata è firmata e verificata; senza indirizzo pubblico resta tutto in polling, senza errori.

### Scollegare

1. In Home Assistant: **Impostazioni › Dispositivi e servizi › BoxBlip › ⋮ › Elimina**.
2. Nell'app: **Impostazioni › Collegamenti › Home Assistant › Scollega Home Assistant**: il codice smette subito di funzionare.

Anche **Cancella i miei dati** nell'app scollega Home Assistant.

### Privacy

Il codice permette solo di leggere i pacchi. Home Assistant riceve nome, numero di tracciamento, corriere, stato,
ultimo evento (testo, ora, luogo), finestra di consegna prevista e link del corriere dei pacchi in viaggio o
consegnati negli ultimi giorni e, con più account dello stesso negozio, il nome dell'account da cui viene il pacco;
per un pacco fermo a un punto di ritiro, l'ultimo giorno utile quando il corriere lo dice. Mai indirizzi, il luogo
in cui il pacco aspetta, codici di ritiro o di consegna, né altri dati dei negozi collegati. La lettura avviene ogni 5 minuti.
I file di diagnostica nascondono codice, nomi, numeri di tracciamento, testi e luoghi degli eventi, link e nomi degli
account.
