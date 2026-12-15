import type { RawPondering } from './ponderingsPartA';

export const DEEP_DIVE_D_ENTRIES: readonly RawPondering[] = [
  // Curated World Faiths & Healing Heritage
  { text: 'Medieval hospital networks across Cairo, Damascus, and Europe intentionally planted bird-filled courtyard gardens—recognizing centuries ago that sunlit greenery and fountains help patients heal faster.', category: 'world faiths', kind: 'Fact', emoji: '🌿' },

  // Counterintuitive Math, Physics & Everyday Secrets
  { text: 'Zero wasn’t always treated as an actual number you could add or multiply—Indian astronomer Brahmagupta wrote the world’s first surviving math rules for zero in 628 AD.', category: 'science & tech', kind: 'Fact', emoji: '0️⃣' },
  { text: 'Cut a paper Möbius strip lengthwise down its middle and instead of two loops, you unexpectedly unfold a single double-length loop with a full twist.', category: 'science & tech', kind: 'Fact', emoji: '♾️' },
  { text: 'Helium was spotted glowing inside sunlight twenty-seven years before anyone ever discovered a single atom of helium gas anywhere on planet Earth.', category: 'science & tech', kind: 'Fact', emoji: '☀️' },
  { text: 'Commercial jetliners survive routine lightning strikes safely because aluminum-mesh hulls act as flying Faraday cages—guiding huge electrical currents outside while passengers read undisturbed.', category: 'science & tech', kind: 'Fact', emoji: '✈️' },
  { text: 'No two people standing side by side ever see the exact same rainbow—each pair of eyes receives light bent from its own private curtain of falling raindrops.', category: 'science & tech', kind: 'Fact', emoji: '🌈' },

  // Space Oddities
  { text: 'Voyager 1 and Voyager 2 carry golden copper records into deep space etched with Earth greetings in fifty-five languages, whalesong, Bach, Chuck Berry, and gentle rainfall.', category: 'universe', kind: 'Fact', emoji: '📀' },
  { text: 'On the Moon in 1971, Commander David Scott dropped a falcon feather and a heavy hammer side by side—and without air drag, both tapped lunar dust at the exact same instant.', category: 'universe', kind: 'Fact', emoji: '🪶' },
  { text: 'Astronauts orbiting aboard the International Space Station witness sixteen sunrises and sunsets sweep across Earth’s curved horizon every single day.', category: 'universe', kind: 'Fact', emoji: '🛰️' },
  { text: 'Spacewalkers say outer space leaves their suits smelling faintly like seared steak and welding sparks—caused by lone oxygen atoms latching onto fabric and reacting in the airlock.', category: 'universe', kind: 'Fact', emoji: '👨‍🚀' },
  { text: 'Olympus Mons on Mars rises nearly three times taller than Mount Everest—with slopes so wide its base would swallow France whole.', category: 'universe', kind: 'Fact', emoji: '🌋' },
  { text: 'When the Andromeda Galaxy eventually merges with our Milky Way billions of years from now, stars are spaced so vastly apart that almost zero individual suns will ever crash.', category: 'universe', kind: 'Fact', emoji: '🌌' },

  // Animals & Wild Nature
  { text: 'Electric-blue morpho butterfly wings contain zero blue dye—microscopic Christmas-tree ridges bend light waves so only blinding metallic blue bounces back.', category: 'animals', kind: 'Fact', emoji: '🦋' },
  { text: 'Baby elephants frequently curl their tiny trunks straight into their mouths to suck them for comfort just like human toddlers sucking a thumb.', category: 'animals', kind: 'Fact', emoji: '🐘' },
  { text: 'Fireflies flash cold lantern light at nearly one hundred percent energy efficiency—losing virtually zero energy to heat unlike hot incandescent bulbs.', category: 'animals', kind: 'Fact', emoji: '✨' },
  { text: 'Alaskan wood frogs survive frozen winters by packing their cells with natural glucose antifreeze—freezing solid with zero heartbeat until warm April sunshine melts them awake.', category: 'animals', kind: 'Fact', emoji: '🐸' },
  { text: 'Tiny drifting ocean phytoplankton—invisible without a microscope—produce roughly every second breath of oxygen humans inhale.', category: 'nature', kind: 'Fact', emoji: '🌊' },

  // Unforgettable Places
  { text: 'Ecuador’s Galápagos Islands sit right along the hot equator yet receive icy deep-sea currents—letting tropical wild penguins dive alongside sunbaking marine iguanas.', category: 'places', kind: 'Fact', emoji: '🐧' },
  { text: 'Vietnam’s Hang Sơn Đoòng cavern is so colossal it holds a thriving underground rainforest, mist clouds, and flowing river illuminated by giant collapsed ceiling skylights.', category: 'places', kind: 'Fact', emoji: '🌿' },
  { text: 'In central Greece, Meteora’s cliffside monasteries sit balanced atop sheer thousand-foot sandstone pillars reached historically only by climbing swaying rope ladders and cargo nets.', category: 'places', kind: 'Fact', emoji: '⛰️' },

  // People, Art, Food & Clean Fun
  { text: 'Pianist Clara Schumann shocked 1830s European audiences by walking onstage without sheet music—sparking the modern tradition of performing full solo concerts from memory.', category: 'famous people', kind: 'Fact', emoji: '🎹' },
  { text: 'While flying solo across continents, Amelia Earhart jotted down wind shifts in a tiny yellow pocket notebook right beside reminders of what sandwiches she packed.', category: 'famous people', kind: 'Fact', emoji: '✈️' },
  { text: 'Hokusai carved his iconic Great Wave off Kanagawa around age seventy—using brand-new vivid Prussian blue pigment shipped partway across the globe.', category: 'art & music', kind: 'Fact', emoji: '🌊' },
  { text: 'Cellos sound hauntingly human largely because their rich wooden resonance sits right inside the natural octave span of expressive human voices.', category: 'art & music', kind: 'Fact', emoji: '🎻' },
  { text: 'Dark chocolate above seventy percent cacao gently lifts alertness through smooth natural theobromine without coffee’s jumpy caffeine spike.', category: 'food', kind: 'Fact', emoji: '🍫' },
  { text: 'The best kind of peace isn’t having zero noise outside—it is knowing your own mind has a calm corner waiting whenever you step inside.', category: 'mind', kind: 'Thought', emoji: '🕯️' },

  // Clean Jokes & Quotes
  { text: 'What did the zero tell the eight on a chilly afternoon? “Nice belt!”', category: 'joke', kind: 'Joke', emoji: '8️⃣' },
  { text: 'What do you call a polite sheep wearing a tailored tuxedo? A very wool-mannered gentleman.', category: 'joke', kind: 'Joke', emoji: '🐑' },
  { text: 'Why did the sun skip college altogether? Because it already had millions of degrees.', category: 'joke', kind: 'Joke', emoji: '☀️' },
  { text: 'What kind of tree fits snugly inside your warm hand? A palm tree.', category: 'joke', kind: 'Joke', emoji: '🌴' },
  { text: 'Why are frogs consistently happy campers? Because they happily eat whatever bugs them.', category: 'joke', kind: 'Joke', emoji: '🐸' },
  { text: 'What did one pencil whisper gently to the pencil next to it? “Looking sharp today!”', category: 'joke', kind: 'Joke', emoji: '✏️' },
  { text: 'Why did the baker keep humming cheerful tunes by the oven? Because she really needed the dough.', category: 'joke', kind: 'Joke', emoji: '🥖' },
  { text: 'Life is not easy for any of us. But what of that? We must have perseverance and above all confidence in ourselves. — Marie Curie', category: 'quote', kind: 'Quote', emoji: '⚗️' },
  { text: 'Act as if what you do makes a difference. It does. — William James', category: 'quote', kind: 'Quote', emoji: '✨' },
  { text: 'Walk as if you are kissing the Earth with your feet. — Thich Nhat Hanh', category: 'quote', kind: 'Quote', emoji: '🌱' },
  { text: 'What do we live for, if it is not to make life less difficult for each other? — George Eliot', category: 'quote', kind: 'Quote', emoji: '🌅' },
];
