export interface SiteVisualProfile {
  siteId: string;
  regionLabel: string;
  shortTitle: string;
  heroTitleLine1: string;
  heroTitleLine2: string;
  editorialBlurb: string;
  imageUrl: string;
  fallbackGradient: string;
}

export const SITE_MEDIA: Record<string, SiteVisualProfile> = {
  'SITE-A': {
    siteId: 'SITE-A',
    regionLabel: 'Arizona · Southwest Grid',
    shortTitle: 'Helios Valley',
    heroTitleLine1: 'Helios Valley',
    heroTitleLine2: 'Solar Array',
    editorialBlurb:
      'High-irradiance bifacial arrays span the desert basin, pairing utility-scale desert sunlight with 420 kWh LFP storage reserve.',
    imageUrl: '/src/assets/images/hero_helios_valley_1796563496789.jpg',
    fallbackGradient: 'from-sky-600 via-amber-500 to-orange-700',
  },
  'SITE-B': {
    siteId: 'SITE-B',
    regionLabel: 'New Mexico · High Mesa',
    shortTitle: 'Mesa Ridge',
    heroTitleLine1: 'Mesa Ridge',
    heroTitleLine2: 'Microgrid',
    editorialBlurb:
      'High-altitude southwestern clarity drives peak cell efficiency across sunlit mesa ridges and islandable battery reserves.',
    imageUrl: '/src/assets/images/hero_mesa_ridge_1796563498150.jpg',
    fallbackGradient: 'from-sky-500 via-emerald-600 to-slate-800',
  },
  'SITE-C': {
    siteId: 'SITE-C',
    regionLabel: 'California · Coastal Bay',
    shortTitle: 'Harbor Bay',
    heroTitleLine1: 'Harbor Industrial',
    heroTitleLine2: 'Rooftop',
    editorialBlurb:
      'Marine breezes cool flush-mounted commercial modules overlooking the Pacific harbor, cutting industrial peak demand cleanly.',
    imageUrl: '/src/assets/images/hero_harbor_rooftop_1796563499550.jpg',
    fallbackGradient: 'from-cyan-500 via-blue-600 to-slate-800',
  },
};

export const BATTERY_STORAGE_IMAGE =
  '/src/assets/images/card_battery_storage_1796563501551.jpg';
