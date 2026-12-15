
"use client";

import { useState } from "react";
import "./calculator.css";

type Mode = "calcul" | "monnaie" | "benefice" | "remise";
type Operator = "+" | "−" | "×" | "÷";

const money = (value: number) =>
  new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 2,
  }).format(value);

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white p-3 !text-[#14251E] placeholder:!text-gray-400 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";

export default function SamaCalculator() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("calcul");

  const [display, setDisplay] = useState("0");
  const [stored, setStored] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator | null>(null);
  const [waiting, setWaiting] = useState(false);

  const [history, setHistory] = useState<string[]>([]);

  const [received, setReceived] = useState("");
  const [due, setDue] = useState("");
  const [purchase, setPurchase] = useState("");
  const [selling, setSelling] = useState("");
  const [price, setPrice] = useState("");
  const [discount, setDiscount] = useState("");

  const addHistory = (entry: string) => {
    setHistory((old) => [entry, ...old].slice(0, 8));
  };

  const calculate = (a: number, b: number, op: Operator) => {
    switch (op) {
      case "+":
        return a + b;
      case "−":
        return a - b;
      case "×":
        return a * b;
      case "÷":
        return b === 0 ? NaN : a / b;
    }
  };

  const reset = () => {
    setDisplay("0");
    setStored(null);
    setOperator(null);
    setWaiting(false);
  };

  const inputDigit = (digit: string) => {
    if (display === "Erreur") {
      setDisplay(digit);
      setStored(null);
      setOperator(null);
      setWaiting(false);
      return;
    }

    if (waiting) {
      setDisplay(digit);
      setWaiting(false);
      return;
    }

    setDisplay((old) =>
      old === "0" ? digit : old.length < 15 ? old + digit : old
    );
  };

  const inputDecimal = () => {
    if (display === "Erreur" || waiting) {
      setDisplay("0.");
      setWaiting(false);
      return;
    }

    if (!display.includes(".")) {
      setDisplay(display + ".");
    }
  };

  const chooseOperator = (op: Operator) => {
    if (display === "Erreur") return;

    const current = Number(display);

    if (!Number.isFinite(current)) return;

    if (stored !== null && operator && !waiting) {
      const result = calculate(stored, current, operator);

      if (!Number.isFinite(result)) {
        setDisplay("Erreur");
        setStored(null);
        setOperator(null);
        setWaiting(true);
        return;
      }

      setDisplay(String(Number(result.toFixed(10))));
      setStored(result);
    } else if (stored === null) {
      setStored(current);
    }

    setOperator(op);
    setWaiting(true);
  };

  const equals = () => {
    if (stored === null || !operator || display === "Erreur") return;

    const first = stored;
    const second = Number(display);
    const op = operator;
    const result = calculate(first, second, op);

    if (!Number.isFinite(result)) {
      setDisplay("Erreur");
      setStored(null);
      setOperator(null);
      setWaiting(true);
      return;
    }

    addHistory(
      `${money(first)} ${op} ${money(second)} = ${money(result)}`
    );

    setDisplay(String(Number(result.toFixed(10))));
    setStored(null);
    setOperator(null);
    setWaiting(true);
  };

  const percent = () => {
    if (display === "Erreur") return;

    const result = Number(display) / 100;
    setDisplay(String(result));
    setWaiting(false);
  };

  const deleteDigit = () => {
    if (display === "Erreur" || waiting) {
      setDisplay("0");
      setWaiting(false);
      return;
    }

    setDisplay((old) => {
      const next = old.slice(0, -1);
      return next === "" || next === "-" ? "0" : next;
    });
  };

  const toggleSign = () => {
    if (display === "Erreur" || Number(display) === 0) return;
    setDisplay(String(Number(display) * -1));
  };

  const resultMonnaie = Number(received || 0) - Number(due || 0);
  const resultBenefice = Number(selling || 0) - Number(purchase || 0);

  const discountAmount =
    (Number(price || 0) * Number(discount || 0)) / 100;

  const finalPrice = Number(price || 0) - discountAmount;

  const tabs: { id: Mode; label: string }[] = [
    { id: "calcul", label: "Calcul" },
    { id: "monnaie", label: "Monnaie" },
    { id: "benefice", label: "Bénéfice" },
    { id: "remise", label: "Remise" },
  ];

  const buttons: [string, string][] = [
    ["AC", "clear"],
    ["DEL", "delete"],
    ["%", "percent"],
    ["÷", "operator"],
    ["7", "digit"],
    ["8", "digit"],
    ["9", "digit"],
    ["×", "operator"],
    ["4", "digit"],
    ["5", "digit"],
    ["6", "digit"],
    ["−", "operator"],
    ["1", "digit"],
    ["2", "digit"],
    ["3", "digit"],
    ["+", "operator"],
    ["±", "sign"],
    ["0", "digit"],
    [".", "decimal"],
    ["=", "equals"],
  ];

  return (
        <div className="sama-calc fixed bottom-5 right-5 z-[100]">
      {open && (
        <section
          className="mb-3 w-[min(370px,calc(100vw-32px))] overflow-hidden rounded-3xl border border-emerald-100 bg-white shadow-2xl"
          style={{ color: "#14251E", backgroundColor: "#FFFFFF" }}
        >
          {/* HEADER */}
          <div className="bg-[#064E3B] p-5 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-emerald-200">
                  VOTRE ASSISTANT COMMERCIAL
                </p>
                <h2 className="mt-1 text-xl font-bold">
                  Sama Calculator
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-xl bg-white/10 px-3 py-2 text-lg text-white hover:bg-white/20"
                aria-label="Fermer"
              >
                ✕
              </button>
            </div>

            {/* NAVIGATION */}
            <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
              {tabs.map((tab) => (
                <button
                  type="button"
                  key={tab.id}
                  onClick={() => setMode(tab.id)}
                  className={`shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    mode === tab.id
                      ? "bg-white text-[#064E3B]"
                      : "bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* CONTENU */}
          <div className="bg-white p-4 text-[#14251E]">
            {/* CALCULATRICE */}
            {mode === "calcul" && (
              <>
                <div
                  className="mb-3 rounded-2xl bg-[#14251E] p-4 text-right"
                  style={{ color: "#FFFFFF" }}
                >
                  <p className="text-xs font-medium text-emerald-300">
                    RÉSULTAT
                  </p>

                  <div className="mt-2 min-h-10 break-all text-3xl font-bold text-white">
                    {display}
                  </div>

                  {operator && (
                    <p className="mt-1 text-xs text-emerald-300">
                      Opération en cours : {operator}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {buttons.map(([label, action]) => (
                    <button
                      type="button"
                      key={label}
                      onClick={() => {
                        if (action === "clear") reset();
                        else if (action === "delete") deleteDigit();
                        else if (action === "percent") percent();
                        else if (action === "operator")
                          chooseOperator(label as Operator);
                        else if (action === "digit") inputDigit(label);
                        else if (action === "decimal") inputDecimal();
                        else if (action === "equals") equals();
                        else if (action === "sign") toggleSign();
                      }}
                      className={`min-h-12 rounded-xl text-lg font-bold transition active:scale-95 ${
                        action === "operator" || action === "equals"
                          ? "bg-emerald-600 text-white hover:bg-emerald-700"
                          : action === "clear"
                          ? "bg-rose-50 text-rose-600 hover:bg-rose-100"
                          : action === "delete"
                          ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                          : "bg-gray-100 text-[#14251E] hover:bg-emerald-50"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* MONNAIE À RENDRE */}
            {mode === "monnaie" && (
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-semibold text-[#14251E]">
                    Montant à payer (FCFA)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={due}
                    onChange={(e) => setDue(e.target.value)}
                    placeholder="Ex : 7500"
                    className={inputClass}
                    style={{ color: "#14251E", backgroundColor: "#FFFFFF" }}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-[#14251E]">
                    Montant reçu (FCFA)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={received}
                    onChange={(e) => setReceived(e.target.value)}
                    placeholder="Ex : 10000"
                    className={inputClass}
                    style={{ color: "#14251E", backgroundColor: "#FFFFFF" }}
                  />
                </div>

                <div className="rounded-2xl bg-emerald-50 p-4">
                  <p className="text-sm text-emerald-800">
                    Monnaie à rendre
                  </p>
                  <p className="mt-1 text-2xl font-bold text-emerald-700">
                    {money(resultMonnaie)} FCFA
                  </p>

                  {resultMonnaie < 0 && (
                    <p className="mt-1 text-xs text-rose-600">
                      Il manque {money(Math.abs(resultMonnaie))} FCFA.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* CALCUL DU BÉNÉFICE */}
            {mode === "benefice" && (
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-semibold text-[#14251E]">
                    Prix d'achat (FCFA)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={purchase}
                    onChange={(e) => setPurchase(e.target.value)}
                    placeholder="Ex : 5000"
                    className={inputClass}
                    style={{ color: "#14251E", backgroundColor: "#FFFFFF" }}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-[#14251E]">
                    Prix de vente (FCFA)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={selling}
                    onChange={(e) => setSelling(e.target.value)}
                    placeholder="Ex : 7000"
                    className={inputClass}
                    style={{ color: "#14251E", backgroundColor: "#FFFFFF" }}
                  />
                </div>

                <div className="rounded-2xl bg-emerald-50 p-4">
                  <p className="text-sm text-emerald-800">
                    Marge brute par article
                  </p>
                  <p
                    className={`mt-1 text-2xl font-bold ${
                      resultBenefice < 0
                        ? "text-rose-600"
                        : "text-emerald-700"
                    }`}
                  >
                    {money(resultBenefice)} FCFA
                  </p>
                </div>
              </div>
            )}

            {/* CALCUL DE REMISE */}
            {mode === "remise" && (
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-semibold text-[#14251E]">
                    Prix initial (FCFA)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="Ex : 10000"
                    className={inputClass}
                    style={{ color: "#14251E", backgroundColor: "#FFFFFF" }}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-[#14251E]">
                    Remise (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    placeholder="Ex : 15"
                    className={inputClass}
                    style={{ color: "#14251E", backgroundColor: "#FFFFFF" }}
                  />
                </div>

                <div className="rounded-2xl bg-emerald-50 p-4">
                  <p className="text-sm text-emerald-800">
                    Prix après remise
                  </p>
                  <p className="mt-1 text-2xl font-bold text-emerald-700">
                    {money(finalPrice)} FCFA
                  </p>
                  <p className="mt-1 text-xs text-emerald-700">
                    Économie : {money(discountAmount)} FCFA
                  </p>
                </div>
              </div>
            )}

            {/* HISTORIQUE */}
            {history.length > 0 && (
              <div className="mt-5 border-t border-gray-200 pt-3">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wide text-gray-500">
                    Historique
                  </p>

                  <button
                    type="button"
                    onClick={() => setHistory([])}
                    className="text-xs font-semibold text-rose-500"
                  >
                    Effacer
                  </button>
                </div>

                <div className="space-y-2">
                  {history.map((item, index) => (
                    <p
                      key={`${item}-${index}`}
                      className="rounded-lg bg-gray-50 p-2 text-xs text-gray-700"
                    >
                      {item}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* FOOTER */}
          <div className="border-t border-gray-200 bg-gray-50 px-4 py-3 text-center text-xs text-gray-500">
            Sama-Boutique · Calculs commerciaux
          </div>
        </section>
      )}

      {/* BOUTON FLOTTANT */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="ml-auto flex items-center gap-3 rounded-full bg-[#059669] px-5 py-4 font-bold text-white shadow-xl shadow-emerald-900/20 transition hover:-translate-y-1 hover:bg-[#047857] active:scale-95"
        aria-label="Ouvrir la calculatrice"
      >
        <span className="text-xl">⌗</span>
        <span>{open ? "Fermer" : "Calculatrice"}</span>
      </button>
    </div>
  );
}
