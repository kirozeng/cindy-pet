// Guardrails for the repeatable browser probe in perf.mjs. The thresholds are
// relative to the checked-in dev.25 baseline so normal machine variance does
// not become a brittle absolute FPS assertion.
import { readFile } from 'node:fs/promises'

const before = JSON.parse(await readFile('dist/perf/perf-before.json', 'utf8'))
const after = JSON.parse(await readFile('dist/perf/perf-after.json', 'utf8'))
const get = (set, name) => set.results.find(item => item.name === name)
const failures = []
const check = (condition, message) => { if (!condition) failures.push(message) }

const idleBefore = get(before, 'idle'), idleAfter = get(after, 'idle')
check(idleAfter.rafScheduled === 0 && idleAfter.rafExecuted === 0, 'idle scheduled RAF leaked')
check(idleAfter.nodesAfter === idleBefore.nodesAfter, 'idle DOM node count changed')

const pointerBefore = get(before, 'pointer'), pointerAfter = get(after, 'pointer')
check(pointerAfter.styleWrites <= pointerBefore.styleWrites * .82, `pointer style writes ${pointerAfter.styleWrites} > 82% baseline`)
check(pointerAfter.attrWrites <= pointerBefore.attrWrites * .95, `pointer attribute writes ${pointerAfter.attrWrites} > 95% baseline`)

for (const name of ['drag', 'grip-slide']) {
  const b = get(before, name), a = get(after, name)
  check(a.rafExecuted > 0, `${name} did not execute its RAF loop`)
  check(a.rafExecuted <= b.rafExecuted + 4, `${name} RAF count increased unexpectedly`)
  check(a.nodesAfter === b.nodesAfter, `${name} DOM node count changed`)
  check(a.styleWrites <= b.styleWrites * .82, `${name} style writes did not improve`)
}

const hidden = get(after, 'hidden')
check(hidden.rafScheduled === 0 && hidden.rafExecuted === 0, 'hidden transition scheduled RAF')
for (const item of after.results) {
  const b = get(before, item.name)
  check(item.svgAfter <= b.svgAfter, `${item.name} SVG node count grew`)
}

if (failures.length) {
  console.error(failures.join('\n'))
  process.exitCode = 1
} else {
  console.log('PASS performance regression', JSON.stringify({
    pointerStyle: [pointerBefore.styleWrites, pointerAfter.styleWrites],
    dragStyle: [get(before, 'drag').styleWrites, get(after, 'drag').styleWrites],
    gripStyle: [get(before, 'grip-slide').styleWrites, get(after, 'grip-slide').styleWrites],
    idleRaf: [idleBefore.rafExecuted, idleAfter.rafExecuted],
  }))
}
