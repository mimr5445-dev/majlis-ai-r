# 🧠 مجلس العقول · Majlis AI

تطبيق ذكاء اصطناعي احترافي يحاكي **رحلة تفكير جماعية** بـ **20 عقلًا** موزّعين على **5 أسراب** متخصّصة، تشاهدهم يفكّرون مباشرة ثم يخرجون جوابًا منظّمًا بالمربّعات والأكواد. مبني على **Next.js 14** ومدعوم بـ **Gemini**، ومصمّم للهاتف (RTL عربي، ثابت لا يتحرك).

## ✨ المميزات

- **5 أسراب تفكير**: الكشّافة 🔭 · العقول 🧠 · الميزان ⚖️ · الشرارة 💡 · الحكواتي ✍️.
- **20 عضوًا بأسماء خيالية**، كل سرب يعالج مرحلة ثم يسلّم للتالي.
- **بث مباشر (Streaming)** تشاهد فيه التفكير والجواب يُكتب.
- **المفتاح محمي تمامًا**: كل طلبات Gemini تتم عبر السيرفر `/api/think` ولا يصل المفتاح للمتصفح.
- **واجهة عربية RTL** مضبوطة لـ iPhone 11 Pro Max (ثابتة مع دعم safe-area).

## 🚀 التشغيل محليًا

```bash
npm install
cp .env.example .env.local   # ثم ضع مفتاح Gemini
npm run dev
```

ثم افتح http://localhost:3000

## ☁️ النشر على Vercel

1. ارفع المشروع إلى GitHub.
2. في Vercel: **New Project** → اختر المستودع → **Import**.
3. في **Settings → Environment Variables** أضِف:
   - `GEMINI_API_KEY` = مفتاحك من Google AI Studio.
   - (اختياري) `GEMINI_MODEL` = `gemini-2.0-flash`.
4. اضغط **Deploy**. ✅

> ⚠️ لا تضع المفتاح في الكود أو داخل GitHub. فقط في متغيرات بيئة Vercel.

## 🧱 البنية

```
app/
  layout.tsx          التخطيط العام (RTL عربي)
  page.tsx            الواجهة الرئيسية
  globals.css         التنسيقات + تنسيق Markdown
  api/think/route.ts  مدار الرحلة (بث SSE + Gemini)
lib/
  agents.ts           الأسراب الخمسة + 20 عضوًا
  prompts.ts          بناء التوجيهات
  gemini.ts           الاتصال بـ Gemini (JSON + Streaming)
  types.ts            الأنواع
components/
  Header / ChatComposer / ThinkingJourney / SquadCard / AgentBubble / FinalAnswer
```

## 🔧 تخصيص

- عدّل الأسراب وأسماء الأعضاء من `lib/agents.ts`.
- غيّر سرعة ظهور التفكير من قيمة `setInterval` في `ThinkingJourney.tsx`.
