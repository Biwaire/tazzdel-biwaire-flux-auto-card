# Tazzdel-Biwaire Flux Auto Card

La maison animée de **tazzdel** en carte Home Assistant : une scène de jour et de nuit où les flux d'énergie bougent en direct entre le solaire, la maison, les batteries, le réseau, la voiture et le ballon.

La carte **trouve toute seule** ton installation **Zendure** (SolarFlow, Hyper…) ou **Izypower / Isypower** (Titan, Link…), ainsi que ton compteur réseau, ta production solaire, ta voiture, ton ballon, tes thermostats, tes caméras et tes scripts.

| Zendure | Izypower |
|---|---|
| ![Zendure](images/zendure.jpg) | ![Izypower](images/izypower.jpg) |

## Installation

**Marketplace** (Home Assistant 2026.11 et plus) : Paramètres → **Marketplace** → **Ajouter depuis un lien** → `https://github.com/Biwaire/tazzdel-biwaire-flux-auto-card` → Installer.

> Home Assistant 2026.10 ou plus ancien : HACS → ⋮ → Dépôts personnalisés, même adresse, type *Tableau de bord*.

**Manuelle** : copie `dist/tazzdel-biwaire-flux-auto-card.js` dans `/config/www/`, puis ajoute la ressource `/local/tazzdel-biwaire-flux-auto-card.js` (type *Module JavaScript*).

🔄 Après une mise à jour, vide le cache du navigateur (Ctrl + F5) ou de l'application Home Assistant.

## Utilisation

Ajoute la carte **« Tazzdel-Biwaire Flux Auto (Zendure, Izypower) »** et laisse tout vide : un assistant s'ouvre et affiche ce qu'il a trouvé. Tu valides et c'est parti.

```yaml
type: custom:tazzdel-biwaire-flux-auto-card
```

Tes réglages du menu ☰ sont enregistrés dans Home Assistant : tu les retrouves sur tous tes appareils.

## Ce que fait la carte

- **La maison de tazzdel** : une scène animée, de jour comme de nuit, avec la météo et les saisons. Les flux d'énergie circulent en direct entre le solaire, la maison, les batteries, le réseau, la voiture et le ballon.
- **Panneaux** : solaire, batteries (une cuve par batterie, avec le temps avant plein ou vide), réseau (acheté, revendu, prix), maison (% autonome), voiture et ballon. Touche un panneau pour sa courbe sur 24 h.
- **Boutons du haut** : ☰ réglages, ⛶ plein écran, 🗂 tout le dashboard, ▶ scènes et scripts, 📷 caméras, 🌡 chauffage. Touche le ballon pour piloter le chauffe-eau.
- **Décors vivants** : robots, hologrammes, voitures volantes, chien, arc-en-ciel, givre, aurore, lune et soleil. L'animation de démarrage est coupée par défaut (`intro: true` pour la remettre). Chacun se coupe dans l'éditeur, section « Affichage et animations ».
- **Sur téléphone** : quand le téléphone est tenu en portrait, la carte devient plus haute et prend l'affichage vertical de tazzdel (tuiles Solaire, Réseau, Météo, batteries, NOVA, boutons). Désactive-le avec `phone_layout: false`.
- **Passer en 3D** : le bouton en haut à droite bascule sur la vue isométrique.

Pour un bilan plus juste, ajoute une prévision solaire (Forecast.Solar ou Solcast) : la carte la cherche toute seule, ou indique-la dans l'éditeur.

## Chauffage, chauffe-eau, caméras et scripts

Sans réglage, la carte prend tous tes thermostats (`climate`), ton chauffe-eau (`water_heater`), tes caméras (8 max) et tes scripts et scènes (10 max).

```yaml
heating:                         # vide = tous les thermostats
  - climate.salon
  - climate.pac
heating_power: sensor.xxx_chauffage_puissance   # facultatif
water_heater_entity: water_heater.xxx
water_heater_temp_bottom: sensor.xxx_temperature_bas   # 2e sonde, facultatif
cameras:
  - camera.xxx_piscine
scripts:
  - script.xxx_forcage_ballon
  - scene.xxx_nuit
show_heating: true               # false = cache le bouton
show_cameras: true
show_scripts: true
show_water_heater_control: true
dashboards: "Maison=/lovelace/maison, Énergie=/energy"   # bouton 🗂, facultatif
```

## Prix, heures creuses et seuils

Tout se règle dans l'éditeur visuel (sections « Prix, heures creuses et seuils » et « Affichage et animations ») ou dans le menu ☰ de la carte.

```yaml
price_buy: 0.2516            # €/kWh
price_buy_offpeak: 0.1696    # prix heures creuses (0 = même prix)
price_sell: 0.13
offpeak_periods: "22:00-06:00, 13:00-15:00"   # plusieurs plages possibles
offpeak_entity: binary_sensor.xxx_heures_creuses   # facultatif, passe avant les plages
soc_min: 15                  # alerte batterie par défaut
ev_target: 80                # charge max de la voiture (vert quand atteinte)
```

## Réglages dans l'éditeur (facultatif)

Remplis seulement ce qui est mal trouvé. Ce qui est rempli dans l'éditeur passe avant la détection.

```yaml
type: custom:tazzdel-biwaire-flux-auto-card
grid: sensor.xxx_total_active_power        # + = achat
solar: sensor.xxx_output_power
ev: sensor.xxx_charging_power
ev_soc: sensor.xxx_state_of_charge
solar_forecast: sensor.xxx_energy_production_tomorrow
water_heater: sensor.xxx_puissance
water_heater_temp: sensor.xxx_temperature
brand: izypower                             # ou zendure (vide = automatique)
batteries:
  - name: Titan
    level: sensor.xxx_pile_average
    power: -sensor.xxx_bat_in_out
    soc_min: 20                             # ou number.xxx_min_soc
  - name: Link
    level: sensor.xxx_pile_average
    power: -sensor.xxx_bat_in_out
```

- Jusqu'à 4 batteries, une barre chacune dans le panneau Batteries.
- Puissance : **+ = décharge**. Un `-` devant le capteur inverse son signe. Deux capteurs se combinent avec `|`, par exemple `sensor.xxx_pack_input_power|-sensor.xxx_output_pack_power` (Zendure).
- Batterie avec **deux capteurs séparés** (un pour la charge, un pour la décharge), par exemple Hyper : remplis « Décharge (W) » et « Charge (W) » dans l'éditeur, et laisse « Puissance » vide. Les deux valeurs doivent être positives.

```yaml
batteries:
  - name: Hyper
    level: sensor.xxx_soc
    power_discharge: sensor.xxx_puissance_decharge   # puissance qui sort de la batterie
    power_charge: sensor.xxx_puissance_charge        # puissance qui entre dans la batterie
```

- `invert_grid: true` / `invert_battery: true` inversent tout le réseau ou toutes les batteries si le sens est faux.

### Capteurs détectés

| Marque | Niveau | Puissance |
|---|---|---|
| Zendure | `…_electric_level` | `…_pack_input_power` (décharge) et `…_output_pack_power` (charge) |
| Izypower | `…_pile_average` | `…_bat_in_out` ou `…_ac_input_and_output` |

## Crédits

Création : **tazzdel** · Intégration en carte : **Biwaire**

## Licence

[CC BY-NC-SA 4.0](LICENSE) : partage et modification autorisés, sans usage commercial, en citant les auteurs et sous la même licence.

## Assistance

L'aide est donnée uniquement pour la version officielle, non modifiée, de ce dépôt.
