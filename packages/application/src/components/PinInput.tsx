import { useState, useRef, useCallback, ChangeEvent, KeyboardEvent, ClipboardEvent, useEffect } from "react";

const PIN_LENGTH = 6;

interface PinInputProps {
  name?: string;
  onChange?: (pin: string) => void;
}

export default function PinInput({ name = "password", onChange }: PinInputProps) {
  const [values, setValues] = useState<string[]>(Array(PIN_LENGTH).fill(""));
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const hiddenInputRef = useRef<HTMLInputElement>(null);

  const handleChange = useCallback((index: number, e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val && !/^\d$/.test(val)) return;

    setValues((prev) => {
      const next = [...prev];
      next[index] = val;
      return next;
    });

    if (val && index < PIN_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  }, []);

  const handleKeyDown = useCallback((index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !values[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  }, [values]);

  const handlePaste = useCallback((e: ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, PIN_LENGTH);
    if (!pasted) return;

    setValues((prev) => {
      const next = [...prev];
      for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
      return next;
    });
    inputsRef.current[Math.min(pasted.length, PIN_LENGTH - 1)]?.focus();
  }, []);

  const pin = values.join("");
  const isComplete = pin.length === PIN_LENGTH;

  useEffect(() => {
    onChange?.(pin);
    if (hiddenInputRef.current) {
      hiddenInputRef.current.value = pin;
    }
  }, [pin, onChange]);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24, marginTop: 0, fontFamily: "system-ui, sans-serif" }}>
      <input
        ref={hiddenInputRef}
        type="hidden"
        name={name}
        value={pin}
        required={isComplete}
      />
      <h2 style={{ margin: 0 }}>Enter PIN</h2>

      <div style={{ display: "flex", gap: 8 }} onPaste={handlePaste}>
        {values.map((val, i) => (
          <input
            key={i}
            ref={(el) => {inputsRef.current[i] = el}}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={val}
            onChange={(e) => handleChange(i, e)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            style={{
              width: 48,
              height: 56,
              textAlign: "center",
              fontSize: 24,
              border: "2px solid #ccc",
              borderRadius: 8,
              outline: "none",
            }}
            onFocus={(e) => (e.target.style.borderColor = "#3b82f6")}
            onBlur={(e) => (e.target.style.borderColor = "#ccc")}
          />
        ))}
      </div>

      {/* <button
        disabled={!isComplete}
        onClick={() => setSubmitted(true)}
        style={{
          padding: "10px 32px",
          fontSize: 16,
          borderRadius: 8,
          border: "none",
          background: isComplete ? "#3b82f6" : "#ccc",
          color: "#fff",
          cursor: isComplete ? "pointer" : "default",
        }}
      >
        Verify
      </button> */}

      {/* {submitted && <p>Submitted PIN: <strong>{pin}</strong></p>} */}
    </div>
  );
}
