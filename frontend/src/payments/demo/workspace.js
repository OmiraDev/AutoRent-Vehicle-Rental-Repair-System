import "./style.css";
import {
  seed,
  action,
  register,
  get,
  carName,
  renter,
  bookingFor,
  vehicleFor,
  rentFor,
  bookingPrice,
  bill,
  carStatus,
  checkAvailability,
  money,
  amount,
  days,
  today,
  dateAt,
} from "./domain.js";
// Local-only prototype shell. Never use demo identities for API authorization.
export function startWorkspace(mountPayments) {
  const KEY = "autorent-payments-preview-v2";
  const app = document.querySelector("#app"),
    modal = document.querySelector("#modal");
  let db;
  try {
    db = JSON.parse(localStorage.getItem(KEY)) || seed();
  } catch {
    db = seed();
  }
  function persist() {
    localStorage.setItem(KEY, JSON.stringify(db));
  }
  persist();
  let userId = sessionStorage.getItem("autorent-payments-preview-user"),
    page = "payments",
    query = "",
    filter = "All",
    category = "All",
    sort = "Default",
    loginMode = "login",
    formOp = "",
    formId = "",
    lastFocus = null;
  const U = () => get(db, "users", userId),
    staff = () => ["Staff", "Admin"].includes(U()?.role),
    admin = () => U()?.role === "Admin";
  const e = (s) =>
    String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  const D = (dt) =>
    dt
      ? new Date(dt + "T00:00:00").toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "—";
  const stage = (b) =>
    ["Active", "Completed"].includes(rentFor(db, b)?.status)
      ? rentFor(db, b).status
      : b.status;
  const dates = (a, b) => D(a) + " – " + D(b);
  const initials = (s) =>
    String(s || "")
      .split(" ")
      .map((x) => x[0] || "")
      .slice(0, 2)
      .join("")
      .toUpperCase();
  const name = (b) => carName(vehicleFor(db, b)),
    owner = (b) => renter(db, b)?.name || "Unknown customer";
  const allowedBookings = () =>
    db.bookings.filter((b) => staff() || b.customerId === userId);
  const allowedRentals = () =>
    db.rentals.filter(
      (r) => staff() || bookingFor(db, r)?.customerId === userId,
    );
  const allowedPayments = () =>
    db.payments.filter(
      (p) => staff() || bookingFor(db, p)?.customerId === userId,
    );
  const pill = (s) =>
    '<span class="pill ' +
    ([
      "Available",
      "Active",
      "Approved",
      "Recorded",
      "Completed",
      "Paid",
    ].includes(s)
      ? "good"
      : ["Pending", "Draft", "Scheduled", "Due"].includes(s)
        ? "wait"
        : [
              "Maintenance",
              "Rejected",
              "Cancelled",
              "Voided",
              "Inactive",
            ].includes(s)
          ? "bad"
          : "info") +
    '">' +
    e(s) +
    "</span>";
  const btn = (label, act, id = "", cls = "") =>
    '<button type="button" class="btn ' +
    cls +
    '" data-act="' +
    e(act) +
    '" data-id="' +
    e(id) +
    '">' +
    e(label) +
    "</button>";
  const photo = (v, cls = "") =>
    '<div class="photo p' +
    (Number(v?.photo) || 0) +
    " " +
    cls +
    '" role="img" aria-label="' +
    e(carName(v)) +
    '"></div>';
  const rowTitle = (title, sub = "") =>
    "<strong>" +
    e(title) +
    "</strong>" +
    (sub ? "<small>" + e(sub) + "</small>" : "");
  const section = (title, desc, actionHTML = "") =>
    '<div class="page-head"><div><p class="eyebrow">' +
    e(U()?.role) +
    " workspace</p><h1>" +
    e(title) +
    '</h1><p class="sub">' +
    e(desc) +
    "</p></div>" +
    actionHTML +
    "</div>";
  const empty = (text = "No records match the current filters.") =>
    '<div class="empty"><h3>No records found</h3><p>' + e(text) + "</p></div>";
  const table = (headers, rows) =>
    rows.length
      ? '<div class="panel" style="padding:0"><div class="table-wrap"><table class="table"><thead><tr>' +
        headers.map((h) => "<th>" + e(h) + "</th>").join("") +
        "</tr></thead><tbody>" +
        rows
          .map(
            (row) =>
              "<tr>" +
              row
                .map(
                  (cell, i) =>
                    '<td class="' +
                    (i === row.length - 1 ? "actions" : "") +
                    '">' +
                    cell +
                    "</td>",
                )
                .join("") +
              "</tr>",
          )
          .join("") +
        "</tbody></table></div></div>"
      : empty();
  const acts = (...arr) =>
    '<div class="record-actions">' + arr.filter(Boolean).join("") + "</div>";
  const small = (label, act, id, cls = "") =>
    btn(label, act, id, "small " + cls);
  function matches(obj, status) {
    return (
      (filter === "All" || status === filter) &&
      JSON.stringify(obj).toLowerCase().includes(query.toLowerCase())
    );
  }
  const toolbar = (statuses, placeholder = "Search records…", extra = "") =>
    '<div class="toolbar"><input class="search" type="search" id="query" aria-label="Search records" placeholder="' +
    e(placeholder) +
    '" value="' +
    e(query) +
    '"><select aria-label="Filter status" id="filter">' +
    ["All", ...statuses]
      .map(
        (s) =>
          "<option " +
          (filter === s ? "selected" : "") +
          ' value="' +
          e(s) +
          '">' +
          e(s === "All" ? "All statuses" : s) +
          "</option>",
      )
      .join("") +
    "</select>" +
    extra +
    "</div>";
  function login() {
    app.innerHTML =
      '<main class="login"><section class="login-brand"><div class="logo"><span class="logo-mark">A</span><div>AutoRent<small>FLEET MANAGEMENT</small></div></div><div><p class="tag">Sri Lanka · Fleet & Rental</p><h1>Every journey.<br>One workspace.</h1><p>Manage bookings, rentals, payments and vehicle care — from first reservation to final return.</p></div><div class="login-photo">' +
      photo(db.vehicles[1] || db.vehicles[0]) +
      '<div class="photo-label"><b>Honda Vezel Hybrid</b><br>Explore our fleet</div></div></section><section class="login-main"><div class="login-form"><p class="eyebrow">AUTORENT WORKSPACE</p><h1>' +
      (loginMode === "register" ? "Create demo account" : "Welcome back") +
      '</h1><p class="sub">' +
      (loginMode === "register"
        ? "Register a fictional customer account to explore the booking flow."
        : "Sign in using a fictional demo account or choose a role below.") +
      '</p><form id="loginform">' +
      (loginMode === "register"
        ? field("Full name", "name", "text", "", true) +
          field("Phone number", "phone", "tel", "", false)
        : "") +
      field("Email address", "email", "email", "", true) +
      field("Demo password", "password", "password", "", true) +
      '<div id="loginerror" class="footnote" role="alert"></div><button class="btn primary" type="submit">' +
      (loginMode === "register" ? "Create demo account" : "Sign in") +
      '</button></form><p class="sub" style="text-align:center;margin-top:14px">' +
      (loginMode === "register"
        ? "Already registered? "
        : "New to AutoRent? ") +
      '<button class="text-btn" data-act="toggleLogin">' +
      (loginMode === "register" ? "Sign in" : "Create account") +
      '</button></p><div class="divider">QUICK DEMO ACCESS</div><div class="demo-select">' +
      [
        ["Customer", "◉"],
        ["Staff", "▤"],
        ["Admin", "⚙"],
      ]
        .map(
          ([role, ic]) =>
            '<button class="btn" data-act="demoLogin" data-id="' +
            role +
            '"><span>' +
            ic +
            "</span>" +
            role +
            "</button>",
        )
        .join("") +
      '</div><p class="login-note"><b>Coursework UI prototype.</b> Fictional details only. Demo password: <b>demo1234</b>. Data is stored in this browser and persists across refresh; this does not provide production authentication or a MongoDB connection.</p></div></section></main>';
  }
  function go(p) {
    if (p !== "browse") trip = null;
    queue = "All";
    window.scrollTo(0, 0);
    page = p;
    query = "";
    filter = "All";
    category = "All";
    sort = "Default";
    render();
  }
  let unmount;
  function render() {
    unmount?.();
    unmount = null;
    if (!U() || U()?.status !== "Active") {
      userId = null;
      sessionStorage.removeItem("autorent-payments-preview-user");
      login();
      return;
    }
    app.innerHTML = layout();
    renderContent();
  }
  function renderContent() {
    const root = document.querySelector("#content");
    if (!root) return;
    unmount?.();
    unmount = null;
    if (page === "payments") {
      root.replaceChildren();
      const bookings = allowedBookings()
        .filter((b) => b.status === "Approved")
        .map((b) => {
          const k = bill(db, b);
          return {
            ...b,
            vehicle: name(b),
            customer: owner(b),
            rental: k.base,
            late: k.late,
          };
        });
      unmount = mountPayments(root, {
        role: U().role,
        bookings,
        records: allowedPayments().map((p) => ({ ...p, paymentType: p.type })),
        openDialog: (op, p, bid) => {
          if (op === "Record") return paymentForm("", bid);
          if (op === "Bill / receipt") return receipt(bid);
          handle(
            {
              Details: "paymentView",
              Edit: "paymentSave",
              Confirm: "paymentConfirm",
              Void: "paymentVoid",
              Delete: "paymentDelete",
            }[op],
            p.id,
          );
        },
      });
      return;
    }
    root.innerHTML = (
      {
        overview,
        browse: () => browse(false),
        saved: () => browse(true),
        fleet,
        bookings,
        rentals,
        maintenance,
        users,
        profile,
        activity,
      }[page] || overview
    )();
  }
  let trip = null,
    queue = "All",
    period = 14;
  function layout() {
    const role = U().role,
      customer = !staff(),
      ops = role === "Staff";
    const links = customer
      ? [
          ["overview", "Explore"],
          ["browse", "All cars"],
          ["saved", "Saved"],
          ["bookings", "My bookings"],
          ["rentals", "Rental history"],
          ["payments", "Payments"],
        ]
      : [
          ["overview", ops ? "Work queue" : "Analytics"],
          ["fleet", "Fleet"],
          ["bookings", "Bookings"],
          ["rentals", "Rentals & returns"],
          ["payments", "Payments"],
          ["maintenance", "Maintenance"],
          ...(admin() ? [["users", "Users"]] : []),
        ];
    const logo =
      '<button class="logo" data-page="overview"><span class="logo-mark">A</span>AutoRent</button>';
    const account =
      '<button class="profileLink" data-page="profile"><span class="avatar">' +
      e(initials(U().name)) +
      "</span><span>" +
      e(U().name) +
      "<small>" +
      role +
      "</small></span></button>";
    const menu = links
      .map(
        ([id, label]) =>
          '<button class="tab ' +
          (id === page ? "current" : "") +
          '" data-page="' +
          id +
          '">' +
          label +
          "</button>",
      )
      .join("");
    const controls =
      '<div class="quick"><button class="alerts" data-page="activity">Notifications <b>' +
      db.events.filter((x) => staff() || x.userId === userId).length +
      "</b></button>" +
      account +
      '<button class="signout" data-act="logout">Sign out</button></div>';
    const title = customer
      ? "Colombo, Sri Lanka"
      : ops
        ? "Staff operations"
        : "Administration";
    return (
      '<div class="portal ' +
      role +
      '">' +
      (admin()
        ? '<aside class="rail">' +
          logo +
          '<div class="railTitle">' +
          title +
          "</div><nav>" +
          menu +
          "</nav></aside>"
        : "") +
      '<main class="desk"><header class="mast">' +
      (admin() ? "" : logo) +
      '<span class="place">' +
      title +
      "</span>" +
      controls +
      "</header>" +
      (admin() ? "" : "<nav>" + menu + "</nav>") +
      '<div class="content" id="content"></div></main></div>'
    );
  }
  function overview() {
    return admin() ? analytics() : staff() ? operations() : explore();
  }
  function explore() {
    let soon = allowedBookings()
      .filter((b) => stage(b) === "Approved" && b.end >= today())
      .sort((a, b) => a.start.localeCompare(b.start))[0];
    return (
      '<section class="coast"><div><strong>COLOMBO · SRI LANKA</strong><h1>Where to next, ' +
      e(U().name.split(" ")[0]) +
      "?</h1><p>Choose your dates and find a car for your trip.</p></div></section>" +
      '<form id="trip" class="finder">' +
      field("Pick up", "from", "date", trip?.from || today(), true, {
        min: today(),
      }) +
      field("Return", "to", "date", trip?.to || dateAt(3), true, {
        min: dateAt(1),
      }) +
      select(
        "Vehicle type",
        "kind",
        ["All", "SUV", "Sedan", "Hatchback", "Van"],
        trip?.kind || "All",
      ) +
      '<button class="btn primary">Find cars</button></form>' +
      (soon
        ? '<div class="nextTrip"><div><strong>Next pickup · ' +
          e(name(soon)) +
          "</strong><p>" +
          D(soon.start) +
          " · " +
          e(soon.id) +
          "</p></div>" +
          btn("View booking", "bookingView", soon.id) +
          "</div>"
        : "") +
      '<div class="panel-head"><h2>Available now</h2><button class="text-btn" data-page="browse">See all cars</button></div>' +
      browse(false, true)
    );
  }
  function operations() {
    const jobs = [];
    function add(group, b, date, task, action, label, id) {
      jobs.push({
        group,
        date,
        html:
          '<div class="job">' +
          photo(vehicleFor(db, b), "thumb") +
          "<div><strong>" +
          e(name(b)) +
          "</strong><p>" +
          e(owner(b)) +
          " · " +
          e(b.id) +
          "</p></div><div><strong>" +
          task +
          "</strong><p>" +
          D(date) +
          "</p></div>" +
          btn(label, action, id, "small") +
          "</div>",
      });
    }
    for (const b of db.bookings) {
      const r = rentFor(db, b);
      if (b.status === "Pending")
        add(
          "Requests",
          b,
          b.start,
          "Booking request",
          "bookingView",
          "Details",
          b.id,
        );
      if (b.status !== "Approved") continue;
      if (!r)
        add(
          "Pickups",
          b,
          b.start,
          "Draft required",
          "draftFor",
          "Create draft",
          b.id,
        );
      if (r?.status === "Draft")
        add("Pickups", b, b.start, "Pickup", "pickup", "Hand over", r.id);
      if (r?.status === "Active")
        add(
          "Returns",
          b,
          b.end,
          b.end < today() ? "Overdue return" : "Return due",
          "return",
          "Return",
          r.id,
        );
    }
    const tasks = jobs
      .filter((j) => queue === "All" || j.group === queue)
      .sort((a, b) => a.date.localeCompare(b.date));
    const work = db.maintenance
      .filter((m) => ["Scheduled", "In Progress"].includes(m.status))
      .sort((a, b) => a.start.localeCompare(b.start));
    const pending = db.payments.filter((p) => p.status === "Pending");
    return (
      '<div class="shift"><div><p>' +
      D(today()) +
      "</p><h1>Operations desk</h1></div>" +
      btn("+ New booking", "bookingSave", "", "primary") +
      '</div><div class="counter">' +
      ["All", "Requests", "Pickups", "Returns"]
        .map(
          (g) =>
            '<button class="' +
            (queue === g ? "chosen" : "") +
            '" data-queue="' +
            g +
            '">' +
            (g === "All" ? "All tasks" : g) +
            "<b>" +
            jobs.filter((j) => g === "All" || j.group === g).length +
            "</b></button>",
        )
        .join("") +
      "</div>" +
      '<div class="ops-grid"><section class="panel"><div class="panel-head"><h2>Rental queue</h2><button class="text-btn" data-page="bookings">Bookings</button></div>' +
      (tasks.map((t) => t.html).join("") ||
        empty("No outstanding tasks in this queue.")) +
      '</section><div><section class="panel"><div class="panel-head"><h3>Pending payments</h3><button class="text-btn" data-page="payments">Manage</button></div>' +
      (pending
        .map(
          (p) =>
            '<div class="line"><div>' +
            e(p.reference) +
            " · " +
            money(p.amount) +
            "</div>" +
            small("Confirm", "paymentConfirm", p.id) +
            "</div>",
        )
        .join("") || '<p class="sub">All payments reviewed.</p>') +
      '</section><section class="panel section-gap"><div class="panel-head"><h3>Workshop</h3><button class="text-btn" data-page="maintenance">Schedule</button></div>' +
      (work
        .map(
          (m) =>
            '<button class="line" data-act="maintenanceView" data-id="' +
            e(m.id) +
            '"><div>' +
            e(carName(vehicleFor(db, m))) +
            "<p>" +
            e(m.type) +
            " · " +
            D(m.start) +
            "</p></div>" +
            pill(m.status) +
            "</button>",
        )
        .join("") || '<p class="sub">No open repairs.</p>') +
      "</section></div></div>"
    );
  }
  function analytics() {
    const dates = Array.from({ length: period }, (_, i) =>
      dateAt(i - period + 1),
    );
    const totals = dates.map((dt) =>
      db.payments.reduce(
        (a, p) => a + (p.status === "Recorded" && p.date === dt ? p.amount : 0),
        0,
      ),
    );
    const top = Math.max(1, ...totals),
      total = totals.reduce((a, b) => a + b, 0);
    const cars = ["Available", "Rented", "Maintenance"].map(
      (status) => db.vehicles.filter((v) => carStatus(db, v) === status).length,
    );
    const count = db.vehicles.length,
      ratio = (i) => (100 * cars[i]) / (count || 1);
    const outstanding = db.bookings
      .filter((b) => b.status === "Approved")
      .reduce((a, b) => a + bill(db, b).balance, 0);
    const metrics = [
      ["Payments received", money(total), "payments"],
      ["Outstanding balance", money(outstanding), "payments"],
      [
        "Pending bookings",
        db.bookings.filter((b) => b.status === "Pending").length,
        "bookings",
      ],
      [
        "Active accounts",
        db.users.filter((u) => u.status === "Active").length,
        "users",
      ],
    ];
    return (
      '<div class="page-head"><div><p class="eyebrow">Administration</p><h1>Business overview</h1></div>' +
      btn("+ Add user", "userSave", "", "primary") +
      '</div><div class="metrics">' +
      metrics
        .map(
          ([k, v, p]) =>
            '<button data-page="' +
            p +
            '">' +
            k +
            "<b>" +
            v +
            "</b><small>" +
            (k === "Payments received"
              ? "Last " + period + " days"
              : "Current") +
            "</small></button>",
        )
        .join("") +
      '</div><div class="cols"><section class="panel"><div class="panel-head"><h2>Payments received</h2><select id="period" aria-label="Payment chart period">' +
      [7, 14, 30]
        .map(
          (n) =>
            '<option value="' +
            n +
            '" ' +
            (n === period ? "selected" : "") +
            ">" +
            n +
            " days</option>",
        )
        .join("") +
      '</select></div><div class="bars">' +
      totals
        .map(
          (v, i) =>
            '<div tabindex="0" aria-label="' +
            D(dates[i]) +
            " " +
            money(v) +
            '"><i style="height:' +
            (100 * v) / top +
            '%"></i><span>' +
            D(dates[i]) +
            " · " +
            money(v) +
            "</span></div>",
        )
        .join("") +
      '</div><div class="axis"><span>' +
      D(dates[0]) +
      "</span><span>Daily · LKR</span><span>" +
      D(today()) +
      '</span></div></section><section class="panel"><h2>Fleet status</h2><div class="ring" style="background:conic-gradient(#6854c6 0 ' +
      ratio(0) +
      "%,#26a994 0 " +
      (ratio(0) + ratio(1)) +
      '%,#efac55 0)"><b>' +
      count +
      "<small>Vehicles</small></b></div>" +
      ["Available", "Rented", "Maintenance"]
        .map(
          (s, i) =>
            '<div class="legend"><span>' +
            s +
            "</span><b>" +
            cars[i] +
            "</b></div>",
        )
        .join("") +
      '</section></div><section class="panel section-gap"><div class="panel-head"><h2>Recent activity</h2><button class="text-btn" data-page="activity">View all</button></div>' +
      db.events.slice(0, 4).map(eventHTML).join("") +
      "</section>"
    );
  }
  function browse(savedOnly, featured = false) {
    let vs = db.vehicles
      .filter((v) =>
        featured
          ? carStatus(db, v) === "Available"
          : !trip ||
            savedOnly ||
            !checkAvailability(db, v.id, trip.from, trip.to),
      )
      .filter(
        (v) =>
          !savedOnly ||
          db.saved.some((x) => x.userId === userId && x.vehicleId === v.id),
      )
      .filter(
        (v) =>
          matches(v, carStatus(db, v)) &&
          (category === "All" || v.type === category),
      );
    if (sort === "Low") vs.sort((a, b) => a.rate - b.rate);
    if (sort === "High") vs.sort((a, b) => b.rate - a.rate);
    const listing =
      (trip && !savedOnly
        ? '<div class="nextTrip">' +
          dates(trip.from, trip.to) +
          btn("Clear dates", "clearTrip") +
          "</div>"
        : "") +
      section(
        savedOnly ? "Saved vehicles" : "Find your next vehicle",
        savedOnly
          ? "Your shortlisted vehicles."
          : "Browse our fleet, compare rates and reserve dates.",
      ) +
      toolbar(
        ["Available", "Rented", "Maintenance"],
        "Search make, model or registration…",
        '<select id="sort" aria-label="Sort by price"><option value="Default">Sort by price</option><option value="Low" ' +
          (sort === "Low" ? "selected" : "") +
          '>Lowest first</option><option value="High" ' +
          (sort === "High" ? "selected" : "") +
          ">Highest first</option></select>",
      ) +
      '<div class="chips">' +
      ["All", "Sedan", "SUV", "Hatchback", "Van"]
        .map(
          (c) =>
            '<button class="chip ' +
            (category === c ? "on" : "") +
            '" data-cat="' +
            c +
            '">' +
            c +
            "</button>",
        )
        .join("") +
      '<span class="sub" style="margin-left:auto">' +
      vs.length +
      " vehicles</span></div>";
    return (
      (featured ? "" : listing) +
      (vs.length
        ? '<div class="cards">' +
          vs
            .map(
              (v) =>
                '<article class="vehicle-card"><div class="vehicle-pic">' +
                photo(v) +
                pill(carStatus(db, v)) +
                '<button class="heart ' +
                (db.saved.some(
                  (x) => x.userId === userId && x.vehicleId === v.id,
                )
                  ? "saved"
                  : "") +
                '" data-act="saveVehicle" data-id="' +
                e(v.id) +
                '" aria-label="Toggle saved vehicle">' +
                (db.saved.some(
                  (x) => x.userId === userId && x.vehicleId === v.id,
                )
                  ? "♥"
                  : "♡") +
                '</button></div><div class="vehicle-body"><h3>' +
                e(carName(v)) +
                '</h3><p class="sub">' +
                e(v.type + " · " + v.year + " · " + v.registration) +
                '</p><div class="specs"><span>' +
                v.seats +
                " seats</span><span>" +
                e(v.transmission) +
                "</span><span>" +
                e(v.fuel) +
                '</span></div><div class="price-line"><span class="price">' +
                money(v.rate) +
                " <small>/ day</small></span>" +
                small("View details", "vehicleView", v.id, "primary") +
                "</div></div></article>",
            )
            .join("") +
          "</div>"
        : empty(
            savedOnly
              ? "Save a vehicle from the catalogue first."
              : "Try changing your filters.",
          ))
    );
  }
  function fleet() {
    if (!staff()) return browse(false);
    const vs = db.vehicles.filter((v) => matches(v, carStatus(db, v)));
    return (
      section(
        "Fleet management",
        "Create, update and manage vehicles, rates and operational availability.",
        btn("+ Add vehicle", "vehicleSave", "", "primary"),
      ) +
      toolbar(["Available", "Rented", "Maintenance"], "Search fleet…") +
      table(
        [
          "Vehicle",
          "Registration",
          "Daily rate",
          "Mileage",
          "Status",
          "Actions",
        ],
        vs.map((v) => [
          '<div class="inline">' +
            photo(v) +
            "<div>" +
            rowTitle(carName(v), v.year + " · " + v.type) +
            "</div></div>",
          e(v.registration),
          money(v.rate),
          v.mileage.toLocaleString() + " km",
          pill(carStatus(db, v)),
          acts(
            small("Details", "vehicleView", v.id),
            small("Edit", "vehicleSave", v.id),
            small("Delete", "vehicleDelete", v.id, "danger"),
          ),
        ]),
      )
    );
  }
  function bookings() {
    let bs = allowedBookings()
      .filter((b) =>
        matches({ ...b, vehicle: name(b), customer: owner(b) }, stage(b)),
      )
      .sort((a, b) => b.id.localeCompare(a.id));
    return (
      section(
        staff() ? "Booking management" : "My bookings",
        staff()
          ? "Review requests, approve eligible bookings and prevent date conflicts."
          : "Review reservations, update pending dates or cancel eligible bookings.",
        btn("+ New booking", "bookingSave", "", "primary"),
      ) +
      toolbar(
        ["Pending", "Approved", "Active", "Completed", "Rejected", "Cancelled"],
        "Search booking, vehicle or customer…",
      ) +
      table(
        ["Booking", "Customer", "Dates", "Estimate", "Status", "Actions"],
        bs.map((b) => [
          rowTitle(name(b), b.id),
          e(owner(b)),
          e(dates(b.start, b.end)),
          money(bookingPrice(b)),
          pill(stage(b)),
          acts(
            small("Details", "bookingView", b.id),
            b.status === "Pending" ? small("Edit", "bookingSave", b.id) : "",
            staff() && b.status === "Pending"
              ? small("Approve", "bookingApprove", b.id, "primary")
              : "",
            staff() && b.status === "Pending"
              ? small("Reject", "bookingReject", b.id, "danger")
              : "",
            ["Pending", "Approved"].includes(b.status) &&
              !rentFor(db, b) &&
              !db.payments.some((p) => p.bookingId === b.id)
              ? small("Cancel", "bookingCancel", b.id)
              : "",
            ["Pending", "Cancelled", "Rejected"].includes(b.status) &&
              !rentFor(db, b) &&
              !db.payments.some((p) => p.bookingId === b.id)
              ? small("Delete", "bookingDelete", b.id, "danger")
              : "",
          ),
        ]),
      )
    );
  }
  function rentals() {
    let rs = allowedRentals().filter((r) =>
      matches(
        {
          ...r,
          vehicle: name(bookingFor(db, r)),
          customer: owner(bookingFor(db, r)),
        },
        r.status,
      ),
    );
    return (
      section(
        staff() ? "Rentals & returns" : "Rental history",
        staff()
          ? "Create rental drafts from approved bookings, record pickup and complete returns."
          : "View your vehicle handovers and completed rental records.",
        staff()
          ? btn("+ Create rental draft", "rentalSave", "", "primary")
          : "",
      ) +
      toolbar(["Draft", "Active", "Completed"], "Search rentals…") +
      table(
        [
          "Rental",
          "Booking / customer",
          "Rental period",
          "Late fee",
          "Status",
          "Actions",
        ],
        rs.map((r) => {
          const b = bookingFor(db, r);
          return [
            rowTitle(name(b), r.id),
            rowTitle(b.id, owner(b)),
            e(dates(r.pickup || b.start, r.actualReturn || b.end)),
            money(r.lateFee),
            pill(r.status),
            acts(
              small("Details", "rentalView", r.id),
              staff() && r.status === "Draft"
                ? small("Edit draft", "rentalSave", r.id)
                : "",
              staff() && r.status === "Draft"
                ? small("Pickup", "pickup", r.id, "primary")
                : "",
              staff() && r.status === "Active"
                ? small("Return", "return", r.id, "primary")
                : "",
              admin() &&
                r.status === "Draft" &&
                !db.payments.some((p) => p.bookingId === r.bookingId)
                ? small("Delete", "rentalDelete", r.id, "danger")
                : "",
            ),
          ];
        }),
      )
    );
  }
  function maintenance() {
    if (!staff()) return overview();
    let ms = db.maintenance.filter((m) =>
      matches(
        { ...m, vehicle: carName(get(db, "vehicles", m.vehicleId)) },
        m.status,
      ),
    );
    return (
      section(
        "Repair & maintenance",
        "Schedule servicing, track repairs and manage availability restrictions.",
        btn("+ Schedule repair", "maintenanceSave", "", "primary"),
      ) +
      toolbar(
        ["Scheduled", "In Progress", "Completed", "Cancelled"],
        "Search vehicle or work description…",
      ) +
      table(
        ["Vehicle / work", "Schedule", "Cost", "Status", "Actions"],
        ms.map((m) => [
          rowTitle(
            carName(get(db, "vehicles", m.vehicleId)),
            m.type + " · " + m.description,
          ),
          e(dates(m.start, m.end)),
          money(m.cost),
          pill(m.status),
          acts(
            small("Details", "maintenanceView", m.id),
            ["Scheduled", "In Progress"].includes(m.status)
              ? small("Edit", "maintenanceSave", m.id)
              : "",
            m.status === "Scheduled"
              ? small("Start", "maintenanceStart", m.id, "primary")
              : "",
            m.status === "In Progress"
              ? small("Complete", "maintenanceComplete", m.id, "primary")
              : "",
            m.status === "Scheduled"
              ? small("Cancel", "maintenanceCancel", m.id)
              : "",
            admin() && ["Scheduled", "Cancelled"].includes(m.status)
              ? small("Delete", "maintenanceDelete", m.id, "danger")
              : "",
          ),
        ]),
      )
    );
  }
  function users() {
    if (!admin()) return overview();
    let us = db.users.filter((u) => matches(u, u.status));
    return (
      section(
        "User management",
        "Manage customer, staff and administrator accounts.",
        btn("+ Add user", "userSave", "", "primary"),
      ) +
      toolbar(["Active", "Inactive"], "Search name, role or email…") +
      table(
        ["Name / email", "Phone", "Role", "Status", "Actions"],
        us.map((u) => [
          rowTitle(u.name, u.email),
          e(u.phone || "—"),
          e(u.role),
          pill(u.status),
          acts(
            small("Edit", "userSave", u.id),
            u.id !== userId && !db.bookings.some((b) => b.customerId === u.id)
              ? small("Delete", "userDelete", u.id, "danger")
              : "",
          ),
        ]),
      )
    );
  }
  function profile() {
    let u = U();
    return (
      section("Your profile", "View and update account details.") +
      '<div class="panel" style="max-width:670px"><div class="panel-head"><div class="account"><div class="avatar">' +
      e(initials(u.name)) +
      "</div><div><h3>" +
      e(u.name) +
      '</h3><p class="sub">' +
      e(u.email) +
      "</p></div></div>" +
      pill(u.status) +
      '</div><div class="info-grid">' +
      info("Name", u.name) +
      info("Email", u.email) +
      info("Phone", u.phone || "—") +
      info("Role", u.role) +
      "</div>" +
      btn("Edit profile", "userSave", u.id, "primary") +
      '<p class="footnote">Roles and permissions are simulated in this browser-based prototype.</p></div>'
    );
  }
  function eventHTML(ev) {
    return (
      '<div class="event"><i>✓</i><div>' +
      e(ev.message) +
      "<small>" +
      e(new Date(ev.at).toLocaleString("en-LK")) +
      "</small></div></div>"
    );
  }
  function activity() {
    let events = db.events.filter((x) => staff() || x.userId === userId);
    return (
      section(
        "Notifications",
        "Booking status changes, rental updates, payment activity and repair events.",
      ) +
      '<div class="panel">' +
      (events.map(eventHTML).join("") || empty("No notifications yet.")) +
      '<p class="footnote">Local browser activity syncs across tabs on the same origin. Production WebSocket transport is not connected.</p></div>'
    );
  }
  function info(k, v) {
    return (
      "<div><small>" + e(k) + "</small><strong>" + e(v) + "</strong></div>"
    );
  }
  function field(label, key, type = "text", value = "", req = true, opts = {}) {
    let attributes =
      ' name="' +
      e(key) +
      '" id="f-' +
      e(key) +
      '" ' +
      (req ? "required " : "") +
      (opts.min !== undefined ? 'min="' + opts.min + '" ' : "") +
      (opts.step ? 'step="' + opts.step + '" ' : "") +
      (opts.readonly ? "readonly " : "") +
      (opts.placeholder ? 'placeholder="' + e(opts.placeholder) + '" ' : "");
    return (
      '<div class="field ' +
      (opts.wide ? "wide" : "") +
      '"><label for="f-' +
      e(key) +
      '">' +
      e(label) +
      '</label><input type="' +
      e(type) +
      '" ' +
      attributes +
      'value="' +
      e(value) +
      '"></div>'
    );
  }
  function select(label, key, options, value, opts = {}) {
    return (
      '<div class="field ' +
      (opts.wide ? "wide" : "") +
      '"><label for="f-' +
      e(key) +
      '">' +
      e(label) +
      '</label><select name="' +
      e(key) +
      '" id="f-' +
      e(key) +
      '" required>' +
      options
        .map((o) => {
          const [v, t] = Array.isArray(o) ? o : [o, o];
          return (
            '<option value="' +
            e(v) +
            '" ' +
            (String(value) === String(v) ? "selected" : "") +
            ">" +
            e(t) +
            "</option>"
          );
        })
        .join("") +
      "</select></div>"
    );
  }
  function textarea(label, key, value = "", required = false) {
    return (
      '<div class="field wide"><label for="f-' +
      e(key) +
      '">' +
      e(label) +
      '</label><textarea name="' +
      e(key) +
      '" id="f-' +
      e(key) +
      '" ' +
      (required ? "required" : "") +
      ">" +
      e(value) +
      "</textarea></div>"
    );
  }
  function showModal(title, body) {
    lastFocus = document.activeElement;
    modal.hidden = false;
    modal.innerHTML =
      '<section class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header class="modal-head"><div><h2 id="modal-title">' +
      e(title) +
      '</h2></div><button class="close" data-act="close" aria-label="Close dialog">×</button></header>' +
      body +
      "</section>";
    modal.querySelector(".close").focus();
    document.body.style.overflow = "hidden";
  }
  function close() {
    modal.hidden = true;
    modal.innerHTML = "";

    document.body.style.overflow = "";
    if (lastFocus?.isConnected) lastFocus.focus();
  }
  function showForm(title, op, id, fields, submit = "Save", note = "") {
    formOp = op;
    formId = id;

    showModal(
      title,
      '<form id="editform"><div class="form-grid">' +
        fields +
        "</div>" +
        (note ? '<p class="hint section-gap">' + e(note) + "</p>" : "") +
        '<div id="formPreview" class="section-gap"></div><p id="formError" class="footnote" role="alert"></p><div class="modal-actions">' +
        btn("Cancel", "close") +
        '<button type="submit" class="btn primary">' +
        e(submit) +
        "</button></div></form>",
    );
    preview();
  }
  function vehicleForm(id) {
    let v = get(db, "vehicles", id) || {};
    showForm(
      id ? "Edit vehicle" : "Add vehicle",
      "vehicleSave",
      id,
      field("Make / brand", "brand", "text", v.brand) +
        field("Model", "model", "text", v.model) +
        field("Registration number", "registration", "text", v.registration) +
        select(
          "Category",
          "type",
          ["Sedan", "SUV", "Hatchback", "Van"],
          v.type || "Sedan",
        ) +
        field("Model year", "year", "number", v.year || 2024, true, {
          min: 1900,
        }) +
        select(
          "Transmission",
          "transmission",
          ["Automatic", "Manual"],
          v.transmission || "Automatic",
        ) +
        select(
          "Fuel",
          "fuel",
          ["Petrol", "Hybrid", "Diesel", "Electric"],
          v.fuel || "Petrol",
        ) +
        field("Seats", "seats", "number", v.seats || 5, true, { min: 1 }) +
        field(
          "Daily rate (LKR)",
          "rate",
          "number",
          v.rate ? v.rate / 100 : "",
          true,
          { min: 1, step: "0.01" },
        ) +
        field("Odometer (km)", "mileage", "number", v.mileage ?? 0, true, {
          min: 0,
        }) +
        select(
          "Demo photo",
          "photo",
          [
            [0, "Toyota Corolla"],
            [1, "Honda Vezel"],
            [2, "Suzuki Swift"],
            [3, "Toyota Prado"],
            [4, "Nissan Leaf"],
            [5, "Suzuki Jimny"],
          ],
          v.photo || 0,
          { wide: true },
        ),
      "Save vehicle",
      "Status is derived from current rentals and maintenance; it cannot be changed arbitrarily.",
    );
  }
  function bookingForm(id, preset) {
    let b = get(db, "bookings", id) || {};
    let vehicles = db.vehicles.map((v) => [
      v.id,
      carName(v) + " · " + money(v.rate) + "/day",
    ]);
    let customers = db.users
      .filter((u) => u.role === "Customer" && u.status === "Active")
      .map((u) => [u.id, u.name]);
    if (!vehicles.length || (staff() && !customers.length)) {
      toast("Add an active customer and vehicle first.", true);
      return;
    }
    showForm(
      id ? "Edit pending booking" : "New booking",
      "bookingSave",
      id,
      (staff()
        ? select(
            "Customer",
            "customerId",
            customers,
            b.customerId || customers[0]?.[0],
            { wide: true },
          )
        : "") +
        select(
          "Vehicle",
          "vehicleId",
          vehicles,
          b.vehicleId || preset || vehicles[0]?.[0],
          { wide: true },
        ) +
        field(
          "Pickup date",
          "start",
          "date",
          b.start || trip?.from || dateAt(1),
        ) +
        field("Return date", "end", "date", b.end || trip?.to || dateAt(3)),
      "Request booking",
      "Availability is recalculated against approved bookings, active rentals and maintenance periods.",
    );
  }
  function rentalForm(id, preset) {
    let r = get(db, "rentals", id) || {};
    let options = db.bookings
      .filter(
        (b) =>
          b.status === "Approved" &&
          (id ? rentFor(db, b)?.id === id : !rentFor(db, b)),
      )
      .map((b) => [b.id, b.id + " · " + name(b) + " · " + owner(b)]);
    if (!options.length) {
      toast("No approved unassigned booking is available.", true);
      return;
    }
    showForm(
      id ? "Edit rental draft" : "Create rental draft",
      "rentalSave",
      id,
      select(
        "Approved booking",
        "bookingId",
        options,
        r.bookingId || preset || options[0][0],
        { wide: true },
      ) +
        field(
          "Planned pickup date (optional)",
          "pickup",
          "date",
          r.pickup || "",
          false,
        ) +
        field(
          "Initial mileage (km)",
          "pickupMileage",
          "number",
          r.pickupMileage ?? 0,
          true,
          { min: 0 },
        ) +
        textarea("Inspection notes (optional)", "pickupNotes", r.pickupNotes),
      "Save draft",
      "One rental per approved booking. Confirm pickup separately when the actual handover occurs.",
    );
  }
  function pickupForm(id) {
    let r = get(db, "rentals", id),
      b = bookingFor(db, r),
      v = vehicleFor(db, b);
    showForm(
      "Confirm pickup · " + r.id,
      "pickup",
      id,
      field(
        "Actual pickup date",
        "pickup",
        "date",
        b.start > today() ? b.start : today(),
      ) +
        field(
          "Odometer (km)",
          "pickupMileage",
          "number",
          Math.max(v.mileage, r.pickupMileage || 0),
          true,
          { min: v.mileage },
        ) +
        textarea(
          "Vehicle condition and inspection notes",
          "pickupNotes",
          r.pickupNotes || "Good condition",
        ),
      "Confirm pickup",
      "Expected return: " +
        D(b.end) +
        ". Pickup must be within the approved booking period and the vehicle must be available.",
    );
  }
  function returnForm(id) {
    let r = get(db, "rentals", id);
    showForm(
      "Complete return · " + r.id,
      "return",
      id,
      field("Actual return date", "actualReturn", "date", today()) +
        field(
          "Return odometer (km)",
          "returnMileage",
          "number",
          r.pickupMileage,
          true,
          { min: r.pickupMileage },
        ) +
        select("Damage requiring repair?", "damage", ["No", "Yes"], "No", {
          wide: true,
        }) +
        textarea("Inspection & damage notes", "returnNotes", ""),
      "Complete return",
      "Damage requiring repair creates a maintenance record. Late fee is calculated from the agreed rate snapshot.",
    );
  }
  function paymentForm(id, preset) {
    let p = get(db, "payments", id) || {};
    let options = db.bookings
      .filter(
        (b) =>
          b.status === "Approved" &&
          (bill(db, b).balance > 0 || b.id === p.bookingId),
      )
      .map((b) => [
        b.id,
        b.id + " · " + name(b) + " · " + money(bill(db, b).balance) + " due",
      ]);
    if (!options.length) {
      toast("No booking has an unpaid balance.", true);
      return;
    }
    showForm(
      id ? "Edit pending payment" : "Record payment draft",
      "paymentSave",
      id,
      select(
        "Booking",
        "bookingId",
        options,
        p.bookingId || preset || options[0][0],
        { wide: true },
      ) +
        select(
          "Payment type",
          "type",
          ["Advance", "Final"],
          p.type || "Advance",
        ) +
        field(
          "Amount (LKR)",
          "amount",
          "number",
          p.amount ? p.amount / 100 : "",
          true,
          { min: 0.01, step: "0.01" },
        ) +
        select(
          "Method",
          "method",
          ["Cash", "Card", "Bank transfer"],
          p.method || "Cash",
        ) +
        field(
          "Reference",
          "reference",
          "text",
          p.reference || "AR-" + String(Date.now()).slice(-7),
        ) +
        field("Payment date", "date", "date", p.date || today(), true, {
          wide: true,
        }),
      "Save pending payment",
      "A draft does not change the paid balance until confirmed. No real card payment is processed.",
    );
  }
  function maintenanceForm(id) {
    let m = get(db, "maintenance", id) || {};
    let options = db.vehicles.map((v) => [
      v.id,
      carName(v) + " · " + v.registration,
    ]);
    if (!options.length) {
      toast("Add a vehicle first.", true);
      return;
    }
    showForm(
      id ? "Edit repair / service" : "Schedule repair or service",
      "maintenanceSave",
      id,
      select("Vehicle", "vehicleId", options, m.vehicleId || options[0][0], {
        wide: true,
      }) +
        select(
          "Work type",
          "type",
          ["Service", "Inspection", "Damage", "Repair"],
          m.type || "Service",
        ) +
        field(
          "Estimated cost (LKR)",
          "cost",
          "number",
          m.cost !== undefined ? m.cost / 100 : 0,
          true,
          { min: 0, step: "0.01" },
        ) +
        field("Start date", "start", "date", m.start || today()) +
        field("Expected completion", "end", "date", m.end || dateAt(1)) +
        textarea("Work description", "description", m.description, true),
      "Save schedule",
      "Scheduled and in-progress work blocks conflicting reservations. Completion recalculates availability based on all active restrictions.",
    );
  }
  function userForm(id) {
    let u = get(db, "users", id) || {};
    showForm(
      id ? (id === userId ? "Edit profile" : "Edit user") : "Add user",
      "userSave",
      id,
      field("Full name", "name", "text", u.name) +
        field("Email address", "email", "email", u.email) +
        field("Phone number", "phone", "tel", u.phone, false, { wide: true }) +
        (admin() && id !== userId
          ? select(
              "Role",
              "role",
              ["Customer", "Staff", "Admin"],
              u.role || "Customer",
            ) +
            select(
              "Account status",
              "status",
              ["Active", "Inactive"],
              u.status || "Active",
            )
          : ""),
      "Save user",
      "This is a demonstration account record, not production credentials.",
    );
  }
  function preview() {
    const form = document.querySelector("#editform"),
      out = document.querySelector("#formPreview");
    if (!form || !out) return;
    let d = Object.fromEntries(new FormData(form));
    let msg = "",
      error = false;
    if (formOp === "bookingSave") {
      let v = get(db, "vehicles", d.vehicleId),
        old = get(db, "bookings", formId),
        rate = old && old.vehicleId === v?.id ? old.rate : v?.rate;
      msg = checkAvailability(db, d.vehicleId, d.start, d.end, formId);
      error = !!msg;
      if (!msg)
        msg =
          "Available · " +
          days(d.start, d.end) +
          " days · Estimated rental " +
          money(days(d.start, d.end) * rate);
    }
    if (formOp === "return") {
      form.elements.returnNotes.required = d.damage === "Yes";
      let b = bookingFor(db, get(db, "rentals", formId));
      let n = Math.max(0, days(b.end, d.actualReturn));
      msg =
        "Late fee estimate: " +
        money(n * b.rate) +
        " (" +
        n +
        " late day" +
        (n !== 1 ? "s" : "") +
        ").";
    }
    if (formOp === "paymentSave") {
      let b = get(db, "bookings", d.bookingId);
      if (b) {
        const outstanding = bill(db, b).balance,
          reserved = db.payments
            .filter(
              (p) =>
                p.bookingId === b.id &&
                p.status === "Pending" &&
                p.id !== formId,
            )
            .reduce((s, p) => s + p.amount, 0);
        msg =
          "Outstanding: " +
          money(outstanding) +
          " · Existing pending drafts: " +
          money(reserved) +
          " · Available to record: " +
          money(outstanding - reserved);
        if (d.amount && amount(d.amount) > outstanding - reserved) {
          msg += " · This amount exceeds balance.";
          error = true;
        }
      }
    }
    if (formOp === "maintenanceSave") {
      msg = checkAvailability(db, d.vehicleId, d.start, d.end, "", formId);
      error = !!msg;
      if (!msg)
        msg = "No conflicting booking or maintenance restriction detected.";
    }
    out.innerHTML = msg
      ? '<div class="hint ' + (error ? "error" : "") + '">' + e(msg) + "</div>"
      : "";
  }
  function detail(title, fields, actions = "", image = "") {
    showModal(
      title,
      image +
        '<div class="info-grid">' +
        fields.map(([k, v]) => info(k, v)).join("") +
        "</div>" +
        (actions ? '<div class="modal-actions">' + actions + "</div>" : ""),
    );
  }
  function vehicleView(id) {
    const v = get(db, "vehicles", id);
    detail(
      carName(v),
      [
        ["Registration", v.registration],
        ["Availability", carStatus(db, v)],
        ["Category / year", v.type + " · " + v.year],
        ["Daily rate", money(v.rate)],
        ["Odometer", v.mileage + " km"],
        ["Transmission", v.transmission],
        ["Seats", v.seats],
        ["Fuel", v.fuel],
      ],
      staff()
        ? btn("Edit vehicle", "vehicleSave", id, "primary")
        : btn("Book vehicle", "bookFor", id, "primary"),
      photo(v, "modal-image"),
    );
  }
  function bookingView(id) {
    const b = get(db, "bookings", id);
    detail(
      "Booking " + b.id,
      [
        ["Vehicle", name(b)],
        ["Customer", owner(b)],
        ["Pickup", D(b.start)],
        ["Return", D(b.end)],
        ["Agreed daily rate", money(b.rate)],
        ["Estimate", money(bookingPrice(b))],
        ["Booking status", b.status],
        ["Rental", rentFor(db, b)?.status || "None"],
      ],
      (b.status === "Approved"
        ? btn("View bill", "receipt", b.id, "primary")
        : "") +
        (b.status === "Pending"
          ? btn("Edit pending dates", "bookingSave", b.id) +
            (staff()
              ? btn("Approve", "bookingApprove", b.id, "primary") +
                btn("Reject", "bookingReject", b.id, "danger")
              : "")
          : "") +
        (staff() && b.status === "Approved" && !rentFor(db, b)
          ? btn("Create draft", "draftFor", b.id, "primary")
          : ""),
    );
  }
  function rentalView(id) {
    const r = get(db, "rentals", id),
      b = bookingFor(db, r);
    detail(
      "Rental " + r.id,
      [
        ["Vehicle", name(b)],
        ["Booking", b.id],
        ["Customer", owner(b)],
        ["Status", r.status],
        ["Expected return", D(b.end)],
        ["Actual pickup", D(r.pickup)],
        ["Pickup mileage", r.pickupMileage + " km"],
        ["Pickup condition", r.pickupNotes || "—"],
        ["Actual return", D(r.actualReturn)],
        ["Return mileage", r.returnMileage + " km"],
        ["Return condition", r.returnNotes || "—"],
        ["Late fee", money(r.lateFee)],
      ],
      btn("View bill", "receipt", b.id, "primary"),
    );
  }
  function paymentView(id) {
    const p = get(db, "payments", id),
      b = bookingFor(db, p);
    detail(
      "Payment " + p.reference,
      [
        ["Vehicle", name(b)],
        ["Booking", p.bookingId],
        ["Amount", money(p.amount)],
        ["Method", p.method],
        ["Type", p.type],
        ["Payment date", D(p.date)],
        ["Status", p.status],
        ["Void reason", p.voidReason || "—"],
      ],
      btn("View bill / receipt", "receipt", b.id, "primary"),
    );
  }
  function maintenanceView(id) {
    const m = get(db, "maintenance", id);
    detail(
      "Maintenance " + m.id,
      [
        ["Vehicle", carName(get(db, "vehicles", m.vehicleId))],
        ["Type", m.type],
        ["Description", m.description],
        ["Status", m.status],
        ["Start", D(m.start)],
        ["Expected completion", D(m.end)],
        ["Completed", D(m.completedAt)],
        ["Cost", money(m.cost)],
      ],
      ["Scheduled", "In Progress"].includes(m.status)
        ? btn("Edit repair", "maintenanceSave", id, "primary")
        : "",
    );
  }
  function receipt(id) {
    let b = get(db, "bookings", id);
    if (!b) return;
    let k = bill(db, b);
    let p = db.payments.filter((p) => p.bookingId === id);
    showModal(
      "Bill / receipt · " + b.id,
      '<div class="panel" style="box-shadow:none"><div class="panel-head"><div class="logo" style="color:#132c42"><span class="logo-mark">A</span>AutoRent</div><span class="pill info">DEMO RECEIPT</span></div><h3>' +
        e(name(b)) +
        '</h3><p class="sub">' +
        e(owner(b) + " · " + dates(b.start, b.end)) +
        '</p><div class="bill-row"><span>Rental (' +
        days(b.start, b.end) +
        " days)</span><strong>" +
        money(k.base) +
        '</strong></div><div class="bill-row"><span>Late fee</span><strong>' +
        money(k.late) +
        '</strong></div><div class="bill-row"><strong>Total billed</strong><strong>' +
        money(k.total) +
        '</strong></div><div class="section-gap"><h3>Payment history</h3>' +
        p
          .map(
            (p) =>
              '<div class="bill-row"><div>' +
              e(p.type + " · " + p.method + " · " + p.reference) +
              '<br><span class="sub">' +
              e(D(p.date)) +
              " · " +
              e(p.status) +
              (p.voidReason ? " · " + e(p.voidReason) : "") +
              "</span></div><strong>" +
              money(p.amount) +
              "</strong></div>",
          )
          .join("") +
        (p.length ? "" : '<p class="sub">No payment records.</p>') +
        '</div><div class="bill-row"><span>Recorded payments</span><strong>' +
        money(k.paid) +
        '</strong></div><div class="bill-row bill-total"><span>Balance due</span><span>' +
        money(k.balance) +
        '</span></div></div><p class="footnote">Demonstration receipt — no financial transaction has been processed.</p><div class="modal-actions">' +
        btn("Close", "close") +
        btn("Print bill / receipt", "print", "", "primary") +
        "</div>",
    );
  }
  function toast(message, error = false) {
    let el = document.querySelector("#toast");
    el.innerHTML =
      '<div class="toast ' +
      (error ? "error" : "") +
      '">' +
      e(message) +
      "</div>";
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => (el.innerHTML = ""), 4500);
  }
  function loadLatest() {
    try {
      let current = JSON.parse(localStorage.getItem(KEY));
      if (current) db = current;
    } catch {
      /* Keep the current state if storage or text selection is unavailable. */
    }
  }
  async function commit(op, id, data = {}) {
    try {
      const write = () => {
        loadLatest();
        const next = structuredClone(db);
        action(next, U(), op, id, data);
        db = next;
        persist();
      };
      if (navigator.locks) await navigator.locks.request(KEY, write);
      else write();
      close();
      render();
      toast("Saved successfully.");
    } catch (err) {
      let f = document.querySelector("#formError");
      if (f) {
        f.textContent = err.message;
        f.style.color = "#b13435";
      } else toast(err.message, true);
    }
  }
  function confirmation(op, id) {
    let label =
      {
        userDelete: "Delete unused account",
        vehicleDelete: "Delete vehicle",
        bookingDelete: "Delete eligible booking",
        bookingApprove: "Approve booking",
        bookingReject: "Reject booking",
        bookingCancel: "Cancel booking",
        rentalDelete: "Delete rental draft",
        paymentConfirm: "Confirm recorded payment",
        paymentDelete: "Delete pending payment",
        maintenanceStart: "Start maintenance",
        maintenanceComplete: "Complete maintenance",
        maintenanceCancel: "Cancel scheduled work",
        maintenanceDelete: "Delete unstarted repair",
      }[op] || "Confirm action";
    showModal(
      label,
      "<p>Confirm this action for <strong>" +
        e(id) +
        '</strong>. Operational history and linked records are protected by the demo rules.</p><div class="modal-actions">' +
        btn("Cancel", "close") +
        btn(
          label,
          "commit:" + op,
          id,
          op.endsWith("Delete") ? "danger" : "primary",
        ) +
        "</div>",
    );
  }
  function handle(act, id) {
    switch (act) {
      case "clearTrip":
        trip = null;
        go("browse");
        return;
      case "close":
        close();
        return;
      case "menu":
        document.querySelector("#sidebar")?.classList.toggle("open");
        return;
      case "logout":
        unmount?.();
        unmount = null;
        userId = null;
        sessionStorage.removeItem("autorent-payments-preview-user");
        close();
        loginMode = "login";
        login();
        return;
      case "toggleLogin":
        loginMode = loginMode === "login" ? "register" : "login";
        login();
        return;
      case "demoLogin": {
        loadLatest();
        let user = db.users.find((u) => u.role === id && u.status === "Active");
        if (!user) {
          toast("No active demo account.", true);
          return;
        }
        userId = user.id;
        sessionStorage.setItem("autorent-payments-preview-user", userId);
        go("payments");
        return;
      }
      case "saveVehicle":
        loadLatest();
        if (db.saved.some((x) => x.userId === userId && x.vehicleId === id))
          db.saved = db.saved.filter(
            (x) => !(x.userId === userId && x.vehicleId === id),
          );
        else db.saved.push({ userId, vehicleId: id });
        persist();
        renderContent();
        return;
      case "vehicleView":
        vehicleView(id);
        return;
      case "vehicleSave":
        vehicleForm(id);
        return;
      case "bookingView":
        bookingView(id);
        return;
      case "bookingSave":
        bookingForm(id);
        return;
      case "bookFor":
        bookingForm("", id);
        return;
      case "draftFor":
        rentalForm("", id);
        return;
      case "rentalSave":
        rentalForm(id);
        return;
      case "rentalView":
        rentalView(id);
        return;
      case "pickup":
        pickupForm(id);
        return;
      case "return":
        returnForm(id);
        return;
      case "paymentSave":
        paymentForm(id);
        return;
      case "recordFor":
        paymentForm("", id);
        return;
      case "paymentView":
        paymentView(id);
        return;
      case "receipt":
        receipt(id);
        return;
      case "paymentVoid":
        showForm(
          "Void payment · " + id,
          "paymentVoid",
          id,
          textarea("Reason for voiding", "voidReason", "", true),
          "Void payment",
          "This reverses the recorded amount while retaining the original historical record.",
        );
        return;
      case "maintenanceSave":
        maintenanceForm(id);
        return;
      case "maintenanceView":
        maintenanceView(id);
        return;
      case "userSave":
        userForm(id);
        return;
      case "print":
        window.print();
        return;
      default:
        if (act.startsWith("commit:")) commit(act.slice(7), id);
        else confirmation(act, id);
    }
  }
  document.addEventListener("click", (ev) => {
    let button = ev.target.closest("button");
    if (!button) return;
    if (button.dataset.queue) {
      queue = button.dataset.queue;
      renderContent();
    } else if (button.dataset.page) {
      close();
      go(button.dataset.page);
    } else if (button.dataset.cat) {
      category = button.dataset.cat;
      renderContent();
    } else if (button.dataset.act)
      handle(button.dataset.act, button.dataset.id || "");
  });
  document.addEventListener("submit", (ev) => {
    ev.preventDefault();
    let d = Object.fromEntries(new FormData(ev.target));
    if (ev.target.id === "trip") {
      if (d.to <= d.from) {
        toast("Choose a return date after pickup.", true);
        return;
      }
      trip = d;
      go("browse");
      category = d.kind;
      renderContent();
      return;
    }
    if (ev.target.id === "editform") {
      if (
        formOp === "paymentVoid" &&
        ((d.voidReason || "").trim().length < 5 ||
          d.voidReason.trim().length > 500)
      ) {
        const el = document.querySelector("#formError");
        el.textContent = "Enter a reason between 5 and 500 characters.";
        el.style.color = "#b13435";
        return;
      }
      if (formOp === "userSave" && formId === userId) {
        d.role = U().role;
        d.status = U().status;
      }
      commit(formOp, formId, d);
    } else if (ev.target.id === "loginform") {
      let err = document.querySelector("#loginerror");
      try {
        loadLatest();
        if (d.password !== "demo1234")
          throw new Error("Use the listed demo password: demo1234.");
        let u;
        if (loginMode === "register") {
          u = register(db, d);
          persist();
        } else {
          u = db.users.find(
            (u) =>
              u.email.toLowerCase() === d.email.toLowerCase() &&
              u.status === "Active",
          );
          if (!u) throw new Error("No active demo account found.");
        }
        userId = u.id;
        sessionStorage.setItem("autorent-payments-preview-user", userId);
        go("overview");
      } catch (ex) {
        err.textContent = ex.message;
        err.style.color = "#b13435";
      }
    }
  });
  document.addEventListener("input", (ev) => {
    if (ev.target.id === "query") {
      const pos = ev.target.selectionStart;
      query = ev.target.value;
      renderContent();
      const el = document.querySelector("#query");
      el?.focus();
      try {
        el?.setSelectionRange(pos, pos);
      } catch {
        /* Keep the current state if storage or text selection is unavailable. */
      }
    } else if (ev.target.closest("#editform")) preview();
  });
  document.addEventListener("change", (ev) => {
    if (ev.target.id === "period") {
      period = Number(ev.target.value);
      renderContent();
    } else if (ev.target.id === "filter") {
      filter = ev.target.value;
      renderContent();
    } else if (ev.target.id === "sort") {
      sort = ev.target.value;
      renderContent();
    } else if (ev.target.closest("#editform")) preview();
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && !modal.hidden) close();
    if (ev.key === "Tab" && !modal.hidden) {
      const els = [
        ...modal.querySelectorAll(
          'button,input,select,textarea,[tabindex="0"]',
        ),
      ].filter((x) => !x.disabled);
      if (!els.length) return;
      const first = els[0],
        last = els.at(-1);
      if (ev.shiftKey && document.activeElement === first) {
        ev.preventDefault();
        last.focus();
      } else if (!ev.shiftKey && document.activeElement === last) {
        ev.preventDefault();
        first.focus();
      }
    }
  });
  modal.addEventListener("click", (ev) => {
    if (ev.target === modal) close();
  });
  window.addEventListener("storage", (ev) => {
    if (ev.key === KEY && ev.newValue) {
      db = JSON.parse(ev.newValue);
      if (modal.hidden) render();
      else toast("Records updated in another browser tab.");
    }
  });
  render();
}
