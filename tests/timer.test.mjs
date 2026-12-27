import test from 'node:test'
import assert from 'node:assert/strict'
import { RecordingTimer } from '../dist/timer.js'

test('estimate starts on readback, survives repeated samples, and uses elapsed time rather than tick count', (t) => {
	t.mock.timers.enable({ apis: ['setInterval'] })
	let now = 0
	const updates = []
	const timer = new RecordingTimer(
		(v) => updates.push(v),
		() => now,
	)
	assert.equal(timer.observe(false).recording_time, '00:00:00')
	assert.equal(timer.observe(true).recording_time, '~00:00:00')
	now = 999
	assert.equal(timer.observe(true).recording_time_seconds, 0)
	now = 3661999
	t.mock.timers.tick(1000)
	assert.deepEqual(updates, [
		{ recording_time: '~01:01:01', recording_time_seconds: 3661, recording_time_source: 'estimated' },
	])
	assert.equal(timer.observe(false).recording_time_source, 'idle')
	t.mock.timers.tick(2000)
	assert.equal(updates.length, 1)
	assert.equal(timer.observe(true).recording_time_seconds, 0)
	timer.observe(undefined)
})
test('unknown, reconnect into REC and separate instances', (t) => {
	t.mock.timers.enable({ apis: ['setInterval'] })
	const updates = []
	const a = new RecordingTimer((v) => updates.push(v))
	const b = new RecordingTimer((v) => updates.push(v))
	assert.equal(a.observe(true).recording_time, 'unknown')
	b.observe(false)
	b.observe(true)
	assert.equal(a.observe(true).recording_time_source, 'unknown')
	t.mock.timers.tick(1000)
	assert.equal(updates.length, 1)
	assert.equal(b.observe(undefined).recording_time_seconds, 'unknown')
	assert.equal(b.observe(true).recording_time_source, 'unknown')
	t.mock.timers.tick(2000)
	assert.equal(updates.length, 1)
})
