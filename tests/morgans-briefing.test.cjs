const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {DatabaseSync}=require('node:sqlite');
const {readTopics}=require('../scripts/morgans-topics.cjs');
const {News,initialNews}=require('../desktop/news.cjs');

test('publisher calendar dates retain their precision and invalid days are rejected',()=>{
 const news=new News({state:{news:initialNews(),projects:[]},changed(){}});
 const item={title:'Release',url:'https://example.org/release',summary:'Notes',why:'Project',nextStep:'Read',category:'projects'};
 news.importCapture({items:[{...item,publishedAt:'2026-12-02'}]});
 assert.equal(news.data.items[0].publishedAt,'2026-12-02');
 news.importCapture({items:[{...item,publishedAt:'2026-12-02T23:30:00-05:00'}]});
 assert.equal(news.data.items[0].publishedAt,'2026-12-02T23:30:00-05:00');
 assert.throws(()=>news.importCapture({items:[{...item,publishedAt:'2026-02-30'}]}),/Invalid publication date/);
});

test('collector reads only saved topics, including updated and cleared preferences',t=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'sunny-topics-'));
 t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));
 const json=path.join(directory,'state.json');
 assert.equal(readTopics(directory),'');
 const news=new News({state:{news:initialNews()},changed(){}});
 news.preferences({roles:'private role',location:'private city',topics:'Obsidian plugins'});
 fs.writeFileSync(json,JSON.stringify({news:news.data}));
 assert.equal(readTopics(directory),'Obsidian plugins');
 const db=new DatabaseSync(path.join(directory,'sunny.sqlite'));
 try{
  db.exec('CREATE TABLE state(id INTEGER PRIMARY KEY,value TEXT)');
  db.prepare('INSERT INTO state VALUES(1,?)').run(JSON.stringify({news:news.data}));
  assert.throws(()=>readTopics(directory),/Both SQLite and JSON/);
  fs.unlinkSync(json);
  assert.equal(readTopics(directory),'Obsidian plugins');
  news.preferences({topics:''});
  db.prepare('UPDATE state SET value=? WHERE id=1').run(JSON.stringify({news:news.data}));
  assert.equal(readTopics(directory),'');
 }finally{db.close();}
});
