/* Event-free bounds from the manuscript's sharp binomial-mixture formula. */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.HospitalBounds = api;
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";

  function integer(value, name) {
    if (!Number.isSafeInteger(value) || value < 1) {
      throw new RangeError(name + " must be a positive safe integer.");
    }
  }

  function probability(value, name) {
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError(name + " must be a finite number between 0 and 1.");
    }
  }

  function allowance(alpha) {
    if (typeof alpha !== "number" || !Number.isFinite(alpha) || alpha <= 0 || alpha >= 1) {
      throw new RangeError("alpha must be strictly between 0 and 1.");
    }
  }

  function design(N, K, rho) {
    integer(N, "N");
    integer(K, "K");
    if (K > N) throw new RangeError("K cannot exceed N.");
    probability(rho, "rho");
  }

  function logAdd(a, b) {
    if (a === -Infinity) return b;
    if (b === -Infinity) return a;
    var high = Math.max(a, b);
    return high + Math.log1p(Math.exp(Math.min(a, b) - high));
  }

  function logZero(mu, N, K, rho) {
    if (mu === 0) return 0;
    if (mu === 1) return -Infinity;
    if (rho === 0 || K === N) return N * Math.log1p(-mu);
    if (rho === 1) return K * Math.log1p(-mu);

    var q = Math.floor(N / K);
    var r = N - q * K;
    var b = mu + rho * (1 - mu);
    var logB = Math.log(b);
    var logInactive = Math.log(rho) + Math.log1p(-mu) - logB;
    var logActive = Math.log(mu) - logB;
    var logNoEventActive = Math.log1p(-mu) + Math.log1p(-rho);

    function hospital(n) {
      return Math.min(0, logAdd(logInactive, logActive + n * logNoEventActive));
    }

    return (K - r) * hospital(q) + (r ? r * hospital(q + 1) : 0);
  }

  /** Balanced positive workloads, with the larger workloads first. */
  function allocation(N, K) {
    design(N, K, 0);
    var q = Math.floor(N / K);
    var r = N - q * K;
    return Array.from({ length: K }, function (_, i) { return q + (i < r ? 1 : 0); });
  }

  /** Sharp maximum probability of zero events for a balanced allocation. */
  function zeroProbability(mu, N, K, rho) {
    design(N, K, rho);
    probability(mu, "mu");
    return Math.exp(logZero(mu, N, K, rho));
  }

  /** One-sided (1-alpha) upper risk limit after zero observed events. */
  function upperRisk(N, K, rho, alpha) {
    if (alpha === undefined) alpha = 0.05;
    design(N, K, rho);
    allowance(alpha);
    var logAlpha = Math.log(alpha);
    if (rho === 0 || K === N) return -Math.expm1(logAlpha / N);
    if (rho === 1) return -Math.expm1(logAlpha / K);

    var low = 0;
    var high = 1;
    for (var i = 0; i < 80; i += 1) {
      var middle = low + (high - low) / 2;
      if (middle === low || middle === high) break;
      if (logZero(middle, N, K, rho) > logAlpha) low = middle;
      else high = middle;
    }
    return high;
  }

  /** Limit as every hospital workload grows, with K fixed. */
  function saturationRisk(K, rho, alpha) {
    if (alpha === undefined) alpha = 0.05;
    integer(K, "K");
    probability(rho, "rho");
    allowance(alpha);
    if (rho === 0) return 0;
    var logC = Math.log(alpha) / K;
    var c = Math.exp(logC);
    var numerator = rho * -Math.expm1(logC);
    return numerator / (c + numerator);
  }

  /** Smallest feasible K at fixed N. Returns null when no K is feasible. */
  function minimumHospitals(N, rho, target, alpha) {
    if (target === undefined) target = 0.05;
    if (alpha === undefined) alpha = 0.05;
    integer(N, "N");
    probability(rho, "rho");
    probability(target, "target");
    allowance(alpha);
    var logAlpha = Math.log(alpha);
    if (logZero(target, N, N, rho) > logAlpha) return null;
    var low = 1;
    var high = N;
    while (low < high) {
      var middle = low + Math.floor((high - low) / 2);
      if (logZero(target, N, middle, rho) <= logAlpha) high = middle;
      else low = middle + 1;
    }
    return low;
  }

  return Object.freeze({
    upperRisk: upperRisk,
    saturationRisk: saturationRisk,
    minimumHospitals: minimumHospitals,
    allocation: allocation,
    zeroProbability: zeroProbability
  });
});
