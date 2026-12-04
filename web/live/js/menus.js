// ================= MENUS, SETTINGS, GAME LIFECYCLE =================
(function(){
'use strict';
// Game version shown on the main menu. Bump it with every update.
const GAME_VERSION={number:'27.34',name:'Garages',date:'2026-12-03'};
// CHANGELOG: every editor (person or AI) adds an entry here for each update, newest first, and bumps GAME_VERSION.
// Put the name of the person who asked for the change in `by` (shown next to the version). Older entries whose author wasn't recorded say 'Unrecorded'.
const CHANGELOG=[
  {v:'27.34',by:'Andrew',name:'Garages',date:'2026-12-03',changes:[
    'New Motor Pool: a concrete bunker with sloped steel armour and three buttress fins down each side, a deep lit vehicle bay under a dark steel visor, chevron-striped door posts and a roll-up door. On the roof: a vent unit, a lattice mast with a blinking beacon, and a yellow crane holding an ammo crate.',
    'New Artillery Foundry: an arched hangar of riveted, rust-streaked steel with dark ribs and skylights along the ridge, a yellow gantry with a light bar over two swing doors, and pipes along its side. A riveted silo is piped into a furnace tower with glowing vents and a smoking stack.',
    'Both carry your army colour, and vehicles they make now drive out of their own garage: the Motor Pool door rolls up and the Foundry doors swing open as each one comes out. Units from other buildings still leave from the base\'s keep, bay or deploy hatch.',
  ]},
  {v:'27.33',by:'Andrew',name:'Build Hatches',date:'2026-12-03',changes:[
    'Build hatches: every spot inside a base where a military building can go (HQs, Fortresses, Airbases, Ports and Towns) now has a blast hatch set into the ground, like the one on the Fortress landing pad. Buy a Barracks, Motor Pool, Artillery Foundry or Helipad there and the hatch slides open, then the building slowly rises out of the shaft on its lift as it is built, with warning lamps flashing and dust kicking up. It stands on the lift when finished. If it is destroyed or demolished, the lift sinks and the hatch closes again.',
    'Fortresses: the two curved gun-pit barricades in the courtyard are gone. Artillery Battery guns still stand at the same two spots, and troops now only walk around the gun itself.',
  ]},
  {v:'27.32',by:'Andrew',name:'Bases and Bridges',date:'2026-12-03',changes:[
    'Brought in the team\'s latest work from GitHub (everything since 27.31):',
    'Shipyards: a new baked, textured Shipyard with robotic welding arms that slide along rails beside the slip, welding arcs and spark showers while it builds, and smoking rooftop stacks. The Port yard is laid out anew: a shorter slip, the Shipyard and its water further along the quay, and the command post, ops building, garage and crane in new places.',
    'Ports: coastal Fortresses and Towns are now Ports, each with a walled harbour, a sea gate and a Shipyard. Only Ports build boats, and a Port Town builds only a Barracks and a Shipyard. Base incomes: HQ 18, Fortress 6, Town 15, Port 12, Airbase 10.',
    'Base building: buy Military buildings (one of each) and Economy buildings (two of each) straight from a base\'s Build tab, and train units in its Train tab. Every base keeps one Construction Rover for the fortifications outside it (Pillboxes, Watchtowers, Radar Stations, Flamethrower and AA Emplacements): rovers are no longer recruited, and a lost one is replaced after 60 s. Right-click a rover onto an unfinished site to help build it.',
    'Armoured health bars: a chamfered bezel with the army\'s crest, a damage trail, a pulse when critical, squad notches and HP ticks, rank pips, a healing cross, and markers for rovers and garrisons.',
    'Base Intel: click an enemy or Locals base to see its gate, sea gate and defence health, wall posts, sea guns and defenders (from your last look at it under the fog of war). Clicking a base\'s name plate picks that base.',
    'Bigger HQs and Fortresses, smaller Airbases. Airbases build Barracks, Helipads and Hangars.',
    'Roads and bridges: smooth grades with gravel embankments and white edge lines, cleaner junctions, roads lined up with the bridges; new bridges with asphalt decks, parapets, box girders and stay cables; reworked railway ballast and embankments.',
    'Twin Valleys has a new layout: 13 bases, among them Midvale Keep, Saltbay, Frostridge and the Ports of Aldwick and Brennock, with a reshaped coast and new bridges.',
  ]},
  {v:'27.31',by:'Keegan',name:'Map Symbology',date:'2026-12-01',changes:[
    'Fixed and sharpened the top-layer minimap and strategic map icons so HQ stars, Fortress shields, Town skylines, Airbase jets, Port anchors and Tactical POI diamonds all render in crisp faction/neutral colors with tight dark halos.',
  ]},
  {v:'27.30',by:'Keegan',name:'Tactical POIs',date:'2026-12-01',changes:[
    'Separated Tactical POIs (Colony Ring Farms and upcoming Watchtowers) from Major Settlements: POIs are excluded from Zones Held, victory conditions, Empire base lists, permanent ground capture rings and floating settlement nameplates.',
    'Halo Wars-style POI control: Ring Farms must be actively manned to hold and collect their income and manpower bonus; vacating flips control back to neutral.',
    'Helldivers 2-style top-layer minimap symbology: revised distinct classification badges for HQ, Fortress, Town, Airbase, Port and Tactical POIs, rendered on the top layer above units and visible from match start.',
    'Click-to-inspect POI card: selecting a Ring Farm opens its lore, tactical effects and live status in the panel to the right of the Command panel.',
  ]},
  {v:'27.29',by:'Keegan',name:'Clean Perimeters',date:'2026-12-01',changes:[
    'Cleared legacy map clutter and placeholder props: removed extra perimeter junk around Ring Farms, pre-placed countryside wrecks, ruins, crashed ships, checkpoints, old octagonal bunkers and sandbag trenches (trenches will be redesigned later). Open-map tactical flavor is now focused on Colony Ring Farms and the upcoming Watchtower.',
    'Cleaned up base perimeters: removed decorative blast wall covers, HESCOs, sandbags, car wrecks, random tank traps and outer floodlights around bases. Base interiors and build-site platforms stay as they are.',
    'Reduced transient combat vehicle wrecks on the battlefield (capped at 6 active, lower drop rate, faster fade).',
  ]},
  {v:'27.28',by:'Andrew',name:'Shipyard Walkways',date:'2026-12-01',changes:[
    'The Shipyard is wider: its side walls stand further out, so there is a concrete walkway inside along both sides of the slip; the roof, the cradle arms and the crane reach out to the new walls.',
    'Walled Ports: the front gate is further along the front wall, toward the corner on the harbour side, and the road from the countryside now runs to it.',
    'The new gunboat sits in every Shipyard\'s slip (an unclaimed port\'s too) instead of the old placeholder hull.',
  ]},
  {v:'27.27',by:'Chris',name:'Clear Fields',date:'2026-12-01',changes:[
    'The old farms are gone now that the ring farms are in: no more farmhouses, barns, silos, windmills and crop fields round the towns, HQs and fortresses (or their desert and snow stand-ins), and no more colony farmstead outposts (hab pods, hydro barns, silos and water reclaimers with their hedges and field walls) out in the countryside. Military posts and roadside stops take their place. The desert\'s oil fields stay.',
  ]},
  {v:'27.26',by:'Chris',name:'Ring Farms',date:'2026-12-01',changes:[
    'Keegan\'s Colony Ring Farm is in the game. Skirmish maps now have walled farm compounds out in the countryside: a large Ring Farm toward the middle of the bigger maps and two to four Small Ring Farms out past the towns. Each one has a fortified outer wall, an irrigation canal, crop fields of wheat and soybeans, a central farm building with grain silos, floodlight towers, a crop-dusting drone, a plough rover and a ground decal that blends into the land. Desert maps get the desert versions.',
    'They are bases you can capture: walk in through one of the road gates and hold the middle. A Ring Farm pays $8 a tick and 1.2 manpower, a Small Ring Farm $5 and 0.6. Neither has build plots or a garrison of its own.',
    'Their walls are solid. Troops and vehicles go in and out by the roads only. The south-west gate has a door that drops for the side that holds the farm and stays shut to everyone else.',
    'Infantry can man the fighting decks on the walls, 9 on a Ring Farm and 6 on a Small Ring Farm, with cover like a fortress (less damage taken, harder to hit, longer range).',
    'With the Locals on, unclaimed farms are held like any other base, a few more on the large farm than on the small ones.',
    'A held farm can be shelled to rubble: order an attack on its farm building (troops never pick it as a target on their own, though splash still hurts it). The ruins pay nothing and nobody can take them. Park a Construction Rover on the capture pad beside the farm building to rebuild it for your side ($90 and 18 s for a Ring Farm, $60 and 12 s for a small one, with no enemies inside).',
    'Roads, railways, trees, rocks and other countryside scenery keep off a farm\'s ground.',
  ]},
  {v:'27.25',by:'Chris',name:'Thinner Ranks',date:'2026-11-30',changes:[
    'About 60% fewer Locals in every base they hold: their garrisons are less than half the size, and their walls are manned at 40% of the posts (spread evenly round the walls) instead of every post. Their gates still shut, and the farther bases are still the tougher ones.',
  ]},
  {v:'27.24',by:'Andrew',name:'New Gunboat',date:'2026-11-30',changes:[
    'New Gunboat, modelled in Blender with detailed textures: twin catamaran bows, an armoured hull with a sponson on each side, three twin-gun turrets (the centre one and one on each sponson; the sponson guns swing round to follow the target as far as their side allows), an octagonal command bridge with orange-lit windows and a radar and antenna mast, cargo hatches either side of a deck channel, and four fusion thrusters glowing at the stern. Worn olive and grey paint with rust, hazard stripes and orange marker lights.',
    'Shipyards: the gunboat being built sits in the Shipyard\'s slip, and when it is finished it sails out of the slip into the harbour basin (every boat built there sails out). The next hull rises into the slip once the last one is clear.',
    'The main menu\'s carrier battle has the new gunboats.',
  ]},
  {v:'27.23',by:'Andrew',name:'Menu Refresh',date:'2026-11-30',changes:[
    'Main menu battles on the current look: the carrier battle sails the new sea (rolling waves, whitecaps and the sky mirrored on the water) under a real sky, the desert battle is fought across wind-shaped sand dunes with cacti, scrub and dune grass, and every scene has the textured trees and scanned rocks of the battlefield, with snow-capped rocks and snow-laden pines on the ice.',
    'New loading-screen art.',
    'Walled Ports no longer show a capture flag pole in the yard.',
  ]},
  {v:'27.22',by:'Andrew',name:'Clear Yards',date:'2026-11-30',changes:[
    'Inside a Port\'s walls the yard stays clear: no more fields, farm buildings, rocks, ruins, beach grass, trees, grazing animals or loose gabion walls inside the compound.',
    'The Port basin keeps its piers along one quay only, leaving the other side clear.',
  ]},
  {v:'27.21',by:'Andrew',name:'Harbour Walls',date:'2026-11-30',changes:[
    'Walled Ports: a Port is now a walled harbour compound. Its basin, quays, Shipyard and buildings sit inside the walls, and the front gate opens onto the road.',
    'The walls run down to the shoreline, and the sea-gate stands at the end of the quays, where the basin meets the sea. Hold the Port and its sea-gate keeps enemy boats out; knock the gate down to sail in.',
    'The Shipyard is built over the water at the head of the basin, with piers, cranes and a command post, ops buildings and garages along the quays.',
  ]},
  {v:'27.20',by:'Andrew',name:'Spring Clean',date:'2026-11-30',changes:[
    'Housekeeping: 53 old files the game no longer loads (unused far-view textures, old ground textures and a test page) are gone from the published game, making room for new content.',
  ]},
  {v:'27.19',by:'Andrew, Keegan',name:'Sea-Gates',date:'2026-11-30',changes:[
    'New Howitzer, built in Blender by Keegan: the H-175 half-track. It now stops and digs its spades in before it fires (1.4 s, and as long to pack up before it drives), raises its gun to the angle for the range, recoils in its cradle and rocks the hull, vents smoke sideways from the muzzle brake, and throws its spent case out of the turret\'s rear doors. The shell flies the arc the barrel points it on.',
    'Ports rebuilt in Blender: an armoured drydock shipyard, a breakwater sea wall, and a sliding sea-gate with a crane. A held Port\'s sea-gate keeps enemy boats out of its cove, with a turret on each side of it; knock it down to sail in. Boats inside a breached or unclaimed Port\'s cove count toward taking it, alongside troops on land. The Dockyard is now the Shipyard.',
    'Railways rebuilt: rounded gravel ballast and embankments, continuous welded steel rails with no jagged joints, sleepers that follow the curves and grades, and smooth rails over road crossings.',
    'Clicking another army\'s unit shows its card (read-only).',
  ]},
  {v:'27.18',by:'Andrew',name:'Smooth Asphalt',date:'2026-11-30',changes:[
    'Roads blend seamlessly into junctions: roads and junctions share one asphalt surface, the darker wheel tracks fade out smoothly into each junction, and the white edge lines run as one continuous line round every corner.',
    'Gravel shoulders: no more vertical seams or black triangles on tight junction corners.',
    'Railway level crossings never sink under sloping roads or vanish when you zoom out, road lines no longer show through the crossing deck, and the crossing stop bars keep clear of the rails, even where the road crosses at an angle. Stop bars now have a weathered road-paint look.',
  ]},
  {v:'27.17',by:'Andrew',name:'Fog and Steel',date:'2026-11-30',changes:[
    'Fixed the fog of war showing bright patches that changed as you zoomed: crop fields, roads, rail beds, rocks and everything else lying on the ground no longer poke through it. The dark veil now lies just above them.',
    'New main menu title in the style of the game\'s logo: DAWGS in brushed-steel stencil letters, UPRISING in glowing green.',
  ]},
  {v:'27.16',by:'Andrew',name:'Homestead',date:'2026-11-30',changes:[
    'Farmsteads rebuilt in Blender: a tall weathered farmhouse with a steep gable, stacked four-pane windows, a sagging rust-red shingle roof, clapboard siding, a covered porch with a corrugated awning and a teal screen door, a crooked stovepipe chimney, a barrel, a wagon wheel and a cellar door, set firmly into slopes; and a four-legged steel lattice windmill with five spinning slate-blue blades.',
    'Roads: hairpin U-turn loops between neighbouring junctions are gone, sharp V-shaped kinks are smoothed out (short links into junctions too), and a junction where just two roads meet at an angle now curves smoothly lane by lane (Brackwater\'s south gate).',
    'Railways: the gravel ballast is solid and meets the gravel beside it edge to edge (no see-through fade), the embankment top sits flush with the ballast and its foot is planted in the ground.',
  ]},
  {v:'27.15',by:'Andrew',name:'Clean Junctions',date:'2026-11-30',changes:[
    'Road junctions cleaned up: no more redundant cut-corner slip roads, triangular islands where two roads already meet, or short roads that lead nowhere (on Great Clench: Rimewatch\'s east gate, south of Fort Sleet, north-east of Hollin).',
    'Crossroads no longer twist into bowties or lose their paving: each junction is rebuilt around the roads that actually meet there, in order round it, loose road ends join a junction within 7.5 m, and the curved corners stay smooth. Checked on 2, 4, 6 and 8-player Great Clench.',
  ]},
  {v:'27.14',by:'Andrew',name:'Crossroads',date:'2026-11-30',changes:[
    'Roads and intersections overhaul: Blender-baked weathered asphalt and curb-free feathered gravel shoulders, a 5-vertex cross-section (no ground poking through on hills), 3D vertex-welded intersections with curved outer white edge lines and stop bars on the right lane only, smoothed bends (no jack-knifes or city-wall overlaps), and self-loop and orphan stub cleanup.',
    'Railroad crossings: grounded, with weathered-asphalt sloped approach ramps, solid double-sided ramp walls, right-lane stop bars, flush ballast joins, and height registration so trucks, cars and units drive smoothly up and over crossings instead of clipping through.',
    'Remodeled the civilian crossover SUVs in Blender (body and trim locked at 1:1 scale, no floating parts, flush tinted glass, roof rack, fender flares, alloy wheels).',
    'Enlarged Airbases: a 54 x 7 m runway with a Blender-baked slab and tire-skid texture, plus new Blender-modeled armored hangars and an air traffic control tower.',
    'Added the Monumental Relay Spire landmark (modeled in Blender) outside Crossway on Great Clench, with a glowing cyan energy beam.',
  ]},
  {v:'27.13',by:'Andrew',name:'Clean Slate',date:'2026-11-30',changes:[
    'Fixed the page closing while a battle loads, which kept breaking multiplayer starts. Every battle a page had played stayed in memory after it ended (the grass around the camera kept being re-scattered for every old battle, and the command bar kept a hold on it), so each new start, failed start or rejoin added the whole battle again until the page ran out of memory and closed. Leaving a battle now frees it completely.',
  ]},
  {v:'27.12',by:'Chris',name:'Hold the Walls',date:'2026-11-30',changes:[
    'The Locals are far better defended. Every post on their walls (or round the ring at an open base) is manned from the first second, up to the full wall of a Garrison Drill III base (51 squads on a fortress), and their garrisons inside are about twice as big as before.',
    'Their gates are shut: a walled base the Locals hold only opens to them, at the strongest gate there is. Knock it down (or wait until every one of them is dead) to get in. Once the last of them falls the gate swings open for whoever takes the base.',
    'Each Locals soldier is a little less tough than before (85% health, plus up to 50% more at the farthest bases), and their wall troops don\'t get the drill\'s extra range.',
    'The AI armies fight the Locals at an edge (more damage dealt to them and to their gates, less taken from them) and only march on a Locals base with an army big enough to take it, so they keep expanding: in a 30-minute test the AIs took the near towns and airbases in the first 10 minutes and the nearer fortresses by about 25.',
  ]},
  {v:'27.11',by:'Chris',name:'Locals',date:'2026-11-30',changes:[
    'New: the Locals. In Skirmish and multiplayer land battles, every base nobody holds at the start (towns, cities, airbases, fortresses and empty HQs) is held by its own people: a third side that is hostile to every army. They defend their base and nothing else: they fight anything that comes close, chase a short way and go back home, and never attack, expand or build.',
    'How tough they are depends on how far the base lies from the HQs: the nearest unclaimed bases hold a single squad, the farthest hold machine guns, rocket teams and armed pickups, all tougher than usual. Bases are graded Scattered, Armed or Entrenched; the grade shows on the base\'s map label and in its info panel.',
    'A base can\'t be taken while any of its Locals still stand in or near its ring: clear them out, then move in as usual. Whoever takes it first gets a one-off cash bounty, bigger the tougher the base was. The AI armies have to fight their way through them too.',
    'New models, built in Blender: desert raiders in robes and check head-wraps, arctic hunters in fur hats, parkas and goggles, and partisans in field jackets, beanies and scarves (two outfits each, an armband in the Locals\' colour), plus an old pickup technical with a shielded gun and a gunner in the bed, painted for each land.',
    'Setup: a Locals switch on the Skirmish screen and in the multiplayer lobby (on by default). Rush, Horde and carrier battles are unchanged.',
  ]},
  {v:'27.10',by:'Andrew',name:'Back In',date:'2026-11-30',changes:[
    'Multiplayer: rejoining works when you left a battle before it got going. A host whose screen closed while the other players were still loading the map could not get back in (the others waited two and a half minutes before letting the army go, and the rejoin gave up after 45 seconds). Now the army is handed back as soon as its own player asks for it, even if no turn has been played yet.',
  ]},
  {v:'27.9',by:'Andrew',name:'Road Works',date:'2026-11-29',changes:[
    'Roads rebuilt: a weathered military asphalt surface baked in Blender (grit, tar seams, tyre wear and grimy kerbs), bends smoothed so wide roads no longer fold into dark triangles on tight turns, and every junction laid as one clean concrete pad whose corners curve round, with kerbs that sweep from one road into the next.',
    'Railways rebuilt: crushed-stone ballast on a packed-earth bed, oiled timber sleepers with bolted tie plates and steel rails, and the track bed and its embankments kept off the asphalt wherever they meet a road.',
    'Level crossings: where a railway crosses a road, an armoured concrete-and-steel deck carries the track across, with barriers and stop lines on the road and signal posts with twin flashing red lamps and a crossbuck.',
  ]},
  {v:'27.8',by:'Chris',name:'Closed Cliffs',date:'2026-11-29',changes:[
    'Sea cliffs tie back into the land at the ends of each stretch: the last rock face folds down into the ground (and the sea floor) instead of ending in an open shell you could see through and under from some angles.',
  ]},
  {v:'27.7',by:'Chris',name:'Rough Seas',date:'2026-11-29',changes:[
    'Sea cliffs fixed: the rock faces were drawn inside out. They now face the sea, their height follows the land behind them all along the coast (taller where the ground is high, lower where it drops away), and the top folds back and lies on the ground instead of standing above it, with broken rock and bare soil fading into the grass behind the edge. Rock detail no longer repeats from face to face, and the foot is darker where the sea wets it.',
    'The water is rebuilt. The surface detail now has the same fine scale everywhere (swell, chop and ripples drifting different ways) instead of one stretched pattern, and the waves come from a grid that follows the camera: eight waves per map with their own directions and sizes, rising and falling in wandering sets so no two stretches of sea move alike. Colour runs from clear shallows to deep blue, the sky shows in the water at a low angle, and white water churns against the foot of the cliffs.',
    'Sea spray: waves burst against the cliffs in sheets of spray and mist (a particle effect rendered in Blender), and a low wash of spray rises where the breakers reach the beaches. They come in sets along the coast near where you are looking.',
    'Fixed the pale flat patches in the sea (wave crests showing through the fog of war, which now darkens the water itself), and the thin ice floes that showed as flat plates in arctic water are gone (the icebergs stay).',
  ]},
  {v:'27.6',by:'Andrew',name:'Driveways',date:'2026-11-29',changes:[
    'Buildings across a road from their base get proper driveways: the base\'s paving and kerbs no longer run over the road. One driveway runs from the base to the edge of the road and another from the road on to the building, open to the road with no kerb between them, and the painted chevrons and building numbers stay off the asphalt.',
  ]},
  {v:'27.5',by:'Chris',name:'Deep Woods',date:'2026-11-29',changes:[
    'Forests stop vehicles: tanks, trucks and every other ground vehicle can no longer drive through trees and path around woods instead. Infantry still walk through. Artillery, bombing runs and nukes that fell the trees open the ground up again, so you can blast a road through a forest. If a map\'s woods would cut a base off completely, a narrow track through them is cleared at the start.',
    'Infantry in forests: the enemy now has to come much closer to see them at all, not just to shoot them, and snipers are the hardest to find (about a third of normal sight range, other infantry about 60%). They still take less damage from the cover of the trees, and every infantry unit now moves more slowly through the woods. All of it works anywhere in the forest, with no cover point to snap to.',
    'Thicker forests: woods are filled in with more trees between the old ones.',
    'Lost limbs: explosives and heavy guns (heavy machine guns, autocannons, aircraft guns and flak) can blow off an arm or a leg; rifles and pistols never do. The limb flies off with blood, and the soldier grabs at the wound (the other hand clamped on the shoulder, or both hands on the thigh), staggers or sits and struggles for 2 to 4 seconds, bleeding, before collapsing. Follows the Blood and dismemberment setting.',
    'Bodies lie better: soldiers who die on a slope lie along it instead of flat in the air, rifles drop flat on the ground instead of pointing up, arms no longer stay raised, and fallen bodies keep a human shape instead of folding into a ball. A soldier hit while crouched or kneeling flinches in place instead of balling up.',
  ]},
  {v:'27.4',by:'Andrew',name:'Sharp Front',date:'2026-11-29',changes:[
    'Combat balance pass: Snipers ($45 → $65, damage 70 → 52, reload 3.4 → 4.0 s) and Rocketeers ($45 → $58, damage 70 → 56, reload 3.0 → 3.5 s) no longer steamroll equal-cost opposition. Medium Tanks reload faster (2.6 → 2.2 s, burst refill 7.4 → 6.2 s) and Heavy Tanks are trimmed slightly (1100 → 950 HP, armour 20 → 16) so 4 Mediums vs 2 Heavies is a dead-even fight. Infantry skirmishes move faster (Riflemen 50 HP / 5.0 dmg, Machine Gunners 4.8 dmg). Heavy Helicopters gain durability (340 → 440 HP) and mobile AA helicopter multipliers are toned down so AA still wins equal-cost fights cleanly without shutting helicopters out.',
    'AI improvements: mobile AA production is now capped by existing AA count and army share instead of flooding dozens of AA trucks whenever enemy aircraft appear. AI armies now commit idle reserves and safe rear-area garrisons into late-game pushes, keep ground waves ground-capable, and focus-fire hostile walled gates in Skirmish (not just Rush).',
    'Menus & UI polish: Carrier Battle is now promoted to the Main Menu (with its own 1v1 / 3v3 launch card) and Tutorial sits right below it. Fixed the "wears our fallen" quote typo, Campaign "waits in orbit" log line, and Campaign enemy faction dropdown truncation (full blurb now shows cleanly below the menu). Tutorial now names the Crimson Legion instead of the Directorate and condenses Step 2 into a short bulleted card.',
    'Battle HUD polish: Carrier Battle\'s dual Breach/Shield panel now sits at top-left below the resource bar with 2-letter subsystem codes under each pip, tooltips on all 11 recruit buttons, and irrelevant ground controls (Manpower, All builders, Idle rovers, Rally all, Garrison) hidden. Rush objective cards (A1/A2) now jump the camera on click, solo Scoreboard hides the empty Send money column, the Command help box fits without scrolling, and the ResizeObserver menu warning is fixed.',
  ]},
  {v:'27.3',by:'Chris',name:'Sea Cliffs',date:'2026-11-29',changes:[
    'Rocky coasts become sea cliffs: where high ground meets the water, the land keeps its height to the edge and drops steeply into deep water, faced with rock cliffs modelled in Blender (layered strata ledges, buttresses and fissures, a rubble foot in the surf and a rim folding back into the land). Grey-brown rock on grassland, sandstone in the desert, cold dark rock with snow on its ledges in the arctic. No beach or dunes on a cliff top.',
    'New beach grass: the dune tufts are now clumps of marram grass and sea oats built in Blender from free CC0 grass and wheat models (Quaternius), grey-green at the root and bleached straw at the tips.',
    'Craters blend into the ground: the thrown-up earth fades out over a wider, broken edge, and the hole\'s lip matches the rim around it instead of showing a hard line.',
  ]},
  {v:'27.2',by:'Chris',name:'Smooth Shores',date:'2026-11-29',changes:[
    'Smoother coastlines on every map, the Map Editor\'s included: the shoreline no longer zig-zags with the terrain grid. The ground along the water is eased into a smooth waterline with a gentle beach sloping into the sea, so the surf and breakers run in clean curves. Bases, ports, causeways, bridges and channels keep their shape.',
    'Beaches lead into the land through a band of low dunes: grassy sand dunes with tufts of beach grass on grassland coasts, the dune sea\'s own sand in the desert, and grey shingle with snowdrifts behind it in the snow. Low ground inland is no longer painted as beach.',
  ]},
  {v:'27.1',by:'Chris',name:'Wild Country',date:'2026-11-29',changes:[
    'Roads and railways stay clear: nothing can be built on them ("Keep the road clear." / "The railway is in the way."), and field walls, hedgerows, fences and yard clutter that a road or railway runs through leave a gap for it.',
    'The buildings an army starts with (and every Devtest building) never sit on a road or railway: roads and railways are routed round them and round the free building spots, and any that still end up on a line move to a clear spot nearby.',
    'Blowing sand: the fixed plumes that looked like smoke are gone. Low, drifting veils of sand now rise off random dune crests, roll downwind and fade, then come up somewhere else. Snow does the same on arctic drifts. The Storm weather makes them thicker, faster and more frequent.',
    'Ice floes no longer look like flat cyan cut-outs: they float higher with snowy, bevelled tops, ride the swell with the high-detail water (it used to wash right over them), keep apart instead of merging into odd shapes, and show a deep-teal skirt under the water.',
    'New palm trees: four stylised palms modelled in Blender from free CC0 models (Quaternius), each with its own lean and height, swaying in the wind.',
    'Wildlife: seagulls wheel over the coasts, vultures circle the desert and gather over the fallen, dolphins porpoise and leap in open water, and whales cruise deep water, surfacing with a blow now and then. Horses, cattle, sheep and foxes graze the grassland, camels cross the desert, and wolf packs and arctic foxes roam the snow. They scatter from troops, vehicles, ships and explosions, then settle again. Visual only: no effect on play, and multiplayer is unaffected. Free CC0 models by Quaternius, animated in Blender.',
  ]},
  {v:'27.0',by:'Andrew',name:'Open Lanes',date:'2026-11-29',changes:[
    'Nothing stands on the roads any more: rocks, ruins, wrecks and bunkers that a road runs over are cleared away, and farms, harbour pieces, suburb houses, trees and rocks keep off the full width of the asphalt (they were checked against the old, narrower roads). Grass and ground cover no longer poke up through the road.',
    'Bridges join their roads properly on every map: a road that crosses a bridge now runs straight down the middle of the deck and meets both ends head-on, with the asphalt running right up to the deck. The Devtest bridge\'s deck is one smooth surface over its causeway, with no gaps where the ground showed through and no lip at the ends.',
  ]},
  {v:'26.99',by:'Chris',name:'Signed',date:'2026-11-29',changes:[
    'Patch notes: Chris\'s changes now carry his name (the Zeppelin fire and burn timing, Shore Leave, Oil and Snow, the Map Editor and its start screen, the in-game previews, Open Road and the Zeppelin frame).',
  ]},
  {v:'26.98',by:'Andrew',name:'Clear Field',date:'2026-11-29',changes:[
    'Grand Strategy has been retired and removed from the game: the nation mode (off the main menu since 26.76), its Nation screen, research, diplomacy and espionage, the island world map, the three extra nations, the Rebels and the Agent and Colonist units. Every other mode plays exactly as before.',
    'An old Grand Strategy save can no longer be resumed: the main menu clears it when you try.',
  ]},
  {v:'26.97',by:'Chris',name:'True Frame',date:'2026-11-29',changes:[
    'Zeppelin death: the bare girder frame left as the skin burns away now follows the airship\'s own hull all the way along, tapering into the tail and the nose, instead of standing out wider than the hull at the back (its shape had been taken from the tail fins). The fire along the hull follows the true hull too.',
  ]},
  {v:'26.96',by:'Andrew',name:'Highway Network',date:'2026-11-29',changes:[
    'Roads between bases now merge into shared trunk highways instead of laying duplicate parallel roads side by side, across all current and future maps.',
    'Road markings now form solid continuous lines between bases, and overlapping roads / T-junctions form clean concrete intersections with stop bars and no curbs cutting across lanes.',
    'Vehicles and infantry standing or moving on roads now align to the raised road surface (groundAlign and legIK use unitGround), so wheels, treads and boots no longer sink into the road.',
  ]},
  {v:'26.95',by:'Andrew',name:'Clean Lines',date:'2026-11-29',changes:[
    'The quick-action strip under the command card (Tactical nuke, Rally all, All military, All builders, Idle rovers, All aircraft, Garrison) now wraps onto a second row when there is no room, instead of running off the side, and tightens up when the card is narrow, so every button stays clickable at any window size.',
    'Fortification cards: the AA Emplacement shows its AA turret, and the Pillbox and the Flamethrower Emplacement show their towers, the Flamethrower side-on with its fuel tanks and a burst of flame so the two are easy to tell apart. Long names get short card labels (AA Turret, Flamethrower, Radar) and no card name splits in the middle of a word.',
    'Armies: each army\'s name sits clear of its flag. Messages: older messages fade to a readable level instead of disappearing, on a dark backing so they read over the battlefield. Pop-up notices sit on a dark rounded backing.',
    'No trees or grass grow inside the great wall (Crossway, Test Town) or within 8 m of it any more: they were poking through the rebuilt walls and towers.',
  ]},
  {v:'26.94',by:'Chris',name:'Open Road',date:'2026-11-29',changes:[
    'Map Editor: roads and railways look exactly as they do in battle (the cast-concrete highway with its steel kerbs, amber dashes and reflector posts; ballast, sleepers and rails), with high bridges where a road crosses water.',
    'Three road types: Dirt track, Road and Highway (twice as wide, with a double centre line and lane lines). On editor maps vehicles go a little faster on roads (12% on a road, 20% on a highway, 4% on a dirt track; troops get half that).',
    'Heights like Cities: Skylines: Page Up / Page Down raise or lower the next point while drawing (Shift for 5 m), or the picked point of a selected line. A line 4.2 m or more above the ground becomes an overpass on piers that units drive over while others pass beneath; 4.2 m or more below it, a tunnel with a concrete portal at each mouth, where units are out of sight and cannot shoot or be shot; in between, the ground is built up into an embankment or cut away into a cutting.',
    'Editing lines: the Edit tool picks a road or railway and shows its points: drag them, double-click the line to add one, Delete to remove one, Split here, Extend start or end. Starting a line on another line\'s end extends it; finishing on one joins them. Ends attach to a base\'s edge and follow it when the base moves.',
    'Railway stations: Add a station, then click the railway (the side you click is the platform side). They are built in battle like the stations at the game\'s own bases.',
    'Connect all bases by road: lays roads between all the bases the way the game does on its own maps (the shortest links that join them all, plus shortcuts where that goes the long way round), routed round steep ground, water and other bases, ready to adjust.',
    'The game\'s own maps open with their roads and railways turned into a few control points each, so they can be reshaped by hand.',
  ]},
  {v:'26.93',by:'Andrew',name:'Rally Forward',date:'2026-11-28',changes:[
    'Big group moves now gather on the selected unit nearest the destination instead of the group\'s middle, so units already out in front no longer wait at the back for the rest: everyone forms up at the front and the column moves off from there (the gathering arrow starts there too).',
    'Units heading for their place in the column go at their own full speed until they reach it, even after the column has set off; only then do they keep to the column\'s pace.',
  ]},
  {v:'26.92',by:'Andrew',name:'Pilot Light',date:'2026-11-28',changes:[
    'The Flamethrower Emplacement is rebuilt in Blender to match the Pillbox, as Andrew asked: the same tiered, eight-sided armoured tower with its footing, blast shutters, lit viewport, door, sandbag ring, barriers and razor wire, with a flame projector turret on the roof in place of the rotary cannon.',
    'The turret has a ball mount, a finned cooling jacket round the barrel, a flared nozzle with the igniter under it (its pilot light glows), two dark red fuel tanks with hazard bands standing on its back beside a pressure bottle, and armoured fuel hoses running along its flank. It swings round onto its target and the flame stream leaves the nozzle. The tower stays put, facing out from its base.',
    'Weathered like the Pillbox. The old plated revetment is gone. Same strength, range and flames as before.',
  ]},
  {v:'26.91',by:'Andrew',name:'Bulwark',date:'2026-11-28',changes:[
    'Crossway\'s great wall (and Test Town\'s on the Devtest range) is rebuilt in Blender from Andrew\'s concept: board-form concrete against brushed gunmetal steel. Sloped buttresses alternate with recessed ribbed-steel shutter bays under a chamfered, bolted steel collar; a grated catwalk runs along the top with the crenellated blast shields on the outer lip, so the troops manning it face out with cover; a buttress pier stands at every joint.',
    'Its four bastion towers are chamfered concrete bunkers with an angled steel visor band lit by amber and cyan slits, a rooftop pad with a comms mast, a banner in the owner\'s colour and a stair column on the city side: troops manning a tower now stand on its roof. The gatehouse has two battered gate towers, angled wing walls, a recessed armoured arch, an overhead steel gantry beam, guard pillboxes either side and hazard chevrons at the road; the blast doors still slide open into it.',
    'Weathered for the battle camera: rain streaks down the walls under the collar, darker dirt and moss along the foot of the wall, worn edges on the steel. The wall\'s apartment blocks are gone.',
  ]},
  {v:'26.90',by:'Andrew',name:'Room to Grow',date:'2026-11-28',changes:[
    'Devtest range: much more land in the middle of the island, north and south between the Fortress and the Port, with woods on it. The range is deeper to fit it.',
    'Devtest range: Test Town is now a city like Crossway on the Great Clench, with the same great wall round the whole city.',
    'Devtest range: the two ports moved onto open coast, since the new land would have closed in their harbours: Test Port Fortress stands on the new south shore, Test Port further east on the airbase island\'s south shore.',
  ]},
  {v:'26.89',by:'Andrew',name:'Solid Ground',date:'2026-11-28',changes:[
    'Units no longer sink through a base\'s deploy hatch or a Fortress\'s landing-pad blast hatch: vehicles drive and troops walk up over them. Units coming up out of a hatch still ride the lift.',
    'Troops (crouching ones most of all) no longer sink into the edges of roads: they stand on the road surface wherever any part of them is over it.',
  ]},
  {v:'26.88',by:'Andrew',name:'Great Clench',date:'2026-11-28',changes:[
    'Patrol lines: with Patrol picked (E, or the button in the Orders tab), press and drag on the ground to draw the line to patrol. The units walk it out and back, each keeping its place in the group, and fight whatever they meet. A click still patrols between where they are and that spot.',
    'The Great Isthmus is now called the Great Clench. The map itself is the same.',
  ]},
  {v:'26.87',by:'Andrew',name:'This Way',date:'2026-11-28',changes:[
    'When you send a big group somewhere, it gathers first and then moves off together. While it gathers, its selected units now show where they are really going: one arrow from the gathering point along the route to the destination (gold for a fight-move), with a ring on the gathering point. It stays until they arrive.',
  ]},
  {v:'26.86',by:'Andrew',name:'Reach Out',date:'2026-11-28',changes:[
    'The Howitzer\'s range is doubled, from 52 to 104 metres. Its minimum range, damage, rate of fire and splash are the same. With fog of war on it still needs its side to see a target before it can fire.',
    'Fixed a slowdown: a Construction Rover that could not reach its building site searched for a route across the whole map many times a second. It now tries again every two seconds.',
  ]},
  {v:'26.85',by:'Chris',name:'Sneak Peek',date:'2026-11-28',changes:[
    'Map Editor: a View box at the bottom of the sidebar. Game look (or the G key) draws the map close to how a battle shows it while you keep editing: bases with their walls, gates, towers and buildings, houses round the towns and tower blocks in the cities in the biome\'s style, forests as trees of their biome (palms and cacti in the desert, snowy pines in the snow), rocks on steep ground, asphalt roads with centre dashes, railways on ballast and sleepers, high bridges over water, the battle\'s water, and the sky and light for the time of day you pick. The editor\'s helpers (base discs and names, the yellow border) step aside until you switch back.',
    'Exact game view builds the map in the battle itself, with every army\'s starting units at its HQ, held at the start so nothing moves: no HUD but the minimap, a bar at the top to change the time of day, and Back to editing. It opens looking where you were looking in the editor, and the editor comes back looking where you were looking in the game.',
  ]},
  {v:'26.84',by:'Andrew',name:'Long Arm',date:'2026-11-28',changes:[
    'The Howitzer is rebuilt in Blender from Andrew\'s half-track concept, modelled properly rather than with its detail painted on: an armoured cab on two big off-road wheels (a wedge nose with a louvred grille, lamps and a toothed skid plate, fender flares and coil springs, a glazed cockpit on its left side, the commander\'s hatch, periscopes and vents on its right), a waist joint, and a tracked rear hull with five road wheels a side, an idler and a sprocket, armoured sponsons and a deck box.',
    'Its turret stands on a toothed ring: a pedestal, tall trunnion cheeks, a gun shield and the ammunition bustle behind; the long gun has its cradle, breech, recuperator, fume extractor and muzzle brake. It slews to its target, raises the gun to its firing angle and recoils with each shot; its tracks run and its front wheels roll and spring as it drives.',
    'Weathered like the other rebuilt vehicles. Same strength, speed, range and gun as before.',
  ]},
  {v:'26.83',by:'Andrew',name:'On a Roll',date:'2026-11-28',changes:[
    'The wheels on the Light, Medium and Heavy Anti-Air Vehicles and the Construction Rover now turn as they drive: forward and in reverse, faster on the outside of a bend, and the two sides against each other when one turns on the spot.',
    'The Construction Rover\'s wheels ride their own springs over rough ground now, like the AA vehicles\' (they were fixed to the hull).',
  ]},
  {v:'26.82',by:'Chris',name:'Way Out',date:'2026-11-28',changes:[
    'Map Editor: a Main menu button next to Test play in the top bar takes you straight back to the main menu (it asks first if you have changes you have not saved).',
  ]},
  {v:'26.81',by:'Chris',name:'Map Room',date:'2026-11-28',changes:[
    'The Map Editor now opens on a start screen: every map as a card with its picture, size and bases. A New map card starts a blank one; sort by last saved, name or size, show only the library or the game maps, cards or a list',
    'The column on the left shows the map you pick, with Edit map, Add to Skirmish (or Remove from Skirmish), Delete map and Export to file; double-click a card to open it. The editor\'s Maps button goes back to it',
    'The game\'s own maps are in it: Twin Valleys, Four Crowns, Hexfall and the Great Isthmus from Skirmish, the two Starfall Horde maps, Spearhead (Rush), the Tutorial and Devtest. Everything the battle builds on them comes in as pieces you can move or delete: the ground, water, biomes, bases and sectors, roads, bridges, railways, rocks, ruins, wrecks, outposts, farmsteads, trenches and forests',
    'Editing one of the game\'s maps saves your own copy in the library: the game\'s map stays as it is. Add a copy to Skirmish puts a copy of a Horde or Rush map on the Skirmish list',
    'Add to Skirmish puts a library map on the Skirmish map list for everyone on the team (single player for now; multiplayer lobbies still list the game\'s maps only)',
    'Maps can be up to 2400 × 2000 m in the editor (the Great Isthmus is 2200 × 1600)',
    'The editor\'s ground now looks like the battle\'s: the same grass, sand, snow and rock textures, blended where you spray one biome into another, with rock on the steep slopes and sand along the shore (no more chequered pattern)',
    'Farms are an asset now (Countryside > Farm): a farmhouse, barn, silo and windmill with a block of fields, turned with R like the other pieces. On editor maps the game no longer lays fields round every town on its own, so a desert town stays desert unless you put a farm there',
    'Test play has a Back to Map Editor button at the top of the screen: it ends the test and takes you straight back to the map you were working on'
  ]},
  {v:'26.80',by:'Andrew',name:'Flak Season',date:'2026-11-28',changes:[
    'The Medium Anti-Air Vehicle is rebuilt in Blender from Andrew\'s MAA-88 concept, modelled properly rather than with its detail painted on: an 8x8 armoured carrier with a wedge hull over the wheels, the driver\'s hatch and periscope on the glacis, lamp pods on the nose corners, a bull bar with tow shackles, a side door with its vision block, coil springs over every wheel, an engine grille and stowage box on the rear deck, and a rear door with two folded stabiliser arms. Its turret carries the four-missile block in its face, a cannon pod with two barrels on each side, and the radar panel turning on its mast at the back.',
    'The Light Anti-Air Vehicle is rebuilt the same way from Andrew\'s concept: a 4x4 armoured pickup with a faceted bonnet, a framed split windscreen, a bull bar with a winch, fender flares, a roof camera and light bar, and a roll cage back over the bed; in the armoured bed its turret stands on a pedestal, a cannon pod with two barrels on each side, with jerry cans and ammo boxes along the bed sides.',
    'Both are weathered like the Pillbox, the Heavy AA and the Construction Rover, and each of their wheels now rides its own spring over rough ground. Same strength, speed, range and guns as before.',
  ]},
  {v:'26.79',by:'Andrew',name:'Heavy Lifting',date:'2026-11-28',changes:[
    'The Construction Rover is rebuilt in Blender from Andrew\'s ECV-07 concept, modelled properly rather than boxes with the detail painted on: an armoured cab with a raked split windscreen in a heavy frame, a louvred grille between the lamp pods, a bull bar and a hazard bumper with tow hooks, a hand rail over the roof and down the pillar, an amber beacon and mirrors on arms; winch drums behind the cab, an equipment cabinet, side lockers and a fuel tank on a tread-plate deck; and eight chunky cross-country tyres.',
    'On the back, the crane: an operator\'s cab with big framed windows, the power pack, a counterweight with hazard chevrons, the boom foot and its hoist drum, the luffing ram, and the sand telescopic boom (three sections with wear-pad collars, a lattice window, hoses along the top) with its sheave head and the hook block hanging off it. Weathered like the Pillbox and the Heavy AA: chipped paint, rust at the edges, grime.',
    'Same as before in the field: the crane house swings and the boom lifts while it builds, the outriggers slide out and jack down when it stops. Same cost, speed and strength.',
  ]},
  {v:'26.78',by:'Andrew',name:'Patched Up',date:'2026-11-28',changes:[
    'Heavy Anti-Air Vehicle: no more see-through spots. The cab roof, the tops of the cab sides by the windows and the rims of the radar panels had holes you could see the ground through; the model is whole again.',
  ]},
  {v:'26.77',by:'Andrew',name:'Great Wall',date:'2026-11-28',changes:[
    'Great Isthmus: Crossway\'s city wall now stands outside the whole city, round the outer ring of the sprawl, instead of round the old centre. It is the same brutalist megawall (the gatehouse, the corner towers, the apartment stacks built into it, guard posts up the stair towers), three times as long, with a road inside it all the way round. Only on Great Isthmus for now; the other cities keep their walls.',
    'The gate street runs straight from the square out through the new gatehouse, where the country roads meet it. Garrison troops still muster in the old centre, and the wall-top posts are spread round the new wall.',
  ]},
  {v:'26.76',by:'Chris',name:'Drawing Board',date:'2026-11-28',changes:[
    'MAP EDITOR on the main menu: build a battle map by hand. It starts as a flat medium plain (900 × 520 m); drag the yellow dots on its border to make it bigger or smaller (300 × 200 up to 1600 × 1000 m)',
    'Terrain brushes: raise, lower, smooth, flatten, dig water and fill back to ground, with size and strength. Anything below sea level (0 m) is water: lakes, rivers, seas and coasts',
    'Biome spray: paint grass, desert or snow anywhere (or fill the whole map). The battle follows the paint: dunes, palms, adobe houses and oil fields in the desert; snow, pines and snowy roofs in the snow',
    'A sidebar of everything you can place: HQs (army start points), towns, cities, fortresses, airbases, port towns and port fortresses; rocks, boulders, forests, the ten ruins, bunkers, wrecks; adobe houses, pumpjacks, derricks and tank farms; log cabins, Nordic houses, chalets and colony huts; the colony outposts, military posts, walls and hedgerows. Search, place, turn (R or Shift + wheel), drag to move, Delete to remove; name your bases',
    'Roads and railways drawn like a city builder: click points and the line bends smoothly through them (or runs straight), snapping to the ends of other lines. A road across water becomes a high bridge ships sail under; a railway gets its own bridge',
    'Save to the team library (everyone working on the game sees the saved maps, so Claude can add a finished one to the game), open, save as a copy, delete; export / import a map file. Undo and redo (Ctrl Z / Ctrl Y)',
    'Test play: a skirmish on the map you are editing, an AI army on every other HQ; leave it (or Play again) to go straight back to the editor',
    'Grand Strategy is off the main menu for now (the mode itself is kept)'
  ]},
  {v:'26.75',by:'Chris',name:'Oil and Snow',date:'2026-11-28',changes:[
    'Desert oil fields: in the desert the farmsteads are now oil fields, modelled in Blender. Pumpjacks nod away (the crank turns, the pitman arms drive the walking beam, the horsehead lifts the rod), with drilling derricks and tank farms beside them',
    'Oil burns: shoot an oil piece and it leaks black smoke, then catches fire; when it goes it blows up in a fireball and the spill burns on under a column of black smoke for half a minute or more. A derrick topples. Scenery only: no damage to anything round it',
    'Adobe houses for the desert, also from Blender: a flat-roofed house with a stepped parapet, roof beams and a rooftop water tank; a two-storey house with a roof terrace and a wind tower; a domed house; and a courtyard compound. They stand in for the farmhouses, the outpost houses and the town houses in the desert, and each has its own rubble when it is destroyed',
    'Winter homes for the arctic: a log cabin with a stone chimney and a porch, a red Nordic timber house, an A-frame chalet and an insulated colony hut on stilts, all under snow, each with its own wreckage',
    'Snow settles on the roofs and ledges of every building in the arctic (bases, towns, cities, outposts and ruins), and in the desert the town and city walls and the old ruins take on the warm tones of mud plaster. Maps with desert and snow regions do this region by region',
    'New surfaces (ambientCG, CC0): hand-trowelled plaster for the adobe, painted plank siding, weathered shingles and snow'
  ]},
  {v:'26.74',by:'Andrew',name:'Silhouettes',date:'2026-11-28',changes:[
    'Strategic zoom icons are silhouettes now (Andrew\'s pick): zoomed out, each unit shows as the shape of what it is, in its army\'s colour with a dark edge, instead of a frame with a symbol in it. Three heads for a squad, a tank, a gun raised high for artillery, twin barrels pointed at the sky for anti-air (vehicles and emplacements), a helicopter with its rotor blades, a tilt-rotor for the VTOL, a jet for fighters and ground attack, a broad-winged plane for bombers and the Dropship, the Zeppelin, a warship (the Carrier with its flat deck and island, the Landing Craft blunt-nosed), trucks for the Rover (with its crane), the Technical (with its gun) and the Colonist, a fort for emplacements and bunkers, and a spiked creature for the Mange. Bigger units still get bigger icons; selected ones are outlined in white.',
  ]},
  {v:'26.73',by:'Andrew',name:'Skywatch',date:'2026-11-28',changes:[
    'The Heavy Anti-Air Vehicle is rebuilt in Blender from Andrew\'s concept, modelled properly this time rather than his drawings pressed onto boxes: a faceted armoured cab with a slit windscreen and framed side windows, raised door plates, a louvred grille, recessed lamps and mirrors on arms; an 8x8 chassis with its tanks, springs, exhaust and chunky cross-country tyres; a slewing mount on a toothed turntable; the four-tube launcher with the missiles\' noses in its tube mouths and big elevation gears on its trunnion; and the radar mast behind it, with a sensor head and two array panels.',
    'Weathered like the Pillbox: worn grey-olive paint chipped to bare steel along the edges, with rust creeping in from the edges and corners and running down the sides.',
    'Each of its eight wheels now rides its own spring over rough ground, and the stabiliser legs still fold up against the deck to drive. Same strength, speed, range and missiles as before.',
  ]},
  {v:'26.72',by:'Chris',name:'Shore Leave',date:'2026-11-28',changes:[
    'Landing Craft in land battles: a Dockyard now builds them (to order, like Boarding Marines). It carries up to 12 infantry of any kind. Select it and its Troops card recruits squads straight aboard while it lies at one of your Dockyards; or select infantry and right-click it to load them from a beach. Press Unload and click a spot on the shore: it sails to the nearest water it can reach, runs up on the beach, the troops file off and walk on to the spot, then it sails back to its Dockyard by itself. Sunk at sea, everyone aboard is lost; caught on the beach, they wade ashore',
    'VTOL Transport: Unload now asks where. Press Unload, then click the spot: the VTOL flies there, lands and puts the troops down (Shift-click queues it), instead of landing where it stands',
    'Delete units: a Delete button on the Orders card (or the Delete key) removes the selected units after a confirmation. They count as lost, and anyone aboard goes with them',
    'Aircraft say why they are heading home: "low on fuel", "badly damaged", "out of ammo", "bombs dropped", "no targets found" and so on, on their card, in the airbase list and over the plane for a few seconds after it turns back (always while it is selected)',
    'All aircraft carry more fuel: Interceptors 60 → 100 s aloft, Close Air Support 50 → 85, both bombers 90 → 150, the Dropship 120 → 190',
    'Upgraded Pillboxes reach 40% further (26 → 36 m) and upgraded Flamethrower Emplacements 45% further (16 → 23 m); the building card and the range ring show the upgraded range',
    'Airbase aprons grow in two more steps: 3 → 5 → 7 → 9 → 11 rearm stands ($460 and $600 for the new steps). The stands sit a little closer together to fit, and the corner hangars moved out to the ends of the apron',
    'Zeppelin: its MAC cannon reaches much further (64 → 100 m). The Heavy Anti-Air Vehicle\'s SAMs reach 80 m (was 50) to answer it'
  ]},
  {v:'26.71',by:'Andrew',name:'Open Seas',date:'2026-11-28',changes:[
    'Great Isthmus, after Andrew\'s mark-up: the strips of land that closed off the Northmere and the Southmere are gone, so both seas run straight out past the edge of the map to the open ocean.',
    'The rest of the map is walled in by a range of rugged snowy mountains along every edge that isn\'t sea: a chain of crests of mixed heights with spurs running inland, too high and steep for anything on the ground to cross. The land now runs right out to them instead of ending in a beach, and the start sites have moved about 50 m in to make room.',
  ]},
  {v:'26.70',by:'Keegan',name:'Spindrift',date:'2026-11-28',changes:[
    'Spindrift: the wind lifts sand off the dune crests and snow off the drifts and streams it downwind in wisps, and off the windward rims of mesas and ice crags. The plume is a looping flipbook rendered in Blender (a Cycles volume of streaky noise drifting along a rising, spreading, fading plume), one per crest; each gusts on its own clock, stretching and fading, so the field never pulses together',
    'Dunes, the sand ripples and snow ripples painted on the ground and the spindrift all follow the same wind on each map',
    'Rock textures on cliffs are projected from the side (triplanar), so mesa walls, crags, tors, cuesta edges and ridge faces show real rock instead of vertical smears, with bedding planes picked out in the rock',
    'Rock landforms dressed with the scanned rocks: tors are stacks of big rounded blocks with smaller ones perched on top, mesas have caprock slabs round the rim and scree round the foot, crags a cluster of tall shards, cuestas a line of blocks along the edge with fallen ones below',
    'Country roads keep clear of the rock landforms',
    'Infantry rolled back to the 26.66 models and textures: the 26.67 boot rebuild lost texture detail on the boots, suit and gear and did not fix the ankles. The proper ankle fix (foot pivot and weights in Blender) and elbow targets for the arms follow once approved',
  ]},
  {v:'26.69',by:'Keegan',name:'Downs and Tors',date:'2026-11-28',changes:[
    'Temperate landforms: green ground now rolls in long low downs with broad dry valleys between them, dotted with small hummocks. Like the dunes and drumlins they can be crossed and fade out round bases, the shore and high ground',
    'Rock landforms in temperate dead ground: granite tors (stacks of rounded blocks on a low rise) and cuestas (long tilted slabs that climb gently to a sheer edge). Same placement rules as the mesas and crags: well clear of bases, the routes between them, passes, bridges and water',
    'If a rock landform would cut a base off, only that one is left out now (before, all of them were dropped)',
    'Trees no longer grow on the rock landforms or on steep ground in either direction',
  ]},
  {v:'26.68',by:'Keegan',name:'Lay of the Land',date:'2026-11-28',changes:[
    'Biome landforms: the ground now takes the shape of its biome. Deserts roll with trains of dunes laid across the wind, gentle on the windward side and steeper on the lee, broken into crescents over broad swells; arctic ground is streamlined into drumlins, long smooth hills left by the old ice. Both can be crossed and fade out round bases, along the shore and on high ground',
    'Rock landforms in the dead ground of each biome: flat-topped mesas and buttes on sheer walls with a scree apron in the desert, clusters of jagged ice crags in the arctic. They block movement, so they are only placed well clear of bases, of the routes between them, of ridges and their passes, bridges, causeways and channels; if one would cut any base off from another, none are placed',
    'Every screen builds the same landforms from the map seed, so multiplayer stays in step',
  ]},
  {v:'26.67',by:'Keegan',name:'New Boots',date:'2026-11-27',changes:[
    'Infantry boots rebuilt in Blender for every marine kit: one combat boot that reads as part of the leg, with a round shaft rising from the ankle into the trouser, a tapered upper, a capped toe, a heel counter and a moulded sole. The old boot fell apart in the game mesh into a box with a cone on the heel, a loose plate and a spiky collar, which is what made the ankles look broken in every pose',
    'The trouser now tucks into the boot (no flared cuff), and the loose shin strap is gone',
    'Arms no longer wind round backwards to hold the rifle: when a hand would have to grip the gun from behind the shoulder line (rifle hung low at the hip, idle moves that swing it back), the gun comes forward to the hand instead',
  ]},
  {v:'26.66',by:'Andrew',name:'Quick Ground',date:'2026-11-27',changes:[
    'Great Isthmus should now start instead of dropping you back at the main menu: building its ground froze the page for up to a minute (longest with many armies), long enough for the browser to give up on it.',
    'Big maps load much faster: painting the ground checked every rock and ruin on the map for each of its half a million points, and the territory map measured every pixel against every base. Both now look only at what is close enough to matter. The battlefield comes out exactly the same; every map loads quicker, Great Isthmus most of all.',
  ]},
  {v:'26.65',by:'Keegan',name:'Black Box',date:'2026-11-27',changes:[
    'Automatic crash reports in every mode: while a battle runs the game keeps a heartbeat (version, map, mode, armies, memory, frame rate, the last errors). If the page dies (out of memory, a frozen or crashed tab), the next time you open the game it files a report; errors during a battle file one too. Reports go to the game\'s file store so they can be read and fixed',
    'The big maps use less memory: the fog of war no longer keeps a full copy of the terrain (about 50 MB less on Great Isthmus)',
  ]},
  {v:'26.64',by:'Keegan',name:'Quiet Town',date:'2026-11-27',changes:[
    'The clanging and pinging near settlements is gone: the settlement ambience loop is off, and so are the metal clinks added in 26.60 (rifle checks, rifles clattering when a soldier falls)',
    'Medium Tank: each open-topped track pod has a deck plate just above its track, so the track no longer shows through as a black patch',
  ]},
  {v:'26.63',by:'Keegan',name:'Mirror Image',date:'2026-11-27',changes:[
    'Mirrored deaths are in: about two in five captured falls play mirrored (the other side of the body leads), which doubles the captured death library. A left-side reaction mirrored gives the right-side one',
    'The old hand-keyed falls are back in the mix (about one in four), re-tuned for the current marine models: the legs end laid out on the ground and the arms go limp or take one of the arm alternates',
    'A dead soldier\'s rifle always drops as if from a limp hand (it could stand straight up off a clutching or flung arm)',
  ]},
  {v:'26.62',by:'Andrew',name:'Great Isthmus',date:'2026-11-27',changes:[
    'New map, Great Isthmus, drawn from Andrew\'s sketch: a huge battlefield (2.2 by 1.6 km) for two to eight armies, one side against the other. Two inland seas, the Northmere and the Southmere, leave a broad isthmus of green grassland between the two homelands; one side starts in the snowy south-west, the other in the snowy north-east. In a team battle your team (in multiplayer, the host\'s team) takes the west.',
    'The four towns nearest the middle are docks, two on each sea, so each side has a port on both. The seas are walled off from the ocean (and from each other) by mountain rims along the map edge. Crossway, the city, holds the middle.',
    'More armies, more bases: every army gets its own home sector (its HQ, a town, a fortress and an airbase), a start site nobody uses keeps a lone keep, and every two armies add a pair of bases in the middle, from 21 bases for a duel to 45 for four against four. The map card shows the layout for the armies you have set up.',
  ]},
  {v:'26.61',by:'Keegan',name:'Audibles',date:'2026-11-27',changes:[
    'Death alternates: each captured fall can get a variation on top: the knees buckle first, or the head snaps back with the hit',
    'The arms land differently each time: both limp, one flung out to the side, a hand clutched to the chest, or one reaching forward',
    'Deaths now mix the captured falls (about three in four) with the ragdoll. The old hand-keyed falls are left out: on the new marine models they end with the legs in the air',
  ]},
  {v:'26.60',by:'Keegan',name:'No Two Alike',date:'2026-11-27',changes:[
    'Deaths draw on every fall we have made: the motion-captured falls, the older hand-keyed falls and the ragdoll all take turns (blasts still throw the ragdoll or tear men apart). Each body falls at its own speed and lands at a slightly different angle, and the hand-keyed falls go limp in the arms too',
    'Falls are heard up close: the body and kit hitting the ground, then the rifle clattering a moment later',
    'Idles: every soldier stands his own way: his own idle speed and size, how long he stays still between idles, a head turned a touch, his weight on one hip, his own breathing. The captured idles (looking round, checking the rifle or a boot) come about half again as often, at each man\'s own rate, and the rifle checks click quietly when you are zoomed in',
  ]},
  {v:'26.59',by:'Keegan',name:'Visor',date:'2026-11-27',changes:[
    'The Light Tank has its proper turret back: the raked box with the sloped visor and three glowing sensor strips on top. The 11-25 tread re-bake had rebuilt it with the older sensor-node dome by mistake. Re-baked with the scrolling treads kept',
  ]},
  {v:'26.58',by:'Keegan',name:'Sure Footing',date:'2026-11-27',changes:[
    'Infantry boots stay on the ankle: the boot shaft used to be glued to the foot bone right up the shin, so every foot turn swung the top of the boot off the leg. Now the sole and toe go with the foot and the shaft blends onto the shin, so the boot bends at the ankle (every infantry model)',
    'Feet sit flat: standing soldiers set their soles flat on the ground under them (also on slopes), planted feet on the move nearly so, and the swing keeps the walk\'s heel strike and toe-off. Kneeling keeps its captured pose',
    'Shoulder pads no longer flip inside out: the upper arm only rolls a limited amount to follow the elbow, so a nearly straight arm can\'t spin its pauldron half a turn',
    'Dismemberment in more fights: soldiers killed by blasts are torn apart far more often, and autocannons, gun runs, flak and heavy machine guns can now take limbs off too (rifles still don\'t)',
    'The nuke: the metal clunk under the explosion is gone (with your recorded blast loaded, none of the old synthesized layers play), and turrets landing inside the blast stay quiet for a few seconds',
    'Settlement flags are back, flying (and fraying under fire) at every base again. On open bases the pole stands out by the ring, away from every build pad; walled bases fly it from the keep or ops roof',
    'AA Emplacement II and III: no silver build pad under the deck, and no flagpole or comms mast on the emplacement',
    'Heavy Tank: the black patches on top of the track pods were unbaked texture; they are camo now',
  ]},
  {v:'26.57',by:'Keegan',name:'Warhead',date:'2026-11-27',changes:[
    'The tactical nuke missile is a new model made in Blender: a slim white body with an ogive nose and red tip, black and hazard bands, a cable raceway, four swept tail fins and a steel nozzle',
    'Infantry arms no longer twist: the upper arm keeps its elbow hinge facing the right way, and the hands follow where the weapon actually is (the weapon pulls in rather than the arms stretching)',
    'Prone snipers and spotters no longer have wrung-out ankles: the feet lie extended along the leg and only turn out a little',
  ]},
  {v:'26.56',by:'Keegan',name:'Torn Apart',date:'2026-11-27',changes:[
    'Blasts tear soldiers apart again, now with today\'s models: the soldier\'s own textured body is cut into pieces at the moment he dies. One or two limbs (sometimes the head) fly off trailing blood, the torso is thrown, and the pieces settle on the ground.',
    'Dead soldiers go limp: their arms and rifle no longer stay frozen in the aiming pose and point at the sky when they land on their backs.',
    'Machine gun teams set up a real sustained-fire tripod: one short leg forward, two long telescoping legs splayed wide behind, a cradle with a traverse bar and an elevation screw. It is carried folded on the tripod carrier\'s back.',
    'Boarding marines (and anyone crouching in cover) crouch-walk properly when they move, instead of curling into a ball. The deep crouch now only holds them while they stand still.',
    'Sounds: the second half of Keegan\'s falling-bomb recording (the burst) now plays when artillery shells land, delayed a little with distance. The falling whistle is no longer used. The nuke uses only the recorded blast and the Geiger counter. The counter is quieter and only ticks when you are zoomed in low, close to ground zero, for two minutes after the blast.',
    'The nuke smoke no longer shows strange see-through layers: its soft edges are dithered instead of blended, so it sorts and hides what is behind it like real smoke.',
    'New loading screen render: a fortified UNSC-style outpost (armoured walls, gate towers, a command block with a comms spire and dish, lit windows and searchlights) under the mushroom cloud, the in-game Zeppelin, and the current heavy tanks.']},
  {v:'26.55',by:'Keegan',name:'Fallout',date:'2026-11-27',changes:[
    'Keegan\'s nuke sounds: a recorded nuclear blast now carries the roar (it arrives after the flash, later the farther away you are), a falling-bomb whistle sounds over the last seconds of a nuke\'s flight, and close to ground zero a Geiger counter starts ticking after the blast.']},
  {v:'26.54',by:'Keegan',name:'Soft Smoke',date:'2026-11-27',changes:[
    'The nuke\'s mushroom cloud is soft: every puff fades out toward its edges instead of showing as a hard-edged polygon ball, and the cloud is shorter (about 13 seconds, was 22).',
    'Fixed the wreck scorch floating above the ground in places and sinking under it in others: it now follows the ground exactly.',
    'Snow keeps its own cool white: the warm colour grade for grass no longer turns it beige, and the leftover wind-ripple lines are much fainter now that the snow has a real texture.',
    'The Pillbox (26.51) keeps its full model at every zoom: its far version popped in as a striped block.']},
  {v:'26.53',by:'Keegan',name:'Snowpack',date:'2026-11-27',changes:[
    'Snow is real snow: snowfields now use a photographed wind-blown snowpack (ambientCG Snow008A, CC0) with its own white colour and relief, lit by the sun, instead of the ground underneath tinted white. Steep rock still shows through and roads and yards stay trampled.',
    'The rocks in the snow are the scanned rocks with snow lying on their tops, half buried, instead of flat-coloured low-poly boulders.',
    'Wrecked vehicles on the map sit in a soft burnt-earth scorch that fades into the ground at a ragged edge, instead of a hard brown polygon.',
    'The tactical nuke in flight is a tenth of its old size and shows mostly as a hard, flickering motor flare that almost hides the missile, as in World in Conflict.',
    'Fixed a ghost of the nuke that flew the old high arc alongside the real missile.',
    'One Zeppelin per army really means one: a Zeppelin already on order counts, so the AI (very fast in Devtest) no longer puts up three.']},
  {v:'26.52',by:'Andrew',name:'Stay Down',date:'2026-11-27',changes:[
    'Fixed: soldiers shot down got back up. Each fall animation ends on a copy of its first frame (the soldier standing), and once the fall was over the game held that last frame, so the fallen froze standing where they died. They now stay down on the ground.',
    'Unit icons start twice as far out: zoomed out past 320 m (was 160) every unit shows as its army-coloured icon, so you keep seeing the actual models over a much bigger stretch of the battle. The Settings slider runs from 200 to 600 m; if you had set your own distance, it is doubled once.',
  ]},
  {v:'26.51',by:'Andrew',name:'Watchtower',date:'2026-11-27',changes:[
    'New Pillbox, modelled in Blender from Andrew\'s concept: a tiered eight-sided armoured tower with a six-barrel rotary cannon in a turret on its roof. The turret swings round onto its target and the barrels spin as it fires; the tower itself stays put, facing out from its base.',
    'It is weathered after Andrew\'s paint-over: worn olive paint chipped to bare steel along the edges, rust in the corners and running down the walls, grime low down. Closed blast shutters, a viewport lit amber from inside, hazard stripes, cables and a junction box, a roof hatch and a searchlight, and the army\'s colour in a band below the roof and on the badge on its door (at the back, facing your base).',
    'It brings its own ground: a concrete footing, a ring of sandbags round the front and sides, concrete barriers by the door and razor wire, so the old plated revetment is gone. Same strength, range and gun as before.',
  ]},
  {v:'26.50',by:'Keegan',name:'Surf',date:'2026-11-27',changes:[
    'Waves wash up on the beaches. Lines of surf roll in toward the shore with a bright broken front and foam trailing behind, stronger as the water gets shallow and breaking up into separate sets along the coast. At the waterline the foam surges up the sand and drains back after each set.']},
  {v:'26.49',by:'Keegan',name:'Golden Hour',date:'2026-11-27',changes:[
    'New loading screen art, rendered in Blender: a golden-hour sky over the rolling grass plains of a colony world, a settlement on the skyline with a tactical nuke\'s mushroom cloud boiling up behind it, the Zeppelin overhead and heavy tanks among the shell craters in front. The craters are real dug-out holes with scorched floors, not painted on the ground.']},
  {v:'26.48',by:'Keegan',name:'Cut and Fill',date:'2026-11-27',changes:[
    'One kind of road everywhere: every road between settlements is now the same cast-concrete highway as the base paving: steel kerbs with hazard edging, reflector posts and amber lane dashes. The old asphalt country road and its seam at the base aprons are gone.',
    'Roads are built into the land: each road gets a smoothed grade and the ground is cut and filled to it. The ground is flat across the road and its shoulders, then a cut slope of rock and raw earth where it digs through a rise, or a packed-earth embankment where it crosses a dip, easing back into the terrain. It is one map rule applied on every map, and units walk on the graded road.',
    'Snow is now a snowpack: wind ripples with soft lee shadows, longer wind-carved ridges and drift banks lit against the sun, with glints on the bright faces. Rock still shows on steep ground, and roads and yards stay trampled.',
    'Tree bases are ragged, stretched contact shadows at random angles instead of perfect circles.',
    'Wrecked vehicles on the map sit in a ragged scorch draped over the ground instead of a flat 18-sided disc that poked out on slopes, and they settle into the ground.',
    'Tactical nukes in the style of World in Conflict: about a second of white flash, a sharp jolt then a long ground rumble, and a new sound. There is a crack, a sub-bass thump, the pressure wave, rolling thunder for about 12 seconds and falling debris, and it arrives later the farther away you are. The mushroom cloud keeps climbing for about 17 seconds, and its smoke boils with detail instead of looking like smooth clay. The missile flies a lower arc and stays readable when zoomed out.',
    'Nukes cost more: the Nuke Silo costs $2800 (was $1800) and reloads every 4 minutes (was 3).',
    'Outposts no longer pay income, so they never outweigh the settlements. A held fuel station or container yard (both can now be garrisoned) is a field depot: it repairs its holder\'s vehicles within 24 m once they have been out of combat for 6 seconds. Garrisons still see farther and the sensor relay still pings.',
    'Kneeling soldiers each pick their own kneel and timing instead of bobbing in unison.',
    'Fixed a 26.46 slip that left squads\' social idle (men turning to talk and gesture) switched off.']},
  {v:'26.47',by:'Andrew',name:'Boarders',date:'2026-11-27',changes:[
    'Fixed carrier battles: three carrier settings had slipped into a code comment back in 26.25, so troops on a carrier deck broke the moment they moved (an error every frame from then on) and boarding parties could never plant their charges on the ship\'s systems. Boarders now blow up systems again and deck troops fight normally.',
    'Fixed: in Horde the quarantine wall and the Legion trench also made a broken copy of themselves off the map (invisible, but it logged an error at every start).',
    'A full test set now checks the game every night: every mode from the menu, that two copies of the same battle stay identical (what multiplayer relies on), saving and resuming, and how long the simulation takes in a big battle. It found this bug.',
  ]},
  {v:'26.46',by:'Keegan',name:'Boots on the Ground',date:'2026-11-27',changes:[
    'Fixed: soldiers who died when their whole squad went down stood back up after falling. The fallen now leave the squad and stay down.',
    'Fixed: soldiers caught in a blast were thrown as pieces of the old blocky rifleman. They now go down with their own body (thrown by the blast), with blood and dirt.',
    'Many more ways to die and to react: new captured deaths (falling back, spun round, stumbling forward, dropping to the knees) and hit reactions picked per man and per stance (standing, walking, prone), so a squad under fire no longer flinches in unison. Men at rest now and then look round, check their rifle or their boot, or peer round a corner when kneeling.',
    'Machine Gun Teams are three men: the gunner, a loader and a man who carries the tripod on his back and sets it under the gun when the team deploys. A little dearer and tougher to match.',
    'The Rocket Team\'s gunner shoulders his launcher to fire instead of holding it like a rifle.',
    'Arms: an elbow can no longer flip backwards and a wrist no longer winds the forearm round past about 75 degrees, so arms stop twisting and stretching on rifles and sniper rifles.',
    'Squads are no longer clones: each man is a little taller or shorter and carries his own gear (a radio with a whip antenna, a bedroll, an assault pack, goggles or a scrim on his helmet, a pouch of spare mags).']},
  {v:'26.45',by:'Andrew',name:'Tight Shadows',date:'2026-11-26',changes:[
    'Shadows cost less zoomed out and look sharper: the sun\'s shadow map now covers the ground you can actually see (plus a margin for tall things just off screen) instead of a square about twice that size. In a Devtest battle that is about a quarter fewer shadow draws zoomed right out (2,040 to 1,550) and a fifth fewer at middle zoom.',
  ]},
  {v:'26.44',by:'Andrew',name:'Small Things',date:'2026-11-26',changes:[
    'Zoomed out, the battlefield draws less it cannot show: small pieces of scenery (crates, barrels, fittings, lamp posts and the like) that are only a couple of pixels across at the current zoom are skipped, and ones under about 9 pixels no longer cast shadows. They come back as you zoom in. Units, trees and effects are not affected.',
  ]},
  {v:'26.43',by:'Andrew',name:'Fewer Calls',date:'2026-11-26',changes:[
    'Big battles draw faster: smoke, dust and glow puffs (up to 900 at once, each one drawn separately before) are now drawn in two batches, so a zoomed-out battle with lots of smoke needs hundreds fewer draw calls per frame. They look the same.',
  ]},
  {v:'26.42',by:'Keegan',name:'Clear Lanes',date:'2026-11-26',changes:[
    'Every new unit comes out of its settlement again: the keep door, the fortress bay or the deploy hatch, never out of a Barracks, Motor Pool or Foundry. Those buildings still decide what you can train.',
    'Driving round buildings: the pathfinder now treats every hall as its full box plus a vehicle\'s width, so it routes round a building instead of trying a gap a tank can\'t fit through. A unit that gets stuck against something plans a new way round, and one pressed against a wall slides along it.',
    'Less clutter: buildings keep more room between them (about a pad\'s width), the suggested sites along the roads are spaced to match, and the starting Barracks and Depot only go on sites that pass the same placement rules.']},
  {v:'26.41',by:'Keegan',name:'Out the Door',date:'2026-11-26',changes:[
    'Units leave by their own building: a Barracks, Motor Pool or Foundry rolls up its door and what it trained walks or drives out along its yard lane, then heads for a free parking slot or your rally point. Units without a building of their own (and all aircraft) still come up the deploy hatch.',
    'The deploy hatch is built for good at every base instead of appearing only when used: a plated octagonal collar with a chevron ring, two armoured leaves that slide apart, amber lamps that flash, guard rails that rise from the rim, a lift in the shaft and a control post. It now sits on clear ground (never under city blocks, walls or market stalls), and units no longer park on it.',
    'Collision: a building is solid right to its corners (sites too, from the moment they are placed), so nothing slides through a hall\'s corner, and nothing gets pushed into one in a crowd. Moving units look ahead and steer round each other instead of driving through, and ease off behind a slower one.',
    'Fixed a rare freeze when a unit had to plan a very long detour.']},
  {v:'26.40',by:'Andrew',name:'Steady Load',date:'2026-11-26',changes:[
    'The unit models now download as ordinary script files (in the background, in order) rather than being fetched and run as page text, so loading depends on nothing the game did not already rely on. The progress line moves file by file.',
  ]},
  {v:'26.39',by:'Andrew',name:'Menu First',date:'2026-11-26',changes:[
    'The menu opens much sooner: the game used to download about 34 MB before showing anything. Now the code (about 4 MB) loads, the menu shows, and the unit models download behind it, with a small progress line at the bottom of the menu. If you start a battle before they finish, the loading screen waits for them.',
    'The main theme now streams like the other tracks instead of being packed into the page (2 MB less to wait for).',
  ]},
  {v:'26.38',by:'Andrew',name:'Your Keys',date:'2026-11-26',changes:[
    'Rebindable keys: Settings now has a Controls list with every battle key (camera, orders, nuke, pings, screens, selection and each unit\'s recruit key). Click one and press the new key; Backspace leaves an action without a key, and Reset all keys puts them back. Keys that share a key are flagged. The command card and the recruit cards show your keys. Kept in this browser.',
    'Fixed: Shift+V recruited a Technical instead of the VTOL Transport, and V never recruited a Technical (it always tried the sensor relay, even with no relay to ping).',
    'The command bar now folds with Shift+O, so O recruits the Monitor again (it had stopped working in 26.30).',
  ]},
  {v:'26.37',by:'Andrew',name:'Fire at Will',date:'2026-11-26',changes:[
    'Attack ground: Ctrl + right-click a spot (or the new Attack ground button in the Orders tab, then click) and every selected unit with a ground weapon fires at it until you give another order or press H. Use it to shell woods, walls or the fog where you think the enemy is. A pulsing red crosshair marks the spot while they fire. Shift queues it after their other orders, and planes fly one strike on it.',
  ]},
  {v:'26.36',by:'Andrew',name:'Light Updates',date:'2026-11-26',changes:[
    'Updates download less: each game file now carries a fingerprint of its own contents, so after an update your browser fetches only the files that changed (usually 1 to 2 MB) instead of all eleven (about 11 MB).',
    'Fewer stutters when something appears for the first time: the battle\'s materials are prepared on its first frame, and the game no longer makes the graphics driver stop and report on every new shader (the quick test still checks them).',
  ]},
  {v:'26.35',by:'Andrew',name:'Checked',date:'2026-11-26',changes:[
    'A quick test now runs before every publish: tools/quick-test.js (published with the game) checks that every script file parses, that the version tags and the changelog agree, then boots the game, runs a Devtest battle with every unit type on both sides, gives queued and patrol orders, and fails on any script error. It takes about 40 seconds. The note at the top of the page says how to run it.',
    'The test hooks are part of the game now, switched on only by the test, so it checks exactly the files that get published.',
  ]},
  {v:'26.34',by:'Andrew',name:'Safe Load',date:'2026-11-26',changes:[
    'Loading safety for the split files: if the host ever refuses the version tag (?v=) on one of the game\'s script files, the page loads the same file without it, in the same place, instead of stopping.',
  ]},
  {v:'26.33',by:'Andrew',name:'Unpacked',date:'2026-11-26',changes:[
    'Under the hood: the game is no longer one 12 MB page. Its code now lives in separate files (js/sim.js the simulation, js/battle.js the renderer, input and HUD, js/menus.js the menus and game lifecycle, js/models.js the unit models, plus a few smaller ones) and its packed model, texture and music data in data/*.js. The page loads them in the same order as before, so nothing changes in play.',
    'For anyone editing the game: change the file you need and publish it together with the page, and set every ?v= on the page\'s script tags to the new version so browsers fetch the new files. The note at the top of the page lists what is where.',
  ]},
  {v:'26.32',by:'Andrew',name:'Flak Season',date:'2026-11-26',changes:[
    'Anti-air vehicles now counter helicopters: their guns hit helicopters and VTOLs harder (Light AA x1.8, Medium AA x2.2, Heavy AA x2.7), so for the same money they beat Light and Heavy Helicopters. AA emplacements, turrets and gunboats are unchanged.',
  ]},
  {v:'26.31',by:'Andrew',name:'Gauges',date:'2026-11-26',changes:[
    'Press F9 in a battle for a performance readout: frames per second, the slowest recent frame, how each frame\'s time splits between the simulation, scene upkeep, the 3D render and the overlays, plus draw calls, triangles, units and memory. It remembers whether you left it on.',
    'Big battles run lighter: looking up a unit by its number (done constantly by garrisons, wall posts and orders) no longer searches every unit on the map, and shadows are redrawn less often when you are zoomed out (every 3rd frame past 140 m, every 4th past 220 m).',
    'Fixed: troops ordered off a wall just as they stepped onto it threw an error that cut that moment of the battle short, over and over until they were moved.',
  ]},
  {v:'26.30',by:'Andrew',name:'Room to See',date:'2026-11-26',changes:[
    'The interface fits your screen: a new "Fit to my screen" option (on by default) sizes the HUD from your window, 115% on a full HD screen and smaller on smaller ones (85% at 1280 x 720). Moving the Interface size slider turns it off and keeps your choice.',
    'Fold the command bar away with O, or the Hide bar tab on its top edge, to see more of the battlefield; press O again to bring it back. Your choice is remembered.',
    'Messages fade out after 9 seconds (alerts after 15), and the empty message panel drops its background. Point at "Messages" to read them again.',
  ]},
  {v:'26.29',by:'Andrew',name:'Know Your Enemy',date:'2026-11-26',changes:[
    'Counters by name: the Recruit hover card and the selected unit\'s card now say which units it Beats and which it is Countered by (a Rocket Team, for example, beats Heavy Tanks and SPGs and is countered by Machine Gun and Sniper Teams), worked out from the damage numbers for an even spend on each side, instead of the old armour-class list.',
  ]},
  {v:'26.28',by:'Andrew',name:'Orders in Line',date:'2026-11-26',changes:[
    'Queue orders with Shift: hold Shift while you right-click, fight-move, attack a target, garrison a building, board a VTOL or unload one, and the order goes on the end of the units\' list instead of replacing what they are doing. They carry them out one after another.',
    'Patrol (E, or the button in Orders): click a spot and the units walk back and forth between there and where they stand, fighting anything they meet. Shift-click to add more stops to the loop. Any plain order ends the patrol.',
    'Selected units show their queued orders as a dotted line with numbered stops (white move, gold fight-move, red attack, green VTOL, army colour garrison) and a patrol as a cyan loop.',
  ]},
  {v:'26.27',by:'Keegan',name:'Elbow Room',date:'2026-11-26',changes:[
    'Bases lay out cleanly. Every building now owns a lot: its real footprint plus, for Barracks, Motor Pools, Foundries and Hangars, a clear yard on its open front for the units it trains. Lots keep a gap between them, and a building can no longer sit on a road, a trench or the deploy hatch (the placement ghost tells you which).',
    'No more stacked vehicles: new units, rally arrivals and garrisons each take a free parking slot (spaced by their size, off every building lot) instead of piling onto one spot. Idle units that end up on top of a friend step aside on their own.',
    'Pads and buildings are solid ground now: troops and vehicles step up onto a build pad (over its edge) and stand on top of it instead of sinking into the slab, and a building site is fenced off the moment it is laid out, so units path round it while it goes up. The halls block their full square outline, corners included, so nobody clips through a building\'s corner.',
    'Base props stay in their own spots: supply stacks sit behind the pads instead of beside them, never on another building site or by a road, and crates, drums, masts and barriers are packed away when a building goes up over them.']},
  {v:'26.26',by:'Keegan',name:'Weathered',date:'2026-11-26',changes:[
    'Buildings lose their flat colours: base buildings, outposts, town props and pads now carry scanned surfaces (concrete, steel plate, corrugated roofing, painted metal, rusted steel, plaster) laid over their own colours, with dust and grime collecting low down. The plated walls keep their panels and gain concrete grain and dirt.']},
  {v:'26.25',by:'Keegan',name:'All Hands',date:'2026-11-26',changes:[
    'Carrier battles: no more single-man deck units. Each section of a carrier is guarded by squads (a Boarding Marine squad and a rifle squad), and every boarding party (dropships, landing craft, the marines who swim across) comes aboard as Boarding Marine squads with their shield breacher. Buying Boarding Marines adds a whole squad.']},
  {v:'26.24',by:'Keegan',name:'Mushroom',date:'2026-11-26',changes:[
    'The Tactical Nuke\'s mushroom cloud is now a real 3D cloud that looks the same from every angle (the old one was a flat picture that turned with the camera): lumpy puffs boil up the stem, the cap rolls over on itself as it climbs and spreads with its fiery core glowing out from underneath, and a dust surge races out along the ground. It cools from fire through to sooty grey, then crumbles away.']},
  {v:'26.23',by:'Keegan',name:'Burnt Out',date:'2026-11-26',changes:[
    'The wrecks scattered over the maps are now the game\'s own vehicles, burnt out: heavy, medium and light tanks and AA vehicles under soot, no team lights, turrets knocked askew, settled into a scorched patch with debris round them (no more black box tanks).']},
  {v:'26.22',by:'Keegan',name:'Undergrowth',date:'2026-11-26',changes:[
    'Ground plants are real little plants now: each one is three crossed leaf cards standing in the world (not a flat card turned to the camera), lit as one rounded clump, dark at the base and sunlit at the tips, swaying in the wind, and growing in small clumps instead of an even sprinkle.',
    'Towns and bases have their own ambience when you zoom in close: a distant, muffled settlement bed (machinery, traffic and voices, a CC0 recording from OpenGameArt) under the low hum.']},
  {v:'26.21',by:'Keegan',name:'Sense of Place',date:'2026-11-26',changes:[
    'Ambient sound as you zoom in, from the Sound Board beds: a light breeze, birds by day and insects at night in green country (more birds in the woods), dry wind in the desert, hard wind and gusts in the snow, surf along the shore, rain in wet weather, and a low hum and fires near towns and bases. It fades out as you zoom away.',
    'Deserts have texture: wind ripples in the sand, long dune swells with bright crests and shaded lee sides, dry gravel wadis winding toward the high ground, and wind-scoured rock showing round the hills.',
    'Snow has texture: wind-carved ridges, soft drifts with cool blue shade in their hollows, a glint of sparkle, and rock showing through on steep ground.',
    'Icebergs look like icebergs: flat-topped tabular bergs with sheer cliffs and snowy tops, a few jagged pinnacles, a dark wave-cut notch at the waterline and pale ice under the water; floes are thin flat plates.',
    'Snow lies on the upper boughs of the pines in the cold country.']},
  {v:'26.20',by:'Keegan',name:'Fall Right',date:'2026-11-26',changes:[
    'Soldiers killed by gunfire play a motion-captured fall picked by where the shot came from (back, face down, spun aside, a headshot, a crumple) and end flat on the ground, not on their side. Blasts still throw the body.',
    'Kneeling uses the captured rifle kneel: one knee down, rear toes tucked under. No more twisted ankles on the rocket and MG teams.',
    'Standing soldiers turning to face their mates step round with the captured turn instead of spinning on the spot, and turn at a human pace.',
    'A selected base\'s ring is now the stylised band (a crisp rim, sweeping brackets and fine ticks) in its owner\'s colour, matching the unit rings.',
    'The Tactical Nuke flies a lower arc, glows hot with a blinking nose light and leaves a thick lit smoke trail, so you can follow it in; its aim marker reads TACTICAL NUKE.',
    'Devtest no longer has lone Deck Riflemen or lone Boarding Marines (use the Rifle and Boarding Marine squads).']},
  {v:'26.19',by:'Keegan',name:'No Pops',date:'2026-11-26',changes:[
    'Fixed soldiers\' legs jumping to a new position for a frame while running, sprinting or crouch-walking: deep knee bends were converted to angles that flip between two equivalent sets; the captured poses now go onto the bones directly.',
    'Crouching on the move eases in and out instead of switching in one frame, and the old foot-planting no longer fights the captured steps.']},
  {v:'26.18',by:'Andrew',name:'Strategic Zoom',date:'2026-11-26',changes:[
    'Strategic zoom: zoom out past 160 m and every unit shows as an icon in its army\'s colour, like Zero-K and Beyond All Reason. The icon\'s shape says what kind of unit it is (disc infantry, square armour, rounded square wheeled and support vehicles, dome anti-air, pentagon artillery, diamond helicopters, arrowhead aircraft, hull boats, hexagon defences), the white symbol says its job, and its size says how heavy it is.',
    'Selected units get a white outline on their icon, and a thin health strip shows under any icon that is hurt.',
    'Health bars are now sized to their unit: they shrink as you zoom out and grow as you zoom in, up to a cap so they never cover the model up close.',
    'Settings > Interface: choose the camera distance where icons take over (100 to 300 m).',
  ]},
  {v:'26.17',by:'Keegan',name:'Footing',date:'2026-11-26',changes:[
    'Soldiers walk, run, sprint and crouch-walk with motion-captured steps (the Mixamo rifle pack, retargeted onto our marines) in eight directions, blended by speed and heading. Each step is timed to the ground actually covered, so feet no longer skate.',
    'Feet sit on the real ground: on slopes the hips drop, the uphill knee bends more, the boots tilt to the slope, and a planted foot stays put until it lifts.',
    'The ballistic missile is now the Tactical Nuke (button, messages, the Nuke Silo).',
    'Leaf litter only lies under real woods in green country, with a ragged edge instead of a perfect ring round every tree; deserts and snow no longer get it.',
    'Build pads are scanned concrete instead of a flat colour, and the bare poles left behind by the removed building flags are gone.',
    'Cactus have a ribbed skin with spines, and the plain low-poly rocks carry the scanned rock texture.']},
  {v:'26.16',by:'Andrew',name:'Strike Art',date:'2026-11-26',changes:[
    'New loading screen art: a ballistic missile strike at dusk, heavy and medium tanks facing it across a cratered field and the Zeppelin coming in (rendered in Blender from the game\'s own models).',
    'The loading screen\'s title, map and tip now sit at the lower left, above the progress bar, so the picture stays clear.',
  ]},
  {v:'26.15',by:'Keegan',name:'Dug In',date:'2026-11-26',changes:[
    'Every map (apart from Horde, carrier battles and the Moon) has one landmark: a Sensor Relay, a lattice mast with a lidar head and dish, as near the middle of the map as there is flat ground, with two gun pits, a sensor post and a ring of trenches round it.',
    'Garrison infantry in the Sensor Relay (it holds two squads) and your whole team sees far around it. While you hold it, Relay ping (V, on the bar beside Missile) reveals any spot on the map for 14 seconds, once every 90 seconds. The AI uses it too, on the nearest of your bases it can\'t see.',
    'Entrenchments: medium military outposts now have a kinked fighting trench across their front (sandbag parapets, timber revetments, a dirt floor). Infantry standing in a trench take half damage (flamers and charges excepted), on top of any other cover.',
    'The relay and trenches are placeholder art for now; the round-4 concept pieces are what they will become.']},
  {v:'26.14',by:'Keegan',name:'Brackets',date:'2026-11-26',changes:[
    'Buildings get the same stylised selection ring as units: the building picked in the city view, an enemy building you inspect, and a selected base (round its whole footprint) now show the bracketed ground ring instead of a plain circle.',
    'Devtest has every biome: the west end (your HQ and the Fortress) is snowbound, the middle is green country and the Airbase island is desert, with a wood in each, so buildings, units, trees and effects can be checked in all of them on one range.']},
  {v:'26.13',by:'Keegan',name:'Forest Floor',date:'2026-11-26',changes:[
    'Woods have their own ground: a scanned leaf-litter floor spreads under the trees (following the slope), so forests read differently from open grass.',
    'Tree trunks now sit in the ground: a dark contact patch at the foot of every tree instead of a trunk standing on bright grass.']},
  {v:'26.12',by:'Keegan',name:'Hardstand',date:'2026-11-26',changes:[
    'Base aprons (the platform under and around buildings) are now scanned, worn concrete with expansion joints, saw cuts and oil stains, with real surface relief; the kerbs carry scanned concrete detail instead of flat colour.']},
  {v:'26.11',by:'Andrew',name:'Silo Ready',date:'2026-11-26',changes:[
    'Devtest: your HQ starts with its Missile Silo already built and fully loaded, so missiles can be tested straight away.',
  ]},
  {v:'26.10',by:'Keegan',name:'Green Again',date:'2026-11-26',changes:[
    'Fixed: conifers (cypress, larch, snow pines) drew solid black since the textured trees came in (26.0).',
    'Building on a cratered plot fills the craters in: a finished (or rebuilt) building lays a fresh pad.',
    'The little flags on buildings (pillboxes, depots, plants and the rest) are gone.']},
  {v:'26.9',by:'Keegan',name:'Hold the House',date:'2026-11-25',changes:[
    'Garrisons: select infantry and right-click an outpost building (hab modules, cottages, hydro barns, fuel stations, checkpoints, sandbag nests, watchtowers, the dropship wreck) to move them in. Small buildings hold one squad, big ones two; pips over the roof show how full it is.',
    'Inside, infantry fire out with extra range, see further (much further from watchtowers), and take far less damage, especially from artillery and bombs: buildings are the infantry\'s answer to artillery. Flamers and charges flush them out.',
    'When a building collapses the troops inside are thrown out and hurt. Any new order brings them out. A held fuel station pays a little income.',
    'The AI garrisons buildings near a fight and abandons them when they start to fall.']},
  {v:'26.8',by:'Keegan',name:'Live Wire',date:'2026-11-25',changes:[
    'Power pylon runs now carry sagging power lines. Bring a pylon down and its wires snap in a shower of sparks and hang from the next pylon to the ground.']},
  {v:'26.7',by:'Keegan',name:'Flattened',date:'2026-11-25',changes:[
    'Tanks and other tracked or wheeled vehicles flatten the crates, barrels, hay bales, fence runs, fuel drums and signs around the outposts as they drive over them, and explosions scatter them. They stay flattened.',
    'Farmsteads are ringed by stone walls (desert, arctic) or hedgerows: they block movement until shelled, which opens a gap for everyone.']},
  {v:'26.6',by:'Keegan',name:'Outposts',date:'2026-11-25',changes:[
    'Small frontier-colony outposts now dot the countryside between the bases: farmsteads (hab pods, hydro barns, silos, water reclaimers), roadside stops (fuel stations, water towers, comms masts, power pylons, sensor posts) and military leftovers (checkpoints, sandbag nests, watchtowers, burnt trucks, container stacks, a crashed dropship). Every map lays them out from its seed, the same on every screen, never close to a base.',
    'They block movement, shelter infantry standing next to them, and can be destroyed: they scorch and smoke when damaged, burn and sag when badly hit, then collapse into rubble that still gives cover. Prefab modules slump in on themselves, concrete and stone leave broken stubs, and towers, masts and pylons topple over.',
    'These are placeholder models: the finished art follows once the concept sheets are signed off.']},
  {v:'26.5',by:'Keegan',name:'Impact Sites',date:'2026-11-25',changes:[
    'Shot-down planes, helicopters, VTOLs and Zeppelins now dig real craters where they crash, the same on every screen, and units dip into them like shell holes. A Zeppelin coming down also flattens the trees under it.',
    'Performance: fallen logs clear away after a while (and fewer are kept in Performance mode).']},
  {v:'26.4',by:'Keegan',name:'Timber',date:'2026-11-25',changes:[
    'Trees can be destroyed: shells, rockets, artillery, bombs, missiles and the Zeppelin\'s MAC blow down every tree in the blast, which topples away from the explosion. Felled trees are lost to Construction Rovers.',
    'How a tree goes depends on the blast: near a big one it is shredded into flying splinters and leaves over a charred stump; closer hits snap the trunk and throw the tree clear of a splintered stump; further out trees topple, bounce and settle on the slope. Fallen logs and stumps stay on the battlefield.',
    'Trees are cover: infantry within a few metres of a standing tree take less damage, and infantry deep in the woods are only spotted up close (unless they are already being shot at). Shelling a wood strips that cover away.']},
  {v:'26.3',by:'Keegan',name:'Shell Holes',date:'2026-11-25',changes:[
    'Craters are real ground now: tanks and infantry dip into shell holes and climb out over the rim, and every screen in a multiplayer battle digs exactly the same holes.',
    'Craters are shallower (about 40% less deep) so vehicles roll through them instead of dropping into pits.',
    'Driving through a crater slows vehicles a little (infantry barely), and infantry lying in one take less damage (cover).',
    'Crater bowls and thrown-up rims use a scanned churned-soil and gravel texture with surface relief, tinted to each map.',
    'Units inside a crater are no longer hidden by it.',
    'A crater dug in the fog of war shows up once you scout the spot.']},
  {v:'26.2',by:'Keegan',name:'Rolling Stock',date:'2026-11-25',changes:[
    'Tank treads roll: the light, medium and heavy tanks\' tracks now show their real modelled links (pads, guide horns, pins) and move with the ground under them: forward and back as the tank drives, and against each other when it turns on the spot. Each track pod on the medium and heavy rolls on its own and still tilts with the ground.',
    'All three tanks re-baked at double texture resolution: panel lines, bolts, hatches and weathering are much sharper up close.',
    'Burnt-out tank wrecks keep their scorched treads.']},
  {v:'26.1',by:'Andrew',name:'Dashes',date:'2026-11-25',changes:[
    'The Zeppelin\'s health bar is wider and marked with a dash for every 1,000 hit points (12 segments on a full Zeppelin), and no longer shows its hit points in numbers.',
  ]},
  {v:'26.0',by:'Keegan',name:'Timber',date:'2026-11-25',changes:[
    'Real trees: the oaks, olives, umbrella pines, cypresses, larches, snowy pines and bushes are rebuilt from photo-scanned trees (Poly Haven, CC0). Each crown is a cloud of real leaf and needle clusters cut from the scans, lit as one rounded mass (bright on top and toward the sun, darker inside and underneath) instead of flat faceted shapes, on a trunk and limbs with real bark. Two shapes of every kind so woods don\'t repeat.',
    'Tree shadows are cast through the leaves (dappled, with gaps), the snowy pines carry snow on the upper sides of their branches, and the crowns still sway in the wind. Construction Rovers cut them down exactly as before.']},
  {v:'25.99',by:'Andrew',name:'Field Day',date:'2026-11-25',changes:[
    'The Light AA, Medium AA (MAA-88), Heavy AA (SAM) and Construction Rover (ECV-07) are rebuilt from Andrew\'s reference sheets. Each one\'s shape is cut from its front, side, rear and top views, and the sheets\' own artwork (panels, doors, vents, hatches, markings, the Rover\'s hazard stripes and sand-coloured boom) is painted onto the model and baked into its textures. Army colour sits on their roofs (and along the Medium AA\'s side stripes) so you can tell whose they are from above.',
    'The Heavy AA\'s four stabiliser legs fold up against its sides while it drives and swing down a moment after it stops. The Construction Rover\'s outriggers slide in and lift their jacks while it drives, and set down when it stops. The Heavy AA raises its launcher from the tilt it\'s built at, and the Rover\'s boom now luffs on its own pin at the back of the crane house, with the hook block hanging on its cables.',
    'New Blender pictures for the four on the build and recruit cards (the Light AA\'s first).',
    'Grass on green maps now looks like Andrew\'s reference photo: a photo-scanned grass (ambientCG, CC0) graded to the photo\'s sunlit olive, with its tufts at a real size, worn and dry patches 1 to 3 m across breaking through it (ragged edges, grass tufts poking through, dirt and stones in them), a yellower, less grey grass colour, and a little more richness and depth after the lighting. Roads, sand, rock and the deserts and snow are unchanged.',
    'Ballistic missiles can only be fired at a spot you can see. With fog of war on, aiming over the fog dims the target rings and says you can\'t see there, and the launch is refused. The AI plays by the same rule. (Radar blips don\'t count as seeing.)',
    'The Zeppelin\'s health bar is much bigger: a tall bar above the envelope with quarter marks, its army square, and its hit points in numbers.',
    'Missile strikes have a proper shockwave: a bright compression ring races out along the ground well past the blast, a second one just behind it, and a pale condensation dome swells over the blast and vanishes, on top of the dust rings and wall of dust.',
    'When a building is finished, a soft ring of construction dust rolls out round its base and a little drifts up.',
    'Infantry look where they shoot: the head turns and tilts with the gun onto the target, up at aircraft as well (it used to dip as the rifle rose), and a soldier firing at something high overhead leans back a little.',
  ]},
  {v:'25.98',by:'Chris',name:'Slow Burn',date:'2026-11-25',changes:[
    'The falling Zeppelin no longer burns away too early. The fire now takes almost the whole fall to eat through the hull, picking up pace as it goes, and the last of the skin burns off just before it hits the ground. No more bare charred frame drifting slowly down.',
  ]},
  {v:'25.97',by:'Chris',name:'Burning Skies',date:'2026-11-25',changes:[
    'The Zeppelin now has an animation bank: five different ways to go down, picked per airship (the same on every screen). Stern first (the Hindenburg), bow first, broken-backed (fire bursts out amidships and spreads both ways as it rolls onto its side), a slow spiral that turns as it sinks, and a fast nose-down plunge. Each falls at its own speed, drifts its own way and tilts, rolls and turns differently.',
    'The fall now lasts longer: 12 to 17 seconds depending on the variant (about 15 on average) before it hits the ground.',
    'The Zeppelin\'s fire now uses the same Blender-rendered flames as the after-fires from big explosions: flame loops pinned to the hull where it\'s been hit while it\'s still flying, a wall of big flames on the burning front as it falls, flames all along the burnt frame behind it, and a row of flames along the wreck that die down one by one as it cools. The old orange sprite flames and puffy fireballs on the falling hull are gone.',
  ]},
  {v:'25.96',by:'Andrew',name:'Hindenburg',date:'2026-11-25',changes:[
    'The Zeppelin now goes down like the Hindenburg. Fire breaks out at the tail and races to the nose over a few seconds while the stern sinks and the nose rears up; the skin burns away behind the fire to show the bare girder frame glowing inside, with rolling fireballs bursting off the burning edge, flames all round it, a column of black smoke and embers falling. The whole fall takes about 9 seconds and it lands stern first where it was heading.',
    'When it hits the ground there is one big blast and the shockwave goes out as a single large ellipse along the wreck (no more string of small explosions). The charred frame lies on the ground burning for about 40 seconds, then sinks away.',
    'The crash now does a little damage: units and buildings under the shockwave ellipse take up to 70 damage in the middle, less toward the edge. It lands at the same place and moment on every screen in multiplayer.',
  ]},
  {v:'25.95',by:'Andrew',name:'Spectators',date:'2026-11-25',changes:[
    'Watch any multiplayer battle that is going on: the Multiplayer screen lists every battle being played under Battles in progress, each with a Watch button. You see the whole map (no fog of war) a moment behind the players, from the first player\'s side. Your screen plays the battle from the players\' own orders, so you see the same battle they do, and it checks that it stays in step with them. You can\'t give orders while watching; Stop watching (Esc) takes you back. Watching never holds the battle up: the players don\'t wait for anyone watching, and leaving changes nothing for them.',
    'Getting ready for the remodelled Heavy AA and Construction Rover (still being approved): the game can now pull in a vehicle\'s stabiliser legs and outriggers while it drives and set them down a moment after it stops, fold legs up on a hinge, raise a launcher that is modelled already tilted up, and pivot the Rover\'s boom on its own pin behind the cab. Nothing looks different in battle until those models are in.',
  ]},
  {v:'25.94',by:'Andrew',name:'Black Box',date:'2026-11-24',changes:[
    'Multiplayer crash reports: during a multiplayer battle the game keeps a running log of what goes wrong (errors with their details, freezes and what took the time, long browser stalls, waiting on another player and for how long, drops and rejoins, frame rate and memory). A report is made on its own when something goes wrong (an error, a freeze over 1.5 seconds, waiting on a player for over 10 seconds, a failed rejoin, at most one every 2 minutes) and when a battle that had trouble ends, or by hand from the pause menu (Send crash report). Reports are stored with the game so they can be read when fixing things; a player who can\'t store files passes theirs to the other player over the battle connection.',
    'Rejoining a multiplayer battle no longer stalls near the end (it could sit at 98% for good): the replay used to chase a battle that kept moving. Now, once the rejoining player is nearly caught up, the battle holds for a moment (\'Holding the battle while … catches up\') until they\'re back in, for at most 40 seconds. Catching up is also faster: the picture is only drawn now and then while it replays.',
    'Fewer hitches at the start of a battle: every explosion, fireball, shock ring, spark and mushroom cloud has its graphics prepared behind the loading screen instead of the first time one goes off.',
    'No more stutter on the build and recruit menus: the unit and building pictures used to be drawn all at once the first time a menu needed them. They\'re drawn a few at a time in quiet moments from the start of the battle, and switching tabs is light now.',
    'Air raid warnings no longer turn the edges of the screen red (the banner, the alarm and the radar ping stay).',
    'The ballistic missile has a second, wider ring: out to 2.2 times its blast radius it still does 20% of its damage (less toward the edge), shown as a dotted ring on the warning marker and the minimap. Its shockwave is a proper one now: rings racing out past the outer ring, an air shell above the blast and a wall of dust rolling outward.',
    'The Zeppelin catches fire as it\'s shot up: fires break out along its hull from about 88% health, more of them and fiercer the worse it gets, with black smoke trailing behind. When it comes down it goes up in a massive blast along its whole length: a huge fireball, more explosions going off for a few seconds as it burns, a shockwave, a heavy camera shake, craters and fires all over the wreck.',
    'The Zeppelin\'s chin cannon fires a bigger explosive round: blast radius 6 m (was 3.5), a larger glowing shell in flight and a bigger blast where it lands.',
  ]},
  {v:'25.93',by:'Andrew',name:'Firestorm',date:'2026-11-24',changes:[
    'The ballistic missile\'s mushroom cloud burns far longer: the whole cap glows from inside like a fireball, broken up by darker soot, the stem burns up its length and the ground surge glows under it, for about the first 40% of the cloud\'s life before it cools to smoke. It rises over 9 s now and is brighter, rendered again in Blender.',
    'Embers: while the cloud burns it pours out sparks: hot embers swirling out of the cap, a fountain rising up the stem, and sparks spilling off the cap\'s rim and drifting down. The main menu\'s missile does the same.',
    'Devtest: the enemy trains units 8 times faster (its HQ, facilities and queues) and its money never runs out, so there is always something to fight.',
    'Devtest: the spawn panel has a Sky picker (Map default, Day, Cloudy, Overcast, Golden hour, Dusk, Night, Misty) that changes the sky, fog and light on the spot, and Weather buttons: Clear, Rain, Storm (heavier rain slanting in the wind, darker) and Fog (the haze closes in and low fog banks drift over the ground). The rain streaks, splashes and fog banks are rendered in Blender. Test-range only for now: if they look right they can go on the other maps.',
  ]},
  {v:'25.92',by:'Andrew',name:'Collateral',date:'2026-11-24',changes:[
    'New countryside ruins, modelled in Blender with photo textures (CC0 ambientCG) and baked shading: five civilian (a brick farmhouse with its chimney and hanging joists, a burnt-out barn under torn tin sheets, a concrete cottage, a chapel gable with its bell-cote, a toppled water tower) and five military (a split pillbox with rebar, a sandbagged radio outpost, a checkpoint with jersey barriers and a snapped boom, a gun pit round a wrecked field gun, a shot-down watchtower). They replace the plain box ruins.',
    'Collateral damage in the countryside: ruins, abandoned bunkers, wrecks and the towns\' sheds, blocks, tanks and yards take blast damage from shells, artillery, rockets, bombs and missiles, like the city does. When one comes down it collapses in dust and debris (sometimes a fire), the ruins turn into their rubble version, and what is left blocks far less: paths open through it straight away, the same for everyone in multiplayer.',
    'Cover: soldiers within about 2 m of a standing ruin, bunker, wreck, rock outcrop or town prop take 20% less damage; beside rubble 10%. Flamethrowers ignore it. Knock the ruin down and the cover goes with it.',
    'Bombs and artillery shells are real models now (Blender) instead of tracer streaks. Bombers drop olive general-purpose bombs that fall away from the plane and tip nose-down; the Precision Bomber\'s guided bombs are grey glide bombs with a glass seeker and fins; howitzers, battery guns and lobbing SPGs fire shells you can watch turning over along their arc, with a small hot base so you can still track them.',
    'The ballistic missile\'s mushroom cloud is rendered like the new explosions: a fire and smoke volume made in Blender, the fireball climbing on its stem into a rolling cap over a ground surge spreading out, which then stands and drifts as it thins. The strike also throws sparks, dirt and a fireball, sends a shock ring racing out with an air shell above it, shakes the camera harder and leaves fires burning.',
    'Main menu battle: the backdrop uses the battle\'s new effects (cooling sparks, embers, dirt spray, fireballs, shockwaves, the Blender after-fires and burning debris, raised crater rims, drifting explosion clouds, a little camera shake), machine gunners, rocket teams and snipers wear their textured kits, the bombing runs drop the new bombs and the SPG fires the new shells, and now and then a ballistic missile comes down behind one of the lines with its mushroom cloud.',
  ]},
  {v:'25.91',by:'Andrew',name:'Armoured Pickup',date:'2026-11-24',changes:[
    'The Technical is remodelled in Blender after Andrew\'s TRK-47 reference: a black armoured pickup with mesh-grilled windows, grey armour plates on the doors, a bull bar with a winch, a roll cage running from the bumper over the cab to the bed, roof bags, spotlights and whip antennas. In the bed a six-barrel rotary gun on a remote mount with a sensor head, an ammo can and its feed chute, and the gunner is one of the game\'s own soldiers standing on the turntable, turning with the gun.',
    'Its wheels sit out past the body on curved fender flares, so nothing cuts into the tyres any more, and each wheel has a bolted hub cover on its outer face. The paint, steel, rubber and canvas use real texture packs (chipped paint, scratches, steel grain, tyre rubber), baked into its textures.',
    'Fix: the spinner and wait time shown while you rejoin a multiplayer battle, and the message when a rejoin fails, had lost their styling and showed as plain text. They are styled again.',
  ]},
  {v:'25.90',by:'Andrew',name:'Embers',date:'2026-11-24',changes:[
    'Bigger blasts leave small fires behind: artillery, bombs, missiles, the MAC strike, plane and helicopter crashes and destroyed vehicles leave a few patches of flame burning in and around the crater, plus charred chunks of debris with flames licking off them. They flicker and die down over 6 to 12 seconds, give off thin smoke and a flickering glow, and the chunks\' embers cool and darken before they sink away. The flames are fire simulations rendered in Blender and played as seamless loops. They are only for looks: they don\'t hurt anyone or block anything.',
  ]},
  {v:'25.89',by:'Andrew',name:'Back In',date:'2026-11-24',changes:[
    'Multiplayer fix: Rejoin works when the other player\'s game is in a background tab. A player\'s game now answers rejoin requests on a timer as well as on room events, and a background tab stopped getting those events, so a rejoin request could go unanswered and nothing seemed to happen. The join is also retried if the room hands back a stale connection.',
    'Rejoining shows its progress in your battle\'s row (a spinner and how long it has waited for the other player\'s game) and waits up to 45 s. If it still can\'t get back in, the row says why.',
    'Craters merge: a blast that lands on top of an existing crater no longer digs a second hole beside it. The two become one crater, stretched over both, with one opening, one bowl and one rim. A blast inside an existing hole adds nothing, and past about 14 m a crater stops growing.',
    'Builders: Shift + right-click on one of your half-built buildings adds it to the selected rovers\' build queue. Rovers already busy finish what they are doing first, idle ones start on it now, and the same building isn\'t queued twice.',
    'The Agent and the Colonist belong to Grand Strategy only: Devtest no longer spawns them or lists them in its spawn panel (no other mode could train them).',
    'The country roads are paved: asphalt like the streets and aprons of the towns and cities, with a dashed centre line, edge lines and a gravel shoulder. They are a lane wider than the old dirt tracks.',
  ]},
  {v:'25.88',by:'Andrew',name:'Solid Wheels',date:'2026-11-24',changes:[
    'Fix: the wheels of the Technical, the Construction Rover, the Medium AA and the Heavy AA looked hollow (you could see the ground through the middle of each wheel). Their steel wheel faces were built facing inward, and the game only draws the outer side of a surface. The wheels are rebuilt in Blender as solid tyres on solid steel wheels with their hubs and wheel nuts, and the four vehicles are re-baked.',
  ]},
  {v:'25.87',by:'Andrew',name:'Going Down',date:'2026-11-24',changes:[
    'A plane shot out of the sky now screams on its way down: one of seven real recordings of diving and stricken aircraft (WW2 fighters diving with their engines whining, a fighter whose motor sputters and cuts out before it dives, a dive bomber and a jet\'s falling whine), never the same one twice running and pitched a little differently each time.',
    'The scream is timed to peak as the plane hits, gets louder the closer it falls to where you are looking, and cuts off in the crash, which now adds the crunch of the airframe tearing up to the fireball.',
  ]},
  {v:'25.86',by:'Andrew',name:'Company Colours',date:'2026-11-24',changes:[
    'A supply train now runs in the colours of the army that owns its line: capture both towns a railway joins (or every base on a longer loop) and the train that starts running there has your army\'s colour on its locomotives and flatcars, with containers in shades of it. If the line changes hands, the next train wears the new owner\'s colours.',
  ]},
  {v:'25.85',by:'Andrew',name:'Storehouse',date:'2026-11-24',changes:[
    'The game now loads its sounds, music and skies from the artifact\'s upload store instead of as published files (one version of the page can hold only 511 files; the store holds 5000). 159 files moved; sounds and music are AAC now, the same quality. Nothing changes in play.',
    'Changelog: versions 25.75, 25.77, 25.78, 25.79 and 25.84 were Chris\'s work and are now credited to him (they showed Andrew).',
  ]},
  {v:'25.84',by:'Chris',name:'Drift',date:'2026-11-24',changes:[
    'Ground explosions disperse instead of hanging as one cloud and vanishing: the cloud drifts downwind, rises and swells as it ages and thins out from mid-life, then breaks into soft puffs that keep spreading out along the ground and drifting off on the wind for several seconds, with a low sheet of dust rolling outward from the blast.',
  ]},
  {v:'25.83',by:'Andrew',name:'Idle Hands',date:'2026-11-24',changes:[
    'New Idle rovers button beside All builders: it shows how many Construction Rovers have nothing to do, and each press (or the . key) selects the next one and moves the camera to it. It dims when every rover is busy.',
    'The button strip under the command card (Missile, Rally all, All military, All builders, All aircraft ...) no longer runs off the edge on narrower windows: it scrolls sideways (mouse wheel over it) so every button can be reached.',
  ]},
  {v:'25.82',by:'Andrew',name:'Sky Watch',date:'2026-11-24',changes:[
    'The Medium Anti-Air Vehicle is rebuilt in the tanks\' style: an armoured 8x8 with skirt plates over the wheels, stowage bins and a turret carrying twin raised cannons, a search radar and a tracking radar, with baked textures and your army\'s colour on its bands.',
    'The Heavy Anti-Air Vehicle is rebuilt too: a four-axle launcher truck with a detailed cab, stabiliser jacks and a slewing box of four missiles with their red noses showing.',
    'Both have new pictures on their buttons and cards.',
    'Unit pictures and the new vehicles\' textures are packed into fewer files (the game had reached the most files it can hold).',
  ]},
  {v:'25.81',by:'Andrew',name:'Brick and Mortar',date:'2026-11-24',changes:[
    'Base buildings, walls, bunkers and city blocks get real surfaces from photo-scanned CC0 textures (ambientCG): concrete walls and bunkers, corrugated roofs, steel plates on metal and painted parts, plaster and brick on the houses and city blocks, and rain streaks down the walls. Every building keeps its own colours; the surfaces are laid over them in world space, so they never stretch.',
  ]},
  {v:'25.80',by:'Andrew',name:'Workhorses',date:'2026-11-24',changes:[
    'The Technical is rebuilt in the tanks\' style: a detailed armoured 4x4 (bolted fender flares, louvred hood, bull bar and winch, caged lamps, coil-over springs, chunky off-road tyres, jerrycans and a spare wheel) with baked textures, worn paint and your army\'s colour on the hood band, doors and gun shield. Its gun mount stands higher so the heavy MG clears the cab roof all the way round, with the gunner on a step behind it. Each wheel rides its own spring.',
    'The Construction Rover is rebuilt the same way: a five-axle truck crane with a detailed cab, checker-plate deck, outriggers and a telescopic yellow boom. The whole crane house now slews with the boom while it builds.',
    'Both have new pictures on their buttons and cards, and burn out as textured wrecks.',
  ]},
  {v:'25.79',by:'Chris',name:'Deep Impact',date:'2026-11-24',changes:[
    'Craters are real holes now: inside the rim the ground is dug out into a bowl up to about a metre deep (deeper for bigger blasts), shaded by the sun, with its dark floor and walls, while units, vehicles and buildings standing in front still cover it. Grass doesn\'t grow over the holes and scorch marks no longer paint over them. Craters aren\'t dug right at the water\'s edge.',
    'More detailed explosions: sparks are bright streaks stretched along their flight that cool from white to orange to red and bounce; big blasts leave embers that flicker and drift up on the wind; ground hits throw a spray of dirt in the ground\'s own colour (sand, snow, moon dust) and lumps of rock and earth that tumble, trail dust and puff when they land; metal blasts throw flat shards, some glowing hot until they cool.',
    'Fireballs and shockwaves: shells and bigger blasts start with a white-hot fireball that swells and burns out into the explosion (the big ones throw extra fireballs outward), a ring of dust races out along the ground, big blasts send a faint ripple through the air and push a skirt of dust outward, and blasts close to your view give the camera a slight shake (off if your system asks for reduced motion).',
  ]},
  {v:'25.78',by:'Chris',name:'Clean Burn',date:'2026-11-24',changes:[
    'Explosions re-rendered in Blender, cleaner and smoother: the grainy speckle is gone (the smoke and the fire are now rendered as two separate, denoised passes instead of one picture minus the other, at higher quality and 1.5 times the size, then shrunk), each blast has 64 frames instead of 36, and the game slides between frames along the smoke\'s own motion instead of cross-fading, so they roll smoothly instead of stuttering.',
    'Explosions sit better in the battlefield: the debris and sparks that were painted into the pictures are gone (the game\'s own 3D sparks and earth clods remain), the cloud no longer draws over units and buildings standing in front of it (it is lifted only as far as the camera angle needs), its bottom edge fades softly into the ground, and the soot and fire colours are toned to match the game\'s look.',
  ]},
  {v:'25.77',by:'Chris',name:'Shell Holes',date:'2026-11-24',changes:[
    'Craters: the bigger blasts on open ground now dig a crater that stays for the rest of the battle: a dark, dug-out bowl inside a raised rim of thrown-up dirt, coloured for the ground it is on (brown earth, sand, dirty snow, moon dust). Tank shells that miss leave small ones; artillery, bombs, missiles, the MAC strike and crashing aircraft leave bigger ones. Up to 260 stay on the map (the oldest is reused after that). They are only for looks: units move over the ground exactly as before.',
  ]},
  {v:'25.76',by:'Andrew',name:'Portraits',date:'2026-11-24',changes:[
    'Squads have their pictures back: Rifle Squad, Machine Gun Team, Rocket Team, Sniper Team, Colour Party and Boarding Marines now show a Blender render of the team (two or three of its men, in their own kit) on the training buttons, the base cards and the selection card, instead of an empty tile.',
    'The same for the carrier\'s Boarding Marines, Breachers and Deck Riflemen, the light, medium and heavy tanks and the AA Emplacement.',
    'The pictures take your army\'s colour, and the Colour Party\'s flag is your army\'s own flag.',
  ]},
  {v:'25.75',by:'Chris',name:'Crash and Burn',date:'2026-11-23',changes:[
    'New explosions, rendered in Blender: real fire-and-smoke simulations (small, medium and large) built with the Unity Labs CC0 flipbooks for dust and smoke, plus 3D debris and sparks, seen from the game camera\'s angle. The fireball rolls up into a dark smoke cloud that takes the battlefield\'s light, so dusk and night blasts glow. Shells, rockets, vehicle and aircraft deaths, bombs, missiles and collapses all use them, and so does the main menu battle.',
    'Shot-down planes and helicopters now explode when they hit the ground: a blast sized to the aircraft (bombers and dropships bigger), burning wreckage thrown along the crash path, a ground fire and a late secondary blast or two. Over water they hit with a big splash and a muffled blast.',
    'Multiplayer: a player whose computer takes a while to build the battle is no longer dropped by the host after 5 seconds (they get up to 2.5 minutes to load), which sent slower computers back out to the menu when the game started.',
    'Multiplayer: everyone in a lobby must be on the same version of the game. If someone isn\'t, the lobby says who and asks them to reload the page, instead of letting the battle start and then dropping them.',
    'Multiplayer: the host now picks the time of day in the lobby, and everyone\'s battle uses it.',
    'If the page closes or reloads while a battle is loading, the main menu now says so and offers the details to copy, so the problem can be reported.',
  ]},
  {v:'25.74.1',by:'Keegan',name:'Menu tank fix',date:'2026-11-23',changes:['Main menu battle: tanks no longer miss their left-side track pods, left gun barrel and feed chute.']},
  {v:'25.74',by:'Keegan',name:'Dry Fire',date:'2026-11-23',changes:['New gun sounds from Keegan\'s sound-board picks: squad rifle bursts, machine guns and heavy machine guns are dry close-up recordings (no room echo, no synthetic layers). The loudest explosion clip is turned down.']},
  {v:'25.73.1',by:'Keegan',name:'Lighter scenery',date:'2026-11-23',changes:['Performance mode now scatters half as many rocks (ground cover was already thinned there).']},
  {v:'25.73',by:'Keegan',name:'Grounded',date:'2026-11-23',changes:['Rocks sit in the ground: a soft contact shade under each one instead of a hard edge where it meets the earth.']},
  {v:'25.72.1',by:'Keegan',name:'Menu flash',date:'2026-11-23',changes:['Main menu battle: explosions no longer white out the screen (smaller, shorter, warmer flashes).']},
  {v:'25.72',by:'Keegan',name:'Meadow',date:'2026-11-23',changes:[
    'Ground cover sways in the wind with the trees (tips move, each plant on its own rhythm), and every plant gets its own slight tint so meadows aren\'t one flat colour.']},
  {v:'25.71',by:'Keegan',name:'Windbreak',date:'2026-11-23',changes:[
    'Trees sway in the wind: tops move more than trunks, every tree on its own rhythm (palms and snowy pines gently, cactus not at all).',
    'Tree crowns get clustered light and shade: darker deep inside and low in the crown, broken into leaf clumps, instead of flat single-colour facets.']},
  {v:'25.70',by:'Keegan',name:'Bedrock',date:'2026-11-23',changes:[
    'Procedural rocks: scanned rocks are scattered by rules on every map: boulders on steep and high rocky ground, loose clusters across open ground, a few on beaches; never in water, on roads, rails, building yards or near bases. Same layout every time a map is played. Purely visual (they don\'t block units).',
    'Map rock outcrops (the ones that block movement) are now built from the scanned rocks instead of flat-shaded polygons.',
    'Ground: layers blend by height (stones and rock break up through the grass and sand instead of fading in), the ground textures have real relief that catches the sun, and a large slow colour variation hides the texture tiling.']},
  {v:'25.69',by:'Keegan',name:'Opening Shot',date:'2026-11-23',changes:[
    'Main menu battle: the light, medium and heavy tanks are the new baked models in each army\'s colours (burnt-out wrecks when killed), and each side has a Level III SAM site behind its line that spins its radar and fires rockets at helicopters.',
    'Main menu skies: real sky boxes (the field scene rotates through cloudy, clear, golden hour, overcast and dusk; snow, desert haze and night for the other scenes), with fog and sunlight matched to the sky.',
    'Main menu ground uses the new CC0 ground textures.']},
  {v:'25.68',by:'Keegan',name:'Open Skies',date:'2026-11-23',changes:[
    'New skies: ten real skyboxes (clear, cloudy, overcast, golden hour, dusk, misty morning, night, desert haze, snow, ember waste), with the sun, fog and light colour matched to each.',
    'Time of day: pick it on the skirmish, horde and carrier battle setup screens (or leave it on Auto). Campaign and Grand Strategy battles rotate through the skies on their own.',
    'New ground textures (grass, sand, rock, dirt, dunes, snow) from photo-scanned CC0 sets, and new ocean wave normals.',
    'Ground cover: grasses, weeds and flowers scattered around the camera. They fade by sinking into the ground at the edges and lean back toward the camera so they read from the RTS view.',
    'Units get a faint rim in their army colour at the edges, stronger at far zoom, so they stand out over every ground type.',
    'Add #tune to the page address for a live tuning panel (plant size, density, lean, fade distance, rim strength, ground cover on/off).']},
  {v:'25.67.1',by:'Keegan',name:'Round Wheels fix',date:'2026-11-23',changes:[
    'The base flagpole is gone (it stood in the middle of build pads such as the SAM site); the ground ring in the owner\'s colour still shows who holds each base.']},
  {v:'25.67',by:'Keegan',name:'Round Wheels',date:'2026-11-23',changes:[
    'Heavy tank: the newest model is now in game (smooth pod housings hugging the tracks, raked front prows with crusher teeth, flush armour bricks).',
    'Road wheels, idlers and sprockets on every tank are now perfectly round (they were lopsided polygons after the bake).',
    'SAM sites rebaked at double texture resolution with the floating decal bits removed (no more smeared or stretched paint), and drawn about twice as big so the site fills its build pad.',
    'Explosions and tank guns use real recorded sounds instead of firework bangs and a recoilless rifle; sounds flagged as too loud (electric charge/down, engine hum, jet, rotor, whine, distant rifles, alarm, a big boom, ship hits) are 6 dB quieter.']},
  {v:'25.66',by:'Andrew',name:'Steady',date:'2026-11-23',changes:[
    'Fixed the game freezing (in Devtest especially, with lots of units spawned): a VTOL Transport firing its guns crashed the effects code, and that stopped the whole game loop. VTOLs fire normally now.',
    'The game no longer freezes on any such error: a fault in the effects, sounds or interface is logged in the browser console (and noted with a message in Devtest) and the battle carries on, the same on every screen in multiplayer.',
    'A battle with hundreds of units no longer seizes up at high speed: playing alone, the battle gets a fixed share of each frame and slows down a little when it needs more, instead of falling further behind with every frame.',
  ]},
  {v:'25.65.1',by:'Keegan',name:'Steel Chorus fixes',date:'2026-11-23',changes:[
    'Light tank: the rear rack (rails and X-braces) now shows; the bake had been dropping it, leaving the batteries and spare links floating.',
    'SAM sites: the old revetment walls no longer draw around the new baked site.',
    'Vehicle exhaust smoke cut back to about 40% (fewer, smaller, shorter-lived puffs).',
    'Freeze in big firefights fixed: the new recorded sounds had no voice limit, so hundreds of clips could start at once. Now at most 40 play together (6 per sound), repeats are spaced, and quiet sounds drop first when the mix is busy.']},
  {v:'25.65',by:'Keegan',name:'Steel Chorus',date:'2026-11-23',changes:[
    'New medium tank model (MT-K): low wedge turret with a 3-barrel rotary gun and remote LMG, four corner track pods whose treads fill their housings, real track links (rubber pads, guide horns, pins) and trailing-arm coil-over suspension, clean engine deck with recessed grilles.',
    'New light tank model (M5-T, electric drone raider): twin MGs fed by slack belts, sloped light bar, scooped rear bustle, spare links and tow cable on the rack, one red front shock. Its own deaths: battery fire with ammo cook-off, turret blown off by heavy rounds, or a white battery flash from artillery and missiles.',
    'AA emplacements are now SAM sites with three tiers: I a portable single pod, II a built-in twin-pod site, III adds a radar and a heavy SAM pair on a pop-up lift (raise, fire two, drop to reload). New LEVEL III upgrade for AA emplacements. All tiers fire rockets. Destroyed sites cook off their rockets and stay as burnt ruins.',
    'Damage states on vehicles and the SAM site: parts knocked off as health drops, sparks, smoke and fire, scorch that spreads.',
    'Real recorded sounds replace the placeholder synth sounds: rifles, bursts, MGs, snipers, pistols, shotguns, cannons, rockets, SAM launches, artillery, flak, explosions with distant tails, metal hits, debris, engine and track loops, interface clicks and alarms (81 CC0 clips, sources in sfx/credits.json). The old synth sounds remain as a fallback.']},
  {v:'25.64',by:'Andrew',name:'Countdown',date:'2026-11-22',changes:[
    'Buildings going up show a countdown to the estimated finish instead of a percentage: over the site on the map (BUILDING 1:05), on the building\'s card and in the base\'s building list. The estimate uses the current rate, so it shortens when more Construction Rovers join (up to three) and when a Flag Bearer rallies them, and lengthens if one leaves.',
    'A site with no rover says so (and how long one rover would take); construction on hold while the base is under attack says "on hold" rather than counting.',
    'Building upgrades, Garrison Drill, hospitals, the Missile Silo, apron extensions and battery guns count down the same way.',
  ]},
  {v:'25.63',by:'Andrew',name:'Dig In',date:'2026-11-22',changes:[
    'The sandbags are gone. Bases are ringed with new fortifications modelled and textured in Blender: precast concrete blast walls (chamfered T-wall modules with steel joint plates, lifting loops, a hazard band and stencilled numbers, some with a steel embrasure shield) round HQs and Fortresses, and armoured gabions (welded-mesh baskets of earth lined with geotextile, with a bolted olive cap and a hazard edge) round Towns and Airbases.',
    'Each base gets a few pieces just outside its walls (a firing nest facing out, then a straight run), never in front of the gate, on roads, rails or the runway. They are the same on every screen, so they work in multiplayer and with autosave.',
    'Fortifications are solid: units can\'t walk or drive through them and path round them instead. They are only placed where they stand alone in open ground, so they never close a way through.',
    'The abandoned bunkers on the maps have a gabion line in front instead of sandbags (solid too), and the main-menu backdrop\'s front lines are gabions. The sandbag nest and HESCO set pieces are retired from the base dressing.',
    'Surfaces use CC0 materials from ambientCG (concrete, painted and hazard-striped metal, geotextile, earth, gravel, rust), baked onto one shared texture.',
  ]},
  {v:'25.62',by:'Keegan',name:'Clean Kit',date:'2026-11-21',changes:[
    'Every soldier rebaked: no more black splotches on helmets, masks and uniforms (texture edges are padded so nothing dark bleeds in at a distance, and the grime and camo streaks are softer)',
    'The breacher\'s shield extensions now slide out on rails: the top and both sides telescope out with fluted plates when he braces, and tuck back behind the panel to carry',
  ]},
  {v:'25.61',by:'Keegan',name:'Pod Family',date:'2026-11-21',changes:[
    'New Light Tank: a short bulldog hull in angular bolted plating between two tall lozenge track pods (a nod to the first tanks), turret set forward with twin short autocannons, glowing sensors, bumper bar and caged lamps',
    'New Medium Tank: a narrow low hull riding four corner pods under ribbed arch hoods, a new saucer turret (tiled armour cheeks, tall rear bustle, sights and a remote gun on top) and a three-barrel rotary cannon that rolls one barrel per shot through its 3-round burst',
    'All three tanks now share the pod family: each pod tilts to the ground under it, the light and medium a little less than the heavy',
    'Soldiers no longer skate: they take full steps even when shuffling into formation, and step sideways or backwards when they move that way',
    'Deaths use ragdoll physics: the body folds and tumbles from the killing blow (explosions throw it) and settles on the ground instead of tipping over stiff',
    'Hits rock soldiers back or aside depending on where the shot came from and how heavy it was',
  ]},
  {v:'25.60',by:'Keegan',name:'Hard Falls',date:'2026-11-20',changes:[
    'Soldiers now fall with their own bodies: knees buckle, heads snap, arms go loose. How a man falls depends on what hit him: shot from ahead he goes over backwards, from behind onto his face, from the side he spins down, some crumple or slump to their knees and topple, and explosions throw them off their feet',
    'The shield breacher tucks lower behind his braced shield and raises it higher, and the men stacked behind him crouch all the way down',
    'Rounds stopped by the shield still tell the stack where the fire is coming from, so they stay down between bursts instead of standing up',
    'Tanks on track pods: each vehicle can now set how far apart its pods test the ground, ready for the light and medium tanks moving onto pods',
  ]},
  {v:'25.59',by:'Keegan',name:'Standing Orders',date:'2026-11-20',changes:[
    'Every marine rebuilt to one standard: hips that flow into the thighs (no doll joint), feet turned out in a natural stance, wider boots with a visible ankle, shorter shin guards, a neck bone (the head turn is shared and the mask clears the collar), rigid shoulder pads on the upper arm and a tighter shoulder blend (no texture stretch)',
    'Boarding Marines: orange forearm and shin bands and chest panels, a rebreather pack with ribbed hoses into the helmet, a big drum-fed shotgun, cleaner helmets (no more floating bits)',
    'The breacher\'s new trifold shield (Halo 2 barricade style): wings fold flat to carry and swing out when he braces; both hands on the rear handles; he crouches deep behind it with his head down, and his team half-crouches in file behind him. Carried higher and clear of his legs on the move',
    'Infantry crouch when engaging (crouch-walk on the move), step round instead of spinning in place, and machine gunners carry the gun across the body when they run. The sniper rifle is a sensible size',
    'Garrison troops cost manpower like any recruit (a base waits for manpower before raising the next one)',
    'Battery guns turn to face their targets; their gun pits are solid and troops path around them',
    'Fortification upgrades reach further: level II pillboxes, flame bunkers and AA emplacements +20% range; each Garrison Drill level adds 10% to wall troops, base turrets and battery guns',
    'Music: the drum march is gone; a battle starts on a random song and any song may follow when one ends']},
  {v:'25.58',by:'Keegan',name:'Muzzle Discipline',date:'2026-11-20',changes:[
    'Rounds always leave from the end of a barrel: squads only fire from men who carry a gun (Boarding Marine shots sometimes came out of the breacher\'s shield), never from men who are hidden at long range or have fallen, and the muzzle position is fresh for every shot',
    'Soldiers with the new neck bone share a head turn between the neck and the head (arrives with the next marine bake)']},
  {v:'25.57',by:'Keegan',name:'Riot Line',date:'2026-11-20',changes:[
    'The shield breacher holds his shield with both hands: relaxed it hangs a little low and off to his side, and the moment his squad has a target or comes under fire he snaps it up square in front of him, top at eye level',
    'Shield squads react to incoming fire even from beyond their reach: the stack turns to face the shooter and the three shotgunners file in behind the shield, lined up on the threat',
    'Boarding shotguns: a slow, heavy pump (about 1.2 s a shot per man) from a 12-round drum. Brutal up close (+40% inside 5 m), weaker past 9 m. Each shot throws a cone of pellets and a bigger blast, the shooter racks the pump, and the boom is deeper',
    'Swimmers still carry the shield flat on the back']},
  {v:'25.56',by:'Keegan',name:'Deep Water',date:'2026-11-20',changes:[
    'Boarding Marines cross water: whenever their best route runs through the sea they stow their weapons across their backs, put their arms to their sides and glide a couple of metres under the surface on boot jets (a little slower than walking), trailing bubbles; near the far shore they rise, draw and fight',
    'Swimmers can be seen but only depth charges can hurt them, and they cannot fire while submerged. Gunboats and Monitors carry a depth-charge rack (Destroyers two): lobbed drums and white water columns',
    'Carrier battle: buy Boarding Swimmers on the carrier card. They swim to the enemy hull and climb it (about 4 s, unable to shoot back and hurt normally), then fight aboard as boarders',
    'One marine: deck guards are now plain riflemen with a few Boarding Marines per section, the carrier Boarding Marines buy brings 3 shotgunners and a shield breacher, and every boarder is a Boarding Marine',
    'Rifle squads fire in alternating 3-round bursts, one man at a time (same damage per second), with a new rifle report: crack, blast, body, slap-back echo, short tail, levelled with the other guns',
    'Music: a track that fails to load is now only skipped for that session (it used to be unticked for good); every track is ticked again once',
    'Fix: units ordered straight back over a spot they had just crossed no longer stop dead (stale stuck check)']},
  {v:'25.55',by:'Keegan',name:'Team Work',date:'2026-11-20',changes:[
    'Snipers lie prone in one of two ways: one leg drawn up to the side, or both legs flat and splayed with the toes turned out',
    'The rocket team\'s loader turns his head and shoulders away and ducks from the back-blast at every shot, and when the reload is done he reaches over and taps the gunner\'s helmet'],
  },
  {v:'25.54',by:'Keegan',name:'Crowd Control',date:'2026-11-20',changes:[
    'Smoother big battles: soldiers far from the camera (beyond about 70 m) update their poses much less often, and very distant ones (beyond about 150 m) are drawn as simple army-coloured figures instead of full animated models; up close nothing changes'],
  },
  {v:'25.53',by:'Keegan',name:'Live Rounds',date:'2026-11-20',changes:[
    'Tank shells are now real objects in flight, like rockets: they are slower, glow with a hot wake you can follow, fly to where the target was heading and hit whatever they pass through, so a tank that turns or stops at the right moment can make a shot miss',
    'Punchier gunfire: longer, brighter tracers with bigger glowing heads; ordinary bullets and shells lean toward the firing army\'s colour, while special weapons keep their own (the heavy tank\'s node gun fires cyan energy bolts)',
    'The Light Tank\'s twin machine guns rattle in bursts, the Medium Tank\'s autoloader fires a rapid three-round burst, and tank cannons fire with a bigger flash and shake; shell hits throw dirt clods and spark off armour',
    'New gunfire sounds: a shotgun boom for the Boarding Marines, a hard machine-gun bark, a deep cannon thump with a rolling tail, a tighter crack for the medium\'s burst and an electric zap for the node gun'],
  },
  {v:'25.52',by:'Keegan',name:'Breach Point',date:'2026-11-20',changes:[
    'Boarding Marines now walk in to plant their breaching charges, even on Hold: when a charge is ready and they are fighting a building or vehicle close by, the squad closes to a few metres, plants it and pulls back before it goes off'],
  },
  {v:'25.51',by:'Keegan',name:'Boarders Away',date:'2026-11-20',changes:[
    'New unit: Boarding Marines, naval assault troops in sealed deck-grey armour with scan-slit helmets, rebreathers, armoured gauntlets and boot water jets. Train them to order at a Dockyard on a Port base',
    'A squad is a shield breacher, who carries only a big boarding shield, and three shotgunners. While the breacher stands, the shield takes half of the fire coming from the front, and in a fight the squad stacks up in file behind it. If he falls, a shotgunner picks up the shield',
    'Breach and Clear: any armed man plants a shaped charge on a building or vehicle the squad is fighting up close; it blinks red and goes off a couple of seconds later',
    'Carrier battles: the boarding marines wear the new armour, every fourth boarder is a shield breacher, marines close behind him take less fire, and the nearest boarder takes up the shield if he falls'],
  },
  {v:'25.50',by:'Keegan',name:'Four Feet',date:'2026-11-19',changes:[
    'New Heavy Tank, built in Blender with baked textures: a long, low, wide brute riding on FOUR separate armoured track pods on legs; each pod tilts on its own to follow the ground under it while the hull rides between them',
    'The thin hull runs forward into a low glacis that narrows toward a centred nose, covered in reactive armour blocks, with deck hatches, an air intake, spare road wheels, tools, a tow cable, jerrycans and ladders up the front pods',
    'Its slab turret carries arrowhead wedge armour on both cheeks, smoke launchers, a stowage basket and twin cannons tied together by an X brace: they fire alternately, and both barrels kick back together',
    'On its roof a low node gun with twin slim barrels picks out enemy infantry on its own while the cannons fight vehicles',
    'Two-tone olive and dark camouflage; the army colour runs along the turret sides'],
  },
  {v:'25.49',by:'Keegan',name:'One Piece',date:'2026-11-19',changes:[
    'Every soldier type is rebuilt on a one-piece body: the armour plates are now shaped into a single continuous skin instead of separate pieces, so joints bend smoothly with no gaps or plates poking through at the elbows, knees and shoulders',
    'Riflemen, machine gunners, rocket teams and their loaders, snipers, spotters and the colour party all use the new bodies'],
  },
  {v:'25.48',by:'Keegan',name:'Split Track',date:'2026-11-19',changes:[
    'New Medium Tank, built in Blender with baked textures: a low T-34 style hull with a long steep front plate, sloped sides, appliqué armour and a driver\'s visor; a low, wide slab turret with angled cheek armour, a long bustle for the autoloader, a rear stowage basket, smoke launchers, a commander\'s cupola with a machine gun and glowing sights; and a 75 mm gun with a thermal sleeve and fume extractor',
    'Split tracks: two short track units per side with an armoured drive hub in the gap and a notch cut in the skirts over it. The skirts stop above the wheels so the running gear shows. Tools, a tow cable, spare track, grab handles and fuel drums on the hull; the army colour runs along the turret sides',
    'Its autoloader fires three quick shells from the ready rack, then pauses to refill it (the same damage over time as before)',
    'It feels nimble next to the heavy tank: quicker off the line and on the turn, a faster turret, and livelier suspension that squats when it pulls away and dips its nose when it brakes; the heavy tank now rocks less'],
  },
  {v:'25.47',by:'Keegan',name:'Treadmarks',date:'2026-11-19',changes:[
    'The Light Tank is 10% longer and 15% narrower for a leaner, faster look; its wheels and tracks were rebuilt at the new spacing so they stay round',
    'Tanks and other tracked or wheeled vehicles now only move along their hull: they turn first and drive forward, or back straight up in reverse when pulling away from enemies, instead of sliding sideways like they were on ice. Pushes from nearby vehicles also act mostly along the hull',
    'Infantry hands: when a soldier twists his wrist, half of the twist now goes into the forearm, so wrists no longer pinch',
    'Kneeling retuned: the rear leg tucks its toes under and the hips sit lower, for riflemen and for the rocket-team loader'],
  },
  {v:'25.46',by:'Keegan',name:'Low Rider',date:'2026-11-19',changes:[
    'The Light Tank is rebuilt on a Panzer II layout and sized as the little brother of the tank family (about 3.35 m long): a low, wide bulldog stance, a chiselled three-plate nose with a bolted bumper bar, full-length fenders, a superstructure whose sloped shoulders flare out into the side skirts, and a roof that runs down toward the front',
    'Its turret now has the Panzer II shape (sloped walls up to a flat roof, a wider face, the roof angled down toward the front) and sits further forward, still carrying the twin 20 mm guns, ammo chutes, sensors and the army-colour band',
    'More detail on the hull: armoured stowage bins on the rear shoulders, a bolted panel line along the roof edge, a tow cable clamped along the right side, add-on armour and a driver\'s visor with a glowing slit on the front plate, sensor eyes on the front corners'],
  },
  {v:'25.45',by:'Keegan',name:'Bulldog',date:'2026-11-19',changes:[
    'New Light Tank, built in Blender with baked textures: a low, chunky bulldog hull with a long sloped glacis, faceted bolt-on armour, track skirts in panels, stowage, tools, jerrycans and a tow cable, an engine deck with grilles and a muffled exhaust, caged headlights, and heavy battle-worn olive paint with mud, scratches and rust streaks',
    'Its compact turret carries twin 20 mm autocannons that fire alternately, each barrel recoiling with its own muzzle flash, with ammo chutes curling into the turret sides; plus a sensor mast, smoke launchers, defence pods and a bustle basket. The army colour is the band round the turret',
    'Up close the tank breathes exhaust smoke and a heat shimmer from the back, throws up dust and mud from the tracks, loses skirt panels as it takes damage, blackens and catches fire on the engine deck when badly hurt, and leaves a burnt-out wreck with the turret knocked askew. A lighter model takes over at RTS zoom',
    'Your infantry now hold their ground by default: they fire at what is in range but no longer wander off chasing enemies on their own. Set Aggressive in the Orders tab to let them hunt',
    'Rifle squads fan out into a ragged firing line when they engage, and close back into their wedge to move',
    'Riflemen aiming pull the stock into the shoulder, tuck their elbows and lean their head onto the sights, standing or kneeling',
    'Marines wear their army\'s colour on the whole shoulder armour, the knee caps and the chest-plate edges (it was only the stripe and visor before, so every army\'s pauldrons looked green)',
    'Less clutter with big selections: the range circles of the selected units merge into one outline of their combined reach (minimum-range rings only show for a few units), and units heading to the same place share one order arrow',
    'Fixed: prone snipers stood their rifle straight up in the air when they fired',
    'Soldiers resting take a knee for a while and then stand again, so the idle moves come back: checking magazines, shading eyes, hand signals and acknowledgements, now with the hand leaving the weapon to make the gesture']},
  {v:'25.44',by:'Keegan',name:'Squared Away',date:'2026-11-19',changes:[
    'Marines stand exactly as modelled: no more arms floating off the body or feet sliding off the boots. Their arms now follow the weapon (shoulders stay on the body, hands stay on the grip and foregrip)',
    'Rocket Teams, Sniper Teams and the Colour Party are the new marines too (sniper with the ghillie cape, the officer with his peaked cap and pistol, the bearer flying the colours)',
    'Loaders are unarmed support soldiers: the MG loader carries an ammo can and a rack of cans and kneels to hand up ammo when the gunner reloads; the rocket loader carries spare rockets; the spotter carries binoculars and the radio',
    'The machine gun is shorter (about 1.3 m)']},
  {v:'25.43',by:'Keegan',name:'Kitted Out',date:'2026-11-18',changes:[
    'Rifle squads mix six marines: a squad leader with the scanner helmet and radio pack, and five rifleman kits (packs, bedrolls, shovels, pouches, sleeves, helmet extras, chest knives)',
    'MG teams are the new marines too: the gunner with the MG42-style gun and big bipod, the loader with an ammo can',
    'Fallen marines are the new model; the soldiers in the menu backdrop are the new marines',
    'Sharper camo, and far soldiers are one piece with one texture (faster big battles)']},
  {v:'25.42',by:'Keegan',name:'New Recruits',date:'2026-11-18',changes:[
    'Rifle squads are the new marines: built from the detailed Blender soldier, with textures (camo, plate wear, helmet, rifle) and army colour on the pauldron stripe and visor',
    'Close up they use a 6,000-triangle model with full textures; zoomed out they switch to a 1,500-triangle version',
    'New hands with fingers wrapped round the grip and foregrip']},
  {v:'25.41',by:'Keegan',name:'Pensive',date:'2026-11-18',changes:[
    'Music tracks renamed: Battle Music 2 is now Pensive, Battle Music 3 is now Goodbye Brother']},
  {v:'25.40',by:'Keegan',name:'Return to Sender',date:'2026-11-18',changes:[
    'New music track in the rotation: Return to Sender',
    'A small music player sits in the bottom right of the main menu (now playing, previous, play/pause, next, seek bar)']},
  {v:'25.39',by:'Keegan',name:'Music Player',date:'2026-11-18',changes:[
    'Settings has a music player: play and pause, previous and next track, a seek bar with the time, shuffle and repeat',
    'Click any track in the music list to play it straight away (it is ticked back into the rotation)',
    'The pause menu has the same player, so you can change the music mid-battle']},
  {v:'25.38',by:'Keegan',name:'Hold the Colours',date:'2026-11-18',changes:[
    'Colour Party: only the officer fires (his pistol). The flag bearer holds the colours at all times',
    'If the bearer falls, the officer picks up the colours and carries them on (he stops firing to do it)']},
  {v:'25.37',by:'Keegan',name:'Painted',date:'2026-11-18',changes:[
    'Rocket teams paint their target with a red laser: it fades in while they aim at a vehicle (tank, technical, aircraft or ship) and fades out when they switch targets or lose it',
    'A red dot marks the painted vehicle']},
  {v:'25.36',by:'Keegan',name:'An Appeal to Heaven',date:'2026-11-18',changes:[
    'New track in the music rotation: "An Appeal to Heaven"']},
  {v:'25.35',by:'Keegan',name:'We Rebuild',date:'2026-11-18',changes:[
    'Two new battle tracks in the music rotation: "What Do We Do Now" and "We Rebuild" (switch them on or off in Settings like the others)']},
  {v:'25.34',by:'Keegan',name:'Full Size',date:'2026-11-18',changes:[
    'Fix: soldiers in squads were drawn at about 60% of their size since 25.27 (the squad and each man both applied the unit scale). They are full size again',
    'Squad spacing re-tuned for the true size, so the wedge stays tight']},
  {v:'25.33',by:'Keegan',name:'At Ease',date:'2026-11-18',changes:[
    'Idle flavour bank restored on the new skeleton, posed and checked in Blender: checking the magazine, scanning with the rifle raised, shading the eyes to look out, talking with a hand gesture, looking about and shifting weight. Each soldier picks one now and then at random, never the same twice in a row',
    'Squad exchanges: now and then one man signals to the nearest squad mate (raised fist, pointing, waving the squad up, or a word) and turns to him; his buddy turns back and answers with a nod or a raised hand',
    'After a long halt soldiers take a knee, and get up again when they move or a target appears',
    'Snipers and spotters lie in a supported prone position: legs spread wide, toes turned out flat']},
  {v:'25.32',name:'Statecraft',date:'2026-11-18',changes:[
    'Grand Strategy has a new, Civ-style interface. Your science, culture, happiness and stability sit in the top bar, with a research tile and buttons for the six screens under it.',
    'The leaders of the other civilizations sit top right in place of the armies list. Rings show how they feel about you; badges show wars, treaties and offers. Click one for diplomacy.',
    'A notification stack under the leaders flags what needs you: offers, idle research, unrest, debt, spies, a rival close to winning. Click to go there, or × to dismiss.',
    'The Nation screen opens on your Advisors: a short to-do list, most urgent first, each with a one-click fix (lower taxes, pick research, accept an offer, offer peace, train a Colonist and more).',
    'The 23 national figures are grouped into five summaries (People, Economy, Military, Knowledge, Influence), each with a score, a trend arrow and a warning. Click one for its figures and what drives them.',
    'Technology is now a proper tree: five eras across, eight fields down, with chains, costs and time to research.',
    'Diplomacy has a page per leader: their personality, why they feel the way they do (every cause listed), grouped actions marked likely yes or no, and a deal composer for trading money and manpower.',
    'New Rankings screen: every victory, everyone sorted by progress. The old Economy, Population, Military, Culture and World tabs live under Reports.',
    'Fix: treaties, trade deals and wars never moved relations, because part of the formula was hidden behind a comment since 25.25. Alliances now warm relations and wars sour them, so the AI makes and breaks peace more often.',
    'Fix: a resource exchange can no longer use negative amounts.',
  ]},
  {v:'25.31',by:'Keegan',name:'Tight Formation',date:'2026-11-18',changes:[
    'New selection ring: a crisp bright rim with a soft inner glow, four slowly turning corner brackets and fine ticks',
    'A squad\'s ring is centred on its men and sized to fit them, instead of sitting on the leader',
    'Squads keep closer together: a tighter wedge centred on the squad\'s position, and stragglers hurry to catch up',
    'Fix: a Colour Party could stop the game (a line of the flag code had been swallowed by a comment in 25.29)',
    'Fix: the Rifle Squad\'s picture card matches the other unit cards again (one soldier)']},
  {v:'25.30',by:'Keegan',name:'Weight and Fire',date:'2026-11-18',changes:[
    'Rockets are real objects now: aimed where a moving target will be, they fly a straight line on their own and strike the first thing in their path. A vehicle that turns, stops or speeds up after the shot can dodge, and anything that drives into the path is hit. Rockets clear friends near the shooter but can still hit your own troops close to the target',
    'A rocket that misses carries on past the target and explodes on the ground, a wall or a building further along',
    'Weight: vehicles take 2-3 seconds to reach full speed and to stop, turn more slowly and swing wide through corners. Infantry get up to speed in about half a second',
    'Infantry walk on short moves (under 12 m) and break into the low-ready jog on longer ones',
    'Balance re-checked with the duel harness: rocket fights come out within a few percent of before']},
  {v:'25.29',by:'Keegan',name:'Ghillies and Colours',date:'2026-11-18',changes:[
    'Sniper Team: a sniper and a spotter, both on the new skeleton in ghillie suits. They go prone together to shoot. While the spotter lives the team sees 35% further, the sniper hits more often, and its target is marked so your other troops hit it more often for a few seconds',
    'Adaptive ghillie: a sniper team that keeps still takes on the colour of the ground beneath it over about 10 seconds. Once adapted it is harder to hit and enemies only notice it up close. Firing or moving gives part of it away',
    'Colour Party: the Flag Bearer now marches with an officer. The officer carries the pistol, and while he stands, troops under the colours aim a little better. If the bearer falls, the officer picks up the flag. The bearer waves it with the whole arm and the cloth streams from the pole',
    'When a team\'s main man falls, the survivor takes up the weapon: a spotter becomes the sniper, a loader becomes the gunner, the officer takes the flag. The game now tracks who each man is, so losing the loader or spotter costs their bonus',
    'Gear for every man (modelled in Blender): squad leaders carry a twin-whip radio and chevrons, riflemen come in three kits (radio, bedroll and pack, or stripped down with a helmet cover and goggles), MG loaders carry two ammo cans and rocket loaders a spare rocket']},
  {v:'25.28',name:'Cloak and Dagger',date:'2026-11-18',changes:[
    'Grand Strategy stage 2: espionage. Train an Agent at an HQ or Town: an unmarked car that no other civilization can see, shoot or count. Drive it into a rival\'s base ring and it is in place; across water it takes a ferry. Agents rise from Recruit to Operative to Spymaster as they succeed, with better odds and less exposure.',
    'New Intelligence tab in the Nation screen: your intelligence and security, every agent (where it is, its rank, the operation it is running), hostile effects on you, enemy agents spotted, a dossier on every rival, and the log of exposed operations.',
    'Covert operations, run by an agent in place: recon dossier (5 minutes of full intelligence plus sight of the base), steal a technology, incite unrest, sabotage a building or stall a base\'s production, and assassinate a Legendary veteran, a Flag Bearer or a minister (science, public order or income suffers). At home an agent can sweep for enemy agents or eliminate one you have spotted. Each shows its cost, success chance and exposure risk: your intelligence against their security, plus the agent\'s rank.',
    'Counter-intelligence: your security spots foreign agents in your territory; one that\'s still there 40 s after being spotted is arrested. Effects of hostile operations are always reported, the culprit only when exposed.',
    'Hybrid warfare (usable in peacetime, deniable): propaganda against a rival (morale and loyalty) or at home (identity and morale), destabilisation (order and stability, and a shaky base may revolt and go neutral), cyber attacks after Cryptography (radar blackout, map blackout that halves their sight, or slowed training and building), arming rebels (a band hostile to everyone appears outside one of their bases; a base the rebels take goes neutral), funding a civilization that is at war with them, a naval embargo, and guarantees (you promise to fight for a civilization; when it loses a base you choose to honour it or walk away at a cost in prestige).',
    'Exposed operations sour relations. An AI civilization that catches you and judges itself stronger quietly mobilises and then declares war; good intelligence on it warns you. Otherwise it holds a grudge and answers in kind.',
    'AI civilizations spy and wage hybrid war by personality: warlords sabotage and arm rebels, zealots spread propaganda and unrest, scholars steal technology, diplomats run counter-intelligence, merchants fund proxies and embargo, builders use cyber attacks. Harder AIs do it more.',
    'Hidden armies: without a dossier, an agent in their territory or an alliance, a rival\'s army strength is an estimate (~) and its unit count is hidden.',
    'Performance: pathfinding gives up at once between separate landmasses, and units in a marching formation search a limited area when re-pathing to their place (and wait a little after a failed search). Large wars run noticeably faster.',
    'Fix: since 25.27, a vehicle that had accelerated could crash the game when it was destroyed or reloaded (its suspension value used the same name as the new squads\' member list).',
  ]},
  {v:'25.27',by:'Keegan',name:'Squads',date:'2026-11-18',changes:[
    'Infantry now fight in squads: a Rifle Squad of four, a Machine Gun Team (gunner and loader) and a Rocket Team (rocketeer and loader). Each squad is one unit to select, order, man a wall with or load into a VTOL (seats count men)',
    'Squads share one health bar, split into a segment per man. Each time it falls past a segment a man drops where he stands, the others flinch and look, and the squad fights on with less firepower. If the gunner falls, his loader takes up the weapon',
    'Riflemen all fire, so a squad\'s rate of fire and magazine grow with the men left. A living loader speeds the gunner\'s reload',
    'Reinforce: bring a damaged squad near one of your bases, out of the fight, to fill its gaps one man at a time for 60% of a soldier\'s cost each. The AI reinforces too. Healing tops up the men still standing but never brings a dead one back',
    'The men move in a loose wedge, each with his own lag, so the squad spreads and closes as it moves. On a wall they stand in a line. The squad leader wears a green eyepiece screen over one eye',
    'Costs and health are scaled so squads match the old soldiers for their price in fights (checked with the duel harness). Every army now starts with one Rifle Squad, a Machine Gun Team and a Rocket Team',
    'Far-off squads draw only two men to keep the frame rate up',
    'Snipers and Flag Bearers stay single soldiers for now; their spotter and officer come with the next pass',
    'Removed the old small set-piece models that nothing used any more (the game file is about 0.5 MB smaller)']},
  {v:'25.26',by:'Keegan',name:'Solid Ground',date:'2026-11-18',changes:[
    'The ground under every building plot is now levelled flat, with a gentle fade into the surrounding terrain, so buildings no longer perch on slopes',
    'Base aprons outside the gates use the same paved surface as the base floor, edged with kerbs, so roads flow straight in with no seam',
    'Dirt roads stop at the apron edge instead of painting over it',
    'Set pieces rebuilt in Blender as twelve richer, single-piece models: floodlight towers, generators, fuel points, a comms mast, HESCO lines, sandbag nests, tank traps, supply stacks, ammo stores, workbenches, wrecks and a field kitchen',
    'Fewer pieces per base and only on flat ground, so they sit cleanly without floating or sinking']},
  {v:'25.25',name:'Grand Strategy',date:'2026-11-18',changes:[
    'New main-menu mode: Grand Strategy (stage 1). Pick one of 8 civilizations and play 4 to 8 of them on one world of islands, with the battle running in real time underneath. Games are meant to last one to two hours and save themselves like other single-player battles.',
    'Three new civilizations, each with its own flag: the Tidewater Compact (merchant sea traders), the Free Cantons of Highmark (a mountain league of diplomats) and the Lumen Academy (a technocracy of scholars). The Dawgs, Legion, Tribal Skull, Covenant and Wreckwerk are civilizations too. Each has a personality and a bonus.',
    'Expansion: every base you don\'t start with is an unclaimed site. A Colonist (trained at your HQ or a town) founds a new settlement when it waits 8 s inside a site\'s ring.',
    'Nation screen (Shift+N or the Nation button in the top bar; it pauses the battle while open): Overview, Economy, Population, Military, Research, Diplomacy, Culture, Victory and World reports. It tracks 23 national figures (happiness, loyalty, morale, public order, stability, culture, identity, influence, prestige, science, technology, innovation, treasury, income, expenses, trade, resources, economic health, strength, readiness, manpower, intelligence, security), and each one lists what is pushing it up or down.',
    'These figures affect the battle: happiness changes income and manpower, public order changes production speed, and morale changes damage. Riots stop production when public order collapses, and bases can defect to a culturally stronger neighbour when loyalty runs low. Taxes go from 10% to 40%.',
    'Research: 40 technologies in 8 fields (military, civilian, economy, science, diplomacy & governance, intelligence, infrastructure, culture & education). Motor Pools, Foundries, medium and heavy tanks, SAMs, VTOLs, silos, the Zeppelin, hospitals, markets, factories, radar, docks, helipads, hangars and the higher treaties all have to be researched first.',
    'Diplomacy: relations from -100 to 100. Actions include non-aggression pacts, mutual defence, alliances, trade, open borders, strategic partnerships, manpower deals, asking for military help, warnings, sanctions, rivalries, war, peace, demanding a base, and surrender (you become a tributary). You can only capture bases from a civilization you are at war with, and treaties pull allies into wars. AI civilizations answer proposals at once, and the buttons show whether they would likely agree. Their offers to you pop up with Accept and Decline.',
    'Six victories, each can be switched on or off: Military (60% of bases plus half the rival capitals, or be the last civilization standing), Economic, Scientific (the Orbital Ark), Cultural, Diplomatic (pacts plus a World Assembly majority every 10 minutes) and Hegemonic (tributaries). The Victory tab shows everyone\'s progress, and milestones are announced.',
    'AI civilizations govern too: they set taxes, research according to their personality, send Colonists, trade, sign and break treaties, declare war on weaker neighbours they dislike, sue for peace, make demands and surrender.',
    'Faster simulation on large maps (the spatial grid only clears what it used). Battles play out exactly as before.',
  ]},
  {v:'25.24',by:'Keegan',name:'Straight Roads',date:'2026-11-17',changes:[
    'Roads between bases are laid in long straight runs with rounded corners (the planner now pulls the path taut wherever the straight line is no more costly than about 10% over the terrain-following one), and where a gate street joins the country road it no longer doubles back into a jack-knife',
    'Fortress: the wall spots at each end of a face stood inside the corner towers, so troops and cover clipped through the towers and their walk doors. Every face\'s spots are pulled in toward its middle so the last one sits clear of the tower and the doorway; the gate casemate slits moved with them',
    'Rockets are sized to whatever fired them: a Rocketeer\'s is a small round that fits its launcher (with a smaller flame, trail and blast), vehicles fire medium rockets, aircraft and fixed launchers the big ones'
  ]},
  {v:'25.23',by:'Keegan',name:'Murder Holes',date:'2026-11-17',changes:[
    'Fortress and HQ gatehouses rebuilt (Blender) as armoured casemates: four window slits across the front, a roof over the walk and open sides so the wall walk runs straight through. Troops on the four gate posts stand inside, visible through the slits, and fire out through them and the murder holes; they can be shot through the slits but are hit half as often',
    'Battlements alternate tall and half-height cover all along the walls, as in Halo 2. Behind tall cover soldiers stand and lean out to fire; behind half walls they crouch and pop up to fire, and are a little harder to hit',
    'The Fortress has 51 wall spots (the middle of the gate face is now the casemate pillar); its top Garrison cap is 51',
    'The paved walkways that dog-legged between building pads are gone'
  ]},
  {v:'25.22',by:'Keegan',name:'Set Pieces',date:'2026-11-17',changes:[
    'A bank of 24 set pieces modelled in Blender (cable runs with junction boxes, tripod floodlight rigs, generators, fuel bladders, comms masts, Hesco barriers, tank traps, sandbag nests, spare cover, tarped crate stacks, pallets, ammo cans, loading ramps, tool racks, a stripped truck wreck on an engine hoist, a field kitchen, a memorial and a repair jig). Every HQ, Fortress and Town fills typed slots inside its walls and round the outside with a seeded random mix, so each match looks different. Pieces only go where their whole footprint is clear and flat, sit on the ground, never overlap each other, the drones, roads, rails or building pads, and are drawn once per type for performance. Floodlights glow and light the ground, generators smoke and the kitchen steams',
    'Roads into walled bases turn into paved military aprons for the last stretch: cast slabs with steel curbs, hazard edging and reflector posts, blending out of the dirt road',
    'Civilian traffic turns round before the gate aprons instead of driving up to the gates',
    'Ground fixes: flame effects, building placement holograms and other effects no longer disappear under the dirt roads (every ground layer now draws first), and soldiers and vehicles stand on paved surfaces (base pads, aprons, roads, courtyard floors) instead of sinking into them',
    'Buildings block their real footprint, so troops walk round the long halls instead of through their ends',
    'Turreted vehicles (Light/Medium/Heavy AA, tanks, technicals) keep driving normally and only their turret tracks a target; before, the whole hull swung round onto it',
    'Aircraft built at a Hangar outside the Airbase perimeter now roll out onto an apron stand inside it instead of taxiing through the wall',
    'HQs no longer have radar. Only a Radar Station gives radar, and owning one sounds the air raid warning for enemy aircraft anywhere on the map'
  ]},
  {v:'25.21',by:'Andrew',name:'Spawn Point',date:'2026-11-17',changes:[
    'Devtest has a spawn tool: the Spawn button on the top bar (or J) opens a panel with every unit in the game, grouped as infantry, vehicles, helicopters and airships, aircraft, boats and the Mange. Pick Friendly or Enemy, how many (1, 5 or 10) and a unit, then click the map to drop them there. Keep clicking for more; right-click or Esc stops.',
    'Land units go on the nearest land and boats on the nearest water (you are told if the spot is too far from either). Helicopters and the Zeppelin appear where you click.',
    'Aircraft arrive already airborne from their own side of the map and attack the spot you clicked: interceptors patrol it, close air support goes for whatever is there, bombers bomb it. Friendly aircraft then land at your airbase as usual. Enemy aircraft have no airbase on the range, so they rearm in the air and come back for another run, until they are shot down: handy for testing anti-air and interceptor scrambles.',
    'Enemy ground units hold where they land and fight whatever comes in range, or, with Attack picked, fight-move on your nearest base.',
    'Spawning is an order like any other, so a Devtest session that is resumed from its autosave gets the same units back.',
  ]},
  {v:'25.20',by:'Andrew',name:'Pick Up Where You Left Off',date:'2026-11-17',changes:[
    'Autosave: a battle you play alone (Skirmish, Carrier battle, Rush, Horde and Devtest) now saves itself every few seconds, and again when you close or reload the page. If the page reloads mid-battle (because a new version of the game was published, say), the main menu shows "Your battle is still going" with Resume and Discard.',
    'Resume builds the battle again from the same start and replays every order you gave, at top speed, behind the loading screen ("Replaying the battle so far… 42%"). It then hands the battle back paused, with your camera, game speed, selection and control groups (Shift+1-9) as you left them.',
    'If the game has been updated since the save, the Resume card says so: the replay runs under the new rules, so the battle can turn out a little differently from how you left it. Updates that don\'t touch the battle itself resume exactly.',
    'Leaving a battle for the main menu keeps its save, so you can go back to it. Winning, losing or surrendering clears it, and starting another battle of these kinds replaces it: one saved battle at a time, kept for a week, in this browser only. Campaign battles, the tutorial and multiplayer (which already has Rejoin) don\'t autosave.',
  ]},
  {v:'25.19',name:'Air Raid',date:'2026-11-17',changes:[
    'Recall garrison (replaces 25.18\'s automatic replacements, which are gone): every base\'s Base tab has a Recall garrison button showing how many of its own troops are away. Pressing it brings back every soldier that base raised and is away (sent off, chasing an enemy, or on another base\'s walls). They march home, rejoin its garrison and take their posts on the walls again.',
    'Radar silhouettes: enemy aircraft hidden by the fog of war but inside your radar cover (Radar Stations and the HQ radar) show as dark red silhouettes of the real aircraft, with a pulsing red ring and a RADAR tag, and as red arrowheads on the minimap. You can see what is coming but can\'t click or target them until they are in sight.',
    'Air raid alarm: when new enemy aircraft enter your radar, the screen edges flash red for about 4 seconds with an AIR RAID WARNING banner (how many, how many heavy, and the nearest base), and the air-raid siren sounds over the alarm horn. At most once every 12 seconds, as before.',
  ]},
  {v:'25.18',name:'Scramble',date:'2026-11-17',changes:[
    'Garrison troops that leave their base and stay more than 8 m outside its ring for 20 s no longer count as its garrison: they become ordinary field units and the base starts raising replacements (at its usual rate). You get a message when one of your bases starts replacing them.',
    'Interceptors scramble: when enemy aircraft are spotted (in sight or on radar) over friendly ground, near one of your bases, every Airbase within 340 m of them scrambles its interceptors. Rearming jets are patched up and rearmed on the spot, they taxi five times faster, take the runway ahead of other traffic and roll harder, then go for the intruder. You get a "Scramble!" message naming the Airbase.',
    'Interceptors on Auto now go for the nearest enemy aircraft they know of (bombers and other heavy aircraft count as a bit closer), instead of whichever came first in the list. Airbases further away still send ready interceptors as before.',
    'Bases pay a little more: HQ income 16 to 18, Fortress 5 to 6, Town 13 to 15, Airbase 9 to 10 (about 13% more).',
  ]},
  {v:'25.17',name:'One Crew at a Time',date:'2026-11-17',changes:[
    'Drag-box selection takes either fighting units or Construction Rovers, never both: the first of your units the box reaches as you drag decides which. Start the box on your troops and the rovers among them are left out; start it on a rover and you get only rovers. Shift + drag works the same way and adds that group to what you already have selected.',
    'While you drag, the units the box will take light up, and the group and count ("Military · 11" or "Construction Rovers · 2") show by the cursor.',
  ]},
  {v:'25.16',by:'Keegan',name:'At the Ready',date:'2026-11-17',changes:[
    'Soldiers stay low and tactical: knees bent, hips down and chest forward while idling, walking and jogging, with a split stance (lead foot forward) whenever they stand still',
    'Flame jets now lob: the stream leaves the nozzle climbing and arcs down onto the target, white-hot and thin at the nozzle, swelling into broken orange billows',
    'Burning ground is ragged, flickering patches of fire and embers instead of a flat glowing circle, with more flame licks',
    'The howitzer (and the Fortress battery guns) is drawn bigger, wider and lower than the SPG so it reads as the heavier gun'
  ]},
  {v:'25.15',by:'Andrew',name:'The Lay of the Land',date:'2026-11-17',changes:[
    'The battle setup screens (Skirmish, Multiplayer lobby, Rush and Horde) use most of the screen, with much bigger map pictures',
    'Map pictures show more: shallows round the coasts, a little texture on the land, the roads between bases (planned the way the battle lays them) and a symbol for every base: a gold star for an HQ, a castle for a Fortress, houses for a Town, a plane for an Airbase and a blue ring for a Port, with a key under the maps',
    'Map pictures are drawn at the size they are shown, so they stay sharp on any screen'
  ]},
  {v:'25.14',by:'Keegan',name:'Flesh and Fire',date:'2026-11-17',changes:[
    'Riflemen, Machine Gunners and Rocketeers are now one continuous skinned body on a skeleton instead of rigid pieces that slid over each other: cloth bends at the hips, knees, shoulders and elbows, and armour plates ride the bones',
    'New animation bank driving them: a walk and a Halo Wars-style low-ready jog (heavy gunners stride shorter and slower), a braced, staggered firing stance, fire on the move with the upper body aiming over the legs, taking a knee after a few seconds of sustained fire, a flinch when hit, recoil that rocks the shoulders, a full reload (weapon tilts, the left hand pulls the mag, fetches a fresh one from the vest and seats it), leaning into turns and push-off/plant when starting and stopping, and idle variations picked at random (look around, shift weight, check weapon, stretch, radio). Soldiers vary a few percent in size',
    'Flamethrowers throw a real burning stream: an arcing jet that is white-hot at the nozzle and rolls into orange billows and smoke where it lands, and the fire stays on the ground for a few seconds, burning enemy infantry (and a little armour) that stand in it or walk through it',
    'Ground layers ranked so they stop flickering: crops, dirt tracks, rail beds, paths, roads, base walkways, then tread marks, building dust and scorch marks each draw at their own depth, and roads no longer dip under the terrain between samples',
    'Supply depots at Towns and Airbases moved to a side wall like the Fortress and HQ, so convoys swing round instead of parking in front of the gate',
    'Courtyard life: no more scenery soldiers (they looked like your units), sandbag nests are one continuous wall of bags instead of stacked orbs, and forklift drones only fly between stacks with a clear run (no more flying through walls)',
    'The camera keeps a lower clearance over the ground so you can zoom in close on soldiers'
  ]},
  {v:'25.13',by:'Keegan',name:'Lived In',date:'2026-11-17',changes:[
    'Soldiers aim again: since 25.8 a stray comment had swallowed the line that turns the arms, so infantry held their rifles rigidly forward and their reloads never moved. Arms now track targets up and down, reloads dip the weapon and swap the magazine, and the low ready is back',
    'HQ and Fortress courtyards are worked by machines and crew: hover forklift drones lift crates between stacks, a maintenance arm welds at the vehicle bay with sparks, a fuel cart does slow laps, and crew in the owner\'s colours man a field radio, talk in pairs, or stand at a rifle-and-helmet memorial. There are also sandbag nests, floodlights, cable runs and supply racks against the inner walls',
    'Courtyard life is cheap: props are drawn once per type for every base, the machines play baked loops with no pathing, nothing animates out of view, and Performance mode halves the machines and crew',
    'Fixed: trees felled by rovers now always fall away from the rover (another line lost to a comment)'
  ]},
  {v:'25.12',by:'Keegan',name:'Marines',date:'2026-11-17',changes:[
    'Infantry rebuilt with realistic Halo CE-style marine proportions: a flat chest plate instead of the barrel chest, a compact helmet with ear cups and an army-colour crown stripe, shoulder plates, sturdier legs with thigh plates, knee pads and shin guards, and proper boots. Shapes are smooth instead of boxy',
    'Cheaper to draw: about 1,800 triangles per soldier (was about 4,400), and a 530-triangle version takes over past mid zoom. Plate scuffs and engraved panel lines are now painted in the shader instead of modelled',
    'Infantry move 10% slower, and the stride is now set by actual ground speed with longer steps, so feet plant instead of skating',
    'The Wreckwerk Gauges are now The Ear Gaugers, and the Sunskull Dynasty is now the Worshippers of the Tribal Skull (The Tribal Skull for short)'
  ]},
  {v:'25.11',by:'Andrew',name:'Room to Breathe',date:'2026-11-17',changes:[
    'The command card fills its space: when a tab has only a few buildings or units (or the screen is wide), their tiles grow to use the empty room, with bigger pictures, names and prices; a crowded tab keeps the usual tile size and scrolls as before',
    'Unit and building thumbnails are rendered at twice the resolution so the bigger tiles stay sharp'
  ]},
  {v:'25.10',by:'Keegan',name:'Level Ground',date:'2026-11-17',changes:[
    'Fortress and HQ tower tops redesigned as gun platforms in the same steel language as the walls: a recessed turret ring and plated deck, low rim armour plates, and the sensor mast moved out to the rim, so the corner turrets sit in them cleanly instead of floating on a cap',
    'Courtyard floor clipping fixed: the floor now ranks below everything built on it (pits, hatches, markings, wall feet) and sits lower, so details no longer flicker through it',
    'Camera can no longer zoom under the map: the view now follows the ground under it and the eye always stays above the terrain'
  ]},
  {v:'25.9',by:'Keegan',name:'Command Post',date:'2026-11-17',changes:[
    'The HQ rebuilt as a rectangular UNSC firebase to match the Fortress (Blender scene DU_HQ2): sloped armour walls in cast steel, deployable cover at every wall spot, four faceted corner gun towers with doors at the foot and on the walk, a gatehouse with a sinking blast door under a battlement with firing slits, a stepped command keep with the radar and flag on its roof, keep wings, the vehicle hangar and the operations block.',
    'HQ walls work like the Fortress\'s: troops go up through the corner towers (a moment unseen inside), stand anywhere along the walk (66 spots, 20 then 28 and 36 with Garrison II and III, fewer than a Fortress), right-click or right-drag to place and face them, and the HQ\'s own garrison slides toward the threat.',
    'Every gate is 1.5x tougher.',
    'Lighter cast steel on the walled bases.']},
  {v:'25.8',by:'Keegan',name:'Hold the Line',date:'2026-11-17',changes:[
    'Soldiers rebuilt to look sturdy instead of boxy: every hard edge of their armour chamfered, and shaped boots with rounded toes and soles instead of blocks.',
    'A new, heavier run: a two-joint leg (the knee folds as the leg swings through and straightens to plant), long low strides with no hop, a forward lean, the weapon carried lower at the ready while the soldier scans left and right, and snapped up onto a target when one appears. Troops moving along the walls now walk and run instead of sliding.',
    'Wall-top cover in the manner of the UNSC\'s deployable cover: a freestanding armoured barricade at every wall spot, with a standing-height centre, stepped half-height shoulders and a brace behind. Defenders crouch behind it and rise to fire over it.',
    'Walled bases are clad in cast steel sheets instead of brick-like plates: big sheets with raised edges, inset panels, vent grilles, bolt rows and rust streaks, in the same weathered steel.',
    'Convoys no longer park in front of a Fortress or HQ gate: they leave the road short of the gate apron and swing round to the depot at the side. The HQ\'s depot moved to a side wall too.',
    'Troops on the walls (or inside a tower) no longer open the blast door.',
    'Battery guns: scaffolding rises over the pit while a gun is built or rebuilt, you can click a gun for its card, and they cannot fire at anything inside a ring just outside the base, so attackers who reach the walls are safe from them.',
    'The Mange is 20% bigger.',
    'The Mange lays siege properly: the claws mass across the gate and tear at it (sparks and grit on every blow, real lunges, Brutes heaviest) instead of drifting along the walls, while Spitters and Quills hold a line in front of it to pick off defenders. Melee reach on a gate now counts the wall\'s thickness.',
    'The camera zooms in much closer.']},
  {v:'25.7',by:'Keegan',name:'Firebase',date:'2026-11-17',changes:[
    'The Fortress redesigned again as a UNSC firebase (Blender scene DU_Fort3) instead of a castle: thick sloped armour walls with seams and a plinth, Halo-style chest-high cover along the wall tops, faceted gun towers with armoured collars, light slits, sensor masts and real doors where the walk meets them, an armoured gatehouse with firing slits over the sinking blast door, and a stepped command keep of sloped armour with the vehicle bay and the medical wing.',
    'Steel plating texture back on every walled base (the Fortress and the HQ): big panels, seams and rivet lines over the weathered steel.',
    'Gun pits are now deliberate sunken emplacements wide enough for a gun, open toward the courtyard, with lit berms and ammunition crates. New base upgrade at a Fortress, the Artillery Battery: buy each pit separately ($280) to dig a heavy gun into it that outranges any mobile artillery and is rebuilt after it is destroyed. The pits are for these guns only.',
    'The helipad is a square blast hatch tucked against the side wall, its two leaves sliding apart under the frame when a helicopter rises; the silo spot sits opposite.',
    'Troops on the wall tops fight from cover: they crouch while they have nothing to shoot or are reloading, rise to fire a burst, then duck again. Ducked while reloading, they are much harder to hit.',
    'A Fortress\'s supply depot now stands against the wall beside the gate, on the diagonal face, so the gateway stays clear.']},
  {v:'25.6',by:'Keegan',name:'The Citadel',date:'2026-11-17',changes:[
    'The Fortress rebuilt in Blender (scene DU_Fort2) in weathered grey steel, the owning army\'s colour only on bands and rings: slim, tall towers with crenellated crowns and light slits; thin walls with a crenellated parapet; a gatehouse built into the front wall with a blast door that sinks into the floor to open and a projecting battlement over it; a stepped keep with the vehicle bay in its face and the medical wing built onto its side; a clear courtyard with the helipad, two gun pits and the silo spot. No more floating gate, loose pylons or slabs.',
    'Garrison II and III now add heavier plating, buttresses and armoured tower crowns built into the walls, flush enough that nothing clips the supply station.',
    'No more stairs: troops walk to one of the six courtyard tower doors, vanish inside for a second (they cannot be seen or hit) and come out on the wall walk; the same on the way down.',
    'Infantry can stand anywhere along the wall walk, the gate battlement included. With infantry selected, the free spots light up under the cursor: right-click one to send them there, or right-drag along the wall to spread them over that stretch, facing away from where you are looking from (Total War style).',
    'The Fortress holds more troops on its walls than any other base: 28, then 40 and 52 with Garrison II and III. Its own garrison slides along the walk toward the side the enemy comes from; troops you placed stay where you put them.',
    'Two gun pits instead of three; artillery in a pit gets 30% more range.']},
  {v:'25.5',by:'Keegan',name:'Steel Plate',date:'2026-11-17',changes:[
    'Infantry restyled in heavy grey steel plate armour in the style of sci-fi marines (Blender scene DU_Armour): a deep steel helmet with a brow peak, ear and neck guards; an angled chest plate with a raised centre and collar; a belly plate; big curved pauldrons; thigh, knee and shin plates. Under it, a dark undersuit.',
    'Every army\'s soldiers wear the same steel; only the accents take the army\'s colour: a stripe over the crown of the helmet and a band along the lower edge of each pauldron.']},
  {v:'25.4',by:'Keegan',name:'Flesh and Teeth',date:'2026-11-17',changes:[
    'Every Mange creature rebuilt in Blender as one flowing body: no more blocks, balls or loose crystals. Limbs, claws, horns, tendrils and jaws grow out of a single skin, the hide is dark and bloodied, and the star\'s light burns in their eyes, mouths and wounds instead of in geode shards.',
    'Mouths and body horror for each: the Husk\'s head lolls with its jaw unhinged and its chest has split open into a ribbed maw with light burning inside; the Runner\'s face is a lamprey mouth of four toothed petals; the Spitter throws its head back on a swollen bile throat and has a toothed slit down its belly; the Brute has a maw across its whole chest, its skull sunk into its shoulders and small arms clawing out of its flanks; the Mite is a crawling mouth on spider legs; the Quill\'s jaw hangs open over rows of needle teeth.',
    'Heavy breathing: the creatures heave, their shoulders rising and falling, and the jaws of the Husk, Spitter and Quill gape wider on every breath and every attack.',
    'Mange gore: hits spray dark blood with a glint of the star in it (the Brute too). A creature caught in a blast is torn apart: its head or arms fly off its own body with raw stumps, and what is left falls in a pool of blood.',
    'Death animations: soldiers no longer just drop. Each falls one of several ways (on his face, to either side, crumpling to his knees first, or spinning as he goes) and creatures slump the same way. Dismemberment is only for explosions. Falls are a single movement of the whole body, only played near the camera, so a big battle costs no more.',
    'Rocketeers no longer fall with their launcher pointing at the sky.']},
  {v:'25.3',by:'Keegan',name:'Lived In',date:'2026-11-17',changes:[
    'Soldiers at a halt now look alive: they glance around, check their ammunition, signal to the nearest squadmate (who signals back), shift their weight, and after a long halt drop to one knee. Moving, manning a wall or coming under fire ends it.',
    'A soldier standing still turns to face his target before he fires, and rifles still track aircraft up into the sky.',
    'The dead lie where they fell as themselves: each body is the fallen unit\'s own model at its own size, on its back, its face or its side. Mange creatures burst and slump instead of exploding like vehicles. Bodies sink away after a while; in horde mode they stay until a Mite raises them or fire burns them.',
    'New Mange creature, the Quill: a hunched Sunskull husk whose forearm has grown into a ribbed bone launcher. It fires a fast stream of bone spines that cuts down infantry in the open and barely scratches armour. From round 2.',
    'Spitters now come from round 1, so every round has ranged creatures behind the claws.',
    'Click any Mange creature, or a Starfall Pit, for its card: role, what it does, health, attack, armour, range and speed.',
    'Every Mange model was checked in Blender for loose pieces: sores, teeth, claws and rag strips that floated just off the body are now pushed into it.',
    'The Iron Covenant now worships the Mange. Its fanatics preach that the Fallen Star is a god come down to scour the world clean. On Starfall the obelisk ring and altar on the crater rim are theirs, with violet-hooded faithful still kneeling to it; the pyre field below belongs to the Sunskull, who tried to burn it out.']},
  {v:'25.2',by:'Keegan',name:'Never Still',date:'2026-11-17',changes:[
    'The Mange moves even when it stands: chests heave, upper bodies lurch from side to side, heads jerk and twitch at random, and the star\'s glow in their shards, sores and eyes pulses.',
    'The Husk\'s chest tendrils, the Brute\'s back tendrils and the Mite\'s feelers writhe. The Spitter\'s and Mite\'s bile sacs swell and shrink, and the Spitter\'s squeezes as it spits.',
    'Arms sway at rest and swipe with every blow, the head lunges with it, and melee creatures step into the strike. Each kind moves at its own tempo: Runners and Mites twitchy and fast, Brutes slow and heavy.']},
  {v:'25.1',by:'Keegan',name:'What Crawled Out',date:'2026-11-16',changes:[
    'The Mange remodelled in Blender, three to four times the detail and no longer blocky: bodies are sculpted from skeletons, charred black with raw red wounds and bruised growth, star shards erupting through them.',
    'Husk: a dead soldier with his skull split by shards, ribs burst open with tendrils reaching out, and one arm turned into a scythe of bone. Runner: bent double on long raking arms, its spine torn through its back, a ring of teeth for a face. Spitter: starved and tall, a glowing bile sac caged in ribs, three jaws. Brute: several bodies fused, a mouth of rib-teeth down its chest, horns, a club arm driven through with crystal. Mite: a sac on needle legs with feelers.',
    'The creatures are smooth-shaded with a wet sheen, and everything the colour of the star (shards, sores, eyes) glows on its own, so the horde reads at night and in shadow.']},
  {v:'25.0',by:'Keegan',name:'Starfall',date:'2026-11-16',changes:[
    'New mode: Horde (main menu). A star fell on this country, and what crawled out of the crater is the Mange. Hold the Quarantine Line through 10 rounds, alone or as one of three allied armies (two AI Militia armies fill the other lanes), on Easy, Normal or Hard. Win, then keep fighting in endless rounds if you like.',
    'Rounds: the Mange pours out of its Starfall Pits at your bases. Between rounds there is a 50 second break, shown on screen with a countdown. Money and manpower no longer trickle in: they arrive together when a round ends ("Reinforcements have arrived"), and only from bases still standing.',
    'The Mange (first pass): Husks (slow, tough, many), Runners (fast, hunt whatever is exposed), Spitters (lob bile that eats walls and turrets, from round 2), Brutes (a tank of fused bodies, from round 3) and Mites. All modelled in Blender; each still wears the rags of the army it was.',
    'The dead get up: a soldier killed by claws lies where he fell until a Mite reaches him, then rises as a Husk. Shoot the Mites or burn the bodies (shells, rockets, bombs and flame leave nothing to raise).',
    'A base the Mange overruns is razed: its buildings are destroyed and it falls empty, but it can be retaken. Lose your HQ and the battle is lost. Destroying a Pit pushes that lane back to the crater but makes every later round larger.',
    'New battlefield, Starfall: the great crater and the Fallen Star in the north, ringed by Sunskull obelisks and an altar; then the Covenant pyre field, the Legion trench line and its dead tanks, the Ear Gauger convoy wrecked on the road, and the breached Quarantine Wall with a derailed evacuation train. The solo version is the river lane on its own narrow island; the three-army version has the shore, the pass and the river side by side.']},
  {v:'24.3',by:'Keegan',name:'Stays and Trusses',date:'2026-11-07',changes:[
    'High road bridges are now cable-stayed: one deck slab clear over the water, a single H-shaped pylon at mid-span on a caisson (ships steer round it), a fan of stay cables and an earth ramp at each end. Far fewer polygons than the truss-and-pier bridges.',
    'Railway bridges are plain through-trusses with only a few piers: each crossing is split into as few straight spans as the curve allows (up to 34 m each), with one concrete pier per joint.',
    'A sector with only two bases gets a straight line between them instead of a loop: the train runs out to the far station and back, and buffer stops close each end.',
    'Railway embankments have a gravel texture on their sides instead of flat grey, tinted to the ground (sandier in the desert, frosted in the snow).',
    'Airbase stands are serviced by machines, not people (modelled in Blender): each stand has a fuel arm that swings out and plugs into the wing root, and a robotic munitions cart with a scissor lift that ferries bombs from its rack to the wing. They stay on the apron all the time and go to work when a plane parks.']},
  {v:'24.2',by:'Keegan',name:'High Water',date:'2026-11-07',changes:[
    'Twin Valleys, Four Crowns and Hexfall are rebuilt round the water. Each now has a navigable sea through its middle that reaches the open ocean, a port for every army, and one city at the centre (Midvale, Crown, the Citadel), named by the map rather than picked at random.',
    'High bridges: road bridges on tall piers carry troops and tanks across the channels 5 m above the sea, with ships sailing underneath. A ramp climbs to the deck at each end. Railway viaducts over a shipping lane are raised to the same height.',
    'Twin Valleys: the Midvale Strait runs north to south. Midvale and Midvale Keep hold its island, the Frostridge fortress and Saltbay Field sit on islets, six high bridges cross it, and a ridge on each bank leaves three passes.',
    'Four Crowns: four channels open the Crown lake to the sea, one through each coast sector, with a high bridge between its port town and fortress. Four long bridges reach Crown, and a ridge walls every home off from its coasts with a single pass on the coast road.',
    'Hexfall: the inland sea breaks out through six channels, one down every border sector. The Citadel is now the city on the central island, reached by six long bridges, and each home has a mountain pass toward each neighbouring border sector.',
    'The AI builds Dockyards much more often on these maps and can set one down at the water\'s edge, so navies now contest the channels. Map previews show the channels, bridges and ridges.']},
  {v:'24.1',by:'Keegan',name:'Sunskull',date:'2026-11-06',changes:[
    'The Ash Battalion is now the Sunskull Dynasty: desert skull-worshippers of the god-king Ra, led by his foremost general, Vincent, who take captives for the rites beneath the pyramids. Their colours change from grey to gold, black and turquoise.',
    'New Sunskull banner: a black field between gold-and-turquoise bands, the winged sun of Ra with a skull at its heart and the cobra rising over it, and a line of captive chains beneath. The badge on decals and the HUD is the skull in the sun.',
    'The title scroll and the desert menu scene are updated for the Sunskull.']},
  {v:'24.0',by:'Keegan',name:'Wreckwerk',date:'2026-11-06',changes:[
    'The Sturmwerk Corps are now the Wreckwerk Gauges: Bavarian motor-cult wreckers known for ear gauges you could pass a fist through and for crashing their own cars. Their banner gains two big ear-gauge rings on the engine plate.',
    'The title scroll gains the voice of an old Dawg telling the war afterwards, by the fire: seven new lines on the strays who were told to kneel, and stood.']},
  {v:'23.99',by:'Keegan',name:'Over the water',date:'2026-11-06',changes:[
    'Railways may now cross water on railway bridges (modelled in Blender: 8 m deck-plate spans with low steel trusses and hazard-striped kerbs, on concrete piers down to the seabed). Where a base sits boxed in by the coast, its loop now swings out over the water instead of jackknifing at the station.',
    'Railway curves are wider still: surveyed legs keep their full-radius curves (an easing pass used to pull them tighter). On the three sector maps almost every loop now turns no more than about 65 to 90 degrees in any 30 m of track.']},
  {v:'23.98',by:'Keegan',name:'At rest',date:'2026-11-06',changes:[
    'Fix: a resting Flag Bearer\'s flag hung off the end of the pole in mid-air. It now hangs from the pole on his shoulder, hoist along the pole, fly falling straight down.',
    'Faster rendering: shadows are redrawn every other frame (every third in Performance mode), and straight away whenever the camera moves the sun\'s shadow area.']},
  {v:'23.97',by:'Keegan',name:'Sturmwerk',date:'2026-11-06',changes:[
    'The Storm Corps are now the Sturmwerk Corps, with a new banner: Bavarian blue-and-white lozenges, a navy engine plate carrying the winged bolt, and six cylinder bars of a straight-six beneath it.',
    'Flag Bearer: a bigger flag. Standing, he rests the pole on his shoulder and the flag hangs; on the move he holds it up and it streams out behind him, harder the faster he goes; waving, he swoops it in big figure-eights, low at each end and high through the middle. Select him to see the reach of his colours as a ring on the ground. While he waves, rings of light rush out to that edge, and every unit rallied by it shows a tiny flag beside its health bar.',
    'City billboards are screens now: some show the flag of whoever holds the city, the rest play low-resolution street adverts (noodle bars, synth cola, neural links, loans in nine seconds, enlistment) with scanlines and flicker.',
    'Faster rendering: trees, scrub, rocks, hedges, stone walls, yard props and the railway track are split into map tiles so only what the camera (and the sun\'s shadow) can see is drawn. Close in, the scene draws about a third as many triangles as before.']},
  {v:'23.96',by:'Keegan',name:'Hold the colours',date:'2026-11-06',changes:[
    'New unit: the Flag Bearer (Barracks, to order, Shift+X), modelled in Blender: an infantryman carrying his army\'s flag, armed only with a pistol. Friendly units within 14 m of him fire 15% faster and add 15% to their armour (at least 3). Wave the flag (button or Y): he holsters the pistol, stands still and waves the colours overhead, and your troops capturing a base or rovers building near him work 50% faster. Any other order lowers it. AI armies field them too and wave the flag while taking a base or building.',
    'Close Air Support remodelled in Blender after the A-10, in UNSC dress: a rotary cannon under an armoured chin, cheek armour, straight wings with gear and rocket pods, twin engines in armour shrouds over the tail and twin fins. Only the engine intake bands, fin and wingtip caps and nose flash carry the army colour.',
    'Base flags fray under fire: torn at the fly once the base is attacked, then shredded and holed as its garrison and defences are shot down. A new owner raises a fresh flag, and a quiet, repaired base slowly mends it.',
    'Main menu: each line of the Dawgs\' voice stays up about 1.5 s longer, five new lines of a last stand at the pass answer each of the four armies hunting them, and the flags under the title are 25% bigger. Menu soldiers now run with the battle gait instead of hopping.',
    'The Storm Corps are now machine-cult fanatics of the Bavarian motor works: they polish their engines like relics, swear on the straight-six and paint the twin grille on every hull.',
    'Two new tracks in the music rotation: Battle Music 3 and Purity of Heart. The missile siren is now a recorded WW2 air-raid siren, cut short: the full rise and fall when a missile is coming for you, a softer few seconds for any other launch.',
    'Settings: Performance mode for slower computers (sharper-edged shadows at half the detail, normal resolution on high-DPI screens, simple water; applies to the next battle). Base flags now only ripple when in view, every other frame.']},
  {v:'23.95',by:'Keegan',name:'War-dog and crusade',date:'2026-11-06',changes:[
    'A harder Dawgs banner: a black field split by the army-green column edged in bone, gold rules top and bottom, and a front-facing war-dog\'s head in hard angles (pricked ears, scowling brow, red slit eyes, bared fangs) over three rank chevrons. The same head on a green roundel is the Dawgs badge on decals and unit cards. Everywhere the flag appears (menus, Armies list, bases, campaign chart, Zeppelin and tank decals) picks it up.',
    'The Iron Covenant is now a fanatical crusade in the spirit of Halo\'s Covenant: violet instead of maroon, zealots who call their war a holy pilgrimage for the sacred rings and the Dawgs the heresy in its path. Their banner is deep violet with sweeping gilded arcs and an original sigil: a pilgrim\'s blade through a glowing teal ring under three violet lights. New menu lines for them, and Violet joins the army colours.']},
  {v:'23.94',by:'Keegan',name:'Wide curves',date:'2026-11-06',changes:[
    'Railway loops are laid like a real line again: every leg between stations is surveyed with wide curves only (at least about 28 m radius), so the track swings out round a base to come into a platform the right way instead of jackknifing back at it. A tighter curve is used only where the coast or a wall leaves no room.',
    'Each station takes the wall face that lets the line turn least at both ends of its platform, never one whose platform would run straight into the sea or a wall; town stations may now use the faces either side of the gate approach. Two-base sectors try a station on each far end, then on one side, then facing each other, and keep whichever has the gentlest sharpest bend.',
    'The whole loop is then eased like a bent rail, the straight run past each platform is kept, and small spikes where a line doubled back are gone.']},
  {v:'23.93',by:'Keegan',name:'Loops and dives',date:'2026-11-06',changes:[
    'Aircraft fly in three dimensions. Bombers climb well above cruise height, and higher still over a city, so they pass over the skyline to bomb. Close air support rolls into a shallow diving strafe from its perch, fires low, then zooms back up before coming round again. Interceptors come at air targets from above or below (alternating) and dive or zoom-climb through the target\'s height at the merge, then extend back to a perch. Flak, SAMs and the bullets all aim at the drawn position, and the nose pitches with every climb and dive.',
    'Every sector\'s railway is a complete loop again. The bases are joined in the shortest round trip; each station sits on a wall face that runs the way the loop is going; two-base sectors get a racetrack round the pair. The 23.76 to 23.91 rules still hold (straight runs, true curves, no doubling back at a platform), and a loop that would cross itself is routed again.',
    'Track follows the land on a smoothed grade instead of stepping up and down every bump: long even gradients, the sleepers and rails pitched with the slope, and a ballast embankment where the line rides over a dip.',
    'Railway stations and supply depots remodelled in Blender in the UNSC style of the building foundations: a chamfered deck with a hazard edge and lit tabs, raked pylons under an armoured canopy, a blast door into the wall, an angular control booth and floodlight masts; the depot is a bevelled pad with an armoured lean-to, fuel cells and cargo pods. Their accents take the holding army\'s colour.',
    'Aircraft have unit cards like the rest of the roster: select a plane to see its card (health, army, role) beside the air orders.',
    'The Fortress medical upgrade now uses the Town\'s field hospital model.']},
  {v:'23.92',by:'Keegan',name:'Four against one',date:'2026-11-06',changes:[
    'Five armies now: the Dawgs (Free Militia) against the Crimson Legion, the Ash Battalion, the Iron Covenant and the Storm Corps, all four hunting the Dawgs. Maps with more armies field their 2nd, 3rd and 4th divisions, with the same doctrine and flag in a lighter or darker shade. AI armies go by their faction\'s name, and the setup screen lets you pick each one\'s faction.',
    'Every army has a flag: on the main menu, the setup screen, the Armies list and scoreboard, unit cards, the victory screen, the campaign chart (continents and carriers) and flying over every base it holds. The Zeppelin carries its army\'s flag painted big on both flanks, and heavy tanks wear a WW2-style army roundel on each turret cheek.',
    'The main menu speaks with the Dawgs\' own voice: a defiant line across the top that changes every few seconds, answering each of the four armies coming for them.',
    'The menu backdrop is rebuilt and far louder: five scenes (the field against the Crimson Legion, the carrier battle, the desert against the Ash Battalion in a sandstorm, a burning city at night against the Iron Covenant with a lit skyline, searchlights and a drone, and the ice against the Storm Corps). The Dawgs\' Zeppelin crawls over the line charging and firing its MAC and raking the enemy with its flak cannons, light and medium AA fill the sky with flak, CAS dives in to strafe and pulls away, bombers cross high, interceptors dive on the Zeppelin, the new heavy tank, SPG, howitzer, AA vehicles and snipers fight, each army\'s flag flies over its line, and soldiers bleed and are thrown apart by blasts (unless Blood is off).',
    'No map has more than two cities now; the rest are towns.',
    'A city has a single quad drone over it; the civilian helicopter is gone.',
    'The Howitzer is drawn about 30% larger and gets an armoured driver\'s cab on the front left (windscreen, side window, roof hatch with a periscope, headlight), modelled in Blender. It is painted neutral now, with your army\'s colour only on its accent stripes.',
    'Light AA vehicles can be raised at every base that fields medium AA, and AI armies build them too.',
  ]},
  {v:'23.91',by:'Andrew',name:'Easy curves',date:'2026-11-05',changes:[
    'Fix: railways no longer make sharp 180-degree turns by a station. Each platform can face either way along its wall; the line is now routed all four ways and keeps the one that turns least, and a station whose two neighbours lie on the same side now faces between them, so the line runs in and out in a C instead of reaching round the far side of the base and doubling back. Sector lines\' lead-in and run-out now carry on beyond the end stations instead of folding back over the platform (which is also why the track crossed over itself in places).',
    'Fix: railways bend like railways: straight runs between real bends, every corner a true circular arc as wide as the room allows (up to 30 m radius), and any spot still turning tighter than 14 m eased out like a bent steel rail. Lines no longer thread between the sheds and flats outside a town in S-bends: the flats and sheds a ground-level line runs through come down, and by a megacity the viaduct simply runs above them (its piers keep clear).',
    'Fix: viaduct parapets no longer fold inward over the track on bends. The deck and both parapet walls are now one continuous strip swept along the line (not a box every 1.5 m), with piers under it every 7.5 m.',
  ]},
  {v:'23.90',by:'Keegan',name:'Blood and steel',date:'2026-11-06',changes:[
    'Infantry bleed: hits throw a small spray of blood away from the shooter and can leave spatters on the ground; a fallen soldier leaves a pool. Spatters dry and fade over about 40 s.',
    'Soldiers killed by an explosion (shells, artillery, rockets, bombs, the MAC) suffer a light dismemberment, modelled in Blender: the blast throws the body, the helmet and an arm or a leg (sometimes both), which tumble with a trail of blood, land, and sink away after about 25 s.',
    'Settings has a Blood and dismemberment switch (on by default) to turn all of it off.',
  ]},
  {v:'23.89',by:'Keegan',name:'Seated turrets',date:'2026-11-06',changes:[
    'Fix: the Twin Autocannons on HQ and Fortress walls hovered above their mounts (about 0.3 m on the HQ, 0.2 m on the Fortress). They now sit on their pedestals.',
    'Fix: the parapet shield panels on the Fortress\'s diagonal walls stood right in front of the Twin Autocannons. They are gone from those faces, so the guns have a clear field of fire; the side faces keep theirs.',
  ]},
  {v:'23.88',by:'Keegan',name:'Dug in',date:'2026-11-06',changes:[
    'Fortifications (Pillboxes, Flamethrower and AA Emplacements, base turrets) take 40% less damage from artillery (Howitzer shells and the SPG\'s lobbed rounds) than ordinary buildings do. Artillery still breaks them, just not as easily.',
  ]},
  {v:'23.87',by:'Keegan',name:'Longer reach',date:'2026-11-06',changes:[
    'Pillboxes reach 26 m (was 21) and Flamethrower Emplacements 16 m (was 12), so they cover more of the approach. Rocketeers and artillery still crack both.',
  ]},
  {v:'23.86',by:'Keegan',name:'Rebalance',date:'2026-11-06',changes:[
    'Full rebalance for the new units, tuned with real fights in the game engine: counters win clearly (about 3 to 1) but are not absolute, every tier is worth what it costs, and fights run at a steadier Halo Wars pace.',
    'Infantry are tougher (Riflemen 60 hp, Machine Gunners 70, Rocketeers 55, Snipers 50). Rifles and MGs now chip light vehicles (bullets pierce 2), but still barely scratch medium or heavy armour. Snipers one-shot any infantry again (70 damage) and cost $45.',
    'Rocketeers hit tanks hard but are less deadly to infantry (soft .25, splash 1.5, range 19), so riflemen beat them. Rocketeers cost $45.',
    'Tanks: Light 330 hp and armour 3, its twin guns pierce 7. Medium 560 hp, armour 7, 66 damage, shells softer on infantry (.6). Heavy 1100 hp, 140 damage, $380 (even value with the Medium; it pays in manpower and build time).',
    'Artillery for siege and zone denial: the Howitzer reaches 52 m with a bigger blast (6.5) and 160 hp; the SPG hits harder (55) and more accurately (.85) and has 280 hp.',
    'Aircraft: the Heavy Helicopter has 340 hp and 22 damage; the Light Helicopter has 260 hp and a heavy machine gun that can hurt light vehicles. Interceptors are weaker against helicopters.',
    'Anti-air ladder: Light AA is a cheap helicopter killer, Medium AA (flak) is the all-rounder with splash, Heavy AA (SAM) is best against planes and the Zeppelin but no longer wipes helicopters in one volley. AA now trades with aircraft instead of deleting them.',
    'Defences: Pillboxes 450 hp and a little less firepower (rockets now crack them, struct x1.2); the Flamethrower Emplacement has 12 m reach and less burn; AA Emplacements trade with helicopters instead of deleting them (30 damage). Base turrets are much sturdier (600, 950 and 1500 hp by tier), Anti-Vehicle turrets hit far harder (85, 120 and 230) so they can hold off tanks, Anti-Infantry turrets ease off (3, 6 and 45), and the top Anti-Air turret hits 260. Artillery still outranges every defence: that is its job.',
    'Zeppelin: 12,000 hp and less hurt by AA guns. It now takes roughly one and a half to two times its cost in SAMs to bring down.',
  ]},
  {v:'23.85',by:'Keegan',name:'Clear runway',date:'2026-11-06',changes:[
    'The forklift, crates, drums and pallets at Airbases are kept off the runway, taxiway and apron: they now sit around the edge of the base, clear of the airfield.',
  ]},
  {v:'23.84',by:'Keegan',name:'Flak and rail',date:'2026-11-06',changes:[
    'The Zeppelin\'s ball turrets are now quad flak cannons, modelled in Blender: a yawing drum, an elevating cradle and four barrels that fire one after another, each riding back on its own track. They sound like flak now.',
    'The spine AA is now three small, fast-firing guns (Nimbus style) instead of two quad nodes: less damage per shot, more shots.',
    'The MAC cannon is remodelled in Blender as a railgun on a yoke under the chin, with recoiling rails. It charges for 3 s instead of 1.8, lights run down both rails as it charges, and the charge and shot are deeper and heavier.',
    'New Light Anti-Air Vehicle (Motor Pool, Shift+R): an armoured technical with the same quad flak cannon on its bed. The old light AA vehicle is now the Medium Anti-Air Vehicle (Shift+T).',
    'The SPG is smaller and remodelled in Blender on a Jaguar-style 6x6 with a low faceted hull and no hump at the front. Spades and jacks still deploy.',
    'The flying cars over the cities are now small quad-fan drones, modelled in Blender.',
    'All the new models are painted neutral, with your army\'s colour only on small accents.',
  ]},
  {v:'23.83',by:'Keegan',name:'Gun crews',date:'2026-11-06',changes:[
    'Click a ball turret or an AA node on a Zeppelin to see that gun\'s own stats (damage, rate of fire, range, how far it can aim). Click the hull to see the MAC cannon.',
    'The Zeppelin\'s side guns now only shoot what your army can see, follow the Return fire stance, and shoot at the target you ordered first if they can reach it.',
    'Each Zeppelin gun only takes targets it can point at: the ball turrets aim from -69° to +11°, the AA nodes from -17° to +80°, and the chin MAC from -46° to +9°, so it holds fire on anything right under the ship and leaves that to the ball turrets.',
  ]},
  {v:'23.82',by:'Keegan',name:'Long arm',date:'2026-11-06',changes:[
    'The SPG is remodelled in Blender in UNSC style: a six-wheeled armoured carrier with a faceted hull and visored cab, a traversing turret and a long howitzer on an elevating cradle with a big slotted muzzle brake. Neutral paint; your army\'s colour is only on small accents.',
    'Deploying, it folds its two rear spades down to the ground and pushes two front jacks down onto it, then raises the gun to a howitzer\'s high angle (steeper for longer shots) and turns the turret onto the target. Packing up reverses it all.',
    'It now fires like artillery: shells are lobbed in a high arc and come down on the target (no line of sight needed, so ridges and buildings no longer block them), with a longer flight. Each shot slams the barrel back in its cradle and blasts fire and gas out of both sides of the muzzle brake, with a ring of smoke, dust kicked up round the vehicle and a heavy report.',
  ]},
  {v:'23.81',by:'Keegan',name:'Grizzly',date:'2026-11-06',changes:[
    'The Heavy Tank is remodelled in Blender in the Halo Wars style: split treads (four separate track pods), a low wide hull with a steep sloped glacis and angled armour over the pods, a shorter stance, a low angular turret and twin long cannons. Neutral armour paint; your army\'s colour is only on stripes on the fenders and turret cheeks.',
    'Each cannon slams back when it fires and runs out again, with muzzle smoke rolling out ahead; the treads and road wheels turn as it drives; a single exhaust stack at the back left belches fumes (more as it works, and a black puff with each shot).',
    'It leaves light tread marks behind it that fade away over three seconds. They come from one shared pool for the whole map and fade on the graphics card, so they cost next to nothing, and they are only laid near the camera.',
  ]},
  {v:'23.80',by:'Keegan',name:'Battleship of the sky',date:'2026-11-06',changes:[
    'The Zeppelin moves like a battleship of the sky: it takes its time to get going, to stop and to turn, banking into its turns and dipping its nose as it picks up speed, but it still answers every order.',
    'New main gun: a chin-mounted MAC cannon under the prow, modelled in Blender. It charges up (its coils glow brighter and brighter, sparks and light draw in to the muzzle, a rising whine) and then fires one heavy slug with a blinding flash, a ring of blast and a thunderous report; the barrel slams back, the round leaves a white-hot streak with a blue wake, and its strike throws out a shock ring of dust and fire. 64 m range (double the old guns). The ship turns to bring it to bear.',
    'The broadside guns are now four ball turrets slung under the hull like a bomber\'s, smaller and firing rapid light autocannon pulses with their own pulsing sound. Two compact quad AA nodes on the spine take on aircraft. Each gun picks its own target out to 48 m (half as far again as before).',
    'Every ball turret hangs from an open steel truss frame tied into the hull, and the MAC hangs from four braced steel legs. All of it was swept through full turns at every elevation in Blender without touching the hull.',
    'The engines spool with speed: the fans turn faster, the blue jets grow longer and brighter and throw more heat haze as it speeds up, and fall back to a low idle glow at a standstill.',
  ]},
  {v:'23.79',by:'Keegan',name:'Steel and olive',date:'2026-11-06',changes:[
    'Cities recoloured to the UNSC look: a new facade with deep tinted glass, gunmetal mullions and floor slabs, olive-drab spandrel panels with seams, louvres and the odd hazard tag, and a little grime. They are no longer brightened past their colours, and the faint glow that lifted every wall is much lower, so they read solid and grounded instead of washed out.',
    'Fewer windows are lit, in muted warm and cool white. Trim, roofs, steelwork and concrete on every city building (and the rubble) move to steel greys and olive.',
    'Red aviation beacons: only the six highest in each city blink, with a short, slower flash that goes dark in between; the beacon housings on every other roof stay an unlit dark red.',
  ]},
  {v:'23.78',by:'Keegan',name:'Flagship',date:'2026-11-06',changes:[
    'The Zeppelin is remodelled in Blender as a sleek UNSC-style armoured airship: a long faceted gunmetal hull with section seams, a pale panel stripe, armour belts down the flanks, a dorsal spine with vents, an armoured prow, a low ventral bridge with lit windows, four ducted-fan engine pods on swept pylons, a cruciform tail with thrusters, four broadside turrets on sponsons and one on the spine. Your army\'s colour is only an accent: a collar behind the prow, the fin tips, stripes on the engine pods and the turret caps.',
    'Everything moves: the fans spin, the radar turns, two searchlights sweep the ground below, the engines burn blue with heat haze behind them, the running lights pulse and strobes flash on the tail, spine and belly. Each shot comes from the turret that can bear on the target: it slews round onto it, elevates, fires its barrels in turn and recoils. The broadside guns keep to their side (they never swing their barrels into the hull or the engine pods) and the dorsal gun turns all the way round.',
    'Hurt below 60% it trails smoke from an engine; below 30% fire and sparks break out. Shot down, its lights die, the fans run down and explosions break out along the hull as it sags and falls, then it hits the ground in a line of blasts and burns for a long while with cook-offs.',
    'Every piece was checked in Blender: all parts are attached to the hull (nothing floating) and the turrets were swept through their arcs at every elevation without touching the hull, sponsons, pylons or pods.',
  ]},
  {v:'23.77',by:'Keegan',name:'Tiltrotor',date:'2026-11-05',changes:[
    'New: the VTOL Transport, ordered at a Helipad ($240, 2 manpower). An Osprey-style tiltrotor modelled in Blender in ODST styling: a faceted armoured nose with a dark visor, sponsons, a high wing with tilting engine nacelles and three-bladed proprotors, an H-tail, green formation lights, red and green nav lights, and a chin machine gun that turns onto its targets.',
    'It carries a squad of 8. Select infantry and right-click the VTOL, or select the VTOL and right-click your troops: it flies over, sets down on its gear with its tail to them, drops the rear ramp (the red troop-bay light comes on) and they file aboard. Unload (on its card) sets it down and the squad walks off the ramp and spreads out behind it. Any order to it while it is down lifts it off first.',
    'Nacelles stand up to hover and land and tilt forward as it picks up speed; the rotors spin and blur, the exhausts glow brighter in a hover, the downwash kicks up dust (or spray over water), strobes blink on the tail and spine, and a landing light shines down as it sets down.',
    'When it is shot down it bursts into flame, one rotor tears off and is flung away, and it rolls over and spirals in trailing fire and black smoke from the burning nacelle, then hits the ground in a big fireball with flying debris, a fire that burns on and a few cook-offs. Everyone aboard is lost if it goes down in the air; on the ground they scramble out.',
    'Five new city buildings modelled in Blender to break up the skyline: a stepped spire with a needle, twin slabs joined by glazed sky lobbies, a round tower with a lit crown ring and a rooftop helipad, a terraced wedge with a roof billboard, and a vaulted market hall with awnings and signs.',
  ]},
  {v:'23.76',by:'Keegan',name:'Squared away',date:'2026-11-05',changes:[
    'Riflemen, Machine Gunners and Rocketeers are remodelled in Blender in the style of the kneeling gunner, and the gunner keeps that look on the move too: boots, knee pads and cargo pockets, a plate carrier with mag pouches, a radio and a grenade, a pack with a bedroll and a radio whip, a balaclava, goggles and a helmet with a cover band and NVG mount.',
    'Every soldier now turns and points his weapon at what he is shooting: his body twists toward the target and the weapon pitches onto it, right up into the sky at aircraft. With nothing to shoot he holds it at the low ready. Shots and tracers leave from the muzzle wherever the weapon is pointing.',
    'Reloads: a Rifleman changes magazines every 10 shots, a Machine Gunner his belt box every 10 bursts, a Rocketeer loads a new rocket after every shot. The weapon dips and cants in, the old magazine drops out and a new one is seated, with the clack of it going in.',
    'Rifles fire semi-automatic: single aimed shots a bit over twice a second, so a Rifleman does about the same damage to infantry as before (counting reloads) but less to vehicles. They still fire on the move, which sets them apart from the gunners, who kneel and fire in bursts (a little harder per round now, to make up for belt changes).',
    'Each rifle shot has its own look and sound: a crisp muzzle flash that briefly lights the ground, the rifle kicking into the shoulder, a brass case flicking out to the right, a wisp of smoke, and a sharp crack with a tail rolling away.',
  ]},
  {v:'23.75',by:'Andrew',name:'Overwatch',date:'2026-11-05',changes:[
    'New unit: the Sniper, trained to order at a Barracks (Shift+Z, $55). He lies down flat to shoot (about a second to get down, and to get up again before he can move), reaches 34 m (twice a rifleman\'s 15) and drops most troops with one round every 3.4 s. Almost harmless to vehicles, armour, boats and defences. AI armies field a few too.',
    'The Sniper is modelled in Blender in two poses: walking with the scoped rifle at the low ready (boonie hat with the army-colour band, ghillie cape and strips, burlap-wrapped stock and handguard, folded bipod), and flat on his belly behind the rifle on its bipod, cheek on the stock, ghillie strips over his back and legs. He drops forward onto his front as he goes down.',
    'His shot has its own flash, muzzle blast and a puff of dust kicked off the ground in front of the rifle, and its own sound: a sharp crack, a deep report, a long echo and the bolt worked a moment later.',
    'Legendary units are now named for their kind of unit first: snipers after famous snipers (Chris Kyle, Carlos Hathcock, Simo Häyhä...), interceptors after fighter aces, strike aircraft after bomber and attack pilots, helicopters after helicopter pilots, tanks after tankers, artillery after gunners, the Zeppelin after airship captains, machine gunners after famous gunners, then the old lists. Each army\'s first Legendary interceptor is always Mike Fly.',
    'The Heavy Airship is now the Zeppelin, drawn 3.5 times bigger (about 40 m long) with hit volumes to match. It cruises higher (27 m) so the bigger gondola clears the planes\' lane, and its health bar, shadow, propellers, minimap mark and the fires as it goes down all scale up with it.',
    'The menu backdrop\'s carrier scene now launches the battle\'s own interceptor model (the camouflaged blended-wing jet with army-colour accents) instead of the old placeholder.',
  ]},
  {v:'23.74',by:'Keegan',name:'Down on one knee',date:'2026-11-04',changes:[
    'Machine Gunners stop and take a knee to fire (about half a second to get down, the same to get up again), then fire in bursts of six with a short pause between them. Same damage per second as before, but they can no longer fire on the move.',
    'The kneeling gunner is modelled in Blender: rear knee and shin on the ground, front foot planted, leaning into the shouldered gun with the ammo box hung under it and the belt feeding up.',
    'Each burst has its own sound (a sharp crack, a low thump and the clack of the action on every round, with an echo after) and its own effects: a bigger muzzle flash that lights up the ground on the first round, the gun kicking back into the shoulder, brass flicking out to the right and a haze of gun smoke.',
  ]},
  {v:'23.73',by:'Keegan',name:'Simple lines',date:'2026-11-04',changes:[
    'Sector railways are simple lines now, not loops: one track that links the sector\'s bases in the order that makes the shortest line, with no way back round. About a fifth less track on every sector map, and no second line of rails running alongside the first.',
    'One station per base, its platform turned along the line. The supply train runs to the end of the line and back, stopping and paying at every station both ways.',
    'Stations are built in the style of their settlement: a city keeps its elevated cargo terminal; a colony town gets a little station house with a tiled roof, a clock, benches and planters; a Fortress or HQ gets a military railhead (dark concrete, hazard edge, a blast door into the wall, sandbagged ends, a guard booth and floodlights); an Airbase gets a long steel goods shed, a windsock and fuel drums.',
  ]},
  {v:'23.72',by:'Keegan',name:'Sky bridges and demolitions',date:'2026-11-04',changes:[
    'City walls are manned through the skyscrapers: troops walk in at a ground-floor door of one of the inner towers, ride its lift core up, come out at wall height, cross the sky bridge onto the wall-top road and walk along it to their post. The glowing post markers show where each one is going. Ordered off the wall, they go back the same way.',
    'The wall-top road of a city is one continuous walk round the whole ring, and the wall itself now has eight more posts on four of its faces as well as the corner towers (16 in all, two waiting on drill).',
    'The stair towers are the way up only when every bridged skyscraper is gone.',
    'Each city now has one civilian helicopter instead of two, smaller (about 40% down) and circling inside the city walls so it no longer wanders over the towns nearby. The air-cars keep flying, all of them now close round the city.',
    'City buildings can be destroyed. Every shell, rocket, bomb and missile that lands by one wears it down (bombs and missiles three times as hard), so a long street fight levels blocks. When one goes it comes down like a demolition: a ripple of charges, then the whole block drops into itself with a slight lean, a skirt of dust pouring out at street level, debris raining off the falling top and a dust cloud rolling down the streets, with its own sound (charges, a steel groan, the rumble and the crash).',
    'What is left is a collapsed stump modelled in Blender, in four different shapes (a stump round the lift core with a leaning facade section, a pancaked pile of floor slabs, the bare lift shaft standing out of a twisted frame, a low spill with facade sections fallen flat), smouldering with fire and smoke for a minute or two. Its core blocks movement; troops can cross the edges. The debris thrown off is Blender pieces too: slab chunks with rebar, I-beam stubs, facade panels and column stubs.',
    'Anything on the ground next to a falling building is hit by the debris. Its sky bridges come down with it; troops inside on their way up are thrown out at the door, and troops on the wall who came up through it take another way down.',
  ]},
  {v:'23.71',by:'Keegan',name:'Eye in the sky',date:'2026-11-04',changes:[
    'The searchlight sweeping over each city now hangs from a civilian helicopter modelled in Blender (white and red livery, glass nose, skids, nav lights and beacons) instead of the four-fan dropship; its main and tail rotors spin. Each city has two of them circling at different heights. They are scenery only.',
    'Fixed the city flyers (air-cars, lifters and the helicopters) drawing only their lights and rotors with no hull: a stray comment had swallowed the line that builds their bodies.',
  ]},
  {v:'23.70',by:'Keegan',name:'Towns and cities',date:'2026-11-04',changes:[
    'Two towns in three are towns again: the walled colony town (houses built into a 12-sided light wall, a colony centre with a market canopy, comms spire and watchtower, three guard towers to man, lean-tos and yards outside), standing on the Halo Wars base infrastructure like every other base. The other third, the most central and contested towns and never one next to a start, stay megacities.',
    'Cities are worth three towns: a city earns 3x a town\'s income and manpower and the AI values it 3x as a target. Plain towns earn a little less than before, so a map pays about the same in total. City labels read CITY.',
    'Fortresses are 30% bigger round again (capture ring 16.2 m to 21 m); the walls stay as thin and as tall as before. Wall posts, stairs, gun pits, the vehicle bay, blast door, turret mounts and the gate all move out with them.',
  ]},
  {v:'23.69',by:'Keegan',name:'Higher ramparts',date:'2026-11-04',changes:[
    'Fortress walls, towers and keep stand another 20% taller, no thicker. Troops on the walls, the stairs, turrets, flag and wall doors rise with them.',
  ]},
  {v:'23.68',by:'Keegan',name:'Taller, leaner walls',date:'2026-11-04',changes:[
    'Fortress walls are 15% thinner and 20% taller: the outer faces pull in toward the courtyard (the courtyard keeps its size), and the walls, towers and keep stand a fifth higher. Troops on the walls, their posts and stairs, the turrets, the flag and the wall doors all follow.',
  ]},
  {v:'23.67',by:'Keegan',name:'Bigger fortresses',date:'2026-11-04',changes:[
    'Fortresses are 20% bigger across: the octagon walls, towers, keep, gate, courtyard and capture ring (13.5 m to 16.2 m) all grow, while wall heights stay the same. Wall posts, stairs, gun pits, the vehicle bay, the landing-pad blast door, turret mounts and the gate all move out with the walls.',
  ]},
  {v:'23.66',by:'Keegan',name:'Daylight city',date:'2026-11-04',changes:[
    'City buildings are no longer night-black: they take a Halo ODST style palette of weathered light concrete, steel greys and olive drab panels with teal-grey glass. Facades use a new Blender-rendered texture (concrete, olive spandrel bands with an orange accent stripe, steel mullions and window frames) on the same window grid as before.',
    'All the lighting stays: lit windows, cyan light strips, signs, beacons, searchlights, haze and flyers glow as before, now over a lighter building. Shaded faces get a faint bounce light so towers never read as solid black.',
  ]},
  {v:'23.65',by:'Andrew',name:'Rush Clock',date:'2026-11-04',changes:[
    'Rush now has a sector clock so a stalled attack can\'t drag on: the attackers have 7:00 (8:00 for the last, at the HQ) to take each sector, +90 s for each objective they take, and the clock resets when a sector falls. If it runs out, the defenders win.',
    'Overtime: at 0:00 the clock holds while the attackers stand inside an objective they have started taking (up to 90 s), so an assault that is about to land isn\'t cut off. Clear them off it and the defenders win.',
    'The Rush panel shows the clock next to the objectives (it turns red in the last minute and amber in overtime), with warnings at 1:00 and 0:30. The Rush screen\'s rules and the end screen show it too.',
    'Rush is fought over Fortresses and HQs only: Spearhead\'s towns and its airfield are now fortresses (Ridgeway Keep, Quarry Redoubt, Fort Halden, Millbrook Redoubt), so every objective is a walled fort with a gate to break.',
    'Fix: sector railways no longer wander or double back on themselves. The way back from the far station keeps its distance from the way out instead of running down the same corridor beside it (where the two tracks wove across each other and their parapets crossed), and each stretch runs straight between real bends instead of weaving round every bump in the ground.',
    'The home screen\'s battle backdrop now rotates through three scenes, fading from one to the next every 26 seconds: the muddy field, a carrier battle (the camera glides along a carrier\'s flank past a hangar bay as its planes roll out three abreast, climb away and bank round toward an enemy raid through the flak, with gunboats patrolling below and the point-defence guns firing into the sky) and the same war in the ice biome (blue against orange in falling snow, among snow-laden pines).',
    'Home screen: the colour chips under the title are gone, and What\'s changed now sits in the top right corner.',
    'The AI attacker no longer stalls: its attack waves break up when they dwindle to a few stragglers or drag on for 4 minutes, so the troops waiting at the front go in with the next wave, and when the clock runs low it throws in everything it has.',
  ]},
  {v:'23.64',name:'Test Fleet',date:'2026-11-04',changes:[
    'Devtest now includes the carrier battle\'s units. The destroyer, AA gunboat, landing craft (with its marines) and monitor wait at the Test Port Fortress, spread along the shore. A marine stands with the troops by your HQ, and the Precision Bomber and dropship are parked at the Test Airbase.',
    'The Precision Bomber works from an airbase as well: on Auto it picks targets like the Strategic Bomber does, and when you order a strike its guided bombs steer onto the target you picked.',
    'Bigger bomb blasts from every bomber, strategic and precision: each bomb throws a fireball, a rising column of smoke, a shock ring on the ground and a big flash of light.',
    'Fix: the first frame after a long load could hold the battle still for a few seconds (most noticeable in Devtest).',
  ]},
  {v:'23.63',name:'Air Wing',date:'2026-11-04',changes:[
    'Carrier battles: landing craft carry their marines where you can see them: six marines stand in the well of every landing craft until it runs into a hangar bay.',
    'Carrier battles: each carrier starts with a destroyer patrolling in front of it.',
    'Carrier aircraft stay out longer: 50% more fuel, and they only head home below 20% health (40% before). Attack jets (CAS) no longer wait on deck for a strike wave; they launch as soon as they are rearmed. Bombers and dropships wait for a wave for at most 15 s, then go anyway. Attack jets hunt enemy boats out to 330 m from their carrier (220 before), and fighters chase aircraft out to 400 m (320 before).',
    'Several planes now come out of one hangar bay at once: three side by side, then the next bay.',
    'More boats: carriers build gunboats 50% faster, up to 14 per section (10 before).',
    'New in carrier battles: monitors. Each section builds up to 2 (1 in a team battle) and you can buy more ($300, at most 4). Their heavy shells reach up onto the enemy carrier\'s deck, but they hit its parts only about a third as often as their usual aim.',
    'New in carrier battles: the Precision Bomber, modelled in Blender. A swept flying wing with a raised spine, twin dorsal engines and drooped wingtips, in UNSC-style plating. It carries two guided bombs that steer onto their target instead of scattering, and it takes one of the regular bomber\'s slots in the carrier\'s build cycle.',
    'New in carrier battles: the AA Gunboat, a gunboat with a CIWS mount (a radar dome over a six-barrel rotary cannon) that only fires at aircraft. Every third gunboat a carrier builds is one, and you can buy more ($200, at most 4). They guard the carrier instead of joining attack waves.',
    'Close air support cannon fire is easier to see: longer, brighter tracers with a glowing head on every round.',
  ]},
  {v:'23.62',by:'Andrew',name:'Rush',date:'2026-11-03',changes:[
    'New game mode on the home screen: Rush. Battlefield-style: one army attacks a line of sectors, the other holds them. Pick Attack or Defend against an AI army, its difficulty and fog of war.',
    'Each sector has two objectives (A1, A2 ... ). The attackers must take both (outnumber the defenders 3 to 1 inside the walls) to break the sector; only the front sector can be taken, and taken objectives stay taken. Breaking a sector gives the attackers +75 reinforcements and opens the next.',
    'The attackers start with 150 reinforcements. Every unit they lose costs some: troops 1, vehicles and boats 2, tanks and aircraft 3. If they run out, the defenders win; if they take the last sector (the defenders\' HQ), they win.',
    'The attackers land with an extra spearhead force and earn a war chest on top of their bases; the defenders can only raise and buy troops at the front sector and at their HQ, earn a little more for every sector they fall back from, and their troops retreat to the next line when a sector falls. The front sector\'s gates have been shelled before the attack, and in Rush a defender\'s gate is not rebuilt.',
    'New map for Rush: Spearhead, a long wooded ridge between misty seas, cut into four sectors by rocky spurs with passes through them: the attackers\' FOB on the western tip, a fortress and a town in each of the first two sectors, an airfield and a town in the third, then a fortress and the defenders\' HQ.',
    'In battle a Rush panel shows your side, the front sector, its objectives (taken, being captured, still held) and the reinforcements left. Objectives are tagged on their labels (ATTACK, DEFEND, LOCKED, TAKEN); sector borders are painted on the ground (the front\'s glow amber) and on the minimap and full map, with fallen sectors tinted.',
  ]},
  {v:'23.61',by:'Andrew',name:'Neon skyline',date:'2026-11-03',changes:[
    'Cities reskinned after the new concept art, modelled in Blender: dark glass-and-steel skyscrapers (a slab spire with an exoskeleton column and a landing deck, a ribbon-banded cylinder, a stepped tower on corner buttresses, twin blades joined by sky decks) rise inside the walls, with sci-fi mid-rises and low blocks outside instead of tiled houses.',
    'Windows are self-lit (warm, cool and white, some with blinds half drawn), so a city glows at any time of day, with cyan light strips, lit signs, glowing entrances and red aviation beacons that blink on every mast. The megawall\'s lamps and lit windows glow too.',
    'Up close each city comes alive: windows glint, searchlights sweep the sky from the tallest roofs, haze drifts between the towers, steam rises off the roofs, and aircars and a four-fan dropship (with its searchlight) fly between the towers. They are scenery only.',
    'The city stands on the base infrastructure: asphalt and kerbed pads under every block, joined by streets back to the walls, with white lines and light nodes like the bases.',
    'Cities are 30% bigger again: the walls enclose more ground (wall perimeter +30%), with more and taller towers inside, and the outer sprawl spreads further out.',
    'The elevated highways that ran out of the walls to nowhere are gone.',
  ]},
  {v:'23.60',name:'Tin Cans',date:'2026-11-03',changes:[
    'New in carrier battles: Destroyers. Buy one on your carrier\'s command card ($450, at most 2 afloat). A heavy warship (1600 hp) with a turret forward, two guns that also fire at aircraft, a launch-cell deck, twin funnels and a helipad aft, modelled in Blender in the same style as the carrier set. Your destroyers patrol the outer lane in front of your carrier until you give them orders, and repair alongside it.',
    'New in carrier battles: call in the Heavy Airship from the carrier\'s command card ($900, one at a time). It appears over your carrier and flies high, clear of the bridge towers. In a carrier battle it has 60% of its usual health, and its broadsides do triple damage to carrier parts. Flak, interceptors and destroyers are its counters. It repairs while over your carrier.',
    'The AI buys destroyers and keeps them by its carrier as escorts. It saves up for an airship and sends it at your ship\'s most valuable parts, pulling it home when it is badly hurt. A destroyer doesn\'t count toward the gunboat limit.',
  ]},
  {v:'23.59',by:'Andrew',name:'Base infrastructure',date:'2026-11-03',changes:[
    'Every base now stands on Halo Wars-style base infrastructure: dark asphalt slabs with bevelled concrete kerbs, laid round the walls and through the courtyard, with a forecourt at the gate and a pad round every building. Every square or 45-degree corner follows a 1 m grid lined up with the base.',
    'Each building you put down gets its own road back to the base, appearing as soon as it is placed. Kerbs carry white lines and light nodes; roads get yellow chevrons into the base, zebra hatching and the building\'s number stencilled on; the gate gets yellow ladders and the base\'s number. Red fuel drums are stacked by the buildings, a loader arm swings over every building site, and the forecourt has a working loader arm, a generator with a turning fan and a fuel bowser.',
    'Buildings you build are 15% bigger and stand on a rectangular 6.6 x 5 m foundation slab (modelled in Blender: bevelled skirt, grooved deck, tabs with slots and lights, an entry ramp and hazard stripes) so they stand out from a base\'s own buildings at a glance. Press R while placing to turn it; foundations can\'t overlap.',
    'New Barracks, modelled in Blender: a vaulted hall with a ribbed roof and hatches, an X-trussed frame on each gable, slot windows and a side door, and a control tower over a chamfered entrance with a chamfered cap, masts and plant. Upgraded Barracks add a turning comms dish.',
    'The build ring round every base is a third bigger (32 m past the base instead of 24), and buildings now keep at least 7.6 m apart.',
    'End screen: hover over the timeline chart for a crosshair that follows the cursor and a card with every army\'s figure at that moment (and each team\'s total in a team battle).',
  ]},
  {v:'23.58',by:'Andrew',name:'Megacity',date:'2026-11-03',changes:[
    'Towns rebuilt as cities that grew into their walls, modelled in Blender after the concept art: a brutalist concrete megawall 7 m high with a roadway along its top, pilasters, gun slots and lamps, towers at its corners that the wall road runs through, a gatehouse with two massive towers, a bridge over the gate and sliding blast doors, and apartment stacks with balconies and roof terraces built into four of its faces.',
    'The walls enclose 45% more perimeter, so there is room to move troops inside. Brutalist towers with podiums, service fins, balconies and roof gardens stand inside, joined by enclosed skybridges and by footbridges out to the wall-top road; blocks of flats and lower buildings sprawl outside, and elevated highways leave the wall-top road through gaps in the parapet and run down on piers over the sprawl. The city flag flies over the gate.',
    'Guard posts sit on the wall top: troops climb a steel stair tower inside the wall to reach them, and base turrets mount on their roofs.',
    'The railway climbs onto a concrete viaduct as it nears a city and pulls into an elevated cargo terminal against the wall, with a sawtooth canopy, a gantry crane and container stacks. Trains tilt up and down the ramps; there are no level crossings under the viaduct.',
    'Nothing clips: city buildings keep clear of the walls, the gateway, the stair towers, streets, building pads, highways, railways, stations and depots (any that a railway or road ends up crossing are taken down), and trees, farms, props, paths and crates keep clear of the city.',
    'Balconies, terraces and rooftop clutter only draw when the camera is close to a city, to keep the frame rate up on maps with many Towns.',
    'Fixed: troops sent to man a wall whose stair foot was shut in by rocks re-planned their route every frame, which could slow a long battle to a crawl. They now retry every 2 s and then climb straight up (or give up the post if it is far away).',
  ]},
  {v:'23.57',by:'Andrew',name:'Fit and finish',date:'2026-11-03',changes:[
    'Command card buttons no longer cut their text off: names wrap onto a second line and the buttons grow to fit (the Upgrade button on buildings, long unit names such as Machine Gunner).',
    'Renamed: Train Armour is now Reinforce Train Armour, Train Guns is now Add Train Guns, and the Aircraft selection button is now All Aircraft.',
  ]},
  {v:'23.56',by:'Andrew',name:'Base card',date:'2026-11-03',changes:[
    'A base\'s card has two tabs now, Recruit and Base: the base upgrades (Garrison Drill, hospital, Missile Silo, apron, train upgrades) sit in the Base tab under a Base upgrades heading, below Zoom in, Clear rally, All here and Rename.',
  ]},
  {v:'23.55',by:'Andrew',name:'Give way',date:'2026-11-03',changes:[
    'Civilian cars pull over for the supply convoys: when a convoy comes along their road they steer onto the verge and wait for it to pass, then pull back out. No more cars driving through the trucks.',
    'New civilian car model, made in Blender: a small crossover hatchback with grey lower cladding and wheel-arch flares, a raked windscreen, roof rails, headlights and tail lights, in all the old paint colours.',
    'Devtest: a bridge now joins the main island to the islet in the east: a deck with kerbs, railings and lamps on concrete piers, which troops and vehicles can cross.',
  ]},
  {v:'23.54',by:'Andrew',name:'Rails and steel',date:'2026-11-03',changes:[
    'Fix: railway track bends round its curves again. Every sleeper and rail piece had been stuck at one angle, so curved track was drawn as a criss-cross.',
    'The Howitzer loses the box trail and spade off its back.',
    'New Monitor model, made in Blender: a faceted armoured river boat with a wedge bow, flared armoured sides with a rust line, a sloped casemate with a vision slit, an engine deck with exhausts, and a twin-gun turret on the casemate roof.',
    'New light anti-air vehicle (Flak) model, made in Blender: an 8x8 armoured vehicle with a boat-shaped hull, its turret carrying a rotary cannon between two four-round missile pods.',
    'New heavy anti-air vehicle (SAM) model, made in Blender: an 8x8 truck with a flat-fronted cab, an equipment box, outriggers and a launcher of four big missile canisters raised behind the cab that turns to its target.',
  ]},
  {v:'23.53',by:'Andrew',name:'Armada',date:'2026-11-03',changes:[
    'Multiplayer carrier battles are now one Carrier battle choice for up to 6 armies, players and AI in any mix.',
    'Team battle: each team sails one giant carrier and every player on it commands their own section of it (its bays, guns and deck), against one or more enemy teams.',
    'Free for all: every army commands its own carrier. With three carriers they start as the sides of a triangle round the sea, four make a square, five a pentagon, six a hexagon, each as long as its side allows. The last carrier afloat wins.',
  ]},
  {v:'23.52',by:'Andrew',name:'Fleet battle',date:'2026-11-03',changes:[
    'Carrier battles in multiplayer: the host can pick Carrier battle · 1 v 1 or Carrier battle · 3 v 3 in the lobby. It is always two teams with no fog; everyone is split onto the two sides (a 3 v 3 is topped up with AI armies, which the host can remove for more players), and each player on a side commands their own section of the team\'s giant carrier. Win by blowing up the enemy carrier.',
  ]},
  {v:'23.51',by:'Andrew',name:'City limits',date:'2026-11-03',changes:[
    'Towns are now small cities that have outgrown their walls: slender towers (15 to 24 m, with podiums, setback crowns and rooftop plant, water tanks and aerials) rise inside the walls around the market square, blocks of flats with cornices and balconies stand just outside them, and lower tile-roofed blocks and the street houses spread out beyond. The buildings keep clear of the streets and building pads, troops and vehicles walk round them, and rovers cannot build on top of them.',
    'Walkways redone: each building pad joins the nearest street by a short spur square to it, and pads away from the streets are linked to each other and to the base entrance by a network of straight runs and right-angle turns lined up with the base, instead of spokes from the middle.',
    'Base furnishings modelled in Blender in a military sci-fi style: olive and grey cargo crates with ribs, handles and hazard bands, ribbed fuel drums, jersey barriers flanking each base entrance, and floodlight masts at the entrance and the walkway corners. The forklifts are new Blender models too, with an overhead guard and a mast, and their forks lift the crates.',
  ]},
  {v:'23.50',by:'Andrew',name:'Big guns',date:'2026-11-03',changes:[
    'New Howitzer model, made in Blender: a heavy tracked howitzer in the B-4 pattern with Halo-style plating. Twin track units with armoured skirts carry a plated carriage and turntable; the long barrel has recoil cylinders and a muzzle brake behind a split, angled gun shield; a box trail rests on its spade behind.',
    'New Technical model, made in Blender: an armoured 4x4 with big lugged off-road tyres, fender flares, a sloped hood with a bull bar and headlights, an armoured cab with a raked windscreen and an armoured bed. Its pintle-mounted heavy machine gun, gun shield and the gunner standing behind it traverse together. Wheels turn as it drives.',
  ]},
  {v:'23.49',by:'Andrew',name:'Brrrt',date:'2026-11-03',changes:[
    'Close Air Support flies A-10 style gun runs: it lines up, dips its nose and holds a straight line while its cannon fires a 1.5 s burst, walking 24 rounds of impacts through the target (led by its motion). The nose lights up, gun smoke streams back, the impacts spurt earth and sparks down the line, and the BRRRT arrives just after the rounds land, later the further away you are. Four runs per sortie, then home to rearm.',
    'Balance: each round hurts everything hostile within 1.9 m of where it lands, so a run cuts down troops caught in its line. It is much weaker against tanks (heavy armour shrugs off most of it) and structures.',
    'In-game rockets and missiles are now physical, as in the menu battle: a rocket body with a dark nose and fins flies along the shot with a glowing motor, a flame and a continuous smoke trail.',
    'Bigger, more physical explosions: sparks and clods of earth fly and fall back, chunks of earth or metal are thrown out and bounce, big blasts and destroyed vehicles leave burning ground fires that flicker and light their surroundings, and more explosions light up at once.',
  ]},
  {v:'23.48',by:'Andrew',name:'Column of march',date:'2026-11-03',changes:[
    'Formations reworked, Age of Empires III style. A move of 4 or more ground units over 30 m forms up first (armour in columns at the front, infantry in ranks, artillery and support at the rear), then the whole formation moves as one along a single route at the slowest unit\'s pace. Every unit keeps its own place in the shape, the formation wheels gradually round bends, slows down and waits for stragglers, and stops to fight if it was sent on an attack-move.',
    'Helicopters travel with the ground units they are sent with: they fly over the middle of the column at its pace instead of racing ahead, and in smaller groups they keep to the slowest ground unit\'s speed.',
    'Troops keep their spacing: infantry of the same army stay at least 1.6 m apart and vehicles keep a little room round their hulls, so groups no longer crush into one blob when they stop.',
  ]},
  {v:'23.47',by:'Andrew',name:'After action',date:'2026-11-03',changes:[
    'End screen timeline: when a battle ends, win or lose, a graph shows how every army did over the whole game. Tabs switch between money earned, funds in the bank, kills and deaths; your line is the thick one, and clicking a name hides or shows its line.',
  ]},
  {v:'23.46',by:'Andrew',name:'Holding ground',date:'2026-11-03',changes:[
    'Capturing: attackers start taking a base once they are inside its ring (inside the walls of a walled base) and outnumber the defenders there 3 to 1, counting troops, pillboxes and turrets. Fixes bases that would not start capturing with no defenders in sight: garrison troops away from the base, buildings, gates and outlying pillboxes no longer block it.',
    'Base turrets are not rebuilt while the base is under attack (hits on a turret, pillbox or building count). Once it has been quiet for 10 s, scaffolding goes up and the turrets are rebuilt one at a time, the most powerful first (10 / 14 / 18 s by tier).',
    'Hospitals: every base can build the Field Hospital and raise it to a Medical Center; only Towns can go on to the Hospital Tower. Fixed see-through panels on the Medical Center and Hospital Tower.',
    'An Airbase\'s hospital now goes up clear of the runway, its approaches, the taxiway, the rearm stands and the hangars.',
    'Zoom right in on one of your bases to see the name of every building.',
    'Fix: pillboxes, AA emplacements and flamers crashed the game when they looked for a target (since 23.39).',
  ]},
  {v:'23.45',name:'Picket Line',date:'2026-11-03',changes:[
    'Your gunboats patrol the front of your carrier: a gunboat with no orders sails up and down in front of its section, 50 to 80 m off the hull in its own lane, engaging whatever it meets on the way. Giving it any order (move, attack, guard, stop) ends its patrol. AI gunboats still gather into attack waves as before.',
  ]},
  {v:'23.44',name:'Formations',date:'2026-11-03',changes:[
    'Carrier aircraft on Auto now fly in formation. When a strike wave\'s jets or bombers are headed for a target more than about 320 m away, each type forms a V behind its first aircraft out: stragglers speed up to close in, and the leader eases off a little while they do. They break formation 260 m from their own targets and go in separately.',
    'Dropship escorts: when a dropship launches, up to two idle fighters (or attack jets if no fighters are free; never bombers) launch with it and fly off its wings. Fighters engage enemy aircraft that come within 110 m of it; attack jets peel off onto the guns guarding the hangar bay as it closes in. When the dropship has landed its party, or is lost, the escorts go back to their usual missions.',
    'Aircraft panels show \'Leading a formation\', \'In formation\' and \'Escorting a dropship\'.',
  ]},
  {v:'23.43',name:'Going Down',date:'2026-11-03',changes:[
    'Ships sink: a destroyed gunboat, monitor or landing craft no longer just vanishes. It explodes, burns and smokes, lists to one side, settles by the bow or the stern and slips under over about 10 seconds, with churning foam and bubbles at the waterline.',
    'Fix: no more dark circles on the water. Shells that land in the sea no longer leave scorch marks (they still scorch land and decks), and aircraft no longer drag a dark oval under them, now that the sun casts their real shadow everywhere.',
  ]},
  {v:'23.42',name:'New Dropship',date:'2026-11-03',changes:[
    'The dropship is rebuilt in Blender as an original armoured gunship-transport: a faceted armoured body tapering to a sharp, low nose with a raked canopy, swept wings with army-colour tips, two jet nacelles under the wing roots (with engine glow and wingtip trails), side doors with door guns, a chin gun, a dorsal fin, tail stabilisers and a rear ramp.',
  ]},
  {v:'23.41',name:'Calmer Glints',date:'2026-11-03',changes:[
    'Water: the sun glints and whitecaps no longer form an even grid of dots and blobs. Both now come from irregular noise, show only in drifting patches where the wind is up, and are much fainter. The foam and glow on the wave crests is toned down too.',
  ]},
  {v:'23.40',name:'High Seas',date:'2026-11-03',changes:[
    'High-detail water on every map: the sea is now a fine moving surface riding four rolling swells (Gerstner waves) that calm down in the shallows. The sky reflects off it at low angles, light glows through the wave crests, foam breaks along the tops of the bigger swells, and the surf laps in and out along every beach.',
    'Wakes: every moving ship and boat leaves a widening foam trail with spray at the bow.',
    'New Settings switch: High-detail water (on by default). Turn it off on slower computers to go back to the flat, lighter water.',
  ]},
  {v:'23.39',name:'Deck Fix',date:'2026-11-03',changes:[
    'Fix: aircraft parked on a carrier sat half inside the flight deck. They now rest on the deck on their wheels (dropships on their skids), the same height they land at.',
  ]},
  {v:'23.38',name:'Smoke and Water',date:'2026-11-03',changes:[
    'Gunboats rebuilt in Blender: a faceted patrol hull with a raked prow, deck rails, an armoured citadel with a raked bridge and window band, a mast with radar, an aft deckhouse with twin AA guns, and a faceted gun house whose long barrel ends in a muzzle brake.',
    'Smoke billows: three new smoke textures with lit tops and shaded undersides, and smoke now leans downwind as it rises.',
    'Tracers: every round in flight carries a glowing head as well as its streak.',
    'Sharper shadows: the sun\'s shadow area now follows the camera, so shadows get crisp as you zoom in and still cover the whole map zoomed out. It moves in whole texel steps, so shadows don\'t shimmer as you pan.',
    'Water on every map: deep water darkens to navy, wind-blown whitecaps roll across open sea, and the sun glints off the swell (over the existing shoreline surf and shallows).',
    'Batch 3 of 3: the carrier battle remodel is complete.',
  ]},
  {v:'23.37',name:'Boarding Party',date:'2026-11-03',changes:[
    'New Blender models for the carrier battle\'s troops and craft. The dropship is now an armoured troop carrier with a wedge nose and cockpit glass, a rear ramp, side doors, two ducted-fan pods on swivel pylons, tail fins, a chin gun and skids; it is drawn half as big again as before.',
    'The landing craft has armoured, ribbed sides in the army\'s colour, a plank deck, a hinged bow ramp, an armoured coxswain station and twin machine guns.',
    'Marines wear armour: a helmet with a dark visor, a chest plate, a pack, knee guards and pauldrons in the army\'s colour, with a bullpup rifle. They still walk with the infantry gait.',
    'Batch 2 of 3. Next: smoke, tracers, shadows and new water on every map.',
  ]},
  {v:'23.36',name:'Carrier Refit',date:'2026-11-03',changes:[
    'The giant carriers are rebuilt from Blender models in a chunky military sci-fi style. The hull is made of armoured sections: a sloped hull with a sponson belt in the army\'s colour, raised armour slabs, seams and vents, a hazard-striped bulwark along the deck edge, a squared-off stern transom and a raked chisel bow with a ram below the waterline. In a 3 v 3 battle each player\'s stretch of hull carries their colour.',
    'Every part of the carrier has a new model: an armoured reactor housing with buttresses and heavy petal plates, a shield pylon with capacitor drums, long engine nacelles with big exhaust bells, a stepped command tower with a raked window band and masts, a lattice comms tower with twin dishes, a phased-array sensor, a life support plant with fans and tanks, heavy hangar bay frames with hazard lips, and new point-defence, deck gun and flak gun turrets.',
    'First of several batches. Next: the dropship, landing craft and marines, then smoke, tracers, shadows and new water on every map.',
  ]},
  {v:'23.35',name:'Legends',date:'2026-11-03',changes:[
    'The Mega Flak Gun is now the Flak Gun. It fires at aircraft anywhere in an oval round its whole carrier (70 m past the bow and stern, 110 m out from each side) instead of a 110 m circle. Select it to see the oval. Its damage is lowered to match.',
    'Flak Gun rounds are big glowing tracers with a long streak, and they burst in a large flash and smoke cloud.',
    'Legendary units: a unit that reaches the third rank takes the name of a famous soldier, commander, ace or admiral, by its kind (infantry, vehicles, aircraft, ships). Examples: Alvin York, George Patton, Manfred von Richthofen, Horatio Nelson. Each army uses a name once. The name shows on the unit card and in gold over the unit when you zoom in, and the log reports when a legend joins or falls.',
    'Fix: the markings painted on a carrier\'s flight deck no longer flicker away at some zoom levels (the deck no longer sits flush with the hull\'s top face).',
  ]},
  {v:'23.34',name:'Flak and Landing Craft',date:'2026-11-03',changes:[
    'Gunboats now fire their main guns at aircraft too, at a quarter of the damage and with a poor hit chance, so they mostly miss. They still pick ships and the carrier\'s parts first.',
    'New: landing craft, WW2 Higgins boats with a square bow ramp and two machine guns at the stern. Each carrier section launches one every 40 s (up to 3 afloat; more from the carrier card for $160). They sail to the nearest enemy hangar bay and run inside, damaging the bay a little and putting 3 of their 6 marines aboard. Give them other orders and they head back for a bay once idle.',
    'New: a mega flak gun on every carrier, a quad heavy flak mount amidships with 110 m reach. Its slow, heavy airbursts hurt whole formations but miss a lot. It\'s a subsystem: destroying it adds to the breach, and enemy strike jets and bombers go for it early.',
    'Carrier parts now sit where they\'re drawn: clicking or right-clicking a part aims at its middle, not the waterline, and order markers, rings, effects, shadows and wrecks land on the flight deck instead of at sea level. Move orders on a deck go to the deck.',
    'Balance: in team battles the reactor and the flak gun keep their 1 v 1 health, and other shared parts get +35% per extra player (was +60%). With the new defences a 1 v 1 carrier battle lasts about 10 to 20 minutes and a 3 v 3 one about 20 to 35.',
  ]},
  {v:'23.33',by:'Andrew',name:'Running gear',date:'2026-11-03',changes:[
    'Buildings stop shots: a direct-fire round that crosses a building or emplacement below its roof hits the wall (and damages it if it is an enemy\'s). Rounds fired from higher ground pass over. A gunner whose shots keep hitting a building switches to another target.',
    'Better hitboxes: aircraft are a fuselage and wings, ships are their hulls, the airship its envelope, and buildings their pads. Gun rounds have to hit the airframe; rockets burst close to it, and missiles and flak still go off near it.',
    'Wheels turn and tracks run as vehicles move, at their real speed (backwards in reverse). Infantry walk: legs swing from the hip, the forward foot lifts, and their feet follow the slope underfoot.',
    'Unit sounds: track rumble and clatter, engines and tyres, rotor slap, jet roar and footsteps from whatever is moving in view, quieter as you zoom out. New Unit sounds slider in Settings.',
    'Construction Rovers saw at the trees they cut: the boom dips to the trunk, wood chips fly, the tree shakes and topples away when it is done, and a CUTTING bar over the rover shows how far through it is.',
  ]},
  {v:'23.32',name:'Capital Ships',date:'2026-11-03',changes:[
    'Carrier battles reworked, Battlefront II style: each team has one giant carrier, nearly 500 m long (about 760 m in 3 v 3), anchored along its own end of the sea and working as a base.',
    'The ship can\'t be sunk by shooting the hull. Destroy its subsystems: 2 shield generators, 3 engines, the bridge, comms relay, sensor array, life support, hangar bays, point-defence batteries and deck guns. Every one lost adds to the breach, and at 100% the armour is breached and the reactor is exposed. Destroy the reactor to win, and the carrier blows apart and sinks.',
    'While a shield generator stands, everything else on the ship takes half damage (a shimmering bubble covers the ship). Each part does a job: lost engines slow the turrets, the sensor array aims them, the comms relay speeds production and scrambles fighters, the bridge launches gunboats, life support brings in new marines, hangar bays build aircraft.',
    'Boarding: dropships fly into the enemy\'s hangar bays and put a party of 6 marines aboard. They fight the ship\'s marines on the deck, plant charges on life support (which only boarders can reach) and can sabotage the sealed reactor. Select them to give them orders on the enemy deck.',
    'More planes, faster: up to 60 aircraft per carrier (30 per section in 3 v 3), each hangar bay building at once, and 12 on deck at the start. Strike aircraft launch together in waves.',
    'In 3 v 3 the team shares one ship: each player commands a section (stern, midships or bow) with its own bays, guns and deck.',
    'New command card on the carrier, paid for by a steady income: repair crews, turret and armour upgrades, extra marines, extra dropships.',
    'HUD: both ships\' breach, shields, reactor state and every subsystem at a glance; name plates over the parts; the minimap shows the ships. Every number is in BALANCE.carrier.',
  ]},
  {v:'23.31',name:'Veterans',date:'2026-11-02',changes:[
    'Unit veterancy, Halo Wars style: units earn experience from the damage they deal and the kills they make, weighted by what the target is worth, and rank up to Veteran, Elite and Legendary.',
    'Each rank adds damage (+15/30/50%), health (+10/20/35%), rate of fire and accuracy; a promotion also patches up part of the unit\'s wounds.',
    'Cheap units rank up fast and expensive ones must earn it: the experience needed scales with the unit\'s own cost. A rocketeer who kills a tank goes straight to Elite.',
    'Chevrons over ranked units on the battlefield (silver for Veteran and Elite, gold for Legendary), and a rank line with an experience bar on the unit card.',
    'Promotions flash gold round the unit and show in your message log. Base turrets, static guns, rovers, trains and carriers don\'t rank.',
    'All numbers are in BALANCE.veterancy.',
  ]},
  {v:'23.30',by:'Andrew',name:'Shorelines',date:'2026-11-02',changes:[
    'Smooth shorelines: the water now turns clear over the shallows and fades out at the waterline along a smooth curve, with a band of surf foam off the beach, instead of the hard zig-zag edge where it met the ground.',
    'Ships can no longer run their hulls onto land: each size of ship keeps its own distance from the shore (gunboats a little, monitors more, carriers most), in pathfinding and in movement.',
  ]},
  {v:'23.29',by:'Andrew',name:'Ground truth',date:'2026-11-02',changes:[
    'Vehicles know their limits: each vehicle class has a steepest slope it can drive (light vehicles the most, tanks less, heavy tanks least), and tanks need room for their hull, so they route round tight gaps between rocks, ruins and wrecks that infantry and light vehicles slip through. Pathfinding uses each vehicle\'s own limits, and infantry can take routes vehicles cannot.',
    'Moving vehicles kick up dust behind them (more the faster they go, in the ground\'s colour), and tanks cough exhaust when they pull away.',
  ]},
  {v:'23.28',by:'Andrew',name:'Lived-in bases',date:'2026-11-02',changes:[
    'Bases look lived in: paved walkways with hazard-striped edges lead out to every building pad, supply crates, barrels and pallets are stacked beside the pads, and forklifts shuttle crates between stacks at the edge of HQs, Fortresses, Towns and Airbases.',
    'Motor Pools flash amber warning lights over their garage doors.',
    'Towns spread out along their streets: houses line the roads outside the town ring, so a Town now covers much more ground than its walls.',
  ]},
  {v:'23.27',by:'Andrew',name:'Airbase life',date:'2026-11-02',changes:[
    'New aircraft are rolled out inside their Hangar: the roll-up door goes up as the plane is wheeled in and again as it taxis out to the runway.',
    'Ground crews rearm and refuel planes on the stands: a fuel bowser runs a hose to the wing root while two armourers carry bombs from a munitions cart to the wings.',
    'New apron stands added by an upgrade now get their yellow parking circles and markings straight away.',
  ]},
  {v:'23.26',by:'Andrew',name:'Hospital Tower',date:'2026-11-02',changes:[
    'The Field Hospital can be upgraded twice more (Base Upgrades). The Medical Center is a three-storey clinic with an armoured medical hangar bay and heals six times as fast. The Hospital Tower is a six-storey high-rise on a podium with two medical hangar bays and a rooftop helipad with a beacon, and heals nine times as fast. Each level also reaches further. Both are modelled in Blender to match the bases, and stand where the Field Hospital did in a town or airbase.',
  ]},
  {v:'23.25',by:'Andrew',name:'Weight and impact',date:'2026-11-02',changes:[
    'Vehicles sit on the ground under their whole hull: they pitch up hills and over crests, roll across side slopes and ride uneven ground on their suspension instead of bobbing on one centre point. Accelerating squats the tail, braking dips the nose, and firing a tank cannon rocks the hull back against the gun.',
    'Movement has weight: units speed up and brake instead of starting and stopping dead, and turn at their own rate. Heavy Tanks are slow to get going and to turn, light vehicles are nimble, infantry are quick. Vehicles slow down while turning, and back up to a spot close behind them instead of turning on the spot. Orders still take effect at once; only the physical response takes time.',
    'Helicopters fly in any direction while facing their target, nose down as they fly forward, bank into sideways flight and level out as they slow, with a slight sway in the hover.',
    'Rounds now have to strike the body they are aimed at: vehicles are oriented boxes, infantry capsules, everything else a circle, so a target that moves out of the way is missed. Gunners lead moving targets, and direct-fire rounds hit a ridge or bank that rises across their path.',
  ]},
  {v:'23.24',by:'Andrew',name:'Stratofortress',date:'2026-11-02',changes:[
    'New Strategic Bomber, modelled in Blender as a Halo 2-style B-52: a long faceted fuselage with an armoured nose and slit canopy, high swept wings with a slight droop, eight engines in four twin pods with glowing exhausts, a tall swept fin, armour plating, a dorsal spine and a tail gun. Gunmetal and olive, with army-colour bands on the fin and wingtips, sized to fit the runways and parking stands.',
  ]},
  {v:'23.23',by:'Andrew',name:'Sectors',date:'2026-11-02',changes:[
    'Teams can hold a sector together: once your team has every base in it, the sector bonus is shared out by how many of its bases each of you holds (half the bases, half the bonus). The supply train runs for whoever holds the most. The sector box shows your share.',
    'Sector territory is drawn Civ V style: it reaches well out round each sector\'s bases, is shared out with neighbouring sectors by distance and terrain (climbing costs, so ridges make natural borders, and water is never claimed), and lies on the ground with a bright border band, instead of a flat outline round the bases.',
  ]},
  {v:'23.22',by:'Andrew',name:'Autocannon',date:'2026-11-02',changes:[
    'New Twin Autocannon base turret (Garrison Drill II), modelled in Blender in a Halo-style military look: a smaller faceted armour housing on a bolted turntable, chamfered cheek plates, a sensor visor, a vented ammo bustle and twin short autocannons in angular shrouds. It is gunmetal and olive, with only the accent stripes in the army colour.',
    'The Anti-Vehicle spec of the autocannon now mounts a rail gun (twin conductor rails, coil rings and a glowing blue core) instead of the long barrel.',
  ]},
  {v:'23.21',by:'Andrew',name:'Formations',date:'2026-11-02',changes:[
    'Formation marches: order 6 or more ground units to a point more than 50 m away and they form up first, facing the goal: tanks and armed vehicles in columns at the front, infantry in ranks behind them, artillery, anti-air and rovers at the rear. Once formed they march together at the slowest unit\'s pace, turning with the route, so fast units no longer race ahead and get picked off. The AI\'s attack waves march the same way.',
    'Units hold near the edge of their range when they close in, armies spread out more, and a unit that outranges its target steps back while it reloads.',
    'Big selections show a grid of unit tiles with the count in the bottom-left corner. Click a tile to keep only that type, shift-click to drop it, double-click to select every unit of that type you have.',
    'Roads, railway beds and footpaths now sit flush on the ground, and units driving on them are no longer hidden under the road surface. Sleepers are bedded in the ballast.',
  ]},
  {v:'23.20',by:'Andrew',name:'Air war',date:'2026-11-02',changes:[
    'Radar early warning: Radar Stations (and the HQ radar) now track aircraft out to twice their ground range. Enemy aircraft entering that cover sound the alarm, ping the map and post a warning naming the nearest base, and your interceptors scramble to meet them, bombers first.',
    'Close air support follows the fight: order 5 or more units to attack a target (or an attack circle) and CAS is called in on it, biggest orders first. With no call, CAS goes for the biggest fight your ground forces are in, working down to the smallest, and goes for troops first.',
    'Bomber raids: on the Hangar card, set a raid size (Single, ×2, ×3, ×4 or ×6). Bombers at that airbase wait until that many are ready, form up over the base, then carpet-bomb the target side by side and come back to rearm. Bombers ordered together by hand also fly side by side.',
    'The airbase selection glow now follows its perimeter instead of a small circle.',
    'Your own buildings use a slightly narrower card, leaving room for their buttons.',
  ]},
  {v:'23.19',by:'Andrew',name:'Cards for everything',date:'2026-11-02',changes:[
    'Unit cards now show six colour-coded tiles: soft attack, hard attack, armour, pierce, range and speed, all as whole numbers. How often it fires moves to the weapon line.',
    'Buildings get cards too: click one of your buildings (or an enemy or allied one you can see) for its health and armour, plus what it does: Pillboxes, Flamers and AA show their weapon stats, Radar Stations their radar range, Watchtowers their sight, economy buildings their income and manpower, production buildings what they train and their output.',
    'Click a base gate to see its card (health and armour).',
    'Selection rings are laid over the ground under each unit, so they no longer sink into slopes or float above them.',
  ]},
  {v:'23.18',by:'Andrew',name:'Fixes',date:'2026-11-02',changes:[
    'Fixed: the Light Tank no longer has see-through panels on its front and back (some of its faces were facing inward).',
    'Fixed: helicopter main and tail rotors spin in place on their hubs instead of swinging around the airframe.',
    'Fixed: airbase runways, taxiways and markings stay visible when you zoom out instead of sinking into the ground.',
    'Train Guns turrets slowly scan side to side while nothing is in range, and swing onto targets as before.',
  ]},
  {v:'23.17',by:'Andrew',name:'Bigger unit card',date:'2026-11-02',changes:[
    'With one unit selected (or an enemy or ally you are looking at) the selection panel widens and the command card narrows, so the whole unit card fits without scrolling.',
    'Bigger, bolder stats: the four attack and armour tiles run across the full width with large numbers, and range, speed and shots per second sit underneath with their labels.',
  ]},
  {v:'23.16',by:'Andrew',name:'Unit cards',date:'2026-11-02',changes:[
    'New unit card: soft attack, hard attack, armour and pierce as colour-coded icon tiles (the stronger attack is highlighted), then range, speed and shots per second, the weapon and what it can target. Hover a tile for what it means.',
    'Click an enemy or allied unit to see its card. You can look at it, but not give it orders.',
    'Missile aim: a red ring on the ground shows the blast radius and an amber ring the half-damage radius, with the damage at the centre and the edge. A missile now does full damage at the centre, falling off to 10% at the edge.',
    'On the Barracks, Motor Pool, Artillery Foundry and Dockyard cards, Upgrade sits on its own row under the units.',
    'Healing waits longer after a fight: 12 s (was 5) since the unit was last hit or last fired.',
  ]},
  {v:'23.15',by:'Andrew',name:'Timber and takeovers',date:'2026-11-02',changes:[
    'Multiplayer: Pause for everyone from the Esc menu (or press P). Every screen shows who paused, and anyone can unpause.',
    'Multiplayer: connection bars next to each player in the armies list and the scoreboard: green for a good connection, amber when they lag, red when they disconnect.',
    'Taking an army\'s HQ now hands you everything it still had: its other bases and all its units change to your colours.',
    'Construction Rovers can cut down trees for money: right-click a tree with rovers selected. Each tree holds $120 of timber, a bar over it shows what is left, and a rover moves on to the next tree when one is gone.',
    'Attack area: with military units selected, right-click an enemy and drag out a red circle. Your units attack every enemy they can see inside it, nearest first.',
    'Watchtowers show a blue ring at their sight range while you place one and while one is selected.',
    'The armies list (top right) and the message log can be collapsed with the buttons on their headers.',
  ]},
  {v:'23.14',by:'Andrew',name:'Armour and penetration',date:'2026-11-02',changes:[
    'New combat model: every unit and building has an armour value, and every weapon a soft attack (against infantry and light aircraft), a hard attack (against vehicles, boats and buildings) and armour penetration. Each hit does its attack minus whatever armour the weapon cannot penetrate, never less than a minimum share of the attack (20%, 8% against Heavy Tanks and trains). One resolver handles every source: direct fire, splash, flak, bombs, missiles and base turrets.',
    'Rifles and machine guns now barely scratch heavy armour and defences (Pillboxes, Flamers, AA guns and turrets all have armour); bring rockets, shells or artillery. Light Tanks shred light vehicles; Heavy Tanks, Medium Tanks and AT infantry keep their old damage against each other.',
    'Unit tooltips show Armour and Pen, and the strong / weak lists now come from the same damage maths the game uses.',
  ]},
  {v:'23.13',by:'Andrew',name:'Little bird',date:'2026-11-02',changes:[
    'New Light Helicopter, modelled in Blender after a little bird: a stubby egg-shaped cabin with a wrap-around glass nose and open doors, a short mast with a six-blade rotor, a thin tail boom with a T-tail and a spinning two-blade tail rotor, landing skids, and weapon planks with a rocket pod and a six-barrel minigun on each side. It wears the same stealth paint and panel lines as the Heavy Helicopter, and fires from its miniguns.',
  ]},
  {v:'23.12',by:'Andrew',name:'Devtest range',date:'2026-11-02',changes:[
    'New Devtest button on the main menu (fixed: some of its buildings were invisible): a test range, not a battle. One island with your HQ and one of every base type in a row (Fortress, Port Fortress, Town, Port Town, Airbase), all yours at Garrison Drill III with every building that fits already built, one of every unit (planes on the Airbase, boats at the Port), and money and manpower that never run out. No fog; the enemy HQ sits alone on an islet to the east and its AI never moves.',
  ]},
  {v:'23.11',by:'Andrew',name:'Stealth gunship and builder tools',date:'2026-11-02',changes:[
    'New Heavy Helicopter, modelled in Blender: a faceted stealth attack helicopter with a chined nose, chin sensor ball and three-barrel chin cannon, a stepped tandem canopy, engine humps, open weapon bays with rocket pods and missiles, a shrouded tail fan under a swept fin, and wheeled landing gear. It has a five-blade main rotor, and the tail fan spins too.',
    'All builders button beside All military (or Ctrl+B): selects every Construction Rover you have.',
    'With rovers selected, right-click another rover that is busy building: they join the site it is working on and then follow the rest of its build queue.',
    'The title screen battlefield now uses the same ground textures and colours as the game (grass, churned soil and rock), blended the same way.',
    'Its paint is a dark stealth grey with panel seams, fasteners and light weathering, with army-colour stripes on the spine, boom, tailplanes and fin tip. Its rockets fire from the two pods.',
  ]},
  {v:'23.10',by:'Andrew',name:'Build anywhere you hold',date:'2026-11-02',changes:[
    'Construction Rovers can build in the construction ring of any base you own, not only the nearest one: while placing a building, every base you hold shows its ring, and the building goes to whichever ring the cursor is in. The rovers drive there to build it (and queue it with Shift+click as usual).',
  ]},
  {v:'23.9',by:'Andrew',name:'Radar and territory sight',date:'2026-11-02',changes:[
    'Holding a base lifts the fog of war over its whole territory (the land shaded in your colour round it), not just a circle round the base itself.',
    'Radar Stations show their range: a green ring on the ground follows the building while you place it, and appears round a Radar Station when you click it (larger once it is upgraded).',
  ]},
  {v:'23.8',name:'New models, walls and harbours',date:'2026-11-02',changes:[
    'New light tank, modelled in Blender: short, low and wide, a bulldog with a steep sloped glacis, angled side skirts and a squat sloped turret carrying its twin machine guns. It is now clearly the smallest tank. The medium tank is drawn larger (about 5.3 m of hull, between the light and the heavy).',
    'New cargo ship, modelled in Blender at a scale that fits the units: about 12 m, with a red boot-topping, container stacks, an aft bridge with a funnel, and cargo masts.',
    'HQ corner towers are taller, with a band of windows wrapped round the top like a prison watchtower. The siege guns on them go up with them.',
    'The doors where the wall walk passes through the HQ and Fortress towers are plated two-leaf blast doors with a hazard kick-plate and a lamp, fitted flush. Each one is sized to the face it sits on, so none hang off a corner or clip into a wall; a door that cannot fit cleanly is left off.',
    'Town and Airbase walls are one continuous cast wall instead of a row of separate barrier blocks: a footing, a single wall body whose runs lap into each other at the corners, a continuous coping and parapet, buttresses along the outside, lamps along the inside, and piers at the corners.',
    'Flags are cloth: they ripple and flap in the wind on a pole with a gilt finial, halyard and cleat, and the wind slowly backs and veers.',
    'Airbase hangars have a closed front gable with a framed roll-up door, so the arches no longer show open ends, and the fuel carts at the stands sit beside the stand, clear of the hangar doors. A Town\'s Field Hospital now takes over its market square.',
    'Harbours: the quay crane (and its counterweight) always stands clear of the settlement\'s wall. Round every Port, a waterfront along the shore: a cast sea wall with a paved promenade, bollards and fenders, lamp posts, boathouses, warehouses and stacks of crates and drums, with small boats moored offshore. It keeps clear of the walls, the quay, roads, railways and building pads.',
  ]},
  {v:'23.7',by:'Andrew',name:'Build queues',date:'2026-11-02',changes:[
    'Construction Rovers can queue builds: with rovers selected, pick a building and Shift+click to place it. If they are busy, the site is marked and paid for now and they move on to it when they finish what they are doing; Shift+click again to queue more. A plain click (or any other order) replaces the queue.',
    'Queued buildings show as a see-through blue hologram on their spot until a rover starts on them.',
    'Selected rovers show their plan: a gold line to the site they are working on, then blue lines on to each queued site, numbered in order.',
    'While placing a building the mouse wheel zooms the camera again; turn the building with R (Shift+R turns it the other way).',
  ]},
  {v:'23.6',by:'Andrew',name:'Siege guns, revisited',date:'2026-11-02',changes:[
    'Siege Guns (Garrison Drill III on HQ and Fortress towers) are back to the original design, rebuilt in Blender: an armoured housing with a sensor pod and a six-barrel rotary cannon in the middle, on the legged drum base. The barrels spin up while it fires.',
    'Specialising a Siege Gun now bolts a second weapon to the side of the cradle, beside the rotary cannon: a flame launcher (Anti-Infantry), a rocket pod (Anti-Air) or a rail cannon (Anti-Vehicle).',
    'Siege Guns are a sensible size: the base drum is the same size on every tower (it was half as big again on the HQ) and the gun sits on top of it, about the height of three soldiers, instead of an oversized gun head sunk into the drum.',
    'Every base turret now elevates its guns as well as traversing: they tilt up to follow aircraft (Anti-Air turrets furthest) and down at troops below the wall.',
  ]},
  {v:'23.5',by:'Andrew',name:'Heavy freight',date:'2026-11-02',changes:[
    'New trains, modelled in Blender: an armoured freight locomotive with a raked prow, a narrow blue windscreen under a heavy brow, layered side armour and roof cooling modules, hauling flatcars with painted shipping containers. Every train has a locomotive at each end; the rear one is turned round. Sector supply trains get the new look too, and the Train guns turret now sits on top of the middle container.',
    'The balloon loops are gone: an ordinary railway is a single line between two stations. Its train eases away from the platform, runs up to speed, brakes into the far station, swaps its freight, then heads back with the other locomotive leading. Cars still follow the track round curves coupler to coupler, and the wheels roll with the distance run.',
  ]},
  {v:'23.4',by:'Andrew',name:'Armour on the roads',date:'2026-11-02',changes:[
    'The supply convoy trucks are now armoured 6x6 transports, modelled in Blender: a sand-coloured hull with a dark armoured rear module, roof rack and light bar, brush-guard bumper with a winch, green coil springs and big airless honeycomb tyres.',
    'Like the trains, they are properly animated: the wheels roll with the distance driven, the front axle steers into bends, the body follows the road between its axles (pitching over crests), squats as it pulls away and dips as it brakes, and the exhaust stack puffs as it moves off and idles at the depot.',
    'Aircraft Carriers are twice the size. The flight deck, the planes parked on it, its gun mounts, where planes launch and land, the escort gunboats and the spacing between carriers of one team are scaled to match, and the carrier is a bigger target.',
    'Level crossings wherever a road crosses the railway: a timber deck between the rails and, on each side, a crossbuck, twin flashing red lamps and a red-and-white barrier arm. The arms come down while a train is near; cars and convoys stop at the barrier and queue behind each other until the train has passed and the arms go back up.',
  ]},
  {v:'23.3',name:'Sector view and battle effects',date:'2026-11-02',changes:[
    'Zooming out: as you pull the camera back toward the whole map, the base names and icons fade away and are replaced by one label per sector (its name, who holds it, how many bases are yours and its bonus), with each sector tinted in the colour of the army holding it: clear in the middle and stronger toward its edge. The change blends gradually over the zoom.',
    'Bigger, brighter rounds: tracers are longer and easier to tell apart (machine-gun streams, autocannon, tank shells with a glowing round, artillery), and rockets and missiles fly with a burning motor and a trail of smoke.',
    'Gunfire and explosions now light up their surroundings: tank guns, artillery, ship guns and rocket launches throw a flash of light on the ground, walls and vehicles nearby, autocannon and machine guns flicker, and explosions light the area as they go off.',
    'Flame: tank guns, artillery and ship guns spit a tongue of fire from the muzzle, rockets and missiles throw a back-blast, and flamethrowers roar at the nozzle.',
    'Explosions are larger and last longer: a white-hot core, rolling fireball and licks of flame, sparks, a column of dark smoke, and dust and earth thrown up from the ground. Air bursts from anti-air missiles are bigger too.',
    'The battle behind the main menu now uses the new models and movement: tank turrets traverse on their own and fire from the actual gun while the hull drives, at the battlefield speeds. It gets the same treatment as the game: readable shells with glowing rounds, rockets as real missiles with motor flame and smoke trails, muzzle flames and back-blast, much larger explosions with sparks, dust rings and craters, ground fires that keep burning, and light flashes from every blast and gun.',
  ]},
  {v:'23.2',name:'Base turrets and upgrades',date:'2026-11-02',changes:[
    'Garrison Drill now arms your bases with working turrets. Towns and Airbases: an Auto Turret on top of every guard tower at Drill II, upgraded to a Twin Autocannon at Drill III. HQs and Fortresses: Twin Autocannons on the wall-walk mounts at Drill II and heavy Siege Guns on the towers at Drill III. Turrets traverse, fire at anything hostile in range, count toward the base\'s defence (they must be knocked out before it can be taken) and are rebuilt a minute after being destroyed once the base is quiet.',
    'Turret specialisations, Halo Wars style: click one of your turrets and pick Anti-Infantry (four machine guns behind a gun shield), Anti-Vehicle (rocket pods, or a long armour-piercing gun on the bigger turrets) or Anti-Air (missile tubes or a launcher box with a search radar; fires only at aircraft). Each turret can be specialised once, and the change shows on the model. Towns and Airbases top out at the Twin Autocannon; only HQs and Fortresses get Siege Guns. The AI specialises its turrets for what it is fighting.',
    'Drill no longer drops sandbags, bunkers and tank traps round Towns and Airbases (they ended up on runways and inside buildings). Instead the guard towers are reinforced: armour plates round the cab (doubled at Drill III), two spotlights looking out and a turret ring on the roof. Towns also get a fourth guard tower at Drill II, which troops can man.',
    'New Airbase upgrade, Apron: more refuel and rearm stands along the apron, from 3 to 5 ($220) and then 7 ($340), so more aircraft are serviced at once. The new stands appear on the apron with their fuel carts.',
    'The Field Hospital at Towns and Airbases is now a compact version sized for the troops, built inside the perimeter (the middle of a Town, past the runway\'s end at an Airbase) instead of outside the walls or on the runway.',
    'Scaffolding now goes up only where an upgrade is adding something (each turret mount or new tower, the hospital, the silo, the new apron stands) and over buildings being built or upgraded: steel tubes, timber decks, braces and a hazard band. It rises out of the ground as the work starts and sinks away as it finishes.',
    'Walled bases have proper floors: the ground inside every HQ, Fortress, Town and Airbase is paved with large concrete slabs and drainage strips instead of bare terrain.',
  ]},
  {v:'23.1',name:'Turrets, muzzles and falling aircraft',date:'2026-11-02',changes:[
    'Turrets turn on their own: tanks (light, medium, heavy), Technicals, both anti-air vehicles, Gunboats and Monitors now traverse their turret onto a target while the hull keeps driving, and fire on the move once the gun is on target. Each turret turns at its own speed: the heavy tank and the Monitor slowest, the light anti-air vehicle fastest.',
    'Shots now come from the guns: tracers, muzzle flashes and smoke start at the muzzle of the weapon that fired (rifles, machine guns, rocket tubes, cannons, rocket pods, bunker guns), alternating between twin barrels.',
    'Ballistic missiles now hit everything in the blast, including your own and allied troops and vehicles. Use them with care. The AI now counts what it would lose before it fires, and holds off when too many of its own side are near the target.',
    'Aircraft shot down in the air no longer vanish on the spot: they keep their momentum and fall along their track trailing fire and smoke (planes roll and nose over, helicopters spin, airships sag), then explode where they hit the ground or splash into the sea.',
    'Wrecks are now the same size as the vehicle that was destroyed.',
    'Pillboxes and flamethrower bunkers stand on a raised firing step inside their revetment, so they shoot over its walls instead of into them.',
    'The howitzer\'s barrel now points forward and up instead of back over its trails.',
  ]},
  {v:'23.0',name:'Sectors and supply trains',date:'2026-11-01',changes:[
    'Sectors: every skirmish map is divided into sectors, groups of bases like the continents in Risk. Each army starts in its home sector at its HQ, holding the HQ and the two bases nearest to it. Hold every base in a sector and you earn its bonus money and manpower every second, more for bigger sectors and for ones that are harder to hold. Sector outlines show on the minimap and map view in the colour of whoever holds them, and a base\'s panel shows its sector, who holds it and what it pays.',
    'Supply trains: the bases of each sector are joined by one closed railway loop with a station at each base. While you hold the whole sector a supply train runs the loop and pays out at every station it stops at. Trains can be shot at and destroyed; a new one comes after a minute. Losing any base in the sector stops the line.',
    'Two train upgrades, bought from Base Upgrades at any base in the sector: Train Armour ($250, 1.8 times the health) and Train Guns ($300, a gun wagon with twin machine guns that fire on anything hostile in range). They stay fitted to every train you run on that line. The AI buys them too.',
    'Three new skirmish maps replace the old list: Twin Valleys (2 armies, 5 sectors), Four Crowns (4 armies, 9 sectors, with the Crown Heart inside a ring lake) and Hexfall (6 armies, 13 sectors, round an inland sea with an island Citadel). Sectors are laid out along ridges, lakes, coasts and causeways. The older maps stay in the campaign, and the tutorial is unchanged.',
    'Mixed biomes: one map can now have snowy country in the north and desert in the south, blended over a ragged border, with snow-laden pines and icebergs in the cold, cactus, scrub and palms in the dry, and dense forests marked on the map.',
    'Maps are 20% larger, with no extra bases, and every unit moves 15% slower.',
    'Planes and airships now fly level at a cruising height above the highest ground on the map instead of rising and falling with the terrain; they only come down to land or when shot down. Helicopters still follow the ground.',
    'No base floats over water or sinks into a hillside: the ground under every base\'s walls is raised or lowered to a level pad that blends into the land around it.',
  ]},
  {v:'22.8',name:'Harbour cranes and ship guns',date:'2026-11-01',changes:[
    'Each base now has at most one railway station and one truck supply depot. Railway lines pair bases up, shortest first, and a base already served by a line gets no second station.',
    'Seaports have a quay: a concrete pier built out from the base\'s outer wall to deep water, on the wall face nearest the sea (the way stations are built against a wall), with fenders, bollards and lamps. The harbour gantry crane stands on its edge.',
    'Cargo ships now berth alongside the quay and the crane works them: the trolley runs out over the ship, lowers its spreader, lifts a crate off and sets it on the stack between the crane\'s legs, three times; then it loads three crates from the stack back onto the ship before she sails.',
    'Wall-walk doorways are now sized to the troops (about 1.2 m tall instead of over 2 m, and no longer stretched by the walls\' height scaling), and each one is fitted flush against the tower face it opens out of, so none hang over the walk or poke out of a wall.',
    'Every HQ has a radar built into its keep: a turning dish on the keep roof that picks up enemy units within 140 m as radar blips, the same as a Radar Station. It works for whoever holds the HQ. The AI no longer builds a separate Radar Station at its HQ.',
    'The aircraft carrier has six twin-barrelled gun turrets on sponsons along its sides. Its shots now come from the turret on the side facing the target, and the turret swings onto the target and recoils when it fires, with a muzzle flash and smoke.',
  ]},
  {v:'22.7',name:'Afloat',date:'2026-11-01',changes:[
    'Fix: carriers, gunboats, monitors and every other ship sat on the sea floor under the water instead of floating. The line that keeps ships at the surface had been swallowed by a code comment; ships float again.',
  ]},
  {v:'22.6',name:'Wings back on',date:'2026-11-01',changes:[
    'Fix: aircraft were invisible (only their contrails showed). The models for the Ground-attack plane and the Bomber, and for the Flak track and SAM launcher, had been lost from the unit model builder in 22.3; they are back.',
    'Every Airbase now comes with an AA Emplacement on one of its fortification spots, manned and ready. An Airbase held at the start gets it at once; a neutral one gives it to the first army to secure it. It counts toward the unit cap like any other AA Emplacement, and like any defence it is destroyed if the base is captured from you.',
  ]},
  {v:'22.5',name:'Your camera, your way',date:'2026-10-31',changes:[
    'New setting (Settings → Interface): Middle mouse drag. Choose "Orbit · Shift pans" (as before) or "Pan · Shift orbits". Holding Shift always gives you the other one. The choice is kept in this browser.',
    'Right-drag no longer pans the camera when nothing is selected (from 21.8); right-click and right-drag are back to orders and line formations only.',
  ]},
  {v:'22.4',by:'Keegan',name:'Doors in the towers',date:'2026-10-31',changes:[
    'The wall walk now goes through doorways: wherever troops walking round an HQ or Fortress wall pass through a tower or the gatehouse, there is a framed doorway with a hazard-striped lintel and a lamp on each side (12 on the HQ, 16 on the Fortress), instead of troops walking through solid walls.',
    'Light tank: its twin turret machine guns now fire as heavy machine guns (a new weapon): about as deadly to infantry as the old autocannon, a little weaker against vehicles and much weaker against heavy armour, with machine-gun tracers and muzzle flashes.',
  ]},
  {v:'22.3',by:'Keegan',name:'Hardpoints',date:'2026-10-31',changes:[
    'The defence buildings join the new style. Pillboxes, Flamethrower and AA Emplacements now sit in sunken plated revetments (rings of armour plate with a hazard lip, ammo boxes and a lamp; the AA gets a spinning search radar) instead of sandbag rings.',
    'The Pillbox is a plated six-sided casemate with a sloped armour cap, a gun shield with twin machine guns, a periscope hatch and an army-colour band. The Flamethrower Emplacement is a plated bunker with olive fuel tanks, armoured fuel lines and a long nozzle.',
    'The Watchtower is a braced steel lattice tower with a ladder, a plated, glazed cab with an army-colour stripe, a red warning light, and a searchlight that sweeps back and forth.',
  ]},
  {v:'22.2',by:'Keegan',name:'Military works',date:'2026-10-31',changes:[
    'The military buildings are rebuilt in the plated, gritty base style, with moving parts. Barracks: a two-storey plated block with a lit entry vestibule, floodlights over the yard and a turning dish. Motor Pool: a wide garage with a roll-up door, a repair gantry hoisting an engine up and down, and sparks from the workbench.',
    'Artillery Foundry: a heavy forge hall with a glowing furnace mouth and two smoking stacks, and a crane lowering a gun barrel onto a carriage in a shower of sparks. Helipad: a steel deck with landing lights that chase round it, a control kiosk, a fuel bowser and a windsock that swings in the wind. Hangar: a plated, ribbed arch with a roll-up door and a blinking red roof beacon. Dockyard: a steel quay with a yellow gantry crane whose trolley runs out over the water.',
    'Units still roll out of each building\'s front door, now lined up with the new doors. An upgraded building now carries a comms mast with an army-colour pennant and a red light instead of the gold gem.',
  ]},
  {v:'22.1',name:'Smoke on the horizon',date:'2026-10-31',changes:[
    'The main menu now plays a battle behind it: two armies built from the game\'s own unit models (tanks, a self-propelled gun, a technical, riflemen, machine gunners and anti-tank teams, plus helicopters) trade fire across a shell-torn field. Tracers, muzzle flashes, shell bursts that leave craters, rockets with smoke trails, artillery, burning wrecks, strafing runs and bombing runs by passing planes, and fallen troops replaced by fresh ones, all under a slow orbiting camera. It sits to the right of the menu so the buttons stay easy to read, and shows faintly behind the other menu screens.',
    'It runs only while a menu is open, pauses when the tab is hidden, and is shut down before a battle loads so it costs nothing in game. With reduced motion turned on in your system settings it shows a still frame instead.',
    'Under the hood: the unit model builders moved out of the battle renderer into a shared UNITKIT, so the menu can use them; the packed model data is now read once per page load instead of once per battle.',
  ]},
  {v:'22.0',by:'Dawgs Enterprise',name:'Steam trains, take two',date:'2026-10-31',changes:[
    'New trains, modelled in Blender: a detailed black steam locomotive (headlight, bell, two domes, tall chimney, cowcatcher with a red buffer beam, green marker lamps, handrails, a cab with windows) pulling a tender and weathered wooden boxcars with a painted-plank texture, sliding doors, ladders, a roof walk and a brake wheel.',
    'The running gear works: every wheel turns with the distance run (open spokes, white-painted tyres, counterweights), the coupling rods circle with the driving wheels, the main rods swing and the crossheads slide in their guides, and the chimney puffs in time with the wheels.',
    'The train stays coupled: the tender and each boxcar sit on the rails between their trucks and are placed so their couplers meet, on curves as well as on the straight. Every other boxcar is turned round.',
    'At the wall stations the freight crates still swing off each boxcar onto the platform and the outgoing load goes on before the train leaves.',
    'Turning loops can be a little tighter and swing further round, so more lines get them. Lines with a loop at each end run the train round in a circuit; on the rest the engine runs forward to the end, then backs its train down the line.']},
  {v:'21.9',by:'Keegan',name:'Industry',date:'2026-10-31',changes:[
    'The economy buildings are rebuilt in the plated, gritty style of the bases, and they move. Factory: a plated hall with a sawtooth roof and smoking stacks; in its assembly bay a welding arm swings down over parts riding out on a conveyor, throwing sparks, and finished parts stack up in the yard.',
    'Supply Depot: a plated warehouse with a roller door, container stacks and a yellow gantry crane that slides along them lifting a container. Market: a steel trade hall with stalls under strip lights, turning roof fans, a kiosk and a parked hauler. Housing: two plated two-storey blocks joined by a catwalk, a habitat module, roof plant and an antenna.',
    'A building knocked out by bombing stops working until it recovers.',
  ]},
  {v:'21.8',name:'Grab the map',date:'2026-10-31',changes:[
    'Right-drag pans the camera when you have no units selected: grab the ground and drag, the way Shift+middle drag does. A plain right-click still sets the selected base\'s rally point, and with units selected right-click and right-drag still give move, attack and line orders.',
  ]},
  {v:'21.7',by:'Keegan',name:'Supply lines',date:'2026-10-31',changes:[
    'Roads now run gate to gate: every country road comes up a base\'s gate street and ends at its gate, at HQs, Fortresses, Towns and Airbases alike.',
    'Railways reach Fortresses as well as HQs and Towns, and each line ends at a station built against the base\'s outer wall (never on the gate side): the track runs straight along the wall past a platform with a canopy, lamps, a buffer stop and stacked freight, with a freight door set into the wall (a station house at a Town). Trains pull up alongside the platform, unload their cargo onto it crate by crate, take on the outgoing load, then continue round their loop.',
    'Supply convoys: two or three trucks nose to tail drive each road between the supply depots at its two ends. Every gate a road reaches has a depot against the wall beside it (a concrete yard, an open-fronted shed, pallets and fuel drums); the convoy stops there while its freight is unloaded and the return load goes on, then heads back. Cars still travel the roads as well.',
  ]},
  {v:'21.6',by:'Keegan',name:'Three tanks, three sizes',date:'2026-10-31',changes:[
    'The three tanks now read at a glance by size: the light tank is 4.2 m long, the medium 5.6 m and the heavy 7.6 m and half again as wide. Before, the light tank stood taller than the medium.',
    'New light tank in the style of a late-1930s German medium tank: a boxy hull with a sloped glacis, six road wheels, a squared turret with a commander\'s cupola, and two machine guns side by side in the mantlet. Its weapon stats are unchanged.',
    'New heavy tank: a super-heavy with full side skirts over eight road wheels, a tall angular turret carrying twin long cannons with muzzle brakes, a commander\'s machine gun, exhaust stacks and stowage. It is painted strongly in its army colour with pale ID panels and rust-stained tracks, so it stands out from the line.',
    'Fix: troops and vehicles could slip through Town and Airbase walls where a wall ran at an angle to the ground grid (most noticeable at unclaimed bases). Their walls now block a wider strip on the inside, so every unit, even at an unclaimed base, has to use the gate.',
  ]},
  {v:'21.5',by:'Keegan',name:'Towns that outgrew their walls',date:'2026-10-31',changes:[
    'Towns and Airbases are now walled too, with a light perimeter: a low plated barrier topped with a fence, about a third the height of a Fortress wall, and one gantry gate whose two barrier leaves slide open for you and your allies and stay shut to enemies until they knock it down (900 hp for a Town, 1100 for an Airbase; rebuilt like the HQ and Fortress gates). Capture counts only troops inside the walls.',
    'Troops man them from steel guard towers, each with a stair up from inside: 3 towers (6 posts) at a Town, 4 towers (8 posts) at an Airbase. Right-click a tower or the wall with infantry selected to send them up.',
    'A Town looks like it grew and then outgrew its walls: a 12-sided ring with four houses built into the wall line, workshops leaning on the barrier, a shack on top of it and a patched run of rusty plate; inside, a plated colony centre with an admin block, workshops, habitat modules, a market canopy and a comms spire. Outside, lean-tos, houses, tank stands and container yards spread out round it. Troops walk round them, and builders clear one away if you build on top of it.',
    'An Airbase is laid out on purpose: its perimeter wraps the runway, four hangars, the control tower block and the ops block stand in the landside wall either side of the gate, with a fuel depot and a supply pad in the corners and the radar on a round bastion in the far wall.',
  ]},
  {v:'21.4',by:'Keegan',name:'True scale',date:'2026-10-31',changes:[
    'Units and bases are rescaled to look less like toys next to each other: every unit is drawn 30% smaller; base buildings, houses and town buildings are 15% taller; HQ and Fortress walls, towers and keeps are 30% taller (a Fortress wall walk is now about 6 m up, its towers about 19 m). Base footprints and map distances are unchanged.',
    'To match the smaller units: collision sizes and formation spacing shrink about 30%, health bars sit lower over them, shots leave from the right height, and troops manning a wall stand on a firing step so they still show over the parapet. Wall posts, stairs and the keep door follow the taller walls, and Garrison sentries and siege guns sit on them without being stretched.',
  ]},
  {v:'21.3',by:'Keegan',name:'Boots on the ground',date:'2026-10-31',changes:[
    'New art direction: grounded and gritty instead of toy soldiers. Vehicles and troops now wear weathered olive-grey military paint tinted towards their army colour, with the full army colour kept for trim panels and accents. Paint is flat and worn rather than glossy.',
    'Riflemen, machine gunners and rocketeers are rebuilt as soldiers: boots, fatigues, plate carriers with pouches, packs, helmets with goggles, gunmetal weapons, and army-colour shoulder pads and helmet stripes. The moulded plastic bases are gone.',
    'Filmic lighting: a film-style tone curve, a warmer lower sun, a grey-brown battlefield haze and darker, more muted ground.',
    'Combat effects: every shot now has a muzzle flash (and gun smoke for cannons and rockets), smoke and fire are soft billowing puffs instead of flat balls, shells kick up dirt, bullets raise dust, and shells, bombs and destroyed vehicles leave scorch marks that fade after about a minute. A fallen soldier leaves a scuff of dust instead of a coloured flash.',
  ]},
  {v:'21.2',by:'Dawgs Enterprise',name:'Site preparation',date:'2026-10-31',changes:[
    'Skirmish, carrier battles, the campaign and the tutorial now open on the loading screen too: it shows the map and mode with a tip and a progress bar while the battlefield is built, and stays up until the first frames have drawn.',
    'Eraser for map drawings: the Erase button by the minimap (or Alt+`) rubs out your own strokes where you click or drag, on the battlefield, the minimap or the full-screen map. Teammates\' drawings stay until they erase them.',
    'Builders can now build on steep ground and where something is in the way. Instead of "The ground is too steep here" or "Something is in the way", the rovers flatten the site to its average height and knock down any rocks, ruins or wrecks on it, which adds 30% to the build time. The placing hint turns yellow and says so. Only water, sheer cliffs, fortress walls, other buildings, bases, airfields and roads still block a spot.']},
  {v:'21.1',by:'Keegan',name:'Round the walls',date:'2026-10-31',changes:[
    'Troops manning an HQ or Fortress now use the whole wall walk: each one climbs the nearest stair and walks round the walls (through the towers) to its post, taking the shorter way round. Fortress posts now run all round its seven non-gate faces (17 posts plus 3 gun pits), and HQ posts cover the front, both sides and the back wall (16).',
    'The Fortress\'s four diagonal stairs are now used as well as its two side stairs, and troops heading for a stair whose foot is on a blocked cell walk to the nearest open spot instead of stopping short.',
  ]},
  {v:'21.0',by:'Keegan',name:'Every base defended',date:'2026-10-31',changes:[
    'Selecting a base no longer draws a dashed white circle: its ring in the owner\'s colour brightens and a soft flat glow spreads round it on the ground. Every ring now lies on the terrain all the way round, so hills no longer hide part of it, and the rings of HQs and Fortresses are pushed out to clear their walls.',
    'Every base can be manned, not just Fortresses. Fortresses hold the most (14 wall posts and 3 gun pits), HQs 16 posts on their side and front walls (up their stairs), Airbases 8 sandbagged nests round the edge and Towns the fewest, 6 posts behind their low stone walls. The protection matches: Fortress and HQ walls 40% less damage taken and 25% harder to hit, Airbase nests 28% and 18%, Town walls 20% and 15%. A base\'s own garrison mans its posts by itself.',
    'When you order troops to man the walls, a glowing ring in your colour marks the post each one is heading for, Total War style, and stays (dimmer) under selected troops already at their posts.',
  ]},
  {v:'20.9',by:'Keegan',name:'Stairs that reach the walls',date:'2026-10-31',changes:[
    'HQ and Fortress wall stairs now actually connect: each flight runs along the inside face of a wall from the courtyard floor up to a landing that crosses onto the wall walk, next to the sentry posts. The HQ has four (one on each side wall clear of the barracks and hangars, and one either side of the gate); the Fortress has one on each diagonal face and one on each side face. The Fortress also has a stair on each side face, fitted between the corner towers; troops sent to man the walls now climb those, and no longer stall at the foot of the stairs (their route started on a wall cell). The old ramps that ended in mid-air or ran into towers are gone.']},
  {v:'20.8',by:'Keegan',name:'Hold the walls',date:'2026-10-31',changes:[
    'New units now come out of the centre of their base, Halo Wars style, whichever building trained them, and garrison troops come out the same way. At a Fortress the keep has a new armoured vehicle bay (modelled in Blender): its roll-up door opens and tanks drive out, or troops run out, across the courtyard and out through the gate. Helicopters and the airship rise out of a blast door set into the courtyard landing pad as its two leaves slide back into the rim with a burst of steam. The HQ uses its keep door, other bases a lift hatch by the centre; boats still launch from the Dockyard.',
    'Man the walls: select infantry or artillery and press Man walls in the Orders tab, or right-click your Fortress\'s walls. Infantry run to the ramps along the side walls, climb up and take a post on the wall walks (14 posts); howitzers and SPGs back into 3 new armoured revetments in the courtyard. Behind the walls they take 40% less damage, are 25% harder to hit, and infantry on the walls see and shoot 15% further. Any new order brings them back down first. A Fortress\'s own garrison mans its walls by itself.',
    'More Blender armour for Fortress Garrison Drill, alongside the sentries and siege guns: level II adds armoured shield plates along the wall walks; level III adds heavy armour skirts round the outside of the walls and shield-emitter pylons flanking the gate road.',
    'Pathfinding round walls and gates: a unit that cannot walk straight onto its group\'s shared path (for example from inside a walled base) now plans its own way out through the gate instead of running into the wall; units re-plan as soon as a wall or a shut gate comes between them and their next waypoint instead of sliding along it; and a unit that ends up inside a wall steps back out the nearest way.',
  ]},
  {v:'20.7',by:'Keegan',name:'Octagon fortresses',date:'2026-10-31',changes:[
    'Fortresses are now octagons, so they are easy to tell apart from the rectangular HQs: eight armoured wall faces with an octagonal tower at every corner, the gate set between the two front towers, and the stepped keep on the back face. Same plating, team-colour bands and banners, and floodlights aimed out over the walls.',
    'Upgrades fit the new shape: Garrison II sentries sit on the four diagonal faces, Garrison III siege guns on the two front and two back towers, and the Field Hospital ward on the left of the courtyard. The walls, gate and courtyard follow the octagon for movement and capture, and the Fortress radius grows from 12.5 to 13.5 to fit it.']},
  {v:'20.6',by:'Keegan',name:'Walls and gates',date:'2026-10-31',changes:[
    'HQs have a new look, modelled in Blender: a massive armoured rectangle with square stepped corner towers, a tall keep at the back with your army\'s banner, barracks and vehicle hangars built into the walls, and floodlights that point out over the walls or in at the courtyard. Fortresses keep their towers but get a wider gate, team banners and bands. Both carry small accent pieces in the owner\'s army colour that change when the base changes hands.',
    'HQs and Fortresses now have solid walls. Troops can only enter and leave through the gate, whose two armoured leaves slide open (amber lamps flashing, dust kicking up) as your or your allies\' units come near and slam shut behind them.',
    'The gate only opens for the owner\'s team. Enemies have to shoot it down to get in (HQ gate 3200 HP, Fortress 2200, more with Garrison Drill), and only troops inside the walls count toward capturing the base. A downed gate is rebuilt 45 s later once the base has been quiet for 10 s. Neutral bases stay open to everyone.',
    'Upgrades restyled to match: Garrison II mounts sentry turrets on the wall walk, Garrison III puts legged siege guns with rotary cannons on the corner towers, the Field Hospital is an armoured ward in the courtyard, and the Missile Silo sits in its own blast-walled bay.',
    'Bases are a little bigger to fit the walls: Fortress radius 11 to 12.5, HQ 16 to 18. Garrison troops now spawn in the courtyard, and HQ units come out of the keep door.']},
  {v:'20.5',by:'Dawgs Enterprise',name:'Team drawings',date:'2026-10-31',changes:[
    'Draw on the map for your team: press the Draw button by the minimap (or `), then drag on the battlefield, the minimap or the full-screen map. Teammates see your strokes in your colour; hover a stroke to see who drew it. Shift+` (or right-click Draw) clears yours. Drawings fade after three minutes.',
    'Losing a battle now says LOSER.',
    'New Blender models: an AA Emplacement (an armoured drum on four legs with a 3×3 missile pod and a sensor), the aircraft carrier (haze-grey hull, dark flight deck with landing-area, catapult and elevator markings, an island with radar, close-in guns, and a team-colour band), a red board-and-batten barn with white trim, X-braced doors, a metal roof and a cupola, and a rustic clapboard farmhouse with a porch and chimney. About a third of the houses in towns use the farmhouse, and farms get a windmill whose wheel turns.',
    'The SPG is now a six-wheeled truck with an armoured cab and a long gun on a rear turntable, modelled in Blender.',
    'The heavy tank has its own Blender model: a wide hull with heavy side skirts, a big cast turret and a long gun. The light tank is now a small riveted tank with five big road wheels and a short gun. The medium tank keeps the modern tank model.',
    'Green maps grow tall Blender larches with whorls of long drooping branches.',
    'Farm fields use sharper Blender crop textures with tractor tramlines and large colour patches, and each field has its own tint, so the patchwork still reads when zoomed out.',
    'Railway turning loops are now round: a short neck from the station into a full circle. They keep clear of towns, rocks, buildings and other track, and farms and trees stay off them.',
    'Zooming out keeps your camera tilt, and the camera can move past the map edge, so zooming out at the edge no longer drags the view back up.']},
  {v:'20.4',name:'Guard and building pictures',date:'2026-10-31',changes:[
    'New order: Guard (G, or the Guard button in Orders), like Zero-K. With units selected, click one of your units (or an ally\'s): they follow it, keep station in a ring around it, a little ahead of where it\'s heading, and fight off anything that attacks it or comes close, then return to their places. Right-clicking right on a friendly unit gives the same order.',
    'Buildings now show as pictures of their own 3D models too: on the Build buttons, the base\'s building list and the building tiles, in the same style as the unit pictures.',
    'Any other order (move, attack, halt) ends guard duty. A single selected unit shows what it is guarding.',
    'Carrier battles: new gunboats guard their carrier, so they sail along with it wherever it goes and screen it. Order them elsewhere any time; AI gunboats leave their carrier when they go on the attack.']},
  {v:'20.3',name:'Unit thumbnails',date:'2026-10-31',changes:[
    'Units now show as pictures of their own 3D models, in your army\'s colour, instead of flat icons: on the Recruit and Train buttons (hotkey top left, cost bottom left, name top right), in the selection list, the training queue and the garrison list.',
    'Carrier scramble: when an enemy comes near a carrier, every plane aboard launches at once. Damaged planes get a quick patch-up to 60% health and go too, instead of sitting on deck repairing.',
    'A carrier plane you send on one strike goes back to Auto when it lands, so it keeps defending the carrier on its own (planes switched to Manual in the aircraft panel stay Manual).',
    'Selecting a single unit shows a large portrait card with its name, army, armour class, a health bar with exact numbers, and its damage, range and speed.']},
  {v:'20.2',by:'Dawgs Enterprise',name:'Balloon loops and new tanks',date:'2026-10-31',changes:[
    'The command card is wider and its build and recruit buttons are bigger, with larger icons and text.',
    'Selecting units now shows a vertical list of unit types with an icon, name and × count for each, under an "× N units selected" header. Click a type to keep only those, Shift-click to drop them.',
    'Railway lines end in teardrop balloon loops. Each train has one locomotive at the front, stops at the station at each end, then runs round the loop and heads back.',
    'Light, medium and heavy tanks use a new modern tank modelled in Blender: an angular hull and turret, six road wheels under side skirts, a long gun with a muzzle brake, sights, smoke dischargers and antennas. The light tank is a smaller version of the heavy.',
    'Press Tab for a scoreboard of every army (zones, units, kills, losses, plus income and funds for your team). Send $100, $250, $500 or $1000 to a teammate from their row.',
    'Farms are now patchwork blocks of rectangular fields with dirt tracks between them. The crop textures (ripe wheat, green rows, ploughed furrows, young shoots and stubble) were rendered in Blender.',
    'The Radar Station is a new Blender model: a white pedestal tower with a railed gallery and ladder, topped by a large turning parabolic dish.',
    'Drag with the middle mouse button to orbit the camera in any direction (Shift+middle drag pans, Home resets the view). You can zoom out far enough to see the whole map.',
    'The unit info panel in the build and recruit menus pops up after 0.5 seconds instead of 1.25.',
    'New All Military button (Ctrl+A) selects all your field units except builders, aircraft and garrison troops.']},
  {v:'20.1',name:'Air combat fixes',date:'2026-10-31',changes:[
    'Carriers launch much faster (a plane every 0.35 s instead of 1.2 s), so a deck full of ready planes clears in seconds.',
    'Scramble: when an enemy ship or aircraft comes within 180 m of a carrier, auto planes still rearming on deck cut it short and launch at once with full ammunition (badly damaged planes finish their repairs first).',
    'Planes aboard a carrier can no longer be hit or targeted: bombs and shells hit the ship, not the parked aircraft.',
    'Interceptors hit harder (65 damage per shot, was 45). Every plane has a quarter less HP: Interceptor 180 HP (was 240), Close Air Support 285 (was 380), Strategic Bomber 525 (was 700). This applies to airbases too.']},
  {v:'20.0',name:'Carrier battles',date:'2026-10-31',changes:[
    'New: carrier battles. A naval battle on the open sea with no fog of war: every army has an Aircraft Carrier, and you win by sinking the enemy carrier. Start one from the Skirmish screen (Carrier battle: 1 v 1, or 3 v 3 with two allied carriers against three).',
    'The Aircraft Carrier is a slow floating airbase with a huge health bar and five guns. It builds aircraft three times as fast as an Airbase (interceptors, close air support and bombers) and puts gunboats in the water beside it, all by itself.',
    'Carrier planes launch off the bow, fly their own missions (fighters guard the fleet, strike jets hunt enemy boats and the carrier, bombers go for the enemy carrier) and land back aboard to rearm. Ten park on the deck; the rest wait below. Select them and right-click an enemy to send them yourself.',
    'Every carrier\'s hull strength shows in a bar above the command bar. A carrier that sinks takes the planes on its deck with it; those in the air ditch when their fuel runs out.',
    'Campaign: the Dawgs Sector is now the Dawgs Ocean. The planets are continents on a sea chart, the space fleets are aircraft carriers sailing the sea lanes, and the moon battles are gone: where an invasion meets a carrier, the battle is fought at sea, carrier against carrier. Win it and the invasion fails (defending) or the continent is yours (attacking).']},
  {v:'19.5',by:'Keegan',name:'Train at buildings',date:'2026-10-31',changes:[
    'A base\'s Recruit tab now only raises Construction Rovers. Military units are trained at their buildings: click a Barracks, Motor Pool, Foundry, Helipad or Dockyard (on the map, or from the new Train at row in the Recruit tab) and train from its card.',
    'A unit trained from a building comes out of that building, not just the first one of its kind at the base.',
    'Unit hotkeys (Z, X, C, V, B…) work while the building that trains them is open, and say which building you need otherwise. E still raises a Construction Rover from the deploy base.',
    'Every building has its own small icon (a quonset hut for the Barracks, a garage for the Motor Pool, a gun works for the Foundry, a marked pad for the Helipad, an anchor for the Dockyard and so on) in the Build menu, the base\'s building list and the Train at row, in place of the old letters.',
  ]},
  {v:'19.4',by:'Keegan',name:'Iron citadels',date:'2026-10-31',changes:[
    'Fortresses have a new look, built in Blender: plated olive armour walls with sloped bases and light strips, four octagonal corner towers with antennas and red beacons, a stepped keep at the back with lit hangar bays, a tunnel gate with a half-raised blast door facing the approach road, and a courtyard with a landing pad, ramps, bunkers and supply crates. The owner\'s flag now flies from the keep.']},
  {v:'19.3',by:'Keegan',name:'Units roll out',date:'2026-10-31',changes:[
    'Recruiting takes time now: each unit trains for half its build time (a rifleman about 4.5 s, a medium tank 17 s, a heavy tank 25 s, the airship 45 s). A base trains one unit at a time per exit, up to 6 in its queue; the Recruit tab shows the queue with progress bars, and clicking a queued unit cancels it for a full refund. A base that is lost refunds its queue.',
    'Units come out Halo Wars style: troops walk out of the Barracks and vehicles drive out of the Motor Pool or Foundry as a lit roll-up door opens; helicopters (and the airship) rise up a shaft as the helipad\'s doors slide open; at your HQ, anything without its own building comes out of the keep\'s great door; elsewhere a lift hatch opens just outside the gate with warning lamps and steam. Units the buildings make by themselves come out the same way.',
    'A base can only recruit what its buildings train: riflemen, machine gunners and Construction Rovers anywhere, but rocketeers need a Barracks, vehicles a Motor Pool, artillery a Foundry and helicopters a Helipad at that base. The base type still caps the roster, so only Fortresses and your HQ can field everything.',
    'The Barracks has a proper entry porch with a door, and the Foundry a vehicle door.',
    'Garrison troops keep their pennant for life, now in their army colour, even after they leave the base.',
    'Demolish moved to the bottom-left corner of the Building tab, away from the buttons you use all the time.',
  ]},
  {v:'19.2',by:'Dawgs Enterprise',name:'Steam trains',date:'2026-10-31',changes:[
    'The trains are now steam trains modelled in Blender: a black locomotive with a round smokebox door, tall chimney, steam dome, brass boiler bands and lamps, big driving wheels with coupling rods, a red buffer beam, a cab and a coal bunker, pulling red passenger carriages with a cream waistline, rows of windows and a rounded roof.',
    'The leading engine puffs steam from its chimney while the train is moving.']},
  {v:'19.1',by:'Dawgs Enterprise',name:'Rename your bases',date:'2026-10-31',changes:[
    'You can rename any base you own: select it, open the Base tab and press Rename, type a name (up to 24 characters) and press Enter. The new name shows on the map, the minimap, the T overview and in the log, and in multiplayer every player sees it. A captured base keeps the name its last owner gave it.']},
  {v:'19.0',by:'Keegan',name:'ICBM silo, field hospital',date:'2026-10-31',changes:[
    'Ballistic missiles are now an endgame weapon: an HQ needs a Missile Silo, a Base Upgrade ($1800, 90 s). It goes up behind scaffolding and sparks, then sits in the HQ as a concrete collar with hazard stripes and two blast doors. Each silo builds one missile every 3 minutes (up to 2). The AI builds silos too, late and only when rich.',
    'Launch: the blast doors swing open, steam bursts out and the white ICBM rises slowly out of the shaft on its flame, then picks up speed along its arc until it races down on the target. The impact countdown starts at the launch.',
    'Unit health bars grow as you zoom in, up to about two and a half times their size up close.',
    'The Field Hospital upgrade now builds a proper field hospital beside the base: an olive canvas hangar with beds under strip lights, concrete pylons with red-cross panels, a ward module, medical crates and a floodlight.',
    'A healing unit glows with a soft pale aura and a ring beneath it, and shows a red cross beside its health bar.',
    'Garrison troops carry a tiny yellow pennant to the right of their health bar, so you can tell them apart from units you trained.',
    'Rest the pointer on a unit in a Recruit or training list for a moment and a card opens with its role, health, damage, DPS, range, speed, build time and what it is strong and weak against.',
  ]},
  {v:'18.9',by:'Dawgs Enterprise',name:'Crane rover',date:'2026-10-31',changes:[
    'The Construction Rover is now a five-axle all-terrain mobile crane, modelled in Blender: a long chassis in the army colour on ten big tyres, a low driver cab with a sloped windscreen, red/white warning plates and beacons, a turntable with counterweight and operator cab, and a yellow three-section telescopic boom with a hook block.',
    'On the road the boom lies forward over the cab; while building it swings round and lifts, dipping as it works.']},
  {v:'18.8',by:'Dawgs Enterprise',name:'Rover Build tab only',date:'2026-10-31',changes:[
    'Selecting only Construction Rovers now shows just the Build tab: the Orders tab is gone for them. H still halts a rover, and a rover selected along with other units still shows Build and Orders.']},
  {v:'18.7',by:'Dawgs Enterprise',name:'Blender water, vehicles and troops',date:'2026-10-31',changes:[
    'New sea surface on every map: a wave normal map rendered in Blender (a long swell with choppy, wind-blown crests) replaces the old ripple pattern, softer and less repetitive.',
    'Tanks, trucks, cars, trains, freighters and every other vehicle wear a Blender-rendered weathered-paint texture: panel seams, grime streaks, chipped paint and rust spots, over their army colour.',
    'Riflemen, machine gunners and rocketeers are glossier moulded plastic with a Blender-rendered cloth texture: folds, a fine weave and specks of mud.']},
  {v:'18.6',by:'Keegan',name:'Garrisons that grow',date:'2026-10-31',changes:[
    'A base garrisons only what it can actually make: riflemen and machine gunners, plus whatever its finished military buildings turn out (a Fortress with a Motor Pool garrisons Technicals, an Airbase without one no longer turns out AA trucks).',
    'Garrisons start thin and cheap: half the old size, and nothing dearer than $50. Garrison Drill II ($200) raises it to three quarters and allows units up to $135 (Technicals, Light Tanks, AA vehicles); Drill III ($380) restores the full garrison with anything the base\'s buildings make. Each level also replaces losses faster; dearer troops take longer to raise.',
    'Drill upgrades now fortify the base itself: Drill II adds sandbag breastworks, two bunkers, banner poles and floodlights; Drill III adds concrete bastions with gun slits, a ring of tank traps and gilded gate arches. A Field Hospital pitches red-cross tents and a landing cross. Both go up behind scaffolding with sparks flying.',
    'Construction Rovers: every base can now raise one (shown as 1/1 on the button), and an HQ two (2/2), from its Recruit tab.',
    'Base upgrades (Garrison Drill, Field Hospital) have their own Base Upgrades tab, and each shows a progress bar while it goes in. The Base tab keeps zoom and rally points.',
    'Cleaner base panel: coloured chips for upgrades (blue: Drill level, Radar, Watchtower), bonuses (green: Field Hospital, Port trade) and problems (red: under attack); tiles for Defence, Garrison (with the next unit and a timer bar), Income (with the bonus from buildings in green) and Buildings (with rover slots); the unit types the garrison can raise and what the next Drill brings. Upgraded buildings are outlined in blue.',
  ]},
  {v:'18.5',by:'Dawgs Enterprise',name:'Team squares on health bars',date:'2026-10-31',changes:[
    'Every unit health bar now has a small square in its army colour to the left of it, so you can tell whose unit it is at a glance (the healing cross moved a little further left).']},
  {v:'18.4',by:'Dawgs Enterprise',name:'Cleaner command card',date:'2026-10-31',changes:[
    'The yellow build ring now lies on the ground, following hills and slopes, so terrain no longer hides parts of it.',
    'Clicking a fortification (Pillbox, Flamethrower or AA Emplacement) draws a white ring on the ground showing its range.',
    'Tan, grey and white are gone as army colours: white now only means an unclaimed base. The Directorate is brown, the Northern Pact magenta and the Frost Wardens sky blue; new Magenta, Sky and Mint colours keep sixteen to choose from.',
    'Selecting a group of units no longer shows a Recruit tab: just Orders (or Build and Orders with a Construction Rover).',
    'Clicking a base opens Recruit (and Base): there is no Build tab any more. Clicking one of its buildings opens that building\'s card (upgrade, demolish, train).']},
  {v:'18.3',by:'Dawgs Enterprise',name:'Army rework',date:'2026-10-31',changes:[
    'Barracks now train Rocketeers too (riflemen, machine gunners, rocketeers). The Armory is gone.',
    'The Tank Works is gone: the Motor Pool now builds Technicals, all three tanks and both anti-air vehicles (medium and heavy tanks and the Heavy Anti-Air Vehicle only at Fortresses and HQs). The SPG moved to the Artillery Foundry, which now builds SPGs and Howitzers.',
    'Renamed: the Flak Truck is now the Light Anti-Air Vehicle (Shift+T) and Rocket AA is the Heavy Anti-Air Vehicle (R).',
    'The Helipad builds two helicopters: the new Light Helicopter (fast, cheap, door gun; Shift+U) and the Heavy Helicopter (the rocket gunship, a little tougher; U).',
    'The Heavy Airship is now a mega unit: armies no longer start with one. Order it at a base with a finished Helipad ($1400, 8 manpower), one per army at a time. The AI orders one too once it has a Helipad and money to spare.',
    'The Field Hospital is no longer a building: it is a base upgrade in the Base tab ($140, 20 s). It triples healing, widens its reach and repairs vehicles, as before.',
    'New defence: the Flamethrower Emplacement (FORT, $110). It blows a jet of fire at enemies who come close: deadly to infantry, scorching to vehicles, useless against aircraft.']},
  {v:'18.2',by:'Keegan',name:'New interceptor and destructible buildings',date:'2026-10-31',changes:[
    'The Interceptor is a new stealth fighter: long chined nose, cranked delta wing and sawtooth tail, in grey-and-white splinter camouflage. Your army colour shows only on the wingtips, the canted fins and a band at the nose.',
    'Every building can now be targeted and destroyed. When one falls it lurches and slumps into the ground while chunks of concrete and timber fly off, bounce and settle. Bigger and upgraded buildings take more punishment; units only shoot buildings when nothing that fights back is near.',
    'Each base shows a garrison bar under its name: troops alive out of its garrison size and how far along the next replacement is. The same bar is in the base panel.',
    'New line above the title on the main menu: "They were only friends. Then the world pushed back. Now the Dawgs rise together, and they will not kneel."',
    'Buildings being built or upgraded show a labelled progress bar above them (blue for upgrades).',
    'The menus always open on Main theme, and every match starts on Battle Music 2 (if they are ticked in the Music rotation).',
    'Jet aircraft show engine flames (with an afterburner kick on take-off), and every aircraft draws vapour trails from its wingtips while flying.',
  ]},
  {v:'18.1',by:'Dawgs Enterprise',name:'Your bases',date:'2026-10-31',changes:[
    'New: press T for a full-screen list of every base you hold, with its garrison, defences, income, production progress and each building\'s status, plus totals for your whole army. "Go to" jumps the camera there. T or Esc closes it. The Flak Truck hotkey moved to Shift+T.',
    'Base labels: an owned base shows its owner\'s colour square left of its name, all the text above bases is a little larger, and the type/owner line and the DEPLOY marker sit on dark plates so they\'re easy to read.',
    'In the battle setup and the multiplayer lobby, colours another army already wears are crossed out with an X and can\'t be picked.',
    'Enemy health bars are red. Yours and your allies\' still go green, amber, red as they take damage.']},
  {v:'18.0',by:'Dawgs Enterprise',name:'Blender ground, surrender, loading',date:'2026-10-31',changes:[
    'New high-detail ground textures rendered in Blender: grass, beach sand, cracked rock and pebbly soil on green maps, wind-rippled dunes in the desert and drifted snow in the arctic. They tile seamlessly, blend into each other across the land, and are mixed at two scales so the repeat doesn\'t show.',
    'Surrender: press Esc and pick Surrender (click twice to confirm). In multiplayer it is a vote: everyone still in the battle sees the count, and the battle ends in defeat only when every player has voted yes. Votes can be withdrawn.',
    'Multiplayer battles now open on a loading screen with a progress bar at the bottom. It stays up until this screen has heard from every player, and the planning countdown waits for it.',
    'The Construction Rover is drawn about 50% larger and has a yellow hammer badge beside its health bar.']},
  {v:'17.9',by:'Dawgs Enterprise',name:'AI difficulty',date:'2026-10-30',changes:[
    'Every AI army in the battle setup and the multiplayer lobby now has its own difficulty: Easy, Normal or Hard. It sets how aggressive that army is.',
    'Easy: slow to attack (first offensive about three times later), at most 2 offensives at once, never strips its garrisons, and earns less. Normal: attacks a bit less often, up to 4 offensives, pulls 30% of its garrisons. Hard: the full Total war doctrine from v17.7.',
    'New AI armies start on Normal. Campaign battles keep the Hard doctrine, and the tutorial AI stays on Easy.']},
  {v:'17.8',by:'Dawgs Enterprise',name:'Chaos Isles',date:'2026-10-30',changes:[
    'New map, Chaos Isles: up to 16 armies on a scatter of islands rolled fresh for every battle, with random causeways, lakes, ridges, base mix and biome (green, desert or arctic). Every army starts on a random shore, so allies can land far apart.',
    'Picking Chaos Isles sets up an 8v8 team battle: fifteen AI armies, seven on your side and eight against you. In a multiplayer lobby it fills up to sixteen and splits everyone into two teams. Everything stays editable.',
    'Eight more AI armies and six more colours, so sixteen armies can all look different. With many armies each one fields a smaller force so the battle stays smooth, and the army list on the right scrolls.',
    'In the battle setup and the multiplayer lobby, AI armies are now listed as Friendly AI 1, 2… (on your team) and Enemy AI 1, 2…, and keep those names in the battle.']},
  {v:'17.7',by:'Unrecorded',name:'Total war',date:'2026-10-30',changes:[
    'The AI armies are far more aggressive, even when it costs them: their first attack comes within about half a minute, new attacks follow every 10 to 20 seconds, up to 8 at once, and they go in with whatever they have instead of saving up.',
    'AI offensives pull up to 60% of their bases\' garrisons along, and an attack that takes its target leaves one soldier behind and marches straight on to the next. They underrate defences, build less, and keep their airships fighting until badly damaged.',
    'The AI goes after human players much more (and the early grace period around your HQ is much shorter), and fires its missiles at smaller targets.',
    'Ballistic missiles now end in a towering mushroom cloud: a flash, a ground shockwave, a fireball that climbs on a smoke stem and rolls out into a cap, then cools to grey and drifts off. It can be seen through the fog.',
    'Every missile launch sounds a wailing emergency siren (two wails when it\'s coming for you).',
    'New Alerts volume slider in Settings and the pause menu, for sirens, the air raid alarm and pings (separate from the music and its mute).',
    'Fixed: moving the Interface size slider also changed the music volume.',
    'The tutorial AI stays gentle: it skips the reckless tactics.']},
  {v:'17.6',by:'Dawgs Enterprise',name:'Rover command card',date:'2026-10-30',changes:[
    'Selecting a Construction Rover now always opens its command card on the Build tab, even alongside other units.',
    'A rover\'s Orders tab only has Halt: no fight-move or stances, since rovers don\'t fight. F does nothing with only rovers selected.']},
  {v:'17.5',by:'Dawgs Enterprise',name:'Countryside',date:'2026-10-30',changes:[
    'New look for the land, inspired by the countryside of classic WWII strategy games: a muted, sun-dried palette with broad meadows, scuffed earth, grass and pebble detail in the ground.',
    'Beaches have a ragged sand line, darker wet sand at the water and pale surf in the shallows. The sea is a deeper, more natural blue.',
    'Roads are packed-dirt country roads with wheel ruts and a grassy crown that fade into the verge. Railways sit on a grey ballast bed with closer sleepers. Worn footpaths lead from farmsteads to the nearest road.',
    'Fields are bounded on all sides by dry-stone walls or lumpy hedgerows, with a gap for the gate.',
    'Green maps grow Mediterranean trees: tall cypresses, umbrella pines, silvery olives and round oaks, with shrubs around them. Desert and arctic maps keep their own plants, and their roads, paths and walls match the biome.']},
  {v:'17.4',by:'Dawgs Enterprise',name:'Tutorial refresh',date:'2026-10-30',changes:[
    'The tutorial has a new step on the Construction Rover: select your rover before the build step, which now covers placing, helping, NEEDS A ROVER and upgrading buildings.',
    'The tutorial now covers the newer features: the M full-screen map, team pings, health bars, move arrows, CAPTURING in the bar, the sorted Recruit tab and training from buildings, the ✈ airbase mark, garrison limits and Garrison Drill, Rally all sending every unit, stances, the red ! attack markers, Radar Stations, Shift+M to mute and the planning countdown in other battles.']},
  {v:'17.3',by:'Unrecorded',name:'Rejoin battles',date:'2026-10-30',changes:[
    'Multiplayer: a player who drops out of a battle (closed tab, reload, lost connection) can rejoin and command their own army again. Open Multiplayer: your battle shows at the top with a Rejoin button.',
    'Rejoining replays the battle so far at top speed ("catching up" on screen), then hands your army back a couple of seconds later. Your army stood idle while you were away.',
    'A screen that loses its connection for more than a few seconds rejoins by itself when it comes back.',
    'A battle can be rejoined as long as at least one other player is still in it.']},
  {v:'17.2',by:'Dawgs Enterprise',name:'New tagline',date:'2026-10-30',changes:[
    'The line under the Dawgs Uprising title on the main menu now reads "War never changes."']},
  {v:'17.1',by:'Dawgs Enterprise',name:'Map view and biomes',date:'2026-10-30',changes:[
    'Selected units now show a faint dashed arrow to where they are heading: your colour for a move, gold for a fight-move, red to an attack target.',
    'A base being captured shows CAPTURING and the percentage inside its progress bar under the name.',
    'M now opens a full-screen map: scroll to zoom, drag to pan, click to jump the camera there, right-click to send selected units, M or Esc to close. Mute music moved to Shift+M.',
    'New biomes: Long Fang and Ember Isles are deserts with cactus, scrub and beach palms. Brine Archipelago and Thornridge are arctic, with snow, snowy pines, a ring of glaciers round the edge and icebergs and floes in open water. The maps play the same as before.',
    'In a team battle the Zones held counter becomes Team zones and counts your whole team, with your own count after it.',
    'The changelog shows who asked for each change next to the version number.']},
  {v:'17.0',by:'Unrecorded',name:'Bigger battlefields',date:'2026-10-30',changes:[
    'Every map is 25% larger: bases sit further apart (they keep their size), and islands, hills and seas grow with them. Balance between starts is unchanged; Ports keep their coves.',
    'Units are drawn 15% smaller and base buildings smaller again, for more open ground.',
    'The Recruit tab is sorted into Infantry, Wheeled, Tracked, Air, Aircraft and Naval (only the ones the base fields), cheapest first.',
    'Every unit now shows a small health bar. Turn it off in Settings to see bars only on selected or damaged units.',
    'Garrisons are a hard limit: a base keeps at most its garrison size of its own troops alive, wherever you send them, and only replaces one when it dies. The trickle is slower at first.',
    'New in the Base tab: Garrison Drill II and III ($150, $260) speed up replacements. While it goes in, the base is wrapped in scaffolding and sparks; finished, it gains banner poles and floodlights, then gate arches with gilded finials.',
    'Buildings being upgraded throw sparks and dust while the work goes on.',
  ]},
  {v:'16.9',by:'Unrecorded',name:'Radar',date:'2026-10-30',changes:[
    'New building: Radar Station (FORT, $150, built by a rover). With fog of war on, every enemy unit within 140 m (180 m upgraded) shows as a pulsing red blip on the map and minimap, through the fog. Blips drift a little and do not say what the unit is: send someone to look.',
    'Radar range shows as a dashed green circle on the minimap. A bombed station stops sweeping until it is repaired.',
    'The AI builds radar too and reacts to radar contacts (incoming attacks, enemy aircraft, missile targets), but still has to see a base to know its defences.',
    'New track in the Music rotation: Battle Music 2. Untick it in Settings to skip it.',
    'The rover Build tab is sorted into Military, Economy and Fortification, cheapest first.',
    'Click any of your buildings on the map to select it straight away. Barracks, tank works and the other production buildings can train their units right from the command card.',
    'Pings play a soft chime instead of the loud alarm.',
    'Little cargo ships now ply shipping lanes between the Ports on each sea, lying at each berth a while before sailing back.',
  ]},
  {v:'16.8',by:'Dawgs Enterprise',name:'Rally flags and alerts',date:'2026-10-30',changes:[
    'Rally All now sends every newly produced unit to the flag, including the ones a base used to keep back to refill its garrison. A base with its own rally point still uses that one. Construction Rovers stay home to build, and aircraft keep flying from their airbase.',
    'Airbase names on the map and in base panels now show a small plane symbol, like the anchor on port towns.',
    'Small flashing "!" markers now appear on the map and minimap wherever your units or bases are under attack.',
    'Map pings now take the colour of the army that pinged, on the minimap and in the beacon.']},
  {v:'16.7',by:'Unrecorded',name:'Construction rovers',date:'2026-10-30',changes:[
    'No more fixed build pads. Buildings are put up by Construction Rovers (recruit at an HQ with E, up to 3; every army starts with one). Select a rover, open its Build tab, pick a building, move its hologram anywhere inside the base\'s yellow ring, turn it with the mouse wheel and click to build.',
    'A rover has to stay at the site while it builds, swinging its crane in a shower of sparks. Several rovers on one site build faster. Right-click a site with rovers selected to send them to help. Sites without a rover wait, marked NEEDS A ROVER.',
    'Each base holds a set number of buildings of any kind (its old pad count). Clicking a base lists its buildings for upgrading or demolishing.',
    'The AI armies use rovers too and build on the best spots around their bases.',
    'Roads and railways are narrower, roads keep off the railway lines, and cars, trucks and trains drive more slowly. Farms and trees now stay outside the construction rings.',
    'The minimap sits in the bottom-left corner. Its new Ping button (or I) marks a spot for your whole team with a beacon and an alert.',
    'Fog of war now binds the AI too: armies only react to what their own team can see. Enemy buildings and base defences are remembered from when they were last seen.',
    'Each unit type has its own view range for the fog: aircraft see furthest (interceptors 80 m), then the airship, helicopters, AA crews and Technical scouts; infantry and heavy armour the least.',
    'New building: Watchtower (FORT, $80). It lifts the fog 85 m around it, more once upgraded.',
  ]},
  {v:'16.6',by:'Dawgs Enterprise',name:'Planning phase',date:'2026-10-30',changes:[
    'Every battle now opens with a 15-second planning countdown at the top of the screen. The battle holds still while it runs: select units, give move orders, recruit, queue buildings and set rally points, and it all takes effect when the timer reaches zero. "Start now" skips the wait.',
    'In multiplayer every screen counts down on its own and the battle starts when the last player is done (or presses Start now). The tutorial has no countdown.']},
  {v:'16.5',by:'Unrecorded',name:'Roads, rails and scale',date:'2026-10-30',changes:[
    'Roads now link every base on each landmass, routed around hills, other bases, build pads and airfields. Cars and trucks drive along them.',
    'Railways join HQs and Towns, with a small station at each end and push-pull trains running back and forth. Traffic is scenery only and pauses with the game.',
    'Infantry are drawn smaller and tanks a little larger, so a Light Tank now clearly outsizes a rifleman.',
    'Base buildings, pad buildings and farmsteads are drawn 15% smaller for more open ground between bases. Capture rings and gameplay are unchanged.',
  ]},
  {v:'16.4',by:'Unrecorded',name:'Bigger interface',date:'2026-10-30',changes:[
    'The battle interface is 15% larger by default, and Settings has a new Interface size slider (90% to 150%).',
    'Command card buttons are taller so names and costs are no longer clipped.',
    'Fixed: with What\'s changed open, the main menu can scroll back to the top, and the notes scroll in their own box.',
  ]},
  {v:'16.3',by:'Dawgs Enterprise',name:'Crown of Eight',date:'2026-10-30',changes:[
    'New large map, Crown of Eight, for up to 8 armies: eight home islands ring an inland sea around a fortified central island, 45 bases in all. Every start is an exact mirror image of the others: an HQ, a Town and an Airbase at home, a causeway to a harbour Town (a Port) on the central island, and a Fortress on each ring crossing shared with a neighbour. The middle holds Crown Airfield and four Citadels.',
    'Two new AI armies, so eight armies can all be different: Violet Syndicate (SPGs, howitzers and helicopters; goes for Ports and Airbases) and Jade Watch (dug-in infantry, rockets and flak; holds Fortresses). Both also appear as campaign enemies.',
    'With 7 or 8 armies, each army has a smaller unit cap (60% at 8) so the battle stays smooth.',
    'Multiplayer lobbies: each player now picks their own team, and everyone (the host too) must press Ready before the host can start. When the host changes the map, mode, fog or AI armies, everyone readies up again.']},
  {v:'16.2',by:'Unrecorded',name:'Command bar',date:'2026-10-30',changes:[
    'New bottom command bar in the classic RTS layout: minimap on the left, your selection in the middle, a command card on the right.',
    'Selected units show as portraits with health bars: click one to pick it, Shift-click to drop it, Ctrl-click for every unit of that type. Large selections group by type.',
    'Unit stances in the Orders tab: Aggressive (the default), Hold ground (fire at what is in range, never move off) and Return fire (only shoot back at whoever is shooting them).',
    'The Recruit tab lists only what the chosen base can field, and a line under it says where to get the rest (for example Heavy Tanks at a Fortress or HQ, boats after building a Dockyard).',
    'No more separate base view: click one of your bases and its build pads appear in the bar, with the Build tab for the selected pad (build, upgrade, demolish, hangar output). Double-click or G still zooms in. Recruit and Base (rally) tabs sit beside it.',
    'Missile, Rally all, Aircraft and auto-garrison stay along the bottom of the card at all times.',
  ]},
  {v:'16.1',by:'Unrecorded',name:'Airports, farms and harbours',date:'2026-10-30',changes:[
    'Airbases are laid out like a real airport diagram: a runway almost twice as long with threshold bars, runway numbers and aiming marks, a parallel taxiway with three links, an apron with lead-in lines, the terminal, two hangars, a fuel farm and a control tower across the runway. Each runway is turned to the flattest open line through its base.',
    'Planes now taxi along the taxiway to the runway end and back to their stand instead of cutting across the grass.',
    'Coastal Towns, Fortresses and HQs are built around a cove that cuts in beside them, with quays down each side, wooden piers with moored boats, a lighthouse on the point and a tall red-and-white gantry crane, so ports are easy to spot.',
    'Farms with fields, farmhouses, barns and silos surround towns and capitals; fortresses get just a field and a shed.',
    'Build pads now sit on levelled ground so their plates no longer clip into slopes.',
  ]},
  {v:'16.0',by:'Dawgs Enterprise',name:'Multiplayer',date:'2026-10-30',changes:[
    'New Multiplayer option on the main menu. Create a lobby, and anyone else who has this page open can join it from the Multiplayer screen. The host picks the map, Free for all or Team battle, fog of war, teams and extra AI armies; each player picks their own colour.',
    'Battles stay in step on every screen: only commands are sent, and every machine runs the same battle. If a player leaves, their army stands idle and the battle goes on. A player whose HQ falls is out but can keep watching. There is no pausing or speed change in multiplayer.']},
  {v:'15.7',by:'Unrecorded',name:'Main theme',date:'2026-10-30',changes:[
    'New main theme music (from the project file "main menu music"). It is the first track in the Music rotation, so it now plays by default on the menus and in battle. The drum march is still in the rotation: untick either track in Settings, or press Next track.',
    'Fixed: in the campaign, a bomber wing shot down over a defended planet was not removed and could fly again.']},
  {v:'15.6',by:'Unrecorded',name:'Balanced maps',date:'2026-10-30',changes:[
    'All eight battle maps were rebuilt so every HQ starts with a fair share: similar numbers of Towns, Fortresses, Airbases and Ports nearby, equal distances to the first expansions, and a contested middle.',
    'Every HQ on a map is now equally placed for the sea: either all HQs are Ports or none are, and each army has a Port within similar reach.',
    'Ember Isles is now four equal islands in a loop around a central airbase isle. Coral Ring gets back the fortified isle at its heart.',
    'Build plots follow the ground like a real settlement: Towns line streets leaving their wall gaps, Ports string along the waterfront, Fortresses keep a tight ring with an approach road, Airbases line the apron and runway ends, and HQs spread along their gate avenues. Streets are drawn on the ground and every plot is levelled.',
    'Music rotation in Settings: tick or untick each track, skip to the next one, and add your own audio files (kept in your browser only).']},
  {v:'15.5',by:'Dawgs Enterprise',name:'Tutorial',date:'2026-10-30',changes:[
    'New Tutorial on the main menu: a guided 1v1 against the Directorate on Training Grounds, a small island with four forts. A coach panel walks through the camera, selecting, moving, capturing, recruiting, money, building, rally points, fighting and fog of war, ticking off each goal as you do it. The enemy holds back until the last step, then attacks at a gentler pace than in Skirmish.',
    'Fog of war is now on by default in Skirmish.']},
  {v:'15.4',by:'Dawgs Enterprise',name:'Fog of war',date:'2026-10-30',changes:[
    'New "Fog of war" checkbox on the Skirmish setup screen (off by default). With it on, enemy units are hidden unless they are inside the view circle of one of your team\'s units or bases, and the map outside those circles is darkened.',
    'Allied units on your team are always visible and share their vision with you.']},
  {v:'15.3',by:'Dawgs Enterprise',name:'Dawgs Uprising',date:'2026-10-30',changes:[
    'The game is renamed Dawgs Uprising. Every place the old name appeared now says Dawgs: the title, the HUD brand, the home map, the campaign sector and its messages.']},
  {v:'15.2',by:'Dawgs Enterprise',name:'Battle setup',date:'2026-10-30',changes:[
    'Skirmish setup: click the colour square beside any army (yours or the AI) to pick its colour. Picking a colour another army has swaps the two.',
    'The AI-army counter at the top is gone. Use "+ Add AI Player" under the list, and the × on each AI row to remove it.',
    'Map cards show only the name, number of zones and how many armies fit. Descriptions and the base-type line were removed.',
    'The main menu fills the whole screen and no longer shows a horizontal scroll bar.',
    'This changelog was added to the main menu.']},
  {v:'15.1',by:'Unrecorded',name:'Base types',date:'2026-10-30',changes:['Earlier version. Its changes were not logged.']},
];
document.getElementById('chlogBody').innerHTML=CHANGELOG.map(e=>`<h4>v${e.v} <span class="chBy">· ${e.by||'Unrecorded'}</span> · ${e.name} · ${e.date}</h4><ul>${e.changes.map(c=>`<li>${c}</li>`).join('')}</ul>`).join('');
document.getElementById('verTag').innerHTML=`<b>v${GAME_VERSION.number}</b> · ${GAME_VERSION.name} · ${GAME_VERSION.date}`;
// ================= CONQUEST CAMPAIGN: islands, fleets, turns =================
const CAMPAIGN_NODES=[
  {map:'dawgs',x:.08,y:.56,capital:0},{map:'coral',x:.25,y:.2},{map:'fang',x:.27,y:.84},{map:'delta',x:.46,y:.5},
  {map:'brine',x:.63,y:.18},{map:'thorn',x:.64,y:.82},{map:'ember',x:.8,y:.4},{map:'twinreach',x:.93,y:.68,capital:1}];
const LANES=[[0,1],[0,2],[1,3],[2,3],[1,4],[3,4],[3,5],[2,5],[3,6],[4,6],[5,6],[6,7],[5,7]];
const C_BAL=SIM.BALANCE.campaign,BONUSES=C_BAL.bonuses,FLEET_COST=C_BAL.fleetCost,MAX_FLEETS=C_BAL.maxFleets;
// a bombed planet (bombed[i] > current turn) pays its owner nothing at this turn's income step
// what a planet's bases are worth on the star chart
function planetStats(i){const m=MAPS[CAMPAIGN_NODES[i].map],x=m.mix;
  return {mix:x,bases:m.zones.length,income:C_BAL.planetBase+(CAMPAIGN_NODES[i].capital!=null?C_BAL.capitalBonus:0)+x.town*C_BAL.perTown+x.port*C_BAL.perPort,
    defence:x.fortress*C_BAL.fortressDefence,intercept:x.airbase*C_BAL.airbaseIntercept};}
function campIncome(c,side){return c.owner.reduce((s,o,i)=>s+(o===side&&!(c.bombed&&c.bombed[i]>c.turn)?planetStats(i).income:0),0);}
const W_BAL=SIM.BALANCE.campaign.bomberWing;
// jumps from the nearest planet owned by `side`
function jumpsFrom(c,side,node){const dist=new Map(),q=[];c.owner.forEach((o,i)=>{if(o===side){dist.set(i,0);q.push(i);}});
  while(q.length){const n=q.shift();for(const k of adjacent(n))if(!dist.has(k)){dist.set(k,dist.get(n)+1);q.push(k);}}return dist.has(node)?dist.get(node):99;}
function raidTargets(c,side){return c.owner.map((o,i)=>i).filter(i=>c.owner[i]!==side&&jumpsFrom(c,side,i)<=W_BAL.reach);}
const bombedNow=(c,i)=>!!(c.bombed&&c.bombed[i]>=c.turn);
function adjacent(i){return LANES.filter(l=>l[0]===i||l[1]===i).map(l=>l[0]===i?l[1]:l[0]);}
function newCampaign(enemyP){
  return {v:1,turn:1,enemyP,credits:[C_BAL.startCredits,C_BAL.startCredits],owner:[0,0,0,1,1,1,1,1],
    fleets:[{id:1,side:0,node:0,moved:false},{id:2,side:1,node:7,moved:false}],nextFleet:3,
    bonuses:[[],[]],wings:[],nextWing:1,bombed:{},log:['The campaign begins. Your fleet stands anchored off Dawgs.'],queue:[],pending:null,over:null};
}
// auto-resolve odds for the attacker
function attackOdds(c,atkSide,node,bonus){
  let p=.5;
  if(c.fleets.some(f=>f.side!==atkSide&&f.node===node))p-=C_BAL.moonAdvantage.autoResolveBonus; // a defending fleet in orbit
  if(CAMPAIGN_NODES[node].capital!=null)p-=.12;
  p-=planetStats(node).defence;   // the planet's Fortresses
  if(bonus)p+=.12;
  if(c.bombed&&c.bombed[node]>=c.turn)p+=.1;   // defenders were bombed
  const atkIsl=c.owner.filter(o=>o===atkSide).length,defIsl=c.owner.length-atkIsl;
  p+=(atkIsl-defIsl)*.025;
  return Math.max(.12,Math.min(.88,p));
}
// BFS: next step from a node toward the nearest island owned by `side`
function stepToward(from,side,owner){
  const prev=new Map([[from,-1]]),q=[from];
  while(q.length){const n=q.shift();if(owner[n]===side&&n!==from){let s=n;while(prev.get(s)!==from)s=prev.get(s);return s;}
    for(const m of adjacent(n))if(!prev.has(m)){prev.set(m,n);q.push(m);}}
  return -1;
}

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
// ---------- music: procedural military drum march (Web Audio) ----------
const Music=(()=>{
  let snBus=null,lowBus=null,hiBus=null,ctx=null,master=null,noise=null,timer=null,next=0,step=0,bar=0,vol=.5,muted=false;
  try{const v=parseFloat(localStorage.getItem('ventora.vol'));if(!isNaN(v))vol=v;muted=localStorage.getItem('ventora.mute')==='1';}catch(e){}
  // alerts (sirens, raid alarm, pings) have their own volume, separate from the music and its mute
  let alertVol=.7;try{const v=parseFloat(localStorage.getItem('dawgs.alertVol'));if(!isNaN(v))alertVol=Math.max(0,Math.min(1,v));}catch(e){}
  let unitVol=.6;try{const v=parseFloat(localStorage.getItem('dawgs.unitVol'));if(!isNaN(v))unitVol=Math.max(0,Math.min(1,v));}catch(e){}
  // the movement sound bed: six synthesised loops (track rumble and clatter, wheeled engines and tyres, rotor slap, jet roar, boots),
  // each faded to how much of that is moving on screen. It falls silent by itself if nothing updates it (paused, menus, hidden tab).
  let outBus=null,eng=null;
  // (v25.65, Keegan) RECORDED SOUND BANK: CC0 clips in sfx/ (sources and licences in sfx/credits.json) replace the synthesised
  // placeholders. Each sound keeps its synth version as a fallback until its clips have loaded (and if a file is missing).
  const SB={rifle:['w_rifle',5],sniper:['w_sniper',3],mg:['w_mg',5],hmg:['w_hmg',4],burst:['w_burst',3],shot:['w_shot',3],pistol:['w_pistol',3],
    cannon:['w_cannon',5],cannonbig:['w_cannonbig',0],rocket:['w_rocket',2],sam:['w_sam',0],node:['w_node',2],rrifle:['r_rifle',0],rpump:['r_pump',0],rgen:['r_gen',0],
    nuke:['x_nuke',0],geiger:['x_geiger',0],artyhit:['x_artyhit',0],   // (26.55-56, Keegan's sound effects) the nuke blast, the Geiger counter, the artillery shell burst
    boom:['x_boom',6],far:['x_far',0],pop:['x_pop',5],shiphit:['x_shiphit',0],collapse:['x_collapse',2],dive:['a_dive',7],metal:['m_metal',5],debris:['m_debris',4],
    charge:['e_charge',0],zap:['e_zap',0],edown:['e_down',0],spark:['e_spark',0],alarm:['u_alarm',0],ping:['u_ping',0],click:['u_click',0],beep:['u_beep',0],
    L_rumble:['l_rumble',0],L_hum:['l_hum',0],L_rotor:['l_rotor',0],L_jet:['l_jet',0],L_clank:['l_clank',0],L_whine:['l_whine',0],L_steps:['l_steps',0]};
  const SBUF={};let sbLoading=false;
  function sbLoad(){if(sbLoading||!ctx)return;sbLoading=true;
    for(const [k,[b,n]] of Object.entries(SB)){SBUF[k]=[];for(const f of (n?Array.from({length:n},(_,i)=>b+(i+1)):[b]))
      fetch('sfx/'+f+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(a=>ctx.decodeAudioData(a)).then(buf=>{SBUF[k].push(buf);}).catch(()=>{});}}
  const sbHas=k=>!!(SBUF[k]&&SBUF[k].length);
  // play one clip of bank k at gain v: o.at delay (s), o.rate playback rate, o.jit random pitch spread, o.dur cut (s), o.bus destination
  // (v25.65.1) VOICE LIMIT: big firefights used to start hundreds of clips at once and choke the audio thread (the game froze).
  // At most SFXV.max clips play together and SFXV.perKey of any one bank; a bank re-triggers no faster than SFXV.gap s; quiet
  // requests are the first to go when the mix is busy.
  const SFXV={max:40,perKey:6,gap:.03},sfxOn={},sfxLast={};let sfxN=0;
  function sfx(k,v,o){if(!ctx||ctx.state!=='running'||!sbHas(k)||!(v>.0005))return false;o=o||{};
    const now=ctx.currentTime+(o.at||0);if(sfxN>=SFXV.max||(sfxOn[k]||0)>=SFXV.perKey||(sfxN>SFXV.max*.6&&v<.05)||now-(sfxLast[k]||-1)<SFXV.gap)return true;sfxLast[k]=now;   // true = handled (dropped on purpose), so callers don't fall back to the synth
    const L=SBUF[k],t=now,src=ctx.createBufferSource();sfxN++;sfxOn[k]=(sfxOn[k]||0)+1;src.onended=()=>{sfxN--;sfxOn[k]--;try{src.disconnect();}catch(e){}};
    src.buffer=L[(Math.random()*L.length)|0];src.playbackRate.value=(o.rate||1)*(1+(Math.random()-.5)*(o.jit==null?.08:o.jit));const g=ctx.createGain();g.gain.value=v;src.connect(g);g.connect(o.bus||outBus);
    if(o.dur){src.start(t,0,o.dur+.05);g.gain.setValueAtTime(v,t+o.dur*.7);g.gain.linearRampToValueAtTime(0,t+o.dur);}else src.start(t);return true;}
  const uv=l=>unitVol*unitVol*l;
  // (v25.87) a HELD voice: like sfx(), but it hands back the voice so its level can follow a moving source and it can be cut
  // short. o.end = seconds from now the clip's last moment should land on (it starts that far from its end); o.bend = playback
  // rate it glides to by then; o.max = how many of this bank may sound at once. A bank never plays the same clip twice running.
  const sfxPick={};
  function sfxHeld(k,v,o){if(!ctx||ctx.state!=='running'||!sbHas(k)||!(v>.0005))return null;o=o||{};
    if(sfxN>=SFXV.max||(sfxOn[k]||0)>=(o.max||SFXV.perKey))return null;
    const L=SBUF[k];let i=(Math.random()*L.length)|0;if(L.length>1&&i===sfxPick[k])i=(i+1+((Math.random()*(L.length-1))|0))%L.length;sfxPick[k]=i;
    const buf=L[i],src=ctx.createBufferSource(),g=ctx.createGain(),t=ctx.currentTime,r=(o.rate||1)*(1+(Math.random()-.5)*(o.jit==null?.08:o.jit));
    src.buffer=buf;src.playbackRate.value=r;const off=o.end!=null?Math.max(0,Math.min(buf.duration-.6,buf.duration-o.end*r)):0;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.15);src.connect(g);g.connect(o.bus||outBus);
    sfxN++;sfxOn[k]=(sfxOn[k]||0)+1;src.onended=()=>{sfxN--;sfxOn[k]--;try{src.disconnect();g.disconnect();}catch(e){}};
    src.start(t,off);if(o.bend)src.playbackRate.linearRampToValueAtTime(r*o.bend,t+Math.max(.5,(buf.duration-off)/r));
    let done=false;
    return {set(l){if(!done)g.gain.setTargetAtTime(Math.max(0,l),ctx.currentTime,.08);},
      stop(f){if(done)return;done=true;const n=ctx.currentTime;f=f||.12;g.gain.cancelScheduledValues(n);g.gain.setTargetAtTime(0,n,f/3);try{src.stop(n+f+.05);}catch(e){}}};}
  function engBuild(){if(eng||!ctx||!outBus)return;const out=ctx.createGain();out.gain.value=0;out.connect(outBus);eng={out,ch:{}};
    const loop=()=>{const n=ctx.createBufferSource();n.buffer=noise;n.loop=true;n.start(0,Math.random());return n;};
    const filt=(type,f,q)=>{const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q||.7;return b;};
    const chan=(name,nodes,lfo)=>{const g=ctx.createGain();g.gain.value=0;g.connect(out);let tail=g;
      if(lfo){const am=ctx.createGain();am.gain.value=.5;am.connect(g);const o=ctx.createOscillator();o.type=lfo.type;o.frequency.value=lfo.f;const d=ctx.createGain();d.gain.value=lfo.depth;o.connect(d);d.connect(am.gain);o.start();tail=am;eng.ch[name+'L']=o;}
      for(const n of nodes)n.connect(tail);eng.ch[name]=g;eng.syn=eng.syn||{};eng.syn[name]=nodes;};
    {const a=loop(),f=filt('lowpass',140),o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=36;const of=filt('lowpass',220),og=ctx.createGain();og.gain.value=.5;a.connect(f);o.connect(of);of.connect(og);o.start();chan('rumble',[f,og]);eng.ch.rumbleO=o;}
    {const a=loop(),f=filt('bandpass',1500,3);a.connect(f);chan('clank',[f],{type:'square',f:6,depth:.5});}
    {const a=loop(),f=filt('bandpass',320,1.2),o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=70;const of=filt('lowpass',520),og=ctx.createGain();og.gain.value=.35;a.connect(f);o.connect(of);of.connect(og);o.start();chan('hum',[f,og]);eng.ch.humO=o;}
    {const a=loop(),f=filt('lowpass',380);a.connect(f);chan('rotor',[f],{type:'sine',f:11,depth:.5});}
    {const a=loop(),f=filt('bandpass',1800,.8);a.connect(f);chan('jet',[f]);}
    {const a=loop(),f=filt('bandpass',700,1.5);a.connect(f);chan('steps',[f],{type:'square',f:3.4,depth:.5});}
    {const o=ctx.createOscillator();o.type='triangle';o.frequency.value=420;const o2=ctx.createOscillator();o2.type='sine';o2.frequency.value=1260;const g2=ctx.createGain();g2.gain.value=.25;o2.connect(g2);const f=filt('bandpass',900,2);o.connect(f);o.start();o2.start();chan('whine',[f,g2]);eng.ch.whineO=o;eng.ch.whineO2=o2;}}   // (v25.63) electric drive whine (M5-T light tank)
  // L = {rumble,clank,hum,rotor,jet,steps} levels 0..1, sp = how fast the vehicles go (0..1); called a few times a second
  function brrt(dur,lvl,delay){if(!ctx||ctx.state!=='running'||unitVol<=0)return;
    if(sbHas('burst')){for(let a=0;a<dur;a+=.62)sfx('burst',uv(lvl)*.9,{at:(delay||0)+a,rate:1.7,dur:Math.min(.68,dur-a)});return;}const t=ctx.currentTime+(delay||0),v=unitVol*unitVol*lvl*.55,end=t+dur;
    const out=ctx.createGain();out.gain.setValueAtTime(0,t);out.gain.linearRampToValueAtTime(v,t+.03);out.gain.setValueAtTime(v,end-.05);out.gain.exponentialRampToValueAtTime(.001,end+.35);out.connect(outBus||ctx.destination);
    const am=ctx.createGain();am.gain.value=.5;am.connect(out);const lfo=ctx.createOscillator();lfo.type='square';lfo.frequency.value=65;const ld=ctx.createGain();ld.gain.value=.5;lfo.connect(ld);ld.connect(am.gain);
    const n=ctx.createBufferSource();n.buffer=noise;n.loop=true;const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=520;bp.Q.value=.8;n.connect(bp);bp.connect(am);
    const saw=ctx.createOscillator();saw.type='sawtooth';saw.frequency.value=65;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;const sg=ctx.createGain();sg.gain.value=.55;saw.connect(lp);lp.connect(sg);sg.connect(am);
    const sub=ctx.createOscillator();sub.type='sine';sub.frequency.value=48;const sbg=ctx.createGain();sbg.gain.value=.35;sub.connect(sbg);sbg.connect(out);
    for(const o of [lfo,n,saw,sub]){o.start(t);o.stop(end+.45);}}
  // (26.48, Keegan: "nuke sound needs a massive improvement", World in Conflict) the TACTICAL NUKE: near (0..1) is how close the camera
  // is. The sound arrives after the flash (up to ~1.6 s, by distance); a split-second crack, a sub-bass thump that drops away
  // under everything, the pressure wave tearing past, then a rolling thunder that builds and swells for ~12 s as the cloud
  // climbs, with debris pattering down and, close in, a brief ear-ring. Samples (boom/far) are layered under the synthesis.
  function nukeSnd(lvl,near){if(!ctx||ctx.state!=='running'||unitVol<=0||!(lvl>.01))return;near=Math.max(0,Math.min(1,near==null?.5:near));
    const dl=.15+(1-near)*1.45,t=ctx.currentTime+dl,v=unitVol*unitVol*lvl,o0=outBus||ctx.destination;
    const nz=(type,f,q)=>{const n=ctx.createBufferSource();n.buffer=noise;n.loop=true;n.playbackRate.value=.5+Math.random()*.5;const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;if(q)b.Q.value=q;n.connect(b);return [n,b];};
    const env=(g,pts)=>{g.gain.setValueAtTime(.0001,pts[0][0]);for(const [tt,vv,lin] of pts.slice(1)){if(lin)g.gain.linearRampToValueAtTime(Math.max(.0001,vv),tt);else g.gain.exponentialRampToValueAtTime(Math.max(.0001,vv),tt);}};
    if(sbHas('nuke')){sfx('nuke',uv(lvl)*1.2,{at:dl,jit:0});return;}   // (26.58, Keegan: "that clunking metal sound when the nuke explodes has got to go") with his recorded blast loaded, none of the synthesized layers play: the triangle-wave thump and the noise crack under it read as a metal clunk
    // the crack: a hard broadband transient
    {const [n,b]=nz('highpass',300),g=ctx.createGain();env(g,[[t,0],[t+.008,v*1.1*(.4+.6*near),1],[t+.45,.0001]]);b.connect(g);g.connect(o0);n.start(t,Math.random());n.stop(t+.5);}
    // the thump: a sub sine falling away
    {const o=ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(62,t);o.frequency.exponentialRampToValueAtTime(19,t+2.6);const g=ctx.createGain();env(g,[[t,0],[t+.03,v*1.3,1],[t+3.2,.0001]]);o.connect(g);g.connect(o0);o.start(t);o.stop(t+3.3);}
    {const o=ctx.createOscillator();o.type='triangle';o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(30,t+1.4);const g=ctx.createGain();env(g,[[t,0],[t+.02,v*.55,1],[t+1.8,.0001]]);o.connect(g);g.connect(o0);o.start(t);o.stop(t+1.9);}
    // the pressure wave: a band of noise sweeping down as it tears past
    {const [n,b]=nz('bandpass',2400,.9),g=ctx.createGain();b.frequency.setValueAtTime(2400,t+.05);b.frequency.exponentialRampToValueAtTime(260,t+1.5);env(g,[[t,0],[t+.12,v*.75,1],[t+1.9,.0001]]);b.connect(g);g.connect(o0);n.start(t,Math.random());n.stop(t+2);}
    // the rolling thunder: low noise that builds, swells and rolls (a slow tremolo), fading over ~14 s
    for(const [f,k,ph] of [[90,1,0],[180,.55,.4],[45,.8,.2]]){const [n,b]=nz('lowpass',f),g=ctx.createGain(),am=ctx.createGain(),l=ctx.createOscillator(),ld=ctx.createGain();
      l.frequency.value=.35+ph;ld.gain.value=.35;am.gain.value=.65;l.connect(ld);ld.connect(am.gain);
      env(g,[[t+.1,0],[t+1.6,v*k,1],[t+5.5,v*k*.8,1],[t+14,.0001]]);b.connect(am);am.connect(g);g.connect(o0);n.start(t,Math.random());l.start(t);n.stop(t+14.2);l.stop(t+14.2);}
    // debris: scattered ticks and thuds as it comes down
    for(let k=0;k<26;k++){const tk=t+1.2+Math.random()*6.5,[n,b]=nz(Math.random()<.5?'highpass':'bandpass',Math.random()<.5?1800+Math.random()*2500:300+Math.random()*500,1.2),g=ctx.createGain();
      env(g,[[tk,0],[tk+.004,v*(.05+Math.random()*.12)*near+.0002,1],[tk+.09+Math.random()*.12,.0001]]);b.connect(g);g.connect(o0);n.start(tk,Math.random());n.stop(tk+.25);}
    // close in, the ears ring for a moment
    if(near>.55){const o=ctx.createOscillator();o.type='sine';o.frequency.value=3900;const g=ctx.createGain();env(g,[[t+.1,0],[t+.4,v*.035*(near-.5),1],[t+3.4,.0001]]);o.connect(g);g.connect(o0);o.start(t+.1);o.stop(t+3.5);}
    if(sbHas('boom'))sfx('boom',uv(lvl)*.9,{at:dl,rate:.42,jit:0});if(sbHas('far'))sfx('far',uv(lvl)*.8,{at:dl+.25,rate:.5,jit:0});if(sbHas('collapse'))sfx('collapse',uv(lvl)*.5,{at:dl+1.4,rate:.55,jit:0});}
  function artyHit(lvl,d){if(sbHas('artyhit'))sfx('artyhit',uv(lvl)*.8,{jit:.12,at:Math.min(.5,(d||0)/600),dur:2.9});}
  function geiger(lvl){if(sbHas('geiger'))sfx('geiger',uv(lvl)*.7,{jit:0});}
  // a city building coming down (v23.72): a rattle of demolition charges, a steel groan, the long rumble and the crash of debris
  function collapse(lvl,dur){if(!ctx||ctx.state!=='running'||unitVol<=0||!(lvl>.01))return;
    if(sbHas('collapse')){sfx('collapse',uv(lvl)*.9,{rate:.8});sfx('far',uv(lvl)*.6,{at:.15,rate:.7});return;}const t=ctx.currentTime,v=unitVol*unitVol*lvl,o0=outBus||ctx.destination;dur=dur||5;
    const nz=(type,f,q)=>{const n=ctx.createBufferSource();n.buffer=noise;n.loop=true;const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;if(q)b.Q.value=q;n.connect(b);return [n,b];};
    for(let k=0;k<7;k++){const tk=t+k*.09+Math.random()*.05,[n,b]=nz('highpass',900+Math.random()*900),g=ctx.createGain();g.gain.setValueAtTime(0,tk);g.gain.linearRampToValueAtTime(v*.5,tk+.004);g.gain.exponentialRampToValueAtTime(.001,tk+.16);b.connect(g);g.connect(o0);n.start(tk,Math.random());n.stop(tk+.2);}
    {const [n,b]=nz('lowpass',170),g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.9,t+.6);g.gain.setValueAtTime(v*.9,t+dur*.55);g.gain.exponentialRampToValueAtTime(.001,t+dur+2.5);b.connect(g);g.connect(o0);n.start(t,Math.random());n.stop(t+dur+2.6);}
    {const o=ctx.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(58,t+.3);o.frequency.exponentialRampToValueAtTime(24,t+dur*.7);const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;const g=ctx.createGain();
      g.gain.setValueAtTime(0,t+.3);g.gain.linearRampToValueAtTime(v*.22,t+.9);g.gain.exponentialRampToValueAtTime(.001,t+dur*.8);o.connect(lp);lp.connect(g);g.connect(o0);o.start(t+.3);o.stop(t+dur);}
    {const [n,b]=nz('bandpass',700,.7),am=ctx.createGain(),g=ctx.createGain(),l=ctx.createOscillator();l.type='square';l.frequency.value=9;const ld=ctx.createGain();ld.gain.value=.5;am.gain.value=.5;l.connect(ld);ld.connect(am.gain);
      g.gain.setValueAtTime(0,t+dur*.25);g.gain.linearRampToValueAtTime(v*.45,t+dur*.6);g.gain.exponentialRampToValueAtTime(.001,t+dur+1.2);b.connect(am);am.connect(g);g.connect(o0);n.start(t,Math.random());l.start(t);n.stop(t+dur+1.3);l.stop(t+dur+1.3);}}
  // the Machine Gunner's burst (v23.74): each round a sharp crack, a low thump and the clack of the action, a touch uneven
  function mgBurst(n,gap,lvl){if(!ctx||ctx.state!=='running'||unitVol<=0||!(lvl>.01))return;
    if(sbHas('hmg')){for(let i=0;i<n;i++)sfx(gap<.1?'hmg':'mg',uv(lvl)*.55,{at:i*gap,jit:.12,dur:Math.max(.08,gap*1.4)});return;}const t0=ctx.currentTime+.02,v=unitVol*unitVol*lvl*.5,o0=outBus||ctx.destination;
    for(let k=0;k<n;k++){const t=t0+k*gap*(.92+Math.random()*.16),a=v*(.85+Math.random()*.3);
      const nn=ctx.createBufferSource();nn.buffer=noise;const hp=ctx.createBiquadFilter();hp.type='bandpass';hp.frequency.value=1300+Math.random()*500;hp.Q.value=.6;const g=ctx.createGain();
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+.002);g.gain.exponentialRampToValueAtTime(.001,t+.07);nn.connect(hp);hp.connect(g);g.connect(o0);nn.start(t,Math.random()*.5);nn.stop(t+.08);
      const o=ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(55,t+.07);const og=ctx.createGain();
      og.gain.setValueAtTime(a*.9,t);og.gain.exponentialRampToValueAtTime(.001,t+.09);o.connect(og);og.connect(o0);o.start(t);o.stop(t+.1);
      const c=ctx.createOscillator();c.type='square';c.frequency.value=2400+Math.random()*300;const cg=ctx.createGain();cg.gain.setValueAtTime(a*.12,t+.03);cg.gain.exponentialRampToValueAtTime(.001,t+.045);c.connect(cg);cg.connect(o0);c.start(t+.03);c.stop(t+.05);}
    {const nn=ctx.createBufferSource();nn.buffer=noise;nn.loop=true;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=600;const g=ctx.createGain(),e=t0+n*gap;   // the echo off the walls
      g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v*.18,t0+.08);g.gain.setValueAtTime(v*.18,e);g.gain.exponentialRampToValueAtTime(.001,e+.6);nn.connect(lp);lp.connect(g);g.connect(o0);nn.start(t0,Math.random());nn.stop(e+.7);}}
  // the Rifleman's semi-automatic shot (v23.75): a sharp supersonic snap, the report and a long tail, a little different each time
  // the Rifleman's semi-automatic shot (v25.56 rework, Keegan: the old one was harsh and too loud, the first rework 'a puff'): a
  // supersonic CRACK (an almost instant broadband transient), the muzzle BLAST (bright mid noise, 60 ms), a low BODY (noise + a falling
  // sine), a slap-back ECHO off the terrain and a short rolling TAIL; all through a soft clipper (bite, not mush) and a low-pass that
  // only closes for distant shots
  const RF_CURVE=(()=>{const n=1024,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.tanh(2.6*x)/Math.tanh(2.6);}return c;})();
  function rifleShot(lvl){if(!ctx||ctx.state!=='running'||unitVol<=0||!(lvl>.01))return;
    if(sfx('rifle',uv(lvl)*.42,{jit:.1}))return;const t=ctx.currentTime+.01,v=unitVol*unitVol*lvl*.21*(.9+Math.random()*.2),o0=outBus||ctx.destination;
    const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2600+15000*lvl*lvl;lp.Q.value=.4;const ws=ctx.createWaveShaper();ws.curve=RF_CURVE;const bus=ctx.createGain();bus.gain.value=1;
    bus.connect(ws);ws.connect(lp);lp.connect(o0);setTimeout(()=>{try{lp.disconnect();}catch(e){}},1400);
    const nz=(type,f,q,peak,att,dec,st)=>{const n=ctx.createBufferSource();n.buffer=noise;const fl=ctx.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=ctx.createGain();const t0=t+(st||0);
      g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(peak,t0+att);g.gain.exponentialRampToValueAtTime(.0008,t0+dec);n.connect(fl);fl.connect(g);n.start(t0,Math.random()*1.5);n.stop(t0+dec+.02);return g;};
    nz('highpass',1400+Math.random()*500,.6,v*1.25,.0004,.014).connect(bus);   // the crack
    const bl=nz('bandpass',1700+Math.random()*500,.55,v*1.0,.001,.065);bl.connect(bus);   // the blast
    nz('lowpass',420,.7,v*.85,.002,.09).connect(bus);   // the body
    {const o=ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(95+Math.random()*20,t);o.frequency.exponentialRampToValueAtTime(42,t+.11);const g=ctx.createGain();
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.6,t+.003);g.gain.exponentialRampToValueAtTime(.0008,t+.13);o.connect(g);g.connect(bus);o.start(t);o.stop(t+.14);}
    {const d=ctx.createDelay(.5);d.delayTime.value=.09+Math.random()*.06;const hp=ctx.createBiquadFilter();hp.type='bandpass';hp.frequency.value=1100;hp.Q.value=.5;const g=ctx.createGain();g.gain.value=.32;   // slap-back off the ground and walls
      const fb=ctx.createGain();fb.gain.value=.28;bl.connect(d);d.connect(hp);hp.connect(g);g.connect(bus);hp.connect(fb);fb.connect(d);setTimeout(()=>{try{d.disconnect();fb.disconnect();}catch(e){}},1300);}
    nz('bandpass',600,.45,v*.16,.03,.75,.02).connect(bus);}   // the tail rolling away
  // (v25.53) one synthesized report per weapon class: shotgun (wide low boom), hmg (short hard bark), cannon (deep thump and a long
  // rolling tail), auto75 (a tighter, faster cannon crack for the medium's burst), node (an energy zap: a falling saw and a fizz)
  const GS={shotgun:{hp:1600,bp:360,q:.55,body:[78,30,.26],tail:[340,.3,.95],v:.6},hmg:{hp:2200,bp:900,q:.9,body:[150,70,.06],tail:[600,.12,.3],v:.38},
    cannon:{hp:900,bp:220,q:.5,body:[62,26,.4],tail:[260,.4,1.6],v:.8},auto75:{hp:1200,bp:300,q:.6,body:[78,34,.25],tail:[300,.3,1.0],v:.65}};
  // (v25.65) recorded clips per gun class; the kinds without a synth version (rocket, sam, arty, aa, flak, autoc) only play from the bank
  const GUNS={shotgun:[['shot',.62],['rpump',.25,.42]],hmg:[['hmg',.5,0,.85]],cannon:[['cannon',.75],['far',.18,.05,1.2]],auto75:[['cannon',.6,0,1.2]],node:[['node',.45]],
    rocket:[['rocket',.55]],sam:[['sam',.7]],arty:[['cannonbig',.8,0,.85],['far',.3,.05]],aa:[['hmg',.4,0,1.25]],flak:[['cannon',.38,0,1.45]],autoc:[['hmg',.5,0,.75]],pistol:[['pistol',.4]]};
  function gunShot(kind,lvl){if(!ctx||ctx.state!=='running'||unitVol<=0||!(lvl>.01))return;
    {const G=GUNS[kind];if(G&&sbHas(G[0][0])){for(const [k,v,at,rate] of G)sfx(k,uv(lvl)*v,{at:at||0,rate:rate||1});return;}if(G&&!['shotgun','hmg','cannon','auto75','node'].includes(kind))return;}const t=ctx.currentTime+.01,o0=outBus||ctx.destination;
    if(kind==='node'){const v=unitVol*unitVol*lvl*.32;const o=ctx.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(1500+Math.random()*300,t);o.frequency.exponentialRampToValueAtTime(220,t+.16);
      const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3200;const g=ctx.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.18);o.connect(lp);lp.connect(g);g.connect(o0);o.start(t);o.stop(t+.2);
      const n=ctx.createBufferSource();n.buffer=noise;const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=5000;const g2=ctx.createGain();g2.gain.setValueAtTime(v*.5,t);g2.gain.exponentialRampToValueAtTime(.001,t+.09);n.connect(hp);hp.connect(g2);g2.connect(o0);n.start(t,Math.random()*.5);n.stop(t+.1);return;}
    const P=GS[kind];if(!P)return;const v=unitVol*unitVol*lvl*P.v*(.85+Math.random()*.3);
    {const n=ctx.createBufferSource();n.buffer=noise;const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=P.hp;const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.7,t+.001);g.gain.exponentialRampToValueAtTime(.001,t+.04);n.connect(hp);hp.connect(g);g.connect(o0);n.start(t,Math.random()*.5);n.stop(t+.05);}
    {const n=ctx.createBufferSource();n.buffer=noise;const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=P.bp*(.9+Math.random()*.2);bp.Q.value=P.q;const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.001,t+P.body[2]+.05);n.connect(bp);bp.connect(g);g.connect(o0);n.start(t,Math.random()*.5);n.stop(t+P.body[2]+.08);}
    {const o=ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(P.body[0],t);o.frequency.exponentialRampToValueAtTime(P.body[1],t+P.body[2]);const g=ctx.createGain();g.gain.setValueAtTime(v*.9,t);g.gain.exponentialRampToValueAtTime(.001,t+P.body[2]+.03);o.connect(g);g.connect(o0);o.start(t);o.stop(t+P.body[2]+.05);}
    {const n=ctx.createBufferSource();n.buffer=noise;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=P.tail[0];const g=ctx.createGain();g.gain.setValueAtTime(0,t+.03);g.gain.linearRampToValueAtTime(v*P.tail[1],t+.09);g.gain.exponentialRampToValueAtTime(.001,t+P.tail[2]);n.connect(lp);lp.connect(g);g.connect(o0);n.start(t,Math.random());n.stop(t+P.tail[2]+.05);}}
  // a reload (v23.75): the magazine clacks out, the new one seats with a knock, the bolt goes home
  function reloadClick(lvl,T){if(!ctx||ctx.state!=='running'||unitVol<=0||!(lvl>.01))return;
    if(sfx(Math.random()<.5?'rgen':'rrifle',uv(lvl)*.3,{at:Math.max(0,(T||1)-1.4)}))return;const t0=ctx.currentTime,v=unitVol*unitVol*lvl*.3,o0=outBus||ctx.destination;
    for(const [at,f,q,d] of [[.08,1800,6,.04],[T*.55,900,4,.05],[T*.62,2400,8,.03],[T*.8,1400,5,.05]]){const t=t0+at,n=ctx.createBufferSource();n.buffer=noise;const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=f;bp.Q.value=q;
      const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.002);g.gain.exponentialRampToValueAtTime(.001,t+d);n.connect(bp);bp.connect(g);g.connect(o0);n.start(t,Math.random()*.5);n.stop(t+d+.02);}}
  function sniperShot(lvl){if(!ctx||ctx.state!=='running'||unitVol<=0||!(lvl>.01))return;
    if(sfx('sniper',uv(lvl)*.7)){sfx('far',uv(lvl)*.15,{at:.08,rate:1.3});return;}const t=ctx.currentTime+.02,a=unitVol*unitVol*lvl*.62,o0=outBus||ctx.destination;
    {const nn=ctx.createBufferSource();nn.buffer=noise;const bp=ctx.createBiquadFilter();bp.type='highpass';bp.frequency.value=1800;const g=ctx.createGain();
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+.0015);g.gain.exponentialRampToValueAtTime(.001,t+.05);nn.connect(bp);bp.connect(g);g.connect(o0);nn.start(t,Math.random()*.5);nn.stop(t+.06);}
    {const o=ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(38,t+.22);const g=ctx.createGain();
      g.gain.setValueAtTime(a*1.1,t);g.gain.exponentialRampToValueAtTime(.001,t+.26);o.connect(g);g.connect(o0);o.start(t);o.stop(t+.28);}
    {const nn=ctx.createBufferSource();nn.buffer=noise;nn.loop=true;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(900,t);lp.frequency.exponentialRampToValueAtTime(240,t+1.4);const g=ctx.createGain();
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a*.3,t+.09);g.gain.exponentialRampToValueAtTime(.001,t+1.6);nn.connect(lp);lp.connect(g);g.connect(o0);nn.start(t,Math.random());nn.stop(t+1.7);}
    for(const [dt,f] of [[.62,1900],[.74,1500],[.9,2100]]){const c=ctx.createOscillator();c.type='square';c.frequency.value=f;const g=ctx.createGain();   // the bolt: up, back, forward
      g.gain.setValueAtTime(a*.07,t+dt);g.gain.exponentialRampToValueAtTime(.001,t+dt+.03);c.connect(g);g.connect(o0);c.start(t+dt);c.stop(t+dt+.04);}}
  // the Zeppelin's guns (v23.80): the MAC's rising charge whine, its thunderous shot, the ball turrets' plasma pulses, the AA nodes' rattle
  function macCharge(T,lvl){if(!ctx||ctx.state!=='running'||unitVol<=0||!(lvl>.01))return;
    if(sfx('charge',uv(lvl)*.5,{rate:Math.max(.5,Math.min(2.5,4.1/(T||2))),jit:0}))return;const t=ctx.currentTime,v=unitVol*unitVol*lvl*.34,o0=outBus||ctx.destination;   // v23.84: deeper, longer, meaner
    const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.5,t+T*.3);g.gain.linearRampToValueAtTime(v,t+T*.95);g.gain.linearRampToValueAtTime(0,t+T+.06);g.connect(o0);
    const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(160,t);lp.frequency.exponentialRampToValueAtTime(2400,t+T);lp.Q.value=4;
    const tr=ctx.createGain(),l=ctx.createOscillator(),ld=ctx.createGain();l.frequency.setValueAtTime(2.5,t);l.frequency.exponentialRampToValueAtTime(26,t+T);ld.gain.value=.45;tr.gain.value=.55;l.connect(ld);ld.connect(tr.gain);lp.connect(tr);tr.connect(g);
    for(const [f0,f1] of [[36,300],[37.3,309],[18,150]]){const o=ctx.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+T);o.connect(lp);o.start(t);o.stop(t+T+.1);}   // two detuned saws beating, an octave under them
    {const s=ctx.createOscillator();s.type='sine';s.frequency.setValueAtTime(28,t);s.frequency.linearRampToValueAtTime(55,t+T);const sg=ctx.createGain();sg.gain.setValueAtTime(0,t);sg.gain.linearRampToValueAtTime(v*.9,t+T*.9);sg.gain.linearRampToValueAtTime(0,t+T+.05);s.connect(sg);sg.connect(o0);s.start(t);s.stop(t+T+.1);}   // the sub swelling
    {const w=ctx.createOscillator();w.type='sine';w.frequency.setValueAtTime(400,t+T*.4);w.frequency.exponentialRampToValueAtTime(2600,t+T);const wg=ctx.createGain();wg.gain.setValueAtTime(0,t);wg.gain.setValueAtTime(0,t+T*.4);wg.gain.linearRampToValueAtTime(v*.12,t+T*.98);wg.gain.linearRampToValueAtTime(0,t+T+.04);w.connect(wg);wg.connect(o0);w.start(t);w.stop(t+T+.1);}   // the whine on top, late
    l.start(t);l.stop(t+T+.1);}
  function macFire(lvl){if(!ctx||ctx.state!=='running'||unitVol<=0||!(lvl>.01))return;
    if(sbHas('zap')){sfx('zap',uv(lvl)*.7);sfx('boom',uv(lvl)*.8,{rate:.75,at:.05});return;}const t=ctx.currentTime,v=unitVol*unitVol*lvl,o0=outBus||ctx.destination;   // v23.84: a deeper, longer report
    {const n=ctx.createBufferSource();n.buffer=noise;const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=1400;const g=ctx.createGain();g.gain.setValueAtTime(v*.85,t);g.gain.exponentialRampToValueAtTime(.001,t+.14);n.connect(hp);hp.connect(g);g.connect(o0);n.start(t,Math.random());n.stop(t+.16);}   // the crack
    {const o=ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(62,t);o.frequency.exponentialRampToValueAtTime(16,t+1.5);const g=ctx.createGain();g.gain.setValueAtTime(v*1.5,t);g.gain.exponentialRampToValueAtTime(.001,t+1.7);o.connect(g);g.connect(o0);o.start(t);o.stop(t+1.75);}   // the sub drop
    {const o=ctx.createOscillator();o.type='triangle';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(38,t+.35);const g=ctx.createGain();g.gain.setValueAtTime(v*.9,t);g.gain.exponentialRampToValueAtTime(.001,t+.45);o.connect(g);g.connect(o0);o.start(t);o.stop(t+.5);}   // the punch
    {const n=ctx.createBufferSource();n.buffer=noise;const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.setValueAtTime(320,t);bp.frequency.exponentialRampToValueAtTime(140,t+1.4);bp.Q.value=9;const g=ctx.createGain();g.gain.setValueAtTime(v*.5,t);g.gain.exponentialRampToValueAtTime(.001,t+1.5);n.connect(bp);bp.connect(g);g.connect(o0);n.start(t,Math.random());n.stop(t+1.55);}   // the rails ringing down
    {const n=ctx.createBufferSource();n.buffer=noise;n.loop=true;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(900,t);lp.frequency.exponentialRampToValueAtTime(55,t+3.6);const g=ctx.createGain();
      g.gain.setValueAtTime(v*.8,t);g.gain.exponentialRampToValueAtTime(.001,t+4);n.connect(lp);lp.connect(g);g.connect(o0);n.start(t,Math.random());n.stop(t+4.1);}}   // the rumble rolling away
  function zepAuto(lvl){if(!ctx||ctx.state!=='running'||unitVol<=0||!(lvl>.01))return;
    if(sfx('cannon',uv(lvl)*.4,{rate:1.35}))return;const t=ctx.currentTime,v=unitVol*unitVol*lvl*.3,o0=outBus||ctx.destination;   // v23.84: flak: a thump, a bark, a crack, a short boom
    {const o=ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(42,t+.16);const g=ctx.createGain();g.gain.setValueAtTime(v*1.1,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(g);g.connect(o0);o.start(t);o.stop(t+.22);}
    {const n=ctx.createBufferSource();n.buffer=noise;const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=650;bp.Q.value=.8;const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.9,t+.004);g.gain.exponentialRampToValueAtTime(.001,t+.16);n.connect(bp);bp.connect(g);g.connect(o0);n.start(t,Math.random());n.stop(t+.18);}
    {const n=ctx.createBufferSource();n.buffer=noise;const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=2600;const g=ctx.createGain();g.gain.setValueAtTime(v*.35,t);g.gain.exponentialRampToValueAtTime(.001,t+.04);n.connect(hp);hp.connect(g);g.connect(o0);n.start(t,Math.random());n.stop(t+.05);}
    {const n=ctx.createBufferSource();n.buffer=noise;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=380;const g=ctx.createGain();g.gain.setValueAtTime(0,t+.03);g.gain.linearRampToValueAtTime(v*.28,t+.06);g.gain.exponentialRampToValueAtTime(.001,t+.6);n.connect(lp);lp.connect(g);g.connect(o0);n.start(t,Math.random());n.stop(t+.65);}}
  function zepAA(lvl){if(!ctx||ctx.state!=='running'||unitVol<=0||!(lvl>.01))return;
    if(sfx('hmg',uv(lvl)*.4,{rate:1.3}))return;const t=ctx.currentTime,v=unitVol*unitVol*lvl*.16,o0=outBus||ctx.destination;
    for(let k=0;k<2;k++){const n=ctx.createBufferSource();n.buffer=noise;const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1100;bp.Q.value=1.2;const g=ctx.createGain(),tk=t+k*.045;
      g.gain.setValueAtTime(v,tk);g.gain.exponentialRampToValueAtTime(.001,tk+.04);n.connect(bp);bp.connect(g);g.connect(o0);n.start(tk,Math.random());n.stop(tk+.05);}}
  // (v25.65) recorded movement loops: once a channel's clip has loaded its synth voice is unplugged and the loop plays in its place,
  // pitched by speed (rate = a + b * speed)
  const LOOPS={rumble:[.55,.7,.5],clank:[.8,.65,.9],hum:[.5,.8,.5],rotor:[.6,1,.1],jet:[.9,.9,.3],steps:[1.6,.9,.3],whine:[.45,.7,.9]};
  function engSamples(sp,ws){eng.smp=eng.smp||{};const t=ctx.currentTime;
    for(const [k,[gn,a,b]] of Object.entries(LOOPS)){let S=eng.smp[k];
      if(!S&&sbHas('L_'+k)&&eng.ch[k]){for(const n of (eng.syn&&eng.syn[k])||[])try{n.disconnect();}catch(e){}
        const src=ctx.createBufferSource();src.buffer=SBUF['L_'+k][0];src.loop=true;const g=ctx.createGain();g.gain.value=gn;src.connect(g);g.connect(eng.ch[k]);src.start(t,Math.random()*src.buffer.duration);S=eng.smp[k]=src;}
      if(S)S.playbackRate.setTargetAtTime(a+b*(k==='whine'?ws:sp),t,.4);}}
  // (26.21, Keegan: ambience as you zoom in) looping beds from the Sound Board (OpenGameArt CC0): wind per biome, birds by day and
  // insects at night in green country and woods, surf on the shore, rain, a low hum and fire near settlements. ambience(L) sets
  // each bed's level (0..1, already faded by zoom); every bed starts at a random point so repeats don't line up
  const AMBF={windL:'amb_wind_light',windD:'amb_wind_desert',windS:'amb_wind_strong',gust:'amb_wind_whoosh',birds:'amb_birds_day',insects:'amb_insects_night',surf:'amb_surf',river:'amb_river',rain:'amb_rain',fire:'amb_fire_crackle',hum:'l_hum',town:'amb_town'},
    AMBG={windL:.35,windD:.4,windS:.28,gust:.12,birds:.3,insects:.22,surf:.45,river:.25,rain:.5,fire:.18,hum:.03,town:.16};
  let amb=null;
  function ambBuild(){if(amb||!ctx)return;amb={out:ctx.createGain(),ch:{},buf:{},src:{}};amb.out.gain.value=0;amb.out.connect(outBus);
    for(const k in AMBF){const g=ctx.createGain();g.gain.value=0;g.connect(amb.out);amb.ch[k]=g;
      fetch('sfx/'+AMBF[k]+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(a=>ctx.decodeAudioData(a)).then(b=>{amb.buf[k]=b;}).catch(()=>{});}}
  function ambience(L){if(!ctx||ctx.state!=='running')return;ambBuild();const t=ctx.currentTime;
    for(const k in AMBF){const want=(L[k]||0)*AMBG[k];if(want>.002&&!amb.src[k]&&amb.buf[k]){const s=ctx.createBufferSource();s.buffer=amb.buf[k];s.loop=true;s.connect(amb.ch[k]);s.start(t,Math.random()*amb.buf[k].duration);amb.src[k]=s;}
      const g=amb.ch[k].gain;g.cancelScheduledValues(t);g.setTargetAtTime(want,t,1.2);}
    const o=amb.out.gain;o.cancelScheduledValues(t);o.setTargetAtTime(unitVol*unitVol*.9,t,.4);o.setTargetAtTime(0,t+2.5,.6);}   // falls silent if the game stops calling (menus, a hidden tab)
  function engines(L,sp){if(!ctx||ctx.state!=='running')return;engBuild();if(!eng)return;engSamples(sp||0,L.ws||0);const t=ctx.currentTime,G0={rumble:.9,clank:.18,hum:.45,rotor:.8,jet:.3,steps:.12,whine:.07};
    for(const k in G0){const g=eng.ch[k].gain;g.cancelScheduledValues(t);g.setTargetAtTime((L[k]||0)*G0[k],t,.25);}
    eng.ch.rumbleO.frequency.setTargetAtTime(32+sp*34,t,.4);eng.ch.humO.frequency.setTargetAtTime(62+sp*60,t,.4);eng.ch.clankL.frequency.setTargetAtTime(4+sp*11,t,.4);if(eng.ch.whineO){eng.ch.whineO.frequency.setTargetAtTime(300+(L.ws||0)*900,t,.3);eng.ch.whineO2.frequency.setTargetAtTime(900+(L.ws||0)*2700,t,.3);}
    const o=eng.out.gain,lv=unitVol*unitVol*.5;o.cancelScheduledValues(t);o.setTargetAtTime(lv,t,.15);o.setTargetAtTime(0,t+.8,.3);}
  let sirenUntil=0,sirenBuf=null,sirenLoading=false;
  const GAIN=.3; // overall music level (was .9; three times quieter)
  const BPM=96,S16=60/BPM/4;
  // snare: A accent, x hit, g ghost, r buzz roll, f flam, . rest
  const SN=['A.xgA.x.A.xgA.xg','A.x.A.xgA.x.rrA.','A.xgA.x.A.xgAgx.','f.xxA.x.A.x.A.xg',
            'A.xgA.x.A.xgA.xg','A.x.A.xgA.x.rrA.','A.xgAgx.A.xgA.x.','rrrrrrrrA...A.A.'];
  const BD=['B.......B.......','B.......B.......','B.......B.......','B.......B...b.b.',
            'B.......B.......','B.......B.......','B...b...B...b...','B...B...B...B...'];
  const TM=['................','................','........t.t.t...','................',
            '................','..........t.t...','................','................'];
  function init(){
    if(ctx)return;
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    ctx=new AC();setTimeout(()=>sbLoad(),300);
    setTimeout(()=>{if(!sirenBuf&&!sirenLoading&&ctx){sirenLoading=true;fetch('sfx/siren.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>ctx.decodeAudioData(b)).then(b=>{sirenBuf=b;}).catch(()=>{});}},2000);   // (v23.96) fetch the siren early
    const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=3;outBus=comp;
    master=ctx.createGain();master.gain.value=muted?0:vol*vol*GAIN;master.connect(comp);comp.connect(ctx.destination);
    // a little room: short feedback delay for hall ambience
    const d=ctx.createDelay();d.delayTime.value=.09;const fb=ctx.createGain();fb.gain.value=.22;const wet=ctx.createGain();wet.gain.value=.18;
    master.connect(d);d.connect(fb);fb.connect(d);d.connect(wet);wet.connect(comp);
    snBus=ctx.createBiquadFilter();snBus.type='bandpass';snBus.frequency.value=2600;snBus.Q.value=.7;
    const snHp=ctx.createBiquadFilter();snHp.type='highpass';snHp.frequency.value=900;snBus.connect(snHp);snHp.connect(master);
    lowBus=ctx.createBiquadFilter();lowBus.type='lowpass';lowBus.frequency.value=900;lowBus.connect(master);
    hiBus=ctx.createBiquadFilter();hiBus.type='highpass';hiBus.frequency.value=5200;hiBus.connect(master);
    const len=ctx.sampleRate;noise=ctx.createBuffer(1,len,ctx.sampleRate);const ch=noise.getChannelData(0);for(let i=0;i<len;i++)ch[i]=Math.random()*2-1;
  }
  function env(g,t,peak,dec){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+.002);g.gain.exponentialRampToValueAtTime(.0008,t+dec);}
  function snare(t,v){
    const n=ctx.createBufferSource();n.buffer=noise;const g=ctx.createGain();env(g,t,.55*v,.16+.06*v);
    n.connect(g);g.connect(snBus);n.start(t,Math.random()*.5);n.stop(t+.3);
    if(v<.3)return; // ghost notes skip the drum-head tone
    const o=ctx.createOscillator();o.type='triangle';o.frequency.setValueAtTime(240,t);o.frequency.exponentialRampToValueAtTime(170,t+.05);
    const og=ctx.createGain();env(og,t,.35*v,.07);o.connect(og);og.connect(master);o.start(t);o.stop(t+.1);
  }
  function bass(t,v){
    const o=ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(42,t+.18);
    const g=ctx.createGain();env(g,t,.45*v,.4);o.connect(g);g.connect(master);o.start(t);o.stop(t+.5);
    const n=ctx.createBufferSource();n.buffer=noise;const ng=ctx.createGain();env(ng,t,.09*v,.04);
    n.connect(ng);ng.connect(lowBus);n.start(t);n.stop(t+.06);
  }
  function tom(t,v){
    const o=ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(180,t);o.frequency.exponentialRampToValueAtTime(110,t+.15);
    const g=ctx.createGain();env(g,t,.38*v,.3);o.connect(g);g.connect(master);o.start(t);o.stop(t+.35);
  }
  function crash(t){
    const n=ctx.createBufferSource();n.buffer=noise;
    const g=ctx.createGain();env(g,t,.22,1.8);n.connect(g);g.connect(hiBus);n.start(t);n.stop(t+2);
  }
  function play(t){
    const b=bar%8,s=step;const sc=SN[b][s],bc=BD[b][s],tc=TM[b][s];
    const swell=b===7&&s<8?.35+s/8*.65:1;
    if(sc==='A')snare(t,1);else if(sc==='x')snare(t,.62);else if(sc==='g')snare(t,.22);
    else if(sc==='f'){snare(t-.018,.3);snare(t,1);}
    else if(sc==='r'){for(let k=0;k<4;k++)snare(t+k*S16/4,(.3+.25*(k%2))*swell);}
    if(bc==='B')bass(t,1);else if(bc==='b')bass(t,.6);
    if(tc==='t')tom(t,.8);
    if(s===0&&bar%16===0)crash(t);
  }
  function tick(){
    if(!ctx)return;
    while(next<ctx.currentTime+.3){play(next);next+=S16;step++;if(step===16){step=0;bar++;
      // the march hands over to the next track in the rotation after DRUM_BARS (it loops when it plays alone)
      if(bar>=DRUM_BARS&&!repeat&&enabledIds().some(id=>id!=='drum')){clearInterval(timer);timer=null;setTimeout(advance,(next-ctx.currentTime)*1000+1800);return;}}}
  }

  // ---- rotation: the built-in march plus tracks the player adds (stored in this browser's IndexedDB) ----
  const DRUM_BARS=48,FILE_GAIN=.75;
  // built-in tracks, in rotation order. The main theme comes first, so it is what plays by default.
  const tracks=[];
  tracks.push({id:'theme',name:'Main theme',builtin:true,url:'music/menu.mp4'});   // (v26.39) streams from the asset store (was 2 MB packed into the page)
  // longer tracks ship as files next to the page (music/...) and stream from there
  tracks.push({id:'battle2',name:'Pensive',builtin:true,url:'music/battle2.mp3'});
  tracks.push({id:'battle3',name:'Goodbye Brother',builtin:true,url:'music/battle3.mp3'});   // v23.96
  tracks.push({id:'purity',name:'Purity of Heart',builtin:true,url:'music/purity.mp3'});   // v23.96
  tracks.push({id:'whatnow',name:'What Do We Do Now',builtin:true,url:'music/whatnow.mp3'});   // v25.35
  tracks.push({id:'rebuild',name:'We Rebuild',builtin:true,url:'music/rebuild.mp3'});   // v25.35
  tracks.push({id:'appeal',name:'An Appeal to Heaven',builtin:true,url:'music/appeal.mp3'});   // v25.36
  tracks.push({id:'sender',name:'Return to Sender',builtin:true,url:'music/sender.mp3'});   // v25.40
  // the embedded theme is decoded from base64 into a Blob the first time it plays (nothing is fetched)
  function blobOf(t){if(!t.blob&&t.data){const b64=t.data.slice(t.data.indexOf(',')+1),bin=atob(b64),u=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);t.blob=new Blob([u],{type:t.data.slice(5,t.data.indexOf(';'))});}return t.blob;}
  let want=null,off=new Set(),cur=null,fileEl=null,fileGain=null,fileUrl=null,listeners=[];
  // (v25.39) music player: pause/resume by the player, shuffle, repeat one track
  let userPaused=false,shuffle=false,repeat=false;
  try{shuffle=localStorage.getItem('ventora.shuffle')==='1';repeat=localStorage.getItem('ventora.repeat')==='1';}catch(e){}
  try{off=new Set(JSON.parse(localStorage.getItem('ventora.tracksOff')||'[]'));if(localStorage.getItem('ventora.tracksOffV')!=='2'){off.clear();localStorage.setItem('ventora.tracksOff','[]');localStorage.setItem('ventora.tracksOffV','2');}}catch(e){}   // (v25.56) once: re-tick every track (a failed load used to untick tracks for good)
  const failed=new Set();   // (v25.56) tracks that failed to load this session: skipped until the page reloads, never saved as unticked
  const saveOff=()=>{try{localStorage.setItem('ventora.tracksOff',JSON.stringify([...off]));}catch(e){}};
  const enabledIds=()=>tracks.filter(t=>!off.has(t.id)&&!failed.has(t.id)).map(t=>t.id);
  const changed=()=>{for(const f of listeners)try{f();}catch(e){}};
  const DB={
    open(){return new Promise((res,rej)=>{try{const r=indexedDB.open('ventora-music',1);r.onupgradeneeded=()=>r.result.createObjectStore('tracks',{keyPath:'id'});
      r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}catch(e){rej(e);}});},
    async run(mode,fn){const db=await DB.open();return new Promise((res,rej)=>{const tx=db.transaction('tracks',mode),st=tx.objectStore('tracks');const r=fn(st);
      tx.oncomplete=()=>res(r&&r.result);tx.onerror=()=>rej(tx.error);});},
    all(){return DB.run('readonly',st=>st.getAll());},put(t){return DB.run('readwrite',st=>st.put(t));},del(id){return DB.run('readwrite',st=>st.delete(id));}};
  const ready=DB.all().then(list=>{for(const t of (list||[]).sort((a,b)=>a.added-b.added))tracks.push({id:t.id,name:t.name,blob:t.blob});changed();}).catch(()=>{});
  function fileGainValue(){return muted?0:vol*vol*FILE_GAIN;}
  function stopCurrent(){
    if(timer){clearInterval(timer);timer=null;}
    if(fileEl){fileEl.pause();fileEl.removeAttribute('src');fileEl.load();}
    if(fileUrl){URL.revokeObjectURL(fileUrl);fileUrl=null;}
  }
  function playTrack(t){
    stopCurrent();cur=t?t.id:null;userPaused=false;
    if(!t||!ctx){changed();return;}
    if(t.id==='drum'){next=ctx.currentTime+.08;step=0;bar=0;timer=setInterval(tick,90);changed();return;}
    if(!fileEl){fileEl=new Audio();fileEl.preload='auto';
      try{const src=ctx.createMediaElementSource(fileEl);fileGain=ctx.createGain();fileGain.gain.value=fileGainValue();src.connect(fileGain);fileGain.connect(ctx.destination);}
      catch(e){fileGain=null;}
      fileEl.addEventListener('ended',()=>{if(repeat&&cur){fileEl.currentTime=0;fileEl.play().catch(()=>{});}else playRandom();});   // (v25.59, Keegan) when a song ends, any other song may follow
      fileEl.addEventListener('error',()=>{if(fileEl.getAttribute('src')&&cur&&cur!=='drum'){failed.add(cur);changed();advance();}});}
    if(!fileGain)fileEl.volume=Math.min(1,fileGainValue());
    if(t.url){fileUrl=null;fileEl.src=t.url;}else{fileUrl=URL.createObjectURL(blobOf(t));fileEl.src=fileUrl;}fileEl.play().catch(()=>{});changed();
  }
  function playRandom(){const ids=enabledIds().filter(id=>id!==cur&&id!=='theme');const pool=ids.length?ids:enabledIds();if(!pool.length){playTrack(null);return;}playTrack(tracks.find(t=>t.id===pool[Math.floor(Math.random()*pool.length)]));}
  function advance(dir=1){
    const ids=enabledIds();if(!ids.length){playTrack(null);return;}
    if(shuffle&&dir>0&&ids.length>1){const pool=ids.filter(id=>id!==cur);playTrack(tracks.find(t=>t.id===pool[Math.floor(Math.random()*pool.length)]));return;}
    const i=tracks.findIndex(t=>t.id===cur);
    for(let k=1;k<=tracks.length;k++){const t=tracks[((i+dir*k)%tracks.length+tracks.length)%tracks.length];if(!off.has(t.id)&&!failed.has(t.id)){playTrack(t);return;}}
  }
  function applyGain(){
    if(master)master.gain.setTargetAtTime(muted?0:vol*vol*GAIN,ctx.currentTime,.05);
    if(fileGain)fileGain.gain.setTargetAtTime(fileGainValue(),ctx.currentTime,.05);else if(fileEl)fileEl.volume=Math.min(1,fileGainValue());
  }
  return {
    // jump to a particular track (the main theme on the menus, the battle track in a match) if it is ticked
    play(id){init();if(!ctx){want=id;return;}if(userPaused)return;if(ctx.state==='suspended')ctx.resume();const t=tracks.find(q=>q.id===id);
      if(!t||off.has(id)){if(!cur){const first=tracks.find(q=>!off.has(q.id));if(first)playTrack(first);}return;}
      if(cur!==id)playTrack(t);},
    start(){init();if(!ctx)return;if(userPaused)return;if(ctx.state==='suspended')ctx.resume();if(cur){if(fileEl&&cur!=='drum'&&fileEl.paused&&fileEl.getAttribute('src'))fileEl.play().catch(()=>{});return;}
      if(want){const w=want;want=null;const t=tracks.find(q=>q.id===w&&!off.has(q.id));if(t){playTrack(t);return;}}
      const first=tracks.find(t=>!off.has(t.id));if(first)playTrack(first);},
    ambience(L){ambience(L);},
    setVol(v){vol=v;try{localStorage.setItem('ventora.vol',String(v));}catch(e){}applyGain();},
    setMute(m){muted=m;try{localStorage.setItem('ventora.mute',m?'1':'0');}catch(e){}applyGain();},
    get tracks(){return tracks.map(t=>({id:t.id,name:t.name,builtin:!!t.builtin,on:!off.has(t.id),playing:t.id===cur}));},
    get current(){const t=tracks.find(q=>q.id===cur);return t?t.name:null;},
    onChange(f){listeners.push(f);},ready,
    setEnabled(id,on){if(on)off.delete(id);else off.add(id);saveOff();
      if(!ctx){changed();return;}
      if(!on&&id===cur)advance();else if(on&&!cur)advance();else changed();},
    random(){init();if(!ctx)return;if(userPaused)return;if(ctx.state==='suspended')ctx.resume();playRandom();},   // (v25.59) a battle starts on a random song
    skip(){init();if(!ctx)return;if(ctx.state==='suspended')ctx.resume();advance();},
    // ---- music player controls ----
    prev(){init();if(!ctx)return;if(ctx.state==='suspended')ctx.resume();
      if(cur&&cur!=='drum'&&fileEl&&fileEl.currentTime>3&&!userPaused){fileEl.currentTime=0;changed();return;}advance(-1);},
    pick(id){init();if(!ctx)return;if(ctx.state==='suspended')ctx.resume();const t=tracks.find(q=>q.id===id);if(!t)return;
      failed.delete(id);if(off.has(id)){off.delete(id);saveOff();}playTrack(t);},
    togglePause(){init();if(!ctx)return;if(ctx.state==='suspended')ctx.resume();
      if(userPaused){userPaused=false;if(!cur){advance();return;}
        if(cur==='drum'){if(!timer){next=ctx.currentTime+.08;timer=setInterval(tick,90);}}else if(fileEl)fileEl.play().catch(()=>{});changed();return;}
      if(!cur){advance();return;}
      userPaused=true;if(timer){clearInterval(timer);timer=null;}if(fileEl)fileEl.pause();changed();},
    get paused(){return userPaused||!cur;},
    get shuffle(){return shuffle;},get repeat(){return repeat;},
    setShuffle(v){shuffle=!!v;try{localStorage.setItem('ventora.shuffle',v?'1':'0');}catch(e){}changed();},
    setRepeat(v){repeat=!!v;try{localStorage.setItem('ventora.repeat',v?'1':'0');}catch(e){}changed();},
    // playback position of a file track in seconds ({t,d}); null for the drum march (it is generated live)
    get pos(){if(!cur||cur==='drum'||!fileEl||!isFinite(fileEl.duration))return null;return {t:fileEl.currentTime,d:fileEl.duration};},
    seek(f){if(fileEl&&cur&&cur!=='drum'&&isFinite(fileEl.duration))fileEl.currentTime=Math.max(0,Math.min(1,f))*fileEl.duration;},
    async add(file){const t={id:'u'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:file.name.replace(/\.[^.]+$/,'').slice(0,80)||'Untitled',blob:file,added:Date.now()};
      let saved=true;try{await DB.put(t);}catch(e){saved=false;}
      tracks.push({id:t.id,name:t.name,blob:file});changed();return saved;},
    async remove(id){const i=tracks.findIndex(t=>t.id===id);if(i<0||tracks[i].builtin)return;
      if(id===cur)advance();tracks.splice(i,1);off.delete(id);saveOff();try{await DB.del(id);}catch(e){}
      if(cur===id)playTrack(null);changed();},
    // soft two-note chime for map pings (much quieter than the alarm). Alerts follow the alerts volume.
    ping(){init();if(!ctx||alertVol<=0)return;if(sfx('ping',alertVol*alertVol*.22,{bus:ctx.destination,jit:0}))return;const t=ctx.currentTime,lvl=alertVol*alertVol*.07;
      for(const [f,d] of [[988,0],[1319,.12]]){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=f;
        g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(lvl,t+d+.015);g.gain.exponentialRampToValueAtTime(.0001,t+d+.5);o.connect(g);g.connect(ctx.destination);o.start(t+d);o.stop(t+d+.55);}},
    // two-tone air raid klaxon
    alarm(){init();if(!ctx||alertVol<=0)return;if(sfx('alarm',alertVol*alertVol*.32,{bus:ctx.destination,jit:0}))return;const t=ctx.currentTime,g=ctx.createGain(),o=ctx.createOscillator();o.type='square';
      const lvl=alertVol*alertVol*.25;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lvl,t+.03);g.gain.setValueAtTime(lvl,t+1.05);g.gain.linearRampToValueAtTime(0,t+1.2);
      for(let k=0;k<4;k++)o.frequency.setValueAtTime(k%2?560:740,t+k*.3);const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1800;
      o.connect(lp);lp.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+1.25);},
    // missile launch: a wailing civil-defence siren (two detuned horns sweeping up, holding, and falling). Two wails when it's
    // coming for you. A siren already sounding isn't restarted.
    // (v23.96) the recorded WW2 air-raid siren (sfx/siren.mp3, cut to 8.5 s): the whole rise and fall when the missile is coming for
    // you, the first 4 s (softer) for any other launch. Until it has loaded, the synthesized siren below stands in.
    siren(incoming){init();if(!ctx||alertVol<=0)return;if(ctx.state==='suspended')ctx.resume();
      const t=ctx.currentTime;if(t<sirenUntil)return;
      if(!sirenBuf&&!sirenLoading){sirenLoading=true;fetch('sfx/siren.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>ctx.decodeAudioData(b)).then(b=>{sirenBuf=b;}).catch(()=>{});}
      if(sirenBuf){const src=ctx.createBufferSource(),g=ctx.createGain(),T=incoming?sirenBuf.duration:4,lvl=alertVol*alertVol*(incoming?1:.6);src.buffer=sirenBuf;
        g.gain.setValueAtTime(lvl,t);if(!incoming){g.gain.setValueAtTime(lvl,t+T-1.2);g.gain.linearRampToValueAtTime(0,t+T);}
        src.connect(g);g.connect(ctx.destination);src.start(t,0,T);sirenUntil=t+T;return;}
      const n=incoming?2:1,up=1.3,hold=.5,down=1.5,w=up+hold+down,lo=260,hi=760,lvl=alertVol*alertVol*(incoming?.3:.2);sirenUntil=t+n*w;
      const g=ctx.createGain(),lp=ctx.createBiquadFilter(),trem=ctx.createOscillator(),tg=ctx.createGain();
      lp.type='lowpass';lp.frequency.value=2400;lp.Q.value=.8;
      trem.frequency.value=7;tg.gain.value=lvl*.12;trem.connect(tg);tg.connect(g.gain);   // the rotor's flutter
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lvl,t+.25);g.gain.setValueAtTime(lvl,t+n*w-.6);g.gain.linearRampToValueAtTime(0,t+n*w);
      for(const [type,mul] of [['sawtooth',1],['square',1.26],['sawtooth',.5]]){const o=ctx.createOscillator(),og=ctx.createGain();o.type=type;og.gain.value=type==='square'?.35:mul<1?.5:.6;
        o.frequency.setValueAtTime(lo*mul,t);
        for(let k=0;k<n;k++){const s=t+k*w;o.frequency.setValueAtTime(lo*mul,s);o.frequency.exponentialRampToValueAtTime(hi*mul,s+up);o.frequency.setValueAtTime(hi*mul,s+up+hold);o.frequency.exponentialRampToValueAtTime(lo*mul,s+w);}
        o.connect(og);og.connect(lp);o.start(t);o.stop(t+n*w+.05);}
      lp.connect(g);g.connect(ctx.destination);trem.start(t);trem.stop(t+n*w+.05);},
    setAlertVol(v){alertVol=Math.max(0,Math.min(1,v));try{localStorage.setItem('dawgs.alertVol',String(alertVol));}catch(e){}},
    sfx(k,l,o){return sfx(k,uv(l),o);},
    held(k,l,o){const h=sfxHeld(k,uv(l),o);return h&&{set:x=>h.set(uv(x)),stop:h.stop};},   // (v25.87)
    setUnitVol(v){unitVol=Math.max(0,Math.min(1,v));try{localStorage.setItem('dawgs.unitVol',String(unitVol));}catch(e){}},get unitVol(){return unitVol;},engines,brrt,collapse,nukeSnd,artyHit,geiger,mgBurst,rifleShot,gunShot,macCharge,macFire,zepAuto,zepAA,reloadClick,sniperShot,
    get vol(){return vol;},get muted(){return muted;},get alertVol(){return alertVol;}
  };
})();

// ---- volume controls (main settings + pause menu share state) ----
function syncVol(){
  for(const el of $$('#volMain,#volPause'))el.value=Math.round(Music.vol*100);
  for(const el of $$('.alertSlider'))el.value=Math.round(Music.alertVol*100);
  for(const el of $$('.alertOut'))el.textContent=Music.alertVol>0?Math.round(Music.alertVol*100)+'%':'Off';
  for(const el of $$('.unitSlider'))el.value=Math.round(Music.unitVol*100);
  for(const el of $$('.unitOut'))el.textContent=Music.unitVol>0?Math.round(Music.unitVol*100)+'%':'Off';
  for(const el of $$('.volOut'))el.textContent=Music.muted?'Muted':Math.round(Music.vol*100)+'%';
  for(const el of $$('.volMute'))el.checked=Music.muted;
}
let alertTest=0;
for(const el of $$('.alertSlider'))el.addEventListener('input',()=>{Music.setAlertVol(el.value/100);syncVol();
  clearTimeout(alertTest);alertTest=setTimeout(()=>Music.alarm(),250);});   // a short sample at the new level
for(const el of $$('.unitSlider'))el.addEventListener('input',()=>{Music.setUnitVol(el.value/100);syncVol();});
for(const el of $$('#volMain,#volPause'))el.addEventListener('input',()=>{Music.setVol(el.value/100);if(Music.muted&&el.value>0)Music.setMute(false);Music.start();syncVol();});
for(const el of $$('.volMute'))el.addEventListener('change',()=>{Music.setMute(el.checked);Music.start();syncVol();});
syncVol();
// ---- music rotation list (Settings) ----
function renderPlaylist(){
  const ul=$('#playlist');if(!ul)return;
  ul.innerHTML='';
  for(const t of Music.tracks){const li=document.createElement('li');li.className=t.on?'on':'';
    const cb=document.createElement('input');cb.type='checkbox';cb.checked=t.on;cb.setAttribute('aria-label','Play '+t.name+' in the rotation');
    cb.addEventListener('change',()=>{Music.setEnabled(t.id,cb.checked);});
    const nm=document.createElement('button');nm.className='tn';nm.textContent=t.name;nm.title='Play '+t.name+' now';
    nm.addEventListener('click',()=>Music.pick(t.id));if(t.playing)li.classList.add('cur');
    const tag=document.createElement('small');tag.textContent=t.playing?'Playing':t.builtin?'Built-in':'Your file';
    li.append(cb,nm,tag);
    if(!t.builtin){const del=document.createElement('button');del.className='del';del.textContent='×';del.title='Remove '+t.name;del.setAttribute('aria-label','Remove '+t.name);
      del.addEventListener('click',()=>Music.remove(t.id));li.append(del);}else li.append(document.createElement('span'));
    ul.append(li);}
  const now=Music.current;for(const el of $$('.nowPlaying'))el.textContent=now||'Nothing playing';
}
Music.onChange(renderPlaylist);renderPlaylist();
// ---- (v25.39) music player (Settings + pause menu) ----
{const IC={prev:'<svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>',next:'<svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5v14l11-7z"/></svg>',
    play:'<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>',pause:'<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>'};
  const fmt=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
  let dragging=false;
  for(const el of $$('.mpPrev')){el.innerHTML=IC.prev;el.addEventListener('click',()=>Music.prev());}
  for(const el of $$('.mpNext')){el.innerHTML=IC.next;el.addEventListener('click',()=>Music.skip());}
  for(const el of $$('.mpPlay'))el.addEventListener('click',()=>Music.togglePause());
  for(const el of $$('.mpShuf'))el.addEventListener('click',()=>Music.setShuffle(!Music.shuffle));
  for(const el of $$('.mpRep'))el.addEventListener('click',()=>Music.setRepeat(!Music.repeat));
  for(const el of $$('.mpSeek')){el.addEventListener('pointerdown',()=>{dragging=true;});
    el.addEventListener('input',()=>{const p=Music.pos;if(p)for(const t of $$('.mpT'))t.textContent=fmt(el.value/1000*p.d);});
    el.addEventListener('change',()=>{Music.seek(el.value/1000);dragging=false;tickPlayer();});}
  function syncPlayer(){
    const now=Music.current,pz=Music.paused;
    for(const el of $$('.mpTitle'))el.textContent=now?(pz?now+' (paused)':now):'Nothing playing';
    for(const el of $$('.mpPlay')){el.innerHTML=pz?IC.play:IC.pause;el.setAttribute('aria-label',pz?'Play':'Pause');}
    for(const el of $$('.mpShuf'))el.setAttribute('aria-pressed',String(Music.shuffle));
    for(const el of $$('.mpRep'))el.setAttribute('aria-pressed',String(Music.repeat));
    tickPlayer();}
  function tickPlayer(){const p=Music.pos;
    for(const el of $$('.mpSeek')){el.disabled=!p;if(!dragging)el.value=p&&p.d>0?Math.round(p.t/p.d*1000):0;}
    if(!dragging)for(const el of $$('.mpT'))el.textContent=p?fmt(p.t):'0:00';
    for(const el of $$('.mpD'))el.textContent=p?fmt(p.d):(Music.current==='Drum march'?'live':'0:00');}
  Music.onChange(syncPlayer);syncPlayer();
  setInterval(()=>{if($$('.mplayer').some(el=>el.getClientRects().length))tickPlayer();},500);
}
{const msg=t=>{const p=$('#plMsg');p.textContent=t||'';p.hidden=!t;};
  $('#trackAdd').addEventListener('click',()=>$('#trackFile').click());
  $('#trackFile').addEventListener('change',async e=>{const files=[...e.target.files];e.target.value='';let n=0,big=0,unsaved=0;
    for(const f of files){if(!/^audio\//.test(f.type)&&!/\.(mp3|ogg|oga|wav|m4a|aac|flac|webm|opus)$/i.test(f.name))continue;if(f.size>80*1024*1024){big++;continue;}
      if(!(await Music.add(f)))unsaved++;n++;}
    msg([n?`Added ${n} track${n>1?'s':''}.`:'',big?`${big} file${big>1?'s were':' was'} over 80 MB and skipped.`:'',unsaved?'This browser would not save them, so they last until you close the page.':''].filter(Boolean).join(' '));});
}
// browsers only allow sound after the first click
addEventListener('pointerdown',()=>Music.start(),{once:true});

// ---- screens ----
let game=null,cfg=null;
if(window.__dawgsTest){Object.defineProperty(window,'game',{get:()=>game});Object.defineProperty(window,'cfg',{get:()=>cfg});window.startDevtest=()=>startDevtest();window.bootWithT=c=>bootWith(c);window._Music=()=>Music;window.quitT=()=>quitToMenu();window._MP=()=>MP;window._renderMP=()=>renderMP();}   // (v26.35) test hooks (tools/quick-test.js)
function show(id){
  closePop();
  for(const s of $$('.screen'))s.hidden=s.id!==id;
  if(id==='mainMenu'&&!game)Music.play('theme');   // the menus always open on the main theme
  if(id==='mainMenu')try{renderResume();}catch(e){}
  $('#modal').hidden=!id;
  document.body.classList.toggle('inmenu',!game);
  if(typeof MenuBG!=='undefined')MenuBG.sync(!game&&!!id&&id!=='campScreen');   // battle backdrop behind the menus
  const first=id&&$('#'+id+' [data-focus]');if(first)first.focus();
}

// ---- game setup state ----
const MAPS=SIM.MAPS,POOL=SIM.AI_POOL;
// the main menu (v23.92): the five flags under the title, and the Dawgs' own voice across the top, one line at a time
{const fr=document.getElementById('flagRow');if(fr)fr.innerHTML=[SIM.PLAYER_FACTION,...SIM.AI_BASE].map(f=>`<figure title="${f.name}: ${f.blurb}">${FLAGS.img(f.flag,1)}<figcaption>${f.player?'Dawgs':f.short}</figcaption></figure>`).join('');
  const LINES=['They were only friends. Then the world pushed back. Now the Dawgs rise together, and they will not kneel.',
    'They drew their borders around our homes and called it order. They named us strays. Let them come. Every Dawg is a wall.',
    'The Crimson Legion marches in red. Good. Red was the colour of this ground before they came, and it will be again.',
    'The Worshippers of the Tribal Skull kneel to a god-king called Ra and wear our fallen as masks. Their general Vincent drags our people into the desert in chains. We are coming for every one of them.',
    'They say no captive of the Tribal Skull ever walks out of the pyramids. Then the Dawgs will walk in.',
    'The Iron Covenant kneels to the thing in the crater and calls it god, and calls us the heresy in its path. Let their prophets come down from their towers and see what a heretic can do.',
    'They chant that the rings will lift the faithful to glory. We dig our trenches, load our guns and wait for the faithful.',
    'The Ear Gaugers come screaming in on the Bavarian works, ear gauges you could post a letter through, and flip half their own cars on the way. Let them come. Our wire is cheaper than their engines.',
    // (v23.96) a stand at the pass: one defiant answer for each army hunting us
    'The Crimson Legion sent word that their guns are so many, their shells will blot out the sun. Good. Then the Dawgs will fight in the shade.',
    'Vincent of the Tribal Skull demands our rifles, our banners and our skulls for his altar. Tell him to come and take them. We will be waiting at the gate.',
    'The Covenant promises its faithful they will be one with the star by nightfall. Let them march. This ground is held by the Dawgs, and their god will have to wait.',
    'The Ear Gaugers say the roar of their engines will drown out our guns. Let them rev. They crash their own cars for sport. We will only finish the job.',
    'Remember this day, brothers and sisters. A handful of strays held the line against four empires, and the empires broke first.',
    // (v24.0) the old soldier telling it afterwards, by the fire: the war as a story the Dawgs will tell their children
    'They came at us from every border of the burning world. The Legion in red, the Tribal Skull in gold and bone, the Covenant singing, the Ear Gaugers screaming. And waiting in the mud for all of them: a few hundred strays and a flag.',
    'Their generals had maps, schedules and a hundred thousand rounds. We had a ridge, a rail line and a reason. History only remembers one of those.',
    'No Dawg was raised for war. We were mechanics, farmers, drivers, cooks. The war came for our streets anyway, so we became the war.',
    'Our sergeant never told us to be brave. He told us to hold the line, keep our rifles clean, and never let the colours touch the ground. The rest followed.',
    'Mark it well: the Covenant prayed, the Legion shouted, the Tribal Skull chanted to its sun-god and the Ear Gaugers revved. The Dawgs only dug.',
    'Some will tell you the strays won because they were lucky. Ask the four armies that came to bury them how lucky they felt.',
    'So remember us. Not as soldiers, not as heroes. As the ones who were told to kneel, and stood.',
    'Four armies, one target. Let the whole world take aim at us. It only proves we are worth fearing.',
    'We did not start this war. We will be the ones who end it.'];
  const el=document.getElementById('menuVoice');let k=0;
  if(el&&!matchMedia('(prefers-reduced-motion: reduce)').matches)setInterval(()=>{if(el.offsetParent===null)return;el.style.opacity='0';setTimeout(()=>{k=(k+1)%LINES.length;el.textContent=LINES[k];el.style.opacity='';},900);},9600);}   // (v23.96) each line holds about 1.5 s longer
let setup={map:'fourcrowns',mode:'ffa',fog:true,ai:[{p:0,team:2},{p:1,team:2},{p:2,team:2}]};
// health bars over every unit, or only selected / damaged ones (kept in this browser)
window.UI_PREFS=window.UI_PREFS||{hpAlways:true};if(UI_PREFS.waterHi==null)UI_PREFS.waterHi=true;
{const el=document.getElementById('gore');try{const v=localStorage.getItem('dawgs.gore');if(v!=null)UI_PREFS.gore=v==='1';}catch(e){}if(UI_PREFS.gore==null)UI_PREFS.gore=true;
  if(el){el.checked=UI_PREFS.gore;el.addEventListener('change',()=>{UI_PREFS.gore=el.checked;try{localStorage.setItem('dawgs.gore',el.checked?'1':'0');}catch(e){}});}}
{const el=document.getElementById('perfMode');try{UI_PREFS.perf=localStorage.getItem('dawgs.perf')==='1';}catch(e){}   // (v23.96)
  if(el){el.checked=!!UI_PREFS.perf;el.addEventListener('change',()=>{UI_PREFS.perf=el.checked;try{localStorage.setItem('dawgs.perf',el.checked?'1':'0');}catch(e){}});}}
{const el=document.getElementById('waterHi');try{const v=localStorage.getItem('ventora.waterHi');if(v!=null)UI_PREFS.waterHi=v==='1';}catch(e){}
  if(el){el.checked=UI_PREFS.waterHi;el.addEventListener('change',()=>{UI_PREFS.waterHi=el.checked;try{localStorage.setItem('ventora.waterHi',el.checked?'1':'0');}catch(e){}});}}
// middle mouse drag: orbit the camera (Shift pans), or pan it (Shift orbits). Kept in this browser.
{try{UI_PREFS.midPan=localStorage.getItem('ventora.midPan')==='1';}catch(e){UI_PREFS.midPan=false;}
  const bs=[...document.querySelectorAll('#midMode button')],paint=()=>bs.forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.mid==='pan')===!!UI_PREFS.midPan)));
  bs.forEach(b=>b.addEventListener('click',()=>{UI_PREFS.midPan=b.dataset.mid==='pan';paint();try{localStorage.setItem('ventora.midPan',UI_PREFS.midPan?'1':'0');}catch(e){}}));paint();}
{const el=document.getElementById('hpAlways');try{const v=localStorage.getItem('ventora.hpAlways');if(v!=null)UI_PREFS.hpAlways=v==='1';}catch(e){}
  el.checked=UI_PREFS.hpAlways;el.addEventListener('change',()=>{UI_PREFS.hpAlways=el.checked;try{localStorage.setItem('ventora.hpAlways',el.checked?'1':'0');}catch(e){}});}
// (v26.18) strategic zoom: past this camera distance units draw as army-coloured icons (kept in this browser)
{const el=document.getElementById('iconDist'),out=document.getElementById('iconDistOut');
  const apply=v=>{v=Math.max(200,Math.min(600,v||320));UI_PREFS.iconD=v;el.value=v;out.textContent=v+' m';};   // (v26.52) twice the old range (100-300) and default (160)
  let v0=320;try{const v2=parseFloat(localStorage.getItem('dawgs.iconD2')),v1=parseFloat(localStorage.getItem('dawgs.iconD'));if(!isNaN(v2))v0=v2;else if(!isNaN(v1))v0=v1*2;}catch(e){}apply(v0);   // a distance set before is doubled once
  el.addEventListener('input',()=>{apply(+el.value);try{localStorage.setItem('dawgs.iconD2',String(el.value));}catch(e){}});}
// interface size: scales the battle HUD (kept in this browser)
{const el=document.getElementById('uiScale'),out=document.getElementById('uiOut'),au=document.getElementById('uiAuto');
  // (v26.30) Auto: 115% on a full HD window, smaller on smaller ones (85% at 1280 x 720), so the HUD never buries the battlefield
  const fit=()=>Math.round(Math.max(75,Math.min(115,115*Math.min(innerWidth/1700,innerHeight/950)))/5)*5;
  let auto=true,v0=115;try{const v=localStorage.getItem('ventora.ui');if(v!=null&&v!=='auto'&&!isNaN(parseFloat(v))){v0=parseFloat(v);auto=false;}}catch(e){}
  const apply=v=>{v=Math.max(75,Math.min(150,v||115));document.documentElement.style.setProperty('--ui',String(v/100));el.value=v;out.textContent=v+'%'+(auto?' · auto':'');au.checked=auto;};
  apply(auto?fit():v0);addEventListener('resize',()=>{if(auto)apply(fit());});
  el.addEventListener('input',()=>{auto=false;apply(+el.value);try{localStorage.setItem('ventora.ui',el.value);}catch(e){}});
  au.addEventListener('change',()=>{auto=au.checked;apply(auto?fit():+el.value);try{localStorage.setItem('ventora.ui',auto?'auto':el.value);}catch(e){}});}
try{const v=JSON.parse(localStorage.getItem('ventora.setup')||'null');if(v&&MAPS[v.map]&&!MAPS[v.map].hidden&&Array.isArray(v.ai)){setup=v;const used=new Set();for(const a of setup.ai){a.p=Math.max(0,Math.floor(+a.p)||0)%POOL.length;while(used.has(a.p))a.p=(a.p+1)%POOL.length;used.add(a.p);}}}catch(e){}
if(setup.fog===undefined)setup.fog=true;   // fog of war is on unless the player turned it off
if(setup.locals===undefined)setup.locals=true;   // (27.11, Chris) the Locals hold the unclaimed bases unless the player turned them off
// AI armies are listed as "Friendly AI n" (on your team) or "Enemy AI n", numbered within each side
function aiLabels(ais,myTeam,teams){return ais.map(a=>{const P=POOL[a.p]||POOL[0];return {name:P.name,short:P.short};});}   // v23.92: armies go by their faction (and division)
const DIFFS=[['easy','Easy'],['normal','Normal'],['hard','Hard']];
const diffSel=(cls,i,d,can)=>`<select class="diffSel ${cls} ${d||'normal'}" data-i="${i}" aria-label="AI difficulty" title="Difficulty: how aggressively this AI attacks" ${can?'':'disabled'}>${DIFFS.map(([k,l])=>`<option value="${k}" ${(d||'normal')===k?'selected':''}>${l}</option>`).join('')}</select>`;
function maxAI(){return MAPS[setup.map].maxPlayers-1;}
function defaultTeams(){const n=setup.ai.length,allies=Math.floor((n-1)/2);setup.ai.forEach((a,i)=>a.team=i<allies?1:2);}
function clampTeams(){const n=setup.ai.length+1;setup.ai.forEach(a=>{if(!(a.team>=1&&a.team<=n))a.team=2;});}
function addAI(){const used=new Set(setup.ai.map(a=>a.p));let p=0;while(used.has(p)&&p<POOL.length)p++;if(p>=POOL.length)p=0;setup.ai.push({p,team:2,color:null,diff:'normal'});}
function setCount(n){
  n=Math.max(1,Math.min(maxAI(),n));
  while(setup.ai.length<n)addAI();
  setup.ai.length=n;clampTeams();
}
setCount(setup.ai.length);
// ---- army colours: css for the HUD, hex for the 3D accents and paint tint ----
const COLORS=[
  {name:'Militia green',css:'#7cc94f',hex:0x4f9a2c},{name:'Magenta',css:'#e05ad8',hex:0xa0289a},{name:'Sky',css:'#8fc8ff',hex:0x4a88c8},
  {name:'Blue',css:'#6f9bff',hex:0x3566c8},{name:'Red',css:'#e8705f',hex:0xa8382c},{name:'Orange',css:'#f0a15c',hex:0xc0702a},
  {name:'Purple',css:'#b48cf0',hex:0x7a4fc0},{name:'Pink',css:'#f07cc8',hex:0xc04a98},{name:'Teal',css:'#4fd1c5',hex:0x2a9a8f},
  {name:'Yellow',css:'#f2d04a',hex:0xc9a520},{name:'Mint',css:'#7ef0b0',hex:0x3aa06a},{name:'Black',css:'#6e6e6e',hex:0x2e2e2e},
  {name:'Maroon',css:'#b0485e',hex:0x7a2438},{name:'Violet',css:'#b27be6',hex:0x6a2c96},{name:'Olive',css:'#a8b04a',hex:0x6f7a24},{name:'Navy',css:'#5a6ed0',hex:0x2a3a8a},
  {name:'Cyan',css:'#5fd6f0',hex:0x2a98b0},{name:'Brown',css:'#b08a60',hex:0x7a5434},{name:'Lime',css:'#b6f05a',hex:0x6fb02a}];
// colours saved from older versions that no longer exist (tan, grey, white) fall back to the army's own
for(const a of setup.ai)if(a.color&&!COLORS.some(c=>c.css===a.color))a.color=null;if(setup.playerColor&&!COLORS.some(c=>c.css===setup.playerColor))setup.playerColor=null;
const colorKeys=()=>['you',...setup.ai.map((a,i)=>i)];
function colorOf(k){return k==='you'?(setup.playerColor||SIM.PLAYER_FACTION.css):(setup.ai[k].color||POOL[setup.ai[k].p].css);}
function setColorOf(k,css){if(k==='you')setup.playerColor=css;else setup.ai[k].color=css;}
function paletteFor(css){return COLORS.find(c=>c.css===css)||null;}
// picking a colour another army wears swaps the two
function pickColor(k,css){const old=colorOf(k),other=colorKeys().find(q=>q!==k&&colorOf(q)===css);if(other!==undefined)setColorOf(other,old);setColorOf(k,css);}
// no two armies share a colour (e.g. after changing an army to one whose default is taken)
function dedupeColors(){const used=new Set();for(const k of colorKeys()){let c=colorOf(k);
  if(used.has(c)){const free=COLORS.find(q=>!used.has(q.css)&&!colorKeys().some(o=>o!==k&&colorOf(o)===q.css));if(free){setColorOf(k,free.css);c=free.css;}}used.add(c);}}
const pop=document.createElement('div');pop.className='colorPop panel';pop.hidden=true;pop.setAttribute('role','dialog');document.body.appendChild(pop);
let popKey=null,popCb=null;
function closePop(){pop.hidden=true;popKey=null;popCb=null;}
// colours another army already wears are crossed out and can't be picked
function openPop(k,anchor,curCss,cb,taken){
  popKey=k;popCb=cb||null;const cur=curCss||colorOf(k);
  const used=new Set(taken||(k==='lob'?[]:colorKeys().filter(q=>q!==k).map(colorOf)));used.delete(cur);
  pop.innerHTML=`<span class="lbl">Colour</span>`+COLORS.map(c=>{const t=used.has(c.css);
    return `<button data-pick="${c.css}" class="${t?'taken':''}" ${t?'disabled':''} style="background:${c.css}" aria-pressed="${c.css===cur}" title="${c.name}${t?' (taken)':''}" aria-label="${c.name}${t?', taken':''}"></button>`;}).join('');
  pop.hidden=false;const r=anchor.getBoundingClientRect(),pr=pop.getBoundingClientRect();
  pop.style.left=Math.max(8,Math.min(innerWidth-pr.width-8,r.left))+'px';
  pop.style.top=(r.bottom+6+pr.height>innerHeight-8?Math.max(8,r.top-6-pr.height):r.bottom+6)+'px';
  const b=pop.querySelector('[aria-pressed="true"]')||pop.querySelector('button');if(b)b.focus();
}
pop.addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(!b||b.disabled||popKey==null)return;
  if(popCb){const cb=popCb;closePop();cb(b.dataset.pick);return;}pickColor(popKey,b.dataset.pick);closePop();renderSetup();});
addEventListener('pointerdown',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!e.target.closest('.swbtn'))closePop();});
function validate(){
  if(setup.mode==='teams'&&!setup.ai.some(a=>a.team!==1))return 'Put at least one army on another team.';
  return null;
}
function renderSetup(){
  if(!MAPS[setup.map]||MAPS[setup.map].hidden)setup.map=Object.values(MAPS).find(m=>!m.hidden).id;   // (26.77) a library map taken off the list
  const m=MAPS[setup.map];
  $('#mapCards').innerHTML=Object.values(MAPS).filter(mp=>!mp.hidden).map(mp=>`<button class="mapcard${mp.id===setup.map?' on':''}" data-map="${mp.id}" aria-pressed="${mp.id===setup.map}">
      <canvas width="336" height="${Math.round(336*mp.H/mp.W)}" data-preview="${mp.id}"></canvas>
      <span class="mn">${mp.name}</span><span class="mm num">${mp.chaos?'new layout every battle':zonesTxt(mp)} · up to ${mp.maxPlayers} armies</span></button>`).join('');
  for(const c of $$('canvas[data-preview]'))fitPreview(c,c.dataset.preview===setup.map?prevVariant(MAPS[setup.map],setup.ai.length+1,setup.mode==='teams'?1+setup.ai.filter(a=>a.team===1).length:null):MAPS[c.dataset.preview]);
  $('#fogChk').checked=!!setup.fog;$('#locChk').checked=setup.locals!==false;
  $$('#modeSeg button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===setup.mode)));
  dedupeColors();
  const teams=setup.ai.length+1;
  const swatch=(k,label)=>`<button class="swbtn" data-color="${k}" style="background:${colorOf(k)}" title="Change colour" aria-label="Change colour for ${label}" aria-haspopup="dialog"></button>`;
  let rows=`<div class="armyrow you">${swatch('you',SIM.PLAYER_FACTION.name)}<span class="an">${FLAGS.img('dawgs',1)}${SIM.PLAYER_FACTION.name} <small>you</small></span><span></span>${setup.mode==='teams'?'<span class="tfix">Team 1</span>':'<span class="tfix">Alone</span>'}<span></span></div>`;
  const labs=aiLabels(setup.ai,1,setup.mode==='teams');
  setup.ai.forEach((a,i)=>{
    const f={name:labs[i].name},P=POOL[a.p]||POOL[0];
    rows+=`<div class="armyrow">${swatch(i,f.name)}
      <span class="an">${FLAGS.img(P.flag,P.div,'',P.blurb)}<select class="armySel" data-i="${i}" aria-label="Faction">${SIM.AI_BASE.map((b,k)=>`<option value="${k}" ${k===a.p%SIM.AI_BASE.length?'selected':''}>${b.name}</option>`).join('')}</select>${P.div>1?` <small>${['','','2nd','3rd','4th'][P.div]} division</small>`:''}</span>${diffSel('dSel',i,a.diff,true)}
      ${setup.mode==='teams'?`<select class="teamSel" data-i="${i}" aria-label="Team for ${f.name}">${Array.from({length:teams},(_,t)=>`<option value="${t+1}" ${a.team===t+1?'selected':''}>${t===0?'Team 1 (yours)':'Team '+(t+1)}</option>`).join('')}</select>`:'<span class="tfix">Alone</span>'}
      <button class="rmbtn" data-rm="${i}" aria-label="Remove ${f.name}" title="${setup.ai.length<=1?'At least one AI army is needed':'Remove this army'}" ${setup.ai.length<=1?'disabled':''}>×</button></div>`;
  });
  const full=setup.ai.length>=maxAI();
  rows+=`<div class="addrow"><button class="addbtn" data-add ${full?'disabled':''}>+ Add AI Player</button><small class="dim">${setup.ai.length} of ${maxAI()} AI armies${full?` · ${m.name} is full`:''}</small></div>`;
  $('#armyRows').innerHTML=rows;
  const err=validate();$('#setupErr').textContent=err||'';$('#startGame').disabled=!!err;
  $('#setupSummary').textContent=setup.mode==='teams'?teamSummary():`Free for all · ${setup.ai.length+1} armies, every one hostile.`;
}
function teamSummary(){
  const sizes={};sizes[1]=1;for(const a of setup.ai)sizes[a.team]=(sizes[a.team]||0)+1;
  return 'Team battle · '+Object.keys(sizes).sort().map(t=>sizes[t]).join(' vs ');
}
// ---- map previews (v25.14): shallows round the coast, a little texture on the land, the roads between bases (planned the
// way the battle lays them: every base on a landmass joined, nearest first, plus a few shortcuts) and a clear symbol for
// every base: a gold star for an HQ, a castle for a Fortress, houses for a Town, a plane for an Airbase, a blue ring for a Port
const PREV_ROADS=new Map();
const prevR=t=>({hq:18,fortress:21,town:16,airbase:14})[t]||14;   // a base's footprint (m)
function prevSeed(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return ()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return ((h>>>0)%100000)/100000;};}
// the land: blobs, necks and islands (grow: metres added all round, for the shallows), then bays and channels cut back out
function prevLand(ctx,mp,k,land,sea,grow,clipOnly){const X=x=>(x+mp.W/2)*k,Y=z=>(z+mp.H/2)*k,g=grow||0;
  ctx.fillStyle=land;for(const b of mp.blobs.concat(mp.isles||[])){ctx.beginPath();ctx.ellipse(X(b.x),Y(b.z),Math.max(.5,(b.rx*.92+g)*k),Math.max(.5,(b.rz*.92+g)*k),0,0,6.3);ctx.fill();}
  ctx.strokeStyle=land;ctx.lineWidth=Math.max(2,(13+2*g)*k);ctx.lineCap='round';
  for(const n of mp.necks){ctx.beginPath();ctx.moveTo(X(n.a[0]),Y(n.a[1]));ctx.lineTo(X(n.b[0]),Y(n.b[1]));ctx.stroke();}
  if(g||clipOnly)return;
  ctx.fillStyle=sea;for(const cv of mp.carves){ctx.beginPath();ctx.arc(X(cv.x),Y(cv.z),cv.r*k*.8,0,6.3);ctx.fill();}
  ctx.strokeStyle=sea;for(const ch of mp.channels||[]){ctx.lineWidth=ch.w*2*k*.85;ctx.beginPath();ctx.moveTo(X(ch.a[0]),Y(ch.a[1]));ctx.lineTo(X(ch.b[0]),Y(ch.b[1]));ctx.stroke();}
  ctx.fillStyle=land;for(const b of mp.isles||[]){ctx.beginPath();ctx.ellipse(X(b.x),Y(b.z),b.rx*k*.92,b.rz*k*.92,0,0,6.3);ctx.fill();}}
// the roads, in world metres: A* over a coarse grid of the land (bridges count as land), each road a little cheaper to
// follow once laid so lines merge into trunks, and wide of other bases
function prevRoads(mp){if(PREV_ROADS.has(mp.id))return PREV_ROADS.get(mp.id);
  const out=[];PREV_ROADS.set(mp.id,out);
  if(mp.palette==='moon'||mp.carrier||mp.mpLobby||!mp.zones||mp.zones.length<2)return out;
  const gw=140,cell=mp.W/gw,gh=Math.max(8,Math.round(mp.H/cell)),k=gw/mp.W;
  let cv;try{cv=document.createElement('canvas');cv.width=gw;cv.height=gh;}catch(e){return out;}
  const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#000';ctx.fillRect(0,0,gw,gh);prevLand(ctx,mp,k,'#fff','#000',0);
  ctx.strokeStyle='#fff';ctx.lineCap='round';ctx.lineWidth=Math.max(3.5,12*k);for(const n of mp.spans||[]){ctx.beginPath();ctx.moveTo((n.a[0]+mp.W/2)*k,(n.a[1]+mp.H/2)*k);ctx.lineTo((n.b[0]+mp.W/2)*k,(n.b[1]+mp.H/2)*k);ctx.stroke();}
  const px=ctx.getImageData(0,0,gw,gh).data,N=gw*gh,land=new Uint8Array(N);for(let i=0;i<N;i++)land[i]=px[i*4]>110?1:0;
  const comp=new Int32Array(N).fill(-1);let nc=0;
  for(let s0=0;s0<N;s0++){if(!land[s0]||comp[s0]>=0)continue;const q=[s0];comp[s0]=nc;while(q.length){const c=q.pop(),i=c%gw,j=(c-i)/gw;
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=gw||nj>=gh)continue;const n=nj*gw+ni;if(land[n]&&comp[n]<0){comp[n]=nc;q.push(n);}}}nc++;}
  const cellOf=(x,z)=>Math.max(0,Math.min(gh-1,Math.floor((z+mp.H/2)/cell)))*gw+Math.max(0,Math.min(gw-1,Math.floor((x+mp.W/2)/cell)));
  const Z=mp.zones.map(z=>{let c=cellOf(z[2],z[3]);if(!land[c]){let best=-1,bd=1e9;const i0=c%gw,j0=(c-i0)/gw;
      for(let dj=-4;dj<=4;dj++)for(let di=-4;di<=4;di++){const i=i0+di,j=j0+dj;if(i<0||j<0||i>=gw||j>=gh)continue;const n=j*gw+i;if(land[n]&&di*di+dj*dj<bd){bd=di*di+dj*dj;best=n;}}c=best;}
    return {x:z[2],z:z[3],r:prevR(z[1]),c,comp:c>=0?comp[c]:-1};});
  // which bases get a road: the game's plan (nearest first into one network per landmass, then shortcuts for the ends)
  const par=Z.map((_,i)=>i),f=i=>par[i]===i?i:(par[i]=f(par[i])),pairs=[],deg=Z.map(()=>0),links=[];
  for(let a=0;a<Z.length;a++)for(let b=a+1;b<Z.length;b++)if(Z[a].comp>=0&&Z[a].comp===Z[b].comp)pairs.push([Math.hypot(Z[a].x-Z[b].x,Z[a].z-Z[b].z),a,b]);
  pairs.sort((p,q)=>p[0]-q[0]);
  for(const [d,a,b] of pairs)if(f(a)!==f(b)){par[f(a)]=f(b);links.push([a,b]);deg[a]++;deg[b]++;}
  for(const [d,a,b] of pairs){if(d>130||links.some(e=>(e[0]===a&&e[1]===b)||(e[0]===b&&e[1]===a)))continue;if(deg[a]<2||deg[b]<2){links.push([a,b]);deg[a]++;deg[b]++;}}
  // cost per cell: wide of the other bases, cheaper along roads already laid
  const pen=new Float32Array(N),shared=new Float32Array(N).fill(1),cx=n=>(n%gw+.5)*cell-mp.W/2,cz=n=>(Math.floor(n/gw)+.5)*cell-mp.H/2;
  for(const z of Z){const r=z.r+4,i0=Math.floor((z.x-r+mp.W/2)/cell),i1=Math.floor((z.x+r+mp.W/2)/cell),j0=Math.floor((z.z-r+mp.H/2)/cell),j1=Math.floor((z.z+r+mp.H/2)/cell);
    for(let j=Math.max(0,j0);j<=Math.min(gh-1,j1);j++)for(let i=Math.max(0,i0);i<=Math.min(gw-1,i1);i++){const n=j*gw+i;if(Math.hypot(cx(n)-z.x,cz(n)-z.z)<r)pen[n]+=6;}}
  for(const [a,b] of links){const A=Z[a],B=Z[b],s0=A.c,t0=B.c;if(s0<0||t0<0)continue;
    const g=new Float64Array(N).fill(Infinity),from=new Int32Array(N).fill(-1),done=new Uint8Array(N);
    let hn=0;const hk=new Float64Array(N*8+8),hv=new Int32Array(N*8+8);   // a binary heap in two flat arrays (keys, cells)
    const push=(fv,n)=>{let i=hn++;hk[i]=fv;hv[i]=n;while(i>0){const q=(i-1)>>1;if(hk[q]<=hk[i])break;const tk=hk[q],tv=hv[q];hk[q]=hk[i];hv[q]=hv[i];hk[i]=tk;hv[i]=tv;i=q;}};
    const pop=()=>{const r=hv[0];hn--;if(hn>0){hk[0]=hk[hn];hv[0]=hv[hn];let i=0;for(;;){const x=2*i+1,y=x+1;let m=i;if(x<hn&&hk[x]<hk[m])m=x;if(y<hn&&hk[y]<hk[m])m=y;if(m===i)break;const tk=hk[m],tv=hv[m];hk[m]=hk[i];hv[m]=hv[i];hk[i]=tk;hv[i]=tv;i=m;}}return r;};
    const near=(n,z)=>Math.hypot(cx(n)-z.x,cz(n)-z.z)<z.r+4;
    g[s0]=0;push(0,s0);const ti=t0%gw,tj=(t0-ti)/gw;
    while(hn>0&&hn<N*8){const n=pop();if(done[n])continue;done[n]=1;if(n===t0)break;const i=n%gw,j=(n-i)/gw;
      for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=gw||nj>=gh)continue;const m=nj*gw+ni;
        if(!land[m]||done[m])continue;const pn=pen[m]&&!(near(m,A)||near(m,B))?pen[m]:0;
        const ng=g[n]+(di&&dj?1.414:1)*(1+pn)*shared[m];if(ng<g[m]){g[m]=ng;from[m]=n;push(ng+Math.hypot(ni-ti,nj-tj)*.9,m);}}}
    if(from[t0]<0)continue;
    const cells=[];for(let n=t0;n>=0;n=from[n]){cells.push(n);if(n===s0)break;}cells.reverse();
    for(const n of cells)shared[n]=Math.min(shared[n],.55);
    let pts=[[A.x,A.z]];for(let q=2;q<cells.length-2;q+=2)pts.push([cx(cells[q]),cz(cells[q])]);pts.push([B.x,B.z]);
    for(let r=0;r<2;r++){const o=[pts[0]];for(let q=0;q<pts.length-1;q++){const [x0,z0]=pts[q],[x1,z1]=pts[q+1];o.push([x0*.75+x1*.25,z0*.75+z1*.25],[x0*.25+x1*.75,z0*.25+z1*.75]);}o.push(pts[pts.length-1]);pts=o;}
    out.push(pts);}
  return out;}
// one base's symbol at x, y (s: its size in pixels)
function prevSymbol(ctx,kind,x,y,s,port){ctx.save();ctx.translate(x,y);ctx.lineJoin='round';ctx.lineWidth=Math.max(1,s*.26);ctx.strokeStyle='rgba(16,19,12,.92)';
  const P=pts=>{ctx.beginPath();pts.forEach(([a,b],i)=>i?ctx.lineTo(a*s,b*s):ctx.moveTo(a*s,b*s));ctx.closePath();ctx.fill();ctx.stroke();};
  if(port){ctx.save();ctx.lineWidth=Math.max(1.2,s*.34);ctx.strokeStyle='rgba(16,19,12,.8)';ctx.beginPath();ctx.arc(0,0,s*1.75,0,6.3);ctx.stroke();ctx.lineWidth=Math.max(.8,s*.2);ctx.strokeStyle='#6fc0ff';ctx.stroke();ctx.restore();}
  if(kind==='hq'){ctx.fillStyle='#f2c230';const o=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?.55:1.35;o.push([Math.cos(a)*r,Math.sin(a)*r]);}P(o);}
  else if(kind==='fortress'){ctx.fillStyle='#e0bd7f';P([[-1,1],[-1,-.75],[-.62,-.75],[-.62,-1.15],[-.2,-1.15],[-.2,-.75],[.2,-.75],[.2,-1.15],[.62,-1.15],[.62,-.75],[1,-.75],[1,1]]);
    ctx.fillStyle='rgba(16,19,12,.85)';ctx.fillRect(-.22*s,.3*s,.44*s,.7*s);}
  else if(kind==='town'){ctx.fillStyle='#ece6d2';P([[-1.25,1],[-1.25,-.1],[-.6,-.75],[.05,-.1],[.05,1]]);P([[-.15,1],[-.15,-.45],[.55,-1.15],[1.25,-.45],[1.25,1]]);}
  else if(kind==='airbase'){ctx.fillStyle='#9fd6ff';P([[0,-1.35],[.2,-.95],[.2,-.3],[1.35,.25],[1.35,.5],[.2,.2],[.17,.85],[.55,1.15],[.55,1.3],[0,1.15],[-.55,1.3],[-.55,1.15],[-.17,.85],[-.2,.2],[-1.35,.5],[-1.35,.25],[-.2,-.3],[-.2,-.95]]);}
  else{ctx.fillStyle='#ece6d2';ctx.beginPath();ctx.arc(0,0,s*.7,0,6.3);ctx.fill();ctx.stroke();}
  ctx.restore();}
function drawPreview(c,mp){
  const ctx=c.getContext('2d'),W=c.width,H=c.height,k=W/mp.W,X=x=>(x+mp.W/2)*k,Y=z=>(z+mp.H/2)*k;
  const dpx=c.clientWidth>8?W/c.clientWidth:1,Wd=W/dpx,kd=k/dpx;   // canvas pixels per pixel on screen; sizes below are set on screen
  if(mp.edMap){const t=mp._thumb||(mp._thumb=MapEditor.thumbCanvas(Object.assign({},mp.edMap,{zones:[]}),480));ctx.drawImage(t,0,0,W,H);   // (26.77) a Map Editor map: its own ground
    const s=Math.max(4.2,Math.min(8,14*kd))*dpx;mp.zones.forEach((z,i)=>prevSymbol(ctx,mp.slots.includes(i)||z[1]==='hq'?'hq':z[1],X(z[2]),Y(z[3]),s,!!z[4]&&z[1]!=='airbase'));return;}
  const moon=mp.palette==='moon',land=moon?'#9c998f':mp.palette==='desert'?'#d6b778':mp.palette==='arctic'?'#e4ecf1':'#6f9a3c';
  const sea=moon?'#0b0c12':mp.palette==='arctic'?'#25475a':mp.palette==='desert'?'#1f6472':'#1d4b5c';
  const shallow=moon?'#16171f':mp.palette==='arctic'?'#3d6a7c':mp.palette==='desert'?'#2f8790':'#2c6a78';
  ctx.fillStyle=sea;ctx.fillRect(0,0,W,H);
  if(mp.mpLobby){const R=Math.min(W,H)*.36;for(let k=0;k<6;k++){const a=k/6*6.283;ctx.save();ctx.translate(W/2+Math.cos(a)*R,H/2+Math.sin(a)*R);ctx.rotate(a+Math.PI/2);   // six carriers round a hexagon
    ctx.fillStyle='#5d646b';ctx.fillRect(-R*.42,-3,R*.84,6);ctx.fillStyle='#3a3c3f';ctx.fillRect(-R*.38,-1.5,R*.76,3);ctx.restore();}}
  else if(mp.carrier){for(const sd of [-1,1]){const x=W/2+sd*W*.4,h=H*(mp.maxPlayers>2?.62:.72);ctx.fillStyle='#5d646b';ctx.fillRect(x-W*.025,H/2-h/2,W*.05,h);   // the two carriers along the far edges
    ctx.fillStyle='#3a3c3f';ctx.fillRect(x-W*.012,H/2-h/2+3,W*.024,h-6);ctx.fillStyle=sd<0?'#7cc94f':'#d0503c';ctx.fillRect(x-1,H/2-3,2,6);}}
  if(!moon)prevLand(ctx,mp,k,shallow,sea,9);                               // the shallows: a lighter band round every coast
  prevLand(ctx,mp,k,land,sea,0,true);
  {const R=prevSeed(mp.id||mp.name||'m');ctx.save();ctx.beginPath();     // mottled ground: fields, scrub and darker woods
    for(const b of mp.blobs.concat(mp.isles||[])){ctx.moveTo(X(b.x)+b.rx*k*.92,Y(b.z));ctx.ellipse(X(b.x),Y(b.z),b.rx*k*.92,b.rz*k*.92,0,0,Math.PI*2);}ctx.clip();
    const n=Math.round(50+Wd*Wd*H/W/700);for(let i=0;i<n;i++){const r=(3+R()*9)*Math.max(1,Wd/520)*dpx;ctx.globalAlpha=.035+R()*.05;ctx.fillStyle=R()<.6?'#203010':'#f4f0d0';
      ctx.beginPath();ctx.ellipse(R()*W,R()*H,r,r*(.6+R()*.6),R()*3,0,6.3);ctx.fill();}
    ctx.restore();}
  if(moon||mp.sectorMap){ctx.strokeStyle=moon?'#cfccc3':'#a08a68';ctx.lineWidth=Math.max(1.5,(moon?4:10)*k);ctx.lineCap='round';for(const g of mp.ridges){ctx.beginPath();ctx.moveTo(X(g.a[0]),Y(g.a[1]));ctx.lineTo(X(g.b[0]),Y(g.b[1]));ctx.stroke();}}
  {const ctx2=ctx;ctx2.fillStyle=sea;for(const cv of mp.carves){ctx2.beginPath();ctx2.arc(X(cv.x),Y(cv.z),cv.r*k*.8,0,6.3);ctx2.fill();}
    ctx2.strokeStyle=sea;ctx2.lineCap='round';for(const ch of mp.channels||[]){ctx2.lineWidth=ch.w*2*k*.85;ctx2.beginPath();ctx2.moveTo(X(ch.a[0]),Y(ch.a[1]));ctx2.lineTo(X(ch.b[0]),Y(ch.b[1]));ctx2.stroke();}
    ctx2.fillStyle=land;for(const b of mp.isles||[]){ctx2.beginPath();ctx2.ellipse(X(b.x),Y(b.z),b.rx*k*.92,b.rz*k*.92,0,0,6.3);ctx2.fill();}}
  // roads: a dark verge with a pale surface; then the bridges over them
  const roads=prevRoads(mp);
  if(roads.length){const rw=Math.max(1.1,Math.min(3,Wd/230))*dpx,col=mp.palette==='arctic'?'#8a7d66':mp.palette==='desert'?'#8c6b3e':'#e6d6a4';
    ctx.lineCap='round';ctx.lineJoin='round';
    for(const [pass,w,st] of [[0,rw+Math.max(dpx,rw*.7),mp.palette==='arctic'?'rgba(70,60,45,.35)':'rgba(40,32,20,.5)'],[1,rw,col]]){ctx.lineWidth=w;ctx.strokeStyle=st;
      for(const L of roads){ctx.beginPath();L.forEach(([x,z],i)=>i?ctx.lineTo(X(x),Y(z)):ctx.moveTo(X(x),Y(z)));ctx.stroke();}}}
  ctx.strokeStyle='#d9ad2b';ctx.lineWidth=Math.max(1.5,7*k);ctx.lineCap='butt';for(const n of mp.spans||[]){ctx.beginPath();ctx.moveTo(X(n.a[0]),Y(n.a[1]));ctx.lineTo(X(n.b[0]),Y(n.b[1]));ctx.stroke();}ctx.lineCap='round';
  // the bases
  const s=Math.max(4.2,Math.min(8,14*kd))*dpx;
  mp.zones.forEach((z,i)=>{const slot=mp.slots.includes(i);prevSymbol(ctx,slot||z[1]==='hq'?'hq':z[1],X(z[2]),Y(z[3]),s,!!z[4]&&z[1]!=='airbase');});
}
// previews are drawn at the size they're shown (sharp on any screen); a box of them redraws itself when it resizes
const PREV_RO=typeof ResizeObserver==='function'?new ResizeObserver(es=>{requestAnimationFrame(()=>{for(const e of es){const c=e.target;if(c._mp&&c.isConnected&&c.clientWidth>8&&c.width!==Math.round(c.clientWidth*Math.min(2,window.devicePixelRatio||1)))fitPreview(c,c._mp);}});}):null;
// (v26.62) a map whose bases scale with the armies (Great Isthmus): the layout for n armies, tm of them on your team (null: free for all)
const PERN_PREV=new Map();
function prevVariant(mp,n,tm){if(!mp||!mp.perN)return mp;const k=mp.id+'#'+n+'#'+(tm==null?'':tm);
  if(!PERN_PREV.has(k))PERN_PREV.set(k,Object.assign(mp.perN(n,tm),{id:k}));return PERN_PREV.get(k);}
const zonesTxt=mp=>mp.perN?prevVariant(mp,2).zones.length+'–'+mp.zones.length+' zones':mp.zones.length+' zones';
function fitPreview(c,mp){c._mp=mp;if(PREV_RO)PREV_RO.observe(c);const w=c.clientWidth;if(w>8){const d=Math.min(2,window.devicePixelRatio||1),W=Math.round(w*d);if(c.width!==W){c.width=W;c.height=Math.round(W*mp.H/mp.W);}}drawPreview(c,mp);}
// the key under the map cards
function mapLegendHTML(){const ic=(kind,port)=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');x.fillStyle='rgba(0,0,0,0)';prevSymbol(x,kind,16,16,8,port);return `<img src="${c.toDataURL()}" alt="">`;};
  const road=`<i class="lgRoad"></i>`;
  return [[ic('hq'),'HQ'],[ic('fortress'),'Fortress'],[ic('town'),'Town'],[ic('airbase'),'Airbase'],[ic('town',true),'Port'],[road,'Road']].map(([i,l])=>`<span>${i}${l}</span>`).join('');}
try{const lg=mapLegendHTML();for(const e of $$('.mapLegend'))e.innerHTML=lg;}catch(e){}
$('#mapCards').addEventListener('click',e=>{const b=e.target.closest('[data-map]');if(!b)return;const was=setup.map;setup.map=b.dataset.map;
  // Chaos Isles opens as a full 8v8: fifteen AI armies, seven on your team and eight against you (all still editable)
  if(MAPS[setup.map].chaos&&was!==setup.map){setup.mode='teams';setCount(15);setup.ai.forEach((a,i)=>{a.team=i<7?1:2;});dedupeColors();}
  setCount(setup.ai.length);renderSetup();});
$('#fogChk').addEventListener('change',e=>{setup.fog=e.target.checked;});
$('#locChk').addEventListener('change',e=>{setup.locals=e.target.checked;});
$('#modeSeg').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(!b)return;setup.mode=b.dataset.mode;defaultTeams();renderSetup();});
$('#armyRows').addEventListener('click',e=>{
  const sw=e.target.closest('[data-color]');
  if(sw){const k=sw.dataset.color==='you'?'you':+sw.dataset.color;if(!pop.hidden&&popKey===k)closePop();else openPop(k,sw);return;}
  const rm=e.target.closest('[data-rm]');
  if(rm&&!rm.disabled&&setup.ai.length>1){setup.ai.splice(+rm.dataset.rm,1);clampTeams();closePop();renderSetup();return;}
  const add=e.target.closest('[data-add]');
  if(add&&!add.disabled&&setup.ai.length<maxAI()){addAI();closePop();renderSetup();}
});
$('#armyRows').addEventListener('change',e=>{
  const el=e.target,i=+el.dataset.i;
  if(el.classList.contains('armySel')){const nb=SIM.AI_BASE.length;let p=+el.value;while(setup.ai.some((a,k)=>k!==i&&a.p===p)&&p+nb<POOL.length)p+=nb;setup.ai[i].p=p;setup.ai[i].color=null;}   // the first free division of that faction
  if(el.classList.contains('teamSel'))setup.ai[i].team=+el.value;
  if(el.classList.contains('dSel'))setup.ai[i].diff=el.value;
  renderSetup();
});

// ---- lifecycle ----
function syncMpPause(){const b=$('#mpPauseBtn'),mp=!!(cfg&&cfg.multiplayer&&!cfg.spectate&&game&&game.netPause());b.hidden=!mp;if(!mp)return;const pz=game.netPause();
  b.innerHTML=pz.on?`Unpause <small style="opacity:.75">· paused by ${pz.by===cfg.me?'you':pz.name.replace(/[<>&]/g,'')}</small><kbd>P</kbd>`:'Pause for everyone<kbd>P</kbd>';b.classList.toggle('armed',pz.on);}
$('#mpPauseBtn').onclick=()=>{if(!game)return;const pz=game.netPause();if(pz)game.setNetPause(!pz.on);syncMpPause();};
const hooks={
  pause(){if(!game)return;game.setPaused(true);surrArm=false;syncSurr();syncMpPause();show('pauseScreen');},
  onNetPause(){syncMpPause();},
  onVote(){syncSurr();},
  loading(){return loadingNow();},
  get autosave(){return Autosave;},   // (v25.19) single-player battles save themselves here
  toggleMute(){Music.setMute(!Music.muted);Music.start();syncVol();return Music.muted;},
  alarm(){Music.alarm();},
  sfx(k,l,o){return Music.sfx(k,l,o);},
  sfxHeld(k,l,o){return Music.held(k,l,o);},
  siren(incoming){Music.siren(incoming);},
  ping(){Music.ping();},
  engines(L,sp){Music.engines(L,sp);},
  ambience(L){if(Music.ambience)Music.ambience(L);},
  brrt(d,l,dl){Music.brrt(d,l,dl);},mgBurst(n,g,l){Music.mgBurst(n,g,l);},rifleShot(l){Music.rifleShot(l);},gunShot(k,l){Music.gunShot(k,l);},macCharge(T,l){Music.macCharge(T,l);},macFire(l){Music.macFire(l);},zepAuto(l){Music.zepAuto(l);},zepAA(l){Music.zepAA(l);},reloadClick(l,T){Music.reloadClick(l,T);},sniperShot(l){Music.sniperShot(l);},collapse(l,d){Music.collapse(l,d);},nukeSnd(l,n){Music.nukeSnd(l,n);},artyHit(l,d){Music.artyHit(l,d);},geiger(l){Music.geiger(l);},
  onEnd(o,stats,tlData){
    if(cfg&&cfg.campaign)lastWin=o.win;
    if(cfg&&cfg.multiplayer&&!cfg.spectate&&!o.out)mpBattleOver();
    if(cfg&&cfg.carrierBattle&&!cfg.multiplayer)$('#againBtn').textContent=o.out&&!game.G.over?'Keep watching':'Play again';
    if(cfg&&cfg.multiplayer){$('#againBtn').hidden=!o.out;$('#againBtn').textContent='Keep watching';$('#menuBtn').textContent='Leave game';}
    if(o.horde){$('#againBtn').hidden=false;$('#againBtn').textContent=o.win&&o.horde.canContinue?'Keep fighting':'Try again';}
    $('#endKick').textContent=o.win?'Victory':'Defeat';
    $('#endTitle').innerHTML=o.horde?(o.win?`STARFALL <span>HELD</span>`:`<span style="color:var(--bad)">OVERRUN</span> · ROUND ${o.horde.wave}`):o.win&&cfg&&cfg.tutorial?'TUTORIAL <span>COMPLETE</span>':o.win?`${game.G.mapName.toUpperCase()} <span>IS YOURS</span>`:o.surrender?`WHITE <span style="color:var(--bad)">FLAG</span>`:`<span style="color:var(--bad)">LOSER</span>`;
    if(cfg&&cfg.spectate){$('#endKick').textContent='Battle over';$('#endTitle').innerHTML='BATTLE <span>OVER</span>';}   // (v25.95) watching: nobody's win or loss
    $('#endReason').textContent=o.reason;
    {const fs=game.G.factions;$('#endFlags').innerHTML=fs.map(q=>`<span class="${q.alive?'':'gone'}">${FLAGS.img(q.flag,q.div,'',q.name)}</span>`).join('');}
    $('#endStats').innerHTML=stats.map(([l,v])=>`<div><span class="lbl">${l}</span><span class="num">${v}</span></div>`).join('');
    endTimeline(tlData);
    show('endScreen');
  },
};
// the end screen's timeline: one line per army (yours thicker), a tab for each measure, click a name to hide its line
function endTimeline(d){const box=$('#endTl');if(!d||!d.tl||d.tl.length<2||!d.players.length){box.hidden=true;return;}box.hidden=false;
  const cv=$('#endChart'),ctx=cv.getContext('2d'),hidden=new Set();let k=1,hov=null,sc=null;
  const fmtV=v=>k<=1?(v>=1e4?'$'+(v/1000).toFixed(v>=1e5?0:1)+'k':'$'+Math.round(v)):String(Math.round(v));
  const fmtT=t=>{const m=Math.floor(t/60),s=Math.floor(t%60);return m+':'+String(s).padStart(2,'0');};
  function draw0(){const W=cv.width,H=cv.height,L=58,R=14,T=14,B=30,tl=d.tl,t1=tl[tl.length-1].t||1;
    ctx.clearRect(0,0,W,H);let mx=1;for(const q of tl)for(const p of d.players){if(hidden.has(p.f))continue;const v=q.v[p.f];if(v&&v[k]>mx)mx=v[k];}
    const step=Math.pow(10,Math.floor(Math.log10(mx)));let tick=step;for(const m of [1,2,5,10])if(mx/(step*m)<=5){tick=step*m;break;}mx=Math.ceil(mx/tick)*tick;
    const X=t=>L+(W-L-R)*t/t1,Y=v=>H-B-(H-T-B)*v/mx;sc={X,Y,L,R,T,B,W,H,t1};
    ctx.font='11px "JetBrains Mono", monospace';ctx.textBaseline='middle';
    for(let v=0;v<=mx+1e-9;v+=tick){const y=Y(v);ctx.strokeStyle='rgba(255,255,255,.08)';ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(W-R,y);ctx.stroke();ctx.fillStyle='#9a9584';ctx.textAlign='right';ctx.fillText(fmtV(v),L-6,y);}
    const tt=t1>1800?300:t1>600?120:t1>240?60:30;ctx.textAlign='center';ctx.textBaseline='top';
    for(let t=0;t<=t1;t+=tt){const x=X(t);ctx.strokeStyle='rgba(255,255,255,.05)';ctx.beginPath();ctx.moveTo(x,T);ctx.lineTo(x,H-B);ctx.stroke();ctx.fillStyle='#9a9584';ctx.fillText(fmtT(t),x,H-B+6);}
    const order=d.players.slice().sort((a,b)=>a.me-b.me);   // yours drawn last, on top
    for(const p of order){if(hidden.has(p.f))continue;ctx.strokeStyle=p.col;ctx.lineWidth=p.me?3:1.8;ctx.globalAlpha=p.out?.6:1;ctx.beginPath();let first=true;
      for(const q of tl){const v=q.v[p.f];if(!v)continue;const x=X(q.t),y=Y(v[k]);if(first){ctx.moveTo(x,y);first=false;}else ctx.lineTo(x,y);}ctx.stroke();
      const lv=tl[tl.length-1].v[p.f];if(lv){ctx.fillStyle=p.col;ctx.beginPath();ctx.arc(X(t1),Y(lv[k]),p.me?4:3,0,6.3);ctx.fill();}ctx.globalAlpha=1;}}
  // hovering: a vertical line at the cursor's time, a dot on every line, and a card listing each army's figure then
  // (biggest first; team totals too in a team battle)
  function draw(){draw0();if(hov==null||!sc)return;const tl=d.tl;let ix=0;for(let i=1;i<tl.length;i++)if(Math.abs(tl[i].t-hov)<Math.abs(tl[ix].t-hov))ix=i;
    const q=tl[ix],x=sc.X(q.t);ctx.save();ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=1;ctx.setLineDash([4,3]);ctx.beginPath();ctx.moveTo(x+.5,sc.T);ctx.lineTo(x+.5,sc.H-sc.B);ctx.stroke();ctx.setLineDash([]);
    const rows=[];for(const p of d.players){if(hidden.has(p.f))continue;const v=q.v[p.f];if(!v)continue;rows.push({p,v:v[k]});ctx.fillStyle=p.col;ctx.strokeStyle='#0b0d0b';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,sc.Y(v[k]),p.me?4.5:3.5,0,6.3);ctx.fill();ctx.stroke();}
    rows.sort((a,b)=>b.v-a.v);
    const teams={};for(const r of rows)if(r.p.team>0){(teams[r.p.team]=teams[r.p.team]||{n:0,v:0}).n++;teams[r.p.team].v+=r.v;}
    const tRows=Object.entries(teams).filter(([t,o])=>o.n>1).sort((a,b)=>b[1].v-a[1].v);
    ctx.font='12px "JetBrains Mono", monospace';const lines=rows.map(r=>(r.p.me?'You':r.p.name)+(r.p.out?' (out)':'')),vals=rows.map(r=>fmtV(r.v));
    for(const [t,o] of tRows){lines.push('Team '+t);vals.push(fmtV(o.v));}
    const head=fmtT(q.t),lw=Math.max(ctx.measureText(head).width,...lines.map((l,i)=>ctx.measureText(l).width+ctx.measureText(vals[i]).width+44)),bw=Math.min(300,lw+20),lh=17,bh=26+lines.length*lh+(tRows.length?6:0);
    let bx=x+12;if(bx+bw>sc.W-4)bx=x-12-bw;let by=sc.T+4;if(by+bh>sc.H-4)by=Math.max(2,sc.H-4-bh);
    ctx.fillStyle='rgba(12,14,12,.92)';ctx.strokeStyle='rgba(255,255,255,.22)';ctx.lineWidth=1;ctx.beginPath();ctx.rect(bx+.5,by+.5,bw,bh);ctx.fill();ctx.stroke();
    ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillStyle='#cfc9b8';ctx.fillText(head,bx+10,by+13);
    lines.forEach((l,i)=>{const yy=by+28+i*lh+(i>=rows.length?6:0);if(i<rows.length){ctx.fillStyle=rows[i].p.col;ctx.fillRect(bx+10,yy-2,12,4);}else{ctx.fillStyle='rgba(255,255,255,.18)';if(i===rows.length)ctx.fillRect(bx+10,yy-10,bw-20,1);}
      ctx.fillStyle=i<rows.length&&rows[i].p.me?'#ffffff':'#d8d3c4';ctx.textAlign='left';ctx.fillText(l,bx+28,yy);ctx.textAlign='right';ctx.fillText(vals[i],bx+bw-10,yy);});
    ctx.restore();}
  const hoverAt=e=>{if(!sc)return;const r=cv.getBoundingClientRect(),px=(e.clientX-r.left)*cv.width/r.width;if(px<sc.L-6||px>sc.W-sc.R+6){if(hov!=null){hov=null;draw();}return;}
    hov=Math.max(0,Math.min(sc.t1,(px-sc.L)/(sc.W-sc.L-sc.R)*sc.t1));draw();};
  cv.onpointermove=hoverAt;cv.onpointerdown=hoverAt;cv.onpointerleave=()=>{hov=null;draw();};cv.style.cursor='crosshair';
  function legend(){$('#endLegend').innerHTML=d.players.map(p=>{const lv=d.tl[d.tl.length-1].v[p.f]||[0,0,0,0];
      return `<span data-f="${p.f}" class="${hidden.has(p.f)?'off':''}"><i style="background:${p.col}"></i>${p.me?'<b>You</b>':p.name}${p.out?' (out)':''} <em class="num" style="opacity:.75">${fmtV(lv[k])}</em></span>`;}).join('');
    for(const el of $('#endLegend').querySelectorAll('span'))el.onclick=()=>{const f=+el.dataset.f;hidden.has(f)?hidden.delete(f):hidden.add(f);legend();draw();};}
  for(const b of box.querySelectorAll('.endtabs button'))b.onclick=()=>{k=+b.dataset.k;for(const o of box.querySelectorAll('.endtabs button'))o.classList.toggle('on',o===b);legend();draw();};
  for(const o of box.querySelectorAll('.endtabs button'))o.classList.toggle('on',o.dataset.k==='1');k=1;legend();draw();}
// (env WIP) time-of-day picker: every .todSel shows the same choice; stored per browser; read by the battlefield as window.ENV_TOD
(function(){let v='auto';try{v=localStorage.getItem('ventora.tod')||'auto';}catch(e){}window.ENV_TOD=v;
  const sync=()=>{for(const el of document.querySelectorAll('.todSel'))el.value=window.ENV_TOD;};
  document.addEventListener('change',e=>{if(e.target&&e.target.classList&&e.target.classList.contains('todSel')){window.ENV_TOD=e.target.value;try{localStorage.setItem('ventora.tod',e.target.value);}catch(_){}sync();}});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync);else sync();})();
function startGame(){
  if(validate())return;
  try{localStorage.setItem('ventora.setup',JSON.stringify(setup));}catch(e){}
  bootWith({map:setup.map,mapSeed:1+Math.floor(Math.random()*2e9),mode:setup.mode,fog:!!setup.fog,locals:setup.locals!==false,playerColor:paletteFor(colorOf('you')),ai:setup.ai.map((a,i)=>Object.assign({p:a.p,team:setup.mode==='teams'?a.team:0,color:paletteFor(colorOf(i)),diff:a.diff||'normal'},aiLabels(setup.ai,1,setup.mode==='teams')[i]))});
}
// carrier battle (skirmish): 1 v 1, or 3 v 3 with two allied AI carriers. The AI armies are picked at random from the pool.
function startCarrierBattle(n){
  const ps=[...POOL.keys()].sort(()=>Math.random()-.5),allies=n===3?2:0,foes=n===3?3:1;
  const ai=[];for(let i=0;i<allies;i++)ai.push({p:ps[i],team:1});for(let i=0;i<foes;i++)ai.push({p:ps[allies+i],team:2});
  bootWith({map:n===3?'seawar3':'seawar',mode:'teams',fog:false,playerColor:paletteFor(colorOf('you')),carrierBattle:n,
    ai:ai.map(a=>Object.assign({p:a.p,team:a.team,color:paletteFor(POOL[a.p].css),diff:'normal'},a.team===1?{name:'Allied '+POOL[a.p].short}:{}))});
}
$('#cv1').onclick=()=>startCarrierBattle(1);$('#cv3').onclick=()=>startCarrierBattle(3);
if($('#cvBtn'))$('#cvBtn').onclick=()=>show('cvScreen');
if($('#cvBack'))$('#cvBack').onclick=()=>show('mainMenu');
if($('#cvMain1'))$('#cvMain1').onclick=()=>startCarrierBattle(1);
if($('#cvMain3'))$('#cvMain3').onclick=()=>startCarrierBattle(3);
// single player (skirmish, carrier battle, campaign, tutorial) gets the loading screen too: the battlefield is built
// behind it, then it waits for the first frames to draw (shaders and textures warm up) before the battle shows
function bootWith(c){
  if(window.DAWGS_LOAD&&!DAWGS_LOAD.ready){   // (v26.39) the unit models are still downloading: the loading screen waits for them
    const D=DAWGS_LOAD,upd=()=>{$('#ldStep').textContent=D.err?'The unit models failed to download. Reload the page to try again.':`Downloading unit models… ${D.pct()}%`;$('#ldFill').style.width=(D.pct()*.1).toFixed(1)+'%';};
    if(!c.multiplayer){$('#ldTitle').textContent='Loading';$('#ldKick').textContent=c.campaign?'Campaign':c.tutorial?'Training':'Skirmish';$('#ldMap').textContent=(MAPS[c.map]||{name:c.map||''}).name||'';$('#loadScreen').hidden=false;}
    upd();D.onp=upd;if(!c._dataWait){c._dataWait=true;D.when(()=>{D.onp=null;bootWith(c);});}return;}
  window.ENV_TODMODE=c.campaign?'rotate':(c.rush||c.tutorial||c.resume)?'auto':'pick';   // (env WIP, Keegan) the picker covers skirmish/carrier/horde; the campaign rotates the skies
  if(typeof MenuBG!=='undefined')MenuBG.stop();   // free the backdrop's GPU before the battlefield is built
  if(!c.multiplayer&&!c._shown){
    const M=MAPS[c.map]||{name:c.map};
    $('#ldTitle').textContent=c.resume?'Resuming':c.campaign?'Landing':c.tutorial?'Tutorial':'Deploying';$('#ldKick').textContent=c.campaign?'Campaign':c.tutorial?'Training':'Skirmish';
    $('#ldMap').textContent=`${M.name} · ${c.carrierBattle?'Carrier battle':c.horde?'Horde · hold the line':c.rush?'Rush · '+(c.rush.side==='defend'?'Defend':'Attack'):c.campaign?'Campaign battle':c.tutorial?'Basic training':c.mode==='teams'?'Team battle':'Free for all'}${c.ai&&c.ai.length&&!c.tutorial?' · '+c.ai.length+' AI '+(c.ai.length>1?'armies':'army'):''}`;
    $('#ldTip').textContent='Tip: '+LD_TIPS[Math.floor(Math.random()*LD_TIPS.length)];
    $('#ldStep').textContent='Building the battlefield…';$('#ldFill').style.width='12%';$('#loadScreen').hidden=false;ldT0=performance.now();
    c._shown=true;try{crStart(c);}catch(e){}setTimeout(()=>{try{bootWith(c);}catch(e){crErr('boot: '+(e&&(e.stack||e.message)||e));hideLoading();throw e;}
      $('#ldStep').textContent='Moving troops into position…';$('#ldFill').style.width=c.resume?'30%':'78%';
      let n=0;const step=()=>{if(++n<4){requestAnimationFrame(step);return;}
        if(game&&game.resuming()){const k=game.resumeProgress();$('#ldStep').textContent=`Replaying the battle so far… ${Math.floor(k*100)}%`;
          $('#ldFill').style.width=(30+k*69).toFixed(1)+'%';requestAnimationFrame(step);return;}
        $('#ldFill').style.width='100%';$('#ldStep').textContent='Ready';crStage('battle');setTimeout(hideLoading,350);};requestAnimationFrame(step);},60);
    return;}
  cfg=c;
  if(game){game.destroy();game=null;}
  $('#pauseNote').hidden=true;
  game=bootGame(cfg,hooks);
  $('#restartBtn').hidden=!!cfg.campaign;
  $('#quitBtn').textContent=cfg.campaign?'Retreat':'Main menu';
  $('#againBtn').textContent=cfg.campaign?'Return to the sea chart':cfg.tutorial?'Replay tutorial':'Play again';
  $('#menuBtn').hidden=!!cfg.campaign;
  $('#againBtn').hidden=false;$('#menuBtn').textContent='Main menu';
  if(cfg.multiplayer){$('#restartBtn').hidden=true;$('#quitBtn').textContent=cfg.spectate?'Stop watching':'Leave game';}
  show(null);if(!cfg.edPreview)Music.random();edBackBtn(!!cfg.editorTest&&!cfg.edPreview);edPrevBar(!!cfg.edPreview);   // (26.77) test play: a way straight back to the Map Editor
}
function endGame(){edBackBtn(false);edPrevBar(false);crStop();hideLoading();if(game){game.destroy();game=null;}$('#pauseNote').hidden=true;}
function quitToMenu(){
  if(cfg&&cfg.editorTest){const pv=cfg.edPreview&&game&&game.edCam?game.edCam():null,prev=!!cfg.edPreview;endGame();cfg=null;if(prev)window.ENV_TOD=EDPREV.tod0;edOpen(false,pv);return;}   // (26.76) back to the Map Editor
  if(cfg&&cfg.campaign&&campBattle){const b=campBattle;endGame();finishBattle(b,false);return;} // retreat counts as a loss
  if(cfg&&cfg.multiplayer){const n=cfg.net;endGame();cfg=null;if(n)n.leave();mpLeaveRoom();show('mpScreen');renderMP();return;}
  endGame();show('mainMenu');
}
$('#playBtn').onclick=()=>{renderSetup();show('setupScreen');};
// ---- Rush: attack a line of sectors with limited reinforcements, or hold it, against one AI army ----
const rush={side:'attack',p:1,diff:'normal',fog:true};
try{const v=JSON.parse(localStorage.getItem('dawgs.rush')||'null');if(v&&POOL[v.p])Object.assign(rush,v);rush.p=(+rush.p||0)%SIM.AI_BASE.length;}catch(e){}
// the per-sector clock as text: "6:00", or "6:00 (the last: 8:00)" when sectors differ
function rushClock(){const T=SIM.BALANCE.rush.time,n=MAPS.spearhead.rush.sectors.length,mm=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
  const ts=Array.from({length:n},(_,i)=>T[Math.min(i,T.length-1)]);if(ts.every(t=>t===ts[0]))return mm(ts[0]);
  if(ts.slice(0,-1).every(t=>t===ts[0]))return `${mm(ts[0])} (the last: ${mm(ts[n-1])})`;return ts.map(mm).join(' / ');}
function rushRules(){const RU=SIM.BALANCE.rush,M=MAPS.spearhead,n=M.rush.sectors.length;
  return rush.side==='attack'?`<p><b>You attack</b> from ${M.zones[0][0]} with <b>${RU.tickets}</b> reinforcements. Each sector has two objectives: take both (outnumber the defenders 3 to 1 inside the walls) and the sector falls, you gain <b>+${RU.bonus}</b> reinforcements and the next sector opens.</p>
    <p>Every unit you lose costs reinforcements: troops 1, vehicles and boats 2, tanks and aircraft 3. Take all ${n} sectors to win; run out and the defenders win.</p>
    <p>You also race a clock: <b>${rushClock()}</b> to take each sector, <b>+${RU.objTime} s</b> for each objective you take. At 0:00 the defenders win, unless your troops are inside an objective you've started taking: then overtime runs while you stay.</p>
    <p class="dim">Only the front sector can be taken, and what you take stays taken. The front's gates have been shelled before you arrive.</p>`
  :`<p><b>You defend</b> ${n} sectors, ending at your HQ, ${M.zones[M.slots[1]][0]}. The attackers have <b>${RU.tickets}</b> reinforcements and gain <b>+${RU.bonus}</b> for every sector they take; each of their losses costs them 1 to 3.</p>
    <p>Bleed them dry, or hold each sector until its clock runs out (<b>${rushClock()}</b>, +${RU.objTime} s for each objective they take), and you win. If every sector falls, you lose.</p>
    <p class="dim">You can only raise and buy troops at the front sector and at your HQ, and lost objectives can't be retaken: fall back and hold the next line.</p>`;}
function renderRush(){const M=MAPS.spearhead;
  $$('#rushSide button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.side===rush.side)));
  $('#rushFoe').innerHTML=POOL.slice(0,SIM.AI_BASE.length).map((a,i)=>`<option value="${i}" ${i===rush.p?'selected':''}>${a.name}</option>`).join('');
  $('#rushDiff').innerHTML=DIFFS.map(([k,l])=>`<option value="${k}" ${k===rush.diff?'selected':''}>${l}</option>`).join('');
  $('#rushFog').checked=!!rush.fog;$('#rushMapName').textContent=M.name;
  $('#rushMapSub').textContent=`${M.rush.sectors.length} sectors · ${M.rush.sectors.flat().length} objectives · ${M.desc}`;
  $('#rushRules').innerHTML=rushRules();drawRushPreview($('#rushPrev'),M,rush.side);}
// the map card: land, the sector borders, the objectives lettered by sector, the attackers' FOB and the defenders' HQ
function drawRushPreview(c,M,side){drawPreview(c,M);const ctx=c.getContext('2d'),u=c.width/440,k=c.width/M.W,X=x=>(x+M.W/2)*k,Y=z=>(z+M.H/2)*k;
  ctx.save();ctx.lineWidth=1.5*u;ctx.setLineDash([5*u,4*u]);ctx.strokeStyle='rgba(255,255,255,.75)';
  for(const L of M.rush.lines){ctx.beginPath();ctx.moveTo(X(L[0][0]),Y(L[0][1]));ctx.lineTo(X(L[1][0]),Y(L[1][1]));ctx.stroke();}ctx.setLineDash([]);
  ctx.font=`700 ${11*u}px "Chakra Petch", sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
  const fob=M.zones[M.slots[0]],hq=M.zones[M.slots[1]],me='#7cc94f',foe='#e8705f';
  for(const [z,att] of [[fob,true],[hq,false]]){const mine=(side==='attack')===att;ctx.fillStyle=mine?me:foe;ctx.beginPath();ctx.arc(X(z[2]),Y(z[3]),7*u,0,6.3);ctx.fill();
    ctx.fillStyle='#fff';ctx.fillText(att?'▶':'■',X(z[2]),Y(z[3])+.5);ctx.fillStyle=mine?me:foe;ctx.fillText(mine?'YOU':'ENEMY',X(z[2]),Y(z[3])-(att?14:20)*u);}
  M.rush.sectors.forEach((zs,i)=>{zs.forEach((zi,j)=>{const z=M.zones[zi],x=X(z[2]),y=Y(z[3]);ctx.fillStyle='rgba(12,14,10,.85)';ctx.fillRect(x-12*u,y-8*u,24*u,16*u);ctx.strokeStyle='#ffcf6a';ctx.lineWidth=u;ctx.strokeRect(x-12*u,y-8*u,24*u,16*u);
      ctx.fillStyle='#ffcf6a';ctx.fillText(M.rush.names[i]+(j+1),x,y+.5);});
    const lx=q=>(M.rush.lines[q][0][0]+M.rush.lines[q][1][0])/2,cx=(lx(i)+(i+1<M.rush.lines.length?lx(i+1):M.W/2-30))/2;
    ctx.fillStyle='rgba(255,255,255,.7)';ctx.font=`700 ${14*u}px "Chakra Petch", sans-serif`;ctx.fillText('SECTOR '+M.rush.names[i],X(cx),Y(-M.H/2)+12*u);ctx.font=`700 ${11*u}px "Chakra Petch", sans-serif`;});
  ctx.restore();}
// ---- Horde (v25.0): hold Starfall against the Mange, alone or as one of three allied armies (AI allies fill the other two) ----
let horde={n:1,diff:'normal',fog:true};try{Object.assign(horde,JSON.parse(localStorage.getItem('dawgs.horde')||'{}'));}catch(e){}
function renderHorde(){const HO=SIM.BALANCE.horde;
  $('#hordeCards').innerHTML=[1,3].map(n=>{const M=MAPS['starfall'+n];return `<button class="mapcard ${horde.n===n?'on':''}" data-n="${n}"><canvas width="${n===3?772:368}" height="600" data-prev="${n}" style="width:auto;height:230px;margin:0 auto"></canvas><span class="mn">${n===1?'Alone':'Three armies'}</span><span class="mm">${n===1?'One army, one river, one bridge':'You and two allied Militia armies, three lanes'}</span></button>`;}).join('');
  for(const cv of $('#hordeCards').querySelectorAll('canvas')){const M=MAPS['starfall'+cv.dataset.prev];drawPreview(cv,M);const ctx=cv.getContext('2d'),k=cv.width/M.W;
    ctx.fillStyle='#7ff5e2';ctx.shadowColor='#7ff5e2';ctx.shadowBlur=6;const u=cv.height/300;for(const q of M.horde.pits){ctx.beginPath();ctx.arc((q[0]+M.W/2)*k,(q[1]+M.H/2)*k,2.6*u,0,6.3);ctx.fill();}
    ctx.beginPath();ctx.arc((M.horde.star[0]+M.W/2)*k,(M.horde.star[1]+M.H/2)*k,6*u,0,6.3);ctx.fill();ctx.shadowBlur=0;}
  $('#hordeDiff').innerHTML=DIFFS.map(([k,l])=>`<button data-diff="${k}" aria-pressed="${horde.diff===k}">${l}</button>`).join('');$('#hordeFog').checked=!!horde.fog;
  $('#hordeRules').innerHTML=`<p>A star fell on this country. What crawled out of the crater is called <b>the Mange</b>, and every army that marched on it now marches with it. The <b>Iron Covenant</b> did not march on it at all: its faithful knelt at the crater, and they worship the Mange still.</p>
    <p><b>${HO.waves} rounds.</b> Each round the Mange pours out of its <b>Starfall Pits</b> at your bases. Between rounds you get <b>${HO.breakT} seconds</b> to rebuild.</p>
    <p><b>Pay comes at the end of a round</b>, and only from bases still standing: money and manpower arrive together as reinforcements.</p>
    <p><b>The dead get up.</b> A soldier killed by claws lies where he fell until a Mite reaches him, then rises as a Husk. Shoot the Mites, or burn the bodies with shells, rockets and flame.</p>
    <p>Destroying a Pit pushes that lane's creatures back to the crater, but rouses the rest. Lose your HQ and it is over. Hold all ${HO.waves} rounds to win, then fight on if you dare.</p>`;}
function startHorde(){try{localStorage.setItem('dawgs.horde',JSON.stringify(horde));}catch(e){}
  bootWith({map:'starfall'+horde.n,mapSeed:1+Math.floor(Math.random()*2e9),mode:'teams',fog:!!horde.fog,playerColor:paletteFor(colorOf('you')),horde:{diff:horde.diff},
    ai:horde.n===3?[{p:0,team:1,diff:'hard'},{p:1,team:1,diff:'hard'}]:[]});}
// (26.76) MAP EDITOR: opens over everything; Test play builds the map (SIM.edRegister) and runs a skirmish on it, one AI army per
// other HQ; leaving that battle (or Play again) goes back to the editor
let edLast=null;
function edPlay(M){edLast=M;const d=Object.assign({},M,{hgt:M.hgt.slice(),bio:M.bio.slice()});delete d._bw;const m=SIM.edRegister(d,'edplay'),n=Math.max(1,m.slots.length-1);
  bootWith({map:'edplay',mapSeed:1,mode:'ffa',fog:false,playerColor:paletteFor(colorOf('you')),editorTest:true,
    ai:Array.from({length:n},(_,i)=>Object.assign({p:i%SIM.AI_BASE.length,team:0,diff:'normal'},aiLabels([{p:i%SIM.AI_BASE.length}])[0]))});}
function edBackBtn(on){let b=document.getElementById('edBackBtn');
  if(!b){b=document.createElement('button');b.id='edBackBtn';b.textContent='◀ Back to Map Editor';b.title='Leave this test battle and go back to the map';
    b.style.cssText='position:fixed;top:calc(10px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:36;font:600 12px var(--f-display);letter-spacing:.1em;text-transform:uppercase;padding:8px 16px;background:#c96a1a;color:#fff;border:1px solid #e08a3a;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.4)';
    b.onclick=()=>{if(cfg&&cfg.editorTest)quitToMenu();};document.body.appendChild(b);}
  b.hidden=!on;}
function edOpen(home,view){edBackBtn(false);edPrevBar(false);show(null);MapEditor.hooks={play:edPlay,preview:edPreview,exit:()=>show('mainMenu')};if(view)MapEditor.setView(view);MapEditor.open(home);}
// (26.83) EXACT GAME VIEW from the Map Editor: the map built by the battle with its starting armies, held at the start (no countdown,
// nothing moves, no AI turns), the HUD down to the minimap, a bar with the time of day and the way back (which keeps the camera spot)
const EDPREV={tod0:'auto',tod:'auto'};
function edPreview(M,view,tod){edLast=M;const d=Object.assign({},M,{hgt:M.hgt.slice(),bio:M.bio.slice()});delete d._bw;const m=SIM.edRegister(d,'edplay'),n=Math.max(1,m.slots.length-1);
  EDPREV.tod0=window.ENV_TOD;EDPREV.tod=tod||'auto';window.ENV_TOD=EDPREV.tod;
  bootWith({map:'edplay',mapSeed:1,mode:'ffa',fog:false,playerColor:paletteFor(colorOf('you')),editorTest:true,edPreview:true,edView:view,
    ai:Array.from({length:n},(_,i)=>Object.assign({p:i%SIM.AI_BASE.length,team:0,diff:'normal'},aiLabels([{p:i%SIM.AI_BASE.length}])[0]))});}
function edPrevBar(on){let b=document.getElementById('edPrevBar');document.body.classList.toggle('edPrev',!!on);
  if(!b&&on){b=document.createElement('div');b.id='edPrevBar';
    b.innerHTML=`<b>Game view</b><span>held at the start · the Map Editor's map</span><label>Time of day <select id="edPrevTod">${TOD_KEYS.map(k=>`<option value="${k}">${({auto:'Map default',day:'Day',cloudy:'Cloudy',overcast:'Overcast',golden:'Golden hour',dusk:'Dusk',night:'Night',misty:'Misty'})[k]||k}</option>`).join('')}</select></label><button id="edPrevBack">◀ Back to editing</button>`;
    const st=document.createElement('style');st.textContent=`#edPrevBar{position:fixed;top:calc(10px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:36;display:flex;align-items:center;gap:14px;padding:7px 8px 7px 14px;background:rgba(22,26,17,.94);border:1px solid #c96a1a;box-shadow:0 3px 12px rgba(0,0,0,.45);font-size:12.5px;white-space:nowrap}
#edPrevBar b{font:600 12px var(--f-display);letter-spacing:.12em;text-transform:uppercase;color:#f0a050}#edPrevBar span{color:var(--dim)}#edPrevBar label{display:flex;gap:6px;align-items:center;color:var(--dim)}
#edPrevBar select{font:inherit;background:#1b1f15;color:var(--text);border:1px solid var(--line-hi);padding:3px 5px}
#edPrevBack{font:600 12px var(--f-display);letter-spacing:.1em;text-transform:uppercase;padding:7px 14px;background:#c96a1a;color:#fff;border:1px solid #e08a3a;cursor:pointer}
#edPrevBar[hidden]{display:none}
body.edPrev #top,body.edPrev #right,body.edPrev #log,body.edPrev #planTag,body.edPrev #selBox,body.edPrev #card,body.edPrev #bPing,body.edPrev #bDraw,body.edPrev #bErase,body.edPrev #spawnBtn,body.edPrev #toast,body.edPrev #cmdTog{display:none!important}
body.edPrev #cmd{grid-template-columns:auto;width:auto}body.edPrev #mapBox{border-right:0}
@media (max-width:820px){#edPrevBar span{display:none}}`;document.head.appendChild(st);document.body.appendChild(b);
    b.querySelector('#edPrevTod').onchange=e=>{EDPREV.tod=e.target.value;window.ENV_TOD=e.target.value;try{if(game&&game.setTod)game.setTod(e.target.value);}catch(_){}};
    b.querySelector('#edPrevBack').onclick=()=>{if(cfg&&cfg.edPreview)quitToMenu();};}
  if(b){b.hidden=!on;if(on)b.querySelector('#edPrevTod').value=EDPREV.tod;}}
// (26.77) library maps put on the Skirmish list (Map Editor > Add to Skirmish): read from the team library at start-up and whenever
// the list changes, built like any map (SIM.edRegister) as 'lib_<id>'. Single player only for now (not offered in multiplayer lobbies)
const LIBMAPS={ids:new Set(),busy:false,again:false};
async function libSkirmishLoad(){if(LIBMAPS.busy){LIBMAPS.again=true;return;}LIBMAPS.busy=true;
  try{const list=await MapEditor.skirmishMaps(),keep=new Set();
    for(const L of list){const id='lib_'+L.id;keep.add(id);try{const m=SIM.edRegister(L.d,id);m.hidden=false;m.lib=true;m.name=L.name;
        m.desc='Made in the Map Editor'+(L.byName?' by '+L.byName:'')+'.'+(L.d.desc?' '+L.d.desc:'');}catch(e){console.warn('[Dawgs] library map',L.id,e);}}
    for(const id of LIBMAPS.ids)if(!keep.has(id))delete MAPS[id];LIBMAPS.ids=keep;
    if(!$('#setupScreen').hidden)renderSetup();}
  catch(e){console.warn('[Dawgs] library maps',e);}
  finally{LIBMAPS.busy=false;if(LIBMAPS.again){LIBMAPS.again=false;libSkirmishLoad();}}}
MapEditor.onSkirmish=libSkirmishLoad;setTimeout(libSkirmishLoad,1200);
$('#edBtn').onclick=edOpen;
$('#hordeBtn').onclick=()=>{renderHorde();show('hordeScreen');};$('#hordeBack').onclick=()=>show('mainMenu');
$('#hordeCards').onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;horde.n=+b.dataset.n;renderHorde();};
$('#hordeDiff').onclick=e=>{const b=e.target.closest('[data-diff]');if(!b)return;horde.diff=b.dataset.diff;renderHorde();};$('#hordeFog').onchange=e=>{horde.fog=e.target.checked;};
$('#hordeStart').onclick=startHorde;
$('#rushBtn').onclick=()=>{renderRush();show('rushScreen');};
$('#rushBack').onclick=()=>show('mainMenu');
$('#rushSide').onclick=e=>{const b=e.target.closest('button[data-side]');if(!b)return;rush.side=b.dataset.side;renderRush();};
$('#rushFoe').onchange=e=>{rush.p=+e.target.value;};$('#rushDiff').onchange=e=>{rush.diff=e.target.value;};$('#rushFog').onchange=e=>{rush.fog=e.target.checked;};
$('#rushStart').onclick=()=>{try{localStorage.setItem('dawgs.rush',JSON.stringify(rush));}catch(e){}
  bootWith({map:'spearhead',mapSeed:1+Math.floor(Math.random()*2e9),mode:'teams',fog:!!rush.fog,playerColor:paletteFor(colorOf('you')),noStartZones:true,rush:{side:rush.side},
    ai:[{p:rush.p,team:2,color:paletteFor(POOL[rush.p].css),diff:rush.diff}]});};
// tutorial: a 1v1 against the Directorate on Training Grounds (four forts), fog on, AI passive until the last step
function startTutorial(){bootWith({map:'tutorial',mode:'ffa',fog:true,ai:[{p:0,team:0}],tutorial:true,noStartZones:true,passiveAI:true,easyAI:true});}
$('#tutBtn').onclick=startTutorial;
// Devtest: a test range for checking models, buildings and units. No fog; the enemy AI never moves.
function startDevtest(){bootWith({map:'devtest',mode:'ffa',fog:false,ai:[{p:0,team:0}],devtest:true,noStartZones:true,passiveAI:true,easyAI:true});}
$('#devBtn').onclick=startDevtest;
hooks.quit=()=>quitToMenu();
window.dawgsDebug={get G(){return game&&game.G;},get net(){return cfg&&cfg.net;}};   // read-only peek for testing

// ================= MULTIPLAYER =================
// Lobbies and battles run over the artifact's live room. The main room lists open lobbies (each host's presence);
// a lobby is a named room where the host's presence holds the settings and each guest's presence asks for a seat.
// Battles are lockstep: every machine runs the same deterministic simulation, and only player commands travel,
// grouped into short turns and kept in each player's presence until everyone has them (so dropped messages heal).
const MP={room:null,user:null,init:null,names:{},g:null,gid:null,host:false,L:null,me:null,offPeers:null,offMain:null,lobbies:[],battles:[],myBy:null};
// rejoining a battle in progress (network settings, not gameplay numbers)
const REJOIN={
  dropAfter:5000,     // ms a player can be missing before the others carry on without them (they can rejoin later)
  loadGrace:150000,   // (v25.75) ms for a player we have not heard from since the battle started (still building it on a slow computer)
  acceptWithin:15,    // turns: a rejoining screen gets its army back once its replay is this close to the battle
  backMargin:10,      // turns of warning the others get before the rejoined player's orders start counting
  chunkRaw:24000,     // characters of history per catch-up message, before compression (halved if it doesn't fit)
  chunkMax:1900,      // largest packed history message (presence fields are small)
  strMax:1000,        // longest single string in presence
  resendMs:4000,      // send a history chunk again if the rejoining player hasn't taken it
  waitMs:45000,       // give up asking to rejoin after this long without an answer (v25.89: 45 s, the other side may be catching up)
  askedMs:1500,       // (v27.10) ms an army's old screen must be gone before its own player, asking to rejoin, gets it back (not dropAfter/loadGrace)
  frameMs:28,         // how long each frame may spend fast-forwarding
  catchMs:60,         // (v25.94) ... while catching up after a rejoin (the picture is only drawn now and then meanwhile)
  holdWithin:400,     // (v25.94) turns: once a rejoining player's replay is this close, the player in charge holds the battle until they're back
  holdMs:40000,       // ... for at most this long per rejoin (so a stuck rejoin can't freeze everyone)
  reportMs:300,       // how often a rejoining screen reports its progress
  recordHours:12,     // how long this browser remembers which battle it was in
};
// ---- (v25.19) autosave of a battle played alone: 'dawgs.autosave.meta' (small: which battle, how far in, the camera) and
// 'dawgs.autosave' (its setup and every order, '0'+JSON, or '1'+deflate+base64 once it gets big). One battle at a time.
const Autosave=(()=>{
  const KEY='dawgs.autosave',MKEY='dawgs.autosave.meta',HOURS=24*7,BIG=600000;let gen=0,pending=0,seq=0;
  const LS=()=>{try{return window.localStorage||null;}catch(e){return null;}};
  const put=(L,k,v)=>{try{L.setItem(k,v);return true;}catch(e){return false;}};
  const mode=c=>c.carrierBattle?`Carrier battle ${c.carrierBattle===3?'3 v 3':'1 v 1'}`:c.horde?'Horde':c.rush?'Rush · '+(c.rush.side==='defend'?'Defend':'Attack'):
    c.devtest?'Devtest':(c.mode==='teams'?'Team battle':'Free for all')+(c.ai&&c.ai.length?` · ${c.ai.length} AI`:'');
  return {
    newId(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8);},
    label(c){const M=MAPS[c.map];return `${M&&M.name||c.map} · ${mode(c)}`;},
    // the setup to build the battle from again (without the save itself or this session's bits)
    cfgOf(c){const o={};for(const k in c)if(!['resume','_shown','net','rejoin'].includes(k))o[k]=c[k];return JSON.parse(JSON.stringify(o));},
    meta(){const L=LS();if(!L)return null;try{const m=JSON.parse(L.getItem(MKEY)||'null');
      return m&&m.v===1&&typeof m.id==='string'&&Date.now()-m.at<HOURS*3600e3?m:null;}catch(e){return null;}},
    // meta: where the battle is now; body: its setup and orders (only when there are new orders). sync: the page is closing
    write(meta,body,sync){
      const L=LS();if(!L)return;const g=gen,m=JSON.stringify(Object.assign({v:1,at:Date.now(),ver:GAME_VERSION.number},meta));
      if(!body){if(!pending)put(L,MKEY,m);return;}   // (while packed orders are on their way, the record waits for them)
      const str=JSON.stringify(body);
      if((sync||str.length<BIG)&&put(L,KEY,'0'+str)){seq++;put(L,MKEY,m);return;}   // (a packed save still on its way is older: dropped)
      if(sync||!canZip)return;
      const my=++seq;pending++;
      packStr(str,true).then(pk=>{if(g!==gen||my!==seq)return;if(put(L,KEY,(pk.c?'1':'0')+pk.s))put(L,MKEY,m);}).catch(()=>{}).finally(()=>{pending--;});
    },
    async load(){const L=LS(),m=this.meta();if(!L||!m)return null;const raw=L.getItem(KEY);if(!raw)return null;
      const b=JSON.parse(await unpackStr(raw[0]==='1'?1:0,raw.slice(1)));
      if(!b||b.id!==m.id||!b.cfg||!Array.isArray(b.cmds)||!MAPS[b.cfg.map])return null;
      return {meta:m,cfg:b.cfg,cmds:b.cmds.filter(x=>Array.isArray(x)&&Number.isInteger(x[0])&&x[1]&&typeof x[1]==='object')};},
    clear(id){const L=LS();if(!L)return;if(id){const m=this.meta();if(m&&m.id!==id)return;}gen++;try{L.removeItem(KEY);L.removeItem(MKEY);}catch(e){}},
  };
})();
function renderResume(){
  const box=$('#resumeBox');if(!box)return;let m=null;try{m=Autosave.meta();}catch(e){}
  box.hidden=!m||!!game;if(box.hidden)return;
  const t=Math.floor(m.time||0),ago=Math.max(0,(Date.now()-m.at)/60000);
  $('#rsInfo').textContent=`${m.label} · ${Math.floor(t/60)}:${String(t%60).padStart(2,'0')} in · saved ${ago<1?'just now':ago<60?Math.floor(ago)+' min ago':ago<48*60?Math.floor(ago/60)+' h ago':Math.floor(ago/1440)+' days ago'}`;
  const vb=$('#rsVer');vb.hidden=m.ver===GAME_VERSION.number;
  if(!vb.hidden)vb.textContent=`Saved in v${m.ver}; the game is now v${GAME_VERSION.number}. The battle is replayed under the new rules, so it may play out a little differently.`;
  rsArm=false;$('#rsDrop').textContent='Discard';
}
let rsArm=false,rsArmT=0;
$('#rsGo').onclick=async()=>{const b=$('#rsGo');if(b.disabled)return;b.disabled=true;let sv=null;
  try{sv=await Autosave.load();}catch(e){console.warn('autosave',e);}
  b.disabled=false;
  if(!sv){$('#rsInfo').textContent="This saved battle couldn't be read, sorry. It has been cleared.";$('#rsVer').hidden=true;Autosave.clear();setTimeout(renderResume,3500);return;}
  bootWith(Object.assign({},sv.cfg,{resume:sv}));};
$('#rsDrop').onclick=()=>{if(!rsArm){rsArm=true;$('#rsDrop').textContent='Discard it for good?';clearTimeout(rsArmT);rsArmT=setTimeout(()=>{rsArm=false;$('#rsDrop').textContent='Discard';},4000);return;}
  clearTimeout(rsArmT);Autosave.clear();renderResume();};
const RKEY='dawgs.mpBattle';
function battleRec(){try{const r=JSON.parse(localStorage.getItem(RKEY)||'null');return r&&typeof r.gid==='string'&&Date.now()-r.t<REJOIN.recordHours*3600e3?r:null;}catch(e){return null;}}
// history travels packed: deflate + base64 where the browser can, plain JSON otherwise
const canZip=typeof CompressionStream==='function'&&typeof DecompressionStream==='function';
async function packStr(str,zip){
  if(zip&&canZip){try{const st=new Blob([str]).stream().pipeThrough(new CompressionStream('deflate-raw'));const b=new Uint8Array(await new Response(st).arrayBuffer());
    let bin='';for(let i=0;i<b.length;i+=8192)bin+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return {c:1,s:btoa(bin)};}catch(e){}}
  return {c:0,s:str};
}
async function unpackStr(c,s){
  if(!c)return s;const bin=atob(s),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  return await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
}
function splitStr(s,n){const out=[];for(let i=0;i<s.length;i+=n)out.push(s.slice(i,i+n));return out.length?out:[''];}
const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COLOR_SET=new Set(COLORS.map(c=>c.css));
const mapsPublic=()=>Object.values(MAPS).filter(m=>!m.hidden&&!m.lib);   // (26.77) library maps: single player only for now
// multiplayer lobbies can pick a Carrier battle: up to 6 armies, as teams (each team one carrier, each player a section of it) or free
// for all (every army its own carrier, the carriers round a polygon). It is played on the 1 v 1 sea for two armies, the big one otherwise.
MAPS.carrier=Object.assign({},MAPS.seawar3,{id:'carrier',name:'Carrier battle',maxPlayers:6,mpLobby:true});
const carrierSea=L=>L.humans.length+L.ai.length<=2?'seawar':'seawar3';
const mapsLobby=()=>mapsPublic().concat([MAPS.carrier]);
const SHAPES=['','','face to face','in a triangle','in a square','in a pentagon','in a hexagon'];
const modeName=(map,mode)=>MAPS[map]&&MAPS[map].carrier?'Carrier battle · '+(mode==='teams'?'teams':'free for all'):mode==='teams'?'Team battle':'Free for all';
function nameOf(by,fallback){return (by&&MP.names[by])||fallback||'Player';}
function wantNames(ids){if(!MP.user)return;const need=[...new Set(ids.filter(i=>i&&!(i in MP.names)))];if(!need.length)return;
  for(const i of need)MP.names[i]='';
  MP.user.profiles(need).then(ps=>{for(const i of need)MP.names[i]=(ps&&ps[i]&&ps[i].name)||'';renderMP();renderLobby();}).catch(()=>{});}
function mpInit(){
  if(MP.init)return MP.init;
  MP.init=(async()=>{
    const cl=window.claude;
    if(!cl||!cl.use){return false;}
    const [room,user]=await Promise.all([cl.use('room'),cl.use('user')]);
    MP.room=room;MP.user=user;if(!room)return false;
    MP.offMain=room.onPeers(ch=>{
      const meP=ch.peers.find(p=>p.sameTab);if(meP&&meP.by)MP.myBy=meP.by;
      MP.lobbies=ch.peers.filter(p=>!p.sameTab&&p.presence&&p.presence.host&&typeof p.presence.host.id==='string').map(p=>({peer:p.peer,by:p.by,guest:p.guest,...p.presence.host}));
      // battles in progress: every player in one says so, so a battle stays listed while anyone is still in it
      const bt={};for(const p of ch.peers){const b=p.presence&&p.presence.battle;if(p.sameTab||!b||typeof b.id!=='string'||!MAPS[b.map]||!Array.isArray(b.by))continue;
        if(!bt[b.id])bt[b.id]={id:b.id,map:b.map,mode:b.mode==='teams'?'teams':'ffa',by:b.by.slice(0,8).map(x=>typeof x==='string'?x:null),here:0};bt[b.id].here++;}
      MP.battles=Object.values(bt);
      wantNames([...MP.lobbies.map(l=>l.by),...MP.battles.flatMap(b=>b.by)]);renderMP();});
    return true;
  })().catch(()=>false);
  return MP.init;
}
function renderMP(){
  if($('#mpScreen').hidden)return;
  const ok=!!MP.room;
  $('#mpCreate').disabled=!ok;
  $('#mpStatus').textContent=MP.init==null?'':!ok?(MP.room===null&&MP.done?"Multiplayer isn't available here. Open this page in Claude while signed in to play with others.":'Connecting…'):
    MP.room.connected()?'Connected. Create a lobby, or join one below.':'Connecting…';
  // your own battles still going (matched by your account, or by this browser's memory of the battle it was in)
  const rec=battleRec();
  const mine=!ok?[]:MP.battles.map(b=>{const seats=[];b.by.forEach((x,i)=>{if(x&&MP.myBy&&x===MP.myBy)seats.push(i);});
    if(rec&&rec.gid===b.id&&Number.isInteger(rec.s)&&!seats.includes(rec.s))seats.unshift(rec.s);return {...b,seats};}).filter(b=>b.seats.length);
  $('#mpMine').innerHTML=mine.map(b=>{const m=MAPS[b.map];
    return `<div class="mpRow mine"><div><b>Your battle is still going</b><small>${esc(m.name)} · ${m.carrier?(b.mode==='teams'?'teams':'free for all'):b.mode==='teams'?'Team battle':'Free for all'} · ${b.here} player${b.here>1?'s':''} still in it</small></div>
      ${MP.busyMsg&&!MP.watchId?`<span class="mpBusy">${esc(MP.busyMsg)}</span>`:`<button class="go" ${MP.busyMsg?'disabled ':''}data-rejoin="${esc(b.id)}" data-seats="${b.seats.join(',')}">Rejoin</button>`}</div>${!MP.busyMsg&&MP.rjErr?`<div class="mpErr">${esc(MP.rjErr)}</div>`:''}`;}).join('');
  if(MP.busyMsg){$('#mpStatus').textContent=MP.busyMsg;for(const b of $$('[data-rejoin]'))b.disabled=true;}
  // (v25.95) every other battle being played right now, to watch: the whole map, a moment behind the players, no orders
  const mineIds=new Set(mine.map(b=>b.id)),watch=!ok?[]:MP.battles.filter(b=>!mineIds.has(b.id));
  $('#mpWatchHead').hidden=!watch.length;
  $('#mpWatch').innerHTML=watch.map(b=>{const m=MAPS[b.map],who=b.by.map((x,i)=>nameOf(x,'Player '+(i+1)));
    const busy=MP.busyMsg&&MP.watchId===b.id,err=!MP.busyMsg&&MP.spErr&&MP.spErr.id===b.id?MP.spErr.t:null;
    return `<div class="mpRow"><div><b>${esc(who.join(b.mode==='teams'?', ':' vs '))}</b><small>${esc(m.name)} · ${m.carrier?(b.mode==='teams'?'teams':'free for all'):b.mode==='teams'?'Team battle':'Free for all'} · ${b.here} player${b.here>1?'s':''} in it</small></div>
      ${busy?`<span class="mpBusy">${esc(MP.busyMsg)}</span>`:`<button class="go ghost" data-watch="${esc(b.id)}" ${MP.busyMsg?'disabled':''}>Watch</button>`}</div>${err?`<div class="mpErr">${esc(err)}</div>`:''}`;}).join('');
  const rows=MP.lobbies.filter(l=>!l.started);
  $('#mpList').innerHTML=!ok?'':rows.length?rows.map(l=>{const m=MAPS[l.map];
    return `<div class="mpRow"><div><b>${esc(nameOf(l.by,'Someone'))}'s battle</b><small>${esc(m?m.name:'?')} · ${m&&m.carrier?(l.mode==='teams'?'teams':'free for all'):l.mode==='teams'?'Team battle':'Free for all'} · ${Number(l.n)||1} of ${Number(l.max)||2} armies${l.fog?' · fog of war':''}${l.guest?' · guest':''}</small></div>
      <button class="go" data-join="${esc(l.id)}" ${Number(l.humans)>=Number(l.max)?'disabled':''}>Join</button></div>`;}).join(''):
    '<div class="mpEmpty">No open lobbies right now. Create one and invite people in.</div>';
}
$('#mpBtn').onclick=async()=>{show('mpScreen');renderMP();const ok=await mpInit();MP.done=true;renderMP();
  if(ok&&MP.room.onConnection&&!MP.connWatch){MP.connWatch=MP.room.onConnection(()=>renderMP());}};
$('#mpBack').onclick=()=>show('mainMenu');
// a lobby's settings, checked whenever they arrive from someone else's page
const TOD_KEYS=['auto','day','cloudy','overcast','golden','dusk','night','misty'];
function cleanLobby(L){
  if(L&&(L.map==='seawar'||L.map==='seawar3'))L=Object.assign({},L,{map:'carrier'});
  if(!L||typeof L!=='object'||typeof L.id!=='string'||!MAPS[L.map]||MAPS[L.map].hidden&&!MAPS[L.map].mpLobby)return null;
  const team=t=>Math.max(1,Math.min(16,Math.floor(Number(t))||1));
  const col=c=>COLOR_SET.has(c)?c:null;
  const humans=(Array.isArray(L.humans)?L.humans:[]).slice(0,16).filter(h=>h&&typeof h.peer==='string').map(h=>({peer:h.peer,by:typeof h.by==='string'?h.by:null,color:col(h.color),team:team(h.team),ready:h.ready===true,v:typeof h.v==='string'?h.v.slice(0,16):null}));
  const ai=(Array.isArray(L.ai)?L.ai:[]).slice(0,16).map(a=>({p:Math.max(0,Math.min(POOL.length-1,Math.floor(Number(a&&a.p))||0)),team:team(a&&a.team),color:col(a&&a.color),diff:a&&['easy','normal','hard'].includes(a.diff)?a.diff:'normal'}));
  if(!humans.length)return null;
  const cv=MAPS[L.map].carrier;   // a carrier battle has no fog
  return {id:L.id,rev:Math.floor(Number(L.rev))||1,map:L.map,mode:L.mode==='teams'?'teams':'ffa',fog:cv?false:L.fog!==false,locals:L.locals!==false,humans,ai,started:!!L.started,seed:Math.floor(Number(L.seed))||1,tod:TOD_KEYS.includes(L.tod)?L.tod:'auto'};
}
async function mpLeaveRoom(){
  if(MP.offPeers){MP.offPeers();MP.offPeers=null;}
  if(MP.offRejoin){MP.offRejoin();MP.offRejoin=null;}
  const g=MP.g;MP.g=null;MP.L=null;MP.host=false;MP.me=null;MP.gid=null;
  if(MP.room)MP.room.presence({host:null,battle:null}).catch(()=>{});
  if(g){g.leave().catch(()=>{});}
}
function myPeer(g){const me=g.peers().find(p=>p.sameTab);return me?me.peer:null;}
function waitMe(g){return new Promise(res=>{const t0=Date.now();const f=()=>{const p=myPeer(g);if(p)res(p);else if(Date.now()-t0>10000)res(null);else setTimeout(f,100);};f();});}
function freeColor(L,pref){const used=new Set([...L.humans.map(h=>h.color),...L.ai.map(a=>a.color)]);
  if(pref&&COLOR_SET.has(pref)&&!used.has(pref))return pref;return (COLORS.find(c=>!used.has(c.css))||COLORS[0]).css;}
function lobbyMax(L){return MAPS[L.map].maxPlayers;}
// the host changed something that affects everyone: every player must ready up again
function bumpRev(){const L=MP.L;if(!L)return;L.rev=(L.rev||1)+1;for(const h of L.humans)h.ready=false;}
// guest: what this player asks the host for (colour, team, ready), kept whole in presence
function sendWant(){if(MP.g&&!MP.host)MP.g.presence({join:{color:MP.want.color,team:MP.want.team,ready:MP.want.ready,v:GAME_VERSION.number}}).catch(()=>{});}
// host: publish the lobby where guests see it, and in the main room's list
function hostPublish(){
  if(!MP.host||!MP.g||!MP.L)return;const L=MP.L;
  MP.g.presence({lobby:L}).catch(()=>{});
  MP.room.presence({host:L.started?null:{id:L.id,map:L.map,mode:L.mode,fog:L.fog,n:L.humans.length+L.ai.length,humans:L.humans.length,max:lobbyMax(L)}}).catch(()=>{});
  renderLobby();
}
$('#mpCreate').onclick=async()=>{
  if(!MP.room)return;await mpLeaveRoom();
  const gid=Math.random().toString(36).slice(2,10);
  $('#mpStatus').textContent='Opening a lobby…';
  let g;try{g=await MP.room.join('dawgs-'+gid);}catch(e){$('#mpStatus').textContent='Could not open a lobby: '+(e&&e.message||'try again');return;}
  MP.g=g;MP.gid=gid;MP.host=true;
  const me=await waitMe(g);if(!me){$('#mpStatus').textContent='Could not connect to the lobby. Try again.';mpLeaveRoom();return;}
  MP.me=me;const myBy=(g.peers().find(p=>p.sameTab)||{}).by||null;
  MP.L={id:gid,rev:1,map:'fourcrowns',mode:'ffa',fog:true,locals:true,humans:[{peer:me,by:myBy,color:COLORS[0].css,team:1,ready:false,v:GAME_VERSION.number}],ai:[],started:false,seed:1,tod:TOD_KEYS.includes(window.ENV_TOD)?window.ENV_TOD:'auto'};
  if(myBy)wantNames([myBy]);
  MP.offPeers=g.onPeers(ch=>hostSync(ch.peers));
  show('lobbyScreen');hostPublish();
};
// host: seat guests who ask, free seats of those who left, apply colour requests
function hostSync(peers){
  const L=MP.L;if(!L||L.started)return;let changed=false;
  const here=new Set(peers.map(p=>p.peer));
  const keep=L.humans.filter((h,i)=>i===0||here.has(h.peer));if(keep.length!==L.humans.length){L.humans=keep;changed=true;}
  for(const p of peers){if(p.sameTab||!p.presence||!p.presence.join)continue;
    let h=L.humans.find(x=>x.peer===p.peer);
    if(!h){
      let jt=L.humans.length%2?2:1;
      if(L.humans.length+L.ai.length>=lobbyMax(L)&&L.ai.length)L.ai.pop();   // make room by dropping an AI army
      if(L.humans.length+L.ai.length>=lobbyMax(L))continue;
      h={peer:p.peer,by:p.by||null,color:freeColor(L,p.presence.join.color),team:jt,ready:false};L.humans.push(h);changed=true;wantNames([p.by]);}
    const jv=typeof p.presence.join.v==='string'?p.presence.join.v.slice(0,16):null;if(jv!==(h.v||null)){h.v=jv;changed=true;}
    const wt=Math.floor(Number(p.presence.join.team));if(wt>=1&&wt<=8&&wt!==h.team){h.team=wt;changed=true;}   // players choose their own team
    const rd=p.presence.join.ready===L.rev;if(rd!==h.ready){h.ready=rd;changed=true;}   // ready counts only for the current settings
    const want=p.presence.join.color;
    if(want&&want!==h.color&&COLOR_SET.has(want)&&!L.humans.some(x=>x!==h&&x.color===want)&&!L.ai.some(a=>a.color===want)){h.color=want;changed=true;}
  }
  if(changed)hostPublish();else renderLobby();
}
// guest: join a lobby from the list
$('#mpList').addEventListener('click',async e=>{
  const b=e.target.closest('[data-join]');if(!b||!MP.room)return;const gid=b.dataset.join;
  await mpLeaveRoom();$('#mpStatus').textContent='Joining…';
  let g;try{g=await MP.room.join('dawgs-'+gid);}catch(err){$('#mpStatus').textContent='Could not join that lobby.';return;}
  MP.g=g;MP.gid=gid;MP.host=false;MP.L=null;
  MP.me=await waitMe(g);
  MP.want={color:null,team:null,ready:0};sendWant();
  let seen=false;const t0=Date.now();
  MP.offPeers=g.onPeers(ch=>{
    const hostP=ch.peers.find(p=>!p.sameTab&&p.presence&&p.presence.lobby&&p.presence.lobby.id===gid);
    if(!hostP){if(seen||Date.now()-t0>8000){mpLeaveRoom();show('mpScreen');$('#mpStatus').textContent='The host closed that lobby.';}return;}
    seen=true;
    if(cfg&&cfg.multiplayer)return;   // already playing: the battle's own link takes over
    const L=cleanLobby(hostP.presence.lobby);if(!L)return;
    MP.L=L;MP.hostPeer=hostP.peer;wantNames(L.humans.map(h=>h.by));
    if(L.started){if(L.humans.some(h=>h.peer===MP.me))startMP();else{mpLeaveRoom();show('mpScreen');$('#mpStatus').textContent='That battle has already started.';}return;}
    if(!$('#lobbyScreen').hidden||$('#mpScreen').hidden===false)show('lobbyScreen');
    renderLobby();
  });
});
$('#lobLeave').onclick=async()=>{await mpLeaveRoom();show('mpScreen');renderMP();};
function renderLobby(){
  const L=MP.L,scr=$('#lobbyScreen');if(!L||scr.hidden)return;
  const host=MP.host,m=MAPS[L.map],max=lobbyMax(L),total=L.humans.length+L.ai.length;
  scr.classList.toggle('guest',!host);
  const hostH=L.humans[0];
  $('#lobKick').textContent=host?'Your lobby':'Lobby';
  $('#lobTitle').textContent=host?'Your battle':`${nameOf(hostH.by,'Someone')}'s battle`;
  $('#lobMaps').innerHTML=mapsLobby().map(mp=>`<button class="mapcard${mp.id===L.map?' on':''}" data-map="${mp.id}" aria-pressed="${mp.id===L.map}" ${host&&mp.maxPlayers>=L.humans.length&&(!mp.carrier||L.humans.length<=mp.maxPlayers)?'':'disabled'}>
      <canvas width="336" height="${Math.round(336*mp.H/mp.W)}" data-lpreview="${mp.id}"></canvas>
      <span class="mn">${mp.name}</span><span class="mm num">${mp.carrier?'a giant carrier per team, or each · teams or free for all':mp.chaos?'new layout every battle':zonesTxt(mp)} · up to ${mp.maxPlayers} armies</span></button>`).join('');
  {const t0=L.humans[0]?L.humans[0].team:1,tm=L.mode==='teams'?L.humans.concat(L.ai).filter(p=>(p.team||1)===t0).length:null;
    for(const c of $$('canvas[data-lpreview]'))fitPreview(c,c.dataset.lpreview===L.map?prevVariant(MAPS[L.map],L.humans.length+L.ai.length,tm):MAPS[c.dataset.lpreview]);}
  const CVL=!!m.carrier;
  $$('#lobMode button').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.mode===L.mode));b.disabled=!host;});
  $('#lobFog').checked=L.fog;$('#lobFog').disabled=!host||CVL;$('#lobLoc').checked=L.locals!==false;$('#lobLoc').disabled=!host||CVL;$('#lobTod').value=L.tod||'auto';$('#lobTod').disabled=!host;
  $('#lobWin').textContent=CVL?(L.mode==='teams'?'Win: blow up every enemy carrier (knock out its shields and parts, breach its armour, destroy the reactor). Each team sails one carrier; each player commands a section of it.':'Win: be the last carrier afloat. Every army commands its own carrier; they start round the sea as the sides of a polygon (3 a triangle, 4 a square, 5 a pentagon, 6 a hexagon).'):'Win: your side holds every zone. A player whose HQ falls is out.';
  const teams=Math.max(2,total),teamSel=(cls,i,t,can)=>`<select class="${cls}" data-i="${i}" aria-label="Team" ${can?'':'disabled'}>${Array.from({length:teams},(_,k)=>`<option value="${k+1}" ${t===k+1?'selected':''}>Team ${k+1}</option>`).join('')}</select>`;
  let rows='';
  L.humans.forEach((h,i)=>{const mine=h.peer===MP.me;
    const team=mine&&!host&&MP.want.team?MP.want.team:h.team;   // your own pick shows at once, before the host echoes it
    const rdy=mine&&!host?MP.want.ready===L.rev:h.ready;
    rows+=`<div class="armyrow you"><button class="swbtn" data-hcolor="${i}" style="background:${h.color||'#888'}" ${mine?'':'disabled'} title="${mine?'Change your colour':''}" aria-label="Colour"></button>
      <span class="an">${esc(nameOf(h.by,'Player '+(i+1)))}${i===0?'<span class="tagHost">host</span>':''}${mine?'<span class="tagYou">you</span>':''}<span class="rdy${rdy?' on':''}">${rdy?'✓ Ready':'Not ready'}</span></span>
      <span></span>${L.mode==='teams'?teamSel('hTeam',i,team,mine):'<span class="tfix">Alone</span>'}<span></span></div>`;});
  const meRow=L.humans.find(h=>h.peer===MP.me),labs=aiLabels(L.ai,meRow?(!host&&MP.want.team?MP.want.team:meRow.team):1,L.mode==="teams");
  L.ai.forEach((a,i)=>{const f={css:POOL[a.p].css,name:labs[i].name};
    rows+=`<div class="armyrow"><button class="swbtn" data-acolor="${i}" style="background:${a.color||f.css}" ${host?'':'disabled'} aria-label="Colour"></button>
      <span class="an">${f.name}</span>${diffSel('aDiff',i,a.diff,host)}
      ${L.mode==='teams'?teamSel('aTeam',i,a.team,host):'<span class="tfix">Alone</span>'}
      ${host?`<button class="rmbtn" data-arm="${i}" aria-label="Remove ${f.name}">×</button>`:'<span></span>'}</div>`;});
  if(host)rows+=`<div class="addrow"><button class="addbtn" data-aadd ${total>=max?'disabled':''}>+ Add AI Player</button><small class="dim">${total} of ${max} armies on ${m.name}</small></div>`;
  else rows+=`<div class="addrow"><small class="dim">${total} of ${max} armies on ${m.name} · the host sets up the battle</small></div>`;
  $('#lobRows').innerHTML=rows;
  $('#lobHint').textContent=L.mode==='teams'?'· pick your colour and team, then Ready':'· pick your colour, then Ready';
  const meH=L.humans.find(h=>h.peer===MP.me),myReady=host?!!(meH&&meH.ready):MP.want.ready===L.rev;
  $('#lobReady').textContent=myReady?'✓ Ready':'Ready';$('#lobReady').setAttribute('aria-pressed',String(myReady));
  const nReady=L.humans.filter(h=>h.ready).length,allReady=nReady===L.humans.length;
  const err=lobbyErr(L)||(allReady?null:`Waiting for everyone to ready up: ${nReady} of ${L.humans.length} ready.`);
  $('#lobErr').textContent=err||'';$('#lobErr').classList.toggle('wait',!lobbyErr(L)&&!allReady);
  $('#lobStart').hidden=!host;$('#lobStart').disabled=!!err;
  const sizes={};for(const x of [...L.humans,...L.ai])sizes[x.team]=(sizes[x.team]||0)+1;
  $('#lobSummary').textContent=CVL?(L.mode==='teams'?`Carrier battle · teams · ${Object.keys(sizes).sort().map(t=>sizes[t]).join(' vs ')} (one carrier a team)`:`Carrier battle · free for all · ${total} carriers ${SHAPES[total]||''}`):L.mode==='teams'?'Team battle · '+Object.keys(sizes).sort().map(t=>sizes[t]).join(' vs '):`Free for all · ${total} armies, every one hostile.`;
}
function lobbyErr(L){
  const total=L.humans.length+L.ai.length;
  // (v25.75) everyone must run the same version: a different one plays a different battle and drops out when it starts
  const hv=L.humans[0].v||null,odd=L.humans.filter(h=>(h.v||null)!==hv);
  if(odd.length)return `${odd.map((h,i)=>nameOf(h.by,'A player')).join(', ')} ${odd.length>1?'are':'is'} on a different version of the game (${odd.map(h=>h.v?'v'+h.v:'older').join(', ')}; the host has v${hv||'?'}). Reload the page to get the latest, then join again.`;
  if(total<2)return 'Add an AI army or wait for someone to join.';
  if(L.mode==='teams'&&new Set([...L.humans,...L.ai].map(x=>x.team)).size<2)return 'Put at least one army on another team.';
  return null;
}
// host controls
$('#lobMaps').addEventListener('click',e=>{const b=e.target.closest('[data-map]');if(!b||!MP.host||b.disabled)return;const L=MP.L;if(L.map===b.dataset.map)return;L.map=b.dataset.map;
  while(L.humans.length+L.ai.length>lobbyMax(L)&&L.ai.length)L.ai.pop();
  if(MAPS[L.map].carrier)L.fog=false;   // carrier battles are fought in the open
  // Chaos Isles: fill the lobby to sixteen with AI and split everyone into two teams of eight
  if(MAPS[L.map].chaos){L.mode='teams';const cnt=t=>L.humans.filter(h=>h.team===t).length+L.ai.filter(a=>a.team===t).length;
    for(const a of L.ai)a.team=0;for(const a of L.ai)a.team=cnt(1)<=cnt(2)?1:2;
    while(L.humans.length+L.ai.length<16){const used=new Set(L.ai.map(a=>a.p));let p=0;while(used.has(p)&&p<POOL.length-1)p++;
      L.ai.push({p,team:cnt(1)<cnt(2)?1:2,color:freeColor(L,POOL[p].css),diff:'normal'});}}
  bumpRev();hostPublish();});
$('#lobMode').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(!b||!MP.host||MP.L.mode===b.dataset.mode)return;MP.L.mode=b.dataset.mode;bumpRev();hostPublish();});
$('#lobFog').addEventListener('change',e=>{if(!MP.host)return;MP.L.fog=e.target.checked;bumpRev();hostPublish();});
$('#lobLoc').addEventListener('change',e=>{if(!MP.host)return;MP.L.locals=e.target.checked;bumpRev();hostPublish();});   // (27.11) the Locals on or off: everyone readies up again
$('#lobTod').addEventListener('change',e=>{if(!MP.host||!MP.L)return;MP.L.tod=TOD_KEYS.includes(e.target.value)?e.target.value:'auto';hostPublish();});   // cosmetic: nobody has to ready up again
$('#lobRows').addEventListener('change',e=>{const el=e.target,i=+el.dataset.i,L=MP.L;if(!L)return;
  if(el.classList.contains('hTeam')){const h=L.humans[i];if(!h||h.peer!==MP.me)return;   // your own team: choosing it un-readies you
    if(MP.host){h.team=+el.value;h.ready=false;hostPublish();}else{MP.want.team=+el.value;MP.want.ready=0;sendWant();renderLobby();}return;}
  if(!MP.host)return;
  if(el.classList.contains('aTeam'))L.ai[i].team=+el.value;
  if(el.classList.contains('aDiff'))L.ai[i].diff=['easy','normal','hard'].includes(el.value)?el.value:'normal';
  if(el.classList.contains('aiSel'))L.ai[i].p=+el.value;
  bumpRev();hostPublish();});
// ready up (everyone, host included)
$('#lobReady').onclick=()=>{const L=MP.L;if(!L)return;
  if(MP.host){L.humans[0].ready=!L.humans[0].ready;hostPublish();}
  else{MP.want.ready=MP.want.ready===L.rev?0:L.rev;sendWant();renderLobby();}};
$('#lobRows').addEventListener('click',e=>{const L=MP.L;if(!L)return;
  const hc=e.target.closest('[data-hcolor]');
  if(hc&&!hc.disabled){const h=L.humans[+hc.dataset.hcolor];if(h.peer!==MP.me)return;
    openPop('lob',hc,h.color,css=>{
      if(MP.host){if(!L.humans.some(x=>x!==h&&x.color===css)&&!L.ai.some(a=>a.color===css)){h.color=css;hostPublish();}}
      else{MP.want.color=css;sendWant();}},[...L.humans.filter(x=>x!==h).map(x=>x.color),...L.ai.map(a=>a.color||POOL[a.p].css)]);return;}
  if(!MP.host)return;
  const ac=e.target.closest('[data-acolor]');
  if(ac){const a=L.ai[+ac.dataset.acolor];openPop('lob',ac,a.color,css=>{if(![...L.humans,...L.ai].some(x=>x!==a&&x.color===css)){a.color=css;bumpRev();hostPublish();}},[...L.humans.map(x=>x.color),...L.ai.filter(x=>x!==a).map(x=>x.color||POOL[x.p].css)]);return;}
  const rm=e.target.closest('[data-arm]');if(rm){L.ai.splice(+rm.dataset.arm,1);bumpRev();hostPublish();return;}
  const ad=e.target.closest('[data-aadd]');
  if(ad&&!ad.disabled){const used=new Set(L.ai.map(a=>a.p));let p=0;while(used.has(p)&&p<POOL.length-1)p++;
    const cnt=t=>L.humans.filter(h=>h.team===t).length+L.ai.filter(a=>a.team===t).length;   // a carrier battle: onto the smaller side
    L.ai.push({p,team:MAPS[L.map].carrier&&L.mode==='teams'?(cnt(1)<cnt(2)?1:2):2,color:freeColor(L,POOL[p].css),diff:'normal'});bumpRev();hostPublish();}
});
$('#lobStart').onclick=()=>{const L=MP.L;if(!MP.host||!L||lobbyErr(L)||!L.humans.every(h=>h.ready))return;
  L.seed=1+Math.floor(Math.random()*2e9);L.started=true;hostPublish();startMP();};
// both: turn the agreed lobby into a battle
function startMP(){
  const L=MP.L;const me=L.humans.findIndex(h=>h.peer===MP.me);if(me<0||!MP.g)return;
  if(MP.offPeers){MP.offPeers();MP.offPeers=null;}
  if(!MP.host)MP.g.presence({join:null}).catch(()=>{});   // the host keeps the full lobby up: late screens still need it to start
  if(MP.host)MP.room.presence({host:null}).catch(()=>{});
  showLoading(L);setTimeout(()=>{bootMP(L,me,{});trackLoading();},80);
}
// ---- multiplayer loading screen: covers the battle until this screen has heard from every player ----
const LD_TIPS=['Press M for the full-screen map.','Right-drag to spread units along a line.','A Construction Rover builds every structure: keep it safe.',
  'Ping (I) marks a spot for your whole team.','Radar Stations see enemy units through the fog.','Rally all sends every new unit to one flag.',
  'Press Esc to vote on surrendering: it only passes if every player agrees.','Fortresses are the hardest bases to take.'];
let ldTimer=null,ldT0=0;
function showLoading(L){ldT0=performance.now();$('#ldTitle').textContent='Deploying';$('#ldKick').textContent='Multiplayer';
  $('#ldMap').textContent=`${MAPS[L.map].name} · ${modeName(L.map,L.mode)} · ${L.humans.length} player${L.humans.length>1?'s':''}${L.ai.length?' + '+L.ai.length+' AI':''}`;
  $('#ldTip').textContent='Tip: '+LD_TIPS[Math.floor(Math.random()*LD_TIPS.length)];
  $('#ldStep').textContent='Building the battlefield…';$('#ldFill').style.width='8%';$('#loadScreen').hidden=false;}
function hideLoading(){clearInterval(ldTimer);ldTimer=null;$('#loadScreen').hidden=true;bootDone();if(CR.hb&&CR.hb.stage==='loading')crStage('battle');}
// (v25.75) crash note: 'dawgs.boot' is set while a battle is built and loads, and cleared 20 s after it is up. Still there on the next
// page load = the page closed or reloaded meanwhile (out of memory, the graphics driver, a new version going live). Errors meanwhile are kept.
const BOOTK='dawgs.boot';let bootDoneT=null;
function bootNote(o){try{localStorage.setItem(BOOTK,JSON.stringify(Object.assign({t:Date.now(),v:GAME_VERSION.number,err:null},o)));}catch(e){}clearTimeout(bootDoneT);bootDoneT=null;}
function bootDone(){if(bootDoneT)return;bootDoneT=setTimeout(()=>{try{localStorage.removeItem(BOOTK);}catch(e){}},20000);}
// (26.65, Keegan: "has anyone added an automatic crash report?") CRASH REPORTER for every mode. While a battle runs this browser keeps a
// heartbeat (version, map, mode, armies, stage, memory, frame rate, the last errors) in localStorage every 4 s. A clean exit (back to
// the menu, a battle's end, closing the tab) clears it. If the page dies instead (out of memory, a frozen tab, a crash), the next
// visit finds the stale heartbeat and files a report; errors during a battle file one too (at most one every 2 minutes). Reports are
// kept here (dawgs.crashlog, the last 6) and uploaded to the game's file store, where whoever is fixing the game can read them.
const CR={k:'dawgs.hb',iv:null,errs:[],fps:0,fr:0,ft:0,lastUp:0,hb:null};
function crMem(){const m=performance.memory;return m?{used:Math.round(m.usedJSHeapSize/1048576),limit:Math.round(m.jsHeapSizeLimit/1048576)}:null;}
function crSave(){try{if(CR.hb){CR.hb.t=Date.now();CR.hb.mem=crMem();CR.hb.fps=CR.fps;CR.hb.errs=CR.errs.slice(-8);if(game&&game._G)try{const G=game._G();CR.hb.units=G.units.length;CR.hb.clock=Math.round(G.time||0);}catch(e){}localStorage.setItem(CR.k,JSON.stringify(CR.hb));}}catch(e){}}
function crStart(c){const M=MAPS[c.map]||{};CR.errs=[];CR.hb={t0:Date.now(),t:Date.now(),v:GAME_VERSION.number,map:c.map,mapName:M.name||c.map,
    mode:c.carrierBattle?'carrier':c.horde?'horde':c.rush?'rush':c.campaign?'campaign':c.tutorial?'tutorial':c.multiplayer?'multiplayer':c.devtest?'devtest':(c.mode||'skirmish'),
    armies:(c.ai?c.ai.length:0)+1,stage:'loading',ua:navigator.userAgent,dpr:devicePixelRatio,scr:screen.width+'x'+screen.height,perf:!!(window.DAWGS_PERF||document.body.classList.contains('perf'))};
  crSave();clearInterval(CR.iv);CR.iv=setInterval(crSave,4000);
  if(!CR.raf){const f=t=>{CR.fr++;if(t-CR.ft>1000){CR.fps=Math.round(CR.fr*1000/(t-CR.ft));CR.fr=0;CR.ft=t;}CR.raf=requestAnimationFrame(f);};CR.raf=requestAnimationFrame(f);}}
function crStage(s){if(CR.hb){CR.hb.stage=s;crSave();}}
function crStop(){clearInterval(CR.iv);CR.iv=null;CR.hb=null;try{localStorage.removeItem(CR.k);}catch(e){}}
async function crFile(kind,hb,extra){const r=Object.assign({report:'crash',kind,at:new Date().toISOString(),now:GAME_VERSION.number},{hb},extra||{});
  try{const L=JSON.parse(localStorage.getItem('dawgs.crashlog')||'[]');L.push(r);while(L.length>6)L.shift();localStorage.setItem('dawgs.crashlog',JSON.stringify(L));}catch(e){}
  try{if(window.claude&&claude.use){const a=await claude.use('assets');if(a)await a.upload(new Blob([JSON.stringify(r)],{type:'application/json'}),{type:'application/json'});return true;}}catch(e){}return false;}
function crErr(msg){const m=String(msg).slice(0,1500);CR.errs.push({t:CR.hb?Math.round((Date.now()-CR.hb.t0)/1000):null,m});if(CR.errs.length>20)CR.errs.shift();
  if(CR.hb&&Date.now()-CR.lastUp>120000){CR.lastUp=Date.now();crSave();crFile('error',Object.assign({},CR.hb),{error:m});}}
function crCheck(){let hb=null;try{hb=JSON.parse(localStorage.getItem(CR.k)||'null');localStorage.removeItem(CR.k);}catch(e){}
  if(hb&&!hb.closed&&Date.now()-hb.t<3*3600000)crFile('page died',hb,{gap:Math.round((Date.now()-hb.t)/1000)});}
addEventListener('pagehide',()=>{try{const hb=JSON.parse(localStorage.getItem(CR.k)||'null');if(hb){hb.closed=true;localStorage.setItem(CR.k,JSON.stringify(hb));}}catch(e){}});
addEventListener('error',e=>{crErr((e.message||'error')+(e.filename?' @'+String(e.filename).split('/').pop()+':'+e.lineno+':'+e.colno:'')+(e.error&&e.error.stack?' | '+e.error.stack:''));});
addEventListener('unhandledrejection',e=>{crErr('promise: '+(e.reason&&(e.reason.stack||e.reason.message)||e.reason));});
function bootErr(msg){try{const b=JSON.parse(localStorage.getItem(BOOTK)||'null');if(!b||b.err)return;b.err=String(msg).slice(0,600);localStorage.setItem(BOOTK,JSON.stringify(b));}catch(e){}}
addEventListener('error',e=>bootErr((e.message||'error')+(e.error&&e.error.stack?' | '+e.error.stack.split('\n').slice(0,3).join(' | '):'')));
// (v25.94) MULTIPLAYER DIAGNOSTICS. During a multiplayer battle this browser keeps a rolling log: when the battle was built and every
// player connected, frame hitches (with what took the time: the simulation, the drawing, the rest), long browser tasks, the lockstep
// (whose orders it's waiting for, and how long), drops and rejoins, every error with its stack, frame rate and memory every 10 s.
// A REPORT is made when something goes wrong (an error, a hitch over 1.5 s, a wait over 10 s, a rejoin that stalls; at most one
// every 2 minutes), when the battle ends after trouble, or by hand (pause menu: Send crash report). It is kept in this browser
// (last four) and stored with the game (the artifact's file store): a player who can't store files hands it to one who can over
// the battle room, in small pieces. Each report is JSON so it can be read back when diagnosing (kind 'dawgs-mp-report')
const MPD={on:false,ev:[],t0:0,info:null,lastAuto:-1e9,issues:0,fr:{n:0,sum:0,max:0,t:0},rx:{},done:{},sending:false};
function mpLog(k,d){if(!MPD.on)return;MPD.ev.push([Math.round(performance.now()-MPD.t0),k,d==null?null:d]);if(MPD.ev.length>600)MPD.ev.splice(0,120);}
function mpIssue(k,d,auto){if(!MPD.on)return;mpLog(k,d);MPD.issues++;if(auto&&performance.now()-MPD.lastAuto>120000){MPD.lastAuto=performance.now();setTimeout(()=>mpReport('auto: '+k),2000);}}
function mpDiagStart(info){MPD.on=true;MPD.t0=performance.now();MPD.ev=[];MPD.issues=0;MPD.info=info;MPD.fr={n:0,sum:0,max:0,t:0};MPD.lastAuto=-1e9;mpLog('start',info);
  try{if(!MPD.lt&&window.PerformanceObserver&&PerformanceObserver.supportedEntryTypes&&PerformanceObserver.supportedEntryTypes.includes('longtask')){
    MPD.lt=new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.duration>=250)mpLog('longtask',Math.round(e.duration));});MPD.lt.observe({entryTypes:['longtask']});}}catch(e){}}
// called every frame by the battle: frame time and where it went
function mpFrame(ms,parts,net){if(!MPD.on)return;const F=MPD.fr;F.n++;F.sum+=ms;F.max=Math.max(F.max,ms);
  if(ms>=300){const d={ms:Math.round(ms)};for(const k in parts)d[k]=Math.round(parts[k]);if(net&&net.diag)try{const q=net.diag();d.turn=q.turn;d.wait=q.wait;}catch(e){}mpLog('hitch',d);if(ms>=1500)mpIssue('freeze',d,true);}
  const now=performance.now();if(now-F.t>10000){F.t=now;const m=performance.memory;mpLog('fps',{avg:F.n?Math.round(1000*F.n/Math.max(1,F.sum)):0,worst:Math.round(F.max),mb:m?Math.round(m.usedJSHeapSize/1048576):null});F.n=0;F.sum=0;F.max=0;
    const n=cfg&&cfg.net;if(n&&n.diag)try{const D=n.diag();mpLog('net',D);if(D.waitMs>10000)mpIssue('stall',{wait:D.wait,ms:D.waitMs},true);}catch(e){}}}
function mpGpu(){try{const c=document.createElement('canvas'),gl=c.getContext('webgl');const x=gl&&gl.getExtension('WEBGL_debug_renderer_info'),r=x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):'?';const l=gl&&gl.getExtension('WEBGL_lose_context');if(l)l.loseContext();return r;}catch(e){return '?';}}
function mpBuild(reason){const n=cfg&&cfg.net;let D=null;try{D=n&&n.diag?n.diag():null;}catch(e){}const m=performance.memory;
  return {kind:'dawgs-mp-report',v:GAME_VERSION.number,reason,at:new Date().toISOString(),by:MP.myBy||null,info:MPD.info,issues:MPD.issues,ua:navigator.userAgent,gpu:mpGpu(),
    screen:[innerWidth,innerHeight,devicePixelRatio],cores:navigator.hardwareConcurrency||null,mem:m?{used:Math.round(m.usedJSHeapSize/1048576),limit:Math.round(m.jsHeapSizeLimit/1048576)}:null,
    perf:!!(window.UI_PREFS&&UI_PREFS.perf),hidden:document.hidden,net:D,ev:MPD.ev.slice(-450)};}
async function mpReport(reason){if(!MPD.ev.length)return false;const r=mpBuild(reason),txt=JSON.stringify(r);mpLog('report',reason);
  try{const L=JSON.parse(localStorage.getItem('dawgs.mpreports')||'[]');L.push(txt.length<160000?r:Object.assign({},r,{ev:r.ev.slice(-150)}));while(L.length>4)L.shift();localStorage.setItem('dawgs.mpreports',JSON.stringify(L));}catch(e){}
  if(await mpUpload(txt))return true;mpRelay(txt);return false;}
async function mpUpload(txt){try{if(!window.claude||!claude.use)return false;const a=await claude.use('assets');if(!a)return false;await a.upload(new Blob([txt],{type:'application/json'}),{type:'application/json'});return true;}catch(e){return false;}}
// a player who can't store files: hand the report to the others in pieces over the battle room
async function mpRelay(txt){const g=MP.g;if(!g||MPD.sending)return;MPD.sending=true;
  try{const z=await packStr(txt,canZip),id=Math.random().toString(36).slice(2,9),N=Math.ceil(z.s.length/1800);
    for(let rep=0;rep<2;rep++)for(let i=0;i<N;i++){await g.presence({crep:{id,i,n:N,c:z.c,d:splitStr(z.s.slice(i*1800,(i+1)*1800),900)}}).catch(()=>{});await new Promise(r=>setTimeout(r,700));}
    g.presence({crep:null}).catch(()=>{});}catch(e){}MPD.sending=false;}
// collect the pieces others hand over, and store a whole report (only a player who can store files does)
function mpRx(peers){for(const p of peers){const c=p.presence&&p.presence.crep;if(p.sameTab||!c||typeof c!=='object'||typeof c.id!=='string'||!Number.isInteger(c.i)||!Number.isInteger(c.n)||c.n>400||!Array.isArray(c.d))continue;
    if(MPD.done[c.id])continue;const b=MPD.rx[c.id]=MPD.rx[c.id]||{n:c.n,c:c.c,p:[]};b.p[c.i]=c.d.join('');
    if(b.p.filter(x=>x!=null).length===b.n){MPD.done[c.id]=true;delete MPD.rx[c.id];unpackStr(b.c,b.p.join('')).then(t=>{JSON.parse(t);return mpUpload(t);}).catch(()=>{});}}}
Object.assign(window,{mpLog,mpIssue,mpFrame,mpReport,mpDiagStart});   // (the battle's code reaches them from its own scope)

addEventListener('unhandledrejection',e=>bootErr('promise: '+(e.reason&&(e.reason.stack||e.reason.message)||e.reason)));
addEventListener('error',e=>{if(window.mpIssue)mpIssue('error',String((e.message||'error')+(e.error&&e.error.stack?' | '+e.error.stack:'')).slice(0,1200),true);});
addEventListener('unhandledrejection',e=>{if(window.mpIssue)mpIssue('promise',String(e.reason&&(e.reason.stack||e.reason.message)||e.reason).slice(0,1200),false);});
function crashNote(){let b=null;try{b=JSON.parse(localStorage.getItem(BOOTK)||'null');localStorage.removeItem(BOOTK);}catch(e){}
  if(!b||Date.now()-b.t>20*60000)return;const M=MAPS[b.map],box=$('#crashBox');if(!box)return;
  const det=`Dawgs Uprising v${b.v} · ${M?M.name:b.map}${b.mp?' · multiplayer':''} · ${new Date(b.t).toLocaleString()}${b.err?' · '+b.err:' · no error was caught (the page itself closed)'} · ${navigator.userAgent}`;
  $('#crashInfo').textContent=b.err?'It hit an error while loading. Copy the details for whoever is fixing the game.':'The page closed or reloaded while the battle was loading: usually the computer ran out of memory or graphics memory, or a new version went live. Performance mode in Settings and closing other tabs help on slower computers.';
  box.hidden=false;$('#crashCopy').onclick=()=>{try{navigator.clipboard.writeText(det);$('#crashCopy').textContent='Copied';}catch(e){}};$('#crashDrop').onclick=()=>{box.hidden=true;};}
function loadingNow(){return !$('#loadScreen').hidden;}
function trackLoading(){clearInterval(ldTimer);
  ldTimer=setInterval(()=>{if(!game&&window.DAWGS_LOAD&&!DAWGS_LOAD.ready&&!DAWGS_LOAD.err)return;   // (v26.39) still downloading the unit models
    const n=cfg&&cfg.net;if(!game||!n||!n.loadState){hideLoading();return;}
    const st=n.loadState(),k=st.total?st.seen/st.total:1,wait=performance.now()-ldT0;
    $('#ldFill').style.width=Math.round(40+55*k)+'%';
    $('#ldStep').textContent=!st.connected?'Connecting to the game room…':`Connecting to players · ${st.seen} of ${st.total} ready`;
    if(window.mpLog&&MPD.on){const sg=st.seen+'/'+st.total+(st.connected?'':' offline');if(sg!==MPD.ldSig){MPD.ldSig=sg;mpLog('ld',{seen:st.seen,total:st.total,conn:st.connected,ms:Math.round(wait)});}}
    if(wait>45000&&window.mpIssue)mpIssue('ldTimeout',{seen:st.seen,total:st.total,conn:st.connected},true);
    if(st.connected&&st.seen>=st.total){$('#ldFill').style.width='100%';$('#ldStep').textContent='All players connected';clearInterval(ldTimer);ldTimer=null;setTimeout(hideLoading,450);}
    else if(wait>45000){hideLoading();}   // never strand anyone: after 45 s the battle shows its own "waiting for…" status
  },200);}
// boot the battle screen for seat `me` (opt.rejoin: catching up on a battle already under way)
function bootMP(L,me,opt){
  const pal=c=>paletteFor(c)||null;
  const humans=L.humans.map((h,i)=>({name:nameOf(h.by,'Player '+(i+1)),color:pal(h.color),team:h.team}));
  const labs=aiLabels(L.ai,L.humans[me]?L.humans[me].team:1,L.mode==='teams');
  const ai=L.ai.map((a,i)=>Object.assign({p:a.p,team:L.mode==='teams'?a.team:0,color:pal(a.color||POOL[a.p].css),diff:a.diff||'normal'},labs[i]));
  const gid=MP.gid;
  opt.myPeer=MP.me;
  opt.onDropped=()=>{   // this screen was cut off long enough that the others carried on: catch up and take the army back
    const n=cfg&&cfg.net;endGame();cfg=null;if(n)n.leave();show('mpScreen');mpRejoin(gid,[me],true);};
  const net=makeNet(MP.g,L,me,humans.map(h=>h.name),opt);
  const CVB=!!MAPS[L.map].carrier,myTod=window.ENV_TOD;
  mpDiagStart({map:L.map,mode:L.mode,seat:me,humans:L.humans.length,ai:L.ai.length,rejoin:!!opt.rejoin,gid:L.id,v:L.humans.map(h=>h.v||null)});
  if(MPD.offRx)MPD.offRx();MPD.offRx=MP.g.onPeers(ch=>{try{mpRx(ch.peers);}catch(e){}});$('#mpRepRow').hidden=false;$('#mpRepMsg').textContent='';
  bootNote({map:L.map,mp:1});window.ENV_TOD=L.tod||'auto';   // the lobby's sky for everyone; this browser's own choice comes back after the build
  const bt0=performance.now();
  try{bootWith({map:CVB?carrierSea(L):L.map,mode:L.mode,fog:CVB?false:L.fog,locals:!CVB&&L.locals!==false,rngSeed:L.seed,humans,ai,me,net,multiplayer:true,rejoin:!!opt.rejoin,carrierBattle:CVB?L.humans.length+L.ai.length:undefined});}
  catch(e){mpIssue('buildErr',String(e&&(e.stack||e.message)||e).slice(0,900),true);throw e;}
  finally{window.ENV_TOD=myTod;}
  mpLog('built',Math.round(performance.now()-bt0));
  // remember the battle (this browser) and list it in the main room (everyone), so a dropped player can find it again
  try{localStorage.setItem(RKEY,JSON.stringify({gid:L.id,s:me,t:Date.now()}));}catch(e){}
  if(MP.room)MP.room.presence({battle:{id:L.id,map:L.map,mode:L.mode,by:L.humans.map(h=>h.by)}}).catch(()=>{});
}
// the battle is over for good: stop listing it
$('#mpRepBtn')&&($('#mpRepBtn').onclick=async()=>{const b=$('#mpRepBtn');b.disabled=true;$('#mpRepMsg').textContent='Sending…';
  const ok=await mpReport('by hand');$('#mpRepMsg').textContent=ok?'Sent. Thanks.':'Saved here and handed to the other player to store.';setTimeout(()=>{b.disabled=false;},4000);});
function mpBattleOver(){if(MPD.on&&MPD.issues)mpReport('battle over after '+MPD.issues+' issue(s)');MPD.on=false;
  try{localStorage.removeItem(RKEY);}catch(e){}
  if(MP.room)MP.room.presence({battle:null}).catch(()=>{});
}
// rejoin a battle in progress. seats: the armies that may be yours (the others check it's really you).
// again: this screen is still in the battle's room (it was cut off, not reloaded)
async function mpRejoin(gid,seats,again){
  if(!MP.room)return;
  let g=again?MP.g:null;
  MP.busyMsg=again?'Your connection dropped. Rejoining the battle…':'Rejoining your battle…';renderMP();
  const fail=t=>{MP.busyMsg=null;MP.rjErr=t;renderMP();$('#mpStatus').textContent=t;if(!MPD.on)mpDiagStart({rejoinFail:true,gid});mpIssue('rejoinFail',t,true);};MP.rjErr=null;
  if(!g){
    await mpLeaveRoom();
    for(let k=0;k<3&&!g;k++){try{const r=await MP.room.join('dawgs-'+gid);await r.presence({rj:null});g=r;}catch(e){await new Promise(z=>setTimeout(z,900));}}   // (v25.89) a stale room object (just left) rejects: join again
    if(!g){fail('Could not reach that battle. Try again.');return;}
    MP.g=g;MP.gid=gid;MP.host=false;MP.L=null;
    MP.me=await waitMe(g);if(!MP.me){mpLeaveRoom();fail('Could not reach that battle. Try again.');return;}
  }
  // ask: the player in charge of the battle sends the battle's settings and every order so far, in chunks
  g.presence({g:null,drop:null,hx:null,join:null,lobby:null,rj:{s:seats.slice(0,8),n:0,r:-1,z:canZip?1:0}}).catch(()=>{});
  const t0=Date.now();let busy=false,over=false;
  const finish=msg=>{over=true;if(MP.offRejoin){MP.offRejoin();MP.offRejoin=null;}clearInterval(timer);MP.busyMsg=null;
    if(msg){g.presence({rj:null}).catch(()=>{});mpLeaveRoom();show('mpScreen');fail(msg);}};
  const timer=setInterval(()=>{if(over)return;if(!busy)look(g.peers());const w=Math.round((Date.now()-t0)/1000);
      if(!busy&&Date.now()-t0>REJOIN.waitMs)finish("Couldn't rejoin: the battle didn't answer. The other player's game has to be open (a game tab left in the background can't answer), or your army is still being played in another tab of yours.");
      else if(!busy&&w>=6){MP.busyMsg=`Rejoining your battle… waiting for the other player's game to answer (${w} s)`;renderMP();}},1000);   // (v25.89) look on a heartbeat too, and show the wait
  const look=async peers=>{
    if(over||busy)return;
    for(const p of peers){const hx=p.presence&&p.presence.hx;
      if(p.sameTab||!hx||hx.p!==MP.me||hx.f!==0||!Number.isInteger(hx.t)||!Array.isArray(hx.z))continue;
      busy=true;
      try{
        const body=JSON.parse(await unpackStr(hx.c,hx.z.join('')));
        const L=cleanLobby(body.L),seat=body.S;
        if(over)return;
        if(!L||!L.started||!Number.isInteger(seat)||seat<0||seat>=L.humans.length||!Array.isArray(body.e))throw new Error('bad history');
        const hist=[];
        for(const x of body.e)if(Array.isArray(x)&&Number.isInteger(x[0])&&x[0]>=0&&x[0]<hx.t&&Number.isInteger(x[1])&&x[1]>=0&&x[1]<L.humans.length)(hist[x[0]]=hist[x[0]]||[]).push([x[1],x[2]]);
        const P=Array.isArray(body.P)?body.P:[],X=Array.isArray(body.X)?body.X:[];
        finish(null);
        MP.L=L;wantNames(L.humans.map(h=>h.by));
        bootMP(L,seat,{rejoin:{hist,histEnd:hx.t,peerOf:P,drop:X}});
      }catch(e){busy=false;}
      return;
    }
  };
  MP.offRejoin=g.onPeers(ch=>look(ch.peers));look(g.peers());
}
// (v25.95) watch a battle in progress: join its room holding no seat and ask, as a rejoining player does, for the battle's
// settings and every order so far. The player in charge sends them in chunks (and keeps sending the new ones as they're played).
async function mpSpectate(gid){
  if(!MP.room)return;
  MP.watchId=gid;MP.spErr=null;MP.rjErr=null;MP.busyMsg='Joining the battle…';renderMP();
  const fail=t=>{MP.busyMsg=null;MP.watchId=null;MP.spErr={id:gid,t};renderMP();$('#mpStatus').textContent=t;};
  await mpLeaveRoom();let g=null;
  for(let k=0;k<3&&!g;k++){try{const r=await MP.room.join('dawgs-'+gid);await r.presence({sp:null});g=r;}catch(e){await new Promise(z=>setTimeout(z,900));}}
  if(!g){fail('Could not reach that battle. Try again.');return;}
  MP.g=g;MP.gid=gid;MP.host=false;MP.L=null;
  MP.me=await waitMe(g);if(!MP.me){mpLeaveRoom();fail('Could not reach that battle. Try again.');return;}
  g.presence({g:null,drop:null,hx:null,join:null,lobby:null,rj:null,sp:{n:0,z:canZip?1:0}}).catch(()=>{});
  const t0=Date.now();let busy=false,over=false;
  const finish=msg=>{over=true;if(MP.offRejoin){MP.offRejoin();MP.offRejoin=null;}clearInterval(timer);MP.busyMsg=null;MP.watchId=null;
    if(msg){g.presence({sp:null}).catch(()=>{});mpLeaveRoom();show('mpScreen');fail(msg);}};
  const look=async peers=>{
    if(over||busy)return;
    for(const p of peers){const hx=p.presence&&p.presence.hx;
      if(p.sameTab||!hx||hx.p!==MP.me||hx.f!==0||!Number.isInteger(hx.t)||!Array.isArray(hx.z))continue;
      busy=true;
      try{
        const body=JSON.parse(await unpackStr(hx.c,hx.z.join(''))),L=cleanLobby(body.L);
        if(over)return;
        if(!L||!L.started||!Array.isArray(body.e))throw new Error('bad history');
        const hist=[];
        for(const x of body.e)if(Array.isArray(x)&&Number.isInteger(x[0])&&x[0]>=0&&x[0]<hx.t&&Number.isInteger(x[1])&&x[1]>=0&&x[1]<L.humans.length)(hist[x[0]]=hist[x[0]]||[]).push([x[1],x[2]]);
        finish(null);
        MP.L=L;wantNames(L.humans.map(h=>h.by));
        bootSpec(L,{hist,histEnd:hx.t,peerOf:Array.isArray(body.P)?body.P:[]});
      }catch(e){busy=false;}
      return;
    }
  };
  const timer=setInterval(()=>{if(over)return;if(!busy)look(g.peers());const w=Math.round((Date.now()-t0)/1000);
      if(!busy&&Date.now()-t0>REJOIN.waitMs)finish("Couldn't start watching: the battle didn't answer. A player's game has to be open and in front (a game tab left in the background can't answer).");
      else if(!busy&&w>=6){MP.busyMsg=`Joining the battle… waiting for a player's game to answer (${w} s)`;renderMP();}},1000);
  MP.offRejoin=g.onPeers(ch=>look(ch.peers));look(g.peers());
}
// boot the battle screen to watch: seen from the first player's side, with the whole map in view and orders off
function bootSpec(L,sp){
  const pal=c=>paletteFor(c)||null;
  const humans=L.humans.map((h,i)=>({name:nameOf(h.by,'Player '+(i+1)),color:pal(h.color),team:h.team}));
  const labs=aiLabels(L.ai,L.humans[0]?L.humans[0].team:1,L.mode==='teams');
  const ai=L.ai.map((a,i)=>Object.assign({p:a.p,team:L.mode==='teams'?a.team:0,color:pal(a.color||POOL[a.p].css),diff:a.diff||'normal'},labs[i]));
  const net=makeSpecNet(MP.g,L,humans.map(h=>h.name),{hist:sp.hist,histEnd:sp.histEnd,peerOf:sp.peerOf,myPeer:MP.me});
  const CVB=!!MAPS[L.map].carrier,myTod=window.ENV_TOD;
  bootNote({map:L.map,mp:1});window.ENV_TOD=L.tod||'auto';
  try{bootWith({map:CVB?carrierSea(L):L.map,mode:L.mode,fog:CVB?false:L.fog,locals:!CVB&&L.locals!==false,rngSeed:L.seed,humans,ai,me:0,net,multiplayer:true,spectate:true,carrierBattle:CVB?L.humans.length+L.ai.length:undefined});}
  finally{window.ENV_TOD=myTod;}
}
$('#mpWatch').addEventListener('click',e=>{const b=e.target.closest('[data-watch]');if(!b||!MP.room||MP.busyMsg)return;b.disabled=true;mpSpectate(b.dataset.watch);});
// back on the main menu after a reload mid-battle: point the way back in
if(battleRec())$('#mpBtn').textContent='Multiplayer · rejoin your battle';
$('#mpMine').addEventListener('click',e=>{const b=e.target.closest('[data-rejoin]');if(!b||!MP.room)return;
  const seats=String(b.dataset.seats||'').split(',').map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<8);
  b.disabled=true;mpRejoin(b.dataset.rejoin,seats,false);});
// ---- the lockstep link ----
// Every screen runs the same simulation. Orders are grouped into turns of TURN ticks and applied D turns after they're given.
// Each player keeps their recent turns in presence until everyone has them. The lowest-numbered player still here is in
// charge: they drop a player missing for REJOIN.dropAfter ms (the battle carries on, that army just gets no orders), and
// they let a dropped player back in: the rejoining screen is sent every order so far (hist), replays the battle from the
// start at top speed, and once it's nearly caught up gets its army back from an agreed turn (back).
// drop[s] = {e: how many times seat s has dropped, at: first turn with no orders, back: turn they return (or null), peer}
function makeNet(g,L,me,names,opt){
  opt=opt||{};
  const TURN=6,D=2,H=L.humans.length,peerOf=L.humans.map(h=>h.peer);
  const seen=peerOf.map((p,i)=>i===me),recv=peerOf.map(()=>({})),done=peerOf.map(()=>-1),drop=peerOf.map(()=>null),lostAt=peerOf.map(()=>0),hashOf=peerOf.map(()=>null);
  const RJ=opt.rejoin||null,myPeer=opt.myPeer||peerOf[me];
  const hist=RJ?RJ.hist:[];            // hist[T]: [[seat,order],...] applied at the start of turn T, kept for players who rejoin
  let histEnd=RJ?RJ.histEnd:0;         // turns whose orders are known
  let myBack=RJ?null:0,myEpoch=0;      // the turn from which this screen's own orders count (rejoining: unknown until let back in)
  const mine={};if(!RJ)for(let t=0;t<D;t++)mine[t]=[];
  const myHash={};
  let turn=0,tick=0,acc=0,pending=[],waitSince=0,desync=false,peers=[],left=false,lastPub='';
  let serving=null,building=false,chunkCap=REJOIN.chunkRaw,taking=false,lastReport=0,lastRj='',reportedN=-1;
  // shared pause: the newest pause/unpause anyone gave wins (n counts them; a tie goes to the lower seat). Everyone re-posts it, so
  // it survives the player who gave it leaving. Paused screens simply stop playing turns; the lockstep holds the rest.
  let pz={n:0,on:false,by:-1};
  function takePause(p){if(!p||typeof p!=='object'||!Number.isInteger(p.n)||!Number.isInteger(p.by)||p.by<0||p.by>=H)return;
    if(p.n>pz.n||(p.n===pz.n&&p.by<pz.by)){pz={n:p.n,on:!!p.on,by:p.by};g.presence({pz}).catch(()=>{});}}
  const live=()=>myBack!=null&&turn>=myBack;
  const isOut=s=>!!drop[s]&&drop[s].back==null;
  function outAt(s,T){const d=drop[s];return !!d&&T>=d.at&&(d.back==null||T<d.back);}
  peerOf[me]=myPeer;
  if(RJ){RJ.peerOf.forEach((p,s)=>{if(s!==me&&s<H&&typeof p==='string')peerOf[s]=p;});RJ.drop.forEach((e,s)=>mergeDrop(s,e));}
  const off0=g.onPeers(ch=>{peers=ch.peers;absorb();});
  const hb=setInterval(()=>{if(left)return;try{peers=g.peers();absorb();}catch(e){}},1000);   // (v25.89) also when this tab is in the background
  const off=()=>{off0();clearInterval(hb);};
  peers=g.peers();
  // what someone's presence says about who dropped and who came back: newer drops win, a return is added to its drop
  function mergeDrop(s,e){
    if(!(s>=0&&s<H)||!e||typeof e!=='object'||!Number.isInteger(e.at)||e.at<0)return;
    const ep=Number.isInteger(e.e)&&e.e>0?e.e:1;
    if(!drop[s]||ep>drop[s].e)drop[s]={e:ep,at:e.at,back:null,peer:null};
    const d=drop[s];if(d.e!==ep)return;
    if(d.back==null&&e.q&&typeof e.q==='object'&&s!==me)for(const t in e.q){const T=+t;if(Number.isInteger(T)&&recv[s][T]===undefined&&Array.isArray(e.q[t]))recv[s][T]=e.q[t];}
    if(d.back==null&&Number.isInteger(e.back)&&e.back>d.at&&typeof e.peer==='string')setBack(s,e.back,e.peer);
  }
  function setBack(s,back,peer){
    const d=drop[s];d.back=back;d.peer=peer;
    if(s===me){
      if(peer===myPeer&&myBack==null){myBack=back;myEpoch=d.e;for(let t=back;t<back+D;t++)if(!mine[t])mine[t]=[];publish(true);}
      return;}
    peerOf[s]=peer;recv[s]={};done[s]=Math.max(done[s],back-1);lostAt[s]=0;hashOf[s]=null;
  }
  function absorb(){
    if(left)return;
    for(const p of peers)if(p.presence&&p.presence.pz)takePause(p.presence.pz);
    for(const p of peers){const dr=p.presence&&p.presence.drop;if(dr&&typeof dr==='object')for(const k in dr)mergeDrop(+k,dr[k]);}
    // cut off here while the others carried on: replay and take the army back
    const dm=drop[me];
    if(myBack!=null&&dm&&dm.e>myEpoch&&!(dm.back!=null&&dm.peer===myPeer)){left=true;off();setTimeout(()=>opt.onDropped&&opt.onDropped(),0);return;}
    const here=new Set(peers.map(p=>p.peer));
    for(let s=0;s<H;s++){if(s===me)continue;if(here.has(peerOf[s]))lostAt[s]=0;else if(!lostAt[s])lostAt[s]=Date.now();}
    for(const p of peers){const s=peerOf.indexOf(p.peer);if(s<0||s===me||!p.presence)continue;
      const gp=p.presence.g;
      if(gp&&gp.s===s){seen[s]=true;if(Number.isInteger(gp.d))done[s]=Math.max(done[s],gp.d);
        if(gp.q&&typeof gp.q==='object')for(const k in gp.q){const T=+k;if(Number.isInteger(T)&&recv[s][T]===undefined&&Array.isArray(gp.q[k]))recv[s][T]=gp.q[k];}
        if(Array.isArray(gp.h))hashOf[s]=gp.h;}
    }
    if(RJ&&myBack==null||RJ&&histEnd<myBack)takeHistory();
    if(inCharge()){
      for(let s=0;s<H;s++){if(s===me||isOut(s)||!lostAt[s]||Date.now()-lostAt[s]<(askedBack(s)?REJOIN.askedMs:seen[s]?REJOIN.dropAfter:REJOIN.loadGrace))continue;
        const keys=Object.keys(recv[s]).map(Number),prev=drop[s];
        if(prev&&prev.back!=null&&turn<prev.back+D)continue;   // someone just let back in: wait until everyone is past their return
        drop[s]={e:(prev?prev.e:0)+1,at:Math.max(D,prev&&prev.back!=null?prev.back:0,keys.length?Math.max(...keys)+1:0),back:null,peer:null};publish(true);}
      serve();
    }else if(serving){serving=null;g.presence({hx:null}).catch(()=>{});}
    for(let s=0;s<H;s++){const h=hashOf[s];if(h&&myHash[h[0]]!=null&&myHash[h[0]]!==h[1])desync=true;}
  }
  // the lowest-numbered player still here (and caught up) is in charge of drops and rejoins.
  // A player let back in counts once we're past their return (they must be playing by then: we've had orders from them for it)
  function inCharge(){if(!live())return false;
    for(let s=0;s<me;s++){const d=drop[s];if(!lostAt[s]&&!isOut(s)&&!(d&&d.back!=null&&turn<=d.back+D))return false;}return true;}
  // (v25.94) the player in charge holds the battle (everyone else waits on its turns) while a dropped player's replay is within
  // holdWithin turns, so the rejoin can't chase a moving finish line forever (it sat at 98%); at most holdMs per rejoin
  const holdT={};let holdName=null;
  function holding(){const now=performance.now();holdName=null;
    for(const p of peers){const r=p.presence&&p.presence.rj;if(p.sameTab||!r||typeof r!=='object')continue;const s=seatFor(p,r);if(s<0||!isOut(s))continue;
      const at=Math.floor(Number(r.r));if(!Number.isInteger(at)||at<turn-REJOIN.holdWithin)continue;
      if(!holdT[p.peer]){holdT[p.peer]=now;if(window.mpLog)mpLog('hold',{s,at,turn});}if(now-holdT[p.peer]<REJOIN.holdMs){holdName=names[s]||('Player '+(s+1));return true;}}
    return false;}
  function have(s,T){if(s===me)return mine[T]!==undefined;if(outAt(s,T))return true;return T<D||recv[s][T]!==undefined;}
  function cmdsOf(s,T){if(s===me)return mine[T]||[];if(outAt(s,T))return [];return T<D?[]:(recv[s][T]||[]);}
  function minOthersDone(){let m=Infinity;for(let s=0;s<H;s++)if(s!==me&&!isOut(s))m=Math.min(m,done[s]);return m===Infinity?turn:m;}
  function takePending(){const out=[];let size=2;while(pending.length){const n=JSON.stringify(pending[0]).length+1;if(out.length&&size+n>1100)break;out.push(pending.shift());size+=n;}return out;}
  function publish(force){
    if(left)return;const lo=minOthersDone(),q={};
    for(const k in mine){const T=+k;if(T>lo)q[k]=mine[k];else if(T<Math.min(lo,turn)-2)delete mine[k];}   // never drop turns not yet played here
    const gp={s:me,d:done[me],q};const last=Object.keys(myHash).map(Number).sort((a,b)=>b-a)[0];if(last!=null)gp.h=[last,myHash[last]];
    const patch={g:gp};
    // pass on what we know about drops and returns, with the last orders of anyone dropped (so stragglers still get them)
    const dr={};for(let s=0;s<H;s++){const d=drop[s];if(!d)continue;const e={e:d.e,at:d.at};
      if(d.back!=null){e.back=d.back;e.peer=d.peer;}else if(s!==me){e.q={};for(const k in recv[s])if(+k>lo)e.q[k]=recv[s][k];}dr[s]=e;}
    patch.drop=Object.keys(dr).length?dr:null;
    const txt=JSON.stringify(patch);if(!force&&txt===lastPub)return;lastPub=txt;
    g.presence(patch).catch(()=>{});
  }
  // ---- in charge: send a rejoining player the battle so far, then let them back in ----
  // (v27.10, Andrew: "I cannot join this multiplayer game that I hosted") the army's own player asks for it back from a new screen
  // while its old screen is gone: drop it now instead of waiting out dropAfter, or loadGrace for a screen never heard from (a host
  // who left while the others were still building the map waited 150 s, and the rejoin gave up after 45)
  function askedBack(s){const owner=L.humans[s]&&L.humans[s].by;if(!owner)return false;
    for(const p of peers){const r=p.presence&&p.presence.rj;if(p.sameTab||!r||typeof r!=='object'||p.by!==owner||p.peer===peerOf[s])continue;
      if((Array.isArray(r.s)?r.s:[r.s]).map(Number).includes(s))return true;}
    return false;}
  function seatFor(p,r){
    const want=(Array.isArray(r.s)?r.s:[r.s]).map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<H&&n!==me);
    for(const s of want){const d=drop[s];if(!d)continue;
      if(d.back!=null&&d.peer!==p.peer)continue;                       // already back (as someone else)
      if(d.back==null&&peerOf.some((x,i)=>x===p.peer&&i!==s&&!isOut(i)))continue;   // they're playing another army
      const owner=L.humans[s].by;if(owner&&p.by!==owner)continue;     // only the army's own player may take it back
      return s;}
    return -1;
  }
  function serve(){
    let req=null;
    for(const p of peers){const r=p.presence&&p.presence.rj;if(p.sameTab||!r||typeof r!=='object')continue;const s=seatFor(p,r);if(s>=0){req={p,r,s};break;}}
    if(!req){   // (v25.95) people watching (no seat): the one furthest behind that isn't still taking its last chunk gets the next
      const now=performance.now(),sp=[];
      for(const p of peers){const r=p.presence&&p.presence.sp;if(p.sameTab||!r||typeof r!=='object'||peerOf.includes(p.peer))continue;
        const n=Math.max(0,Math.floor(Number(r.n))||0);if(n<histEnd)sp.push({p,r,n});}
      sp.sort((a,b)=>a.n-b.n);
      const w=sp.find(q=>!(serving&&serving.peer===q.p.peer&&serving.f===q.n&&now-serving.at<REJOIN.resendMs));
      if(sp.length&&!w)return;
      if(w)req={p:w.p,r:w.r,s:-1};}
    if(!req){if(serving){serving=null;g.presence({hx:null}).catch(()=>{});}return;}
    const {p,r,s}=req,n=Math.max(0,Math.floor(Number(r.n))||0),at=Math.floor(Number(r.r));
    if(s>=0&&isOut(s)&&(n>0||at>=0)&&Number.isInteger(at)&&at>=turn-REJOIN.acceptWithin){setBack(s,turn+D+REJOIN.backMargin,p.peer);publish(true);}   // (v27.10) at >= 0: their screen is built (no history to take when no turn has been played)
    if(n>=histEnd&&!(s>=0&&n===0&&!(at>=0)))return;   // they have everything played so far; more goes out as it's played (v27.10: none played yet, still send the battle's settings)
    if(serving&&serving.peer===p.peer&&serving.f===n&&performance.now()-serving.at<REJOIN.resendMs)return;
    if(building)return;building=true;
    buildChunk(n,s,p.peer,r.z===1).then(hx=>{building=false;if(left||!hx)return;serving={peer:p.peer,f:n,at:performance.now()};
      g.presence({hx}).catch(()=>{chunkCap=Math.max(1000,chunkCap>>1);serving=null;g.presence({hx:null}).catch(()=>{});});},()=>{building=false;});
  }
  async function buildChunk(from,seat,peer,zip){
    const mx=seat<0?1300:REJOIN.chunkMax;   // (v25.95) someone watching: smaller pieces, so the player's presence stays well inside its 4 KiB
    for(let cap=seat<0?Math.min(chunkCap,12000):chunkCap;;cap=Math.max(500,cap>>1)){
      const e=[];let size=0,T=from;
      while(T<histEnd&&(size<cap||T===from)){for(const [s,c] of (hist[T]||[])){const x=[T,s,c];e.push(x);size+=JSON.stringify(x).length+1;}T++;}
      const body={e};if(from===0)Object.assign(body,{L,S:seat,P:peerOf.slice(),X:drop.map(d=>d&&{...d})});
      const z=await packStr(JSON.stringify(body),zip);
      if(z.s.length<=mx||T-from<=1)return {p:peer,f:from,t:T,c:z.c,z:splitStr(z.s,REJOIN.strMax)};
    }
  }
  // ---- rejoining: take history chunks addressed to this screen, and report progress ----
  function takeHistory(){
    if(taking)return;
    for(const p of peers){const hx=p.presence&&p.presence.hx;
      if(p.sameTab||!hx||hx.p!==myPeer||hx.f!==histEnd||!Number.isInteger(hx.t)||hx.t<=histEnd||!Array.isArray(hx.z))continue;
      taking=true;
      unpackStr(hx.c,hx.z.join('')).then(txt=>{taking=false;if(left||hx.f!==histEnd)return;const body=JSON.parse(txt);if(!Array.isArray(body.e))return;
        for(const x of body.e)if(Array.isArray(x)&&Number.isInteger(x[0])&&x[0]>=hx.f&&x[0]<hx.t&&Number.isInteger(x[1])&&x[1]>=0&&x[1]<H)(hist[x[0]]=hist[x[0]]||[]).push([x[1],x[2]]);
        histEnd=hx.t;report(true);},()=>{taking=false;});
      return;}
  }
  function report(force){
    if(!RJ||left)return;const now=performance.now();if(!force&&now-lastReport<REJOIN.reportMs)return;lastReport=now;
    const v=myBack!=null&&histEnd>=myBack?null:{s:[me],n:histEnd,r:turn,z:canZip?1:0};
    const t=JSON.stringify(v);if(t===lastRj)return;lastRj=t;g.presence({rj:v}).catch(()=>{});
  }
  // ---- one tick of the battle; false when this turn's orders aren't all here yet ----
  function stepOne(G){
    if(tick===0){
      if(!live()){   // replaying the battle so far
        if(turn>=histEnd)return false;
        for(const [s,c] of (hist[turn]||[])){try{G.applyCmd(s,c);}catch(e){}}
      }else{
        for(let s=0;s<H;s++)if(!have(s,turn))return false;
        const applied=[];
        for(let s=0;s<H;s++)for(const c of cmdsOf(s,turn)){applied.push([s,c]);try{G.applyCmd(s,c);}catch(e){}}
        if(applied.length)hist[turn]=applied;histEnd=turn+1;
        mine[turn+D]=takePending();publish();
      }
    }
    G.stepTicks(1);tick++;
    if(tick===TURN){tick=0;done[me]=turn;if(turn%25===0){myHash[turn]=G.stateHash();for(const k in myHash)if(+k<turn-200)delete myHash[k];}turn++;
      if(live()){publish();absorb();}}
    return true;
  }
  return {
    queue(c){if(!left&&live())pending.push(c);},   // orders given while catching up are dropped
    catching(){return !!RJ&&!left&&!live();},
    // (v25.94) for the crash reports: where the lockstep stands
    diag(){const w=[];for(let s=0;s<H;s++)if(!have(s,turn))w.push(s);
      return {turn,tick,histEnd,live:live(),myBack,inCharge:live()&&inCharge(),wait:w,waitMs:waitSince?Math.round(performance.now()-waitSince):0,done:done.slice(),seen:seen.slice(),
        lost:lostAt.map(t=>t?Math.round(Date.now()-t):0),drop:drop.map(d=>d&&{e:d.e,at:d.at,back:d.back}),desync,paused:pz.on,peers:peers.length,connected:g.connected(),hold:holdName};},
    // loading screen: how many of the players this screen has heard from (players who dropped count as heard)
    loadState(){let n=0;for(let s=0;s<H;s++)if(seen[s]||isOut(s))n++;return {seen:n,total:H,connected:g.connected()};},
    pump(G,dt){
      if(left||G.over)return;
      if(!live()){   // catching up: as many turns as fit in this frame
        const t0=performance.now();acc=0;
        while(!G.over&&performance.now()-t0<REJOIN.catchMs&&!live())if(!stepOne(G))break;
        absorb();publish();report(false);return;}
      if(pz.on){acc=0;waitSince=0;return;}   // paused for everyone
      if(inCharge()&&holding()){acc=0;return;}   // (v25.94) a rejoining player is nearly caught up: hold the battle for them
      acc+=Math.min(dt,.25);
      let ahead=-1;for(let s=0;s<H;s++)if(s!==me&&!isOut(s))ahead=Math.max(ahead,done[s]);
      if(ahead-(turn-1)>1)acc+=Math.min(dt,.25);   // behind the others: catch up
      let guard=0;
      while(acc>=G.STEP&&guard++<60&&!G.over){
        if(!stepOne(G)){if(!waitSince)waitSince=performance.now();acc=Math.min(acc,G.STEP);
          if(performance.now()-(this._chk||0)>500){this._chk=performance.now();absorb();}   // stalled: keep checking for players who left
          break;}
        waitSince=0;acc-=G.STEP;
      }
      if(RJ)report(false);
    },
    status(){
      if(left)return '';
      if(!g.connected())return 'Connection lost · reconnecting…';
      if(!live()){let top=histEnd;for(let s=0;s<H;s++)if(s!==me)top=Math.max(top,done[s]+1);
        return myBack==null&&turn>=histEnd-1&&turn>=top-REJOIN.acceptWithin?'Rejoining the battle · waiting to take command…':`Rejoining the battle · catching up ${Math.min(99,Math.floor(100*turn/Math.max(1,top)))}%`;}
      if(holdName&&inCharge())return `Holding the battle while ${holdName} catches up…`;
      if(pz.on)return `Game paused by ${pz.by===me?'you':(names[pz.by]||'a player')} · press P or Esc → Unpause to carry on`;
      if(desync)return 'Out of sync with the other players. Results may differ between screens.';
      if(waitSince&&performance.now()-waitSince>800){const w=[];for(let s=0;s<H;s++)if(!have(s,turn))w.push(names[s]||('Player '+(s+1)));
        return w.length?`Waiting for ${w.join(', ')}…`:'';}
      return '';
    },
    pause(on){if(left)return;pz={n:pz.n+1,on:!!on,by:me};g.presence({pz}).catch(()=>{});},
    paused(){return {on:pz.on,n:pz.n,by:pz.by,name:pz.by<0?'':(names[pz.by]||'Player '+(pz.by+1))};},
    // a player's link: down (gone, or dropped), lag (their turns arrive late), good
    conn(s){if(!(s>=0&&s<H))return null;
      if(s===me)return g.connected()?{k:'good',t:'You · connected'}:{k:'down',t:'You · connection lost, reconnecting'};
      if(isOut(s))return {k:'down',t:'Disconnected · dropped from the battle (can rejoin)'};
      if(lostAt[s])return {k:'down',t:`Disconnected · ${Math.round((Date.now()-lostAt[s])/1000)} s`};
      const behind=turn-1-done[s],late=waitSince&&!have(s,turn)&&performance.now()-waitSince>400;
      if(late||behind>=5)return {k:'lag',t:`Lagging · ${(Math.max(behind,2)*TURN/30).toFixed(1)} s behind`};
      return {k:'good',t:'Good connection'};},
    debug(){return {mine:Object.keys(mine).join(','),turn,tick,histEnd,myBack,myEpoch,peerOf:[...peerOf],drop:drop.map(d=>d&&{...d}),done:[...done],lostAt:[...lostAt],recv:recv.map(r=>Object.keys(r).length),waitSince,desync};},
    leave(){if(left)return;left=true;off();g.presence({g:null,drop:null,hx:null,rj:null}).catch(()=>{});},
  };
}
// (v25.95) WATCHING a battle: this screen plays the battle from the orders its players give (sent to it in chunks by the player
// in charge, as for a rejoin: hist), sends none, and stays a moment behind them. Far behind (just joined, or the tab slept) it
// fast-forwards; close behind it plays at the battle's pace, a touch faster when it lags. It holds no seat, so it never holds
// the battle up: when it leaves, nobody waits for it.
function makeSpecNet(g,L,names,opt){
  const TURN=6,H=L.humans.length,peerOf=L.humans.map(h=>h.peer),myPeer=opt.myPeer;
  (opt.peerOf||[]).forEach((p,s)=>{if(s<H&&typeof p==='string')peerOf[s]=p;});
  const hist=opt.hist||[];let histEnd=opt.histEnd||0;
  let turn=0,tick=0,acc=0,peers=g.peers(),left=false,taking=false,lastRep=0,lastSp='',top=histEnd,pz={n:0,on:false,by:-1},starve=0,ff=true;
  const myHash={},theirH={};let desync=false,hashOk=0;   // the players' state checks (every 25 turns), to tell if this screen went out of step
  const cmpH=T=>{if(myHash[T]==null||theirH[T]==null)return;if(myHash[T]!==theirH[T])desync=true;else hashOk++;delete theirH[T];};
  function absorb(){
    if(left)return;
    for(const p of peers){const pr=p.presence;if(p.sameTab||!pr)continue;
      const z=pr.pz;if(z&&Number.isInteger(z.n)&&Number.isInteger(z.by)&&z.by>=0&&z.by<H&&(z.n>pz.n||(z.n===pz.n&&z.by<pz.by)))pz={n:z.n,on:!!z.on,by:z.by};
      const gp=pr.g;if(gp&&Number.isInteger(gp.s)&&gp.s>=0&&gp.s<H&&Number.isInteger(gp.d)){top=Math.max(top,gp.d+1);   // how far the players are
        if(Array.isArray(gp.h)&&Number.isInteger(gp.h[0])&&gp.h[0]>=turn-1&&theirH[gp.h[0]]===undefined){theirH[gp.h[0]]=gp.h[1];cmpH(gp.h[0]);}}}
    if(taking)return;
    for(const p of peers){const hx=p.presence&&p.presence.hx;
      if(p.sameTab||!hx||hx.p!==myPeer||hx.f!==histEnd||!Number.isInteger(hx.t)||hx.t<=histEnd||!Array.isArray(hx.z))continue;
      taking=true;const f0=histEnd;
      unpackStr(hx.c,hx.z.join('')).then(txt=>{taking=false;if(left||histEnd!==f0)return;const body=JSON.parse(txt);if(!Array.isArray(body.e))return;
        for(const x of body.e)if(Array.isArray(x)&&Number.isInteger(x[0])&&x[0]>=f0&&x[0]<hx.t&&Number.isInteger(x[1])&&x[1]>=0&&x[1]<H)(hist[x[0]]=hist[x[0]]||[]).push([x[1],x[2]]);
        histEnd=hx.t;report(true);},()=>{taking=false;});
      return;}
  }
  function report(force){
    if(left)return;const now=performance.now();if(!force&&now-lastRep<REJOIN.reportMs)return;lastRep=now;
    const v={n:histEnd,z:canZip?1:0},t=JSON.stringify(v);if(t===lastSp)return;lastSp=t;g.presence({sp:v}).catch(()=>{});
  }
  const off0=g.onPeers(ch=>{peers=ch.peers;absorb();});
  const hb=setInterval(()=>{if(left)return;try{peers=g.peers();absorb();report(false);}catch(e){}},1000);
  // one tick; false when the orders for this turn haven't arrived yet (exactly as the players apply them: at a turn's first tick)
  function stepOne(G){
    if(tick===0){if(turn>=histEnd)return false;const cs=hist[turn];if(cs)for(const [s,c] of cs){try{G.applyCmd(s,c);}catch(e){}}hist[turn]=undefined;}
    G.stepTicks(1);tick++;
    if(tick===TURN){tick=0;if(turn%25===0){myHash[turn]=G.stateHash();cmpH(turn);for(const k in myHash)if(+k<turn-400)delete myHash[k];for(const k in theirH)if(+k<turn-400)delete theirH[k];}turn++;}
    return true;
  }
  report(true);
  return {
    queue(){},   // watching: no orders
    catching(){return !left&&ff;},
    loadState(){return {seen:H,total:H,connected:g.connected()};},
    pump(G,dt){
      if(left||G.over)return;
      const lag=Math.max(histEnd,top)-turn;
      if(ff&&lag<=8)ff=false;else if(!ff&&lag>60)ff=true;
      if(ff){const t0=performance.now();acc=0;while(!G.over&&performance.now()-t0<REJOIN.frameMs)if(!stepOne(G))break;absorb();report(false);return;}
      acc+=Math.min(dt,.25)*(lag>25?3:lag>10?1.6:1);   // behind the players: play faster until it's close
      let guard=0;
      while(acc>=G.STEP&&guard++<60&&!G.over){if(!stepOne(G)){acc=Math.min(acc,G.STEP);if(!starve)starve=performance.now();break;}starve=0;acc-=G.STEP;}
      report(false);
    },
    status(){
      if(left)return '';
      if(!g.connected())return 'Connection lost · reconnecting…';
      if(ff)return `Watching · catching up ${Math.min(99,Math.floor(100*turn/Math.max(1,histEnd,top)))}%`;
      if(pz.on)return `Watching · game paused by ${names[pz.by]||'a player'}`;
      if(desync)return 'Watching · out of step with the battle: what you see may differ from what the players see';
      if(!peers.some(p=>!p.sameTab&&p.presence&&p.presence.g))return 'Watching · every player has left the battle';
      if(starve&&performance.now()-starve>3000)return 'Watching · waiting for the battle…';
      return 'Watching · orders are off';
    },
    pause(){},
    paused(){return {on:pz.on,n:pz.n,by:pz.by,name:pz.by<0?'':(names[pz.by]||'Player '+(pz.by+1))};},
    conn(s){if(!(s>=0&&s<H))return null;return peers.some(p=>p.peer===peerOf[s])?{k:'good',t:'In the battle'}:{k:'down',t:'Not connected'};},
    debug(){return {spectate:true,turn,tick,histEnd,top,ff,pz:{...pz},desync,hashOk};},
    leave(){if(left)return;left=true;off0();clearInterval(hb);g.presence({sp:null}).catch(()=>{});},
  };
}
// ---- conquest campaign ----
let camp=null,campBattle=null,campSel=null,campQueue=[],campInfo=null;   // campInfo: planet shown in the side panel
const CKEY='ventora.campaign';
function saveCamp(){try{if(camp&&!camp.over)localStorage.setItem(CKEY,JSON.stringify(camp));else localStorage.removeItem(CKEY);}catch(e){}}
function loadCamp(){try{const v=JSON.parse(localStorage.getItem(CKEY)||'null');return v&&v.v===1?v:null;}catch(e){return null;}}
const sideCss=s=>s===0?SIM.PLAYER_FACTION.css:POOL[camp.enemyP].css;
const sideFlag=s=>s===0?SIM.PLAYER_FACTION:POOL[camp.enemyP];
const sideName=s=>s===0?'Free Militia':POOL[camp.enemyP].name;
const nodeName=i=>MAPS[CAMPAIGN_NODES[i].map].name;
function clog(t){camp.log.unshift(`T${camp.turn} · ${t}`);camp.log.length=Math.min(camp.log.length,40);}

// campaign start screen
function openCampStart(){
  const sv=loadCamp();
  $('#campContinue').hidden=!sv;
  if(sv)$('#campContinueInfo').textContent=`Turn ${sv.turn} · you hold ${sv.owner.filter(o=>o===0).length} of ${sv.owner.length} continents against ${POOL[sv.enemyP].name}`;
  const sel=$('#campEnemy'),blurb=$('#campEnemyBlurb');
  sel.innerHTML=POOL.slice(0,SIM.AI_BASE.length).map((f,k)=>`<option value="${k}">${f.name}</option>`).join('');
  const syncBlurb=()=>{const f=POOL[+sel.value];if(blurb)blurb.textContent=f?f.blurb:'';};
  sel.onchange=syncBlurb;syncBlurb();
  show('campStart');
}
$('#campBtn').onclick=openCampStart;
$('#campStartBack').onclick=()=>show('mainMenu');
$('#campContinueBtn').onclick=()=>{camp=loadCamp();if(camp)openChart();};
$('#campNewBtn').onclick=()=>{camp=newCampaign(+$('#campEnemy').value);saveCamp();openChart();};

// the star chart
const chart=$('#chart'),cctx=chart.getContext('2d');let chartPts=[],fleetPts=[],chartAnim=0,chartR=[];
const PLANET_LOOK={ // ocean, land, atmosphere glow
  dawgs:['#2c6f8f','#6f9a3c','#8fd0ff'],coral:['#1d9aa4','#e2cf95','#9ff3ff'],fang:['#8a5a34','#d6b07a','#ffd59a'],delta:['#265a72','#5c9a62','#a6e0c0'],
  brine:['#1f4a86','#c9dde8','#cfe6ff'],thorn:['#5c2a26','#a8644a','#ffb08a'],ember:['#3a120a','#f0662a','#ff8a3a'],twinreach:['#33266a','#a487dc','#d2b8ff']};
const STARS=(()=>{const r=mulberry(9),a=[];for(let i=0;i<420;i++)a.push({x:r(),y:r(),s:r()<.08?1.6:r()<.3?1.1:.7,p:r()*6.28,c:r()<.15?'#ffd9b0':r()<.3?'#b9d4ff':'#ffffff'});return a;})();
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const shipAnim=new Map(); // fleet id -> {from,to,t0} while jumping along a hyperlane
let shipLast=new Map();
function openChart(){campSel=null;camp.wings=camp.wings||[];camp.bombed=camp.bombed||{};camp.nextWing=camp.nextWing||1;show('campScreen');sizeChart();renderCampSide();loopChart();}
function sizeChart(){const b=chart.parentElement.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);
  chart.width=Math.max(300,b.width)*d;chart.height=Math.max(260,b.height)*d;chart.style.width=b.width+'px';chart.style.height=b.height+'px';cctx.setTransform(d,0,0,d,0,0);}
addEventListener('resize',()=>{if(!$('#campScreen').hidden){sizeChart();drawChart();}});
function loopChart(){cancelAnimationFrame(chartAnim);const f=()=>{if($('#campScreen').hidden)return;drawChart();chartAnim=requestAnimationFrame(f);};f();}
// continents taken from the battle map, drawn on the planet's face
function continents(ctx,mp,cx,cy,w){
  const k=w/mp.W;ctx.save();ctx.translate(cx,cy);
  ctx.beginPath();for(const b of mp.blobs){ctx.moveTo(b.x*k+b.rx*k*.9,b.z*k);ctx.ellipse(b.x*k,b.z*k,b.rx*k*.9,b.rz*k*.9,0,0,6.3);}ctx.fill();
  ctx.lineCap='round';ctx.lineWidth=Math.max(1.2,9*k);ctx.beginPath();for(const n of mp.necks){ctx.moveTo(n.a[0]*k,n.a[1]*k);ctx.lineTo(n.b[0]*k,n.b[1]*k);}ctx.stroke();
  ctx.restore();
}
// a continent seen from above: shallows, then the land and its inlets, with the coast picked out
function drawContinent(ctx,mp,id,x,y,r,t){
  const [,land]=PLANET_LOOK[id]||PLANET_LOOK.dawgs,w=r*2.5;
  ctx.save();ctx.fillStyle='rgba(120,210,220,.22)';ctx.strokeStyle='rgba(120,210,220,.22)';
  ctx.translate(x,y);ctx.scale(1.08,1.08);ctx.translate(-x,-y);continents(ctx,mp,x,y,w);ctx.restore();   // shallow water
  ctx.save();ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=10;ctx.fillStyle=land;ctx.strokeStyle=land;continents(ctx,mp,x,y,w);ctx.restore();
  if(mp.carves.length){ctx.fillStyle='#14506e';ctx.beginPath();const k=w/mp.W;for(const c of mp.carves){ctx.moveTo(x+c.x*k+c.r*k*.8,y+c.z*k);ctx.arc(x+c.x*k,y+c.z*k,c.r*k*.8,0,6.3);}ctx.fill();}
}
function drawPlanet(ctx,mp,id,x,y,r,t){
  const [ocean,land,glow]=PLANET_LOOK[id]||PLANET_LOOK.dawgs;
  const g0=ctx.createRadialGradient(x,y,r*.9,x,y,r*1.5);g0.addColorStop(0,glow+'55');g0.addColorStop(1,glow+'00');ctx.fillStyle=g0;ctx.beginPath();ctx.arc(x,y,r*1.5,0,6.3);ctx.fill();
  ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,6.3);ctx.clip();
  ctx.fillStyle=ocean;ctx.fillRect(x-r,y-r,r*2,r*2);
  ctx.fillStyle=land;ctx.strokeStyle=land;continents(ctx,mp,x+Math.sin(t*.05+r)*r*.08,y,r*2.15);
  if(mp.carves.length){ctx.fillStyle=ocean;ctx.beginPath();const k=r*2.15/mp.W;for(const c of mp.carves){ctx.moveTo(x+c.x*k+c.r*k*.8,y+c.z*k);ctx.arc(x+c.x*k,y+c.z*k,c.r*k*.8,0,6.3);}ctx.fill();}
  // cloud bands
  ctx.globalAlpha=.16;ctx.fillStyle='#ffffff';for(let i=0;i<3;i++){const yy=y-r*.6+i*r*.55+Math.sin(t*.3+i+r)*2;ctx.beginPath();ctx.ellipse(x+Math.sin(t*.08+i)*r*.3,yy,r*.9,r*.07,0,0,6.3);ctx.fill();}
  ctx.globalAlpha=1;
  // day/night shading
  const sh=ctx.createRadialGradient(x-r*.45,y-r*.45,r*.1,x,y,r*1.05);sh.addColorStop(0,'rgba(255,255,255,.22)');sh.addColorStop(.5,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(0,0,8,.72)');
  ctx.fillStyle=sh;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();
  ctx.strokeStyle=glow+'99';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(x,y,r,0,6.3);ctx.stroke();
}
// an aircraft carrier from above, with its wake: a long grey-in-army-colour deck, the angled landing strip and the island
function carrierShape(ctx,x,y,ang,col,dim,t){
  ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.scale(1.4,1.4);ctx.globalAlpha=dim?.5:1;
  ctx.strokeStyle='rgba(235,248,255,.55)';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(-12,-3);ctx.lineTo(-26,-8-Math.sin(t*3)*1);ctx.moveTo(-12,3);ctx.lineTo(-26,8+Math.sin(t*3)*1);ctx.stroke();   // wake
  ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(14,0);ctx.lineTo(9,-4);ctx.lineTo(-12,-4);ctx.lineTo(-12,4);ctx.lineTo(9,4);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(30,34,38,.85)';ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(8,-3);ctx.lineTo(-11,-3);ctx.lineTo(-11,3);ctx.lineTo(8,3);ctx.closePath();ctx.fill();
  ctx.save();ctx.rotate(-.16);ctx.fillRect(-12,-5.4,11,3.2);ctx.restore();   // angled deck
  ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=.8;ctx.setLineDash([2,2]);ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(10,0);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle=col;ctx.fillRect(-3,2.4,4,2.4);   // island
  ctx.strokeStyle='rgba(0,0,0,.6)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(14,0);ctx.lineTo(9,-4);ctx.lineTo(-12,-4);ctx.lineTo(-12,4);ctx.lineTo(9,4);ctx.closePath();ctx.stroke();
  ctx.restore();
}
function shipShape(ctx,x,y,ang,col,dim){
  ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.globalAlpha=dim?.5:1;
  const fl=ctx.createRadialGradient(-9,0,0,-9,0,7);fl.addColorStop(0,'rgba(255,220,150,.95)');fl.addColorStop(1,'rgba(255,120,40,0)');ctx.fillStyle=fl;ctx.beginPath();ctx.arc(-10,0,7,0,6.3);ctx.fill();
  ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(-7,-6.5);ctx.lineTo(-4,0);ctx.lineTo(-7,6.5);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(0,-1.8);ctx.lineTo(0,1.8);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(-7,-6.5);ctx.lineTo(-4,0);ctx.lineTo(-7,6.5);ctx.closePath();ctx.stroke();
  ctx.restore();
}
function drawChart(){
  const W=chart.clientWidth,H=chart.clientHeight,t=performance.now()/1000,S=Math.min(W,H)/820;
  // the open ocean: deep water, lighter shoals, and glints of light on the swell
  const g=cctx.createRadialGradient(W*.5,H*.45,40,W*.5,H*.5,Math.max(W,H)*.8);g.addColorStop(0,'#1a5a7c');g.addColorStop(1,'#071c2c');cctx.fillStyle=g;cctx.fillRect(0,0,W,H);
  for(const [nx,ny,nr] of [[.3,.3,.3],[.75,.7,.28],[.55,.15,.2]]){const n=cctx.createRadialGradient(W*nx,H*ny,0,W*nx,H*ny,Math.max(W,H)*nr);n.addColorStop(0,'rgba(80,170,190,.12)');n.addColorStop(1,'rgba(80,170,190,0)');cctx.fillStyle=n;cctx.fillRect(0,0,W,H);}
  cctx.strokeStyle='#cfefff';cctx.lineWidth=1;
  for(const s of STARS){const a=Math.sin(t*.9+s.p);if(a<.2)continue;cctx.globalAlpha=(a-.2)*.35;const x=((s.x*W+t*6)%W),y=s.y*H;cctx.beginPath();cctx.moveTo(x-s.s*3,y);cctx.quadraticCurveTo(x,y-1.5,x+s.s*3,y);cctx.stroke();}
  cctx.globalAlpha=1;
  const pad=80;
  chartPts=CAMPAIGN_NODES.map(n=>({x:pad+n.x*(W-pad*2),y:pad*.8+n.y*(H-pad*1.8)}));
  chartR=CAMPAIGN_NODES.map(n=>(26+MAPS[n.map].zones.length*1.15)*Math.max(.7,S));
  // hyperlanes
  const fl=typeof campSel==='number'?camp.fleets.find(f=>f.id===campSel):null,reach=fl&&!fl.moved?adjacent(fl.node):[];
  for(const [a,b] of LANES){const A=chartPts[a],Bp=chartPts[b],hot=fl&&((a===fl.node&&reach.includes(b))||(b===fl.node&&reach.includes(a)));
    cctx.strokeStyle=hot?'rgba(246,249,200,.85)':'rgba(220,240,255,.28)';cctx.lineWidth=hot?2.2:1.2;cctx.setLineDash(hot?[10,8]:[2,7]);cctx.lineDashOffset=-t*(hot?30:8);
    cctx.beginPath();cctx.moveTo(A.x,A.y);cctx.lineTo(Bp.x,Bp.y);cctx.stroke();}
  cctx.setLineDash([]);
  // planets, moons, labels
  CAMPAIGN_NODES.forEach((n,i)=>{
    const p=chartPts[i],mp=MAPS[n.map],own=camp.owner[i],col=sideCss(own),r=chartR[i];
    drawContinent(cctx,mp,n.map,p.x,p.y,r,t);
    // territorial waters in the owner's colour
    cctx.strokeStyle=col;cctx.lineWidth=2.5;cctx.setLineDash([7,5]);cctx.beginPath();cctx.arc(p.x,p.y,r+8,0,6.3);cctx.stroke();cctx.setLineDash([]);
    if(reach.includes(i)){cctx.strokeStyle=own===0?'rgba(246,249,200,.85)':'#ff5a40';cctx.lineWidth=2;cctx.beginPath();cctx.arc(p.x,p.y,r+12+Math.sin(t*4)*3,0,6.3);cctx.stroke();}
    cctx.textAlign='center';cctx.font='700 13px "Chakra Petch", sans-serif';cctx.fillStyle=col;
    cctx.fillText((n.capital!=null?'★ ':'')+mp.name.toUpperCase(),p.x,p.y+r+24);
    cctx.font='500 10px "JetBrains Mono", monospace';cctx.fillStyle='rgba(225,230,245,.7)';
    const ps=planetStats(i);
    cctx.fillText(`+${ps.income} cr · F${ps.mix.fortress} T${ps.mix.town} A${ps.mix.airbase}${ps.mix.port?' ⚓'+ps.mix.port:''}`,p.x,p.y+r+38);
    if(own!=null){const F0=sideFlag(own),fw=30,fh=20,fx=p.x-fw/2,fy=p.y-r-34+Math.sin(t*1.5+i)*1.5;cctx.fillStyle='rgba(20,20,20,.8)';cctx.fillRect(fx-2,fy,2,fh+16);FLAGS.draw(cctx,F0.flag,fx,fy,fw,fh,F0.div);}
  });
  // bomber wings: targeting rings, raid lines and bombed planets
  const wsel=typeof campSel==='string'?camp.wings.find(w=>'w'+w.id===campSel):null;
  if(wsel)for(const i of raidTargets(camp,0)){const p=chartPts[i];cctx.strokeStyle='#ff9a40';cctx.lineWidth=2;cctx.setLineDash([5,4]);cctx.beginPath();cctx.arc(p.x,p.y,chartR[i]+14+Math.sin(t*4)*2,0,6.3);cctx.stroke();cctx.setLineDash([]);}
  for(const w of camp.wings){if(w.target==null)continue;
    let src=null,bd=1e9;camp.owner.forEach((o,i)=>{if(o===w.side){const d=Math.hypot(chartPts[i].x-chartPts[w.target].x,chartPts[i].y-chartPts[w.target].y);if(d<bd){bd=d;src=i;}}});if(src==null)continue;
    const A=chartPts[src],B=chartPts[w.target];cctx.strokeStyle=w.side===0?'rgba(255,170,80,.9)':'rgba(255,80,60,.8)';cctx.lineWidth=2;cctx.setLineDash([3,5]);cctx.lineDashOffset=-t*20;
    cctx.beginPath();cctx.moveTo(A.x,A.y);cctx.lineTo(B.x,B.y);cctx.stroke();cctx.setLineDash([]);
    const k=(t*.25+w.id*.3)%1,bx=A.x+(B.x-A.x)*k,by=A.y+(B.y-A.y)*k;cctx.save();cctx.translate(bx,by);cctx.rotate(Math.atan2(B.y-A.y,B.x-A.x));
    cctx.fillStyle=sideCss(w.side);cctx.fillRect(-7,-1.5,14,3);cctx.fillRect(-2,-8,4,16);cctx.fillRect(-7,-4,2,8);cctx.restore();}
  for(const k in camp.bombed){if(!(camp.bombed[k]>=camp.turn))continue;const p=chartPts[k],r=chartR[k];
    const g2=cctx.createRadialGradient(p.x,p.y,r*.3,p.x,p.y,r*1.1);g2.addColorStop(0,'rgba(255,120,40,.0)');g2.addColorStop(1,`rgba(255,110,40,${.25+.1*Math.sin(t*5)})`);
    cctx.fillStyle=g2;cctx.beginPath();cctx.arc(p.x,p.y,r*1.1,0,6.3);cctx.fill();
    cctx.font='700 10px "Chakra Petch", sans-serif';cctx.textAlign='center';cctx.fillStyle='#ffb070';cctx.fillText('BOMBED',p.x,p.y-r-12);}
  // carriers: patrol off their continent's coast, or sail along a sea lane
  fleetPts=[];
  const byNode={};for(const f of camp.fleets)(byNode[f.node]=byNode[f.node]||[]).push(f);
  for(const f of camp.fleets){const last=shipLast.get(f.id);if(last!=null&&last!==f.node&&!shipAnim.has(f.id))shipAnim.set(f.id,{from:last,to:f.node,t0:t});shipLast.set(f.id,f.node);}
  for(const k in byNode)byNode[k].forEach((f,j)=>{
    const p=chartPts[k],r=chartR[k];
    const oa=t*.18+f.id*2.1+j*1.2,ox=p.x+Math.cos(oa)*(r+24),oy=p.y+Math.sin(oa)*(r+24)*.7;   // a slow patrol off the coast
    let x=ox,y=oy,ang=oa+Math.PI/2;
    const an=shipAnim.get(f.id);
    if(an){const A=chartPts[an.from],k2=Math.min(1,(t-an.t0)/2.2),e=k2<.5?2*k2*k2:1-Math.pow(-2*k2+2,2)/2;
      x=A.x+(ox-A.x)*e;y=A.y+(oy-A.y)*e;ang=Math.atan2(oy-A.y,ox-A.x);if(k2>=1)shipAnim.delete(f.id);   // under way along the sea lane
      cctx.strokeStyle=sideCss(f.side)+'88';cctx.lineWidth=2;cctx.beginPath();cctx.moveTo(A.x+(ox-A.x)*Math.max(0,e-.15),A.y+(oy-A.y)*Math.max(0,e-.15));cctx.lineTo(x,y);cctx.stroke();}
    fleetPts.push({f,x,y});
    if(f.id===campSel){cctx.strokeStyle='#f6f9c8';cctx.lineWidth=2;cctx.beginPath();cctx.arc(x,y,15,0,6.3);cctx.stroke();}
    carrierShape(cctx,x,y,ang,sideCss(f.side),f.moved&&f.side===0,t);
    {const F0=sideFlag(f.side);FLAGS.draw(cctx,F0.flag,x+9,y-22,15,10,F0.div);}
  });
}
chart.addEventListener('click',e=>{
  if(camp.over||!$('#battleDlg').hidden)return;
  const r=chart.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  const hitF=fleetPts.find(q=>Math.hypot(q.x-x,q.y-y)<18&&q.f.side===0);
  if(hitF){campSel=hitF.f.id;renderCampSide();return;}
  const i=chartPts.findIndex((p,k)=>Math.hypot(p.x-x,p.y-y)<chartR[k]+10);
  if(i<0){campSel=null;renderCampSide();return;}
  campInfo=i;
  if(typeof campSel==='string'){ // assigning a bomber wing
    const w=camp.wings.find(q=>'w'+q.id===campSel);
    if(w&&raidTargets(camp,0).includes(i)){w.target=i;clog(`Bomber wing ${w.id} will raid ${nodeName(i)} when you end the turn.`);saveCamp();}
    else if(w)clog(`${nodeName(i)} is out of reach. Wings strike enemy continents within ${W_BAL.reach} sea lanes of yours.`);
    campSel=null;renderCampSide();return;}
  const fl=typeof campSel==='number'?camp.fleets.find(f=>f.id===campSel):null;
  if(fl&&!fl.moved&&adjacent(fl.node).includes(i)){
    if(camp.owner[i]===0){fl.node=i;fl.moved=true;clog(`Carrier ${fl.id} sailed to ${nodeName(i)}.`);campSel=null;saveCamp();renderCampSide();}
    else openAttack(fl,i);
    return;
  }
  const here=camp.fleets.find(f=>f.side===0&&f.node===i&&!f.moved);
  campSel=here?here.id:null;renderCampSide();
});

function renderCampSide(){
  const mine=camp.owner.filter(o=>o===0).length;
  $('#cTurn').textContent=camp.turn;
  $('#cCred').textContent=camp.credits[0];
  $('#cInc').textContent=`+${campIncome(camp,0)}/turn`;
  $('#cIsl').textContent=`${mine} / ${camp.owner.length}`;
  $('#cEnemy').innerHTML=`<span style="color:${sideCss(1)}">${sideName(1)}</span>`;
  const fl=typeof campSel==='number'?camp.fleets.find(f=>f.id===campSel):null;
  const myW=camp.wings.filter(w=>w.side===0);
  $('#cWings').innerHTML=myW.map(w=>`<button class="fleet wing${'w'+w.id===campSel?' on':''}" data-wing="${w.id}" ${w.cool>0?'disabled':''}><b>Bomber wing ${w.id}</b>
      <span>${w.cool>0?`Rearming · ready in ${w.cool} turn${w.cool>1?'s':''}`:w.target!=null?`Target: ${nodeName(w.target)}. Click to retarget.`:'Ready. Click, then pick an enemy continent.'}</span><em>${w.cool>0?'rearming':w.target!=null?'assigned':'ready'}</em></button>`).join('')
    +`<button class="fleet buy" id="buyWing" ${camp.credits[0]<W_BAL.cost||myW.length>=W_BAL.max?'disabled':''}><b>+ Bomber wing</b><span>Raids cut a continent's income and weaken its defenders</span><em class="num">${W_BAL.cost} cr</em></button>`;
  $('#cHint').textContent=camp.over?'':typeof campSel==='string'?`Pick an enemy continent within ${W_BAL.reach} sea lanes (orange rings). The raid resolves when you end the turn.`:fl?(fl.moved?'This carrier has already moved this turn.':'Pick a continent along a lit sea lane. Your own continent: sail there. Enemy continent: invade it.')
    :'Click one of your carriers (green) to give it orders, then end the turn. A carrier left off a continent meets invaders at sea, carrier against carrier.';
  $('#cFleets').innerHTML=camp.fleets.filter(f=>f.side===0).map(f=>`<button class="fleet${f.id===campSel?' on':''}" data-fleet="${f.id}"><b>Carrier ${f.id}</b><span>${nodeName(f.node)}</span><em>${f.moved?'moved':'ready'}</em></button>`).join('')
    +`<button class="fleet buy" id="buyFleet" ${camp.credits[0]<FLEET_COST||camp.fleets.filter(f=>f.side===0).length>=MAX_FLEETS?'disabled':''}><b>+ New carrier</b><span>off a continent of yours with no carrier</span><em class="num">${FLEET_COST} cr</em></button>`;
  const inv={};for(const b of camp.bonuses[0])inv[b]=(inv[b]||0)+1;
  $('#cShop').innerHTML=Object.entries(BONUSES).map(([k,b])=>`<button class="bon" data-bonus="${k}" ${camp.credits[0]<b.cost?'disabled':''} title="${b.desc}"><b>${b.name}${inv[k]?` <i>×${inv[k]}</i>`:''}</b><small>${b.desc}</small><em class="num">${b.cost} cr</em></button>`).join('');
  $('#cLog').innerHTML=camp.log.slice(0,6).map(l=>`<div>${l}</div>`).join('');
  {const i=campInfo==null?0:campInfo,ps=planetStats(i),own=camp.owner[i];
    $('#cPlanet').innerHTML=`<span class="lbl">Continent</span><h3 style="color:${sideCss(own)}">${CAMPAIGN_NODES[i].capital!=null?'★ ':''}${nodeName(i)} <small class="dim">${sideName(own)}</small></h3>
      <div class="pm"><div><b>${ps.mix.fortress}</b>Fortress</div><div><b>${ps.mix.town}</b>Town</div><div><b>${ps.mix.airbase}</b>Airbase</div><div><b>${ps.mix.port}</b>Port</div></div>
      <ul><li>Income +${ps.income} cr per turn (Towns and Ports)</li><li>Fortresses: attackers' auto-resolve odds −${Math.round(ps.defence*100)}%</li>
      <li>Airbases: +${Math.round(ps.intercept*100)}% chance to shoot down raiding bombers</li>${ps.mix.port?`<li>${ps.mix.port} Port${ps.mix.port>1?'s':''}: Dockyards and boats in battle</li>`:'<li>No Ports: no boats in battle</li>'}</ul>`;}
  $('#endTurn').disabled=!!camp.over;
}
$('#cFleets').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.id==='buyFleet'){
    const taken=new Set(camp.fleets.filter(f=>f.side===0).map(f=>f.node));
    const spot=camp.owner.map((o,i)=>i).filter(i=>camp.owner[i]===0&&!taken.has(i)).sort((a,b)=>(CAMPAIGN_NODES[b].capital===0)-(CAMPAIGN_NODES[a].capital===0))[0];
    if(spot==null){clog('Every continent of yours already has a carrier.');renderCampSide();return;}
    camp.credits[0]-=FLEET_COST;const f={id:camp.nextFleet++,side:0,node:spot,moved:true};camp.fleets.push(f);
    clog(`Carrier ${f.id} commissioned off ${nodeName(spot)}. It can sail next turn.`);saveCamp();renderCampSide();return;}
  campSel=+b.dataset.fleet;renderCampSide();
});
$('#cWings').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.id==='buyWing'){camp.credits[0]-=W_BAL.cost;const w={id:camp.nextWing++,side:0,cool:0,target:null};camp.wings.push(w);clog(`Bomber wing ${w.id} formed. Assign it a target.`);saveCamp();renderCampSide();return;}
  const key='w'+b.dataset.wing;campSel=campSel===key?null:key;renderCampSide();
});
$('#cShop').addEventListener('click',e=>{const b=e.target.closest('[data-bonus]');if(!b||b.disabled)return;const k=b.dataset.bonus;
  camp.credits[0]-=BONUSES[k].cost;camp.bonuses[0].push(k);clog(`Bought ${BONUSES[k].name}.`);saveCamp();renderCampSide();});
$('#campExit').onclick=()=>{saveCamp();show('mainMenu');};

// battle dialog (attack or defend)
function bonusOptions(){const seen=new Set();return `<option value="">No bonus</option>`+camp.bonuses[0].filter(b=>!seen.has(b)&&seen.add(b)).map(b=>`<option value="${b}">${BONUSES[b].name}: ${BONUSES[b].desc}</option>`).join('');}
function openAttack(fl,node){
  const guard=camp.fleets.find(f=>f.side===1&&f.node===node);
  if(guard){dlg({kind:'attack',fleet:fl.id,from:fl.node,node,naval:true,title:`Naval battle off ${nodeName(node)}`,
    text:`An enemy carrier guards ${nodeName(node)}. Carrier ${fl.id} engages it on the open sea: sink their carrier and the continent is yours, its defenders cut off. Lose your carrier and the attack fails; it limps back to ${nodeName(fl.node)}.`});return;}
  dlg({kind:'attack',fleet:fl.id,from:fl.node,node,
    title:`Attack ${nodeName(node)}`,
    text:`Carrier ${fl.id} lands troops on ${nodeName(node)}, held by ${sideName(1)}. Capture their fortress to take the continent. If you lose, the carrier falls back to ${nodeName(fl.node)}.`+(bombedNow(camp,node)?' The continent was bombed: its defenders start at half funds with no supply depot.':'')});
}
function dlg(b){
  campBattle=b;const mp=MAPS[CAMPAIGN_NODES[b.node].map];
  const box=$('#battleDlg');const battleMap=b.naval?MAPS.seawar:mp;
  box.innerHTML=`<p class="lbl kick">${b.naval?'Naval battle':b.kind==='attack'?'Invasion':'Enemy landing'}</p><h2>${b.title}</h2>
    <div class="dlgGrid"><canvas width="220" height="${Math.round(220*battleMap.H/battleMap.W)}" id="dlgMap"></canvas>
    <div><p>${b.text}</p><p class="dim">${battleMap.desc}</p>
    <div ${b.naval?'hidden':''}><label class="lbl" for="dlgBonus">Bonus for this battle</label><select id="dlgBonus">${bonusOptions()}</select></div>
    <p class="odds" id="dlgOdds"></p></div></div>
    <div class="row"><button class="go" id="dlgFight" data-focus>${b.kind==='attack'?'Fight the battle':'Defend in battle'}</button>
    <button class="go ghost" id="dlgAuto">Auto-resolve</button>${b.kind==='attack'?'<button class="go ghost" id="dlgCancel">Cancel</button>':''}</div>`;
  drawPreview($('#dlgMap'),battleMap);
  const odds=()=>{const bon=$('#dlgBonus').value;const pa=attackOdds(camp,b.kind==='attack'?0:1,b.node,b.kind==='attack'?bon:b.aiBonus);
    const pw=b.kind==='attack'?pa:1-pa+(bon?.12:0);$('#dlgOdds').textContent=`Auto-resolve: about ${Math.round(Math.min(.9,pw)*100)}% chance you win.`;return Math.min(.9,pw);};
  odds();$('#dlgBonus').onchange=odds;
  $('#dlgFight').onclick=()=>{b.bonus=b.naval?null:$('#dlgBonus').value||null;useBonus(b.bonus);box.hidden=true;launchCampBattle(b);};
  $('#dlgAuto').onclick=()=>{const p=odds();b.bonus=$('#dlgBonus').value||null;useBonus(b.bonus);box.hidden=true;finishBattle(b,Math.random()<p,true);};
  if($('#dlgCancel'))$('#dlgCancel').onclick=()=>{box.hidden=true;campBattle=null;};
  box.hidden=false;$('#dlgFight').focus();
}
function useBonus(k){if(!k)return;const i=camp.bonuses[0].indexOf(k);if(i>=0)camp.bonuses[0].splice(i,1);}
function launchCampBattle(b){
  if(b.naval){bootWith({map:'seawar',mode:'teams',fog:false,ai:[{p:camp.enemyP,team:2}],campaign:true});return;}   // carrier against carrier
  bootWith({map:CAMPAIGN_NODES[b.node].map,mode:'teams',ai:[{p:camp.enemyP,team:2}],win:'hq',
    bonus:b.bonus,aiBonus:b.aiBonus||null,defender:b.kind==='attack'?1:0,campaign:true,
    bombed:bombedNow(camp,b.node)?(b.kind==='attack'?1:0):null});
}
// apply a battle result to the campaign
function finishBattle(b,playerWon,auto){
  const fl=camp.fleets.find(f=>f.id===b.fleet);
  const how=auto?' (auto-resolved)':'';
  if(b.kind==='attack'){
    if(playerWon){camp.owner[b.node]=0;camp.fleets=camp.fleets.filter(f=>!(f.side===1&&f.node===b.node));if(fl)fl.node=b.node;clog(`Victory at ${nodeName(b.node)}${how}. ${b.naval?'Their carrier is sunk and the continent':'The continent'} is yours.`);}
    else clog(`Defeat at ${nodeName(b.node)}${how}. Carrier ${b.fleet} fell back.`);
    if(fl)fl.moved=true;
  }else{
    if(playerWon){clog(`${nodeName(b.node)} held${how}. ${b.naval?`The ${sideName(1)} carrier was sunk before it could land troops.`:`The ${sideName(1)} landing was thrown back.`}`);
      if(b.naval)camp.fleets=camp.fleets.filter(f=>f.id!==b.fleet);}
    else{camp.owner[b.node]=1;camp.fleets=camp.fleets.filter(f=>!(f.side===0&&f.node===b.node));if(fl)fl.node=b.node;clog(`${nodeName(b.node)} fell to ${sideName(1)}${how}.`);}
  }
  campBattle=null;checkCampOver();saveCamp();
  if(!$('#campScreen').hidden||true){openChart();}
  if(!camp.over&&b.kind==='defend')setTimeout(nextInvasion,250);
}
function checkCampOver(){
  if(!camp.owner.includes(1))camp.over='win';else if(!camp.owner.includes(0))camp.over='lose';
  if(camp.over){clog(camp.over==='win'?'Every continent of the ocean flies Militia green. The campaign is won.':'Your last continent has fallen. The campaign is lost.');
    $('#campBanner').innerHTML=camp.over==='win'?'<b>Campaign won</b><span>The Dawgs Ocean is yours.</span>':'<b>Campaign lost</b><span>The Militia has no continent left.</span>';
    $('#campBanner').hidden=false;try{localStorage.removeItem(CKEY);}catch(e){}}
}

// end turn: income, then the enemy moves
$('#endTurn').onclick=()=>{
  if(camp.over)return;
  campSel=null;
  // expire old bomb damage, then resolve this turn's raids (both sides), before income is paid
  for(const k in camp.bombed)if(camp.bombed[k]<=camp.turn)delete camp.bombed[k];
  {const ew=camp.wings.filter(w=>w.side===1&&w.cool<=0&&w.target==null);
    for(const w of ew){const ts=raidTargets(camp,1);if(!ts.length||Math.random()<.35)continue;
      ts.sort((a,b)=>(CAMPAIGN_NODES[b].capital===0)-(CAMPAIGN_NODES[a].capital===0)||camp.fleets.filter(f=>f.side===1&&adjacent(f.node).includes(b)).length-camp.fleets.filter(f=>f.side===1&&adjacent(f.node).includes(a)).length);
      w.target=ts[0];}}
  for(const w of camp.wings.slice()){
    if(w.cool>0){w.cool--;continue;}
    if(w.target==null)continue;
    const node=w.target;w.target=null;
    if(camp.owner[node]===w.side)continue;
    const guard=camp.fleets.some(f=>f.side!==w.side&&f.node===node);
    if(Math.random()<(guard?W_BAL.interceptChance:0)+planetStats(node).intercept){   // a fleet in orbit and the planet's Airbases
      camp.wings=camp.wings.filter(q=>q!==w);
      clog(w.side===0?`Bomber wing ${w.id} was shot down over ${nodeName(node)}.`:`Your defences over ${nodeName(node)} shot down a ${sideName(1)} bomber wing.`);continue;}
    camp.bombed[node]=camp.turn+1;w.cool=W_BAL.cooldown;
    clog(w.side===0?`Bomber wing ${w.id} hit ${nodeName(node)}: no income for them this turn, weaker defenders next turn.`:`${sideName(1)} bombers hit ${nodeName(node)}: it pays no income this turn and its defenders are weakened.`);
  }
  camp.credits[0]+=campIncome(camp,0);camp.credits[1]+=campIncome(camp,1);
  const E=1,ef=()=>camp.fleets.filter(f=>f.side===E);
  // enemy purchases
  if(camp.credits[E]>=FLEET_COST+150&&ef().length<MAX_FLEETS){
    const taken=new Set(ef().map(f=>f.node));const spot=camp.owner.map((o,i)=>i).find(i=>camp.owner[i]===E&&!taken.has(i));
    if(spot!=null){camp.credits[E]-=FLEET_COST;camp.fleets.push({id:camp.nextFleet++,side:E,node:spot,moved:false});clog(`${sideName(E)} commissioned a new carrier off ${nodeName(spot)}.`);}}
  if(camp.credits[E]>=W_BAL.cost+300&&camp.wings.filter(w=>w.side===E).length<W_BAL.max&&Math.random()<.4){camp.credits[E]-=W_BAL.cost;camp.wings.push({id:camp.nextWing++,side:E,cool:0,target:null});clog(`${sideName(E)} formed a bomber wing.`);}
  if(camp.credits[E]>=500&&Math.random()<.6){const ks=Object.keys(BONUSES);const k=ks[Math.floor(Math.random()*ks.length)];if(camp.credits[E]>=BONUSES[k].cost){camp.credits[E]-=BONUSES[k].cost;camp.bonuses[E].push(k);}}
  // enemy fleets move or attack
  campQueue=[];
  for(const f of ef()){
    const targets=adjacent(f.node).filter(n=>camp.owner[n]===0&&!campQueue.some(q=>q.node===n));
    if(targets.length&&Math.random()<.85){
      targets.sort((a,b)=>(CAMPAIGN_NODES[a].capital!=null)-(CAMPAIGN_NODES[b].capital!=null)||camp.fleets.filter(q=>q.side===0&&q.node===a).length-camp.fleets.filter(q=>q.side===0&&q.node===b).length);
      campQueue.push({fleet:f.id,from:f.node,node:targets[0]});
    }else{const s=stepToward(f.node,0,camp.owner);if(s>=0&&camp.owner[s]===E)f.node=s;}
  }
  camp.turn++;for(const f of camp.fleets)f.moved=false;
  clog(`Turn ${camp.turn} begins. +${campIncome(camp,0)} credits.`);
  saveCamp();renderCampSide();
  nextInvasion();
};
function nextInvasion(){
  while(campQueue.length){
    const q=campQueue.shift(),fl=camp.fleets.find(f=>f.id===q.fleet);
    if(!fl||camp.owner[q.node]!==0)continue;
    const aiBonus=camp.bonuses[1].length&&Math.random()<.6?camp.bonuses[1].shift():null;
    const guard=camp.fleets.find(f=>f.side===0&&f.node===q.node);
    dlg({kind:'defend',fleet:q.fleet,from:q.from,node:q.node,aiBonus,naval:!!guard,
      title:guard?`Naval battle off ${nodeName(q.node)}`:`${nodeName(q.node)} is under attack`,
      text:guard?`Your carrier ${guard.id} meets the ${sideName(1)} invasion fleet at sea before it can land. Sink their carrier and the invasion is over. Lose yours and they land: ${nodeName(q.node)} falls.`
        :(bombedNow(camp,q.node)?'Enemy bombers hit this continent: you start at half funds with no supply depot. ':'')+`A ${sideName(1)} carrier is landing troops on ${nodeName(q.node)}${aiBonus?` with ${BONUSES[aiBonus].name}`:''}. Your fortress there starts with extra pillboxes. Hold it and the landing fails. Keep a carrier off a continent to meet invaders at sea instead.`});
    return;
  }
  renderCampSide();
}

$('#settingsBtn').onclick=()=>show('settingsScreen');
$('#settingsBack').onclick=()=>show('mainMenu');
$('#setupBack').onclick=()=>show('mainMenu');
$('#startGame').onclick=startGame;
$('#resumeBtn').onclick=()=>{game.setPaused(false);show(null);$('#pauseNote').hidden=true;};
$('#restartBtn').onclick=()=>{if(cfg&&cfg.multiplayer)return;if(cfg&&cfg.tutorial){startTutorial();return;}if(cfg&&cfg.devtest){startDevtest();return;}if(cfg&&cfg.carrierBattle){startCarrierBattle(cfg.carrierBattle);return;}setupFromCfg();startGame();};
$('#quitBtn').onclick=quitToMenu;
// ---- surrender: alone it ends the battle as a defeat (click twice to confirm); in multiplayer it's a vote, and the battle
// ends only when every player still in it has voted yes. Votes travel as orders, so every screen ends at the same moment.
let surrArm=false;
function syncSurr(){const b=$('#surrBtn'),info=$('#surrInfo');if(!game||!game.votes||cfg&&cfg.spectate){b.hidden=true;info.hidden=true;return;}
  const v=game.votes(),mp=!!(cfg&&cfg.multiplayer);b.hidden=v.out||v.over||!!(cfg&&cfg.tutorial);
  if(mp){b.textContent=v.mine?'Withdraw surrender vote':'Vote to surrender';info.hidden=false;
    info.textContent=`Surrender votes: ${v.yes} of ${v.n}. The battle ends in defeat only if every player votes yes.`;}
  else{b.textContent=surrArm?'Click again to surrender':'Surrender';info.hidden=!surrArm;info.textContent='Surrendering ends the battle as a defeat.';}
  b.classList.toggle('armed',surrArm||v.mine);}
$('#surrBtn').onclick=()=>{if(!game)return;const v=game.votes(),mp=!!(cfg&&cfg.multiplayer);
  if(mp){game.surrender(!v.mine);const b=$('#surrBtn');b.textContent='Sending vote…';setTimeout(syncSurr,4000);return;}   // the vote shows once every screen has it
  if(!surrArm){surrArm=true;syncSurr();return;}
  surrArm=false;game.setPaused(false);show(null);game.surrender(true);};
let lastWin=false;
$('#againBtn').onclick=()=>{
  if(cfg&&cfg.horde){if(game&&game.G.over&&game.G.over.win&&game.G.horde&&game.hordeGo()){game.setPaused(false);show(null);return;}startHorde();return;}
  if(cfg&&cfg.multiplayer){if(game){game.setPaused(false);show(null);}return;}   // knocked out: keep watching
  if(cfg&&cfg.campaign){const b=campBattle;endGame();if(b)finishBattle(b,lastWin);else openChart();return;}
  if(cfg&&cfg.editorTest&&edLast){edPlay(edLast);return;}
  if(cfg&&cfg.tutorial){startTutorial();return;}if(cfg&&cfg.devtest){startDevtest();return;}
  if(cfg&&cfg.carrierBattle){if(game&&!game.G.over){game.setPaused(false);show(null);return;}startCarrierBattle(cfg.carrierBattle);return;}
  setupFromCfg();startGame();};
$('#menuBtn').onclick=quitToMenu;
function setupFromCfg(){if(cfg)setup={map:cfg.map,mode:cfg.mode,fog:!!cfg.fog,locals:cfg.locals!==false,playerColor:cfg.playerColor&&cfg.playerColor.css!==SIM.PLAYER_FACTION.css?cfg.playerColor.css:null,
  ai:cfg.ai.map(a=>({p:a.p,team:a.team||2,color:a.color&&a.color.css!==POOL[a.p].css?a.color.css:null}))};}
addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(!pop.hidden){closePop();e.stopImmediatePropagation();return;}
  if(!$('#pauseScreen').hidden){$('#resumeBtn').click();e.stopImmediatePropagation();}
  else if(!$('#mpScreen').hidden)show('mainMenu');
  else if(!$('#settingsScreen').hidden||!$('#setupScreen').hidden||!$('#campStart').hidden)show('mainMenu');
  else if(!$('#battleDlg').hidden&&$('#dlgCancel')){$('#dlgCancel').click();}
},true);
show('mainMenu');
try{crashNote();}catch(e){}try{crCheck();}catch(e){}
})();


