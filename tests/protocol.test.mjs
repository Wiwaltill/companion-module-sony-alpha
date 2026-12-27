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
		assert.deepEqual(properties(data), { recording: [false, true][raw], battery: 18, raw })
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
