import type {
  PonderingCategory,
  PonderingItem,
  PonderingKind,
} from '../types/pondering';
import {
  COSMOS_ENTRIES,
  MIND_ENTRIES,
  NATURE_ENTRIES,
  type RawPondering,
} from './ponderingsPartA';
import {
  HISTORY_ENTRIES,
  LANGUAGE_ENTRIES,
  WHIMSY_ENTRIES,
} from './ponderingsPartB';
import { EXPANSION_ENTRIES } from './ponderingsPartC';
import { EXPANSION_ENTRIES_D } from './ponderingsPartD';
import { EXPANSION_ENTRIES_E } from './ponderingsPartE';
import { QUOTE_ENTRIES } from './ponderingsQuotes';
import { LIFESTYLE_ENTRIES } from './ponderingsLifestyle';
import { JOKE_ENTRIES } from './ponderingsJokes';
import { WORLD_AND_ICONS_ENTRIES } from './ponderingsWorldAndIcons';
import { WORLD_FAITHS_ENTRIES } from './ponderingsFaiths';
import { DEEP_DIVE_A_ENTRIES } from './ponderingsDeepDiveA';
import { DEEP_DIVE_B_ENTRIES } from './ponderingsDeepDiveB';
import { DEEP_DIVE_C_ENTRIES } from './ponderingsDeepDiveC';
import { DEEP_DIVE_D_ENTRIES } from './ponderingsDeepDiveD';

const CATEGORY_MAP: Record<string, PonderingCategory> = {
  cosmos: 'Universe',
  universe: 'Universe',
  'science & tech': 'Science & Tech',
  science: 'Science & Tech',
  tech: 'Science & Tech',
  nature: 'Nature',
  animals: 'Animals',
  history: 'History',
  mind: 'Mind',
  language: 'Language',
  food: 'Food',
  art: 'Art & Music',
  'art & music': 'Art & Music',
  life: 'Life & Love',
  'life & love': 'Life & Love',
  places: 'Places',
  'famous people': 'Famous People',
  people: 'Famous People',
  'world faiths': 'World Faiths',
  faiths: 'World Faiths',
  whimsy: 'Whimsy',
  quote: 'Quote',
  joke: 'Joke',
};

// Reclassify relevant existing Nature/History/Mind entries into curated new categories cleanly without altering IDs
const ANIMAL_PATTERN =
  /\b(octopus|octopuses|wombat|wombats|cow|cows|otter|otters|goat|goats|snail|snails|koala|koalas|shark|sharks|butterfly|butterflies|flamingo|flamingos|shrimp|slug|slugs|ostrich|tardigrade|cat|cats|dolphin|dolphins|crow|crows|crocodile|sloth|sloths|platypus|platypuses|hummingbird|whale|seahorse|elephant|elephants|polar bear|owl|owls|hedgehog|pug|pugs|lemur|lemurs|zebra|zebras|jellyfish|ferret|giraffe|giraffe|woodpecker|bee|honeybee|honeybees|axolotl|tern|dragonfly|dragonflies|penguin|penguins|cheetah|puffin|spider|spiders|ant|ants|chameleon|pelican|dog|dogs|frog|frogs|hyena|archerfish|beaver|beavers|cuttlefish|albatross|albatrosses|wren|wrens|crab|crabs|mussel|mussels|butterfly|fish)\b/i;

const FOOD_PATTERN =
  /\b(banana|bananas|strawberry|strawberries|honey|orange|oranges|tea|coffee|chocolate|ketchup|sandwich|pineapple|pineapples|almond|almonds|bread|spaghetti|popcorn|avocado|salt|sugar|cheese|pizza|beer|wine)\b/i;

const ART_MUSIC_PATTERN =
  /\b(music|song|melody|photograph|piano|paint|painter|painting|museum|opera|symphony|poem|poems|theater|theatre|cinema|sculpture|fresco)\b/i;

const LIFE_LOVE_PATTERN =
  /\b(friendship|friends|laugh together|kindness|kindnesses|gratitude|love|hug|hug|sonder|comfort|loved|partner|partners)\b/i;

function resolveCategory(entry: RawPondering): PonderingCategory {
  if (entry.kind === 'Quote') return 'Quote';
  if (entry.kind === 'Joke') return 'Joke';

  const rawKey = entry.category?.trim().toLowerCase();
  if (rawKey && rawKey !== 'nature' && rawKey !== 'mind' && rawKey !== 'history') {
    const mapped = CATEGORY_MAP[rawKey];
    if (mapped) return mapped;
  }

  // Promote existing entries cleanly into Animals, Food, Art & Music, or Life & Love where they fit best
  if (rawKey === 'nature' && ANIMAL_PATTERN.test(entry.text)) {
    return 'Animals';
  }
  if (
    (rawKey === 'nature' || rawKey === 'history' || rawKey === 'mind') &&
    FOOD_PATTERN.test(entry.text) &&
    !ANIMAL_PATTERN.test(entry.text)
  ) {
    return 'Food';
  }
  if (
    (rawKey === 'history' || rawKey === 'mind') &&
    ART_MUSIC_PATTERN.test(entry.text)
  ) {
    return 'Art & Music';
  }
  if (rawKey === 'mind' && LIFE_LOVE_PATTERN.test(entry.text)) {
    return 'Life & Love';
  }

  if (rawKey) {
    const mapped = CATEGORY_MAP[rawKey];
    if (mapped) return mapped;
  }

  if (entry.kind === 'Absurdity') return 'Whimsy';
  if (entry.kind === 'Thought') return 'Mind';
  return 'Universe';
}

const ALL_RAW: readonly RawPondering[] = [
  ...COSMOS_ENTRIES,
  ...NATURE_ENTRIES,
  ...MIND_ENTRIES,
  ...HISTORY_ENTRIES,
  ...LANGUAGE_ENTRIES,
  ...WHIMSY_ENTRIES,
  ...EXPANSION_ENTRIES,
  ...EXPANSION_ENTRIES_D,
  ...EXPANSION_ENTRIES_E,
  ...QUOTE_ENTRIES,
  ...LIFESTYLE_ENTRIES,
  ...JOKE_ENTRIES,
  ...WORLD_AND_ICONS_ENTRIES,
  ...WORLD_FAITHS_ENTRIES,
  ...DEEP_DIVE_A_ENTRIES,
  ...DEEP_DIVE_B_ENTRIES,
  ...DEEP_DIVE_C_ENTRIES,
  ...DEEP_DIVE_D_ENTRIES,
];

export const PONDERINGS: readonly PonderingItem[] = ALL_RAW.map(
  (entry, index) => ({
    id: index + 1,
    text: entry.text,
    category: resolveCategory(entry),
    kind: entry.kind,
    emoji: entry.emoji,
  })
);

export const PONDERING_MAP: ReadonlyMap<number, PonderingItem> = new Map(
  PONDERINGS.map((item) => [item.id, item])
);

export const VALID_PONDERING_IDS: ReadonlySet<number> = new Set(
  PONDERINGS.map((item) => item.id)
);

export const TOTAL_PONDERINGS = PONDERINGS.length;
