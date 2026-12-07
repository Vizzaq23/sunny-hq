const fs = require('node:fs');
const path = require('node:path');

const textures = {
  crew: 'crew-deck-sprites.png',
  blimp: 'morgans-blimp-key.png',
  actions: 'crew-actions.png',
  ship: 'ship-companion-key.png',
  walk: 'crew-walk.png',
  states: 'crew-pet-states.png',
  residents: 'island-residents.png',
};

function crewTexture(directory, kind = 'crew') {
  if (!Object.hasOwn(textures, kind)) throw Error('Unknown texture');
  const bytes = fs.readFileSync(path.join(directory, textures[kind]));
  return 'data:image/png;base64,' + bytes.toString('base64');
}

module.exports = { crewTexture };
