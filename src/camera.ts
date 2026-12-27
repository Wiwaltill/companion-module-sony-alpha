import { createHash } from 'node:crypto'
import ssh from 'ssh2'
import { Wire, Fault, properties, word } from './protocol.js'

export type Credentials = { host: string; username: string; password: string; fingerprint: string }
export function matches(key: Buffer, pin: string): boolean {
	return (
		'SHA256:' + createHash('sha256').update(key).digest('base64').replace(/=$/, '') === pin.trim().replace(/=$/, '')
	)
}
export class Camera {
	private readonly client = new ssh.Client()
	private wire!: Wire
	private model?: string
	constructor(
		private readonly config: Credentials,
		private readonly port = 22,
	) {}
	async open(lost: (e: Fault) => void): ReturnType<Wire['initialize']> {
		const { host, username, password, fingerprint } = this.config
		await new Promise<void>((resolve, reject) => {
			let reason = 'SSH connection failed'
			const fail = () => {
				const e = new Fault(reason)
				reject(e)
				lost(e)
			}
			this.client
				.on('error', fail)
				.once('close', fail)
				.once('ready', () => {
					reason = 'Connection lost'
					resolve()
				})
				.on('keyboard-interactive', (_name, _instructions, _lang, prompts, finish) => {
					finish(prompts.length === 1 && !prompts[0].echo ? [password] : [])
				})
				.connect({
					host,
					port: this.port,
					username,
					tryKeyboard: true,
					authHandler: ['keyboard-interactive'],
					hostVerifier: (key: Buffer) => {
						const ok = matches(key, fingerprint)
						reason = ok ? 'Authentication failed' : 'Fingerprint mismatch'
						return ok
					},
				})
		})
		const channel = async () =>
			new Promise<Wire>((resolve, reject) => {
				this.client.forwardOut('127.0.0.1', 0, 'localhost', 15740, (err, stream) => {
					if (err) {
						reject(new Fault('PTP forwarding rejected'))
						return
					}
					const fail = () => lost(new Fault('PTP channel closed'))
					stream.on('error', fail).once('close', fail)
					resolve(new Wire(stream))
				})
			})
		this.wire = await channel()
		const info = await this.wire.initialize(channel)
		this.model = info.model
		return info
	}
	async read(): Promise<ReturnType<typeof properties>> {
		return properties(await this.wire.transaction(0x9209, [0]), this.model)
	}
	async toggle(): Promise<void> {
		for (const state of [2, 1]) await this.wire.transaction(0x9207, [0xd2c8], word(state))
	}
	close(): void {
		this.client.destroy()
	}
}
