/* SVJ Technocoat — gallery data. Photos are served from svjtechnocoat.com's own media library.
   c = category · t = caption · w/h = pixel size (used to reserve space so the grid doesn't jump). */
window.SVJ_ROOT = document.documentElement.dataset.root || '';
window.SVJ_BASE = SVJ_ROOT + 'assets/work/';   // photos are hosted with the site (the old site's bot check blocks hotlinking)
window.SVJ_CATS = {
  furniture: 'Tables & consoles',
  seating: 'Chairs & stools',
  screens: 'Laser-cut screens',
  spaces: 'Interiors & railings',
  retail: 'Retail & display',
  objects: 'Tableware & hardware'
};
window.SVJ_WORK = [
  // tables & consoles
  ['2026/06/gal-139.jpeg', 'furniture', 'Nesting coffee tables', 1200, 1200],
  ['2026/06/gal-158.jpeg', 'furniture', 'Sculpted console', 832, 832],
  ['2026/06/gal-127.jpeg', 'furniture', 'Dining table', 1000, 1000],
  ['2026/06/gal-153.jpeg', 'furniture', 'Round side table', 1200, 1200],
  ['2026/06/gal-151.jpeg', 'furniture', 'Marble-top console', 760, 760],
  ['2026/06/gal-117.jpeg', 'furniture', 'Sculptural centre table', 736, 920],
  ['2026/06/gal-104.jpeg', 'furniture', 'Side table', 1200, 1500],
  ['2026/06/gal-96.jpeg', 'furniture', 'Ring-base console', 1000, 1000],
  ['2026/06/gal-120.jpeg', 'furniture', 'Cross-frame console', 697, 748],
  ['2026/06/gal-109.jpeg', 'furniture', 'Dining table', 1000, 1000],
  ['2026/06/gal-93.jpeg', 'furniture', 'Nesting tables', 1200, 1181],
  ['2026/06/gal-61.jpeg', 'furniture', 'Dining room', 1199, 1189],
  ['2026/06/gal-122.jpeg', 'furniture', 'Round dining table', 800, 800],
  ['2026/06/gal-98.jpeg', 'furniture', 'Hammered drum table', 641, 641],
  ['2026/06/gal-33.jpeg', 'furniture', 'Console', 1200, 1600],
  ['2026/06/gal-27.jpeg', 'furniture', 'Console', 1200, 1200],
  ['2026/06/gal-22.jpeg', 'furniture', 'Coffee table', 960, 1440],
  ['2026/06/gal-94.jpeg', 'furniture', 'Atom coffee table', 960, 939],
  ['2026/06/gal-72.jpeg', 'furniture', 'Arched console', 640, 640],
  ['2026/06/gal-67.jpeg', 'furniture', 'Sculpted gold table', 736, 736],
  ['2026/06/gal-69.jpeg', 'furniture', 'Dining table', 800, 800],
  ['2026/06/gal-53.jpeg', 'furniture', 'Dining set', 900, 900],
  ['2026/06/gal-51.jpeg', 'furniture', 'Cone side table', 600, 731],
  ['2026/06/gal-38.jpeg', 'furniture', 'Pedestal dining table', 700, 700],
  ['2026/06/gal-12.jpeg', 'furniture', 'Round dining table', 850, 850],
  ['2026/06/gal-163.jpeg', 'furniture', 'Nesting tables', 1000, 1000],
  ['2026/06/gal-156.jpeg', 'furniture', 'Side table', 768, 768],
  ['2026/06/gal-113.jpeg', 'furniture', 'Wall console', 874, 894],
  ['2026/06/gal-160.jpeg', 'furniture', 'Bar table & stools', 800, 800],
  ['2026/06/gal-3.jpeg', 'furniture', 'Console', 604, 783],
  // chairs & stools
  ['2026/06/gal-159.jpeg', 'seating', 'Bar stools', 750, 750],
  ['2026/06/gal-116.jpeg', 'seating', 'Dining chair', 1080, 1080],
  ['2026/06/gal-110.jpeg', 'seating', 'Velvet bar stool', 1200, 1200],
  ['2026/06/gal-103.jpeg', 'seating', 'Bar stools', 802, 1200],
  ['2026/06/gal-92.jpeg', 'seating', 'Dining chair', 736, 736],
  ['2026/06/gal-80.jpeg', 'seating', 'Arched chair', 368, 512],
  ['2026/06/gal-76.jpeg', 'seating', 'Bar counter seating', 600, 600],
  ['2026/06/gal-60.jpeg', 'seating', 'Lounge armchair', 800, 800],
  ['2026/06/gal-34.jpeg', 'seating', 'Chair', 736, 736],
  ['2026/06/gal-11.jpeg', 'seating', 'Bar chair', 1000, 1000],
  ['2026/06/gal-6.jpeg', 'seating', 'Upholstered chair', 860, 860],
  // laser-cut screens
  ['2026/06/gal-106.jpeg', 'screens', 'Jali partition', 1200, 1600],
  ['2026/06/gal-147.jpeg', 'screens', 'Leaf-pattern screen', 640, 765],
  ['2026/06/gal-130.jpeg', 'screens', 'Geometric jali panel', 600, 900],
  ['2026/06/gal-128.jpeg', 'screens', 'Partition screen', 437, 490],
  ['2026/06/gal-126.jpeg', 'screens', 'Screen wall', 736, 980],
  ['2026/06/gal-112.jpeg', 'screens', 'Arched screen', 800, 1200],
  ['2026/06/gal-107.jpeg', 'screens', 'Art-deco fan panel', 564, 846],
  ['2026/06/gal-102.jpeg', 'screens', 'Lattice panel', 564, 846],
  ['2026/06/gal-82.jpeg', 'screens', 'Hexagon screen', 599, 877],
  ['2026/06/gal-42.jpeg', 'screens', 'Organic screen', 736, 1104],
  ['2026/06/gal-40.jpeg', 'screens', 'Partition', 990, 1200],
  ['2026/06/gal-37.jpeg', 'screens', 'Room divider', 736, 981],
  ['2026/06/gal-1.jpeg', 'screens', 'Jali panel', 474, 711],
  // interiors & railings
  ['2026/06/gal-157.jpeg', 'spaces', 'Staircase railing', 1200, 1600],
  ['2026/06/gal-111.jpeg', 'spaces', 'Interior detailing', 987, 1600],
  ['2026/06/gal-77.jpeg', 'spaces', 'Lift lobby', 1066, 1600],
  ['2026/06/gal-26.jpeg', 'spaces', 'Interior', 1153, 1536],
  ['2026/06/gal-23.jpeg', 'spaces', 'Interior cladding', 960, 1280],
  ['2026/06/gal-144.jpeg', 'spaces', 'Reception', 1200, 1200],
  ['2026/06/gal-148.jpeg', 'spaces', 'Wall cladding', 564, 851],
  ['2026/06/gal-146.jpeg', 'spaces', 'Reception counter', 808, 632],
  ['2026/06/gal-134.jpeg', 'spaces', 'Hotel lounge', 736, 980],
  ['2026/06/gal-133.jpeg', 'spaces', 'Lobby screens', 736, 981],
  ['2026/06/gal-132.jpeg', 'spaces', 'Lift doors', 1200, 900],
  ['2026/06/gal-108.jpeg', 'spaces', 'Glass & metal frame', 720, 1080],
  ['2026/06/gal-100.jpeg', 'spaces', 'Door frame', 960, 1280],
  ['2026/06/gal-87.jpeg', 'spaces', 'Wall panelling', 736, 1104],
  ['2026/06/gal-79.jpeg', 'spaces', 'Lounge interior', 736, 920],
  ['2026/06/gal-71.jpeg', 'spaces', 'Ceiling feature', 736, 981],
  ['2026/06/gal-64.jpeg', 'spaces', 'Interior screens', 736, 1311],
  ['2026/06/gal-59.jpeg', 'spaces', 'Lobby', 736, 920],
  ['2026/06/gal-50.jpeg', 'spaces', 'Arched entrance', 735, 1103],
  ['2026/06/gal-19.jpeg', 'spaces', 'Staircase railing', 736, 1188],
  ['2026/06/gal-5.jpeg', 'spaces', 'Interior', 960, 1280],
  ['2026/06/gal-164.jpeg', 'spaces', 'Corridor', 720, 1280],
  ['2026/06/gal-165.jpeg', 'spaces', 'Interior', 736, 1308],
  // retail & display
  ['2026/06/gal-155.jpeg', 'retail', 'SVJ display', 960, 1280],
  ['2026/06/gal-154.jpeg', 'retail', 'Display shelving', 900, 1600],
  ['2026/06/gal-143.jpeg', 'retail', 'Shelving unit', 564, 825],
  ['2026/06/gal-140.jpeg', 'retail', 'Garment rack', 800, 800],
  ['2026/06/gal-138.jpeg', 'retail', 'Boutique interior', 736, 736],
  ['2026/06/gal-89.jpeg', 'retail', 'Display shelves', 750, 750],
  ['2026/06/gal-88.jpeg', 'retail', 'Showroom', 736, 736],
  ['2026/06/gal-70.jpeg', 'retail', 'Display shelving', 1189, 1600],
  ['2026/06/gal-56.jpeg', 'retail', 'Display unit', 800, 800],
  ['2026/06/gal-36.jpeg', 'retail', 'Shelving', 736, 736],
  ['2026/06/gal-30.jpeg', 'retail', 'Display shelving', 800, 800],
  ['2026/06/gal-86.jpeg', 'retail', 'Bar cabinet', 736, 1104],
  ['2026/06/gal-18.jpeg', 'retail', 'Bar trolley', 1104, 1024],
  ['2026/06/gal-97.jpeg', 'retail', 'Jewellery display', 682, 608],
  // tableware & hardware
  ['2026/06/gal-150.jpeg', 'objects', 'Rainbow PVD cutlery', 1200, 1600],
  ['2026/06/gal-149.jpeg', 'objects', 'Rainbow PVD sheet', 1200, 900],
  ['2026/06/gal-145.jpeg', 'objects', 'Copper PVD cutlery', 900, 1600],
  ['2026/06/gal-141.jpeg', 'objects', 'Rainbow cutlery', 728, 1092],
  ['2026/06/gal-66.jpeg', 'objects', 'Gold serving trays', 1200, 1598],
  ['2026/06/gal-63.jpeg', 'objects', 'Gold tableware', 522, 522],
  ['2026/06/gal-90.jpeg', 'objects', 'Rainbow faucet', 736, 1074],
  ['2026/06/gal-91.jpeg', 'objects', 'Door pull handles', 736, 1307],
  ['2026/06/gal-74.jpeg', 'objects', 'Gold vases', 800, 800],
  ['2026/06/gal-7.jpeg', 'objects', 'Gold chafing dishes', 750, 750],
  ['2026/06/gal-48.jpeg', 'objects', 'Rainbow finish', 1200, 1500],
  ['2026/06/gal-118.jpeg', 'objects', 'Decor ring', 960, 1200]
];
window.SVJ_VIDEOS = [
  ['oyTUsp6O4XM', "SVJ Technocoat — India's leading PVD coating service provider", 'brand'],
  ['c4jJZ0Lbts8', 'Introducing our new laser cutting machine', 'laser'],
  ['2yEAlLYkJ5s', 'Premium PVD coating with SVJ Technocoat', 'pvd'],
  ['rOKAdPMERcg', 'Best PVD coating service', 'pvd'],
  ['j6fDe0Yk6pA', 'How big brands use PVD coating', 'pvd'],
  ['q3XGQuv4Pf0', 'Effects of PVD coating on interiors', 'pvd'],
  ['8eyVc4AisoI', 'Durable PVD coating', 'pvd'],
  ['jb6deTHrvMk', 'An architect from Mumbai on SVJ', 'brand'],
  ['C_B4nqQB_WQ', 'The coating of a dining table', 'furniture'],
  ['rrnGUfFwgv4', 'Glamorous PVD-coated dining tables', 'furniture'],
  ['a1uC4L6vPK8', 'Transform your dining room with PVD-coated tables', 'furniture'],
  ['WIemHf-G36w', 'The art of PVD coating: dining table edition', 'furniture'],
  ['Wc7QsJbgNo8', 'PVD-coated dining tables: modern luxury', 'furniture']
];
window.svjImg = f => window.SVJ_BASE + f.replace(/\//g, '-').replace(/\.(jpe?g|png)$/i, '.webp');

/* language pages: swap captions for the page's language, keep the English one for the message SVJ receives */
window.T = s => (window.SVJ_T || {})[s] || s;
window.SVJ_CATS_EN = { ...SVJ_CATS };
if (window.SVJ_T) {
  for (const k in SVJ_CATS) SVJ_CATS[k] = T(SVJ_CATS[k]);
  SVJ_WORK.forEach(w => { w[5] = w[2]; w[2] = T(w[2]); });
  SVJ_VIDEOS.forEach(v => { v[1] = T(v[1]); });
}
