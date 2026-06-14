export type Agent = { id: string; name: string }

export type Squad = {
  id: string
  name: string
  emoji: string
  role: string
  mission: string
  gradient: string
  glow: string
  agents: Agent[]
}

export const SQUADS: Squad[] = [
  {
    id: 'scouts',
    name: 'سرب الكشّافة',
    emoji: '🔭',
    role: 'تفكيك السؤال واستكشاف زواياه',
    mission:
      'حلّل السؤال وفكّكه إلى أهم الزوايا والنقاط الجوهرية التي يجب أن يعالجها الجواب، وافهم النية الحقيقية للسائل.',
    gradient: 'from-sky-500 to-cyan-400',
    glow: 'shadow-sky-500/30',
    agents: [
      { id: 'scout-1', name: 'نَوّاف' },
      { id: 'scout-2', name: 'رَصْد' },
      { id: 'scout-3', name: 'فَجْر' },
      { id: 'scout-4', name: 'بوصلة' },
    ],
  },
  {
    id: 'minds',
    name: 'سرب العقول',
    emoji: '🧠',
    role: 'التحليل العميق لكل نقطة',
    mission:
      'خُذ النقاط التي حدّدها الكشّافة وحلّل كل واحدة بعمق: الأسباب والتفاصيل والمعلومات الدقيقة المرتبطة بها.',
    gradient: 'from-violet-500 to-fuchsia-400',
    glow: 'shadow-violet-500/30',
    agents: [
      { id: 'mind-1', name: 'لَبيب' },
      { id: 'mind-2', name: 'فِكر' },
      { id: 'mind-3', name: 'نظرة' },
      { id: 'mind-4', name: 'عُمق' },
    ],
  },
  {
    id: 'scales',
    name: 'سرب الميزان',
    emoji: '⚖️',
    role: 'التقييم والنقد واكتشاف الثغرات',
    mission:
      'قيّم التحليل بحياد: اكتشف الثغرات والافتراضات الخاطئة والمخاطر، ووازن بين الخيارات المطروحة.',
    gradient: 'from-amber-500 to-orange-400',
    glow: 'shadow-amber-500/30',
    agents: [
      { id: 'scale-1', name: 'مِحَكّ' },
      { id: 'scale-2', name: 'رَزين' },
      { id: 'scale-3', name: 'شاهين' },
      { id: 'scale-4', name: 'عِيار' },
    ],
  },
  {
    id: 'sparks',
    name: 'سرب الشرارة',
    emoji: '💡',
    role: 'تركيب الحلول والأفكار',
    mission:
      'ركّب من كل ما سبق حلًّا متماسكًا ومبتكرًا، وحوّل التحليل والنقد إلى خطوات وأفكار عملية قابلة للتطبيق.',
    gradient: 'from-emerald-500 to-teal-400',
    glow: 'shadow-emerald-500/30',
    agents: [
      { id: 'spark-1', name: 'وَهَج' },
      { id: 'spark-2', name: 'قَدّاح' },
      { id: 'spark-3', name: 'إبداع' },
      { id: 'spark-4', name: 'شُعلة' },
    ],
  },
  {
    id: 'tellers',
    name: 'سرب الحكواتي',
    emoji: '✍️',
    role: 'صياغة الجواب النهائي وسرده',
    mission:
      'خطّط لكيفية صياغة الجواب النهائي بأسلوب منظّم وجميل وواضح، مرتّب في أقسام ومربّعات، مع أمثلة وأكواد عند الحاجة.',
    gradient: 'from-rose-500 to-pink-400',
    glow: 'shadow-rose-500/30',
    agents: [
      { id: 'teller-1', name: 'راوي' },
      { id: 'teller-2', name: 'بَيان' },
      { id: 'teller-3', name: 'نَسَق' },
      { id: 'teller-4', name: 'مِداد' },
    ],
  },
]

export const TOTAL_AGENTS = SQUADS.reduce((n, s) => n + s.agents.length, 0)
