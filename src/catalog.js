// EVLINK standard DC families. Product links show one example
// per family. Confirm drawings and performance at the project operating point.
(function (root) {
  "use strict";

  // Nominal output in kW, weight in kg, overall dimensions in mm.
  // The N Series has no common published envelope across configurations.
  const series = [
    {
      id: "A", min: 8, max: 18, weight: 5.1, dimensions: [350, 138, 132], control: "can",
      note: "Integrated mounting feet are available for tray installation.",
      url: "https://www.evptc.com/sale-40656357-a-series-high-voltage-coolant-heater-with-integrated-mounting-feet-and-jonhon-connector.html"
    },
    {
      id: "B", min: 15, max: 24, weight: 8.5, dimensions: [370, 192, 128], control: "can",
      note: "A straight-pipe version is available for battery heating loops.",
      url: "https://www.evptc.com/sale-39179603-b-series-straight-pipe-ptc-coolant-heater-for-battery-swap-trucks.html"
    },
    {
      id: "E", min: 20, max: 24, weight: 8.5, dimensions: [370, 192, 98], control: "thermostat",
      note: "Low-profile inline housing with thermostat protection and no CAN interface.",
      url: "https://www.evptc.com/sale-40665428-e-series-low-profile-inline-coolant-heater-for-light-commercial-evs.html"
    },
    {
      id: "H", min: 8, max: 14, weight: 5, dimensions: [335, 170, 106], control: "can",
      note: "A low-voltage lead option is available for bus cabin heating.",
      url: "https://www.evptc.com/sale-42739296-h-series-ptc-coolant-heater-with-low-voltage-lead-for-bus-passenger-heating.html"
    },
    {
      id: "K", min: 5, max: 12, weight: 4.3, dimensions: [225, 170, 105], control: "can",
      note: "Die-cast aluminum housing with separate power and control lead options.",
      url: "https://www.evptc.com/sale-40752942-k-series-compact-ptc-coolant-heater-with-separate-high-and-low-voltage-leads.html"
    },
    {
      id: "N", min: 1, max: 3, weight: 1.22, dimensions: [], control: "thermostat",
      note: "For cabin heater cores. Request an outline drawing for your configuration.",
      url: "https://www.evptc.com/sale-44936362-evlink-n-series-high-voltage-coolant-heater-for-cabin-heating-circuits.html"
    },
    {
      id: "Q", min: 15, max: 35, weight: 12, dimensions: [354, 314, 124.5], control: "can",
      note: "Output options up to 35 kW with a separate control lead available.",
      url: "https://www.evptc.com/sale-40755486-q-series-auxiliary-ptc-coolant-heater-for-truck-cabs-amphenol-socket-version.html"
    },
    {
      id: "W", min: 3, max: 8, weight: 3.7, dimensions: [312, 139, 110], control: "can",
      note: "Confirm the W Series dimensions against the installation drawing before checking clearances.",
      url: "https://www.evptc.com/sale-40734820-w-series-ip67-high-voltage-coolant-heater-with-amphenol-connector.html"
    },
    {
      id: "Z", min: 3, max: 8, weight: 3.45, dimensions: [243, 165, 90], control: "can",
      note: "Amphenol connectors are available for both high and low voltage.",
      url: "https://www.evptc.com/sale-46709969-z-series-ptc-coolant-heater-with-amphenol-high-and-low-voltage-connectors.html"
    }
  ];

  // The two D chambers have separate ratings, not a shared 32 kW budget.
  const dual = {
    id: "D", battery: 24, cabin: 8, voltage: 600, minV: 450, maxV: 750,
    weight: 12, dimensions: [366, 197, 128], control: "can",
    note: "Separate 24 kW battery and 8 kW cabin circuits in one housing.",
    url: "https://www.evptc.com/sale-56333334-d-series-dual-circuit-ptc-coolant-heater-for-battery-and-cabin-heating.html"
  };

  const blank = v => v == null || (typeof v === "string" && !v.trim());
  function positive(v) {
    if (typeof v === "string" && /^\+?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v.trim())) {
      v = Number(v);
    }
    return Number.isFinite(v) && v > 0 ? v : NaN;
  }

  // Match by nominal platform, not an instantaneous bus voltage. Ranges
  // exclude custom ratings and dual-circuit totals. They are not power maps.
  function match({ power, voltage, control = "any" } = {}) {
    const kw = positive(power);
    const volts = positive(voltage);
    if (!Number.isFinite(kw) || (volts !== 600 && volts !== 800)) return [];
    return series
      .filter(item => kw >= item.min && kw <= item.max &&
        (control === "any" || control === item.control))
      .sort((a, b) => a.max - b.max || a.id.localeCompare(b.id));
  }

  function screen(input) {
    const data = input && typeof input === "object" ? input : {};
    const { control = "any", dual: twoLoops = false } = data;
    const result = { matches: [], errors: [], warnings: [], excluded: [], review: false };
    const { errors, warnings, excluded } = result;
    const voltage = positive(data.voltage);
    const power = positive(data.power);
    const battery = positive(data.battery);
    const cabin = positive(data.cabin);
    if (!voltage) errors.push("Enter a positive nominal DC voltage.");
    if (!["any", "can", "thermostat"].includes(control)) errors.push("Choose a control interface.");
    if (typeof twoLoops !== "boolean") errors.push("Choose a single or dual circuit.");
    if (twoLoops) {
      if (!battery) errors.push("Enter a positive battery circuit heat demand in kW.");
      if (!cabin) errors.push("Enter a positive cabin circuit heat demand in kW.");
    } else if (!power) {
      errors.push("Enter a positive heat demand in kW.");
    }

    const hasWindow = !blank(data.minV) || !blank(data.maxV);
    const low = positive(data.minV), high = positive(data.maxV);
    if (hasWindow) {
      if (!low || !high) errors.push("Enter both DC voltage limits as positive values or leave both blank.");
      else if (low > high) errors.push("Minimum DC voltage cannot exceed maximum DC voltage.");
      else if (voltage < low || voltage > high) errors.push("The DC voltage range must include the nominal voltage.");
    }
    const dimensions = [data.length, data.width, data.height];
    const hasSpace = dimensions.some(v => !blank(v));
    const space = dimensions.map(positive);
    if (hasSpace && !space.every(Number.isFinite)) {
      errors.push("Enter positive length, width and height in mm or leave all three blank.");
    }
    if (errors.length) return result;

    // An invalid request needs correction. Valid nonstandard requirements
    // can proceed to an RFQ for manual engineering review.
    function forReview(message) {
      warnings.push(message);
      result.review = true;
      return result;
    }
    if (!hasWindow) warnings.push("Only the nominal voltage was checked. Confirm the full DC voltage range.");
    if (twoLoops && voltage !== dual.voltage) {
      return forReview("The D Series is rated at 600 V DC. Ask EVLINK to review this dual-circuit voltage.");
    }
    if (voltage !== 600 && voltage !== 800) {
      return forReview("Standard single-circuit ratings are 600 and 800 V DC. This voltage requires a configuration review.");
    }
    const lowerLimit = twoLoops ? dual.minV : voltage * 0.75;
    const upperLimit = twoLoops ? dual.maxV : voltage * 1.25;
    if (hasWindow && (low < lowerLimit || high > upperLimit)) {
      return forReview(`The requested voltage range extends beyond ${lowerLimit}–${upperLimit} V DC for a ${voltage} V rating. Ask EVLINK to review the voltage limits.`);
    }

    let candidates;
    if (twoLoops) {
      const reasons = [];
      if (control !== "any" && control !== dual.control) reasons.push("The D Series requires CAN control.");
      if (battery > dual.battery) reasons.push("Battery demand exceeds the 24 kW battery circuit rating.");
      if (cabin > dual.cabin) reasons.push("Cabin demand exceeds the 8 kW cabin circuit rating.");
      if (reasons.length) {
        const reason = reasons.join(" ");
        excluded.push({ id: dual.id, reason });
        return forReview(reason);
      }
      candidates = [dual];
    } else {
      candidates = match({ power, voltage, control });
      if (!candidates.length) return forReview("No standard single-circuit series covers this power and control combination.");
    }

    // Check the stated orientation only. A bare housing fit cannot establish
    // clearance for hose bends, electrical connectors or mounting hardware.
    result.matches = candidates.filter(item => {
      if (!hasSpace) return true;
      if (!item.dimensions.length) {
        excluded.push({ id: item.id, reason: "Request the configuration drawing to check dimensions." });
        return false;
      }
      const axes = ["Length", "Width", "Height"];
      const oversize = item.dimensions.flatMap((mm, i) =>
        mm > space[i] ? [`${axes[i]} requires ${mm} mm with only ${space[i]} mm available.`] : []);
      if (!oversize.length) return true;
      excluded.push({ id: item.id, reason: oversize.join(" ") });
      return false;
    });
    if (!result.matches.length) return forReview("The published dimensions do not establish a fit. Request a drawing review.");
    if (hasSpace) warnings.push("Check hose, connector and mounting clearances against the installation drawing.");
    if (twoLoops) warnings.push("Confirm the D Series configuration, flow and heat output of each circuit with EVLINK.");
    return result;
  }

  root.Catalog = { series, dual, match, screen };
})(window);
