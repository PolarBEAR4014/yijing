export type LineTexts = readonly [string, string, string, string, string, string];

export type RawHex = {
  name: string;
  upper: string;
  lower: string;
  judgment: string;
  tuan: string;
  xiang: string;
  plain: string;
  lines: LineTexts;
  extra?: string;
};
