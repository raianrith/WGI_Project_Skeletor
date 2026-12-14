/** Shared bar-chart scale. Ticks stay on round currency steps. */

export const BAR_WIDTH_RATIO = 0.6;

export function barSlot(index: number, count: number, width: number) {
  const band = count > 0 ? width / count : width;
  const bar = band * BAR_WIDTH_RATIO;
  const x = index * band + (band - bar) / 2;
  const labelX = index * band + band / 2;
  return { band, bar, x, labelX };
}

export function compactCurrency(value: number) {
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    const millions = abs / 1_000_000;
    const text = millions >= 10 || Number.isInteger(millions) ? String(Math.round(millions * 10) / 10).replace(/\.0$/, "") : trimOne(millions);
    return `${sign}$${text}M`;
  }
  if (abs >= 1_000) {
    const thousands = abs / 1_000;
    const text = thousands >= 10 || Number.isInteger(thousands) ? String(Math.round(thousands)).replace(/\.0$/, "") : trimOne(thousands);
    return `${sign}$${text}K`;
  }
  return `${sign}$${Math.round(abs)}`;
}

export function niceTicks(max: number) {
  const peak = Math.max(0, max);
  if (peak === 0) return [0, 1];
  const step = niceStep(peak / 4);
  const ceiling = Math.ceil(peak / step) * step;
  const ticks: number[] = [];
  for (let value = 0; value <= ceiling + step / 1000; value += step) ticks.push(roundMoney(value));
  if (ticks.length > 5) {
    const wider = niceStep(peak / 3);
    const top = Math.ceil(peak / wider) * wider;
    const next: number[] = [];
    for (let value = 0; value <= top + wider / 1000; value += wider) next.push(roundMoney(value));
    return next.slice(0, 5);
  }
  return ticks;
}

function niceStep(rough: number) {
  const exp = Math.floor(Math.log10(rough));
  const fraction = rough / 10 ** exp;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * 10 ** exp;
}

function trimOne(value: number) {
  return (Math.round(value * 10) / 10).toString().replace(/\.0$/, "");
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}
