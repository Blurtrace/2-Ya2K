export type GiftDef = { id: string; photo: string; width: number; height: number; textKey: string; altKey: string };

const gift = (id: string, width: number, height: number): GiftDef => ({
  id,
  photo: `/photos/xmas-tree/${id}.jpg`,
  width,
  height,
  textKey: `christmas.gift.${id}.text`,
  altKey: `christmas.gift.${id}.alt`,
});

/** Regalos del árbol, en el orden en que caen. Su número debe coincidir con GIFT_COUNT. */
export const GIFTS: GiftDef[] = [
  gift('combo-tias', 1100, 825),
  gift('y-r', 1078, 1100),
  gift('d-y', 1100, 825),
  gift('y-z', 825, 1100),
  gift('kombo', 1100, 825),
  gift('chavela', 1100, 825),
];
