/* 114-Surah reference dataset: [Arabic, transliteration, first Mushaf page].
 * Page numbers follow the standard 604-page Madani Mushaf.
 * [OPEN DECISION OD-03] verify against the owner's physical Mushaf edition. */
(function () {
  'use strict';
  const RMS = (window.RMS = window.RMS || {});

  const RAW = [
    ['الفاتحة', 'Al-Fatihah', 1], ['البقرة', 'Al-Baqarah', 2], ['آل عمران', 'Ali Imran', 50], ['النساء', 'An-Nisa', 77],
    ['المائدة', 'Al-Ma\'idah', 106], ['الأنعام', 'Al-An\'am', 128], ['الأعراف', 'Al-A\'raf', 151], ['الأنفال', 'Al-Anfal', 177],
    ['التوبة', 'At-Tawbah', 187], ['يونس', 'Yunus', 208], ['هود', 'Hud', 221], ['يوسف', 'Yusuf', 235],
    ['الرعد', 'Ar-Ra\'d', 249], ['إبراهيم', 'Ibrahim', 255], ['الحجر', 'Al-Hijr', 262], ['النحل', 'An-Nahl', 267],
    ['الإسراء', 'Al-Isra', 282], ['الكهف', 'Al-Kahf', 293], ['مريم', 'Maryam', 305], ['طه', 'Ta-Ha', 312],
    ['الأنبياء', 'Al-Anbiya', 322], ['الحج', 'Al-Hajj', 332], ['المؤمنون', 'Al-Mu\'minun', 342], ['النور', 'An-Nur', 350],
    ['الفرقان', 'Al-Furqan', 359], ['الشعراء', 'Ash-Shu\'ara', 367], ['النمل', 'An-Naml', 377], ['القصص', 'Al-Qasas', 385],
    ['العنكبوت', 'Al-Ankabut', 396], ['الروم', 'Ar-Rum', 404], ['لقمان', 'Luqman', 411], ['السجدة', 'As-Sajdah', 415],
    ['الأحزاب', 'Al-Ahzab', 418], ['سبأ', 'Saba', 428], ['فاطر', 'Fatir', 434], ['يس', 'Ya-Sin', 440],
    ['الصافات', 'As-Saffat', 446], ['ص', 'Sad', 453], ['الزمر', 'Az-Zumar', 458], ['غافر', 'Ghafir', 467],
    ['فصلت', 'Fussilat', 477], ['الشورى', 'Ash-Shura', 483], ['الزخرف', 'Az-Zukhruf', 489], ['الدخان', 'Ad-Dukhan', 496],
    ['الجاثية', 'Al-Jathiyah', 499], ['الأحقاف', 'Al-Ahqaf', 502], ['محمد', 'Muhammad', 507], ['الفتح', 'Al-Fath', 511],
    ['الحجرات', 'Al-Hujurat', 515], ['ق', 'Qaf', 518], ['الذاريات', 'Adh-Dhariyat', 520], ['الطور', 'At-Tur', 523],
    ['النجم', 'An-Najm', 526], ['القمر', 'Al-Qamar', 528], ['الرحمن', 'Ar-Rahman', 531], ['الواقعة', 'Al-Waqi\'ah', 534],
    ['الحديد', 'Al-Hadid', 537], ['المجادلة', 'Al-Mujadila', 542], ['الحشر', 'Al-Hashr', 545], ['الممتحنة', 'Al-Mumtahanah', 549],
    ['الصف', 'As-Saff', 551], ['الجمعة', 'Al-Jumu\'ah', 553], ['المنافقون', 'Al-Munafiqun', 554], ['التغابن', 'At-Taghabun', 556],
    ['الطلاق', 'At-Talaq', 558], ['التحريم', 'At-Tahrim', 560], ['الملك', 'Al-Mulk', 562], ['القلم', 'Al-Qalam', 564],
    ['الحاقة', 'Al-Haqqah', 566], ['المعارج', 'Al-Ma\'arij', 568], ['نوح', 'Nuh', 570], ['الجن', 'Al-Jinn', 572],
    ['المزمل', 'Al-Muzzammil', 574], ['المدثر', 'Al-Muddaththir', 575], ['القيامة', 'Al-Qiyamah', 577], ['الإنسان', 'Al-Insan', 578],
    ['المرسلات', 'Al-Mursalat', 580], ['النبأ', 'An-Naba', 582], ['النازعات', 'An-Nazi\'at', 583], ['عبس', 'Abasa', 585],
    ['التكوير', 'At-Takwir', 586], ['الانفطار', 'Al-Infitar', 587], ['المطففين', 'Al-Mutaffifin', 587], ['الانشقاق', 'Al-Inshiqaq', 589],
    ['البروج', 'Al-Buruj', 590], ['الطارق', 'At-Tariq', 591], ['الأعلى', 'Al-A\'la', 591], ['الغاشية', 'Al-Ghashiyah', 592],
    ['الفجر', 'Al-Fajr', 593], ['البلد', 'Al-Balad', 594], ['الشمس', 'Ash-Shams', 595], ['الليل', 'Al-Layl', 595],
    ['الضحى', 'Ad-Duha', 596], ['الشرح', 'Ash-Sharh', 596], ['التين', 'At-Tin', 597], ['العلق', 'Al-Alaq', 597],
    ['القدر', 'Al-Qadr', 598], ['البينة', 'Al-Bayyinah', 598], ['الزلزلة', 'Az-Zalzalah', 599], ['العاديات', 'Al-Adiyat', 599],
    ['القارعة', 'Al-Qari\'ah', 600], ['التكاثر', 'At-Takathur', 600], ['العصر', 'Al-Asr', 601], ['الهمزة', 'Al-Humazah', 601],
    ['الفيل', 'Al-Fil', 601], ['قريش', 'Quraysh', 602], ['الماعون', 'Al-Ma\'un', 602], ['الكوثر', 'Al-Kawthar', 602],
    ['الكافرون', 'Al-Kafirun', 603], ['النصر', 'An-Nasr', 603], ['المسد', 'Al-Masad', 603], ['الإخلاص', 'Al-Ikhlas', 604],
    ['الفلق', 'Al-Falaq', 604], ['الناس', 'An-Nas', 604]
  ];

  const LIST = RAW.map((r, i) => ({ number: i + 1, ar: r[0], en: r[1], page: r[2] }));

  function normLatin(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function normArabic(s) {
    return String(s || '')
      .replace(/[ً-ٰٟـ]/g, '')
      .replace(/[آأإٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/\s+/g, '');
  }
  const hasArabic = (s) => /[؀-ۿ]/.test(s);

  function byNumber(n) { return LIST[n - 1] || null; }

  /** Surah that is open at the END of the given page (last surah starting on/before it). */
  function detectEnd(page) {
    if (!Number.isInteger(page) || page < 1 || page > 604) return null;
    let found = LIST[0];
    for (const s of LIST) { if (s.page <= page) found = s; else break; }
    return found;
  }

  /** Surah at the START of the given page: first surah beginning on it, else the one continuing from before. */
  function detectStart(page) {
    if (!Number.isInteger(page) || page < 1 || page > 604) return null;
    const starting = LIST.find((s) => s.page === page);
    if (starting) return starting;
    return detectEnd(page);
  }

  function search(query) {
    const q = String(query || '').trim();
    if (!q) return LIST.slice();
    if (/^\d+$/.test(q)) {
      const n = parseInt(q, 10);
      const set = new Map();
      if (byNumber(n)) set.set(n, byNumber(n));
      LIST.filter((s) => s.page === n).forEach((s) => set.set(s.number, s));
      const containing = detectEnd(n);
      if (containing) set.set(containing.number, containing);
      return Array.from(set.values()).sort((a, b) => a.number - b.number);
    }
    if (hasArabic(q)) {
      const nq = normArabic(q);
      return LIST.filter((s) => normArabic(s.ar).includes(nq));
    }
    const nq = normLatin(q);
    if (!nq) return LIST.slice();
    return LIST.filter((s) => normLatin(s.en).includes(nq));
  }

  RMS.surahs = { list: LIST, byNumber, detectStart, detectEnd, search };
})();
