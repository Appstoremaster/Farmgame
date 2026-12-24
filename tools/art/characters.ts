// Spielfigur: 16x24 px pro Frame, 3 Frames (idle, Schritt A, Schritt B) x 4 Blickrichtungen (unten, oben, links, rechts).
// Blatt: 48x96 px. Reihe = Richtung, Spalte = Frame.
import { Canvas } from "./lib.ts";

const MAP: Record<string, string> = {
  K: "ink_soft",
  Y: "yellow_base",
  y: "yellow_light",
  o: "yellow_deep",
  R: "red_base",
  H: "hair_base",
  h: "hair_dark",
  S: "skin_base",
  s: "skin_light",
  P: "pink_base",
  E: "ink",
  B: "blue_base",
  u: "blue_deep",
  l: "blue_light",
  W: "white_warm",
  T: "wood_base",
};

const DOWN_TOP = [
  "................",
  "................",
  ".....KKKKKK.....",
  "....KyyyyYYK....",
  "...KyyYYyyYYK...",
  "...KYYyYYYYyK...",
  "..KKRRRRRRRRKK..",
  ".KYYYYYYYYyyYYK.",
  ".KKKKKKKKKKKKKK.",
  "...KHHSSSSHHK...",
  "...KHSESSESHK...",
  "...KHPSSSSPHK...",
  "...KHSSSSSSHK...",
  "....KssSSssK....",
  "....KBBSSBBK....",
  "...KBBBBBBBBK...",
  "...KBBWWWWBBK...",
  "...KSBWWWWBSK...",
  "...KSBWWWWBSK...",
];

const DOWN_BODY_IDLE = [
  "....KuuuuuuK....",
  "....KuuKKuuK....",
  "....KTTKKTTK....",
  "...KTTTKKTTTK...",
  "...KKKK..KKKK...",
];
const DOWN_BODY_A = [
  "....KuuuuuuK....",
  "....KuuKKuuK....",
  "....KTTKKuuK....",
  "...KTTTKKTTK....",
  "...KKKK..KKK....",
];
const DOWN_BODY_B = [
  "....KuuuuuuK....",
  "....KuuKKuuK....",
  "....KuuKKTTK....",
  "....KTTKKTTTK...",
  "....KKK..KKKK...",
];

const UP_TOP = [
  "................",
  "................",
  ".....KKKKKK.....",
  "....KyyyyYYK....",
  "...KyyYYyyYYK...",
  "...KYYyYYYYyK...",
  "..KKRRRRRRRRKK..",
  ".KYYYYYYYYyyYYK.",
  ".KKKKKKKKKKKKKK.",
  "...KHHHHHHHHK...",
  "...KHhHHHHhHK...",
  "...KHHhHHhHHK...",
  "...KHHHHHHHHK...",
  "....KhhhhhhK....",
  "....KBBBBBBK....",
  "...KBBBBBBBBK...",
  "...KBBuuuuBBK...",
  "...KSBuuuuBSK...",
  "...KSBuuuuBSK...",
];

const RIGHT_TOP = [
  "................",
  "................",
  ".....KKKKKK.....",
  "....KyyyyYYK....",
  "...KyyYYyyYYK...",
  "...KYYyYYYYyK...",
  "..KKRRRRRRRRKK..",
  ".KYYYYYYYYyyYYK.",
  ".KKKKKKKKKKKKKK.",
  "....KHHSSSSK....",
  "....KHHSSESK....",
  "....KHHSPSSK....",
  "....KHHSSSSK....",
  ".....KsssSK.....",
  ".....KBSSBK.....",
  "....KBBBBBBK....",
  "....KBBBBBBK....",
  "....KBBWWWBSK...",
  "....KBBWWWBSK...",
];

const RIGHT_BODY_IDLE = [
  "....KuuuuuuK....",
  "....KuuKuuK.....",
  "....KTTKTTK.....",
  "...KTTTKTTTK....",
  "...KKKK.KKKK....",
];
const RIGHT_BODY_A = [
  "....KuuuuuuK....",
  "....KuuKuuK.....",
  "...KTTKuuTTK....",
  "..KTTTK..KTTK...",
  "..KKKK....KKK...",
];
const RIGHT_BODY_B = [
  "....KuuuuuuK....",
  "....KuuKuuK.....",
  "....KTTKKTTK....",
  "...KTTTKKTTTK...",
  "...KKKK..KKKK...",
];

function build(top: string[], body: string[]): string[] {
  const rows = [...top, ...body];
  if (rows.length !== 24) throw new Error(`Frame hat ${rows.length} Zeilen statt 24`);
  for (const r of rows) if (r.length !== 16) throw new Error(`Zeile hat ${r.length} Spalten: '${r}'`);
  return rows;
}

export const PLAYER_FRAME_W = 16;
export const PLAYER_FRAME_H = 24;
export const PLAYER_DIRECTIONS = ["down", "up", "left", "right"] as const;
export const PLAYER_FRAMES = ["idle", "step_a", "step_b"] as const;

export function drawPlayerSheet(): Canvas {
  const c = new Canvas(48, 96);
  const downIdle = build(DOWN_TOP, DOWN_BODY_IDLE);
  const downA = build(DOWN_TOP, DOWN_BODY_A);
  const downB = build(DOWN_TOP, DOWN_BODY_B);
  const upIdle = build(UP_TOP, DOWN_BODY_IDLE);
  const upA = build(UP_TOP, DOWN_BODY_A);
  const upB = build(UP_TOP, DOWN_BODY_B);
  const rightIdle = build(RIGHT_TOP, RIGHT_BODY_IDLE);
  const rightA = build(RIGHT_TOP, RIGHT_BODY_A);
  const rightB = build(RIGHT_TOP, RIGHT_BODY_B);

  const frames: string[][][] = [
    [downIdle, downA, downB],
    [upIdle, upA, upB],
    [rightIdle, rightA, rightB],
    [rightIdle, rightA, rightB],
  ];

  c.stamp(downIdle, MAP, 0, 0);
  c.stamp(downA, MAP, 16, 0);
  c.stamp(downB, MAP, 32, 0);
  c.stamp(upIdle, MAP, 0, 24);
  c.stamp(upA, MAP, 16, 24);
  c.stamp(upB, MAP, 32, 24);

  // Links = gespiegelte Rechts-Frames; Rechts in Spalte 0..2 der Reihe 3
  const tmp = new Canvas(16, 24);
  const rightFrames = [rightIdle, rightA, rightB];
  rightFrames.forEach((rows, i) => {
    tmp.stamp(rows, MAP, 0, 0);
    const flipped = tmp.flippedX();
    c.blit(flipped, 0, 0, 16, 24, i * 16, 48);
    c.blit(tmp, 0, 0, 16, 24, i * 16, 72);
    tmp.rect(0, 0, 16, 24, null);
  });
  void frames;
  return c;
}
