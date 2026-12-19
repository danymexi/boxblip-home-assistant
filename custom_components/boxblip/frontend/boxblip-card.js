/*
 * BoxBlip card for Home Assistant dashboards.
 *
 *   type: custom:boxblip-card
 *   title: Parcels          # optional; "" hides the heading
 *   filter: incoming        # all (default) | incoming | outgoing
 *   show_delivered: true    # default true
 *   max: 8                  # optional: show at most this many parcels
 *   account: Amazon · Casa  # optional: only the parcels of one store account
 *
 * It lists the parcels of the BoxBlip integration from their status sensors, so it
 * needs no configuration. A tap on a row shows that parcel's details and history below it
 * (the parcel card's, which comes with the integration); another tap closes them.
 */
const VERSION = "0.6.1";

const STEPS = ["info_received", "in_transit", "out_for_delivery", "delivered"];
const STEP_OF = {
  pending: 0,
  info_received: 1,
  in_transit: 2,
  out_for_delivery: 3,
  available_for_pickup: 3,
  delivered: 4,
  exception: 2,
  returned: 4,
  expired: 4,
};
const ORDER = [
  "out_for_delivery",
  "available_for_pickup",
  "exception",
  "in_transit",
  "info_received",
  "pending",
  "delivered",
  "returned",
  "expired",
];
const ICONS = {
  pending: "mdi:package-variant-closed",
  info_received: "mdi:clipboard-text-outline",
  in_transit: "mdi:truck-fast-outline",
  out_for_delivery: "mdi:truck-delivery-outline",
  available_for_pickup: "mdi:store-marker-outline",
  delivered: "mdi:package-variant-closed-check",
  exception: "mdi:package-variant-closed-remove",
  returned: "mdi:keyboard-return",
  expired: "mdi:timer-sand-complete",
};
const FINISHED = new Set(["delivered", "returned", "expired"]);

const TEXTS = {
  en: {
    title: "Parcels",
    empty: "No parcels on the way",
    on_the_way: "on the way",
    today: "today",
    to_pick_up: "to pick up",
    pick_up_by: "Pick up by",
    outgoing: "Outgoing",
    more: "{n} more",
    f_title: "Title",
    f_filter: "Parcels",
    f_show_delivered: "Show delivered parcels",
    f_max: "Show at most",
    f_account: "Store account",
    all: "All",
    incoming: "Incoming",
    description: "Your BoxBlip parcels with their progress.",
  },
  it: {
    title: "Pacchi",
    empty: "Nessun pacco in arrivo",
    on_the_way: "in arrivo",
    today: "oggi",
    to_pick_up: "da ritirare",
    pick_up_by: "Ritirare entro",
    outgoing: "In uscita",
    more: "altri {n}",
    f_title: "Titolo",
    f_filter: "Pacchi",
    f_show_delivered: "Mostra i pacchi consegnati",
    f_max: "Mostra al massimo",
    f_account: "Account del negozio",
    all: "Tutti",
    incoming: "In arrivo",
    description: "I tuoi pacchi BoxBlip con il loro avanzamento.",
  },
  de: {
    title: "Pakete",
    empty: "Keine Pakete unterwegs",
    on_the_way: "unterwegs",
    today: "heute",
    to_pick_up: "abzuholen",
    pick_up_by: "Abholen bis",
    outgoing: "Ausgehend",
    more: "{n} weitere",
    f_title: "Titel",
    f_filter: "Pakete",
    f_show_delivered: "Zugestellte Pakete anzeigen",
    f_max: "Höchstens anzeigen",
    f_account: "Shop-Konto",
    all: "Alle",
    incoming: "Eingehend",
    description: "Deine BoxBlip-Pakete mit ihrem Fortschritt.",
  },
  fr: {
    title: "Colis",
    empty: "Aucun colis en route",
    on_the_way: "en route",
    today: "aujourd'hui",
    to_pick_up: "à retirer",
    pick_up_by: "À retirer avant le",
    outgoing: "Sortant",
    more: "{n} de plus",
    f_title: "Titre",
    f_filter: "Colis",
    f_show_delivered: "Afficher les colis livrés",
    f_max: "Afficher au maximum",
    f_account: "Compte boutique",
    all: "Tous",
    incoming: "Entrants",
    description: "Vos colis BoxBlip avec leur progression.",
  },
  es: {
    title: "Paquetes",
    empty: "Ningún paquete en camino",
    on_the_way: "en camino",
    today: "hoy",
    to_pick_up: "por recoger",
    pick_up_by: "Recoger antes del",
    outgoing: "Saliente",
    more: "{n} más",
    f_title: "Título",
    f_filter: "Paquetes",
    f_show_delivered: "Mostrar los paquetes entregados",
    f_max: "Mostrar como máximo",
    f_account: "Cuenta de la tienda",
    all: "Todos",
    incoming: "Entrantes",
    description: "Tus paquetes de BoxBlip con su progreso.",
  },
};

const texts = (hass) => {
  const lang = ((hass && hass.locale && hass.locale.language) || "en")
    .split("-")[0]
    .toLowerCase();
  return TEXTS[lang] || TEXTS.en;
};

const STYLE = `
  :host { display: block; }
  ha-card { padding: 16px 0 8px; overflow: hidden; }
  .head { display: flex; align-items: baseline; justify-content: space-between;
    gap: 12px; padding: 0 16px 8px; flex-wrap: wrap; }
  .title { font-size: var(--ha-card-header-font-size, 1.5rem); line-height: 1.2;
    font-weight: 400; color: var(--ha-card-header-color, var(--primary-text-color)); }
  .counts { display: flex; gap: 6px; flex-wrap: wrap; }
  .chip { font-size: 0.8125rem; line-height: 1; padding: 6px 10px; border-radius: 999px;
    background: var(--secondary-background-color); color: var(--primary-text-color);
    white-space: nowrap; }
  .chip b { font-weight: 600; }
  .row { display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; column-gap: 12px;
    row-gap: 8px; align-items: center; padding: 10px 16px; cursor: pointer;
    border: 0; background: none; width: 100%; text-align: start; font: inherit;
    color: inherit; box-sizing: border-box; }
  .row:hover { background: color-mix(in srgb, var(--primary-text-color) 4%, transparent); }
  .detail { padding: 4px 16px 14px; }
  .row:focus-visible { outline: 2px solid var(--primary-color); outline-offset: -2px; }
  .badge { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center;
    color: var(--bb-color); background: color-mix(in srgb, var(--bb-color) 16%, transparent); }
  .badge ha-icon { --mdc-icon-size: 22px; }
  .name { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sub { font-size: 0.875rem; color: var(--secondary-text-color); white-space: nowrap;
    overflow: hidden; text-overflow: ellipsis; }
  .when { font-size: 0.875rem; color: var(--secondary-text-color); text-align: end;
    white-space: nowrap; }
  .when.soon { color: var(--bb-color); font-weight: 500; }
  .bar { grid-column: 2 / 4; display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }
  .bar i { height: 4px; border-radius: 2px;
    background: color-mix(in srgb, var(--primary-text-color) 12%, transparent); }
  .bar i.on { background: var(--bb-color); }
  .done { opacity: 0.6; }
  .empty, .more { padding: 12px 16px; color: var(--secondary-text-color); font-size: 0.875rem; }
`;

function colorOf(status) {
  if (status === "exception") return "var(--error-color, #db4437)";
  if (status === "delivered") return "var(--success-color, #43a047)";
  if (status === "returned" || status === "expired") return "var(--disabled-text-color, #9e9e9e)";
  if (status === "available_for_pickup") return "var(--warning-color, #ffa600)";
  return "var(--primary-color, #1949fd)";
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function dayOf(value) {
  if (!value) return null;
  // "2026-12-18" is a calendar day: read it as local, not as UTC midnight.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00`)
    : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function daysFromToday(date) {
  const start = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((start(date) - start(new Date())) / 86400000);
}

function dayLabel(date, language) {
  const days = daysFromToday(date);
  if (days >= -1 && days <= 1) {
    const text = new Intl.RelativeTimeFormat(language, { numeric: "auto" }).format(days, "day");
    return text.charAt(0).toUpperCase() + text.slice(1);
  }
  return new Intl.DateTimeFormat(language, {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);
}

class BoxBlipCard extends HTMLElement {
  static getStubConfig() {
    return { filter: "all", show_delivered: true };
  }

  static getConfigForm() {
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        {
          name: "filter",
          selector: {
            select: {
              mode: "dropdown",
              options: ["all", "incoming", "outgoing"].map((value) => ({
                value,
                label: texts({ locale: { language: document.documentElement.lang } })[value],
              })),
            },
          },
        },
        { name: "show_delivered", selector: { boolean: {} } },
        { name: "max", selector: { number: { min: 1, max: 50, mode: "box" } } },
        { name: "account", selector: { text: {} } },
      ],
      computeLabel: (schema, hass) => texts(hass)[`f_${schema.name}`] || schema.name,
    };
  }

  setConfig(config) {
    const filter = config.filter || "all";
    if (!["all", "incoming", "outgoing"].includes(filter)) {
      throw new Error("filter must be all, incoming or outgoing");
    }
    if (config.max !== undefined && !(Number(config.max) >= 1)) {
      throw new Error("max must be 1 or more");
    }
    this._config = { show_delivered: true, ...config, filter };
    this._signature = null;
    if (this._hass) this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
    if (this._detail) this._detail.hass = hass;
  }

  getCardSize() {
    return 1 + Math.min(this._parcels().length, this._config.max || 6);
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, min_rows: 2 };
  }

  _parcels() {
    const hass = this._hass;
    const config = this._config || {};
    if (!hass) return [];
    const registry = hass.entities || {};
    const parcels = [];
    for (const [entityId, state] of Object.entries(hass.states)) {
      if (!entityId.startsWith("sensor.")) continue;
      const entry = registry[entityId];
      const known = entry
        ? entry.platform === "boxblip" && entry.translation_key === "parcel"
        : entityId.startsWith("sensor.boxblip_") &&
          state.attributes.display_name !== undefined &&
          state.attributes.tracking_number !== undefined;
      if (!known || !(state.state in STEP_OF)) continue;
      const a = state.attributes;
      if (config.filter === "incoming" && a.outgoing) continue;
      if (config.filter === "outgoing" && !a.outgoing) continue;
      if (!config.show_delivered && FINISHED.has(state.state)) continue;
      if (config.account && a.account !== config.account) continue;
      parcels.push({ entityId, status: state.state, a });
    }
    const rank = (p) => ORDER.indexOf(p.status);
    const time = (p) => {
      const date = dayOf(p.a.pickup_until) || dayOf(p.a.eta_end);
      return date ? date.getTime() : Number.MAX_SAFE_INTEGER;
    };
    return parcels.sort(
      (x, y) =>
        rank(x) - rank(y) ||
        time(x) - time(y) ||
        String(x.a.display_name).localeCompare(String(y.a.display_name))
    );
  }

  _render() {
    if (!this._config || !this._hass) return;
    const hass = this._hass;
    const t = texts(hass);
    const language = (hass.locale && hass.locale.language) || "en";
    const parcels = this._parcels();
    const signature = JSON.stringify([
      language,
      new Date().toDateString(),
      this._config,
      this._open,
      parcels.map((p) => [
        p.entityId,
        p.status,
        p.a.display_name,
        p.a.status_text,
        p.a.carrier,
        p.a.last_event_location,
        p.a.eta_end,
        p.a.pickup_until,
        p.a.outgoing,
      ]),
    ]);
    if (signature === this._signature) return;
    this._signature = signature;

    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    const root = this.shadowRoot;
    root.replaceChildren();
    root.append(el("style", null, STYLE));
    const card = el("ha-card");

    const head = el("div", "head");
    const title = this._config.title === undefined ? t.title : this._config.title;
    if (title) head.append(el("div", "title", title));
    const counts = el("div", "counts");
    const incoming = parcels.filter((p) => !p.a.outgoing);
    const chip = (n, label) => {
      const node = el("span", "chip");
      node.append(el("b", null, String(n)), ` ${label}`);
      return node;
    };
    const onTheWay = incoming.filter((p) => !FINISHED.has(p.status)).length;
    const today = incoming.filter((p) => {
      if (p.status === "out_for_delivery") return true;
      const end = dayOf(p.a.eta_end);
      return STEP_OF[p.status] <= 2 && p.status !== "exception" && end && daysFromToday(end) === 0;
    }).length;
    const pickup = incoming.filter((p) => p.status === "available_for_pickup").length;
    if (onTheWay) counts.append(chip(onTheWay, t.on_the_way));
    if (today) counts.append(chip(today, t.today));
    if (pickup) counts.append(chip(pickup, t.to_pick_up));
    if (counts.childElementCount) head.append(counts);
    if (head.childElementCount) card.append(head);

    const max = this._config.max ? Number(this._config.max) : parcels.length;
    for (const parcel of parcels.slice(0, max)) {
      card.append(this._row(parcel, t, language));
      if (parcel.entityId === this._open) card.append(this._details(parcel));
    }
    if (!parcels.length) card.append(el("div", "empty", t.empty));
    if (parcels.length > max) {
      card.append(el("div", "more", t.more.replace("{n}", String(parcels.length - max))));
    }
    root.append(card);
  }

  // The parcel card in its embedded form: shipment details, the carrier's page and the history.
  _details(parcel) {
    const box = el("div", "detail");
    if (!this._detail || this._detailOf !== parcel.entityId) {
      this._detail = document.createElement("boxblip-parcel-card");
      this._detail.setConfig({ entity: parcel.entityId, embedded: true, show_delivered: true });
      this._detailOf = parcel.entityId;
    }
    this._detail.hass = this._hass;
    box.append(this._detail);
    return box;
  }

  _row(parcel, t, language) {
    const { a, status, entityId } = parcel;
    const row = el("button", FINISHED.has(status) ? "row done" : "row");
    row.type = "button";
    row.style.setProperty("--bb-color", colorOf(status));
    const inline = Boolean(customElements.get("boxblip-parcel-card"));
    if (inline) row.setAttribute("aria-expanded", String(this._open === entityId));
    row.addEventListener("click", () => {
      if (inline) {
        this._open = this._open === entityId ? null : entityId;
        this._render();
        return;
      }
      // Without the parcel card (an old browser cache): Home Assistant's own dialog.
      this.dispatchEvent(
        new CustomEvent("hass-more-info", {
          detail: { entityId },
          bubbles: true,
          composed: true,
        })
      );
    });

    const badge = el("div", "badge");
    const icon = el("ha-icon");
    icon.setAttribute("icon", ICONS[status] || ICONS.pending);
    badge.append(icon);

    const main = el("div");
    main.style.minWidth = "0";
    main.append(el("div", "name", a.display_name || a.tracking_number || entityId));
    const state = this._hass.formatEntityState
      ? this._hass.formatEntityState(this._hass.states[entityId])
      : a.status_text || status;
    const sub = [state, a.outgoing ? t.outgoing : null, a.carrier, a.last_event_location];
    main.append(el("div", "sub", sub.filter(Boolean).join(" · ")));

    const when = el("div", "when");
    const pickupDay = status === "available_for_pickup" ? dayOf(a.pickup_until) : null;
    const etaDay = FINISHED.has(status) ? dayOf(a.delivered_at) : dayOf(a.eta_end);
    if (pickupDay) {
      when.textContent = `${t.pick_up_by} ${dayLabel(pickupDay, language).toLowerCase()}`;
      if (daysFromToday(pickupDay) <= 1) when.classList.add("soon");
    } else if (etaDay && status !== "available_for_pickup") {
      when.textContent = dayLabel(etaDay, language);
      if (!FINISHED.has(status) && daysFromToday(etaDay) === 0) when.classList.add("soon");
    }

    const bar = el("div", "bar");
    const reached = STEP_OF[status];
    STEPS.forEach((_, index) => {
      const segment = el("i", index < reached ? "on" : "");
      bar.append(segment);
    });
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", "4");
    bar.setAttribute("aria-valuenow", String(reached));

    row.append(badge, main, when, bar);
    return row;
  }
}

if (!customElements.get("boxblip-card")) {
  customElements.define("boxblip-card", BoxBlipCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "boxblip-card",
    name: "BoxBlip",
    description: TEXTS.en.description,
    preview: true,
    documentationURL: "https://github.com/danymexi/boxblip-home-assistant#the-boxblip-card",
  });
  console.info(`%c BoxBlip card %c ${VERSION} `, "background:#1949fd;color:#fff", "");
}
