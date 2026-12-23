const Home = () => (
  <main className="flex min-h-svh flex-1 flex-col px-6 py-8 md:px-10">
    <header className="flex items-baseline justify-between border-b border-neutral-700 pb-4">
      <span className="text-[15px] font-semibold tracking-[0.18em] text-neutral-100">DATUM</span>
      <span className="font-mono text-xs text-neutral-400">dashboard · phase 0</span>
    </header>

    <section className="flex flex-1 flex-col justify-center py-16">
      <p className="font-mono text-xs uppercase tracking-[0.14em] text-neutral-400">Ground</p>
      <h1 className="mt-3 text-4xl font-semibold leading-[1.05] tracking-tight text-neutral-50 md:text-6xl">
        Agency dashboard scaffold
      </h1>
      <p className="mt-5 max-w-[56ch] text-base leading-relaxed text-neutral-300">
        Phase 5 brings sign-in, inventory and the listing editor. Phase 6 adds the model upload
        workflow and the platform admin views.
      </p>
    </section>

    <footer className="flex flex-wrap justify-between gap-2 border-t border-neutral-700 pt-4 font-mono text-xs text-neutral-400">
      <span>docs/proposal/02-phases.md</span>
      <span>Next 16.5.3 · Prisma 7.10.1</span>
    </footer>
  </main>
);

export default Home;
