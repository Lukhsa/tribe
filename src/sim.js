import { DAY, VERSION, JOBS, BUILDINGS, TECHS, TRAITS, MYSTERIES, NODES, TRADITIONS, COLORS, NAMES, EVENTS, RESOURCES } from './data.js';
import { onLand, edge, distance, findPath, rng } from './terrain.js';

const clamp=(n,a=0,b=100)=>Math.max(a,Math.min(b,n));
const uid=(s,p)=>p+(s.nextId++);
export const complete=(s,type)=>s.buildings.filter(b=>b.type===type&&b.progress>=1);
export const capacity=s=>complete(s,'hut').length*4;
export const resourceCap=s=>s.tech.includes('storage')?600:250;
export const day=s=>Math.floor(s.time/DAY)+1;
export const hour=s=>((s.time/DAY*24)+8)%24;
export const isNight=s=>hour(s)>=20||hour(s)<6;
export const solved=(s,id)=>s.mysteries[id].stage>=MYSTERIES.find(m=>m.id===id).stages.length;
export const afford=(s,cost={})=>Object.entries(cost).every(([k,v])=>(s.resources[k]||0)+1e-7>=v);
export function spend(s,cost={}) { if(!afford(s,cost))return false;for(const[k,v]of Object.entries(cost))s.resources[k]-=v;return true; }
export function gain(s,values) { for(const[k,v]of Object.entries(values))s.resources[k]=clamp(s.resources[k]+v,0,resourceCap(s)); }
export function log(s,text,type='info') { s.log.unshift({id:uid(s,'log'),text,type,day:day(s)});s.log=s.log.slice(0,80);s.notifications.push({text,type}); }
function villager(s,name,i,age=20) {
  return {id:uid(s,'v'),name,age,x:-2+(i%3)*1.1,z:3+Math.floor(i/3),color:COLORS[i%COLORS.length],skin:['#dca982','#b57b58','#e5bb96','#8d593f'][i%4],hair:['#513a2c','#392a25','#bd8144','#674630'][i%4],trait:Object.keys(TRAITS)[i%6],job:'forage',health:100,energy:90,happiness:80,skills:{nature:1,craft:1,wisdom:1},work:0,action:'Arriving',target:null,path:[],bonds:{},partner:null,familyDue:null,born:null,workTotal:0};
}
export function newGame(name='Driftwood Bay',seed=3817) {
  const s={version:VERSION,name:name.trim().slice(0,28)||'Driftwood Bay',seed,nextId:1,time:0,speed:1,resources:{food:75,wood:65,stone:35,knowledge:0,tools:0,herbs:12},villagers:[],buildings:[],tech:[],mysteries:Object.fromEntries(MYSTERIES.map(m=>[m.id,{stage:0,progress:0,paid:false}])),traditions:{},celebration:null,weather:'sunny',weatherUntil:DAY*.7,event:null,nextEvent:DAY*.65,eventCount:0,log:[],notifications:[],milestones:[],pet:false,storyComplete:false,settings:{sound:false,labels:true,quality:'high',reducedMotion:false},stats:{gathered:0,built:0,births:0},memories:[],savedAt:Date.now()};
  for(let i=0;i<6;i++){const v=villager(s,NAMES[i],i,21+i*3);v.job=['forage','wood','stone','build','forage','heal'][i];v.skills[JOBS[v.job].skill]=2; s.villagers.push(v);}
  s.villagers[0].bonds[s.villagers[1].id]=18;s.villagers[1].bonds[s.villagers[0].id]=18;
  s.buildings.push({id:uid(s,'b'),type:'hut',x:-3,z:0,rotation:0,progress:1},{id:uid(s,'b'),type:'hut',x:1,z:0,rotation:0,progress:1});
  log(s,'Six people, a sheltered bay, and a new beginning. Welcome home.','story');
  return s;
}
export function assign(s,id,job,target=null) {
  const v=s.villagers.find(v=>v.id===id);if(!v)return 'Villager not found.';
  if(v.age<16)return 'Children play, learn, and grow. They cannot be assigned work yet.';
  if(!Object.hasOwn(JOBS,job))return 'Unknown job.';
  const req=JOBS[job].building;if(req&&!complete(s,req).length)return `Build a ${BUILDINGS[req].name} first.`;
  v.job=job;v.target=null;v.path=[];v.work=0;v.exploreId=target;return null;
}
export function placementError(s,type,x,z) {
  const def=BUILDINGS[type];if(!Object.hasOwn(BUILDINGS,type))return 'Unknown building.';
  if(def.tech&&!s.tech.includes(def.tech))return `Research ${TECHS[def.tech].name} first.`;
  if(!afford(s,def.cost))return 'You need more resources.';
  if(!onLand(x,z)||edge(x,z)>.91||!onLand(x+def.radius,z)||!onLand(x-def.radius,z)||!onLand(x,z+def.radius)||!onLand(x,z-def.radius))return 'Choose a place on the island.';
  if(type==='fishery'&&edge(x,z)<.62)return 'Place the fishing lodge nearer the shore.';
  if(s.buildings.some(b=>distance(b,{x,z})<(BUILDINGS[b.type].radius+def.radius)*.98))return 'Leave some room between buildings.';
  if(Math.hypot(x,z-3)<def.radius+1.2)return 'Keep the gathering circle clear.';
  if(MYSTERIES.some(m=>distance(m,{x,z})<def.radius+2)||NODES.some(n=>distance(n,{x,z})<def.radius+1.4))return 'Keep this discovery or resource patch clear.';
  if(s.buildings.length>=180)return 'The island has room for 180 structures and path stones.';
  return null;
}
export function place(s,type,x,z,rotation=0) {
  const error=placementError(s,type,x,z);if(error)return {error};
  spend(s,BUILDINGS[type].cost);
  const b={id:uid(s,'b'),type,x,z,rotation,progress:type==='path'?1:0};s.buildings.push(b);
  for(const v of s.villagers){v.target=null;v.path=[];}
  if(type!=='path')log(s,`${BUILDINGS[type].name} planned. Assign a builder to finish it.`);
  return {building:b};
}
export function demolish(s,id) {
  const b=s.buildings.find(b=>b.id===id);if(!b)return 'Building not found.';
  if(b.type==='hut'&&b.progress>=1&&capacity(s)-4<s.villagers.length+s.villagers.filter(v=>v.familyDue).length/2)return 'Your villagers need these beds. Build another cottage first.';
  gain(s,Object.fromEntries(Object.entries(BUILDINGS[b.type].cost).map(([k,v])=>[k,Math.floor(v*.5)])));
  s.buildings=s.buildings.filter(b=>b.id!==id);for(const v of s.villagers){v.target=null;v.path=[];}return null;
}
export function research(s,id) {
  const t=TECHS[id];if(!Object.hasOwn(TECHS,id)||s.tech.includes(id))return 'Already researched.';
  if(!complete(s,'school').length)return 'Finish a Discovery hut first.';
  if(t.requires&&!s.tech.includes(t.requires))return `Research ${TECHS[t.requires].name} first.`;
  if(!spend(s,{knowledge:t.cost}))return 'You need more knowledge. Assign a scholar at the Discovery hut.';
  s.tech.push(id);log(s,`New discovery: ${t.name}. ${t.desc}`,'success');return null;
}
export function mysteryError(s,id) {
  const m=MYSTERIES.find(m=>m.id===id),state=s.mysteries[id];if(!m||!state)return 'Unknown mystery.';
  const st=m.stages[state.stage];if(!st)return 'This mystery is complete.';
  if(st.tech&&!s.tech.includes(st.tech))return `Requires ${TECHS[st.tech].name}.`;
  if(st.building&&!complete(s,st.building).length)return `Finish a ${BUILDINGS[st.building].name}.`;
  if(id==='arch'&&MYSTERIES.some(m=>m.id!=='arch'&&!solved(s,m.id)))return 'Solve the other three island mysteries first.';
  if(id==='wreck'&&state.stage===1&&capacity(s)<=s.villagers.length)return 'Build a cottage to give the traveller a bed.';
  if(!state.paid&&!afford(s,st.cost))return 'Gather the supplies listed below.';
  return null;
}
export function celebrate(s,id) {
  const t=TRADITIONS[id];if(!Object.hasOwn(TRADITIONS,id))return 'Unknown tradition.';
  if(t.mystery&&!solved(s,t.mystery))return 'Discover this tradition by completing its island mystery.';
  if(s.celebration&&s.celebration.until>s.time)return 'A celebration is already underway.';
  if(s.traditions[id]&&s.time-s.traditions[id]<DAY*2)return 'This tradition can be celebrated every two days.';
  if(!spend(s,t.cost))return 'You need more supplies for the celebration.';
  s.traditions[id]=s.time||.001;s.celebration={id,until:s.time+DAY};
  for(const v of s.villagers){v.happiness=clamp(v.happiness+20);v.energy=clamp(v.energy+20);}
  log(s,`${t.name} begins. Tonight belongs to the village.`,'story');return null;
}
export function startFamily(s,aId,bId) {
  const a=s.villagers.find(v=>v.id===aId),b=s.villagers.find(v=>v.id===bId);
  if(!a||!b||a===b||a.age<18||b.age<18||a.age>60||b.age>60)return 'Choose two adults aged 18–60.';
  if(a.parents?.includes(b.id)||b.parents?.includes(a.id)||(a.parents&&b.parents&&a.parents.some(p=>b.parents.includes(p))))return 'Choose adults from different families.';
  if(a.familyDue||b.familyDue)return 'This family is already expecting a child.';
  if((a.partner&&a.partner!==b.id)||(b.partner&&b.partner!==a.id))return 'One of these villagers already has a partner.';
  if((a.bonds[b.id]||0)<25)return 'They need a friendship of at least 25. Time together helps.';
  const expecting=s.villagers.filter(v=>v.familyDue).length/2;
  if(capacity(s)<=s.villagers.length+expecting)return 'Build a cottage for the new arrival.';
  if(!spend(s,{food:35}))return 'Set aside 35 food for a new family.';
  a.partner=b.id;b.partner=a.id;a.familyDue=b.familyDue=s.time+DAY;
  log(s,`${a.name} and ${b.name} are starting a family. A child will arrive in one day.`,'story');return null;
}
export function adoptCat(s) { if(s.pet)return 'Your cat already lives here.';if(!s.tech.includes('husbandry'))return 'Research Animal friendship first.';if(!spend(s,{food:15}))return 'You need 15 food.';s.pet=true;log(s,'A small ginger cat has decided this village is home.','story');return null; }
export function chooseEvent(s,index) {
  if(!s.event)return 'No event is waiting.';const event=EVENTS.find(e=>e.id===s.event.id),opt=event?.options[index];if(!opt)return 'Unknown choice.';
  if(!spend(s,opt.cost))return 'You do not have enough supplies for that choice.';
  gain(s,opt.gain||{});if(opt.happiness)for(const v of s.villagers)v.happiness=clamp(v.happiness+opt.happiness);
  log(s,`${event.title}: ${opt.text}.`,'story');s.event=null;return null;
}

function setTarget(s,v,target) {
  v.target=target;
  v.path=findPath(v,target,s.buildings,BUILDINGS);
  if(!v.path.length&&distance(v,target)>1.6){v.target=null;v.action='Waiting for a clear path';v.retry=3;}
}
function targetFor(s,v) {
  if(v.age<16){v.action=complete(s,'school').length?'Learning and playing':'Playing';const a=s.time*.04+Number(v.id.slice(1));return {x:Math.cos(a)*2,z:4+Math.sin(a)*1.3,kind:'play'};}
  if(v.energy<20||v.resting){v.resting=v.energy<90;v.action='Resting at home';const b=complete(s,'hut')[s.villagers.indexOf(v)%Math.max(1,complete(s,'hut').length)];return {x:b?b.x:0,z:b?b.z+1.8:3,kind:'rest'};}
  if(isNight(s)||v.job==='rest'){v.action=isNight(s)?'Evening by the fire':'Taking a break';const i=s.villagers.indexOf(v),a=i*2.4;return{x:Math.cos(a)*1.8,z:3+Math.sin(a)*1.8,kind:'rest'};}
  if(v.job==='build'){
    const b=s.buildings.filter(b=>b.progress<1).sort((a,b)=>distance(v,a)-distance(v,b))[0];
    if(!b){v.action='Waiting for a building plan';return{x:0,z:5,kind:'idle'};}
    return {x:b.x,z:b.z+BUILDINGS[b.type].radius+.5,kind:'build',id:b.id};
  }
  if(v.job==='explore'){
    const m=v.exploreId?MYSTERIES.find(m=>m.id===v.exploreId):MYSTERIES.find(m=>!mysteryError(s,m.id));
    if(!m||mysteryError(s,m.id)){v.action=m?(solved(s,m.id)?'Discovery complete':'Discovery needs supplies or research'):'Waiting for a discovery';return{x:0,z:5,kind:'idle'};}
    return{x:m.x,z:m.z+1.5,kind:'explore',id:m.id};
  }
  const job=JOBS[v.job],n=NODES.find(n=>n.type===v.job);
  if(n){const a=s.villagers.indexOf(v)*2.4;return{x:n.x+Math.sin(a)*1.1,z:n.z+Math.cos(a)*1.1,kind:'job'};}
  const bs=complete(s,job?.building);if(bs.length){const b=bs[s.villagers.indexOf(v)%bs.length];return{x:b.x,z:b.z+BUILDINGS[b.type].radius+.55,kind:'job',id:b.id};}
  v.action='Waiting for a workplace';return {x:0,z:5,kind:'idle'};
}
function productivity(s,v){
  let m=1+(v.skills[JOBS[v.job]?.skill]||0)*.07;
  if(v.trait==='diligent')m*=1.15;
  if(v.trait==='green'&&['farm','forage'].includes(v.job))m*=1.25;
  if(v.trait==='artisan'&&['build','craft'].includes(v.job))m*=1.25;
  if(v.trait==='thoughtful'&&v.job==='research')m*=1.25;
  if(v.trait==='adventurous'&&v.job==='explore')m*=1.35;
  if(s.tech.includes('tools')&&['wood','stone'].includes(v.job))m*=1.3;
  if(s.tech.includes('farming')&&v.job==='farm')m*=1.35;
  if(solved(s,'grove')&&v.job==='forage')m*=1.3;
  if(solved(s,'cave')&&v.job==='stone')m*=1.3;
  if(v.job==='research'&&complete(s,'observatory').length)m*=1.5;
  if(v.job==='farm'&&s.weather==='rain')m*=1.25;
  if(v.job==='farm'&&s.weather==='dry'&&!complete(s,'well').length)m*=.65;
  if(v.job==='farm'&&s.celebration?.id==='harvest')m*=1.5;
  return m*(.45+.55*v.health/100)*(.7+.3*v.happiness/100);
}
function finishMystery(s,id){
  const m=MYSTERIES.find(m=>m.id===id);log(s,`${m.name}: ${m.reward}`,'story');
  if(id==='cave')gain(s,{stone:40,knowledge:30});
  if(id==='wreck'){const v=villager(s,'Marin',s.villagers.length,28);v.skills.wisdom=5;v.job='research';s.villagers.push(v);gain(s,{tools:12});}
  if(id==='arch'){s.storyComplete=true;s.memories.push({day:day(s),text:'The tidekeeper’s arch shone again. This island became our home.'});}
}
function work(s,v,dt){
  const t=v.target;if(!t)return;
  if(t.kind==='rest'||t.kind==='play'||t.kind==='idle'){if(t.kind==='rest')v.action=v.resting?'Resting at home':isNight(s)?'Evening by the fire':'Taking a break';if(t.kind==='play')v.action=complete(s,'school').length?'Learning and playing':'Playing';if(t.kind==='idle')v.action=v.job==='build'?'Waiting for a building plan':v.job==='explore'?'Waiting for a discovery':'Waiting for a workplace';v.energy=clamp(v.energy+dt*(t.kind==='rest'?1:.3));if(t.kind==='play'&&s.tech.includes('teaching'))v.skills.wisdom=clamp(v.skills.wisdom+dt*.003,1,10);return;}
  const job=JOBS[v.job];v.action=job.verb;
  if(v.job==='fish'&&s.weather==='storm'){v.action='Waiting out the storm';return;}
  let amount=dt*productivity(s,v);v.energy=clamp(v.energy-dt*.095);
  v.skills[job.skill]=clamp(v.skills[job.skill]+dt*.006*(s.tech.includes('teaching')?1.5:1),1,10);v.workTotal+=dt;
  if(t.kind==='build'){
    const b=s.buildings.find(b=>b.id===t.id);if(!b||b.progress>=1){v.target=null;return;}
    b.progress=clamp(b.progress+amount/BUILDINGS[b.type].work,0,1);v.action=`Building ${BUILDINGS[b.type].name}`;
    if(b.progress>=1){s.stats.built++;log(s,`${BUILDINGS[b.type].name} is ready.`,'success');v.target=null;}return;
  }
  if(t.kind==='explore'){
    if(mysteryError(s,t.id)){v.target=null;return;}
    const m=MYSTERIES.find(m=>m.id===t.id),state=s.mysteries[t.id],st=m.stages[state.stage];
    if(!state.paid){spend(s,st.cost);state.paid=true;}
    state.progress+=amount/st.work;v.action=st.name;
    if(state.progress>=1){state.stage++;state.progress=0;state.paid=false;gain(s,{knowledge:10});v.target=null;
      if(state.stage>=m.stages.length)finishMystery(s,t.id);else log(s,`${m.name}: a new clue. ${m.stages[state.stage].desc}`,'story');}return;
  }
  if(v.job==='craft'){
    if(!afford(s,{wood:2,stone:1})){v.action='Needs 2 timber and 1 stone';return;}
    v.work+=amount*job.rate;
    if(v.work>=1&&s.resources.tools<resourceCap(s)){v.work-=1;spend(s,{wood:2,stone:1});gain(s,{tools:1});s.stats.gathered++;}
  }else if(job.resource){const n=amount*job.rate;gain(s,{[job.resource]:n});s.stats.gathered+=n;}
}
const milestoneDefs=[
  ['farm','Plant a kitchen garden',s=>complete(s,'farm').length,{food:20}],
  ['scholar','Build a Discovery hut',s=>complete(s,'school').length,{knowledge:12}],
  ['craft','Finish a workshop',s=>complete(s,'workshop').length,{wood:15,stone:10}],
  ['research','Make your first discovery',s=>s.tech.length,{knowledge:10}],
  ['friend','Grow a friendship to 25',s=>s.villagers.some(v=>Object.values(v.bonds).some(b=>b>=25)),{food:20}],
  ['mystery','Solve an island mystery',s=>MYSTERIES.some(m=>solved(s,m.id)),{tools:5}],
  ['family','Welcome a child',s=>s.stats.births>0,{food:30}],
  ['home','Light the tidekeeper’s arch',s=>s.storyComplete,{knowledge:50}],
];
export const goals=s=>milestoneDefs.map(([id,title,test,reward])=>({id,title,reward,done:s.milestones.includes(id)}));

export function tick(s,dt){
  if(!Number.isFinite(dt)||dt<=0||dt>5)return;
  const oldDay=day(s),night=isNight(s);s.time+=dt;
  if(night!==isNight(s))for(const v of s.villagers){v.target=null;v.path=[];}
  if(s.celebration&&s.time>=s.celebration.until)s.celebration=null;
  if(s.time>s.weatherUntil){const random=rng(s.seed+Math.floor(s.time)),w=['sunny','sunny','rain','cloudy','dry','storm'];s.weather=w[Math.floor(random()*w.length)];s.weatherUntil=s.time+DAY*(.55+random()*.8);if(s.weather==='storm')log(s,'A storm rolls in. Fishing pauses; gardens and foragers can still feed the village.');}
  if(s.time>=s.nextEvent&&!s.event){s.event={id:EVENTS[s.eventCount++%EVENTS.length].id};s.nextEvent=s.time+DAY*1.5;log(s,`${EVENTS.find(e=>e.id===s.event.id).title}. A choice is waiting in the journal.`,'event');}
  if(oldDay!==day(s)){
    for(const v of s.villagers){v.age+=v.age<16?1:.12;if(v.age>=16&&v.age<17){v.job='forage';v.target=null;}}
    const eggs=complete(s,'coop').length*16;if(eggs)gain(s,{food:eggs});
    const random=rng(s.seed+day(s)*7);if(day(s)%4===0&&s.villagers.length){const v=s.villagers[Math.floor(random()*s.villagers.length)];v.health=clamp(v.health-22);log(s,`${v.name} is feeling under the weather. A herbalist’s hut and herbs help recovery.`);}
  }
  const consumption=s.villagers.reduce((n,v)=>n+(v.age<16?.009:.018),0)*dt*(complete(s,'kitchen').length?.8:1);
  s.resources.food=Math.max(0,s.resources.food-consumption);
  const decor=Math.min(12,complete(s,'garden').length*3),well=complete(s,'well').length>0;
  for(const v of [...s.villagers]){
    const happyTarget=65+decor+(well?5:0)+(s.pet?4:0)+(s.celebration?20:0)+(s.resources.food>10?6:-30)+(capacity(s)>=s.villagers.length?0:-20);
    v.happiness=clamp(v.happiness+(happyTarget-v.happiness)*dt*.009);
    if(s.resources.food<=0)v.health=clamp(v.health-dt*.12,12,100);else v.health=clamp(v.health+dt*.018);
    if(v.health<90&&complete(s,'clinic').length&&s.resources.herbs>=.02*dt){s.resources.herbs-=.02*dt;v.health=clamp(v.health+dt*.25);}
    if(v.familyDue&&s.time>=v.familyDue){const p=s.villagers.find(p=>p.id===v.partner);v.familyDue=null;if(p)p.familyDue=null;
      const child=villager(s,NAMES[(s.villagers.length+3)%NAMES.length],s.villagers.length,0);child.parents=[v.id,p?.id].filter(Boolean);child.born=day(s);child.job='rest';child.x=v.x;child.z=v.z;child.color=v.color;s.villagers.push(child);s.stats.births++;log(s,`Welcome, ${child.name}! ${v.name}${p?' and '+p.name:''} have a new child.`,'story');}
    if(v.retry>0){v.retry-=dt;continue;}
    if(!v.target)setTarget(s,v,targetFor(s,v));
    if(v.energy<20&&!v.resting){v.resting=true;v.target=null;v.path=[];continue;}
    if(v.resting&&v.energy>=90){v.resting=false;v.target=null;v.path=[];continue;}
    if(v.path.length){const p=v.path[0],d=distance(v,p),fast=s.buildings.some(b=>b.type==='path'&&distance(v,b)<.8),speed=(v.age<16?1.3:1.05)*(fast?1.3:1)*dt;
      if(d<=speed){v.x=p.x;v.z=p.z;v.path.shift();}else{v.x+=(p.x-v.x)/d*speed;v.z+=(p.z-v.z)/d*speed;}v.action='Walking';
    }else work(s,v,dt);
    if(v.target?.kind==='play'&&Math.floor(s.time/8)!==Math.floor((s.time-dt)/8))v.target=null;
    if(v.target?.kind==='idle'&&Math.floor(s.time/4)!==Math.floor((s.time-dt)/4))v.target=null;
    if(v.target?.kind==='rest'&&!isNight(s)&&v.job!=='rest'&&!v.resting)v.target=null;
  }
  for(let i=0;i<s.villagers.length;i++)for(let j=i+1;j<s.villagers.length;j++){
    const a=s.villagers[i],b=s.villagers[j];if(distance(a,b)<4){const n=dt*.055*(a.trait==='social'||b.trait==='social'?1.5:1)*(s.celebration?.id==='lanterns'?2:1);a.bonds[b.id]=clamp((a.bonds[b.id]||0)+n);b.bonds[a.id]=a.bonds[b.id];}
  }
  for(const[id,title,test,reward]of milestoneDefs)if(!s.milestones.includes(id)&&test(s)){s.milestones.push(id);gain(s,reward);log(s,`Milestone: ${title}. A few extra supplies to celebrate.`,'success');}
}

export function serialize(s){return JSON.stringify({...s,notifications:[],savedAt:Date.now(),villagers:s.villagers.map(v=>({...v,path:[],target:null}))});}
export function deserialize(json){
  if(typeof json!=='string'||json.length>2_000_000)throw new Error('This save file is too large.');
  const s=JSON.parse(json);
  const num=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
  if(!s||s.version!==VERSION||typeof s.name!=='string'||s.name.length>60||!num(s.time,0,1e9)||!num(s.seed,0,2**32)||!num(s.nextId,1,1e9))throw new Error('This is not a compatible Tribe save.');
  if(!s.resources||Object.keys(RESOURCES).some(k=>!num(s.resources[k],0,1e6)))throw new Error('Invalid resources in save.');
  if(!Array.isArray(s.villagers)||s.villagers.length<1||s.villagers.length>100||!Array.isArray(s.buildings)||s.buildings.length>180)throw new Error('Invalid village in save.');
  const ids=new Set();
  for(const v of s.villagers){
    if(typeof v.id!=='string'||!/^v\d+$/.test(v.id)||ids.has(v.id)||typeof v.name!=='string'||v.name.length>40||!onLand(v.x,v.z)||!Object.hasOwn(JOBS,v.job)||!Object.hasOwn(TRAITS,v.trait)||!num(v.age,0,10000)||!num(v.energy,0,100)||!num(v.health,0,100)||!num(v.happiness,0,100)||!v.skills||['nature','craft','wisdom'].some(k=>!num(v.skills[k],0,10))||!v.bonds||Object.values(v.bonds).some(x=>!num(x,0,100))||![v.color,v.skin,v.hair].every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c))||(v.familyDue!==null&&!num(v.familyDue,0,1e9))||(v.parents&&(!Array.isArray(v.parents)||v.parents.some(p=>typeof p!=='string')))||(v.partner!==null&&typeof v.partner!=='string'))throw new Error('Invalid villager in save.');
    ids.add(v.id);v.path=[];v.target=null;v.work=0;v.retry=0;v.resting=false;
  }
  for(const b of s.buildings)if(!Object.hasOwn(BUILDINGS,b.type)||!onLand(b.x,b.z)||!num(b.progress,0,1)||!num(b.rotation,-100,100)||typeof b.id!=='string'||!/^b\d+$/.test(b.id)||ids.has(b.id))throw new Error('Invalid building in save.');else ids.add(b.id);
  if(!Array.isArray(s.tech)||s.tech.some(t=>!Object.hasOwn(TECHS,t))||!s.mysteries||MYSTERIES.some(m=>!s.mysteries[m.id]||!num(s.mysteries[m.id].stage,0,m.stages.length)||!Number.isInteger(s.mysteries[m.id].stage)||!num(s.mysteries[m.id].progress,0,1)))throw new Error('Invalid discoveries in save.');
  if(!['sunny','rain','cloudy','dry','storm'].includes(s.weather)||!num(s.weatherUntil,0,1e9)||!num(s.nextEvent,0,1e9)||!num(s.eventCount,0,1e9)||!s.stats||!num(s.stats.births,0,10000)||!num(s.stats.built,0,100000)||!num(s.stats.gathered,0,1e12)||!Array.isArray(s.milestones)||!s.traditions||!Array.isArray(s.memories)||!s.settings)throw new Error('Invalid simulation state in save.');
  if(s.event&&!EVENTS.some(e=>e.id===s.event.id))throw new Error('Invalid event in save.');
  if(s.celebration&&(!Object.hasOwn(TRADITIONS,s.celebration.id)||!num(s.celebration.until,0,1e9)))throw new Error('Invalid celebration in save.');
  if(!['high','low'].includes(s.settings.quality)||['sound','labels','reducedMotion'].some(k=>typeof s.settings[k]!=='boolean')||Object.entries(s.traditions).some(([k,v])=>!Object.hasOwn(TRADITIONS,k)||!num(v,0,1e9)))throw new Error('Invalid settings in save.');
  s.log=Array.isArray(s.log)?s.log.slice(0,80).filter(l=>typeof l.text==='string'&&typeof l.id==='string'):[];
  s.speed=1;s.notifications=[];return s;
}
