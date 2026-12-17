import { useState } from 'react';
import {
  Flame,
  Dices,
  Layers,
  Timer,
  HeartCrack,
  ShieldAlert,
  RotateCw,
  ShieldCheck,
} from 'lucide-react';
import { FLASHCARD_TACTICS, type FlashcardItem } from '../data/content';

function TacticIcon({
  name,
  index,
}: {
  name: FlashcardItem['iconName'];
  index: number;
}) {
  const accent = index % 2 === 0 ? 'text-[#60A5FA]' : 'text-[#818CF8]';
  const props = { className: `h-5 w-5 ${accent}`, 'aria-hidden': true as const };
  switch (name) {
    case 'flame':
      return <Flame {...props} />;
    case 'dices':
      return <Dices {...props} />;
    case 'layers':
      return <Layers {...props} />;
    case 'timer':
      return <Timer {...props} />;
    case 'heartCrack':
      return <HeartCrack {...props} />;
    case 'shieldAlert':
      return <ShieldAlert {...props} />;
  }
}

export function FlashcardsSection() {
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});

  const toggleCard = (id: string) => {
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section aria-label="Справочник на тактиките">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {FLASHCARD_TACTICS.map((card, idx) => {
          const isFlipped = Boolean(flippedIds[card.id]);
          const iconBg =
            idx % 2 === 0
              ? 'bg-[#3B82F6]/12 ring-1 ring-[#3B82F6]/25'
              : 'bg-[#6366F1]/12 ring-1 ring-[#6366F1]/25';
          return (
            <div key={card.id} className="perspective-1000 h-[388px]">
              <button
                type="button"
                onClick={() => toggleCard(card.id)}
                aria-pressed={isFlipped}
                aria-label={`${card.title} — ${
                  isFlipped ? 'обърни към предната страна' : 'кликни за декодиране'
                }`}
                className={`transform-style-3d relative h-full w-full cursor-pointer text-left transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3B82F6] ${
                  isFlipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* Front Face (Clean Neutral #121216 + Electric Blue / Indigo Icon) */}
                <div className="backface-hidden absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl bg-[#121216] p-5 ring-1 ring-white/[0.08] transition-colors hover:ring-[#3B82F6]/40">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
                      >
                        <TacticIcon name={card.iconName} index={idx} />
                      </span>
                      <span className="truncate font-mono text-[11px] text-[#A1A1AA]">
                        {card.subtitle}
                      </span>
                    </div>

                    <h2 className="mt-5 text-lg font-bold leading-snug text-[#F4F4F5]">
                      {card.title}
                    </h2>

                    <p className="mt-3 text-sm italic leading-relaxed text-[#A1A1AA]">
                      {card.quote}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/[0.08] pt-3.5 text-xs font-medium text-[#A1A1AA]">
                    <span>Кликни за декодиране</span>
                    <RotateCw className="h-3.5 w-3.5 text-[#3B82F6]" aria-hidden="true" />
                  </div>
                </div>

                {/* Back Face (Light gray explanation + Emerald tinted protection rule) */}
                <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl bg-[#15151B] p-5 ring-1 ring-white/[0.12]">
                  <div className="space-y-3">
                    <h2 className="text-base font-bold leading-snug text-[#F4F4F5]">
                      {card.title}
                    </h2>

                    <p className="text-[13px] leading-relaxed text-[#D4D4D8]">
                      {card.mechanism}
                    </p>

                    <div className="rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 p-3">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#34D399]">
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#10B981]" aria-hidden="true" />
                        <span>Правило за защита</span>
                      </div>
                      <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#F4F4F5]">
                        {card.protectionRule}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/[0.08] pt-3 text-xs font-medium text-[#A1A1AA]">
                    <span>Обърни обратно</span>
                    <RotateCw className="h-3.5 w-3.5 text-[#3B82F6]" aria-hidden="true" />
                  </div>
                </div>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
