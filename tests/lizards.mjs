// Every deed of the lizard, frame by frame, see deeds.mjs. node tests/lizards.mjs [0-5 ...], after a build.
import { watch } from './deeds.mjs'

const lizard = (lizardHead, lizardEyes, lizardBack, lizardTail, lizardPattern, lizardSkin) => ({ lizardHead, lizardEyes, lizardBack, lizardTail, lizardPattern, lizardSkin })
// The three kinds, and three that mix their parts.
await watch('lizard', [
  lizard('chameleon', 'round', 'crest', 'curl', 'plain', '#7ccfae'), lizard('gecko', 'slit', 'smooth', 'fat', 'leopard', '#f2c35a'), lizard('dragon', 'round', 'spikes', 'long', 'bands', '#e8743a'),
  lizard('gecko', 'round', 'crest', 'long', 'spots', '#dd8fab'), lizard('dragon', 'slit', 'smooth', 'curl', 'leopard', '#6d79bd'), lizard('chameleon', 'slit', 'spikes', 'fat', 'bands', '#8a8f9d'),
], { restless: true })
