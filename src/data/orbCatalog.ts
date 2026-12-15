import { ORB_THEMES, type OrbCatalogItem } from '../types/pondering';

export const STARTER_ORB_ID = 'astral-sphere';

export const ORB_CATALOG: readonly OrbCatalogItem[] = [
  {
    id: 'astral-sphere',
    name: 'Astral Sphere',
    description:
      'Pure optical crystal lens cradling swirling cosmic clouds and starlight.',
    price: 0,
    shape: 'sphere',
    shapeLabel: 'Sphere',
    materialLabel: 'Optical Crystal',
    nebulaLabel: 'Cosmic Swirl',
    nebulaStyle: 'cosmic-swirl',
    glassProfile: {
      ior: 1.54,
      dispersion: 3.8,
      roughness: 0.015,
      refractionStrength: 1.0,
      frostAmount: 0.0,
    },
    theme: ORB_THEMES[0],
  },
  {
    id: 'tessera-cube',
    name: 'Tessera Cube',
    description:
      'Softly beveled frosted quartz cube trapping cool glacial aurora ribbons.',
    price: 25,
    shape: 'cube',
    shapeLabel: 'Rounded Cube',
    materialLabel: 'Frosted Quartz',
    nebulaLabel: 'Aurora Ribbons',
    nebulaStyle: 'aurora-ribbons',
    glassProfile: {
      ior: 1.48,
      dispersion: 2.9,
      roughness: 0.055,
      refractionStrength: 0.92,
      frostAmount: 0.35,
    },
    theme: ORB_THEMES[3], // Abyssal Tide
  },
  {
    id: 'octahedral-relic',
    name: 'Octahedral Relic',
    description:
      'Eight-faceted emerald prism packed with crisp crystalline stardust.',
    price: 45,
    shape: 'octahedron',
    shapeLabel: 'Octahedron',
    materialLabel: 'Emerald Prism',
    nebulaLabel: 'Stardust Lattice',
    nebulaStyle: 'stardust-lattice',
    glassProfile: {
      ior: 1.62,
      dispersion: 4.4,
      roughness: 0.02,
      refractionStrength: 1.08,
      frostAmount: 0.08,
    },
    theme: ORB_THEMES[1], // Aurora Jade
  },
  {
    id: 'solar-dodecahedron',
    name: 'Solar Dodecahedron',
    description:
      'Twelve-sided amber vessel housing convective solar plasma and golden embers.',
    price: 70,
    shape: 'dodecahedron',
    shapeLabel: 'Dodecahedron',
    materialLabel: 'Molten Amber Glass',
    nebulaLabel: 'Solar Plasma',
    nebulaStyle: 'solar-plasma',
    glassProfile: {
      ior: 1.56,
      dispersion: 3.6,
      roughness: 0.025,
      refractionStrength: 1.05,
      frostAmount: 0.12,
    },
    theme: ORB_THEMES[2], // Solar Amber
  },
  {
    id: 'rose-icosahedron',
    name: 'Rose Icosahedron',
    description:
      'Twenty-faceted dichroic opal shifting between rose nebula and starlight blue.',
    price: 95,
    shape: 'icosahedron',
    shapeLabel: 'Icosahedron',
    materialLabel: 'Dichroic Opal',
    nebulaLabel: 'Cosmic Swirl',
    nebulaStyle: 'cosmic-swirl',
    glassProfile: {
      ior: 1.59,
      dispersion: 4.8,
      roughness: 0.02,
      refractionStrength: 1.1,
      frostAmount: 0.1,
    },
    theme: ORB_THEMES[4], // Rose Nebula
  },
  {
    id: 'rose-crystal-heart',
    name: 'Rose Crystal Heart',
    description:
      'Sculpted rose crystal heart cradling shimmering aurora ribbons inside rounded glass bevels.',
    price: 110,
    shape: 'heart',
    shapeLabel: 'Crystal Heart',
    materialLabel: 'Sculpted Rose Crystal',
    nebulaLabel: 'Aurora Ribbons',
    nebulaStyle: 'aurora-ribbons',
    glassProfile: {
      ior: 1.61,
      dispersion: 4.9,
      roughness: 0.016,
      refractionStrength: 1.12,
      frostAmount: 0.05,
    },
    theme: {
      id: 'rose-crystal',
      name: 'Sculpted Rose Crystal',
      accentHex: '#fb7185',
      lightAccentHex: '#be123c',
      orbCore: '#fff1f2',
      orbMid: '#f43f5e',
      orbEdge: '#881337',
      glowRgba: 'rgba(251, 113, 133, 0.48)',
      nebulaSecondary: '#c084fc',
    },
  },
  {
    id: 'chronos-torus',
    name: 'Chronos Torus',
    description:
      'Sculpted smoked-champagne glass ring orbiting a warm golden accretion vortex.',
    price: 130,
    shape: 'torus',
    shapeLabel: 'Glass Torus',
    materialLabel: 'Smoked Champagne',
    nebulaLabel: 'Vortex Ring',
    nebulaStyle: 'vortex-ring',
    glassProfile: {
      ior: 1.51,
      dispersion: 3.5,
      roughness: 0.022,
      refractionStrength: 1.0,
      frostAmount: 0.08,
    },
    theme: ORB_THEMES[5], // Copper Dawn
  },
  {
    id: 'prismatic-octagon',
    name: 'Prismatic Octagon',
    description:
      'Precision-cut octagonal crystal medallion engineered for intense rainbow dispersion.',
    price: 175,
    shape: 'octagon',
    shapeLabel: 'Octagonal Prism',
    materialLabel: 'Diamond Flint',
    nebulaLabel: 'Aurora Ribbons',
    nebulaStyle: 'aurora-ribbons',
    glassProfile: {
      ior: 1.78,
      dispersion: 5.8,
      roughness: 0.01,
      refractionStrength: 1.18,
      frostAmount: 0.0,
    },
    theme: ORB_THEMES[6], // Silver Eclipse
  },
  {
    id: 'celestial-singularity',
    name: 'Celestial Singularity',
    description:
      'Twisted glass knot channeling high-energy bioluminescent plasma and starlight.',
    price: 240,
    shape: 'stellated',
    shapeLabel: 'Twisted Star Knot',
    materialLabel: 'Aether Crystal',
    nebulaLabel: 'Solar Plasma',
    nebulaStyle: 'solar-plasma',
    glassProfile: {
      ior: 1.68,
      dispersion: 5.4,
      roughness: 0.012,
      refractionStrength: 1.22,
      frostAmount: 0.04,
    },
    theme: {
      id: 'singularity',
      name: 'Bioluminescent Aether',
      accentHex: '#c4b5fd',
      lightAccentHex: '#6d28d9',
      orbCore: '#ffffff',
      orbMid: '#a78bfa',
      orbEdge: '#2e1065',
      glowRgba: 'rgba(196, 181, 253, 0.5)',
      nebulaSecondary: '#2dd4bf',
    },
  },
] as const;

export const ORB_CATALOG_MAP = new Map<string, OrbCatalogItem>(
  ORB_CATALOG.map((orb) => [orb.id, orb])
);

export const VALID_ORB_IDS = new Set<string>(ORB_CATALOG.map((o) => o.id));

export function getOrbById(id: string): OrbCatalogItem {
  return ORB_CATALOG_MAP.get(id) ?? ORB_CATALOG[0];
}
