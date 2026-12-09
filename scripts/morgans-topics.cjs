const fs = require('node:fs');
const path = require('node:path');
const {profileLocation} = require('../desktop/persistence-lifecycle.cjs');

function readTopics(dataDir) {
  const {kind, file} = profileLocation(dataDir);
  if (!fs.existsSync(file)) return '';
  let topics;
  if (kind === 'json') {
    topics = JSON.parse(fs.readFileSync(file, 'utf8')).news?.preferences?.topics;
  } else {
    const {DatabaseSync} = require('node:sqlite');
    const db = new DatabaseSync(file, {readOnly: true, allowExtension: false});
    try {
      topics = db.prepare("SELECT json_extract(value, '$.news.preferences.topics') AS topics FROM state WHERE id=1").get()?.topics;
    } finally {
      db.close();
    }
  }
  if (topics == null) return '';
  if (typeof topics !== 'string' || topics.length > 500) throw Error('Invalid saved Morgans topics.');
  return topics.trim();
}

if (require.main === module) {
  try {
    const dir = process.env.SUNNY_DATA_DIR || path.join(require('node:os').homedir(), 'AppData', 'Local', 'Sunny HQ');
    console.log(JSON.stringify({topics: readTopics(dir)}));
  } catch {
    console.error('Sunny briefing topics could not be read.');
    process.exitCode = 1;
  }
}
module.exports = {readTopics};
