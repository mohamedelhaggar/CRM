# وصلة CRM (Wasla CRM)

نظام إدارة علاقات العملاء والمحادثات السحابي (Conversational E-Commerce CRM SaaS) المصمم باللغة العربية (RTL-First) لتجار الأونلاين والشركات الصغيرة والمتوسطة في منطقة الشرق الأوسط وشمال أفريقيا (MENA).

## الميزات الأساسية (v1.0 MVP)
- **واجهة عربية أصيلة (RTL-First):** مصممة بـ Next.js وTailwind CSS بستايل `shadcn/ui` وخط `Cairo`.
- **مساحات عمل معزولة (Multi-tenant Workspaces):** مصادقة آمنة عبر Supabase Auth مع سياسات Row Level Security (RLS).
- **درع الدفع عند الاستلام (COD & RTO Shield):** لوحة Kanban تفاعلية بـ 6 مراحل مع تنبيه تلقائي للعملاء ذوي المرتجعات السابقة.
- **دليل عملاء ذكي:** توحيد تلقائي لأكواد الدول (`+20`, `+966`, `+971`) ومنع التكرار مع بحث عربي مرن.
- **صندوق وارد موحد (Unified Inbox):** فلترة القنوات + مؤشر تأخر الرد (SLA 15 دقيقة) + مساعد ذكاء اصطناعي «مقتصد في الرسائل» (Human-in-the-Loop).
- **جاهز للأتمتة:** نقطة استقبال Webhook (`/api/webhooks/leads`) جاهزة للربط مع Make.com وWhatsApp والمتاجر.

## متغيرات البيئة المطلوبة (Environment Variables)
راجع ملف `.env.example` لإضافة مفاتيح Supabase وGemini API في إعدادات Vercel.
