import { useState } from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';

interface WelcomeCoverProps {
  onSignIn: () => Promise<void>;
  signingIn: boolean;
  error: string | null;
}

export function WelcomeCover({ onSignIn, signingIn, error }: WelcomeCoverProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 md:px-10 h-16 flex items-center justify-between gap-8 border-b border-paper-rule-soft">
        <span className="font-display text-2xl font-medium tracking-tight text-ink whitespace-nowrap shrink-0">
          Ritim
        </span>
        <nav aria-label="Ana bilgi" className="hidden md:flex items-center gap-7 text-sm text-ink-secondary">
          <a href="#ozellikler" className="hover:text-ink transition-colors whitespace-nowrap shrink-0">
            Ajanda düzeni
          </a>
          <a href="#degerlendirme" className="hover:text-ink transition-colors whitespace-nowrap shrink-0">
            Haftalık rapor
          </a>
          <a href="#senkron" className="hover:text-ink transition-colors whitespace-nowrap shrink-0">
            Bulut kaydı
          </a>
        </nav>
        <button
          type="button"
          onClick={onSignIn}
          disabled={signingIn}
          className="px-4 py-2 bg-forest text-white text-sm font-medium rounded-md hover:bg-forest-hover disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
        >
          {signingIn ? 'Giriş yapılıyor…' : 'Giriş yap'}
        </button>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 md:px-10 py-10 md:py-16 flex flex-col justify-center">
        <section className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5 flex flex-col">
            <p className="text-xs font-mono text-ink-muted mb-5">
              Kişisel alışkanlık ajandası
            </p>
            <h1 className="font-display text-4xl md:text-5xl leading-[1.08] font-medium text-ink tracking-tight mb-5">
              Günlük rutinleriniz için sakin bir defter
            </h1>
            <p className="text-base text-ink-secondary leading-relaxed max-w-md mb-8">
              Onay kutusu veya sayısal hedeflerle alışkanlıklarınızı takip edin, haftalık
              tutarlılığınızı tek sayfada görün ve her hafta sonunda verilerinize dayalı
              sade bir yapay zeka değerlendirmesi alın.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onSignIn}
                disabled={signingIn}
                className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-6 py-3 bg-forest text-white text-sm font-medium rounded-md hover:bg-forest-hover disabled:opacity-60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest whitespace-nowrap shrink-0"
              >
                <span>{signingIn ? 'Google hesabı bekleniyor…' : 'Google ile giriş yap'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {error ? (
              <p
                role="alert"
                className="mt-5 text-sm text-rust bg-rust-tint border border-rust/20 px-4 py-3 rounded-md max-w-md"
              >
                {error}
              </p>
            ) : null}
          </div>

          <div className="lg:col-span-7 flex flex-col">
            <figure className="relative aspect-[16/10] w-full overflow-hidden border border-paper-rule bg-paper-soft">
              {!imageFailed ? (
                <img
                  src="/src/assets/images/weekly_review_still_1798480969243.jpg"
                  alt="Doğal ışık altında keten ciltli ajandalar, pirinç ataş ve koyu yeşil mürekkep şişesi"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-10 bg-paper-soft text-center">
                  <BookOpen className="w-10 h-10 text-forest mb-4" aria-hidden="true" />
                  <p className="font-display text-2xl text-ink mb-2">Ritim Ajandası</p>
                  <p className="text-sm text-ink-secondary max-w-xs">
                    Sabah, öğlen ve akşam rutinlerinizi sakin bir düzende takip edin.
                  </p>
                </div>
              )}
            </figure>
            <figcaption className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-ink-muted">
              <span>Defter düzeninde alışkanlık takibi</span>
              <span className="font-mono whitespace-nowrap">Pazartesi – Pazar</span>
            </figcaption>
          </div>
        </section>

        <section className="mt-12 md:mt-14 pt-8 border-t border-paper-rule grid sm:grid-cols-3 gap-8">
          <div id="ozellikler">
            <p className="font-mono text-xs text-ink-muted mb-1.5">01. Takip</p>
            <p className="text-base font-medium text-ink mb-1">Çift kayıt yöntemi</p>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Tek tıkla onay ya da su, okuma ve süre için adım adım sayısal hedefler.
            </p>
          </div>
          <div id="degerlendirme">
            <p className="font-mono text-xs text-ink-muted mb-1.5">02. Analiz</p>
            <p className="text-base font-medium text-ink mb-1">Haftalık fasikül</p>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Gerçek kayıtlarınıza dayalı, sade ve yargılamayan Türkçe AI değerlendirmesi.
            </p>
          </div>
          <div id="senkron">
            <p className="font-mono text-xs text-ink-muted mb-1.5">03. Saklama</p>
            <p className="text-base font-medium text-ink mb-1">Size özel bulut</p>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Alışkanlıklarınız ve geçmiş notlarınız yalnızca kendi hesabınızla senkronize olur.
            </p>
          </div>
        </section>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-6 md:px-10 py-5 border-t border-paper-rule-soft flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ink-muted">
        <span>Ritim</span>
        <span>Sakin alışkanlıklar, kalıcı tutarlılık.</span>
      </footer>
    </div>
  );
}
