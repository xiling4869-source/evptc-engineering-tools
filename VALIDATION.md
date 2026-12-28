# V3 verification record

Tested locally on 28 December 2026 using Node.js and desktop Chrome. The calculator, selector and RFQ builder each have a separate HTML document. The shared draft was checked across navigation, browser history, reloads and a fresh browser tab. RFQ export requires new confirmation on each visit.

Run `node scripts/check.cjs`, `node scripts/screen-check.cjs` and `node scripts/seo-check.cjs` to repeat the calculation, screening and static page checks.

| # | Reproduction | Verified result |
|---|---|---|
| 1 | 50% ethylene glycol, 30.5 L/min, 10 K rise. Change the inlet from −25 to 35 °C. | At mean temperatures of −20 and 40 °C the displayed demand changes from 17.31 to 18.19 kW. A drops out of the 800 V CAN candidates, leaving B and Q. |
| 2 | Solve for temperature rise at 35 kW and 1 L/min with the default SR-1 inlet. | The outlet would exceed the property table. The chart and linked candidates clear. Calculation downloads and continuation with this load are disabled. |
| 3 | Clear flow while calculating power, then solve for flow. | The power input stays blank. A valid operating point is required. |
| 4 | Choose 800 V DC and specify 450–900 V DC. Then test 600–1000 V DC. | The first range triggers engineering review with no standard match. The second passes the voltage test. An incomplete, reversed or noninclusive window blocks the draft. |
| 5 | Switch to dual circuit. Test 600 V CAN with battery and cabin loads of 24 + 8, 25 + 7 and 23 + 9 kW. | Both loads start empty. Only 24 + 8 returns D. Each circuit also accepts independent flow, fluid, inlet and rise. |
| 6 | Open RFQ Builder directly, then build a request through the selector. | Direct access shows no default load. Copy and PDF remain disabled until the requirements have been reviewed and confirmed. Changing requirements invalidates approval. |
| 7 | Choose a custom coolant. Supply 3.6 kJ/(kg·K), 1.05 kg/L, 0–45 °C and use the default point. | All four fields start blank. A complete valid set gives 18.90 kW. A maximum of 44.99 °C is rejected at the 45 °C outlet. |
| 8 | Use water at 35 °C, 25.7143 L/min and a 10 K rise. | The calculator, selector, RFQ, copied text, PDFs and operating CSV row retain 18.00001 kW. At 800 V CAN the candidates are B and Q. A is excluded. |
| 9 | Set 600–1000 V DC on an 800 V platform with 370 × 192 × 128 mm available at the preceding load. | Only B fits the given orientation. The RFQ preview, copied message and PDF retain both V DC and mm. |

## Additional checks

- Node.js verified 210 calculations, rejected 29 invalid inputs and checked local photos and URL origins for ten series. A separate suite verified 173 screening cases.
- Browser automation passed 322 assertions at widths of 320, 375, 768, 1024, 1366 and 1920 pixels. Narrow layouts used emulated desktop viewports. The clipboard call was intercepted for content verification.
- Reports retained the independent manual loads of 23.456 and 4.555 kW and their 28.011 kW total. The calculated dual example retained 17.3078418625 and 7 kW and their 24.3078418625 kW total.
- Four exported PDFs were checked for correct loads and units. The two 101-row CSV examples passed a second heat-balance check. The cold case correctly left the comparison water result empty.
- The three titles, headings, descriptions, canonical URLs, structured data and sitemap entries were checked. Static examples, FAQs and navigation remain available with JavaScript disabled.

## Scope

The checks cover software behavior and consistency with the input data and the sources in [README](README.md). A series match still requires the actual part's heat output map, drawing, permitted liquid temperatures, voltage limits and pressure-drop data. The W Series needs particular attention because the public product-size unit labels vary. Verify its dimensions on the project drawing.
