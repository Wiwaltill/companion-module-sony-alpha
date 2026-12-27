import { Fault } from './protocol.js'
import type { Camera } from './camera.js'
export type Options = { auto: boolean; retry: number; poll: number; timeout: number; enabled: boolean }
export type Command = 'start' | 'stop' | 'toggle' | 'smart'
type Client = Pick<Camera, 'open' | 'read' | 'toggle' | 'close'>
type Snapshot = Awaited<ReturnType<Client['read']>>
export class Controller {
	state: 'offline' | 'connecting' | 'connected' | 'error' = 'offline'
	info?: Awaited<ReturnType<Client['open']>>
	snapshot?: Snapshot
	last = ''
	error = ''
	pending = ''
	armed = ''
	private until = 0
	private cooldown = 0
	private attempt = 0
	private active?: Client
	private timer?: NodeJS.Timeout
	private deadline?: NodeJS.Timeout
	private confirmation?: NodeJS.Timeout
	private busy = false
	private refreshTask?: Promise<void>
	private delay?: NodeJS.Timeout
	private wake?: () => void
	constructor(
		private readonly options: Options,
		private readonly factory: () => Client,
		private readonly publish: () => void,
	) {}
	get ready(): boolean {
		return Boolean(
			this.options.enabled &&
			this.info?.canToggle &&
			this.snapshot?.recording !== undefined &&
			this.state === 'connected',
		)
	}
	private disarm() {
		clearTimeout(this.confirmation)
		this.armed = ''
		this.until = 0
	}
	disconnect(): void {
		const old = this.active
		this.active = undefined
		clearTimeout(this.timer)
		clearTimeout(this.deadline)
		clearTimeout(this.delay)
		this.wake?.()
		this.wake = undefined
		this.disarm()
		this.snapshot = undefined
		this.info = undefined
		this.busy = false
		this.refreshTask = undefined
		this.pending = ''
		this.error = ''
		this.state = 'offline'
		old?.close()
		this.publish()
	}
	private fail(c: Client, e: unknown) {
		if (c !== this.active) return
		this.disconnect()
		this.state = 'error'
		this.error = e instanceof Fault ? e.message : 'Network or invalid response'
		if (this.options.auto && !/Authentication|Fingerprint|Unsupported/.test(this.error)) {
			this.timer = setTimeout(
				() => void this.connect(),
				Math.min(60000, this.options.retry * 2 ** Math.min(6, this.attempt++)),
			)
		}
		this.publish()
	}
	private watch(c: Client) {
		clearTimeout(this.deadline)
		this.deadline = setTimeout(
			() => this.fail(c, new Fault(this.pending ? 'Recording unconfirmed' : 'Communication timeout')),
			this.options.timeout,
		)
	}
	private schedule(c: Client) {
		if (this.active !== c) return
		clearTimeout(this.deadline)
		this.timer = setTimeout(() => void this.refresh(), this.options.poll)
	}
	private async sample(c: Client) {
		const next = await c.read()
		if (this.active !== c) return
		this.snapshot = next
		this.last = new Date().toISOString()
		if (next.recording !== true) this.disarm()
		this.publish()
	}
	async connect(): Promise<void> {
		if (this.active) return
		clearTimeout(this.timer)
		const c = (this.active = this.factory())
		this.state = 'connecting'
		this.error = ''
		this.publish()
		this.watch(c)
		try {
			const info = await c.open((e) => this.fail(c, e))
			if (this.active !== c) return
			this.info = info
			await this.sample(c)
			if (this.active !== c) return
			this.state = 'connected'
			this.attempt = 0
			this.publish()
			this.schedule(c)
		} catch (e) {
			this.fail(c, e)
		}
	}
	async refresh(): Promise<void> {
		const c = this.active
		if (!c || this.busy || this.refreshTask || this.state !== 'connected') return
		clearTimeout(this.timer)
		this.watch(c)
		try {
			await (this.refreshTask = this.sample(c))
		} catch (e) {
			this.fail(c, e)
		} finally {
			if (this.active === c) {
				this.refreshTask = undefined
				this.schedule(c)
			}
		}
	}
	async record(cmd: Command, button: string): Promise<void> {
		const c = this.active
		if (!c || !this.ready || this.busy || Date.now() < this.cooldown) return
		const expected = this.snapshot?.recording
		const confirmed = button !== '' && button === this.armed && Date.now() < this.until
		this.busy = true
		try {
			await this.refreshTask
			if (c !== this.active) return
			clearTimeout(this.timer)
			this.watch(c)
			await this.sample(c)
			if (c !== this.active || !this.ready || expected !== this.snapshot?.recording) return
			if (cmd === 'smart' && expected && (!confirmed || Date.now() >= this.until)) {
				this.disarm()
				this.armed = button
				this.until = Date.now() + 5000
				this.cooldown = Date.now() + 350
				this.confirmation = setTimeout(() => {
					this.disarm()
					this.publish()
				}, 5000)
				this.publish()
				return
			}
			const target = cmd === 'start' || (cmd !== 'stop' && !expected)
			if (expected === target) return
			this.disarm()
			this.pending = target ? 'starting' : 'stopping'
			this.publish()
			this.watch(c)
			await c.toggle()
			while (this.active === c) {
				await this.sample(c)
				if (c !== this.active) return
				if (this.snapshot?.recording === target) {
					this.pending = ''
					this.cooldown = Date.now() + 750
					this.publish()
					return
				}
				await new Promise<void>((resolve) => {
					this.wake = resolve
					this.delay = setTimeout(resolve, 200)
				})
			}
		} catch (e) {
			this.fail(c, e)
		} finally {
			if (c === this.active) {
				this.busy = false
				this.schedule(c)
			}
		}
	}
}
