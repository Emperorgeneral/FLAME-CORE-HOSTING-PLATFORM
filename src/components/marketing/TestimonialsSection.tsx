const testimonials = [
  {
    quote: 'Flame Core moved our product from fragmented execution to a polished release rhythm. Strategy, design, engineering, and delivery finally felt aligned.',
    name: 'Ada Okonkwo',
    role: 'Founder, Nova Retail',
  },
  {
    quote: 'What stood out was the standard of execution. The team made our website and internal systems feel premium, fast, and dependable from day one.',
    name: 'Daniel Mensah',
    role: 'COO, Atlas Advisory',
  },
  {
    quote: 'They operate like a serious technical partner, not just an outsourced team. The communication, speed, and finish level were exactly what we needed.',
    name: 'Ifeanyi Nwosu',
    role: 'Director, Crest Holdings',
  },
]

export function TestimonialsSection() {
  return (
    <section id="reviews" className="border-b border-white/[0.04] bg-[radial-gradient(circle_at_top,rgba(255,77,31,0.08),transparent_40%)]">
      <div className="mx-auto max-w-[1440px] px-5 py-28">
        <div className="mb-14 max-w-[760px]">
          <div className="mono mb-4 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#FF4D1F]">// Reviews</div>
          <h2 className="text-[42px] md:text-[56px] font-[700] leading-[0.98] tracking-[-0.03em] text-[#E8E6E3]">
            Trusted by teams that want premium execution, not average delivery.
          </h2>
          <p className="mt-4 text-[16px] leading-[1.6] text-[#A8A29C]">
            We help founders, operators, and growing companies ship high-trust digital products and internal systems with the kind of finish clients immediately notice.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {testimonials.map((item, index) => (
            <article key={item.name} className="rounded-[28px] border border-white/[0.08] bg-[#0a090c] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.2)]">
              <div className="mb-6 flex items-center justify-between">
                <div className="flex gap-1 text-[#FFBD2E]">{Array.from({ length: 5 }).map((_, i) => <span key={i}>★</span>)}</div>
                <span className="mono text-[10px] uppercase tracking-[0.18em] text-[#6B6560]">0{index + 1}</span>
              </div>
              <p className="text-[16px] leading-[1.75] text-[#E8E6E3]">“{item.quote}”</p>
              <div className="mt-8 border-t border-white/[0.06] pt-5">
                <div className="text-[15px] font-semibold text-white">{item.name}</div>
                <div className="mt-1 text-[13px] text-[#A8A29C]">{item.role}</div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
