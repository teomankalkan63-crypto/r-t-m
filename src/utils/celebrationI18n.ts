import type { LanguageCode } from '../types';

export interface CelebrationStrings {
  dailyCompleteTitle: string;
  goalCompleteTitle: string;
  goalSlotCompleteTitle: string;
  completedItemsLabel: string;
  dayStreakSuffix: string;
  shareImage: string;
  downloadImage: string;
  addQuoteToImage: string;
  removeQuoteFromImage: string;
  openDayView: string;
  dateJumpHint: string;
  overflowTitle: string;
  overflowBody: (title: string, total: number, capacity: number, unit: string) => string;
  overflowAcknowledge: string;
  overflowUndo: string;
}

const CELEBRATION_DICT: Record<LanguageCode, CelebrationStrings> = {
  tr: {
    dailyCompleteTitle: 'Tebrikler! Günlük hedefin tamamlandı',
    goalCompleteTitle: 'Tebrikler! Hedefin tamamen bitti',
    goalSlotCompleteTitle: 'Tebrikler! Bugünkü hedef tamamlandı',
    completedItemsLabel: 'Tamamlananlar',
    dayStreakSuffix: 'gün seri',
    shareImage: 'Paylaş',
    downloadImage: 'İndir',
    addQuoteToImage: 'Sözü görsele ekle',
    removeQuoteFromImage: 'Sözü görselden çıkar',
    openDayView: 'Saatlik aç',
    dateJumpHint: 'GG.AA.YYYY',
    overflowTitle: 'Süre sınırı aşıldı',
    overflowBody: (title, total, capacity, unit) =>
      `“${title}” eklendiğinde bu bölümün süresi ${total} ${unit} oluyor (sınır: ${capacity} ${unit}).`,
    overflowAcknowledge: 'Farkındayım',
    overflowUndo: 'Geri al',
  },
  en: {
    dailyCompleteTitle: 'Congrats! Daily goal complete',
    goalCompleteTitle: 'Congrats! Goal fully achieved',
    goalSlotCompleteTitle: 'Congrats! Today’s goal is done',
    completedItemsLabel: 'Completed',
    dayStreakSuffix: 'day streak',
    shareImage: 'Share',
    downloadImage: 'Download',
    addQuoteToImage: 'Add quote to image',
    removeQuoteFromImage: 'Remove quote from image',
    openDayView: 'Open hourly',
    dateJumpHint: 'DD.MM.YYYY',
    overflowTitle: 'Slot duration exceeded',
    overflowBody: (title, total, capacity, unit) =>
      `Adding “${title}” brings this slot to ${total} ${unit} (limit: ${capacity} ${unit}).`,
    overflowAcknowledge: 'I understand',
    overflowUndo: 'Undo',
  },
  es: {
    dailyCompleteTitle: '¡Felicidades! Meta diaria completada',
    goalCompleteTitle: '¡Felicidades! Meta lograda por completo',
    goalSlotCompleteTitle: '¡Felicidades! Objetivo de hoy listo',
    completedItemsLabel: 'Completados',
    dayStreakSuffix: 'días seguidos',
    shareImage: 'Compartir',
    downloadImage: 'Descargar',
    addQuoteToImage: 'Añadir frase a la imagen',
    removeQuoteFromImage: 'Quitar frase de la imagen',
    openDayView: 'Ver horas',
    dateJumpHint: 'DD.MM.AAAA',
    overflowTitle: 'Duración excedida',
    overflowBody: (title, total, capacity, unit) =>
      `Al añadir “${title}”, este espacio suma ${total} ${unit} (límite: ${capacity} ${unit}).`,
    overflowAcknowledge: 'Lo entiendo',
    overflowUndo: 'Deshacer',
  },
  fr: {
    dailyCompleteTitle: 'Bravo ! Objectif du jour atteint',
    goalCompleteTitle: 'Bravo ! Objectif entièrement atteint',
    goalSlotCompleteTitle: 'Bravo ! Étape du jour terminée',
    completedItemsLabel: 'Terminés',
    dayStreakSuffix: 'jours de suite',
    shareImage: 'Partager',
    downloadImage: 'Télécharger',
    addQuoteToImage: 'Ajouter la citation',
    removeQuoteFromImage: 'Retirer la citation',
    openDayView: 'Vue horaire',
    dateJumpHint: 'JJ.MM.AAAA',
    overflowTitle: 'Durée dépassée',
    overflowBody: (title, total, capacity, unit) =>
      `Avec « ${title} », ce créneau atteint ${total} ${unit} (limite : ${capacity} ${unit}).`,
    overflowAcknowledge: 'J’ai compris',
    overflowUndo: 'Annuler',
  },
  de: {
    dailyCompleteTitle: 'Glückwunsch! Tagesziel erreicht',
    goalCompleteTitle: 'Glückwunsch! Ziel komplett erreicht',
    goalSlotCompleteTitle: 'Glückwunsch! Heutiges Ziel geschafft',
    completedItemsLabel: 'Erledigt',
    dayStreakSuffix: 'Tage in Folge',
    shareImage: 'Teilen',
    downloadImage: 'Speichern',
    addQuoteToImage: 'Spruch ins Bild einfügen',
    removeQuoteFromImage: 'Spruch entfernen',
    openDayView: 'Stundenansicht',
    dateJumpHint: 'TT.MM.JJJJ',
    overflowTitle: 'Zeitlimit überschritten',
    overflowBody: (title, total, capacity, unit) =>
      `Mit „${title}“ kommt dieser Abschnitt auf ${total} ${unit} (Limit: ${capacity} ${unit}).`,
    overflowAcknowledge: 'Verstanden',
    overflowUndo: 'Rückgängig',
  },
  hi: {
    dailyCompleteTitle: 'बधाई हो! आज का लक्ष्य पूरा हुआ',
    goalCompleteTitle: 'बधाई हो! लक्ष्य पूरी तरह पूरा हुआ',
    goalSlotCompleteTitle: 'बधाई हो! आज का चरण पूरा हुआ',
    completedItemsLabel: 'पूर्ण',
    dayStreakSuffix: 'दिन लगातार',
    shareImage: 'शेयर करें',
    downloadImage: 'डाउनलोड',
    addQuoteToImage: 'इमेज में वाक्य जोड़ें',
    removeQuoteFromImage: 'वाक्य हटाएं',
    openDayView: 'घंटे देखें',
    dateJumpHint: 'DD.MM.YYYY',
    overflowTitle: 'समय सीमा पार हो गई',
    overflowBody: (title, total, capacity, unit) =>
      `“${title}” जोड़ने पर यह समय ${total} ${unit} हो जाता है (सीमा: ${capacity} ${unit})।`,
    overflowAcknowledge: 'समझ गया',
    overflowUndo: 'पूर्ववत करें',
  },
  pt: {
    dailyCompleteTitle: 'Parabéns! Meta diária concluída',
    goalCompleteTitle: 'Parabéns! Meta totalmente concluída',
    goalSlotCompleteTitle: 'Parabéns! Etapa de hoje concluída',
    completedItemsLabel: 'Concluídos',
    dayStreakSuffix: 'dias seguidos',
    shareImage: 'Compartilhar',
    downloadImage: 'Baixar',
    addQuoteToImage: 'Adicionar frase à imagem',
    removeQuoteFromImage: 'Remover frase da imagem',
    openDayView: 'Ver horas',
    dateJumpHint: 'DD.MM.AAAA',
    overflowTitle: 'Tempo excedido',
    overflowBody: (title, total, capacity, unit) =>
      `Com “${title}”, este espaço soma ${total} ${unit} (limite: ${capacity} ${unit}).`,
    overflowAcknowledge: 'Entendi',
    overflowUndo: 'Desfazer',
  },
  ru: {
    dailyCompleteTitle: 'Поздравляем! Цель дня выполнена',
    goalCompleteTitle: 'Поздравляем! Цель полностью достигнута',
    goalSlotCompleteTitle: 'Поздравляем! Этап дня завершён',
    completedItemsLabel: 'Выполнено',
    dayStreakSuffix: 'дн. подряд',
    shareImage: 'Поделиться',
    downloadImage: 'Скачать',
    addQuoteToImage: 'Добавить фразу на карточку',
    removeQuoteFromImage: 'Убрать фразу',
    openDayView: 'По часам',
    dateJumpHint: 'ДД.ММ.ГГГГ',
    overflowTitle: 'Превышено время слота',
    overflowBody: (title, total, capacity, unit) =>
      `С блоком «${title}» этот слот займёт ${total} ${unit} (лимит: ${capacity} ${unit}).`,
    overflowAcknowledge: 'Понимаю',
    overflowUndo: 'Отменить',
  },
  ar: {
    dailyCompleteTitle: 'مبروك! اكتمل هدف اليوم',
    goalCompleteTitle: 'مبروك! تحقق الهدف بالكامل',
    goalSlotCompleteTitle: 'مبروك! اكتملت خطوة اليوم',
    completedItemsLabel: 'المكتمل',
    dayStreakSuffix: 'أيام متتالية',
    shareImage: 'مشاركة',
    downloadImage: 'تنزيل',
    addQuoteToImage: 'إضافة العبارة للصورة',
    removeQuoteFromImage: 'إزالة العبارة من الصورة',
    openDayView: 'عرض الساعات',
    dateJumpHint: 'DD.MM.YYYY',
    overflowTitle: 'تم تجاوز مدة الفترة',
    overflowBody: (title, total, capacity, unit) =>
      `عند إضافة «${title}» يصبح المجموع ${total} ${unit} (الحد: ${capacity} ${unit}).`,
    overflowAcknowledge: 'أدرك ذلك',
    overflowUndo: 'تراجع',
  },
  zh: {
    dailyCompleteTitle: '恭喜！今日目标已完成',
    goalCompleteTitle: '恭喜！目标已全部达成',
    goalSlotCompleteTitle: '恭喜！今日进度已完成',
    completedItemsLabel: '已完成',
    dayStreakSuffix: '天连续',
    shareImage: '分享',
    downloadImage: '下载',
    addQuoteToImage: '将格言加入图片',
    removeQuoteFromImage: '移除格言',
    openDayView: '查看时段',
    dateJumpHint: 'DD.MM.YYYY',
    overflowTitle: '超出时段时长',
    overflowBody: (title, total, capacity, unit) =>
      `放入“${title}”后该时段累计 ${total} ${unit}（上限：${capacity} ${unit}）。`,
    overflowAcknowledge: '我知道了',
    overflowUndo: '撤销',
  },
  ja: {
    dailyCompleteTitle: 'おめでとうございます！今日の目標を達成しました',
    goalCompleteTitle: 'おめでとうございます！目標を完全達成しました',
    goalSlotCompleteTitle: 'おめでとうございます！今日の分が完了しました',
    completedItemsLabel: '完了',
    dayStreakSuffix: '日連続',
    shareImage: 'シェア',
    downloadImage: '保存',
    addQuoteToImage: '画像に言葉を追加',
    removeQuoteFromImage: '言葉を外す',
    openDayView: '時間表示を開く',
    dateJumpHint: 'DD.MM.YYYY',
    overflowTitle: '時間枠を超えています',
    overflowBody: (title, total, capacity, unit) =>
      `「${title}」を入れるとこの枠は合計 ${total} ${unit} になります（上限：${capacity} ${unit}）。`,
    overflowAcknowledge: '理解しました',
    overflowUndo: '元に戻す',
  },
};

export function getCelebrationStrings(lang: LanguageCode): CelebrationStrings {
  return CELEBRATION_DICT[lang] ?? CELEBRATION_DICT.tr;
}
