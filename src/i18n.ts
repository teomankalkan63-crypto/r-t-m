import type {
  GoalPeriod,
  GoalStage,
  HabitCategory,
  LanguageCode,
  ReviewPeriod,
  TimeOfDay,
} from './types';

export interface LanguageOption {
  code: LanguageCode;
  nativeName: string;
  dir?: 'rtl' | 'ltr';
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'tr', nativeName: 'Türkçe', dir: 'ltr' },
  { code: 'en', nativeName: 'English', dir: 'ltr' },
  { code: 'es', nativeName: 'Español', dir: 'ltr' },
  { code: 'fr', nativeName: 'Français', dir: 'ltr' },
  { code: 'de', nativeName: 'Deutsch', dir: 'ltr' },
  { code: 'pt', nativeName: 'Português', dir: 'ltr' },
  { code: 'ru', nativeName: 'Русский', dir: 'ltr' },
  { code: 'ar', nativeName: 'العربية', dir: 'rtl' },
  { code: 'zh', nativeName: '中文', dir: 'ltr' },
  { code: 'ja', nativeName: '日本語', dir: 'ltr' },
  { code: 'hi', nativeName: 'हिन्दी', dir: 'ltr' },
];

export interface TranslationStrings {
  // Navigation & shell
  navToday: string;
  navMatrix: string;
  navGoals: string;
  navReview: string;
  navLetters: string;
  navShortGoals: string;
  navShortReview: string;
  navShortLetters: string;
  settings: string;
  signOut: string;
  loadingApp: string;
  loadingPages: string;
  save: string;
  saving: string;
  close: string;
  cancel: string;
  delete: string;
  edit: string;
  add: string;
  selectAll: string;
  clear: string;

  // Settings
  languageLabel: string;
  clockFormatLabel: string;
  clock24h: string;
  clock12h: string;
  themeLabel: string;
  themeLight: string;
  themeDark: string;
  themeSystem: string;
  trashSettingLabel: string;
  trashSettingDesc: string;
  enabled: string;
  disabled: string;

  // Today view
  newHabit: string;
  todayPlan: string;
  all: string;
  archive: string;
  trash: string;
  todaySummary: string;
  activeHabits: string;
  longestStreak: string;
  dayUnit: string;
  streakDays: string;
  backToToday: string;
  prevDay: string;
  nextDay: string;
  prevWeek: string;
  nextWeek: string;
  prevYear: string;
  nextYear: string;
  weeklyNotes: string;
  weeklyNotesPlaceholder: string;
  savedAt: string;
  musicOfDay: string;
  anotherSong: string;
  listen: string;
  playInApp: string;
  pause: string;
  loadingAudio: string;
  noAudioFound: string;
  noScheduledToday: string;
  allCompleteToday: string;
  partialProgressHint: string;
  notScheduledBadge: string;
  emptyArchivedTitle: string;
  emptyArchivedDesc: string;
  emptyScheduledTitle: string;
  emptyScheduledDesc: string;
  showAllHabits: string;
  firstPageReady: string;
  firstPageDesc: string;
  addStarterTemplates: string;
  addingTemplates: string;
  createMyself: string;

  // Trash & Delete dialog
  confirmDeleteTitle: string;
  confirmDeleteMoveTrash: string;
  confirmDeletePermanent: string;
  moveToTrash: string;
  deletePermanently: string;
  restore: string;
  emptyTrash: string;
  trashHint: string;

  // Habit modal
  editHabit: string;
  habitTitleLabel: string;
  habitTitlePlaceholder: string;
  trackingMethod: string;
  checkboxMode: string;
  numericMode: string;
  dailyTarget: string;
  stepSize: string;
  unitLabel: string;
  customUnitOption: string;
  customUnitPlaceholder: string;
  categoryLabel: string;
  timeOfDayLabel: string;
  reminderTimeLabel: string;
  optional: string;
  addTime: string;
  removeTime: string;
  hourPlaceholder: string;
  minutePlaceholder: string;
  repeatDays: string;
  everyDay: string;
  weekdays: string;
  weekends: string;
  shortNote: string;
  shortNotePlaceholder: string;
  addToJournal: string;
  dayShorts: [string, string, string, string, string, string, string]; // index 0=Sun..6=Sat

  // Weekly Matrix
  matrixTitle: string;
  thisWeek: string;
  weeklyRate: string;
  matrixEmptyTitle: string;
  matrixEmptyDesc: string;
  addFirstHabit: string;
  habitCol: string;
  rateCol: string;
  streakCol: string;
  dailyConsistency: string;
  targetLabel: string;

  // Review
  reviewTitle: string;
  generateReview: string;
  generatingReview: string;
  shareReport: string;
  copiedReport: string;
  includeHabitsLabel: string;
  noHabitsSelectedHint: string;
  includeHabitsInImage: string;
  completionRateLabel: string;
  completedLogsLabel: string;
  includedHabitsCount: string;
  journalNoteLabel: string;
  noteAdded: string;
  noteNotWritten: string;
  visualReportTitle: string;
  copyText: string;
  downloadPng: string;
  shareNow: string;
  savedReviews: string;
  noReviewsYet: string;
  noReviewEmptyTitle: string;
  noReviewEmptyDesc: string;
  reportAddedHabits: string;
  winsHeading: string;
  frictionHeading: string;
  recommendationsHeading: string;
  addToMyList: string;
  confirmDelete: string;
  periodDaily: string;
  periodWeekly: string;
  periodYearly: string;
  cardCompletedSummary: string;
  cardItemsHeading: string;
  cardFooter: string;
  cardRecordsCompleted: string;

  // Goals
  goalsSubtitle: string;
  goalsTitle: string;
  newGoal: string;
  goalEmptyTitle: string;
  goalEmptyDesc: string;
  whyLabel: string;
  whyPlaceholder: string;
  goalTitleLabel: string;
  goalTitlePlaceholder: string;
  periodAndLayout: string;
  pinToHome: string;
  pinnedOnHome: string;
  pinToHomeCheckbox: string;
  completionLabel: string;
  fullSunLabel: string;
  restDayLabel: string;
  linkedHabitsLabel: string;
  pickExistingHabit: string;
  hidePicker: string;
  addHabitToGoal: string;
  unlinkHabit: string;
  deleteGoalOnly: string;
  deleteGoalAndHabits: string;
  deleteGoalConfirmWithHabits: string;
  noActiveHabitsHint: string;
  freeModeHint: string;
  weekSuffix: string;
  daySuffix: string;

  // Letters
  lettersTitle: string;
  newLetter: string;
  letterSubtitle: string;
  letterEmptyTitle: string;
  letterEmptyDesc: string;
  writeDateLabel: string;
  sealedDaysLabel: string;
  yearShort: string;
  letterTitleLabel: string;
  letterTitlePlaceholder: string;
  letterBodyLabel: string;
  letterBodyPlaceholder: string;
  sealingLetter: string;
  sealForYear: string;
  sealedUntil: string;
  writtenOn: string;
  daysLeft: string;
  readyToOpen: string;
  sealedNote: string;
  openLetter: string;

  // Celebrations
  congratsTitle: string;
  congratsHabitDone: string;
  congratsDayComplete: string;
  congratsGoalSlotComplete: string;
  congratsGoalComplete: string;
  congratsReportComplete: string;

  // Mappings
  timeOfDay: Record<TimeOfDay, string>;
  categories: Record<HabitCategory, string>;
  goalPeriods: Record<GoalPeriod, string>;
  reviewPeriods: Record<ReviewPeriod, string>;
  goalStages: Record<GoalStage, string>;
  quotes: {
    zero: string;
    low: string;
    mid: string;
    good: string;
    high: string;
    perfect: string;
  };
}

const TR: TranslationStrings = {
  navToday: 'Bugün',
  navMatrix: 'Çizelge',
  navGoals: 'Hedefler',
  navReview: 'Değerlendirme',
  navLetters: 'Mektup',
  navShortGoals: 'Hedef',
  navShortReview: 'Rapor',
  navShortLetters: 'Mektup',
  settings: 'Ayarlar',
  signOut: 'Çıkış yap',
  loadingApp: 'Ritim açılıyor…',
  loadingPages: 'Ajanda sayfalarınız yükleniyor…',
  save: 'Kaydet',
  saving: 'Kaydediliyor…',
  close: 'Kapat',
  cancel: 'Vazgeç',
  delete: 'Sil',
  edit: 'Düzenle',
  add: 'Ekle',
  selectAll: 'Tümünü seç',
  clear: 'Temizle',

  languageLabel: 'Uygulama dili',
  clockFormatLabel: 'Saat biçimi',
  clock24h: '24 saat',
  clock12h: '12 saat (AM/PM)',
  themeLabel: 'Görünüm teması',
  themeLight: 'Aydınlık',
  themeDark: 'Karanlık',
  themeSystem: 'Sistem',
  trashSettingLabel: 'Çöp kutusu',
  trashSettingDesc: 'Silinen alışkanlıkları kalıcı silmeden önce çöp kutusunda güvenle tut.',
  enabled: 'Aktif',
  disabled: 'Devre dışı',

  newHabit: 'Yeni alışkanlık',
  todayPlan: 'Bugünün planı',
  all: 'Tümü',
  archive: 'Arşiv',
  trash: 'Çöp kutusu',
  todaySummary: 'Günün özeti',
  activeHabits: 'Aktif alışkanlık',
  longestStreak: 'En uzun seri',
  dayUnit: 'gün',
  streakDays: 'gün seri',
  backToToday: 'Bugüne dön',
  prevDay: 'Önceki gün',
  nextDay: 'Sonraki gün',
  prevWeek: 'Önceki hafta',
  nextWeek: 'Sonraki hafta',
  prevYear: 'Önceki yıl',
  nextYear: 'Sonraki yıl',
  weeklyNotes: 'Haftalık notlar',
  weeklyNotesPlaceholder: 'Bu hafta neler iyi gitti, hangi günler zorladı?',
  savedAt: 'Kaydedildi',
  musicOfDay: 'Günün müziği',
  anotherSong: 'Başka öner',
  listen: 'Dinle',
  playInApp: 'Uygulamada çal',
  pause: 'Duraklat',
  loadingAudio: 'Yükleniyor…',
  noAudioFound: 'Ses bulunamadı',
  noScheduledToday: 'Planlı kayıt yok',
  allCompleteToday: 'Bugünkü tüm alışkanlıklar tamam.',
  partialProgressHint: 'Sayısal hedeflerde kısmi ilerleme orana dahil edilir.',
  notScheduledBadge: '(bugün planlı değil)',
  emptyArchivedTitle: 'Arşivlenmiş alışkanlık bulunmuyor',
  emptyArchivedDesc: 'Arşivlediğiniz alışkanlıklar geçmiş kayıtlarını koruyarak burada listelenir.',
  emptyScheduledTitle: 'Bu gün için planlı alışkanlık yok',
  emptyScheduledDesc: 'Diğer alışkanlıkları görmek için Tümü sekmesine geçebilir veya yeni bir kayıt ekleyebilirsiniz.',
  showAllHabits: 'Tüm alışkanlıkları göster',
  firstPageReady: 'İlk sayfanız hazır',
  firstPageDesc: 'Kendi alışkanlıklarınızı ekleyebilir ya da dengeli bir başlangıç için aşağıdaki 5 temel öneriyi tek tıkla ajandanıza aktarabilirsiniz.',
  addStarterTemplates: 'Önerileri ajandaya ekle',
  addingTemplates: 'Ekleniyor…',
  createMyself: 'Kendim oluşturacağım',

  confirmDeleteTitle: 'Silmek istediğinize emin misiniz?',
  confirmDeleteMoveTrash: 'Bu alışkanlık çöp kutusuna taşınacak ve siz kalıcı silene kadar orada sabit kalacaktır.',
  confirmDeletePermanent: 'Çöp kutusu devre dışı olduğu için bu alışkanlık kalıcı olarak silinecektir.',
  moveToTrash: 'Çöp kutusuna taşı',
  deletePermanently: 'Kalıcı olarak sil',
  restore: 'Geri yükle',
  emptyTrash: 'Çöp kutusu boş',
  trashHint: 'Buradaki alışkanlıklar yalnızca siz isterseniz kalıcı olarak silinir.',

  editHabit: 'Alışkanlığı düzenle',
  habitTitleLabel: 'Alışkanlık adı',
  habitTitlePlaceholder: 'Örn. Akşam yürüyüşü veya Su içme',
  trackingMethod: 'Takip yöntemi',
  checkboxMode: 'Onay kutusu',
  numericMode: 'Sayısal hedef',
  dailyTarget: 'Günlük hedef',
  stepSize: 'Artış adımı',
  unitLabel: 'Birim',
  customUnitOption: 'Diğer…',
  customUnitPlaceholder: 'Özel birim',
  categoryLabel: 'Alan',
  timeOfDayLabel: 'Günün zamanı',
  reminderTimeLabel: 'Saat',
  optional: 'isteğe bağlı',
  addTime: 'Saat ekle',
  removeTime: 'Saati kaldır',
  hourPlaceholder: '08',
  minutePlaceholder: '00',
  repeatDays: 'Tekrar günleri',
  everyDay: 'Her gün',
  weekdays: 'Hafta içi',
  weekends: 'Hafta sonu',
  shortNote: 'Kısa not',
  shortNotePlaceholder: 'Nasıl ve ne zaman uygulayacağınızı kısaca yazın',
  addToJournal: 'Ajandaya ekle',
  dayShorts: ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'],

  matrixTitle: 'Haftalık çizelge',
  thisWeek: 'Bu hafta',
  weeklyRate: 'Haftalık oran',
  matrixEmptyTitle: 'Çizelge henüz boş',
  matrixEmptyDesc: 'Haftalık ilerlemenizi takip etmek için ilk alışkanlığınızı ekleyin.',
  addFirstHabit: 'İlk alışkanlığı ekle',
  habitCol: 'Alışkanlık',
  rateCol: 'Oran',
  streakCol: 'Seri',
  dailyConsistency: 'Günlük tutarlılık',
  targetLabel: 'Hedef',

  reviewTitle: 'Değerlendirme',
  generateReview: 'Değerlendirme oluştur',
  generatingReview: 'Değerlendirme yazılıyor…',
  shareReport: 'Raporu paylaş',
  copiedReport: 'Rapor kopyalandı.',
  includeHabitsLabel: 'Rapora eklenecek alışkanlıklar (isteğe bağlı)',
  noHabitsSelectedHint: 'Varsayılan olarak alışkanlık eklenmez; yalnızca seçtikleriniz rapora dahil edilir.',
  includeHabitsInImage: 'Paylaşım görselinde her alışkanlığın tamamlanma miktarını göster',
  completionRateLabel: 'Tamamlama oranı',
  completedLogsLabel: 'Tamamlanan kayıt',
  includedHabitsCount: 'Rapora eklenen',
  journalNoteLabel: 'Ajanda notu',
  noteAdded: 'Eklendi',
  noteNotWritten: 'Henüz yazılmadı',
  visualReportTitle: 'Görsel rapor',
  copyText: 'Metni kopyala',
  downloadPng: 'İndir',
  shareNow: 'Paylaş',
  savedReviews: 'Kayıtlı fasiküller',
  noReviewsYet: 'Oluşturduğunuz her günlük, haftalık ve yıllık değerlendirme burada tarih sırasıyla saklanır.',
  noReviewEmptyTitle: 'Seçili dönemi sakin bir gözle özetleyin',
  noReviewEmptyDesc: 'Günlük, haftalık veya yıllık tamamlanma oranınızı hesaplayıp isterseniz seçtiğiniz alışkanlıklarla birlikte değerlendirme oluşturabilirsiniz.',
  reportAddedHabits: 'Rapora eklenen alışkanlıklar',
  winsHeading: 'Öne çıkan başarılar',
  frictionHeading: 'Dikkat çeken noktalar',
  recommendationsHeading: 'Sonraki dönem için öneriler',
  addToMyList: 'Listeme ekle',
  confirmDelete: 'Silmeyi onayla',
  periodDaily: 'Günlük',
  periodWeekly: 'Haftalık',
  periodYearly: 'Yıllık',
  cardCompletedSummary: 'Tamamlanma özeti',
  cardItemsHeading: 'TAMAMLANANLAR',
  cardFooter: 'Ritim — Kişisel Alışkanlık Ajandası',
  cardRecordsCompleted: 'kayıt tamamlandı',

  goalsSubtitle: '∞ Sonsuzluk hedef takibi',
  goalsTitle: 'Hedefler',
  newGoal: 'Yeni hedef',
  goalEmptyTitle: 'İlk sonsuzluk hedefinizi açın',
  goalEmptyDesc: 'Hedefiniz için tek cümlelik bir “Neden?” yazın; isterseniz mevcut güneş/ay kutularını elle doldurun, isterseniz hedefe alışkanlık ekleyip ana ekrana sabitleyin.',
  whyLabel: 'Neden?',
  whyPlaceholder: 'Bu hedef sizin için neden önemli? Tek cümleyle yazın.',
  goalTitleLabel: 'Hedef başlığı',
  goalTitlePlaceholder: 'Örn. Her gün daha sakin odaklanma',
  periodAndLayout: 'Süre ve düzen',
  pinToHome: 'Ana ekrana getir',
  pinnedOnHome: 'Ana ekranda',
  pinToHomeCheckbox: 'Ana ekrana getir (Bugün sayfasında göster)',
  completionLabel: 'Tamamlanma',
  fullSunLabel: 'Tam güneş',
  restDayLabel: 'Dinlenme günü',
  linkedHabitsLabel: 'Bağlı alışkanlıklar',
  pickExistingHabit: 'Mevcut alışkanlık seç',
  hidePicker: 'Seçiciyi gizle',
  addHabitToGoal: 'Alışkanlık ekle',
  unlinkHabit: 'Hedeften çıkar',
  deleteGoalOnly: 'Sadece hedefi sil',
  deleteGoalAndHabits: 'Hedef ve bağlı alışkanlıkları sil',
  deleteGoalConfirmWithHabits: 'Bu hedefe bağlı alışkanlıklar da silinsin mi?',
  noActiveHabitsHint: 'Henüz aktif alışkanlık yok. “Alışkanlık ekle” ile oluşturabilirsiniz.',
  freeModeHint: 'Bu hedef şu an serbest modda çalışıyor. Aşağıdaki sonsuzluk kutularına tıklayarak güneş/ay aşamasını kendiniz işaretleyebilirsiniz.',
  weekSuffix: 'hafta',
  daySuffix: 'gün',

  lettersTitle: 'Geleceğe Mektup',
  newLetter: 'Yeni mektup yaz',
  letterSubtitle: '1 yıl sonra açılır',
  letterEmptyTitle: 'Bir yıl sonraki kendinize birkaç satır bırakın',
  letterEmptyDesc: 'Buraya yazdığınız her mektup seçtiğiniz açılış tarihine kadar mühürlü kalır.',
  writeDateLabel: 'Yazım tarihi',
  sealedDaysLabel: 'gün mühürlü kalacak',
  yearShort: 'yıl',
  letterTitleLabel: 'Başlık',
  letterTitlePlaceholder: 'Örn. 1 yıl sonraki ben’e merhaba',
  letterBodyLabel: 'Mektubun',
  letterBodyPlaceholder: 'Bugün neler hissediyorsun, bir yıl sonra neyi hatırlamak istersin?',
  sealingLetter: 'Mühürleniyor…',
  sealForYear: 'Mektubu mühürle',
  sealedUntil: 'Açılış tarihi',
  writtenOn: 'Yazıldı',
  daysLeft: 'gün kaldı',
  readyToOpen: 'Açılmaya hazır',
  sealedNote: 'Mühürlü — açılış tarihi gelene kadar gizli tutulur.',
  openLetter: 'Mührü aç ve oku',

  congratsTitle: 'Tebrikler!',
  congratsHabitDone: 'tamamlandı.',
  congratsDayComplete: 'Bugünkü tüm alışkanlıklarınızı eksiksiz tamamladınız!',
  congratsGoalSlotComplete: 'hedefinde tam güneş yakaladınız!',
  congratsGoalComplete: 'hedefinizin tamamını %100 tamamladınız!',
  congratsReportComplete: 'Bu dönemde %100 başarıya ulaştınız!',

  timeOfDay: { morning: 'Sabah', afternoon: 'Öğlen', evening: 'Akşam', anytime: 'Gün boyu' },
  categories: { Saglik: 'Sağlık', Zihin: 'Zihin', Uretkenlik: 'Üretkenlik', Iliski: 'İlişki', Kisisel: 'Kişisel' },
  goalPeriods: { weekly: 'Haftalık (7)', monthly: 'Aylık (30)', yearly: 'Yıllık (52)' },
  reviewPeriods: { daily: 'Günlük', weekly: 'Haftalık', yearly: 'Yıllık' },
  goalStages: { 0: 'Dinlenme günü', 25: '%25 · Çekirdek', 50: '%50 · Daire', 75: '%75 · Işınlar', 100: '%100 · Tam güneş' },
  quotes: {
    zero: 'Bugün dinlenmek de ritmin bir parçası; yarın tek bir küçük adımla yeniden başla.',
    low: 'Her büyük düzen küçük bir başlangıçla filizlenir. İlk adımı attın.',
    mid: 'Yolun yarısına yaklaşmak bile istikrarının kanıtıdır. Devam et.',
    good: 'Dengeli ve sakin bir tempo kurdun. Emeklerin yerini buluyor.',
    high: 'Harika bir tutarlılık gösteriyorsun; ritmin artık doğal bir alışkanlığa dönüşüyor.',
    perfect: 'Kusursuz bir tamamlanma! Kendine verdiğin sözü eksiksiz tuttun.',
  },
};

const EN: TranslationStrings = {
  navToday: 'Today',
  navMatrix: 'Matrix',
  navGoals: 'Goals',
  navReview: 'Review',
  navLetters: 'Letters',
  navShortGoals: 'Goals',
  navShortReview: 'Review',
  navShortLetters: 'Letters',
  settings: 'Settings',
  signOut: 'Sign out',
  loadingApp: 'Opening Ritim…',
  loadingPages: 'Loading your journal pages…',
  save: 'Save',
  saving: 'Saving…',
  close: 'Close',
  cancel: 'Cancel',
  delete: 'Delete',
  edit: 'Edit',
  add: 'Add',
  selectAll: 'Select all',
  clear: 'Clear',

  languageLabel: 'App language',
  clockFormatLabel: 'Clock format',
  clock24h: '24-hour',
  clock12h: '12-hour (AM/PM)',
  themeLabel: 'Appearance theme',
  themeLight: 'Light',
  themeDark: 'Dark',
  themeSystem: 'System',
  trashSettingLabel: 'Trash bin',
  trashSettingDesc: 'Keep deleted habits safely in Trash before permanent removal.',
  enabled: 'Enabled',
  disabled: 'Disabled',

  newHabit: 'New habit',
  todayPlan: "Today's plan",
  all: 'All',
  archive: 'Archive',
  trash: 'Trash',
  todaySummary: 'Daily summary',
  activeHabits: 'Active habits',
  longestStreak: 'Longest streak',
  dayUnit: 'days',
  streakDays: 'day streak',
  backToToday: 'Back to today',
  prevDay: 'Previous day',
  nextDay: 'Next day',
  prevWeek: 'Previous week',
  nextWeek: 'Next week',
  prevYear: 'Previous year',
  nextYear: 'Next year',
  weeklyNotes: 'Weekly notes',
  weeklyNotesPlaceholder: 'What went well this week, and which days felt harder?',
  savedAt: 'Saved',
  musicOfDay: 'Song of the day',
  anotherSong: 'Shuffle',
  listen: 'Listen',
  playInApp: 'Play in app',
  pause: 'Pause',
  loadingAudio: 'Loading…',
  noAudioFound: 'No preview',
  noScheduledToday: 'No scheduled items',
  allCompleteToday: 'Every habit for today is complete.',
  partialProgressHint: 'Partial progress on numeric goals counts toward your rate.',
  notScheduledBadge: '(not scheduled today)',
  emptyArchivedTitle: 'No archived habits',
  emptyArchivedDesc: 'Archived habits keep their history and appear here.',
  emptyScheduledTitle: 'Nothing scheduled for this day',
  emptyScheduledDesc: 'Switch to All to see other habits or add a new one.',
  showAllHabits: 'Show all habits',
  firstPageReady: 'Your first page is ready',
  firstPageDesc: 'Create your own habits or add these 5 starter templates to begin calmly.',
  addStarterTemplates: 'Add starter habits',
  addingTemplates: 'Adding…',
  createMyself: 'Create my own',

  confirmDeleteTitle: 'Are you sure you want to delete?',
  confirmDeleteMoveTrash: 'This habit will move to Trash and stay there until you delete it permanently.',
  confirmDeletePermanent: 'Trash is disabled, so this habit will be permanently deleted.',
  moveToTrash: 'Move to Trash',
  deletePermanently: 'Delete permanently',
  restore: 'Restore',
  emptyTrash: 'Trash is empty',
  trashHint: 'Items here remain permanently until you choose to delete them.',

  editHabit: 'Edit habit',
  habitTitleLabel: 'Habit name',
  habitTitlePlaceholder: 'e.g. Evening walk or Drink water',
  trackingMethod: 'Tracking method',
  checkboxMode: 'Checkbox',
  numericMode: 'Numeric goal',
  dailyTarget: 'Daily target',
  stepSize: 'Step size',
  unitLabel: 'Unit',
  customUnitOption: 'Other…',
  customUnitPlaceholder: 'Custom unit',
  categoryLabel: 'Area',
  timeOfDayLabel: 'Time of day',
  reminderTimeLabel: 'Time',
  optional: 'optional',
  addTime: 'Add time',
  removeTime: 'Remove time',
  hourPlaceholder: '08',
  minutePlaceholder: '00',
  repeatDays: 'Repeat days',
  everyDay: 'Every day',
  weekdays: 'Weekdays',
  weekends: 'Weekends',
  shortNote: 'Short note',
  shortNotePlaceholder: 'Briefly note how and when you will do it',
  addToJournal: 'Add to journal',
  dayShorts: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],

  matrixTitle: 'Weekly matrix',
  thisWeek: 'This week',
  weeklyRate: 'Weekly rate',
  matrixEmptyTitle: 'Your matrix is empty',
  matrixEmptyDesc: 'Add your first habit to track weekly consistency.',
  addFirstHabit: 'Add first habit',
  habitCol: 'Habit',
  rateCol: 'Rate',
  streakCol: 'Streak',
  dailyConsistency: 'Daily consistency',
  targetLabel: 'Target',

  reviewTitle: 'Review',
  generateReview: 'Create review',
  generatingReview: 'Writing review…',
  shareReport: 'Share report',
  copiedReport: 'Report copied.',
  includeHabitsLabel: 'Habits to include in report (optional)',
  noHabitsSelectedHint: 'None are added by default — select only the habits you want included.',
  includeHabitsInImage: 'Show each habit completion amount in the shared image',
  completionRateLabel: 'Completion rate',
  completedLogsLabel: 'Completed entries',
  includedHabitsCount: 'Added to report',
  journalNoteLabel: 'Journal note',
  noteAdded: 'Added',
  noteNotWritten: 'Not written yet',
  visualReportTitle: 'Visual report',
  copyText: 'Copy text',
  downloadPng: 'Download',
  shareNow: 'Share',
  savedReviews: 'Saved reviews',
  noReviewsYet: 'Every daily, weekly, and yearly review you create is archived here by date.',
  noReviewEmptyTitle: 'Reflect calmly on the selected period',
  noReviewEmptyDesc: 'Calculate your daily, weekly, or yearly completion rate and optionally include selected habits.',
  reportAddedHabits: 'Habits included in report',
  winsHeading: 'Notable wins',
  frictionHeading: 'Friction points',
  recommendationsHeading: 'Suggestions for next period',
  addToMyList: 'Add to my list',
  confirmDelete: 'Confirm delete',
  periodDaily: 'Daily',
  periodWeekly: 'Weekly',
  periodYearly: 'Yearly',
  cardCompletedSummary: 'Completion summary',
  cardItemsHeading: 'COMPLETED ITEMS',
  cardFooter: 'Ritim — Personal Habit Journal',
  cardRecordsCompleted: 'entries completed',

  goalsSubtitle: '∞ Infinity goal tracking',
  goalsTitle: 'Goals',
  newGoal: 'New goal',
  goalEmptyTitle: 'Start your first infinity goal',
  goalEmptyDesc: 'Write a one-sentence “Why?”, fill Sun/Moon cells manually, or link habits and pin the goal to your home screen.',
  whyLabel: 'Why?',
  whyPlaceholder: 'Why does this goal matter? Write one sentence.',
  goalTitleLabel: 'Goal title',
  goalTitlePlaceholder: 'e.g. Calmer daily focus',
  periodAndLayout: 'Period and layout',
  pinToHome: 'Pin to home',
  pinnedOnHome: 'On home',
  pinToHomeCheckbox: 'Pin to home (show on Today screen)',
  completionLabel: 'Completion',
  fullSunLabel: 'Full sun',
  restDayLabel: 'Rest day',
  linkedHabitsLabel: 'Linked habits',
  pickExistingHabit: 'Pick existing habit',
  hidePicker: 'Hide picker',
  addHabitToGoal: 'Add habit',
  unlinkHabit: 'Remove from goal',
  deleteGoalOnly: 'Delete goal only',
  deleteGoalAndHabits: 'Delete goal & linked habits',
  deleteGoalConfirmWithHabits: 'Also delete the habits linked to this goal?',
  noActiveHabitsHint: 'No active habits yet. Use “Add habit” to create one.',
  freeModeHint: 'This goal is in free mode. Tap any infinity cell below to cycle Sun/Moon stages.',
  weekSuffix: 'week',
  daySuffix: 'day',

  lettersTitle: 'Letter to Future',
  newLetter: 'Write a letter',
  letterSubtitle: 'Unlocks in 1 year',
  letterEmptyTitle: 'Leave a few lines for your future self',
  letterEmptyDesc: 'Every letter you write here stays sealed until the unlock date you choose.',
  writeDateLabel: 'Written date',
  sealedDaysLabel: 'days sealed',
  yearShort: 'yr',
  letterTitleLabel: 'Title',
  letterTitlePlaceholder: 'e.g. Hello to me one year from now',
  letterBodyLabel: 'Your letter',
  letterBodyPlaceholder: 'How do you feel today, and what do you want to remember next year?',
  sealingLetter: 'Sealing…',
  sealForYear: 'Seal letter',
  sealedUntil: 'Unlocks on',
  writtenOn: 'Written',
  daysLeft: 'days left',
  readyToOpen: 'Ready to open',
  sealedNote: 'Sealed — stays hidden until the unlock date.',
  openLetter: 'Break seal & read',

  congratsTitle: 'Congratulations!',
  congratsHabitDone: 'completed.',
  congratsDayComplete: 'You completed every habit scheduled for today!',
  congratsGoalSlotComplete: 'reached a full sun!',
  congratsGoalComplete: 'is 100% complete!',
  congratsReportComplete: 'You achieved 100% for this period!',

  timeOfDay: { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', anytime: 'Anytime' },
  categories: { Saglik: 'Health', Zihin: 'Mind', Uretkenlik: 'Productivity', Iliski: 'Relationships', Kisisel: 'Personal' },
  goalPeriods: { weekly: 'Weekly (7)', monthly: 'Monthly (30)', yearly: 'Yearly (52)' },
  reviewPeriods: { daily: 'Daily', weekly: 'Weekly', yearly: 'Yearly' },
  goalStages: { 0: 'Rest day', 25: '25% · Core', 50: '50% · Disc', 75: '75% · Rays', 100: '100% · Full sun' },
  quotes: {
    zero: 'Rest is part of the rhythm too. Tomorrow starts with one gentle step.',
    low: 'Every lasting routine begins quietly. You took the first step.',
    mid: 'Moving steadily forward is proof of consistency. Keep going.',
    good: 'A calm, balanced pace. Your effort is taking root.',
    high: 'Strong consistency — your rhythm is becoming second nature.',
    perfect: 'Complete follow-through! You kept every promise to yourself.',
  },
};

const ES: TranslationStrings = {
  ...EN,
  navToday: 'Hoy', navMatrix: 'Tabla', navGoals: 'Metas', navReview: 'Evaluación', navLetters: 'Cartas',
  navShortGoals: 'Metas', navShortReview: 'Informe', navShortLetters: 'Cartas',
  settings: 'Ajustes', signOut: 'Cerrar sesión', loadingApp: 'Abriendo Ritim…', loadingPages: 'Cargando páginas…',
  save: 'Guardar', saving: 'Guardando…', close: 'Cerrar', cancel: 'Cancelar', delete: 'Eliminar', edit: 'Editar', add: 'Añadir', selectAll: 'Seleccionar todo', clear: 'Limpiar',
  languageLabel: 'Idioma', clockFormatLabel: 'Formato de hora', clock24h: '24 horas', clock12h: '12 horas (AM/PM)',
  themeLabel: 'Tema visual', themeLight: 'Claro', themeDark: 'Oscuro', themeSystem: 'Sistema',
  trashSettingLabel: 'Papelera', trashSettingDesc: 'Mantén los hábitos eliminados en la papelera antes de borrarlos.',
  enabled: 'Activo', disabled: 'Desactivado',
  newHabit: 'Nuevo hábito', todayPlan: 'Plan de hoy', all: 'Todos', archive: 'Archivo', trash: 'Papelera',
  todaySummary: 'Resumen del día', activeHabits: 'Hábitos activos', longestStreak: 'Mejor racha', dayUnit: 'días', streakDays: 'días de racha',
  backToToday: 'Volver a hoy', prevDay: 'Día anterior', nextDay: 'Día siguiente', prevWeek: 'Semana anterior', nextWeek: 'Semana siguiente',
  weeklyNotes: 'Notas semanales', weeklyNotesPlaceholder: '¿Qué salió bien esta semana?', savedAt: 'Guardado',
  musicOfDay: 'Canción del día', anotherSong: 'Otra', listen: 'Escuchar', playInApp: 'Reproducir', pause: 'Pausar',
  loadingAudio: 'Cargando…', noAudioFound: 'Sin vista previa', noScheduledToday: 'Sin registros', allCompleteToday: 'Todos los hábitos de hoy completados.',
  confirmDeleteTitle: '¿Seguro que deseas eliminar?', moveToTrash: 'Mover a papelera', deletePermanently: 'Eliminar', restore: 'Restaurar', emptyTrash: 'Papelera vacía',
  editHabit: 'Editar hábito', habitTitleLabel: 'Nombre del hábito', trackingMethod: 'Método de seguimiento', checkboxMode: 'Casilla', numericMode: 'Meta numérica',
  dailyTarget: 'Meta diaria', stepSize: 'Paso', unitLabel: 'Unidad', customUnitOption: 'Otra…', customUnitPlaceholder: 'Unidad propia',
  categoryLabel: 'Área', timeOfDayLabel: 'Momento', reminderTimeLabel: 'Hora', optional: 'opcional', addTime: 'Añadir hora', removeTime: 'Quitar hora',
  repeatDays: 'Días', everyDay: 'Todos los días', weekdays: 'Entre semana', weekends: 'Fin de semana', shortNote: 'Nota breve', addToJournal: 'Añadir al diario',
  dayShorts: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
  matrixTitle: 'Tabla semanal', thisWeek: 'Esta semana', weeklyRate: 'Promedio semanal', habitCol: 'Hábito', rateCol: 'Tasa', streakCol: 'Racha', dailyConsistency: 'Constancia diaria', targetLabel: 'Meta',
  reviewTitle: 'Evaluación', generateReview: 'Crear evaluación', generatingReview: 'Escribiendo…', shareReport: 'Compartir informe', copiedReport: 'Informe copiado.',
  includeHabitsLabel: 'Hábitos para incluir (opcional)', noHabitsSelectedHint: 'No se añaden hábitos por defecto; selecciona solo los que quieras.',
  includeHabitsInImage: 'Mostrar el progreso de cada hábito en la imagen', completionRateLabel: 'Tasa de logro', completedLogsLabel: 'Registros completados',
  visualReportTitle: 'Informe visual', copyText: 'Copiar texto', downloadPng: 'Descargar', shareNow: 'Compartir', savedReviews: 'Informes guardados',
  periodDaily: 'Diario', periodWeekly: 'Semanal', periodYearly: 'Anual', cardCompletedSummary: 'Resumen', cardItemsHeading: 'COMPLETADO', cardFooter: 'Ritim — Diario personal', cardRecordsCompleted: 'registros completados',
  goalsSubtitle: '∞ Seguimiento de metas', goalsTitle: 'Metas', newGoal: 'Nueva meta', whyLabel: '¿Por qué?', pinToHome: 'Fijar en inicio', pinnedOnHome: 'En inicio', pinToHomeCheckbox: 'Mostrar en la pantalla de inicio',
  completionLabel: 'Progreso', fullSunLabel: 'Sol completo', restDayLabel: 'Día de descanso', linkedHabitsLabel: 'Hábitos vinculados', pickExistingHabit: 'Elegir hábito', hidePicker: 'Ocultar', addHabitToGoal: 'Añadir hábito', unlinkHabit: 'Quitar', deleteGoalOnly: 'Solo borrar meta', deleteGoalAndHabits: 'Borrar meta y hábitos',
  lettersTitle: 'Carta al futuro', newLetter: 'Escribir carta', letterSubtitle: 'Se abre en 1 año', writeDateLabel: 'Fecha de escritura', sealedDaysLabel: 'días sellada', yearShort: 'año', letterTitleLabel: 'Título', letterBodyLabel: 'Tu carta', sealForYear: 'Sellar carta', sealedUntil: 'Se abre el', writtenOn: 'Escrita', daysLeft: 'días restantes', readyToOpen: 'Lista para abrir', openLetter: 'Abrir carta',
  congratsTitle: '¡Felicidades!', congratsHabitDone: 'completado.', congratsDayComplete: '¡Completaste todos tus hábitos de hoy!', congratsGoalSlotComplete: '¡alcanzó un sol completo!', congratsGoalComplete: '¡completó el 100%!', congratsReportComplete: '¡Lograste el 100% en este periodo!',
  timeOfDay: { morning: 'Mañana', afternoon: 'Tarde', evening: 'Noche', anytime: 'Todo el día' },
  categories: { Saglik: 'Salud', Zihin: 'Mente', Uretkenlik: 'Productividad', Iliski: 'Relaciones', Kisisel: 'Personal' },
  goalPeriods: { weekly: 'Semanal (7)', monthly: 'Mensual (30)', yearly: 'Anual (52)' },
  reviewPeriods: { daily: 'Diario', weekly: 'Semanal', yearly: 'Anual' },
  goalStages: { 0: 'Día de descanso', 25: '25% · Núcleo', 50: '50% · Disco', 75: '75% · Rayos', 100: '100% · Sol lleno' },
  quotes: {
    zero: 'Descansar también es parte del ritmo; mañana da un pequeño paso.',
    low: 'Todo gran hábito empieza en silencio. Ya diste el primer paso.',
    mid: 'Avanzar con calma demuestra constancia.',
    good: 'Llevas un ritmo equilibrado. Tu esfuerzo está dando fruto.',
    high: 'Gran constancia: tu ritmo ya se vuelve natural.',
    perfect: '¡Completado al cien por ciento! Cumpliste tu promesa.',
  },
};

const FR: TranslationStrings = {
  ...EN,
  navToday: "Aujourd'hui", navMatrix: 'Grille', navGoals: 'Objectifs', navReview: 'Bilan', navLetters: 'Lettres',
  navShortGoals: 'Objectifs', navShortReview: 'Bilan', navShortLetters: 'Lettres',
  settings: 'Paramètres', signOut: 'Déconnexion', loadingApp: 'Ouverture de Ritim…', loadingPages: 'Chargement…',
  save: 'Enregistrer', saving: 'Enregistrement…', close: 'Fermer', cancel: 'Annuler', delete: 'Supprimer', edit: 'Modifier', add: 'Ajouter', selectAll: 'Tout sélectionner', clear: 'Effacer',
  languageLabel: 'Langue', clockFormatLabel: "Format d'heure", clock24h: '24 heures', clock12h: '12 heures (AM/PM)',
  themeLabel: 'Thème', themeLight: 'Clair', themeDark: 'Sombre', themeSystem: 'Système',
  trashSettingLabel: 'Corbeille', enabled: 'Activé', disabled: 'Désactivé',
  newHabit: 'Nouvelle habitude', todayPlan: 'Programme', all: 'Tout', archive: 'Archive', trash: 'Corbeille',
  todaySummary: 'Résumé du jour', activeHabits: 'Habitudes actives', longestStreak: 'Meilleure série', dayUnit: 'jours', streakDays: 'jours de série',
  backToToday: "Revenir à aujourd'hui", weeklyNotes: 'Notes hebdo', musicOfDay: 'Musique du jour', anotherSong: 'Autre', listen: 'Écouter', playInApp: 'Lire', pause: 'Pause',
  confirmDeleteTitle: 'Voulez-vous vraiment supprimer ?', moveToTrash: 'Corbeille', deletePermanently: 'Supprimer', restore: 'Restaurer', emptyTrash: 'Corbeille vide',
  editHabit: "Modifier l'habitude", habitTitleLabel: "Nom de l'habitude", trackingMethod: 'Suivi', checkboxMode: 'Case à cocher', numericMode: 'Objectif numérique',
  dailyTarget: 'Objectif', stepSize: 'Pas', unitLabel: 'Unité', customUnitOption: 'Autre…', customUnitPlaceholder: 'Unité personnalisée',
  categoryLabel: 'Domaine', timeOfDayLabel: 'Moment', reminderTimeLabel: 'Heure', optional: 'optionnel', addTime: 'Ajouter heure', removeTime: 'Retirer heure',
  repeatDays: 'Jours', everyDay: 'Chaque jour', weekdays: 'Semaine', weekends: 'Week-end', shortNote: 'Note courte', addToJournal: 'Ajouter',
  dayShorts: ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'],
  matrixTitle: 'Grille hebdomadaire', thisWeek: 'Cette semaine', weeklyRate: 'Taux hebdo', habitCol: 'Habitude', rateCol: 'Taux', streakCol: 'Série', dailyConsistency: 'Constance',
  reviewTitle: 'Bilan', generateReview: 'Créer le bilan', generatingReview: 'Rédaction…', shareReport: 'Partager', copiedReport: 'Bilan copié.',
  includeHabitsLabel: 'Habitudes à inclure (optionnel)', noHabitsSelectedHint: 'Aucune habitude ajoutée par défaut.', includeHabitsInImage: "Afficher chaque habitude sur l'image",
  visualReportTitle: 'Rapport visuel', copyText: 'Copier le texte', downloadPng: 'Télécharger', shareNow: 'Partager',
  periodDaily: 'Quotidien', periodWeekly: 'Hebdo', periodYearly: 'Annuel', cardCompletedSummary: 'Résumé', cardItemsHeading: 'COMPLÉTÉ', cardFooter: 'Ritim — Journal personnel', cardRecordsCompleted: 'entrées complétées',
  goalsTitle: 'Objectifs', newGoal: 'Nouvel objectif', whyLabel: 'Pourquoi ?', pinToHome: "Épingler à l'accueil", pinnedOnHome: "À l'accueil", restDayLabel: 'Jour de repos',
  linkedHabitsLabel: 'Habitudes liées', pickExistingHabit: 'Choisir', addHabitToGoal: 'Ajouter', unlinkHabit: 'Retirer', deleteGoalOnly: "Supprimer l'objectif", deleteGoalAndHabits: 'Supprimer objectif et habitudes',
  lettersTitle: 'Lettre au futur', newLetter: 'Écrire une lettre', sealForYear: 'Sceller', sealedUntil: "S'ouvre le", daysLeft: 'jours restants', openLetter: 'Ouvrir',
  congratsTitle: 'Félicitations !', congratsHabitDone: 'terminé.', congratsDayComplete: "Vous avez terminé toutes vos habitudes d'aujourd'hui !", congratsGoalSlotComplete: 'a atteint un soleil complet !', congratsGoalComplete: 'est terminé à 100 % !', congratsReportComplete: '100 % atteint pour cette période !',
  timeOfDay: { morning: 'Matin', afternoon: 'Après-midi', evening: 'Soir', anytime: 'Toute la journée' },
  categories: { Saglik: 'Santé', Zihin: 'Esprit', Uretkenlik: 'Productivité', Iliski: 'Relations', Kisisel: 'Personnel' },
  goalPeriods: { weekly: 'Hebdo (7)', monthly: 'Mensuel (30)', yearly: 'Annuel (52)' },
  reviewPeriods: { daily: 'Quotidien', weekly: 'Hebdo', yearly: 'Annuel' },
  goalStages: { 0: 'Jour de repos', 25: '25% · Cœur', 50: '50% · Disque', 75: '75% · Rayons', 100: '100% · Soleil plein' },
};

const DE: TranslationStrings = {
  ...EN,
  navToday: 'Heute', navMatrix: 'Übersicht', navGoals: 'Ziele', navReview: 'Auswertung', navLetters: 'Briefe',
  navShortGoals: 'Ziele', navShortReview: 'Bericht', navShortLetters: 'Briefe',
  settings: 'Einstellungen', signOut: 'Abmelden', loadingApp: 'Ritim wird geöffnet…', loadingPages: 'Wird geladen…',
  save: 'Speichern', saving: 'Speichern…', close: 'Schließen', cancel: 'Abbrechen', delete: 'Löschen', edit: 'Bearbeiten', add: 'Hinzufügen', selectAll: 'Alle wählen', clear: 'Leeren',
  languageLabel: 'Sprache', clockFormatLabel: 'Zeitformat', clock24h: '24 Stunden', clock12h: '12 Stunden (AM/PM)',
  themeLabel: 'Farbdesign', themeLight: 'Hell', themeDark: 'Dunkel', themeSystem: 'System',
  trashSettingLabel: 'Papierkorb', enabled: 'Aktiv', disabled: 'Deaktiviert',
  newHabit: 'Neue Gewohnheit', todayPlan: 'Heutiger Plan', all: 'Alle', archive: 'Archiv', trash: 'Papierkorb',
  todaySummary: 'Tagesübersicht', activeHabits: 'Aktive Gewohnheiten', longestStreak: 'Längste Serie', dayUnit: 'Tage', streakDays: 'Tage Serie',
  backToToday: 'Zu heute', weeklyNotes: 'Wochennotizen', musicOfDay: 'Lied des Tages', anotherSong: 'Nächstes', listen: 'Anhören', playInApp: 'Abspielen', pause: 'Pause',
  confirmDeleteTitle: 'Wirklich löschen?', moveToTrash: 'In Papierkorb', deletePermanently: 'Endgültig löschen', restore: 'Wiederherstellen', emptyTrash: 'Papierkorb leer',
  editHabit: 'Gewohnheit bearbeiten', habitTitleLabel: 'Name', trackingMethod: 'Methode', checkboxMode: 'Abhaken', numericMode: 'Zahlenziel',
  dailyTarget: 'Tagesziel', stepSize: 'Schritt', unitLabel: 'Einheit', customUnitOption: 'Andere…', customUnitPlaceholder: 'Eigene Einheit',
  categoryLabel: 'Bereich', timeOfDayLabel: 'Tageszeit', reminderTimeLabel: 'Uhrzeit', optional: 'optional', addTime: 'Zeit hinzufügen', removeTime: 'Zeit entfernen',
  repeatDays: 'Tage', everyDay: 'Täglich', weekdays: 'Werktags', weekends: 'Wochenende', shortNote: 'Kurze Notiz', addToJournal: 'Hinzufügen',
  dayShorts: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
  matrixTitle: 'Wochenübersicht', thisWeek: 'Diese Woche', weeklyRate: 'Wochenquote', habitCol: 'Gewohnheit', rateCol: 'Quote', streakCol: 'Serie', dailyConsistency: 'Konstanz',
  reviewTitle: 'Auswertung', generateReview: 'Auswertung erstellen', generatingReview: 'Wird erstellt…', shareReport: 'Teilen', copiedReport: 'Bericht kopiert.',
  includeHabitsLabel: 'Gewohnheiten einfügen (optional)', noHabitsSelectedHint: 'Standardmäßig werden keine Gewohnheiten hinzugefügt.', includeHabitsInImage: 'Gewohnheiten im Bild anzeigen',
  visualReportTitle: 'Bildbericht', copyText: 'Text kopieren', downloadPng: 'Herunterladen', shareNow: 'Teilen',
  periodDaily: 'Täglich', periodWeekly: 'Wöchentlich', periodYearly: 'Jährlich', cardCompletedSummary: 'Übersicht', cardItemsHeading: 'ERLEDIGT', cardFooter: 'Ritim — Gewohnheitsjournal', cardRecordsCompleted: 'Einträge erledigt',
  goalsTitle: 'Ziele', newGoal: 'Neues Ziel', whyLabel: 'Warum?', pinToHome: 'An Startseite', pinnedOnHome: 'Auf Startseite', restDayLabel: 'Ruhetag',
  linkedHabitsLabel: 'Verknüpfte Gewohnheiten', pickExistingHabit: 'Auswählen', addHabitToGoal: 'Hinzufügen', unlinkHabit: 'Entfernen', deleteGoalOnly: 'Nur Ziel löschen', deleteGoalAndHabits: 'Ziel & Gewohnheiten löschen',
  lettersTitle: 'Brief an die Zukunft', newLetter: 'Brief schreiben', sealForYear: 'Versiegeln', sealedUntil: 'Öffnet am', daysLeft: 'Tage übrig', openLetter: 'Öffnen',
  congratsTitle: 'Glückwunsch!', congratsHabitDone: 'abgeschlossen.', congratsDayComplete: 'Alle heutigen Gewohnheiten erledigt!', congratsGoalSlotComplete: 'hat eine volle Sonne erreicht!', congratsGoalComplete: 'zu 100 % erledigt!', congratsReportComplete: '100 % in diesem Zeitraum!',
  timeOfDay: { morning: 'Morgen', afternoon: 'Mittag', evening: 'Abend', anytime: 'Jederzeit' },
  categories: { Saglik: 'Gesundheit', Zihin: 'Geist', Uretkenlik: 'Produktivität', Iliski: 'Beziehungen', Kisisel: 'Persönlich' },
  goalPeriods: { weekly: 'Woche (7)', monthly: 'Monat (30)', yearly: 'Jahr (52)' },
  reviewPeriods: { daily: 'Täglich', weekly: 'Wöchentlich', yearly: 'Jährlich' },
  goalStages: { 0: 'Ruhetag', 25: '25% · Kern', 50: '50% · Kreis', 75: '75% · Strahlen', 100: '100% · Volle Sonne' },
};

const PT: TranslationStrings = {
  ...EN,
  navToday: 'Hoje', navMatrix: 'Grade', navGoals: 'Metas', navReview: 'Avaliação', navLetters: 'Cartas',
  navShortGoals: 'Metas', navShortReview: 'Relatório', navShortLetters: 'Cartas',
  settings: 'Configurações', signOut: 'Sair', save: 'Salvar', close: 'Fechar', cancel: 'Cancelar', delete: 'Excluir', edit: 'Editar', add: 'Adicionar', selectAll: 'Selecionar tudo', clear: 'Limpar',
  languageLabel: 'Idioma', clockFormatLabel: 'Formato de hora', themeLabel: 'Tema', themeLight: 'Claro', themeDark: 'Escuro', themeSystem: 'Sistema',
  trashSettingLabel: 'Lixeira', enabled: 'Ativo', disabled: 'Desativado',
  newHabit: 'Novo hábito', todayPlan: 'Plano de hoje', all: 'Todos', archive: 'Arquivo', trash: 'Lixeira', todaySummary: 'Resumo do dia',
  activeHabits: 'Hábitos ativos', longestStreak: 'Maior sequência', dayUnit: 'dias', streakDays: 'dias seguidos',
  musicOfDay: 'Música do dia', anotherSong: 'Outra', listen: 'Ouvir', playInApp: 'Tocar', pause: 'Pausar',
  confirmDeleteTitle: 'Tem certeza que deseja excluir?', moveToTrash: 'Mover para lixeira', deletePermanently: 'Excluir', restore: 'Restaurar', emptyTrash: 'Lixeira vazia',
  unitLabel: 'Unidade', customUnitOption: 'Outra…', customUnitPlaceholder: 'Unidade própria', reminderTimeLabel: 'Hora', addTime: 'Adicionar hora', removeTime: 'Remover hora',
  dayShorts: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
  reviewTitle: 'Avaliação', generateReview: 'Gerar avaliação', shareReport: 'Compartilhar', copiedReport: 'Relatório copiado.',
  includeHabitsLabel: 'Hábitos a incluir (opcional)', noHabitsSelectedHint: 'Nenhum hábito é adicionado por padrão.', includeHabitsInImage: 'Mostrar detalhes dos hábitos na imagem',
  visualReportTitle: 'Relatório visual', copyText: 'Copiar texto', downloadPng: 'Baixar', shareNow: 'Compartilhar',
  periodDaily: 'Diário', periodWeekly: 'Semanal', periodYearly: 'Anual', goalsTitle: 'Metas', newGoal: 'Nova meta', whyLabel: 'Por quê?', pinToHome: 'Fixar no início', pinnedOnHome: 'No início', restDayLabel: 'Dia de descanso',
  linkedHabitsLabel: 'Hábitos vinculados', addHabitToGoal: 'Adicionar', unlinkHabit: 'Remover', deleteGoalOnly: 'Excluir só meta', deleteGoalAndHabits: 'Excluir meta e hábitos',
  lettersTitle: 'Carta ao futuro', newLetter: 'Escrever carta', sealForYear: 'Selar carta', sealedUntil: 'Abre em', daysLeft: 'dias restantes', openLetter: 'Abrir',
  congratsTitle: 'Parabéns!', congratsHabitDone: 'concluído.', congratsDayComplete: 'Todos os hábitos de hoje concluídos!', congratsGoalSlotComplete: 'alcançou sol completo!', congratsGoalComplete: 'está 100% concluído!', congratsReportComplete: '100% neste período!',
  timeOfDay: { morning: 'Manhã', afternoon: 'Tarde', evening: 'Noite', anytime: 'Qualquer hora' },
  categories: { Saglik: 'Saúde', Zihin: 'Mente', Uretkenlik: 'Produtividade', Iliski: 'Relações', Kisisel: 'Pessoal' },
  goalPeriods: { weekly: 'Semanal (7)', monthly: 'Mensal (30)', yearly: 'Anual (52)' },
  reviewPeriods: { daily: 'Diário', weekly: 'Semanal', yearly: 'Anual' },
  goalStages: { 0: 'Dia de descanso', 25: '25% · Núcleo', 50: '50% · Disco', 75: '75% · Raios', 100: '100% · Sol cheio' },
};

const RU: TranslationStrings = {
  ...EN,
  navToday: 'Сегодня', navMatrix: 'Таблица', navGoals: 'Цели', navReview: 'Оценка', navLetters: 'Письма',
  navShortGoals: 'Цели', navShortReview: 'Отчёт', navShortLetters: 'Письма',
  settings: 'Настройки', signOut: 'Выйти', save: 'Сохранить', close: 'Закрыть', cancel: 'Отмена', delete: 'Удалить', edit: 'Изменить', add: 'Добавить', selectAll: 'Выбрать все', clear: 'Очистить',
  languageLabel: 'Язык', clockFormatLabel: 'Формат времени', themeLabel: 'Тема', themeLight: 'Светлая', themeDark: 'Тёмная', themeSystem: 'Системная',
  trashSettingLabel: 'Корзина', enabled: 'Вкл', disabled: 'Выкл',
  newHabit: 'Новая привычка', todayPlan: 'План на день', all: 'Все', archive: 'Архив', trash: 'Корзина', todaySummary: 'Итог дня',
  activeHabits: 'Активные привычки', longestStreak: 'Лучшая серия', dayUnit: 'дн.', streakDays: 'дн. подряд',
  musicOfDay: 'Песня дня', anotherSong: 'Другая', listen: 'Слушать', playInApp: 'Играть', pause: 'Пауза',
  confirmDeleteTitle: 'Вы уверены, что хотите удалить?', moveToTrash: 'В корзину', deletePermanently: 'Удалить навсегда', restore: 'Восстановить', emptyTrash: 'Корзина пуста',
  unitLabel: 'Единица', customUnitOption: 'Другое…', customUnitPlaceholder: 'Своя единица', reminderTimeLabel: 'Время', addTime: 'Добавить время', removeTime: 'Убрать время',
  dayShorts: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
  reviewTitle: 'Оценка', generateReview: 'Создать отчёт', shareReport: 'Поделиться', copiedReport: 'Отчёт скопирован.',
  includeHabitsLabel: 'Привычки в отчёте (по желанию)', noHabitsSelectedHint: 'По умолчанию привычки не добавляются.', includeHabitsInImage: 'Показать привычки на картинке',
  visualReportTitle: 'Визуальный отчёт', copyText: 'Копировать текст', downloadPng: 'Скачать', shareNow: 'Поделиться',
  periodDaily: 'День', periodWeekly: 'Неделя', periodYearly: 'Год', goalsTitle: 'Цели', newGoal: 'Новая цель', whyLabel: 'Почему?', pinToHome: 'На главную', pinnedOnHome: 'На главной', restDayLabel: 'День отдыха',
  linkedHabitsLabel: 'Связанные привычки', addHabitToGoal: 'Добавить', unlinkHabit: 'Убрать', deleteGoalOnly: 'Удалить цель', deleteGoalAndHabits: 'Удалить цель и привычки',
  lettersTitle: 'Письмо в будущее', newLetter: 'Написать письмо', sealForYear: 'Запечатать', sealedUntil: 'Откроется', daysLeft: 'дн. осталось', openLetter: 'Открыть',
  congratsTitle: 'Поздравляем!', congratsHabitDone: 'выполнено.', congratsDayComplete: 'Все привычки на сегодня выполнены!', congratsGoalSlotComplete: 'полное солнце!', congratsGoalComplete: 'выполнено на 100%!', congratsReportComplete: '100% за этот период!',
  timeOfDay: { morning: 'Утро', afternoon: 'День', evening: 'Вечер', anytime: 'Весь день' },
  categories: { Saglik: 'Здоровье', Zihin: 'Разум', Uretkenlik: 'Продуктивность', Iliski: 'Отношения', Kisisel: 'Личное' },
  goalPeriods: { weekly: 'Неделя (7)', monthly: 'Месяц (30)', yearly: 'Год (52)' },
  reviewPeriods: { daily: 'День', weekly: 'Неделя', yearly: 'Год' },
  goalStages: { 0: 'День отдыха', 25: '25% · Ядро', 50: '50% · Круг', 75: '75% · Лучи', 100: '100% · Солнце' },
};

const AR: TranslationStrings = {
  ...EN,
  navToday: 'اليوم', navMatrix: 'الجدول', navGoals: 'الأهداف', navReview: 'التقييم', navLetters: 'رسائل',
  navShortGoals: 'الأهداف', navShortReview: 'تقرير', navShortLetters: 'رسائل',
  settings: 'الإعدادات', signOut: 'تسجيل الخروج', save: 'حفظ', close: 'إغلاق', cancel: 'إلغاء', delete: 'حذف', edit: 'تعديل', add: 'إضافة', selectAll: 'تحديد الكل', clear: 'مسح',
  languageLabel: 'اللغة', clockFormatLabel: 'تنسيق الوقت', themeLabel: 'المظهر', themeLight: 'فاتح', themeDark: 'داكن', themeSystem: 'النظام',
  trashSettingLabel: 'سلة المهملات', enabled: 'مفعّل', disabled: 'معطّل',
  newHabit: 'عادة جديدة', todayPlan: 'خطة اليوم', all: 'الكل', archive: 'الأرشيف', trash: 'المهملات', todaySummary: 'ملخص اليوم',
  activeHabits: 'العادات النشطة', longestStreak: 'أطول سلسلة', dayUnit: 'يوم', streakDays: 'أيام متتالية',
  musicOfDay: 'أغنية اليوم', anotherSong: 'أخرى', listen: 'استمع', playInApp: 'تشغيل', pause: 'إيقاف',
  confirmDeleteTitle: 'هل أنت متأكد من الحذف؟', moveToTrash: 'نقل إلى المهملات', deletePermanently: 'حذف نهائي', restore: 'استعادة', emptyTrash: 'السلة فارغة',
  unitLabel: 'الوحدة', customUnitOption: 'أخرى…', customUnitPlaceholder: 'وحدة مخصصة', reminderTimeLabel: 'الوقت', addTime: 'إضافة وقت', removeTime: 'إزالة الوقت',
  dayShorts: ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'],
  reviewTitle: 'التقييم', generateReview: 'إنشاء تقييم', shareReport: 'مشاركة', copiedReport: 'تم النسخ.',
  includeHabitsLabel: 'العادات المضافة للتقرير (اختياري)', noHabitsSelectedHint: 'لا تُضاف عادات تلقائياً.', includeHabitsInImage: 'عرض تفاصيل العادات في الصورة',
  visualReportTitle: 'تقرير مرئي', copyText: 'نسخ النص', downloadPng: 'تحميل', shareNow: 'مشاركة',
  periodDaily: 'يومي', periodWeekly: 'أسبوعي', periodYearly: 'سنوي', goalsTitle: 'الأهداف', newGoal: 'هدف جديد', whyLabel: 'لماذا؟', pinToHome: 'تثبيت في الرئيسية', pinnedOnHome: 'في الرئيسية', restDayLabel: 'يوم راحة',
  linkedHabitsLabel: 'العادات المرتبطة', addHabitToGoal: 'إضافة', unlinkHabit: 'إزالة', deleteGoalOnly: 'حذف الهدف فقط', deleteGoalAndHabits: 'حذف الهدف والعادات',
  lettersTitle: 'رسالة إلى المستقبل', newLetter: 'اكتب رسالة', sealForYear: 'إغلاق الرسالة', sealedUntil: 'تُفتح في', daysLeft: 'أيام متبقية', openLetter: 'فتح وقراءة',
  congratsTitle: 'مبروك!', congratsHabitDone: 'مكتمل.', congratsDayComplete: 'أكملت جميع عادات اليوم!', congratsGoalSlotComplete: 'شمس كاملة!', congratsGoalComplete: 'مكتمل 100%!', congratsReportComplete: 'حققت 100% لهذه الفترة!',
  timeOfDay: { morning: 'الصباح', afternoon: 'الظهر', evening: 'المساء', anytime: 'طوال اليوم' },
  categories: { Saglik: 'الصحة', Zihin: 'العقل', Uretkenlik: 'الإنتاجية', Iliski: 'العلاقات', Kisisel: 'شخصي' },
  goalPeriods: { weekly: 'أسبوعي (7)', monthly: 'شهري (30)', yearly: 'سنوي (52)' },
  reviewPeriods: { daily: 'يومي', weekly: 'أسبوعي', yearly: 'سنوي' },
  goalStages: { 0: 'يوم راحة', 25: '25% · نواة', 50: '50% · قرص', 75: '75% · أشعة', 100: '100% · شمس كاملة' },
};

const ZH: TranslationStrings = {
  ...EN,
  navToday: '今天', navMatrix: '表格', navGoals: '目标', navReview: '评估', navLetters: '信件',
  navShortGoals: '目标', navShortReview: '报告', navShortLetters: '信件',
  settings: '设置', signOut: '退出登录', save: '保存', close: '关闭', cancel: '取消', delete: '删除', edit: '编辑', add: '添加', selectAll: '全选', clear: '清除',
  languageLabel: '语言', clockFormatLabel: '时间格式', themeLabel: '外观主题', themeLight: '浅色', themeDark: '深色', themeSystem: '跟随系统',
  trashSettingLabel: '回收站', enabled: '开启', disabled: '关闭',
  newHabit: '新习惯', todayPlan: '今日计划', all: '全部', archive: '归档', trash: '回收站', todaySummary: '今日概览',
  activeHabits: '活跃习惯', longestStreak: '最长连续', dayUnit: '天', streakDays: '天连续',
  musicOfDay: '每日一曲', anotherSong: '换一首', listen: '收听', playInApp: '播放', pause: '暂停',
  confirmDeleteTitle: '确定要删除吗？', moveToTrash: '移至回收站', deletePermanently: '永久删除', restore: '恢复', emptyTrash: '回收站为空',
  unitLabel: '单位', customUnitOption: '其他…', customUnitPlaceholder: '自定义单位', reminderTimeLabel: '时间', addTime: '添加时间', removeTime: '移除时间',
  dayShorts: ['日', '一', '二', '三', '四', '五', '六'],
  reviewTitle: '评估', generateReview: '生成评估', shareReport: '分享报告', copiedReport: '已复制报告。',
  includeHabitsLabel: '要包含的习惯（可选）', noHabitsSelectedHint: '默认不添加任何习惯。', includeHabitsInImage: '在分享图片中显示每项习惯进度',
  visualReportTitle: '图片报告', copyText: '复制文本', downloadPng: '下载', shareNow: '分享',
  periodDaily: '每日', periodWeekly: '每周', periodYearly: '年度', goalsTitle: '目标', newGoal: '新目标', whyLabel: '为什么？', pinToHome: '固定到首页', pinnedOnHome: '已在首页', restDayLabel: '休息日',
  linkedHabitsLabel: '关联习惯', addHabitToGoal: '添加', unlinkHabit: '移除', deleteGoalOnly: '仅删除目标', deleteGoalAndHabits: '删除目标及关联习惯',
  lettersTitle: '写给未来的信', newLetter: '写信', sealForYear: '封存信件', sealedUntil: '开启日期', daysLeft: '天后开启', openLetter: '打开阅读',
  congratsTitle: '恭喜！', congratsHabitDone: '已完成。', congratsDayComplete: '今日所有习惯全部完成！', congratsGoalSlotComplete: '达成满日！', congratsGoalComplete: '已100%完成！', congratsReportComplete: '本期达成100%！',
  timeOfDay: { morning: '早晨', afternoon: '下午', evening: '晚上', anytime: '全天' },
  categories: { Saglik: '健康', Zihin: '心智', Uretkenlik: '效率', Iliski: '关系', Kisisel: '个人' },
  goalPeriods: { weekly: '每周 (7)', monthly: '每月 (30)', yearly: '年度 (52)' },
  reviewPeriods: { daily: '每日', weekly: '每周', yearly: '年度' },
  goalStages: { 0: '休息日', 25: '25% · 核心', 50: '50% · 圆盘', 75: '75% · 光芒', 100: '100% · 满日' },
};

const JA: TranslationStrings = {
  ...EN,
  navToday: '今日', navMatrix: '一覧', navGoals: '目標', navReview: '振り返り', navLetters: '手紙',
  navShortGoals: '目標', navShortReview: '記録', navShortLetters: '手紙',
  settings: '設定', signOut: 'ログアウト', save: '保存', close: '閉じる', cancel: 'キャンセル', delete: '削除', edit: '編集', add: '追加', selectAll: 'すべて選択', clear: 'クリア',
  languageLabel: '言語', clockFormatLabel: '時刻形式', themeLabel: 'テーマ', themeLight: 'ライト', themeDark: 'ダーク', themeSystem: 'システム',
  trashSettingLabel: 'ゴミ箱', enabled: '有効', disabled: '無効',
  newHabit: '新しい習慣', todayPlan: '今日の予定', all: 'すべて', archive: 'アーカイブ', trash: 'ゴミ箱', todaySummary: '今日のまとめ',
  activeHabits: '有効な習慣', longestStreak: '最長記録', dayUnit: '日', streakDays: '日連続',
  musicOfDay: '今日の一曲', anotherSong: '別の曲', listen: '聴く', playInApp: '再生', pause: '一時停止',
  confirmDeleteTitle: '削除してもよろしいですか？', moveToTrash: 'ゴミ箱へ', deletePermanently: '完全に削除', restore: '復元', emptyTrash: 'ゴミ箱は空です',
  unitLabel: '単位', customUnitOption: 'その他…', customUnitPlaceholder: 'カスタム単位', reminderTimeLabel: '時刻', addTime: '時刻を追加', removeTime: '時刻を削除',
  dayShorts: ['日', '月', '火', '水', '木', '金', '土'],
  reviewTitle: '振り返り', generateReview: '評価を作成', shareReport: '共有', copiedReport: 'コピーしました。',
  includeHabitsLabel: 'レポートに含める習慣（任意）', noHabitsSelectedHint: '初期状態では習慣は含まれません。', includeHabitsInImage: '共有画像に各習慣の達成状況を表示',
  visualReportTitle: '画像レポート', copyText: 'テキストをコピー', downloadPng: '保存', shareNow: '共有',
  periodDaily: '日次', periodWeekly: '週次', periodYearly: '年次', goalsTitle: '目標', newGoal: '新しい目標', whyLabel: 'なぜ？', pinToHome: 'ホームに表示', pinnedOnHome: 'ホーム表示中', restDayLabel: '休息日',
  linkedHabitsLabel: '連携した習慣', addHabitToGoal: '追加', unlinkHabit: '解除', deleteGoalOnly: '目標のみ削除', deleteGoalAndHabits: '目標と習慣を削除',
  lettersTitle: '未来への手紙', newLetter: '手紙を書く', sealForYear: '封印する', sealedUntil: '開封日', daysLeft: '日後に開封', openLetter: '開封して読む',
  congratsTitle: 'おめでとうございます！', congratsHabitDone: '完了しました。', congratsDayComplete: '今日の習慣をすべて達成しました！', congratsGoalSlotComplete: '満太陽を達成！', congratsGoalComplete: '100%達成しました！', congratsReportComplete: 'この期間で100%達成！',
  timeOfDay: { morning: '朝', afternoon: '昼', evening: '夜', anytime: 'いつでも' },
  categories: { Saglik: '健康', Zihin: '心', Uretkenlik: '生産性', Iliski: '人間関係', Kisisel: '個人' },
  goalPeriods: { weekly: '週間 (7)', monthly: '月間 (30)', yearly: '年間 (52)' },
  reviewPeriods: { daily: '日次', weekly: '週次', yearly: '年次' },
  goalStages: { 0: '休息日', 25: '25% · 核', 50: '50% · 円', 75: '75% · 光線', 100: '100% · 満太陽' },
};

const HI: TranslationStrings = {
  ...EN,
  navToday: 'आज', navMatrix: 'तालिका', navGoals: 'लक्ष्य', navReview: 'समीक्षा', navLetters: 'पत्र',
  navShortGoals: 'लक्ष्य', navShortReview: 'रिपोर्ट', navShortLetters: 'पत्र',
  settings: 'सेटिंग्स', signOut: 'साइन आउट', save: 'सहेजें', close: 'बंद करें', cancel: 'रद्द करें', delete: 'हटाएं', edit: 'संपादित', add: 'जोड़ें', selectAll: 'सभी चुनें', clear: 'साफ़ करें',
  languageLabel: 'भाषा', clockFormatLabel: 'समय प्रारूप', themeLabel: 'थीम', themeLight: 'लाइट', themeDark: 'डार्क', themeSystem: 'सिस्टम',
  trashSettingLabel: 'कचरा पेटी', enabled: 'सक्रिय', disabled: 'निष्क्रिय',
  newHabit: 'नई आदत', todayPlan: 'आज की योजना', all: 'सभी', archive: 'संग्रह', trash: 'कचरा पेटी', todaySummary: 'आज का सारांश',
  activeHabits: 'सक्रिय आदतें', longestStreak: 'सबसे लंबा क्रम', dayUnit: 'दिन', streakDays: 'दिन क्रम',
  musicOfDay: 'आज का गीत', anotherSong: 'दूसरा', listen: 'सुनें', playInApp: 'चलाएं', pause: 'रोकें',
  confirmDeleteTitle: 'क्या आप वाकई हटाना चाहते हैं?', moveToTrash: 'कचरा पेटी में रखें', deletePermanently: 'स्थायी हटाएं', restore: 'पुनर्स्थापित', emptyTrash: 'कचरा पेटी खाली है',
  unitLabel: 'इकाई', customUnitOption: 'अन्य…', customUnitPlaceholder: 'अपनी इकाई', reminderTimeLabel: 'समय', addTime: 'समय जोड़ें', removeTime: 'समय हटाएं',
  dayShorts: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
  reviewTitle: 'समीक्षा', generateReview: 'समीक्षा बनाएं', shareReport: 'साझा करें', copiedReport: 'कॉपी किया गया।',
  includeHabitsLabel: 'रिपोर्ट में आदतें जोड़ें (वैकल्पिक)', noHabitsSelectedHint: 'डिफ़ॉल्ट रूप से कोई आदत नहीं जोड़ी जाती।', includeHabitsInImage: 'छवि में प्रत्येक आदत का विवरण दिखाएं',
  visualReportTitle: 'छवि रिपोर्ट', copyText: 'पाठ कॉपी करें', downloadPng: 'डाउनलोड', shareNow: 'साझा करें',
  periodDaily: 'दैनिक', periodWeekly: 'साप्ताहिक', periodYearly: 'वार्षिक', goalsTitle: 'लक्ष्य', newGoal: 'नया लक्ष्य', whyLabel: 'क्यों?', pinToHome: 'होम पर दिखाएं', pinnedOnHome: 'होम पर है', restDayLabel: 'विश्राम दिवस',
  linkedHabitsLabel: 'जुड़ी आदतें', addHabitToGoal: 'जोड़ें', unlinkHabit: 'हटाएं', deleteGoalOnly: 'केवल लक्ष्य हटाएं', deleteGoalAndHabits: 'लक्ष्य व आदतें हटाएं',
  lettersTitle: 'भविष्य के नाम पत्र', newLetter: 'पत्र लिखें', sealForYear: 'सील करें', sealedUntil: 'खुलने की तारीख', daysLeft: 'दिन शेष', openLetter: 'खोलें',
  congratsTitle: 'बधाई हो!', congratsHabitDone: 'पूरा हुआ।', congratsDayComplete: 'आज की सभी आदतें पूरी हुईं!', congratsGoalSlotComplete: 'पूर्ण सूर्य!', congratsGoalComplete: '100% पूरा हुआ!', congratsReportComplete: 'इस अवधि में 100%!',
  timeOfDay: { morning: 'सुबह', afternoon: 'दोपहर', evening: 'शाम', anytime: 'कभी भी' },
  categories: { Saglik: 'स्वास्थ्य', Zihin: 'मन', Uretkenlik: 'उत्पादकता', Iliski: 'संबंध', Kisisel: 'व्यक्तिगत' },
  goalPeriods: { weekly: 'साप्ताहिक (7)', monthly: 'मासिक (30)', yearly: 'वार्षिक (52)' },
  reviewPeriods: { daily: 'दैनिक', weekly: 'साप्ताहिक', yearly: 'वार्षिक' },
  goalStages: { 0: 'विश्राम दिवस', 25: '25% · केंद्र', 50: '50% · चक्र', 75: '75% · किरणें', 100: '100% · पूर्ण सूर्य' },
};

const DICTIONARIES: Record<LanguageCode, TranslationStrings> = {
  tr: TR,
  en: EN,
  es: ES,
  fr: FR,
  de: DE,
  pt: PT,
  ru: RU,
  ar: AR,
  zh: ZH,
  ja: JA,
  hi: HI,
};

export function getStrings(lang: LanguageCode): TranslationStrings {
  return DICTIONARIES[lang] ?? TR;
}

export function getLanguageDir(lang: LanguageCode): 'ltr' | 'rtl' {
  return lang === 'ar' ? 'rtl' : 'ltr';
}

export function getMotivationQuote(ratePercent: number, lang: LanguageCode = 'tr'): string {
  const q = getStrings(lang).quotes;
  if (ratePercent >= 100) return q.perfect;
  if (ratePercent >= 80) return q.high;
  if (ratePercent >= 60) return q.good;
  if (ratePercent >= 35) return q.mid;
  if (ratePercent > 0) return q.low;
  return q.zero;
}
