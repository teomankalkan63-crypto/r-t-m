import { useState } from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import type { LanguageCode } from '../types';

interface WelcomeCoverProps {
  language: LanguageCode;
  onSignIn: () => Promise<void>;
  signingIn: boolean;
  error: string | null;
}

interface WelcomeCopy {
  navLayout: string;
  navReport: string;
  navCloud: string;
  signIn: string;
  signingIn: string;
  kicker: string;
  headline: string;
  subtitle: string;
  cta: string;
  ctaLoading: string;
  captionLeft: string;
  captionRight: string;
  f1Tag: string;
  f1Title: string;
  f1Desc: string;
  f2Tag: string;
  f2Title: string;
  f2Desc: string;
  f3Tag: string;
  f3Title: string;
  f3Desc: string;
  footerTagline: string;
}

const WELCOME_COPY: Record<LanguageCode, WelcomeCopy> = {
  tr: {
    navLayout: 'Ajanda düzeni',
    navReport: 'Haftalık rapor',
    navCloud: 'Bulut kaydı',
    signIn: 'Giriş yap',
    signingIn: 'Giriş yapılıyor…',
    kicker: 'Kişisel alışkanlık ajandası',
    headline: 'Günlük rutinleriniz için sakin bir defter',
    subtitle: 'Onay kutusu veya sayısal hedeflerle alışkanlıklarınızı takip edin, haftalık tutarlılığınızı tek sayfada görün ve her dönem sonunda verilerinize dayalı sade bir değerlendirme alın.',
    cta: 'Google ile giriş yap',
    ctaLoading: 'Google hesabı bekleniyor…',
    captionLeft: 'Defter düzeninde alışkanlık takibi',
    captionRight: 'Pazartesi – Pazar',
    f1Tag: '01. Takip',
    f1Title: 'Çift kayıt yöntemi',
    f1Desc: 'Tek tıkla onay ya da su, okuma ve süre için adım adım sayısal hedefler.',
    f2Tag: '02. Analiz',
    f2Title: 'Dönemlik rapor',
    f2Desc: 'Gerçek kayıtlarınıza dayalı, sade ve yargılamayan değerlendirmeler.',
    f3Tag: '03. Saklama',
    f3Title: 'Size özel bulut',
    f3Desc: 'Alışkanlıklarınız ve geçmiş notlarınız yalnızca kendi hesabınızla senkronize olur.',
    footerTagline: 'Sakin alışkanlıklar, kalıcı tutarlılık.',
  },
  en: {
    navLayout: 'Journal layout',
    navReport: 'Reports',
    navCloud: 'Cloud sync',
    signIn: 'Sign in',
    signingIn: 'Signing in…',
    kicker: 'Personal habit journal',
    headline: 'A calm notebook for your daily routines',
    subtitle: 'Track habits with checkboxes or numeric goals, see your weekly consistency on one page, and receive clear period reviews grounded in your own logs.',
    cta: 'Sign in with Google',
    ctaLoading: 'Waiting for Google…',
    captionLeft: 'Notebook-style habit tracking',
    captionRight: 'Monday – Sunday',
    f1Tag: '01. Track',
    f1Title: 'Dual tracking',
    f1Desc: 'One-tap checkboxes or step-by-step numeric goals for water, reading, and time.',
    f2Tag: '02. Review',
    f2Title: 'Period report',
    f2Desc: 'Clear, non-judgmental reflections based on your real habit history.',
    f3Tag: '03. Sync',
    f3Title: 'Private cloud',
    f3Desc: 'Your habits and notes sync exclusively with your own account.',
    footerTagline: 'Calm habits, lasting consistency.',
  },
  es: {
    navLayout: 'Agenda',
    navReport: 'Informes',
    navCloud: 'Nube',
    signIn: 'Iniciar sesión',
    signingIn: 'Entrando…',
    kicker: 'Diario personal de hábitos',
    headline: 'Un cuaderno sereno para tus rutinas diarias',
    subtitle: 'Registra hábitos con casillas o metas numéricas, visualiza tu constancia semanal y obtén resúmenes claros de cada período.',
    cta: 'Entrar con Google',
    ctaLoading: 'Esperando a Google…',
    captionLeft: 'Seguimiento en formato de cuaderno',
    captionRight: 'Lunes – Domingo',
    f1Tag: '01. Seguimiento',
    f1Title: 'Doble registro',
    f1Desc: 'Casillas simples o metas numéricas paso a paso para agua, lectura y tiempo.',
    f2Tag: '02. Revisión',
    f2Title: 'Informe periódico',
    f2Desc: 'Análisis claros y amables basados en tus datos reales.',
    f3Tag: '03. Nube',
    f3Title: 'Espacio privado',
    f3Desc: 'Tus hábitos y notas se sincronizan únicamente con tu cuenta.',
    footerTagline: 'Hábitos tranquilos, constancia duradera.',
  },
  fr: {
    navLayout: 'Journal',
    navReport: 'Rapports',
    navCloud: 'Cloud',
    signIn: 'Connexion',
    signingIn: 'Connexion…',
    kicker: 'Journal personnel d’habitudes',
    headline: 'Un carnet apaisé pour vos routines quotidiennes',
    subtitle: 'Suivez vos habitudes par cases ou objectifs chiffrés, observez votre régularité hebdomadaire et générez des bilans clairs.',
    cta: 'Continuer avec Google',
    ctaLoading: 'En attente de Google…',
    captionLeft: 'Suivi au format carnet',
    captionRight: 'Lundi – Dimanche',
    f1Tag: '01. Suivi',
    f1Title: 'Double méthode',
    f1Desc: 'Cases à cocher ou objectifs numériques progressifs pour l’eau, la lecture ou la durée.',
    f2Tag: '02. Analyse',
    f2Title: 'Bilan périodique',
    f2Desc: 'Des synthèses simples et bienveillantes fondées sur vos vrais progrès.',
    f3Tag: '03. Cloud',
    f3Title: 'Espace privé',
    f3Desc: 'Vos habitudes et notes restent synchronisées uniquement avec votre compte.',
    footerTagline: 'Habitudes sereines, constance durable.',
  },
  de: {
    navLayout: 'Aufbau',
    navReport: 'Berichte',
    navCloud: 'Cloud',
    signIn: 'Anmelden',
    signingIn: 'Anmeldung…',
    kicker: 'Persönliches Gewohnheitsbuch',
    headline: 'Ein ruhiges Notizbuch für deinen Alltag',
    subtitle: 'Verfolge Gewohnheiten per Häkchen oder Zahlenziel, sieh deine Wochenkonstanz auf einen Blick und erhalte klare Auswertungen.',
    cta: 'Mit Google anmelden',
    ctaLoading: 'Warte auf Google…',
    captionLeft: 'Gewohnheiten im Notizbuch-Stil',
    captionRight: 'Montag – Sonntag',
    f1Tag: '01. Erfassen',
    f1Title: 'Zwei Methoden',
    f1Desc: 'Einfache Häkchen oder schrittweise Zahlenziele für Wasser, Lesen und Zeit.',
    f2Tag: '02. Auswertung',
    f2Title: 'Periodenbericht',
    f2Desc: 'Sachliche, freundliche Rückblicke auf Basis deiner echten Einträge.',
    f3Tag: '03. Cloud',
    f3Title: 'Privat gesichert',
    f3Desc: 'Deine Gewohnheiten und Notizen bleiben ausschließlich in deinem Konto.',
    footerTagline: 'Ruhige Gewohnheiten, beständiger Fortschritt.',
  },
  pt: {
    navLayout: 'Agenda',
    navReport: 'Relatórios',
    navCloud: 'Nuvem',
    signIn: 'Entrar',
    signingIn: 'Entrando…',
    kicker: 'Diário pessoal de hábitos',
    headline: 'Um caderno calmo para suas rotinas diárias',
    subtitle: 'Acompanhe hábitos com caixas ou metas numéricas, veja sua constância semanal em uma página e receba relatórios claros.',
    cta: 'Entrar com Google',
    ctaLoading: 'Aguardando Google…',
    captionLeft: 'Acompanhamento em estilo caderno',
    captionRight: 'Segunda – Domingo',
    f1Tag: '01. Registro',
    f1Title: 'Duplo método',
    f1Desc: 'Marcação simples ou metas numéricas passo a passo para água, leitura e tempo.',
    f2Tag: '02. Análise',
    f2Title: 'Relatório periódico',
    f2Desc: 'Reflexões claras e gentis baseadas nos seus registros reais.',
    f3Tag: '03. Nuvem',
    f3Title: 'Espaço privado',
    f3Desc: 'Seus hábitos e notas sincronizam apenas com a sua conta.',
    footerTagline: 'Hábitos calmos, consistência duradoura.',
  },
  ru: {
    navLayout: 'Дневник',
    navReport: 'Отчёты',
    navCloud: 'Облако',
    signIn: 'Войти',
    signingIn: 'Вход…',
    kicker: 'Личный дневник привычек',
    headline: 'Спокойная тетрадь для ежедневных ритуалов',
    subtitle: 'Отмечайте привычки галочками или числовыми целями, следите за стабильностью за неделю и получайте понятные итоги.',
    cta: 'Войти через Google',
    ctaLoading: 'Ожидание Google…',
    captionLeft: 'Формат бумажного дневника',
    captionRight: 'Пн – Вс',
    f1Tag: '01. Учёт',
    f1Title: 'Два режима',
    f1Desc: 'Простая отметка или пошаговые числовые цели для воды, чтения и времени.',
    f2Tag: '02. Анализ',
    f2Title: 'Отчёт за период',
    f2Desc: 'Спокойные выводы на основе ваших реальных записей.',
    f3Tag: '03. Облако',
    f3Title: 'Личное хранилище',
    f3Desc: 'Ваши привычки и заметки синхронизируются только с вашим аккаунтом.',
    footerTagline: 'Спокойные привычки, устойчивый ритм.',
  },
  ar: {
    navLayout: 'الدفتر',
    navReport: 'التقارير',
    navCloud: 'السحابة',
    signIn: 'دخول',
    signingIn: 'جاري الدخول…',
    kicker: 'دفتر العادات الشخصي',
    headline: 'دفتر هادئ لروتينك اليومي',
    subtitle: 'تابع عاداتك بمربعات الاختيار أو الأهداف الرقمية، وشاهد انتظامك الأسبوعي في صفحة واحدة مع تقارير واضحة.',
    cta: 'الدخول بحساب Google',
    ctaLoading: 'بانتظار Google…',
    captionLeft: 'تتبع العادات بأسلوب الدفتر',
    captionRight: 'الإثنين – الأحد',
    f1Tag: '01. متابعة',
    f1Title: 'طريقتان للتسجيل',
    f1Desc: 'مربع اختيار بسيط أو أهداف رقمية للماء والقراءة والوقت.',
    f2Tag: '02. مراجعة',
    f2Title: 'تقرير دوري',
    f2Desc: 'ملخصات واضحة ولطيفة مبنية على سجلاتك الفعلية.',
    f3Tag: '03. مزامنة',
    f3Title: 'سحابة خاصة',
    f3Desc: 'تتم مزامنة عاداتك وملاحظاتك مع حسابك فقط.',
    footerTagline: 'عادات هادئة، ثبات دائم.',
  },
  zh: {
    navLayout: '手账布局',
    navReport: '周期报告',
    navCloud: '云端同步',
    signIn: '登录',
    signingIn: '正在登录…',
    kicker: '个人习惯手账',
    headline: '为每日日常准备的安静笔记本',
    subtitle: '通过勾选或数值目标记录习惯，在一页中查看每周坚持情况，并生成基于真实记录的清晰复盘。',
    cta: '使用 Google 登录',
    ctaLoading: '正在等待 Google…',
    captionLeft: '手账式习惯记录',
    captionRight: '周一 – 周日',
    f1Tag: '01. 记录',
    f1Title: '双重追踪方式',
    f1Desc: '一键勾选，或为饮水、阅读与时长设置分步数值目标。',
    f2Tag: '02. 复盘',
    f2Title: '周期总结',
    f2Desc: '基于真实数据的简洁、温和的阶段性回顾。',
    f3Tag: '03. 同步',
    f3Title: '私密云端',
    f3Desc: '你的习惯与笔记仅与你自己的账户同步。',
    footerTagline: '从容习惯，长久坚持。',
  },
  ja: {
    navLayout: 'ノート構成',
    navReport: 'レポート',
    navCloud: 'クラウド',
    signIn: 'ログイン',
    signingIn: 'ログイン中…',
    kicker: 'パーソナル習慣ノート',
    headline: '毎日のルーティンのための静かな一冊',
    subtitle: 'チェックまたは数値目標で習慣を記録し、週間の継続状況を一画面で確認して、記録に基づいた明確な振り返りを受け取れます。',
    cta: 'Google でログイン',
    ctaLoading: 'Google を待っています…',
    captionLeft: 'ノート形式の習慣トラッキング',
    captionRight: '月曜日 – 日曜日',
    f1Tag: '01. 記録',
    f1Title: '2つの記録方式',
    f1Desc: 'ワンタップのチェックや、水分・読書・時間のステップ数値目標。',
    f2Tag: '02. 分析',
    f2Title: '期間レポート',
    f2Desc: '実際の記録に基づく、穏やかでわかりやすい振り返り。',
    f3Tag: '03. 同期',
    f3Title: 'プライベート保存',
    f3Desc: '習慣とメモはご自身のアカウントのみに同期されます。',
    footerTagline: '穏やかな習慣、確かな継続。',
  },
  hi: {
    navLayout: 'डायरी रूप',
    navReport: 'रिपोर्ट',
    navCloud: 'क्लाउड',
    signIn: 'साइन इन',
    signingIn: 'साइन इन हो रहा है…',
    kicker: 'निजी आदत डायरी',
    headline: 'आपकी दैनिक दिनचर्या के लिए एक शांत डायरी',
    subtitle: 'चेकबॉक्स या संख्यात्मक लक्ष्यों के साथ आदतों को ट्रैक करें, साप्ताहिक निरंतरता एक पृष्ठ पर देखें और स्पष्ट समीक्षा प्राप्त करें।',
    cta: 'Google से साइन इन करें',
    ctaLoading: 'Google की प्रतीक्षा…',
    captionLeft: 'डायरी शैली में आदत ट्रैकिंग',
    captionRight: 'सोमवार – रविवार',
    f1Tag: '01. ट्रैक',
    f1Title: 'दोहरे तरीके',
    f1Desc: 'एक क्लिक में पूर्णता या पानी, पढ़ाई और समय के लिए क्रमिक लक्ष्य।',
    f2Tag: '02. समीक्षा',
    f2Title: 'अवधि रिपोर्ट',
    f2Desc: 'आपके वास्तविक रिकॉर्ड पर आधारित सरल और सहज विश्लेषण।',
    f3Tag: '03. सिंक',
    f3Title: 'निजी क्लाउड',
    f3Desc: 'आपकी आदतें और नोट्स केवल आपके खाते से सिंक होते हैं।',
    footerTagline: 'शांत आदतें, स्थायी निरंतरता।',
  },
};

export function WelcomeCover({ language, onSignIn, signingIn, error }: WelcomeCoverProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const t = WELCOME_COPY[language] ?? WELCOME_COPY.tr;

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 md:px-10 h-16 flex items-center justify-between gap-8 border-b border-paper-rule-soft">
        <span className="font-display text-2xl font-medium tracking-tight text-ink whitespace-nowrap shrink-0">
          Ritim
        </span>
        <nav aria-label="Ritim" className="hidden md:flex items-center gap-7 text-sm text-ink-secondary">
          <a href="#ozellikler" className="hover:text-ink transition-colors whitespace-nowrap shrink-0">
            {t.navLayout}
          </a>
          <a href="#degerlendirme" className="hover:text-ink transition-colors whitespace-nowrap shrink-0">
            {t.navReport}
          </a>
          <a href="#senkron" className="hover:text-ink transition-colors whitespace-nowrap shrink-0">
            {t.navCloud}
          </a>
        </nav>
        <button
          type="button"
          onClick={onSignIn}
          disabled={signingIn}
          className="px-4 py-2 bg-forest text-white text-sm font-medium rounded-md hover:bg-forest-hover disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
        >
          {signingIn ? t.signingIn : t.signIn}
        </button>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 md:px-10 py-10 md:py-16 flex flex-col justify-center">
        <section className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5 flex flex-col">
            <p className="text-xs font-mono text-ink-muted mb-5">
              {t.kicker}
            </p>
            <h1 className="font-display text-4xl md:text-5xl leading-[1.08] font-medium text-ink tracking-tight mb-5">
              {t.headline}
            </h1>
            <p className="text-base text-ink-secondary leading-relaxed max-w-md mb-8">
              {t.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onSignIn}
                disabled={signingIn}
                className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-6 py-3 bg-forest text-white text-sm font-medium rounded-md hover:bg-forest-hover disabled:opacity-60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest whitespace-nowrap shrink-0"
              >
                <span>{signingIn ? t.ctaLoading : t.cta}</span>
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
                  alt="Ritim"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-10 bg-paper-soft text-center">
                  <BookOpen className="w-10 h-10 text-forest mb-4" aria-hidden="true" />
                  <p className="font-display text-2xl text-ink mb-2">Ritim</p>
                  <p className="text-sm text-ink-secondary max-w-xs">
                    {t.footerTagline}
                  </p>
                </div>
              )}
            </figure>
            <figcaption className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-ink-muted">
              <span>{t.captionLeft}</span>
              <span className="font-mono whitespace-nowrap">{t.captionRight}</span>
            </figcaption>
          </div>
        </section>

        <section className="mt-12 md:mt-14 pt-8 border-t border-paper-rule grid sm:grid-cols-3 gap-8">
          <div id="ozellikler">
            <p className="font-mono text-xs text-ink-muted mb-1.5">{t.f1Tag}</p>
            <p className="text-base font-medium text-ink mb-1">{t.f1Title}</p>
            <p className="text-sm text-ink-secondary leading-relaxed">{t.f1Desc}</p>
          </div>
          <div id="degerlendirme">
            <p className="font-mono text-xs text-ink-muted mb-1.5">{t.f2Tag}</p>
            <p className="text-base font-medium text-ink mb-1">{t.f2Title}</p>
            <p className="text-sm text-ink-secondary leading-relaxed">{t.f2Desc}</p>
          </div>
          <div id="senkron">
            <p className="font-mono text-xs text-ink-muted mb-1.5">{t.f3Tag}</p>
            <p className="text-base font-medium text-ink mb-1">{t.f3Title}</p>
            <p className="text-sm text-ink-secondary leading-relaxed">{t.f3Desc}</p>
          </div>
        </section>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-6 md:px-10 py-5 border-t border-paper-rule-soft flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ink-muted">
        <span>Ritim</span>
        <span>{t.footerTagline}</span>
      </footer>
    </div>
  );
}
