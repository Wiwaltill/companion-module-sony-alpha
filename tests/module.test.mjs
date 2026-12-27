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
		updateStatus(s) {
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
	await instance.destroy()
})
