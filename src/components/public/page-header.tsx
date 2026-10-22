/** Cabeçalho simples das páginas institucionais. */
export function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <section className="border-b bg-accent/50">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        {description ? <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{description}</p> : null}
      </div>
    </section>
  );
}
