/* Snappion static demo - no backend. All state is local mock data. */
const root = document.querySelector("#root");
const STORAGE_KEY = "snappion_demo_v2";

let view = "home";
let toast = "";
let busy = false;
let currentUserId = 1;

function money(n) {
  return new Intl.NumberFormat("fa-IR").format(Number(n) || 0);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&" + "amp;")
    .replace(/</g, "&" + "lt;")
    .replace(/>/g, "&" + "gt;")
    .replace(/"/g, "&" + "quot;");
}

function field(label, id, value, type = "text") {
  return `<label>${label}<input id="${id}" type="${type}" value="${escapeHtml(value)}" /></label>`;
}

function value(id) {
  return document.getElementById(id)?.value || "";
}

function nextId(list) {
  return list.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
}

function seedStore() {
  return {
    users: [
      { id: 1, full_name: "مریم احمدی", email: "maryam@example.test", phone: "09120000001", role: "USER", status: "ACTIVE", credit_score: 95, balance: 850000 },
      { id: 2, full_name: "علی رضایی", email: "ali@example.test", phone: "09120000002", role: "USER", status: "ACTIVE", credit_score: 88, balance: 420000 },
      { id: 3, full_name: "سارا محمدی", email: "sara@example.test", phone: "09120000003", role: "USER", status: "ACTIVE", credit_score: 98, balance: 1200000 },
      { id: 4, full_name: "رضا کریمی", email: "reza@example.test", phone: "09120000004", role: "USER", status: "ACTIVE", credit_score: 82, balance: 300000 },
      { id: 5, full_name: "نگار حسینی", email: "negar@example.test", phone: "09120000005", role: "USER", status: "ACTIVE", credit_score: 91, balance: 650000 },
      { id: 6, full_name: "مدیر سامانه", email: "admin@example.test", phone: "09120000090", role: "ADMIN", status: "ACTIVE", credit_score: 100, balance: 500000 },
      { id: 7, full_name: "مدیر ارشد", email: "root@example.test", phone: "09120000099", role: "SUPER_ADMIN", status: "ACTIVE", credit_score: 100, balance: 500000 },
    ],
    plans: [
      { id: 1, profile_id: 1, weekday: "شنبه", depart_time: "07:30", origin: "میدان ونک", destination: "دانشگاه تهران", ready: true },
      { id: 2, profile_id: 1, weekday: "یکشنبه", depart_time: "07:30", origin: "میدان ونک", destination: "دانشگاه تهران", ready: false },
      { id: 3, profile_id: 1, weekday: "دوشنبه", depart_time: "07:30", origin: "میدان ونک", destination: "دانشگاه تهران", ready: true },
      { id: 4, profile_id: 1, weekday: "سه‌شنبه", depart_time: "07:30", origin: "میدان ونک", destination: "دانشگاه تهران", ready: false },
      { id: 5, profile_id: 1, weekday: "چهارشنبه", depart_time: "07:30", origin: "میدان ونک", destination: "دانشگاه تهران", ready: true },
    ],
    trips: [
      { id: 1, profile_id: 1, origin: "میدان ونک", destination: "دانشگاه تهران", departure_at: "2026-12-26 07:30", status: "OPEN", notes: "سفر روزانه" },
      { id: 2, profile_id: 2, origin: "میدان ولیعصر", destination: "دانشگاه تهران", departure_at: "2026-12-26 07:40", status: "OPEN", notes: "" },
      { id: 3, profile_id: 3, origin: "صادقیه", destination: "دانشگاه شریف", departure_at: "2026-12-26 08:00", status: "OPEN", notes: "" },
      { id: 4, profile_id: 4, origin: "میدان ونک", destination: "دانشگاه تهران", departure_at: "2026-12-26 07:35", status: "MATCHED", notes: "" },
      { id: 5, profile_id: 1, origin: "دانشگاه تهران", destination: "میدان ونک", departure_at: "2026-12-26 16:00", status: "OPEN", notes: "مسیر برگشت" },
    ],
    groups: [
      { id: 1, title: "گروه ونک به دانشگاه تهران", origin_area: "میدان ونک", destination_area: "دانشگاه تهران", departure_at: "2026-12-26 07:30", meetup: "ورودی شمالی مترو ونک", capacity: 4, status: "FORMING", fare_total: 150000 },
      { id: 2, title: "گروه صادقیه به شریف", origin_area: "صادقیه", destination_area: "دانشگاه شریف", departure_at: "2026-12-26 08:00", meetup: "خروجی غربی مترو صادقیه", capacity: 4, status: "FORMING", fare_total: 180000 },
      { id: 3, title: "گروه ونک - مسیر برگشت", origin_area: "دانشگاه تهران", destination_area: "میدان ونک", departure_at: "2026-12-26 16:00", meetup: "درب شمالی پردیس مرکزی", capacity: 4, status: "CONFIRMED", fare_total: 150000 },
    ],
    members: [
      { id: 1, group_id: 1, profile_id: 1, full_name: "مریم احمدی" },
      { id: 2, group_id: 1, profile_id: 4, full_name: "رضا کریمی" },
      { id: 3, group_id: 2, profile_id: 3, full_name: "سارا محمدی" },
      { id: 4, group_id: 3, profile_id: 1, full_name: "مریم احمدی" },
    ],
    joinRequests: [
      { id: 1, group_id: 1, profile_id: 2, full_name: "علی رضایی", title: "گروه ونک به دانشگاه تهران", status: "PENDING" },
      { id: 2, group_id: 2, profile_id: 5, full_name: "نگار حسینی", title: "گروه صادقیه به شریف", status: "PENDING" },
      { id: 3, group_id: 1, profile_id: 4, full_name: "رضا کریمی", title: "گروه ونک به دانشگاه تهران", status: "ACCEPTED" },
    ],
    payments: [
      { id: 1, profile_id: 1, group_id: 3, amount: 50000, status: "PAID" },
    ],
    txs: [
      { id: 1, profile_id: 1, amount: 200000, transaction_type: "CREDIT", description: "شارژ آزمایشی کیف پول", created_at: "2026-12-20 10:00" },
      { id: 2, profile_id: 1, amount: -50000, transaction_type: "DEBIT", description: "پرداخت سهم سفر هم‌مسیر", created_at: "2026-12-22 09:15" },
      { id: 3, profile_id: 1, amount: -30000, transaction_type: "PENALTY", description: "جریمه لغو دیرهنگام", created_at: "2026-12-18 18:40" },
      { id: 4, profile_id: 2, amount: -30000, transaction_type: "PENALTY", description: "جریمه آزمایشی", created_at: "2026-12-19 12:00" },
    ],
    reports: [
      { id: 1, reporter: "مریم احمدی", reported: "علی رضایی", reason: "تأخیر در حضور", details: "گزارش نمونه برای پنل مدیریت", status: "OPEN" },
      { id: 2, reporter: "سارا محمدی", reported: "رضا کریمی", reason: "عدم رعایت نقطه تجمع", details: "", status: "UNDER_REVIEW" },
    ],
    notifications: [
      { id: 1, profile_id: 1, title: "درخواست عضویت", body: "علی رضایی درخواست پیوستن به گروه ونک دارد." },
      { id: 2, profile_id: 1, title: "پرداخت موفق", body: "سهم سفر مسیر برگشت ثبت شد." },
    ],
  };
}

function isValidStore(data) {
  if (!data || typeof data !== "object") return false;
  const keys = ["users", "plans", "trips", "groups", "members", "joinRequests", "payments", "txs", "reports", "notifications"];
  for (const key of keys) {
    if (!Array.isArray(data[key])) return false;
  }
  if (!data.users.length) return false;
  return data.users.every((u) => u && typeof u.id === "number" && u.full_name);
}

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidStore(parsed)) return parsed;
    }
  } catch (_) {}
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (_) {}
  return seedStore();
}

function saveStore() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

let store = loadStore();
try {
  const savedUser = Number(localStorage.getItem("snappion_demo_user") || "1");
  if (store.users.some((u) => u.id === savedUser)) currentUserId = savedUser;
} catch (_) {
  currentUserId = 1;
}

function meUser() {
  const list = Array.isArray(store.users) ? store.users : [];
  return list.find((u) => u.id === currentUserId) || list[0] || {
    id: 1,
    full_name: "کاربر نمونه",
    email: "maryam@example.test",
    phone: "09120000001",
    role: "USER",
    status: "ACTIVE",
    credit_score: 90,
    balance: 500000,
  };
}

function isStaff(user) {
  return user.role === "ADMIN" || user.role === "SUPER_ADMIN";
}

function buildHome() {
  const me = meUser();
  const myPlans = (store.plans || []).filter((p) => p.profile_id === me.id);
  const plans =
    myPlans.length > 0
      ? myPlans
      : [
          { id: nextId(store.plans || []), profile_id: me.id, weekday: "شنبه", depart_time: "07:30", origin: "خانه", destination: "دانشگاه", ready: true },
          { id: nextId(store.plans || []) + 1, profile_id: me.id, weekday: "دوشنبه", depart_time: "07:30", origin: "خانه", destination: "دانشگاه", ready: false },
          { id: nextId(store.plans || []) + 2, profile_id: me.id, weekday: "چهارشنبه", depart_time: "07:30", origin: "خانه", destination: "دانشگاه", ready: true },
        ];
  if (myPlans.length === 0) {
    store.plans = store.plans || [];
    store.plans.push(...plans);
    saveStore();
  }
  const myTrips = (store.trips || []).filter((t) => t.profile_id === me.id);
  const groups = (store.groups || []).map((g) => {
    const members = (store.members || []).filter((m) => m.group_id === g.id);
    const joined = members.some((m) => m.profile_id === me.id);
    const pending = (store.joinRequests || []).some(
      (r) => r.group_id === g.id && r.profile_id === me.id && r.status === "PENDING",
    );
    return { ...g, members: members.length, joined, pending };
  });
  const members = (store.members || []).map((m) => ({ group_id: m.group_id, full_name: m.full_name }));
  const paid = (store.payments || [])
    .filter((p) => p.profile_id === me.id && p.status === "PAID")
    .map((p) => ({ group_id: p.group_id, amount: p.amount }));
  const txs = (store.txs || [])
    .filter((t) => t.profile_id === me.id)
    .slice()
    .sort((a, b) => b.id - a.id)
    .slice(0, 8)
    .map((t) => ({
      id: t.id,
      amount: t.amount,
      transaction_type: t.transaction_type,
      description: t.description,
      created_at: t.created_at,
    }));
  return {
    me: {
      id: me.id,
      fullName: me.full_name,
      email: me.email,
      phone: me.phone,
      role: me.role,
      status: me.status,
      creditScore: me.credit_score,
    },
    wallet: { balance: me.balance, currency: "IRR" },
    txs,
    plans: (store.plans || []).filter((p) => p.profile_id === me.id),
    groups,
    members,
    myTrips,
    paid,
    notifications: (store.notifications || []).filter((n) => n.profile_id === me.id).slice(-5),
  };
}

function buildAdmin() {
  return {
    users: (store.users || []).map((u) => ({
      id: u.id,
      full_name: u.full_name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      status: u.status,
      credit_score: u.credit_score,
      balance: u.balance,
    })),
    trips: (store.trips || [])
      .map((t) => {
        const owner = (store.users || []).find((u) => u.id === t.profile_id);
        return {
          id: t.id,
          full_name: owner ? owner.full_name : "-",
          origin: t.origin,
          destination: t.destination,
          departure_at: t.departure_at,
          status: t.status,
        };
      })
      .slice()
      .sort((a, b) => b.id - a.id),
    groups: (store.groups || []).map((g) => ({
      id: g.id,
      title: g.title,
      status: g.status,
      origin_area: g.origin_area,
      destination_area: g.destination_area,
      capacity: g.capacity,
      members: (store.members || []).filter((m) => m.group_id === g.id).length,
    })),
    requests: (store.joinRequests || [])
      .slice()
      .sort((a, b) => b.id - a.id)
      .map((r) => ({
        id: r.id,
        status: r.status,
        full_name: r.full_name,
        title: r.title,
        group_id: r.group_id,
        profile_id: r.profile_id,
      })),
    reports: (store.reports || []).slice().sort((a, b) => b.id - a.id),
  };
}

let home = null;
let admin = null;

function refresh() {
  home = buildHome();
  if (isStaff(meUser())) admin = buildAdmin();
  else {
    admin = null;
    if (view === "admin") view = "home";
  }
}

function showToast(text) {
  toast = text;
}

async function run(task, ok) {
  if (busy) return;
  busy = true;
  try {
    await task();
    refresh();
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

function switchUser(userId) {
  const user = store.users.find((u) => u.id === Number(userId));
  if (!user) return;
  currentUserId = user.id;
  localStorage.setItem("snappion_demo_user", String(user.id));
  view = "home";
  refresh();
  toast = "ورود به حساب " + user.full_name;
  render();
  const text = toast;
  setTimeout(() => {
    if (toast === text) {
      toast = "";
      render();
    }
  }, 2000);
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
    ${
      home.notifications && home.notifications.length
        ? `<div style="margin:20px 0 8px"><p class="kicker">اعلان‌ها</p>
           <div class="grid">${home.notifications
             .map(
               (n) => `<article class="card"><b>${escapeHtml(n.title)}</b><p class="muted" style="margin-top:6px">${escapeHtml(n.body)}</p></article>`,
             )
             .join("")}</div></div>`
        : ""
    }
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
        ${field("زمان", "departureAt", "2026-12-27 07:00")}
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
          ${[100000, 200000, 500000]
            .map(
              (amount) =>
                `<button type="button" class="btn line" data-topup="${amount}" ${busy ? "disabled" : ""}>${money(amount)}</button>`,
            )
            .join("")}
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
  if (!admin) return `<article class="card">دسترسی مدیر ندارید. از منوی نقش، «مدیر» یا «مدیر ارشد» را انتخاب کنید.</article>`;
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
          ${
            admin.requests.length
              ? admin.requests
                  .map(
                    (item) => `<div class="row" style="padding:10px 0;border-bottom:1px solid var(--line)">
            <div><b>${escapeHtml(item.full_name)}</b><div class="muted">${escapeHtml(item.title)} · ${escapeHtml(item.status)}</div></div>
            ${item.status === "PENDING" ? `<span class="actions"><button class="mini" data-decision="${item.id}" data-value="ACCEPTED">تأیید</button><button class="mini" data-decision="${item.id}" data-value="REJECTED">رد</button></span>` : ""}
          </div>`,
                  )
                  .join("")
              : `<p class="muted">درخواستی نیست.</p>`
          }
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
            <div>${escapeHtml(report.reason)}<div class="muted">${escapeHtml(report.reporter)} ← ${escapeHtml(report.reported || "-")} · ${escapeHtml(report.status)}</div></div>
            ${report.status === "RESOLVED" ? "" : `<button class="mini" data-report="${report.id}">رسیدگی</button>`}
          </div>`,
            )
            .join("")}
        </article>
      </section>
      <section class="card">
        <h3>سفرهای سامانه</h3>
        <div class="grid">
          ${admin.trips
            .map(
              (t) =>
                `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)"><div><b>${escapeHtml(t.full_name)}</b><div class="muted">${escapeHtml(t.origin)} ← ${escapeHtml(t.destination)} · ${escapeHtml(t.departure_at)}</div></div><span class="pill">${escapeHtml(t.status)}</span></div>`,
            )
            .join("")}
        </div>
      </section>
    </div>`;
}

function shell() {
  const staff = isStaff(meUser());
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
  const roleOptions = store.users
    .map(
      (u) =>
        `<option value="${u.id}" ${u.id === currentUserId ? "selected" : ""}>${escapeHtml(u.full_name)} · ${escapeHtml(u.role)}</option>`,
    )
    .join("");
  const roleLabel =
    home.me.role === "SUPER_ADMIN" ? "مدیر ارشد" : home.me.role === "ADMIN" ? "مدیر" : "مسافر";
  return `
    <div class="shell">
      <aside class="side">
        <div class="brand"><div class="mark">س</div><div><b>اسنپیون</b><div class="muted">هم‌مسیر، هوشمندانه‌تر</div></div></div>
        <nav class="nav">
          ${tabs.map(([id, label]) => `<button class="${view === id ? "on" : ""}" data-view="${id}">${label}</button>`).join("")}
        </nav>
        <div style="margin-top:auto;padding:16px 12px 8px">
          <p class="muted" style="font-size:12px;margin-bottom:6px">نقش</p>
          <select id="role-switch" style="width:100%;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--surface);font:inherit">
            ${roleOptions}
          </select>
        </div>
      </aside>
      <main class="main">
        <header class="top">
          <div>
            <p class="kicker">فضای ${staff && view === "admin" ? "مدیر" : "مسافر"}</p>
            <h1>سلام ${escapeHtml(home.me.fullName.split(" ")[0])}</h1>
          </div>
          <span class="pill">${escapeHtml(roleLabel)}</span>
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
  if (!home) refresh();
  root.innerHTML = shell();
  bind();
}

function bind() {
  document.getElementById("role-switch")?.addEventListener("change", (event) => {
    switchUser(event.target.value);
  });

  document.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => {
      view = button.dataset.view;
      render();
    });
  });

  document.querySelectorAll("[data-plan]").forEach((button) => {
    button.addEventListener("click", () => {
      run(() => {
        const plan = store.plans.find((p) => p.id === Number(button.dataset.plan));
        if (!plan || plan.profile_id !== currentUserId) throw new Error("برنامه پیدا نشد.");
        plan.ready = button.dataset.ready === "1";
        saveStore();
      }, "برنامه هفتگی به‌روز شد.");
    });
  });

  document.getElementById("trip-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    run(() => {
      const me = meUser();
      if (me.status === "SUSPENDED") throw new Error("حساب شما مسدود است و نمی‌توانید سفر ثبت کنید.");
      const origin = value("origin").trim();
      const destination = value("destination").trim();
      const departureAt = value("departureAt").trim();
      if (!origin || !destination || !departureAt) throw new Error("مبدأ، مقصد و زمان لازم است.");
      store.trips.push({
        id: nextId(store.trips),
        profile_id: me.id,
        origin,
        destination,
        departure_at: departureAt,
        status: "OPEN",
        notes: "",
      });
      store.notifications.push({
        id: nextId(store.notifications),
        profile_id: me.id,
        title: "سفر ثبت شد",
        body: origin + " ← " + destination,
      });
      saveStore();
    }, "سفر ثبت شد.");
  });

  document.querySelectorAll("[data-cancel]").forEach((button) => {
    button.addEventListener("click", () => {
      run(() => {
        const trip = store.trips.find((t) => t.id === Number(button.dataset.cancel) && t.profile_id === currentUserId);
        if (!trip || (trip.status !== "OPEN" && trip.status !== "MATCHED")) throw new Error("این سفر قابل لغو نیست.");
        trip.status = "CANCELLED";
        const me = meUser();
        me.credit_score = Math.max(0, me.credit_score - 5);
        store.txs.unshift({
          id: nextId(store.txs),
          profile_id: me.id,
          amount: -20000,
          transaction_type: "PENALTY",
          description: "جریمه لغو سفر",
          created_at: new Date().toISOString().slice(0, 16).replace("T", " "),
        });
        me.balance = Math.max(0, me.balance - 20000);
        saveStore();
      }, "سفر لغو شد.");
    });
  });

  document.querySelectorAll("[data-join]").forEach((button) => {
    button.addEventListener("click", () => {
      run(() => {
        const me = meUser();
        if (me.status === "SUSPENDED") throw new Error("حساب مسدود است.");
        const groupId = Number(button.dataset.join);
        const group = store.groups.find((g) => g.id === groupId);
        if (!group) throw new Error("گروه پیدا نشد.");
        if (store.members.some((m) => m.group_id === groupId && m.profile_id === me.id)) return;
        if (store.joinRequests.some((r) => r.group_id === groupId && r.profile_id === me.id && r.status === "PENDING")) return;
        store.joinRequests.push({
          id: nextId(store.joinRequests),
          group_id: groupId,
          profile_id: me.id,
          full_name: me.full_name,
          title: group.title,
          status: "PENDING",
        });
        saveStore();
      }, "درخواست پیوستن ثبت شد.");
    });
  });

  document.querySelectorAll("[data-topup]").forEach((button) => {
    button.addEventListener("click", () => {
      run(() => {
        const me = meUser();
        if (me.status === "SUSPENDED") throw new Error("حساب مسدود است و نمی‌توانید کیف پول را شارژ کنید.");
        const amount = Number(button.dataset.topup);
        if (!Number.isInteger(amount) || amount < 10000) throw new Error("مبلغ نامعتبر است.");
        me.balance += amount;
        store.txs.unshift({
          id: nextId(store.txs),
          profile_id: me.id,
          amount,
          transaction_type: "CREDIT",
          description: "شارژ کیف پول",
          created_at: new Date().toISOString().slice(0, 16).replace("T", " "),
        });
        saveStore();
      }, "کیف پول شارژ شد.");
    });
  });

  const pay = document.getElementById("pay");
  pay?.addEventListener("click", () => {
    if (!pay.dataset.pay) return;
    run(() => {
      const me = meUser();
      if (me.status === "SUSPENDED") throw new Error("حساب مسدود است و نمی‌توانید پرداخت کنید.");
      const groupId = Number(pay.dataset.pay);
      if (!store.members.some((m) => m.group_id === groupId && m.profile_id === me.id)) {
        throw new Error("فقط عضو گروه می‌تواند سهم را پرداخت کند.");
      }
      if (store.payments.some((p) => p.profile_id === me.id && p.group_id === groupId && p.status === "PAID")) {
        return;
      }
      const group = store.groups.find((g) => g.id === groupId);
      if (!group) throw new Error("سفر پیدا نشد.");
      const members = store.members.filter((m) => m.group_id === groupId).length || 1;
      const share = Math.ceil(group.fare_total / members);
      if (me.balance < share) throw new Error("موجودی کیف پول کافی نیست.");
      me.balance -= share;
      store.payments.push({ id: nextId(store.payments), profile_id: me.id, group_id: groupId, amount: share, status: "PAID" });
      store.txs.unshift({
        id: nextId(store.txs),
        profile_id: me.id,
        amount: -share,
        transaction_type: "DEBIT",
        description: "پرداخت سهم سفر هم‌مسیر",
        created_at: new Date().toISOString().slice(0, 16).replace("T", " "),
      });
      saveStore();
    }, "سهم سفر پرداخت شد.");
  });

  document.getElementById("profile-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    run(() => {
      const fullName = value("fullName").trim().slice(0, 80);
      const phone = value("phone").trim().slice(0, 20);
      if (!fullName) throw new Error("نام را وارد کنید.");
      const me = meUser();
      me.full_name = fullName;
      me.phone = phone || null;
      store.members.forEach((m) => {
        if (m.profile_id === me.id) m.full_name = fullName;
      });
      store.joinRequests.forEach((r) => {
        if (r.profile_id === me.id) r.full_name = fullName;
      });
      saveStore();
    }, "پروفایل ذخیره شد.");
  });

  document.getElementById("report-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    run(() => {
      const reason = value("reason").trim();
      if (!reason) throw new Error("دلیل گزارش لازم است.");
      store.reports.unshift({
        id: nextId(store.reports),
        reporter: meUser().full_name,
        reported: value("reportedName").trim() || "-",
        reason,
        details: value("details").trim(),
        status: "OPEN",
      });
      saveStore();
    }, "گزارش ثبت شد.");
  });

  document.querySelectorAll("[data-status]").forEach((button) => {
    button.addEventListener("click", () => {
      run(() => {
        const user = store.users.find((u) => u.id === Number(button.dataset.status));
        if (!user) throw new Error("کاربر پیدا نشد.");
        if (user.id === currentUserId) throw new Error("نمی‌توانید حساب خودتان را مسدود کنید.");
        user.status = button.dataset.next;
        saveStore();
      }, "وضعیت کاربر عوض شد.");
    });
  });

  document.querySelectorAll("[data-role]").forEach((button) => {
    button.addEventListener("click", () => {
      run(() => {
        if (meUser().role !== "SUPER_ADMIN") throw new Error("فقط مدیر ارشد می‌تواند نقش را عوض کند.");
        const user = store.users.find((u) => u.id === Number(button.dataset.role));
        if (!user) throw new Error("کاربر پیدا نشد.");
        user.role = button.dataset.nextRole;
        saveStore();
      }, "نقش کاربر عوض شد.");
    });
  });

  document.querySelectorAll("[data-decision]").forEach((button) => {
    button.addEventListener("click", () => {
      run(() => {
        const req = store.joinRequests.find((r) => r.id === Number(button.dataset.decision));
        if (!req || req.status !== "PENDING") throw new Error("درخواست باز نیست.");
        const decision = button.dataset.value;
        req.status = decision;
        if (decision === "ACCEPTED") {
          const group = store.groups.find((g) => g.id === req.group_id);
          const count = store.members.filter((m) => m.group_id === req.group_id).length;
          if (group && count >= group.capacity) throw new Error("ظرفیت گروه پر است.");
          if (!store.members.some((m) => m.group_id === req.group_id && m.profile_id === req.profile_id)) {
            store.members.push({
              id: nextId(store.members),
              group_id: req.group_id,
              profile_id: req.profile_id,
              full_name: req.full_name,
            });
          }
        }
        saveStore();
      }, "درخواست بررسی شد.");
    });
  });

  document.querySelectorAll("[data-group]").forEach((button) => {
    button.addEventListener("click", () => {
      run(() => {
        const group = store.groups.find((g) => g.id === Number(button.dataset.group));
        if (!group) throw new Error("گروه پیدا نشد.");
        group.status = button.dataset.groupStatus;
        saveStore();
      }, "وضعیت گروه عوض شد.");
    });
  });

  document.querySelectorAll("[data-report]").forEach((button) => {
    button.addEventListener("click", () => {
      run(() => {
        const report = store.reports.find((r) => r.id === Number(button.dataset.report));
        if (!report) throw new Error("گزارش پیدا نشد.");
        report.status = "RESOLVED";
        saveStore();
      }, "گزارش رسیدگی شد.");
    });
  });
}

try {
  refresh();
  render();
} catch (error) {
  console.error(error);
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem("snappion_demo_user");
  } catch (_) {}
  store = seedStore();
  currentUserId = 1;
  view = "home";
  home = null;
  admin = null;
  refresh();
  render();
}
