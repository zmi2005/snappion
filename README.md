# اسنپیون

وب‌اپ هم‌مسیری دانشجویی: برنامهٔ هفتگی، گروه‌های مسیر، کیف پول، پرداخت سهم و پنل مدیریت.

فرانت و بک‌اند به هم وصل‌اند. بک‌اند داده را در PostgreSQL نگه می‌دارد. فایل SQLite داخل ریپو (`backend/snappion (1).db`) فقط تصویر اولیهٔ داده است و سرور به آن وصل نمی‌شود. جدول‌ها و دادهٔ نمونه از روی همان فایل طراحی شده و هنگام بالا آمدن API داخل Postgres ساخته می‌شوند.

## ساختار

- `frontend/app/` صفحهٔ وب که API را صدا می‌زند
- `backend/` API با NestJS
- `backend/db/schema.sql` ساخت جدول‌ها و دادهٔ نمونه
- `docker-compose.yml` پایگاه PostgreSQL محلی

## چه چیزی پیاده شده

- ثبت‌نام و ورود با رمز، و محدودیت دسترسی (هر کاربر فقط سفر و کیف پول خودش)
- داشبورد، برنامهٔ هفتگی، ثبت سفر، درخواست پیوستن به گروه
- پرداخت سهم از موجودی کیف پول
- گزارش تخلف
- پنل مدیر: مسدود و فعال‌کردن کاربر، تأیید یا رد عضویت، وضعیت گروه، رسیدگی به گزارش
- مدیر ارشد می‌تواند نقش کاربر را عوض کند

پرداخت درگاه اسنپ، نقشه و موقعیت زنده در این نسخه نیست.

## اجرا

به Node.js 20 یا جدیدتر و Docker نیاز است.

```bash
docker compose up -d
cd backend
cp .env.example .env
npm install
npm run start:dev
```

در ترمینال دیگر:

```bash
cd frontend/app
npx --yes serve -l 5173
```

سپس در مرورگر `http://localhost:5173` را باز کنید.

اگر Docker ندارید، یک Postgres بسازید و در `backend/.env` مقدار `DATABASE_URL` را بگذارید. نمونه:

```text
postgres://snappion:snappion@localhost:5432/snappion
```

سلامت سرور: `http://localhost:3000/api/health`  
اتصال پایگاه: `http://localhost:3000/api/ready` باید `{ "status": "ok", "database": "postgres" }` برگرداند.

## حساب‌های نمونه

رمز همه `snappion123` است.

| ایمیل | نقش |
| --- | --- |
| maryam@example.test | مسافر |
| admin@example.test | مدیر |
| root@example.test | مدیر ارشد |

## اتصال فرانت به بک‌اند

فرانت با `fetch` به `http://localhost:3000/api` حرف می‌زند و توکن ورود را در هدر `Authorization` می‌فرستد. آدرس API در `frontend/app/app.js` با کلید `snappion_api` قابل عوض کردن است.

جریان داده: صفحه → API نست → PostgreSQL. اسکیما در شروع سرور از `backend/db/schema.sql` اعمال می‌شود و اگر رمز حساب‌های نمونه خالی باشد، همان رمز آزمایشی گذاشته می‌شود.
