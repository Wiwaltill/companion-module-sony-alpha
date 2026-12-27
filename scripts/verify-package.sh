#!/bin/sh
set -eu
version=$(node -p "require('./package.json').version")
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT
tar -xzf "sony-alpha-$version.tgz" -C "$root"
export TEST_PACKAGE="$root/sony-alpha"
test -s "$TEST_PACKAGE/companion/HELP.md"
grep -q 'ssh2@' "$TEST_PACKAGE/LICENSE"
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const manifest = JSON.parse(readFileSync(process.env.TEST_PACKAGE + '/companion/manifest.json'))
assert.equal(manifest.id, 'sony-alpha')
assert.equal(manifest.version, JSON.parse(readFileSync('package.json')).version)
assert.equal(manifest.isPrerelease, true)
assert.equal(manifest.runtime.type, 'node26')
assert.equal(manifest.runtime.entrypoint, '../main.js')
JS
node --test tests/module.test.mjs
