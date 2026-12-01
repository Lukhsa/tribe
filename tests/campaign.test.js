import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,place,assign,research,complete,afford,solved,mysteryError,startFamily,capacity,day} from '../src/sim.js';
import {BUILDINGS,TECHS,MYSTERIES,DAY} from '../src/data.js';
test('a resource-funded campaign reaches the ending without grants or cheats',()=>{
const s=newGame('Progression test');
const plan=[['farm',-3,7],['school',5,3],['workshop',-3,-4],['well',1,7],['hut',-6,-3],['clinic',4,-2],['kitchen',-6,1],['coop',0,-4],['observatory',3,-8],['garden',-6,7],['fishery',-10,7]];
const built=new Set();let family=false;
function job(i,name,target){const v=s.villagers[i];if(v.job!==name||v.exploreId!==target)assign(s,v.id,name,target);}
for(let n=0;n<DAY*35*10;n++){
 if(n%100===0){
  for(const[type,x,z]of plan)if(!built.has(type)&&(!BUILDINGS[type].tech||s.tech.includes(BUILDINGS[type].tech))&&afford(s,BUILDINGS[type].cost)){const r=place(s,type,x,z);if(r.error)throw new Error(type+': '+r.error);built.add(type);}
  for(const[id,t]of Object.entries(TECHS))if(!s.tech.includes(id)&&(!t.requires||s.tech.includes(t.requires))&&s.resources.knowledge>=t.cost&&complete(s,'school').length)research(s,id);
  if(complete(s,'farm').length)job(4,'farm');
  if(complete(s,'school').length)job(5,'research');
  job(3,s.buildings.some(b=>b.progress<1)?'build':complete(s,'workshop').length?'craft':'build');
  job(2,s.resources.herbs<30&&s.resources.stone>60?'heal':'stone');
  const m=MYSTERIES.find(m=>!solved(s,m.id)&&!mysteryError(s,m.id));
  if(m&&s.resources.wood>70)job(1,'explore',m.id);else if(s.villagers[1].job==='explore'&&s.villagers[1].exploreId&&!solved(s,s.villagers[1].exploreId)){}else job(1,'wood');
  if(!family&&(s.villagers[0].bonds[s.villagers[4].id]||0)>=25&&capacity(s)>s.villagers.length)family=!startFamily(s,s.villagers[0].id,s.villagers[4].id);
 }
 tick(s,.1);
 if(s.storyComplete){console.log(JSON.stringify({day:day(s),buildings:s.buildings.length,population:s.villagers.length,tech:s.tech.length,resources:s.resources,minHealth:Math.min(...s.villagers.map(v=>v.health)),storyComplete:s.storyComplete},null,2));assert.ok(s.tech.length===9);assert.ok(s.stats.births>0);assert.ok(s.villagers.every(v=>v.health>50));return;}
}
console.log(JSON.stringify({day:day(s),built:[...built],tech:s.tech,mysteries:s.mysteries,resources:s.resources,people:s.villagers.map(v=>({name:v.name,job:v.job,action:v.action}))},null,2));assert.fail('Campaign did not finish within 35 island days');
});
