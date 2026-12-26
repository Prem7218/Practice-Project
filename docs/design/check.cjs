// Lightweight contract and documentation checks. Run with node docs/design/check.cjs.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8')
const spec = JSON.parse(read('openapi.json'))
const api = read('api.md')
const states = read('states.md')
const schemas = spec.components.schemas
const ops = Object.values(spec.paths).flatMap(item => Object.values(item))
assert.equal(ops.length, 6)
assert.equal(new Set(ops.map(op => op.operationId)).size, 6)
const resolve = ref => ref.slice(2).split('/').reduce((item,key) => item[key], spec)
for (const [,ref] of JSON.stringify(spec).matchAll(/"\$ref":"([^"]+)"/g)) assert.ok(resolve(ref),ref)
for (const op of ops.filter(op => op.requestBody)) {
  assert.ok(op.parameters.some(p => p.name === 'Idempotency-Key' && p.required))
}
const actions = schemas.Command.oneOf.map(c => c.properties.action.const)
assert.equal(new Set(actions).size, 9)
assert.deepEqual(schemas.Receipt.properties.action.enum,['create', ...actions])
for (const name of ['create', ...actions]) assert.ok(states.includes('| '+name+' |'), name)

function check(value,schema) {
  if (schema.$ref) return check(value,resolve(schema.$ref))
  if (schema.const) assert.equal(value,schema.const)
  if (schema.enum) assert.ok(schema.enum.includes(value))
  if (schema.type === 'integer') assert.ok(Number.isInteger(value) && value >= schema.minimum)
  if (schema.type === 'string') {
    assert.equal(typeof value,'string')
    if (schema.pattern) assert.match(value,new RegExp(schema.pattern))
    if (schema.format === 'date-time') assert.ok(Number.isFinite(Date.parse(value)))
    if (schema.format === 'uuid') assert.match(value,/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i)
  }
  if (schema.type === 'object') {
    for (const key of schema.required) assert.ok(Object.hasOwn(value,key), key)
    for (const [key,v] of Object.entries(value)) {
      assert.ok(schema.properties[key],key)
      check(v,schema.properties[key])
    }
  }
}
const samples = api.split(/\r?\n/).filter(line => line.startsWith('{')).map(line=>JSON.parse(line))
assert.equal(samples.length,3)
check(samples[0],schemas.Create)
check(samples[1],spec.paths['/api/v1/tasks'].post.responses[201].content['application/json'].schema)
check(samples[2],schemas.Error)
for (const [,entry] of api.matchAll(/\x60(\{"action":.*?\})\x60/g)) {
  const input = JSON.parse(entry)
  check(input, schemas.Command.oneOf[actions.indexOf(input.action)])
}
for (const file of fs.readdirSync(__dirname).filter(f => f.endsWith('.md'))) {
  for (const [,link] of read(file).matchAll(/\]\(([^)#]+)\)/g)) assert.ok(fs.existsSync(path.join(__dirname,link)),link)
}
console.log('Passed local references, 6 operations, 9 actions, example shapes and design links.')
