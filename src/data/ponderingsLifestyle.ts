import type { RawPondering } from './ponderingsPartA';

export const LIFESTYLE_ENTRIES: readonly RawPondering[] = [
  // Animals (Pets & Wildlife)
  { text: 'Dogs tilt their heads slightly when listening partly to adjust their outer ears and see past their muzzles.', category: 'animals', kind: 'Fact', emoji: '🐶' },
  { text: 'Cats slow-blink at people they trust as a gentle feline equivalent of a peaceful smile.', category: 'animals', kind: 'Fact', emoji: '🐈' },
  { text: 'A dog’s wet nose helps trap microscopic scent molecules floating through the breeze.', category: 'animals', kind: 'Fact', emoji: '🐾' },
  { text: 'Domestic rabbits sometimes leap straight into the air and twist mid-jump—a joyful dance called a binky.', category: 'animals', kind: 'Fact', emoji: '🐰' },
  { text: 'Goldfish can actually recognize individual human faces and learn simple mealtime routines.', category: 'animals', kind: 'Fact', emoji: '🐠' },
  { text: 'Parrots name their newborn chicks with distinct signature contact calls that stay with them for life.', category: 'animals', kind: 'Fact', emoji: '🦜' },
  { text: 'Purring vibrates at frequencies that help cats soothe stress and even support bone recovery.', category: 'animals', kind: 'Fact', emoji: '🐱' },
  { text: 'Pet ferrets often perform a celebratory sideways hop called the weasel war dance when excited.', category: 'animals', kind: 'Fact', emoji: '🦡' },
  { text: 'Border collies have learned over a thousand distinct object names in memory studies.', category: 'animals', kind: 'Fact', emoji: '🐕' },
  { text: 'Turtles can breathe subtly through specialized tissues around their mouths and tails during winter hibernation.', category: 'animals', kind: 'Fact', emoji: '🐢' },
  { text: 'Budgies quietly mirror the subtle yawn rhythms of humans they share a room with.', category: 'animals', kind: 'Fact', emoji: '🐦' },
  { text: 'Dogs dream about familiar walks, favorite games, and people during rapid eye movement sleep.', category: 'animals', kind: 'Fact', emoji: '💤' },

  // Food & Culinary Lore
  { text: 'Dark chocolate and espresso share roasted aromatic compounds called pyrazines that deepen flavor side by side.', category: 'food', kind: 'Fact', emoji: '🍫' },
  { text: 'Fresh pineapples contain bromelain, an enzyme that gently tingles your tongue because it breaks down proteins.', category: 'food', kind: 'Fact', emoji: '🍍' },
  { text: 'Adding a tiny pinch of salt to bittersweet coffee softens sharp bitterness on your taste buds.', category: 'food', kind: 'Fact', emoji: '☕' },
  { text: 'Vanilla is the cured seed pod of a tropical climbing orchid—the only orchid widely grown for food.', category: 'food', kind: 'Fact', emoji: '🍨' },
  { text: 'Caramelizing onions works slowly because natural sugars break down and recombine into hundreds of savory molecules.', category: 'food', kind: 'Fact', emoji: '🧅' },
  { text: 'Apples float in water because roughly a quarter of their volume is trapped microscopic air pockets.', category: 'food', kind: 'Fact', emoji: '🍎' },
  { text: 'Real wasabi loses most of its fresh fiery aroma within fifteen minutes of being grated.', category: 'food', kind: 'Fact', emoji: '🍣' },
  { text: 'Sourdough starters carry unique communities of wild yeast shaped by local flour, kitchen air, and bakers’ hands.', category: 'food', kind: 'Fact', emoji: '🍞' },
  { text: 'Roasting spices briefly in dry heat unlocks fat-soluble essential oils locked deep inside dried seeds.', category: 'food', kind: 'Fact', emoji: '🌶️' },
  { text: 'Nutmeg and mace are two totally different spices harvested from the exact same tropical tree seed.', category: 'food', kind: 'Fact', emoji: '🥧' },
  { text: 'Popcorn pops because each hard kernel traps a microscopic droplet of water that flashes into steam under heat.', category: 'food', kind: 'Fact', emoji: '🍿' },
  { text: 'Sharing a warm loaf of bread has served as an unspoken symbol of trust in almost every civilization.', category: 'food', kind: 'Thought', emoji: '🥖' },

  // Art & Music
  { text: 'The oldest playable musical instrument ever uncovered is a flute carved from vulture bone over 40,000 years ago.', category: 'art', kind: 'Fact', emoji: '🪈' },
  { text: 'Listening to a favorite song triggers dopamine both when the chorus hits and seconds before you anticipate it.', category: 'art', kind: 'Fact', emoji: '🎵' },
  { text: 'Ultramarine blue pigment was once more precious than gold because painters ground it from lapis lazuli stone.', category: 'art', kind: 'Fact', emoji: '🎨' },
  { text: 'Movie sound designers often crush celery or snap cabbage to create crisp cinematic sound effects.', category: 'art', kind: 'Fact', emoji: '🎬' },
  { text: 'Orchestras around the world still tune to the concert pitch A at 440 vibrations per second.', category: 'art', kind: 'Fact', emoji: '🎻' },
  { text: 'Impressionist painters took easels outdoors partly because newly invented collapsible metal paint tubes made travel easy.', category: 'art', kind: 'Fact', emoji: '🖌️' },
  { text: 'Certain melodies linger in memory effortlessly because human ears crave predictable patterns broken by one sweet surprise.', category: 'art', kind: 'Thought', emoji: '🎶' },
  { text: 'The famous golden ratio shows up gently in classical architecture, shell spirals, and musical phrasing alike.', category: 'art', kind: 'Fact', emoji: '🏛️' },
  { text: 'Choir singers standing close together often synchronize their breathing and heart rhythms within minutes.', category: 'art', kind: 'Fact', emoji: '🎤' },
  { text: 'Sketching loosely without worrying about perfection keeps visual observation sharper than chasing tidy lines.', category: 'art', kind: 'Thought', emoji: '✏️' },
  { text: 'Ancient Roman frescoes stayed vivid for millennia because pigments chemically bonded right into wet lime plaster.', category: 'art', kind: 'Fact', emoji: '🖼️' },
  { text: 'A single well-timed rest in music often carries more emotion than twenty hurried notes.', category: 'art', kind: 'Thought', emoji: '🎼' },

  // Life & Love
  { text: 'Holding the hand of someone you love measurably calms stress responses inside the brain’s alarm center.', category: 'life', kind: 'Fact', emoji: '🤝' },
  { text: 'Lasting friendships often grow less from dramatic milestones and more from tiny everyday check-ins.', category: 'life', kind: 'Thought', emoji: '☕' },
  { text: 'Writing down three specific things you felt grateful for can measurably brighten mood for weeks afterward.', category: 'life', kind: 'Fact', emoji: '📝' },
  { text: 'People feel noticeably closer after sharing small ordinary laughs than after rehearsing polite small talk.', category: 'life', kind: 'Thought', emoji: '😄' },
  { text: 'A sincere twenty-second hug encourages oxytocin release that softens tension in both people.', category: 'life', kind: 'Fact', emoji: '🤍' },
  { text: 'Half of feeling deeply understood is having someone remember a tiny detail you casually mentioned last Tuesday.', category: 'life', kind: 'Thought', emoji: '💌' },
  { text: 'Generous acts quietly lift the giver’s happiness just as strongly as the person receiving the kindness.', category: 'life', kind: 'Fact', emoji: '🌱' },
  { text: 'Notice how much warmer an evening feels when you tell a friend why you appreciate them without waiting for an occasion.', category: 'life', kind: 'Thought', emoji: '🕯️' },
  { text: 'Couples and close friends naturally echo each other’s favorite phrases and rhythms of speech over time.', category: 'life', kind: 'Fact', emoji: '💬' },
  { text: 'Letting someone enjoy the quiet things they nerd out about is one of love’s sweetest dialects.', category: 'life', kind: 'Thought', emoji: '✨' },
  { text: 'Growth rarely feels glamorous in the middle—mostly it looks like choosing patience one afternoon at a time.', category: 'life', kind: 'Thought', emoji: '🌤️' },
  { text: 'Leaving a room slightly kinder than you walked into works wonders for both memory and sleep.', category: 'life', kind: 'Thought', emoji: '🕊️' },
];
