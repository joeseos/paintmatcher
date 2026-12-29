/**
 * The brands that visitors can choose between. A brand's ranges start with its name, such as
 * "Vallejo Model Color" for "Vallejo". Old Citadel is apart from Warhammer, because it is no
 * longer sold, and because its paints are often matched with the ones that replaced them.
 */
export const BRANDS = [
  'AK',
  'AMMO',
  'Army Painter',
  "Coat D'arms",
  'Colour Forge',
  'Foundry',
  'Green Stuff World',
  'INSTAR',
  'Kimera Kolors',
  'Old Citadel',
  'Privateer Press',
  'Pro Acryl',
  'Rackham',
  'Reaper',
  'Scale 75',
  'TTCombat',
  'Turbo Dork',
  'Two Thin Coats',
  'Vallejo',
  'Warcolours',
  'Warhammer'
];

/** @param {string} range */
export const brandOf = (range) => BRANDS.find((brand) => range.startsWith(brand));
