(() => {
  // lib/proposal/catalog.json
  var catalog_default = [{ c: "OJMR1020C-C", m: "OJMR1020M-C", st: "Odisha", brand: "Tejas", kw: 2, kwp: 2, ph: "1ph", area: 150, pr: 11e4, prM: 12e4, sub: 11e4, units: 250, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 4, w: 500, pt: "Monofacial", inv: "Deye / reputed make", iw: "8 Years", tag: "Diwali Dhamaka", payopt: "Cash/Finance" }, { c: "OJMR1020C-Q", m: "OJMR1020M-Q", st: "Odisha", brand: "Tejas", kw: 2, kwp: 2, ph: "1ph", area: 150, pr: 115e3, prM: 125e3, sub: 11e4, units: 250, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 4, w: 500, pt: "Monofacial", inv: "Deye / reputed make", iw: "8 Years", tag: "Diwali Dhamaka", payopt: "Cheque" }, { c: "OJMR1030C-C", m: "OJMR1030M-C", st: "Odisha", brand: "Tejas", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 160500, prM: 170500, sub: 138e3, units: 380, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 6, w: 500, pt: "Monofacial", inv: "Deye / reputed make", iw: "8 Years", tag: "Diwali Dhamaka", payopt: "Cash/Finance" }, { c: "OJMR1030C-Q", m: "OJMR1030M-Q", st: "Odisha", brand: "Tejas", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 165500, prM: 175500, sub: 138e3, units: 380, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 6, w: 500, pt: "Monofacial", inv: "Deye / reputed make", iw: "8 Years", tag: "Diwali Dhamaka", payopt: "Cheque" }, { c: "CTPR1024C", m: "CTPR1024M", st: "Chhattisgarh", brand: "Tata", kw: 2, kwp: 2.38, ph: "1ph", area: 180, pr: 139500, prM: 149500, sub: 9e4, units: 300, dp: 13950, dpM: 14950, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 4, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "CTPB1024C", m: "CTPB1024M", st: "Chhattisgarh", brand: "Tata", kw: 2, kwp: 2.38, ph: "1ph", area: 180, pr: 157500, prM: 167500, sub: 9e4, units: 300, dp: 15750, dpM: 16750, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 4, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years", batready: 1 }, { c: "CTPR1030C", m: "CTPR1030M", st: "Chhattisgarh", brand: "Tata", kw: 3, kwp: 2.975, ph: "1ph", area: 220, pr: 179500, prM: 189500, sub: 108e3, units: 370, dp: 17950, dpM: 18950, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 5, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "CTPB1030C", m: "CTPB1030M", st: "Chhattisgarh", brand: "Tata", kw: 3, kwp: 2.975, ph: "1ph", area: 220, pr: 197500, prM: 207500, sub: 108e3, units: 370, dp: 19750, dpM: 20750, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years", batready: 1 }, { c: "CTPR1036C", m: "CTPR1036M", st: "Chhattisgarh", brand: "Tata", kw: 3, kwp: 3.57, ph: "1ph", area: 270, pr: 190500, prM: 200500, sub: 108e3, units: 450, dp: 19050, dpM: 20050, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 6, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "CTPB1036C", m: "CTPB1036M", st: "Chhattisgarh", brand: "Tata", kw: 3, kwp: 3.57, ph: "1ph", area: 270, pr: 208500, prM: 218500, sub: 108e3, units: 450, dp: 20850, dpM: 21850, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 6, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years", batready: 1 }, { c: "CTPR1042C", m: "CTPR1042M", st: "Chhattisgarh", brand: "Tata", kw: 3.3, kwp: 4.165, ph: "1ph", area: 310, pr: 224500, prM: 234500, sub: 108e3, units: 520, dp: 44900, dpM: 46900, roi: 8.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 7, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "CTPR1054C", m: "CTPR1054M", st: "Chhattisgarh", brand: "Tata", kw: 5, kwp: 5.355, ph: "1ph", area: 400, pr: 284500, prM: 294500, sub: 108e3, units: 670, dp: 56900, dpM: 58900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 9, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "CTPR1060C", m: "CTPR1060M", st: "Chhattisgarh", brand: "Tata", kw: 6, kwp: 5.95, ph: "1ph", area: 450, pr: 314500, prM: 324500, sub: 108e3, units: 740, dp: 62900, dpM: 64900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 10, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "CTPR3054C", m: "CTPR3054M", st: "Chhattisgarh", brand: "Tata", kw: 5, kwp: 5.355, ph: "3ph", area: 400, pr: 304500, prM: 314500, sub: 108e3, units: 670, dp: 60900, dpM: 62900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 9, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "CTPR3060C", m: "CTPR3060M", st: "Chhattisgarh", brand: "Tata", kw: 5, kwp: 5.95, ph: "3ph", area: 450, pr: 324500, prM: 334500, sub: 108e3, units: 740, dp: 64900, dpM: 66900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 10, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "CTPR3089C", m: "CTPR3089M", st: "Chhattisgarh", brand: "Tata", kw: 8, kwp: 8.925, ph: "3ph", area: 670, pr: 434500, prM: 444500, sub: 108e3, units: 1120, dp: 86900, dpM: 88900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 15, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "CTPR3101C", m: "CTPR3101M", st: "Chhattisgarh", brand: "Tata", kw: 10, kwp: 10.115, ph: "3ph", area: 760, pr: 484500, prM: 494500, sub: 108e3, units: 1260, dp: 96900, dpM: 98900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 17, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "OTPR1024C", m: "OTPR1024M", st: "Odisha", brand: "Tata", kw: 2, kwp: 2.38, ph: "1ph", area: 180, pr: 144500, prM: 154500, sub: 11e4, units: 300, dp: 14450, dpM: 15450, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 4, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "OTPB1024C", m: "OTPB1024M", st: "Odisha", brand: "Tata", kw: 2, kwp: 2.38, ph: "1ph", area: 180, pr: 162500, prM: 172500, sub: 11e4, units: 300, dp: 16250, dpM: 17250, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 4, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years", batready: 1 }, { c: "OTPR1030C", m: "OTPR1030M", st: "Odisha", brand: "Tata", kw: 3, kwp: 2.975, ph: "1ph", area: 220, pr: 184500, prM: 194500, sub: 138e3, units: 370, dp: 18450, dpM: 19450, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 5, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "OTPB1030C", m: "OTPB1030M", st: "Odisha", brand: "Tata", kw: 3, kwp: 2.975, ph: "1ph", area: 220, pr: 202500, prM: 212500, sub: 138e3, units: 370, dp: 20250, dpM: 21250, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years", batready: 1 }, { c: "OTPR1036C", m: "OTPR1036M", st: "Odisha", brand: "Tata", kw: 3, kwp: 3.57, ph: "1ph", area: 270, pr: 195500, prM: 205500, sub: 138e3, units: 450, dp: 19550, dpM: 20550, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 6, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "OTPB1036C", m: "OTPB1036M", st: "Odisha", brand: "Tata", kw: 3, kwp: 3.57, ph: "1ph", area: 270, pr: 213500, prM: 223500, sub: 138e3, units: 450, dp: 21350, dpM: 22350, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 6, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years", batready: 1 }, { c: "OTPR1042C", m: "OTPR1042M", st: "Odisha", brand: "Tata", kw: 3.3, kwp: 4.165, ph: "1ph", area: 310, pr: 229500, prM: 239500, sub: 138e3, units: 520, dp: 45900, dpM: 47900, roi: 8.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 7, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "OTPR1054C", m: "OTPR1054M", st: "Odisha", brand: "Tata", kw: 5, kwp: 5.355, ph: "1ph", area: 400, pr: 289500, prM: 299500, sub: 138e3, units: 670, dp: 57900, dpM: 59900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 9, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "OTPR1060C", m: "OTPR1060M", st: "Odisha", brand: "Tata", kw: 6, kwp: 5.95, ph: "1ph", area: 450, pr: 319500, prM: 329500, sub: 138e3, units: 740, dp: 63900, dpM: 65900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 10, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "OTPR3054C", m: "OTPR3054M", st: "Odisha", brand: "Tata", kw: 5, kwp: 5.355, ph: "3ph", area: 400, pr: 309500, prM: 319500, sub: 138e3, units: 670, dp: 61900, dpM: 63900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 9, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "OTPR3060C", m: "OTPR3060M", st: "Odisha", brand: "Tata", kw: 5, kwp: 5.95, ph: "3ph", area: 450, pr: 329500, prM: 339500, sub: 138e3, units: 740, dp: 65900, dpM: 67900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 10, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "OTPR3089C", m: "OTPR3089M", st: "Odisha", brand: "Tata", kw: 8, kwp: 8.925, ph: "3ph", area: 670, pr: 439500, prM: 449500, sub: 138e3, units: 1120, dp: 87900, dpM: 89900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 15, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "OTPR3101C", m: "OTPR3101M", st: "Odisha", brand: "Tata", kw: 10, kwp: 10.115, ph: "3ph", area: 760, pr: 489500, prM: 499500, sub: 138e3, units: 1260, dp: 97900, dpM: 99900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 17, w: 595, pt: "P-Type Mono PERC", inv: "Solis / GoodWe / Solax / Fox", iw: "8 Years" }, { c: "CWPR1032C", m: "CWPR1032M", st: "Chhattisgarh", brand: "Waaree", kw: 3, kwp: 3.24, ph: "1ph", area: 240, pr: 170500, prM: 180500, sub: 108e3, units: 410, dp: 17050, dpM: 18050, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 6, w: 540, pt: "P-Type Mono PERC", inv: "Polycab / Deye", iw: "8 Years", wi: 5e3 }, { c: "CWPB1032C", m: "CWPB1032M", st: "Chhattisgarh", brand: "Waaree", kw: 3, kwp: 3.24, ph: "1ph", area: 240, pr: 188500, prM: 198500, sub: 108e3, units: 410, dp: 18850, dpM: 19850, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 6, w: 540, pt: "P-Type Mono PERC", inv: "Polycab / Deye", iw: "8 Years", batready: 1 }, { c: "CWTR1030C", m: "CWTR1030M", st: "Chhattisgarh", brand: "Waaree", kw: 3, kwp: 3.025, ph: "1ph", area: 230, pr: 175500, prM: 185500, sub: 108e3, units: 380, dp: 17550, dpM: 18550, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 5, w: 605, pt: "TOPCon", inv: "Polycab / Deye", iw: "8 Years", wi: 5e3 }, { c: "CWTB1030C", m: "CWTB1030M", st: "Chhattisgarh", brand: "Waaree", kw: 3, kwp: 3.025, ph: "1ph", area: 230, pr: 193500, prM: 203500, sub: 108e3, units: 380, dp: 19350, dpM: 20350, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 605, pt: "TOPCon", inv: "Polycab / Deye", iw: "8 Years", batready: 1 }, { c: "CWTR1035C", m: "CWTR1035M", st: "Chhattisgarh", brand: "Waaree", kw: 3, kwp: 3.51, ph: "1ph", area: 260, pr: 185500, prM: 195500, sub: 108e3, units: 440, dp: 18550, dpM: 19550, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 6, w: 585, pt: "TOPCon", inv: "Polycab / Deye", iw: "8 Years", wi: 5e3 }, { c: "CWTB1035C", m: "CWTB1035M", st: "Chhattisgarh", brand: "Waaree", kw: 3, kwp: 3.51, ph: "1ph", area: 260, pr: 203500, prM: 213500, sub: 108e3, units: 440, dp: 20350, dpM: 21350, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 6, w: 585, pt: "TOPCon", inv: "Polycab / Deye", iw: "8 Years", batready: 1 }, { c: "CWPR1049C", m: "CWPR1049M", st: "Chhattisgarh", brand: "Waaree", kw: 5, kwp: 4.86, ph: "1ph", area: 360, pr: 249500, prM: 259500, sub: 108e3, units: 610, dp: 49900, dpM: 51900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 9, w: 540, pt: "P-Type Mono PERC", inv: "Polycab / Deye", iw: "8 Years", wi: 7e3 }, { c: "CWTR1053C", m: "CWTR1053M", st: "Chhattisgarh", brand: "Waaree", kw: 5, kwp: 5.265, ph: "1ph", area: 390, pr: 269500, prM: 279500, sub: 108e3, units: 660, dp: 53900, dpM: 55900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 9, w: 585, pt: "TOPCon", inv: "Polycab / Deye", iw: "8 Years", wi: 7e3 }, { c: "CWPR3049C", m: "CWPR3049M", st: "Chhattisgarh", brand: "Waaree", kw: 5, kwp: 4.86, ph: "3ph", area: 360, pr: 259500, prM: 269500, sub: 108e3, units: 610, dp: 51900, dpM: 53900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 9, w: 540, pt: "P-Type Mono PERC", inv: "Polycab / Deye", iw: "8 Years", wi: 7e3 }, { c: "CWTR3053C", m: "CWTR3053M", st: "Chhattisgarh", brand: "Waaree", kw: 5, kwp: 5.265, ph: "3ph", area: 390, pr: 284500, prM: 294500, sub: 108e3, units: 660, dp: 56900, dpM: 58900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 9, w: 585, pt: "TOPCon", inv: "Polycab / Deye", iw: "8 Years", wi: 7e3 }, { c: "CWTR3061C", m: "CWTR3061M", st: "Chhattisgarh", brand: "Waaree", kw: 6, kwp: 6.05, ph: "3ph", area: 450, pr: 324500, prM: 334500, sub: 108e3, units: 760, dp: 64900, dpM: 66900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 10, w: 605, pt: "TOPCon", inv: "Polycab / Deye", iw: "8 Years", wi: 7500 }, { c: "CWTR3082C", m: "CWTR3082M", st: "Chhattisgarh", brand: "Waaree", kw: 8, kwp: 8.19, ph: "3ph", area: 610, pr: 399500, prM: 409500, sub: 108e3, units: 1020, dp: 79900, dpM: 81900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 14, w: 585, pt: "TOPCon", inv: "Polycab / Deye", iw: "8 Years", wi: 9e3 }, { c: "CWTR3099C", m: "CWTR3099M", st: "Chhattisgarh", brand: "Waaree", kw: 10, kwp: 9.945, ph: "3ph", area: 750, pr: 464500, prM: 474500, sub: 108e3, units: 1240, dp: 92900, dpM: 94900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 17, w: 585, pt: "TOPCon", inv: "Polycab / Deye", iw: "8 Years", wi: 1e4 }, { c: "OWPR1032C", m: "OWPR1032M", st: "Odisha", brand: "Waaree", kw: 3, kwp: 3.24, ph: "1ph", area: 240, pr: 175500, prM: 185500, sub: 138e3, units: 410, dp: 17550, dpM: 18550, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 6, w: 540, pt: "P-Type Mono PERC", inv: "Polycab / Deye", iw: "8 Years", wi: 5e3 }, { c: "OWPB1032C", m: "OWPB1032M", st: "Odisha", brand: "Waaree", kw: 3, kwp: 3.24, ph: "1ph", area: 240, pr: 193500, prM: 203500, sub: 138e3, units: 410, dp: 19350, dpM: 20350, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 6, w: 540, pt: "P-Type Mono PERC", inv: "Polycab / Deye", iw: "8 Years", batready: 1 }, { c: "OWTR1030C", m: "OWTR1030M", st: "Odisha", brand: "Waaree", kw: 3, kwp: 3.025, ph: "1ph", area: 230, pr: 180500, prM: 190500, sub: 138e3, units: 380, dp: 18050, dpM: 19050, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 5, w: 605, pt: "TOPCon", inv: "Polycab / Deye", iw: "8 Years", wi: 5e3 }, { c: "OWTB1030C", m: "OWTB1030M", st: "Odisha", brand: "Waaree", kw: 3, kwp: 3.025, ph: "1ph", area: 230, pr: 198500, prM: 208500, sub: 138e3, units: 380, dp: 19850, dpM: 20850, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 605, pt: "TOPCon", inv: "Polycab / Deye", iw: "8 Years", batready: 1 }, { c: "OWTR1035C", m: "OWTR1035M", st: "Odisha", brand: "Waaree", kw: 3, kwp: 3.51, ph: "1ph", area: 260, pr: 190500, prM: 200500, sub: 138e3, units: 440, dp: 19050, dpM: 20050, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 6, w: 585, pt: "TOPCon", inv: "Polycab / Deye", iw: "8 Years", wi: 5e3 }, { c: "OWTB1035C", m: "OWTB1035M", st: "Odisha", brand: "Waaree", kw: 3, kwp: 3.51, ph: "1ph", area: 260, pr: 208500, prM: 218500, sub: 138e3, units: 440, dp: 20850, dpM: 21850, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 6, w: 585, pt: "TOPCon", inv: "Polycab / Deye", iw: "8 Years", batready: 1 }, { c: "OWPR1049C", m: "OWPR1049M", st: "Odisha", brand: "Waaree", kw: 5, kwp: 4.86, ph: "1ph", area: 360, pr: 254500, prM: 264500, sub: 138e3, units: 610, dp: 50900, dpM: 52900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 9, w: 540, pt: "P-Type Mono PERC", inv: "Polycab / Deye", iw: "8 Years", wi: 7e3 }, { c: "OWTR1053C", m: "OWTR1053M", st: "Odisha", brand: "Waaree", kw: 5, kwp: 5.265, ph: "1ph", area: 390, pr: 274500, prM: 284500, sub: 138e3, units: 660, dp: 54900, dpM: 56900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 9, w: 585, pt: "TOPCon", inv: "Polycab / Deye", iw: "8 Years", wi: 7e3 }, { c: "OWPR3049C", m: "OWPR3049M", st: "Odisha", brand: "Waaree", kw: 5, kwp: 4.86, ph: "3ph", area: 360, pr: 264500, prM: 274500, sub: 138e3, units: 610, dp: 52900, dpM: 54900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 9, w: 540, pt: "P-Type Mono PERC", inv: "Polycab / Deye", iw: "8 Years", wi: 7e3 }, { c: "OWTR3053C", m: "OWTR3053M", st: "Odisha", brand: "Waaree", kw: 5, kwp: 5.265, ph: "3ph", area: 390, pr: 289500, prM: 299500, sub: 138e3, units: 660, dp: 57900, dpM: 59900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 9, w: 585, pt: "TOPCon", inv: "Polycab / Deye", iw: "8 Years", wi: 7e3 }, { c: "OWTR3061C", m: "OWTR3061M", st: "Odisha", brand: "Waaree", kw: 6, kwp: 6.05, ph: "3ph", area: 450, pr: 329500, prM: 339500, sub: 138e3, units: 760, dp: 65900, dpM: 67900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 10, w: 605, pt: "TOPCon", inv: "Polycab / Deye", iw: "8 Years", wi: 7500 }, { c: "OWTR3082C", m: "OWTR3082M", st: "Odisha", brand: "Waaree", kw: 8, kwp: 8.19, ph: "3ph", area: 610, pr: 404500, prM: 414500, sub: 138e3, units: 1020, dp: 80900, dpM: 82900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 14, w: 585, pt: "TOPCon", inv: "Polycab / Deye", iw: "8 Years", wi: 9e3 }, { c: "OWTR3099C", m: "OWTR3099M", st: "Odisha", brand: "Waaree", kw: 10, kwp: 9.945, ph: "3ph", area: 750, pr: 469500, prM: 479500, sub: 138e3, units: 1240, dp: 93900, dpM: 95900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 17, w: 585, pt: "TOPCon", inv: "Polycab / Deye", iw: "8 Years", wi: 1e4 }, { c: "CAPR1032C", m: "CAPR1032M", st: "Chhattisgarh", brand: "Adani", kw: 3, kwp: 3.24, ph: "1ph", area: 240, pr: 175500, prM: 185500, sub: 108e3, units: 410, dp: 17550, dpM: 18550, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 6, w: 540, pt: "P-Type Mono PERC", inv: "Polycab", iw: "8 Years" }, { c: "CAPB1032C", m: "CAPB1032M", st: "Chhattisgarh", brand: "Adani", kw: 3, kwp: 3.24, ph: "1ph", area: 240, pr: 193500, prM: 203500, sub: 108e3, units: 410, dp: 19350, dpM: 20350, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 6, w: 540, pt: "P-Type Mono PERC", inv: "Polycab", iw: "8 Years", batready: 1 }, { c: "CATR1030C", m: "CATR1030M", st: "Chhattisgarh", brand: "Adani", kw: 3, kwp: 3.025, ph: "1ph", area: 230, pr: 175500, prM: 185500, sub: 108e3, units: 380, dp: 17550, dpM: 18550, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 5, w: 605, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "CATB1030C", m: "CATB1030M", st: "Chhattisgarh", brand: "Adani", kw: 3, kwp: 3.025, ph: "1ph", area: 230, pr: 193500, prM: 203500, sub: 108e3, units: 380, dp: 19350, dpM: 20350, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 605, pt: "TOPCon", inv: "Polycab", iw: "8 Years", batready: 1 }, { c: "CAPR1049C", m: "CAPR1049M", st: "Chhattisgarh", brand: "Adani", kw: 5, kwp: 4.86, ph: "1ph", area: 360, pr: 259500, prM: 269500, sub: 108e3, units: 610, dp: 51900, dpM: 53900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 9, w: 540, pt: "P-Type Mono PERC", inv: "Polycab", iw: "8 Years" }, { c: "CATR1048C", m: "CATR1048M", st: "Chhattisgarh", brand: "Adani", kw: 5, kwp: 4.84, ph: "1ph", area: 360, pr: 264500, prM: 274500, sub: 108e3, units: 610, dp: 52900, dpM: 54900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 8, w: 605, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "CAPR3049C", m: "CAPR3049M", st: "Chhattisgarh", brand: "Adani", kw: 5, kwp: 4.86, ph: "3ph", area: 360, pr: 274500, prM: 284500, sub: 108e3, units: 610, dp: 54900, dpM: 56900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 9, w: 540, pt: "P-Type Mono PERC", inv: "Polycab", iw: "8 Years" }, { c: "CATR3048C", m: "CATR3048M", st: "Chhattisgarh", brand: "Adani", kw: 5, kwp: 4.84, ph: "3ph", area: 360, pr: 279500, prM: 289500, sub: 108e3, units: 610, dp: 55900, dpM: 57900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 8, w: 605, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "CATR3061C", m: "CATR3061M", st: "Chhattisgarh", brand: "Adani", kw: 6, kwp: 6.05, ph: "3ph", area: 450, pr: 329500, prM: 339500, sub: 108e3, units: 760, dp: 65900, dpM: 67900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 10, w: 605, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "CATR3079C", m: "CATR3079M", st: "Chhattisgarh", brand: "Adani", kw: 8, kwp: 7.865, ph: "3ph", area: 590, pr: 399500, prM: 409500, sub: 108e3, units: 980, dp: 79900, dpM: 81900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 13, w: 605, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "CATR3097C", m: "CATR3097M", st: "Chhattisgarh", brand: "Adani", kw: 10, kwp: 9.68, ph: "3ph", area: 730, pr: 469500, prM: 479500, sub: 108e3, units: 1210, dp: 93900, dpM: 95900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 16, w: 605, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "OAPR1032C", m: "OAPR1032M", st: "Odisha", brand: "Adani", kw: 3, kwp: 3.24, ph: "1ph", area: 240, pr: 180500, prM: 190500, sub: 138e3, units: 410, dp: 18050, dpM: 19050, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 6, w: 540, pt: "P-Type Mono PERC", inv: "Polycab", iw: "8 Years" }, { c: "OAPB1032C", m: "OAPB1032M", st: "Odisha", brand: "Adani", kw: 3, kwp: 3.24, ph: "1ph", area: 240, pr: 198500, prM: 208500, sub: 138e3, units: 410, dp: 19850, dpM: 20850, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 6, w: 540, pt: "P-Type Mono PERC", inv: "Polycab", iw: "8 Years", batready: 1 }, { c: "OATR1030C", m: "OATR1030M", st: "Odisha", brand: "Adani", kw: 3, kwp: 3.025, ph: "1ph", area: 230, pr: 180500, prM: 190500, sub: 138e3, units: 380, dp: 18050, dpM: 19050, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 5, w: 605, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "OATB1030C", m: "OATB1030M", st: "Odisha", brand: "Adani", kw: 3, kwp: 3.025, ph: "1ph", area: 230, pr: 198500, prM: 208500, sub: 138e3, units: 380, dp: 19850, dpM: 20850, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 605, pt: "TOPCon", inv: "Polycab", iw: "8 Years", batready: 1 }, { c: "OAPR1049C", m: "OAPR1049M", st: "Odisha", brand: "Adani", kw: 5, kwp: 4.86, ph: "1ph", area: 360, pr: 264500, prM: 274500, sub: 138e3, units: 610, dp: 52900, dpM: 54900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 9, w: 540, pt: "P-Type Mono PERC", inv: "Polycab", iw: "8 Years" }, { c: "OATR1048C", m: "OATR1048M", st: "Odisha", brand: "Adani", kw: 5, kwp: 4.84, ph: "1ph", area: 360, pr: 269500, prM: 279500, sub: 138e3, units: 610, dp: 53900, dpM: 55900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 8, w: 605, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "OAPR3049C", m: "OAPR3049M", st: "Odisha", brand: "Adani", kw: 5, kwp: 4.86, ph: "3ph", area: 360, pr: 279500, prM: 289500, sub: 138e3, units: 610, dp: 55900, dpM: 57900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 9, w: 540, pt: "P-Type Mono PERC", inv: "Polycab", iw: "8 Years" }, { c: "OATR3048C", m: "OATR3048M", st: "Odisha", brand: "Adani", kw: 5, kwp: 4.84, ph: "3ph", area: 360, pr: 284500, prM: 294500, sub: 138e3, units: 610, dp: 56900, dpM: 58900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 8, w: 605, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "OATR3061C", m: "OATR3061M", st: "Odisha", brand: "Adani", kw: 6, kwp: 6.05, ph: "3ph", area: 450, pr: 334500, prM: 344500, sub: 138e3, units: 760, dp: 66900, dpM: 68900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 10, w: 605, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "OATR3079C", m: "OATR3079M", st: "Odisha", brand: "Adani", kw: 8, kwp: 7.865, ph: "3ph", area: 590, pr: 404500, prM: 414500, sub: 138e3, units: 980, dp: 80900, dpM: 82900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 13, w: 605, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "OATR3097C", m: "OATR3097M", st: "Odisha", brand: "Adani", kw: 10, kwp: 9.68, ph: "3ph", area: 730, pr: 474500, prM: 484500, sub: 138e3, units: 1210, dp: 94900, dpM: 96900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 16, w: 605, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "CPTR1030C", m: "CPTR1030M", st: "Chhattisgarh", brand: "Premier", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 170500, prM: 180500, sub: 108e3, units: 380, dp: 17050, dpM: 18050, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 5, w: 600, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "CPTB1030C", m: "CPTB1030M", st: "Chhattisgarh", brand: "Premier", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 188500, prM: 198500, sub: 108e3, units: 380, dp: 18850, dpM: 19850, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 600, pt: "TOPCon", inv: "Polycab", iw: "8 Years", batready: 1 }, { c: "CPTR1048C", m: "CPTR1048M", st: "Chhattisgarh", brand: "Premier", kw: 5, kwp: 4.8, ph: "1ph", area: 360, pr: 244500, prM: 254500, sub: 108e3, units: 600, dp: 48900, dpM: 50900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 8, w: 600, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "CPTR3048C", m: "CPTR3048M", st: "Chhattisgarh", brand: "Premier", kw: 5, kwp: 4.8, ph: "3ph", area: 360, pr: 259500, prM: 269500, sub: 108e3, units: 600, dp: 51900, dpM: 53900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 8, w: 600, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "CPTR3060C", m: "CPTR3060M", st: "Chhattisgarh", brand: "Premier", kw: 6, kwp: 6, ph: "3ph", area: 450, pr: 304500, prM: 314500, sub: 108e3, units: 750, dp: 60900, dpM: 62900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 10, w: 600, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "CPTR3078C", m: "CPTR3078M", st: "Chhattisgarh", brand: "Premier", kw: 8, kwp: 7.8, ph: "3ph", area: 590, pr: 364500, prM: 374500, sub: 108e3, units: 980, dp: 72900, dpM: 74900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 13, w: 600, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "CPTR3096C", m: "CPTR3096M", st: "Chhattisgarh", brand: "Premier", kw: 10, kwp: 9.6, ph: "3ph", area: 720, pr: 424500, prM: 434500, sub: 108e3, units: 1200, dp: 84900, dpM: 86900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 16, w: 600, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "OPTR1030C", m: "OPTR1030M", st: "Odisha", brand: "Premier", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 175500, prM: 185500, sub: 138e3, units: 380, dp: 17550, dpM: 18550, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 5, w: 600, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "OPTB1030C", m: "OPTB1030M", st: "Odisha", brand: "Premier", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 193500, prM: 203500, sub: 138e3, units: 380, dp: 19350, dpM: 20350, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 600, pt: "TOPCon", inv: "Polycab", iw: "8 Years", batready: 1 }, { c: "OPTR1048C", m: "OPTR1048M", st: "Odisha", brand: "Premier", kw: 5, kwp: 4.8, ph: "1ph", area: 360, pr: 249500, prM: 259500, sub: 138e3, units: 600, dp: 49900, dpM: 51900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 8, w: 600, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "OPTR3048C", m: "OPTR3048M", st: "Odisha", brand: "Premier", kw: 5, kwp: 4.8, ph: "3ph", area: 360, pr: 264500, prM: 274500, sub: 138e3, units: 600, dp: 52900, dpM: 54900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 8, w: 600, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "OPTR3060C", m: "OPTR3060M", st: "Odisha", brand: "Premier", kw: 6, kwp: 6, ph: "3ph", area: 450, pr: 309500, prM: 319500, sub: 138e3, units: 750, dp: 61900, dpM: 63900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 10, w: 600, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "OPTR3078C", m: "OPTR3078M", st: "Odisha", brand: "Premier", kw: 8, kwp: 7.8, ph: "3ph", area: 590, pr: 369500, prM: 379500, sub: 138e3, units: 980, dp: 73900, dpM: 75900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 13, w: 600, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "OPTR3096C", m: "OPTR3096M", st: "Odisha", brand: "Premier", kw: 10, kwp: 9.6, ph: "3ph", area: 720, pr: 429500, prM: 439500, sub: 138e3, units: 1200, dp: 85900, dpM: 87900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 16, w: 600, pt: "TOPCon", inv: "Polycab", iw: "8 Years" }, { c: "CJMR1020C", m: "CJMR1020M", st: "Chhattisgarh", brand: "Tejas", kw: 2, kwp: 2, ph: "1ph", area: 150, pr: 99500, prM: 109500, sub: 9e4, units: 250, dp: 9950, dpM: 10950, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 4, w: 500, pt: "Monofacial", inv: "Deye / reputed make", iw: "8 Years" }, { c: "CJMB1020C", m: "CJMB1020M", st: "Chhattisgarh", brand: "Tejas", kw: 2, kwp: 2, ph: "1ph", area: 150, pr: 117500, prM: 127500, sub: 9e4, units: 250, dp: 11750, dpM: 12750, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 4, w: 500, pt: "Monofacial", inv: "Deye / reputed make", iw: "8 Years", batready: 1 }, { c: "CJMR1030C", m: "CJMR1030M", st: "Chhattisgarh", brand: "Tejas", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 157999, prM: 167999, sub: 108e3, units: 380, dp: 15800, dpM: 16800, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 6, w: 500, pt: "Monofacial", inv: "Deye / reputed make", iw: "8 Years" }, { c: "CJMB1030C", m: "CJMB1030M", st: "Chhattisgarh", brand: "Tejas", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 175999, prM: 185999, sub: 108e3, units: 380, dp: 17600, dpM: 18600, roi: 6.5, cu: 8e3, ht: 5e3, cat: "On-Grid + Battery", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 6, w: 500, pt: "Monofacial", inv: "Deye / reputed make", iw: "8 Years", batready: 1 }, { c: "CJMR1050C", m: "CJMR1050M", st: "Chhattisgarh", brand: "Tejas", kw: 5, kwp: 5, ph: "1ph", area: 380, pr: 239500, prM: 249500, sub: 108e3, units: 630, dp: 47900, dpM: 49900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 10, w: 500, pt: "Monofacial", inv: "Deye / reputed make", iw: "8 Years" }, { c: "CJMR3050C", m: "CJMR3050M", st: "Chhattisgarh", brand: "Tejas", kw: 5, kwp: 5, ph: "3ph", area: 380, pr: 254500, prM: 264500, sub: 108e3, units: 630, dp: 50900, dpM: 52900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 10, w: 500, pt: "Monofacial", inv: "Deye / reputed make", iw: "8 Years" }, { c: "CJMR3080C", m: "CJMR3080M", st: "Chhattisgarh", brand: "Tejas", kw: 8, kwp: 8, ph: "3ph", area: 600, pr: 354500, prM: 364500, sub: 108e3, units: 1e3, dp: 70900, dpM: 72900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 16, w: 500, pt: "Monofacial", inv: "Deye / reputed make", iw: "8 Years" }, { c: "CJMR3100C", m: "CJMR3100M", st: "Chhattisgarh", brand: "Tejas", kw: 10, kwp: 10, ph: "3ph", area: 750, pr: 419500, prM: 429500, sub: 108e3, units: 1250, dp: 83900, dpM: 85900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 20, w: 500, pt: "Monofacial", inv: "Deye / reputed make", iw: "8 Years" }, { c: "OJMR1050C", m: "OJMR1050M", st: "Odisha", brand: "Tejas", kw: 5, kwp: 5, ph: "1ph", area: 380, pr: 244500, prM: 254500, sub: 138e3, units: 630, dp: 48900, dpM: 50900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 10, w: 500, pt: "Monofacial", inv: "Deye / reputed make", iw: "8 Years" }, { c: "OJMR3050C", m: "OJMR3050M", st: "Odisha", brand: "Tejas", kw: 5, kwp: 5, ph: "3ph", area: 380, pr: 259500, prM: 269500, sub: 138e3, units: 630, dp: 51900, dpM: 53900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 10, w: 500, pt: "Monofacial", inv: "Deye / reputed make", iw: "8 Years" }, { c: "OJMR3080C", m: "OJMR3080M", st: "Odisha", brand: "Tejas", kw: 8, kwp: 8, ph: "3ph", area: 600, pr: 359500, prM: 369500, sub: 138e3, units: 1e3, dp: 71900, dpM: 73900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 16, w: 500, pt: "Monofacial", inv: "Deye / reputed make", iw: "8 Years" }, { c: "OJMR3100C", m: "OJMR3100M", st: "Odisha", brand: "Tejas", kw: 10, kwp: 10, ph: "3ph", area: 750, pr: 424500, prM: 434500, sub: 138e3, units: 1250, dp: 84900, dpM: 86900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "On-Grid", sys: "On-Grid", seg: "Domestic", dcr: "DCR", n: 20, w: 500, pt: "Monofacial", inv: "Deye / reputed make", iw: "8 Years" }, { c: "CUPD1030C-24V150", m: "CUPD1030M-24V150", st: "Chhattisgarh", brand: "UTL", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 219500, prM: 229500, sub: 108e3, units: 380, dp: 43900, dpM: 45900, roi: 6.5, cu: 8e3, ht: 5e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 600, ptxt: "5 \xD7 600 Wp or 6 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL Sigma 3 kW hybrid, 24V", iw: "5 Years", bat: "2 \xD7 12V 150Ah Lead Acid (24V)", bkwh: 3.6, bwar: "30+30 months", bhrs: 1.6, bmax: 3, li: 0, bn: 2, bv: 12, bah: 150 }, { c: "CUPD1030C-24V200", m: "CUPD1030M-24V200", st: "Chhattisgarh", brand: "UTL", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 224500, prM: 234500, sub: 108e3, units: 380, dp: 44900, dpM: 46900, roi: 6.5, cu: 8e3, ht: 5e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 600, ptxt: "5 \xD7 600 Wp or 6 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL Sigma 3 kW hybrid, 24V", iw: "5 Years", bat: "2 \xD7 12V 200Ah Lead Acid (24V)", bkwh: 4.8, bwar: "36+24 months", bhrs: 2.2, bmax: 3, li: 0, bn: 2, bv: 12, bah: 200 }, { c: "CUPD1030C-48V150", m: "CUPD1030M-48V150", st: "Chhattisgarh", brand: "UTL", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 239500, prM: 249500, sub: 108e3, units: 380, dp: 47900, dpM: 49900, roi: 6.5, cu: 8e3, ht: 5e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 600, ptxt: "5 \xD7 600 Wp or 6 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL Sigma 3 kW hybrid, 48V", iw: "5 Years", bat: "4 \xD7 12V 150Ah Lead Acid (48V)", bkwh: 7.2, bwar: "30+30 months", bhrs: 3.2, bmax: 3, li: 0, bn: 4, bv: 12, bah: 150 }, { c: "CUPD1030C-48V200", m: "CUPD1030M-48V200", st: "Chhattisgarh", brand: "UTL", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 254500, prM: 264500, sub: 108e3, units: 380, dp: 50900, dpM: 52900, roi: 6.5, cu: 8e3, ht: 5e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 600, ptxt: "5 \xD7 600 Wp or 6 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL Sigma 3 kW hybrid, 48V", iw: "5 Years", bat: "4 \xD7 12V 200Ah Lead Acid (48V)", bkwh: 9.6, bwar: "36+24 months", bhrs: 4.3, bmax: 3, li: 0, bn: 4, bv: 12, bah: 200 }, { c: "CUPD1050C-48V150", m: "CUPD1050M-48V150", st: "Chhattisgarh", brand: "UTL", kw: 5, kwp: 5, ph: "1ph", area: 380, pr: 334500, prM: 344500, sub: 108e3, units: 630, dp: 66900, dpM: 68900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 10, w: 500, ptxt: "10 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL Sigma 5 kW hybrid, 48V", iw: "5 Years", bat: "4 \xD7 12V 150Ah Lead Acid (48V)", bkwh: 7.2, bwar: "30+30 months", bhrs: 3.2, bmax: 5, li: 0, bn: 4, bv: 12, bah: 150 }, { c: "CUPD1100C-120V150", m: "CUPD1100M-120V150", st: "Chhattisgarh", brand: "UTL", kw: 10, kwp: 10, ph: "1ph", area: 750, pr: 639500, prM: 649500, sub: 108e3, units: 1250, dp: 127900, dpM: 129900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 20, w: 500, ptxt: "20 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL 10 kW 1ph hybrid, 120V", iw: "5 Years", bat: "10 \xD7 12V 150Ah Lead Acid (120V)", bkwh: 18, bwar: "30+30 months", bhrs: 8.1, bmax: 10, li: 0, bn: 10, bv: 12, bah: 150 }, { c: "CUPD3100C-120V150", m: "CUPD3100M-120V150", st: "Chhattisgarh", brand: "UTL", kw: 10, kwp: 10, ph: "3ph", area: 750, pr: 719500, prM: 729500, sub: 108e3, units: 1250, dp: 143900, dpM: 145900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 20, w: 500, ptxt: "20 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL 10 kW 3ph hybrid, 120V", iw: "5 Years", bat: "10 \xD7 12V 150Ah Lead Acid (120V)", bkwh: 18, bwar: "30+30 months", bhrs: 8.1, bmax: 10, li: 0, bn: 10, bv: 12, bah: 150 }, { c: "OUPD1030C-24V150", m: "OUPD1030M-24V150", st: "Odisha", brand: "UTL", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 224500, prM: 234500, sub: 138e3, units: 380, dp: 44900, dpM: 46900, roi: 6.5, cu: 8e3, ht: 5e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 600, ptxt: "5 \xD7 600 Wp or 6 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL Sigma 3 kW hybrid, 24V", iw: "5 Years", bat: "2 \xD7 12V 150Ah Lead Acid (24V)", bkwh: 3.6, bwar: "30+30 months", bhrs: 1.6, bmax: 3, li: 0, bn: 2, bv: 12, bah: 150 }, { c: "OUPD1030C-24V200", m: "OUPD1030M-24V200", st: "Odisha", brand: "UTL", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 229500, prM: 239500, sub: 138e3, units: 380, dp: 45900, dpM: 47900, roi: 6.5, cu: 8e3, ht: 5e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 600, ptxt: "5 \xD7 600 Wp or 6 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL Sigma 3 kW hybrid, 24V", iw: "5 Years", bat: "2 \xD7 12V 200Ah Lead Acid (24V)", bkwh: 4.8, bwar: "36+24 months", bhrs: 2.2, bmax: 3, li: 0, bn: 2, bv: 12, bah: 200 }, { c: "OUPD1030C-48V150", m: "OUPD1030M-48V150", st: "Odisha", brand: "UTL", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 244500, prM: 254500, sub: 138e3, units: 380, dp: 48900, dpM: 50900, roi: 6.5, cu: 8e3, ht: 5e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 600, ptxt: "5 \xD7 600 Wp or 6 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL Sigma 3 kW hybrid, 48V", iw: "5 Years", bat: "4 \xD7 12V 150Ah Lead Acid (48V)", bkwh: 7.2, bwar: "30+30 months", bhrs: 3.2, bmax: 3, li: 0, bn: 4, bv: 12, bah: 150 }, { c: "OUPD1030C-48V200", m: "OUPD1030M-48V200", st: "Odisha", brand: "UTL", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 259500, prM: 269500, sub: 138e3, units: 380, dp: 51900, dpM: 53900, roi: 6.5, cu: 8e3, ht: 5e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 600, ptxt: "5 \xD7 600 Wp or 6 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL Sigma 3 kW hybrid, 48V", iw: "5 Years", bat: "4 \xD7 12V 200Ah Lead Acid (48V)", bkwh: 9.6, bwar: "36+24 months", bhrs: 4.3, bmax: 3, li: 0, bn: 4, bv: 12, bah: 200 }, { c: "OUPD1050C-48V150", m: "OUPD1050M-48V150", st: "Odisha", brand: "UTL", kw: 5, kwp: 5, ph: "1ph", area: 380, pr: 339500, prM: 349500, sub: 138e3, units: 630, dp: 67900, dpM: 69900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 10, w: 500, ptxt: "10 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL Sigma 5 kW hybrid, 48V", iw: "5 Years", bat: "4 \xD7 12V 150Ah Lead Acid (48V)", bkwh: 7.2, bwar: "30+30 months", bhrs: 3.2, bmax: 5, li: 0, bn: 4, bv: 12, bah: 150 }, { c: "OUPD1100C-120V150", m: "OUPD1100M-120V150", st: "Odisha", brand: "UTL", kw: 10, kwp: 10, ph: "1ph", area: 750, pr: 644500, prM: 654500, sub: 138e3, units: 1250, dp: 128900, dpM: 130900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 20, w: 500, ptxt: "20 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL 10 kW 1ph hybrid, 120V", iw: "5 Years", bat: "10 \xD7 12V 150Ah Lead Acid (120V)", bkwh: 18, bwar: "30+30 months", bhrs: 8.1, bmax: 10, li: 0, bn: 10, bv: 12, bah: 150 }, { c: "OUPD3100C-120V150", m: "OUPD3100M-120V150", st: "Odisha", brand: "UTL", kw: 10, kwp: 10, ph: "3ph", area: 750, pr: 724500, prM: 734500, sub: 138e3, units: 1250, dp: 144900, dpM: 146900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 20, w: 500, ptxt: "20 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL 10 kW 3ph hybrid, 120V", iw: "5 Years", bat: "10 \xD7 12V 150Ah Lead Acid (120V)", bkwh: 18, bwar: "30+30 months", bhrs: 8.1, bmax: 10, li: 0, bn: 10, bv: 12, bah: 150 }, { c: "CUPL1030C-24V100", m: "CUPL1030M-24V100", st: "Chhattisgarh", brand: "UTL", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 229500, prM: 239500, sub: 108e3, units: 380, dp: 45900, dpM: 47900, roi: 6.5, cu: 8e3, ht: 5e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 600, ptxt: "5 \xD7 600 Wp or 6 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL Sigma 3 kW hybrid, 24V", iw: "5 Years", bat: "1 \xD7 25.6V 100Ah Lithium", bkwh: 2.56, bwar: "60 months", bhrs: 2.1, bmax: 2.5, li: 1, bn: 1, bv: 25.6, bah: 100 }, { c: "CUPL1030C-48V100", m: "CUPL1030M-48V100", st: "Chhattisgarh", brand: "UTL", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 249500, prM: 259500, sub: 108e3, units: 380, dp: 49900, dpM: 51900, roi: 6.5, cu: 8e3, ht: 5e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 600, ptxt: "5 \xD7 600 Wp or 6 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL Sigma 3 kW hybrid, 48V", iw: "5 Years", bat: "1 \xD7 48V 100Ah Lithium", bkwh: 4.8, bwar: "60 months", bhrs: 3.9, bmax: 3, li: 1, bn: 1, bv: 48, bah: 100 }, { c: "CUPL1050C-48V100", m: "CUPL1050M-48V100", st: "Chhattisgarh", brand: "UTL", kw: 5, kwp: 5, ph: "1ph", area: 380, pr: 344500, prM: 354500, sub: 108e3, units: 630, dp: 68900, dpM: 70900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 10, w: 500, ptxt: "10 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL Sigma 5 kW hybrid, 48V", iw: "5 Years", bat: "1 \xD7 48V 100Ah Lithium", bkwh: 4.8, bwar: "60 months", bhrs: 3.9, bmax: 4.8, li: 1, bn: 1, bv: 48, bah: 100 }, { c: "OUPL1030C-24V100", m: "OUPL1030M-24V100", st: "Odisha", brand: "UTL", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 234500, prM: 244500, sub: 138e3, units: 380, dp: 46900, dpM: 48900, roi: 6.5, cu: 8e3, ht: 5e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 600, ptxt: "5 \xD7 600 Wp or 6 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL Sigma 3 kW hybrid, 24V", iw: "5 Years", bat: "1 \xD7 25.6V 100Ah Lithium", bkwh: 2.56, bwar: "60 months", bhrs: 2.1, bmax: 2.5, li: 1, bn: 1, bv: 25.6, bah: 100 }, { c: "OUPL1030C-48V100", m: "OUPL1030M-48V100", st: "Odisha", brand: "UTL", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 254500, prM: 264500, sub: 138e3, units: 380, dp: 50900, dpM: 52900, roi: 6.5, cu: 8e3, ht: 5e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 600, ptxt: "5 \xD7 600 Wp or 6 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL Sigma 3 kW hybrid, 48V", iw: "5 Years", bat: "1 \xD7 48V 100Ah Lithium", bkwh: 4.8, bwar: "60 months", bhrs: 3.9, bmax: 3, li: 1, bn: 1, bv: 48, bah: 100 }, { c: "OUPL1050C-48V100", m: "OUPL1050M-48V100", st: "Odisha", brand: "UTL", kw: 5, kwp: 5, ph: "1ph", area: 380, pr: 349500, prM: 359500, sub: 138e3, units: 630, dp: 69900, dpM: 71900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 10, w: 500, ptxt: "10 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "UTL Sigma 5 kW hybrid, 48V", iw: "5 Years", bat: "1 \xD7 48V 100Ah Lithium", bkwh: 4.8, bwar: "60 months", bhrs: 3.9, bmax: 4.8, li: 1, bn: 1, bv: 48, bah: 100 }, { c: "CMPL1030C-48V100", m: "CMPL1030M-48V100", st: "Chhattisgarh", brand: "Microtek", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 279500, prM: 289500, sub: 108e3, units: 380, dp: 55900, dpM: 57900, roi: 6.5, cu: 8e3, ht: 5e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 600, ptxt: "5 \xD7 600 Wp or 6 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "Microtek 3 kW hybrid, 48V", iw: "5 Years", bat: "1 \xD7 51.2V 100Ah Lithium (Microtek)", bkwh: 5.12, bwar: "5 years", bhrs: 4.1, bmax: 3, li: 1, bn: 1, bv: 51.2, bah: 100 }, { c: "CMPL1050C-48V100", m: "CMPL1050M-48V100", st: "Chhattisgarh", brand: "Microtek", kw: 5, kwp: 5, ph: "1ph", area: 380, pr: 399500, prM: 409500, sub: 108e3, units: 630, dp: 79900, dpM: 81900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 10, w: 500, ptxt: "10 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "Microtek 5 kW hybrid, 48V", iw: "5 Years", bat: "1 \xD7 51.2V 100Ah Lithium (Microtek)", bkwh: 5.12, bwar: "5 years", bhrs: 4.1, bmax: 5, li: 1, bn: 1, bv: 51.2, bah: 100 }, { c: "CMPL1060C-48V100", m: "CMPL1060M-48V100", st: "Chhattisgarh", brand: "Microtek", kw: 6, kwp: 6, ph: "1ph", area: 450, pr: 449500, prM: 459500, sub: 108e3, units: 750, dp: 89900, dpM: 91900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 12, w: 500, ptxt: "12 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "Microtek 6 kW hybrid, 48V", iw: "5 Years", bat: "1 \xD7 51.2V 100Ah Lithium (Microtek)", bkwh: 5.12, bwar: "5 years", bhrs: 4.1, bmax: 5.1, li: 1, bn: 1, bv: 51.2, bah: 100 }, { c: "CMPL1080C-48V100x2", m: "CMPL1080M-48V100x2", st: "Chhattisgarh", brand: "Microtek", kw: 8, kwp: 8, ph: "1ph", area: 600, pr: 624500, prM: 634500, sub: 108e3, units: 1e3, dp: 124900, dpM: 126900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 16, w: 500, ptxt: "16 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "Microtek 8 kW 1ph hybrid, 48V", iw: "5 Years", bat: "2 \xD7 51.2V 100Ah Lithium (Microtek) in parallel (51.2V 200Ah)", bkwh: 10.24, bwar: "5 years", bhrs: 8.3, bmax: 8, li: 1, bn: 2, bv: 51.2, bah: 100 }, { c: "CMPL1100C-48V100", m: "CMPL1100M-48V100", st: "Chhattisgarh", brand: "Microtek", kw: 10, kwp: 10, ph: "1ph", area: 750, pr: 649500, prM: 659500, sub: 108e3, units: 1250, dp: 129900, dpM: 131900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 20, w: 500, ptxt: "20 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "Microtek 10 kW 1ph hybrid, 48V", iw: "5 Years", bat: "1 \xD7 51.2V 100Ah Lithium (Microtek)", bkwh: 5.12, bwar: "5 years", bhrs: 4.1, bmax: 5.1, li: 1, bn: 1, bv: 51.2, bah: 100 }, { c: "CMPL1100C-48V100x2", m: "CMPL1100M-48V100x2", st: "Chhattisgarh", brand: "Microtek", kw: 10, kwp: 10, ph: "1ph", area: 750, pr: 719500, prM: 729500, sub: 108e3, units: 1250, dp: 143900, dpM: 145900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 20, w: 500, ptxt: "20 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "Microtek 10 kW 1ph hybrid, 48V", iw: "5 Years", bat: "2 \xD7 51.2V 100Ah Lithium (Microtek) in parallel (51.2V 200Ah)", bkwh: 10.24, bwar: "5 years", bhrs: 8.3, bmax: 10, li: 1, bn: 2, bv: 51.2, bah: 100 }, { c: "CMPL3080C-48V100x2", m: "CMPL3080M-48V100x2", st: "Chhattisgarh", brand: "Microtek", kw: 8, kwp: 8, ph: "3ph", area: 600, pr: 679500, prM: 689500, sub: 108e3, units: 1e3, dp: 135900, dpM: 137900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 16, w: 500, ptxt: "16 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "Microtek 8 kW 3ph hybrid, 48V", iw: "5 Years", bat: "2 \xD7 51.2V 100Ah Lithium (Microtek) in parallel (51.2V 200Ah)", bkwh: 10.24, bwar: "5 years", bhrs: 8.3, bmax: 8, li: 1, bn: 2, bv: 51.2, bah: 100 }, { c: "CMPL3100C-48V100", m: "CMPL3100M-48V100", st: "Chhattisgarh", brand: "Microtek", kw: 10, kwp: 10, ph: "3ph", area: 750, pr: 684500, prM: 694500, sub: 108e3, units: 1250, dp: 136900, dpM: 138900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 20, w: 500, ptxt: "20 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "Microtek 10 kW 3ph hybrid, 48V", iw: "5 Years", bat: "1 \xD7 51.2V 100Ah Lithium (Microtek)", bkwh: 5.12, bwar: "5 years", bhrs: 4.1, bmax: 5.1, li: 1, bn: 1, bv: 51.2, bah: 100 }, { c: "CMPL3100C-48V100x2", m: "CMPL3100M-48V100x2", st: "Chhattisgarh", brand: "Microtek", kw: 10, kwp: 10, ph: "3ph", area: 750, pr: 759500, prM: 769500, sub: 108e3, units: 1250, dp: 151900, dpM: 153900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 20, w: 500, ptxt: "20 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "Microtek 10 kW 3ph hybrid, 48V", iw: "5 Years", bat: "2 \xD7 51.2V 100Ah Lithium (Microtek) in parallel (51.2V 200Ah)", bkwh: 10.24, bwar: "5 years", bhrs: 8.3, bmax: 10, li: 1, bn: 2, bv: 51.2, bah: 100 }, { c: "OMPL1030C-48V100", m: "OMPL1030M-48V100", st: "Odisha", brand: "Microtek", kw: 3, kwp: 3, ph: "1ph", area: 230, pr: 284500, prM: 294500, sub: 138e3, units: 380, dp: 56900, dpM: 58900, roi: 6.5, cu: 8e3, ht: 5e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 5, w: 600, ptxt: "5 \xD7 600 Wp or 6 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "Microtek 3 kW hybrid, 48V", iw: "5 Years", bat: "1 \xD7 51.2V 100Ah Lithium (Microtek)", bkwh: 5.12, bwar: "5 years", bhrs: 4.1, bmax: 3, li: 1, bn: 1, bv: 51.2, bah: 100 }, { c: "OMPL1050C-48V100", m: "OMPL1050M-48V100", st: "Odisha", brand: "Microtek", kw: 5, kwp: 5, ph: "1ph", area: 380, pr: 404500, prM: 414500, sub: 138e3, units: 630, dp: 80900, dpM: 82900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 10, w: 500, ptxt: "10 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "Microtek 5 kW hybrid, 48V", iw: "5 Years", bat: "1 \xD7 51.2V 100Ah Lithium (Microtek)", bkwh: 5.12, bwar: "5 years", bhrs: 4.1, bmax: 5, li: 1, bn: 1, bv: 51.2, bah: 100 }, { c: "OMPL1060C-48V100", m: "OMPL1060M-48V100", st: "Odisha", brand: "Microtek", kw: 6, kwp: 6, ph: "1ph", area: 450, pr: 454500, prM: 464500, sub: 138e3, units: 750, dp: 90900, dpM: 92900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 12, w: 500, ptxt: "12 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "Microtek 6 kW hybrid, 48V", iw: "5 Years", bat: "1 \xD7 51.2V 100Ah Lithium (Microtek)", bkwh: 5.12, bwar: "5 years", bhrs: 4.1, bmax: 5.1, li: 1, bn: 1, bv: 51.2, bah: 100 }, { c: "OMPL1080C-48V100x2", m: "OMPL1080M-48V100x2", st: "Odisha", brand: "Microtek", kw: 8, kwp: 8, ph: "1ph", area: 600, pr: 629500, prM: 639500, sub: 138e3, units: 1e3, dp: 125900, dpM: 127900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 16, w: 500, ptxt: "16 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "Microtek 8 kW 1ph hybrid, 48V", iw: "5 Years", bat: "2 \xD7 51.2V 100Ah Lithium (Microtek) in parallel (51.2V 200Ah)", bkwh: 10.24, bwar: "5 years", bhrs: 8.3, bmax: 8, li: 1, bn: 2, bv: 51.2, bah: 100 }, { c: "OMPL1100C-48V100", m: "OMPL1100M-48V100", st: "Odisha", brand: "Microtek", kw: 10, kwp: 10, ph: "1ph", area: 750, pr: 654500, prM: 664500, sub: 138e3, units: 1250, dp: 130900, dpM: 132900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 20, w: 500, ptxt: "20 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "Microtek 10 kW 1ph hybrid, 48V", iw: "5 Years", bat: "1 \xD7 51.2V 100Ah Lithium (Microtek)", bkwh: 5.12, bwar: "5 years", bhrs: 4.1, bmax: 5.1, li: 1, bn: 1, bv: 51.2, bah: 100 }, { c: "OMPL1100C-48V100x2", m: "OMPL1100M-48V100x2", st: "Odisha", brand: "Microtek", kw: 10, kwp: 10, ph: "1ph", area: 750, pr: 724500, prM: 734500, sub: 138e3, units: 1250, dp: 144900, dpM: 146900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 20, w: 500, ptxt: "20 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "Microtek 10 kW 1ph hybrid, 48V", iw: "5 Years", bat: "2 \xD7 51.2V 100Ah Lithium (Microtek) in parallel (51.2V 200Ah)", bkwh: 10.24, bwar: "5 years", bhrs: 8.3, bmax: 10, li: 1, bn: 2, bv: 51.2, bah: 100 }, { c: "OMPL3080C-48V100x2", m: "OMPL3080M-48V100x2", st: "Odisha", brand: "Microtek", kw: 8, kwp: 8, ph: "3ph", area: 600, pr: 684500, prM: 694500, sub: 138e3, units: 1e3, dp: 136900, dpM: 138900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 16, w: 500, ptxt: "16 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "Microtek 8 kW 3ph hybrid, 48V", iw: "5 Years", bat: "2 \xD7 51.2V 100Ah Lithium (Microtek) in parallel (51.2V 200Ah)", bkwh: 10.24, bwar: "5 years", bhrs: 8.3, bmax: 8, li: 1, bn: 2, bv: 51.2, bah: 100 }, { c: "OMPL3100C-48V100", m: "OMPL3100M-48V100", st: "Odisha", brand: "Microtek", kw: 10, kwp: 10, ph: "3ph", area: 750, pr: 689500, prM: 699500, sub: 138e3, units: 1250, dp: 137900, dpM: 139900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 20, w: 500, ptxt: "20 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "Microtek 10 kW 3ph hybrid, 48V", iw: "5 Years", bat: "1 \xD7 51.2V 100Ah Lithium (Microtek)", bkwh: 5.12, bwar: "5 years", bhrs: 4.1, bmax: 5.1, li: 1, bn: 1, bv: 51.2, bah: 100 }, { c: "OMPL3100C-48V100x2", m: "OMPL3100M-48V100x2", st: "Odisha", brand: "Microtek", kw: 10, kwp: 10, ph: "3ph", area: 750, pr: 764500, prM: 774500, sub: 138e3, units: 1250, dp: 152900, dpM: 154900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Residential Hybrid", sys: "Hybrid", seg: "Domestic", dcr: "DCR", n: 20, w: 500, ptxt: "20 \xD7 500 Wp", pt: "Bifacial (DCR)", inv: "Microtek 10 kW 3ph hybrid, 48V", iw: "5 Years", bat: "2 \xD7 51.2V 100Ah Lithium (Microtek) in parallel (51.2V 200Ah)", bkwh: 10.24, bwar: "5 years", bhrs: 8.3, bmax: 10, li: 1, bn: 2, bv: 51.2, bah: 100 }, { c: "CMND1050C-48V150", m: "CMND1050M-48V150", st: "Chhattisgarh", brand: "Microtek", kw: 5, kwp: 4.95, ph: "1ph", area: 370, pr: 334500, prM: 344500, sub: 0, units: 620, dp: 66900, dpM: 68900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 9, w: 550, ptxt: "9 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 5 kW hybrid, 48V", iw: "5 Years", bat: "4 \xD7 12V 150Ah Lead Acid (48V)", bkwh: 7.2, bwar: "30+30 months", bhrs: 3.2, bmax: 5, li: 0, bn: 4, bv: 12, bah: 150 }, { c: "CMND1083C-48V200", m: "CMND1083M-48V200", st: "Chhattisgarh", brand: "Microtek", kw: 8, kwp: 8.25, ph: "1ph", area: 620, pr: 479500, prM: 489500, sub: 0, units: 1030, dp: 95900, dpM: 97900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 15, w: 550, ptxt: "15 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 8 kW 1ph hybrid, 48V", iw: "5 Years", bat: "4 \xD7 12V 200Ah Lead Acid (48V)", bkwh: 9.6, bwar: "36+24 months", bhrs: 4.3, bmax: 8, li: 0, bn: 4, bv: 12, bah: 200 }, { c: "CMND1099C-48V200", m: "CMND1099M-48V200", st: "Chhattisgarh", brand: "Microtek", kw: 10, kwp: 9.9, ph: "1ph", area: 740, pr: 549500, prM: 559500, sub: 0, units: 1240, dp: 109900, dpM: 111900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 18, w: 550, ptxt: "18 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 10 kW 1ph hybrid, 48V", iw: "5 Years", bat: "4 \xD7 12V 200Ah Lead Acid (48V)", bkwh: 9.6, bwar: "36+24 months", bhrs: 4.3, bmax: 10, li: 0, bn: 4, bv: 12, bah: 200 }, { c: "CMND3083C-48V200", m: "CMND3083M-48V200", st: "Chhattisgarh", brand: "Microtek", kw: 8, kwp: 8.25, ph: "3ph", area: 620, pr: 529500, prM: 539500, sub: 0, units: 1030, dp: 105900, dpM: 107900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 15, w: 550, ptxt: "15 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 8 kW 3ph hybrid, 48V", iw: "5 Years", bat: "4 \xD7 12V 200Ah Lead Acid (48V)", bkwh: 9.6, bwar: "36+24 months", bhrs: 4.3, bmax: 8, li: 0, bn: 4, bv: 12, bah: 200 }, { c: "CMND3099C-48V200", m: "CMND3099M-48V200", st: "Chhattisgarh", brand: "Microtek", kw: 10, kwp: 9.9, ph: "3ph", area: 740, pr: 589500, prM: 599500, sub: 0, units: 1240, dp: 117900, dpM: 119900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 18, w: 550, ptxt: "18 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 10 kW 3ph hybrid, 48V", iw: "5 Years", bat: "4 \xD7 12V 200Ah Lead Acid (48V)", bkwh: 9.6, bwar: "36+24 months", bhrs: 4.3, bmax: 10, li: 0, bn: 4, bv: 12, bah: 200 }, { c: "OMND1050C-48V150", m: "OMND1050M-48V150", st: "Odisha", brand: "Microtek", kw: 5, kwp: 4.95, ph: "1ph", area: 370, pr: 339500, prM: 349500, sub: 0, units: 620, dp: 67900, dpM: 69900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 9, w: 550, ptxt: "9 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 5 kW hybrid, 48V", iw: "5 Years", bat: "4 \xD7 12V 150Ah Lead Acid (48V)", bkwh: 7.2, bwar: "30+30 months", bhrs: 3.2, bmax: 5, li: 0, bn: 4, bv: 12, bah: 150 }, { c: "OMND1083C-48V200", m: "OMND1083M-48V200", st: "Odisha", brand: "Microtek", kw: 8, kwp: 8.25, ph: "1ph", area: 620, pr: 484500, prM: 494500, sub: 0, units: 1030, dp: 96900, dpM: 98900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 15, w: 550, ptxt: "15 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 8 kW 1ph hybrid, 48V", iw: "5 Years", bat: "4 \xD7 12V 200Ah Lead Acid (48V)", bkwh: 9.6, bwar: "36+24 months", bhrs: 4.3, bmax: 8, li: 0, bn: 4, bv: 12, bah: 200 }, { c: "OMND1099C-48V200", m: "OMND1099M-48V200", st: "Odisha", brand: "Microtek", kw: 10, kwp: 9.9, ph: "1ph", area: 740, pr: 554500, prM: 564500, sub: 0, units: 1240, dp: 110900, dpM: 112900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 18, w: 550, ptxt: "18 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 10 kW 1ph hybrid, 48V", iw: "5 Years", bat: "4 \xD7 12V 200Ah Lead Acid (48V)", bkwh: 9.6, bwar: "36+24 months", bhrs: 4.3, bmax: 10, li: 0, bn: 4, bv: 12, bah: 200 }, { c: "OMND3083C-48V200", m: "OMND3083M-48V200", st: "Odisha", brand: "Microtek", kw: 8, kwp: 8.25, ph: "3ph", area: 620, pr: 534500, prM: 544500, sub: 0, units: 1030, dp: 106900, dpM: 108900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 15, w: 550, ptxt: "15 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 8 kW 3ph hybrid, 48V", iw: "5 Years", bat: "4 \xD7 12V 200Ah Lead Acid (48V)", bkwh: 9.6, bwar: "36+24 months", bhrs: 4.3, bmax: 8, li: 0, bn: 4, bv: 12, bah: 200 }, { c: "OMND3099C-48V200", m: "OMND3099M-48V200", st: "Odisha", brand: "Microtek", kw: 10, kwp: 9.9, ph: "3ph", area: 740, pr: 594500, prM: 604500, sub: 0, units: 1240, dp: 118900, dpM: 120900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 18, w: 550, ptxt: "18 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 10 kW 3ph hybrid, 48V", iw: "5 Years", bat: "4 \xD7 12V 200Ah Lead Acid (48V)", bkwh: 9.6, bwar: "36+24 months", bhrs: 4.3, bmax: 10, li: 0, bn: 4, bv: 12, bah: 200 }, { c: "CUND1099C-120V150", m: "CUND1099M-120V150", st: "Chhattisgarh", brand: "UTL", kw: 10, kwp: 9.9, ph: "1ph", area: 740, pr: 549500, prM: 559500, sub: 0, units: 1240, dp: 109900, dpM: 111900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 18, w: 550, ptxt: "18 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "UTL 10 kW 1ph hybrid, 120V", iw: "5 Years", bat: "10 \xD7 12V 150Ah Lead Acid (120V)", bkwh: 18, bwar: "30+30 months", bhrs: 8.1, bmax: 10, li: 0, bn: 10, bv: 12, bah: 150 }, { c: "CUND3099C-120V150", m: "CUND3099M-120V150", st: "Chhattisgarh", brand: "UTL", kw: 10, kwp: 9.9, ph: "3ph", area: 740, pr: 624500, prM: 634500, sub: 0, units: 1240, dp: 124900, dpM: 126900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 18, w: 550, ptxt: "18 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "UTL 10 kW 3ph hybrid, 120V", iw: "5 Years", bat: "10 \xD7 12V 150Ah Lead Acid (120V)", bkwh: 18, bwar: "30+30 months", bhrs: 8.1, bmax: 10, li: 0, bn: 10, bv: 12, bah: 150 }, { c: "OUND1099C-120V150", m: "OUND1099M-120V150", st: "Odisha", brand: "UTL", kw: 10, kwp: 9.9, ph: "1ph", area: 740, pr: 554500, prM: 564500, sub: 0, units: 1240, dp: 110900, dpM: 112900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 18, w: 550, ptxt: "18 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "UTL 10 kW 1ph hybrid, 120V", iw: "5 Years", bat: "10 \xD7 12V 150Ah Lead Acid (120V)", bkwh: 18, bwar: "30+30 months", bhrs: 8.1, bmax: 10, li: 0, bn: 10, bv: 12, bah: 150 }, { c: "OUND3099C-120V150", m: "OUND3099M-120V150", st: "Odisha", brand: "UTL", kw: 10, kwp: 9.9, ph: "3ph", area: 740, pr: 629500, prM: 639500, sub: 0, units: 1240, dp: 125900, dpM: 127900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 18, w: 550, ptxt: "18 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "UTL 10 kW 3ph hybrid, 120V", iw: "5 Years", bat: "10 \xD7 12V 150Ah Lead Acid (120V)", bkwh: 18, bwar: "30+30 months", bhrs: 8.1, bmax: 10, li: 0, bn: 10, bv: 12, bah: 150 }, { c: "CMNL1050C-48V100", m: "CMNL1050M-48V100", st: "Chhattisgarh", brand: "Microtek", kw: 5, kwp: 4.95, ph: "1ph", area: 370, pr: 354500, prM: 364500, sub: 0, units: 620, dp: 70900, dpM: 72900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 9, w: 550, ptxt: "9 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 5 kW hybrid, 48V", iw: "5 Years", bat: "1 \xD7 51.2V 100Ah Lithium (Microtek)", bkwh: 5.12, bwar: "5 years", bhrs: 4.1, bmax: 5, li: 1, bn: 1, bv: 51.2, bah: 100 }, { c: "CMNL1083C-48V100x2", m: "CMNL1083M-48V100x2", st: "Chhattisgarh", brand: "Microtek", kw: 8, kwp: 8.25, ph: "1ph", area: 620, pr: 554500, prM: 564500, sub: 0, units: 1030, dp: 110900, dpM: 112900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 15, w: 550, ptxt: "15 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 8 kW 1ph hybrid, 48V", iw: "5 Years", bat: "2 \xD7 51.2V 100Ah Lithium (Microtek) in parallel (51.2V 200Ah)", bkwh: 10.24, bwar: "5 years", bhrs: 8.3, bmax: 8, li: 1, bn: 2, bv: 51.2, bah: 100 }, { c: "CMNL1099C-48V100x2", m: "CMNL1099M-48V100x2", st: "Chhattisgarh", brand: "Microtek", kw: 10, kwp: 9.9, ph: "1ph", area: 740, pr: 624500, prM: 634500, sub: 0, units: 1240, dp: 124900, dpM: 126900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 18, w: 550, ptxt: "18 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 10 kW 1ph hybrid, 48V", iw: "5 Years", bat: "2 \xD7 51.2V 100Ah Lithium (Microtek) in parallel (51.2V 200Ah)", bkwh: 10.24, bwar: "5 years", bhrs: 8.3, bmax: 10, li: 1, bn: 2, bv: 51.2, bah: 100 }, { c: "CMNL3083C-48V100x2", m: "CMNL3083M-48V100x2", st: "Chhattisgarh", brand: "Microtek", kw: 8, kwp: 8.25, ph: "3ph", area: 620, pr: 609500, prM: 619500, sub: 0, units: 1030, dp: 121900, dpM: 123900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 15, w: 550, ptxt: "15 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 8 kW 3ph hybrid, 48V", iw: "5 Years", bat: "2 \xD7 51.2V 100Ah Lithium (Microtek) in parallel (51.2V 200Ah)", bkwh: 10.24, bwar: "5 years", bhrs: 8.3, bmax: 8, li: 1, bn: 2, bv: 51.2, bah: 100 }, { c: "CMNL3099C-48V100x2", m: "CMNL3099M-48V100x2", st: "Chhattisgarh", brand: "Microtek", kw: 10, kwp: 9.9, ph: "3ph", area: 740, pr: 664500, prM: 674500, sub: 0, units: 1240, dp: 132900, dpM: 134900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 18, w: 550, ptxt: "18 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 10 kW 3ph hybrid, 48V", iw: "5 Years", bat: "2 \xD7 51.2V 100Ah Lithium (Microtek) in parallel (51.2V 200Ah)", bkwh: 10.24, bwar: "5 years", bhrs: 8.3, bmax: 10, li: 1, bn: 2, bv: 51.2, bah: 100 }, { c: "OMNL1050C-48V100", m: "OMNL1050M-48V100", st: "Odisha", brand: "Microtek", kw: 5, kwp: 4.95, ph: "1ph", area: 370, pr: 359500, prM: 369500, sub: 0, units: 620, dp: 71900, dpM: 73900, roi: 8.5, cu: 1e4, ht: 6e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 9, w: 550, ptxt: "9 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 5 kW hybrid, 48V", iw: "5 Years", bat: "1 \xD7 51.2V 100Ah Lithium (Microtek)", bkwh: 5.12, bwar: "5 years", bhrs: 4.1, bmax: 5, li: 1, bn: 1, bv: 51.2, bah: 100 }, { c: "OMNL1083C-48V100x2", m: "OMNL1083M-48V100x2", st: "Odisha", brand: "Microtek", kw: 8, kwp: 8.25, ph: "1ph", area: 620, pr: 559500, prM: 569500, sub: 0, units: 1030, dp: 111900, dpM: 113900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 15, w: 550, ptxt: "15 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 8 kW 1ph hybrid, 48V", iw: "5 Years", bat: "2 \xD7 51.2V 100Ah Lithium (Microtek) in parallel (51.2V 200Ah)", bkwh: 10.24, bwar: "5 years", bhrs: 8.3, bmax: 8, li: 1, bn: 2, bv: 51.2, bah: 100 }, { c: "OMNL1099C-48V100x2", m: "OMNL1099M-48V100x2", st: "Odisha", brand: "Microtek", kw: 10, kwp: 9.9, ph: "1ph", area: 740, pr: 629500, prM: 639500, sub: 0, units: 1240, dp: 125900, dpM: 127900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 18, w: 550, ptxt: "18 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 10 kW 1ph hybrid, 48V", iw: "5 Years", bat: "2 \xD7 51.2V 100Ah Lithium (Microtek) in parallel (51.2V 200Ah)", bkwh: 10.24, bwar: "5 years", bhrs: 8.3, bmax: 10, li: 1, bn: 2, bv: 51.2, bah: 100 }, { c: "OMNL3083C-48V100x2", m: "OMNL3083M-48V100x2", st: "Odisha", brand: "Microtek", kw: 8, kwp: 8.25, ph: "3ph", area: 620, pr: 614500, prM: 624500, sub: 0, units: 1030, dp: 122900, dpM: 124900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 15, w: 550, ptxt: "15 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 8 kW 3ph hybrid, 48V", iw: "5 Years", bat: "2 \xD7 51.2V 100Ah Lithium (Microtek) in parallel (51.2V 200Ah)", bkwh: 10.24, bwar: "5 years", bhrs: 8.3, bmax: 8, li: 1, bn: 2, bv: 51.2, bah: 100 }, { c: "OMNL3099C-48V100x2", m: "OMNL3099M-48V100x2", st: "Odisha", brand: "Microtek", kw: 10, kwp: 9.9, ph: "3ph", area: 740, pr: 669500, prM: 679500, sub: 0, units: 1240, dp: 133900, dpM: 135900, roi: 8.5, cu: 12e3, ht: 8e3, cat: "Commercial Hybrid", sys: "Hybrid", seg: "Commercial", dcr: "NDCR", n: 18, w: 550, ptxt: "18 \xD7 550 Wp", pt: "Mono PERC (NDCR)", inv: "Microtek 10 kW 3ph hybrid, 48V", iw: "5 Years", bat: "2 \xD7 51.2V 100Ah Lithium (Microtek) in parallel (51.2V 200Ah)", bkwh: 10.24, bwar: "5 years", bhrs: 8.3, bmax: 10, li: 1, bn: 2, bv: 51.2, bah: 100 }, { c: "WAAR-NDCR-01", m: "WAAR-NDCR-01", st: "", brand: "Waaree", kw: 6, kwp: 6.2, ph: "3ph", area: 500, pr: 285318, prM: 295318, sub: 0, units: 770, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 11, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -10454], ["RCC Structure", -2875]] }, { c: "ADNI-NDCR-01", m: "ADNI-NDCR-01", st: "", brand: "Adani", kw: 6, kwp: 6.2, ph: "3ph", area: 500, pr: 285318, prM: 295318, sub: 0, units: 770, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 11, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -10454], ["RCC Structure", -2875]] }, { c: "TATA-NDCR-01", m: "TATA-NDCR-01", st: "", brand: "Tata", kw: 6, kwp: 6.2, ph: "3ph", area: 500, pr: 310118, prM: 320118, sub: 0, units: 770, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 10, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -10454], ["RCC Structure", -2875]], tadd: 24800 }, { c: "WAAR-NDCR-02", m: "WAAR-NDCR-02", st: "", brand: "Waaree", kw: 6, kwp: 7.44, ph: "3ph", area: 600, pr: 319970, prM: 329970, sub: 0, units: 930, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 13, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -10454], ["RCC Structure", -3494]] }, { c: "ADNI-NDCR-02", m: "ADNI-NDCR-02", st: "", brand: "Adani", kw: 6, kwp: 7.44, ph: "3ph", area: 600, pr: 319970, prM: 329970, sub: 0, units: 930, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 13, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -10454], ["RCC Structure", -3494]] }, { c: "TATA-NDCR-02", m: "TATA-NDCR-02", st: "", brand: "Tata", kw: 6, kwp: 7.44, ph: "3ph", area: 600, pr: 349730, prM: 359730, sub: 0, units: 930, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 12, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -10454], ["RCC Structure", -3494]], tadd: 29760 }, { c: "WAAR-NDCR-03", m: "WAAR-NDCR-03", st: "", brand: "Waaree", kw: 8, kwp: 8.68, ph: "3ph", area: 700, pr: 354077, prM: 364077, sub: 0, units: 1080, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 15, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -15354], ["RCC Structure", -4112]] }, { c: "ADNI-NDCR-03", m: "ADNI-NDCR-03", st: "", brand: "Adani", kw: 8, kwp: 8.68, ph: "3ph", area: 700, pr: 354077, prM: 364077, sub: 0, units: 1080, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 15, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -15354], ["RCC Structure", -4112]] }, { c: "TATA-NDCR-03", m: "TATA-NDCR-03", st: "", brand: "Tata", kw: 8, kwp: 8.68, ph: "3ph", area: 700, pr: 388797, prM: 398797, sub: 0, units: 1080, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 14, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -15354], ["RCC Structure", -4112]], tadd: 34720 }, { c: "WAAR-NDCR-04", m: "WAAR-NDCR-04", st: "", brand: "Waaree", kw: 8, kwp: 9.92, ph: "3ph", area: 800, pr: 388729, prM: 398729, sub: 0, units: 1240, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 17, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -17750], ["RCC Structure", -4621]] }, { c: "ADNI-NDCR-04", m: "ADNI-NDCR-04", st: "", brand: "Adani", kw: 8, kwp: 9.92, ph: "3ph", area: 800, pr: 388729, prM: 398729, sub: 0, units: 1240, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 17, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -17750], ["RCC Structure", -4621]] }, { c: "TATA-NDCR-04", m: "TATA-NDCR-04", st: "", brand: "Tata", kw: 8, kwp: 9.92, ph: "3ph", area: 800, pr: 428409, prM: 438409, sub: 0, units: 1240, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 16, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -17750], ["RCC Structure", -4621]], tadd: 39680 }, { c: "WAAR-NDCR-05", m: "WAAR-NDCR-05", st: "", brand: "Waaree", kw: 10, kwp: 10.54, ph: "3ph", area: 800, pr: 407743, prM: 417743, sub: 0, units: 1320, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 18, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -18839], ["RCC Structure", -8265]] }, { c: "ADNI-NDCR-05", m: "ADNI-NDCR-05", st: "", brand: "Adani", kw: 10, kwp: 10.54, ph: "3ph", area: 800, pr: 407743, prM: 417743, sub: 0, units: 1320, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 18, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -18839], ["RCC Structure", -8265]] }, { c: "TATA-NDCR-05", m: "TATA-NDCR-05", st: "", brand: "Tata", kw: 10, kwp: 10.54, ph: "3ph", area: 800, pr: 449903, prM: 459903, sub: 0, units: 1320, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 17, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -18839], ["RCC Structure", -8265]], tadd: 42160 }, { c: "WAAR-NDCR-06", m: "WAAR-NDCR-06", st: "", brand: "Waaree", kw: 10, kwp: 12.4, ph: "3ph", area: 1e3, pr: 456836, prM: 466836, sub: 0, units: 1550, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 21, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -20474], ["RCC Structure", -7623]] }, { c: "ADNI-NDCR-06", m: "ADNI-NDCR-06", st: "", brand: "Adani", kw: 10, kwp: 12.4, ph: "3ph", area: 1e3, pr: 456836, prM: 466836, sub: 0, units: 1550, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 21, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -20474], ["RCC Structure", -7623]] }, { c: "TATA-NDCR-06", m: "TATA-NDCR-06", st: "", brand: "Tata", kw: 10, kwp: 12.4, ph: "3ph", area: 1e3, pr: 506436, prM: 516436, sub: 0, units: 1550, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 20, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -20474], ["RCC Structure", -7623]], tadd: 49600 }, { c: "WAAR-NDCR-07", m: "WAAR-NDCR-07", st: "", brand: "Waaree", kw: 15, kwp: 12.4, ph: "3ph", area: 1e3, pr: 484714, prM: 494714, sub: 0, units: 1550, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 21, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -20473], ["RCC Structure", -7623]] }, { c: "ADNI-NDCR-07", m: "ADNI-NDCR-07", st: "", brand: "Adani", kw: 15, kwp: 12.4, ph: "3ph", area: 1e3, pr: 484714, prM: 494714, sub: 0, units: 1550, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 21, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -20473], ["RCC Structure", -7623]] }, { c: "TATA-NDCR-07", m: "TATA-NDCR-07", st: "", brand: "Tata", kw: 15, kwp: 12.4, ph: "3ph", area: 1e3, pr: 534314, prM: 544314, sub: 0, units: 1550, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 20, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -20473], ["RCC Structure", -7623]], tadd: 49600 }, { c: "WAAR-NDCR-08", m: "WAAR-NDCR-08", st: "", brand: "Waaree", kw: 15, kwp: 13.64, ph: "3ph", area: 1100, pr: 517841, prM: 527841, sub: 0, units: 1700, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 23, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -22433], ["RCC Structure", -9805]] }, { c: "ADNI-NDCR-08", m: "ADNI-NDCR-08", st: "", brand: "Adani", kw: 15, kwp: 13.64, ph: "3ph", area: 1100, pr: 517841, prM: 527841, sub: 0, units: 1700, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 23, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -22433], ["RCC Structure", -9805]] }, { c: "TATA-NDCR-08", m: "TATA-NDCR-08", st: "", brand: "Tata", kw: 15, kwp: 13.64, ph: "3ph", area: 1100, pr: 572401, prM: 582401, sub: 0, units: 1700, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 22, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -22433], ["RCC Structure", -9805]], tadd: 54560 }, { c: "WAAR-NDCR-09", m: "WAAR-NDCR-09", st: "", brand: "Waaree", kw: 15, kwp: 15.5, ph: "3ph", area: 1200, pr: 566498, prM: 576498, sub: 0, units: 1930, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 26, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -24394], ["RCC Structure", -10019]] }, { c: "ADNI-NDCR-09", m: "ADNI-NDCR-09", st: "", brand: "Adani", kw: 15, kwp: 15.5, ph: "3ph", area: 1200, pr: 566498, prM: 576498, sub: 0, units: 1930, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 26, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -24394], ["RCC Structure", -10019]] }, { c: "TATA-NDCR-09", m: "TATA-NDCR-09", st: "", brand: "Tata", kw: 15, kwp: 15.5, ph: "3ph", area: 1200, pr: 628498, prM: 638498, sub: 0, units: 1930, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 25, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -24394], ["RCC Structure", -10019]], tadd: 62e3 }, { c: "WAAR-NDCR-10", m: "WAAR-NDCR-10", st: "", brand: "Waaree", kw: 15, kwp: 19.84, ph: "3ph", area: 1600, pr: 682498, prM: 692498, sub: 0, units: 2480, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 33, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -37954], ["RCC Structure", -12876]] }, { c: "ADNI-NDCR-10", m: "ADNI-NDCR-10", st: "", brand: "Adani", kw: 15, kwp: 19.84, ph: "3ph", area: 1600, pr: 682498, prM: 692498, sub: 0, units: 2480, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 33, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -37954], ["RCC Structure", -12876]] }, { c: "TATA-NDCR-10", m: "TATA-NDCR-10", st: "", brand: "Tata", kw: 15, kwp: 19.84, ph: "3ph", area: 1600, pr: 761858, prM: 771858, sub: 0, units: 2480, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 32, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -37954], ["RCC Structure", -12876]], tadd: 79360 }, { c: "WAAR-NDCR-11", m: "WAAR-NDCR-11", st: "", brand: "Waaree", kw: 20, kwp: 20.46, ph: "3ph", area: 1600, pr: 718827, prM: 728827, sub: 0, units: 2550, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 34, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -39245], ["RCC Structure", -13347]] }, { c: "ADNI-NDCR-11", m: "ADNI-NDCR-11", st: "", brand: "Adani", kw: 20, kwp: 20.46, ph: "3ph", area: 1600, pr: 718827, prM: 728827, sub: 0, units: 2550, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 34, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -39245], ["RCC Structure", -13347]] }, { c: "TATA-NDCR-11", m: "TATA-NDCR-11", st: "", brand: "Tata", kw: 20, kwp: 20.46, ph: "3ph", area: 1600, pr: 800667, prM: 810667, sub: 0, units: 2550, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 33, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -39245], ["RCC Structure", -13347]], tadd: 81840 }, { c: "WAAR-NDCR-12", m: "WAAR-NDCR-12", st: "", brand: "Waaree", kw: 20, kwp: 26.04, ph: "3ph", area: 2100, pr: 876013, prM: 886013, sub: 0, units: 3250, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 43, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -49562], ["RCC Structure", -16491]] }, { c: "ADNI-NDCR-12", m: "ADNI-NDCR-12", st: "", brand: "Adani", kw: 20, kwp: 26.04, ph: "3ph", area: 2100, pr: 876013, prM: 886013, sub: 0, units: 3250, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 43, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -49562], ["RCC Structure", -16491]] }, { c: "TATA-NDCR-12", m: "TATA-NDCR-12", st: "", brand: "Tata", kw: 20, kwp: 26.04, ph: "3ph", area: 2100, pr: 980173, prM: 990173, sub: 0, units: 3250, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 42, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -49562], ["RCC Structure", -16491]], tadd: 104160 }, { c: "WAAR-NDCR-13", m: "WAAR-NDCR-13", st: "", brand: "Waaree", kw: 25, kwp: 26.04, ph: "3ph", area: 2100, pr: 903347, prM: 913347, sub: 0, units: 3250, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 43, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -49562], ["RCC Structure", -16492]] }, { c: "ADNI-NDCR-13", m: "ADNI-NDCR-13", st: "", brand: "Adani", kw: 25, kwp: 26.04, ph: "3ph", area: 2100, pr: 903347, prM: 913347, sub: 0, units: 3250, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 43, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -49562], ["RCC Structure", -16492]] }, { c: "TATA-NDCR-13", m: "TATA-NDCR-13", st: "", brand: "Tata", kw: 25, kwp: 26.04, ph: "3ph", area: 2100, pr: 1007507, prM: 1017507, sub: 0, units: 3250, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 42, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -49562], ["RCC Structure", -16492]], tadd: 104160 }, { c: "WAAR-NDCR-14", m: "WAAR-NDCR-14", st: "", brand: "Waaree", kw: 30, kwp: 31, ph: "3ph", area: 2500, pr: 1038362, prM: 1048362, sub: 0, units: 3870, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 51, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -59569], ["RCC Structure", -20038]] }, { c: "ADNI-NDCR-14", m: "ADNI-NDCR-14", st: "", brand: "Adani", kw: 30, kwp: 31, ph: "3ph", area: 2500, pr: 1038362, prM: 1048362, sub: 0, units: 3870, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 51, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -59569], ["RCC Structure", -20038]] }, { c: "TATA-NDCR-14", m: "TATA-NDCR-14", st: "", brand: "Tata", kw: 30, kwp: 31, ph: "3ph", area: 2500, pr: 1162362, prM: 1172362, sub: 0, units: 3870, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 50, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -59569], ["RCC Structure", -20038]], tadd: 124e3 }, { c: "WAAR-NDCR-15", m: "WAAR-NDCR-15", st: "", brand: "Waaree", kw: 30, kwp: 34.72, ph: "3ph", area: 2800, pr: 1144713, prM: 1154713, sub: 0, units: 4330, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 57, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -66664], ["RCC Structure", -21989]] }, { c: "ADNI-NDCR-15", m: "ADNI-NDCR-15", st: "", brand: "Adani", kw: 30, kwp: 34.72, ph: "3ph", area: 2800, pr: 1144713, prM: 1154713, sub: 0, units: 4330, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 57, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -66664], ["RCC Structure", -21989]] }, { c: "TATA-NDCR-15", m: "TATA-NDCR-15", st: "", brand: "Tata", kw: 30, kwp: 34.72, ph: "3ph", area: 2800, pr: 1283593, prM: 1293593, sub: 0, units: 4330, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 56, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -66664], ["RCC Structure", -21989]], tadd: 138880 }, { c: "WAAR-NDCR-16", m: "WAAR-NDCR-16", st: "", brand: "Waaree", kw: 30, kwp: 39.06, ph: "3ph", area: 3100, pr: 1259842, prM: 1269842, sub: 0, units: 4870, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 65, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -75705], ["RCC Structure", -24955]] }, { c: "ADNI-NDCR-16", m: "ADNI-NDCR-16", st: "", brand: "Adani", kw: 30, kwp: 39.06, ph: "3ph", area: 3100, pr: 1259842, prM: 1269842, sub: 0, units: 4870, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 64, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -75705], ["RCC Structure", -24955]] }, { c: "TATA-NDCR-16", m: "TATA-NDCR-16", st: "", brand: "Tata", kw: 30, kwp: 39.06, ph: "3ph", area: 3100, pr: 1416082, prM: 1426082, sub: 0, units: 4870, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 63, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -75705], ["RCC Structure", -24955]], tadd: 156240 }, { c: "WAAR-NDCR-17", m: "WAAR-NDCR-17", st: "", brand: "Waaree", kw: 40, kwp: 40.92, ph: "3ph", area: 3300, pr: 1340189, prM: 1350189, sub: 0, units: 5110, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 68, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -79253], ["RCC Structure", -26367]] }, { c: "ADNI-NDCR-17", m: "ADNI-NDCR-17", st: "", brand: "Adani", kw: 40, kwp: 40.92, ph: "3ph", area: 3300, pr: 1340189, prM: 1350189, sub: 0, units: 5110, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 67, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -79253], ["RCC Structure", -26367]] }, { c: "TATA-NDCR-17", m: "TATA-NDCR-17", st: "", brand: "Tata", kw: 40, kwp: 40.92, ph: "3ph", area: 3300, pr: 1503869, prM: 1513869, sub: 0, units: 5110, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 66, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -79253], ["RCC Structure", -26367]], tadd: 163680 }, { c: "WAAR-NDCR-18", m: "WAAR-NDCR-18", st: "", brand: "Waaree", kw: 40, kwp: 45.88, ph: "3ph", area: 3700, pr: 1474236, prM: 1484236, sub: 0, units: 5730, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 76, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -84045], ["RCC Structure", -24045]] }, { c: "ADNI-NDCR-18", m: "ADNI-NDCR-18", st: "", brand: "Adani", kw: 40, kwp: 45.88, ph: "3ph", area: 3700, pr: 1474236, prM: 1484236, sub: 0, units: 5730, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 75, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -84045], ["RCC Structure", -24045]] }, { c: "TATA-NDCR-18", m: "TATA-NDCR-18", st: "", brand: "Tata", kw: 40, kwp: 45.88, ph: "3ph", area: 3700, pr: 1657756, prM: 1667756, sub: 0, units: 5730, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 74, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -84045], ["RCC Structure", -24045]], tadd: 183520 }, { c: "WAAR-NDCR-19", m: "WAAR-NDCR-19", st: "", brand: "Waaree", kw: 40, kwp: 50.84, ph: "3ph", area: 4100, pr: 1605443, prM: 1615443, sub: 0, units: 6340, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 84, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -93510], ["RCC Structure", -27051]] }, { c: "ADNI-NDCR-19", m: "ADNI-NDCR-19", st: "", brand: "Adani", kw: 40, kwp: 50.84, ph: "3ph", area: 4100, pr: 1605443, prM: 1615443, sub: 0, units: 6340, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 83, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -93510], ["RCC Structure", -27051]] }, { c: "TATA-NDCR-19", m: "TATA-NDCR-19", st: "", brand: "Tata", kw: 40, kwp: 50.84, ph: "3ph", area: 4100, pr: 1808803, prM: 1818803, sub: 0, units: 6340, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 82, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -93510], ["RCC Structure", -27051]], tadd: 203360 }, { c: "WAAR-NDCR-20", m: "WAAR-NDCR-20", st: "", brand: "Waaree", kw: 50, kwp: 50.84, ph: "3ph", area: 4100, pr: 1632777, prM: 1642777, sub: 0, units: 6340, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 84, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -92513], ["RCC Structure", -23675]] }, { c: "ADNI-NDCR-20", m: "ADNI-NDCR-20", st: "", brand: "Adani", kw: 50, kwp: 50.84, ph: "3ph", area: 4100, pr: 1632777, prM: 1642777, sub: 0, units: 6340, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 83, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -92513], ["RCC Structure", -23675]] }, { c: "TATA-NDCR-20", m: "TATA-NDCR-20", st: "", brand: "Tata", kw: 50, kwp: 50.84, ph: "3ph", area: 4100, pr: 1836137, prM: 1846137, sub: 0, units: 6340, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 82, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -92513], ["RCC Structure", -23675]], tadd: 203360 }, { c: "WAAR-NDCR-21", m: "WAAR-NDCR-21", st: "", brand: "Waaree", kw: 50, kwp: 61.38, ph: "3ph", area: 4900, pr: 1918820, prM: 1928820, sub: 0, units: 7660, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 101, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -112835], ["RCC Structure", -28455]] }, { c: "ADNI-NDCR-21", m: "ADNI-NDCR-21", st: "", brand: "Adani", kw: 50, kwp: 61.38, ph: "3ph", area: 4900, pr: 1918820, prM: 1928820, sub: 0, units: 7660, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 100, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -112835], ["RCC Structure", -28455]] }, { c: "TATA-NDCR-21", m: "TATA-NDCR-21", st: "", brand: "Tata", kw: 50, kwp: 61.38, ph: "3ph", area: 4900, pr: 2164340, prM: 2174340, sub: 0, units: 7660, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 99, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -112835], ["RCC Structure", -28455]], tadd: 245520 }, { c: "WAAR-NDCR-22", m: "WAAR-NDCR-22", st: "", brand: "Waaree", kw: 60, kwp: 61.38, ph: "3ph", area: 4900, pr: 1935155, prM: 1945155, sub: 0, units: 7660, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 101, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -112835], ["RCC Structure", -28346]] }, { c: "ADNI-NDCR-22", m: "ADNI-NDCR-22", st: "", brand: "Adani", kw: 60, kwp: 61.38, ph: "3ph", area: 4900, pr: 1935155, prM: 1945155, sub: 0, units: 7660, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 100, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -112835], ["RCC Structure", -28346]] }, { c: "TATA-NDCR-22", m: "TATA-NDCR-22", st: "", brand: "Tata", kw: 60, kwp: 61.38, ph: "3ph", area: 4900, pr: 2180675, prM: 2190675, sub: 0, units: 7660, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 99, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -112835], ["RCC Structure", -28346]], tadd: 245520 }, { c: "WAAR-NDCR-23", m: "WAAR-NDCR-23", st: "", brand: "Waaree", kw: 50, kwp: 66.34, ph: "3ph", area: 5300, pr: 2057432, prM: 2067432, sub: 0, units: 8280, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 109, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -121534], ["RCC Structure", -30045]] }, { c: "ADNI-NDCR-23", m: "ADNI-NDCR-23", st: "", brand: "Adani", kw: 50, kwp: 66.34, ph: "3ph", area: 5300, pr: 2057432, prM: 2067432, sub: 0, units: 8280, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 108, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -121534], ["RCC Structure", -30045]] }, { c: "TATA-NDCR-23", m: "TATA-NDCR-23", st: "", brand: "Tata", kw: 50, kwp: 66.34, ph: "3ph", area: 5300, pr: 2322792, prM: 2332792, sub: 0, units: 8280, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 107, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -121534], ["RCC Structure", -30045]], tadd: 265360 }, { c: "WAAR-NDCR-24", m: "WAAR-NDCR-24", st: "", brand: "Waaree", kw: 60, kwp: 76.88, ph: "3ph", area: 6200, pr: 2359702, prM: 2369702, sub: 0, units: 9590, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 127, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -139244], ["RCC Structure", -34826]] }, { c: "ADNI-NDCR-24", m: "ADNI-NDCR-24", st: "", brand: "Adani", kw: 60, kwp: 76.88, ph: "3ph", area: 6200, pr: 2359702, prM: 2369702, sub: 0, units: 9590, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 126, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -139244], ["RCC Structure", -34826]] }, { c: "TATA-NDCR-24", m: "TATA-NDCR-24", st: "", brand: "Tata", kw: 60, kwp: 76.88, ph: "3ph", area: 6200, pr: 2667222, prM: 2677222, sub: 0, units: 9590, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 124, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -139244], ["RCC Structure", -34826]], tadd: 307520 }, { c: "WAAR-NDCR-25", m: "WAAR-NDCR-25", st: "", brand: "Waaree", kw: 60, kwp: 81.84, ph: "3ph", area: 6500, pr: 2472975, prM: 2482975, sub: 0, units: 10210, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 135, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -133929], ["RCC Structure", -19789]] }, { c: "ADNI-NDCR-25", m: "ADNI-NDCR-25", st: "", brand: "Adani", kw: 60, kwp: 81.84, ph: "3ph", area: 6500, pr: 2472975, prM: 2482975, sub: 0, units: 10210, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 134, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -133929], ["RCC Structure", -19789]] }, { c: "TATA-NDCR-25", m: "TATA-NDCR-25", st: "", brand: "Tata", kw: 60, kwp: 81.84, ph: "3ph", area: 6500, pr: 2800335, prM: 2810335, sub: 0, units: 10210, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 132, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -133929], ["RCC Structure", -19789]], tadd: 327360 }, { c: "WAAR-NDCR-26", m: "WAAR-NDCR-26", st: "", brand: "Waaree", kw: 80, kwp: 81.84, ph: "3ph", area: 6500, pr: 2571530, prM: 2581530, sub: 0, units: 10210, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 135, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -134039], ["RCC Structure", -19898]] }, { c: "ADNI-NDCR-26", m: "ADNI-NDCR-26", st: "", brand: "Adani", kw: 80, kwp: 81.84, ph: "3ph", area: 6500, pr: 2571530, prM: 2581530, sub: 0, units: 10210, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 134, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -134039], ["RCC Structure", -19898]] }, { c: "TATA-NDCR-26", m: "TATA-NDCR-26", st: "", brand: "Tata", kw: 80, kwp: 81.84, ph: "3ph", area: 6500, pr: 2898890, prM: 2908890, sub: 0, units: 10210, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 132, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -134039], ["RCC Structure", -19898]], tadd: 327360 }, { c: "WAAR-NDCR-27", m: "WAAR-NDCR-27", st: "", brand: "Waaree", kw: 80, kwp: 91.76, ph: "3ph", area: 7300, pr: 2839080, prM: 2849080, sub: 0, units: 11450, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 151, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -151127], ["RCC Structure", -22225]] }, { c: "ADNI-NDCR-27", m: "ADNI-NDCR-27", st: "", brand: "Adani", kw: 80, kwp: 91.76, ph: "3ph", area: 7300, pr: 2839080, prM: 2849080, sub: 0, units: 11450, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 150, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -151127], ["RCC Structure", -22225]] }, { c: "TATA-NDCR-27", m: "TATA-NDCR-27", st: "", brand: "Tata", kw: 80, kwp: 91.76, ph: "3ph", area: 7300, pr: 3206120, prM: 3216120, sub: 0, units: 11450, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 148, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -151127], ["RCC Structure", -22225]], tadd: 367040 }, { c: "WAAR-NDCR-28", m: "WAAR-NDCR-28", st: "", brand: "Waaree", kw: 80, kwp: 101.68, ph: "3ph", area: 8100, pr: 3106521, prM: 3116521, sub: 0, units: 12690, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 167, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -167998], ["RCC Structure", -24551]] }, { c: "ADNI-NDCR-28", m: "ADNI-NDCR-28", st: "", brand: "Adani", kw: 80, kwp: 101.68, ph: "3ph", area: 8100, pr: 3106521, prM: 3116521, sub: 0, units: 12690, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 166, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -167998], ["RCC Structure", -24551]] }, { c: "TATA-NDCR-28", m: "TATA-NDCR-28", st: "", brand: "Tata", kw: 80, kwp: 101.68, ph: "3ph", area: 8100, pr: 3513241, prM: 3523241, sub: 0, units: 12690, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 164, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -167998], ["RCC Structure", -24551]], tadd: 406720 }, { c: "WAAR-NDCR-29", m: "WAAR-NDCR-29", st: "", brand: "Waaree", kw: 100, kwp: 101.68, ph: "3ph", area: 8100, pr: 3155852, prM: 3165852, sub: 0, units: 12690, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 167, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -179070], ["RCC Structure", -24550]] }, { c: "ADNI-NDCR-29", m: "ADNI-NDCR-29", st: "", brand: "Adani", kw: 100, kwp: 101.68, ph: "3ph", area: 8100, pr: 3155852, prM: 3165852, sub: 0, units: 12690, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 166, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -179070], ["RCC Structure", -24550]] }, { c: "TATA-NDCR-29", m: "TATA-NDCR-29", st: "", brand: "Tata", kw: 100, kwp: 101.68, ph: "3ph", area: 8100, pr: 3562572, prM: 3572572, sub: 0, units: 12690, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 164, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -179070], ["RCC Structure", -24550]], tadd: 406720 }, { c: "WAAR-NDCR-30", m: "WAAR-NDCR-30", st: "", brand: "Waaree", kw: 80, kwp: 111.6, ph: "3ph", area: 8900, pr: 3389316, prM: 3399316, sub: 0, units: 13930, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 183, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -195715], ["RCC Structure", -25351]] }, { c: "ADNI-NDCR-30", m: "ADNI-NDCR-30", st: "", brand: "Adani", kw: 80, kwp: 111.6, ph: "3ph", area: 8900, pr: 3389316, prM: 3399316, sub: 0, units: 13930, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 182, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -195715], ["RCC Structure", -25351]] }, { c: "TATA-NDCR-30", m: "TATA-NDCR-30", st: "", brand: "Tata", kw: 80, kwp: 111.6, ph: "3ph", area: 8900, pr: 3835716, prM: 3845716, sub: 0, units: 13930, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 180, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -195715], ["RCC Structure", -25351]], tadd: 446400 }, { c: "WAAR-NDCR-31", m: "WAAR-NDCR-31", st: "", brand: "Waaree", kw: 100, kwp: 117.8, ph: "3ph", area: 9400, pr: 3601171, prM: 3611171, sub: 0, units: 14700, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 194, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -207629], ["RCC Structure", -27705]] }, { c: "ADNI-NDCR-31", m: "ADNI-NDCR-31", st: "", brand: "Adani", kw: 100, kwp: 117.8, ph: "3ph", area: 9400, pr: 3601171, prM: 3611171, sub: 0, units: 14700, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 192, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -207629], ["RCC Structure", -27705]] }, { c: "TATA-NDCR-31", m: "TATA-NDCR-31", st: "", brand: "Tata", kw: 100, kwp: 117.8, ph: "3ph", area: 9400, pr: 4072371, prM: 4082371, sub: 0, units: 14700, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 190, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -207629], ["RCC Structure", -27705]], tadd: 471200 }, { c: "WAAR-NDCR-32", m: "WAAR-NDCR-32", st: "", brand: "Waaree", kw: 100, kwp: 122.14, ph: "3ph", area: 9800, pr: 3715100, prM: 3725100, sub: 0, units: 15240, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 201, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -216415], ["RCC Structure", -29362]] }, { c: "ADNI-NDCR-32", m: "ADNI-NDCR-32", st: "", brand: "Adani", kw: 100, kwp: 122.14, ph: "3ph", area: 9800, pr: 3715100, prM: 3725100, sub: 0, units: 15240, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 199, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -216415], ["RCC Structure", -29362]] }, { c: "TATA-NDCR-32", m: "TATA-NDCR-32", st: "", brand: "Tata", kw: 100, kwp: 122.14, ph: "3ph", area: 9800, pr: 4203660, prM: 4213660, sub: 0, units: 15240, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 197, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -216415], ["RCC Structure", -29362]], tadd: 488560 }, { c: "WAAR-NDCR-33", m: "WAAR-NDCR-33", st: "", brand: "Waaree", kw: 100, kwp: 127.72, ph: "3ph", area: 10200, pr: 3869265, prM: 3879265, sub: 0, units: 15940, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 210, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -226124], ["RCC Structure", -29921]] }, { c: "ADNI-NDCR-33", m: "ADNI-NDCR-33", st: "", brand: "Adani", kw: 100, kwp: 127.72, ph: "3ph", area: 10200, pr: 3869265, prM: 3879265, sub: 0, units: 15940, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 208, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -226124], ["RCC Structure", -29921]] }, { c: "TATA-NDCR-33", m: "TATA-NDCR-33", st: "", brand: "Tata", kw: 100, kwp: 127.72, ph: "3ph", area: 10200, pr: 4380145, prM: 4390145, sub: 0, units: 15940, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 206, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -226124], ["RCC Structure", -29921]], tadd: 510880 }, { c: "WAAR-NDCR-34", m: "WAAR-NDCR-34", st: "", brand: "Waaree", kw: 100, kwp: 132.68, ph: "3ph", area: 10600, pr: 4000372, prM: 4010372, sub: 0, units: 16560, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 218, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -235590], ["RCC Structure", -31738]] }, { c: "ADNI-NDCR-34", m: "ADNI-NDCR-34", st: "", brand: "Adani", kw: 100, kwp: 132.68, ph: "3ph", area: 10600, pr: 4000372, prM: 4010372, sub: 0, units: 16560, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 216, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -235590], ["RCC Structure", -31738]] }, { c: "TATA-NDCR-34", m: "TATA-NDCR-34", st: "", brand: "Tata", kw: 100, kwp: 132.68, ph: "3ph", area: 10600, pr: 4531092, prM: 4541092, sub: 0, units: 16560, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 214, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -235590], ["RCC Structure", -31738]], tadd: 530720 }, { c: "WAAR-NDCR-35", m: "WAAR-NDCR-35", st: "", brand: "Waaree", kw: 110, kwp: 137.64, ph: "3ph", area: 11e3, pr: 4313777, prM: 4323777, sub: 0, units: 17180, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 226, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -243531], ["RCC Structure", -32138]], inv2: [80, 30] }, { c: "ADNI-NDCR-35", m: "ADNI-NDCR-35", st: "", brand: "Adani", kw: 110, kwp: 137.64, ph: "3ph", area: 11e3, pr: 4313777, prM: 4323777, sub: 0, units: 17180, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 224, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -243531], ["RCC Structure", -32138]], inv2: [80, 30] }, { c: "TATA-NDCR-35", m: "TATA-NDCR-35", st: "", brand: "Tata", kw: 110, kwp: 137.64, ph: "3ph", area: 11e3, pr: 4864337, prM: 4874337, sub: 0, units: 17180, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 222, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -243531], ["RCC Structure", -32138]], inv2: [80, 30], tadd: 550560 }, { c: "WAAR-NDCR-36", m: "WAAR-NDCR-36", st: "", brand: "Waaree", kw: 100, kwp: 142.6, ph: "3ph", area: 11400, pr: 4268575, prM: 4278575, sub: 0, units: 17800, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 234, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -252996], ["RCC Structure", -65013]] }, { c: "ADNI-NDCR-36", m: "ADNI-NDCR-36", st: "", brand: "Adani", kw: 100, kwp: 142.6, ph: "3ph", area: 11400, pr: 4268575, prM: 4278575, sub: 0, units: 17800, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 232, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -252996], ["RCC Structure", -65013]] }, { c: "TATA-NDCR-36", m: "TATA-NDCR-36", st: "", brand: "Tata", kw: 100, kwp: 142.6, ph: "3ph", area: 11400, pr: 4838975, prM: 4848975, sub: 0, units: 17800, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 230, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -252996], ["RCC Structure", -65013]], tadd: 570400 }, { c: "WAAR-NDCR-37", m: "WAAR-NDCR-37", st: "", brand: "Waaree", kw: 120, kwp: 142.6, ph: "3ph", area: 11400, pr: 4405462, prM: 4415462, sub: 0, units: 17800, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 234, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -252996], ["RCC Structure", -65013]], inv2: [60, 60] }, { c: "ADNI-NDCR-37", m: "ADNI-NDCR-37", st: "", brand: "Adani", kw: 120, kwp: 142.6, ph: "3ph", area: 11400, pr: 4405462, prM: 4415462, sub: 0, units: 17800, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 232, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -252996], ["RCC Structure", -65013]], inv2: [60, 60] }, { c: "TATA-NDCR-37", m: "TATA-NDCR-37", st: "", brand: "Tata", kw: 120, kwp: 142.6, ph: "3ph", area: 11400, pr: 4975862, prM: 4985862, sub: 0, units: 17800, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 230, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -252996], ["RCC Structure", -65013]], inv2: [60, 60], tadd: 570400 }, { c: "WAAR-NDCR-38", m: "WAAR-NDCR-38", st: "", brand: "Waaree", kw: 120, kwp: 152.52, ph: "3ph", area: 12200, pr: 4681615, prM: 4691615, sub: 0, units: 19030, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 251, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -269640], ["RCC Structure", -68084]], inv2: [60, 60] }, { c: "ADNI-NDCR-38", m: "ADNI-NDCR-38", st: "", brand: "Adani", kw: 120, kwp: 152.52, ph: "3ph", area: 12200, pr: 4681615, prM: 4691615, sub: 0, units: 19030, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 248, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -269640], ["RCC Structure", -68084]], inv2: [60, 60] }, { c: "TATA-NDCR-38", m: "TATA-NDCR-38", st: "", brand: "Tata", kw: 120, kwp: 152.52, ph: "3ph", area: 12200, pr: 5291695, prM: 5301695, sub: 0, units: 19030, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 246, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -269640], ["RCC Structure", -68084]], inv2: [60, 60], tadd: 610080 }, { c: "WAAR-NDCR-39", m: "WAAR-NDCR-39", st: "", brand: "Waaree", kw: 130, kwp: 152.52, ph: "3ph", area: 12200, pr: 4771131, prM: 4781131, sub: 0, units: 19030, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 251, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -269641], ["RCC Structure", -68084]], inv2: [80, 50] }, { c: "ADNI-NDCR-39", m: "ADNI-NDCR-39", st: "", brand: "Adani", kw: 130, kwp: 152.52, ph: "3ph", area: 12200, pr: 4771131, prM: 4781131, sub: 0, units: 19030, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 248, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -269641], ["RCC Structure", -68084]], inv2: [80, 50] }, { c: "TATA-NDCR-39", m: "TATA-NDCR-39", st: "", brand: "Tata", kw: 130, kwp: 152.52, ph: "3ph", area: 12200, pr: 5381211, prM: 5391211, sub: 0, units: 19030, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 246, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -269641], ["RCC Structure", -68084]], inv2: [80, 50], tadd: 610080 }, { c: "WAAR-NDCR-40", m: "WAAR-NDCR-40", st: "", brand: "Waaree", kw: 160, kwp: 163.06, ph: "3ph", area: 13e3, pr: 5145266, prM: 5155266, sub: 0, units: 20350, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 268, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -290232], ["RCC Structure", -74172]], inv2: [80, 80] }, { c: "ADNI-NDCR-40", m: "ADNI-NDCR-40", st: "", brand: "Adani", kw: 160, kwp: 163.06, ph: "3ph", area: 13e3, pr: 5145266, prM: 5155266, sub: 0, units: 20350, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 266, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -290232], ["RCC Structure", -74172]], inv2: [80, 80] }, { c: "TATA-NDCR-40", m: "TATA-NDCR-40", st: "", brand: "Tata", kw: 160, kwp: 163.06, ph: "3ph", area: 13e3, pr: 5797506, prM: 5807506, sub: 0, units: 20350, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 263, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -290232], ["RCC Structure", -74172]], inv2: [80, 80], tadd: 652240 }, { c: "WAAR-NDCR-41", m: "WAAR-NDCR-41", st: "", brand: "Waaree", kw: 130, kwp: 172.36, ph: "3ph", area: 13800, pr: 5307320, prM: 5317320, sub: 0, units: 21510, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 283, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -305652], ["RCC Structure", -76949]], inv2: [80, 50] }, { c: "ADNI-NDCR-41", m: "ADNI-NDCR-41", st: "", brand: "Adani", kw: 130, kwp: 172.36, ph: "3ph", area: 13800, pr: 5307320, prM: 5317320, sub: 0, units: 21510, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 281, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -305652], ["RCC Structure", -76949]], inv2: [80, 50] }, { c: "TATA-NDCR-41", m: "TATA-NDCR-41", st: "", brand: "Tata", kw: 130, kwp: 172.36, ph: "3ph", area: 13800, pr: 5996760, prM: 6006760, sub: 0, units: 21510, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 278, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -305652], ["RCC Structure", -76949]], inv2: [80, 50], tadd: 689440 }, { c: "WAAR-NDCR-42", m: "WAAR-NDCR-42", st: "", brand: "Waaree", kw: 140, kwp: 183.52, ph: "3ph", area: 14700, pr: 5624363, prM: 5634363, sub: 0, units: 22900, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 301, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -325616], ["RCC Structure", -82024]], inv2: [80, 60] }, { c: "ADNI-NDCR-42", m: "ADNI-NDCR-42", st: "", brand: "Adani", kw: 140, kwp: 183.52, ph: "3ph", area: 14700, pr: 5624363, prM: 5634363, sub: 0, units: 22900, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 299, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -325616], ["RCC Structure", -82024]], inv2: [80, 60] }, { c: "TATA-NDCR-42", m: "TATA-NDCR-42", st: "", brand: "Tata", kw: 140, kwp: 183.52, ph: "3ph", area: 14700, pr: 6358443, prM: 6368443, sub: 0, units: 22900, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 296, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -325616], ["RCC Structure", -82024]], inv2: [80, 60], tadd: 734080 }, { c: "WAAR-NDCR-43", m: "WAAR-NDCR-43", st: "", brand: "Waaree", kw: 160, kwp: 183.52, ph: "3ph", area: 14700, pr: 5697761, prM: 5707761, sub: 0, units: 22900, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 301, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -327031], ["RCC Structure", -83439]], inv2: [80, 80] }, { c: "ADNI-NDCR-43", m: "ADNI-NDCR-43", st: "", brand: "Adani", kw: 160, kwp: 183.52, ph: "3ph", area: 14700, pr: 5697761, prM: 5707761, sub: 0, units: 22900, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 299, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -327031], ["RCC Structure", -83439]], inv2: [80, 80] }, { c: "TATA-NDCR-43", m: "TATA-NDCR-43", st: "", brand: "Tata", kw: 160, kwp: 183.52, ph: "3ph", area: 14700, pr: 6431841, prM: 6441841, sub: 0, units: 22900, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 296, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -327031], ["RCC Structure", -83439]], inv2: [80, 80], tadd: 734080 }, { c: "WAAR-NDCR-44", m: "WAAR-NDCR-44", st: "", brand: "Waaree", kw: 160, kwp: 193.44, ph: "3ph", area: 15500, pr: 5973914, prM: 5983914, sub: 0, units: 24140, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 318, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -343675], ["RCC Structure", -86510]], inv2: [80, 80] }, { c: "ADNI-NDCR-44", m: "ADNI-NDCR-44", st: "", brand: "Adani", kw: 160, kwp: 193.44, ph: "3ph", area: 15500, pr: 5973914, prM: 5983914, sub: 0, units: 24140, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 315, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -343675], ["RCC Structure", -86510]], inv2: [80, 80] }, { c: "TATA-NDCR-44", m: "TATA-NDCR-44", st: "", brand: "Tata", kw: 160, kwp: 193.44, ph: "3ph", area: 15500, pr: 6747674, prM: 6757674, sub: 0, units: 24140, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 312, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -343675], ["RCC Structure", -86510]], inv2: [80, 80], tadd: 773760 }, { c: "WAAR-NDCR-45", m: "WAAR-NDCR-45", st: "", brand: "Waaree", kw: 160, kwp: 203.36, ph: "3ph", area: 16300, pr: 6234059, prM: 6244059, sub: 0, units: 25380, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 334, w: 610, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -363042], ["RCC Structure", -92413]], inv2: [80, 80] }, { c: "ADNI-NDCR-45", m: "ADNI-NDCR-45", st: "", brand: "Adani", kw: 160, kwp: 203.36, ph: "3ph", area: 16300, pr: 6234059, prM: 6244059, sub: 0, units: 25380, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 331, w: 615, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -363042], ["RCC Structure", -92413]], inv2: [80, 80] }, { c: "TATA-NDCR-45", m: "TATA-NDCR-45", st: "", brand: "Tata", kw: 160, kwp: 203.36, ph: "3ph", area: 16300, pr: 7047499, prM: 7057499, sub: 0, units: 25380, cat: "Commercial On-Grid (NDCR)", sys: "On-Grid", seg: "Commercial", dcr: "NDCR", n: 328, w: 620, pt: "TOPCon Bifacial", inv: "", iw: "", large: 1, so: [["RCC Ballast", 0], ["Sheet Roof", -363042], ["RCC Structure", -92413]], inv2: [80, 80], tadd: 813440 }];

  // lib/proposal/assets.json
  var assets_default = {
    logo: "/proposal/img/logo.png",
    ic_panel: "/proposal/img/ic_panel.png",
    ic_struct: "/proposal/img/ic_struct.png",
    ic_inv: "/proposal/img/ic_inv.png",
    map: "/proposal/img/map.jpg",
    ic_payback: "/proposal/img/ic_payback.png",
    ic_gen: "/proposal/img/ic_gen.png",
    ic_save: "/proposal/img/ic_save.png",
    ic_cost: "/proposal/img/ic_cost.png",
    ic_tree: "/proposal/img/ic_tree.png",
    ic_co2: "/proposal/img/ic_co2.png",
    waaree: "/proposal/img/waaree.png",
    panel: "/proposal/img/panel.jpg",
    inverter: "/proposal/img/inverter.jpg",
    polycab: "/proposal/img/polycab.png",
    havells: "/proposal/img/havells.png",
    structure: "/proposal/img/structure.jpg",
    tata: "/proposal/img/tata.png",
    solis: "/proposal/img/solis.jpg",
    structLow: "/proposal/img/structLow.jpg",
    logoLight: "/proposal/img/logoLight.png",
    coverPhoto: "/proposal/img/coverPhoto.jpg",
    upi: "/proposal/img/upi.jpg",
    netmeter: "/proposal/img/netmeter.jpg"
  };

  // lib/proposal/qrcode.js
  var qrcode = (function() {
    var qrcode2 = function(typeNumber, errorCorrectionLevel) {
      var PAD0 = 236;
      var PAD1 = 17;
      var _typeNumber = typeNumber;
      var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
      var _modules = null;
      var _moduleCount = 0;
      var _dataCache = null;
      var _dataList = [];
      var _this = {};
      var makeImpl = function(test, maskPattern) {
        _moduleCount = _typeNumber * 4 + 17;
        _modules = (function(moduleCount) {
          var modules = new Array(moduleCount);
          for (var row = 0; row < moduleCount; row += 1) {
            modules[row] = new Array(moduleCount);
            for (var col = 0; col < moduleCount; col += 1) {
              modules[row][col] = null;
            }
          }
          return modules;
        })(_moduleCount);
        setupPositionProbePattern(0, 0);
        setupPositionProbePattern(_moduleCount - 7, 0);
        setupPositionProbePattern(0, _moduleCount - 7);
        setupPositionAdjustPattern();
        setupTimingPattern();
        setupTypeInfo(test, maskPattern);
        if (_typeNumber >= 7) {
          setupTypeNumber(test);
        }
        if (_dataCache == null) {
          _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
        }
        mapData(_dataCache, maskPattern);
      };
      var setupPositionProbePattern = function(row, col) {
        for (var r = -1; r <= 7; r += 1) {
          if (row + r <= -1 || _moduleCount <= row + r) continue;
          for (var c = -1; c <= 7; c += 1) {
            if (col + c <= -1 || _moduleCount <= col + c) continue;
            if (0 <= r && r <= 6 && (c == 0 || c == 6) || 0 <= c && c <= 6 && (r == 0 || r == 6) || 2 <= r && r <= 4 && 2 <= c && c <= 4) {
              _modules[row + r][col + c] = true;
            } else {
              _modules[row + r][col + c] = false;
            }
          }
        }
      };
      var getBestMaskPattern = function() {
        var minLostPoint = 0;
        var pattern = 0;
        for (var i = 0; i < 8; i += 1) {
          makeImpl(true, i);
          var lostPoint = QRUtil.getLostPoint(_this);
          if (i == 0 || minLostPoint > lostPoint) {
            minLostPoint = lostPoint;
            pattern = i;
          }
        }
        return pattern;
      };
      var setupTimingPattern = function() {
        for (var r = 8; r < _moduleCount - 8; r += 1) {
          if (_modules[r][6] != null) {
            continue;
          }
          _modules[r][6] = r % 2 == 0;
        }
        for (var c = 8; c < _moduleCount - 8; c += 1) {
          if (_modules[6][c] != null) {
            continue;
          }
          _modules[6][c] = c % 2 == 0;
        }
      };
      var setupPositionAdjustPattern = function() {
        var pos = QRUtil.getPatternPosition(_typeNumber);
        for (var i = 0; i < pos.length; i += 1) {
          for (var j = 0; j < pos.length; j += 1) {
            var row = pos[i];
            var col = pos[j];
            if (_modules[row][col] != null) {
              continue;
            }
            for (var r = -2; r <= 2; r += 1) {
              for (var c = -2; c <= 2; c += 1) {
                if (r == -2 || r == 2 || c == -2 || c == 2 || r == 0 && c == 0) {
                  _modules[row + r][col + c] = true;
                } else {
                  _modules[row + r][col + c] = false;
                }
              }
            }
          }
        }
      };
      var setupTypeNumber = function(test) {
        var bits = QRUtil.getBCHTypeNumber(_typeNumber);
        for (var i = 0; i < 18; i += 1) {
          var mod = !test && (bits >> i & 1) == 1;
          _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
        }
        for (var i = 0; i < 18; i += 1) {
          var mod = !test && (bits >> i & 1) == 1;
          _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
        }
      };
      var setupTypeInfo = function(test, maskPattern) {
        var data = _errorCorrectionLevel << 3 | maskPattern;
        var bits = QRUtil.getBCHTypeInfo(data);
        for (var i = 0; i < 15; i += 1) {
          var mod = !test && (bits >> i & 1) == 1;
          if (i < 6) {
            _modules[i][8] = mod;
          } else if (i < 8) {
            _modules[i + 1][8] = mod;
          } else {
            _modules[_moduleCount - 15 + i][8] = mod;
          }
        }
        for (var i = 0; i < 15; i += 1) {
          var mod = !test && (bits >> i & 1) == 1;
          if (i < 8) {
            _modules[8][_moduleCount - i - 1] = mod;
          } else if (i < 9) {
            _modules[8][15 - i - 1 + 1] = mod;
          } else {
            _modules[8][15 - i - 1] = mod;
          }
        }
        _modules[_moduleCount - 8][8] = !test;
      };
      var mapData = function(data, maskPattern) {
        var inc = -1;
        var row = _moduleCount - 1;
        var bitIndex = 7;
        var byteIndex = 0;
        var maskFunc = QRUtil.getMaskFunction(maskPattern);
        for (var col = _moduleCount - 1; col > 0; col -= 2) {
          if (col == 6) col -= 1;
          while (true) {
            for (var c = 0; c < 2; c += 1) {
              if (_modules[row][col - c] == null) {
                var dark = false;
                if (byteIndex < data.length) {
                  dark = (data[byteIndex] >>> bitIndex & 1) == 1;
                }
                var mask = maskFunc(row, col - c);
                if (mask) {
                  dark = !dark;
                }
                _modules[row][col - c] = dark;
                bitIndex -= 1;
                if (bitIndex == -1) {
                  byteIndex += 1;
                  bitIndex = 7;
                }
              }
            }
            row += inc;
            if (row < 0 || _moduleCount <= row) {
              row -= inc;
              inc = -inc;
              break;
            }
          }
        }
      };
      var createBytes = function(buffer, rsBlocks) {
        var offset = 0;
        var maxDcCount = 0;
        var maxEcCount = 0;
        var dcdata = new Array(rsBlocks.length);
        var ecdata = new Array(rsBlocks.length);
        for (var r = 0; r < rsBlocks.length; r += 1) {
          var dcCount = rsBlocks[r].dataCount;
          var ecCount = rsBlocks[r].totalCount - dcCount;
          maxDcCount = Math.max(maxDcCount, dcCount);
          maxEcCount = Math.max(maxEcCount, ecCount);
          dcdata[r] = new Array(dcCount);
          for (var i = 0; i < dcdata[r].length; i += 1) {
            dcdata[r][i] = 255 & buffer.getBuffer()[i + offset];
          }
          offset += dcCount;
          var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
          var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);
          var modPoly = rawPoly.mod(rsPoly);
          ecdata[r] = new Array(rsPoly.getLength() - 1);
          for (var i = 0; i < ecdata[r].length; i += 1) {
            var modIndex = i + modPoly.getLength() - ecdata[r].length;
            ecdata[r][i] = modIndex >= 0 ? modPoly.getAt(modIndex) : 0;
          }
        }
        var totalCodeCount = 0;
        for (var i = 0; i < rsBlocks.length; i += 1) {
          totalCodeCount += rsBlocks[i].totalCount;
        }
        var data = new Array(totalCodeCount);
        var index = 0;
        for (var i = 0; i < maxDcCount; i += 1) {
          for (var r = 0; r < rsBlocks.length; r += 1) {
            if (i < dcdata[r].length) {
              data[index] = dcdata[r][i];
              index += 1;
            }
          }
        }
        for (var i = 0; i < maxEcCount; i += 1) {
          for (var r = 0; r < rsBlocks.length; r += 1) {
            if (i < ecdata[r].length) {
              data[index] = ecdata[r][i];
              index += 1;
            }
          }
        }
        return data;
      };
      var createData = function(typeNumber2, errorCorrectionLevel2, dataList) {
        var rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, errorCorrectionLevel2);
        var buffer = qrBitBuffer();
        for (var i = 0; i < dataList.length; i += 1) {
          var data = dataList[i];
          buffer.put(data.getMode(), 4);
          buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
          data.write(buffer);
        }
        var totalDataCount = 0;
        for (var i = 0; i < rsBlocks.length; i += 1) {
          totalDataCount += rsBlocks[i].dataCount;
        }
        if (buffer.getLengthInBits() > totalDataCount * 8) {
          throw "code length overflow. (" + buffer.getLengthInBits() + ">" + totalDataCount * 8 + ")";
        }
        if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
          buffer.put(0, 4);
        }
        while (buffer.getLengthInBits() % 8 != 0) {
          buffer.putBit(false);
        }
        while (true) {
          if (buffer.getLengthInBits() >= totalDataCount * 8) {
            break;
          }
          buffer.put(PAD0, 8);
          if (buffer.getLengthInBits() >= totalDataCount * 8) {
            break;
          }
          buffer.put(PAD1, 8);
        }
        return createBytes(buffer, rsBlocks);
      };
      _this.addData = function(data, mode) {
        mode = mode || "Byte";
        var newData = null;
        switch (mode) {
          case "Numeric":
            newData = qrNumber(data);
            break;
          case "Alphanumeric":
            newData = qrAlphaNum(data);
            break;
          case "Byte":
            newData = qr8BitByte(data);
            break;
          case "Kanji":
            newData = qrKanji(data);
            break;
          default:
            throw "mode:" + mode;
        }
        _dataList.push(newData);
        _dataCache = null;
      };
      _this.isDark = function(row, col) {
        if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
          throw row + "," + col;
        }
        return _modules[row][col];
      };
      _this.getModuleCount = function() {
        return _moduleCount;
      };
      _this.make = function() {
        if (_typeNumber < 1) {
          var typeNumber2 = 1;
          for (; typeNumber2 < 40; typeNumber2++) {
            var rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, _errorCorrectionLevel);
            var buffer = qrBitBuffer();
            for (var i = 0; i < _dataList.length; i++) {
              var data = _dataList[i];
              buffer.put(data.getMode(), 4);
              buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
              data.write(buffer);
            }
            var totalDataCount = 0;
            for (var i = 0; i < rsBlocks.length; i++) {
              totalDataCount += rsBlocks[i].dataCount;
            }
            if (buffer.getLengthInBits() <= totalDataCount * 8) {
              break;
            }
          }
          _typeNumber = typeNumber2;
        }
        makeImpl(false, getBestMaskPattern());
      };
      _this.createTableTag = function(cellSize, margin) {
        cellSize = cellSize || 2;
        margin = typeof margin == "undefined" ? cellSize * 4 : margin;
        var qrHtml = "";
        qrHtml += '<table style="';
        qrHtml += " border-width: 0px; border-style: none;";
        qrHtml += " border-collapse: collapse;";
        qrHtml += " padding: 0px; margin: " + margin + "px;";
        qrHtml += '">';
        qrHtml += "<tbody>";
        for (var r = 0; r < _this.getModuleCount(); r += 1) {
          qrHtml += "<tr>";
          for (var c = 0; c < _this.getModuleCount(); c += 1) {
            qrHtml += '<td style="';
            qrHtml += " border-width: 0px; border-style: none;";
            qrHtml += " border-collapse: collapse;";
            qrHtml += " padding: 0px; margin: 0px;";
            qrHtml += " width: " + cellSize + "px;";
            qrHtml += " height: " + cellSize + "px;";
            qrHtml += " background-color: ";
            qrHtml += _this.isDark(r, c) ? "#000000" : "#ffffff";
            qrHtml += ";";
            qrHtml += '"/>';
          }
          qrHtml += "</tr>";
        }
        qrHtml += "</tbody>";
        qrHtml += "</table>";
        return qrHtml;
      };
      _this.createSvgTag = function(cellSize, margin, alt, title) {
        var opts = {};
        if (typeof arguments[0] == "object") {
          opts = arguments[0];
          cellSize = opts.cellSize;
          margin = opts.margin;
          alt = opts.alt;
          title = opts.title;
        }
        cellSize = cellSize || 2;
        margin = typeof margin == "undefined" ? cellSize * 4 : margin;
        alt = typeof alt === "string" ? { text: alt } : alt || {};
        alt.text = alt.text || null;
        alt.id = alt.text ? alt.id || "qrcode-description" : null;
        title = typeof title === "string" ? { text: title } : title || {};
        title.text = title.text || null;
        title.id = title.text ? title.id || "qrcode-title" : null;
        var size = _this.getModuleCount() * cellSize + margin * 2;
        var c, mc, r, mr, qrSvg = "", rect;
        rect = "l" + cellSize + ",0 0," + cellSize + " -" + cellSize + ",0 0,-" + cellSize + "z ";
        qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
        qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : "";
        qrSvg += ' viewBox="0 0 ' + size + " " + size + '" ';
        qrSvg += ' preserveAspectRatio="xMinYMin meet"';
        qrSvg += title.text || alt.text ? ' role="img" aria-labelledby="' + escapeXml([title.id, alt.id].join(" ").trim()) + '"' : "";
        qrSvg += ">";
        qrSvg += title.text ? '<title id="' + escapeXml(title.id) + '">' + escapeXml(title.text) + "</title>" : "";
        qrSvg += alt.text ? '<description id="' + escapeXml(alt.id) + '">' + escapeXml(alt.text) + "</description>" : "";
        qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
        qrSvg += '<path d="';
        for (r = 0; r < _this.getModuleCount(); r += 1) {
          mr = r * cellSize + margin;
          for (c = 0; c < _this.getModuleCount(); c += 1) {
            if (_this.isDark(r, c)) {
              mc = c * cellSize + margin;
              qrSvg += "M" + mc + "," + mr + rect;
            }
          }
        }
        qrSvg += '" stroke="transparent" fill="black"/>';
        qrSvg += "</svg>";
        return qrSvg;
      };
      _this.createDataURL = function(cellSize, margin) {
        cellSize = cellSize || 2;
        margin = typeof margin == "undefined" ? cellSize * 4 : margin;
        var size = _this.getModuleCount() * cellSize + margin * 2;
        var min = margin;
        var max = size - margin;
        return createDataURL(size, size, function(x, y) {
          if (min <= x && x < max && min <= y && y < max) {
            var c = Math.floor((x - min) / cellSize);
            var r = Math.floor((y - min) / cellSize);
            return _this.isDark(r, c) ? 0 : 1;
          } else {
            return 1;
          }
        });
      };
      _this.createImgTag = function(cellSize, margin, alt) {
        cellSize = cellSize || 2;
        margin = typeof margin == "undefined" ? cellSize * 4 : margin;
        var size = _this.getModuleCount() * cellSize + margin * 2;
        var img = "";
        img += "<img";
        img += ' src="';
        img += _this.createDataURL(cellSize, margin);
        img += '"';
        img += ' width="';
        img += size;
        img += '"';
        img += ' height="';
        img += size;
        img += '"';
        if (alt) {
          img += ' alt="';
          img += escapeXml(alt);
          img += '"';
        }
        img += "/>";
        return img;
      };
      var escapeXml = function(s) {
        var escaped = "";
        for (var i = 0; i < s.length; i += 1) {
          var c = s.charAt(i);
          switch (c) {
            case "<":
              escaped += "&lt;";
              break;
            case ">":
              escaped += "&gt;";
              break;
            case "&":
              escaped += "&amp;";
              break;
            case '"':
              escaped += "&quot;";
              break;
            default:
              escaped += c;
              break;
          }
        }
        return escaped;
      };
      var _createHalfASCII = function(margin) {
        var cellSize = 1;
        margin = typeof margin == "undefined" ? cellSize * 2 : margin;
        var size = _this.getModuleCount() * cellSize + margin * 2;
        var min = margin;
        var max = size - margin;
        var y, x, r1, r2, p;
        var blocks = {
          "\u2588\u2588": "\u2588",
          "\u2588 ": "\u2580",
          " \u2588": "\u2584",
          "  ": " "
        };
        var blocksLastLineNoMargin = {
          "\u2588\u2588": "\u2580",
          "\u2588 ": "\u2580",
          " \u2588": " ",
          "  ": " "
        };
        var ascii = "";
        for (y = 0; y < size; y += 2) {
          r1 = Math.floor((y - min) / cellSize);
          r2 = Math.floor((y + 1 - min) / cellSize);
          for (x = 0; x < size; x += 1) {
            p = "\u2588";
            if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
              p = " ";
            }
            if (min <= x && x < max && min <= y + 1 && y + 1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
              p += " ";
            } else {
              p += "\u2588";
            }
            ascii += margin < 1 && y + 1 >= max ? blocksLastLineNoMargin[p] : blocks[p];
          }
          ascii += "\n";
        }
        if (size % 2 && margin > 0) {
          return ascii.substring(0, ascii.length - size - 1) + Array(size + 1).join("\u2580");
        }
        return ascii.substring(0, ascii.length - 1);
      };
      _this.createASCII = function(cellSize, margin) {
        cellSize = cellSize || 1;
        if (cellSize < 2) {
          return _createHalfASCII(margin);
        }
        cellSize -= 1;
        margin = typeof margin == "undefined" ? cellSize * 2 : margin;
        var size = _this.getModuleCount() * cellSize + margin * 2;
        var min = margin;
        var max = size - margin;
        var y, x, r, p;
        var white = Array(cellSize + 1).join("\u2588\u2588");
        var black = Array(cellSize + 1).join("  ");
        var ascii = "";
        var line = "";
        for (y = 0; y < size; y += 1) {
          r = Math.floor((y - min) / cellSize);
          line = "";
          for (x = 0; x < size; x += 1) {
            p = 1;
            if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
              p = 0;
            }
            line += p ? white : black;
          }
          for (r = 0; r < cellSize; r += 1) {
            ascii += line + "\n";
          }
        }
        return ascii.substring(0, ascii.length - 1);
      };
      _this.renderTo2dContext = function(context, cellSize) {
        cellSize = cellSize || 2;
        var length = _this.getModuleCount();
        for (var row = 0; row < length; row++) {
          for (var col = 0; col < length; col++) {
            context.fillStyle = _this.isDark(row, col) ? "black" : "white";
            context.fillRect(row * cellSize, col * cellSize, cellSize, cellSize);
          }
        }
      };
      return _this;
    };
    qrcode2.stringToBytesFuncs = {
      "default": function(s) {
        var bytes = [];
        for (var i = 0; i < s.length; i += 1) {
          var c = s.charCodeAt(i);
          bytes.push(c & 255);
        }
        return bytes;
      }
    };
    qrcode2.stringToBytes = qrcode2.stringToBytesFuncs["default"];
    qrcode2.createStringToBytes = function(unicodeData, numChars) {
      var unicodeMap = (function() {
        var bin = base64DecodeInputStream(unicodeData);
        var read = function() {
          var b = bin.read();
          if (b == -1) throw "eof";
          return b;
        };
        var count = 0;
        var unicodeMap2 = {};
        while (true) {
          var b0 = bin.read();
          if (b0 == -1) break;
          var b1 = read();
          var b2 = read();
          var b3 = read();
          var k = String.fromCharCode(b0 << 8 | b1);
          var v = b2 << 8 | b3;
          unicodeMap2[k] = v;
          count += 1;
        }
        if (count != numChars) {
          throw count + " != " + numChars;
        }
        return unicodeMap2;
      })();
      var unknownChar = "?".charCodeAt(0);
      return function(s) {
        var bytes = [];
        for (var i = 0; i < s.length; i += 1) {
          var c = s.charCodeAt(i);
          if (c < 128) {
            bytes.push(c);
          } else {
            var b = unicodeMap[s.charAt(i)];
            if (typeof b == "number") {
              if ((b & 255) == b) {
                bytes.push(b);
              } else {
                bytes.push(b >>> 8);
                bytes.push(b & 255);
              }
            } else {
              bytes.push(unknownChar);
            }
          }
        }
        return bytes;
      };
    };
    var QRMode = {
      MODE_NUMBER: 1 << 0,
      MODE_ALPHA_NUM: 1 << 1,
      MODE_8BIT_BYTE: 1 << 2,
      MODE_KANJI: 1 << 3
    };
    var QRErrorCorrectionLevel = {
      L: 1,
      M: 0,
      Q: 3,
      H: 2
    };
    var QRMaskPattern = {
      PATTERN000: 0,
      PATTERN001: 1,
      PATTERN010: 2,
      PATTERN011: 3,
      PATTERN100: 4,
      PATTERN101: 5,
      PATTERN110: 6,
      PATTERN111: 7
    };
    var QRUtil = (function() {
      var PATTERN_POSITION_TABLE = [
        [],
        [6, 18],
        [6, 22],
        [6, 26],
        [6, 30],
        [6, 34],
        [6, 22, 38],
        [6, 24, 42],
        [6, 26, 46],
        [6, 28, 50],
        [6, 30, 54],
        [6, 32, 58],
        [6, 34, 62],
        [6, 26, 46, 66],
        [6, 26, 48, 70],
        [6, 26, 50, 74],
        [6, 30, 54, 78],
        [6, 30, 56, 82],
        [6, 30, 58, 86],
        [6, 34, 62, 90],
        [6, 28, 50, 72, 94],
        [6, 26, 50, 74, 98],
        [6, 30, 54, 78, 102],
        [6, 28, 54, 80, 106],
        [6, 32, 58, 84, 110],
        [6, 30, 58, 86, 114],
        [6, 34, 62, 90, 118],
        [6, 26, 50, 74, 98, 122],
        [6, 30, 54, 78, 102, 126],
        [6, 26, 52, 78, 104, 130],
        [6, 30, 56, 82, 108, 134],
        [6, 34, 60, 86, 112, 138],
        [6, 30, 58, 86, 114, 142],
        [6, 34, 62, 90, 118, 146],
        [6, 30, 54, 78, 102, 126, 150],
        [6, 24, 50, 76, 102, 128, 154],
        [6, 28, 54, 80, 106, 132, 158],
        [6, 32, 58, 84, 110, 136, 162],
        [6, 26, 54, 82, 110, 138, 166],
        [6, 30, 58, 86, 114, 142, 170]
      ];
      var G15 = 1 << 10 | 1 << 8 | 1 << 5 | 1 << 4 | 1 << 2 | 1 << 1 | 1 << 0;
      var G18 = 1 << 12 | 1 << 11 | 1 << 10 | 1 << 9 | 1 << 8 | 1 << 5 | 1 << 2 | 1 << 0;
      var G15_MASK = 1 << 14 | 1 << 12 | 1 << 10 | 1 << 4 | 1 << 1;
      var _this = {};
      var getBCHDigit = function(data) {
        var digit = 0;
        while (data != 0) {
          digit += 1;
          data >>>= 1;
        }
        return digit;
      };
      _this.getBCHTypeInfo = function(data) {
        var d = data << 10;
        while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
          d ^= G15 << getBCHDigit(d) - getBCHDigit(G15);
        }
        return (data << 10 | d) ^ G15_MASK;
      };
      _this.getBCHTypeNumber = function(data) {
        var d = data << 12;
        while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
          d ^= G18 << getBCHDigit(d) - getBCHDigit(G18);
        }
        return data << 12 | d;
      };
      _this.getPatternPosition = function(typeNumber) {
        return PATTERN_POSITION_TABLE[typeNumber - 1];
      };
      _this.getMaskFunction = function(maskPattern) {
        switch (maskPattern) {
          case QRMaskPattern.PATTERN000:
            return function(i, j) {
              return (i + j) % 2 == 0;
            };
          case QRMaskPattern.PATTERN001:
            return function(i, j) {
              return i % 2 == 0;
            };
          case QRMaskPattern.PATTERN010:
            return function(i, j) {
              return j % 3 == 0;
            };
          case QRMaskPattern.PATTERN011:
            return function(i, j) {
              return (i + j) % 3 == 0;
            };
          case QRMaskPattern.PATTERN100:
            return function(i, j) {
              return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 == 0;
            };
          case QRMaskPattern.PATTERN101:
            return function(i, j) {
              return i * j % 2 + i * j % 3 == 0;
            };
          case QRMaskPattern.PATTERN110:
            return function(i, j) {
              return (i * j % 2 + i * j % 3) % 2 == 0;
            };
          case QRMaskPattern.PATTERN111:
            return function(i, j) {
              return (i * j % 3 + (i + j) % 2) % 2 == 0;
            };
          default:
            throw "bad maskPattern:" + maskPattern;
        }
      };
      _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
        var a = qrPolynomial([1], 0);
        for (var i = 0; i < errorCorrectLength; i += 1) {
          a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0));
        }
        return a;
      };
      _this.getLengthInBits = function(mode, type) {
        if (1 <= type && type < 10) {
          switch (mode) {
            case QRMode.MODE_NUMBER:
              return 10;
            case QRMode.MODE_ALPHA_NUM:
              return 9;
            case QRMode.MODE_8BIT_BYTE:
              return 8;
            case QRMode.MODE_KANJI:
              return 8;
            default:
              throw "mode:" + mode;
          }
        } else if (type < 27) {
          switch (mode) {
            case QRMode.MODE_NUMBER:
              return 12;
            case QRMode.MODE_ALPHA_NUM:
              return 11;
            case QRMode.MODE_8BIT_BYTE:
              return 16;
            case QRMode.MODE_KANJI:
              return 10;
            default:
              throw "mode:" + mode;
          }
        } else if (type < 41) {
          switch (mode) {
            case QRMode.MODE_NUMBER:
              return 14;
            case QRMode.MODE_ALPHA_NUM:
              return 13;
            case QRMode.MODE_8BIT_BYTE:
              return 16;
            case QRMode.MODE_KANJI:
              return 12;
            default:
              throw "mode:" + mode;
          }
        } else {
          throw "type:" + type;
        }
      };
      _this.getLostPoint = function(qrcode3) {
        var moduleCount = qrcode3.getModuleCount();
        var lostPoint = 0;
        for (var row = 0; row < moduleCount; row += 1) {
          for (var col = 0; col < moduleCount; col += 1) {
            var sameCount = 0;
            var dark = qrcode3.isDark(row, col);
            for (var r = -1; r <= 1; r += 1) {
              if (row + r < 0 || moduleCount <= row + r) {
                continue;
              }
              for (var c = -1; c <= 1; c += 1) {
                if (col + c < 0 || moduleCount <= col + c) {
                  continue;
                }
                if (r == 0 && c == 0) {
                  continue;
                }
                if (dark == qrcode3.isDark(row + r, col + c)) {
                  sameCount += 1;
                }
              }
            }
            if (sameCount > 5) {
              lostPoint += 3 + sameCount - 5;
            }
          }
        }
        ;
        for (var row = 0; row < moduleCount - 1; row += 1) {
          for (var col = 0; col < moduleCount - 1; col += 1) {
            var count = 0;
            if (qrcode3.isDark(row, col)) count += 1;
            if (qrcode3.isDark(row + 1, col)) count += 1;
            if (qrcode3.isDark(row, col + 1)) count += 1;
            if (qrcode3.isDark(row + 1, col + 1)) count += 1;
            if (count == 0 || count == 4) {
              lostPoint += 3;
            }
          }
        }
        for (var row = 0; row < moduleCount; row += 1) {
          for (var col = 0; col < moduleCount - 6; col += 1) {
            if (qrcode3.isDark(row, col) && !qrcode3.isDark(row, col + 1) && qrcode3.isDark(row, col + 2) && qrcode3.isDark(row, col + 3) && qrcode3.isDark(row, col + 4) && !qrcode3.isDark(row, col + 5) && qrcode3.isDark(row, col + 6)) {
              lostPoint += 40;
            }
          }
        }
        for (var col = 0; col < moduleCount; col += 1) {
          for (var row = 0; row < moduleCount - 6; row += 1) {
            if (qrcode3.isDark(row, col) && !qrcode3.isDark(row + 1, col) && qrcode3.isDark(row + 2, col) && qrcode3.isDark(row + 3, col) && qrcode3.isDark(row + 4, col) && !qrcode3.isDark(row + 5, col) && qrcode3.isDark(row + 6, col)) {
              lostPoint += 40;
            }
          }
        }
        var darkCount = 0;
        for (var col = 0; col < moduleCount; col += 1) {
          for (var row = 0; row < moduleCount; row += 1) {
            if (qrcode3.isDark(row, col)) {
              darkCount += 1;
            }
          }
        }
        var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
        lostPoint += ratio * 10;
        return lostPoint;
      };
      return _this;
    })();
    var QRMath = (function() {
      var EXP_TABLE = new Array(256);
      var LOG_TABLE = new Array(256);
      for (var i = 0; i < 8; i += 1) {
        EXP_TABLE[i] = 1 << i;
      }
      for (var i = 8; i < 256; i += 1) {
        EXP_TABLE[i] = EXP_TABLE[i - 4] ^ EXP_TABLE[i - 5] ^ EXP_TABLE[i - 6] ^ EXP_TABLE[i - 8];
      }
      for (var i = 0; i < 255; i += 1) {
        LOG_TABLE[EXP_TABLE[i]] = i;
      }
      var _this = {};
      _this.glog = function(n) {
        if (n < 1) {
          throw "glog(" + n + ")";
        }
        return LOG_TABLE[n];
      };
      _this.gexp = function(n) {
        while (n < 0) {
          n += 255;
        }
        while (n >= 256) {
          n -= 255;
        }
        return EXP_TABLE[n];
      };
      return _this;
    })();
    function qrPolynomial(num2, shift) {
      if (typeof num2.length == "undefined") {
        throw num2.length + "/" + shift;
      }
      var _num = (function() {
        var offset = 0;
        while (offset < num2.length && num2[offset] == 0) {
          offset += 1;
        }
        var _num2 = new Array(num2.length - offset + shift);
        for (var i = 0; i < num2.length - offset; i += 1) {
          _num2[i] = num2[i + offset];
        }
        return _num2;
      })();
      var _this = {};
      _this.getAt = function(index) {
        return _num[index];
      };
      _this.getLength = function() {
        return _num.length;
      };
      _this.multiply = function(e) {
        var num3 = new Array(_this.getLength() + e.getLength() - 1);
        for (var i = 0; i < _this.getLength(); i += 1) {
          for (var j = 0; j < e.getLength(); j += 1) {
            num3[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i)) + QRMath.glog(e.getAt(j)));
          }
        }
        return qrPolynomial(num3, 0);
      };
      _this.mod = function(e) {
        if (_this.getLength() - e.getLength() < 0) {
          return _this;
        }
        var ratio = QRMath.glog(_this.getAt(0)) - QRMath.glog(e.getAt(0));
        var num3 = new Array(_this.getLength());
        for (var i = 0; i < _this.getLength(); i += 1) {
          num3[i] = _this.getAt(i);
        }
        for (var i = 0; i < e.getLength(); i += 1) {
          num3[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i)) + ratio);
        }
        return qrPolynomial(num3, 0).mod(e);
      };
      return _this;
    }
    ;
    var QRRSBlock = (function() {
      var RS_BLOCK_TABLE = [
        // L
        // M
        // Q
        // H
        // 1
        [1, 26, 19],
        [1, 26, 16],
        [1, 26, 13],
        [1, 26, 9],
        // 2
        [1, 44, 34],
        [1, 44, 28],
        [1, 44, 22],
        [1, 44, 16],
        // 3
        [1, 70, 55],
        [1, 70, 44],
        [2, 35, 17],
        [2, 35, 13],
        // 4
        [1, 100, 80],
        [2, 50, 32],
        [2, 50, 24],
        [4, 25, 9],
        // 5
        [1, 134, 108],
        [2, 67, 43],
        [2, 33, 15, 2, 34, 16],
        [2, 33, 11, 2, 34, 12],
        // 6
        [2, 86, 68],
        [4, 43, 27],
        [4, 43, 19],
        [4, 43, 15],
        // 7
        [2, 98, 78],
        [4, 49, 31],
        [2, 32, 14, 4, 33, 15],
        [4, 39, 13, 1, 40, 14],
        // 8
        [2, 121, 97],
        [2, 60, 38, 2, 61, 39],
        [4, 40, 18, 2, 41, 19],
        [4, 40, 14, 2, 41, 15],
        // 9
        [2, 146, 116],
        [3, 58, 36, 2, 59, 37],
        [4, 36, 16, 4, 37, 17],
        [4, 36, 12, 4, 37, 13],
        // 10
        [2, 86, 68, 2, 87, 69],
        [4, 69, 43, 1, 70, 44],
        [6, 43, 19, 2, 44, 20],
        [6, 43, 15, 2, 44, 16],
        // 11
        [4, 101, 81],
        [1, 80, 50, 4, 81, 51],
        [4, 50, 22, 4, 51, 23],
        [3, 36, 12, 8, 37, 13],
        // 12
        [2, 116, 92, 2, 117, 93],
        [6, 58, 36, 2, 59, 37],
        [4, 46, 20, 6, 47, 21],
        [7, 42, 14, 4, 43, 15],
        // 13
        [4, 133, 107],
        [8, 59, 37, 1, 60, 38],
        [8, 44, 20, 4, 45, 21],
        [12, 33, 11, 4, 34, 12],
        // 14
        [3, 145, 115, 1, 146, 116],
        [4, 64, 40, 5, 65, 41],
        [11, 36, 16, 5, 37, 17],
        [11, 36, 12, 5, 37, 13],
        // 15
        [5, 109, 87, 1, 110, 88],
        [5, 65, 41, 5, 66, 42],
        [5, 54, 24, 7, 55, 25],
        [11, 36, 12, 7, 37, 13],
        // 16
        [5, 122, 98, 1, 123, 99],
        [7, 73, 45, 3, 74, 46],
        [15, 43, 19, 2, 44, 20],
        [3, 45, 15, 13, 46, 16],
        // 17
        [1, 135, 107, 5, 136, 108],
        [10, 74, 46, 1, 75, 47],
        [1, 50, 22, 15, 51, 23],
        [2, 42, 14, 17, 43, 15],
        // 18
        [5, 150, 120, 1, 151, 121],
        [9, 69, 43, 4, 70, 44],
        [17, 50, 22, 1, 51, 23],
        [2, 42, 14, 19, 43, 15],
        // 19
        [3, 141, 113, 4, 142, 114],
        [3, 70, 44, 11, 71, 45],
        [17, 47, 21, 4, 48, 22],
        [9, 39, 13, 16, 40, 14],
        // 20
        [3, 135, 107, 5, 136, 108],
        [3, 67, 41, 13, 68, 42],
        [15, 54, 24, 5, 55, 25],
        [15, 43, 15, 10, 44, 16],
        // 21
        [4, 144, 116, 4, 145, 117],
        [17, 68, 42],
        [17, 50, 22, 6, 51, 23],
        [19, 46, 16, 6, 47, 17],
        // 22
        [2, 139, 111, 7, 140, 112],
        [17, 74, 46],
        [7, 54, 24, 16, 55, 25],
        [34, 37, 13],
        // 23
        [4, 151, 121, 5, 152, 122],
        [4, 75, 47, 14, 76, 48],
        [11, 54, 24, 14, 55, 25],
        [16, 45, 15, 14, 46, 16],
        // 24
        [6, 147, 117, 4, 148, 118],
        [6, 73, 45, 14, 74, 46],
        [11, 54, 24, 16, 55, 25],
        [30, 46, 16, 2, 47, 17],
        // 25
        [8, 132, 106, 4, 133, 107],
        [8, 75, 47, 13, 76, 48],
        [7, 54, 24, 22, 55, 25],
        [22, 45, 15, 13, 46, 16],
        // 26
        [10, 142, 114, 2, 143, 115],
        [19, 74, 46, 4, 75, 47],
        [28, 50, 22, 6, 51, 23],
        [33, 46, 16, 4, 47, 17],
        // 27
        [8, 152, 122, 4, 153, 123],
        [22, 73, 45, 3, 74, 46],
        [8, 53, 23, 26, 54, 24],
        [12, 45, 15, 28, 46, 16],
        // 28
        [3, 147, 117, 10, 148, 118],
        [3, 73, 45, 23, 74, 46],
        [4, 54, 24, 31, 55, 25],
        [11, 45, 15, 31, 46, 16],
        // 29
        [7, 146, 116, 7, 147, 117],
        [21, 73, 45, 7, 74, 46],
        [1, 53, 23, 37, 54, 24],
        [19, 45, 15, 26, 46, 16],
        // 30
        [5, 145, 115, 10, 146, 116],
        [19, 75, 47, 10, 76, 48],
        [15, 54, 24, 25, 55, 25],
        [23, 45, 15, 25, 46, 16],
        // 31
        [13, 145, 115, 3, 146, 116],
        [2, 74, 46, 29, 75, 47],
        [42, 54, 24, 1, 55, 25],
        [23, 45, 15, 28, 46, 16],
        // 32
        [17, 145, 115],
        [10, 74, 46, 23, 75, 47],
        [10, 54, 24, 35, 55, 25],
        [19, 45, 15, 35, 46, 16],
        // 33
        [17, 145, 115, 1, 146, 116],
        [14, 74, 46, 21, 75, 47],
        [29, 54, 24, 19, 55, 25],
        [11, 45, 15, 46, 46, 16],
        // 34
        [13, 145, 115, 6, 146, 116],
        [14, 74, 46, 23, 75, 47],
        [44, 54, 24, 7, 55, 25],
        [59, 46, 16, 1, 47, 17],
        // 35
        [12, 151, 121, 7, 152, 122],
        [12, 75, 47, 26, 76, 48],
        [39, 54, 24, 14, 55, 25],
        [22, 45, 15, 41, 46, 16],
        // 36
        [6, 151, 121, 14, 152, 122],
        [6, 75, 47, 34, 76, 48],
        [46, 54, 24, 10, 55, 25],
        [2, 45, 15, 64, 46, 16],
        // 37
        [17, 152, 122, 4, 153, 123],
        [29, 74, 46, 14, 75, 47],
        [49, 54, 24, 10, 55, 25],
        [24, 45, 15, 46, 46, 16],
        // 38
        [4, 152, 122, 18, 153, 123],
        [13, 74, 46, 32, 75, 47],
        [48, 54, 24, 14, 55, 25],
        [42, 45, 15, 32, 46, 16],
        // 39
        [20, 147, 117, 4, 148, 118],
        [40, 75, 47, 7, 76, 48],
        [43, 54, 24, 22, 55, 25],
        [10, 45, 15, 67, 46, 16],
        // 40
        [19, 148, 118, 6, 149, 119],
        [18, 75, 47, 31, 76, 48],
        [34, 54, 24, 34, 55, 25],
        [20, 45, 15, 61, 46, 16]
      ];
      var qrRSBlock = function(totalCount, dataCount) {
        var _this2 = {};
        _this2.totalCount = totalCount;
        _this2.dataCount = dataCount;
        return _this2;
      };
      var _this = {};
      var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {
        switch (errorCorrectionLevel) {
          case QRErrorCorrectionLevel.L:
            return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
          case QRErrorCorrectionLevel.M:
            return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
          case QRErrorCorrectionLevel.Q:
            return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
          case QRErrorCorrectionLevel.H:
            return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
          default:
            return void 0;
        }
      };
      _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {
        var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);
        if (typeof rsBlock == "undefined") {
          throw "bad rs block @ typeNumber:" + typeNumber + "/errorCorrectionLevel:" + errorCorrectionLevel;
        }
        var length = rsBlock.length / 3;
        var list = [];
        for (var i = 0; i < length; i += 1) {
          var count = rsBlock[i * 3 + 0];
          var totalCount = rsBlock[i * 3 + 1];
          var dataCount = rsBlock[i * 3 + 2];
          for (var j = 0; j < count; j += 1) {
            list.push(qrRSBlock(totalCount, dataCount));
          }
        }
        return list;
      };
      return _this;
    })();
    var qrBitBuffer = function() {
      var _buffer = [];
      var _length = 0;
      var _this = {};
      _this.getBuffer = function() {
        return _buffer;
      };
      _this.getAt = function(index) {
        var bufIndex = Math.floor(index / 8);
        return (_buffer[bufIndex] >>> 7 - index % 8 & 1) == 1;
      };
      _this.put = function(num2, length) {
        for (var i = 0; i < length; i += 1) {
          _this.putBit((num2 >>> length - i - 1 & 1) == 1);
        }
      };
      _this.getLengthInBits = function() {
        return _length;
      };
      _this.putBit = function(bit) {
        var bufIndex = Math.floor(_length / 8);
        if (_buffer.length <= bufIndex) {
          _buffer.push(0);
        }
        if (bit) {
          _buffer[bufIndex] |= 128 >>> _length % 8;
        }
        _length += 1;
      };
      return _this;
    };
    var qrNumber = function(data) {
      var _mode = QRMode.MODE_NUMBER;
      var _data = data;
      var _this = {};
      _this.getMode = function() {
        return _mode;
      };
      _this.getLength = function(buffer) {
        return _data.length;
      };
      _this.write = function(buffer) {
        var data2 = _data;
        var i = 0;
        while (i + 2 < data2.length) {
          buffer.put(strToNum(data2.substring(i, i + 3)), 10);
          i += 3;
        }
        if (i < data2.length) {
          if (data2.length - i == 1) {
            buffer.put(strToNum(data2.substring(i, i + 1)), 4);
          } else if (data2.length - i == 2) {
            buffer.put(strToNum(data2.substring(i, i + 2)), 7);
          }
        }
      };
      var strToNum = function(s) {
        var num2 = 0;
        for (var i = 0; i < s.length; i += 1) {
          num2 = num2 * 10 + chatToNum(s.charAt(i));
        }
        return num2;
      };
      var chatToNum = function(c) {
        if ("0" <= c && c <= "9") {
          return c.charCodeAt(0) - "0".charCodeAt(0);
        }
        throw "illegal char :" + c;
      };
      return _this;
    };
    var qrAlphaNum = function(data) {
      var _mode = QRMode.MODE_ALPHA_NUM;
      var _data = data;
      var _this = {};
      _this.getMode = function() {
        return _mode;
      };
      _this.getLength = function(buffer) {
        return _data.length;
      };
      _this.write = function(buffer) {
        var s = _data;
        var i = 0;
        while (i + 1 < s.length) {
          buffer.put(
            getCode(s.charAt(i)) * 45 + getCode(s.charAt(i + 1)),
            11
          );
          i += 2;
        }
        if (i < s.length) {
          buffer.put(getCode(s.charAt(i)), 6);
        }
      };
      var getCode = function(c) {
        if ("0" <= c && c <= "9") {
          return c.charCodeAt(0) - "0".charCodeAt(0);
        } else if ("A" <= c && c <= "Z") {
          return c.charCodeAt(0) - "A".charCodeAt(0) + 10;
        } else {
          switch (c) {
            case " ":
              return 36;
            case "$":
              return 37;
            case "%":
              return 38;
            case "*":
              return 39;
            case "+":
              return 40;
            case "-":
              return 41;
            case ".":
              return 42;
            case "/":
              return 43;
            case ":":
              return 44;
            default:
              throw "illegal char :" + c;
          }
        }
      };
      return _this;
    };
    var qr8BitByte = function(data) {
      var _mode = QRMode.MODE_8BIT_BYTE;
      var _data = data;
      var _bytes = qrcode2.stringToBytes(data);
      var _this = {};
      _this.getMode = function() {
        return _mode;
      };
      _this.getLength = function(buffer) {
        return _bytes.length;
      };
      _this.write = function(buffer) {
        for (var i = 0; i < _bytes.length; i += 1) {
          buffer.put(_bytes[i], 8);
        }
      };
      return _this;
    };
    var qrKanji = function(data) {
      var _mode = QRMode.MODE_KANJI;
      var _data = data;
      var stringToBytes = qrcode2.stringToBytesFuncs["SJIS"];
      if (!stringToBytes) {
        throw "sjis not supported.";
      }
      !(function(c, code) {
        var test = stringToBytes(c);
        if (test.length != 2 || (test[0] << 8 | test[1]) != code) {
          throw "sjis not supported.";
        }
      })("\u53CB", 38726);
      var _bytes = stringToBytes(data);
      var _this = {};
      _this.getMode = function() {
        return _mode;
      };
      _this.getLength = function(buffer) {
        return ~~(_bytes.length / 2);
      };
      _this.write = function(buffer) {
        var data2 = _bytes;
        var i = 0;
        while (i + 1 < data2.length) {
          var c = (255 & data2[i]) << 8 | 255 & data2[i + 1];
          if (33088 <= c && c <= 40956) {
            c -= 33088;
          } else if (57408 <= c && c <= 60351) {
            c -= 49472;
          } else {
            throw "illegal char at " + (i + 1) + "/" + c;
          }
          c = (c >>> 8 & 255) * 192 + (c & 255);
          buffer.put(c, 13);
          i += 2;
        }
        if (i < data2.length) {
          throw "illegal char at " + (i + 1);
        }
      };
      return _this;
    };
    var byteArrayOutputStream = function() {
      var _bytes = [];
      var _this = {};
      _this.writeByte = function(b) {
        _bytes.push(b & 255);
      };
      _this.writeShort = function(i) {
        _this.writeByte(i);
        _this.writeByte(i >>> 8);
      };
      _this.writeBytes = function(b, off, len) {
        off = off || 0;
        len = len || b.length;
        for (var i = 0; i < len; i += 1) {
          _this.writeByte(b[i + off]);
        }
      };
      _this.writeString = function(s) {
        for (var i = 0; i < s.length; i += 1) {
          _this.writeByte(s.charCodeAt(i));
        }
      };
      _this.toByteArray = function() {
        return _bytes;
      };
      _this.toString = function() {
        var s = "";
        s += "[";
        for (var i = 0; i < _bytes.length; i += 1) {
          if (i > 0) {
            s += ",";
          }
          s += _bytes[i];
        }
        s += "]";
        return s;
      };
      return _this;
    };
    var base64EncodeOutputStream = function() {
      var _buffer = 0;
      var _buflen = 0;
      var _length = 0;
      var _base64 = "";
      var _this = {};
      var writeEncoded = function(b) {
        _base64 += String.fromCharCode(encode(b & 63));
      };
      var encode = function(n) {
        if (n < 0) {
        } else if (n < 26) {
          return 65 + n;
        } else if (n < 52) {
          return 97 + (n - 26);
        } else if (n < 62) {
          return 48 + (n - 52);
        } else if (n == 62) {
          return 43;
        } else if (n == 63) {
          return 47;
        }
        throw "n:" + n;
      };
      _this.writeByte = function(n) {
        _buffer = _buffer << 8 | n & 255;
        _buflen += 8;
        _length += 1;
        while (_buflen >= 6) {
          writeEncoded(_buffer >>> _buflen - 6);
          _buflen -= 6;
        }
      };
      _this.flush = function() {
        if (_buflen > 0) {
          writeEncoded(_buffer << 6 - _buflen);
          _buffer = 0;
          _buflen = 0;
        }
        if (_length % 3 != 0) {
          var padlen = 3 - _length % 3;
          for (var i = 0; i < padlen; i += 1) {
            _base64 += "=";
          }
        }
      };
      _this.toString = function() {
        return _base64;
      };
      return _this;
    };
    var base64DecodeInputStream = function(str) {
      var _str = str;
      var _pos = 0;
      var _buffer = 0;
      var _buflen = 0;
      var _this = {};
      _this.read = function() {
        while (_buflen < 8) {
          if (_pos >= _str.length) {
            if (_buflen == 0) {
              return -1;
            }
            throw "unexpected end of file./" + _buflen;
          }
          var c = _str.charAt(_pos);
          _pos += 1;
          if (c == "=") {
            _buflen = 0;
            return -1;
          } else if (c.match(/^\s$/)) {
            continue;
          }
          _buffer = _buffer << 6 | decode(c.charCodeAt(0));
          _buflen += 6;
        }
        var n = _buffer >>> _buflen - 8 & 255;
        _buflen -= 8;
        return n;
      };
      var decode = function(c) {
        if (65 <= c && c <= 90) {
          return c - 65;
        } else if (97 <= c && c <= 122) {
          return c - 97 + 26;
        } else if (48 <= c && c <= 57) {
          return c - 48 + 52;
        } else if (c == 43) {
          return 62;
        } else if (c == 47) {
          return 63;
        } else {
          throw "c:" + c;
        }
      };
      return _this;
    };
    var gifImage = function(width, height) {
      var _width = width;
      var _height = height;
      var _data = new Array(width * height);
      var _this = {};
      _this.setPixel = function(x, y, pixel) {
        _data[y * _width + x] = pixel;
      };
      _this.write = function(out) {
        out.writeString("GIF87a");
        out.writeShort(_width);
        out.writeShort(_height);
        out.writeByte(128);
        out.writeByte(0);
        out.writeByte(0);
        out.writeByte(0);
        out.writeByte(0);
        out.writeByte(0);
        out.writeByte(255);
        out.writeByte(255);
        out.writeByte(255);
        out.writeString(",");
        out.writeShort(0);
        out.writeShort(0);
        out.writeShort(_width);
        out.writeShort(_height);
        out.writeByte(0);
        var lzwMinCodeSize = 2;
        var raster = getLZWRaster(lzwMinCodeSize);
        out.writeByte(lzwMinCodeSize);
        var offset = 0;
        while (raster.length - offset > 255) {
          out.writeByte(255);
          out.writeBytes(raster, offset, 255);
          offset += 255;
        }
        out.writeByte(raster.length - offset);
        out.writeBytes(raster, offset, raster.length - offset);
        out.writeByte(0);
        out.writeString(";");
      };
      var bitOutputStream = function(out) {
        var _out = out;
        var _bitLength = 0;
        var _bitBuffer = 0;
        var _this2 = {};
        _this2.write = function(data, length) {
          if (data >>> length != 0) {
            throw "length over";
          }
          while (_bitLength + length >= 8) {
            _out.writeByte(255 & (data << _bitLength | _bitBuffer));
            length -= 8 - _bitLength;
            data >>>= 8 - _bitLength;
            _bitBuffer = 0;
            _bitLength = 0;
          }
          _bitBuffer = data << _bitLength | _bitBuffer;
          _bitLength = _bitLength + length;
        };
        _this2.flush = function() {
          if (_bitLength > 0) {
            _out.writeByte(_bitBuffer);
          }
        };
        return _this2;
      };
      var getLZWRaster = function(lzwMinCodeSize) {
        var clearCode = 1 << lzwMinCodeSize;
        var endCode = (1 << lzwMinCodeSize) + 1;
        var bitLength = lzwMinCodeSize + 1;
        var table = lzwTable();
        for (var i = 0; i < clearCode; i += 1) {
          table.add(String.fromCharCode(i));
        }
        table.add(String.fromCharCode(clearCode));
        table.add(String.fromCharCode(endCode));
        var byteOut = byteArrayOutputStream();
        var bitOut = bitOutputStream(byteOut);
        bitOut.write(clearCode, bitLength);
        var dataIndex = 0;
        var s = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;
        while (dataIndex < _data.length) {
          var c = String.fromCharCode(_data[dataIndex]);
          dataIndex += 1;
          if (table.contains(s + c)) {
            s = s + c;
          } else {
            bitOut.write(table.indexOf(s), bitLength);
            if (table.size() < 4095) {
              if (table.size() == 1 << bitLength) {
                bitLength += 1;
              }
              table.add(s + c);
            }
            s = c;
          }
        }
        bitOut.write(table.indexOf(s), bitLength);
        bitOut.write(endCode, bitLength);
        bitOut.flush();
        return byteOut.toByteArray();
      };
      var lzwTable = function() {
        var _map = {};
        var _size = 0;
        var _this2 = {};
        _this2.add = function(key) {
          if (_this2.contains(key)) {
            throw "dup key:" + key;
          }
          _map[key] = _size;
          _size += 1;
        };
        _this2.size = function() {
          return _size;
        };
        _this2.indexOf = function(key) {
          return _map[key];
        };
        _this2.contains = function(key) {
          return typeof _map[key] != "undefined";
        };
        return _this2;
      };
      return _this;
    };
    var createDataURL = function(width, height, getPixel) {
      var gif = gifImage(width, height);
      for (var y = 0; y < height; y += 1) {
        for (var x = 0; x < width; x += 1) {
          gif.setPixel(x, y, getPixel(x, y));
        }
      }
      var b = byteArrayOutputStream();
      gif.write(b);
      var base64 = base64EncodeOutputStream();
      var bytes = b.toByteArray();
      for (var i = 0; i < bytes.length; i += 1) {
        base64.writeByte(bytes[i]);
      }
      base64.flush();
      return "data:image/gif;base64," + base64;
    };
    return qrcode2;
  })();
  var qrcode_default = qrcode;

  // lib/proposal/engine.js
  var state = null;
  var doc = null;
  var media = {};
  var $ = (id) => doc.getElementById(id);
  var STRUCTS = [
    { k: "Standard", sub: "Ground Mount/ RCC Roof", mat: "GI Structure", img: "structLow", src: ["Normal", "RCC Ballast"] },
    { k: "RCC Structure", sub: "RCC Roof \u2013 Fixed Structure", mat: "GI Structure", img: "structLow", src: ["RCC Structure"] },
    { k: "Elevated 2 mtr", sub: "Elevated Residential Option - 2 mtr", mat: "GI Structure", img: "structure", src: ["Elevated"] },
    { k: "Elevated 3 mtr", sub: "Elevated Residential Option - 3 mtr", mat: "GI Structure", img: "structure", src: [] },
    { k: "Sheet Roof", sub: "Tin Shed / Sheet Roof", mat: "Aluminium Rail Structure", img: "structLow", src: ["Sheet Roof"] },
    { k: "Ground Mount", sub: "Ground Mount", mat: "GI Structure", img: "structLow", src: [] },
    { k: "Carport", sub: "Carport", mat: "GI Structure", img: "structure", src: [] }
  ];
  var BRAND_LABEL = { WAAREE: "Waaree", TATA: "Tata Power", ADANI: "Adani", PREMIER: "Premier", UTL: "UTL", TEJAS: "UrjaCon Tejas", MICROTEK: "Microtek", DEYE: "Deye", GOODWE: "GoodWe", SOLAX: "Solax", SOLIS: "Solis", FOX: "Fox ESS", POLYCAB: "Polycab" };
  var MONTH_PROFILE = [26e3, 27e3, 31500, 33600, 34500, 28e3, 18500, 19300, 26500, 28700, 24e3, 19300];
  var DOD = { "Li-ion": 0.81, "Lead Acid": 0.45 };
  var NDCR_STRUCT = { "Standard": "Ground Mount / RCC Ballast", "Sheet Roof": "Sheet Roof", "RCC Structure": "RCC Structure" };
  var DEF = {
    ref: "URC-298/P/1.1",
    date: "",
    cust: "Ramesh Sahu",
    contact: "",
    phone: "",
    addr: "Saraipali",
    locLink: "",
    plist: "CL",
    seg: "Domestic",
    sys: "On-Grid",
    region: "Chhattisgarh",
    dcr: "DCR",
    brandF: "",
    kwF: "",
    q: "",
    prodCode: "",
    kw: 3,
    kwp: "",
    phase: "1ph",
    structType: "Standard",
    structSub: "Ground Mount/ RCC Roof",
    structMat: "GI Structure",
    structLen: "As per site conditions",
    structWid: "As per site conditions",
    structAdd: "",
    earthType: "Aluminium",
    earthAdd: "",
    ecTxt2: "Multicore 16 Sqmm",
    acSize: "2C x 4 Sqmm",
    acMat: "Copper",
    acBrand: "Havells",
    acAdd: "",
    otherAdd: "",
    dcTxt2: "Polycab 1C x 4 Sqmm",
    batType: "Li-ion",
    batCount: 1,
    batVolt: 48,
    batAh: 100,
    batWar: "",
    batMax: "",
    panelBrand: "TATA",
    cellType: "P-Type Mono PERC",
    wp: 595,
    modules: "",
    panelWar: "25 Years",
    invBrand: "SOLIS",
    invModel: "",
    invCount: 1,
    invWar: "8 Years",
    wiOn: "off",
    manPrice: "",
    priceMode: "total",
    rate: 179500,
    gst: 8.9,
    projCost: "",
    descLine: "Roof Top Solar System Cost",
    subsidyOn: "auto",
    subCentral: "",
    subState: "",
    finOn: "on",
    expandKw: "",
    suitOn: "on",
    gstSplitOn: "off",
    sqftKw: 75,
    noteTxt: "",
    designLink: "",
    genKw: 1500,
    tariff: 7.5,
    treeF: 0.03584,
    co2F: 35,
    chartType: "monthly",
    escal: 3,
    cable: "Polycab/ Havells",
    wPerf: "25",
    wInv: "8",
    wBos: "5",
    bosTxt: "MNRE approved",
    d1: 7,
    d2: 15,
    d3: 20,
    d4: 10,
    prep: "Abhishek Agrawal",
    prepPhone: "+918881145000",
    prepCo: "Urjacon Infratech Pvt Ltd",
    advTxt: [
      "Predictable energy costs: lock in your electricity rates for decades and shield yourself from rising tariffs.",
      "Fast return on investment, within a few years.",
      "25 years linear performance warranty at an affordable cost.",
      "Highly efficient solar panels and inverter give the highest yields.",
      "Use free terrace / roof space to earn, and reduce heat on the top floor.",
      "Industry-leading onsite warranty for inverters.",
      "Reduce your carbon footprint with clean, renewable energy.",
      "Panels shield the roof and soften the sound of rain."
    ].join("\n"),
    scopeTxt: [
      "Preparation of Engineering Drawing, Design for solar structure and solar power plant as per relevant IS standard",
      "Supply of Solar Modules, Inverters, Structures, Cables, and Balance of Plant",
      "Installation of structure, solar modules, inverter, AC-DC cable, LT panel etc for solar power plant",
      "Installation of monitoring and controlling system for solar power plant",
      "Commissioning of Solar Power Plant and supply of power to LT panel of SGD",
      "Zero Export Device installation"
    ].join("\n"),
    custScopeTxt: ["Water for concrete works", "Power Required for operating tools & equipment"].join("\n"),
    termsTxt: [
      "Packing is included in the offer",
      "Transportation charges, civil and digging works are at our scope",
      "Prices quotes are firm and valid for 30 days from the date of offer. After this period a reconfirmation from our office should be taken",
      "Water supply at site will be provided by customer free of cost during the time of installation and commissioning",
      "Closed, covered, locked stores will be provided by customer during the time of installation and commissioning",
      "Delivery: 2-3 weeks from the date of technically and commercially cleared order",
      "Force Major clause: this quotation as well as the resulting contract are subject to the standard force majeure condition",
      "No hidden charges."
    ].join("\n"),
    payTxt: ["90% advance along with Purchase Order.", "Balance 10% after installation and commissioning"].join("\n"),
    bankTxt: ["Account Name: | Urjacon Infratech Private Limited", "Account Number: | 783205500210", "Account type: | Current Account", "IFSC Code: | ICIC0007832", "Branch: | ICICI Bank, Saraipali", "GST : | 22AADCU8462A1ZN"].join("\n")
  };
  var inr = (n, dec = 0) => {
    const neg = n < 0;
    n = Math.abs(n);
    let [i, f] = n.toFixed(dec).split(".");
    let l3 = i.slice(-3), rest = i.slice(0, -3);
    if (rest) l3 = "," + l3;
    rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    return (neg ? "-" : "") + rest + l3 + (dec ? "." + f : "");
  };
  var lakh = (n) => n >= 1e7 ? (n / 1e7).toFixed(2) + " Cr" : n >= 1e5 ? (n / 1e5).toFixed(2) + " Lakh" : inr(n);
  var num = (v) => {
    const n = parseFloat(v);
    return isFinite(n) ? n : 0;
  };
  var kwStr = (k) => (Math.round(k * 1e3) / 1e3).toString();
  var esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  var fmtDate = (s) => {
    if (!s) return "";
    const [y, m, d] = s.split("-");
    return `${d}/${m}/${y}`;
  };
  var today = () => {
    const d = /* @__PURE__ */ new Date(), p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };
  var addDays = (d, n) => {
    const t = /* @__PURE__ */ new Date((d || today()) + "T00:00:00");
    t.setDate(t.getDate() + n);
    const p = (x) => String(x).padStart(2, "0");
    return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`;
  };
  var BUILTIN_LOGOS = { WAAREE: assets_default.waaree, TATA: assets_default.tata, SOLIS: assets_default.solis, POLYCAB: assets_default.polycab, HAVELLS: assets_default.havells };
  var logoOf = (b) => (media.logos || {})[b] || BUILTIN_LOGOS[b] || null;
  var product = () => PRODUCTS.find((p) => p.code === state.prodCode) || null;
  var isML = () => state.plist === "ML";
  var pPrice = (p) => isML() ? p.prM : p.pr;
  var pCode = (p) => isML() ? p.m : p.c;
  var PRODUCTS = catalog_default.map((p) => {
    const large = !!p.large;
    const kind = p.cat === "On-Grid + Battery" ? "On-Grid + Battery inverter" : p.sys;
    const desc = large ? `${p.brand} NDCR \xB7 ${p.kw} kW AC / ${p.kwp} kWp DC` : `${p.brand} ${p.kw} kW ${kind}${p.bat ? " \xB7 " + p.bat : ""}${p.tag ? " \xB7 " + p.tag + (p.payopt ? " (" + p.payopt + ")" : "") : ""}`;
    return {
      ...p,
      code: p.c,
      desc,
      comm: large,
      panels: p.n,
      pwatt: p.w,
      phase: p.ph,
      structOpts: large ? p.so : [["Normal", 0], ["Elevated", p.ht || 0], ["Sheet Roof", 0]],
      earthOpts: large ? [["Aluminium", 0]] : [["Aluminium", 0], ["Copper", p.cu || 0]]
    };
  });
  function siteLoc(v) {
    v = String(v || "").trim();
    if (!v) return null;
    let m = v.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/) || v.match(/@(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/) || v.match(/[?&](?:q|ll|query|destination)=(?:loc:)?(-?\d{1,2}\.\d+)(?:,|%2C)\s*(-?\d{1,3}\.\d+)/i);
    if (!m && !/^https?:/i.test(v)) m = v.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
    const lat = m ? +m[1] : null, lng = m ? +m[2] : null, ok = m && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
    if (/^https?:\/\//i.test(v)) return { url: v, lat: ok ? lat : null, lng: ok ? lng : null };
    if (ok) return { url: `https://www.google.com/maps?q=${lat},${lng}`, lat, lng };
    return { url: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(v), lat: null, lng: null, text: v };
  }
  function qrDataUrl(text) {
    try {
      const q = qrcode_default(0, "M");
      q.addData(text);
      q.make();
      return q.createDataURL(6, 2);
    } catch (e) {
      return "";
    }
  }
  function centralSubsidy(kw) {
    if (kw <= 0) return 0;
    return Math.round(Math.min(kw, 2) * 3e4 + Math.max(0, Math.min(kw, 3) - 2) * 18e3);
  }
  function stateSubsidy(kw, region) {
    if (kw <= 0) return 0;
    if (region === "Chhattisgarh") return 3e4;
    return kw >= 3 ? 6e4 : kw >= 2 ? 5e4 : 0;
  }
  function structAdder(p, key) {
    const s = STRUCTS.find((x) => x.k === key);
    if (!p || !s) return null;
    for (const name of s.src) {
      const o = (p.structOpts || []).find((x) => x[0] === name);
      if (o) return o[1];
    }
    return null;
  }
  function earthAdder(p, key) {
    if (!p) return null;
    const o = (p.earthOpts || []).find((x) => x[0] === key);
    return o ? o[1] : null;
  }
  function compute(S0) {
    state = S0;
    const s = S0, p = product(), ml = isML();
    const kw = num(s.kw), g = num(s.gst) / 100;
    const kwp = s.kwp !== "" && num(s.kwp) > 0 ? num(s.kwp) : kw;
    const sa = s.structAdd !== "" ? num(s.structAdd) : structAdder(p, s.structType) ?? 0;
    const ea = s.earthAdd !== "" ? num(s.earthAdd) : earthAdder(p, s.earthType) ?? 0;
    const wi = p && p.wi && s.wiOn === "on" ? p.wi : 0;
    const man = p && p.comm && s.manPrice !== "" && num(s.manPrice) > 0 ? num(s.manPrice) : 0;
    const extras = (man ? 0 : sa) + ea + wi + num(s.acAdd) + num(s.otherAdd);
    let base, amount, gstAmt, grand, perKw, whole = true;
    if (man) base = man;
    else if (p) base = pPrice(p);
    else if (s.priceMode === "total") base = num(s.rate);
    else {
      whole = extras !== 0;
      const a = Math.round(num(s.rate) * kw * 100) / 100;
      base = a + Math.floor(a * g * 100 + 1e-6) / 100;
      if (!whole) {
        amount = a;
        gstAmt = Math.floor(a * g * 100 + 1e-6) / 100;
        grand = Math.floor(a + gstAmt + 1e-6);
        perKw = num(s.rate);
      }
    }
    if (whole) {
      grand = Math.round(base + extras);
      amount = Math.round(grand / (1 + g));
      gstAmt = grand - amount;
      perKw = kw ? amount / kw : 0;
    }
    const listSub = p && p.sub > 0;
    const subOn = s.subsidyOn === "on" || s.subsidyOn === "auto" && (p ? listSub : s.seg === "Domestic" && s.dcr === "DCR");
    const cenAuto = listSub ? Math.min(p.sub, centralSubsidy(p.kw)) : centralSubsidy(kw);
    const sttAuto = listSub ? p.sub - cenAuto : stateSubsidy(kw, s.region);
    const cen = subOn ? s.subCentral !== "" ? num(s.subCentral) : cenAuto : 0;
    const stt = subOn ? s.subState !== "" ? num(s.subState) : sttAuto : 0;
    const subsidy = cen + stt, net = grand - subsidy;
    const projCost = s.projCost !== "" ? num(s.projCost) : net;
    const units = Math.round(kwp * num(s.genKw)), annual = Math.round(units * num(s.tariff));
    const payback = annual ? Math.floor(projCost / annual * 100) / 100 : 0;
    const trees = Math.round(units * num(s.treeF)), co2 = Math.round(kwp * num(s.co2F));
    const escal = num(s.escal) / 100;
    let life = 0, beYear = 0;
    const cum = [];
    for (let y = 1; y <= 25; y++) {
      life += annual * Math.pow(1 + escal, y - 1);
      cum.push(life);
      if (!beYear && life >= projCost) beYear = y;
    }
    const autoMods = num(s.wp) ? Math.ceil(kwp * 1e3 / num(s.wp) - 1e-9) : 0;
    const listMods = p && p.panels && num(s.wp) === p.pwatt && Math.abs(kwp - p.kwp) < 1e-6;
    const modules = s.modules !== "" ? s.modules : listMods ? p.panels : autoMods;
    const hyb = s.sys === "Hybrid";
    const bn = num(s.batCount), kwh = bn * num(s.batVolt) * num(s.batAh) / 1e3, dod = DOD[s.batType] || 0.81, usable = kwh * dod;
    let fin = null;
    if (p && p.dp && s.finOn === "on") {
      const dp = ml ? p.dpM : p.dp, loan = Math.max(0, net - dp), r = p.roi / 1200, n = 60;
      const emi = Math.round(loan * r / (1 - Math.pow(1 + r, -n)));
      fin = { dp, loan, roi: p.roi, emi, save: Math.round(annual / 12), cash: Math.round(annual / 12) - emi };
    }
    return { p, ml, man, kw, kwp, g, sa: man ? 0 : sa, ea, wi, extras, amount, gstAmt, grand, perKw, whole, subOn, cen, stt, subsidy, net, projCost, units, annual, payback, trees, co2, life: Math.round(life), beYear, cum, autoMods, modules, hyb, bn, kwh, dod, usable, fin };
  }
  function sizeMismatch(c) {
    const p = c.p;
    if (!p || !p.comm || c.man) return null;
    if (Math.abs(c.kwp - p.kwp) <= p.kwp * 5e-3) return null;
    const near = PRODUCTS.filter((x) => x.comm && x.brand === p.brand).sort((a, b) => Math.abs(a.kwp - c.kwp) - Math.abs(b.kwp - c.kwp) || a.kw - b.kw).slice(0, 3);
    return { near };
  }
  function renderDocument(d, S0, m) {
    state = S0;
    media = { logos: {}, panelImg: {}, invImg: {}, struct: {}, map: null, design: null, ...m || {} };
    doc = d;
    doc.querySelectorAll("[data-src]").forEach((el) => {
      const v = assets_default[el.dataset.src];
      if (v && el.getAttribute("src") !== v) el.setAttribute("src", v);
    });
    const c = compute(S0), s = S0, p = c.p;
    const panelL = BRAND_LABEL[s.panelBrand] || s.panelBrand, invL = BRAND_LABEL[s.invBrand] || s.invBrand;
    const phaseTxt = s.phase === "3ph" ? "3 Phase" : "1 Phase";
    const batReady = c.hyb && !c.bn;
    const sysWord = c.hyb ? batReady ? "On-Grid (battery-ready)" : "Hybrid" : "On-Grid";
    const idealU = Math.round(c.units / 12 / 10) * 10;
    const B = {
      ...s,
      date: fmtDate(s.date),
      kwTxt: `${kwStr(c.kw)} KW`,
      sysWord,
      salute: `${(s.contact || s.cust).trim()} Ji ,`,
      perKw: inr(c.perKw, 2),
      amount: inr(c.amount, c.whole ? 0 : 2),
      gstAmt: inr(c.gstAmt, c.whole ? 0 : 2),
      grand: inr(c.grand),
      gst: kwStr(num(s.gst)),
      panelBrandTxt: panelL,
      invBrandTxt: invL,
      modulesN: String(c.modules),
      kwpTxt: `${kwStr(c.kwp)} kWp`,
      dcLine: p && p.large ? `Inverter (AC) ${p.kw} kW \xB7 ${c.modules} \xD7 ${s.wp} Wp` : `DC ${kwStr(c.kwp)} kWp \xB7 ${c.modules} \xD7 ${s.wp} Wp`,
      invLine: `${invL}${num(s.invCount) > 1 ? " \xD7 " + s.invCount : ""} \xB7 ${phaseTxt}`,
      structType: p && p.comm ? NDCR_STRUCT[s.structType] || s.structType : s.structType.replace(/ \d mtr$/, ""),
      invType: c.hyb ? batReady ? "Battery-ready Hybrid Inverter" : "Hybrid Inverter" : s.phase === "3ph" ? "String Inverter (3 Phase)" : "String Inverter",
      descSub: `${p && !c.man && !sizeMismatch(c) ? pCode(p) + (c.wi ? "-WI" : "") + " \xB7 " : ""}${panelL} ${s.dcr} \xB7 ${sysWord} \xB7 ${phaseTxt}`,
      subLbl: `Less: PM Surya Ghar Subsidy (Central \u20B9 ${inr(c.cen)} + ${s.region} State \u20B9 ${inr(c.stt)})`,
      subAmt: `(-) ${inr(c.subsidy)}`,
      netAmt: inr(c.net),
      acTxt: `${s.acBrand} ${s.acSize} ${s.acMat}`,
      dcTxt: s.dcTxt2,
      ecTxt: s.ecTxt2,
      earthTxt: `${s.earthType} \u2013 ${s.bosTxt}`,
      batType: s.batType,
      batCount: String(s.batCount),
      batRating: `${s.batVolt} V \xD7 ${s.batAh} Ah`,
      batKwh: `${Math.round(c.kwh * 100) / 100} kWh`,
      batDod: `\u2248 ${Math.round(c.usable * 10) / 10} kWh`,
      batUnits: `\u2248 ${Math.round(c.usable * 10) / 10} hours @ 1 kW load`,
      batWar: s.batWar || "As per manufacturer",
      batMax: s.batMax || "As per inverter rating",
      kwNum: kwStr(c.kw),
      validTill: fmtDate(addDays(s.date, 30)),
      sysLine: `${panelL} ${s.dcr} \xB7 ${phaseTxt}`,
      segSys: `${s.seg} \xB7 ${sysWord}`,
      dcrPhase: `${s.dcr} \xB7 ${phaseTxt}`,
      genTxt: `${inr(c.units)} units / year`,
      escTxt: num(s.escal) ? `; long-term chart assumes ${kwStr(num(s.escal))}% yearly tariff increase` : "",
      gstSplit: (() => {
        const g = num(s.gst), sup = Math.round((g - 0.3 * 18) / 0.7 * 100) / 100;
        return sup > 0 ? `(${kwStr(sup)}% on 70% supply + 18% on 30% installation)` : "";
      })(),
      idealUnits: `${inr(idealU)} units`,
      idealBill: `\u20B9 ${inr(Math.round(idealU * num(s.tariff) / 100) * 100)}`,
      idealArea: `${inr(p && p.area ? p.area : Math.round(c.kwp * num(s.sqftKw) / 10) * 10)} sq ft`
    };
    doc.querySelectorAll("[data-b]").forEach((el) => {
      el.textContent = B[el.dataset.b] ?? "";
    });
    doc.querySelectorAll("[data-list]").forEach((el) => {
      const lines = String(s[el.dataset.list] || "").split("\n").map((x) => x.trim()).filter(Boolean);
      el.innerHTML = lines.map((l, i) => `<li>${el.dataset.num ? i + 1 + ". " : el.dataset.bullet || ""}${esc(l)}</li>`).join("");
    });
    $("bankBlk").innerHTML = String(s.bankTxt).split("\n").filter((x) => x.trim()).map((l) => {
      const [a, b] = l.split("|");
      return `<div><span>${esc(a.trim().replace(/\s*:$/, ""))}</span><b>${esc((b || "").trim())}</b></div>`;
    }).join("");
    const brandBlock = (name, label) => {
      const l = logoOf(name);
      return l ? `<img src="${l}" alt="${esc(label)}">` : `<div class="logo-slot">${esc(label.toUpperCase())}<small>logo</small></div>`;
    };
    $("panelLogo").innerHTML = brandBlock(s.panelBrand, panelL);
    $("invLogo").innerHTML = brandBlock(s.invBrand, invL);
    $("batLogo").innerHTML = brandBlock(s.invBrand, invL);
    const mr = $("invModelRow");
    mr.hidden = !String(s.invModel).trim();
    mr.nextElementSibling.hidden = mr.hidden;
    const cb = String(s.cable).toUpperCase().split(/[\/,&]+/).map((x) => x.trim()).filter(Boolean);
    $("cableLogos").innerHTML = cb.map((n) => brandBlock(n, n.charAt(0) + n.slice(1).toLowerCase()).replace('class="logo-slot"', 'class="logo-slot" style="width:80px;height:30px;font-size:9px"')).join("");
    doc.querySelectorAll(".pg-foot").forEach((f) => f.innerHTML = `<span>Urjacon Infratech Pvt Ltd \xB7 Thana Chowk, Saraipali, Mahasamund (CG) 493558</span><span>${esc(s.prepPhone)} \xB7 Sales@urjacon.com \xB7 www.urjacon.com</span>`);
    $("batBlk").hidden = !c.hyb || !c.bn;
    const st = STRUCTS.find((x) => x.k === s.structType) || STRUCTS[0];
    const img = {
      map: media.map || assets_default.map,
      struct: media.struct[s.structType] || assets_default[st.img],
      panelImg: media.panelImg[s.panelBrand] || assets_default.panel,
      invImg: media.invImg[s.invBrand] || assets_default.inverter,
      design: media.design || ""
    };
    doc.querySelectorAll("[data-img]").forEach((el) => {
      const v = img[el.dataset.img];
      if (v && el.src !== v) el.src = v;
    });
    const has3d = !!img.design;
    $("d3Wrap").hidden = !has3d;
    $("locWrap").classList.toggle("w3d", has3d);
    const lk = $("d3Link");
    lk.hidden = !s.designLink.trim();
    if (s.designLink.trim()) lk.href = s.designLink.trim();
    const L = siteLoc(s.locLink), lq = $("locQr");
    lq.hidden = !L;
    if (L) {
      const qr = qrDataUrl(L.url);
      lq.innerHTML = `${qr ? `<img src="${qr}" alt="QR">` : ""}<div><b>Site location</b><span>${L.lat != null ? `${L.lat.toFixed(5)}\xB0 N, ${L.lng.toFixed(5)}\xB0 E` : esc(L.text || s.addr || "")}</span><a href="${esc(L.url)}" target="_blank" rel="noopener">Open in Google Maps &#x2197;</a><em>Scan the QR to reach the site</em></div>`;
    }
    const costLbl = c.subsidy ? "Net cost after subsidy" : "Project cost";
    $("cvFacts").innerHTML = [`${c.modules} \xD7 ${s.wp} Wp panels`, `${invL} inverter`, `${inr(c.units)} units / year`].map((x) => `<span>${esc(x)}</span>`).join("");
    $("glance").innerHTML = [
      ["Plant capacity", `${kwStr(c.kw)} kW`, `${sysWord} \xB7 ${phaseTxt}`],
      ["Solar modules", `${c.modules} \xD7 ${s.wp} Wp`, `${panelL} \xB7 ${s.cellType}`],
      ["Inverter", invL, B.invType],
      ["Yearly generation", `${inr(c.units)} units`, `\u2248 ${inr(Math.round(c.units / 12))} units / month`],
      s.seg === "Commercial" && !c.subsidy ? ["Project cost", `\u20B9 ${inr(Math.round(c.amount))}`, "Excluding GST"] : [costLbl, `\u20B9 ${inr(c.projCost)}`, c.subsidy ? `Total \u20B9 ${inr(c.grand)} \u2212 subsidy \u20B9 ${inr(c.subsidy)}` : "Inclusive of GST"],
      ["Payback", `${c.payback.toFixed(1)} years`, `Saves \u2248 \u20B9 ${inr(c.annual)} / year`]
    ].map(([k, v, x], i) => `<div class="${i > 3 ? "hot" : ""}"><span>${k}</span><b>${esc(v)}</b><em>${esc(x)}</em></div>`).join("");
    $("svc").innerHTML = [
      "Inclusive of GST &amp; department fee",
      "25 years panel performance warranty",
      `${esc(s.wInv)} years inverter warranty`,
      `${esc(s.wBos)} years onsite service warranty`,
      "All civil &amp; wiring work included",
      c.subsidy ? "Assistance in getting subsidy" : "Assistance in net-metering",
      "Assistance in bank finance",
      "No hidden cost"
    ].map((x) => `<div>${x}</div>`).join("");
    $("subRows").hidden = !c.subsidy;
    const fl = $("flow");
    fl.hidden = !c.subsidy;
    if (c.subsidy) fl.innerHTML = `<div><span>You pay UrjaCon</span><b>\u20B9 ${inr(c.grand)}</b><em>Total incl. GST</em></div><i>\u2212</i>
    <div class="g"><span>Subsidy to your bank a/c</span><b>\u20B9 ${inr(c.subsidy)}</b><em>PM Surya Ghar \xB7 Central + State</em></div><i>=</i>
    <div class="k"><span>Your effective cost</span><b>\u20B9 ${inr(c.net)}</b><em>for ${kwStr(c.kw)} kW ${esc(sysWord)}</em></div>`;
    const notes = [];
    if (c.subsidy) {
      notes.push(`Eligible for PM Surya Ghar Muft Bijli Yojana subsidy of \u20B9 ${inr(c.subsidy)} (Central \u20B9 ${inr(c.cen)} + ${s.region} State \u20B9 ${inr(c.stt)}) for ${kwStr(c.kw)} KW domestic DCR system.`);
      notes.push(p && p.payopt === "Cheque" ? `Cheque option: customer pays the net cost \u20B9 ${inr(c.net)} and gives a cheque equal to the subsidy amount \u20B9 ${inr(c.subsidy)}.` : `Subsidy is credited by the Government directly to the consumer's bank account after installation and net-metering; Total Payable is payable to Urjacon.`);
    }
    if (c.hyb && c.bn) notes.push(`Battery backup: ${s.batCount} \xD7 ${s.batVolt}V ${s.batAh}Ah ${s.batType} = ${Math.round(c.kwh * 100) / 100} kWh, usable \u2248 ${Math.round(c.usable * 10) / 10} units (1 kW load for ~${Math.round(c.usable * 10) / 10} hours).`);
    if (batReady) notes.push(`Battery-ready hybrid inverter included \u2014 a battery bank can be added later for backup.`);
    if (num(s.expandKw)) notes.push(`This plant is expandable up to ${kwStr(num(s.expandKw))} KW`);
    String(s.noteTxt || "").split("\n").map((x) => x.trim()).filter(Boolean).forEach((x) => notes.push(x));
    $("noteBlk").hidden = !notes.length;
    $("noteLines").innerHTML = notes.map((n) => `<div>${esc(n)}</div>`).join("");
    const fb = $("finBlk");
    fb.hidden = !c.fin;
    if (c.fin) {
      const f = c.fin;
      fb.innerHTML = `<div class="fin-h"><b>Easy bank finance option</b><span>5 years \xB7 ${f.roi}% p.a. \xB7 indicative, subject to bank approval</span></div>
    <div class="fin-g"><div><span>Down payment</span><b>\u20B9 ${inr(f.dp)}</b></div><div><span>Loan amount</span><b>\u20B9 ${inr(f.loan)}</b></div>
    <div class="e"><span>EMI / month</span><b>\u20B9 ${inr(f.emi)}</b></div><div><span>Solar saving / month</span><b>\u20B9 ${inr(f.save)}</b></div>
    <div class="${f.cash >= 0 ? "p" : "n"}"><span>${f.cash >= 0 ? "Extra in pocket / month" : "Net outgo / month"}</span><b>\u20B9 ${inr(Math.abs(f.cash))}</b></div></div>`;
    }
    doc.querySelector(".qt .muted[data-b=gstSplit]").hidden = s.gstSplitOn !== "on";
    doc.querySelector(".ideal").hidden = s.suitOn !== "on";
    const tiles = [
      ["ic_payback", "Payback Period", `${c.payback.toFixed(2)} Years`, 1],
      ["ic_gen", "Yearly Generation", `${inr(c.units)} Units`, 0],
      ["ic_save", "Annual Savings", `\u20B9 ${inr(c.annual)}`, 1],
      ["ic_cost", c.subsidy ? "Net Project Cost" : "Project Cost", `\u20B9 ${inr(c.projCost)}`, 0],
      ["ic_tree", "Trees Saved", `${inr(c.trees)}`, 0],
      ["ic_co2", "CO\u2082 Reduction", `${inr(c.co2)} Tonnes`, 0]
    ];
    $("savTiles").innerHTML = tiles.map(([ic, l, v, hot]) => `<div class="tile${hot ? " hot" : ""}"><img src="${assets_default[ic]}" alt=""><div><span>${l}</span><b>${v}</b></div></div>`).join("");
    if (s.chartType === "bill25") {
      drawBill25(c.annual, num(s.escal) / 100);
      $("chTitle").textContent = "Electricity bill: before vs after solar";
      $("chSub").textContent = "25 years";
    } else {
      drawChart(c.annual);
      $("chTitle").textContent = "Monthly savings";
      $("chSub").textContent = `\u2248 \u20B9 ${inr(Math.round(c.annual / 12))} average per month`;
    }
    drawBreakEven(c);
    $("beSub").textContent = `25-year savings \u2248 \u20B9 ${lakh(c.life)}`;
    const ws = [["Solar panels", `${s.wPerf} Years`, "Linear performance warranty"], ["Inverter", `${s.wInv} Years`, "Manufacturer warranty"], ["Onsite service", `${s.wBos} Years`, "Balance of system &amp; workmanship"]];
    if (c.hyb && c.bn && s.batWar) ws.push(["Battery", esc(s.batWar), "Manufacturer warranty"]);
    $("wstrip").innerHTML = ws.map(([k, v, x]) => `<div><span>${k}</span><b>${v}</b><em>${x}</em></div>`).join("");
    const kit = [
      ["Solar modules", `${c.modules} \xD7 ${s.wp} Wp ${esc(panelL)}`],
      ["Inverter", `${esc(invL)}${s.invModel ? " \xB7 " + esc(s.invModel) : ""}`],
      ["Mounting structure", `${esc(B.structType)} \xB7 ${esc(s.structMat)}`],
      ["AC &amp; DC cabling", esc(s.cable)],
      ["ACDB / DCDB &amp; protection", "MCB, SPD, fuses"],
      ["Earthing &amp; lightning arrestor", `${esc(s.earthType)} earthing kit`]
    ];
    if (c.hyb && c.bn) kit.push(["Battery bank", `${s.batCount} \xD7 ${s.batVolt}V ${s.batAh}Ah ${esc(s.batType)}`]);
    kit.push(["Net-metering", c.subsidy ? "Application, subsidy &amp; DISCOM liaison" : "Application &amp; DISCOM liaison"]);
    $("kit").innerHTML = kit.map(([k, v], i) => `<div><i>${i + 1}</i><div><b>${k}</b><span>${v}</span></div></div>`).join("");
    $("recap").innerHTML = `<div><span>Proposal</span><b>${esc(s.ref)}</b></div><div><span>System</span><b>${kwStr(c.kw)} kW ${esc(sysWord)}</b></div><div><span>Total payable</span><b>\u20B9 ${inr(c.grand)}</b></div>${c.subsidy ? `<div><span>Net after subsidy</span><b>\u20B9 ${inr(c.net)}</b></div>` : ""}<div><span>Valid until</span><b>${B.validTill}</b></div>`;
  }
  function niceStep(max, n) {
    const raw = max / n, mag = Math.pow(10, Math.floor(Math.log10(raw || 1))), r = raw / mag;
    return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10) * mag;
  }
  var axLbl = (v) => v >= 1e7 ? (v / 1e7).toFixed(v % 1e7 ? 1 : 0) + " Cr" : v >= 1e5 ? (v / 1e5).toFixed(v % 1e5 ? 1 : 0) + " L" : inr(Math.round(v));
  function drawChart(annual) {
    const W = 985, L = 92, R = 965, T = 24, B = 340, sum = MONTH_PROFILE.reduce((a, b) => a + b, 0);
    const vals = MONTH_PROFILE.map((v) => annual * v / sum), max = Math.max(...vals, 1), step = niceStep(max, 5), top = Math.ceil(max / step) * step;
    const y = (v) => B - v / top * (B - T), bw = (R - L) / 12;
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    let g = "";
    for (let v = 0; v <= top + 1e-6; v += step) {
      g += `<line x1="${L}" x2="${R}" y1="${y(v)}" y2="${y(v)}" stroke="#ececec"/><text x="${L - 12}" y="${y(v) + 5}" text-anchor="end" font-size="15" fill="#777">\u20B9 ${axLbl(v)}</text>`;
    }
    const hi = Math.max(...vals);
    vals.forEach((v, i) => {
      const x = L + i * bw + bw * 0.16, w = bw * 0.68;
      g += `<rect x="${x}" y="${y(v)}" width="${w}" height="${B - y(v)}" rx="5" fill="${v === hi ? "#141414" : "#FDBA42"}"/><text x="${x + w / 2}" y="${y(v) - 8}" text-anchor="middle" font-size="13.5" font-weight="600" fill="#444">${axLbl(v)}</text><text x="${x + w / 2}" y="${B + 24}" text-anchor="middle" font-size="15.5" fill="#666">${months[i]}</text>`;
    });
    g += `<line x1="${L}" x2="${R}" y1="${B}" y2="${B}" stroke="#bbb"/>`;
    const sv = $("chart");
    sv.setAttribute("viewBox", "0 0 985 380");
    sv.innerHTML = g;
  }
  function drawBill25(annual, es) {
    const L = 92, R = 965, T = 40, B = 330, before = [], after = [];
    for (let i = 0; i < 25; i++) {
      const b = annual * Math.pow(1 + es, i);
      before.push(b);
      after.push(b * 0.03);
    }
    const max = Math.max(...before, 1), step = niceStep(max, 5), top = Math.ceil(max / step) * step, y = (v) => B - v / top * (B - T), bw = (R - L) / 25;
    let g = "";
    for (let v = 0; v <= top + 1e-6; v += step) {
      g += `<line x1="${L}" x2="${R}" y1="${y(v)}" y2="${y(v)}" stroke="#ececec"/><text x="${L - 12}" y="${y(v) + 5}" text-anchor="end" font-size="15" fill="#777">\u20B9 ${axLbl(v)}</text>`;
    }
    before.forEach((v, i) => {
      const x = L + i * bw;
      g += `<rect x="${x + bw * 0.16}" y="${y(v)}" width="${bw * 0.34}" height="${B - y(v)}" rx="2" fill="#FDBA42"/><rect x="${x + bw * 0.54}" y="${y(after[i])}" width="${bw * 0.3}" height="${B - y(after[i])}" rx="2" fill="#141414"/><text x="${x + bw / 2}" y="${B + 22}" text-anchor="middle" font-size="14" fill="#666">${i + 1}</text>`;
    });
    g += `<line x1="${L}" x2="${R}" y1="${B}" y2="${B}" stroke="#bbb"/><rect x="${L + 8}" y="6" width="26" height="12" rx="2" fill="#FDBA42"/><text x="${L + 42}" y="17" font-size="15" fill="#666">Bill before solar</text><rect x="${L + 190}" y="6" width="26" height="12" rx="2" fill="#141414"/><text x="${L + 224}" y="17" font-size="15" fill="#666">Bill after solar</text><text x="${(L + R) / 2}" y="${B + 46}" text-anchor="middle" font-size="14.5" fill="#777">Year</text>`;
    const sv = $("chart");
    sv.setAttribute("viewBox", "0 0 985 385");
    sv.innerHTML = g;
  }
  function drawBreakEven(c) {
    const L = 92, R = 965, T = 30, B = 262, cum = c.cum, inv = c.projCost;
    const max = Math.max(cum[24], inv, 1), step = niceStep(max, 4), top = Math.ceil(max / step) * step, y = (v) => B - v / top * (B - T), bw = (R - L) / 25;
    let g = "";
    for (let v = 0; v <= top + 1e-6; v += step) {
      g += `<line x1="${L}" x2="${R}" y1="${y(v)}" y2="${y(v)}" stroke="#ececec"/><text x="${L - 12}" y="${y(v) + 5}" text-anchor="end" font-size="15" fill="#777">\u20B9 ${axLbl(v)}</text>`;
    }
    cum.forEach((v, i) => {
      const x = L + i * bw + bw * 0.17, w = bw * 0.66, paid = c.beYear && i + 1 >= c.beYear;
      g += `<rect x="${x}" y="${y(v)}" width="${w}" height="${Math.max(1, B - y(v))}" rx="3" fill="${paid ? "#FDBA42" : "#d9d9d9"}"/>`;
      if ((i + 1) % 5 === 0 || i === 0 || i + 1 === c.beYear) g += `<text x="${x + w / 2}" y="${B + 22}" text-anchor="middle" font-size="14.5" font-weight="${i + 1 === c.beYear ? 700 : 400}" fill="${i + 1 === c.beYear ? "#141414" : "#666"}">${i + 1}</text>`;
    });
    g += `<line x1="${L}" x2="${R}" y1="${B}" y2="${B}" stroke="#bbb"/>`;
    if (inv > 0) {
      const yy = y(inv);
      g += `<line x1="${L}" x2="${R}" y1="${yy}" y2="${yy}" stroke="#141414" stroke-width="2" stroke-dasharray="7 5"/>`;
      const lbl = `Your investment \u20B9 ${inr(inv)}${c.beYear ? ` \xB7 recovered in year ${c.beYear}` : ""}`, tw = lbl.length * 8.3 + 22, tx = L + 14, ty = Math.max(22, yy - 32);
      g += `<rect x="${tx}" y="${ty}" width="${tw}" height="24" rx="4" fill="#141414"/><text x="${tx + tw / 2}" y="${ty + 17}" text-anchor="middle" font-size="14.5" font-weight="600" fill="#FDBA42">${lbl}</text>`;
    }
    g += `<rect x="${L + 8}" y="4" width="26" height="12" rx="2" fill="#d9d9d9"/><text x="${L + 42}" y="15" font-size="14.5" fill="#666">Recovering investment</text><rect x="${L + 236}" y="4" width="26" height="12" rx="2" fill="#FDBA42"/><text x="${L + 270}" y="15" font-size="14.5" fill="#666">Pure savings (cumulative)</text><text x="${(L + R) / 2}" y="${B + 46}" text-anchor="middle" font-size="14.5" fill="#777">Year</text>`;
    const sv = $("chartBE");
    sv.setAttribute("viewBox", "0 0 985 315");
    sv.innerHTML = g;
  }

  // lib/proposal/docHtml.js
  var DOC_CSS = '\n/* Layout: Price-Finder language (ink bar, amber chips, white cards) + a dark "quote ticket" that tears off the top of the builder */\n:root{\n  --amber:#F5A623; --amber-d:#c97f0a; --amber-t:rgba(245,166,35,.16);\n  --ink:#111; --bg:#f4f5f7; --card:#fff; --line:#e5e7eb; --muted:#6b7280; --green:#16a34a; --red:#dc2626; --chipbg:#fff;\n  --ticket:#111; --ticket-fg:#f5f5f4;\n  --ui-font: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;\n  --num-font: "SF Mono", ui-monospace, Consolas, "Roboto Mono", monospace;\n  --pur:#371345; --pur2:#3f154d;\n  --doc-font: Calibri, Carlito, "Segoe UI", Arial, sans-serif;\n}\n@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){--ink:#f3f4f6;--bg:#0f1115;--card:#1a1d23;--line:#2a2e37;--muted:#9aa3b2;--chipbg:#1a1d23;--ticket:#000;color-scheme:dark}}\n:root[data-theme="dark"]{--ink:#f3f4f6;--bg:#0f1115;--card:#1a1d23;--line:#2a2e37;--muted:#9aa3b2;--chipbg:#1a1d23;--ticket:#000;color-scheme:dark}\n*{box-sizing:border-box}\n[hidden]{display:none!important}\nhtml,body{margin:0;height:100%}\nbody{background:var(--bg);color:var(--ink);font:14px/1.4 var(--ui-font);-webkit-text-size-adjust:100%}\n.top{height:56px;background:#111;color:#fff;display:flex;align-items:center;gap:12px;padding:0 18px;position:relative;z-index:10}\n.top .dot{width:32px;height:32px;border-radius:50%;background:var(--amber);display:flex;align-items:center;justify-content:center;font-weight:800;color:#111}\n.top h1{font-size:16px;margin:0;font-weight:800;letter-spacing:.3px}\n.top .sub{font-size:11px;opacity:.7}\n.top .sp{flex:1}\n.top label.z{display:flex;align-items:center;gap:8px;font-size:12px;opacity:.85}\n.top input[type=range]{width:110px;accent-color:var(--amber)}\n.btn{border:none;border-radius:10px;font:700 13px var(--ui-font);padding:10px 14px;cursor:pointer}\n.btn.amber{background:var(--amber);color:#111}\n.btn.amber:hover{background:#ffb93d}\n.btn.ghost{background:transparent;color:#fff;border:1px solid #3a3a3a}\n.btn.ghost:hover{border-color:var(--amber)}\n.app{display:flex;height:calc(100vh - 56px)}\n/* ---------- builder ---------- */\n.side{width:480px;min-width:480px;overflow:auto;border-right:1px solid var(--line);background:var(--bg)}\n.side-in{padding:0 14px 40px}\n/* the ticket */\n.ticket{position:sticky;top:0;z-index:6;margin:0 -14px 14px;padding:14px 18px 20px;background:var(--ticket);color:var(--ticket-fg);\n  -webkit-mask: radial-gradient(circle 7px at 50% 100%,#0000 98%,#000) 0 0/18px 100% repeat-x; mask: radial-gradient(circle 7px at 50% 100%,#0000 98%,#000) 0 0/18px 100% repeat-x}\n.ticket .row1{display:flex;justify-content:space-between;align-items:baseline;gap:8px}\n.ticket .code{font:700 12px var(--num-font);letter-spacing:1px;color:var(--amber)}\n.ticket .desc{font-size:12px;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:300px}\n.ticket .nums{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:10px}\n.ticket .k{font-size:9.5px;text-transform:uppercase;letter-spacing:.8px;opacity:.6;font-weight:700}\n.ticket .v{font:700 17px var(--num-font);font-variant-numeric:tabular-nums;margin-top:2px}\n.ticket .v.net{color:var(--amber)}\n.ticket .v.sub{color:#86efac}\n.ticket .meta{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}\n.ticket .meta span{font-size:10.5px;font-weight:700;padding:3px 8px;border-radius:6px;background:#262626;color:#e7e5e4}\n.ticket .meta span.hot{background:var(--amber);color:#111}\n.panel{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 12px 6px;margin-bottom:12px}\n.panel h2{font-size:13px;margin:0 0 10px;display:flex;align-items:center;gap:8px;font-weight:800;letter-spacing:.2px}\n.panel h2 .n{width:20px;height:20px;border-radius:50%;background:#111;color:var(--amber);font:800 11px var(--ui-font);display:inline-flex;align-items:center;justify-content:center}\n:root[data-theme="dark"] .panel h2 .n{background:var(--amber);color:#111}\n@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .panel h2 .n{background:var(--amber);color:#111}}\n.panel h2 .r{margin-left:auto;font-size:11px;color:var(--muted);font-weight:600}\n.k{font-size:10.5px;text-transform:uppercase;letter-spacing:.5px;color:var(--muted);margin:2px 0 6px;font-weight:700;display:block}\n.chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}\n.chip{border:1px solid var(--line);background:var(--chipbg);color:var(--ink);padding:6px 12px;border-radius:999px;font:600 12.5px var(--ui-font);cursor:pointer;transition:.12s;white-space:nowrap}\n.chip:hover{border-color:var(--amber)}\n.chip.on{background:var(--amber);border-color:var(--amber);color:#111}\n.chip small{font-weight:700;opacity:.7;margin-left:3px}\n.chip.on small{opacity:.85}\n.chip:focus-visible,.pc:focus-visible,.btn:focus-visible{outline:2px solid var(--amber);outline-offset:2px}\n.g2{display:grid;grid-template-columns:1fr 1fr;gap:8px 10px;margin-bottom:10px}\n.g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px 10px;margin-bottom:10px}\n.full{grid-column:1/-1}\n.f{display:flex;flex-direction:column;gap:3px;min-width:0}\n.f > span{font-size:10.5px;text-transform:uppercase;letter-spacing:.5px;color:var(--muted);font-weight:700}\ninput,select,textarea{width:100%;padding:8px 9px;border:1px solid var(--line);border-radius:9px;background:var(--card);color:var(--ink);font:13.5px var(--ui-font)}\ntextarea{min-height:84px;resize:vertical;font-size:12.5px}\ninput:focus,select:focus,textarea:focus{outline:2px solid var(--amber);border-color:var(--amber)}\n.hint{font-size:11px;color:var(--muted);margin:-4px 0 10px;line-height:1.35}\n.hint b{color:var(--ink)}\n/* product list \u2014 same card grammar as the Price Finder */\n.plist{max-height:330px;overflow:auto;border:1px solid var(--line);border-radius:12px;background:var(--bg);padding:6px;display:grid;gap:6px;margin-bottom:10px}\n.pc{background:var(--card);border:1.5px solid var(--line);border-radius:11px;padding:9px 11px;cursor:pointer;display:grid;grid-template-columns:1fr auto;gap:2px 10px;text-align:left;font:inherit;color:inherit;width:100%}\n.pc:hover{border-color:var(--amber)}\n.pc.on{border-color:var(--amber);box-shadow:0 0 0 3px var(--amber-t)}\n.pc .c{font:800 13px var(--num-font);letter-spacing:.4px}\n.pc .d{font-size:12px;color:var(--muted);grid-column:1/2}\n.pc .p{font:800 14px var(--num-font);text-align:right;grid-row:1/3;grid-column:2;align-self:center}\n.pc .p i{display:block;font:600 10.5px var(--ui-font);color:var(--green);font-style:normal}\n.pc .bd{display:flex;gap:4px;flex-wrap:wrap;grid-column:1/-1;margin-top:3px}\n.b{font-size:10.5px;padding:2px 7px;border-radius:6px;background:var(--amber-t);color:var(--amber-d);font-weight:700}\n:root[data-theme="dark"] .b{color:var(--amber)} @media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .b{color:var(--amber)}}\n.count{font-size:12px;color:var(--muted);font-weight:600;margin:0 2px 6px;display:flex;justify-content:space-between}\n.count button{background:none;border:none;color:var(--amber-d);font:700 12px var(--ui-font);cursor:pointer;padding:0}\n/* battery gauge */\n.batt{display:flex;align-items:center;gap:14px;background:var(--bg);border:1px dashed var(--line);border-radius:12px;padding:10px 12px;margin-bottom:10px}\n.cell{position:relative;width:96px;height:42px;border:3px solid var(--ink);border-radius:8px;padding:3px}\n.cell::after{content:"";position:absolute;right:-9px;top:11px;width:6px;height:14px;background:var(--ink);border-radius:0 3px 3px 0}\n.cell .lv{height:100%;border-radius:4px;background:repeating-linear-gradient(90deg,var(--green) 0 14px,transparent 14px 17px);transition:width .3s}\n.cell .lv.lead{background:repeating-linear-gradient(90deg,var(--amber) 0 14px,transparent 14px 17px)}\n.batt .bu{font:800 22px var(--num-font)}\n.batt .bx{font-size:11.5px;color:var(--muted);line-height:1.35}\n.addl{font:700 11px var(--ui-font);color:var(--green)}\n.addl.neg{color:var(--red)}\n.mini{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}\n.sbtn{font:600 12px var(--ui-font);border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:8px;padding:6px 10px;cursor:pointer;position:relative;overflow:hidden}\n.sbtn:hover{border-color:var(--amber)}\n.sbtn input[type=file]{position:absolute;inset:0;opacity:0;cursor:pointer}\n.logo-row{display:flex;align-items:center;gap:8px;border:1px dashed var(--line);border-radius:10px;padding:6px 8px;margin-bottom:6px}\n.logo-row .lp{width:104px;height:36px;display:flex;align-items:center;justify-content:center;background:#fff;border-radius:6px;overflow:hidden;flex:none}\n.logo-row .lp img{max-height:34px;max-width:100px}\n.logo-row span{flex:1;font-size:12px;min-width:0}\ndetails.more>summary{cursor:pointer;font:800 13px var(--ui-font);list-style:none;display:flex;gap:8px;align-items:center;padding:2px 0 10px}\ndetails.more>summary::after{content:"+";margin-left:auto;color:var(--muted)}\ndetails.more[open]>summary::after{content:"\u2013"}\n.toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#111;color:#fff;padding:10px 18px;border-radius:999px;font-size:13px;opacity:0;transition:.2s;pointer-events:none;z-index:50}\n.toast.show{opacity:1}\n/* ---------- preview ---------- */\n.main{flex:1;overflow:auto;padding:22px;background:repeating-linear-gradient(45deg,var(--bg) 0 14px,var(--card) 14px 15px)}\n.pages{zoom:var(--z,.75);display:flex;flex-direction:column;align-items:center;gap:30px}\n/* ---------- document: UrjaCon brand (ink + sun amber), A4 ---------- */\n.page{--sun:#FDBA42;--sun-d:#E79A10;--sun-t:#FFF4DC;--ink:#141414;--mut:#6b6b6b;--rule:#ececec;\n  width:794px;height:1123px;position:relative;overflow:hidden;background:#fff;color:#1d1d1d;\n  font:12.6px/1.55 "Poppins","Segoe UI",Arial,sans-serif;padding:66px 56px 84px;box-shadow:0 6px 34px rgba(0,0,0,.22)}\n.page p{margin:0 0 10px}\n.page b{font-weight:600}\n.pg-top{position:absolute;left:0;top:0;right:0;height:10px;background:var(--sun)}\n.pg-top::after{content:"";position:absolute;left:0;top:10px;width:180px;height:4px;background:var(--ink)}\n.pg-logo{position:absolute;top:26px;right:44px;width:118px}\n.pg-title{font:800 31px/1.04 "Poppins","Segoe UI",Arial,sans-serif;text-transform:uppercase;letter-spacing:.4px;margin:22px 0 22px;color:var(--ink);position:relative;padding-bottom:12px}\n.pg-title::after{content:"";position:absolute;left:0;bottom:0;width:54px;height:5px;background:var(--sun);border-radius:3px}\n.pg-num{position:absolute;right:0;bottom:0;width:46px;height:46px;background:var(--sun);color:#fff;font:700 15px "Poppins",Arial,sans-serif;display:flex;align-items:center;justify-content:center}\n.pg-foot{position:absolute;left:56px;right:66px;bottom:15px;border-top:1px solid var(--rule);padding-top:7px;font-size:9.4px;color:var(--mut);display:flex;justify-content:space-between;gap:10px}\n.h3{font:700 14.5px "Poppins",Arial,sans-serif;margin:18px 0 8px;color:var(--ink)}\n.h3 small{font-weight:400;color:var(--mut);font-size:11px;margin-left:6px}\n.small{font-size:11.5px}.muted{color:var(--mut);font-size:10.5px;font-weight:400}.mt16{margin-top:16px!important}\n.row-sb{display:flex;justify-content:space-between}\n.ticks{list-style:none;padding:0;margin:0 0 8px}\n.ticks li{position:relative;padding-left:22px;margin-bottom:7px}\n.ticks li::before{content:"";position:absolute;left:0;top:5px;width:12px;height:12px;border-radius:50%;background:var(--sun)}\n.ticks li::after{content:"";position:absolute;left:4px;top:7px;width:3px;height:6px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg)}\n.ticks.sm li{margin-bottom:4px}\n.num{padding-left:20px;margin:0 0 6px}.num li{margin-bottom:4px;padding-left:4px}.num li::marker{color:var(--sun-d);font-weight:700}\n.sign{margin-top:26px}.sign p{margin:0}.sign .sgn{font-weight:600}\n.quote{margin:16px 0 4px;padding:14px 18px;background:var(--ink);color:var(--sun);font:600 italic 17px "Poppins",Arial,sans-serif;border-radius:4px;display:inline-block}\n.why{display:grid;gap:12px}\n.why div{border-left:4px solid var(--sun);padding:4px 0 4px 14px}\n.why b{display:block;font-size:13.2px}.why span{color:var(--mut)}\n/* cover */\n.cover{padding:0}\n.cv-photo{position:absolute;right:0;top:0;width:50%;height:100%;object-fit:cover;object-position:62% center}\n.cv-in{position:absolute;left:52px;top:46px;width:50%;bottom:46px;display:flex;flex-direction:column}\n.cv-logo{width:200px;margin-bottom:26px}\n.cv-meta{display:flex;flex-direction:column;font-size:11px;color:var(--mut);gap:2px}\n.cv-h{font:800 50px/1.02 "Poppins","Segoe UI",Arial,sans-serif;margin:auto 0 8px;color:var(--ink);letter-spacing:.5px}\n.cv-h .am{color:var(--sun)}\n.cv-kw{font:800 72px/1 "Poppins",Arial,sans-serif;color:var(--ink)}.cv-kw small{font-size:32px;margin-left:6px}\n.cv-sys{display:inline-block;margin:12px 0 0;background:var(--ink);color:var(--sun);font-weight:600;font-size:12px;padding:6px 12px;border-radius:3px;align-self:flex-start}\n.cv-blocks{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:auto;font-size:11.5px;line-height:1.5}\n.cv-k{color:var(--sun-d);font-weight:700;text-transform:uppercase;font-size:10.5px;letter-spacing:.6px}\n.cv-v{font-weight:600;font-size:13px}\n.cv-valid{margin-top:18px;font-size:10.5px;color:var(--mut)}\n/* spec */\n.spec-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}\n.sp{display:flex;gap:10px;align-items:center;border:1px solid var(--rule);border-radius:8px;padding:10px 12px;min-height:74px}\n.sp img{width:42px;height:42px;object-fit:contain}\n.sp span{display:block;font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:var(--mut)}\n.sp b{font-size:14px}\n.sp.tx{background:var(--sun-t);border-color:transparent}\n#locLbl small{display:block;margin:2px 0 0;font-size:11px}\n.loc{display:grid;grid-template-columns:1fr;gap:10px;height:420px;overflow:hidden}\n.loc #mapImg{width:100%;height:420px;object-fit:cover;border-radius:10px;min-width:0}\n.loc.w3d{grid-template-columns:1fr 1.6fr}\n#d3Wrap{position:relative}\n#d3Wrap{min-width:0}#d3Wrap img{width:100%;height:420px;object-fit:cover;border-radius:10px}\n#d3Wrap a{position:absolute;left:10px;bottom:10px;background:var(--ink);color:var(--sun);text-decoration:none;font-weight:600;font-size:11px;padding:6px 10px;border-radius:4px}\n.d3cap{position:absolute;left:10px;top:10px;background:rgba(255,255,255,.9);font-size:10.5px;font-weight:600;padding:3px 8px;border-radius:3px}\n.ideal{margin-top:14px;border-left:5px solid var(--sun);background:#fafafa;padding:10px 14px;display:flex;flex-direction:column;gap:2px}\n/* quotation */\n.qt{width:100%;border-collapse:collapse;margin:8px 0 12px;font-size:12px}\n.qt th{background:var(--sun);color:var(--ink);text-align:left;padding:8px 10px;font-weight:700}\n.qt th:nth-child(n+2),.qt td:nth-child(n+2){text-align:right;white-space:nowrap}\n.qt td{padding:8px 10px;border-bottom:1px solid var(--rule);vertical-align:top}\n.qt tr.sum td{color:#444}\n.qt tr.sum td:first-child,.qt tr.tot td:first-child,.qt tr.net td:first-child{text-align:right}\n.qt tr.tot td{background:var(--ink);color:#fff;font-weight:700;font-size:14px}\n.qt tr.tot td:last-child{color:var(--sun)}\n.qt tr.net td{background:#e8f6ec;color:#14532d;font-weight:700;font-size:14px}\n.notes{background:var(--sun-t);border-radius:6px;padding:10px 14px;font-size:11.2px;line-height:1.5}\n.notes b{display:block;margin-bottom:3px}\n.notes #noteLines div{position:relative;padding-left:12px}.notes #noteLines div::before{content:"\u2022";position:absolute;left:0;color:var(--sun-d)}\n.pay2{display:grid;grid-template-columns:1.25fr 1fr;gap:18px;align-items:start}\n.bank div{display:flex;font-size:11.5px}.bank div span:first-child{width:118px;color:var(--mut)}\n.upi{width:100%;border-radius:6px;border:1px solid var(--rule);margin-top:4px}\n/* savings */\n.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px}\n.tile{border:1px solid var(--rule);border-radius:10px;padding:12px;text-align:center}\n.tile img{width:44px;height:44px;object-fit:contain}\n.tile span{display:block;font-size:10.5px;text-transform:uppercase;letter-spacing:.5px;color:var(--mut);margin-top:4px}\n.tile b{display:block;font-size:17px;margin-top:2px}\n.tile.hot{background:var(--ink);border-color:var(--ink)}.tile.hot b{color:var(--sun)}.tile.hot span{color:#bbb}.tile.hot img{filter:invert(1)}\n.chartbox{border:1px solid var(--rule);border-radius:10px;padding:8px}\n.chartbox svg{width:100%;height:auto;display:block}\n/* tech */\n.tcard{border:1px solid var(--rule);border-radius:10px;margin-bottom:14px;overflow:hidden;position:relative}\n.tc-h{background:var(--ink);color:#fff;font-weight:600;font-size:13px;padding:7px 14px;border-left:6px solid var(--sun)}\n.tc-b{display:flex;gap:18px;align-items:center;padding:12px 14px;min-height:150px}\n.tc-img{width:140px;height:150px;object-fit:contain;flex:none}\n.tcard dl,.bom dl{display:grid;grid-template-columns:auto 1fr;gap:5px 16px;margin:0;font-size:12px;flex:1}\ndt{color:var(--mut)}dd{margin:0;font-weight:600}\n.tc-logo{position:absolute;right:14px;top:44px;width:150px;height:52px;display:flex;align-items:center;justify-content:flex-end}\n.tc-logo img{max-width:150px;max-height:52px;object-fit:contain}\n.logo-slot{width:150px;height:52px;border:1.5px dashed #c9c9c9;border-radius:6px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#9a9a9a;font-weight:700;font-size:12px;letter-spacing:1px;line-height:1.1}\n.logo-slot small{font-weight:400;font-size:8.5px;letter-spacing:.5px;text-transform:uppercase}\n.tc-b.bat{min-height:96px}.tc-b.bat dl{max-width:280px}\ndd.hl{color:var(--sun-d);font-size:14px}\n.tc-f{font-size:9.8px;color:var(--mut);padding:0 14px 10px}\n/* bom */\n.bom{display:grid;grid-template-columns:1fr 1fr;gap:12px}\n.bx{border:1px solid var(--rule);border-radius:10px;padding:12px 14px}\n.bx.full{grid-column:1/-1}\n.bx h4{margin:0 0 8px;font-size:13px;display:flex;align-items:center;gap:10px;justify-content:space-between}\n.bx h4::before{content:"";width:5px;height:16px;background:var(--sun);border-radius:2px;margin-right:-4px}\n.bx h4{justify-content:flex-start}.cl{margin-left:auto;display:flex;gap:8px}.cl img{height:30px;max-width:90px;object-fit:contain}\n.bom dl.two{grid-template-columns:auto 1fr auto 1fr}\n.bx.st{display:grid;grid-template-columns:1fr 250px;gap:14px;align-items:center}\n.bx.st img{width:250px;height:180px;object-fit:cover;border-radius:8px}\n/* how it works */\n.nm{width:100%;border:1px solid var(--rule);border-radius:8px}\n.tl{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;position:relative}\n.tl::before{content:"";position:absolute;left:12%;right:12%;top:17px;height:3px;background:var(--sun)}\n.tl div{text-align:center;position:relative;font-size:11px}\n.tl i{display:flex;margin:0 auto 6px;width:36px;height:36px;border-radius:50%;background:var(--ink);color:var(--sun);font:700 15px "Poppins",Arial;align-items:center;justify-content:center;font-style:normal;border:3px solid var(--sun)}\n.tl b{display:block;font-size:14px}.tl span{color:var(--mut)}\n/* terms */\n.accept{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:40px}\n.accept div{display:flex;flex-direction:column;font-size:11px;color:var(--mut)}\n.accept i{height:60px;border-bottom:1.5px solid #333;margin-bottom:6px}\n.accept b{color:#222}\n/* back */\n.back{background:#141414;color:#eee;padding:0}\n.bk-bar{position:absolute;left:0;top:0;bottom:0;width:18px;background:var(--sun)}\n.bk-logo{position:absolute;left:70px;top:90px;width:300px}\n.bk-in{position:absolute;left:70px;right:70px;bottom:110px}\n.bk-ty{font:800 64px/1 "Poppins",Arial,sans-serif;color:var(--sun);margin-bottom:14px}\n.bk-q{font-size:16px;margin-bottom:22px;color:#ccc}\n.bk-c{display:grid;grid-template-columns:90px 1fr;padding:9px 0;border-top:1px solid #2c2c2c;font-size:13px}\n.bk-c span{color:var(--sun);text-transform:uppercase;font-size:10.5px;letter-spacing:1px;padding-top:2px}\n.bk-c b{font-weight:500}\n\n/* ---------- Proposal Studio v3: document refinements ---------- */\n.page{font-size:12.8px}\n.mt12{margin-top:12px}.mt8{margin-top:8px!important}\n.to-name{font-size:14.5px}\n.ticks.two{display:grid;grid-template-columns:1fr 1fr;gap:0 26px}\n/* cover */\n.cv-meta{flex-direction:row;gap:14px;align-items:center}\n.cv-meta span+span{padding-left:14px;border-left:1px solid #ccc}\n.cv-mid{margin:auto 0}\n.cv-h{margin:0 0 8px}\n.cv-eyebrow{font-size:10.5px;font-weight:700;letter-spacing:2.4px;text-transform:uppercase;color:var(--sun-d);margin-bottom:12px}\n.cv-facts{display:flex;flex-direction:column;gap:6px;margin-top:18px;font-size:11.8px;color:#333}\n.cv-facts span{position:relative;padding-left:18px}\n.cv-facts span::before{content:"";position:absolute;left:0;top:6px;width:9px;height:9px;border-radius:2px;background:var(--sun);transform:rotate(45deg)}\n.cv-blocks{margin-top:auto;padding-top:16px;border-top:2px solid var(--ink);max-width:330px}\n/* glance */\n.glance{margin:18px 0 6px;border:1px solid var(--rule);border-radius:12px;overflow:hidden}\n.gl-h{background:var(--ink);color:#fff;font-weight:600;font-size:11.5px;letter-spacing:1px;text-transform:uppercase;padding:9px 16px;border-left:6px solid var(--sun)}\n.gl-g{display:grid;grid-template-columns:repeat(3,1fr)}\n.gl-g>div{padding:11px 16px 12px;border-top:1px solid var(--rule);border-left:1px solid var(--rule);min-width:0}\n.gl-g>div:nth-child(3n+1){border-left:0}.gl-g>div:nth-child(-n+3){border-top:0}\n.gl-g span{display:block;font-size:9.6px;text-transform:uppercase;letter-spacing:.7px;color:var(--mut)}\n.gl-g b{display:block;font-size:16.5px;font-weight:700;line-height:1.25;margin-top:1px}\n.gl-g em{display:block;font-style:normal;font-size:10.2px;color:var(--mut);line-height:1.35}\n.gl-g .hot{background:var(--sun-t)}\n/* about */\n.svc{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}\n.svc div{position:relative;border:1px solid var(--rule);border-radius:8px;padding:9px 10px 9px 30px;font-size:10.8px;font-weight:500;line-height:1.35}\n.svc div::before{content:"";position:absolute;left:9px;top:10px;width:14px;height:14px;border-radius:50%;background:var(--sun)}\n.svc div::after{content:"";position:absolute;left:14px;top:12.5px;width:3px;height:7px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg)}\n.offices{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:16px;background:var(--ink);border-radius:10px;padding:12px 16px}\n.offices b{display:block;color:var(--sun);font-size:12px}.offices span{color:#ddd;font-size:10.4px}\n/* spec */\n.sp em{display:block;font-style:normal;font-size:10px;color:var(--mut);line-height:1.3}\n.sp b{display:block;line-height:1.25}\n.loc,.loc #mapImg,#d3Wrap img{height:400px}\n.ideal{display:block;padding:12px 16px;border-radius:0 8px 8px 0}\n.ideal-g{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:6px}\n.ideal-g b{display:block;font-size:17px;font-weight:700}.ideal-g span{font-size:10.5px;color:var(--mut)}\n/* quotation */\n.qt{margin:6px 0 10px}\n.flow{display:flex;align-items:stretch;gap:8px;margin:0 0 10px}\n.flow>div{flex:1;border:1px solid var(--rule);border-radius:10px;padding:8px 12px;min-width:0}\n.flow>i{align-self:center;font:700 20px "Poppins",Arial;font-style:normal;color:var(--mut)}\n.flow span{display:block;font-size:9.4px;text-transform:uppercase;letter-spacing:.6px;color:var(--mut)}\n.flow b{display:block;font-size:17px;font-weight:700;line-height:1.3}\n.flow em{display:block;font-style:normal;font-size:9.6px;color:var(--mut)}\n.flow .g{background:#e8f6ec;border-color:#cfead7}.flow .g b{color:#14532d}\n.flow .k{background:var(--ink);border-color:var(--ink)}.flow .k b{color:var(--sun)}.flow .k span,.flow .k em{color:#bbb}\n.notes{font-size:10.6px;padding:8px 14px}\n.fin{border:1.5px solid var(--sun);border-radius:10px;margin-top:10px;overflow:hidden}\n.fin-h{display:flex;justify-content:space-between;align-items:baseline;gap:10px;background:var(--sun-t);padding:6px 14px;font-size:12px}\n.fin-h span{font-size:9.8px;color:var(--mut)}\n.fin-g{display:grid;grid-template-columns:repeat(5,1fr)}\n.fin-g div{padding:7px 12px;border-left:1px solid var(--rule)}.fin-g div:first-child{border-left:0}\n.fin-g span{display:block;font-size:9.2px;text-transform:uppercase;letter-spacing:.5px;color:var(--mut);white-space:nowrap}\n.fin-g b{font-size:14.5px;font-weight:700}\n.fin-g .e{background:var(--ink)}.fin-g .e b{color:var(--sun)}.fin-g .e span{color:#bbb}\n.fin-g .p b{color:#15803d}.fin-g .n b{color:#b45309}\n.pay2 .h3{margin-top:12px}\n.upi{max-width:230px}\n/* savings */\n.tiles{gap:9px;margin-bottom:12px}\n.tile{display:flex;align-items:center;gap:12px;text-align:left;padding:10px 14px}\n.tile img{width:38px;height:38px;flex:none}\n.tile span{margin-top:0;font-size:9.8px}.tile b{font-size:16.5px;line-height:1.25}\n.chartbox{padding:10px 12px 6px}\n.ch-h{display:flex;justify-content:space-between;align-items:baseline;margin:0 4px 4px;font-size:12.5px}\n.ch-h span{font-size:10.8px;color:var(--mut);font-weight:500}\n/* tech */\n.tc-b{min-height:138px;padding:10px 14px}.tc-img{height:132px}\n.tc-b.bat dl{max-width:none}\n.wstrip{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:9px}\n.wstrip div{border-radius:10px;background:var(--sun-t);padding:10px 14px;border-left:5px solid var(--sun)}\n.wstrip span{display:block;font-size:9.6px;text-transform:uppercase;letter-spacing:.6px;color:var(--mut)}\n.wstrip b{display:block;font-size:17px;font-weight:700;line-height:1.3}\n.wstrip em{display:block;font-style:normal;font-size:9.8px;color:var(--mut)}\n/* bom */\n.kit{display:grid;grid-template-columns:1fr 1fr;gap:8px 14px}\n.kit>div{display:flex;gap:10px;align-items:center;border:1px solid var(--rule);border-radius:8px;padding:7px 10px}\n.kit i{flex:none;width:24px;height:24px;border-radius:50%;background:var(--ink);color:var(--sun);font:700 11.5px "Poppins",Arial;font-style:normal;display:flex;align-items:center;justify-content:center}\n.kit b{display:block;font-size:11.6px}.kit span{display:block;font-size:10.2px;color:var(--mut);line-height:1.3}\n/* terms */\n.recap{display:flex;gap:0;margin-top:22px;border:1px solid var(--rule);border-radius:10px;overflow:hidden}\n.recap div{flex:1;padding:9px 12px;border-left:1px solid var(--rule);min-width:0}.recap div:first-child{border-left:0;background:var(--ink)}\n.recap div:first-child b{color:var(--sun)}.recap div:first-child span{color:#bbb}\n.recap span{display:block;font-size:9.2px;text-transform:uppercase;letter-spacing:.6px;color:var(--mut)}\n.recap b{font-size:13px;font-weight:700;white-space:nowrap}\n.accept{margin-top:34px}\n\n.tc-b.bat .tc-logo{display:none}\n.tile.hot img{filter:none;background:#fff;border-radius:8px;padding:3px}\n.loc{position:relative}\n.locqr{position:absolute;left:12px;bottom:12px;z-index:2;display:flex;gap:12px;align-items:center;background:#fff;border-radius:10px;padding:10px 14px 10px 10px;box-shadow:0 4px 18px rgba(0,0,0,.28);max-width:330px}\n.locqr img{width:104px;height:104px;flex:none;image-rendering:pixelated}\n.locqr b{display:block;font-size:13px;font-weight:700}\n.locqr span{display:block;font-size:11px;color:#333;line-height:1.35;word-break:break-word}\n.locqr a{display:inline-block;margin-top:5px;background:var(--ink);color:var(--sun);text-decoration:none;font-weight:600;font-size:10.5px;padding:4px 9px;border-radius:4px}\n.locqr em{display:block;font-style:normal;font-size:9.4px;color:var(--mut);margin-top:4px}\n@media (prefers-reduced-motion: reduce){*{transition:none!important}}\n.modal{position:fixed;inset:0;z-index:40;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:24px}\n.mbox{background:var(--card);color:var(--ink);border-radius:16px;width:min(1180px,100%);max-height:100%;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.4)}\n.mh{display:flex;align-items:center;gap:10px;padding:14px 18px;background:#111;color:#fff}\n.mh>div{flex:1;min-width:0}.mh h2{margin:0;font-size:16px}.mh span{font-size:12px;opacity:.75}\n.mh input{width:260px;background:#222;border-color:#3a3a3a;color:#fff}\n.mt{overflow:auto;flex:1;min-height:160px}\n.reg{width:100%;border-collapse:collapse;font-size:12.5px}\n.reg th{position:sticky;top:0;background:var(--bg);text-align:left;padding:8px 10px;font-size:10.5px;text-transform:uppercase;letter-spacing:.5px;color:var(--muted);border-bottom:1px solid var(--line);white-space:nowrap}\n.reg td{padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top}\n.reg td i{display:block;font-style:normal;font-size:11px;color:var(--muted)}\n.reg .m{font:700 12px var(--num-font);white-space:nowrap}.reg .r{text-align:right;font-family:var(--num-font);white-space:nowrap}\n.reg .a{white-space:nowrap;text-align:right}.reg .a .sbtn{margin-left:4px}\n.reg .e{text-align:center;color:var(--muted);padding:34px}\n.reg tbody tr:hover{background:var(--amber-t)}\n.mf{border-top:1px solid var(--line);padding:10px 18px;display:flex;gap:16px;align-items:flex-start;font-size:12px}\n.mf details{flex:1;min-width:0}.mf summary{cursor:pointer;font-weight:700;padding:6px 0}\n.mf p{margin:4px 0 8px;color:var(--muted);line-height:1.45}\n.mf pre{margin:0 0 8px;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:8px 10px;font:11px/1.4 var(--num-font);max-height:120px;overflow:auto;user-select:all}\n.su{display:flex;gap:6px}.su input{flex:1}\n.mw{padding:8px 18px 0;font-size:11.5px;color:var(--muted)}.mw.warn{color:#b45309;font-weight:600}\n.hosted #sheetBox{display:none}\n.pdfhost{position:fixed;left:-10000px;top:0;width:794px;height:1123px;overflow:hidden;zoom:1}\n.busy{background:#111;color:#fff;border-radius:14px;padding:18px 26px;display:flex;align-items:center;gap:14px;font:600 14px var(--ui-font)}\n.busy i{width:22px;height:22px;border-radius:50%;border:3px solid #444;border-top-color:var(--amber);animation:spin .8s linear infinite}\n@keyframes spin{to{transform:rotate(360deg)}}\n.sizewarn{background:#fef2f2;border:1px solid #fca5a5;color:#991b1b;border-radius:10px;padding:9px 11px;font-size:12px;line-height:1.4;margin:0 0 10px}\n.ticket .meta span.bad{background:#dc2626;color:#fff}\n.locbar{display:flex;gap:8px;align-items:center}.locbar .sbtn{flex:none;font-weight:700;padding:8px 12px}.locbar select{flex:1}\n.georow{display:grid;gap:5px;margin-top:6px}.geo{text-align:left;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:8px;padding:7px 10px;font:12px var(--ui-font);cursor:pointer;line-height:1.35}.geo:hover{border-color:var(--amber);background:var(--amber-t)}\n@media print{\n  .modal{display:none!important}\n  @page{size:210mm 297mm;margin:0}\n  html,body{height:auto;background:#fff}\n  .side,.top,.toast{display:none!important}\n  .app{display:block;height:auto}\n  .main{padding:0;overflow:visible;background:#fff}\n  .pages{zoom:1!important;gap:0;display:block}\n  .page{box-shadow:none;break-after:page;page-break-after:always;-webkit-print-color-adjust:exact;print-color-adjust:exact}\n  .page:last-child{break-after:auto;page-break-after:auto}\n}\n';
  var PAGES_HTML = '\n\n  <!-- 1 COVER -->\n  <section class="page cover">\n    <img class="cv-photo" data-src="coverPhoto" alt="">\n    <div class="cv-in">\n      <img class="cv-logo" data-src="logo" alt="UrjaCon">\n      <div class="cv-meta"><span>Ref. <b data-b="ref"></b></span><span data-b="date"></span></div>\n      <div class="cv-mid">\n        <div class="cv-eyebrow" data-b="segSys"></div>\n        <h1 class="cv-h"><span class="am">SOLAR<br>POWER</span><br>PROPOSAL</h1>\n        <div class="cv-kw"><span data-b="kwNum"></span><small>kW</small></div>\n        <div class="cv-sys" data-b="sysLine"></div>\n        <div class="cv-facts" id="cvFacts"></div>\n      </div>\n      <div class="cv-blocks">\n        <div><div class="cv-k">Prepared for</div><div class="cv-v" data-b="cust"></div><div data-b="phone"></div><div data-b="addr"></div></div>\n        <div><div class="cv-k">Prepared by</div><div class="cv-v" data-b="prep"></div><div data-b="prepPhone"></div><div data-b="prepCo"></div></div>\n      </div>\n      <div class="cv-valid">Proposal valid until <b data-b="validTill"></b></div>\n    </div>\n  </section>\n\n  <!-- 2 WELCOME -->\n  <section class="page">\n    <div class="pg-top"></div><img class="pg-logo" data-src="logo" alt="UrjaCon">\n    <h2 class="pg-title">Welcome</h2>\n    <div class="row-sb small"><span>Ref. No.: <b data-b="ref"></b></span><span>Date: <b data-b="date"></b></span></div>\n    <p class="mt16">To,<br><b class="to-name" data-b="salute"></b><br><span data-b="addr"></span></p>\n    <p>We appreciate your valuable consideration towards the noble mission of generating renewable energy for creating eco-friendly buildings and cost-effective operation. Based on your requirement, we are pleased to propose a <b><span data-b="kwTxt"></span> <span data-b="sysWord"></span> solar power plant</b>. Please feel free to contact the undersigned for any further clarifications.</p>\n    <p>Thanking you and assuring you of our best attention and services at all times.</p>\n\n    <div class="glance">\n      <div class="gl-h">Your system at a glance</div>\n      <div class="gl-g" id="glance"></div>\n    </div>\n\n    <h3 class="h3">Key advantages of a solar power system</h3>\n    <ul class="ticks two" data-list="advTxt" data-bullet=""></ul>\n    <div class="sign"><p>Thanks &amp; Regards,</p><p class="sgn" data-b="prep"></p><p data-b="prepCo"></p><p data-b="prepPhone"></p></div>\n    <div class="pg-foot"></div><div class="pg-num">2</div>\n  </section>\n\n  <!-- 3 ABOUT -->\n  <section class="page">\n    <div class="pg-top"></div><img class="pg-logo" data-src="logo" alt="UrjaCon">\n    <h2 class="pg-title">About<br>Us</h2>\n    <p><b>UrjaCon</b> is a forward-thinking solar company and an authorized <b>Tata Solar Panel</b> dealer across <b>Chhattisgarh</b> and <b>Odisha</b>. We combine a strong foundation of trust and transparency with real industry know-how, bringing together passionate experts dedicated to making renewable energy both seamless and accessible.</p>\n    <p>Our mission is simple: empower homes and businesses to embrace clean, affordable power with zero hassle. From smart design and expert installation to regulatory compliance and subsidy paperwork, we handle it all, so you can enjoy sustainable energy and lasting savings.</p>\n    <div class="quote">\u201Capni bijli, apna control\u201D</div>\n    <h3 class="h3">Why choose UrjaCon?</h3>\n    <div class="why">\n      <div><b>Authorized Tata Solar Dealer</b><span>Assured quality and reliability from one of India\u2019s most trusted solar brands.</span></div>\n      <div><b>Experienced &amp; Professional Team</b><span>Built by industry veterans with a passion for clean energy.</span></div>\n      <div><b>Complete Solar Solutions</b><span>From site assessment and design to installation and post-sales support.</span></div>\n      <div><b>Compliance &amp; Subsidy Assistance</b><span>All regulatory, net-metering and PM Surya Ghar formalities handled smoothly.</span></div>\n      <div><b>Residential &amp; Commercial Focus</b><span>Customized systems to cut electricity bills or achieve energy independence.</span></div>\n    </div>\n    <h3 class="h3">What is included with every UrjaCon plant</h3>\n    <div class="svc" id="svc"></div>\n    <div class="offices">\n      <div><b>Saraipali</b><span>In front of Police Station (Thana Chowk)</span></div>\n      <div><b>Raigarh</b><span>Itwari Bazar, near Happy Travels</span></div>\n      <div><b>Padampur</b><span>College Road, in front of Union Bank</span></div>\n    </div>\n    <div class="pg-foot"></div><div class="pg-num">3</div>\n  </section>\n\n  <!-- 4 PROJECT SPEC -->\n  <section class="page">\n    <div class="pg-top"></div><img class="pg-logo" data-src="logo" alt="UrjaCon">\n    <h2 class="pg-title">Project<br>Specification</h2>\n    <div class="spec-grid">\n      <div class="sp"><img data-src="ic_panel" alt=""><div><span>Plant Capacity</span><b data-b="kwTxt"></b><em data-b="dcLine"></em></div></div>\n      <div class="sp"><img data-src="ic_inv" alt=""><div><span>Inverter Details</span><b data-b="invType"></b><em data-b="invLine"></em></div></div>\n      <div class="sp"><img data-src="ic_struct" alt=""><div><span>Structure Type</span><b data-b="structType"></b><em data-b="structSub"></em></div></div>\n      <div class="sp tx"><div><span>Category \xB7 System</span><b data-b="segSys"></b></div></div>\n      <div class="sp tx"><div><span>Panel \xB7 Phase</span><b data-b="dcrPhase"></b></div></div>\n      <div class="sp tx"><div><span>Estimated Generation</span><b data-b="genTxt"></b></div></div>\n    </div>\n    <h3 class="h3" id="locLbl">Project Location <small data-b="addr"></small></h3>\n    <div id="locWrap" class="loc">\n      <img id="mapImg" data-img="map" alt="">\n      <div id="locQr" class="locqr" hidden></div>\n      <div id="d3Wrap" hidden><img data-img="design" alt=""><a id="d3Link" target="_blank">&#x2197; View 3D Design</a><span class="d3cap">Interactive 3D Design</span></div>\n    </div>\n    <div class="ideal">\n      <strong>This <span data-b="kwTxt"></span> system is ideal for</strong>\n      <div class="ideal-g">\n        <div><b data-b="idealBill"></b><span>average monthly bill</span></div>\n        <div><b data-b="idealUnits"></b><span>monthly consumption</span></div>\n        <div><b data-b="idealArea"></b><span>shadow-free roof space</span></div>\n      </div>\n    </div>\n    <span id="locAddr" hidden></span>\n    <div class="pg-foot"></div><div class="pg-num">4</div>\n  </section>\n\n  <!-- 5 QUOTATION -->\n  <section class="page">\n    <div class="pg-top"></div><img class="pg-logo" data-src="logo" alt="UrjaCon">\n    <h2 class="pg-title">Your<br>Quotation</h2>\n    <p class="small">The below quote for your <b data-b="kwTxt"></b> solar system includes all costs for products, transportation, installation, testing and commissioning.</p>\n    <table class="qt">\n      <thead><tr><th>Description</th><th>Size</th><th>Per kW</th><th>Amount (\u20B9)</th></tr></thead>\n      <tbody>\n        <tr><td><b data-b="descLine"></b><div class="muted" data-b="descSub"></div></td><td data-b="kwTxt"></td><td data-b="perKw"></td><td data-b="amount"></td></tr>\n        <tr class="sum"><td colspan="3">Sub-Total</td><td data-b="amount"></td></tr>\n        <tr class="sum"><td colspan="3">GST (<span data-b="gst"></span>%) <span class="muted" data-b="gstSplit"></span></td><td data-b="gstAmt"></td></tr>\n        <tr class="tot"><td colspan="3">Total Payable</td><td>\u20B9 <span data-b="grand"></span></td></tr>\n      </tbody>\n      <tbody id="subRows" hidden>\n        <tr class="sum"><td colspan="3" data-b="subLbl"></td><td data-b="subAmt"></td></tr>\n        <tr class="net"><td colspan="3">Net Cost after Subsidy</td><td>\u20B9 <span data-b="netAmt"></span></td></tr>\n      </tbody>\n    </table>\n\n    <div id="flow" class="flow" hidden></div>\n    <div id="noteBlk" class="notes" hidden><b>Note</b><div id="noteLines"></div></div>\n    <div id="finBlk" class="fin" hidden></div>\n\n    <div id="payBlk" class="pay2">\n      <div>\n        <h3 class="h3">Payment Terms</h3>\n        <ul class="ticks sm" data-list="payTxt" data-bullet=""></ul>\n        <h3 class="h3">Bank Transfer <small>(NEFT / RTGS / Cheque)</small></h3>\n        <div id="bankBlk" class="bank"></div>\n      </div>\n      <div><h3 class="h3">UPI Payment</h3><img class="upi" data-src="upi" alt="UPI QR"></div>\n    </div>\n    <div class="pg-foot"></div><div class="pg-num">5</div>\n  </section>\n\n  <!-- 6 SAVINGS -->\n  <section class="page">\n    <div class="pg-top"></div><img class="pg-logo" data-src="logo" alt="UrjaCon">\n    <h2 class="pg-title">Your<br>Savings</h2>\n    <div id="savTiles" class="tiles"></div>\n    <div class="chartbox"><div class="ch-h"><b id="chTitle">Monthly savings</b><span id="chSub"></span></div><svg id="chart" viewBox="0 0 985 400" preserveAspectRatio="xMidYMid meet"></svg></div>\n    <div class="chartbox mt12"><div class="ch-h"><b>Your investment pays itself back</b><span id="beSub"></span></div><svg id="chartBE" viewBox="0 0 985 330" preserveAspectRatio="xMidYMid meet"></svg></div>\n    <p class="muted small mt8">Estimates based on <span data-b="genKw"></span> units per kW per year and \u20B9 <span data-b="tariff"></span> per unit<span data-b="escTxt"></span>. Actual generation depends on site, shading and weather.</p>\n    <div class="pg-foot"></div><div class="pg-num">6</div>\n  </section>\n\n  <!-- 7 TECH SPEC -->\n  <section class="page">\n    <div class="pg-top"></div><img class="pg-logo" data-src="logo" alt="UrjaCon">\n    <h2 class="pg-title">Technical<br>Specification</h2>\n    <div class="tcard">\n      <div class="tc-h">Solar PV Module</div>\n      <div class="tc-b"><img class="tc-img" data-img="panelImg" alt="">\n        <dl><dt>Panel Brand</dt><dd data-b="panelBrandTxt"></dd><dt>Cell Type</dt><dd data-b="cellType"></dd><dt>Panel Rating</dt><dd><span data-b="wp"></span> Wp</dd><dt>No. of Modules</dt><dd data-b="modulesN"></dd><dt>DC Capacity</dt><dd data-b="kwpTxt"></dd><dt>Warranty</dt><dd data-b="panelWar"></dd></dl>\n        <div id="panelLogo" class="tc-logo"></div></div>\n    </div>\n    <div class="tcard">\n      <div class="tc-h">Solar Inverter</div>\n      <div class="tc-b"><img class="tc-img" data-img="invImg" alt="">\n        <dl><dt>Inverter Brand</dt><dd data-b="invBrandTxt"></dd><dt>Type</dt><dd data-b="invType"></dd><dt id="invModelRow">Model</dt><dd data-b="invModel"></dd><dt>No. of Inverters</dt><dd data-b="invCount"></dd><dt>Warranty</dt><dd data-b="invWar"></dd></dl>\n        <div id="invLogo" class="tc-logo"></div></div>\n    </div>\n    <div class="tcard" id="batBlk" hidden>\n      <div class="tc-h">Battery Bank</div>\n      <div class="tc-b bat">\n        <dl><dt>Battery Type</dt><dd data-b="batType"></dd><dt>No. of Batteries</dt><dd data-b="batCount"></dd><dt>Rating (each)</dt><dd data-b="batRating"></dd><dt>Warranty</dt><dd data-b="batWar"></dd></dl>\n        <dl><dt>Total Storage</dt><dd data-b="batKwh"></dd><dt>Usable Energy</dt><dd data-b="batDod"></dd><dt>Backup</dt><dd class="hl" data-b="batUnits"></dd><dt>Max Load</dt><dd data-b="batMax"></dd></dl>\n        <div id="batLogo" class="tc-logo"></div>\n      </div>\n      <div class="tc-f">1 Unit = 1 kW load for 1 hour. Backup hours are indicative and depend on actual load, battery age and charge level.</div>\n    </div>\n    <div class="wstrip" id="wstrip"></div>\n    <div class="pg-foot"></div><div class="pg-num">7</div>\n  </section>\n\n  <!-- 8 BOM -->\n  <section class="page">\n    <div class="pg-top"></div><img class="pg-logo" data-src="logo" alt="UrjaCon">\n    <h2 class="pg-title">Bill of<br>Material</h2>\n    <div class="bom">\n      <div class="bx"><h4>Cable <span id="cableLogos" class="cl"></span></h4>\n        <dl><dt>Brands</dt><dd data-b="cable"></dd><dt>AC Cable</dt><dd data-b="acTxt"></dd><dt>DC Cable</dt><dd data-b="dcTxt"></dd><dt>Earthing Cable</dt><dd data-b="ecTxt"></dd></dl></div>\n      <div class="bx"><h4>Warranty</h4>\n        <dl><dt>Panel Performance</dt><dd><span data-b="wPerf"></span> Year(s)</dd><dt>Inverter</dt><dd><span data-b="wInv"></span> Year(s)</dd><dt>Balance of System</dt><dd><span data-b="wBos"></span> Year(s)</dd></dl></div>\n      <div class="bx full"><h4>Balance of System</h4>\n        <dl class="two"><dt>MC4 Connector</dt><dd data-b="bosTxt"></dd><dt>MCCB</dt><dd data-b="bosTxt"></dd><dt>LT Switch Gear</dt><dd data-b="bosTxt"></dd><dt>ACDB</dt><dd data-b="bosTxt"></dd><dt>Lugs</dt><dd data-b="bosTxt"></dd><dt>Lightning Arrestor</dt><dd data-b="bosTxt"></dd><dt>Earthing</dt><dd data-b="earthTxt"></dd><dt>RMS</dt><dd data-b="bosTxt"></dd><dt>DCDB</dt><dd data-b="bosTxt"></dd><dt>Ballast</dt><dd data-b="bosTxt"></dd></dl></div>\n      <div class="bx full st"><div><h4>Structure</h4>\n        <dl><dt>Structure Type</dt><dd data-b="structType"></dd><dt>Sub Type</dt><dd data-b="structSub"></dd><dt>Material</dt><dd data-b="structMat"></dd><dt>Length</dt><dd data-b="structLen"></dd><dt>Width</dt><dd data-b="structWid"></dd></dl></div>\n        <img data-img="struct" alt=""></div>\n    </div>\n    <h3 class="h3">Supplied &amp; installed as one complete system</h3>\n    <div class="kit" id="kit"></div>\n    <div class="pg-foot"></div><div class="pg-num">8</div>\n  </section>\n\n  <!-- 9 HOW IT WORKS + TIMELINE -->\n  <section class="page">\n    <div class="pg-top"></div><img class="pg-logo" data-src="logo" alt="UrjaCon">\n    <h2 class="pg-title">How It<br>Works</h2>\n    <img class="nm" data-src="netmeter" alt="How net metering works">\n    <h3 class="h3">Project Timeline</h3>\n    <div class="tl">\n      <div><i>1</i><b><span data-b="d1"></span> Days</b><span>Finalization of design and drawings</span></div>\n      <div><i>2</i><b><span data-b="d2"></span> Days</b><span>Engineering, procurement and supply of material</span></div>\n      <div><i>3</i><b><span data-b="d3"></span> Days</b><span>Solar plant installation</span></div>\n      <div><i>4</i><b><span data-b="d4"></span> Days</b><span>Commissioning and testing</span></div>\n    </div>\n    <h3 class="h3">Our Scope</h3>\n    <ol class="num" data-list="scopeTxt"></ol>\n    <h3 class="h3">Customer Scope <small>During installation, support from the customer is needed for</small></h3>\n    <ul class="ticks sm" data-list="custScopeTxt" data-bullet=""></ul>\n    <div class="pg-foot"></div><div class="pg-num">9</div>\n  </section>\n\n  <!-- 10 TERMS -->\n  <section class="page">\n    <div class="pg-top"></div><img class="pg-logo" data-src="logo" alt="UrjaCon">\n    <h2 class="pg-title">Terms &amp;<br>Conditions</h2>\n    <ul class="ticks" data-list="termsTxt" data-bullet=""></ul>\n    <h3 class="h3">Payment Terms <small>As a percentage of the quotation value</small></h3>\n    <ul class="ticks" data-list="payTxt" data-bullet=""></ul>\n    <div class="recap" id="recap"></div>\n    <div class="accept">\n      <div><span>For Urjacon Infratech Pvt Ltd</span><i></i><b>Authorized Signatory</b></div>\n      <div><span>Accepted by customer</span><i></i><b data-b="cust"></b></div>\n    </div>\n    <div class="pg-foot"></div><div class="pg-num">10</div>\n  </section>\n\n  <!-- 11 BACK -->\n  <section class="page back">\n    <div class="bk-bar"></div>\n    <img class="bk-logo" data-src="logoLight" alt="UrjaCon">\n    <div class="bk-in">\n      <div class="bk-ty">Thank You!</div>\n      <div class="bk-q">For further queries, contact us</div>\n      <div class="bk-c"><span>Call</span><b data-b="prepPhone"></b></div>\n      <div class="bk-c"><span>Email</span><b>Sales@urjacon.com</b></div>\n      <div class="bk-c"><span>Web</span><b>www.urjacon.com</b></div>\n      <div class="bk-c"><span>Offices</span><b>Saraipali: In front of Police Station (Thana Chowk) &nbsp;|&nbsp; Raigarh: Itwari Bazar, near Happy Travels &nbsp;|&nbsp; Padampur: College Road, in front of Union Bank</b></div>\n    </div>\n  </section>\n\n  ';

  // _pdf_test/entry.js
  var SRC = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,400;0,500;0,600;0,700;0,800;1,600&display=swap"><style>${DOC_CSS}</style></head><body><div class="pages" id="pages">${PAGES_HTML}</div></body></html>`;
  window.__make = (state2, media2) => new Promise((resolve) => {
    const f = document.createElement("iframe");
    f.style.cssText = "position:fixed;left:-10000px;width:794px;height:1123px;visibility:hidden";
    f.onload = () => {
      renderDocument(f.contentDocument, { ...DEF, ...state2 }, media2 ?? {});
      resolve("<!doctype html>\n" + f.contentDocument.documentElement.outerHTML);
    };
    f.srcdoc = SRC;
    document.body.appendChild(f);
  });
})();
