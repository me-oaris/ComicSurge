import Link from 'next/link';

export default function SiteFooter() {
  return (
    <footer className="cs-main-shell border-t border-neutral-200/70 dark:border-neutral-800/70 bg-white/60 dark:bg-[#09090b] mt-16">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-3">
            <h2 className="text-base font-extrabold tracking-tight text-neutral-900 dark:text-white">
              Comic<span className="text-accent-700 dark:text-accent-400">Surge</span>
            </h2>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed max-w-sm">
              Free AI recommendation engine for 115,000+ manga, manhwa, manhua, one-shots &amp; light
              novels. Search by vibe, match a favorite title, or blend multiple stories — no account
              required.
            </p>
          </div>

          <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
            <div className="space-y-1.5">
              <Link
                href="/?origin=Manga"
                className="font-semibold text-neutral-900 dark:text-white hover:text-accent-700 dark:hover:text-accent-400 transition-colors"
              >
                Manga
              </Link>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                Japanese black-and-white comics read right to left across every genre.
              </p>
            </div>
            <div className="space-y-1.5">
              <Link
                href="/?origin=Manhwa"
                className="font-semibold text-neutral-900 dark:text-white hover:text-accent-700 dark:hover:text-accent-400 transition-colors"
              >
                Manhwa
              </Link>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                Korean full-color vertical-scroll webtoons built for effortless phone reading.
              </p>
            </div>
            <div className="space-y-1.5">
              <Link
                href="/?origin=Manhua"
                className="font-semibold text-neutral-900 dark:text-white hover:text-accent-700 dark:hover:text-accent-400 transition-colors"
              >
                Manhua
              </Link>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                Chinese full-color comics known for martial arts, cultivation &amp; epic fantasy.
              </p>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-neutral-200/70 dark:border-neutral-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-neutral-500 dark:text-neutral-400">
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/" className="hover:text-neutral-900 dark:hover:text-accent-400 transition-colors">
              Search
            </Link>
            <Link href="/?mode=similar" className="hover:text-neutral-900 dark:hover:text-accent-400 transition-colors">
              Find Similar
            </Link>
            <Link href="/?mode=blend" className="hover:text-neutral-900 dark:hover:text-accent-400 transition-colors">
              Mix &amp; Match
            </Link>
            <a href="/sitemap.xml" className="hover:text-neutral-900 dark:hover:text-accent-400 transition-colors">
              Sitemap
            </a>
            <a href="/llms.txt" className="hover:text-neutral-900 dark:hover:text-accent-400 transition-colors">
              LLMs.txt
            </a>
          </nav>
          <p>Discovery catalog powered by AniList metadata &amp; hybrid semantic search.</p>
        </div>
      </div>
    </footer>
  );
}
