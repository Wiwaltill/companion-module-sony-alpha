import test from 'node:test'
import assert from 'node:assert/strict'
import { Duplex } from 'node:stream'
import { properties, Wire, word, long } from '../dist/protocol.js'
import { matches } from '../dist/camera.js'
import { createHash } from 'node:crypto'
test('host identity requires an exact SHA256 match', () => {
	const key = Buffer.from('fixture')
	const pin = 'SHA256:' + createHash('sha256').update(key).digest('base64url').replaceAll('-', '+').replaceAll('_', '/')
	assert.ok(matches(key, pin))
	assert.ok(!matches(Buffer.from('other'), pin))
})
test('binary descriptors, unknown codes and malformed data', () => {
	const prop = (code, n) => Buffer.concat([word(code), word(2), Buffer.from([0, 1, 0, n, 0])])
	for (const raw of [0, 1, 2, 255]) {
		const data = Buffer.concat([long(2), long(0), prop(0xd21d, raw), prop(0x5001, 18)])
		assert.deepEqual(properties(data), {
			slot: undefined,
			power: undefined,
			thermal: undefined,
			slotRaw: undefined,
			sourceRaw: undefined,
			levelRaw: undefined,
			heatRaw: undefined,
			recording: [false, true][raw],
			battery: 18,
			slot1: undefined,
			slot2: undefined,
			raw,
		})
		assert.throws(() => properties(data.subarray(0, -1)))
	}
})
test('fragmented input, coalesced packets and transaction mismatch', async () => {
	const io = new Duplex({
		read() {},
		write(_data, _enc, cb) {
			cb()
		},
	})
	const w = new Wire(io)
	const data = Buffer.concat([
		long(20),
		long(9),
		long(1),
		long(2),
		long(0),
		long(14),
		long(12),
		long(1),
		word(7),
		long(14),
		long(7),
		word(0x2001),
		long(1),
	])
	const op = w.transaction(0x9209, [0])
	io.push(data.subarray(0, 5))
	await new Promise((r) => setImmediate(r))
	io.push(data.subarray(5))
	assert.deepEqual(await op, word(7))
	io.push(data)
	await assert.rejects(w.transaction(0x9209, [0]))
	io.destroy()
})
test('Sony signed battery percent and independent unsigned movie capacities', () => {
	const sample = (battery, a, b) =>
		properties(
			Buffer.concat([
				long(3),
				long(0),
				word(0xd218),
				word(1),
				Buffer.from([0, 2, 255, battery, 0]),
				...[a, b].flatMap((n, i) => [word(i ? 0xd258 : 0xd24a), word(6), word(0), long(0), long(n), Buffer.from([0])]),
			]),
		)
	const values = sample(57, 70001, 0)
	assert.equal(values.battery, 57)
	assert.equal(values.slot1, 70001)
	assert.equal(values.slot2, 0)
	assert.equal(sample(255, 0, 0).battery, undefined)
	assert.equal(sample(101, 0, 0).battery, undefined)
	assert.equal(sample(0, 0xffffffff, 0).slot1, undefined)
	assert.equal(sample(0, 0, 0).battery, 0)
})
function statusSample(entries) {
	return properties(
		Buffer.concat([
			long(entries.length),
			long(0),
			...entries.flatMap(([code, value]) => [word(code), word(6), word(0), long(0), long(value), Buffer.of(0)]),
		]),
	)
}
test('movie routing ignores stills, USB preference and recording capacity', () => {
	for (const [raw, slot] of [
		[1, 1],
		[2, 2],
		[257, 'both'],
		[258, undefined],
	]) {
		const sample = statusSample([
			[0xd160, raw],
			[0xd15f, 1],
			[0xd150, 1],
			[0xd258, 100],
		])
		assert.equal(sample.slot, slot)
		assert.equal(sample.power, undefined)
	}
})
test('external supply indicators and source codes', () => {
	for (const [raw, power] of [
		[1, 'dc'],
		[2, 'battery'],
		[3, 'poe'],
		[255, undefined],
	])
		assert.equal(statusSample([[0xd03a, raw]]).power, power)
	for (const level of [65536, 65541]) assert.equal(statusSample([[0xd20e, level]]).power, 'external')
	assert.equal(statusSample([[0xd20e, 5]]).power, undefined)
})
test('temperature warning stages and unrecognized values', () => {
	for (const [raw, expected] of [
		[0, 'normal'],
		[1, 'warning'],
		[2, 'overheating'],
		[3, undefined],
	]) {
		const sample = statusSample([[0xd251, raw]])
		assert.equal(sample.thermal, expected)
		assert.equal(sample.heatRaw, raw)
	}
})
test('ILCE-7M4 power fallback requires a recognized level and absent source', () => {
	const sample = (level, model = 'ILCE-7M4', source) =>
		properties(
			Buffer.concat([
				long(source === undefined ? 1 : 2),
				long(0),
				word(0xd20e),
				word(2),
				Buffer.from([0, 2, 0, level, 0]),
				...(source === undefined ? [] : [word(0xd03a), word(2), Buffer.from([0, 2, 0, source, 0])]),
			]),
			model,
		).power
	assert.equal(sample(15), 'external')
	assert.equal(sample(7), 'battery')
	assert.equal(sample(15, 'other'), undefined)
	assert.equal(sample(14), undefined)
	assert.equal(sample(6), undefined)
	assert.equal(sample(15, 'ILCE-7M4', 2), 'battery')
	assert.equal(sample(7, 'ILCE-7M4', 1), 'dc')
	assert.equal(sample(7, 'ILCE-7M4', 99), undefined)
})
test('malformed response and incomplete data phase fail closed', async () => {
	for (const frames of [
		[long(10), long(7), word(0x2001)],
		[long(20), long(9), long(1), long(1048577), long(0)],
		[long(20), long(9), long(1), long(2), long(0), long(12), long(12), long(1)],
		[long(20), long(9), long(1), long(2), long(0), long(12), long(10), long(1)],
	]) {
		const io = new Duplex({
			read() {},
			write(_data, _enc, cb) {
				cb()
			},
		})
		io.push(Buffer.concat(frames))
		await assert.rejects(new Wire(io).transaction(0x9209), /Unexpected PTP data/)
		io.destroy()
	}
})
