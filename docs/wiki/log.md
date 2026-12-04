# Log

## [2026-12-04] update | پرداخت امن، اعتبار تأییدشده و چت داخلی: مدل‌های Order/Review/ChatThread/ChatMessage، درگاه زرین‌پال با callback ایدمپوتنت و درگاه آزمایشی صریح، آزادسازی وجه با تأیید خریدار یا ۷۲ ساعت، بازگشت وجه توسط فروشنده، نظر فقط برای سفارش تحویل‌شده، نشان تأیید پیامک، و ارسال با کد رهگیری. migration `20261204000000_add_orders_reviews_and_chat`. محدودیت‌ها: بازگشت وجه در پنل درگاه انجام می‌شود، ارسال فقط کد رهگیری است و چت پیوست ندارد.

## [2026-11-24] update | پنج ویژگی از رقبا: جست‌وجوی ذخیره‌شده با شمارندهٔ جدید (Vinted)، پیشنهاد قیمت خصوصی با انقضا و پذیرش/رد (Poshmark/Depop)، دنبال‌کردن فروشنده و اعلان آگهی جدید، قیمت‌گذاری ست تک‌فروشنده با تخفیف فروشنده، و مرکز اعلان‌ها. مدل‌های SavedSearch/SellerFollow/Offer/Notification، migration `20261124000000_add_social_offers_and_alerts`، پنل فروشنده اکنون دادهٔ واقعی نشان می‌دهد. پرداخت داخل تیپت هنوز وجود ندارد و پیشنهاد فقط سیگنال قیمت است.

## [2026-11-15] update | کانتینری‌سازی: Dockerfile چندمرحله‌ای (deps/builder/migrator/runner) با خروجی standalone، compose شامل postgres+migrate+web، endpoint سلامت `/api/health`، `force-dynamic` برای صفحات وابسته به دیتابیس، job ساخت ایمیج در CI و مستند `docs/DOCKER.md`. ساخت ایمیج در این محیط اجرا نشد (Docker موجود نیست).

## [2026-10-31] update | بهبودهای بک‌لاگ UI: پوسته‌ها و glass، گالری و وضعیت کالا، آپلود قابل‌بازیابی، کمد ذخیره‌های واقعی، ست‌سازی دستی، فیلترهای قابل‌حذف و تست markup؛ اصلاح تایپ لاگ Prisma و دادهٔ واقعی expansion. موارد پشتیبانی‌نشده و تست‌های بصری معوق در web/README.md ثبت شد.

## [2026-10-26] update | بازبینی رقابتی/UI و اصلاح فیلتر جست‌وجو: فیلدهای خالی قیمت دیگر خطا نمی‌دهند و محدودهٔ معکوس پیام بازیابی نشان می‌دهد، فیلتر سایز و حداقل قیمت به فرم اضافه شد (هر دو از قبل در `items.ts` بودند)، لینک پرش به محتوا و اصلاح حالت فعال ناوبری؛ ثبت در [[concepts/frontend-ui]]

## [2026-10-17] update | سخت‌سازی production: CSRF هم‌مبدأ برای APIهای تغییردهنده، چرخش session هنگام OTP، هدرهای امنیتی، لاگ ساختاریافتهٔ queryهای DB، workflowهای CodeQL/Semgrep/Gitleaks/SBOM، Dependabot و مستند معماری/threat model؛ ثبت در [[overview]] و [[concepts/tech-stack]]

## [2026-10-11] update | انتقال UI به تم شیشه‌ای Turquoise (VibeFarsi): توکن‌های glass، `surface-glass`، هدر/ناوبری مات، کارت‌ها و لندینگ؛ به‌روزرسانی [[concepts/frontend-ui]] / [[overview]] / [[index]] / [[concepts/tech-stack]]

## [2026-10-11] update | کامل‌شدن کنترل تغییر گروهی وضعیت فروشنده: endpoint و پنل اکنون همهٔ وضعیت‌های `ACTIVE`، `RESERVED`، `SOLD` و `REMOVED` را با همان گزارش نتیجهٔ جزئی پشتیبانی می‌کنند؛ ثبت قرارداد در [[entities/seller]].

## [2026-10-11] update | تکمیل دادهٔ سنجه‌های لانچ: بازشدن صفحهٔ آیتم تعامل `VIEW` و کلیک روی هر راه تماس فروشنده `CONTACT_SELLER` را ثبت می‌کند، بدون مسدودکردن مسیر تماس؛ ثبت قرارداد در [[entities/item]] و [[concepts/frontend-ui]].

## [2026-10-11] update | جایگزینی داشبوردهای نمونه با aggregateهای فقط‌خواندنی پایگاه داده: `/metrics` تعداد آگهی، کاربر، وضعیت‌های فعال/فروخته، دسته‌ها و نرخ تعامل واقعی را نمایش می‌دهد و `/expansion` امتیاز بازار را از عرضه، تعامل و فروشندگان یکتای واقعی می‌سازد؛ ثبت قرارداد در [[concepts/frontend-ui]].

## [2026-10-11] update | تکمیل تماس فروشنده برای آگهی‌های واقعی: فیلدهای اختیاری `contactPhone`، `whatsappUrl` و `telegramUrl` در `User` با migration و API احرازشده ذخیره می‌شوند؛ `/items/[id]` پیوندهای موجود را نمایش می‌دهد و نبود واتساپ/تلگرام را صریحاً غیرفعال نشان می‌دهد. ثبت قرارداد در [[entities/item]] و [[entities/seller]].

## [2026-10-11] update | ارتقای پیش‌نمایش‌های فاز ۳ در `/checkout` و `/chat`: مراحل روشن، CTAهای بازگشت، حالت‌های غیرفعال و متن صریحِ بدون پرداخت یا ارسال واقعی؛ افزودن [[concepts/frontend-ui]] برای قرارداد مشترک ComingSoonBanner و دسترس‌پذیری.

## [2026-10-11] update | تبدیل `/ingestion` به جریان ورود دستیِ URL-یار: بررسی نشست و redirect ورود، اعتبارسنجی Zod، آپلود تصویر و ثبت با API آیتم، همراه با حالت‌های loading/error/success؛ URL منبع فعلاً scrape یا ذخیره نمی‌شود. ثبت قرارداد در [[entities/item]] و [[concepts/frontend-ui]]

## [2026-10-11] update | پیاده‌سازی رتبه‌بندی قواعدی فید با وزن‌های دسته، رنگ، سایز، بودجهٔ تدریجی و تازگی؛ افزودن تست و حالت‌های loading/error در `/feed` و مستندسازی فرمول در [[concepts/ai-discovery]]

## [2026-10-11] update | افزودن تغییر گروهی وضعیت آگهی‌های فروشنده با endpoint احرازشده، اعتبارسنجی UUID و گزارش نتیجهٔ جزئی؛ ثبت قرارداد در [[entities/seller]]، [[entities/item]] و [[concepts/frontend-ui]]

## [2026-09-19] update | اولین اجرای واقعی CI روی PR #۲۴ سبز شد (۹/۹ گام: install → prisma generate → lint → type-check → test → build)؛ ثبت نتیجه در [[concepts/tech-stack]] و [[overview]] — یعنی `prisma generate` با فلگ `postgresqlExtensions` و `next build` روی اسکلت فعلی تأیید شدند

## [2026-09-19] update | بازبینی و همگام‌سازی ویکی با کامیت `41856db`: اصلاح ادعای کهنه در [[entities/interaction]] (منطق ساخت بردار سلیقه از `RecommendationService` به `matching.ts` منتقل شده)، افزودن `rankItems`/`cosineSimilarity` و شرح tie-break فید به [[entities/style-profile]]، تغییر گام نصب CI به شرطی (`npm ci` وقتی `package-lock.json` موجود است، وگرنه `npm install`) و مستندسازی آن + ثبت دقیق وضعیت تأیید در [[concepts/tech-stack]]؛ آینه‌ی GitHub Wiki هم با همین محتوا به‌روز شد

## [2026-09-19] update | رفع بلاکر CI: افزودن `previewFeatures = ["postgresqlExtensions"]` به generator در `schema.prisma` (بدون آن `extensions = [vector]` نامعتبر است و `prisma generate` در مرحله‌ی CI شکست می‌خورد)؛ به‌روزرسانی ارجاع‌های شماره‌خط `schema.prisma` در ۷ صفحه‌ی entities/concepts به‌خاطر جابه‌جایی ۳ خطی؛ ثبت وضعیت تأییدنشده‌ی اولین run در [[concepts/tech-stack]]

## [2026-09-19] update | افزودن LICENSE (Apache-2.0) + ارجاع در README (#۱۶)؛ راه‌اندازی CI گیت‌هاب — lint/type-check/test/build روی Node 20 (#۱۵)؛ راه‌اندازی Vitest + پیاده‌سازی منطق دامنه‌ی تطابق سلیقه در `web/src/lib/matching.ts` و تست‌های واحد آن (#۱۷)؛ به‌روزرسانی صفحات tech-stack / ai-discovery / style-profile / overview

## [2026-08-16] setup | ایجاد اسکلت ویکی دانش (docs/wiki) از روی PRD/دیتامدل؛ افزودن AGENTS.md با دستورالعمل نگهداری؛ افزودن ۹ Issue جدید (زیرساخت CI/تست/LICENSE/migration/OTP + فیچرهای cold-start/عکاسی/متریک/درآمد)؛ محتوای مشابه برای GitHub Wiki آماده شد (در انتظار ساخت اولین صفحه از طریق وب — محدودیت پلتفرم گیت‌هاب)
