export const day = 86400000;
export const today = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });
export const dateAt = (d) =>
  new Date(Date.now() + d * day).toLocaleDateString("en-CA", {
    timeZone: "Asia/Colombo",
  });
export const days = (s, e) => Math.round((Date.parse(e) - Date.parse(s)) / day);
export const amount = (n) => Math.round(Number(n) * 100);
export const money = (n) =>
  "LKR " +
  (Number(n || 0) / 100).toLocaleString("en-LK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
export const newId = (p) =>
  p + "-" + crypto.randomUUID().slice(0, 12).toUpperCase();
export const overlap = (a, b, c, d) => a < d && c < b;
export const seed = () => ({
  users: [
    {
      id: "U-101",
      name: "Alex Fernando",
      email: "customer@example.com",
      phone: "077 555 0101",
      role: "Customer",
      status: "Active",
    },
    {
      id: "U-102",
      name: "Nimal Silva",
      email: "staff@example.com",
      phone: "077 555 0102",
      role: "Staff",
      status: "Active",
    },
    {
      id: "U-103",
      name: "Maya Perera",
      email: "admin@example.com",
      phone: "077 555 0103",
      role: "Admin",
      status: "Active",
    },
    {
      id: "U-104",
      name: "Amal Perera",
      email: "amal@example.com",
      phone: "077 555 0104",
      role: "Customer",
      status: "Active",
    },
  ],
  vehicles: [
    [
      "V-101",
      "Toyota",
      "Corolla",
      "WP CAA 4182",
      "Sedan",
      2024,
      "Automatic",
      "Petrol",
      5,
      8500,
      18120,
      0,
    ],
    [
      "V-102",
      "Honda",
      "Vezel",
      "WP CAB 4496",
      "SUV",
      2023,
      "Automatic",
      "Hybrid",
      5,
      12500,
      22560,
      1,
    ],
    [
      "V-103",
      "Suzuki",
      "Swift",
      "WP CAC 4810",
      "Hatchback",
      2022,
      "Automatic",
      "Petrol",
      5,
      6500,
      29550,
      2,
    ],
    [
      "V-104",
      "Toyota",
      "Prado",
      "WP CAD 5124",
      "SUV",
      2024,
      "Automatic",
      "Diesel",
      7,
      22000,
      31200,
      3,
    ],
    [
      "V-105",
      "Nissan",
      "Leaf",
      "WP CAE 5438",
      "Hatchback",
      2023,
      "Automatic",
      "Electric",
      5,
      9000,
      16000,
      4,
    ],
    [
      "V-106",
      "Suzuki",
      "Jimny",
      "WP CAF 5752",
      "SUV",
      2022,
      "Manual",
      "Petrol",
      4,
      11500,
      27000,
      5,
    ],
  ].map(
    ([
      id,
      brand,
      model,
      registration,
      type,
      year,
      transmission,
      fuel,
      seats,
      rate,
      mileage,
      photo,
    ]) => ({
      id,
      brand,
      model,
      registration,
      type,
      year,
      transmission,
      fuel,
      seats,
      rate: amount(rate),
      mileage,
      photo,
    }),
  ),
  bookings: [
    {
      id: "B-1041",
      customerId: "U-101",
      vehicleId: "V-101",
      start: dateAt(4),
      end: dateAt(7),
      rate: 850000,
      status: "Pending",
    },
    {
      id: "B-1040",
      customerId: "U-101",
      vehicleId: "V-102",
      start: today(),
      end: dateAt(2),
      rate: 1250000,
      status: "Approved",
    },
    {
      id: "B-1039",
      customerId: "U-101",
      vehicleId: "V-104",
      start: dateAt(-2),
      end: dateAt(2),
      rate: 2200000,
      status: "Approved",
    },
    {
      id: "B-1038",
      customerId: "U-101",
      vehicleId: "V-105",
      start: dateAt(-12),
      end: dateAt(-9),
      rate: 900000,
      status: "Approved",
    },
    {
      id: "B-1037",
      customerId: "U-104",
      vehicleId: "V-103",
      start: dateAt(-8),
      end: dateAt(-6),
      rate: 650000,
      status: "Cancelled",
    },
  ],
  rentals: [
    {
      id: "R-101",
      bookingId: "B-1040",
      status: "Draft",
      pickup: "",
      pickupMileage: 0,
      pickupNotes: "",
      actualReturn: "",
      returnMileage: 0,
      returnNotes: "",
      lateFee: 0,
    },
    {
      id: "R-102",
      bookingId: "B-1039",
      status: "Active",
      pickup: dateAt(-2),
      pickupMileage: 31200,
      pickupNotes: "Good condition",
      actualReturn: "",
      returnMileage: 0,
      returnNotes: "",
      lateFee: 0,
    },
    {
      id: "R-103",
      bookingId: "B-1038",
      status: "Completed",
      pickup: dateAt(-12),
      pickupMileage: 15800,
      pickupNotes: "Good condition",
      actualReturn: dateAt(-9),
      returnMileage: 16000,
      returnNotes: "No damage",
      lateFee: 0,
    },
  ],
  payments: [
    {
      id: "P-301",
      bookingId: "B-1039",
      amount: 2000000,
      method: "Card",
      reference: "AR-301",
      type: "Advance",
      status: "Recorded",
      date: dateAt(-2),
      voidReason: "",
    },
    {
      id: "P-302",
      bookingId: "B-1038",
      amount: 2700000,
      method: "Cash",
      reference: "AR-302",
      type: "Final",
      status: "Recorded",
      date: dateAt(-9),
      voidReason: "",
    },
    {
      id: "P-303",
      bookingId: "B-1040",
      amount: 500000,
      method: "Bank transfer",
      reference: "AR-303",
      type: "Advance",
      status: "Pending",
      date: today(),
      voidReason: "",
    },
  ],
  maintenance: [
    {
      id: "M-101",
      vehicleId: "V-106",
      type: "Service",
      description: "Oil and filter replacement",
      start: today(),
      end: dateAt(2),
      cost: 800000,
      status: "In Progress",
      completedAt: "",
    },
    {
      id: "M-102",
      vehicleId: "V-102",
      type: "Inspection",
      description: "Brake check",
      start: dateAt(-15),
      end: dateAt(-14),
      cost: 300000,
      status: "Completed",
      completedAt: dateAt(-14),
    },
    {
      id: "M-103",
      vehicleId: "V-103",
      type: "Service",
      description: "Scheduled inspection",
      start: dateAt(12),
      end: dateAt(13),
      cost: 350000,
      status: "Scheduled",
      completedAt: "",
    },
  ],
  events: [
    {
      id: "E-1",
      userId: "U-101",
      message: "Booking B-1040 approved. Your trip is ready to plan.",
      at: new Date().toISOString(),
    },
    {
      id: "E-2",
      userId: "U-101",
      message: "Payment received for B-1038.",
      at: new Date().toISOString(),
    },
  ],
  saved: [],
});
export const get = (db, k, id) => db[k].find((x) => x.id === id);
export const carName = (v) => (v ? v.brand + " " + v.model : "Unknown vehicle");
export const renter = (db, b) => get(db, "users", b?.customerId);
export const bookingFor = (db, r) => get(db, "bookings", r?.bookingId);
export const vehicleFor = (db, b) => get(db, "vehicles", b?.vehicleId);
export const rentFor = (db, b) => db.rentals.find((r) => r.bookingId === b?.id);
export const bookingPrice = (b) => days(b.start, b.end) * b.rate;
export const bill = (db, b) => {
  const base = bookingPrice(b),
    late = rentFor(db, b)?.lateFee || 0,
    total = base + late,
    paid = db.payments
      .filter((p) => p.bookingId === b.id && p.status === "Recorded")
      .reduce((s, p) => s + p.amount, 0);
  return { base, late, total, paid, balance: total - paid };
};
export const carStatus = (db, v) =>
  db.rentals.some(
    (r) => r.status === "Active" && bookingFor(db, r)?.vehicleId === v.id,
  )
    ? "Rented"
    : db.maintenance.some(
          (m) => m.vehicleId === v.id && m.status === "In Progress",
        )
      ? "Maintenance"
      : "Available";
export const checkAvailability = (
  db,
  vehicleId,
  start,
  end,
  except = "",
  maintenanceExcept = "",
) => {
  if (
    !validDate(start) ||
    !validDate(end) ||
    days(start, end) <= 0 ||
    !Number.isFinite(days(start, end))
  )
    return "Choose a return date after the pickup date.";
  const active = db.rentals.find(
    (r) =>
      r.status === "Active" &&
      bookingFor(db, r)?.vehicleId === vehicleId &&
      bookingFor(db, r)?.id !== except,
  );
  if (active) {
    const b = bookingFor(db, active);
    if (start < (b.end > today() ? b.end : dateAt(1)))
      return "Vehicle is currently rented during these dates.";
  }
  if (
    db.bookings.some(
      (b) =>
        b.id !== except &&
        b.vehicleId === vehicleId &&
        b.status === "Approved" &&
        rentFor(db, b)?.status !== "Completed" &&
        overlap(start, end, b.start, b.end),
    )
  )
    return "Conflicting approved booking.";
  if (
    db.maintenance.some(
      (m) =>
        m.id !== maintenanceExcept &&
        m.vehicleId === vehicleId &&
        ["Scheduled", "In Progress"].includes(m.status) &&
        (overlap(start, end, m.start, m.end) ||
          (m.status === "In Progress" && start < dateAt(1))),
    )
  )
    return "Vehicle is restricted by maintenance.";
  return "";
};
function validDate(value) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
const fail = (msg) => {
  throw new Error(msg);
};
const required = (s, m) => {
  if (!String(s ?? "").trim()) fail(m);
};
const num = (n, m, min = 0) => {
  if (!Number.isFinite(+n) || +n < min) fail(m);
};
const staff = (u) => ["Staff", "Admin"].includes(u?.role);
const admin = (u) => u?.role === "Admin";
const own = (u, b) => staff(u) || b?.customerId === u?.id;
const actor = (db, u) => {
  const a = get(db, "users", u?.id);
  if (!a || a.status !== "Active") fail("Active account required.");
  return a;
};
function notify(db, b, msg) {
  db.events.unshift({
    id: newId("E"),
    userId: b?.customerId || "",
    message: msg,
    at: new Date().toISOString(),
  });
  db.events = db.events.slice(0, 80);
}
function saveUser(db, u, id, d, publicReg = false) {
  const old = get(db, "users", id);
  if (!publicReg && !(admin(u) || old?.id === u.id)) fail("Not authorized.");
  required(d.name, "Enter full name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email))
    fail("Enter a valid email address.");
  if (
    db.users.some(
      (x) => x.id !== id && x.email.toLowerCase() === d.email.toLowerCase(),
    )
  )
    fail("Email already exists.");
  const role = publicReg ? "Customer" : admin(u) ? d.role : old.role,
    status = publicReg ? "Active" : admin(u) ? d.status : old.status;
  if (
    old &&
    old.role !== role &&
    db.bookings.some((b) => b.customerId === old.id)
  )
    fail("Customer has linked bookings.");
  if (
    !["Customer", "Staff", "Admin"].includes(role) ||
    !["Active", "Inactive"].includes(status)
  )
    fail("Invalid role or status.");
  if (
    old &&
    u &&
    old.id === u.id &&
    (role !== old.role || status !== old.status)
  )
    fail("You cannot change your own role or deactivate your own account.");
  const item = {
    id: id || newId("U"),
    name: d.name.trim(),
    email: d.email.toLowerCase(),
    phone: d.phone || "",
    role,
    status,
  };
  if (old) Object.assign(old, item);
  else db.users.push(item);
  return item;
}
export const register = (db, d) => saveUser(db, null, null, d, true);
export function action(db, user, op, id, d = {}) {
  for (const [key, value] of Object.entries(d)) {
    if (
      (typeof value !== "string" && typeof value !== "number") ||
      String(value).length > 500
    )
      fail("Invalid field value.");
    if (
      ["start", "end", "actualReturn", "pickup", "date"].includes(key) &&
      value &&
      !validDate(value)
    )
      fail("Invalid date.");
    if (
      ["amount", "cost", "rate"].includes(key) &&
      (!/^\d+(\.\d{1,2})?$/.test(String(value)) || +value > 1000000000)
    )
      fail("Use a valid amount with up to two decimals.");
    if (
      [
        "year",
        "seats",
        "mileage",
        "pickupMileage",
        "returnMileage",
        "photo",
      ].includes(key) &&
      (!Number.isSafeInteger(+value) || +value < 0)
    )
      fail("Enter non-negative whole numbers.");
  }
  const u = actor(db, user);
  let x, b, v, r;
  const needStaff = () => {
    if (!staff(u)) fail("Staff or administrator access required.");
  };
  const needAdmin = () => {
    if (!admin(u)) fail("Administrator access required.");
  };
  const must = (k, i) => {
    const o = get(db, k, i);
    if (!o) fail("Record not found.");
    return o;
  };
  const add = (k, p, item) => {
    item.id = newId(p);
    db[k].push(item);
    return item;
  };
  switch (op) {
    case "userSave":
      return saveUser(db, u, id, d);
    case "userDelete":
      needAdmin();
      x = must("users", id);
      if (x.id === u.id || db.bookings.some((b) => b.customerId === id))
        fail("Linked accounts cannot be deleted. Deactivate instead.");
      db.users = db.users.filter((x) => x.id !== id);
      break;
    case "vehicleSave":
      needStaff();
      for (const k of [
        "brand",
        "model",
        "registration",
        "type",
        "transmission",
      ])
        required(d[k], "Complete all vehicle fields.");
      if (
        db.vehicles.some(
          (x) =>
            x.id !== id &&
            x.registration.toLowerCase() ===
              d.registration.trim().toLowerCase(),
        )
      )
        fail("Registration already exists.");
      num(d.rate, "Daily rate must be positive.", 1);
      num(d.mileage, "Mileage cannot be negative.");
      num(d.year, "Invalid year.", 1900);
      if (+d.year > new Date().getFullYear() + 1) fail("Invalid vehicle year.");
      num(d.seats, "Seats must be positive.", 1);
      x = {
        brand: d.brand.trim(),
        model: d.model.trim(),
        registration: d.registration.trim().toUpperCase(),
        type: d.type,
        year: +d.year,
        transmission: d.transmission,
        fuel: d.fuel,
        seats: +d.seats,
        rate: amount(d.rate),
        mileage: +d.mileage,
        photo: +d.photo || 0,
      };
      if (id && x.mileage < must("vehicles", id).mileage)
        fail("Odometer cannot decrease.");
      if (id) Object.assign(must("vehicles", id), x);
      else add("vehicles", "V", x);
      break;
    case "vehicleDelete":
      needStaff();
      must("vehicles", id);
      if (
        db.bookings.some((b) => b.vehicleId === id) ||
        db.maintenance.some((m) => m.vehicleId === id)
      )
        fail("Vehicle has linked operational records.");
      db.vehicles = db.vehicles.filter((v) => v.id !== id);
      break;
    case "bookingSave": {
      b = id ? must("bookings", id) : null;
      if (b && (!own(u, b) || b.status !== "Pending"))
        fail("Only eligible pending bookings can be edited.");
      const customerId = b?.customerId || (staff(u) ? d.customerId : u.id);
      x = must("users", customerId);
      if (x.role !== "Customer" || x.status !== "Active")
        fail("Choose an active customer.");
      v = must("vehicles", d.vehicleId);
      if (d.start < today()) fail("Pickup date cannot be in the past.");
      const issue = checkAvailability(db, v.id, d.start, d.end, b?.id);
      if (issue) fail(issue);
      x = {
        createdAt: b?.createdAt || new Date().toISOString(),
        customerId,
        vehicleId: v.id,
        start: d.start,
        end: d.end,
        rate: b && b.vehicleId === v.id ? b.rate : v.rate,
        status: "Pending",
      };
      if (b) {
        Object.assign(b, x);
        notify(db, b, "Booking " + b.id + " updated.");
      } else {
        b = add("bookings", "B", x);
        notify(db, b, "New booking " + b.id + " submitted.");
      }
      return b;
    }
    case "bookingApprove":
      needStaff();
      b = must("bookings", id);
      if (b.status !== "Pending")
        fail("Only pending bookings can be approved.");
      if (b.start < today()) fail("Pickup date is in the past.");
      x = checkAvailability(db, b.vehicleId, b.start, b.end, b.id);
      if (x) fail(x);
      b.status = "Approved";
      notify(db, b, "Booking " + b.id + " approved.");
      break;
    case "bookingReject":
      needStaff();
      b = must("bookings", id);
      if (b.status !== "Pending")
        fail("Only pending bookings can be rejected.");
      b.status = "Rejected";
      notify(db, b, "Booking " + b.id + " rejected.");
      break;
    case "bookingCancel":
      b = must("bookings", id);
      if (
        !own(u, b) ||
        !["Pending", "Approved"].includes(b.status) ||
        rentFor(db, b) ||
        db.payments.some((p) => p.bookingId === id)
      )
        fail(
          "Booking cannot be cancelled with linked rental or payment records.",
        );
      b.status = "Cancelled";
      notify(db, b, "Booking " + b.id + " cancelled.");
      break;
    case "bookingDelete":
      b = must("bookings", id);
      if (
        !own(u, b) ||
        !["Pending", "Cancelled", "Rejected"].includes(b.status) ||
        rentFor(db, b) ||
        db.payments.some((p) => p.bookingId === id)
      )
        fail("Only eligible unlinked bookings can be deleted.");
      db.bookings = db.bookings.filter((b) => b.id !== id);
      break;
    case "rentalSave":
      needStaff();
      r = id ? must("rentals", id) : null;
      if (r && r.status !== "Draft")
        fail("Only an unstarted draft can be edited.");
      b = must("bookings", d.bookingId);
      if (
        b.status !== "Approved" ||
        db.rentals.some((r) => r.bookingId === b.id && r.id !== id)
      )
        fail("Choose an approved booking without an existing rental.");
      x = {
        bookingId: b.id,
        status: "Draft",
        pickup: d.pickup || "",
        pickupMileage: +d.pickupMileage || 0,
        pickupNotes: d.pickupNotes || "",
        actualReturn: "",
        returnMileage: 0,
        returnNotes: "",
        lateFee: 0,
      };
      num(x.pickupMileage, "Invalid pickup mileage.");
      if (r && r.bookingId !== b.id)
        fail("Draft booking cannot be reassigned.");
      if (r) Object.assign(r, x);
      else add("rentals", "R", x);
      break;
    case "rentalDelete":
      needAdmin();
      r = must("rentals", id);
      if (
        r.status !== "Draft" ||
        db.payments.some((p) => p.bookingId === r.bookingId)
      )
        fail("Only unlinked unstarted rental drafts can be deleted.");
      db.rentals = db.rentals.filter((r) => r.id !== id);
      break;
    case "pickup":
      needStaff();
      r = must("rentals", id);
      b = bookingFor(db, r);
      v = vehicleFor(db, b);
      if (!d.pickupMileage && d.pickupMileage !== 0)
        fail("Enter pickup mileage.");
      if (r.status !== "Draft" || b.status !== "Approved")
        fail("Booking must be approved and rental must be a draft.");
      required(d.pickup, "Enter actual pickup date.");
      if (d.pickup < b.start || d.pickup >= b.end || d.pickup > today())
        fail(
          "Pickup must be within the approved booking period and not in the future.",
        );
      if (carStatus(db, v) !== "Available")
        fail("Vehicle is not currently available.");
      x = checkAvailability(db, v.id, d.pickup, b.end, b.id);
      if (x) fail(x);
      num(
        d.pickupMileage,
        "Mileage must be at least current vehicle mileage.",
        v.mileage,
      );
      r.status = "Active";
      r.pickup = d.pickup;
      r.pickupMileage = +d.pickupMileage;
      r.pickupNotes = d.pickupNotes || "";
      v.mileage = r.pickupMileage;
      notify(db, b, "Vehicle handed over for booking " + b.id + ".");
      break;
    case "return":
      needStaff();
      r = must("rentals", id);
      b = bookingFor(db, r);
      v = vehicleFor(db, b);
      if (!d.returnMileage && d.returnMileage !== 0)
        fail("Enter return mileage.");
      if (r.status !== "Active") fail("Only active rentals can be returned.");
      required(d.actualReturn, "Enter actual return date.");
      if (d.actualReturn < r.pickup || d.actualReturn > today())
        fail("Return date must follow pickup and cannot be in the future.");
      num(
        d.returnMileage,
        "Return mileage cannot be less than pickup mileage.",
        r.pickupMileage,
      );
      if (d.damage === "Yes") required(d.returnNotes, "Describe the damage.");
      r.status = "Completed";
      r.actualReturn = d.actualReturn;
      r.returnMileage = +d.returnMileage;
      r.returnNotes = d.returnNotes || "";
      r.lateFee = Math.max(days(b.end, d.actualReturn), 0) * b.rate;
      v.mileage = r.returnMileage;
      if (d.damage === "Yes") required(d.returnNotes, "Describe the damage.");
      if (d.damage === "Yes")
        add("maintenance", "M", {
          vehicleId: v.id,
          type: "Damage",
          description: d.returnNotes || "Damage reported at return",
          start: d.actualReturn,
          end: dateAt(2),
          cost: 0,
          status: "In Progress",
          completedAt: "",
        });
      notify(db, b, "Return completed for " + b.id + ". Final bill updated.");
      break;
    case "paymentSave": {
      needStaff();
      x = id ? must("payments", id) : null;
      if (x && x.status !== "Pending")
        fail("Only pending payments can be edited.");
      b = must("bookings", d.bookingId);
      if (b.status !== "Approved")
        fail("Payment requires an approved booking.");
      if (
        !["Advance", "Final"].includes(d.type) ||
        !["Cash", "Card", "Bank transfer"].includes(d.method)
      )
        fail("Choose a valid payment type and method.");
      if (d.type === "Final" && rentFor(db, b)?.status !== "Completed")
        fail("Final settlement requires a completed rental.");
      num(d.amount, "Enter a positive payment amount.", 0.01);
      required(d.reference, "Enter payment reference.");
      if (
        db.payments.some(
          (p) =>
            p.id !== id &&
            p.reference.toLowerCase() === d.reference.trim().toLowerCase(),
        )
      )
        fail("Duplicate payment reference.");
      const reserved = db.payments
        .filter(
          (p) => p.id !== id && p.bookingId === b.id && p.status === "Pending",
        )
        .reduce((s, p) => s + p.amount, 0);
      if (
        d.type === "Final" &&
        (reserved || amount(d.amount) !== bill(db, b).balance)
      )
        fail(
          "Settle the full balance after confirming or removing pending payments.",
        );
      if (amount(d.amount) > bill(db, b).balance - reserved)
        fail("Amount exceeds unpaid balance after pending drafts.");
      required(d.date, "Enter payment date.");
      if (d.date > today()) fail("Payment date cannot be in the future.");
      v = {
        bookingId: b.id,
        amount: amount(d.amount),
        method: d.method,
        reference: d.reference.trim(),
        type: d.type,
        status: "Pending",
        date: d.date,
        voidReason: "",
      };
      if (x) Object.assign(x, v);
      else add("payments", "P", v);
      break;
    }
    case "paymentConfirm":
      needStaff();
      x = must("payments", id);
      b = bookingFor(db, x);
      if (
        x.status !== "Pending" ||
        b.status !== "Approved" ||
        x.amount > bill(db, b).balance
      )
        fail("Payment exceeds balance or cannot be confirmed.");
      if (x.type === "Final" && rentFor(db, b)?.status !== "Completed")
        fail("Final payment requires completed rental.");
      x.status = "Recorded";
      notify(
        db,
        b,
        "Payment " + x.reference + " recorded: " + money(x.amount) + ".",
      );
      break;
    case "paymentVoid":
      needStaff();
      x = must("payments", id);
      if (x.status !== "Recorded")
        fail("Only recorded payments can be voided.");
      required(d.voidReason, "A void reason is required.");
      x.status = "Voided";
      x.voidReason = d.voidReason.trim();
      notify(db, bookingFor(db, x), "Payment " + x.reference + " voided.");
      break;
    case "paymentDelete":
      needAdmin();
      x = must("payments", id);
      if (x.status !== "Pending") fail("Only pending payments can be deleted.");
      db.payments = db.payments.filter((p) => p.id !== id);
      break;
    case "maintenanceSave": {
      needStaff();
      x = id ? must("maintenance", id) : null;
      if (x && !["Scheduled", "In Progress"].includes(x.status))
        fail("Completed/cancelled history cannot be edited.");
      must("vehicles", d.vehicleId);
      required(d.description, "Enter work description.");
      num(d.cost, "Cost cannot be negative.");
      if (days(d.start, d.end) <= 0 || !Number.isFinite(days(d.start, d.end)))
        fail("End date must follow start date.");
      if (!x && d.start < today())
        fail("New work cannot be scheduled in the past.");
      if (
        x?.status === "In Progress" &&
        (d.start > today() || d.end <= today())
      )
        fail("Active repair period must include today.");
      if (x?.status === "In Progress" && x.vehicleId !== d.vehicleId)
        fail("An active repair cannot change vehicles.");
      const conflict = checkAvailability(
        db,
        d.vehicleId,
        d.start,
        d.end,
        "",
        id,
      );
      if (conflict) fail(conflict);
      v = {
        vehicleId: d.vehicleId,
        type: d.type,
        description: d.description.trim(),
        start: d.start,
        end: d.end,
        cost: amount(d.cost),
        status: x?.status || "Scheduled",
        completedAt: "",
      };
      if (x) Object.assign(x, v);
      else add("maintenance", "M", v);
      break;
    }
    case "maintenanceStart":
      needStaff();
      x = must("maintenance", id);
      if (x.status !== "Scheduled" || x.start > today() || x.end <= today())
        fail("Update the schedule to include today before starting work.");
      if (carStatus(db, must("vehicles", x.vehicleId)) !== "Available")
        fail("Vehicle is not available for service.");
      x.status = "In Progress";
      notify(db, null, "Maintenance started for " + x.vehicleId + ".");
      break;
    case "maintenanceComplete":
      needStaff();
      x = must("maintenance", id);
      if (x.status !== "In Progress")
        fail("Only active work may be completed.");
      x.status = "Completed";
      x.completedAt = today();
      notify(db, null, "Maintenance completed for " + x.vehicleId + ".");
      break;
    case "maintenanceCancel":
      needStaff();
      x = must("maintenance", id);
      if (x.status !== "Scheduled")
        fail("Only unstarted work can be cancelled.");
      x.status = "Cancelled";
      break;
    case "maintenanceDelete":
      needAdmin();
      x = must("maintenance", id);
      if (!["Scheduled", "Cancelled"].includes(x.status))
        fail("Only eligible unstarted work can be deleted.");
      db.maintenance = db.maintenance.filter((m) => m.id !== id);
      break;
    default:
      fail("Unknown action.");
  }
  return true;
}
