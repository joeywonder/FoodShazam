import { Header } from "./header";

const link = "font-semibold text-leaf underline underline-offset-4";

/** Links a reader away from the app. */
export function OutsideLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={link}>
      {children}
    </a>
  );
}

export function TextPage({
  title,
  sections,
}: {
  title: string;
  sections: { heading: string; body: React.ReactNode }[];
}) {
  return (
    <>
      <div className="bg-plantain pb-6">
        <Header back={{ href: "/", label: "Home" }} />
        <h1 className="mx-auto w-full max-w-xl px-5 pt-3 font-display text-2xl font-extrabold">
          {title}
        </h1>
      </div>
      <main className="mx-auto grid w-full max-w-xl flex-1 content-start gap-6 px-5 py-7">
        {sections.map(({ heading, body }) => (
          <section key={heading}>
            <h2 className="text-lg font-bold">{heading}</h2>
            <p className="mt-1">{body}</p>
          </section>
        ))}
      </main>
    </>
  );
}
