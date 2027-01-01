/*
 * Tazzdel-Biwaire Flux Auto Card @@VERSION@@ — carte Lovelace (custom:tazzdel-biwaire-flux-auto-card)
 * La maison animée de tazzdel : flux d’énergie en direct (solaire, batteries, réseau, voiture, ballon) dans une scène de jour et de nuit.
 * Détection automatique Zendure ou Izypower / Isypower.
 * Création : tazzdel · Intégration en carte : Biwaire · Licence CC BY-NC-SA 4.0
 */
const TAG = 'tazzdel-biwaire-flux-auto-card', VERSION = '@@VERSION@@';
const PAGE_B64 = '@@PAGE@@';
let PAGE = null;
const page = () => PAGE || (PAGE = new TextDecoder('utf-8').decode(Uint8Array.from(atob(PAGE_B64), c => c.charCodeAt(0))));
const ENT = ['solar', 'grid', 'ev', 'ev_soc', 'ev_range', 'water_heater', 'water_heater_temp', 'water_heater_temp_bottom', 'weather', 'outdoor_temp', 'solar_forecast_today', 'solar_forecast_remaining', 'solar_forecast'];
const MAP = { solar: 'pv', grid: 'grid', ev: 'ev', ev_soc: 'evSoc', ev_range: 'evRange', water_heater: 'ecs', water_heater_temp: 'ecsT', water_heater_temp_bottom: 'ecsB', weather: 'weather', outdoor_temp: 'tOut', solar_forecast_today: 'fcstT', solar_forecast_remaining: 'fcstR', solar_forecast: 'fcst' };
const SOFT = ['weather', 'water_heater_temp_bottom', 'outdoor_temp', 'solar_forecast_today', 'solar_forecast_remaining', 'solar_forecast'];

/* [clé éditeur, clé page, type, défaut] */
const REG = [
  ['price_buy', 'prixA', 'n', 0.25], ['price_buy_offpeak', 'prixHC', 'n', 0], ['price_sell', 'prixV', 'n', 0.13],
  ['offpeak', 'hc', 'b', true], ['offpeak_periods', 'hcR', 't', ''], ['offpeak_entity', 'hcEnt', 't', ''],
  ['soc_min', 'socMin', 'n', 15], ['ev_target', 'evCible', 'n', 80],
  ['water_heater_cold', 'ecsFroid', 'n', 40], ['surplus_min', 'momMin', 'n', 80],
  ['max_solar', 'pvMax', 'n', 4000], ['max_grid', 'gridMax', 'n', 6000], ['max_battery', 'batMax', 'n', 2400], ['max_water_heater', 'ecsMax', 'n', 2500], ['max_ev', 'evMax', 'n', 3700]];
const DISP = [
  ['flows', 'flows', 'b', true], ['night', 'night', 'b', true], ['rain', 'rain', 'b', true], ['tags', 'tags', 'b', true], ['tank', 'tank', 'b', true],
  ['holograms', 'holo', 'b', true], ['flying_cars', 'fly', 'b', true], ['robots', 'robots', 'b', true], ['dog', 'dog', 'b', false], ['fauna', 'fauna', 'b', true],
  ['rainbow', 'rainbow', 'b', true], ['frost', 'frost', 'b', true], ['sun', 'sun', 'b', true], ['moon', 'moon', 'b', true], ['aurora', 'aurora', 'b', true],
  ['car_animation', 'carAnim', 'b', true], ['intro', 'hIntro', 'b', false], ['phone_layout', 'phone', 'b', true], ['sound', 'sound', 'b', false], ['dim_night', 'dimNight', 'b', false], ['lite', 'lite', 'b', false],
  ['night_level', 'nightK', 'n', 0.4], ['night_brightness', 'dimLvl', 'n', 0.8], ['speed', 'speed', 'n', 1], ['fps', 'fps', 'n', 30], ['volume', 'vol', 'n', 0.5]];
const OPT = REG.concat(DISP);
const list = v => (Array.isArray(v) ? v : String(v || '').split(/[,;\s]+/)).map(x => typeof x === 'string' ? x : x && x.entity).filter(Boolean);

/* réglages de l'éditeur → réglages de la page */
function toPage(c) {
  const set = {}; let manual = false;
  ENT.forEach(k => { if (c[k]) { set[MAP[k]] = c[k]; if (!SOFT.includes(k)) manual = true; } });
  const RAW = (Array.isArray(c.batteries) ? c.batteries : []).slice(0, 5).map(b => b || {});
  /* puissance d'une batterie : champ « power », ou deux capteurs séparés (décharge / charge) → « décharge|-charge » */
  const pwOf = b => b.power || [b.power_discharge, b.power_charge ? '-' + String(b.power_charge).replace(/^-/, '') : ''].filter(Boolean).join('|');
  const B = RAW.filter(b => b.level || pwOf(b));
  if (B.length) {
    manual = true;
    const n = ['', '', '', ''], l = ['', '', '', ''], p = ['', '', '', ''], s = ['', '', '', ''];
    RAW.slice(0, 4).forEach((b, i) => { if (!(b.level || pwOf(b))) return; n[i] = b.name || 'Batterie ' + (i + 1); l[i] = b.level || ''; p[i] = pwOf(b); s[i] = b.solar || ''; });
    Object.assign(set, { names: n, lvl: l, pw: p, solU: s });
    const b5 = RAW[4] && (RAW[4].level || pwOf(RAW[4])) ? RAW[4] : null;
    Object.assign(set, b5 ? { name5: b5.name || 'Batterie 5', lvl5: b5.level || '', pw5: pwOf(b5), sol5: b5.solar || '' } : { name5: 'Total', lvl5: '', pw5: '', sol5: '' });
  }
  RAW.forEach((b, i) => { if (i < 4 && b.soc_min !== undefined && b.soc_min !== '') set['smB' + i] = b.soc_min; });
  /* maison connectée */
  if (c.show_heating === false) set.climOn = false;
  const H = list(c.heating); if (H.length) set.clim = H.join(', ');
  if (c.heating_power) set.chPw = c.heating_power;
  if (c.show_water_heater_control === false) set.whOn = false;
  if (c.water_heater_entity) set.wh = c.water_heater_entity;
  if (c.show_cameras === false) set.camOn = false;
  const K = list(c.cameras); if (K.length) set.cams = K.join(', ');
  if (c.show_scripts === false) set.scrOn = false;
  const SC = list(c.scripts); if (SC.length) set.scr = SC.join(', ');
  if (c.dashboards) set.dash = String(c.dashboards);
  OPT.forEach(([k, pk, ty]) => { const v = c[k]; if (v === undefined || v === null || v === '') return; set[pk] = ty === 'n' ? +v : ty === 'b' ? !!v : String(v); });
  if (c.invert_grid != null) set.invGrid = !!c.invert_grid;
  if (c.invert_battery != null) set.invBat = !!c.invert_battery;
  let brand = c.brand === 'izypower' ? 'izy' : c.brand === 'zendure' ? 'zendure' : null;
  if (!brand && B.length) brand = B.some(b => /_pile_average$/.test(b.level || '')) ? 'izy' : 'zendure';
  if (brand) set.brand = brand;
  return { set, manual, brand };
}

class FluxAutoCard extends HTMLElement {
  constructor() { super(); this.attachShadow({ mode: 'open' }); }
  static getConfigElement() { return document.createElement(TAG + '-editor'); }
  static getStubConfig() { return {}; }
  setConfig(c) {
    const key = JSON.stringify(c || {});
    if (key === this._key) return;
    this._key = key; this._c = Object.assign({}, c);
    this._build();
  }
  set hass(h) { this._h = h; const w = this._fr && this._fr.contentWindow; if (w) w.__CARD_HASS = h; }
  get hass() { return this._h; }
  getCardSize() { return 7; }
  disconnectedCallback() { if (this._ro) this._ro.disconnect(); if (this._wr) { window.removeEventListener('resize', this._wr); this._wr = null; } }
  connectedCallback() { if (this._ro && this._ro.observe) this._ro.observe(this); if (!this._wr) { this._wr = () => this._fit && this._fit(); window.addEventListener('resize', this._wr); } }
  getGridOptions() { return { columns: 'full', min_columns: 6, rows: 'auto' }; }
  _build() {
    const r = this.shadowRoot, c = this._c;
    r.innerHTML = `<style>
      :host{display:block}
      ha-card{overflow:hidden;border-radius:var(--ha-card-border-radius,12px);background:#05080d}
      .w{position:relative;width:100%;aspect-ratio:16/9}
      .w.p{aspect-ratio:9/17}
      iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#05080d}
    </style><ha-card><div class="w"><iframe allow="fullscreen" allowfullscreen title="Flux Auto"></iframe></div></ha-card>`;
    const fr = this._fr = r.querySelector('iframe'), wd = r.querySelector('.w');
    if (this._ro) this._ro.disconnect();
    const fit = () => { const w = this.clientWidth || wd.clientWidth; wd.classList.toggle('p', c.phone_layout !== false && w > 0 && w < 600 && window.innerHeight > window.innerWidth * 1.1); };
    this._ro = new ResizeObserver(fit); this._ro.observe(this); this._fit = fit; fit();
    const cfg = toPage(c);
    const head = '<script>window.__CARD_CFG=' + JSON.stringify(cfg).replace(/</g, '\\u003c') + '<\/script>';
    fr.srcdoc = page().replace('<head>', '<head>' + head);
    fr.addEventListener('load', () => { if (this._h && fr.contentWindow) fr.contentWindow.__CARD_HASS = this._h; });
    if (this._h) setTimeout(() => { if (fr.contentWindow) fr.contentWindow.__CARD_HASS = this._h; }, 0);
  }
}

/* ── éditeur visuel ── */
const S_ENT = { entity: { domain: 'sensor' } }, S_TXT = { text: {} }, NUM = (min, max, step) => ({ number: { min, max, step, mode: 'box' } });
const LBL = {
  solar: 'Production solaire (W) — vide = automatique', grid: 'Réseau (W, + = achat)', ev: 'Puissance de charge de la voiture (W)', ev_soc: 'Batterie de la voiture (%)', ev_range: 'Autonomie de la voiture (km)',
  outdoor_temp: 'Température extérieure (capteur, facultatif)', solar_forecast_today: 'Prévision solaire aujourd’hui (kWh)', solar_forecast_remaining: 'Prévision solaire restante aujourd’hui (kWh)', solar_forecast: 'Prévision solaire de demain (kWh)', advice: 'Conseils du cerveau', thoughts: 'Pensées du cerveau (NOVA) sans conseil', neurons: 'Éclairs des neurones', scan: 'Balayage des panneaux', advice_seconds: 'Durée de chaque conseil (s)',
  water_heater: 'Puissance du ballon (W)', water_heater_temp: 'Température du ballon, sonde du haut (°C)', water_heater_temp_bottom: 'Sonde du bas du ballon (°C, facultatif)', weather: 'Météo', invert_grid: 'Inverser le signe du réseau', invert_battery: 'Inverser le signe des batteries',
  brand: 'Marque des batteries', name: 'Nom', level: 'Niveau (%)', power: 'Puissance (W)', power_discharge: 'Décharge (W) — si charge et décharge sont séparées', power_charge: 'Charge (W) — si charge et décharge sont séparées', solar_b: 'Entrée solaire (W, facultatif)', soc_min_b: 'SOC mini (%) ou capteur',
  general: 'Capteurs (vide = détection automatique)', bats: 'Batteries (vide = détection automatique)',
  home: 'Chauffage, chauffe-eau, caméras et scripts', show_heating: 'Bouton 🌡 Chauffage', heating: 'Thermostats (climate)', heating_power: 'Puissance du chauffage (W, facultatif)',
  show_water_heater_control: 'Piloter le chauffe-eau en touchant le ballon', water_heater_entity: 'Commande du chauffe-eau',
  show_cameras: 'Bouton 📷 Caméras', cameras: 'Caméras à afficher', show_scripts: 'Bouton ▶ Scènes et scripts', scripts: 'Scènes et scripts', dashboards: 'Mes dashboards (bouton 🗂)',
  regl: 'Prix, heures creuses et seuils', disp: 'Affichage et animations',
  price_buy: 'Prix d’achat (€/kWh)', price_buy_offpeak: 'Prix heures creuses (€/kWh)', price_sell: 'Prix de revente (€/kWh)',
  offpeak: 'Gérer les heures creuses', offpeak_periods: 'Plages heures creuses', offpeak_entity: 'Ou capteur heures creuses',
  soc_min: 'Alerte batterie sous (%)', battery_capacity: 'Capacité d’une batterie (kWh)', ev_target: 'Charge max de la voiture (%)', ev_target_entity: 'Ou capteur de charge max',
  water_heater_cold: 'Ballon froid sous (°C)', surplus_min: 'Surplus pour conseiller une machine (W)',
  max_solar: 'Solaire max (W)', max_grid: 'Réseau max (W)', max_battery: 'Batteries max (W)', max_water_heater: 'Ballon max (W)', max_ev: 'Borne max (W)',
  flows: 'Flux d’énergie', holograms: 'Hologrammes', flying_cars: 'Voitures volantes', fauna: 'Animaux', rainbow: 'Arc-en-ciel', frost: 'Givre', sun: 'Soleil', moon: 'Lune', aurora: 'Aurore boréale', sound: 'Sons', intro: 'Animation au démarrage', phone_layout: 'Affichage vertical sur téléphone (carte plus haute)', volume: 'Volume des sons', robots: 'Robots animés', robots_roam: 'Les robots sortent quand rien ne se passe', robots_sleep: 'La nuit, les robots dorment',
  team_leader: 'Le plus chargé montre le moins chargé', mechanic: 'Un robot vient brancher la voiture', charge_ring: 'Anneau de charge', energy_tubes: 'Tubes d’énergie',
  bay_light: 'Lumière des alcôves', screen_curve: 'Courbe du % sur les écrans', time_left: 'Temps avant plein / réserve', ceiling_camera: 'Caméra du plafond',
  camera_talk: 'Bulle d’analyse de la caméra', car_animation: 'Arrivée / départ de la voiture', battery_power: 'Puissance de chaque batterie', tank: 'Ballon qui chauffe',
  holograms: 'Hologrammes', sun_rays: 'Rayons de soleil', night: 'Nuit automatique', rain: 'Pluie selon la météo', tags: 'Étiquettes',
  nova: 'Messages de NOVA', surplus_message: '« C’est le moment ! » (surplus)', charts: 'Courbe 24 h au toucher', today: 'Compteurs du jour', alerts: 'Alertes visuelles',
  dog: 'Chien robot', dog_pee: 'Pipi du chien', dusk: 'Lever / coucher du soleil', dim_night: 'Écran tamisé la nuit (tablette murale)', night_brightness: 'Luminosité de l’écran tamisé', lite: 'Mode léger (tablette faible)',
  night_level: 'Obscurité de la scène la nuit (0 = jamais)', speed: 'Vitesse des flux', fps: 'Images par seconde', dog_size: 'Taille du chien (%)'
};
const HELP = {
  grid: 'Ex. : sensor.…_power du compteur (Shelly 3EM, Smart Meter, Linky…)', solar: 'Ex. : sensor.…_production_solaire · vide = somme des entrées solaires des batteries',
  solar_forecast: 'Ex. Forecast.Solar ou Solcast : …_energy_production_tomorrow · sert aux conseils du soir', outdoor_temp: 'Vide = température de la météo',
  brand: 'Automatique : Izypower si les niveaux finissent par _pile_average',
  level: 'Zendure : …_electric_level · Izypower : …_pile_average', power_discharge: 'Capteur de la puissance qui SORT de la batterie (valeur positive). À utiliser avec « Charge », en laissant « Puissance » vide', power_charge: 'Capteur de la puissance qui ENTRE dans la batterie (valeur positive). À utiliser avec « Décharge »', power: '+ = décharge. Zendure : …_pack_input_power|-…_output_pack_power · Izypower : -…_bat_in_out (le « - » inverse le signe)',
  soc_min_b: '20, ou number.…_min_soc · vide = alerte générale',
  heating: 'Vide = tous tes thermostats', water_heater_entity: 'water_heater · vide = automatique', cameras: 'Vide = toutes tes caméras (8 max)',
  scripts: 'Vide = tes scripts et scènes (10 max)', dashboards: 'Nom=adresse, séparés par des virgules. Ex. : Maison=/lovelace/maison, Énergie=/energy',
  offpeak_periods: 'Ex. 22:00-06:00, 13:00-15:00 (plusieurs plages séparées par des virgules)', offpeak_entity: 'on = heures creuses (passe avant les plages)',
  price_buy_offpeak: '0 = même prix que l’achat',
  ev_target: 'La voiture s’illumine en vert quand elle atteint ce niveau', ev_target_entity: 'Ex. number.…_charge_limit (passe avant la valeur)',
  max_solar: 'Puissances max : vitesse et épaisseur des flux', regl: 'Vide = réglages du menu ☰ de la carte'
};
const bat = i => ({ type: 'expandable', name: 'b' + i, title: 'Batterie ' + (i + 1), icon: 'mdi:battery-high', schema: [
  { type: 'grid', name: '', schema: [{ name: 'name', selector: S_TXT }, { name: 'level', selector: S_ENT }] },
  { type: 'grid', name: '', schema: [{ name: 'power', selector: S_TXT }, { name: 'solar_b', selector: S_ENT }] },
  { type: 'grid', name: '', schema: [{ name: 'power_discharge', selector: S_ENT }, { name: 'power_charge', selector: S_ENT }] },
  { name: 'soc_min_b', selector: S_TXT }] });
const SCHEMA = [
  { type: 'expandable', name: 'general', title: LBL.general, icon: 'mdi:home-lightning-bolt', expanded: true, schema: [
    { type: 'grid', name: '', schema: [{ name: 'grid', selector: S_ENT }, { name: 'solar', selector: S_ENT }] },
    { type: 'grid', name: '', schema: [{ name: 'ev', selector: S_ENT }, { name: 'ev_soc', selector: S_ENT }] },
    { type: 'grid', name: '', schema: [{ name: 'ev_range', selector: S_ENT }, { name: 'outdoor_temp', selector: S_ENT }] },
    { type: 'grid', name: '', schema: [{ name: 'water_heater', selector: S_ENT }, { name: 'water_heater_temp', selector: S_ENT }] },
    { type: 'grid', name: '', schema: [{ name: 'water_heater_temp_bottom', selector: S_ENT }, { name: 'weather', selector: { entity: { domain: 'weather' } } }] },
    { type: 'grid', name: '', schema: [{ name: 'solar_forecast_today', selector: S_ENT }, { name: 'solar_forecast_remaining', selector: S_ENT }] },
    { name: 'solar_forecast', selector: S_ENT },
    { type: 'grid', name: '', schema: [{ name: 'invert_grid', selector: { boolean: {} } }, { name: 'invert_battery', selector: { boolean: {} } }] }] },
  { type: 'expandable', name: 'bats', title: LBL.bats, icon: 'mdi:battery-charging', schema: [
    { name: 'brand', selector: { select: { mode: 'dropdown', options: [{ value: 'auto', label: 'Automatique' }, { value: 'zendure', label: 'Zendure' }, { value: 'izypower', label: 'Izypower / Isypower' }] } } },
    bat(0), bat(1), bat(2), bat(3)] },
  { type: 'expandable', name: 'home', title: LBL.home, icon: 'mdi:home-thermometer', schema: [
    { type: 'grid', name: '', schema: [{ name: 'show_heating', selector: { boolean: {} } }, { name: 'heating_power', selector: S_ENT }] },
    { name: 'heating', selector: { entity: { domain: 'climate', multiple: true } } },
    { type: 'grid', name: '', schema: [{ name: 'show_water_heater_control', selector: { boolean: {} } }, { name: 'water_heater_entity', selector: { entity: { domain: 'water_heater' } } }] },
    { name: 'show_cameras', selector: { boolean: {} } }, { name: 'cameras', selector: { entity: { domain: 'camera', multiple: true } } },
    { name: 'show_scripts', selector: { boolean: {} } }, { name: 'scripts', selector: { entity: { domain: ['script', 'scene', 'automation', 'button', 'input_button'], multiple: true } } },
    { name: 'dashboards', selector: S_TXT }] },
  { type: 'expandable', name: 'regl', title: LBL.regl, icon: 'mdi:cash-clock', schema: [
    { type: 'grid', name: '', schema: [{ name: 'price_buy', selector: NUM(0, 1, 0.001) }, { name: 'price_buy_offpeak', selector: NUM(0, 1, 0.001) }, { name: 'price_sell', selector: NUM(0, 1, 0.001) }] },
    { name: 'offpeak', selector: { boolean: {} } }, { name: 'offpeak_periods', selector: S_TXT }, { name: 'offpeak_entity', selector: { entity: {} } },
    { name: 'soc_min', selector: NUM(0, 90, 1) },
    { name: 'ev_target', selector: NUM(20, 100, 1) },
    { type: 'grid', name: '', schema: [{ name: 'water_heater_cold', selector: NUM(10, 80, 1) }, { name: 'surplus_min', selector: NUM(100, 5000, 50) }] },
    { type: 'grid', name: '', schema: [{ name: 'max_solar', selector: NUM(500, 30000, 100) }, { name: 'max_grid', selector: NUM(500, 30000, 100) }, { name: 'max_battery', selector: NUM(300, 20000, 100) }] },
    { type: 'grid', name: '', schema: [{ name: 'max_water_heater', selector: NUM(300, 10000, 100) }, { name: 'max_ev', selector: NUM(1000, 22000, 100) }] }] },
  { type: 'expandable', name: 'disp', title: LBL.disp, icon: 'mdi:palette', schema: [
    { type: 'grid', name: '', schema: DISP.filter(x => x[2] === 'b').map(x => ({ name: x[0], selector: { boolean: {} } })) },
    { name: 'night_level', selector: { number: { min: 0, max: 0.9, step: 0.02, mode: 'slider' } } },
    { name: 'night_brightness', selector: { number: { min: 0.2, max: 1, step: 0.05, mode: 'slider' } } },
    { name: 'speed', selector: { number: { min: 0.3, max: 2.5, step: 0.1, mode: 'slider' } } },
    { name: 'volume', selector: { number: { min: 0, max: 1, step: 0.05, mode: 'slider' } } },
    { name: 'fps', selector: { number: { min: 15, max: 60, step: 1, mode: 'slider' } } }] }];
const HOME_B = ['show_heating', 'show_water_heater_control', 'show_cameras', 'show_scripts'], HOME_L = ['heating', 'cameras', 'scripts'], HOME_T = ['heating_power', 'water_heater_entity', 'dashboards'];
function toForm(c) {
  const d = { general: {}, bats: { brand: c.brand || 'auto' }, home: {} };
  ENT.concat(['invert_grid', 'invert_battery']).forEach(k => { if (c[k] != null) d.general[k] = c[k]; });
  HOME_B.forEach(k => { d.home[k] = c[k] !== false; }); HOME_L.forEach(k => { d.home[k] = list(c[k]); }); HOME_T.forEach(k => { d.home[k] = c[k] || ''; });
  d.regl = {}; REG.forEach(([k, , , df]) => { d.regl[k] = c[k] !== undefined ? c[k] : df; });
  d.disp = {}; DISP.forEach(([k, , , df]) => { d.disp[k] = c[k] !== undefined ? c[k] : df; });
  const B = Array.isArray(c.batteries) ? c.batteries : [];
  for (let i = 0; i < 5; i++) { const b = B[i] || {}; d.bats['b' + i] = { name: b.name || '', level: b.level || '', power: b.power || '', power_discharge: b.power_discharge || '', power_charge: b.power_charge || '', solar_b: b.solar || '', soc_min_b: b.soc_min !== undefined ? String(b.soc_min) : '' }; }
  return d;
}
function fromForm(d, type) {
  const c = { type }; const g = d.general || {}, h = d.home || {};
  ENT.forEach(k => { if (g[k]) c[k] = g[k]; });
  ['invert_grid', 'invert_battery'].forEach(k => { if (g[k]) c[k] = true; });
  HOME_B.forEach(k => { if (h[k] === false) c[k] = false; }); HOME_L.forEach(k => { if (Array.isArray(h[k]) && h[k].length) c[k] = h[k]; }); HOME_T.forEach(k => { if (h[k]) c[k] = h[k]; });
  const b = d.bats || {}; if (b.brand && b.brand !== 'auto') c.brand = b.brand;
  [['regl', REG], ['disp', DISP]].forEach(([sec, L]) => { const s = d[sec] || {}; L.forEach(([k, , ty, df]) => { const v = s[k]; if (v === undefined || v === null || v === '') return; if (ty === 'n' ? +v !== df : v !== df) c[k] = ty === 'n' ? +v : v; }); });
  const B = []; for (let i = 0; i < 5; i++) { const x = b['b' + i] || {}; B.push({}); if (x.level || x.power || x.power_discharge || x.power_charge || x.soc_min_b) { const o = B[i]; if (x.name) o.name = x.name; if (x.level) o.level = x.level; if (x.power) o.power = x.power; if (x.power_discharge) o.power_discharge = x.power_discharge; if (x.power_charge) o.power_charge = x.power_charge; if (x.solar_b) o.solar = x.solar_b; if (x.soc_min_b) o.soc_min = /^\d+(\.\d+)?$/.test(x.soc_min_b) ? +x.soc_min_b : x.soc_min_b; } }
  while (B.length && !Object.keys(B[B.length - 1]).length) B.pop();
  if (B.length) c.batteries = B;
  return c;
}
class FluxAutoEditor extends HTMLElement {
  setConfig(c) { this._c = Object.assign({}, c); this._render(); }
  set hass(h) { this._h = h; if (this._f) this._f.hass = h; else this._render(); }
  _render() {
    if (!this._c || !this._h) return;
    if (!this._f) {
      this.innerHTML = '<div style="padding:4px 0 10px;color:var(--secondary-text-color);font-size:14px">Laisse tout vide : la carte trouve toute seule tes batteries <b>Zendure</b> ou <b>Izypower / Isypower</b>, ton compteur, ton solaire, ta voiture, ton ballon, tes thermostats, caméras et scripts. Remplis seulement ce qui est mal trouvé. Le reste se règle aussi dans le menu ☰ de la carte.</div>';
      const f = this._f = document.createElement('ha-form');
      f.computeLabel = s => LBL[s.name] || s.title || s.name;
      f.computeHelper = s => HELP[s.name] || '';
      f.addEventListener('value-changed', e => { e.stopPropagation(); this._c = fromForm(e.detail.value, this._c.type || 'custom:' + TAG);
        this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: this._c }, bubbles: true, composed: true })); });
      this.appendChild(f);
    }
    this._f.hass = this._h; this._f.schema = SCHEMA; this._f.data = toForm(this._c);
  }
}
if (!customElements.get(TAG)) customElements.define(TAG, FluxAutoCard);
if (!customElements.get(TAG + '-editor')) customElements.define(TAG + '-editor', FluxAutoEditor);
window.customCards = window.customCards || [];
if (!window.customCards.some(x => x.type === TAG)) window.customCards.push({ type: TAG, name: 'Tazzdel-Biwaire Flux Auto (Zendure, Izypower)', description: 'La maison animée de tazzdel : flux d’énergie en direct, de jour et de nuit, avec la journée. Détecte Zendure ou Izypower / Isypower tout seul.', preview: false, documentationURL: 'https://github.com/Biwaire/tazzdel-biwaire-flux-auto-card' });
console.info('%c FLUX AUTO %c ' + VERSION + ' ', 'background:#f59e0b;color:#fff;font-weight:700;border-radius:3px 0 0 3px;padding:2px 6px', 'background:#1e293b;color:#fef3c7;border-radius:0 3px 3px 0;padding:2px 6px');
