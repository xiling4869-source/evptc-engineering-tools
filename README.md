
# EVLINK Engineering Tools V2

Open `index.html` in a current browser, or use the standalone HTML file. The calculator, heater selector and quotation builder run locally in English. Fonts, icons, product photos and PDF generation are included. No installation, login or server is required.

## Try the three tools

1. Start with the example in **Calculator**. With a 35 °C inlet, 30 L/min, a 10 K rise and the SR-1 preset, the outlet is 45 °C. The calculated heat to coolant is 17.89581255 kW, displayed as 17.90 kW. Switch the unknown to flow or temperature rise to run the inverse calculation.
2. Click **Find matching heaters**. With one circuit, 800 V DC and CAN control, the example lists A, B and Q. Supply the full voltage range and available space for additional checks. Select one or more candidates or leave the recommendation to EVLINK.
3. Click **Build RFQ**, review the requirements and confirm them before copying the message or downloading the PDF. A nonstandard case can be submitted for engineering review without recommending a series. No data or messages are sent automatically.

Editing target power disconnects the single-circuit calculation. **Use calculator** restores it. Changing a requirement drops incompatible choices and invalidates the previous draft. In dual-circuit mode, enter each load separately or calculate each from its own coolant, inlet, flow and temperature rise. These two loads are independent of the single-circuit calculator.

Values are held in the current tab. Reloading resets the application. Browser autofill may retain contact details independently. External links open EVLINK or reference pages only when clicked.

## Heat balance and units

The estimate is based on `P = ρ × cp × q × ΔT / 60`. The units are kW, kg/L, kJ/(kg·K), L/min and K. Flow is evaluated at the mean fluid temperature. It estimates steady heat transfer to coolant. Electrical demand, startup time, system losses, freezing, boiling and pressure drop require separate checks.

- **50% ethylene glycol by volume** uses the [DOWTHERM SR-1 table on page 2](https://pwai.co.th/wp-content/uploads/2019/04/DowthermSR-1-Tech-Data-Sheet.pdf#page=2). The seven reference temperatures are −30, −20, 10, 40, 65, 90 and 120 °C. Specific heat and density are interpolated separately at the arithmetic mean of the port temperatures. The inverse calculation for temperature rise uses bisection. Both ports must be within the table.
- **Water** uses the [EVLINK engineering guide](https://www.evptc.com/news/ptc-coolant-heater-power-calculation-load-flow-and-temperature-rise-464232.html) approximation of 4.2 kJ/(kg·K) and 1 kg/L. The tool restricts this atmospheric estimate to 1–99 °C.
- **Custom coolant** requires the user to enter constant specific heat, density and their valid temperature interval in metric units. Establish those values for the actual fluid and pressure before use.
- **US display** uses 3.785411784 L per US gallon. Absolute temperatures convert as °F = °C × 1.8 + 32. A temperature difference converts by the factor 1.8 alone. Power remains in kW. Dual-circuit inputs and custom fluid properties always use the metric units shown.

The plot shows heat-balance estimates. For a CSV, filter the **Operating point** column to **Yes**. Its plotted quantities are in the displayed units, and the full physical values are in metric units. Invalid comparison points are marked **Out of range** and have no numeric result. The operating point is included even when it falls between grid samples. Calculation reports retain additional digits for reproducibility. Extra digits do not imply measurement accuracy.

## Selecting a series

- The [EVLINK guide](https://www.evptc.com/news/ptc-coolant-heater-power-calculation-load-flow-and-temperature-rise-464232.html) gives single-circuit nominal ranges for A, B, E, H, K, N, Q, W and Z. The selector checks unrounded demand within each published range and the specified control interface. A 600 V DC version covers 450–750 V DC. An 800 V DC version covers 600–1000 V DC. Custom voltages go to engineering review.
- The [D Series reference configuration](https://www.evptc.com/sale-56333334-d-series-dual-circuit-ptc-coolant-heater-for-battery-and-cabin-heating.html) has separate 24 kW battery and 8 kW cabin limits, CAN control and 600 V DC nominal voltage. One chamber cannot borrow capacity from the other.
- Operating voltage limits are optional as a pair. If omitted, only nominal voltage is checked. Available space is optional as a set of three dimensions. The check uses the stated length, width and height in mm without rotating the housing. N requires a drawing if space is constrained. Confirm the W housing dimensions on the project drawing because published unit labels vary. Allow space for wiring, hoses and installation hardware.
- The catalog links in `src/catalog.js` show representative variants. The calculator photo illustrates a Q Series heater. Candidate families still require confirmation of the exact part, control version, allowable coolant temperatures, flow, electrical limits and available heat output over the operating range. Fluid property limits alone establish no heater ratings.
- Review the [quotation requirements](https://www.evptc.com/faqs.html) before using the [inquiry form](https://www.evptc.com/contactnow.html). The exported request is a draft.

## Offline checks and build

Run these commands from this folder with Node.js. They use built-in modules only.

```sh
node scripts/check.cjs
node scripts/screen-check.cjs
node scripts/standalone.cjs ../EVLINK-Engineering-Tools-v2.html
```

The first two scripts cover reference calculations, inverse solutions, invalid inputs, local images, product URL origins, voltage windows, control types, dimensions, and single- and dual-circuit boundaries. The last command builds a portable HTML file. The PDF writer supports English and common engineering symbols. Other characters depend on system fonts. Complex shaping and right-to-left layout are unsupported.

## Assets

EVLINK product photographs and the logo remain the property of their respective owners. Public Sans is bundled with its [OFL license](assets/font/OFL.txt). The [Lucide license](assets/lucide-license.txt) covers the included icons. No open-source license has been assigned to the EVLINK application or imagery.
