export function duration(seconds: number | undefined): string {
	if (seconds === undefined) return 'unknown'
	return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
		.map((n) => String(n).padStart(2, '0'))
		.join(':')
}

export type TimerValues = {
	recording_time: string
	recording_time_seconds: number | 'unknown'
	recording_time_source: 'estimated' | 'idle' | 'unknown'
}

// Only an observed idle -> active edge establishes the start of a recording.
// A reconnect into REC cannot establish how long the camera has been rolling.
export class RecordingTimer {
	private last?: boolean
	private start?: number
	private tick?: NodeJS.Timeout
	constructor(
		private readonly publish: (values: TimerValues) => void,
		private readonly now: () => number = () => performance.now(),
	) {}
	observe(recording: boolean | undefined): TimerValues {
		if (recording !== true) {
			clearInterval(this.tick)
			this.tick = undefined
			this.start = undefined
		} else if (this.last === false) {
			this.start = this.now()
			this.tick = setInterval(() => this.publish(this.values()), 1000)
		}
		this.last = recording
		return this.values()
	}
	private values(): TimerValues {
		const seconds =
			this.start !== undefined ? Math.floor((this.now() - this.start) / 1000) : this.last === false ? 0 : undefined
		return {
			recording_time: (this.start === undefined ? '' : '~') + duration(seconds),
			recording_time_seconds: seconds ?? 'unknown',
			recording_time_source: this.start !== undefined ? 'estimated' : this.last === false ? 'idle' : 'unknown',
		}
	}
}
