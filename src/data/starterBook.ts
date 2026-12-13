import { BookData, MemoryPageData } from '../types/memory';

export const STARTER_BOOK: BookData = {
  id: 'starter-love-book',
  title: 'كتاب ذكرياتنا',
  subtitle: 'حكايات مصورة وكلمات مكتوبة من القلب لكل لحظة جمعتنا',
  coupleNames: 'يوسف & صفا',
  startDate: 'منذ ٢٣ سبتمبر ٢٠٢٦',
  coverTheme: 'midnight',
  coverImageUrl: '/uploads/1797122973302-170daf76dec8.jpg',
  ownerId: 'local-guest',
  isPublic: false,
  closingTitle: 'رسالة من القلب',
  closingMessage:
    'اللي عاوزك تعرفي اني بحبك بجد وعمري م هخزلك ابدا و وعايزك تثقي فيا عارف انك بتحاولي و عايزك تفضلي تحاولي و تعرفي اني هبقي قد الثقه و عايزك تغلطي و تزعلي هفضل فضهرك دايما وعايزك تفضلي ومتاكده انك معاكي راجل يحميكي ويعرف يحافظ عليكي  بحبك للأبد و بقيتي كل حاجة حلوة ف حياتي ربنا يقدرني واسعدك و افرحك يروح قلبي',
  signatureUrl: '/uploads/saved-signature.jpg',
};

export const STARTER_PAGES: MemoryPageData[] = [
  {
    id: 'page-first-coffee',
    bookId: 'starter-love-book',
    ownerId: 'local-guest',
    title: 'كانت أول مره ننزل لوحدنا وكان احلى يوم',
    caption:
      'في اليوم ده مكانش في كلام كتير، بس ضحكتك ونظرتك خلت اليوم كله يبدأ من جديد. لسه فاكر كل حاجه و ودي كانت أول صوره لينا لوحدنا',
    memoryDate: '٢٥ سبتمبر ٢٠٢٦',
    location: 'ف العربيه',
    mediaType: 'image',
    mediaUrl: '/uploads/1797117805451-82a5d8696026.jpg',
    orderIndex: 0,
    isFavorite: false,
  },
  {
    id: 'page-sunset-walk',
    bookId: 'starter-love-book',
    ownerId: 'local-guest',
    title: 'كانت أول مره تشاركيني ف حاجه بعملها',
    caption:
      'جيتي معايا تصوير و حسستيني اني مش لوحدي وكنت مبسوط مع ان مكنش لسه فيه مبنا حاجه بس كنت مبسوط اوي والله',
    memoryDate: '٢٦ سبتمبر ٢٠٢٦',
    location: 'ليو',
    mediaType: 'image',
    mediaUrl: '/uploads/1797118533147-fb2ff2aafad8.jpg',
    orderIndex: 1,
    isFavorite: true,
  },
  {
    id: 'page-rainy-window',
    bookId: 'starter-love-book',
    ownerId: 'local-guest',
    title: 'كانت احلى سفريه ف حياتي',
    caption:
      'كانت احلى سفريه ف دنيا بالنسبالي كنت مبسوط عشان كنتي معايا و قضيت احلى وقت معاكي وعرفتك اكتر و حسيت ساعتها اني عايزك معايا',
    memoryDate: '٢٩ سبتمبر ٢٠٢٦',
    location: 'مدينتي',
    mediaType: 'image',
    mediaUrl: '/uploads/1797119118971-3c0a55c6d85b.jpg',
    orderIndex: 2,
    isFavorite: false,
  },
  {
    id: 'page-starlight-dinner',
    bookId: 'starter-love-book',
    ownerId: 'local-guest',
    title: 'كان ساعتها أول مره معرفش اخد قرار',
    caption:
      'كان أول مره معرفش اخد قرار كنت خايف اعترفلك ب حاجه وانتي متكونيش عايزه ف كانت بالنسبالي هتبقي وحشه و كنت خايف ساعتها اقولك احنا اي',
    memoryDate: '٣٠ سبتمبر ٢٠٢٦',
    location: '٣٣',
    mediaType: 'video',
    mediaUrl: '/uploads/1797120262297-6e0aa69a2f25.mp4',
    orderIndex: 3,
    isFavorite: true,
  },
  {
    id: 'local_1797124134473',
    bookId: 'starter-love-book',
    ownerId: 'local-guest',
    title: 'عيد ميلادي واحلى يوم ف حياتي',
    caption:
      'كان أول مره من سنين احس اني مبسوط بجد و فاجئتني احلى مفاجأة وبجد كنت مبسوط اليوم دا وهنا حسيت اني بحبك بجد',
    memoryDate: '٢٣ أكتوبر ٢٠٢٦',
    location: 'ديت',
    mediaType: 'image',
    mediaUrl: '/uploads/1797120330056-a2cd85dc4d82.jpg',
    orderIndex: 4,
    isFavorite: false,
  },
  {
    id: 'local_1797124593558',
    bookId: 'starter-love-book',
    ownerId: 'local-guest',
    title: 'يوم العبس',
    caption:
      'كان يوم غريب ضحكنا وهزرنا واتخنقنا وعملنا كل حاجه و كان يوم غريب وحلو اوي',
    memoryDate: '٢٥ أكتوبر ٢٠٢٦',
    location: 'ريلاكس',
    mediaType: 'image',
    mediaUrl: '/uploads/1797120820925-0cd073cc221d.jpg',
    orderIndex: 5,
    isFavorite: false,
  },
];
