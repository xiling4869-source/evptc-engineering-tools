# EVLINK Engineering Tools V3

[EVLINK official website](https://www.evptc.com/) · [High-voltage coolant heaters](https://www.evptc.com/supplier-4098406-high-voltage-coolant-heater) · [Calculation guide](https://www.evptc.com/news/ptc-coolant-heater-power-calculation-load-flow-and-temperature-rise-464232.html) · [Request a quote](https://www.evptc.com/contactnow.html)

Estimate the heat a vehicle coolant loop needs, compare EVLINK PTC heater families, and prepare an English request for quotation (RFQ). Three pages share the same operating conditions in one browser tab.

## Try the three tools online

Start with the calculator and follow the buttons in the same tab to carry the example load through to a quote request.

| Live tool | Example workflow |
| --- | --- |
| [Coolant heater calculator](https://xiling4869-source.github.io/evptc-engineering-tools/coolant-heater-calculator/) | Use the 50% ethylene glycol preset at 35 °C inlet, 30 L/min and a 10 K rise. The outlet is 45 °C and the required heat is **17.90 kW**. Choose **Find matching heaters**. |
| [PTC heater selector](https://xiling4869-source.github.io/evptc-engineering-tools/ptc-heater-selector/) | At 800 V DC with CAN and one circuit, the example returns A, B and Q. Enter a 600–1000 V operating range and 370 × 192 × 128 mm of space. Only **B** fits that orientation. Select B and choose **Build RFQ**. |
| [RFQ builder](https://xiling4869-source.github.io/evptc-engineering-tools/rfq-builder/) | Review the load, voltage window, installation space and selected series. Add optional project details. Confirm the requirements, then copy the message or download the PDF. |

Editing the target power in the selector detaches the single-circuit operating point. **Use calculator** restores it. Changes to requirements remove incompatible choices and invalidate prior confirmation. You can request engineering review even when no standard series matches.

### Drafts and privacy

Keep the three pages in **one tab**. The browser uses `sessionStorage` to retain the draft across page changes and reloads, including any optional project and contact details. Clear those details or close the tab when finished. Reopening the RFQ requires confirmation before export. Browser autofill, copied text and downloaded files are separate from the draft.

The tools calculate locally and send no inquiry automatically. Review [what EVLINK needs for a quotation](https://www.evptc.com/faqs.html), then paste the message or attach your PDF on the [EVLINK inquiry form](https://www.evptc.com/contactnow.html).

## Engineering assumptions

The steady-state, single-pass balance is `P = ρ × cp × q × ΔT / 60`. With density in kg/L, specific heat in kJ/(kg·K), flow in L/min and temperature rise in K, the result is **heat delivered to coolant in kW**. Electrical input, cold-start demand, warm-up time, losses and pressure drop need separate checks.

- **50% ethylene glycol by volume** uses the [DOWTHERM SR-1 property table, page 2](https://pwai.co.th/wp-content/uploads/2019/04/DowthermSR-1-Tech-Data-Sheet.pdf#page=2). The calculator interpolates density and specific heat separately at the mean port temperature. Both ports must stay within −30 to 120 °C. Solving for temperature rise uses bisection.
- **Water** uses 4.2 kJ/(kg·K) and 1 kg/L over 1–99 °C for an approximate atmospheric calculation. **Custom coolant** uses the constant properties and temperature interval you supply.
- **US display** uses 3.785411784 L per US gallon. Temperature differences scale by 1.8. Absolute temperatures also require the 32 °F offset. Custom properties and dual-circuit inputs use metric units.

The plot shows a heat balance. To find the exact input point in the CSV, filter **Operating point** to **Yes**. Blank comparison results marked **Out of range** fall outside the fluid model.

## What the selector checks

Single-circuit screening compares the unrounded load and control requirement against nine published series. The standard voltage windows are 450–750 V for 600 V DC and 600–1000 V for 800 V DC. Enter both operating limits to check the full window. Custom voltages require review.

The [D Series reference configuration](https://www.evptc.com/sale-56333334-d-series-dual-circuit-ptc-coolant-heater-for-battery-and-cabin-heating.html) uses 600 V DC and CAN. Enter or calculate each circuit independently. The battery chamber has a 24 kW limit and the cabin chamber has an 8 kW limit. Spare capacity cannot transfer between chambers.

Space checks use length, width and height in the stated orientation. N Series needs a drawing when space is constrained. Check W Series dimensions on the drawing because published unit labels vary. Allow room for hoses, connectors and mounting hardware.

**Confirm the exact part with EVLINK.** Product links show representative variants. Verify allowable coolant temperatures, flow, heat output, pressure drop and electrical limits at the intended operating point. Fluid property tables alone cannot establish a heater's operating limits.

## Build and preview locally

Run from the project root with Node.js. The scripts use built-in modules only.

```sh
node scripts/build.cjs
node scripts/check.cjs
node scripts/screen-check.cjs
node scripts/seo-check.cjs
node scripts/preview.cjs
```

Open the local URL printed by the preview server. The checks cover thermal calculations, screening boundaries, local assets and generated page metadata.

Edit page sources in `templates/`, shared logic and styles in `src/`, and images and fonts in `assets/`. Rebuild after template changes. The **project root is the deployment root**. The build reads `SITE_URL`, which defaults to `https://xiling4869-source.github.io/evptc-engineering-tools/`. For a different host, set the full public base URL including any project path and trailing slash before building. The [XML sitemap](https://xiling4869-source.github.io/evptc-engineering-tools/sitemap.xml) lists the three permanent addresses. Older links ending in `#calculator`, `#selector` and `#rfq` redirect to the corresponding tool.

## Assets and licensing

EVLINK product photographs and the logo remain the property of their respective owners. [Public Sans](assets/font/OFL.txt) and [Lucide icons](assets/lucide-license.txt) include their licenses. No open-source license has been assigned to the application or product imagery.
