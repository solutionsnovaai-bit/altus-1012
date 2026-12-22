/** Planta oficial Altus Vila Prudente 45 m2, final 12. Metros, origem no centro do apto. */
export const CX = 4.47;
export const CY = 2.9;

export type RoomId = 'sala' | 'cozinha' | 'casal' | 'filho' | 'banho' | 'varanda';
export type View = RoomId | 'tudo';
export type Rect = [number, number, number, number]; // x0, y0, x1, y1 na planta

export interface Room {
  id: RoomId;
  nome: string;
  curto: string;
  area: string;
  rects: Rect[];
  /** camera da maquete: alvo e posicao */
  alvo: [number, number, number];
  cam: [number, number, number];
  /** ponto de vista por dentro: posicao no piso e para onde olha */
  dentro: [number, number, number, number];
}

export const ROOMS: Room[] = [
  { id: 'sala', nome: 'Sala e jantar', curto: 'Sala', area: '11,6 m²', rects: [[4.82, 1.67, 7.19, 4.36], [3.78, 3.15, 5.6, 4.08], [5.52, 4.08, 8.82, 5.66]], alvo: [6.4, 0.2, 3.5], cam: [1.7, 6.6, 4.1], dentro: [6.75, 4.3, 5.75, 1.7] },
  { id: 'cozinha', nome: 'Cozinha', curto: 'Cozinha', area: '4,1 m²', rects: [[7.28, 1.67, 8.82, 4.36]], alvo: [8.0, 0.4, 2.9], cam: [-1.7, 5.8, 2.5], dentro: [7.55, 3.75, 8.3, 1.7] },
  { id: 'casal', nome: 'Quarto do casal', curto: 'Casal', area: '7,8 m²', rects: [[0.12, 3.18, 3.03, 5.66], [3.03, 3.18, 3.68, 4.08]], alvo: [1.6, 0.3, 4.4], cam: [2.0, 6.6, 1.9], dentro: [2.8, 3.42, 1.05, 5.1] },
  { id: 'filho', nome: 'Quarto do filho', curto: 'Filho', area: '7,1 m²', rects: [[2.27, 0.13, 4.7, 3.05]], alvo: [3.45, 0.3, 1.5], cam: [1.9, 6.2, 2.1], dentro: [4.22, 2.8, 3.15, 0.4] },
  { id: 'banho', nome: 'Banheiro', curto: 'Banho', area: '3,4 m²', rects: [[3.13, 4.17, 5.39, 5.66]], alvo: [4.3, 0.2, 4.95], cam: [0.7, 5.8, 1.1], dentro: [5.12, 4.42, 4.0, 5.65] },
  { id: 'varanda', nome: 'Varanda', curto: 'Varanda', area: '5,9 m²', rects: [[4.82, 0.11, 8.82, 1.58]], alvo: [6.8, 0.3, 0.85], cam: [0.6, 5.4, 3.3], dentro: [7.95, 1.2, 5.4, 0.45] },
];

export const HOME = { alvo: [4.75, 0.0, 3.35] as [number, number, number], cam: [6.6, 13.2, 8.8] as [number, number, number] };
/** celular em pe: olha pelo lado da cozinha, assim o comprimento do apto acompanha a tela */
export const HOME_PE = { alvo: [4.7, 0.0, 2.85] as [number, number, number], cam: [11.2, 15.2, 4.6] as [number, number, number] };

/** paredes para colisao e cotas (x0, y0, x1, y1), vaos de porta ficam abertos */
export const WALLS: Rect[] = [
  [0, 3.05, 0.12, 5.8], [0, 3.04, 2.27, 3.18], [2.15, 0, 2.27, 3.18], [2.15, 0, 4.84, 0.13], [4.7, 0, 4.82, 3.15],
  [2.15, 3.05, 3.87, 3.15], [4.6, 3.05, 4.82, 3.15], [3.68, 3.05, 3.78, 3.28], [3.68, 3.98, 3.78, 4.17],
  [3.03, 4.08, 4.18, 4.17], [4.9, 4.08, 5.52, 4.17], [3.03, 4.08, 3.13, 5.8], [5.39, 4.08, 5.52, 5.8],
  [0, 5.66, 7.9, 5.8], [8.73, 5.66, 8.94, 5.8], [8.82, 0, 8.94, 5.8], [4.7, 0, 8.94, 0.11],
  [4.7, 1.58, 7.36, 1.67], [8.12, 1.58, 8.94, 1.67], [7.19, 1.58, 7.28, 3.38], [8.58, 0.88, 8.94, 1.67],
  [8.25, 1.67, 8.82, 3.5], // bancada fixa
];

/** onde as portas passam: movel aqui atrapalha */
export const DOORS: { nome: string; r: Rect }[] = [
  { nome: 'a porta de entrada', r: [7.9, 4.86, 8.73, 5.66] },
  { nome: 'a porta do quarto do filho', r: [3.87, 2.4, 4.6, 3.3] },
  { nome: 'a porta do quarto do casal', r: [2.98, 3.28, 3.95, 3.98] },
  { nome: 'a porta do banheiro', r: [4.18, 3.75, 4.9, 4.85] },
  { nome: 'a passagem da cozinha para a varanda', r: [7.36, 1.25, 8.12, 2.35] },
  { nome: 'a saída da sala para a varanda', r: [5.42, 1.35, 6.12, 1.8] },
];

export interface ItemSpec { id: string; nome: string; room: RoomId; x: number; y: number; tapete?: boolean }
export const ITEMS: ItemSpec[] = [
  { id: 'sofa', nome: 'Sofá', room: 'sala', x: 6.72, y: 2.54 },
  { id: 'rack_tv', nome: 'Rack com TV', room: 'sala', x: 5.01, y: 2.38 },
  { id: 'mesa_centro', nome: 'Mesa de centro', room: 'sala', x: 5.82, y: 2.62 },
  { id: 'tapete_sala', nome: 'Tapete da sala', room: 'sala', x: 5.95, y: 2.65, tapete: true },
  { id: 'planta_sala', nome: 'Planta', room: 'sala', x: 5.08, y: 3.27 },
  { id: 'mesa_jantar', nome: 'Mesa de jantar', room: 'sala', x: 6.67, y: 5.02 },
  { id: 'cadeira_1', nome: 'Cadeira 1', room: 'sala', x: 6.06, y: 4.74 },
  { id: 'cadeira_2', nome: 'Cadeira 2', room: 'sala', x: 6.06, y: 5.3 },
  { id: 'cadeira_3', nome: 'Cadeira 3', room: 'sala', x: 7.28, y: 4.74 },
  { id: 'cadeira_4', nome: 'Cadeira 4', room: 'sala', x: 7.28, y: 5.3 },
  { id: 'geladeira', nome: 'Geladeira', room: 'cozinha', x: 8.49, y: 3.94 },
  { id: 'cama_casal', nome: 'Cama de casal', room: 'casal', x: 1.86, y: 4.66 },
  { id: 'guarda_roupa', nome: 'Guarda-roupa', room: 'casal', x: 0.395, y: 4.42 },
  { id: 'criado_d', nome: 'Criado-mudo', room: 'casal', x: 2.8, y: 5.45 },
  { id: 'tapete_casal', nome: 'Tapete do casal', room: 'casal', x: 1.9, y: 4.225, tapete: true },
  { id: 'cama_filho', nome: 'Cama de solteiro', room: 'filho', x: 2.76, y: 1.12 },
  { id: 'escrivaninha', nome: 'Escrivaninha', room: 'filho', x: 4.15, y: 0.44 },
  { id: 'cadeira_filho', nome: 'Cadeira', room: 'filho', x: 4.02, y: 1.05 },
  { id: 'armario_filho', nome: 'Armário', room: 'filho', x: 3.01, y: 2.8 },
  { id: 'tapete_filho', nome: 'Tapete redondo', room: 'filho', x: 3.87, y: 1.85, tapete: true },
  { id: 'lavadora', nome: 'Lava e seca', room: 'varanda', x: 8.5, y: 0.475 },
  { id: 'poltrona', nome: 'Poltrona', room: 'varanda', x: 5.4, y: 0.72 },
  { id: 'mesa_varanda', nome: 'Mesinha', room: 'varanda', x: 6.12, y: 0.62 },
  { id: 'planta_varanda', nome: 'Palmeira', room: 'varanda', x: 6.95, y: 0.42 },
  { id: 'planta_varanda2', nome: 'Vaso pequeno', room: 'varanda', x: 7.45, y: 0.36 },
];
export const FIXOS = ['cozinha', 'box_banho'];
/** ordem dos blocos no atlas de sombras (igual a tools/lightmaps.py) */
export const itemById = Object.fromEntries(ITEMS.map((i) => [i.id, i])) as Record<string, ItemSpec>;

export interface Floor { id: string; nome: string; tam: number; cor?: string; rough: number; normal: number; molhado?: boolean }
export const FLOORS: Floor[] = [
  { id: 'carvalho', nome: 'Carvalho', tam: 2.88, rough: 1, normal: 0.55 },
  { id: 'nogueira', nome: 'Nogueira', tam: 2.88, rough: 1, normal: 0.55 },
  { id: 'cinza', nome: 'Cinza', tam: 2.88, rough: 1, normal: 0.55 },
  { id: 'porcelanato', nome: 'Porcelanato', tam: 0.8, rough: 1, normal: 0.35, molhado: true },
  { id: 'queimado', nome: 'Cimento', tam: 2.4, rough: 0.62, normal: 0.35, molhado: true },
  { id: 'ceramica', nome: 'Cerâmica', tam: 0.9, rough: 1.2, normal: 0.4, molhado: true },
  { id: 'contrapiso', nome: 'Contrapiso', tam: 2.4, rough: 1, normal: 0.8 },
];
export const PAINTS: { nome: string; hex: string }[] = [
  { nome: 'Branco', hex: '#f1efeb' }, { nome: 'Algodão', hex: '#eae1d2' }, { nome: 'Areia', hex: '#d9c6ab' }, { nome: 'Sálvia', hex: '#a3ae9b' },
  { nome: 'Musgo', hex: '#6d7a68' }, { nome: 'Terracota', hex: '#c0826a' }, { nome: 'Névoa', hex: '#a9b7c0' }, { nome: 'Grafite', hex: '#5a5d61' },
];
export const SOFAS = ['#cfc4b2', '#8d9385', '#a96d54', '#5d6167', '#3f4c58'];
