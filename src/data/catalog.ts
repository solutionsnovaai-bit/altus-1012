export type RoomKey = 'living' | 'master' | 'kids' | 'kitchen' | 'bath' | 'balcony';
export type WallGroupKey = 'living' | 'master' | 'kids' | 'kitchen' | 'bath';
export type LightingMode = 'day' | 'sunset' | 'night';
export type ViewMode = '3d' | 'studio';
export type DiningLayout = 'canto-alemao' | 'mesa-4' | 'vazio';
export type KidsLayout = 'beliche-escrivaninha' | 'camas-l' | 'vazio';
export type RenderQuality = 'ultra' | 'balanced';

export interface SwatchItem {
  id: string;
  name: string;
  brand?: string;
  hex: string;
}

export interface FloorMaterialSpec {
  id: string;
  name: string;
  category: 'Vinílico' | 'Laminado' | 'Porcelanato' | 'Madeira' | 'Cerâmica' | 'Obra';
  baseHex: string;
  accentHex: string;
  groutHex?: string;
  pattern: 'planks' | 'herringbone' | 'marble' | 'concrete' | 'large-tile' | 'small-tile' | 'deck' | 'screed';
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  normalStrength: number;
  repeat: [number, number];
}

export interface PresetConfig {
  id: string;
  name: string;
  subtitle: string;
  badge: string;
  photoId: string;
  walls: Record<WallGroupKey, string>;
  floors: Record<RoomKey, string>;
  cabinetColor: string;
  sofaColor: string;
  toggles: {
    furniture: boolean;
    boiserie: boolean;
    led: boolean;
    plants: boolean;
    balconyGlass: boolean;
    kitchenDoorOpen: boolean;
    showLabels: boolean;
  };
  diningLayout: DiningLayout;
  kidsLayout: KidsLayout;
}

export interface PhotoAsset {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  url: string;
  category: 'Maquete Isométrica' | 'Perspectiva Interna';
}

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface MovableItemSpec {
  id: string;
  name: string;
  room: string;
  width: number;
  depth: number;
  height: number;
  defaultPos: [number, number]; // [x, z]
  defaultRot: number; // radians
}

export interface Box2D {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const PAINT_COLORS: SwatchItem[] = [
  { id: 'algodao-egipcio', name: 'Algodão Egípcio', brand: 'Suvinil', hex: '#f3efe6' },
  { id: 'branco-neve', name: 'Branco Neve', brand: 'Coral', hex: '#f6f6f4' },
  { id: 'papel-picado', name: 'Papel Picado', brand: 'Suvinil', hex: '#e9e4da' },
  { id: 'crisp-linen', name: 'Linho Cru', brand: 'Coral', hex: '#e5ddd0' },
  { id: 'verde-salvia', name: 'Verde-Sálvia', brand: 'Suvinil', hex: '#94a695' },
  { id: 'eucalipto', name: 'Folha de Eucalipto', brand: 'Coral', hex: '#768b7c' },
  { id: 'cinza-cromio', name: 'Crômio', brand: 'Suvinil', hex: '#cfd2d1' },
  { id: 'elefante', name: 'Elefante', brand: 'Suvinil', hex: '#9ea2a4' },
  { id: 'areia-quente', name: 'Areia Quente', brand: 'Coral', hex: '#d8c7b2' },
  { id: 'terracota-suave', name: 'Terracota Suave', brand: 'Suvinil', hex: '#c88c74' },
  { id: 'azul-nevoa', name: 'Azul Névoa', brand: 'Coral', hex: '#9fb3c4' },
  { id: 'cimento-cru', name: 'Reboco Construtora', brand: 'Emccamp', hex: '#dcdad5' },
];

export const FLOOR_MATERIALS: FloorMaterialSpec[] = [
  {
    id: 'vinilico-carvalho',
    name: 'Vinílico Carvalho Natural',
    category: 'Vinílico',
    baseHex: '#c69e72',
    accentHex: '#b3885c',
    groutHex: '#8d6844',
    pattern: 'planks',
    roughness: 0.42,
    clearcoat: 0.14,
    clearcoatRoughness: 0.35,
    normalStrength: 0.45,
    repeat: [3.2, 3.2],
  },
  {
    id: 'vinilico-amendoa',
    name: 'Vinílico Amêndoa Clara',
    category: 'Vinílico',
    baseHex: '#d6ba96',
    accentHex: '#c5a47d',
    groutHex: '#a18260',
    pattern: 'planks',
    roughness: 0.44,
    clearcoat: 0.12,
    clearcoatRoughness: 0.38,
    normalStrength: 0.4,
    repeat: [3.2, 3.2],
  },
  {
    id: 'laminado-freijo',
    name: 'Laminado Freijó Mel',
    category: 'Laminado',
    baseHex: '#b88555',
    accentHex: '#9d6c40',
    groutHex: '#774f2b',
    pattern: 'planks',
    roughness: 0.34,
    clearcoat: 0.25,
    clearcoatRoughness: 0.28,
    normalStrength: 0.5,
    repeat: [3.0, 3.0],
  },
  {
    id: 'taco-espinha',
    name: 'Taco Espinha de Peixe',
    category: 'Madeira',
    baseHex: '#bc8e5e',
    accentHex: '#9c6e42',
    groutHex: '#6c4928',
    pattern: 'herringbone',
    roughness: 0.36,
    clearcoat: 0.28,
    clearcoatRoughness: 0.24,
    normalStrength: 0.55,
    repeat: [3.4, 3.4],
  },
  {
    id: 'porcelanato-calacatta',
    name: 'Porcelanato Calacatta Polido',
    category: 'Porcelanato',
    baseHex: '#f1efe9',
    accentHex: '#b7b3aa',
    groutHex: '#d8d5ce',
    pattern: 'marble',
    roughness: 0.12,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    normalStrength: 0.25,
    repeat: [2.2, 2.2],
  },
  {
    id: 'porcelanato-travertino',
    name: 'Porcelanato Travertino Matte',
    category: 'Porcelanato',
    baseHex: '#e3d9c8',
    accentHex: '#c9bca5',
    groutHex: '#c2b6a2',
    pattern: 'large-tile',
    roughness: 0.52,
    clearcoat: 0.08,
    clearcoatRoughness: 0.45,
    normalStrength: 0.42,
    repeat: [2.4, 2.4],
  },
  {
    id: 'porcelanato-cimento',
    name: 'Porcelanato Cimento Queimado',
    category: 'Porcelanato',
    baseHex: '#a5a7a5',
    accentHex: '#8d908e',
    groutHex: '#7d807e',
    pattern: 'concrete',
    roughness: 0.56,
    clearcoat: 0.1,
    clearcoatRoughness: 0.42,
    normalStrength: 0.48,
    repeat: [2.2, 2.2],
  },
  {
    id: 'porcelanato-amadeirado',
    name: 'Porcelanato Amadeirado',
    category: 'Porcelanato',
    baseHex: '#b58d67',
    accentHex: '#9e7652',
    groutHex: '#8a684a',
    pattern: 'planks',
    roughness: 0.46,
    clearcoat: 0.15,
    clearcoatRoughness: 0.35,
    normalStrength: 0.52,
    repeat: [2.8, 2.8],
  },
  {
    id: 'deck-madeira',
    name: 'Deck Madeira Varanda',
    category: 'Madeira',
    baseHex: '#9c6b43',
    accentHex: '#805330',
    groutHex: '#3f2715',
    pattern: 'deck',
    roughness: 0.62,
    clearcoat: 0.05,
    clearcoatRoughness: 0.55,
    normalStrength: 0.72,
    repeat: [3.0, 2.0],
  },
  {
    id: 'azulejinho-servico',
    name: 'Azulejinho Quadrado (Serviço)',
    category: 'Cerâmica',
    baseHex: '#e6e8e6',
    accentHex: '#d5dad6',
    groutHex: '#a8b0ab',
    pattern: 'small-tile',
    roughness: 0.24,
    clearcoat: 0.55,
    clearcoatRoughness: 0.16,
    normalStrength: 0.65,
    repeat: [4.2, 4.2],
  },
  {
    id: 'ceramica-construtora',
    name: 'Cerâmica Branca Construtora',
    category: 'Cerâmica',
    baseHex: '#e9e8e3',
    accentHex: '#dedcd5',
    groutHex: '#bab8b0',
    pattern: 'large-tile',
    roughness: 0.36,
    clearcoat: 0.3,
    clearcoatRoughness: 0.25,
    normalStrength: 0.48,
    repeat: [3.2, 3.2],
  },
  {
    id: 'contrapiso-cru',
    name: 'Contrapiso Entrega (Obra)',
    category: 'Obra',
    baseHex: '#9c9b97',
    accentHex: '#84837f',
    groutHex: '#73726e',
    pattern: 'screed',
    roughness: 0.88,
    clearcoat: 0.0,
    clearcoatRoughness: 0.9,
    normalStrength: 0.8,
    repeat: [2.5, 2.5],
  },
];

export const CABINET_COLORS: SwatchItem[] = [
  { id: 'salvia', name: 'Verde-Sálvia', hex: '#7d8e7e' },
  { id: 'off-white', name: 'Off-White Laca', hex: '#edeae2' },
  { id: 'carvalho', name: 'Carvalho Mel', hex: '#ba8e63' },
  { id: 'grafite', name: 'Grafite Fosco', hex: '#3e4248' },
  { id: 'areia', name: 'Areia Acetinado', hex: '#cfc1ad' },
  { id: 'petroleo', name: 'Azul Petróleo', hex: '#3d5a68' },
];

export const SOFA_COLORS: SwatchItem[] = [
  { id: 'linho-areia', name: 'Linho Areia', hex: '#dfd7ca' },
  { id: 'boucle-creme', name: 'Bouclé Creme', hex: '#ece7dd' },
  { id: 'cinza-chumbo', name: 'Cinza Chumbo', hex: '#5f646b' },
  { id: 'terracota', name: 'Terracota', hex: '#b66d54' },
  { id: 'verde-musgo', name: 'Verde Musgo', hex: '#5d6e5e' },
];

export const STUDIO_PHOTOS: PhotoAsset[] = [
  {
    id: 'iso-sage',
    title: 'Projeto Verde-Sálvia & Boiserie',
    subtitle: 'Vinílico amadeirado, marcenaria shaker sálvia, Canto Alemão e quarto do Adam',
    badge: 'Seu Projeto',
    url: '/images/iso-sage.jpg',
    category: 'Maquete Isométrica',
  },
  {
    id: 'iso-emccamp',
    title: 'Decorado Oficial Emccamp',
    subtitle: 'Paleta quente contemporânea com iluminação indireta e integração sala-varanda',
    badge: 'Decorado',
    url: '/images/iso-emccamp.jpg',
    category: 'Maquete Isométrica',
  },
  {
    id: 'iso-urban',
    title: 'Urbano Escandinavo',
    subtitle: 'Porcelanato cimento queimado, marcenaria grafite e detalhes em madeira freijó',
    badge: 'Estilo',
    url: '/images/iso-urban.jpg',
    category: 'Maquete Isométrica',
  },
  {
    id: 'iso-empty',
    title: 'Entrega da Construtora (Vazio)',
    subtitle: 'Contrapiso na sala/quartos, cerâmica nas áreas molhadas e azulejinho na área de serviço',
    badge: 'Chaves na Mão',
    url: '/images/iso-empty.jpg',
    category: 'Maquete Isométrica',
  },
  {
    id: 'interior-living',
    title: 'Sala de Estar, Jantar & Varanda',
    subtitle: 'Perspectiva interna com painel ripado em LED 3000K, sofá linho e vidro da varanda',
    badge: 'Interna',
    url: '/images/interior-living.jpg',
    category: 'Perspectiva Interna',
  },
  {
    id: 'interior-master',
    title: 'Quarto do Casal & Boiserie',
    subtitle: 'Cabeceira estofada, boiserie off-white, arandelas douradas e guarda-roupa embutido',
    badge: 'Interna',
    url: '/images/interior-master.jpg',
    category: 'Perspectiva Interna',
  },
];

export const PRESETS: PresetConfig[] = [
  {
    id: 'sage-boiserie',
    name: 'Verde-Sálvia & Boiserie',
    subtitle: 'Projeto Victor & Thaís',
    badge: 'Favorito',
    photoId: 'iso-sage',
    walls: {
      living: '#f3efe6',
      master: '#e9e4da',
      kids: '#f3efe6',
      kitchen: '#f6f6f4',
      bath: '#f6f6f4',
    },
    floors: {
      living: 'vinilico-carvalho',
      master: 'vinilico-carvalho',
      kids: 'vinilico-carvalho',
      kitchen: 'porcelanato-calacatta',
      bath: 'porcelanato-calacatta',
      balcony: 'porcelanato-amadeirado',
    },
    cabinetColor: '#7d8e7e',
    sofaColor: '#dfd7ca',
    toggles: {
      furniture: true,
      boiserie: true,
      led: true,
      plants: true,
      balconyGlass: true,
      kitchenDoorOpen: false,
      showLabels: true,
    },
    diningLayout: 'canto-alemao',
    kidsLayout: 'beliche-escrivaninha',
  },
  {
    id: 'emccamp-decorado',
    name: 'Decorado Emccamp',
    subtitle: 'Clássico Contemporâneo',
    badge: 'Construtora',
    photoId: 'iso-emccamp',
    walls: {
      living: '#e5ddd0',
      master: '#d8c7b2',
      kids: '#9fb3c4',
      kitchen: '#f6f6f4',
      bath: '#e9e4da',
    },
    floors: {
      living: 'laminado-freijo',
      master: 'laminado-freijo',
      kids: 'laminado-freijo',
      kitchen: 'porcelanato-travertino',
      bath: 'porcelanato-travertino',
      balcony: 'deck-madeira',
    },
    cabinetColor: '#ba8e63',
    sofaColor: '#ece7dd',
    toggles: {
      furniture: true,
      boiserie: false,
      led: true,
      plants: true,
      balconyGlass: true,
      kitchenDoorOpen: false,
      showLabels: true,
    },
    diningLayout: 'mesa-4',
    kidsLayout: 'camas-l',
  },
  {
    id: 'urbano-escandinavo',
    name: 'Urbano Escandinavo',
    subtitle: 'Cimento & Grafite',
    badge: 'Moderno',
    photoId: 'iso-urban',
    walls: {
      living: '#cfd2d1',
      master: '#9ea2a4',
      kids: '#f6f6f4',
      kitchen: '#f6f6f4',
      bath: '#cfd2d1',
    },
    floors: {
      living: 'porcelanato-cimento',
      master: 'taco-espinha',
      kids: 'vinilico-amendoa',
      kitchen: 'porcelanato-cimento',
      bath: 'porcelanato-cimento',
      balcony: 'deck-madeira',
    },
    cabinetColor: '#3e4248',
    sofaColor: '#5f646b',
    toggles: {
      furniture: true,
      boiserie: false,
      led: true,
      plants: true,
      balconyGlass: true,
      kitchenDoorOpen: false,
      showLabels: true,
    },
    diningLayout: 'mesa-4',
    kidsLayout: 'beliche-escrivaninha',
  },
  {
    id: 'entrega-construtora',
    name: 'Entrega Construtora',
    subtitle: 'Apartamento Vazio',
    badge: 'Obra',
    photoId: 'iso-empty',
    walls: {
      living: '#dcdad5',
      master: '#dcdad5',
      kids: '#dcdad5',
      kitchen: '#f6f6f4',
      bath: '#f6f6f4',
    },
    floors: {
      living: 'contrapiso-cru',
      master: 'contrapiso-cru',
      kids: 'contrapiso-cru',
      kitchen: 'ceramica-construtora',
      bath: 'ceramica-construtora',
      balcony: 'ceramica-construtora',
    },
    cabinetColor: '#edeae2',
    sofaColor: '#dfd7ca',
    toggles: {
      furniture: false,
      boiserie: false,
      led: false,
      plants: false,
      balconyGlass: false,
      kitchenDoorOpen: false,
      showLabels: true,
    },
    diningLayout: 'vazio',
    kidsLayout: 'vazio',
  },
];

export const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'iso', label: 'Maquete 3D', position: [8.4, 7.6, 8.8], target: [0.0, 0.5, 0.0] },
  { id: 'top', label: 'Planta Topo', position: [0.0, 12.6, 0.01], target: [0.0, 0.0, 0.0] },
  { id: 'living', label: 'Sala & Varanda', position: [5.4, 3.6, 4.9], target: [1.9, 0.85, -0.5] },
  { id: 'kitchen', label: 'Cozinha & Porta', position: [6.4, 3.4, -4.4], target: [3.2, 0.9, -1.1] },
  { id: 'master', label: 'Quarto Casal', position: [-6.4, 4.2, 5.2], target: [-2.9, 0.75, 1.4] },
  { id: 'kids', label: 'Quarto Adam', position: [-5.2, 4.2, -5.2], target: [-0.9, 0.85, -1.6] },
  { id: 'bath', label: 'Banheiro', position: [-0.3, 4.6, 5.4], target: [-0.3, 0.8, 1.75] },
];

export const ROOM_LABELS: { id: string; name: string; area: string; pos: [number, number, number] }[] = [
  { id: 'master', name: 'Quarto Casal', area: '9,1 m²', pos: [-2.95, 0.14, 1.45] },
  { id: 'bath', name: 'Banheiro', area: '4,2 m²', pos: [-0.3, 0.14, 1.75] },
  { id: 'kids', name: 'Quarto Adam', area: '7,6 m²', pos: [-0.9, 0.14, -1.6] },
  { id: 'living', name: 'Sala & Jantar', area: '12,8 m²', pos: [1.85, 0.14, 0.7] },
  { id: 'kitchen', name: 'Cozinha', area: '5,4 m²', pos: [3.6, 0.14, -0.4] },
  { id: 'balcony', name: 'Varanda & Serviço', area: '5,9 m²', pos: [2.4, 0.14, -2.25] },
];

/**
 * Movable furniture specs (width along X, depth along Z when rot = 0)
 */
export const MOVABLE_FURNITURE: MovableItemSpec[] = [
  {
    id: 'sofa',
    name: 'Sofá Retrátil 3 Lugares',
    room: 'Sala',
    width: 1.85,
    depth: 0.88,
    height: 0.82,
    defaultPos: [1.75, -0.45],
    defaultRot: 0,
  },
  {
    id: 'coffee-table',
    name: 'Mesa de Centro Orgânica',
    room: 'Sala',
    width: 0.85,
    depth: 0.55,
    height: 0.36,
    defaultPos: [1.75, 0.38],
    defaultRot: 0,
  },
  {
    id: 'dining-set',
    name: 'Conjunto de Jantar',
    room: 'Sala de Jantar',
    width: 1.45,
    depth: 0.92,
    height: 0.78,
    defaultPos: [2.55, 1.85],
    defaultRot: 0,
  },
  {
    id: 'master-bed',
    name: 'Cama Queen Casal',
    room: 'Quarto Casal',
    width: 1.66,
    depth: 2.04,
    height: 0.95,
    defaultPos: [-2.95, 1.55],
    defaultRot: 0,
  },
  {
    id: 'master-wardrobe',
    name: 'Guarda-Roupa Casal',
    room: 'Quarto Casal',
    width: 0.58,
    depth: 2.05,
    height: 2.35,
    defaultPos: [-4.12, 1.38],
    defaultRot: 0,
  },
  {
    id: 'kids-bed',
    name: 'Cama / Beliche do Adam',
    room: 'Quarto Adam',
    width: 1.98,
    depth: 0.96,
    height: 1.75,
    defaultPos: [-1.25, -2.28],
    defaultRot: 0,
  },
  {
    id: 'kids-desk',
    name: 'Escrivaninha / Armário Adam',
    room: 'Quarto Adam',
    width: 1.15,
    depth: 0.52,
    height: 0.76,
    defaultPos: [-0.12, -1.15],
    defaultRot: Math.PI / 2,
  },
  {
    id: 'balcony-chair',
    name: 'Poltrona & Mesa Varanda',
    room: 'Varanda',
    width: 0.78,
    depth: 0.72,
    height: 0.82,
    defaultPos: [1.35, -2.25],
    defaultRot: 0,
  },
];

/**
 * Valid floor rectangles representing the exact 45 m² Altus Vila Prudente Final 12 footprint
 * (excludes the exterior void at X [-4.5, -2.4], Z [-2.9, 0.0]).
 */
export const FLOOR_ZONES: Box2D[] = [
  { id: 'master', minX: -4.42, maxX: -1.46, minZ: 0.08, maxZ: 2.72 },
  { id: 'bath', minX: -1.34, maxX: 0.74, minZ: 0.78, maxZ: 2.72 },
  { id: 'hall', minX: -1.46, maxX: 0.86, minZ: -0.35, maxZ: 0.78 },
  { id: 'kids', minX: -2.32, maxX: 0.54, minZ: -2.82, maxZ: -0.41 },
  { id: 'living-north', minX: 0.66, maxX: 2.74, minZ: -1.54, maxZ: 0.85 },
  { id: 'living-south', minX: 0.86, maxX: 4.32, minZ: 0.8, maxZ: 2.72 },
  { id: 'kitchen', minX: 2.74, maxX: 4.32, minZ: -1.54, maxZ: 0.85 },
  { id: 'balcony', minX: 0.66, maxX: 4.32, minZ: -2.82, maxZ: -1.66 },
];

/**
 * Solid wall colliders (perimeter + ALL internal drywall partitions, respecting door openings!)
 * Used by the physics solver so furniture NEVER clips through interior walls and live cm
 * clearances measure the exact distance to the nearest real wall.
 */
export const WALL_COLLIDERS: Box2D[] = [
  // Outer perimeter walls
  { id: 'ext-west-master', minX: -4.58, maxX: -4.42, minZ: -0.08, maxZ: 2.88 },
  { id: 'ext-north-master', minX: -4.58, maxX: -2.32, minZ: -0.08, maxZ: 0.08 },
  { id: 'ext-west-kids', minX: -2.48, maxX: -2.32, minZ: -2.98, maxZ: 0.08 },
  { id: 'ext-north-kids-balcony', minX: -2.48, maxX: 4.48, minZ: -2.98, maxZ: -2.82 },
  { id: 'ext-east', minX: 4.32, maxX: 4.48, minZ: -2.98, maxZ: 2.88 },
  { id: 'ext-south', minX: -4.58, maxX: 4.48, minZ: 2.72, maxZ: 2.88 },

  // Internal partition: Master <-> Bath (X = -1.4, solid from Z=0.72 to Z=2.8)
  { id: 'int-master-bath', minX: -1.46, maxX: -1.34, minZ: 0.72, maxZ: 2.8 },

  // Internal partition: Bath <-> Living (X = 0.8, solid from Z=0.72 to Z=2.8)
  { id: 'int-bath-living', minX: 0.74, maxX: 0.86, minZ: 0.72, maxZ: 2.8 },

  // Internal partition: Bath <-> Hall (Z = 0.7, doorway at X [-1.25, -0.52])
  { id: 'int-bath-hall-right', minX: -0.52, maxX: 0.86, minZ: 0.64, maxZ: 0.76 },

  // Internal partition: Kids <-> Hall (Z = -0.35, doorway at X [-0.65, 0.08])
  { id: 'int-kids-hall-left', minX: -2.4, maxX: -0.65, minZ: -0.41, maxZ: -0.29 },
  { id: 'int-kids-hall-right', minX: 0.08, maxX: 0.66, minZ: -0.41, maxZ: -0.29 },

  // Internal partition: Kids <-> Living/Balcony (X = 0.6, solid from Z=-2.9 to Z=-0.35)
  { id: 'int-kids-living', minX: 0.54, maxX: 0.66, minZ: -2.9, maxZ: -0.35 },

  // Balcony glass wall & Kitchen <-> Balcony partition (Z = -1.6)
  // Living sliding glass wall X [0.6, 2.8], Kitchen hinged door X [2.85, 3.69], nib wall X [3.69, 4.4]
  { id: 'glass-balcony-living', minX: 0.6, maxX: 2.84, minZ: -1.66, maxZ: -1.54 },
  { id: 'int-kitchen-balcony-right', minX: 3.69, maxX: 4.4, minZ: -1.66, maxZ: -1.54 },
];
