/** Cabeçalho das páginas institucionais (mesma linguagem visual do hero da página inicial). */
export function PageHeader({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) {
  return (
    <section className="relative overflow-hidden border-b">
      <div aria-hidden className="absolute inset-0 bg-dots [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <div aria-hidden className="absolute -top-32 -right-24 size-96 rounded-full bg-primary/15 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:py-20">
        {eyebrow ? <p className="text-sm font-semibold tracking-wide text-brand-blue uppercase">{eyebrow}</p> : null}
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">{title}</h1>
        {description ? <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{description}</p> : null}
      </div>
    </section>
  );
}
