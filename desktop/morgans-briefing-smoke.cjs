const assert = require('node:assert/strict');
const {News, initialNews} = require('./news.cjs');

async function check({win, state, emit, js, wait, nav, click, screenshot}) {
  const sizes = [[1440,900,'The Sunny'],[390,900,'Home']];
  const news = new News({state, changed:emit});
  for (const [width,height,origin] of sizes) {
    win.setContentSize(width,height);
    state.news = initialNews();
    const base = {category:'projects', summary:'Release notes from the publisher.', why:'Relevant to Robin’s vault.', nextStep:'Review the original notes.', publishedAt:'2026-12-02'};
    news.importCapture({items:['First release','Second release','Saved release'].map((title,i)=>({...base,title,url:'https://example.org/news/'+i,publishedAt:i===1?'2026-12-02T23:30:00-05:00':base.publishedAt}))});
    news.update(state.news.items[2].id,'saved');
    await nav(origin);
    await wait('document.querySelector(".morgans-shortcut")?.textContent.includes("2 new")');
    await js('document.querySelector(".morgans-shortcut").focus()');
    await screenshot('morgans-deck-'+width+'.png');
    win.webContents.debugger.attach();
    try {
      await win.webContents.debugger.sendCommand('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\r'});
      await win.webContents.debugger.sendCommand('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
    } finally {win.webContents.debugger.detach();}
    await wait('document.activeElement?.matches(".morgans-masthead h2")');
    assert.equal(await js(`document.querySelector('[aria-label="Dispatch status"]').value`),'unread');
    const titles=()=>js('Array.from(document.querySelectorAll(".morgans-story h3"),e=>e.textContent)');
    assert.deepEqual(await titles(),['First release','Second release']);
    const date=await js(`new Intl.DateTimeFormat(undefined,{timeZone:'UTC'}).format(Date.UTC(2026,11,2))`);
    const displayedDates=await js('Array.from(document.querySelectorAll(".morgans-story small"),node=>node.textContent)');
    assert.ok(displayedDates.every(text=>text.includes('Published '+date+'.')));
    const firstHeadlineVisible=await js('document.querySelector(".morgans-story h3").getBoundingClientRect().bottom <= document.querySelector(".journey-surface").getBoundingClientRect().bottom');
    assert.ok(firstHeadlineVisible,'First unread headline fits above the desktop or phone log');
    assert.ok(await js('document.documentElement.scrollWidth<=innerWidth'));
    await screenshot('morgans-unread-'+width+'.png');
    for(let remaining=1;remaining>=0;remaining--){
      await js(`Array.from(document.querySelector('.morgans-story footer').querySelectorAll('button')).find(b=>b.textContent==='Mark read').click()`);
      await wait(`document.querySelectorAll(".morgans-story").length===${remaining}`);
    }
    assert.equal(await js('document.querySelector(".morgans-empty h3").textContent'),'You’re caught up.');
    await click('.morgans-empty button');
    assert.equal((await titles()).length,3);
    await click('.morgans-back');
    await wait('document.activeElement?.matches(".morgans-shortcut")');
    assert.ok((await js('document.activeElement.textContent')).includes('No unread'));
    assert.ok(await js(origin==='Home'?'Boolean(document.querySelector(".harbor-world"))':'Boolean(document.querySelector(".helm-workspace"))'));
  }
}
module.exports={check};
