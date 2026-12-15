import type { PonderingItem } from '../types/pondering';
import {
  COSMOS_ENTRIES,
  MIND_ENTRIES,
  NATURE_ENTRIES,
} from './ponderingsPartA';
import {
  HISTORY_ENTRIES,
  LANGUAGE_ENTRIES,
  WHIMSY_ENTRIES,
} from './ponderingsPartB';
import { EXPANSION_ENTRIES } from './ponderingsPartC';
import { EXPANSION_ENTRIES_D } from './ponderingsPartD';
import { EXPANSION_ENTRIES_E } from './ponderingsPartE';

const ALL_RAW = [
  ...COSMOS_ENTRIES,
  ...NATURE_ENTRIES,
  ...MIND_ENTRIES,
  ...HISTORY_ENTRIES,
  ...LANGUAGE_ENTRIES,
  ...WHIMSY_ENTRIES,
  ...EXPANSION_ENTRIES,
  ...EXPANSION_ENTRIES_D,
  ...EXPANSION_ENTRIES_E,
];

export const PONDERINGS: readonly PonderingItem[] = ALL_RAW.map(
  (entry, index) => ({
    id: index + 1,
    text: entry.text,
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
