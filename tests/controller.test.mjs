import test from 'node:test'
import assert from 'node:assert/strict'
import { Controller } from '../dist/controller.js'
import { Fault } from '../dist/protocol.js'
const flush = () => new Promise((resolve) => setImmediate(resolve))
function setup(t, initial = false, opts = {}) {
	const device = { value: initial, writes: 0, opens: 0, closes: 0 }
	const c = new Controller(
		{ auto: true, poll: 1000, retry: 1000, timeout: 3000, ...opts },
		() => ({
			async open(lost) {
				device.opens++
				device.drop = () => lost(new Fault('Connection lost'))
				if (device.failure) throw device.failure
				return { canToggle: device.canToggle ?? true }
			},
			async read() {
				return { recording: device.value, battery: 9 }
			},
			async toggle() {
				device.writes++
				if (device.card) throw new Error(device.card)
				if (!device.hang) device.value = !device.value
			},
			close() {
				device.closes++
			},
		}),
		() => {},
	)
	t.after(() => c.disconnect())
	return [c, device]
}
function clock(t) {
	t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 10000 })
	return async (ms) => {
		t.mock.timers.tick(ms)
		await flush()
	}
}
test('start, stop, repeated actions, toggle and parallel presses', async (t) => {
	const tick = clock(t),
		[c, d] = setup(t)
	await Promise.all([c.connect(), c.connect()])
	assert.equal(d.opens, 1)
	for (const cmd of ['start', 'stop', 'toggle']) {
		await Promise.all([c.record(cmd, 'a'), c.record(cmd, 'a')])
		await tick(800)
		if (cmd !== 'toggle') await c.record(cmd, 'a')
	}
	assert.equal(d.writes, 3)
	assert.equal(c.snapshot.recording, true)
})
test('manual changes, unknown state, stale action and low battery', async (t) => {
	const [c, d] = setup(t)
	await c.connect()
	assert.equal(c.snapshot.battery, 9)
	d.value = true
	await c.refresh()
	assert.equal(c.snapshot.recording, true)
	d.value = false
	await c.record('toggle', 'a')
	assert.equal(c.snapshot.recording, false)
	d.value = undefined
	await c.refresh()
	await c.record('start', 'a')
	assert.equal(d.writes, 0)
})
test('unsupported movie control stays locked', async (t) => {
	const [c, d] = setup(t)
	d.canToggle = false
	await c.connect()
	await c.record('start', 'a')
	assert.equal(d.writes, 0)
})
test('confirmation expires, ignores bounce and requires same control', async (t) => {
	const tick = clock(t),
		[c, d] = setup(t, true)
	await c.connect()
	const press = (id) => c.record('smart', id)
	await press('a')
	await press('a')
	await tick(5000)
	assert.equal(c.armed, '')
	await press('a')
	await tick(400)
	await press('b')
	assert.equal(d.writes, 0)
	await tick(400)
	await press('b')
	assert.equal(d.writes, 1)
	assert.equal(c.snapshot.recording, false)
})
test('two instances, drop during confirmation, reconnect and manual disconnect', async (t) => {
	const tick = clock(t),
		[a, d] = setup(t, true),
		[b] = setup(t)
	await Promise.all([a.connect(), b.connect()])
	await a.record('smart', 'a')
	d.drop()
	assert.equal(a.armed, '')
	assert.equal(a.snapshot, undefined)
	assert.equal(b.snapshot.recording, false)
	await tick(1000)
	assert.equal(a.snapshot.recording, true)
	assert.equal(d.writes, 0)
	d.drop()
	a.disconnect()
	await tick(60000)
	assert.equal(d.opens, 2)
	assert.equal(d.closes, 2)
})
for (const initial of [true, false])
	test('no replay after unconfirmed ' + (initial ? 'stop' : 'start'), async (t) => {
		const tick = clock(t),
			[c, d] = setup(t, initial)
		d.hang = true
		await c.connect()
		const run = c.record(initial ? 'stop' : 'start', 'a')
		await flush()
		assert.equal(c.snapshot.recording, initial)
		await tick(3000)
		await run
		assert.equal(c.error, 'Recording unconfirmed')
		await tick(1000)
		assert.equal(d.writes, 1)
		assert.equal(c.snapshot.recording, initial)
	})
for (const card of ['missing', 'full'])
	test('generic command rejection with ' + card + ' card', async (t) => {
		const [c, d] = setup(t)
		d.card = card
		await c.connect()
		await c.record('start', 'a')
		assert.equal(c.state, 'error')
		assert.equal(c.snapshot, undefined)
	})
for (const reason of ['Authentication failed', 'SSH connection failed'])
	test(reason, async (t) => {
		const tick = clock(t),
			[c, d] = setup(t)
		d.failure = new Fault(reason)
		await c.connect()
		assert.equal(c.error, reason)
		await tick(1000)
		assert.equal(d.opens, reason.startsWith('Auth') ? 1 : 2)
	})
