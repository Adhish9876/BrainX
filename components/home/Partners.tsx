'use client';

import { Plus } from 'lucide-react';
import Reveal from './Reveal';
import SectionHead from './SectionHead';
import type { Partner } from '@/lib/types';

/** "# Model · Funded by …" in the description becomes the model name and the funding line; the rest are specs. */
function parse(description: string) {
  const lines = description
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const caption = lines.find((l) => l.startsWith('# '))?.slice(2) ?? '';
  const [model, ...rest] = caption.split(' · ');
  return { model: model?.trim() ?? '', funding: rest.join(' · ').trim(), specs: lines.filter((l) => !l.startsWith('# ')) };
}

/** The three numbers people compare EEG systems by, read out of the spec lines when they are there. */
function headline(specs: string[]) {
  const tests: [RegExp, string][] = [
    [/(\d+)[-\s]?channel/i, 'channels'],
    [/(\d+)[-\s]?bit/i, 'bit'],
    [/(\d+(?:\.\d+)?)\s?kHz/i, 'kHz'],
  ];
  return tests.flatMap(([re, unit]) => {
    for (const s of specs) {
      const m = re.exec(s);
      if (m) return [{ value: m[1], unit }];
    }
    return [];
  });
}

function Instrument({ partner, index }: { partner: Partner; index: number }) {
  const { model, funding, specs } = parse(partner.description || '');
  const numbers = headline(specs);
  return (
    <article className="flex h-full flex-col bg-white text-[#15171c]">
      <div className="relative grid aspect-[16/10] place-items-center overflow-hidden bg-[radial-gradient(circle_at_50%_45%,#ffffff_0%,#eef1f5_70%,#e2e6ec_100%)]">
        {partner.product ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={partner.product}
            alt={partner.productName || `${partner.name} equipment`}
            loading="lazy"
            draggable={false}
            className="max-h-[80%] w-auto max-w-[78%] object-contain mix-blend-multiply"
          />
        ) : null}
        {partner.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={partner.logo} alt="" aria-hidden="true" draggable={false} className="absolute bottom-4 left-5 h-6 w-auto max-w-[9rem] object-contain" />
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-6 sm:p-8">
        <p className="text-[0.9rem] text-[#6b7280]">
          {partner.name}
          {model ? ` · ${model}` : ''}
        </p>
        <h3 className="mt-2 text-[1.45rem] font-semibold leading-[1.2] tracking-[-0.02em] sm:text-[1.6rem]">{partner.productName || partner.name}</h3>

        {numbers.length ? (
          <dl className="mt-6 grid grid-cols-3 border-y border-[#15171c]/12">
            {numbers.map((n, i) => (
              <div key={n.unit} className={`py-4 ${i ? 'border-l border-[#15171c]/15 pl-4' : ''}`}>
                <dt className="sr-only">{n.unit}</dt>
                <dd>
                  <span className="text-[2rem] font-semibold leading-none tracking-[-0.03em] sm:text-[2.2rem]">{n.value}</span>
                  <span className="ml-1.5 text-[0.85rem] text-[#6b7280]">{n.unit}</span>
                </dd>
              </div>
            ))}
          </dl>
        ) : null}

        {specs.length || funding ? (
          <details className="group mt-5">
            <summary className="flex cursor-pointer list-none items-center justify-between text-[0.92rem] font-medium text-[#15171c]/80 hover:text-[#15171c] [&::-webkit-details-marker]:hidden">
              Full specifications
              <Plus className="h-4 w-4 transition-transform duration-300 group-open:rotate-45" aria-hidden />
            </summary>
            <ul className="mt-4 grid gap-x-8 gap-y-2 text-[0.9rem] leading-snug text-[#424245] sm:grid-cols-2">
              {specs.map((s) => (
                <li key={s} className="flex gap-2.5">
                  <span aria-hidden="true" className="mt-[0.6em] h-1 w-1 shrink-0 rounded-full bg-[#9ca3af]" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
            {funding ? <p className="mt-4 text-[0.85rem] text-[#5b616e]">{funding}</p> : null}
          </details>
        ) : null}
      </div>
    </article>
  );
}

export default function Partners({ partners }: { partners: Partner[] }) {
  const items = partners.filter((p) => p.name || p.logo || p.product);
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="partners-heading" className="bg-[#111318] text-white">
      <div className="mx-auto w-full max-w-[92rem] px-5 pb-20 pt-12 sm:px-8 md:pb-24 md:pt-14 lg:px-12">
        <SectionHead tone="dark" label="Equipment" id="partners-heading" title="What we record with." />
        <div className={`mt-14 grid gap-x-14 gap-y-16 ${items.length > 1 ? 'lg:grid-cols-2' : ''}`}>
          {items.map((partner, i) => (
            <Reveal key={`${partner.name}-${i}`} y={24} delay={i * 0.08} className="h-full">
              <Instrument partner={partner} index={i} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
