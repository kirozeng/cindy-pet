// Every deed of the turtle, frame by frame, see deeds.mjs. node tests/turtles.mjs [0-8 ...], after a build.
import { watch } from './deeds.mjs'

const turtle = (turtleHead, turtleBack, turtleTail, turtlePattern, turtleSkin, turtleShell) => ({ turtleHead, turtleBack, turtleTail, turtlePattern, turtleSkin, turtleShell })
// The three kinds, and six that mix their parts: each head with each shell, each shell with each tail.
await watch('turtle', [
  turtle('round', 'dome', 'stub', 'plates', '#b9d08c', '#a9653f'), turtle('horned', 'studded', 'club', 'plain', '#b7a6cb', '#56788a'), turtle('finned', 'scallop', 'splash', 'waves', '#a9dde0', '#e98a7d'),
  turtle('round', 'studded', 'splash', 'petals', '#f8dcbb', '#7d64a8'), turtle('round', 'scallop', 'club', 'rings', '#fbf1e2', '#e3b55e'), turtle('horned', 'dome', 'splash', 'waves', '#9aa0ae', '#33323c'),
  turtle('horned', 'scallop', 'stub', 'petals', '#eadbe8', '#5f8a5f'), turtle('finned', 'dome', 'club', 'rings', '#a9dde0', '#a9653f'), turtle('finned', 'studded', 'stub', 'plates', '#b9d08c', '#e98a7d'),
], { restless: true })
