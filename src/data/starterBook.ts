import { BookData, MemoryPageData } from '../types/memory';

export const STARTER_BOOK: BookData = {
  id: 'starter-love-book',
  title: 'كتاب ذكرياتنا',
  subtitle: 'حكايات مصورة وكلمات مكتوبة من القلب لكل لحظة جمعتنا',
  coupleNames: 'يوسف & حبيبتي',
  startDate: 'منذ ١٤ فبراير ٢٠٢٤',
  coverTheme: 'burgundy',
  coverImageUrl: '/src/assets/images/memory_sunset_walk_1797116237335.jpg',
  ownerId: 'local-guest',
  isPublic: false,
  closingTitle: 'رسالة من القلب',
  closingMessage:
    'إلى أغلى إنسان في حياتي، كل صفحة في الكشكول ده هي ذكرى عشتها معاك من قلبي، ولسه قدامنا سنين كتير نكتب فيها أحلى حكايات.',
  signatureUrl: '',
};

export const STARTER_PAGES: MemoryPageData[] = [
  {
    id: 'page-first-coffee',
    bookId: 'starter-love-book',
    ownerId: 'local-guest',
    title: 'أول فنجان قهوة',
    caption:
      'في الصباح ده مكانش في كلام كتير، بس ضحكتك ونظرتك خلت اليوم كله يبدأ من جديد. لسه فاكر ريحة القهوة وصوت الأغنية الهادية اللي فضلت في بالي طول الأسبوع.',
    memoryDate: '١٤ فبراير ٢٠٢٤',
    location: 'الزمالك، القاهرة',
    mediaType: 'image',
    mediaUrl: '/src/assets/images/memory_first_coffee_1797116237100.jpg',
    orderIndex: 0,
    isFavorite: true,
  },
  {
    id: 'page-sunset-walk',
    bookId: 'starter-love-book',
    ownerId: 'local-guest',
    title: 'ممشى الغروب على البحر',
    caption:
      'مشينا جنب البحر من غير ما نبص في الساعة ولا نحسب الوقت. الشمس كانت بتغيب قدامنا، وإيدك في إيدي كانت كفاية تحسسني إن الدنيا كلها هادية ومطمئنة.',
    memoryDate: '٢٨ أبريل ٢٠٢٤',
    location: 'كورنيش الإسكندرية',
    mediaType: 'image',
    mediaUrl: '/src/assets/images/memory_sunset_walk_1797116237335.jpg',
    orderIndex: 1,
    isFavorite: true,
  },
  {
    id: 'page-rainy-window',
    bookId: 'starter-love-book',
    ownerId: 'local-guest',
    title: 'ليلة المطر والوردة',
    caption:
      'المطر كان بيخبط على الإزاز وإحنا جوه الدفا. الوردة دي لسه محتفظ بيها بين صفحات دفتري، شاهدة على أحلى سهرة حكينا فيها عن كل تفاصيل وأحلام بكره.',
    memoryDate: '١٢ نوفمبر ٢٠٢٤',
    location: 'وسط البلد',
    mediaType: 'image',
    mediaUrl: '/src/assets/images/memory_rainy_window_1797116240024.jpg',
    orderIndex: 2,
    isFavorite: false,
  },
  {
    id: 'page-starlight-dinner',
    bookId: 'starter-love-book',
    ownerId: 'local-guest',
    title: 'عشاء تحت الأنوار الدافئة',
    caption:
      'أحلى ليلة تحت السما والأنوار الصغيرة. في اللحظة دي اتمنيت إن كل سنيننا الجاية تفضل دايماً بنفس الدفا والضحكة اللي بتنوّر يومي.',
    memoryDate: '٣١ ديسمبر ٢٠٢٤',
    location: 'ليلة رأس السنة',
    mediaType: 'image',
    mediaUrl: '/src/assets/images/memory_starlight_night_1797116237680.jpg',
    orderIndex: 3,
    isFavorite: true,
  },
];
