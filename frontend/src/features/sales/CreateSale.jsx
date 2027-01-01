//frontend/src/features/sales/CreateSale.jsx

import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { listStockForSale, listCustomers, createSale } from "../../api/sales";
import { apiFetch } from "../../api/client";
import CreateCustomer from "../customers/CreateCustomer";
import CustomerSelector from "./CustomerSelector";
import PaymentSelector from "./PaymentSelector";
import { formatPaymentMethod, normalizePaymentMethod } from "./paymentMethod";
import { QRCodeCanvas } from "qrcode.react";

export default function CreateSale() {
  const { user, organization } = useAuth();

  const [stockItems, setStockItems] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [message, setMessage] = useState("");
  const [lowStockAlert, setLowStockAlert] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [discountItemIndex, setDiscountItemIndex] = useState(null);
  const [discountPriceInput, setDiscountPriceInput] = useState("");
  const [showCashModal, setShowCashModal] = useState(false);
  const [cashReceived, setCashReceived] = useState("");
  const [mpesaCode, setMpesaCode] = useState("");
  const [showMpesaModal, setShowMpesaModal] = useState(false);
  const [mpesaError, setMpesaError] = useState("");
  const [cashError, setCashError] = useState("");
  const [receiptData, setReceiptData] = useState(null);
  const [pdfError, setPdfError] = useState("");

  const API_BASE = import.meta.env.VITE_API_URL || "";
  const PAYMENT_METHODS = [
    { value: "cash", label: "Cash" },
    { value: "mpesa", label: "M-Pesa" },
    { value: "credit", label: "Credit" },
  ];
  const VAT_RATE = 0.16; // 16% Kenya VAT

  const isConfirmDisabled =
    loading ||
    selectedItems.length === 0 ||
    !paymentMethod ||
    (paymentMethod === "credit" && !selectedCustomer);

  /* =======================
     DATA FETCHING
  ======================= */

  useEffect(() => {
    const fetchStock = async () => {
      try {
        const data = await listStockForSale();
        setStockItems(Array.isArray(data) ? data : []);
      } catch (err) {
        setMessage(err.message);
      }
    };

    fetchStock();
  }, []);

  useEffect(() => {
    if (paymentMethod === "credit") {
      fetchCustomers();
      setSelectedCustomer("");
    }
  }, [paymentMethod]);

  const fetchCustomers = async () => {
    try {
      const data = await listCustomers();
      setCustomers(Array.isArray(data) ? data : []);
    } catch (err) {
      setMessage(err.message);
    }
  };

  /* =======================
     SEARCH
  ======================= */

  const filteredStock = stockItems.filter((s) =>
    `${s.name} ${s.sku || ""}`.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault(); // 🔥 STOP form submission

      if (filteredStock.length > 0) {
        addItem(filteredStock[0]);
        setSearchTerm("");
      }
    }
  };

  /* =======================
     CART LOGIC
  ======================= */

  const addItem = (stock) => {
    const price = Number(stock.selling_price ?? stock.unit_price ?? 0);

    setSelectedItems((prev) => {
      const existing = prev.find((i) => i.stock_id === stock.id);

      if (existing) {
        return prev.map((i) =>
          i.stock_id === stock.id ? { ...i, quantity: i.quantity + 1 } : i,
        );
      }

      return [
        ...prev,
        {
          stock_id: stock.id,
          sku: stock.sku,
          name: stock.name,
          category: stock.category,
          quantity: 1,
          original_price: price,
          selling_price: price,
          discount_amount: 0,
        },
      ];
    });
  };

  const updateQuantity = (index, qty) => {
    if (qty < 1) return;
    setSelectedItems((prev) =>
      prev.map((i, idx) => (idx === index ? { ...i, quantity: qty } : i)),
    );
  };

  const removeItem = (index) => {
    setSelectedItems((prev) => prev.filter((_, i) => i !== index));
  };

  const total = selectedItems.reduce(
    (sum, i) => sum + i.selling_price * i.quantity,
    0,
  );

  /* =======================
     SUBMIT SALE
  ======================= */

  // const handleSubmit = async (e) => {
  //   e.preventDefault();
  const handleSubmit = async (opts = {}) => {
    if (opts && typeof opts.preventDefault === "function") opts.preventDefault();
    const overrideRef = opts.reference ?? null;

    setPaymentError("");
    setMessage("");

    if (loading) return;

    if (!paymentMethod) {
      setPaymentError("Please select a payment method to continue.");
      return;
    }

    if (paymentMethod === "credit" && !selectedCustomer) {
      setPaymentError("Please select a customer for credit sales.");
      return;
    }

    if (selectedItems.length === 0) {
      setMessage("Add at least one item");
      return;
    }

    setLoading(true);
    setLowStockAlert([]);

    try {
      /* =========================
        CREATE SALE
      ========================= */

      const payload = {
        branch_id: user?.branch_id,
        // device_id omitted — backend defaults to branch's first device
        ...(user?.device_id && { device_id: user.device_id }),
        items: selectedItems.map((i) => ({
          stock_id: i.stock_id,
          quantity: i.quantity,
          price: i.selling_price,
        })),
        payment_method: paymentMethod,
        payment_reference:
          paymentMethod === "mpesa"
            ? ((overrideRef ?? mpesaCode.replace(/\s+/g, "")).trim() || null)
            : null,
        ...(paymentMethod === "credit" && {
          customer_id: selectedCustomer,
        }),
      };

      const data = await createSale(payload);

      if (Array.isArray(data.low_stock_items)) {
        setLowStockAlert(data.low_stock_items);
      }

      /* =========================
        FETCH COMPLIANCE RECEIPT
      ========================= */
      const receiptRes = await apiFetch(`/api/sales/${data.sale_id}/receipt`, {
        method: "GET",
      });

      if (!receiptRes.ok) {
        throw new Error("Failed to fetch receipt.");
      }

      const receipt = await receiptRes.json();

      /* =========================
        MERGE FRONTEND FIELDS
      ========================= */

      const receiptNumber = `RCPT-${new Date()
        .toISOString()
        .slice(0, 10)
        .replace(/-/g, "")}-${data.sale_id.toString().padStart(5, "0")}`;

      setReceiptData({
        ...receipt, // backend compliance data

        payment_method: normalizePaymentMethod(receipt.payment_method),
        payment_reference: receipt.payment_reference || null,

        receipt_number: receiptNumber,

        // frontend-only values
        cash_received: paymentMethod === "cash" ? Number(cashReceived) : null,

        balance:
          paymentMethod === "cash"
            ? Number(cashReceived) - Number(receipt.total_amount)
            : null,
      });

      /* =========================
        RESET STATE
      ========================= */

      setSelectedItems([]);
      setSelectedCustomer("");
      setCashReceived("");
      setMpesaCode("");
      setShowMpesaModal(false);
      setMpesaError("");

      setMessage(`Sale completed — Total KES ${data.total_amount}`);
    } catch (err) {
      setMessage(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const totalAmount = total; // already calculated
  const balance = Number(cashReceived || 0) - Number(totalAmount || 0);

  const printReceipt = () => {
    window.print();
  };

  const downloadReceipt = async () => {
    setPdfError("");
    try {
      const query = new URLSearchParams();
      if (receiptData.payment_method === "cash") {
        if (receiptData.cash_received != null) {
          query.set("cash_received", String(receiptData.cash_received));
        }
        if (receiptData.balance != null) {
          query.set("balance", String(receiptData.balance));
        }
      }
      const queryString = query.toString();

      const res = await fetch(
        `${API_BASE}/api/sales/${receiptData.sale_id}/receipt.pdf${queryString ? `?${queryString}` : ""}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );
      if (!res.ok) {
        setPdfError(`Receipt PDF failed (${res.status})`);
        console.error("Receipt PDF failed:", res.status);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `receipt-${receiptData.sale_id}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      setPdfError("Could not download the receipt PDF.");
      console.error(e);
    }
  };

  const newSale = () => {
    setReceiptData(null);
    setSelectedItems([]);
    setSelectedCustomer("");
    setCashReceived("");
    setPaymentMethod("");
    setMessage("");
    setShowCashModal(false);
  };

  /* =======================
     UI
  ======================= */

  return (
    <section className="pos-layout">
      {/* LEFT: PAYMENT */}
      <aside className="payment-panel">
        <h3>Choose Payment</h3>

        <PaymentSelector
          value={paymentMethod}
          methods={PAYMENT_METHODS}
          onChange={setPaymentMethod}
          clearError={() => setPaymentError("")}
        />

        {paymentError && <p className="payment-error">{paymentError}</p>}

        {paymentMethod === "credit" && (
          <CustomerSelector
            customers={customers}
            selectedCustomer={selectedCustomer}
            setSelectedCustomer={setSelectedCustomer}
            onAddCustomer={() => setShowCustomerModal(true)}
          />
        )}

        <div className="cart-summary">
          <span>{selectedItems.length} items</span>
          <strong>KES {total.toFixed(2)}</strong>
        </div>

        {message && <p className="error-text">{message}</p>}

        <button
          type="button"
          disabled={isConfirmDisabled}
          className="btn primary-btn"
          onClick={() => {
            if (paymentMethod === "cash") {
              setShowCashModal(true);
            } else if (paymentMethod === "mpesa") {
              setMpesaError("");
              setShowMpesaModal(true);
            } else {
              handleSubmit();
            }
          }}
        >
          {loading ? "Processing…" : "Confirm Sale"}
        </button>
      </aside>

      {/* RIGHT: CART */}
      <form
            className="cart-panel"
            onSubmit={(e) => {
              e.preventDefault();
              if (paymentMethod === "mpesa") {
                setMpesaError("");
                setShowMpesaModal(true);
              } else {
                handleSubmit();
              }
            }}
          >
        <div className="search-bar">
          <input
            autoFocus
            type="text"
            placeholder="Scan barcode or search item"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleSearchKeyDown}
          />

          {searchTerm && (
            <div className="search-results">
              <div className="search-header">
                <span>SKU</span>
                <span>Item</span>
                <span>Price</span>
                <span>Qty</span>
              </div>

              {filteredStock.slice(0, 6).map((s) => (
                <div
                  key={s.id}
                  className="search-row"
                  onClick={() => {
                    addItem(s);
                    setSearchTerm("");
                  }}
                >
                  <span>{s.sku || "—"}</span>
                  <span>{s.name}</span>
                  <span>
                    KES{" "}
                    {(Number(s.selling_price ?? s.unit_price) || 0).toFixed(2)}
                  </span>
                  <span>{s.quantity}</span>
                </div>
              ))}

              {filteredStock.length === 0 && (
                <div className="no-result">No items found</div>
              )}
            </div>
          )}
        </div>

        <div className="cart-table-wrapper">
          <table className="cart-table">
            <thead>
              <tr>
                <th>#</th>
                <th>SKU</th>
                <th>Item</th>
                <th>Category</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Total</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {selectedItems.map((i, idx) => (
                <tr key={idx}>
                  <td>{idx + 1}</td>
                  <td>{i.sku || "—"}</td>
                  <td>{i.name}</td>
                  <td>{i.category || "—"}</td>
                  <td>
                    <div className="qty-control">
                      <button
                        type="button"
                        onClick={() => updateQuantity(idx, i.quantity - 1)}
                      >
                        −
                      </button>
                      <span>{i.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(idx, i.quantity + 1)}
                      >
                        +
                      </button>
                    </div>
                  </td>
                  <td>KES {(Number(i.selling_price) || 0).toFixed(2)}</td>
                  <td>
                    <strong>
                      KES {(i.selling_price * i.quantity).toFixed(2)}
                    </strong>
                  </td>

                  {/* <td>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setDiscountItemIndex(idx);
                        setDiscountPriceInput(i.selling_price);
                      }}
                    >
                      Offer Discount
                    </button>
                  </td> */}

                  <td>
                    <button
                      type="button"
                      className="remove-btn"
                      onClick={() => removeItem(idx)}
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </form>

      {showCustomerModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setShowCustomerModal(false)}
            >
              ✕
            </button>

            <CreateCustomer
              onClose={() => setShowCustomerModal(false)}
              onSuccess={(newCustomer) => {
                fetchCustomers();
                setSelectedCustomer(newCustomer.id);
                setShowCustomerModal(false);
              }}
            />
          </div>
        </div>
      )}

      {discountItemIndex !== null && (
        <div className="modal-backdrop">
          <div className="modal">
            <h3 className="text-lg text-bold mb-md">Apply Discount</h3>

            <p className=" text-md mb-md">
              {selectedItems[discountItemIndex].name}
            </p>

            <p className=" text-md mb-md">
              Original Price: KES{" "}
              {selectedItems[discountItemIndex].original_price.toFixed(2)}
            </p>

            <input
              className="input mb-ms"
              type="number"
              value={discountPriceInput}
              onChange={(e) => setDiscountPriceInput(e.target.value)}
              placeholder="Enter new price"
            />

            <div className="flex gap-sm mt-sm">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDiscountItemIndex(null)}
              >
                Cancel
              </button>

              {/* <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const newPrice = Number(discountPriceInput);
                  const item = selectedItems[discountItemIndex];

                  if (newPrice <= 0 || newPrice > item.original_price) {
                    alert("Invalid discount price");
                    return;
                  }

                  setSelectedItems((prev) =>
                    prev.map((p, i) =>
                      i === discountItemIndex
                        ? {
                            ...p,
                            selling_price: newPrice,
                            discount_amount: p.original_price - newPrice,
                          }
                        : p,
                    ),
                  );

                  setDiscountItemIndex(null);
                }}
              >
                Apply
              </button> */}
            </div>
          </div>
        </div>
      )}

      {showCashModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <h3 className="text-lg text-bold mb-md">Cash Payment</h3>

            <p className=" text-md mb-md">
              Total: <strong>KES {totalAmount.toFixed(2)}</strong>
            </p>

            <input
              className="input mb-md"
              type="number"
              placeholder="Cash received"
              value={cashReceived}
              onChange={(e) => {
                setCashReceived(e.target.value);
                setCashError("");
              }}
            />

            {cashReceived && (
              <p className=" text-md mb-md">
                Balance:{" "}
                <strong>
                  KES {balance >= 0 ? balance.toFixed(2) : "0.00"}
                </strong>
              </p>
            )}

            {cashError && <p className="text-error">{cashError}</p>}

            <div className="flex gap-sm mt-sm">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setShowCashModal(false);
                  setCashReceived("");
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  if (Number(cashReceived) < totalAmount) {
                    setCashError("Cash received is less than total.");
                    return;
                  }

                  setShowCashModal(false);
                  handleSubmit();
                }}
              >
                Confirm Payment
              </button>
            </div>
          </div>
        </div>
      )}

      {showMpesaModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <h3 className="text-lg text-bold mb-md">Confirm M-Pesa Payment</h3>

            <p className="text-md mb-md">
              Total: <strong>KES {totalAmount.toFixed(2)}</strong>
            </p>

            <p className="text-md mb-md">
              Enter the M-Pesa transaction code from the customer's SMS:
            </p>

            <input
              className="input mb-md"
              type="text"
              placeholder="e.g. SLK7H8N2P4"
              value={mpesaCode}
              onChange={(e) => {
                setMpesaCode(e.target.value.toUpperCase().replace(/\s+/g, ""));
                setMpesaError("");
              }}
              maxLength={20}
              autoFocus
            />

            <p className="text-xs text-muted mb-md">
              M-Pesa codes are typically 10 characters, e.g. SLK7H8N2P4
            </p>

            {mpesaError && <p className="text-error">{mpesaError}</p>}

            <div className="flex gap-sm mt-sm">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setShowMpesaModal(false);
                  setMpesaCode("");
                  setMpesaError("");
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                className="btn btn-primary"
                disabled={mpesaCode.trim().length < 4}
                onClick={() => {
                  const code = mpesaCode.replace(/\s+/g, "");
                  if (code.length < 4) {
                    setMpesaError("Enter a valid M-Pesa transaction code.");
                    return;
                  }
                  setShowMpesaModal(false);
                  handleSubmit({ reference: code });
                }}
              >
                Confirm Sale
              </button>
            </div>
          </div>
        </div>
      )}

      {receiptData && (
        <div className="receipt-overlay">
          <style>{`
            .receipt-overlay {
              position: fixed;
              inset: 0;
              background: rgba(0, 0, 0, 0.55);
              display: flex;
              align-items: center;
              justify-content: center;
              z-index: 1000;
            }
            .receipt-toolbar {
              position: fixed;
              top: 16px;
              right: 16px;
              display: flex;
              gap: 8px;
              z-index: 1001;
            }
            .receipt-sheet {
              background: #fff;
              color: #000;
              width: 340px;
              max-height: 90vh;
              overflow-y: auto;
              padding: 20px;
              font-family: monospace;
              font-size: 12px;
            }
            @media print {
              body * { visibility: hidden; }
              #receipt-print, #receipt-print * { visibility: visible; }
              #receipt-print {
                position: absolute;
                left: 0;
                top: 0;
                width: 100%;
                padding: 0;
              }
              .receipt-toolbar { display: none !important; }
            }
          `}</style>
          <div className="receipt-toolbar">
            <button
              type="button"
              className="btn primary-btn"
              onClick={downloadReceipt}
            >
              Download Receipt
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={printReceipt}
            >
              Print
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={newSale}
            >
              New Sale
            </button>
            {pdfError && (
              <p
                className="text-error"
                style={{ position: "fixed", top: 64, right: 16, margin: 0 }}
              >
                {pdfError}
              </p>
            )}
          </div>
          <div id="receipt-print" className="receipt-sheet">
            <div className="receipt-inner">
            <h3 style={{ textAlign: "center", margin: 0 }}>
              {organization?.name || "Azani SmartDuka"}
            </h3>
            <p style={{ textAlign: "center", margin: 0 }}>
              {organization?.phone || ""}
            </p>
            <p style={{ textAlign: "center", margin: 0 }}>
              {organization?.address || ""}
            </p>
            <p style={{ textAlign: "center", margin: 0 }}>
              {new Date(receiptData.created_at).toLocaleString()}
            </p>
            <p style={{ textAlign: "center", margin: 0 }}>
              Receipt No: {receiptData.receipt_number}
            </p>

            {(() => {
              const grossTotal = Number(receiptData.total_amount) || 0;
              const vatAmount = grossTotal * (VAT_RATE / (1 + VAT_RATE));
              const netAmount = grossTotal - vatAmount;

              return (
                <>
                  <hr />
                  <p>Net (Excl. VAT): KES {netAmount.toFixed(2)}</p>
                  <p>VAT (16%): KES {vatAmount.toFixed(2)}</p>
                  <p style={{ fontWeight: "bold", fontSize: "14px" }}>
                    TOTAL (Incl. VAT): KES {grossTotal.toFixed(2)}
                  </p>
                </>
              );
            })()}

            <hr />

            {receiptData.items.map((item, idx) => (
              <div key={idx} style={{ fontSize: "12px", marginBottom: "4px" }}>
                <div>{item.name}</div>
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <span>
                    {item.quantity} × {Number(item.price).toFixed(2)}
                  </span>
                  <span>{Number(item.line_total).toFixed(2)}</span>
                </div>

                {/* {item.discount_amount > 0 && (
                  <div style={{ fontSize: "11px" }}>
                    Discount: -{item.discount_amount.toFixed(2)} per unit
                  </div>
                )} */}
              </div>
            ))}

            <hr />

            {/* <div style={{ fontWeight: "bold", fontSize: "14px" }}>
              Total: KES {receiptData.total.toFixed(2)}
            </div> */}

            <hr />
            <p>
              <strong>Payment Details</strong>
            </p>
            <p>Method: {formatPaymentMethod(receiptData.payment_method)}</p>

            {receiptData.payment_method === "cash" && (
              <>
                <p>
                  Cash Received: KES {receiptData.cash_received != null ? Number(receiptData.cash_received).toFixed(2) : ""}
                </p>
                <p>Change: KES {receiptData.balance != null ? Number(receiptData.balance).toFixed(2) : ""}</p>
              </>
            )}

            {receiptData.payment_method === "credit" && (
              <p>Status: CREDIT SALE</p>
            )}

            {receiptData.payment_method === "mpesa" && (
              <p>
                Status: MPESA PAID
                {receiptData.payment_reference
                  ? ` — Ref: ${receiptData.payment_reference}`
                  : ""}
              </p>
            )}

            <p>Customer: {receiptData.customer || "Walk-in"}</p>

            <p>Served By: {receiptData.staff}</p>
            <p>Sale ID: #{receiptData.sale_id}</p>

            <hr />

            <div style={{ fontSize: "11px" }}>
              <p>
                <strong>KRA PIN:</strong> {receiptData.kra_pin}
              </p>
              <p>
                <strong>Branch Code:</strong> {receiptData.branch_code}
              </p>
              <p>
                <strong>Control No:</strong> {receiptData.control_number}
              </p>
              <p>
                <strong>ICN:</strong> {receiptData.icn}
              </p>
              <p>
                <strong>EAT Time:</strong> {receiptData.eat_timestamp}
              </p>
            </div>

            {receiptData.qr_code && (
              <div style={{ textAlign: "center", marginTop: "10px" }}>
                <QRCodeCanvas value={receiptData.qr_code} size={100} />
              </div>
            )}

            <hr />
            <p style={{ textAlign: "center" }}>Thank you for shopping!</p>
            <p style={{ textAlign: "center", fontSize: "11px" }}>
              Powered by Azani smartDuka
            </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
