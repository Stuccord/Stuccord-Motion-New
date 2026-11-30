// Paddle's checkout in the page (Paddle.js, loaded only when someone pays).
// The plan itself is switched on by the server once Paddle confirms the
// payment (the Paddle webhook), never from here.

type PaddleEvent = { name?: string };
type PaddleJs = {
  Environment: { set: (env: string) => void };
  Initialize: (o: { token: string; eventCallback?: (e: PaddleEvent) => void }) => void;
  Checkout: {
    open: (o: {
      transactionId: string;
      customer?: { email: string };
      settings?: { displayMode?: string; theme?: string; variant?: string };
    }) => void;
  };
};

declare global {
  interface Window {
    Paddle?: PaddleJs;
  }
}

const SCRIPT = "https://cdn.paddle.com/paddle/v2/paddle.js";

let loading: Promise<PaddleJs> | null = null;
let ready: { token: string; environment: string } | null = null;
/** What the open checkout is waiting for: paid, or closed without paying. */
let pending: ((paid: boolean) => void) | null = null;

function load(): Promise<PaddleJs> {
  if (window.Paddle) return Promise.resolve(window.Paddle);
  loading ??= new Promise<PaddleJs>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () =>
      window.Paddle ? resolve(window.Paddle) : reject(new Error("The checkout didn't load."));
    s.onerror = () => {
      loading = null;
      reject(new Error("Couldn't load the checkout. Check your connection and try again."));
    };
    document.head.appendChild(s);
  });
  return loading;
}

/**
 * Opens Paddle's checkout for a transaction the server made; resolves true
 * once it's paid, false if it's closed first.
 */
export async function openCheckout(o: {
  transactionId: string;
  token: string;
  environment: "sandbox" | "production";
  email?: string | null;
}): Promise<boolean> {
  const paddle = await load();
  if (!ready || ready.token !== o.token || ready.environment !== o.environment) {
    if (o.environment === "sandbox") paddle.Environment.set("sandbox");
    paddle.Initialize({
      token: o.token,
      eventCallback: (e) => {
        if (e.name === "checkout.completed") {
          pending?.(true);
          pending = null;
        } else if (e.name === "checkout.closed") {
          pending?.(false);
          pending = null;
        }
      },
    });
    ready = { token: o.token, environment: o.environment };
  }
  return new Promise<boolean>((resolve) => {
    pending?.(false);
    pending = resolve;
    paddle.Checkout.open({
      transactionId: o.transactionId,
      ...(o.email ? { customer: { email: o.email } } : {}),
      settings: { displayMode: "overlay", theme: "dark", variant: "one-page" },
    });
  });
}
