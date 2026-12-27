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
				if (device.openTask) await device.openTask
				device.drop = () => lost(new Fault('Connection lost'))
				if (device.failure) throw device.failure
				return { canToggle: device.canToggle ?? true }
			},
			async read() {
				if (device.readTask) return device.readTask
				return { recording: device.value, battery: 9 }
			},
			async toggle() {
				device.writes++
				if (device.writeTask) return device.writeTask
				if (device.card) throw new Error(device.card)
				if (!device.hang) device.value = !device.value
			},
			close() {
				device.closes++
			},
		}),
		() => {},
		() => Date.now(),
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
test('dedicated Stop works immediately after confirmed Start while toggle bounce is suppressed', async (t) => {
	clock(t)
	const [c, d] = setup(t)
	await c.connect()
	await c.record('start', 'a')
	await c.record('toggle', 'a')
	assert.equal(d.writes, 1)
	await c.record('stop', 'b')
	assert.equal(c.snapshot.recording, false)
	assert.equal(d.writes, 2)
})
for (const stage of ['open', 'read', 'write']) {
	test('unresponsive ' + stage + ' settles on deadline and never replays', async (t) => {
		const tick = clock(t),
			[c, d] = setup(t)
		const stalled = Promise.withResolvers()
		d[stage + 'Task'] = stalled.promise
		if (stage === 'write') await c.connect()
		const operation = stage === 'write' ? c.record('start', 'a') : c.connect()
		await flush()
		await tick(3000)
		await operation
		assert.equal(c.state, 'error')
		assert.equal(c.snapshot, undefined)
		d[stage + 'Task'] = undefined
		await tick(1000)
		assert.equal(c.state, 'connected')
		stalled.resolve({ recording: true })
		await flush()
		assert.equal(c.snapshot.recording, false)
		assert.equal(d.writes, stage === 'write' ? 1 : 0)
	})
}
test('discard button if ongoing poll reports a transition before the write', async (t) => {
	const [c, d] = setup(t)
	await c.connect()
	const poll = Promise.withResolvers()
	d.readTask = poll.promise
	const reading = c.refresh()
	const command = c.record('start', 'x')
	d.readTask = undefined
	poll.resolve({ recording: true })
	await Promise.all([reading, command])
	assert.equal(d.writes, 0)
	assert.equal(c.snapshot.recording, true)
})
test('disconnect settles a pending preflight without a late write', async (t) => {
	const [c, d] = setup(t)
	await c.connect()
	const poll = Promise.withResolvers()
	d.readTask = poll.promise
	const action = c.record('start', 'a')
	await flush()
	c.disconnect()
	await action
	poll.resolve({ recording: false })
	await flush()
	assert.equal(c.state, 'offline')
	assert.equal(d.writes, 0)
})
test('two independent sessions across 14400 simulated seconds, with repeated failures', async (t) => {
	const tick = clock(t),
		[a, d] = setup(t, true),
		[b, e] = setup(t)
	await Promise.all([a.connect(), b.connect()])
	for (let n = 1; n <= 14400; n++) {
		if (n % 600 === 0) d.drop()
		e.value = n % 120 < 60
		await tick(1000)
		assert.equal(b.snapshot.recording, e.value)
		assert.equal(a.snapshot.recording, true)
	}
	assert.equal(d.opens, 25)
	assert.equal(e.opens, 1)
	assert.equal(d.writes + e.writes, 0)
})
