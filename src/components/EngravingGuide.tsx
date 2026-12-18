const ENGRAVING_TYPES = [
  {
    index: '01.',
    title: 'Nome & Tipografia',
    detail:
      'Gravação a laser de fibra que remove apenas a camada externa de pintura, revelando o aço inox polido abaixo. Não descasca e não apaga com lavagens.',
    note: 'Incluso no valor base · Fonte clássica ou moderna',
  },
  {
    index: '02.',
    title: 'Escudo & Brasão',
    detail:
      'Traço nítido para emblemas esportivos, brasões de família, profissões ou clubes. Mantemos fidelidade nos contornos mesmo em peças curvas.',
    note: 'Incluso no valor base · Envio da arte pelo WhatsApp',
  },
  {
    index: '03.',
    title: 'Desenho & Logo Corporativo',
    detail:
      'Ideal para brindes empresariais, eventos e lotes promocionais. Trabalhamos com arquivos vetoriais ou convertemos sua imagem na bancada.',
    note: 'Incluso no valor base · Consulte lotes acima de 15 un.',
  },
  {
    index: '04.',
    title: 'Foto HD & Gravação 360°',
    detail:
      'Retratos em micro-retícula fotográfica ou arte contínua aplicada por eixo rotativo ao redor de toda a circunferência do copo ou garrafa.',
    note: 'Adicional de R$ 15,00 (Foto) ou R$ 25,00 (360°)',
  },
];

interface EngravingGuideProps {
  onOpenConsultant: () => void;
}

export function EngravingGuide({ onOpenConsultant }: EngravingGuideProps) {
  return (
    <section
      id="gravacao"
      className="py-12 sm:py-16 lg:py-20 border-t border-[#E6E2DA]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-5 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <p className="text-xs font-semibold tracking-wide text-[#A86434]">
              Personalização Permanente
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#141413] leading-tight">
              Tipos de gravação a laser oferecidos na bancada
            </h2>
            <p className="text-sm sm:text-base text-[#5C5953] leading-relaxed">
              Cada peça é gravada sob demanda com laser de fibra industrial, garantindo contraste metálico definitivo sem adesivos ou tintas superficiais.
            </p>
          </div>

          <div className="rounded-xl overflow-hidden border border-[#E6E2DA] bg-[#F2F0EC] aspect-[4/3]">
            <img
              src="/src/assets/images/engraving_laser_showcase_1794542957282.jpg"
              alt="Detalhe macro de gravação a laser em copo térmico fosco"
              loading="lazy"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <div>
            <button
              type="button"
              onClick={onOpenConsultant}
              className="w-full sm:w-auto px-5 py-3 rounded-lg bg-[#141413] hover:bg-[#2A2A28] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              Tirar dúvidas com Consultor IA
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6 content-start">
          {ENGRAVING_TYPES.map((item) => (
            <div
              key={item.index}
              className="bg-white border border-[#E6E2DA] rounded-xl p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <h3 className="text-lg font-semibold text-[#141413]">
                  <span className="font-mono text-[#A86434] mr-2">{item.index}</span>
                  {item.title}
                </h3>
                <p className="text-sm text-[#5C5953] leading-relaxed">
                  {item.detail}
                </p>
              </div>
              <p className="pt-3 border-t border-[#F2F0EC] text-xs font-medium text-[#156145]">
                {item.note}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
