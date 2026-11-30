// Compile reviewed repository cards; never read cards from a worker's project at runtime.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const root = path.resolve(__dirname, '..');
function compile() {
 const roles = require('../desktop/crew-bindings.json');
 const result = {};
 for (const role of roles) {
  const text = fs.readFileSync(path.join(root, 'docs/crew-instructions', role.crewId + '.md'), 'utf8').replace(/\r\n/g, '\n').trim();
  if (!text.includes('Registry role `' + role.id + '`') || text.includes('\0') || Buffer.byteLength(text) > 4096) throw Error('Invalid crew instruction card: ' + role.crewId);
  result[role.id] = {crewId:role.crewId, access:role.access, revision:role.revision, capabilities:role.capabilities, sha256:createHash('sha256').update(text).digest('hex'), text};
 }
 return JSON.stringify(result, null, 2) + '\n';
}
if (require.main === module) {
 const target = path.join(root, 'desktop/crew-instruction-cards.json');
 const content = compile();
 if (process.argv.includes('--check')) {
  if (fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n') !== content) throw Error('Crew instruction bundle is stale. Run node scripts/compile-crew-instructions.cjs and review the diff.');
 } else fs.writeFileSync(target, content);
}
module.exports = {compile};
