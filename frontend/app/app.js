const root = document.querySelector("#root");
const API = localStorage.getItem("snappion_api") || "http://localhost:3000/api";
let token = localStorage.getItem("snappion_token") || "";
let home = null;
let admin = null;
let view = "home";
let toast = "";
let busy = false;
let mode = "login";

const ACCOUNTS = [
  ["maryam@example.test", "مسافر"],
  ["admin@example.test", "مدیر"],
  ["root@example.test", "مدیر ارشد"],
];

function money(n) {
  return new Intl.NumberFormat("fa-IR").format(Number(n) || 0);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "\u0026amp;")
    .replace(/</g, "\u0026lt;")
    .replace(/>/g, "\u0026gt;")
    .replace(/"/g, "\u0026quot;");
}

function messageOf(data) {
  if (!data) return "خطا در ارتباط با سرور";
  if (Array.isArray(data.message)) return data.message.join(" ");
  return data.message || "خطا در ارتباط با سرور";
}

async function api(path, options = {}) {
  const response = await fetch(API + path, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(messageOf(data));
  return data;
}

function showToast(text) {
  toast = text;
}

async function refresh() {
  home = await api("/home");
  if (home.me.role === "ADMIN" || home.me.role === "SUPER_ADMIN") {
    admin = await api("/admin/overview");
  } else {
    admin = null;
    if (view === "admin") view = "home";
  }
}

async function run(task, ok) {
  if (busy) return;
  busy = true;
  try {
    await task();
    if (token) await refresh();
    toast = ok;
  } catch (error) {
    toast = error instanceof Error ? error.message : "خطا";
  } finally {
    busy = false;
    render();
    const text = toast;
    setTimeout(() => {
      if (toast === text) {
        toast = "";
        render();
      }
    }, 2400);
  }
}

function logout() {
  token = "";
  home = null;
  admin = null;
  localStorage.removeItem("snappion_token");
  render();
}

function field(label, id, value, type = "text") {
  return `<label>${label}<input id="${id}" type="${type}" value="${escapeHtml(value)}" /></label>`;
}

function value(id) {
  return document.getElementById(id)?.value || "";
}

function loginView() {
  return `
    <main class="login">
      <form class="card" id="auth-form">
        <div class="brand">
          <div class="mark">س</div>
          <div><b>اسنپیون</b><div class="muted">هم‌مسیر، هوشمندانه‌تر</div></div>
        </div>
        <p class="kicker" style="margin-top:18px">${mode === "login" ? "ورود به حساب" : "ساخت حساب جدید"}</p>
        <h2 style="font-size:28px;margin-top:4px">${mode === "login" ? "خوش آمدید" : "ثبت‌نام"}</h2>
        <div class="grid" style="margin-top:16px">
          ${mode === "register" ? field("نام", "fullName", "") : ""}
          ${field("ایمیل", "email", "maryam@example.test", "email")}
          ${field("رمز", "password", "snappion123", "password")}
          ${mode === "register" ? field("موبایل", "phone", "") : ""}
        </div>
        <button class="btn" style="width:100%;margin-top:14px" ${busy ? "disabled" : ""}>${mode === "login" ? "ورود" : "ساخت حساب"}</button>
        <button type="button" id="switch-mode" class="ghost" style="width:100%;margin-top:8px">${mode === "login" ? "حساب ندارم" : "قبلاً ثبت‌نام کرده‌ام"}</button>
        <div class="chips">
          ${ACCOUNTS.map(([email, role]) => `<button type="button" data-email="${email}">${role}</button>`).join("")}
        </div>
        <p class="muted" style="margin-top:10px;font-size:13px">رمز حساب‌های نمونه: snappion123</p>
      </form>
    </main>`;
}

function homeView() {
  const trip = home.myTrips.find((item) => item.status !== "CANCELLED") || home.myTrips[0];
  return `
    <section class="grid two">
      <div class="wallet">
        <div>کیف پول</div>
        <div class="amount">${money(home.wallet.balance)} <span style="font-size:16px">ریال</span></div>
        <p>موجودی قابل استفاده برای سهم سفر</p>
      </div>
      <article class="card">
        <div class="row"><span class="muted">سفر بعدی شما</span><span class="pill">${trip ? escapeHtml(trip.status) : "بدون سفر"}</span></div>
        <h3 style="margin-top:12px;font-size:22px">${trip ? escapeHtml(trip.destination) : "سفری ثبت نشده"}</h3>
        <p class="muted" style="margin-top:4px">${trip ? `${escapeHtml(trip.origin)} · ${escapeHtml(trip.departure_at)}` : "از فرم پایین سفر بسازید"}</p>
        <div class="route"><div class="pin">${trip ? escapeHtml(trip.origin) : "مبدأ"}</div></div>
      </article>
    </section>
    <div style="margin:26px 0 12px">
      <p class="kicker">برنامه هفتگی</p>
      <h2 style="font-size:26px;margin-top:4px">آمادگی هر روز</h2>
    </div>
    <div class="grid cards">
      ${home.plans
        .map(
          (plan) => `<article class="card day ${plan.ready ? "on" : ""}">
        <div class="row"><b>${escapeHtml(plan.weekday)}</b><span class="muted">${escapeHtml(plan.depart_time)}</span></div>
        <p class="muted" style="margin:10px 0 14px">${escapeHtml(plan.origin)} ← ${escapeHtml(plan.destination)}</p>
        <div class="row">
          <span class="muted">${plan.ready ? "آماده‌ام" : "خاموش"}</span>
          <button class="switch ${plan.ready ? "on" : ""}" data-plan="${plan.id}" data-ready="${plan.ready ? "0" : "1"}" ${busy ? "disabled" : ""} aria-label="آمادگی"><span class="knob"></span></button>
        </div>
      </article>`,
        )
        .join("")}
    </div>
    <h2 style="margin:26px 0 12px">سفرهای من</h2>
    <div class="grid">
      ${
        home.myTrips.length
          ? home.myTrips
              .map(
                (tripItem) => `<article class="card row">
            <div><b>${escapeHtml(tripItem.origin)} ← ${escapeHtml(tripItem.destination)}</b><div class="muted">${escapeHtml(tripItem.departure_at)} · ${escapeHtml(tripItem.status)}</div></div>
            ${tripItem.status === "OPEN" || tripItem.status === "MATCHED" ? `<button class="btn line" data-cancel="${tripItem.id}" ${busy ? "disabled" : ""}>لغو سفر</button>` : ""}
          </article>`,
              )
              .join("")
          : `<p class="muted">هنوز سفری ثبت نشده.</p>`
      }
    </div>
    <form id="trip-form" class="card" style="margin-top:16px">
      <h3>ثبت سفر تازه</h3>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr));margin-top:12px">
        ${field("مبدأ", "origin", "میدان ولیعصر")}
        ${field("مقصد", "destination", "دانشگاه تهران")}
        ${field("زمان", "departureAt", "2026-12-04 07:00")}
      </div>
      <button class="btn" style="margin-top:12px" ${busy ? "disabled" : ""}>ثبت سفر</button>
    </form>`;
}

function matchingView() {
  return `
    <p class="kicker">هم‌مسیرهای من</p>
    <h2 style="font-size:30px;margin:4px 0 16px">گروه‌های مسیر</h2>
    <div class="grid">
      ${home.groups
        .map((group) => {
          const names = home.members.filter((member) => member.group_id === group.id).map((member) => member.full_name);
          const share = Math.ceil(group.fare_total / Math.max(group.members, 1));
          let action = `<button class="btn" data-join="${group.id}" ${busy ? "disabled" : ""}>درخواست پیوستن</button>`;
          if (group.joined) action = `<span class="ok">عضو این گروه هستید</span>`;
          else if (group.pending) action = `<span class="pill">در انتظار تأیید مدیر</span>`;
          return `<article class="card">
            <div class="row"><span class="pill">${escapeHtml(group.status)} · ${group.members}/${group.capacity}</span><span class="muted">SP-${group.id}</span></div>
            <h3 style="margin-top:10px;font-size:22px">${escapeHtml(group.title)}</h3>
            <p class="muted" style="margin-top:6px">${escapeHtml(group.origin_area)} ← ${escapeHtml(group.destination_area)}</p>
            <p class="muted">${escapeHtml(group.departure_at)}${group.meetup ? ` · ${escapeHtml(group.meetup)}` : ""}</p>
            <div class="route"><div class="pin">${escapeHtml(group.meetup || "نقطه تجمع")}</div></div>
            <p style="margin:12px 0">${names.length ? escapeHtml(names.join("، ")) : "هنوز عضوی ندارد"}</p>
            <div class="row"><b>${money(share)} ریال سهم</b>${action}</div>
          </article>`;
        })
        .join("")}
    </div>`;
}

function paymentView() {
  const group = home.groups.find((item) => item.joined) || home.groups[0];
  const share = group ? Math.ceil(group.fare_total / Math.max(group.members, 1)) : 0;
  const paid = group ? home.paid.some((item) => item.group_id === group.id) : false;
  return `
    <p class="kicker">تسویه سفر</p>
    <h2 style="font-size:30px;margin:4px 0 16px">پرداخت سهم شما</h2>
    <section class="grid two">
      <article class="card">
        ${
          group
            ? `<h3>${escapeHtml(group.title)}</h3>
               <p class="muted" style="margin-top:8px">${escapeHtml(group.origin_area)} ← ${escapeHtml(group.destination_area)}</p>
               <p class="muted">${escapeHtml(group.departure_at)}</p>
               <div class="row" style="margin-top:16px"><span class="muted">هزینه کل</span><b>${money(group.fare_total)} ریال</b></div>
               <div class="row"><span class="muted">اعضا</span><b>${group.members} نفر</b></div>
               <div class="row"><span class="muted">سهم شما</span><b>${money(share)} ریال</b></div>`
            : `<p>گروهی برای پرداخت نیست.</p>`
        }
        <h3 style="margin-top:22px">شارژ کیف پول</h3>
        <div class="chips">
          ${[100000, 200000, 500000].map((amount) => `<button type="button" class="btn line" data-topup="${amount}" ${busy ? "disabled" : ""}>${money(amount)}</button>`).join("")}
        </div>
      </article>
      <article class="card" style="background:#0f1e33;color:white">
        <p>مبلغ قابل پرداخت</p>
        <div class="amount">${group ? money(share) : "۰"}</div>
        <p>ریال، از کیف پول همین حساب کم می‌شود</p>
        <button class="btn" id="pay" data-pay="${group ? group.id : ""}" style="margin-top:18px;width:100%" ${busy || paid || !group ? "disabled" : ""}>${paid ? "پرداخت شده" : "پرداخت سهم من"}</button>
        <ul style="margin:18px 0 0;padding-inline-start:18px">
          ${home.txs.map((tx) => `<li>${escapeHtml(tx.description || tx.transaction_type)} · ${money(tx.amount)}</li>`).join("")}
        </ul>
      </article>
    </section>`;
}

function profileView() {
  const stars = Math.max(0, Math.min(5, Math.round(home.me.creditScore / 20)));
  return `
    <p class="kicker">اعتماد و اعتبار</p>
    <h2 style="font-size:30px;margin:4px 0 16px">پروفایل و امتیاز</h2>
    <section class="grid two">
      <form class="card" id="profile-form" style="text-align:center">
        <div class="ring" style="--p:${home.me.creditScore}"><b>${home.me.creditScore}</b></div>
        <h3 style="margin-top:12px">${escapeHtml(home.me.fullName)}</h3>
        <p class="muted">${escapeHtml(home.me.email || "")} · ${escapeHtml(home.me.role)}</p>
        <div class="stars">${"★".repeat(stars)}${"☆".repeat(5 - stars)}</div>
        <div style="text-align:right;margin-top:16px">
          ${field("نام", "fullName", home.me.fullName)}
          ${field("موبایل", "phone", home.me.phone || "")}
        </div>
        <button class="btn dark" style="width:100%;margin-top:12px" ${busy ? "disabled" : ""}>ذخیره</button>
      </form>
      <form class="card" id="report-form">
        <h3>گزارش مشکل</h3>
        <p class="muted" style="margin-top:6px">برای بررسی در پنل مدیریت ذخیره می‌شود.</p>
        ${field("نام هم‌مسیر", "reportedName", "")}
        ${field("دلیل", "reason", "تأخیر در حضور")}
        ${field("توضیح", "details", "")}
        <button class="btn" style="margin-top:12px" ${busy ? "disabled" : ""}>ارسال گزارش</button>
      </form>
    </section>`;
}

function adminView() {
  if (!admin) return `<article class="card">دسترسی مدیر ندارید.</article>`;
  const superAdmin = home.me.role === "SUPER_ADMIN";
  return `
    <p class="kicker">پنل مدیریت</p>
    <h2 style="font-size:30px;margin:4px 0 16px">عملیات سامانه</h2>
    <div class="grid">
      <section class="card" style="overflow-x:auto">
        <h3>کاربران</h3>
        <table>
          <thead><tr><th>نام</th><th>نقش</th><th>وضعیت</th><th>اعتبار</th><th>موجودی</th><th></th></tr></thead>
          <tbody>
            ${admin.users
              .map(
                (user) => `<tr>
              <td><b>${escapeHtml(user.full_name)}</b><div class="muted">${escapeHtml(user.email || "")}</div></td>
              <td>${escapeHtml(user.role)}</td>
              <td>${escapeHtml(user.status)}</td>
              <td>${user.credit_score}</td>
              <td>${money(user.balance || 0)}</td>
              <td class="actions">
                <button class="mini" data-status="${user.id}" data-next="${user.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED"}">${user.status === "SUSPENDED" ? "فعال‌سازی" : "مسدود"}</button>
                ${superAdmin ? `<button class="mini" data-role="${user.id}" data-next-role="${user.role === "USER" ? "ADMIN" : "USER"}">تغییر نقش</button>` : ""}
              </td>
            </tr>`,
              )
              .join("")}
          </tbody>
        </table>
      </section>
      <section class="grid two">
        <article class="card">
          <h3>درخواست عضویت</h3>
          ${admin.requests
            .map(
              (item) => `<div class="row" style="padding:10px 0;border-bottom:1px solid var(--line)">
            <div><b>${escapeHtml(item.full_name)}</b><div class="muted">${escapeHtml(item.title)} · ${escapeHtml(item.status)}</div></div>
            ${item.status === "PENDING" ? `<span class="actions"><button class="mini" data-decision="${item.id}" data-value="ACCEPTED">تأیید</button><button class="mini" data-decision="${item.id}" data-value="REJECTED">رد</button></span>` : ""}
          </div>`,
            )
            .join("")}
        </article>
        <article class="card">
          <h3>گروه‌ها و گزارش‌ها</h3>
          ${admin.groups
            .map(
              (group) => `<div class="row" style="padding:8px 0">
            <div><b>${escapeHtml(group.title)}</b><div class="muted">${group.members}/${group.capacity} · ${escapeHtml(group.status)}</div></div>
            <button class="mini" data-group="${group.id}" data-group-status="${group.status === "CONFIRMED" ? "COMPLETED" : "CONFIRMED"}">${group.status === "CONFIRMED" ? "پایان" : "تأیید گروه"}</button>
          </div>`,
            )
            .join("")}
          ${admin.reports
            .map(
              (report) => `<div class="row" style="padding:8px 0;border-top:1px solid var(--line)">
            <div>${escapeHtml(report.reason)}<div class="muted">${escapeHtml(report.reporter)} ← ${escapeHtml(report.reported || "—")} · ${escapeHtml(report.status)}</div></div>
            ${report.status === "RESOLVED" ? "" : `<button class="mini" data-report="${report.id}">رسیدگی</button>`}
          </div>`,
            )
            .join("")}
        </article>
      </section>
    </div>`;
}

function shell() {
  const staff = home.me.role === "ADMIN" || home.me.role === "SUPER_ADMIN";
  const tabs = [
    ["home", "داشبورد"],
    ["matching", "هم‌مسیرها"],
    ["payment", "پرداخت"],
    ["profile", "پروفایل"],
  ];
  if (staff) tabs.push(["admin", "مدیریت"]);
  const page =
    view === "matching"
      ? matchingView()
      : view === "payment"
        ? paymentView()
        : view === "profile"
          ? profileView()
          : view === "admin"
            ? adminView()
            : homeView();
  return `
    <div class="shell">
      <aside class="side">
        <div class="brand"><div class="mark">س</div><div><b>اسنپیون</b><div class="muted">هم‌مسیر، هوشمندانه‌تر</div></div></div>
        <nav class="nav">
          ${tabs.map(([id, label]) => `<button class="${view === id ? "on" : ""}" data-view="${id}">${label}</button>`).join("")}
        </nav>
      </aside>
      <main class="main">
        <header class="top">
          <div>
            <p class="kicker">فضای ${staff && view === "admin" ? "مدیر" : "مسافر"}</p>
            <h1>سلام ${escapeHtml(home.me.fullName.split(" ")[0])}</h1>
          </div>
          <button class="ghost" id="logout">خروج</button>
        </header>
        ${home.me.status === "SUSPENDED" ? `<p class="banner">حساب شما مسدود است. ثبت سفر و پیوستن تا رفع محدودیت ممکن نیست.</p>` : ""}
        ${page}
      </main>
    </div>
    <nav class="tabbar">
      ${tabs
        .filter(([id]) => id !== "admin")
        .slice(0, 4)
        .map(([id, label]) => `<button class="${view === id ? "on" : ""}" data-view="${id}">${label}</button>`)
        .join("")}
    </nav>
    ${toast ? `<div class="toast">${escapeHtml(toast)}</div>` : ""}`;
}

function render() {
  root.innerHTML = token && home ? shell() : loginView();
  bind();
}

function bind() {
  document.getElementById("switch-mode")?.addEventListener("click", () => {
    mode = mode === "login" ? "register" : "login";
    render();
  });
  document.querySelectorAll("[data-email]").forEach((button) => {
    button.addEventListener("click", () => {
      const email = document.getElementById("email");
      const password = document.getElementById("password");
      if (email) email.value = button.dataset.email;
      if (password) password.value = "snappion123";
    });
  });
  document.getElementById("auth-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    run(async () => {
      const result = await api(mode === "login" ? "/auth/login" : "/auth/register", {
        method: "POST",
        body: {
          email: value("email"),
          password: value("password"),
          fullName: value("fullName"),
          phone: value("phone"),
        },
      });
      token = result.token;
      localStorage.setItem("snappion_token", token);
    }, mode === "login" ? "وارد شدید." : "حساب ساخته شد.");
  });
  document.getElementById("logout")?.addEventListener("click", logout);
  document.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => {
      view = button.dataset.view;
      render();
    });
  });
  document.querySelectorAll("[data-plan]").forEach((button) => {
    button.addEventListener("click", () => {
      run(
        () => api(`/plans/${button.dataset.plan}/ready`, { method: "POST", body: { ready: button.dataset.ready === "1" } }),
        "برنامه هفتگی به‌روز شد.",
      );
    });
  });
  document.getElementById("trip-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    run(
      () =>
        api("/trips", {
          method: "POST",
          body: { origin: value("origin"), destination: value("destination"), departureAt: value("departureAt") },
        }),
      "سفر ثبت شد.",
    );
  });
  document.querySelectorAll("[data-cancel]").forEach((button) => {
    button.addEventListener("click", () => {
      run(() => api(`/trips/${button.dataset.cancel}/cancel`, { method: "POST" }), "سفر لغو شد.");
    });
  });
  document.querySelectorAll("[data-join]").forEach((button) => {
    button.addEventListener("click", () => {
      run(() => api(`/groups/${button.dataset.join}/join`, { method: "POST" }), "درخواست پیوستن ثبت شد.");
    });
  });
  document.querySelectorAll("[data-topup]").forEach((button) => {
    button.addEventListener("click", () => {
      run(
        () => api("/wallet/topup", { method: "POST", body: { amount: Number(button.dataset.topup) } }),
        "کیف پول شارژ شد.",
      );
    });
  });
  const pay = document.getElementById("pay");
  pay?.addEventListener("click", () => {
    if (!pay.dataset.pay) return;
    run(() => api(`/groups/${pay.dataset.pay}/pay`, { method: "POST" }), "سهم سفر پرداخت شد.");
  });
  document.getElementById("profile-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    run(() => api("/profile", { method: "POST", body: { fullName: value("fullName"), phone: value("phone") } }), "پروفایل ذخیره شد.");
  });
  document.getElementById("report-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    run(
      () =>
        api("/reports", {
          method: "POST",
          body: { reportedName: value("reportedName"), reason: value("reason"), details: value("details") },
        }),
      "گزارش ثبت شد.",
    );
  });
  document.querySelectorAll("[data-status]").forEach((button) => {
    button.addEventListener("click", () => {
      run(
        () => api(`/admin/users/${button.dataset.status}/status`, { method: "POST", body: { status: button.dataset.next } }),
        "وضعیت کاربر عوض شد.",
      );
    });
  });
  document.querySelectorAll("[data-role]").forEach((button) => {
    button.addEventListener("click", () => {
      run(
        () => api(`/admin/users/${button.dataset.role}/role`, { method: "POST", body: { role: button.dataset.nextRole } }),
        "نقش کاربر عوض شد.",
      );
    });
  });
  document.querySelectorAll("[data-decision]").forEach((button) => {
    button.addEventListener("click", () => {
      run(
        () => api(`/admin/requests/${button.dataset.decision}`, { method: "POST", body: { decision: button.dataset.value } }),
        "درخواست بررسی شد.",
      );
    });
  });
  document.querySelectorAll("[data-group]").forEach((button) => {
    button.addEventListener("click", () => {
      run(
        () => api(`/admin/groups/${button.dataset.group}/status`, { method: "POST", body: { status: button.dataset.groupStatus } }),
        "وضعیت گروه عوض شد.",
      );
    });
  });
  document.querySelectorAll("[data-report]").forEach((button) => {
    button.addEventListener("click", () => {
      run(() => api(`/admin/reports/${button.dataset.report}`, { method: "POST", body: { status: "RESOLVED" } }), "گزارش رسیدگی شد.");
    });
  });
}

if (token) {
  refresh()
    .then(render)
    .catch(() => {
      token = "";
      localStorage.removeItem("snappion_token");
      render();
    });
} else {
  render();
}
