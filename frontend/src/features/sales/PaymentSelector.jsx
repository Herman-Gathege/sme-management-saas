//frontend/src/features/sales/PaymentSelector.jsx

export default function PaymentSelector({
  value,
  onChange,
  clearError,
  methods,
}) {
  const getValue = (m) => (m && typeof m === "object" ? m.value : m);
  const getLabel = (m) => (m && typeof m === "object" ? m.label : m);

  return (
    <div className="payment-buttons">
      {methods.map((m) => {
        const val = getValue(m);
        return (
          <button
            key={val}
            type="button"
            className={value === val ? "active " : ""}
            onClick={() => {
              onChange(val);
              clearError?.();
            }}
          >
            {getLabel(m)}
          </button>
        );
      })}
    </div>
  );
}

