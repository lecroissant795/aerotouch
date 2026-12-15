import React from 'react';
import { Gift, Snowflake, ArrowRight, Truck, ShieldCheck, Percent } from 'lucide-react';

interface SeasonalBannerProps {
  onShopSaleClick?: () => void;
  /** Headline discount, e.g. "Up to 60% Off". */
  discountLabel?: string;
}

export const SeasonalBanner: React.FC<SeasonalBannerProps> = ({
  onShopSaleClick,
  discountLabel = 'Up to 60% Off',
}) => {
  return (
    <section
      className="relative flex w-full min-h-[650px] items-center overflow-hidden bg-brand-dark text-white sm:min-h-[650px] lg:min-h-0"
      aria-labelledby="seasonal-banner-heading"
    >
      <img
        src="/images/christmas-hero.webp"
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[50%_75%] max-lg:object-[18%_80%]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent max-lg:bg-brand-dark/30"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-[1600px] 3xl:max-w-[1680px] 4xl:max-w-[1920px] 5xl:max-w-[2240px] 6xl:max-w-[2560px] flex-col items-center gap-10 px-4 py-14 sm:px-6 md:py-20 lg:flex-row lg:items-center lg:justify-between lg:gap-16 lg:px-12 lg:py-24 xl:px-20">
        <div className="min-w-0 flex-1 text-center lg:text-left">
          <div className="mb-6 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
            <span className="inline-flex items-center gap-2 rounded-full border border-sky-200/30 bg-gradient-to-r from-sky-300/20 via-cyan-400/15 to-blue-600/25 px-3.5 py-1.5 text-[10px] font-black uppercase tracking-[0.28em] text-sky-50 backdrop-blur-sm">
              <Snowflake className="h-3.5 w-3.5 text-sky-200" aria-hidden />
              Christmas Sale
            </span>
            <span className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.28em] text-brand-lime">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-lime" aria-hidden />
              Live now · Ends Dec 27
            </span>
          </div>

          <h2
            id="seasonal-banner-heading"
            className="mb-5 text-4xl font-black uppercase leading-[0.95] tracking-tighter text-sky-100 sm:text-5xl md:text-6xl lg:text-[5rem] xl:text-[5.5rem]"
          >
            Christmas
            <br className="hidden sm:block" />{' '}
            <span className="bg-gradient-to-r from-sky-300 via-cyan-300 to-blue-400 bg-clip-text text-transparent">
              gifting.
            </span>
          </h2>

          <p className="mx-auto mb-8 max-w-xl text-base font-medium leading-relaxed text-slate-300 sm:text-lg lg:mx-0">
            Give the gift of comfort—save{' '}
            <span className="font-bold text-white">{discountLabel.toLowerCase()}</span> on performance insoles with
            holiday bundle pricing on best sellers. Perfect for everyone on your list.
          </p>

          <div className="flex justify-center lg:justify-start">
            <button
              type="button"
              onClick={() => onShopSaleClick?.()}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-lime px-8 py-4 text-sm font-black uppercase tracking-widest text-brand-dark shadow-[0_0_30px_rgba(193,241,29,0.35)] transition-all duration-300 hover:scale-[1.03] hover:bg-white sm:w-auto sm:px-10"
            >
              Shop gifts
              <ArrowRight
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden
              />
            </button>
          </div>
        </div>

        <div className="hidden w-full max-w-md flex-shrink-0 lg:block lg:max-w-sm xl:max-w-md">
          <div className="relative">
            <div
              aria-hidden
              className="absolute -inset-1 rounded-3xl bg-gradient-to-br from-sky-300/45 via-cyan-400/30 to-blue-600/40 blur-md"
            />
            <div className="relative rounded-3xl border border-sky-200/20 bg-gradient-to-br from-sky-300/[0.10] via-cyan-400/[0.05] to-blue-600/[0.12] p-6 backdrop-blur-md sm:p-8">
              <div className="mb-6 flex items-baseline justify-between gap-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.28em] text-sky-200">Christmas savings</p>
                  <p className="mt-2 text-4xl font-black leading-none tracking-tight text-white sm:text-5xl">
                    {discountLabel}
                  </p>
                </div>
                <Gift className="h-10 w-10 flex-shrink-0 text-brand-lime" strokeWidth={1.5} aria-hidden />
              </div>

              <ul className="space-y-3 border-t border-white/10 pt-5">
                {[
                  { icon: Percent, text: 'Huge Discounts' },
                  { icon: Truck, text: 'Free Shipping' },
                  { icon: ShieldCheck, text: '60-Day Comfort Guarantee' },
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-white/10">
                      <item.icon className="h-3.5 w-3.5 text-brand-lime" aria-hidden />
                    </span>
                    <span className="text-sm font-medium text-slate-200">{item.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
