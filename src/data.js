export const DAY = 240;
export const VERSION = 1;
export const RESOURCES = { food: ['Food', 'leaf'], wood: ['Timber', 'wood'], stone: ['Stone', 'stone'], knowledge: ['Knowledge', 'spark'], tools: ['Tools', 'hammer'], herbs: ['Herbs', 'flower'] };
export const JOBS = {
  forage: { name: 'Forager', verb: 'Gathering fruit', icon: 'leaf', resource: 'food', rate: .21, skill: 'nature' },
  wood: { name: 'Woodcutter', verb: 'Gathering timber', icon: 'wood', resource: 'wood', rate: .19, skill: 'craft' },
  stone: { name: 'Stoneworker', verb: 'Gathering stone', icon: 'stone', resource: 'stone', rate: .14, skill: 'craft' },
  build: { name: 'Builder', verb: 'Building', icon: 'hammer', skill: 'craft' },
  farm: { name: 'Farmer', verb: 'Tending crops', icon: 'sprout', building: 'farm', resource: 'food', rate: .38, skill: 'nature' },
  fish: { name: 'Fisher', verb: 'Fishing', icon: 'fish', building: 'fishery', resource: 'food', rate: .35, skill: 'nature' },
  research: { name: 'Scholar', verb: 'Studying', icon: 'spark', building: 'school', resource: 'knowledge', rate: .16, skill: 'wisdom' },
  craft: { name: 'Artisan', verb: 'Making tools', icon: 'hammer', building: 'workshop', resource: 'tools', rate: .08, skill: 'craft' },
  heal: { name: 'Herbalist', verb: 'Gathering herbs', icon: 'flower', resource: 'herbs', rate: .09, skill: 'nature' },
  explore: { name: 'Explorer', verb: 'Exploring', icon: 'compass', skill: 'wisdom' },
  rest: { name: 'Free time', verb: 'Taking a break', icon: 'heart' },
};
export const BUILDINGS = {
  hut: { name: 'Palm cottage', desc: 'A warm home for four villagers. More homes make room for new families.', cost: { wood: 24, stone: 6 }, work: 30, radius: 1.35, icon: 'home', category: 'Village' },
  farm: { name: 'Kitchen garden', desc: 'Assign a farmer for a reliable food supply. Rain helps crops grow.', cost: { wood: 18, stone: 4 }, work: 22, radius: 1.3, icon: 'sprout', category: 'Food' },
  fishery: { name: 'Fishing lodge', desc: 'A workplace for fishers. Build near the shore; fishing pauses in storms.', cost: { wood: 28, stone: 8 }, work: 30, radius: 1.25, icon: 'fish', category: 'Food' },
  well: { name: 'Rainwater well', desc: 'Fresh water improves everyone’s wellbeing and protects against dry weather.', cost: { wood: 12, stone: 25 }, work: 32, radius: .9, icon: 'drop', category: 'Village' },
  workshop: { name: 'Workshop', desc: 'Artisans turn timber and stone into tools. Each tool costs 2 timber and 1 stone.', cost: { wood: 30, stone: 14 }, work: 40, radius: 1.35, icon: 'hammer', category: 'Work' },
  school: { name: 'Discovery hut', desc: 'Scholars earn knowledge to research improvements. Children learn here too.', cost: { wood: 35, stone: 12 }, work: 38, radius: 1.3, icon: 'spark', category: 'Work' },
  kitchen: { name: 'Community kitchen', desc: 'Shared meals reduce food consumption by 20% and lift village spirits.', cost: { wood: 32, stone: 20, tools: 5 }, work: 45, radius: 1.3, icon: 'bowl', category: 'Food', tech: 'cooking' },
  clinic: { name: 'Herbalist’s hut', desc: 'Spend stored herbs automatically to help sick villagers recover.', cost: { wood: 26, stone: 18, herbs: 8 }, work: 36, radius: 1.2, icon: 'heart', category: 'Village', tech: 'medicine' },
  coop: { name: 'Chicken coop', desc: 'A flock of island chickens provides eggs each morning. No worker needed.', cost: { wood: 25, tools: 4 }, work: 30, radius: 1.1, icon: 'bird', category: 'Food', tech: 'husbandry' },
  observatory: { name: 'Star lookout', desc: 'The final piece of the island’s story. Scholars become 50% more effective.', cost: { wood: 60, stone: 50, tools: 15 }, work: 70, radius: 1.5, icon: 'moon', category: 'Work', tech: 'astronomy' },
  garden: { name: 'Flower garden', desc: 'A place to meet and relax. Each garden adds 3 happiness, up to 12.', cost: { wood: 8, herbs: 3 }, work: 12, radius: .8, icon: 'flower', category: 'Decor' },
  lantern: { name: 'Lantern post', desc: 'A pool of warm light for the evening. Build your own village atmosphere.', cost: { wood: 6, stone: 2 }, work: 8, radius: .35, icon: 'sun', category: 'Decor' },
  path: { name: 'Stepping stones', desc: 'Connect your village. Villagers move faster along stone paths.', cost: { stone: 1 }, work: 0, radius: .28, icon: 'path', category: 'Decor' },
};
export const TECHS = {
  tools: { name: 'Better tools', desc: 'Timber and stone gathering +30%.', cost: 20, icon: 'hammer' },
  farming: { name: 'Island agriculture', desc: 'Farmers produce 35% more food.', cost: 30, icon: 'sprout' },
  storage: { name: 'Careful storage', desc: 'Resource capacity increases from 250 to 600.', cost: 25, icon: 'box' },
  cooking: { name: 'Shared meals', desc: 'Unlock the community kitchen.', cost: 35, icon: 'bowl' },
  medicine: { name: 'Plant remedies', desc: 'Unlock the herbalist’s hut.', cost: 40, icon: 'heart' },
  husbandry: { name: 'Animal friendship', desc: 'Unlock chicken coops and adopt the island cat.', cost: 40, icon: 'bird' },
  sailing: { name: 'Coastal exploration', desc: 'Explore the old shipwreck and welcome its stranded traveller.', cost: 55, icon: 'boat', requires: 'tools' },
  teaching: { name: 'Passing it on', desc: 'Skills develop 50% faster. Children learn from adults.', cost: 65, icon: 'book', requires: 'farming' },
  astronomy: { name: 'Reading the stars', desc: 'Unlock the star lookout and the final mystery.', cost: 90, icon: 'moon', requires: 'sailing' },
};
export const TRAITS = {
  diligent: { name: 'Diligent', desc: 'Works 15% faster.' },
  adventurous: { name: 'Adventurous', desc: 'Explores 35% faster.' },
  green: { name: 'Green fingers', desc: 'Farms and forages 25% faster.' },
  social: { name: 'Sociable', desc: 'Builds friendships faster.' },
  artisan: { name: 'Handy', desc: 'Builds and crafts 25% faster.' },
  thoughtful: { name: 'Thoughtful', desc: 'Researches 25% faster.' },
};
export const MYSTERIES = [
  { id: 'grove', name: 'The whispering grove', x: -10, z: -6, type: 'tree', hint: 'The roots surround an old stone bowl. An explorer could find out why.', stages: [
    { name: 'Follow the roots', work: 55, desc: 'Send an explorer to investigate the ancient tree.' },
    { name: 'Bring the grove to life', work: 70, cost: { herbs: 12 }, tech: 'farming', desc: 'Research Island agriculture and bring 12 herbs.' },
  ], reward: 'The grove flourishes. Foraging improves by 30%, and the Harvest Gathering tradition is unlocked.' },
  { id: 'cave', name: 'The echoing cave', x: 9, z: -6, type: 'cave', hint: 'Something glimmers behind a fallen wall of stone.', stages: [
    { name: 'Read the markings', work: 65, desc: 'An explorer can decipher the symbols at the entrance.' },
    { name: 'Open the passage', work: 90, cost: { tools: 8 }, tech: 'tools', desc: 'Research Better tools and bring 8 crafted tools.' },
  ], reward: 'A mineral seam! Stone gathering improves by 30%. You recovered 40 stone and 30 knowledge.' },
  { id: 'wreck', name: 'A sail on the horizon', x: 11, z: 6, type: 'shipwreck', hint: 'A wreck lies in the shallows. There might be someone aboard.', stages: [
    { name: 'Find a safe crossing', work: 70, tech: 'sailing', desc: 'Research Coastal exploration before approaching the wreck.' },
    { name: 'Bring them home', work: 70, cost: { wood: 30, food: 20 }, desc: 'Bring 30 timber and 20 food for the rescue. Leave a spare bed.' },
  ], reward: 'A traveller joins your village, bringing 12 tools and the Lantern Evening tradition.' },
  { id: 'arch', name: 'The tidekeeper’s arch', x: -1, z: -9, type: 'arch', hint: 'Four worn constellations. A promise someone left behind.', stages: [
    { name: 'Piece together the story', work: 100, tech: 'astronomy', desc: 'Research Reading the stars and solve the other three mysteries.' },
    { name: 'Light the way home', work: 120, cost: { herbs: 20, tools: 12 }, building: 'observatory', desc: 'Complete a Star lookout, then bring 20 herbs and 12 tools.' },
  ], reward: 'The arch shines again. Your people have made this island a home. The village keeps growing beyond the story.' },
];
export const NODES = [
  { id: 'fruit', type: 'forage', name: 'Fruit grove', x: -8, z: 5, icon: 'leaf' },
  { id: 'forest', type: 'wood', name: 'Timber stand', x: -10, z: 0, icon: 'wood' },
  { id: 'quarry', type: 'stone', name: 'Stone outcrop', x: 10, z: 0, icon: 'stone' },
  { id: 'herbs', type: 'heal', name: 'Wild herbs', x: 4, z: -5, icon: 'flower' },
];
export const TRADITIONS = {
  welcome: { name: 'Shared supper', desc: 'Spend 20 food. Everyone restores energy and feels happier for a day.', cost: { food: 20 }, icon: 'bowl' },
  harvest: { name: 'Harvest gathering', desc: 'Spend 30 food and 8 herbs. Farmers work 50% faster for one day.', cost: { food: 30, herbs: 8 }, icon: 'sprout', mystery: 'grove' },
  lanterns: { name: 'Lantern evening', desc: 'Spend 20 wood and 10 food. Friendships grow twice as fast for one day.', cost: { wood: 20, food: 10 }, icon: 'sun', mystery: 'wreck' },
};
export const COLORS = ['#e9a04f','#59b8a8','#dc7988','#727ec2','#c6a964','#7baa69','#b486bb','#e47955'];
export const NAMES = ['Mira','Kai','Nola','Tavi','Lumi','Oren','Sora','Ari','Iris','Rowan','Koa','Rin','Cleo','Ash','Wren','Elio'];
export const EVENTS = [
  { id: 'baskets', title: 'Gifts from the tide', text: 'A sealed basket washes onto the beach. The contents are dry, but the basket itself would make a fine supply of weaving material.', options: [ { text: 'Share the food', gain: { food: 24 } }, { text: 'Salvage the materials', gain: { wood: 20, tools: 2 } } ] },
  { id: 'visitor', title: 'The passing trader', text: 'A little sailboat anchors offshore. Its captain offers a trade before the wind changes.', options: [ { text: 'Trade 25 food for 8 tools', cost: { food: 25 }, gain: { tools: 8 } }, { text: 'Trade 20 timber for 25 knowledge', cost: { wood: 20 }, gain: { knowledge: 25 } }, { text: 'Share stories instead', gain: { knowledge: 5 } } ] },
  { id: 'turtle', title: 'A very small journey', text: 'Baby turtles have hatched by the beach. A few villagers want to help them reach the water.', options: [ { text: 'Help them on their way', gain: { knowledge: 8 }, happiness: 12 }, { text: 'Watch from a distance', gain: { knowledge: 15 } } ] },
  { id: 'seeds', title: 'Seeds in a pocket', text: 'Someone finds a packet of unfamiliar seeds tucked into an old coat. Planting them could be worth the effort.', options: [ { text: 'Plant an experimental crop (8 herbs)', cost: { herbs: 8 }, gain: { food: 40, knowledge: 12 } }, { text: 'Study the seeds', gain: { knowledge: 10 } } ] },
];
