# بک‌اند اسنپیون

API با NestJS. با بالا آمدن برنامه، `db/schema.sql` روی PostgreSQL اجرا می‌شود.

```bash
docker compose up -d
cp .env.example .env
npm install
npm test
npm run start:dev
```

پایهٔ آدرس: `http://localhost:3000/api`

| روش | مسیر | دسترسی |
| --- | --- | --- |
| GET | `/health` | آزاد |
| GET | `/ready` | آزاد، اتصال پایگاه |
| POST | `/auth/register` | آزاد |
| POST | `/auth/login` | آزاد |
| GET | `/auth/me` | کاربر |
| GET | `/home` | کاربر |
| POST | `/plans/:id/ready` | کاربر |
| POST | `/trips` | کاربر |
| POST | `/trips/:id/cancel` | صاحب سفر |
| POST | `/wallet/topup` | کاربر |
| POST | `/groups/:id/join` | کاربر |
| POST | `/groups/:id/pay` | کاربر |
| POST | `/profile` | کاربر |
| POST | `/reports` | کاربر |
| GET | `/admin/overview` | مدیر |
| POST | `/admin/users/:id/status` | مدیر |
| POST | `/admin/users/:id/role` | مدیر ارشد |
| POST | `/admin/requests/:id` | مدیر |
| POST | `/admin/reports/:id` | مدیر |
| POST | `/admin/groups/:id/status` | مدیر |

به‌جز سلامت و ورود، بقیهٔ مسیرها هدر `Authorization: Bearer <token>` می‌خواهند. هر کاربر فقط سفر، برنامه و کیف پول خودش را عوض می‌کند.
