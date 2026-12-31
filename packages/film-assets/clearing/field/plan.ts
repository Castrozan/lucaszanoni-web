/** Where things stand in the field, in metres. Models and shaders all read these lists. */

/** Trees round the clearing. `size` 1 is about 7.5 m tall; `kind` picks one of the tree shapes. */
export type Planted = { x: number; z: number; size: number; turn: number; kind: number };
/** Half the thickness of a trunk at size 1, by kind: 0 to 2 broad and round, 3 upright like an egg, 4 conifer, 5 birch. */
export const GIRTH = [0.52, 0.40, 0.40, 0.29, 0.30, 0.17];
export const trunkRadius = (t: Planted): number => (GIRTH[t.kind] + 0.06) * t.size;
export const TREES: Planted[] = [
    { x: 1.5, z: -13.0, size: 1.9, turn: 0.35, kind: 0 },
    { x: -19.0, z: -16.5, size: 0.95, turn: 2.1, kind: 1 },
    { x: 19.5, z: -19.0, size: 1.00, turn: 4.0, kind: 3 },
    { x: 17.0, z: 9.0, size: 0.90, turn: 5.2, kind: 2 },
];

/** The boulders. `r` is the footprint radius and `h` the height of the flat top. */
export type Boulder = { x: number; z: number; r: number; h: number; turn: number; kind: number };
export const ROCKS: Boulder[] = [
    { x: 9.4, z: 8.2, r: 1.5, h: 0.75, turn: 0.5, kind: 0 },
    { x: 11.9, z: 6.4, r: 1.9, h: 1.45, turn: 2.2, kind: 1 },
    { x: -10.4, z: 0.6, r: 1.6, h: 0.90, turn: 4.1, kind: 0 },
    { x: -14.6, z: -14.6, r: 2.3, h: 1.60, turn: 1.3, kind: 1 },
    { x: 7.2, z: -13.6, r: 1.7, h: 1.05, turn: 3.0, kind: 0 },
    { x: -5.6, z: 14.2, r: 1.4, h: 0.60, turn: 5.4, kind: 0 },
];
