// Sony movie routing, power and thermal enums. See docs/RESEARCH.md for
// cross-model evidence. Do not infer sources from menu switches or capacity.
export type Slot = 1 | 2 | 'both'
export type Telemetry = {
	slot: Slot | undefined
	power: 'battery' | 'dc' | 'poe' | 'external' | undefined
	thermal: 'normal' | 'warning' | 'overheating' | undefined
	slotRaw: number | undefined
	sourceRaw: number | undefined
	levelRaw: number | undefined
	heatRaw: number | undefined
}

export function telemetry(values: ReadonlyMap<number, number | undefined>, model?: string): Telemetry {
	const slotRaw = values.get(0xd160)
	const sourceRaw = values.get(0xd03a)
	const levelRaw = values.get(0xd20e)
	const heatRaw = values.get(0xd251)
	const supplied = levelRaw !== undefined && levelRaw >= 0x10000 && levelRaw <= 0x10005
	let power: Telemetry['power']
	if (sourceRaw === 1) power = 'dc'
	else if (sourceRaw === 3) power = 'poe'
	else if (supplied) power = 'external'
	else if (sourceRaw === 2) power = 'battery'
	else if (model === 'ILCE-7M4' && sourceRaw === undefined) {
		// Paired observations only. Do not extrapolate a bit mask or charging state.
		if (levelRaw === 15) power = 'external'
		else if (levelRaw === 7) power = 'battery'
	}
	return {
		slotRaw,
		sourceRaw,
		levelRaw,
		heatRaw,
		power,
		slot: slotRaw === 1 || slotRaw === 2 ? slotRaw : slotRaw === 0x101 ? 'both' : undefined,
		thermal: heatRaw === 0 ? 'normal' : heatRaw === 1 ? 'warning' : heatRaw === 2 ? 'overheating' : undefined,
	}
}
