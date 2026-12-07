import cards from '../../desktop/crew-instruction-cards.json';
import behaviors from '../../desktop/crew-behaviors.json';
import voices from '../../desktop/crew-voices.json';

const byCrew=new Map(Object.values(cards).map(card=>[card.crewId,card]));
const styles:Record<string,string[]>=voices;

export function CrewInstructions({crewId}:{crewId:string}){
 const card=byCrew.get(crewId),voice=styles[crewId];
 if(!card||!voice)return null;
 const behavior=behaviors[crewId as keyof typeof behaviors];
 const sections=card.text.split(/^## /m).slice(1);
 return <details className="crew-instructions">
  <summary>Instructions and personality</summary>
  {behavior?<section><h4>{behavior.label}</h4><p>{behavior.method}</p><small>{Object.values(behavior.parts).join(' · ')}</small></section>:null}
  <h4>Voice</h4><p>{voice[0]}</p>
  <details><summary>Example phrasing</summary><p>{voice[1]}</p></details>
  {sections.map(section=>{
   const end=section.indexOf('\n');
   return <section key={section.slice(0,end)}><h4>{section.slice(0,end)}</h4><p>{section.slice(end+1).trim()}</p></section>;
  })}
  <small>Packaged role card · revision {card.revision} · <code title={card.sha256}>{card.sha256.slice(0,12)}</code></small>
 </details>;
}
