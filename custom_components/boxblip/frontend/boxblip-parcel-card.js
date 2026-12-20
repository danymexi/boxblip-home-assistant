/*
 * BoxBlip parcel card for Home Assistant dashboards: one parcel as the app shows it.
 *
 *   type: custom:boxblip-parcel-card
 *   entity: sensor.shoes      # optional: one parcel; without it, every parcel with a selector
 *   filter: incoming          # all (default) | incoming | outgoing
 *   show_delivered: false     # default false: delivered, returned and expired parcels stay out
 *   events: 5                 # optional: scans shown before "Show all" (default 5)
 *   show_details: false       # default false: the details, the carrier's page and the history open with Details
 *
 * The header in the carrier's colours with the status and the four steps, the expected
 * delivery, the shop, the shipment details, the carrier's page and the history. It reads
 * the parcels' status sensors of the BoxBlip integration, so it needs no configuration.
 * Colours only: no carrier logo is drawn.
 */
const VERSION = "0.6.2";

// The four steps of the app's header (Prepared, On the way, Out for delivery, Delivered).
const STAGE_OF = {
  pending: 0,
  info_received: 0,
  in_transit: 1,
  exception: 1,
  out_for_delivery: 2,
  available_for_pickup: 2,
  delivered: 3,
  returned: 3,
  expired: 3,
};
const STAGE_ICONS = [
  "mdi:package-variant-closed",
  "mdi:airplane",
  "mdi:truck-fast",
  "mdi:check-bold",
];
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
const STATUS_ICONS = {
  pending: "mdi:clock-outline",
  info_received: "mdi:clipboard-text-outline",
  in_transit: "mdi:truck-fast-outline",
  out_for_delivery: "mdi:truck-delivery-outline",
  available_for_pickup: "mdi:storefront-outline",
  delivered: "mdi:check-circle-outline",
  exception: "mdi:alert-circle-outline",
  returned: "mdi:keyboard-return",
  expired: "mdi:timer-sand-complete",
};
const FINISHED = new Set(["delivered", "returned", "expired"]);

// The status colours as in the app: light and dark.
const STATUS_COLORS = {
  light: {
    pending: "#636366",
    info_received: "#4B45C6",
    in_transit: "#1A4BFF",
    out_for_delivery: "#B84A00",
    available_for_pickup: "#8A3FC7",
    delivered: "#1B7F3B",
    exception: "#C9252D",
    returned: "#636366",
    expired: "#636366",
  },
  dark: {
    pending: "#98989D",
    info_received: "#8C89FF",
    in_transit: "#668FFF",
    out_for_delivery: "#FF9F0A",
    available_for_pickup: "#C76EF2",
    delivered: "#30D158",
    exception: "#FF6961",
    returned: "#98989D",
    expired: "#98989D",
  },
};
const ON_STATUS = { light: "#FFFFFF", dark: "#111114" };

// Carriers' colours as in the app: [keys, colour, ink].
// The first key contained in the carrier's code or name wins.
const BRANDS = [
  [["la-poste", "laposte", "colissimo"], 0xffcd00, 0x003da5],
  [["poste", "posteitaliane"], 0xffd200, 0x0b3d91],
  [["sda"], 0x00529b, 0xffffff],
  [["brt", "bartolini"], 0xd8001d, 0xffffff],
  [["gls"], 0x061ab1, 0xffd100],
  [["deutsche-post", "deutschepost"], 0xffcc00, 0x1a1a1a],
  [["dhl"], 0xffcc00, 0xa50010],
  [["ups"], 0x351c15, 0xffb500],
  [["fedex"], 0x4d148c, 0xffffff],
  [["amazon", "amzl"], 0x232f3e, 0xff9900],
  [["cainiao", "aliexpress"], 0x0b54ff, 0xffffff],
  [["china-post", "chinapost", "china-ems"], 0x00662f, 0xffd200],
  [["royal-mail", "royalmail"], 0xb0121b, 0xfdda24],
  [["usps"], 0x333366, 0xffffff],
  [["postnl"], 0xff6200, 0x1b1f4b],
  [["dpd"], 0xdc0032, 0xffffff],
  [["inpost"], 0xffcb04, 0x1d1d1b],
  [["nexive"], 0xe2001a, 0xffffff],
  [["tnt"], 0xff6600, 0x1a1a1a],
  [["bpost"], 0xd60000, 0xffffff],
  [["4px"], 0x0a3d8f, 0xffffff],
  [["hermes", "evri"], 0x0070ba, 0xffffff],
  [["mondial-relay", "mondialrelay"], 0x96154a, 0xffffff],
  [["correos"], 0xffcc00, 0x002e6d],
  [["fercam"], 0x1f4e8c, 0xffffff],
  [["yun-express", "yunexpress"], 0xe60012, 0xffffff],
  [["austrian-post", "österreichische", "post.at"], 0xffdc00, 0x1a1a1a],
  [["seur"], 0x0033a0, 0xffd100],
  [["mrw"], 0xe30613, 0xffffff],
  [["ctt"], 0xdf0024, 0xffffff],
  [["chronopost"], 0x00205b, 0xffffff],
  [["colis-prive", "colisprive", "colispriv"], 0x1d2b5c, 0xff7f00],
  [["relais-colis", "relaiscolis"], 0x5c2d91, 0xffffff],
  [["parcelforce"], 0xe2001a, 0xffffff],
  [["yanwen"], 0x0057b8, 0xffffff],
  [["sunyou"], 0xf39800, 0x1a1a1a],
  [["cne"], 0x0066b3, 0xffffff],
  [["planzer"], 0xe2001a, 0xffffff],
  [["quickpac"], 0x00a3e0, 0x0b1f33],
  [["asendia"], 0x00205b, 0xff6b00],
  [["landmark"], 0x1e3a5f, 0xffffff],
  [["fermopoint"], 0x009fe3, 0x0b1f33],
  [["gofo"], 0xfc4c02, 0x1a1a1a],
];
const UNKNOWN_BRAND = [0x5b6475, 0xffffff];

const DETAIL_ICONS = {
  sender_reference: "mdi:pound",
  sender_city: "mdi:arrow-top-right",
  goods: "mdi:package-variant",
  service: "mdi:truck-outline",
  pieces: "mdi:layers-outline",
  weight_kg: "mdi:scale",
  volume_m3: "mdi:cube-outline",
  arrival_branch: "mdi:office-building-outline",
  import_charges: "mdi:cash",
  dpd_parcel_number: "mdi:pound",
};

const TEXTS = {
  en: {
    stage_0: "Prepared",
    stage_1: "On the way",
    stage_2: "Out for delivery",
    stage_3: "Delivered",
    progress: "Progress",
    eta_label: "Estimated delivery",
    eta_label_user: "Expected delivery",
    eta_carrier: "Estimate provided by the carrier.",
    eta_user: "Date set by you.",
    eta_history: "Estimate based on past deliveries on this route.",
    eta_late: "Running late compared with typical times on this route.",
    eta_rough: "Rough estimate: not enough history for this route yet.",
    today: "Today",
    tomorrow: "Tomorrow",
    day: "{n} day",
    days: "{n} days",
    days_range: "{a}-{b} days",
    pickup_by: "Pick up by {d}",
    shop: "Store",
    details: "Shipment details",
    d_sender_reference: "Sender reference",
    d_sender_city: "Sender",
    d_goods: "Contents",
    d_service: "Service",
    d_pieces: "Pieces",
    d_weight_kg: "Weight",
    d_volume_m3: "Volume",
    d_arrival_branch: "Arrival depot",
    d_import_charges: "Import duties and taxes",
    d_dpd_parcel_number: "DPD parcel number",
    open_on_site: "Open on {c} website",
    open_tracking: "Open the tracking page",
    history: "History",
    no_events: "No events yet.",
    show_all: "Show all ({n})",
    show_less: "Show less",
    more_details: "Details",
    less_details: "Hide details",
    f_show_details: "Always show the details",
    sent_by_you: "Sent by you",
    carrier_unknown: "Carrier not identified yet",
    copy_number: "Copy number",
    copied: "Copied",
    parcels: "Parcels",
    empty: "No parcels on the way",
    f_entity: "Parcel (empty: all, with a selector)",
    f_filter: "Parcels",
    f_show_delivered: "Show delivered parcels",
    f_events: "Events before Show all",
    all: "All",
    incoming: "Incoming",
    outgoing: "Outgoing",
    description: "One parcel as the BoxBlip app shows it, with a selector for the others.",
  },
  it: {
    stage_0: "Preparato",
    stage_1: "In viaggio",
    stage_2: "In consegna",
    stage_3: "Consegnato",
    progress: "Avanzamento",
    eta_label: "Consegna stimata",
    eta_label_user: "Consegna prevista",
    eta_carrier: "Stima fornita dal corriere.",
    eta_user: "Data inserita da te.",
    eta_history: "Stima basata sulle consegne passate su questa tratta.",
    eta_late: "In ritardo rispetto ai tempi tipici di questa tratta.",
    eta_rough: "Stima indicativa: dati storici ancora insufficienti per questa tratta.",
    today: "Oggi",
    tomorrow: "Domani",
    day: "{n} giorno",
    days: "{n} giorni",
    days_range: "{a}-{b} giorni",
    pickup_by: "Ritira entro {d}",
    shop: "Negozio",
    details: "Dettagli spedizione",
    d_sender_reference: "Riferimento mittente",
    d_sender_city: "Mittente",
    d_goods: "Contenuto",
    d_service: "Servizio",
    d_pieces: "Colli",
    d_weight_kg: "Peso",
    d_volume_m3: "Volume",
    d_arrival_branch: "Filiale di arrivo",
    d_import_charges: "Dazi e tasse d'importazione",
    d_dpd_parcel_number: "Numero DPD",
    open_on_site: "Apri sul sito {c}",
    open_tracking: "Apri la pagina di tracciamento",
    history: "Cronologia",
    no_events: "Nessun evento ancora.",
    show_all: "Mostra tutto ({n})",
    show_less: "Mostra meno",
    more_details: "Dettagli",
    less_details: "Nascondi dettagli",
    f_show_details: "Mostra sempre i dettagli",
    sent_by_you: "Spedito da te",
    carrier_unknown: "Corriere da identificare",
    copy_number: "Copia numero",
    copied: "Copiato",
    parcels: "Pacchi",
    empty: "Nessun pacco in arrivo",
    f_entity: "Pacco (vuoto: tutti, con il selettore)",
    f_filter: "Pacchi",
    f_show_delivered: "Mostra i pacchi consegnati",
    f_events: "Eventi prima di Mostra tutto",
    all: "Tutti",
    incoming: "In arrivo",
    outgoing: "In uscita",
    description: "Un pacco come lo mostra l'app BoxBlip, con un selettore per gli altri.",
  },
  de: {
    stage_0: "Vorbereitet",
    stage_1: "Unterwegs",
    stage_2: "In Zustellung",
    stage_3: "Zugestellt",
    progress: "Fortschritt",
    eta_label: "Voraussichtliche Zustellung",
    eta_label_user: "Erwartete Zustellung",
    eta_carrier: "Schätzung des Versanddienstes.",
    eta_user: "Von dir eingegebenes Datum.",
    eta_history: "Schätzung aus früheren Zustellungen auf dieser Strecke.",
    eta_late: "Verspätet gegenüber den üblichen Laufzeiten dieser Strecke.",
    eta_rough: "Grobe Schätzung: noch zu wenige Daten für diese Strecke.",
    today: "Heute",
    tomorrow: "Morgen",
    day: "{n} Tag",
    days: "{n} Tage",
    days_range: "{a}-{b} Tage",
    pickup_by: "Abholen bis {d}",
    shop: "Shop",
    details: "Sendungsdetails",
    d_sender_reference: "Absenderreferenz",
    d_sender_city: "Absender",
    d_goods: "Inhalt",
    d_service: "Service",
    d_pieces: "Packstücke",
    d_weight_kg: "Gewicht",
    d_volume_m3: "Volumen",
    d_arrival_branch: "Zustelldepot",
    d_import_charges: "Einfuhrzölle und -steuern",
    d_dpd_parcel_number: "DPD-Paketnummer",
    open_on_site: "Auf der Website von {c} öffnen",
    open_tracking: "Sendungsverfolgung öffnen",
    history: "Verlauf",
    no_events: "Noch keine Ereignisse.",
    show_all: "Alle anzeigen ({n})",
    show_less: "Weniger anzeigen",
    more_details: "Details",
    less_details: "Details ausblenden",
    f_show_details: "Details immer anzeigen",
    sent_by_you: "Von dir verschickt",
    carrier_unknown: "Versanddienst noch unbekannt",
    copy_number: "Nummer kopieren",
    copied: "Kopiert",
    parcels: "Pakete",
    empty: "Keine Pakete unterwegs",
    f_entity: "Paket (leer: alle, mit Auswahl)",
    f_filter: "Pakete",
    f_show_delivered: "Zugestellte Pakete anzeigen",
    f_events: "Ereignisse vor Alle anzeigen",
    all: "Alle",
    incoming: "Eingehend",
    outgoing: "Ausgehend",
    description: "Ein Paket wie in der BoxBlip-App, mit einer Auswahl für die anderen.",
  },
  fr: {
    stage_0: "Préparé",
    stage_1: "En route",
    stage_2: "En livraison",
    stage_3: "Livré",
    progress: "Progression",
    eta_label: "Livraison estimée",
    eta_label_user: "Livraison prévue",
    eta_carrier: "Estimation fournie par le transporteur.",
    eta_user: "Date saisie par vous.",
    eta_history: "Estimation fondée sur les livraisons passées sur ce trajet.",
    eta_late: "En retard par rapport aux délais habituels de ce trajet.",
    eta_rough: "Estimation indicative : pas encore assez d'historique pour ce trajet.",
    today: "Aujourd'hui",
    tomorrow: "Demain",
    day: "{n} jour",
    days: "{n} jours",
    days_range: "{a}-{b} jours",
    pickup_by: "À retirer avant le {d}",
    shop: "Boutique",
    details: "Détails de l'envoi",
    d_sender_reference: "Référence expéditeur",
    d_sender_city: "Expéditeur",
    d_goods: "Contenu",
    d_service: "Service",
    d_pieces: "Colis",
    d_weight_kg: "Poids",
    d_volume_m3: "Volume",
    d_arrival_branch: "Dépôt d'arrivée",
    d_import_charges: "Droits et taxes d'importation",
    d_dpd_parcel_number: "Numéro DPD",
    open_on_site: "Ouvrir sur le site {c}",
    open_tracking: "Ouvrir la page de suivi",
    history: "Historique",
    no_events: "Aucun événement pour l'instant.",
    show_all: "Tout afficher ({n})",
    show_less: "Afficher moins",
    more_details: "Détails",
    less_details: "Masquer les détails",
    f_show_details: "Toujours afficher les détails",
    sent_by_you: "Envoyé par vous",
    carrier_unknown: "Transporteur à identifier",
    copy_number: "Copier le numéro",
    copied: "Copié",
    parcels: "Colis",
    empty: "Aucun colis en route",
    f_entity: "Colis (vide : tous, avec un sélecteur)",
    f_filter: "Colis",
    f_show_delivered: "Afficher les colis livrés",
    f_events: "Événements avant Tout afficher",
    all: "Tous",
    incoming: "Entrants",
    outgoing: "Sortants",
    description: "Un colis comme dans l'app BoxBlip, avec un sélecteur pour les autres.",
  },
  es: {
    stage_0: "Preparado",
    stage_1: "En camino",
    stage_2: "En reparto",
    stage_3: "Entregado",
    progress: "Progreso",
    eta_label: "Entrega estimada",
    eta_label_user: "Entrega prevista",
    eta_carrier: "Estimación facilitada por el transportista.",
    eta_user: "Fecha introducida por ti.",
    eta_history: "Estimación basada en entregas anteriores en esta ruta.",
    eta_late: "Con retraso respecto a los plazos habituales de esta ruta.",
    eta_rough: "Estimación orientativa: aún no hay suficientes datos para esta ruta.",
    today: "Hoy",
    tomorrow: "Mañana",
    day: "{n} día",
    days: "{n} días",
    days_range: "{a}-{b} días",
    pickup_by: "Recoger antes del {d}",
    shop: "Tienda",
    details: "Detalles del envío",
    d_sender_reference: "Referencia del remitente",
    d_sender_city: "Remitente",
    d_goods: "Contenido",
    d_service: "Servicio",
    d_pieces: "Bultos",
    d_weight_kg: "Peso",
    d_volume_m3: "Volumen",
    d_arrival_branch: "Delegación de llegada",
    d_import_charges: "Aranceles e impuestos de importación",
    d_dpd_parcel_number: "Número DPD",
    open_on_site: "Abrir en la web de {c}",
    open_tracking: "Abrir la página de seguimiento",
    history: "Historial",
    no_events: "Aún no hay eventos.",
    show_all: "Mostrar todo ({n})",
    show_less: "Mostrar menos",
    more_details: "Detalles",
    less_details: "Ocultar detalles",
    f_show_details: "Mostrar siempre los detalles",
    sent_by_you: "Enviado por ti",
    carrier_unknown: "Transportista por identificar",
    copy_number: "Copiar número",
    copied: "Copiado",
    parcels: "Paquetes",
    empty: "Ningún paquete en camino",
    f_entity: "Paquete (vacío: todos, con un selector)",
    f_filter: "Paquetes",
    f_show_delivered: "Mostrar los paquetes entregados",
    f_events: "Eventos antes de Mostrar todo",
    all: "Todos",
    incoming: "Entrantes",
    outgoing: "Salientes",
    description: "Un paquete como en la app BoxBlip, con un selector para los demás.",
  },
};

const languageOf = (hass) =>
  ((hass && hass.locale && hass.locale.language) || "en").split("-")[0].toLowerCase();
const texts = (hass) => TEXTS[languageOf(hass)] || TEXTS.en;
const fill = (text, values) =>
  text.replace(/\{(\w)\}/g, (_, key) => (values[key] === undefined ? "" : String(values[key])));

// ---- Colours -----------------------------------------------------------------------------

const hex = (value) => `#${value.toString(16).padStart(6, "0")}`;

function luminance(value) {
  const lin = (c) => {
    const v = (c & 0xff) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(value >> 16) + 0.7152 * lin(value >> 8) + 0.0722 * lin(value);
}

function mix(a, b, t) {
  const channel = (shift) => {
    const x = (a >> shift) & 0xff;
    const y = (b >> shift) & 0xff;
    return Math.round(x + (y - x) * t) << shift;
  };
  return channel(16) | channel(8) | channel(0);
}

/** The carrier's colours: {primary, on, hero (gradient)}, as the app's CarrierBrand.lookup. */
function brandOf(code, name) {
  const hay = [code, name]
    .filter((v) => typeof v === "string" && v)
    .map((v) => v.toLowerCase().replace(/ /g, ""));
  const found = hay.length
    ? BRANDS.find(([keys]) => keys.some((k) => hay.some((h) => h.includes(k))))
    : undefined;
  const [primary, on] = found ? [found[1], found[2]] : UNKNOWN_BRAND;
  // The hero only moves away from the ink, so the text never loses contrast (CarrierBrand.heroHex).
  const lightInk = luminance(on) > luminance(primary);
  const far = mix(primary, lightInk ? 0x000000 : 0xffffff, 0.12);
  const stops = lightInk ? [primary, far] : [far, primary];
  return {
    primary: hex(primary),
    on: hex(on),
    hero: `linear-gradient(135deg, ${hex(stops[0])}, ${hex(stops[1])})`,
  };
}

// ---- Dates -------------------------------------------------------------------------------

function dateOf(value) {
  if (!value) return null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00`) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function daysFromToday(date) {
  const start = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((start(date) - start(new Date())) / 86400000);
}

const longDay = (date, language) =>
  new Intl.DateTimeFormat(language, { weekday: "long", day: "numeric", month: "long" }).format(date);
const timeOf = (date, language) =>
  new Intl.DateTimeFormat(language, { hour: "2-digit", minute: "2-digit" }).format(date);
const eventTime = (date, language) =>
  new Intl.DateTimeFormat(language, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);

/** "Today", "Tomorrow", "3 days", "2-4 days" (the app's etaRemaining). */
function remaining(start, end, t) {
  const min = Math.max(0, daysFromToday(start));
  const max = Math.max(0, daysFromToday(end));
  if (max === 0) return t.today;
  if (min === max) return max === 1 ? t.tomorrow : fill(t.days, { n: max });
  return fill(t.days_range, { a: min, b: max });
}

// ---- Markup helpers (text only: names come from carriers and shops) -----------------------

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function icon(name, cls) {
  const node = el("ha-icon", cls);
  node.setAttribute("icon", name);
  return node;
}

function titleCased(value) {
  return value
    .split(" ")
    .map((w) =>
      w.length === 2 && /^[A-Z]+$/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
    )
    .join(" ");
}

function detailValue(key, value) {
  if (key === "weight_kg") return `${value} kg`;
  if (key === "volume_m3") return `${value} m³`;
  if (["sender_city", "arrival_branch"].includes(key)) return titleCased(value);
  if (key === "goods" && value === value.toUpperCase()) return titleCased(value);
  return value;
}

const STYLE = `
  :host { display: block; --bb-radius: 20px; }
  ha-card { padding: 12px 12px 16px; overflow: hidden; }
  .chips { display: flex; gap: 8px; overflow-x: auto; padding: 4px 4px 12px; margin: 0 -12px;
    padding-inline: 12px; scroll-padding-inline: 12px; scroll-snap-type: x proximity; scrollbar-width: none;
    -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 28px), transparent 100%);
    mask-image: linear-gradient(90deg, #000 calc(100% - 28px), transparent 100%); }
  .chips.left { -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 28px, #000 calc(100% - 28px), transparent 100%);
    mask-image: linear-gradient(90deg, transparent 0, #000 28px, #000 calc(100% - 28px), transparent 100%); }
  .chips.end { -webkit-mask-image: none; mask-image: none; }
  .chips.left.end { -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 28px);
    mask-image: linear-gradient(90deg, transparent 0, #000 28px); }
  .chips::-webkit-scrollbar { display: none; }
  .chip { flex: none; scroll-snap-align: start; display: inline-flex; align-items: center; gap: 8px;
    height: 36px; padding: 0 14px 0 10px; border-radius: 999px; border: 0; cursor: pointer;
    font: inherit; font-size: 0.875rem; font-weight: 500; white-space: nowrap; max-width: 220px;
    color: var(--primary-text-color);
    background: color-mix(in srgb, var(--bb-brand) 13%, var(--card-background-color, transparent));
    transition: background-color 160ms ease, color 160ms ease, transform 160ms ease; }
  .chip span { overflow: hidden; text-overflow: ellipsis; }
  .chip i { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--bb-brand);
    box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--primary-text-color) 16%, transparent); }
  .chip:hover { background: color-mix(in srgb, var(--bb-brand) 22%, var(--card-background-color, transparent)); }
  .chip[aria-selected="true"] { background: var(--bb-hero); color: var(--bb-ink); font-weight: 600;
    box-shadow: 0 3px 10px -4px var(--bb-brand); }
  .chip[aria-selected="true"] i { background: var(--bb-ink); box-shadow: none; }
  .chip:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  .name { font-size: 1.25rem; font-weight: 600; line-height: 1.25; padding: 4px 4px 12px;
    color: var(--primary-text-color); overflow-wrap: anywhere; }
  .page { display: flex; flex-direction: column; gap: 14px; }
  .hero { position: relative; overflow: hidden; border-radius: var(--bb-radius); padding: 18px 18px 16px;
    background: var(--bb-hero); color: var(--bb-ink); isolation: isolate;
    box-shadow: 0 10px 24px -14px var(--bb-brand); }
  .mark { position: absolute; right: -26px; bottom: -42px; z-index: -1; color: var(--bb-ink);
    opacity: 0.1; --mdc-icon-size: 150px; pointer-events: none; }
  .top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 10px 8px; }
  .carrier { font-size: 1.25rem; font-weight: 800; line-height: 1.2; }
  .pill { display: inline-flex; align-items: center; gap: 6px; background: #fff; color: var(--bb-pill);
    border-radius: 999px; padding: 6px 12px 6px 9px; font-size: 0.875rem; font-weight: 600;
    line-height: 1.2; --mdc-icon-size: 18px; }
  .number { display: flex; align-items: center; gap: 8px; margin: 12px -6px 0; padding: 6px;
    min-height: 36px; border: 0; background: none; color: inherit; cursor: pointer; border-radius: 8px;
    font: inherit; text-align: start; max-width: calc(100% + 12px); }
  .number:hover { background: color-mix(in srgb, var(--bb-ink) 10%, transparent); }
  .number:focus-visible { outline: 2px solid var(--bb-ink); }
  .number b { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 1.3rem;
    font-weight: 700; letter-spacing: 0.01em; overflow-wrap: anywhere; }
  .number ha-icon { --mdc-icon-size: 18px; opacity: 0.85; flex: none; }
  .number .copied { font-size: 0.8125rem; font-weight: 600; opacity: 0.9; }
  .flag { display: flex; align-items: center; gap: 6px; font-size: 0.875rem; font-weight: 600;
    margin-top: 6px; --mdc-icon-size: 18px; }
  .steps { position: relative; display: grid; grid-template-columns: repeat(4, 1fr); margin-top: 18px; }
  .steps .line { position: absolute; top: 14px; height: 3px; border-radius: 2px;
    background: color-mix(in srgb, var(--bb-ink) 22%, transparent); }
  .steps .line.on { background: var(--bb-ink); }
  .step { display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 0; }
  .dot { width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center;
    background: color-mix(in srgb, var(--bb-ink) 22%, transparent);
    color: color-mix(in srgb, var(--bb-ink) 70%, transparent); --mdc-icon-size: 17px; }
  .step.on .dot { background: var(--bb-ink); color: var(--bb-brand); }
  .step span { font-size: 0.75rem; line-height: 1.2; text-align: center; padding: 0 2px;
    hyphens: auto; -webkit-hyphens: auto; }
  .hero { container-type: inline-size; }
  @container (max-width: 300px) { .step span { font-size: 0.6875rem; } .carrier { font-size: 1.125rem; } }
  .step.on span { font-weight: 500; }
  .step.now span { font-weight: 700; }
  .box { border-radius: 16px; padding: 14px 16px;
    background: color-mix(in srgb, var(--primary-text-color) 4.5%, transparent); }
  .label { font-size: 0.875rem; color: var(--secondary-text-color); }
  .big { font-size: 2rem; font-weight: 700; line-height: 1.15; margin-top: 2px; color: var(--bb-status); }
  .window { display: flex; align-items: center; gap: 8px; font-size: 1.0625rem; font-weight: 600;
    margin-top: 6px; --mdc-icon-size: 20px; }
  .days { font-size: 0.9375rem; margin-top: 4px; }
  .days::first-letter, .window span::first-letter { text-transform: uppercase; }
  .note { font-size: 0.75rem; color: var(--secondary-text-color); margin-top: 6px; }
  .pickup { display: flex; align-items: center; gap: 10px; font-weight: 600; color: var(--bb-pickup);
    --mdc-icon-size: 22px; }
  h3 { margin: 0 0 6px; font-size: 1.0625rem; font-weight: 600; line-height: 1.3; }
  .kv { display: grid; grid-template-columns: 20px auto minmax(0, 1fr); align-items: start; gap: 8px;
    padding: 9px 0; font-size: 0.875rem; --mdc-icon-size: 20px; }
  .kv + .kv { border-top: 1px solid color-mix(in srgb, var(--primary-text-color) 10%, transparent); }
  .kv ha-icon { color: var(--secondary-text-color); }
  .kv .k { color: var(--secondary-text-color); }
  .kv .v { text-align: end; overflow-wrap: anywhere; }
  .site { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 50px;
    padding: 10px 16px; box-sizing: border-box; text-align: center; line-height: 1.25; border-radius: 14px; background: var(--bb-brand); color: var(--bb-ink);
    font-weight: 600; font-size: 1rem; text-decoration: none; --mdc-icon-size: 20px;
    box-shadow: 0 6px 16px -10px var(--bb-brand); transition: filter 160ms ease; }
  .site:hover { filter: brightness(1.06); }
  .site:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  .ev { display: grid; grid-template-columns: 24px minmax(0, 1fr); column-gap: 12px; }
  .rail { display: flex; flex-direction: column; align-items: center; }
  .rail .b { width: 24px; height: 24px; display: grid; place-items: center; flex: none; }
  .rail .now { border-radius: 50%; background: var(--bb-now); color: var(--bb-on-status);
    --mdc-icon-size: 15px; }
  .rail .change { border-radius: 50%; color: var(--bb-ev);
    background: color-mix(in srgb, var(--bb-ev) 18%, transparent); --mdc-icon-size: 14px; }
  .rail .small::after { content: ""; width: 9px; height: 9px; border-radius: 50%;
    background: color-mix(in srgb, var(--secondary-text-color) 35%, transparent); }
  .rail .stem { flex: 1; width: 2px; background: color-mix(in srgb, var(--secondary-text-color) 22%, transparent); }
  .ev .t { padding: 2px 0 16px; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .ev.last .t { padding-bottom: 2px; }
  .dark .hero, .dark .site, .chips.dark .chip[aria-selected="true"] {
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08); }
  .ev .m { font-size: 0.9375rem; line-height: 1.35; overflow-wrap: anywhere; }
  .ev.first .m { font-weight: 700; }
  .ev .p { font-size: 0.875rem; color: var(--secondary-text-color); }
  .ev .w { font-size: 0.75rem; color: var(--secondary-text-color); }
  .more { border: 0; background: none; color: var(--primary-color); font: inherit; font-size: 0.875rem;
    font-weight: 500; cursor: pointer; padding: 6px 0 0 36px; }
  .empty { padding: 16px 4px; color: var(--secondary-text-color); }
  .toggle { display: flex; align-items: center; justify-content: center; gap: 4px; min-height: 44px;
    border: 0; border-radius: 14px; cursor: pointer; font: inherit; font-size: 0.9375rem; font-weight: 600;
    color: var(--primary-text-color); --mdc-icon-size: 20px;
    background: color-mix(in srgb, var(--primary-text-color) 4.5%, transparent);
    transition: background-color 160ms ease; }
  .toggle:hover { background: color-mix(in srgb, var(--primary-text-color) 8%, transparent); }
  .toggle:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
`;

class BoxBlipParcelCard extends HTMLElement {
  static getStubConfig() {
    return {};
  }

  static getConfigForm() {
    const t = texts({ locale: { language: document.documentElement.lang } });
    return {
      schema: [
        {
          name: "entity",
          selector: { entity: { filter: { integration: "boxblip", domain: "sensor", device_class: "enum" } } },
        },
        {
          name: "filter",
          selector: {
            select: {
              mode: "dropdown",
              options: ["all", "incoming", "outgoing"].map((value) => ({ value, label: t[value] })),
            },
          },
        },
        { name: "show_delivered", selector: { boolean: {} } },
        { name: "show_details", selector: { boolean: {} } },
        { name: "events", selector: { number: { min: 1, max: 30, mode: "box" } } },
      ],
      computeLabel: (schema, hass) => texts(hass)[`f_${schema.name}`] || schema.name,
    };
  }

  setConfig(config) {
    const filter = config.filter || "all";
    if (!["all", "incoming", "outgoing"].includes(filter)) {
      throw new Error("filter must be all, incoming or outgoing");
    }
    if (config.events !== undefined && !(Number(config.events) >= 1)) {
      throw new Error("events must be 1 or more");
    }
    if (config.entity !== undefined && config.entity !== "" && typeof config.entity !== "string") {
      throw new Error("entity must be a sensor of a BoxBlip parcel");
    }
    this._config = { show_delivered: false, show_details: false, events: 5, ...config, filter };
    this._signature = null;
    if (this._hass) this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  getCardSize() {
    return 9;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, min_rows: 6 };
  }

  _isParcel(entityId, state) {
    if (!entityId.startsWith("sensor.") || !state) return false;
    const entry = (this._hass.entities || {})[entityId];
    return entry
      ? entry.platform === "boxblip" && entry.translation_key === "parcel"
      : entityId.startsWith("sensor.boxblip_") &&
          state.attributes.display_name !== undefined &&
          state.attributes.tracking_number !== undefined;
  }

  _parcels() {
    const hass = this._hass;
    const config = this._config;
    if (config.entity) {
      const state = hass.states[config.entity];
      return state && state.state in STAGE_OF ? [{ entityId: config.entity, status: state.state, a: state.attributes, state }] : [];
    }
    const parcels = [];
    for (const [entityId, state] of Object.entries(hass.states)) {
      if (!this._isParcel(entityId, state) || !(state.state in STAGE_OF)) continue;
      const a = state.attributes;
      if (config.filter === "incoming" && a.outgoing) continue;
      if (config.filter === "outgoing" && !a.outgoing) continue;
      if (!config.show_delivered && FINISHED.has(state.state)) continue;
      parcels.push({ entityId, status: state.state, a, state });
    }
    const rank = (p) => ORDER.indexOf(p.status);
    const time = (p) => {
      const date = dateOf(p.a.pickup_until) || dateOf(p.a.eta_end);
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
    const parcels = this._parcels();
    const dark = Boolean(hass.themes && hass.themes.darkMode);
    const signature = JSON.stringify([
      languageOf(hass),
      dark,
      new Date().toDateString(),
      this._config,
      this._selected,
      this._expanded,
      this._open,
      parcels.map((p) => [p.entityId, p.state.last_updated, p.status]),
    ]);
    if (signature === this._signature) return;
    this._signature = signature;

    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    const root = this.shadowRoot;
    const oldChips = root.querySelector(".chips");
    const scroll = oldChips ? oldChips.scrollLeft : 0;
    root.replaceChildren(el("style", null, STYLE));
    // Inside the BoxBlip card (a row's details) it is a plain block, not a card of its own.
    const embedded = Boolean(this._config.embedded);
    const card = embedded ? el("div", "embedded") : el("ha-card");
    // The words break where the language allows (the steps' labels in German, for one).
    card.lang = languageOf(hass);
    root.append(card);
    const t = texts(hass);

    if (!parcels.length) {
      card.append(el("div", "empty", t.empty));
      return;
    }
    let current = parcels.find((p) => p.entityId === this._selected);
    if (!current) {
      current = parcels[0];
      this._selected = current.entityId;
      this._expanded = false;
      this._open = false;
    }

    if (embedded) {
      // Only the parcel's details: the BoxBlip card's row already shows the rest.
    } else if (parcels.length > 1) {
      const chips = el("div", dark ? "chips dark" : "chips");
      chips.setAttribute("role", "tablist");
      chips.setAttribute("aria-label", t.parcels);
      for (const parcel of parcels) chips.append(this._chip(parcel, parcel === current));
      card.append(chips);
      chips.scrollLeft = scroll;
      // Fade only the side that has more chips behind it.
      const edges = () => {
        chips.classList.toggle("left", chips.scrollLeft > 2);
        chips.classList.toggle("end", chips.scrollLeft + chips.clientWidth >= chips.scrollWidth - 2);
      };
      chips.addEventListener("scroll", edges, { passive: true });
      requestAnimationFrame(edges);
      // The chosen chip in view (only along the row: the page itself never scrolls).
      requestAnimationFrame(() => {
        const chosen = chips.querySelector('[aria-selected="true"]');
        if (!chosen) return;
        const row = chips.getBoundingClientRect();
        const box = chosen.getBoundingClientRect();
        if (box.left < row.left + 12) {
          chips.scrollLeft += box.left - row.left - 36;
        } else if (box.right > row.right - 28) {
          chips.scrollLeft += box.right - row.right + 40;
        }
      });
    } else {
      card.append(el("div", "name", current.a.display_name || current.a.tracking_number));
    }
    card.append(this._page(current, t, dark));
  }

  _chip(parcel, selected) {
    const brand = brandOf(parcel.a.carrier_code, parcel.a.carrier);
    const chip = el("button", "chip");
    chip.type = "button";
    chip.setAttribute("role", "tab");
    chip.setAttribute("aria-selected", String(selected));
    chip.style.setProperty("--bb-brand", brand.primary);
    chip.style.setProperty("--bb-ink", brand.on);
    chip.style.setProperty("--bb-hero", brand.hero);
    chip.append(el("i"), el("span", null, parcel.a.display_name || parcel.a.tracking_number));
    chip.addEventListener("click", () => {
      if (this._selected === parcel.entityId) return;
      this._selected = parcel.entityId;
      this._expanded = false;
      this._open = false;
      this._render();
    });
    return chip;
  }

  _page(parcel, t, dark) {
    const { a, status } = parcel;
    const language = (this._hass.locale && this._hass.locale.language) || "en";
    const colors = STATUS_COLORS[dark ? "dark" : "light"];
    const brand = brandOf(a.carrier_code, a.carrier);
    // Dark theme: a faint edge keeps dark carriers' colours apart from the card.
    const page = el("div", dark ? "page dark" : "page");
    page.style.setProperty("--bb-brand", brand.primary);
    page.style.setProperty("--bb-ink", brand.on);
    page.style.setProperty("--bb-hero", brand.hero);
    page.style.setProperty("--bb-status", colors[status]);
    // The pill is white in both themes, so its ink is always the light one (as in the app).
    page.style.setProperty("--bb-pill", STATUS_COLORS.light[status]);
    page.style.setProperty("--bb-now", colors[status]);
    page.style.setProperty("--bb-on-status", ON_STATUS[dark ? "dark" : "light"]);
    page.style.setProperty("--bb-pickup", colors.available_for_pickup);

    const embedded = Boolean(this._config.embedded);
    if (!embedded) {
      page.append(this._hero(parcel, t, brand));
      const eta = this._eta(parcel, t, language);
      if (eta) page.append(eta);
      const pickup = dateOf(a.pickup_until);
      if (status === "available_for_pickup" && pickup && !a.outgoing) {
        const box = el("div", "box pickup");
        box.append(icon("mdi:storefront-outline"), el("span", null, fill(t.pickup_by, { d: longDay(pickup, language) })));
        page.append(box);
      }
    }
    // The details, the carrier's page and the history wait behind Details, unless asked to stay open.
    const always = embedded || Boolean(this._config.show_details);
    if (!always) {
      const toggle = el("button", "toggle");
      toggle.type = "button";
      toggle.setAttribute("aria-expanded", String(Boolean(this._open)));
      toggle.append(
        el("span", null, this._open ? t.less_details : t.more_details),
        icon(this._open ? "mdi:chevron-up" : "mdi:chevron-down")
      );
      toggle.addEventListener("click", () => {
        this._open = !this._open;
        this._render();
      });
      page.append(toggle);
    }
    if (!always && !this._open) return page;
    const info = this._details(a, t);
    if (info) page.append(info);
    // Only a web address becomes a link (never javascript: or another scheme).
    if (typeof a.tracking_url === "string" && /^https?:\/\//i.test(a.tracking_url)) {
      const site = el("a", "site");
      site.href = a.tracking_url;
      site.target = "_blank";
      site.rel = "noopener noreferrer";
      site.append(
        icon("mdi:compass-outline"),
        el("span", null, a.carrier ? fill(t.open_on_site, { c: a.carrier }) : t.open_tracking)
      );
      page.append(site);
    }
    page.append(this._timeline(parcel, t, language, colors));
    return page;
  }

  _hero(parcel, t, brand) {
    const { a, status } = parcel;
    const hero = el("div", "hero");
    hero.append(icon("mdi:package-variant-closed", "mark"));
    const top = el("div", "top");
    // A gift comes without carrier or link: its name ("Gift parcel") instead.
    const title = a.carrier || (a.tracking_url ? t.carrier_unknown : a.display_name);
    top.append(el("div", "carrier", title));
    const pill = el("div", "pill");
    const words = a.status_text || (this._hass.formatEntityState ? this._hass.formatEntityState(parcel.state) : status);
    pill.append(icon(STATUS_ICONS[status]), el("span", null, words));
    top.append(pill);
    hero.append(top);

    if (a.tracking_number) {
      const number = el("button", "number");
      number.type = "button";
      number.title = t.copy_number;
      number.setAttribute("aria-label", `${t.copy_number}: ${a.tracking_number}`);
      number.append(el("b", null, a.tracking_number), icon("mdi:content-copy"));
      number.addEventListener("click", () => this._copy(a.tracking_number, number, t));
      hero.append(number);
    }
    if (a.outgoing) {
      const flag = el("div", "flag");
      flag.append(icon("mdi:arrow-top-right"), el("span", null, t.sent_by_you));
      hero.append(flag);
    }
    if (status !== "returned" && status !== "expired") hero.append(this._steps(status, t));
    return hero;
  }

  _steps(status, t) {
    const stage = STAGE_OF[status];
    const steps = el("div", "steps");
    steps.setAttribute("role", "img");
    steps.setAttribute("aria-label", `${t.progress}: ${t[`stage_${stage}`]}`);
    // Connector i joins circle i and i + 1, between their edges (circles 30px, 4 columns).
    for (let i = 0; i < 3; i += 1) {
      const line = el("i", i < stage ? "line on" : "line");
      line.style.left = `calc(${(i + 0.5) * 25}% + 19px)`;
      line.style.width = "calc(25% - 38px)";
      steps.append(line);
    }
    for (let i = 0; i < 4; i += 1) {
      const step = el("div", `step${i <= stage ? " on" : ""}${i === stage ? " now" : ""}`);
      const dot = el("div", "dot");
      dot.append(icon(STAGE_ICONS[i]));
      step.append(dot, el("span", null, t[`stage_${i}`]));
      steps.append(step);
    }
    return steps;
  }

  _eta(parcel, t, language) {
    const { a, status } = parcel;
    const start = dateOf(a.eta_start);
    const end = dateOf(a.eta_end) || start;
    if (!start || FINISHED.has(status) || status === "available_for_pickup") return null;
    const box = el("div", "box");
    const source = a.eta_source || (a.eta_has_time ? "carrier" : null);
    box.append(el("div", "label", source === "user" ? t.eta_label_user : t.eta_label));
    box.append(el("div", "big", remaining(start, end, t)));
    if (a.eta_has_time) {
      const window = el("div", "window");
      const span =
        start.getTime() === end.getTime()
          ? timeOf(start, language)
          : `${timeOf(start, language)} – ${timeOf(end, language)}`;
      window.append(icon("mdi:clock-outline"), el("span", null, `${longDay(start, language)}, ${span}`));
      box.append(window);
    } else {
      const a1 = longDay(start, language);
      const b1 = longDay(end, language);
      box.append(el("div", "days", a1 === b1 ? a1 : `${a1} – ${b1}`));
    }
    const notes = {
      carrier: t.eta_carrier,
      user: t.eta_user,
      personal: t.eta_history,
      zone: t.eta_history,
      history: t.eta_history,
      late: t.eta_late,
    };
    box.append(el("div", "note", notes[source] || t.eta_rough));
    return box;
  }

  _details(a, t) {
    const details = Array.isArray(a.details) ? a.details.filter((d) => d && d.key && d.value) : [];
    if (!a.shop && !details.length) return null;
    const box = el("div", "box");
    if (details.length) box.append(el("h3", null, t.details));
    const row = (iconName, label, value) => {
      const kv = el("div", "kv");
      kv.append(icon(iconName), el("span", "k", label), el("span", "v", value));
      box.append(kv);
    };
    if (a.shop) row("mdi:storefront-outline", t.shop, a.shop);
    for (const d of details) {
      row(DETAIL_ICONS[d.key] || "mdi:information-outline", t[`d_${d.key}`] || d.key, detailValue(d.key, String(d.value)));
    }
    return box;
  }

  _timeline(parcel, t, language, colors) {
    const box = el("div", "box events");
    box.append(el("h3", null, t.history));
    const events = (Array.isArray(parcel.a.events) ? parcel.a.events : []).filter((e) => e && dateOf(e.time));
    if (!events.length) {
      box.append(el("div", "label", t.no_events));
      return box;
    }
    const limit = Number(this._config.events) || 5;
    const shown = this._expanded ? events : events.slice(0, limit);
    shown.forEach((event, index) => {
      const older = events[index + 1];
      const changed = !older || (event.status && older.status !== event.status);
      const row = el("div", `ev${index === 0 ? " first" : ""}${index === shown.length - 1 ? " last" : ""}`);
      const rail = el("div", "rail");
      const status = event.status in STATUS_ICONS ? event.status : parcel.status;
      if (index === 0) {
        const b = el("div", "b now");
        b.append(icon(STATUS_ICONS[parcel.status]));
        rail.append(b);
      } else if (changed && event.status) {
        const b = el("div", "b change");
        b.style.setProperty("--bb-ev", colors[status]);
        b.append(icon(STATUS_ICONS[status]));
        rail.append(b);
      } else {
        rail.append(el("div", "b small"));
      }
      if (index < shown.length - 1) rail.append(el("div", "stem"));
      const text = el("div", "t");
      text.append(el("div", "m", event.text || parcel.a.status_text || ""));
      if (event.location) text.append(el("div", "p", event.location));
      text.append(el("div", "w", eventTime(dateOf(event.time), language)));
      row.append(rail, text);
      box.append(row);
    });
    if (events.length > limit) {
      const more = el("button", "more", this._expanded ? t.show_less : fill(t.show_all, { n: events.length }));
      more.type = "button";
      more.addEventListener("click", () => {
        this._expanded = !this._expanded;
        this._render();
      });
      box.append(more);
    }
    return box;
  }

  _copy(value, button, t) {
    const done = () => {
      const old = button.querySelector(".copied");
      if (old) old.remove();
      const note = el("span", "copied", t.copied);
      button.append(note);
      setTimeout(() => note.remove(), 1500);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(value).then(done, () => {});
      return;
    }
    // Home Assistant over plain http: the old way.
    const area = el("textarea");
    area.value = value;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    try {
      if (document.execCommand("copy")) done();
    } finally {
      area.remove();
    }
  }
}

if (!customElements.get("boxblip-parcel-card")) {
  customElements.define("boxblip-parcel-card", BoxBlipParcelCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "boxblip-parcel-card",
    name: "BoxBlip parcel",
    description: TEXTS.en.description,
    preview: true,
    documentationURL: "https://github.com/danymexi/boxblip-home-assistant#the-parcel-card",
  });
}
