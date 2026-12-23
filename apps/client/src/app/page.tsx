const Home = () => (
  <main className="mx-auto flex min-h-svh w-full max-w-[1320px] flex-col px-6 py-8 md:px-10">
    <header className="flex items-baseline justify-between border-b border-neutral-300 pb-4">
      <span className="text-[15px] font-semibold tracking-[0.18em]">DATUM</span>
      <span className="font-mono text-xs text-neutral-500">client · phase 0</span>
    </header>

    <section className="flex flex-1 flex-col justify-center py-16">
      <p className="font-mono text-xs uppercase tracking-[0.14em] text-neutral-500">Ground</p>
      <h1 className="mt-3 text-4xl font-semibold leading-[1.05] tracking-tight text-neutral-900 md:text-6xl">
        Client app scaffold
      </h1>
      <p className="mt-5 max-w-[56ch] text-base leading-relaxed text-neutral-600">
        Phase 1 replaces this placeholder with the design system: tokens, fonts and components.
        Search, the property page and the 3D stage follow in Phases 3 and 4.
      </p>
    </section>

    <footer className="flex flex-wrap justify-between gap-2 border-t border-neutral-300 pt-4 font-mono text-xs text-neutral-500">
      <span>docs/proposal/02-phases.md</span>
      <span>Next 16.5.3 · Prisma 7.10.1</span>
    </footer>
  </main>
);

export default Home;
