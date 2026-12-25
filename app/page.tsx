/* eslint-disable react/no-unescaped-entities */

import Link from "next/link";

const services = [
  {
    number: "01",
    title: "Vos contrats",
    description:
      "Retrouvez vos informations d’assurance et consultez vos contrats depuis votre espace personnel.",
  },
  {
    number: "02",
    title: "Vos déclarations",
    description:
      "Accédez au suivi de vos déclarations et de vos demandes.",
  },
  {
    number: "03",
    title: "Vos services",
    description:
      "Découvrez les services et les fonctionnalités proposés dans votre espace GAM.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#F4F6F2] text-[#17251C]">

      {/* Header */}
      <header className="border-b border-[#E1E8E0] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">

          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center bg-[#176B3A] text-sm font-black tracking-tight text-white">
              GAM
            </div>

            <div>
              <p className="text-sm font-bold tracking-wide text-[#174B2D]">
                IMPACT GAM
              </p>
              <p className="text-xs text-[#718075]">
                Espace client
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-3">
            <Link
              href="/login"
              className="px-3 py-2 text-sm font-semibold text-[#287044] transition hover:text-[#174B2D]"
            >
              Se connecter
            </Link>

            <Link
              href="/register"
              className="bg-[#176B3A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#10552D]"
            >
              Créer un compte
            </Link>
          </nav>
        </div>

        <div className="h-1 bg-[#176B3A]" />
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.1fr_0.9fr]">

        <div className="max-w-2xl">

          <div className="mb-6 inline-flex items-center gap-2 border border-[#DCE8D9] bg-[#EAF2E8] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[#24623B]">
            <span className="h-2 w-2 bg-[#77A943]" />
            Votre espace, en toute simplicité
          </div>

          <h1 className="text-4xl font-bold leading-tight tracking-tight text-[#174B2D] sm:text-5xl lg:text-6xl">
            Votre assurance,
            <span className="block text-[#6E9E3E]">
              à portée de main.
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-8 text-[#59685E] sm:text-lg">
            Bienvenue dans votre espace client GAM. Retrouvez vos
            informations, accédez à vos services et gérez vos
            démarches depuis un seul espace.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">

            <Link
              href="/register"
              className="inline-flex items-center justify-center bg-[#176B3A] px-7 py-4 text-sm font-semibold text-white transition hover:bg-[#10552D]"
            >
              Créer mon compte
              <span className="ml-3">→</span>
            </Link>

            <Link
              href="/login"
              className="inline-flex items-center justify-center border border-[#C9D7CA] bg-white px-7 py-4 text-sm font-semibold text-[#287044] transition hover:bg-[#EDF5EC]"
            >
              j'ai déjà un compte
            </Link>

          </div>

          <p className="mt-5 text-xs text-[#89958C]">
            Un espace pensé pour simplifier votre expérience d'assurance.
          </p>
        </div>

        {/* Welcome visual panel */}
        <div className="relative">

          <div className="absolute -right-3 -top-3 h-24 w-24 border-r-4 border-t-4 border-[#E7C85B]" />

          <div className="relative border border-[#DCE4DC] bg-white p-7 shadow-[0_8px_30px_rgba(23,75,45,0.06)] sm:p-10">

            <div className="flex items-center justify-between border-b border-[#E5EBE5] pb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
                  IMPACT GAM
                </p>
                <h2 className="mt-2 text-xl font-bold text-[#174B2D]">
                  Votre espace personnel
                </h2>
              </div>

              <div className="flex h-12 w-12 items-center justify-center bg-[#176B3A] text-sm font-black text-white">
                GAM
              </div>
            </div>

            <div className="space-y-4 py-7">

              <div className="border border-[#E1E9DF] bg-[#F6F9F4] p-4">
                <p className="text-xs font-medium text-[#718075]">
                  Un espace centralisé
                </p>
                <p className="mt-1 text-sm font-semibold text-[#174B2D]">
                  Retrouvez vos informations au même endroit.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="border border-[#E1E9DF] p-4">
                  <div className="mb-3 flex h-9 w-9 items-center justify-center bg-[#EDF5EC] text-lg text-[#287044]">
                    ✓
                  </div>
                  <p className="text-sm font-semibold text-[#26392D]">
                    Contrats
                  </p>
                  <p className="mt-1 text-xs text-[#89958C]">
                    Vos informations
                  </p>
                </div>

                <div className="border border-[#E1E9DF] p-4">
                  <div className="mb-3 flex h-9 w-9 items-center justify-center bg-[#FBF7E7] text-lg text-[#9A7A21]">
                    →
                  </div>
                  <p className="text-sm font-semibold text-[#26392D]">
                    Services
                  </p>
                  <p className="mt-1 text-xs text-[#89958C]">
                    Vos démarches
                  </p>
                </div>
              </div>

            </div>

            <div className="border-l-4 border-[#E7C85B] bg-[#FBF7E7] px-4 py-3">
              <p className="text-sm font-medium text-[#65551D]">
                Votre protection est notre engagement.
              </p>
            </div>

          </div>

          <div className="absolute -bottom-3 -left-3 h-16 w-16 bg-[#E7C85B]/30" />
        </div>
      </section>

      {/* Services */}
      <section className="border-y border-[#E1E8E0] bg-white">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">

          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
              Votre espace GAM
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#174B2D]">
              Tout ce dont vous avez besoin, au même endroit.
            </h2>

            <p className="mt-4 text-sm leading-7 text-[#718075]">
              Un point d'accès unique pour retrouver vos informations
              et découvrir les fonctionnalités de votre espace client.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">

            {services.map((service) => (
              <article
                key={service.number}
                className="border border-[#DCE4DC] bg-[#FAFBF9] p-6 transition hover:border-[#8EAE91]"
              >
                <p className="text-sm font-bold text-[#6E9E3E]">
                  {service.number}
                </p>

                <h3 className="mt-5 text-lg font-bold text-[#174B2D]">
                  {service.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-[#718075]">
                  {service.description}
                </p>

                <div className="mt-6 h-1 w-12 bg-[#E7C85B]" />
              </article>
            ))}

          </div>
        </div>
      </section>

      {/* Call to action */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-7 border border-[#DCE4DC] bg-[#EDF5EC] p-7 sm:p-10 lg:flex-row lg:items-center">

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6D963F]">
              Commencez maintenant
            </p>

            <h2 className="mt-3 text-2xl font-bold text-[#174B2D]">
              Accédez à votre espace GAM.
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#59685E]">
              Créez votre compte ou connectez-vous pour continuer.
            </p>
          </div>

          <Link
            href="/register"
            className="shrink-0 bg-[#176B3A] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#10552D]"
          >
            Rejoindre mon espace →
          </Link>

        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-[#E1E8E0] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 sm:px-8 md:flex-row md:items-center md:justify-between">

          <div>
            <p className="text-sm font-bold tracking-wide text-[#174B2D]">
              IMPACT GAM
            </p>
            <p className="mt-1 text-xs text-[#89958C]">
              Espace client · Prototype
            </p>
          </div>

          <p className="text-xs text-[#89958C]">
            © 2026 Impact GAM. Tous droits réservés.
          </p>


        </div>
      </footer>

    </main>
  );
}
