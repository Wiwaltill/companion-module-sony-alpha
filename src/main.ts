import { isDeepStrictEqual } from 'node:util'
import { duration, RecordingTimer, type TimerValues } from './timer.js'
import {
	InstanceBase,
	InstanceStatus,
	type SomeCompanionConfigField,
	type CompanionPresetDefinitions,
} from '@companion-module/base'
import { Camera } from './camera.js'
import { Controller, type Options, type Command } from './controller.js'

type Config = Options & {
	monitorSlot?: string
	host: string
	name: string
	username: string
	fingerprint: string
	debug: boolean
	showRaw?: boolean
}
type Secrets = { password: string }
type Action = Command | 'connect' | 'disconnect' | 'reconnect' | 'refresh'
type Variables = TimerValues & {
	active_card_slot: number | string
	power_source: string
	external_power: boolean | string
	temperature_status: string
	temperature_warning: boolean | string
	overheating: boolean | string
	movie_slot_raw: number | string
	power_source_raw: number | string
	battery_level_raw: number | string
	temperature_raw: number | string
	battery_display: string
	remaining_slot: number | string
	remaining_time: string
	remaining_time_seconds: number | string
	card_slot_1_remaining_time: string
	card_slot_2_remaining_time: string
	card_slot_1_remaining_time_seconds: number | string
	card_slot_2_remaining_time_seconds: number | string
	connected: boolean
	connection_status: string
	camera_name: string
	camera_model: string
	camera_serial: string
	firmware_version: string
	ip_address: string
	last_update: string
	last_error: string
	recording: boolean | string
	recording_status: string
	recording_available: boolean
	recording_pending: boolean
	battery: number | string
	recording_raw: number | string
}
type Flag =
	| 'connected'
	| 'disconnected'
	| 'connecting'
	| 'ready'
	| 'active'
	| 'inactive'
	| 'unknown'
	| 'pending'
	| 'error'
	| 'confirm'
	| 'starting'
	| 'stopping'
	| 'idle'
	| 'slot1'
	| 'slot2'
	| 'dual'
	| 'external'
	| 'hot'
	| 'overheat'
	| 'normalTemp'
type Schema = {
	config: Config
	secrets: Secrets
	actions: Record<Action, { options: Record<string, never> }>
	variables: Variables
	feedbacks: Record<Flag, { type: 'boolean'; options: Record<string, never> }> & {
		low: { type: 'boolean'; options: { threshold: number } }
		shortTime: { type: 'boolean'; options: { minutes: number } }
	}
}
const red = 0xc80820,
	orange = 0xc54c00,
	green = 0x006e43,
	grey = 0x41444a,
	dark = 0x191c20
const status = {
	offline: InstanceStatus.Disconnected,
	connecting: InstanceStatus.Connecting,
	connected: InstanceStatus.Ok,
	error: InstanceStatus.ConnectionFailure,
}
function visibleVariables<T extends Record<keyof Variables, unknown>>(entries: T, config: Config): Partial<T> {
	if (config.showRaw) return entries
	return Object.fromEntries(Object.entries(entries).filter(([key]) => !key.endsWith('_raw'))) as Partial<T>
}
export const UpgradeScripts = []
export default class Sony extends InstanceBase<Schema> {
	private session?: Controller
	private config!: Config
	private sessionPassword?: string
	private readonly timer = new RecordingTimer((values) => this.setVariableValues(values))
	private previous = ''
	private logged = 0
	constructor(internal: unknown) {
		super(internal)
	}
	getConfigFields(): SomeCompanionConfigField[] {
		const numeric = (id: string, label: string, value: number, min: number, max: number): SomeCompanionConfigField => ({
			type: 'number',
			id,
			label,
			width: 4,
			min,
			max,
			default: value,
		})
		return [
			{ type: 'textinput', id: 'host', label: 'Camera IP address or hostname', width: 6 },
			{ type: 'textinput', id: 'name', label: 'Camera name', width: 6, default: 'Sony Alpha' },
			{ type: 'textinput', id: 'username', label: 'Access authentication user', width: 6 },
			{ type: 'secret-text', id: 'password', label: 'Camera password', width: 6 },
			{ type: 'textinput', id: 'fingerprint', label: 'Camera SSH fingerprint', width: 12 },
			{
				type: 'dropdown',
				id: 'monitorSlot',
				label: 'Card for remaining time and warning',
				width: 12,
				default: '1',
				choices: [
					{ id: 'auto', label: 'Auto – movie destination (both: shorter time)' },
					{ id: '1', label: 'Slot 1' },
					{ id: '2', label: 'Slot 2' },
				],
			},
			{ type: 'checkbox', id: 'auto', label: 'Auto reconnect', width: 6, default: true },
			{ type: 'checkbox', id: 'showRaw', label: 'Show raw variables (_raw)', width: 6, default: false },
			{ type: 'checkbox', id: 'debug', label: 'Log status changes', width: 6, default: false },
			numeric('retry', 'Initial retry (ms)', 2000, 1000, 60000),
			numeric('poll', 'Poll interval (ms)', 1000, 500, 5000),
			numeric('timeout', 'Timeout (ms)', 8000, 2000, 30000),
		]
	}
	async init(config: Config, _first: boolean, secrets: Secrets): Promise<void> {
		this.definitions()
		await this.configUpdated(config, secrets)
	}
	async configUpdated(config: Config, secrets: Secrets): Promise<void> {
		const password = secrets?.password
		const visibilityChanged = !!this.config?.showRaw !== !!config.showRaw
		if (
			this.session &&
			visibilityChanged &&
			password === this.sessionPassword &&
			isDeepStrictEqual({ ...this.config, showRaw: config.showRaw }, { ...config, showRaw: config.showRaw })
		) {
			this.config = config
			this.variableDefinitions(config)
			this.render()
			return
		}
		this.session?.disconnect()
		this.session = undefined
		this.sessionPassword = undefined
		if (!this.config || visibilityChanged) this.variableDefinitions(config)
		this.config = config
		const body = (config.fingerprint ?? '')
			.trim()
			.replace(/^SHA256:/, '')
			.replace(/=$/, '')
		const invalid = Array.from(body).flatMap((char, index) => (/[A-Za-z0-9+/]/.test(char) ? [] : [index + 1]))
		let reason = ''
		if (!config.host?.trim()) reason = 'Enter camera address'
		else if (!config.username?.trim()) reason = 'Enter camera username'
		else if (!password) reason = 'Enter camera password'
		else if (invalid.length)
			reason =
				'Invalid fingerprint characters at positions ' +
				invalid.slice(0, 8).join(', ') +
				' (excluding SHA256:). Retype using a Latin keyboard.'
		else if (body.length !== 43) reason = 'Fingerprint requires 43 characters after SHA256:, received ' + body.length
		if (reason) {
			this.render()
			this.updateStatus(InstanceStatus.BadConfig, reason)
			return
		}
		config = { ...config, fingerprint: 'SHA256:' + body }
		const opts = { ...config }
		for (const field of this.getConfigFields())
			if (field.type === 'number') {
				const id = field.id as 'poll' | 'retry' | 'timeout'
				if (!Number.isFinite(opts[id]) || opts[id] < field.min || opts[id] > field.max) opts[id] = Number(field.default)
			}
		this.sessionPassword = password
		this.session = new Controller(
			opts,
			() => new Camera({ ...config, password }),
			() => this.render(),
		)
		await this.session.connect()
	}
	async destroy(): Promise<void> {
		this.session?.disconnect()
		this.session = undefined
		this.sessionPassword = undefined
	}
	private get monitoredSlot() {
		if (this.config?.monitorSlot === 'auto') return this.session?.snapshot?.slot
		return this.config?.monitorSlot === '2' ? 2 : 1
	}
	private get remaining() {
		const snapshot = this.session?.snapshot
		if (!snapshot) return undefined
		switch (this.monitoredSlot) {
			case 1:
				return snapshot.slot1
			case 2:
				return snapshot.slot2
			case 'both':
				return snapshot.slot1 === undefined || snapshot.slot2 === undefined
					? undefined
					: Math.min(snapshot.slot1, snapshot.slot2)
			default:
				return undefined
		}
	}
	private render() {
		const s = this.session,
			info = s?.info,
			state = s?.state ?? 'offline',
			r = s?.snapshot?.recording,
			error = s?.error ?? ''
		const recording = r === undefined ? 'unknown' : r ? 'active' : 'inactive'
		const reading = s?.snapshot
		const values: Variables = {
			...this.timer.observe(r),
			active_card_slot: reading?.slot ?? 'unknown',
			power_source: reading?.power ?? 'unknown',
			external_power: reading?.power === undefined ? 'unknown' : reading.power !== 'battery',
			temperature_status: reading?.thermal ?? 'unknown',
			temperature_warning: reading?.thermal === undefined ? 'unknown' : reading.thermal !== 'normal',
			overheating: reading?.thermal === undefined ? 'unknown' : reading.thermal === 'overheating',
			movie_slot_raw: reading?.slotRaw ?? 'unknown',
			power_source_raw: reading?.sourceRaw ?? 'unknown',
			battery_level_raw: reading?.levelRaw ?? 'unknown',
			temperature_raw: reading?.heatRaw ?? 'unknown',
			battery_display: s?.snapshot?.battery === undefined ? 'unknown' : s.snapshot.battery + '%',
			remaining_slot: this.monitoredSlot ?? 'unknown',
			remaining_time: duration(this.remaining),
			remaining_time_seconds: this.remaining ?? 'unknown',
			card_slot_1_remaining_time: duration(s?.snapshot?.slot1),
			card_slot_2_remaining_time: duration(s?.snapshot?.slot2),
			card_slot_1_remaining_time_seconds: s?.snapshot?.slot1 ?? 'unknown',
			card_slot_2_remaining_time_seconds: s?.snapshot?.slot2 ?? 'unknown',
			connected: state === 'connected',
			connection_status: state,
			camera_name: this.config.name || 'Sony Alpha',
			camera_model: info?.model || 'unknown',
			camera_serial: info?.serial || 'unknown',
			firmware_version: info?.firmware || 'unknown',
			ip_address: this.config.host || '',
			last_update: s?.last || '',
			last_error: error,
			recording: r ?? 'unknown',
			recording_status: recording,
			recording_available: !!s?.ready,
			recording_pending: !!s?.pending,
			battery: s?.snapshot?.battery ?? 'unknown',
			recording_raw: s?.snapshot?.raw ?? 'unknown',
		}
		this.setVariableValues(visibleVariables(values, this.config))
		const key = [state, recording, error, s?.pending].join(' ')
		if (key !== this.previous) {
			this.previous = key
			this.updateStatus(
				/Fingerprint|Authentication/.test(error) ? InstanceStatus.AuthenticationFailure : status[state],
				error || undefined,
			)
			if (error && Date.now() - this.logged > 10000) {
				this.log('error', error)
				this.logged = Date.now()
			} else if (this.config.debug) this.log('debug', key)
			else if (state === 'connected' && !s?.pending) this.log('info', 'Camera recording status: ' + recording)
		}
		this.checkAllFeedbacks()
	}
	private definitions() {
		const action = (name: string, run: (s: Controller, id: string) => void | Promise<void>) => ({
			name,
			options: [],
			callback: async (e: { controlId: string }) => {
				if (this.session) await run(this.session, e.controlId)
				else this.log('warn', 'Configure camera first')
			},
		})
		const record = (name: string, cmd: Command) =>
			action(name, async (s, id) => {
				if (!s.ready) {
					this.log('warn', 'Recording locked or status unknown')
					return
				}
				return s.record(cmd, id)
			})
		this.setActionDefinitions({
			connect: action('Connect', async (s) => s.connect()),
			disconnect: action('Disconnect', (s) => s.disconnect()),
			reconnect: action('Reconnect', async (s) => {
				s.disconnect()
				return s.connect()
			}),
			refresh: action('Refresh Camera Status', async (s) => s.refresh()),
			start: record('Start Recording', 'start'),
			stop: record('Stop Recording', 'stop'),
			toggle: record('Toggle Recording', 'toggle'),
			smart: record('Smart Recording (confirm stop)', 'smart'),
		})
		const flag = (name: string, bgcolor: number, test: (s: Controller, id: string) => boolean) => ({
			type: 'boolean' as const,
			name,
			options: [],
			defaultStyle: { bgcolor, color: 0xffffff },
			callback: (e: { controlId: string }) =>
				this.session
					? test(this.session, e.controlId)
					: name === 'Camera Disconnected' || name === 'Recording Status Unknown',
		})
		this.setFeedbackDefinitions({
			connected: flag('Camera Connected', green, (s) => s.state === 'connected'),
			disconnected: flag('Camera Disconnected', grey, (s) => s.state === 'offline' || s.state === 'error'),
			connecting: flag('Camera Connecting', orange, (s) => s.state === 'connecting'),
			ready: flag('Camera Ready', green, (s) => s.ready && !s.pending),
			active: flag('Recording Active', red, (s) => s.snapshot?.recording === true),
			inactive: flag('Recording Inactive', dark, (s) => s.snapshot?.recording === false),
			unknown: flag('Recording Status Unknown', grey, (s) => s.snapshot?.recording === undefined),
			pending: flag('Recording Command Pending', orange, (s) => !!s.pending),
			error: flag('Camera Error', 0x720013, (s) => !!s.error),
			confirm: flag('Confirm stop', orange, (s, id) => !!id && s.armed === id),
			starting: flag('Starting', orange, (s) => s.pending === 'starting'),
			stopping: flag('Stopping', orange, (s) => s.pending === 'stopping'),
			idle: flag('Ready to start', dark, (s) => s.ready && s.snapshot?.recording === false),
			slot1: flag(
				'Movie destination includes slot 1',
				green,
				(s) => s.snapshot?.slot === 1 || s.snapshot?.slot === 'both',
			),
			slot2: flag(
				'Movie destination includes slot 2',
				green,
				(s) => s.snapshot?.slot === 2 || s.snapshot?.slot === 'both',
			),
			dual: flag('Simultaneous movie recording selected', green, (s) => s.snapshot?.slot === 'both'),
			external: flag('External Power Connected', green, (s) => !!s.snapshot?.power && s.snapshot.power !== 'battery'),
			normalTemp: flag('No temperature warning reported', green, (s) => s.snapshot?.thermal === 'normal'),
			hot: flag(
				'Temperature Warning',
				orange,
				(s) => s.snapshot?.thermal === 'warning' || s.snapshot?.thermal === 'overheating',
			),
			overheat: flag('Overheating Warning', red, (s) => s.snapshot?.thermal === 'overheating'),
			shortTime: {
				name: 'Remaining Recording Time Below Threshold (selected slot)',
				type: 'boolean',
				options: [{ type: 'number', id: 'minutes', label: 'Below (minutes)', min: 1, max: 1440, default: 10 }],
				defaultStyle: { bgcolor: 0xffcb00, color: 0 },
				callback: (e) => (this.remaining ?? Infinity) < e.options.minutes * 60,
			},
			low: {
				name: 'Battery Below Threshold',
				type: 'boolean',
				options: [{ type: 'number', id: 'threshold', label: 'Below (%)', min: 1, max: 100, default: 20 }],
				defaultStyle: { bgcolor: 0xffcb00, color: 0 },
				callback: (e) => (this.session?.snapshot?.battery ?? Infinity) < e.options.threshold,
			},
		})
		this.presets()
	}
	private variableDefinitions(config: Config): void {
		const names: Record<keyof Variables, string> = {
			connected: 'Connected',
			connection_status: 'Connection status',
			camera_name: 'Camera name',
			camera_model: 'Model',
			camera_serial: 'Serial',
			firmware_version: 'Firmware',
			ip_address: 'Configured address',
			last_update: 'Last sample UTC',
			last_error: 'Last error',
			recording: 'Recording',
			recording_status: 'Recording status',
			recording_time: 'Estimated elapsed time (~HH:MM:SS)',
			recording_time_seconds: 'Estimated elapsed time (seconds)',
			recording_time_source: 'Timer source (estimated, idle or unknown)',
			recording_available: 'Recording control available',
			recording_pending: 'Awaiting confirmation',
			battery: 'Battery (%)',
			battery_display: 'Battery with unit',
			active_card_slot: 'Movie recording destination',
			power_source: 'Reported power source',
			external_power: 'External power',
			temperature_status: 'Thermal state',
			temperature_warning: 'Temperature warning or overheating',
			overheating: 'Overheating',
			movie_slot_raw: 'Raw D160',
			power_source_raw: 'Raw D03A',
			battery_level_raw: 'Raw D20E',
			temperature_raw: 'Raw D251',
			remaining_slot: 'Monitored slot',
			remaining_time: 'Selected slot remaining (HH:MM:SS)',
			remaining_time_seconds: 'Selected slot remaining (seconds)',
			card_slot_1_remaining_time: 'Slot 1 remaining (HH:MM:SS)',
			card_slot_2_remaining_time: 'Slot 2 remaining (HH:MM:SS)',
			card_slot_1_remaining_time_seconds: 'Slot 1 remaining (seconds)',
			card_slot_2_remaining_time_seconds: 'Slot 2 remaining (seconds)',
			recording_raw: 'Raw D21D',
		}
		this.setVariableDefinitions(
			Object.fromEntries(Object.entries(visibleVariables(names, config)).map(([id, name]) => [id, { name }])) as Record<
				keyof Variables,
				{ name: string }
			>,
		)
	}
	private presets() {
		const presets: CompanionPresetDefinitions<Schema> = {}
		const add = (id: string, text: string, action?: Action, movie = false) => {
			const paint = (feedbackId: Flag, bgcolor: number, label?: string, color = 0xffffff) => ({
				feedbackId,
				options: {},
				style: { bgcolor, color, ...(label ? { text: label } : {}) },
			})
			presets[id] = {
				type: 'simple',
				name: id,
				style: { text, size: 'auto', show_topbar: false, bgcolor: dark, color: 0xffffff },
				steps: action ? [{ down: [{ actionId: action, options: {} }], up: [] }] : [],
				feedbacks: [
					...(movie
						? [
								paint(
									'idle',
									dark,
									action === 'smart' ? '●\nSTART REC' : undefined,
									action === 'smart' ? 0xff3845 : 0xffffff,
								),
								paint(
									'active',
									red,
									action === 'smart' || id === 'timer' ? '● REC\n$(sony:recording_time)' : undefined,
								),
								paint('starting', orange, 'STARTING'),
								paint('stopping', orange, 'STOPPING'),
							]
						: id === 'thermal'
							? [
									paint('normalTemp', green, 'TEMP\nOK'),
									paint('hot', 0xffcc00, 'TEMP\nWARN', 0),
									paint('overheat', red, 'OVER\nHEAT'),
								]
							: id === 'power'
								? [paint('external', green)]
								: id === 'slot'
									? [paint('slot1', green), paint('slot2', green)]
									: [paint('connected', green)]),
					...(action === 'smart' ? [paint('confirm', orange, 'STOP REC?')] : []),
					...(id === 'remaining'
						? [{ feedbackId: 'shortTime' as const, options: { minutes: 10 }, style: { bgcolor: 0xffcf00, color: 0 } }]
						: []),
					...(id === 'battery'
						? [{ feedbackId: 'low' as const, options: { threshold: 20 }, style: { bgcolor: 0xffcf00, color: 0 } }]
						: []),
					paint('connecting', orange, movie ? 'WAIT' : undefined),
					paint('disconnected', grey, movie ? 'OFFLINE' : undefined),
					paint('error', 0x770012, movie ? 'ERROR' : undefined),
				],
			}
		}
		add('smart', 'LOCKED', 'smart', true)
		add('start', '● START', 'start', true)
		add('stop', '■ STOP', 'stop', true)
		add('toggle', '● / ■', 'toggle', true)
		add('timer', 'TIMER\n$(sony:recording_time)', undefined, true)
		add('status', '$(sony:recording_status)', undefined, true)
		add('thermal', 'TEMP\n$(sony:temperature_status)')
		add('power', 'POWER\n$(sony:power_source)')
		add('slot', 'CARD\n$(sony:active_card_slot)')
		add('battery', 'BAT\n$(sony:battery_display)')
		add('remaining', 'CARD $(sony:remaining_slot)\n$(sony:remaining_time)')
		add('overview', '$(sony:camera_name)\n$(sony:recording_status)', undefined, true)
		add('info', '$(sony:camera_model)\n$(sony:firmware_version)')
		add('connection', '$(sony:connection_status)')
		for (const id of ['connect', 'disconnect', 'reconnect', 'refresh'] as const) add(id, id.toUpperCase(), id)
		const group = (id: string, name: string, ids: string[]) => ({ type: 'simple' as const, id, name, presets: ids })
		this.setPresetDefinitions(
			[
				{
					id: 'alpha',
					name: 'Sony Alpha',
					definitions: [
						group('combined', 'Combined Controls', ['smart', 'overview']),
						group('movie', 'Recording Controls', ['start', 'stop', 'toggle', 'status', 'timer']),
						group('statusGroup', 'Camera Status', [
							'connection',
							'info',
							'battery',
							'remaining',
							'slot',
							'power',
							'thermal',
						]),
						group('network', 'Connection Controls', ['connect', 'disconnect', 'reconnect', 'refresh']),
					],
				},
			],
			presets,
		)
	}
}
