import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const { default: Sony } = await import(
	process.env.TEST_PACKAGE ? pathToFileURL(process.env.TEST_PACKAGE + '/main.js').href : '../dist/main.js'
)
test('Companion definitions, feedback values, configuration replacement and shutdown', async () => {
	const context = {
		_isInstanceContext: true,
		id: 'test',
		label: 'sony1',
		setPresetDefinitions(_sections, p) {
			this.presets = p
		},
		setActionDefinitions(a) {
			this.actions = a
		},
		setFeedbackDefinitions(f) {
			this.feedbacks = f
		},
		setVariableDefinitions(v) {
			this.variables = v
		},
		setVariableValues(v) {
			this.values = v
		},
		updateStatus(s, message) {
			this.message = message
			this.status = s
		},
		checkAllFeedbacks() {},
	}
	const instance = new Sony(context)
	await instance.init({ name: 'Left' }, true, {})
	assert.equal(instance.getConfigFields().find((f) => f.id === 'password').type, 'secret-text')
	const rawKeys = (obj) =>
		Object.keys(obj)
			.filter((k) => k.endsWith('_raw'))
			.sort()
	const expected = ['battery_level_raw', 'movie_slot_raw', 'power_source_raw', 'recording_raw', 'temperature_raw']
	assert.equal(instance.getConfigFields().find((f) => f.id === 'showRaw').default, false)
	assert.deepEqual(rawKeys(context.variables), [])
	assert.deepEqual(rawKeys(context.values), [])
	await instance.configUpdated({ name: 'Left', showRaw: true }, {})
	assert.deepEqual(rawKeys(context.variables), expected)
	assert.deepEqual(rawKeys(context.values), expected)
	await instance.configUpdated({ name: 'Left', showRaw: false }, {})
	assert.deepEqual(rawKeys(context.variables), [])
	assert.deepEqual(rawKeys(context.values), [])
	assert.equal(context.values.recording, 'unknown')
	assert.equal(context.values.recording_time, 'unknown')
	for (const id of ['timer', 'smart']) {
		const active = context.presets[id].feedbacks.find((f) => f.feedbackId === 'active')
		assert.ok(active.style.text.includes('$(sony:recording_time)'))
	}
	assert.deepEqual(context.presets.timer.steps, [])
	assert.equal(context.feedbacks.unknown.callback({}), true)
	for (const preset of Object.values(context.presets)) {
		for (const f of preset.feedbacks) assert.ok(context.feedbacks[f.feedbackId])
		for (const step of preset.steps) for (const a of step.down) assert.ok(context.actions[a.actionId])
	}
	await instance.configUpdated({ name: 'Right' }, {})
	assert.equal(context.values.camera_name, 'Right')
	assert.equal(context.values.connected, false)
	for (const prefix of ['', 'SHA256:']) {
		const fingerprint = prefix + 'A'.repeat(9) + 'ТЗ' + 'A'.repeat(18) + 'С' + 'A'.repeat(13)
		await instance.configUpdated({ host: 'localhost', username: 'test', fingerprint }, { password: 'fixture' })
		assert.match(context.message, /positions 10, 11, 30 /)
		assert.ok(!context.message.includes(fingerprint))
	}
	await instance.configUpdated({ host: 'localhost', username: 'test', fingerprint: 'abc' }, { password: 'fixture' })
	assert.match(context.message, /received 3/)
	await instance.destroy()
})
test('5.1.0 host wrapper accepts the presets and secret field', async () => {
	const { InstanceWrapper } = await import('@companion-module/host')
	const calls = {}
	const host = new Proxy(
		{},
		{
			get:
				(_, key) =>
				(...args) => {
					calls[key] = args
				},
		},
	)
	const wrapper = new InstanceWrapper('sony1', host, Sony, [], '2.1.3')
	try {
		await wrapper.init({ label: 'sony1', config: {}, secrets: {}, isFirstInit: true, lastUpgradeIndex: -1 })
		const fields = await wrapper.getConfigFields()
		assert.ok(fields.some((f) => f.type === 'secret-text'))
		assert.equal(fields.find((f) => f.id === 'fingerprint').label, 'Camera SSH fingerprint')
		assert.ok(!fields.some((f) => f.id === 'enabled'))
		assert.equal(Object.keys(calls.setPresetDefinitions[1]).length, 18)
	} finally {
		await wrapper.destroy()
	}
})
if (!process.env.TEST_PACKAGE)
	test('selected card, warning boundaries and invalidation on disconnect', async (t) => {
		const { Camera } = await import('../dist/camera.js')
		const open = t.mock.method(Camera.prototype, 'open', async () => ({ model: 'ILCE-7M4', canToggle: true }))
		let status = {}
		t.mock.method(Camera.prototype, 'read', async () => ({
			battery: 19,
			raw: 0,
			slot1: 3661,
			slot2: 540,
			recording: false,
			...status,
		}))
		t.mock.method(Camera.prototype, 'close', () => {})
		const context = {
			_isInstanceContext: true,
			id: 'test',
			label: 'sony1',
			setPresetDefinitions() {},
			setActionDefinitions(a) {
				this.actions = a
			},
			setFeedbackDefinitions(f) {
				this.feedbacks = f
			},
			setVariableDefinitions() {},
			setVariableValues(v) {
				this.values = v
			},
			updateStatus() {},
			checkAllFeedbacks() {},
		}
		const instance = new Sony(context)
		t.after(() => instance.destroy())
		const config = { host: 'localhost', username: 'test', fingerprint: 'A'.repeat(43) },
			secrets = { password: 'fixture' }
		await instance.init(config, false, secrets)
		await instance.configUpdated({ ...config, showRaw: true }, secrets)
		assert.equal(context.values.recording_raw, 0)
		await instance.configUpdated({ ...config, showRaw: false }, secrets)
		assert.equal('recording_raw' in context.values, false)
		assert.equal(open.mock.callCount(), 1)
		assert.equal(context.values.recording_available, true)
		await instance.configUpdated({ ...config, fingerprint: 'SHA256:' + config.fingerprint }, secrets)
		assert.equal(context.values.recording_available, true)
		const low = (threshold) => context.feedbacks.low.callback({ options: { threshold } })
		const short = (minutes) => context.feedbacks.shortTime.callback({ options: { minutes } })
		assert.equal(context.values.battery_display, '19%')
		assert.equal(low(19), false)
		assert.equal(low(20), true)
		assert.equal(context.values.remaining_time, '01:01:01')
		assert.equal(short(10), false)
		await instance.configUpdated({ ...config, monitorSlot: '2' }, secrets)
		assert.equal(context.values.remaining_time, '00:09:00')
		assert.equal(context.values.remaining_time_seconds, 540)
		assert.equal(short(9), false)
		assert.equal(short(10), true)
		await instance.configUpdated({ ...config, monitorSlot: 'auto' }, secrets)
		assert.equal(context.values.remaining_time, 'unknown')
		assert.equal(short(10), false)
		const refresh = () => context.actions.refresh.callback({ controlId: 'test' })
		const check = (id) => context.feedbacks[id].callback({ controlId: 'test' })
		status = { slot: 'both', thermal: 'warning', power: 'external' }
		await refresh()
		assert.equal(context.values.remaining_slot, 'both')
		assert.equal(context.values.remaining_time_seconds, 540)
		assert.equal(context.values.external_power, true)
		assert.equal(check('external'), true)
		assert.equal(check('dual'), true)
		assert.equal(check('hot'), true)
		assert.equal(check('overheat'), false)
		status = { slot: 1, thermal: 'overheating', power: 'battery' }
		await refresh()
		assert.equal(context.values.remaining_time_seconds, 3661)
		assert.equal(context.values.external_power, false)
		assert.equal(check('overheat'), true)
		assert.equal(check('slot2'), false)
		status = { recording: true }
		await refresh()
		assert.equal(context.values.recording_time_source, 'estimated')
		assert.equal(context.values.recording_time, '~00:00:00')
		await context.actions.disconnect.callback({ controlId: 'test' })
		assert.equal(context.values.remaining_time, 'unknown')
		assert.equal(context.values.recording_time, 'unknown')
		assert.equal(context.values.battery, 'unknown')
		assert.equal(context.values.temperature_warning, 'unknown')
		assert.equal(context.values.active_card_slot, 'unknown')
		assert.equal(context.values.external_power, 'unknown')
		assert.equal(check('hot'), false)
		assert.equal(short(10), false)
		assert.equal(low(20), false)
	})
