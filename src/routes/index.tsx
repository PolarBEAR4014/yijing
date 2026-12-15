import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { GuaLines } from "@/components/gua-wheel";
import { hexagrams, type Hexagram } from "@/data/hexagrams";
import { linesTopToBottom, textsTopToBottom } from "@/lib/yao";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>) => {
    const id = Number(search.id);
    return {
      cast: search.cast === "1" || search.cast === 1 ? 1 : undefined,
      id: Number.isInteger(id) && id >= 1 && id <= hexagrams.length ? id : undefined,
    };
  },
  beforeLoad: ({ search }) => {
    if (search.cast && !search.id) {
      throw redirect({ to: "/", search: { id: pickIndex() + 1 } });
    }
  },
  loaderDeps: ({ search }) => ({ id: search.id }),
  loader: ({ deps }) => ({
    gua: deps.id ? hexagrams[deps.id - 1] : null,
  }),
  component: Home,
});

function pickIndex() {
  const count = hexagrams.length;
  try {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] % count;
  } catch {
    return Math.floor(Math.random() * count);
  }
}

function Home() {
  const initial = Route.useLoaderData().gua;
  const [spinning, setSpinning] = useState(false);
  const [current, setCurrent] = useState<Hexagram | null>(initial);
  const [shown, setShown] = useState<Array<boolean | null>>(() =>
    initial ? linesTopToBottom(initial) : Array(6).fill(null),
  );
  const [texts, setTexts] = useState<string[]>(() =>
    initial ? textsTopToBottom(initial) : Array(6).fill(""),
  );
  const [status, setStatus] = useState(
    initial ? `第 ${initial.id} 卦 · ${initial.name} ${initial.symbol}` : "六爻尚未落下",
  );
  const [active, setActive] = useState<number | null>(null);
  const resultRef = useRef<HTMLElement>(null);
  const timers = useRef<number[]>([]);

  function clearTimers() {
    timers.current.forEach((id) => {
      window.clearTimeout(id);
      window.clearInterval(id);
    });
    timers.current = [];
  }

  useEffect(() => clearTimers, []);

  function reveal(gua: Hexagram) {
    clearTimers();
    setCurrent(gua);
    setShown(linesTopToBottom(gua));
    setTexts(textsTopToBottom(gua));
    setActive(null);
    setStatus(`第 ${gua.id} 卦 · ${gua.name} ${gua.symbol}`);
    setSpinning(false);
  }

  useEffect(() => {
    if (!current) return;
    resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [current]);

  function spin() {
    if (spinning) return;
    setSpinning(true);
    setCurrent(null);
    setShown(Array<boolean | null>(6).fill(null));
    setTexts(Array(6).fill(""));
    setActive(null);
    setStatus("演算開始");
    const gua = hexagrams[pickIndex()];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      reveal(gua);
      return;
    }
    const target = linesTopToBottom(gua);
    const answer = textsTopToBottom(gua);
    const order = [5, 4, 3, 2, 1, 0];
    const names = ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"];
    clearTimers();
    order.forEach((line, step) => {
      const start = window.setTimeout(() => {
        setStatus(`正在演算${names[step]}`);
        setActive(line);
        let flips = 0;
        const flip = window.setInterval(() => {
          flips += 1;
          const done = flips >= 5;
          setShown((prev) => {
            const next = [...prev];
            next[line] = done ? target[line] : Math.random() < 0.5;
            return next;
          });
          if (!done) return;
          window.clearInterval(flip);
          setTexts((prev) => {
            const next = [...prev];
            next[line] = answer[line];
            return next;
          });
          if (step === 5) {
            setActive(null);
            setCurrent(gua);
            setStatus(`第 ${gua.id} 卦 · ${gua.name} ${gua.symbol}`);
            setSpinning(false);
          }
        }, 90);
        timers.current.push(flip);
      }, step * 720);
      timers.current.push(start);
    });
  }

  function openGua(index: number) {
    if (spinning) return;
    reveal(hexagrams[index]);
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 py-6">
      <header className="mb-5 text-center">
        <p className="text-sm tracking-widest text-primary">周易</p>
        <h1 className="mt-2 text-3xl font-medium text-fg">六爻轉盤</h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
          由上到下六爻：最上是上爻，最下是初爻。
        </p>
        <p className="mt-2 text-sm text-primary">莫問靈不靈，逢時掛自明</p>
      </header>

      <form action="/" method="get" className="mb-5">
        <input type="hidden" name="cast" value="1" />
        <button
          type="submit"
          className="min-h-11 rounded-full bg-primary px-10 py-3 text-base font-medium text-bg"
        >
          演算開始
        </button>
      </form>

      <section ref={resultRef} className="w-full scroll-mt-4 rounded-card border border-primary/40 bg-surface p-5">
        <h2 className="mb-4 text-center text-xl text-primary">{status}</h2>
        <GuaLines lines={shown} texts={texts} active={active} />
        {current ? <Reading gua={current} /> : null}
      </section>

      <details className="mt-8 w-full">
        <summary className="cursor-pointer text-sm text-primary">六十四卦目錄</summary>
        <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8">
          {hexagrams.map((gua, index) => (
            <button
              key={gua.id}
              type="button"
              disabled={spinning}
              onClick={() => openGua(index)}
              className="min-h-11 rounded-lg border border-primary/30 bg-surface px-1 py-2 text-xs text-fg disabled:opacity-50"
            >
              <span className="block text-base leading-none">{gua.symbol}</span>
              {gua.name}
            </button>
          ))}
        </div>
      </details>
    </main>
  );
}

function Reading({ gua }: { gua: Hexagram }) {
  return (
    <div className="mt-6 border-t border-primary/30 pt-4">
      <p className="text-center leading-relaxed text-fg">
        {gua.name}卦　上卦{gua.upper}，下卦{gua.lower}
      </p>
      <Block label="方位（上卦，後天八卦）">{gua.direction}</Block>
      <Block label="卦辭">{gua.judgment}</Block>
      <Block label="彖曰">{gua.tuan}</Block>
      <Block label="象曰">{gua.xiang}</Block>
      <Block label="白話文">{gua.plain}</Block>
      {gua.extra ? <Block label="用爻">{gua.extra}</Block> : null}
    </div>
  );
}

function Block({ label, children }: { label: string; children: string }) {
  return (
    <div className="mt-4">
      <p className="text-xs tracking-widest text-muted">{label}</p>
      <p className="mt-1 leading-relaxed text-fg">{children}</p>
    </div>
  );
}
