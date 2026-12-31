import { html, svg } from 'lit';
import { cache } from 'lit/directives/cache.js';
import { keyed } from 'lit/directives/keyed.js';
import { AutarkyType, DataDto, sunsynkPowerFlowCardConfig } from '../types';
import { getDynamicStyles } from '../style';
import { localize } from '../localize/localize';
import { Utils } from '../helpers/utils';
import { icons } from '../helpers/icons';
import {
	UnitOfElectricalCurrent,
	UnitOfElectricPotential,
	UnitOfEnergy,
	UnitOfPower,
	validGridDisconnected,
} from '../const';
import { renderPath } from '../helpers/render-path';
import { renderCircle } from '../helpers/render-circle';
import { renderIcon } from '../helpers/render-icon';
import { createTextWithPopup, renderText } from '../helpers/text-utils';

const formatPower = (
	watts: number,
	autoScale: boolean,
	decimals: number,
	showAbsolute: boolean = false,
): string => {
	const val = showAbsolute ? Math.abs(watts) : watts;
	if (autoScale) {
		return `${Utils.convertValue(val, decimals) || '0 W'}`;
	}
	return `${Math.round(val)} ${UnitOfPower.WATT}`;
};

const renderContactor = (
	id: string,
	x: number,
	y: number,
	onEcoflow: boolean,
	isBypass: boolean,
	ncColor: string,
	noColor: string,
	captionPrefix: string,
	popupEntity: string | undefined,
) => {
	// Box: width=52, height=38; NC terminal at y+8, NO terminal at y+28, Common at y+18
	const activeColor = onEcoflow ? noColor : ncColor;
	const ncY = y + 9;
	const noY = y + 29;
	const comY = y + 19;
	const termLeftX = x + 11;
	const comRightX = x + 43;
	const bladeTargetY = onEcoflow ? noY : ncY;
	const stateSuffix = onEcoflow
		? isBypass
			? 'NO · BYPASS'
			: 'NO · ECOFLOW'
		: 'NC · RETE';

	const content = svg`
		<g id="${id}" style="cursor: ${popupEntity ? 'pointer' : 'default'};">
			<rect
				x="${x}"
				y="${y}"
				width="52"
				height="38"
				rx="6"
				ry="6"
				fill="rgba(127, 127, 127, 0.08)"
				stroke="${activeColor}"
				stroke-width="1.3"
				pointer-events="all"
			/>
			<!-- Internal terminal stubs -->
			<line x1="${x}" y1="${ncY}" x2="${termLeftX}" y2="${ncY}" stroke="${ncColor}" stroke-width="1.5" />
			<line x1="${x}" y1="${noY}" x2="${termLeftX}" y2="${noY}" stroke="${noColor}" stroke-width="1.5" />
			<line x1="${comRightX}" y1="${comY}" x2="${x + 52}" y2="${comY}" stroke="${activeColor}" stroke-width="1.5" />

			<!-- NC / NO labels -->
			<text x="${x + 15}" y="${ncY - 4.5}" style="font-size: 6px; font-weight: 600;" class="left-align" fill="${onEcoflow ? '#888888' : ncColor}">NC</text>
			<text x="${x + 15}" y="${noY + 6.5}" style="font-size: 6px; font-weight: 600;" class="left-align" fill="${onEcoflow ? noColor : '#888888'}">NO</text>

			<!-- Moving contactor blade -->
			<line
				x1="${comRightX}"
				y1="${comY}"
				x2="${termLeftX + 1.5}"
				y2="${bladeTargetY}"
				stroke="${activeColor}"
				stroke-width="2.4"
				stroke-linecap="round"
			/>

			<!-- Contact points -->
			<circle cx="${termLeftX}" cy="${ncY}" r="2.5" fill="${onEcoflow ? 'none' : ncColor}" stroke="${ncColor}" stroke-width="1.2" />
			<circle cx="${termLeftX}" cy="${noY}" r="2.5" fill="${onEcoflow ? noColor : 'none'}" stroke="${noColor}" stroke-width="1.2" />
			<circle cx="${comRightX}" cy="${comY}" r="2.5" fill="${activeColor}" />

			<!-- Contactor caption -->
			<text x="${x + 26}" y="${y + 46}" style="font-size: 7.5px; font-weight: 500;" fill="${activeColor}">
				${captionPrefix ? `${captionPrefix}: ${stateSuffix}` : stateSuffix}
			</text>
		</g>
	`;

	if (popupEntity && popupEntity !== 'none') {
		return svg`<a href="#" @click=${(e: Event) => Utils.handlePopup(e, popupEntity)}>${content}</a>`;
	}
	return content;
};

export const dualCard = (
	config: sunsynkPowerFlowCardConfig,
	inverterImg: string,
	data: DataDto,
) => {
	const isCompact = data.compactMode || config.cardstyle === 'lite';
	const {
		decimalPlaces,
		decimalPlacesEnergy,
		largeFont,
		minLineWidth,
		inverterColour,
		batteryColour,
		gridColour,
		loadColour,
		auxDynamicColour,
		auxOffColour,
		totalGridPower,
		batteryPower,
		essentialPower,
		auxPower,
		showAux,
		durationCur,
	} = data;

	const rawSolarColour = Utils.toHexColor(config.solar?.colour || '#ffa500');
	const idleGrey = '#7a7a7a';
	const solarThreshold = Utils.toNum(config.solar?.off_threshold ?? 5, 0);
	const loadThreshold = Utils.toNum(config.load?.off_threshold ?? 2, 0);
	const gridThreshold = Utils.toNum(config.grid?.off_threshold ?? 5, 0);

	const pv1Active = data.pv1PowerWatts > solarThreshold;
	const pv2Active = data.pv2PowerWatts > solarThreshold;
	const pv3Active = data.pv3PowerWatts > solarThreshold;
	const efPvActive = (data.ecoflowPvPower ?? 0) > solarThreshold;

	const pv1Col = pv1Active ? rawSolarColour : idleGrey;
	const pv2Col = pv2Active ? rawSolarColour : idleGrey;
	const pv3Col = pv3Active ? rawSolarColour : idleGrey;
	const efPvCol = efPvActive ? rawSolarColour : idleGrey;
	const headerSolarCol = data.totalPV > solarThreshold ? rawSolarColour : idleGrey;

	const inv2Colour = data.inverter2Colour || '#38bdf8';
	const inv1Power = data.autoScaledInverterPower || 0;
	const inv1Active = inv1Power > solarThreshold;
	const inv1FlowCol = inv1Active ? inverterColour : idleGrey;

	const ecoflowAcIn = data.ecoflowAcInPower ?? 0;
	const ecoflowAcCharge = data.ecoflowAcChargePower ?? 0;
	const ecoflowBypass = data.ecoflowBypassPower ?? 0;
	const ecoflowAcOut = data.ecoflowAcOutPower ?? 0;
	const ecoflowAcOutOn = Boolean(data.ecoflowAcOutOn);
	const ecoflowAcPlugged = data.ecoflowAcPlugged !== false;
	const isBypass = Boolean(data.isBypassActive);

	const preseOnEf = Boolean(data.contactorPreseOnEcoflow);
	const luciOnEf = Boolean(data.contactorLuciOnEcoflow);
	const preseWatts = data.presePowerWatts ?? 0;
	const luciWatts = data.luciPowerWatts ?? 0;
	const enelCasaWatts = data.enelCasaFeedPower ?? 0;
	const efOutFeedWatts = data.ecoflowOutFeedPower ?? 0;

	const isGridDisconnected = validGridDisconnected.includes(
		(data.gridStatus || 'on').toLowerCase(),
	);

	// Source color on Main AC Bus (Enel + SolarEdge)
	const busSupplyCol =
		inv1Active && totalGridPower <= 50 ? rawSolarColour : gridColour;

	// AC IN flow color (Solar orange if fed by SolarEdge surplus, else Grid blue)
	const acInActive = ecoflowAcIn > 10;
	const acInCol = !ecoflowAcPlugged
		? '#ef4444'
		: acInActive
			? inv1Power > ecoflowAcIn * 0.6 && totalGridPower <= 100
				? rawSolarColour
				: gridColour
			: idleGrey;

	// EcoFlow AC OUT flow color (Amber/Cyan in Bypass, Solar orange if EcoFlow PV covers it, else Battery green / Inv2 cyan)
	const efOutSourceCol = !ecoflowAcOutOn
		? idleGrey
		: isBypass
			? '#f59e0b'
			: (data.ecoflowPvPower ?? 0) >= Math.max(ecoflowAcOut, 20)
				? rawSolarColour
				: batteryPower > 15
					? batteryColour
					: inv2Colour;

	const enelCasaCol = enelCasaWatts > loadThreshold ? busSupplyCol : idleGrey;
	const preseActiveCol =
		preseWatts > loadThreshold
			? preseOnEf
				? efOutSourceCol
				: busSupplyCol
			: idleGrey;
	const luciActiveCol =
		luciWatts > loadThreshold
			? luciOnEf
				? efOutSourceCol
				: busSupplyCol
			: idleGrey;

	// Battery flow color & direction
	// Positive batteryPower = Discharging (Battery -> EcoFlow), Negative = Charging (EcoFlow -> Battery)
	const batDischarging = config.battery.invert_flow
		? batteryPower < -10
		: batteryPower > 10;
	const batCharging = config.battery.invert_flow
		? batteryPower > 10
		: batteryPower < -10;
	const batFlowCol =
		batDischarging || batCharging
			? batCharging && efPvActive && ecoflowAcCharge <= 20
				? rawSolarColour
				: batteryColour
			: idleGrey;

	const powerFontClass = `${largeFont !== true ? 'st14' : 'st4'} st8`;
	const solarAuto = config.solar?.auto_scale ?? true;
	const loadAuto = config.load?.auto_scale ?? true;
	const gridAuto = config.grid?.auto_scale ?? true;
	const batAuto = config.battery?.auto_scale ?? true;
	const invAuto = config.inverter?.auto_scale ?? true;

	const inv1PowerEntity =
		config.entities.inverter_power_175 &&
		config.entities.inverter_power_175 !== 'none'
			? config.entities.inverter_power_175
			: config.entities.pv1_power_186;

	const acInEntity =
		config.entities.ecoflow_ac_in_power ||
		config.entities.ecoflow_ac_charge_power ||
		config.entities.nonessential_power;

	const acOutSwitchEntity = config.entities.ecoflow_ac_out_switch;
	const acOutPowerEntity =
		config.entities.ecoflow_ac_out_power || acOutSwitchEntity;
	const preseSwitchEntity = config.entities.contactor_prese_switch;
	const luciSwitchEntity =
		config.entities.contactor_luci_switch || acOutSwitchEntity;

	// AC IN sub-label showing Charge vs Bypass split
	let acInSplitText = '';
	if (ecoflowBypass > 15 && ecoflowAcCharge > 15) {
		acInSplitText = `Ric ${formatPower(ecoflowAcCharge, true, 1)} · Byp ${formatPower(ecoflowBypass, true, 1)}`;
	} else if (ecoflowBypass > 15) {
		acInSplitText = `Bypass: ${formatPower(ecoflowBypass, true, decimalPlaces)}`;
	} else if (ecoflowAcCharge > 15) {
		acInSplitText = `Ricarica: ${formatPower(ecoflowAcCharge, true, decimalPlaces)}`;
	}

	const titleKey = config.title
		? `${config.title}|${config.title_colour ?? ''}|${config.title_size ?? ''}`
		: 'no-title';
	const titleTemplate = config.title
		? cache(
				keyed(
					titleKey,
					html`<h1
						style="text-align: center; color: ${config.title_colour ||
						'inherit'}; font-size: ${config.title_size || '24px'}; margin: 4px 0;"
					>
						${config.title}
					</h1>`,
				),
			)
		: '';

	const displayMode = config.solar?.display_mode || 1;
	const showDailySolar = Boolean(config.solar?.show_daily) && !isCompact;
	const showDailyBat = Boolean(config.battery?.show_daily) && !isCompact;
	const showDailyLoad = Boolean(config.load?.show_daily) && !isCompact;
	const showDailyGridBuy = Boolean(config.grid?.show_daily_buy) && !isCompact;
	const showDailyGridSell = Boolean(config.grid?.show_daily_sell) && !isCompact;
	const showDailyAux = Boolean(config.load?.show_daily_aux) && !isCompact;
	const showEfficiency = [2, 3].includes(config.solar?.efficiency ?? 0) && !isCompact;

	const dotRadius = (lw: number) =>
		Math.min(2 + (lw || 1) + Math.max(minLineWidth - 2, 0), 6.5);

	return html`
		<ha-card>
			${getDynamicStyles(data)}
			<style>
				.dual-prese-icon {
					color: ${preseActiveCol} !important;
					--mdc-icon-size: 26px;
				}
				.dual-luci-icon {
					color: ${luciActiveCol} !important;
					--mdc-icon-size: 26px;
				}
				.dual-aux-icon {
					color: ${data.auxStatus === 'on' || data.auxStatus === '1'
						? auxDynamicColour
						: auxOffColour} !important;
					--mdc-icon-size: 46px;
				}
				.dual-micro {
					font-size: 7.5px;
					font-weight: 600;
				}
			</style>
			<div class="container card">
				${titleTemplate}
				<svg
					viewBox="0 0 525 442"
					preserveAspectRatio="xMidYMid meet"
					height="${data.cardHeight}"
					width="${data.cardWidth}"
					xmlns="http://www.w3.org/2000/svg"
					xmlns:xlink="http://www.w3.org/1999/xlink"
				>
					<!-- ========================================================= -->
					<!-- 1. TOP HEADER: TOTAL SOLAR + FORECAST & WALLBOX (ON-GRID) -->
					<!-- ========================================================= -->
					<g id="DualHeader" display="${config.show_solar ? 'inline' : 'none'}">
						<svg
							xmlns="http://www.w3.org/2000/svg"
							x="10"
							y="3"
							width="34"
							height="34"
							viewBox="0 0 24 24"
						>
							<path fill="${headerSolarCol}" d="${icons.sun}" />
						</svg>
						${createTextWithPopup(
							'dual_env_temp',
							11,
							41,
							Boolean(
								config.entities?.environment_temp &&
									data.stateEnvironmentTemp.isValid(),
							),
							'st3 left-align',
							headerSolarCol,
							`${data.stateEnvironmentTemp.toNum(1)}°`,
							(e) => Utils.handlePopup(e, config.entities.environment_temp),
						)}
						${createTextWithPopup(
							'dual_daily_solar_val',
							48,
							16,
							showDailySolar && data.stateDayPVEnergy.isValid(),
							'st10 left-align',
							headerSolarCol,
							displayMode === 2 && data.remainingSolar
								? `${data.stateDayPVEnergy.toPowerString(true, decimalPlacesEnergy)} / ${data.remainingSolar}`
								: displayMode === 3 && data.totalSolarGeneration
									? `${data.stateDayPVEnergy.toPowerString(true, decimalPlacesEnergy)} / ${data.totalSolarGeneration}`
									: data.stateDayPVEnergy.toPowerString(true, decimalPlacesEnergy),
							(e) => Utils.handlePopup(e, config.entities.day_pv_energy_108),
						)}
						${renderText(
							'dual_daily_solar_lbl',
							48,
							29,
							showDailySolar,
							'st3 left-align',
							headerSolarCol,
							config.solar.custom_label ||
								(displayMode === 2
									? localize('common.daily_solar_left')
									: displayMode === 3
										? localize('common.total_solar_generation')
										: localize('common.daily_solar')),
						)}
					</g>

					<!-- WALLBOX (ON-GRID AUX, UPSTREAM OF CONTACTORS) -->
					<g id="DualWallbox" display="${showAux ? 'inline' : 'none'}">
						${createTextWithPopup(
							'dual_aux_daily_val',
							286,
							15,
							showDailyAux && data.stateDayAuxEnergy.isValid(),
							'st10 left-align',
							auxDynamicColour,
							data.stateDayAuxEnergy.toPowerString(true, decimalPlacesEnergy),
							(e) => Utils.handlePopup(e, config.entities.day_aux_energy),
						)}
						${renderText(
							'dual_aux_daily_lbl',
							286,
							27,
							showDailyAux,
							'st3 left-align',
							auxDynamicColour,
							config.load.aux_daily_name || localize('common.daily_aux'),
						)}
						<rect
							x="286"
							y="34"
							width="68"
							height="27"
							rx="4.5"
							ry="4.5"
							fill="none"
							stroke="${auxDynamicColour}"
							pointer-events="all"
						/>
						${createTextWithPopup(
							'dual_aux_power',
							320,
							48,
							true,
							powerFontClass,
							auxDynamicColour,
							formatPower(auxPower, loadAuto, decimalPlaces, config.load?.show_absolute_aux),
							(e) => Utils.handlePopup(e, config.entities.aux_power_166),
						)}
						<svg id="aux1-flow">
							${renderPath(
								'aux-bus-line',
								'M 270 84 L 270 55 Q 270 47.5 277.5 47.5 L 286 47.5',
								showAux,
								auxDynamicColour,
								data.auxLineWidth,
							)}
							${renderCircle(
								'aux-bus-dot',
								dotRadius(data.auxLineWidth),
								auxPower <= loadThreshold ? 'transparent' : auxDynamicColour,
								durationCur['aux'] || 4,
								'0;1',
								'#aux-bus-line',
							)}
						</svg>
						<svg id="aux-flow">
							${renderPath(
								'aux-icon-line',
								'M 354 47.5 L 452 47.5',
								showAux,
								auxDynamicColour,
								data.auxLineWidth,
							)}
							${renderCircle(
								'aux-icon-dot',
								dotRadius(data.auxLineWidth),
								auxPower <= loadThreshold ? 'transparent' : auxDynamicColour,
								durationCur['aux'] || 4,
								'0;1',
								'#aux-icon-line',
							)}
						</svg>
						${createTextWithPopup(
							'dual_aux_extra',
							480,
							13,
							Boolean(
								config.entities?.aux_load1_extra &&
									data.stateAuxLoad1Extra.isValid(),
							),
							'st3 st8',
							auxDynamicColour,
							`${Utils.formatNumberLocale(data.stateAuxLoad1Extra.toNum(1), 1)} ${data.stateAuxLoad1Extra.getUOM()}`,
							(e) => Utils.handlePopup(e, config.entities.aux_load1_extra),
						)}
						${renderIcon(
							config.entities.aux_connected_status,
							config.load.aux_type && config.load.aux_type !== 'default'
								? config.load.aux_type
								: 'mdi:ev-station',
							'dual-aux-icon',
							457,
							20,
							48,
							48,
							showAux,
						)}
						${renderText(
							'dual_aux_name',
							480,
							74,
							showAux,
							'st3 st8',
							data.auxStatus === 'on' || data.auxStatus === '1'
								? auxDynamicColour
								: auxOffColour,
							config.load.aux_name || 'Wallbox',
						)}
					</g>

					<!-- ========================================================= -->
					<!-- 2. INVERTER 1: SOLAREDGE ON-GRID (UPPER-LEFT)             -->
					<!-- ========================================================= -->
					<g id="DualInverter1">
						<!-- PV1 String (2.92 kWp) -->
						<g display="${config.show_solar ? 'inline' : 'none'}">
							<rect
								x="12"
								y="55"
								width="72"
								height="30"
								rx="4.5"
								ry="4.5"
								fill="none"
								stroke="${pv1Col}"
								pointer-events="all"
							/>
							${createTextWithPopup(
								'dual_pv1_power',
								48,
								70,
								data.statePV1Power.isValid(),
								powerFontClass,
								pv1Col,
								formatPower(data.pv1PowerWatts, solarAuto, decimalPlaces),
								(e) => Utils.handlePopup(e, config.entities.pv1_power_186),
							)}
							${renderText(
								'dual_pv1_name',
								12,
								94,
								true,
								'st3 st8 left-align',
								pv1Col,
								config.solar.pv1_name || 'PV1',
							)}
							${renderText(
								'dual_pv1_eff',
								12,
								105,
								showEfficiency,
								'st3 left-align',
								pv1Col,
								`${data.PV1Efficiency}%`,
							)}
							${createTextWithPopup(
								'dual_pv1_v',
								84,
								94,
								!isCompact &&
									Boolean(
										config.entities.pv1_voltage_109 &&
											config.entities.pv1_voltage_109 !== 'none' &&
											data.statePV1Voltage.isValid(),
									),
								'st3 right-align',
								pv1Col,
								`${Utils.formatNumberLocale(data.statePV1Voltage.toNum(1), 1)} ${UnitOfElectricPotential.VOLT}`,
								(e) => Utils.handlePopup(e, config.entities.pv1_voltage_109),
							)}
							${createTextWithPopup(
								'dual_pv1_a',
								84,
								105,
								!isCompact &&
									Boolean(
										config.entities.pv1_current_110 &&
											config.entities.pv1_current_110 !== 'none' &&
											data.statePV1Current.isValid(),
									),
								'st3 right-align',
								pv1Col,
								`${Utils.formatNumberLocale(data.statePV1Current.toNum(1), 1)} ${UnitOfElectricalCurrent.AMPERE}`,
								(e) => Utils.handlePopup(e, config.entities.pv1_current_110),
							)}
							<svg id="pv1-flow">
								${renderPath(
									'pv1-se-line',
									'M 84 70 L 116 70 Q 124 70 124 78 L 124 87',
									true,
									pv1Col,
									data.pv1LineWidth,
								)}
								${renderCircle(
									'pv1-se-dot',
									dotRadius(data.pv1LineWidth),
									!pv1Active ? 'transparent' : pv1Col,
									durationCur['pv1'] || 5,
									'0;1',
									'#pv1-se-line',
									config.solar.invert_flow === true,
								)}
							</svg>
						</g>

						<!-- SolarEdge Inverter Icon -->
						${data.genericInverterImage
							? svg`
								<svg xmlns="http://www.w3.org/2000/svg" x="103" y="86" width="42" height="58"
									viewBox="0 0 74 91" preserveAspectRatio="xMidYMid meet">
									<g transform="translate(0.000000,91.000000) scale(0.100000,-0.100000)"
										fill="${inverterColour}" stroke="none">
										<path d="${icons.inverter}" />
									</g>
								</svg>`
							: svg`
								<image x="103" y="86" width="42" height="56"
									href="${inverterImg}" preserveAspectRatio="xMidYMid meet" />`}

						${createTextWithPopup(
							'dual_se_temp',
							98,
							126,
							!isCompact &&
								Boolean(
									config.entities?.dc_transformer_temp_90 &&
										data.stateDCTransformerTemp.isValid(),
								),
							'st3 right-align',
							inverterColour,
							`DC: ${Utils.formatNumberLocale(data.stateDCTransformerTemp.toNum(1), 1)}°`,
							(e) =>
								Utils.handlePopup(e, config.entities.dc_transformer_temp_90),
						)}

						<!-- SolarEdge Status + Brand Label -->
						<circle
							cx="106"
							cy="151"
							r="3.3"
							fill="${data.inverterStateColour || 'blue'}"
						/>
						${createTextWithPopup(
							'dual_inv1_status',
							113,
							152,
							true,
							'st3 st8 left-align',
							inverterColour,
							`${data.inverter1Name || 'SolarEdge'}${data.inverterStateMsg ? ` · ${data.inverterStateMsg}` : ''}`,
							(e) => Utils.handlePopup(e, config.entities.inverter_status_59),
						)}

						<!-- SolarEdge AC Output Box -->
						<line
							x1="144"
							y1="113"
							x2="156"
							y2="113"
							stroke="${inv1FlowCol}"
							stroke-width="${data.inv1LineWidth || minLineWidth}"
						/>
						<rect
							x="156"
							y="91"
							width="66"
							height="44"
							rx="6.5"
							ry="6.5"
							fill="none"
							stroke="${inverterColour}"
							pointer-events="all"
						/>
						${createTextWithPopup(
							'dual_inv1_power',
							189,
							105,
							true,
							powerFontClass,
							inverterColour,
							formatPower(inv1Power, invAuto, decimalPlaces),
							(e) => Utils.handlePopup(e, inv1PowerEntity),
						)}
						${createTextWithPopup(
							'dual_inv1_curr',
							189,
							123,
							Boolean(
								config.entities.inverter_current_164 &&
									config.entities.inverter_current_164 !== 'none',
							),
							powerFontClass,
							inverterColour,
							`${Utils.formatNumberLocale(data.inverterCurrent, 1)} ${UnitOfElectricalCurrent.AMPERE}`,
							(e) => Utils.handlePopup(e, config.entities.inverter_current_164),
						)}

						<!-- SolarEdge -> Main AC Bus Animated Flow -->
						<svg id="inv1-flow">
							${renderPath(
								'inv1-bus-line',
								'M 222 113 L 236 113',
								true,
								inv1FlowCol,
								data.inv1LineWidth || minLineWidth,
							)}
							${renderCircle(
								'inv1-bus-dot',
								dotRadius(data.inv1LineWidth || minLineWidth),
								!inv1Active ? 'transparent' : inverterColour,
								durationCur['inv1'] || durationCur['solar'] || 4,
								'0;1',
								'#inv1-bus-line',
							)}
						</svg>
					</g>

					<!-- ========================================================= -->
					<!-- 3. MAIN AC BUS BOX (QUADRO PRINCIPALE ENEL + SOLAREDGE)   -->
					<!-- ========================================================= -->
					<g id="DualMainBus">
						<rect
							x="236"
							y="84"
							width="68"
							height="58"
							rx="9"
							ry="9"
							fill="none"
							stroke="${gridColour}"
							pointer-events="all"
						/>
						${createTextWithPopup(
							'dual_bus_v',
							270,
							98,
							true,
							powerFontClass,
							gridColour,
							`${Utils.formatNumberLocale(data.busVoltage ?? data.inverterVoltage, 1)} ${UnitOfElectricPotential.VOLT}`,
							(e) =>
								Utils.handlePopup(
									e,
									data.busVoltageEntity || config.entities.inverter_voltage_154,
								),
						)}
						${createTextWithPopup(
							'dual_bus_hz',
							270,
							113,
							true,
							powerFontClass,
							gridColour,
							`${Utils.formatNumberLocale(data.loadFrequency, 2)} Hz`,
							(e) => Utils.handlePopup(e, config.entities.load_frequency_192),
						)}
						${createTextWithPopup(
							'dual_bus_w',
							270,
							129,
							true,
							powerFontClass,
							gridColour,
							formatPower(
								totalGridPower,
								gridAuto,
								decimalPlaces,
								config.grid?.show_absolute,
							),
							(e) =>
								Utils.handlePopup(
									e,
									config.entities.grid_power_169 ||
										config.entities.grid_ct_power_172,
								),
						)}
					</g>

					<!-- ========================================================= -->
					<!-- 4. INVERTER 2: ECOFLOW DELTA PRO 3 (HYBRID / OFF-GRID)    -->
					<!-- ========================================================= -->
					<g id="DualInverter2">
						<!-- PV2 (HV 1.25 kWp) & PV3 (LV 1.23 kWp) directly into EcoFlow -->
						<g display="${config.show_solar && config.solar.mppts >= 2 ? 'inline' : 'none'}">
							<rect
								x="12"
								y="182"
								width="72"
								height="28"
								rx="4.5"
								ry="4.5"
								fill="none"
								stroke="${pv2Col}"
								pointer-events="all"
							/>
							${createTextWithPopup(
								'dual_pv2_power',
								48,
								196,
								data.statePV2Power.isValid(),
								powerFontClass,
								pv2Col,
								formatPower(data.pv2PowerWatts, solarAuto, decimalPlaces),
								(e) => Utils.handlePopup(e, config.entities.pv2_power_187),
							)}
							${renderText(
								'dual_pv2_name',
								12,
								219,
								true,
								'st3 st8 left-align',
								pv2Col,
								config.solar.pv2_name || 'PV2 HV',
							)}
							${renderText(
								'dual_pv2_eff',
								84,
								219,
								showEfficiency,
								'st3 right-align',
								pv2Col,
								`${data.PV2Efficiency}%`,
							)}
							<svg id="pv2-flow">
								${renderPath(
									'pv2-ef-line',
									'M 84 196 L 90 196 Q 95 196 95 201 L 95 234',
									true,
									pv2Col,
									data.pv2LineWidth,
								)}
								${renderCircle(
									'pv2-ef-dot',
									dotRadius(data.pv2LineWidth),
									!pv2Active ? 'transparent' : pv2Col,
									durationCur['pv2'] || 5,
									'0;1',
									'#pv2-ef-line',
								)}
							</svg>
						</g>

						<g display="${config.show_solar && config.solar.mppts >= 3 ? 'inline' : 'none'}">
							<rect
								x="12"
								y="234"
								width="72"
								height="28"
								rx="4.5"
								ry="4.5"
								fill="none"
								stroke="${pv3Col}"
								pointer-events="all"
							/>
							${createTextWithPopup(
								'dual_pv3_power',
								48,
								248,
								data.statePV3Power.isValid(),
								powerFontClass,
								pv3Col,
								formatPower(data.pv3PowerWatts, solarAuto, decimalPlaces),
								(e) => Utils.handlePopup(e, config.entities.pv3_power_188),
							)}
							${renderText(
								'dual_pv3_name',
								12,
								271,
								true,
								'st3 st8 left-align',
								pv3Col,
								config.solar.pv3_name || 'PV3 LV',
							)}
							${renderText(
								'dual_pv3_eff',
								84,
								271,
								showEfficiency,
								'st3 right-align',
								pv3Col,
								`${data.PV3Efficiency}%`,
							)}
							<svg id="pv3-flow">
								${renderPath(
									'pv3-ef-line',
									'M 84 248 L 90 248 Q 95 248 95 243 L 95 234',
									true,
									pv3Col,
									data.pv3LineWidth,
								)}
								${renderCircle(
									'pv3-ef-dot',
									dotRadius(data.pv3LineWidth),
									!pv3Active ? 'transparent' : pv3Col,
									durationCur['pv3'] || 5,
									'0;1',
									'#pv3-ef-line',
								)}
							</svg>
						</g>

						<!-- Combined EcoFlow DC PV Trunk into EcoFlow Left -->
						<g display="${config.show_solar && config.solar.mppts >= 2 ? 'inline' : 'none'}">
							<svg id="efPv-flow">
								${renderPath(
									'pvef-trunk-line',
									'M 95 234 L 108 234',
									true,
									efPvCol,
									data.ecoflowPvLineWidth || minLineWidth,
								)}
								${renderCircle(
									'pvef-trunk-dot',
									dotRadius(data.ecoflowPvLineWidth || minLineWidth),
									!efPvActive ? 'transparent' : efPvCol,
									durationCur['efPv'] || durationCur['pv2'] || 4,
									'0;1',
									'#pvef-trunk-line',
								)}
							</svg>
						</g>

						<!-- EcoFlow AC IN Branch (Main AC Bus -> Presa EcoFlow -> EcoFlow IN) -->
						<svg id="efAcIn-flow">
							${renderPath(
								'ef-acin-bus-line',
								'M 254 142 L 254 172 Q 254 180 246 180 L 222 180',
								true,
								acInCol,
								data.ecoflowAcInLineWidth || minLineWidth,
							)}
							${renderCircle(
								'ef-acin-bus-dot',
								dotRadius(data.ecoflowAcInLineWidth || minLineWidth),
								!acInActive ? 'transparent' : acInCol,
								durationCur['efAcIn'] || durationCur['ne'] || 4,
								'0;1',
								'#ef-acin-bus-line',
							)}
							${renderPath(
								'ef-acin-dev-line',
								'M 156 180 L 136 180 Q 128 180 128 188 L 128 206',
								true,
								acInCol,
								data.ecoflowAcInLineWidth || minLineWidth,
							)}
							${renderCircle(
								'ef-acin-dev-dot',
								dotRadius(data.ecoflowAcInLineWidth || minLineWidth),
								!acInActive ? 'transparent' : acInCol,
								durationCur['efAcIn'] || durationCur['ne'] || 4,
								'0;1',
								'#ef-acin-dev-line',
							)}
						</svg>

						<!-- AC IN Plug Status Badge -->
						<a
							href="#"
							@click=${(e: Event) =>
								Utils.handlePopup(
									e,
									config.entities.ecoflow_ac_plugged || acInEntity,
								)}
						>
							<circle
								cx="161"
								cy="158"
								r="3"
								fill="${ecoflowAcPlugged ? '#22c55e' : '#ef4444'}"
							/>
							<text
								x="167"
								y="159"
								style="font-size: 7.5px; font-weight: 600;"
								class="left-align"
								fill="${ecoflowAcPlugged ? acInCol : '#ef4444'}"
							>
								${config.inverter2?.ac_in_name || 'AC IN'} ${ecoflowAcPlugged ? '230V' : 'OFF!'}
							</text>
						</a>

						<!-- AC IN Power Box -->
						<rect
							x="156"
							y="166"
							width="66"
							height="28"
							rx="4.5"
							ry="4.5"
							fill="none"
							stroke="${acInCol}"
							stroke-dasharray="${ecoflowAcPlugged ? 'none' : '3,2'}"
							pointer-events="all"
						/>
						${createTextWithPopup(
							'dual_ef_acin_power',
							189,
							180,
							true,
							powerFontClass,
							acInCol,
							formatPower(ecoflowAcIn, gridAuto, decimalPlaces),
							(e) => Utils.handlePopup(e, acInEntity),
						)}
						${renderText(
							'dual_ef_acin_split',
							195,
							205.5,
							Boolean(acInSplitText),
							'dual-micro',
							isBypass ? '#f59e0b' : acInCol,
							acInSplitText,
						)}

						<!-- EcoFlow Delta Pro 3 Unit Vector Icon (with internal Bypass bridge!) -->
						<g id="EcoFlowUnit">
							<rect
								x="108"
								y="206"
								width="40"
								height="56"
								rx="7"
								ry="7"
								fill="${inv2Colour}"
								fill-opacity="0.16"
								stroke="${inv2Colour}"
								stroke-width="1.8"
							/>
							<!-- EcoFlow LCD screen bar -->
							<rect
								x="114"
								y="213"
								width="28"
								height="9"
								rx="2"
								ry="2"
								fill="${inv2Colour}"
								fill-opacity="0.85"
							/>
							<!-- EcoFlow wheel/base accents -->
							<rect x="112" y="254" width="8" height="4" rx="1.5" fill="${inv2Colour}" />
							<rect x="136" y="254" width="8" height="4" rx="1.5" fill="${inv2Colour}" />
							<!-- AC / DC symbol inside EcoFlow -->
							<circle
								cx="128"
								cy="238"
								r="9.5"
								fill="none"
								stroke="${isBypass ? '#f59e0b' : inv2Colour}"
								stroke-width="1.4"
							/>
							<path
								d="M 123 238 Q 125.5 234 128 238 T 133 238"
								fill="none"
								stroke="${isBypass ? '#f59e0b' : inv2Colour}"
								stroke-width="1.5"
							/>
							<!-- Internal Glowing Bypass Arc (Top IN -> Right OUT) when Bypass is active -->
							<g display="${isBypass ? 'inline' : 'none'}">
								<path
									id="ef-internal-bypass"
									d="M 128 206 Q 128 235 148 235"
									fill="none"
									stroke="#f59e0b"
									stroke-width="2.2"
									stroke-dasharray="3,2"
								/>
								${renderCircle(
									'ef-bypass-dot',
									3.2,
									'#f59e0b',
									2.2,
									'0;1',
									'#ef-internal-bypass',
								)}
							</g>
						</g>

						<!-- EcoFlow AC OUT Box -->
						<line
							x1="148"
							y1="235"
							x2="162"
							y2="235"
							stroke="${efOutSourceCol}"
							stroke-width="${data.ecoflowAcOutLineWidth || minLineWidth}"
						/>
						<a
							href="#"
							@click=${(e: Event) => Utils.handlePopup(e, acOutSwitchEntity || acOutPowerEntity)}
						>
							<rect
								x="162"
								y="217"
								width="66"
								height="35"
								rx="5.5"
								ry="5.5"
								fill="none"
								stroke="${ecoflowAcOutOn ? efOutSourceCol : idleGrey}"
								pointer-events="all"
							/>
							<text
								x="195"
								y="230"
								class="${powerFontClass}"
								fill="${ecoflowAcOutOn ? efOutSourceCol : idleGrey}"
							>
								${formatPower(ecoflowAcOut, loadAuto, decimalPlaces)}
							</text>
							<text
								x="195"
								y="244"
								style="font-size: 7.2px; font-weight: 600;"
								fill="${ecoflowAcOutOn ? efOutSourceCol : idleGrey}"
							>
								${config.inverter2?.ac_out_name || 'AC OUT'} ${ecoflowAcOutOn ? 'ON' : 'OFF'}
							</text>
						</a>

						<!-- EcoFlow Brand + Operating Mode Status -->
						<circle
							cx="164"
							cy="264"
							r="3.5"
							fill="${data.ecoflowModeColour || '#3b82f6'}"
						/>
						<a
							href="#"
							@click=${(e: Event) => Utils.handlePopup(e, acOutSwitchEntity)}
						>
							<text
								x="171"
								y="265"
								class="st3 st8 left-align"
								fill="${inv2Colour}"
							>
								${data.inverter2Name || 'EcoFlow DP3'} · ${data.ecoflowModeLabel || 'Standby'}
							</text>
						</a>
					</g>

					<!-- ========================================================= -->
					<!-- 5. BATTERY (CONNECTED DIRECTLY TO ECOFLOW DELTA PRO 3)    -->
					<!-- ========================================================= -->
					<g id="DualBattery" display="${config.show_battery ? 'inline' : 'none'}">
						<!-- Daily Charge / Discharge -->
						${createTextWithPopup(
							'dual_bat_chg_daily',
							12,
							299,
							showDailyBat && data.stateDayBatteryCharge.isValid(),
							'st10 left-align',
							batteryColour,
							data.stateDayBatteryCharge.toPowerString(true, decimalPlacesEnergy),
							(e) => Utils.handlePopup(e, config.entities.day_battery_charge_70),
						)}
						${renderText(
							'dual_bat_chg_lbl',
							12,
							311,
							showDailyBat,
							'st3 left-align',
							batteryColour,
							config.battery.label_daily_chrg || localize('common.daily_charge'),
						)}
						${createTextWithPopup(
							'dual_bat_dis_daily',
							12,
							329,
							showDailyBat && data.stateDayBatteryDischarge.isValid(),
							'st10 left-align',
							batteryColour,
							data.stateDayBatteryDischarge.toPowerString(true, decimalPlacesEnergy),
							(e) =>
								Utils.handlePopup(e, config.entities.day_battery_discharge_71),
						)}
						${renderText(
							'dual_bat_dis_lbl',
							12,
							341,
							showDailyBat,
							'st3 left-align',
							batteryColour,
							config.battery.label_daily_dischrg ||
								localize('common.daily_discharge'),
						)}

						<!-- EcoFlow <-> Battery Animated Flow -->
						<svg id="battery-flow">
							${renderPath(
								'bat-ef-line',
								'M 122 262 L 122 352',
								true,
								batFlowCol,
								data.batLineWidth,
							)}
							${renderPath(
								'bat-box-tap',
								'M 122 346 L 54 346 Q 46 346 46 354 L 46 364',
								true,
								batFlowCol,
								data.batLineWidth,
							)}
							${renderCircle(
								'bat-dis-dot',
								dotRadius(data.batLineWidth),
								!batDischarging ? 'transparent' : batFlowCol,
								durationCur['battery'] || 4,
								'1;0',
								'#bat-ef-line',
							)}
							${renderCircle(
								'bat-chg-dot',
								dotRadius(data.batLineWidth),
								!batCharging ? 'transparent' : batFlowCol,
								durationCur['battery'] || 4,
								'0;1',
								'#bat-ef-line',
							)}
						</svg>

						<!-- Battery Power Box -->
						<rect
							x="12"
							y="364"
							width="68"
							height="48"
							rx="7"
							ry="7"
							fill="none"
							stroke="${batteryColour}"
							pointer-events="all"
						/>
						${createTextWithPopup(
							'dual_bat_curr',
							46,
							379,
							Boolean(
								config.entities.battery_current_191 &&
									config.entities.battery_current_191 !== 'none' &&
									data.stateBatteryCurrent.isValid(),
							),
							powerFontClass,
							batteryColour,
							`${Utils.formatNumberLocale(
								config.battery.show_absolute
									? Math.abs(data.stateBatteryCurrent.toNum(1))
									: data.stateBatteryCurrent.toNum(1),
								1,
							)} ${UnitOfElectricalCurrent.AMPERE}`,
							(e) => Utils.handlePopup(e, config.entities.battery_current_191),
						)}
						${createTextWithPopup(
							'dual_bat_power',
							46,
							config.entities.battery_current_191 &&
								config.entities.battery_current_191 !== 'none' &&
								data.stateBatteryCurrent.isValid()
								? 397
								: 388,
							true,
							powerFontClass,
							batteryColour,
							formatPower(
								batteryPower,
								batAuto,
								decimalPlaces,
								config.battery.show_absolute,
							),
							(e) => Utils.handlePopup(e, config.entities.battery_power_190),
						)}

						<!-- Battery Linear Gradient Bar Icon -->
						<svg
							xmlns="http://www.w3.org/2000/svg"
							x="87"
							y="350"
							width="70"
							height="70"
							preserveAspectRatio="none"
							viewBox="0 0 24 24"
						>
							<defs>
								<linearGradient id="dual-bLg" x1="0%" x2="0%" y1="100%" y2="0%">
									<stop offset="0%" stop-color="${batteryColour}" />
									<stop offset="100%" stop-color="${batteryColour}" />
								</linearGradient>
								<linearGradient id="dual-sLg" x1="0%" x2="0%" y1="100%" y2="0%">
									<stop offset="0%" stop-color="red" />
									<stop offset="100%" stop-color="${data.stopColour}" />
									<animate
										attributeName="${config.battery.animate ? 'y2' : 'none'}"
										dur="6s"
										values="100%; 0%"
										repeatCount="indefinite"
									/>
								</linearGradient>
							</defs>
							<path
								fill="${config.battery.dynamic_colour
									? 'url(#dual-bLg)'
									: batteryColour}"
								d="${config.battery.linear_gradient
									? data.battery0
									: data.batteryIcon}"
							/>
							<path
								fill="${config.battery.linear_gradient
									? 'url(#dual-sLg)'
									: batteryColour}"
								display="${!config.battery.linear_gradient ? 'none' : 'inline'}"
								d="${data.batteryCharge}"
							/>
						</svg>

						${createTextWithPopup(
							'dual_bat_temp',
							89,
							347,
							Boolean(
								config.entities?.battery_temp_182 &&
									data.stateBatteryTemp.isValid(),
							),
							'st3 left-align',
							batteryColour,
							`${Utils.formatNumberLocale(data.stateBatteryTemp.toNum(1), 1)}°`,
							(e) => Utils.handlePopup(e, config.entities.battery_temp_182),
						)}
						${renderText(
							'dual_bat_rem_kwh',
							122,
							426,
							Boolean(config.battery.show_remaining_energy),
							'remaining-energy',
							batteryColour,
							!config.battery.remaining_energy_to_shutdown
								? `${Utils.formatNumberLocale(
										Utils.toNum(
											(data.batteryEnergy *
												(data.stateBatterySoc.toNum() / 100)) /
												1000,
											2,
										),
										2,
									)} ${UnitOfEnergy.KILO_WATT_HOUR}`
								: `${Utils.formatNumberLocale(
										Utils.toNum(
											(data.batteryEnergy *
												Math.max(
													0,
													(data.stateBatterySoc.toNum() -
														data.batteryOneShutdown) /
														100,
												)) /
												1000,
											2,
										),
										2,
									)} ${UnitOfEnergy.KILO_WATT_HOUR}`,
						)}

						<!-- SoC | Backup Reserve + Runtime -->
						${createTextWithPopup(
							'dual_bat_soc',
							152,
							381,
							data.stateBatterySoc.isValid(),
							'st13 st8 left-align',
							batteryColour,
							!config.battery.hide_soc && config.battery?.shutdown_soc
								? `${data.stateBatterySoc.toNum(0)}% | ${data.batteryShutdown || 0}%`
								: `${data.stateBatterySoc.toNum(0)}%`,
							(e) => Utils.handlePopup(e, config.entities.battery_soc_184),
						)}
						${renderText(
							'dual_bat_dur',
							152,
							401,
							data.batteryEnergy > 0 && !data.isFloating && batteryPower !== 0,
							'st14 left-align',
							batteryColour,
							data.batteryDuration,
						)}
						${renderText(
							'dual_bat_eta',
							152,
							415,
							data.batteryEnergy > 0 && !data.isFloating && batteryPower !== 0,
							'st3 left-align',
							batteryColour,
							batDischarging
								? `${localize('common.runtime_to')} ${data.batteryCapacity}% @${data.formattedResultTime}`
								: `${localize('common.to')} ${data.batteryCapacity}% ${localize('common.charge')} @${data.formattedResultTime}`,
						)}

						<!-- Autosufficienza & Autoconsumo -->
						<g
							display="${data.enableAutarky !== AutarkyType.No && !isCompact
								? 'inline'
								: 'none'}"
						>
							${renderText(
								'dual_autarky_val',
								164,
								306,
								true,
								'st4 st8 left-align',
								inverterColour,
								`${data.enableAutarky === AutarkyType.Energy ? data.autarkyEnergy : data.autarkyPower}%`,
							)}
							${renderText(
								'dual_autarky_lbl',
								164,
								319,
								true,
								'st3 left-align',
								inverterColour,
								config.inverter.label_autarky || localize('common.autarky'),
							)}
							${renderText(
								'dual_ratio_val',
								215,
								306,
								true,
								'st4 st8 left-align',
								inverterColour,
								`${data.enableAutarky === AutarkyType.Energy ? data.ratioEnergy : data.ratioPower}%`,
							)}
							${renderText(
								'dual_ratio_lbl',
								215,
								319,
								true,
								'st3 left-align',
								inverterColour,
								config.inverter.label_ratio || localize('common.ratio'),
							)}
						</g>
					</g>

					<!-- ========================================================= -->
					<!-- 6. CASA SUMMARY + DUAL CONTACTORS (PRESE & LUCI)          -->
					<!-- ========================================================= -->
					<g id="DualCasaAndContactors">
						<!-- Casa Total Header -->
						${createTextWithPopup(
							'dual_casa_daily_val',
							340,
							82,
							showDailyLoad && data.stateDayLoadEnergy.isValid(),
							'st10 left-align',
							loadColour,
							data.stateDayLoadEnergy.toPowerString(true, decimalPlacesEnergy),
							(e) => Utils.handlePopup(e, config.entities.day_load_energy_84),
						)}
						${renderText(
							'dual_casa_daily_lbl',
							340,
							94,
							showDailyLoad,
							'st3 left-align',
							loadColour,
							config.load.label_daily_load || localize('common.daily_load'),
						)}
						<rect
							x="340"
							y="101"
							width="70"
							height="28"
							rx="4.5"
							ry="4.5"
							fill="none"
							stroke="${essentialPower > loadThreshold ? data.flowColour || loadColour : idleGrey}"
							pointer-events="all"
						/>
						${createTextWithPopup(
							'dual_casa_power',
							375,
							115,
							true,
							powerFontClass,
							loadColour,
							formatPower(essentialPower, loadAuto, decimalPlaces),
							(e) => Utils.handlePopup(e, config.entities.essential_power),
						)}
						<line
							x1="410"
							y1="115"
							x2="452"
							y2="115"
							stroke="${essentialPower > loadThreshold ? data.flowColour || loadColour : idleGrey}"
							stroke-width="1.8"
						/>
						<svg
							xmlns="http://www.w3.org/2000/svg"
							x="456"
							y="93"
							width="38"
							height="38"
							viewBox="0 0 24 24"
						>
							<path fill="${data.flowColour || loadColour}" d="${data.essIcon}" />
						</svg>
						${renderText(
							'dual_casa_name',
							475,
							138,
							true,
							'st3 st8',
							loadColour,
							config.load.essential_name || 'Casa',
						)}

						<!-- ENEL CASA FEEDER (Main Bus Right -> NC Terminals of Prese & Luci) -->
						<svg id="enelCasa-flow">
							${renderPath(
								'enel-nc-prese-path',
								'M 304 113 L 315 113 L 315 167 L 338 167',
								true,
								!preseOnEf && preseWatts > loadThreshold ? busSupplyCol : enelCasaCol,
								data.enelCasaLineWidth || minLineWidth,
							)}
							${renderCircle(
								'enel-nc-prese-dot',
								dotRadius(data.enelCasaLineWidth || minLineWidth),
								preseOnEf || preseWatts <= loadThreshold
									? 'transparent'
									: busSupplyCol,
								durationCur['prese'] || durationCur['enelCasa'] || 3.5,
								'0;1',
								'#enel-nc-prese-path',
							)}
							${renderPath(
								'enel-nc-luci-path',
								'M 304 113 L 315 113 L 315 231 L 338 231',
								true,
								!luciOnEf && luciWatts > loadThreshold ? busSupplyCol : idleGrey,
								data.enelCasaLineWidth || minLineWidth,
							)}
							${renderCircle(
								'enel-nc-luci-dot',
								dotRadius(data.enelCasaLineWidth || minLineWidth),
								luciOnEf || luciWatts <= loadThreshold
									? 'transparent'
									: busSupplyCol,
								durationCur['luci'] || durationCur['enelCasa'] || 3.5,
								'0;1',
								'#enel-nc-luci-path',
							)}
						</svg>

						<!-- ECOFLOW AC OUT FEEDER (EcoFlow AC OUT -> Bridge over Grid trunk -> NO Terminals of Prese & Luci) -->
						<svg id="efAcOut-flow">
							${renderPath(
								'ef-no-prese-path',
								'M 228 245 L 272 245 A 6 6 0 0 1 284 245 L 326 245 L 326 235.5 A 4.5 4.5 0 0 1 326 226.5 L 326 187 L 338 187',
								true,
								preseOnEf && preseWatts > loadThreshold
									? efOutSourceCol
									: ecoflowAcOutOn
										? efOutSourceCol
										: idleGrey,
								data.ecoflowAcOutLineWidth || minLineWidth,
							)}
							${renderCircle(
								'ef-no-prese-dot',
								dotRadius(data.ecoflowAcOutLineWidth || minLineWidth),
								!preseOnEf || preseWatts <= loadThreshold
									? 'transparent'
									: efOutSourceCol,
								durationCur['prese'] || durationCur['efAcOut'] || 3.5,
								'0;1',
								'#ef-no-prese-path',
							)}
							${renderPath(
								'ef-no-luci-path',
								'M 228 245 L 272 245 A 6 6 0 0 1 284 245 L 338 245',
								true,
								luciOnEf && luciWatts > loadThreshold
									? efOutSourceCol
									: ecoflowAcOutOn
										? efOutSourceCol
										: idleGrey,
								data.ecoflowAcOutLineWidth || minLineWidth,
							)}
							${renderCircle(
								'ef-no-luci-dot',
								dotRadius(data.ecoflowAcOutLineWidth || minLineWidth),
								!luciOnEf || luciWatts <= loadThreshold
									? 'transparent'
									: efOutSourceCol,
								durationCur['luci'] || durationCur['efAcOut'] || 3.5,
								'0;1',
								'#ef-no-luci-path',
							)}
						</svg>

						<!-- CONTATTORE PRESE (Shelly 2PM, NC on Enel / NO on EcoFlow) -->
						${renderContactor(
							'contactor-prese',
							338,
							158,
							preseOnEf,
							isBypass,
							busSupplyCol,
							efOutSourceCol === idleGrey ? inv2Colour : efOutSourceCol,
							config.inverter2?.prese_contactor_name ?? 'Shelly 2PM',
							preseSwitchEntity,
						)}

						<!-- PRESE LOAD BOX & ICON -->
						<svg id="prese-flow">
							${renderPath(
								'prese-out-line',
								'M 390 177 L 406 177',
								true,
								preseActiveCol,
								data.preseLineWidth || minLineWidth,
							)}
							${renderCircle(
								'prese-out-dot',
								dotRadius(data.preseLineWidth || minLineWidth),
								preseWatts <= loadThreshold ? 'transparent' : preseActiveCol,
								(durationCur['prese'] || 3.5) / 1.5,
								'0;1',
								'#prese-out-line',
							)}
						</svg>
						<rect
							x="406"
							y="162"
							width="66"
							height="30"
							rx="4.5"
							ry="4.5"
							fill="none"
							stroke="${preseActiveCol}"
							pointer-events="all"
						/>
						${createTextWithPopup(
							'dual_prese_power',
							439,
							177,
							true,
							powerFontClass,
							preseActiveCol,
							formatPower(preseWatts, loadAuto, decimalPlaces),
							(e) => Utils.handlePopup(e, config.entities.essential_load1),
						)}
						${renderText(
							'dual_prese_lbl',
							439,
							201,
							true,
							'st3 st8',
							preseActiveCol,
							config.load.load1_name || 'Prese',
						)}
						${renderIcon(
							config.entities.essential_load1,
							config.load.load1_icon && config.load.load1_icon !== 'default'
								? config.load.load1_icon
								: 'mdi:power-socket-it',
							'dual-prese-icon',
							477,
							164,
							28,
							28,
							true,
						)}

						<!-- CONTATTORE LUCI (Direct EcoFlow AC Excitation, NC on Enel / NO on EcoFlow) -->
						${renderContactor(
							'contactor-luci',
							338,
							220,
							luciOnEf,
							isBypass,
							busSupplyCol,
							efOutSourceCol === idleGrey ? inv2Colour : efOutSourceCol,
							config.inverter2?.luci_contactor_name ?? 'AC Diretto',
							luciSwitchEntity,
						)}

						<!-- LUCI LOAD BOX & ICON -->
						<svg id="luci-flow">
							${renderPath(
								'luci-out-line',
								'M 390 239 L 406 239',
								true,
								luciActiveCol,
								data.luciLineWidth || minLineWidth,
							)}
							${renderCircle(
								'luci-out-dot',
								dotRadius(data.luciLineWidth || minLineWidth),
								luciWatts <= loadThreshold ? 'transparent' : luciActiveCol,
								(durationCur['luci'] || 3.5) / 1.5,
								'0;1',
								'#luci-out-line',
							)}
						</svg>
						<rect
							x="406"
							y="224"
							width="66"
							height="30"
							rx="4.5"
							ry="4.5"
							fill="none"
							stroke="${luciActiveCol}"
							pointer-events="all"
						/>
						${createTextWithPopup(
							'dual_luci_power',
							439,
							239,
							true,
							powerFontClass,
							luciActiveCol,
							formatPower(luciWatts, loadAuto, decimalPlaces),
							(e) => Utils.handlePopup(e, config.entities.essential_load2),
						)}
						${renderText(
							'dual_luci_lbl',
							439,
							263,
							true,
							'st3 st8',
							luciActiveCol,
							config.load.load2_name || 'Luci',
						)}
						${renderIcon(
							config.entities.essential_load2,
							config.load.load2_icon && config.load.load2_icon !== 'default'
								? config.load.load2_icon
								: 'mdi:home-lightbulb',
							'dual-luci-icon',
							477,
							226,
							28,
							28,
							true,
						)}
						${createTextWithPopup(
							'dual_luci_extra',
							491,
							263,
							Boolean(
								config.entities?.essential_load2_extra &&
									data.stateEssentialLoad2Extra.isValid(),
							),
							'st3 st8',
							luciActiveCol,
							`(${data.stateEssentialLoad2Extra.state})`,
							(e) =>
								Utils.handlePopup(e, config.entities.essential_load2_extra),
						)}
					</g>

					<!-- ========================================================= -->
					<!-- 7. RETE ENEL (BOTTOM-RIGHT, CONNECTED TO MAIN AC BUS)     -->
					<!-- ========================================================= -->
					<g id="DualGrid" display="${config.show_grid ? 'inline' : 'none'}">
						${createTextWithPopup(
							'dual_grid_sell_val',
							292,
							292,
							showDailyGridSell && data.stateDayGridExport.isValid(),
							'st10 left-align',
							gridColour,
							data.stateDayGridExport.toPowerString(true, decimalPlacesEnergy),
							(e) => Utils.handlePopup(e, config.entities.day_grid_export_77),
						)}
						${renderText(
							'dual_grid_sell_lbl',
							292,
							304,
							showDailyGridSell,
							'st3 left-align',
							gridColour,
							config.grid.label_daily_grid_sell ||
								localize('common.daily_grid_sell'),
						)}
						${createTextWithPopup(
							'dual_grid_buy_val',
							292,
							322,
							showDailyGridBuy && data.stateDayGridImport.isValid(),
							'st10 left-align',
							gridColour,
							data.stateDayGridImport.toPowerString(true, decimalPlacesEnergy),
							(e) => Utils.handlePopup(e, config.entities.day_grid_import_76),
						)}
						${renderText(
							'dual_grid_buy_lbl',
							292,
							334,
							showDailyGridBuy,
							'st3 left-align',
							gridColour,
							config.grid.label_daily_grid_buy ||
								localize('common.daily_grid_buy'),
						)}

						<!-- Main AC Bus <-> Grid Power Box Animated Trunk -->
						<svg id="grid-flow">
							${renderPath(
								'grid-main-line',
								'M 278 142 L 278 339 Q 278 347 286 347 L 424 347',
								true,
								isGridDisconnected ? data.gridOffColour : gridColour,
								data.gridLineWidth,
							)}
							${renderCircle(
								'grid-import-dot',
								dotRadius(data.gridLineWidth),
								totalGridPower <= gridThreshold || isGridDisconnected
									? 'transparent'
									: gridColour,
								durationCur['grid'] || 4,
								'1;0',
								'#grid-main-line',
								config.grid.invert_flow === true,
							)}
							${renderCircle(
								'grid-export-dot',
								dotRadius(data.gridLineWidth),
								totalGridPower >= -gridThreshold || isGridDisconnected
									? 'transparent'
									: gridColour,
								durationCur['grid'] || 4,
								'0;1',
								'#grid-main-line',
								config.grid.invert_flow === true,
							)}
						</svg>

						<!-- Grid Power Box -->
						<rect
							x="424"
							y="332"
							width="72"
							height="30"
							rx="4.5"
							ry="4.5"
							fill="none"
							stroke="${isGridDisconnected ? data.gridOffColour : gridColour}"
							pointer-events="all"
						/>
						${createTextWithPopup(
							'dual_grid_power',
							460,
							347,
							true,
							powerFontClass,
							isGridDisconnected ? data.gridOffColour : gridColour,
							formatPower(
								totalGridPower,
								gridAuto,
								decimalPlaces,
								config.grid?.show_absolute,
							),
							(e) => Utils.handlePopup(e, config.entities.grid_ct_power_172),
						)}

						<svg id="grid1-flow">
							${renderPath(
								'grid-pylon-line',
								'M 460 362 L 460 374',
								true,
								isGridDisconnected ? data.gridOffColour : gridColour,
								data.gridLineWidth,
							)}
							${renderCircle(
								'grid1-imp-dot',
								dotRadius(data.gridLineWidth),
								totalGridPower <= gridThreshold || isGridDisconnected
									? 'transparent'
									: gridColour,
								(durationCur['grid'] || 4) / 1.5,
								'1;0',
								'#grid-pylon-line',
								config.grid.invert_flow === true,
							)}
							${renderCircle(
								'grid1-exp-dot',
								dotRadius(data.gridLineWidth),
								totalGridPower >= -gridThreshold || isGridDisconnected
									? 'transparent'
									: gridColour,
								(durationCur['grid'] || 4) / 1.5,
								'0;1',
								'#grid-pylon-line',
								config.grid.invert_flow === true,
							)}
						</svg>

						<!-- Grid Pylon Icon -->
						<a
							href="#"
							@click=${(e: Event) =>
								Utils.handlePopup(e, config.entities.grid_connected_status_194)}
						>
							<svg
								xmlns="http://www.w3.org/2000/svg"
								x="432"
								y="372"
								width="56"
								height="56"
								viewBox="0 0 24 24"
							>
								<path
									fill="${isGridDisconnected ? data.gridOffColour : gridColour}"
									d="${isGridDisconnected
										? icons.gridOff
										: totalGridPower < -gridThreshold
											? icons.gridExport
											: icons.gridOn}"
								/>
							</svg>
						</a>
						${renderText(
							'dual_grid_name',
							460,
							434,
							true,
							'st3 st8',
							isGridDisconnected ? data.gridOffColour : gridColour,
							config.grid.grid_name || localize('common.grid_name'),
						)}
					</g>
				</svg>
			</div>
		</ha-card>
	`;
};
