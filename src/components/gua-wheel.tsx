const POSITIONS = ["上爻", "五爻", "四爻", "三爻", "二爻", "初爻"] as const;

type Props = {
  lines: Array<boolean | null>;
  texts: string[];
  active?: number | null;
};

export function GuaLines({ lines, texts, active = null }: Props) {
  return (
    <div className="flex w-full flex-col gap-3" aria-label="六爻，由上到下">
      {POSITIONS.map((position, i) => {
        const yang = lines[i];
        return (
          <div
            key={position}
            className={
              i === active
                ? "flex items-center gap-3 rounded-lg bg-primary/15 px-2 py-1"
                : "flex items-center gap-3 px-2 py-1"
            }
          >
            <div className="w-14 shrink-0 text-right text-xs text-muted">{position}</div>
            <div className="w-24 shrink-0">
              <LineMark yang={yang} />
            </div>
            <p className="min-w-0 flex-1 text-sm leading-relaxed text-fg">{texts[i] ?? ""}</p>
          </div>
        );
      })}
    </div>
  );
}

function LineMark({ yang }: { yang: boolean | null }) {
  if (yang === null) {
    return <span className="block h-3 w-full rounded-sm bg-primary/25" />;
  }
  if (yang) {
    return <span className="block h-3 w-full rounded-sm bg-primary" />;
  }
  return (
    <span className="flex w-full justify-between">
      <span className="block h-3 w-10 rounded-sm bg-primary" />
      <span className="block h-3 w-10 rounded-sm bg-primary" />
    </span>
  );
}
