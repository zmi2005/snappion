# یادداشت

API قابل اجرای پروژه همین پوشهٔ `backend` است (NestJS).

فایل‌های قدیمی این مسیر (`snappion-api.ts` و `0002_snappion.sql`) پیش‌نویس اتصال به اپ زنده بودند. منطق همان دامنه حالا در `src/snappion`، `src/admin` و `src/auth` پیاده شده و اسکیمای Postgres در `db/schema.sql` است. سرور هنگام بالا آمدن همان فایل را روی `DATABASE_URL` اجرا می‌کند.
