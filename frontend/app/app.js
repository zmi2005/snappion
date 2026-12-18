const root = document.querySelector("#root");
const API = localStorage.getItem("snappion_api") || "http://localhost:3000/api";
let token = localStorage.getItem("snappion_token") || "";
let home = null;
let admin = null;
let view = "home";
let toast = "";
let busy = false;
let mode = "login";

function money(n) {
  return new Intl.NumberFormat("fa-IR").format(Number(n) || 0);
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
  render();
  setTimeout(() => {
    toast = "";
    render();
  }, 2400);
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
  busy = true;
  render();
  try {
    await task();
    await refresh();
    showToast(ok);
  } catch (error) {
    showToast(error.message || "خطا");
  } finally {
    busy = false;
    render();
  }
}

function logout() {
  token = "";
  home = null;
  localStorage.removeItem("snappion_token");
  render();
}

function field(label, id, value, type = "text") {
  return `<label>${label}<input id="${id}" type="${type}" value="${escapeHtml(value)}" /></label>`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&")
    .replaceAll("<", "<")
    .replaceAll(">", ">")
    .replaceAll('"', """);
}

function loginView() {
  return `
    <main class="login">
      <form class="card" id="auth-form">
        <div class="brand">
          <div class="mark">س</div>
          <div><b>اسنپیون</b><div class="muted">هم‌مسیر، هوشمندانه‌تر</div></div>
        </div>
        <h2 style="margin:16px 0 8px">${mode === "login" ? "ورود" : "ثبت‌نام"}</h2>
        <p class="muted">فرانت همین صفحه به API بک‌اند وصل است.</p>
        <div class="grid" style="margin-top:14px">
          ${mode === "register" ? field("نام", "fullName", "") : ""}
          ${field("ایمیل", "email", "maryam@example.test", "email")}
          ${field("رمز", "password", "snappion123", "password")}
          ${mode === "register" ? field("موبایل", "phone", "") : ""}
        </div>
        <button class="btn" style="width:100%;margin-top:14px" ${busy ? "disabled" : ""}>
          ${mode === "login" ? "ورود" : "ساخت حساب"}
        </button>
        <button type="button" class="ghost" id="switch-mode" style="width:100%;margin-top:8px;background:transparent;color:#1e4f78">
          ${mode === "login" ? "حساب ندارم" : "قبلاً ثبت‌نام کرده‌ام"}
        </button>
        <p class="muted" style="margin-top:12px;font-size:13px">
          نمونه: maryam@example.test یا admin@example.test یا root@example.test<br />رمز همه: snappion123
        </p>
      </form>
    </main>`;
}

function homeView() {
  const trip = home.myTrips[0];
  return `
    <section class="grid two">
      <div class="wallet">
        <div>کیف پول</div>
        <div class="amount">${money(home.wallet.balance)} <span style="font-size:16px">ریال</span></div>
        <p>موجودی قابل استفاده برای سهم سفر</p>
      </div>
      <div class="card">
        <div class="row"><span class="muted">سفر بعدی</span><span class="pill">${trip ? trip.status : "بدون سفر"}</span></div>
        <h3 style="margin-top:10px">${trip ? escapeHtml(trip.destination) : "سفری ثبت نشده"}</h3>
        <p class="muted">${trip ? `${escapeHtml(trip.origin)} · ${escapeHtml(trip.departure_at)}` : "از فرم پایین سفر بسازید"}</p>
      </div>
    </section>
    <h2 style="margin:22px 0 10px">برنامه هفتگی</h2>
    <div class="grid cards">
      ${home.plans
        .map(
          (plan) => `
        <article class="card ${plan.ready ? "ready" : ""}">
          <div class="row"><b>${escapeHtml(plan.weekday)}</b><span class="muted">${escapeHtml(plan.depart_time)}</span></div>
          <p class="muted" style="margin:8px 0 12px">${escapeHtml(plan.origin)} ← ${escapeHtml(plan.destination)}</p>
          <div class="row">
            <span class="muted">${plan.ready ? "آماده‌ام" : "خاموش"}</span>
            <button class="switch ${plan.ready ? "on" : ""}" data-plan="${plan.id}" data-ready="${plan.ready ? "0" : "1"}" ${busy ? "disabled" : ""}><span class="knob"></span></button>
          </div>
        </article>`,
        )
        .join("")}
    </div>
    <form id="trip-form" class="card" style="margin-top:16px">
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr))">
        ${field("مبدأ", "origin", "میدان ولیعصر")}
        ${field("مقصد", "destination", "دانشگاه تهران")}
        ${field("زمان", "departureAt", "2026-12-04 07:00")}
      </div>
      <button class="btn" style="margin-top:12px" ${busy ? "disabled" : ""}>ثبت سفر</button>
    </form>`;
}

function matchingView() {
  return `
    <h2>گروه‌های مسیر</h2>
    <div class="grid" style="margin-top:12px">
      ${home.groups
        .map((group) => {
          const names = home.members.filter((m) => m.group_id === group.id).map((m) => m.full_name);
          const share = Math.ceil(group.fare_total / Math.max(group.members, 1));
          return `<article class="card">
            <div class="row"><span class="pill">${escapeHtml(group.status)} · ${group.members}/${group.capacity}</span><span class="muted">SP-${group.id}</span></div>
            <h3 style="margin-top:8px">${escapeHtml(group.title)}</h3>
            <p class="muted">${escapeHtml(group.origin_area)} ← ${escapeHtml(group.destination_area)}</p>
            <p class="muted">${escapeHtml(group.departure_at)}${group.meetup ? ` · ${escapeHtml(group.meetup)}` : ""}</p>
            <p style="margin:8px 0">${names.length ? escapeHtml(names.join("، ")) : "هنوز عضوی ندارد"}</p>
            <div class="row">
              <b>${money(share)} ریال سهم</b>
              ${group.joined ? `<span class="ok">عضو این گروه هستید</span>` : `<button class="btn" data-join="${group.id}" ${busy ? "disabled" : ""}>درخواست پیوستن</button>`}
            </div>
          </article>`;
        })
        .join("")}
    </div>`;
}

function paymentView() {
  const group = home.groups.find((item) => item.joined) || home.groups[0];
  if (!group) return `<div class="card">گروهی برای پرداخت نیست.</div>`;
  const share = Math.ceil(group.fare_total / Math.max(group.members, 1));
  const paid = home.paid.some((item) => item.group_id === group.id);
  return `
    <section class="grid two">
      <div class="card">
        <h3>جزئیات سفر</h3>
        <p style="margin-top:10px"><b>${escapeHtml(group.origin_area)}</b></p>
        <p class="muted">${escapeHtml(group.destination_area)} · ${escapeHtml(group.departure_at)}</p>
        <div class="row" style="margin-top:14px"><span class="muted">هزینه کل</span><b>${money(group.fare_total)} ریال</b></div>
        <div class="row"><span class="muted">اعضا</span><b>${group.members} نفر</b></div>
        <div class="row"><span class="muted">سهم شما</span><b>${money(share)} ریال</b></div>
      </div>
      <div class="card" style="background:#0f1e33;color:white">
        <p>مبلغ قابل پرداخت</p>
        <div class="amount" style="font-size:36px;font-weight:800">${money(share)}</div>
        <p>ریال، از کیف پول کسر می‌شود</p>
        <button class="btn" id="pay" data-pay="${group.id}" style="margin-top:16px" ${busy || paid ? "disabled" : ""}>${paid ? "پرداخت شده" : "پرداخت سهم من"}</button>
        <ul style="margin-top:16px;padding-right:16px">
          ${home.txs.map((tx) => `<li>${escapeHtml(tx.description || tx.transaction_type)} · ${money(tx.amount)}</li>`).join("")}
        </ul>
      </div>
    </section>`;
}

function profileView() {
  const stars = Math.round(home.me.creditScore / 20);
  return `
    <section class="grid two">
      <form class="card" id="profile-form" style="text-align:center">
        <div class="mark" style="margin:0 auto;width:72px;height:72px;font-size:28px">${escapeHtml(home.me.fullName.slice(0, 1))}</div>
        <h3 style="margin-top:10px">${escapeHtml(home.me.fullName)}</h3>
        <p class="muted">${escapeHtml(home.me.email || "")} · ${escapeHtml(home.me.role)}</p>
        <div class="score">${home.me.creditScore}</div>
        <div style="color:#c9a96e">${"★".repeat(stars)}${"☆".repeat(Math.max(0, 5 - stars))}</div>
        <div style="text-align:right;margin-top:12px">
          ${field("نام", "fullName", home.me.fullName)}
          ${field("موبایل", "phone", home.me.phone || "")}
        </div>
        <button class="btn dark" style="width:100%;margin-top:12px" ${busy ? "disabled" : ""}>ذخیره</button>
      </form>
      <form class="card" id="report-form" style="text-align:right">
        <h3>گزارش مشکل</h3>
        <p class="muted">برای بررسی مدیر ذخیره می‌شود.</p>
        ${field("نام هم‌مسیر", "reportedName", "")}
        ${field("دلیل", "reason", "تأخیر در حضور")}
        ${field("توضیح", "details", "")}
        <button class="btn" style="margin-top:12px" ${busy ? "disabled" : ""}>ارسال گزارش</button>
      </form>
    </section>`;
}

function adminView() {
  if (!admin) return `<div class="card">دسترسی مدیر ندارید.</div>`;
  const superAdmin = home.me.role === "SUPER_ADMIN";
  return `
    <div class="grid">
      <section class="card">
        <h3>کاربران</h3>
        <table>
          <thead><tr><th>نام</th><th>نقش</th><th>وضعیت</th><th>موجودی</th><th></th></tr></thead>
          <tbody>
            ${admin.users
              .map(
                (user) => `<tr>
              <td>${escapeHtml(user.full_name)}<div class="muted">${escapeHtml(user.email || "")}</div></td>
              <td>${escapeHtml(user.role)}</td>
              <td>${escapeHtml(user.status)}</td>
              <td>${money(user.balance || 0)}</td>
              <td class="actions">
                <button data-status="${user.id}" data-next="${user.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED"}">${user.status === "SUSPENDED" ? "فعال‌سازی" : "مسدود"}</button>
                ${superAdmin ? `<button data-role="${user.id}" data-next-role="${user.role === "USER" ? "ADMIN" : "USER"}">تغییر نقش</button>` : ""}
              </td>
            </tr>`,
              )
              .join("")}
          </tbody>
        </table>
      </section>
      <section class="card">
        <h3>درخواست‌های عضویت</h3>
        ${admin.requests
          .map(
            (item) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)">
          <div>${escapeHtml(item.full_name)} · ${escapeHtml(item.title)}<div class="muted">${escapeHtml(item.status)}</div></div>
          ${item.status === "PENDING" ? `<span class="actions"><button data-decision="${item.id}" data-value="ACCEPTED">تأیید</button><button data-decision="${item.id}" data-value="REJECTED">رد</button></span>` : ""}
        </div>`,
          )
          .join("")}
      </section>
      <section class="card">
        <h3>گروه‌ها و گزارش‌ها</h3>
        ${admin.groups
          .map(
            (group) => `<div class="row" style="padding:8px 0">
          <div>${escapeHtml(group.title)}<div class="muted">${group.members}/${group.capacity} · ${escapeHtml(group.status)}</div></div>
          <button class="mini" data-group="${group.id}" data-group-status="${group.status === "CONFIRMED" ? "COMPLETED" : "CONFIRMED"}">${group.status === "CONFIRMED" ? "پایان" : "تأیید گروه"}</button>
        </div>`,
          )
          .join("")}
        ${admin.reports
          .map(
            (report) => `<div class="row" style="padding:8px 0;border-top:1px solid var(--line)">
          <div>${escapeHtml(report.reason)}<div class="muted">${escapeHtml(report.reporter)} → ${escapeHtml(report.reported || "—")} · ${escapeHtml(report.status)}</div></div>
          <button class="mini" data-report="${report.id}">رسیدگی</button>
        </div>`,
          )
          .join("")}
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
  if (staff) tabs.push(["admin", "پنل مدیریت"]);
  return `
    <main class="app">
      <header class="top">
        <div class="brand"><div class="mark">س</div><div><b>اسنپیون</b><div class="muted">سلام ${escapeHtml(home.me.fullName.split(" ")[0])}</div></div></div>
        <button class="ghost" id="logout" style="background:white;border:1px solid var(--line)">خروج</button>
      </header>
      ${home.me.status === "SUSPENDED" ? `<p class="card danger">حساب شما مسدود است. ثبت سفر و پیوستن تا رفع محدودیت ممکن نیست.</p>` : ""}
      <nav class="nav">
        ${tabs.map(([id, label]) => `<button class="${view === id ? "on" : ""}" data-view="${id}">${label}</button>`).join("")}
      </nav>
      ${view === "home" ? homeView() : ""}
      ${view === "matching" ? matchingView() : ""}
      ${view === "payment" ? paymentView() : ""}
      ${view === "profile" ? profileView() : ""}
      ${view === "admin" ? adminView() : ""}
    </main>
    ${toast ? `<div class="toast">${escapeHtml(toast)}</div>` : ""}`;
}

function render() {
  root.innerHTML = token && home ? shell() : loginView();
  bind();
}

function value(id) {
  return document.getElementById(id)?.value || "";
}

function bind() {
  document.getElementById("switch-mode")?.addEventListener("click", () => {
    mode = mode === "login" ? "register" : "login";
    render();
  });
  document.getElementById("auth-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    run(async () => {
      const body = { email: value("email"), password: value("password"), fullName: value("fullName"), phone: value("phone") };
      const result = await api(mode === "login" ? "/auth/login" : "/auth/register", { method: "POST", body });
      token = result.token;
      localStorage.setItem("snappion_token", token);
      await refresh();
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
      run(() => api(`/plans/${button.dataset.plan}/ready`, { method: "POST", body: { ready: button.dataset.ready === "1" } }), "برنامه هفتگی به‌روز شد.");
    });
  });
  document.getElementById("trip-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    run(
      () => api("/trips", { method: "POST", body: { origin: value("origin"), destination: value("destination"), departureAt: value("departureAt") } }),
      "سفر ثبت شد.",
    );
  });
  document.querySelectorAll("[data-join]").forEach((button) => {
    button.addEventListener("click", () => run(() => api(`/groups/${button.dataset.join}/join`, { method: "POST" }), "درخواست پیوستن ثبت شد."));
  });
  document.getElementById("pay")?.addEventListener("click", (event) => {
    const id = event.currentTarget.dataset.pay;
    run(() => api(`/groups/${id}/pay`, { method: "POST" }), "سهم سفر پرداخت شد.");
  });
  document.getElementById("profile-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    run(() => api("/profile", { method: "POST", body: { fullName: value("fullName"), phone: value("phone") } }), "پروفایل ذخیره شد.");
  });
  document.getElementById("report-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    run(
      () => api("/reports", { method: "POST", body: { reportedName: value("reportedName"), reason: value("reason"), details: value("details") } }),
      "گزارش ثبت شد.",
    );
  });
  document.querySelectorAll("[data-status]").forEach((button) => {
    button.addEventListener("click", () => {
      run(() => api(`/admin/users/${button.dataset.status}/status`, { method: "POST", body: { status: button.dataset.next } }), "وضعیت کاربر عوض شد.");
    });
  });
  document.querySelectorAll("[data-role]").forEach((button) => {
    button.addEventListener("click", () => {
      run(() => api(`/admin/users/${button.dataset.role}/role`, { method: "POST", body: { role: button.dataset.nextRole } }), "نقش کاربر عوض شد.");
    });
  });
  document.querySelectorAll("[data-decision]").forEach((button) => {
    button.addEventListener("click", () => {
      run(() => api(`/admin/requests/${button.dataset.decision}`, { method: "POST", body: { decision: button.dataset.value } }), "درخواست بررسی شد.");
    });
  });
  document.querySelectorAll("[data-group]").forEach((button) => {
    button.addEventListener("click", () => {
      run(() => api(`/admin/groups/${button.dataset.group}/status`, { method: "POST", body: { status: button.dataset.groupStatus } }), "وضعیت گروه عوض شد.");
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
