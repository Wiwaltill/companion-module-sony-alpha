import { test } from 'node:test'
import assert from 'node:assert/strict'
const { default: Sony } = await import(process.env.TEST_PACKAGE ? '../pkg/sony-alpha/main.js' : '../dist/main.js')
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
	assert.equal(context.values.recording, 'unknown')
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
		assert.ok((await wrapper.getConfigFields()).some((f) => f.type === 'secret-text'))
		assert.equal(Object.keys(calls.setPresetDefinitions[1]).length, 13)
	} finally {
		await wrapper.destroy()
	}
})
