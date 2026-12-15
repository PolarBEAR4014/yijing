import type { Hexagram } from "@/data/hexagrams";

const BITS: Record<string, string> = {
  乾: "111",
  兌: "110",
  離: "101",
  震: "100",
  巽: "011",
  坎: "010",
  艮: "001",
  坤: "000",
};

function bits(gua: Hexagram) {
  return (BITS[gua.lower] + BITS[gua.upper]).split("").map((bit) => bit === "1");
}

export function linesTopToBottom(gua: Hexagram) {
  return bits(gua).reverse();
}

export function textsTopToBottom(gua: Hexagram) {
  return [...gua.lines].reverse();
}
