# ⚡ Dual Power Flow Card (`custom:dual-power-flow-card`)

Fork personalizzato di [`slipx06/sunsynk-power-flow-card`](https://github.com/slipx06/sunsynk-power-flow-card) progettato per impianti domestici **Dual-Inverter** con **accumulo ibrido Off-Grid / Bypass AC** e **commutazione tramite contattori NC/NO**.

## Caratteristiche principali

- **2 Inverter separati e fedeli allo schema unifilare**:
  1. **Inverter 1 (On-Grid, es. SolarEdge)** con la propria stringa FV (`pv1_power_186`), corrente, temperatura dissipatore e stato, attestato direttamente sul **Bus AC Principale** insieme a **Rete Enel** e **Wallbox**.
  2. **Inverter 2 (Ibrido / Off-Grid / UPS, es. EcoFlow Delta Pro 3)** con i propri **2 MPPT DC dedicati** (`pv2_power_187` HV + `pv3_power_188` LV) e collegamento diretto alla **Batteria**.
- **Gestione Ingresso AC (`AC IN`), Ricarica AC e Modalità Bypass (EPS)**:
  - Monitoraggio presenza rete `230V` sulla presa di ingresso AC (`ecoflow_ac_plugged`).
  - Separazione automatica tra **potenza di ricarica AC batteria** (`ecoflow_ac_charge_power`) e **potenza passante in Bypass** (`max(0, ecoflow_ac_in_power - ecoflow_ac_charge_power)`), con ponte grafico animato interno all'unità EcoFlow quando il Bypass è attivo.
  - Rilevamento automatico dello stato operativo: `Standby`, `Carica FV`, `Carica AC`, `Off-Grid`, `Bypass`, `Bypass + Carica`, `Ibrido (Byp+Batt)`, `UPS Blackout`.
  - Calcolo corretto di **Autosufficienza** e **Autoconsumo** senza doppio conteggio della potenza di ricarica AC.
- **2 Contattori NC/NO animati indipendenti**:
  - **Contattore Prese** (normalmente chiuso `NC` su Rete Enel, commutato su `NO` EcoFlow tramite Shelly 2PM `contactor_prese_switch` quando `AC OUT` è attiva).
  - **Contattore Luci** (normalmente chiuso `NC` su Rete Enel, eccitato direttamente dall'uscita `AC OUT` EcoFlow `ecoflow_ac_out_switch`, o da uno switch dedicato `contactor_luci_switch`).
  - Supporto completo anche agli stati misti (es. **Luci sotto EcoFlow** e **Prese sotto Enel**).
- **Coesistenza con la card originale**: registrata come `custom:dual-power-flow-card` (`dual-power-flow-card.js`), installabile via HACS in parallelo a `sunsynk-power-flow-card`.

## Installazione via HACS

1. Apri **HACS → Frontend → Menu (⋮) → Repository personalizzati**.
2. Aggiungi `https://github.com/virtualj/dual-power-flow-card` con categoria **Dashboard** (`Plugin`).
3. Installa **Dual Power Flow Card** e ricarica il browser.

## Esempio configurazione YAML

```yaml
type: custom:dual-power-flow-card
cardstyle: full
large_font: true
show_solar: true
show_battery: true
show_grid: true
inverter:
  model: solaredge
  modern: true
  colour: "#bb7cdc"
  autarky: power
inverter2:
  enabled: true
  name: EcoFlow DP3
  colour: "#38bdf8"
  max_power: 4000
  ac_in_name: AC IN
  ac_out_name: AC OUT
  prese_contactor_name: Shelly 2PM
  luci_contactor_name: AC Diretto
solar:
  show_daily: true
  display_mode: 2
  mppts: 3
  efficiency: 2
  max_power: 5400
  pv1_name: 2.92 kWp
  pv1_max_power: 3000
  pv2_name: 1.25 kWp HV
  pv2_max_power: 1250
  pv3_name: 1.23 kWp LV
  pv3_max_power: 1230
battery:
  energy: 4096
  shutdown_soc: number.delta_pro_3_bt_backup_reserve
  show_daily: true
  show_remaining_energy: true
  max_power: 4000
  colour: "#3ad236"
load:
  show_daily: true
  essential_name: Casa
  additional_loads: 2
  load1_name: Prese
  load1_icon: mdi:power-socket-it
  load2_name: Luci
  load2_icon: mdi:home-lightbulb
  show_aux: true
  show_daily_aux: true
  aux_name: Wallbox
  aux_daily_name: WALLBOX OGGI
  aux_type: mdi:ev-station
  aux_colour: "#90ee68"
  aux_off_colour: "#89917d"
grid:
  grid_name: Rete
  show_daily_buy: true
  show_daily_sell: true
  max_power: 6100
entities:
  inverter_voltage_154: sensor.solaredge_ac_voltage_ab
  grid_voltage: sensor.prism_tensione_attuale
  load_frequency_192: sensor.solaredge_ac_frequency
  inverter_current_164: sensor.solaredge_ac_current
  inverter_power_175: sensor.solaredge_ac_power
  inverter_status_59: sensor.solaredge_status
  dc_transformer_temp_90: sensor.solaredge_temp_sink
  pv1_power_186: sensor.solaredge_dc_power
  pv1_voltage_109: sensor.solaredge_dc_voltage
  pv1_current_110: sensor.solaredge_dc_current
  pv2_power_187: sensor.ef_dp30043_hv_solar_power
  pv3_power_188: sensor.ef_dp30043_lv_solar_power
  ecoflow_ac_in_power: sensor.delta_pro_3_bt_ac_input_power
  ecoflow_ac_charge_power: sensor.ecoflow_charge_power_hybrid
  ecoflow_ac_out_power: sensor.delta_pro_3_bt_ac_hv_output_power
  ecoflow_ac_out_switch: switch.delta_pro_3_bt_hv_ac
  ecoflow_ac_plugged: binary_sensor.delta_pro_3_bt_spina
  contactor_prese_switch: switch.shellyplus2pm_0cdc7efac290_switch_0
  battery_power_190: sensor.deltapro3_battery_power
  battery_soc_184: sensor.delta_pro_3_bt_main_battery_level
  battery_temp_182: sensor.ef_dp30043_cell_temperature
  day_battery_charge_70: sensor.energia_tot_battery_in_daily
  day_battery_discharge_71: sensor.energia_tot_battery_out_daily
  grid_power_169: sensor.prism_potenza_importata
  grid_ct_power_172: sensor.prism_potenza_importata
  grid_connected_status_194: input_boolean.grid_connected
  day_grid_import_76: sensor.energia_tot_prelevata_daily
  day_grid_export_77: sensor.energia_tot_immessa_daily
  essential_power: sensor.casa_tot_power
  essential_load1: sensor.prese_tot_power
  essential_load2: sensor.luci_power
  essential_load2_extra: sensor.luci_accese
  day_load_energy_84: sensor.energia_tot_casa_daily
  aux_power_166: sensor.prism_potenza
  aux_load1: sensor.prism_potenza
  aux_load1_extra: sensor.battery_current_charge
  aux_connected_status: sensor.prism_plugged
  day_aux_energy: sensor.energia_tot_wallbox_daily
  day_pv_energy_108: sensor.ftv_tot_energy_daily
  remaining_solar: sensor.previsione_fotovoltaico_rimanente_oggi
  environment_temp: sensor.camera_camera_camera_giardino_temperature
```
