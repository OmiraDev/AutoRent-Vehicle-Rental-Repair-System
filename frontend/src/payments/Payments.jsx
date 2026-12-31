function formatRentalDate(value) {
  if (!value) return "Not recorded";

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "Unavailable";
  }

  return date.toLocaleDateString("en-GB", {
    timeZone: "Asia/Colombo"
  });
}
import { validateDraft } from "./billing.js";
import { useState, useRef, useEffect } from "react";
import { balance, cents } from "./billing";
import "./payments.css";
const money = (n) =>
  "LKR " +
  (n / 100).toLocaleString("en-LK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
function Badge({ s }) {
  return (
    <span
      className={
        "pill " +
        (["Recorded", "Paid"].includes(s)
          ? "good"
          : s === "Voided"
            ? "bad"
            : "wait")
      }
    >
      {s}
    </span>
  );
}
function Table({ columns, children }) {
  if (!children.length)
    return (
      <div className="empty">
        <h3>No records found</h3>
        <p>No records match the current filters.</p>
      </div>
    );
  return (
    <div className="panel" style={{ padding: 0 }}>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {children.length ? (
              children
            ) : (
              <tr>
                <td colSpan={columns.length}>No matching records.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
function Row({ label, children }) {
  return (
    <div className="bill-row">
      <span>{label}</span>
      <strong>{children}</strong>
    </div>
  );
}
function ReceiptContent({
  bookingId,
  loadReceipt,
  legacyBill,
  legacyRecords,
  logo,
}) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loadReceipt) return;

    let active = true;

    async function load() {
      try {
        const receipt = await loadReceipt(bookingId);

        if (active) {
          setResult(receipt);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load receipt.");
        }
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [bookingId, loadReceipt]);

  if (loadReceipt && error) {
    return <p role="alert">{error}</p>;
  }

  if (loadReceipt && !result) {
    return <p role="status">Loading receipt...</p>;
  }

  if (!loadReceipt && !legacyBill) {
    return <p role="alert">Receipt unavailable.</p>;
  }

  const receipt = loadReceipt
    ? result
    : {
        booking: legacyBill,
        records: legacyRecords.filter(
          (record) => record.bookingId === bookingId
        ),
        totals: {
          rental: legacyBill.rental,
          late: legacyBill.late,
          billed: legacyBill.total,
          paid: legacyBill.paid,
          outstanding: legacyBill.due,
        },
      };

  const { booking, records, totals } = receipt;

  return (
    <>
      {logo}

      <h3>{booking.vehicle} · {booking.customer}</h3>

      <Row label="Booking">{booking.id}</Row>
      <Row label="Booking start">
  {formatRentalDate(booking.startDate)}
    </Row>

    <Row label="Booking end">
  {formatRentalDate(booking.endDate)}
    </Row>

    <Row label="Pickup date">
  {formatRentalDate(booking.pickupDate)}
    </Row>

    <Row label="Expected return">
  {formatRentalDate(booking.expectedReturnDate)}
    </Row>

     <Row label="Actual return">
  {formatRentalDate(booking.actualReturnDate)}
      </Row>
      <Row label="Rental">{money(totals.rental)}</Row>
      <Row label="Late fee">{money(totals.late)}</Row>
      <Row label="Total billed">{money(totals.billed)}</Row>

      <h3>Payment history</h3>

      {records.map((record) => (
        <Row
          key={record.id}
          label={[
            formatRentalDate(record.date),
            record.reference,
            record.method,
            record.paymentType,
            record.status,
            record.voidReason,
          ].filter(Boolean).join(" · ")}
        >
          {money(record.amount)}
        </Row>
      ))}

      <Row label="Recorded payments">{money(totals.paid)}</Row>
      <div className="bill-row bill-total">
  <span>Balance due</span>
  <strong>{money(totals.outstanding)}</strong>
</div>

      <button
        type="button"
        className="btn primary"
        onClick={() => window.print()}
      >
        Print receipt
      </button>
    </>
  );
}
function Popup({ title, close, children, print }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={"modal-card " + (print ? "printBill" : "")}
      onCancel={(event) => { event.preventDefault(); close(); }}
    >
      <header className="modal-head">
        <h2>{title}</h2>
        <button
          type="button"
          className="close"
          aria-label="Close"
          onClick={close}
        >
          ×
        </button>
      </header>
      {children}
    </dialog>
  );
}
function PaymentDialog({
  modal, op, p, bid, b, draft, bills, records, loadReceipt, logo,
  openDialog, close, setModal, submit, error, busy,
}) {
  return (
    <Popup
      title={
        draft
          ? p.id
            ? "Edit pending payment"
            : "Record payment draft"
          : op + " · " + (p.reference || bid)
      }
      close={close}
      print={op === "Bill / receipt"}
    >
      {op === "Bill / receipt" ? (
        <ReceiptContent
          key={bid}
          bookingId={bid}
          loadReceipt={loadReceipt}
          legacyBill={b}
          legacyRecords={records}
          logo={logo}
        />
      ) : op === "Details" ? (
        <>
          {[
            b.vehicle,
            b.customer,
            p.paymentType,
            p.method,
            p.date,
            money(p.amount),
            p.status,
            p.voidReason,
          ]
            .filter(Boolean)
            .map((v, i) => (
              <p key={i}>{v}</p>
            ))}
        </>
      ) : (
        <form onSubmit={submit}>
          {draft ? (
            <>
              <div className="form-grid">
                <label className="field wide">
                  Booking
                  <select
                    disabled={!!p.id}
                    value={bid}
                    onChange={(e) =>
                      setModal({ ...modal, bid: e.target.value })
                    }
                  >
                    {bills
                      .filter(
                        (x) =>
                          x.due > (openDialog ? 0 : x.reserved) ||
                          x.id === bid,
                      )
                      .map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.id} · {x.vehicle} · {x.customer}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="field">
                  Payment type
                  <select
                    key={bid}
                    name="paymentType"
                    defaultValue={
                      p.paymentType ||
                      (b.rentalStatus === "Completed" ? "Final" : "Advance")
                    }
                  >
                    <option>Advance</option>
                    <option disabled={b.rentalStatus !== "Completed"}>Final</option>
                  </select>
                </label>
                <label className="field">
                  Amount (LKR)
                  <input
                    name="amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    defaultValue={p.amount / 100 || ""}
                  />
                </label>
                <label className="field">
                  Method
                  <select name="method" defaultValue={p.method}>
                    <option>Cash</option>
                    <option>Card</option>
                    <option>Bank Transfer</option>
                  </select>
                </label>
                <label className="field">
                  Reference
                  <input
                    name="reference"
                    required
                    defaultValue={p.reference}
                  />
                </label>
                <p className="field wide sub">
                  Payment date is assigned automatically on confirmation.
                </p>
              </div>
              <p className="sub">
                Available after drafts ·{" "}
                {money(b.due - b.reserved + (p.amount || 0))}. Only
                confirmed payments reduce the balance.
              </p>
            </>
          ) : (
            <>
              <p>
                {op} {money(p.amount)} for {p.bookingId}?
              </p>
              {op === "Void" && (
                <label className="field">
                  Void reason
                  <input
                    name="voidReason"
                    required
                    minLength={5}
                    maxLength={500}
                  />
                </label>
              )}
            </>
          )}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <div className="modal-actions">
            <button type="button" className="btn" onClick={close}>
              Cancel
            </button>
            <button
              disabled={busy}
              className={
                "btn " +
                (["Void", "Delete"].includes(op) ? "danger" : "primary")
              }
            >
              {draft ? "Save pending payment" : op + " payment"}
            </button>
          </div>
        </form>
      )}
    </Popup>
  );
}
export default function Payments({
  role,
  bookings,
  records,
  onAction,
  loadReceipt,
  openDialog,
}) {
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All"),
    [modal, setModal] = useState(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const admin = role === "Admin",
    staff = admin || role === "Staff";
  const bills = bookings.map((b) => balance(b, records));
  const sum = (k) => money(bills.reduce((t, b) => t + b[k], 0));
  const find = (id) => bills.find((b) => b.id === id);
  const shown = records.filter(
    (p) =>
      (filter === "All" || filter === p.status) &&
      [
        p.reference,
        p.id,
        p.method,
        p.date,
        p.paymentType,
        p.status,
        p.bookingId,
        find(p.bookingId)?.vehicle,
        find(p.bookingId)?.customer,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  function open(op, p = {}, bid = p.bookingId) {
    if (openDialog) return openDialog(op, p, bid);
    setError("");
    setNotice("");
    setModal({
      op,
      p: op === "Record" ? { reference: "AR-" + nextRef(records) } : p,
      bid: bid || bills.find((b) => b.due > b.reserved)?.id,
    });
  }
  const { op, p = {}, bid } = modal || {},
    b = find(bid);
  const close = () => {
    if (!busy) setModal(null);
  };
  const draft = op === "Record" || op === "Edit";
  const action = (name, x, style = "") => (
    <button className={"btn small " + style} onClick={() => open(name, x)}>
      {name}
    </button>
  );
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (draft) {
        data.bookingId = bid;
        data.amount = cents(data.amount);
        data.reference = data.reference.trim().toUpperCase();
        validateDraft(data, bookings, records, p.id);
      }
      if (op === "Void") {
        data.voidReason = data.voidReason.trim();
        if (data.voidReason.length < 5)
          throw Error("Give a reason of at least 5 characters.");
      }
      setBusy(true);
      await onAction(op, p.id, data);
      setModal(null);
      setNotice(
        draft
          ? "Pending payment saved."
          : {
              Confirm: "Payment recorded.",
              Void: "Payment voided.",
              Delete: "Draft deleted.",
            }[op],
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  const logo = (
    <div className="logo">
      <span className="logo-mark">A</span>AutoRent
    </div>
  );
  const content = (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">{role} workspace</p>
          <h1>{staff ? "Payments & billing" : "My payments"}</h1>
          <p className="sub">
            {staff
              ? "Record drafts, confirm advance and final payments, manage balances and receipts."
              : "View charges, payment records and printable receipts."}
          </p>
        </div>
        {staff && (
          <button
            className="btn primary"
            disabled={
              !openDialog &&
              !bills.some((x) => x.due > (openDialog ? 0 : x.reserved))
            }
            onClick={() => open("Record")}
          >
            + Record payment
          </button>
        )}
      </div>
      {notice && (
        <p className="feedback" role="status">
          {notice}
        </p>
      )}
      <div
        className="stats"
        style={{
          gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))",
          marginTop: 0,
        }}
      >
        {[
          ["Total billed", "total"],
          ["Received", "paid"],
          ["Outstanding", "due"],
        ].map(([label, k]) => (
          <div className="stat" key={k}>
            <span>{label}</span>
            <b>{sum(k)}</b>
          </div>
        ))}
      </div>
      <div className="panel-head">
        <h2>Booking balances</h2>
      </div>
      <Table
        columns={[
          "Booking",
          "Rental",
          "Late fees",
          "Paid",
          "Balance",
          "Actions",
        ]}
      >
        {bills.map((x) => (
          <tr key={x.id}>
            <td>
              <strong>{x.vehicle}</strong>
              <small>{x.id}</small>
            </td>
            <td>{money(x.rental)}</td>
            <td>{money(x.late)}</td>
            <td>{money(x.paid)}</td>
            <td>
              <strong>{money(x.due)}</strong>
              <Badge s={x.due ? "Due" : "Paid"} />
            </td>
            <td className="actions">
              <div className="record-actions">
                <button
                  className="btn small"
                  onClick={() => open("Bill / receipt", {}, x.id)}
                >
                  Bill / receipt
                </button>
                {staff && x.due > (openDialog ? 0 : x.reserved) && (
                  <button
                    className="btn small primary"
                    onClick={() => open("Record", {}, x.id)}
                  >
                    Record
                  </button>
                )}
              </div>
            </td>
          </tr>
        ))}
      </Table>
      <div className="panel-head section-gap">
        <h2>Payment records</h2>
      </div>
      <div className="toolbar">
        <input
          type="search"
          aria-label="Search records"
          className="search"
          placeholder="Search reference, booking or vehicle…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label="Filter status"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="All">All statuses</option>
          {["Pending", "Recorded", "Voided"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <Table
        columns={[
          "Reference",
          "Booking / type",
          "Date / method",
          "Amount",
          "Status",
          "Actions",
        ]}
      >
        {shown.map((x) => (
          <tr key={x.id}>
            <td>
              <strong>{x.reference}</strong>
              <small>{x.id}</small>
            </td>
            <td>
              <strong>{x.bookingId}</strong>
              <small>{x.paymentType}</small>
            </td>
            <td>
              <strong>
                {x.date
                  ? new Date(
                      x.date.slice(0, 10) + "T00:00:00",
                    ).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "—"}
              </strong>
              <small>{x.method}</small>
            </td>
            <td>{money(x.amount)}</td>
            <td>
              <Badge s={x.status} />
            </td>
            <td className="actions">
              <div className="record-actions">
                {action("Details", x)}
                {staff && x.status === "Pending" && (
                  <>
                    {action("Edit", x)}
                    {action("Confirm", x, "primary")}
                    {admin && action("Delete", x, "danger")}
                  </>
                )}
                {staff &&
                  x.status === "Recorded" &&
                  action("Void", x, "danger")}
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
  if (openDialog) return content;
  return (
    <div className="ar-pay" data-role={role}>
      {content}
      {modal && (
        <PaymentDialog
          modal={modal}
          op={op}
          p={p}
          bid={bid}
          b={b}
          draft={draft}
          bills={bills}
          records={records}
          loadReceipt={loadReceipt}
          logo={logo}
          openDialog={openDialog}
          close={close}
          setModal={setModal}
          submit={submit}
          error={error}
          busy={busy}
        />
      )}
    </div>
  );
}
function nextRef(records) {
  const used = new Set(records.map((p) => p.reference));
  let n = 2085;
  while (used.has("AR-" + n)) n++;
  return String(n);
}
