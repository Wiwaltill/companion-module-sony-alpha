import { telemetry, type Telemetry } from './telemetry.js'
import { randomBytes } from 'node:crypto'
import type { Duplex } from 'node:stream'

export class Fault extends Error {}
function requireData(ok: boolean): asserts ok {
	if (!ok) throw new Fault('Unexpected PTP data')
}
class Reader {
	pos = 0
	constructor(readonly data: Buffer) {}
	take(n: number) {
		const start = this.pos
		this.pos += n
		requireData(this.pos <= this.data.length)
		return this.data.subarray(start, this.pos)
	}
	byte() {
		return this.take(1).readUInt8()
	}
	word() {
		return this.take(2).readUInt16LE()
	}
	long() {
		return this.take(4).readUInt32LE()
	}
	string() {
		return this.take(this.byte() * 2)
			.toString('utf16le')
			.split('\0')[0]
	}
	list() {
		const n = this.long()
		requireData(n <= 65536)
		return Array.from({ length: n }, () => this.word())
	}
	value(type: number) {
		if (type === 65535) {
			this.string()
			return
		}
		const scalar = type & ~0x4000
		requireData(scalar >= 1 && scalar <= 8)
		const width = 2 ** Math.floor((scalar - 1) / 2)
		if (type !== scalar) {
			this.take(width * this.long())
			return
		}
		const b = this.take(width)
		if (width <= 4) return scalar % 2 ? b.readIntLE(0, width) : b.readUIntLE(0, width)
		return undefined
	}
}
export function properties(
	data: Buffer,
	model?: string,
): Telemetry & {
	raw: number | undefined
	recording: boolean | undefined
	battery: number | undefined
	slot1: number | undefined
	slot2: number | undefined
} {
	const r = new Reader(data),
		count = Number(r.take(8).readBigUInt64LE())
	requireData(count <= 4096)
	const values = new Map<number, number | undefined>()
	for (let i = 0; i < count; i++) {
		const code = r.word(),
			type = r.word()
		requireData(!values.has(code))
		r.take(2)
		r.value(type)
		values.set(code, r.value(type))
		const form = r.byte()
		requireData(form <= 2)
		for (let j = 0; j < form; j++) {
			const n = form === 1 ? 3 : r.word()
			for (let k = 0; k < n; k++) r.value(type)
		}
	}
	requireData(r.pos === data.length)
	const raw = values.get(0xd21d),
		sonyBattery = values.get(0xd218),
		standardBattery = values.get(0x5001)
	const percent = (n: number | undefined) => (n !== undefined && n >= 0 && n <= 100 ? n : undefined)
	const seconds = (code: number) => {
		const n = values.get(code)
		return n !== undefined && n >= 0 && n < 0xffffffff ? n : undefined
	}
	return {
		...telemetry(values, model),
		raw,
		recording: raw === 1 ? true : raw === 0 ? false : undefined,
		battery: percent(sonyBattery) ?? percent(standardBattery),
		slot1: seconds(0xd24a),
		slot2: seconds(0xd258),
	}
}
export function word(n: number): Buffer {
	const b = Buffer.alloc(2)
	b.writeUInt16LE(n)
	return b
}
export function long(n: number): Buffer {
	const b = Buffer.alloc(4)
	b.writeUInt32LE(n)
	return b
}
const limit = 1024 * 1024
export class Wire {
	private readonly source: AsyncIterator<Buffer>
	private rest: Buffer = Buffer.alloc(0)
	private id = 0
	constructor(private readonly io: Duplex) {
		this.source = io[Symbol.asyncIterator]() as AsyncIterator<Buffer>
	}
	send(type: number, ...parts: Buffer[]): void {
		const body = Buffer.concat(parts)
		this.io.write(Buffer.concat([long(8 + body.length), long(type), body]))
	}
	private async read(n: number) {
		const chunks: Buffer[] = []
		while (n) {
			if (!this.rest.length) {
				const next = await this.source.next()
				requireData(!next.done)
				this.rest = next.value
			}
			const piece = this.rest.subarray(0, n)
			chunks.push(piece)
			this.rest = this.rest.subarray(piece.length)
			n -= piece.length
		}
		return Buffer.concat(chunks)
	}
	async packet(expected?: number): Promise<{ type: number; data: Buffer }> {
		const header = await this.read(8),
			size = header.readUInt32LE(),
			type = header.readUInt32LE(4)
		requireData(size >= 8 && size <= limit && (expected === undefined || type === expected))
		return { type, data: await this.read(size - 8) }
	}
	async transaction(op: number, params: number[] = [], payload?: Buffer): Promise<Buffer> {
		const tid = op === 0x1002 ? (this.id = 0) : ++this.id,
			id = long(tid)
		this.send(6, long(payload ? 2 : 1), word(op), id, ...params.map(long))
		if (payload) {
			this.send(9, id, long(payload.length), long(0))
			this.send(12, id, payload)
		}
		let size: number | undefined,
			done = false,
			total = 0
		let result: Buffer = Buffer.alloc(0)
		for (;;) {
			const { type, data } = await this.packet()
			if (type === 7) {
				requireData(
					data.length >= 6 &&
						(data.length - 6) % 4 === 0 &&
						data.readUInt32LE(2) === tid &&
						(size === undefined || done),
				)
				const code = data.readUInt16LE()
				if (code !== 0x2001) throw new Fault(code === 0x2019 ? 'Camera busy' : 'PTP response 0x' + code.toString(16))
				return result
			}
			requireData(!done && data.length >= 4 && data.readUInt32LE() === tid)
			if (type === 9) {
				requireData(size === undefined && data.length === 12)
				size = Number(data.readBigUInt64LE(4))
				requireData(size <= limit)
				result = Buffer.alloc(size)
			} else {
				requireData((type === 10 || type === 12) && size !== undefined)
				requireData(data.length - 4 <= size - total && (type === 12 || data.length > 4))
				data.copy(result, total, 4)
				total += data.length - 4
				done = type === 12
				requireData(total <= size && (!done || total === size))
			}
		}
	}
	private async drainEvents() {
		this.rest = Buffer.alloc(0)
		try {
			while (!(await this.source.next()).done) {
				/* Status is polled on the command channel. */
			}
		} catch {
			/* Camera handles channel errors and closure. */
		}
	}
	async initialize(
		eventChannel: () => Promise<Wire>,
	): Promise<{ model: string; firmware: string; serial: string; canToggle: boolean }> {
		this.send(1, randomBytes(16), Buffer.from('Companion\0', 'utf16le'), long(65536))
		const ack = await this.packet(2)
		requireData(ack.data.length >= 20)
		const events = await eventChannel()
		events.send(3, ack.data.subarray(0, 4))
		await events.packet(4)
		// Keep consuming with the same iterator. Switching to flowing mode
		// after an async read can leave the event channel stalled.
		void events.drainEvents()
		const info = new Reader(await this.transaction(0x1001))
		info.word()
		requireData(info.long() === 0x11)
		info.word()
		info.string()
		info.word()
		const ops = info.list()
		for (let i = 0; i < 4; i++) info.list()
		info.string()
		const model = info.string(),
			firmware = info.string(),
			serial = info.string()
		if (model !== 'ILCE-7M4') throw new Fault('Unsupported camera model')
		await this.transaction(0x1002, [1])
		for (const phase of [1, 2]) await this.transaction(0x9201, [phase, 0, 0])
		const ext = new Reader(await this.transaction(0x9202, [300, 1]))
		requireData(ext.word() === 300)
		ext.list()
		const controls = ext.list()
		await this.transaction(0x9201, [3, 0, 0])
		return { model, firmware, serial, canToggle: controls.includes(0xd2c8) && ops.includes(0x9207) }
	}
}
