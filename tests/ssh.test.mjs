import test from 'node:test'
import assert from 'node:assert/strict'
import ssh from 'ssh2'
import { createHash, generateKeyPairSync } from 'node:crypto'
import { Camera } from '../dist/camera.js'
import { long, word } from '../dist/protocol.js'

// Synthetic PTP fixture for the transport contract. No camera captures.
const join = (...buffers) => Buffer.concat(buffers)
const string = (s) => join(Buffer.from([s.length + 1]), Buffer.from(s + '\0', 'utf16le'))
test(
	'pinned keyboard-interactive SSH, two forwarded channels, SDIO, read and movie button',
	{ timeout: 8000 },
	async (t) => {
		const key = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey.export({
			format: 'pem',
			type: 'sec1',
		})
		const fingerprint = 'SHA256:' + createHash('sha256').update(ssh.utils.parseKey(key).getPublicSSH()).digest('base64')
		const writes = []
		let channels = 0
		const server = new ssh.Server({ hostKeys: [key] }, (client) => {
			client.on('authentication', (ctx) => {
				if (ctx.method !== 'keyboard-interactive') return ctx.reject(['keyboard-interactive'])
				ctx.prompt([{ prompt: 'Password', echo: false }], (answers) =>
					answers[0] === 'fixture' ? ctx.accept() : ctx.reject(),
				)
			})
			client.on('tcpip', (accept, _reject, info) => {
				assert.equal(info.destIP, 'localhost')
				assert.equal(info.destPort, 15740)
				channels++
				const stream = accept()
				let bytes = Buffer.alloc(0),
					op
				const send = (type, ...parts) => {
					const data = join(...parts)
					stream.write(join(long(data.length + 8), long(type), data))
				}
				const ok = (id) => send(7, word(0x2001), id)
				stream.on('data', (chunk) => {
					bytes = join(bytes, chunk)
					while (bytes.length >= 8 && bytes.length >= bytes.readUInt32LE()) {
						const size = bytes.readUInt32LE(),
							type = bytes.readUInt32LE(4),
							p = bytes.subarray(8, size)
						bytes = bytes.subarray(size)
						if (type === 1) send(2, long(3), Buffer.alloc(16))
						if (type === 3) send(4)
						if (type === 6) {
							op = p.readUInt16LE(4)
							const id = p.subarray(6, 10)
							if (op === 0x9207) {
								assert.equal(p.readUInt32LE(10), 0xd2c8)
								continue
							}
							let data
							if (op === 0x1001)
								data = join(
									word(100),
									long(17),
									word(100),
									string('Sony'),
									word(0),
									long(1),
									word(0x9207),
									Buffer.alloc(16),
									string('Sony'),
									string('ILCE-7M4'),
									string('fixture'),
									string('test'),
								)
							if (op === 0x9202) data = join(word(300), long(0), long(1), word(0xd2c8))
							if (op === 0x9209) data = join(long(1), long(0), word(0xd21d), word(2), Buffer.from([0, 1, 0, 0, 0]))
							if (data) {
								send(9, id, long(data.length), long(0))
								send(12, id, data)
							}
							ok(id)
						}
						if (type === 12) {
							writes.push(p.readUInt16LE(4))
							ok(p.subarray(0, 4))
						}
					}
				})
			})
		})
		await new Promise((resolve, reject) => server.on('error', reject).listen(0, '127.0.0.1', resolve))
		const camera = new Camera(
			{ host: '127.0.0.1', username: 'test', password: 'fixture', fingerprint },
			server.address().port,
		)
		t.after(() => {
			camera.close()
			server.close()
		})
		assert.equal((await camera.open(() => {})).canToggle, true)
		assert.equal(channels, 2)
		assert.equal((await camera.read()).recording, false)
		await camera.toggle()
		assert.deepEqual(writes, [2, 1])
	},
)
