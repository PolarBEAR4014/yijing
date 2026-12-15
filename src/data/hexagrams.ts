import { RAW_A } from "@/data/pack-a";
import { RAW_B } from "@/data/pack-b";
import type { RawHex } from "@/data/types";

export type Hexagram = RawHex & {
  id: number;
  symbol: string;
  direction: string;
};

const DIR: Record<string, string> = {
  乾: "西北",
  坎: "北",
  艮: "東北",
  震: "東",
  巽: "東南",
  離: "南",
  坤: "西南",
  兌: "西",
};

export const hexagrams: Hexagram[] = [...RAW_A, ...RAW_B].map((row, index) => ({
  id: index + 1,
  symbol: String.fromCodePoint(0x4dc0 + index),
  direction: DIR[row.upper],
  ...row,
}));
