/* Black-Scholes value and Greeks for a European option on a share that pays no dividends.

   Inputs: S share price, K strike, T years to expiry, v volatility (0.2 = 20% a year),
   r interest rate (0.05 = 5%), call true/false.

   Assume ln(S_T) is normal (the share moves by random percentages) and price the option as the
   discounted average payoff in a world where the share grows at r on average:
     d1 = (ln(S/K) + (r + v^2/2) T) / (v sqrt T),   d2 = d1 - v sqrt T
     call = S N(d1) - K e^(-rT) N(d2),              put = K e^(-rT) N(-d2) - S N(-d1)
   N is the normal cumulative probability, n its density.

   The Greeks are the derivatives of those formulas. Using S n(d1) = K e^(-rT) n(d2):
     delta = dV/dS   = N(d1) (call),  N(d1) - 1 (put)
     gamma = d2V/dS2 = n(d1) / (S v sqrt T)
     vega  = dV/dv   = S n(d1) sqrt T
     theta = -dV/dT  = -S n(d1) v / (2 sqrt T) - r K e^(-rT) N(d2)    (call)
                       -S n(d1) v / (2 sqrt T) + r K e^(-rT) N(-d2)   (put)
     rho   = dV/dr   = K T e^(-rT) N(d2) (call),  -K T e^(-rT) N(-d2) (put)
   They are returned in the units people quote: theta per calendar day, vega per 1 point of
   volatility, rho per 1 point of interest rate. */
(function () {
  const pdf = x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);

  // West (2005), "Better approximations to cumulative normal functions": close to machine precision.
  function cdf(x) {
    const a = Math.abs(x);
    let c = 0;
    if (a <= 37) {
      const e = Math.exp(-a * a / 2);
      if (a < 7.07106781186547) {
        const num = [3.52624965998911e-2, 0.700383064443688, 6.37396220353165, 33.912866078383, 112.079291497871, 221.213596169931, 220.206867912376];
        const den = [8.83883476483184e-2, 1.75566716318264, 16.064177579207, 86.7807322029461, 296.564248779674, 637.333633378831, 793.826512519948, 440.413735824752];
        const poly = cs => cs.reduce((s, k) => s * a + k, 0);
        c = e * poly(num) / poly(den);
      } else {
        let b = a + 0.65;
        for (const k of [4, 3, 2, 1]) b = a + k / b;
        c = e / b / 2.506628274631;
      }
    }
    return x > 0 ? 1 - c : c;
  }

  const d = ({ S, K, T, v, r }) => {
    const d1 = (Math.log(S / K) + (r + v * v / 2) * T) / (v * Math.sqrt(T));
    return [d1, d1 - v * Math.sqrt(T)];
  };
  const payoff = ({ S, K, call }) => Math.max(call ? S - K : K - S, 0);

  function price(o) {
    if (o.T <= 0) return payoff(o);
    const [d1, d2] = d(o), pv = o.K * Math.exp(-o.r * o.T);
    return o.call ? o.S * cdf(d1) - pv * cdf(d2) : pv * cdf(-d2) - o.S * cdf(-d1);
  }

  function greeks(o) {
    if (o.T <= 0) {
      // The payoff has a corner at the strike, so the slope there does not exist.
      const at = o.S === o.K, inside = o.call ? o.S > o.K : o.S < o.K;
      return { delta: at ? null : inside ? (o.call ? 1 : -1) : 0, gamma: at ? null : 0, theta: null, vega: 0, rho: 0 };
    }
    const [d1, d2] = d(o), pv = o.K * Math.exp(-o.r * o.T), root = Math.sqrt(o.T), sign = o.call ? 1 : -1;
    return {
      delta: o.call ? cdf(d1) : cdf(d1) - 1,
      gamma: pdf(d1) / (o.S * o.v * root),
      theta: (-o.S * pdf(d1) * o.v / (2 * root) - sign * o.r * pv * cdf(sign * d2)) / 365,
      vega: o.S * pdf(d1) * root / 100,
      rho: sign * pv * o.T * cdf(sign * d2) / 100
    };
  }

  // Chance, in the model's risk-neutral world, that the option ends worth something.
  function chance(o) {
    if (o.T <= 0) return payoff(o) > 0 ? 1 : 0;
    return cdf((o.call ? 1 : -1) * d(o)[1]);
  }

  const api = { pdf, cdf, price, greeks, payoff, chance };
  if (typeof module !== 'undefined') module.exports = api; else window.Engine = api;
})();
