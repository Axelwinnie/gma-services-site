import "./site.css";
import "./products.css";
import { wireChrome } from "./chrome";
import { mount } from "./layer";
import { PROD, PROD_SRC } from "./stations";

type Plan = { id: string; name: string; price: string; note: string; url?: string; textOnly?: boolean };
const NAMES: Record<string, string> = { ticket: "Tool Ticket System", quotes: "Quotes & Proposals", estimating: "Steel Estimating", extract: "Doc Extract", organizer: "File Organizer", processor: "File Processor" };
// Approved 2026-10-15. Buy it once, own it. Live Stripe Payment Links from ops/program-pay-links-v2.json.
// Payment plans stop after N payments: see ops/program-installments-RUNBOOK.md.
const PLANS: Record<string, Plan[]> = {
  ticket: [
    { id: "list_own", name: "Own it", price: "$9,995", note: "Support year 1 included, then $1,495/yr.", url: "https://buy.stripe.com/4gM28r6eW2DrcU7fwldZ60L" },
    { id: "pay_12x83292", name: "12 payments", price: "12 payments of $832.92", note: "Stops after 12 payments. Then it's yours.", textOnly: true },
  ],
  quotes: [
    { id: "founding_own", name: "Founding price, own it", price: "$1,495", note: "First 5 shops. Support year 1 included, then $295/yr.", url: "https://buy.stripe.com/dRm9ATgTA3HvbQ3doddZ60M" },
    { id: "founding_6x27409", name: "6 payments", price: "6 x $274.09/mo", note: "Stops after 6 payments. Then it's yours.", url: "https://buy.stripe.com/dRmeVdbzg4LzaLZeshdZ60Y" },
    { id: "founding_12x13705", name: "12 payments", price: "12 x $137.05/mo", note: "Stops after 12 payments. Then it's yours.", url: "https://buy.stripe.com/5kQaEXcDk7XL1bp5VLdZ60Z" },
    { id: "list_own", name: "Own it", price: "$1,995", note: "Support year 1 included, then $295/yr.", url: "https://buy.stripe.com/dRmeVd9r8em93jxck9dZ60P" },
  ],
  estimating: [],
  extract: [
    { id: "own", name: "Own it", price: "$1,995", note: "Buy it once, own it. Installs on your PC.", url: "https://buy.stripe.com/dRmcN532K4Lz5rFeshdZ60U" },
    { id: "12x18288", name: "12 payments", price: "12 x $182.88/mo", note: "Stops after 12 payments. Then it's yours.", url: "https://buy.stripe.com/bJeaEX9r8ce1f2f6ZPdZ612" },
  ],
  organizer: [
    { id: "founding_own", name: "Founding price, own it", price: "$745", note: "Founding price for our first shops. Support and updates $195/yr.", url: "https://buy.stripe.com/9B628rcDk2Drg6jdoddZ60Q" },
    { id: "founding_6x13659", name: "Founding, 6 payments", price: "6 x $136.59/mo", note: "Stops after 6 payments. Then it's yours.", url: "https://buy.stripe.com/5kQ6oH1YGdi5bQ3eshdZ610" },
    { id: "founding_12x6830", name: "Founding, 12 payments", price: "12 x $68.30/mo", note: "Stops after 12 payments. Then it's yours.", url: "https://buy.stripe.com/4gMfZh9r8a5TaLZ4RHdZ611" },
    { id: "list_own", name: "Own it", price: "$995", note: "Support and updates $195/yr.", url: "https://buy.stripe.com/3cI8wPdHo5PD4nB3NDdZ60T" },
  ],
  processor: [
    { id: "list_own", name: "Own it", price: "$499", note: "Buy it once. No monthly plan and no yearly support fee.", url: "https://buy.stripe.com/eVq5kD6eW3Hvg6jbg5dZ613" },
  ],
};
const dlg = document.getElementById("picker") as HTMLDialogElement;
function open(prog: string) {
  const plans = PLANS[prog] || [];
  document.getElementById("picker-t")!.textContent = NAMES[prog];
  document.getElementById("picker-sub")!.textContent = plans.length ? (prog === "processor" ? "Buy it once, own it. Checkout is a secure Stripe page. Installs on your shop's Windows PC." : prog === "ticket" || prog === "quotes" ? "Buy it once, own it. Checkout is a secure Stripe page. Installs on your PC - your data stays with you. Licence key provided with your installer." : "Pick a plan. Checkout is a secure Stripe page. After you pay, we build your installer with your licence already inside it and send you a private download link. You never type a key.") : (prog === "estimating" ? "Steel Estimating is coming soon. Try the demo." : "Pricing for this program is set per shop.");
  const box = document.getElementById("plans")!;
  box.replaceChildren();
  if (!plans.length) {
    if (prog === "estimating") {
      const note = document.createElement("p");
      note.textContent = "Steel Estimating is coming soon. Try the demo.";
      const a = document.createElement("a");
      a.className = "b";
      a.href = "https://gma-demo-lab.onrender.com/demos/estimating/";
      a.textContent = "Try the demo";
      box.append(note, a);
    } else {
      const a = document.createElement("a");
      a.className = "b"; a.href = `mailto:granitemodels@gmail.com?subject=${encodeURIComponent(NAMES[prog] + " price")}`; a.textContent = "Ask for a price";
      box.append(a);
    }
  }
  plans.forEach((p) => {
    const url = p.url;
    const el = document.createElement("div"); el.className = "plan";
    el.innerHTML = `<div><b></b><span class="pp"></span><small></small></div>`;
    el.querySelector("b")!.textContent = p.name; el.querySelector(".pp")!.textContent = p.price; el.querySelector("small")!.textContent = p.note;
    if (p.textOnly) { box.append(el); return; }
    const a = document.createElement("a"); a.className = "b";
    if (url) { a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = "Buy"; }
    else { a.href = `mailto:granitemodels@gmail.com?subject=${encodeURIComponent(`${NAMES[prog]}: ${p.name} (${p.price})`)}`; a.textContent = "Email to buy"; }
    el.append(a); box.append(el);
  });
  if (typeof dlg.showModal === "function") dlg.showModal(); else document.getElementById(prog)?.scrollIntoView();
}
dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
document.addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-buy]");
  if (b && !b.closest("#stage")) { e.preventDefault(); open(b.dataset.buy!); }
});

wireChrome();
mount(PROD_SRC, PROD, (a, e) => {
  if (a.dataset.buy) { e.preventDefault(); open(a.dataset.buy); return true; }
  return false;
});
