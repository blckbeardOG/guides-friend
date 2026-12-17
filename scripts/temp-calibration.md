## Water temperature estimate: calibration (2026-12-17)

Leave-one-site-out cross-validation over 40 USGS stream gauges, 27036 gauge-days, 2024-01-01 to 2025-12-31. Air temperature: Open-Meteo ERA5 archive at each gauge.

- **Mean absolute error 2.89 °F**, bias 0 °F, 90% of days within 5.9 °F.
- Winter (Dec-Feb): MAE 2.49 °F, bias 0.13 °F (6094 days)
- Spring (Mar-May): MAE 2.58 °F, bias -0.06 °F (6828 days)
- Summer (Jun-Aug): MAE 3.44 °F, bias 0.06 °F (7152 days)
- Fall (Sep-Nov): MAE 2.99 °F, bias -0.12 °F (6962 days)
- Below 1,500 ft: 31 sites, MAE 3.01 °F, bias 0.16 °F
- 1,500 ft and up (mountain trout water): 9 sites, MAE 2.52 °F, bias -0.51 °F
- 68 °F trout line: 8612 days at or above it; the estimate caught 7717 (90%), and 1454 of its 9171 "68 °F or warmer" calls were wrong.

### Per site (cross-validated)

| Site | Name | Elev ft | Days | MAE °F | Bias °F |
|---|---|---|---|---|---|
| USGS-02137727 | CATAWBA R NR PLEASANT GARDENS, NC | 1233.81 | 728 | 1.50 | 0.10 |
| USGS-02389150 | ETOWAH RIVER AT GA 9, NEAR DAWSONVILLE, GA | 1021.34 | 724 | 1.66 | 1.14 |
| USGS-03446000 | MILLS RIVER NEAR MILLS RIVER, NC | 2088.39 | 731 | 1.69 | 0.44 |
| USGS-02388975 | ETOWAH RIVER AT GA 136, NEAR LANDDRUM, GA | 1067.04 | 731 | 1.77 | 1.20 |
| USGS-03447890 | FRENCH BROAD R AT BLUE RIDGE PKWY AT BENT CREEK NC |  | 684 | 1.82 | 1.56 |
| USGS-02054750 | ROANOKE RIVER AT ROUTE 117 AT ROANOKE, VA | 949.9 | 698 | 1.83 | -0.50 |
| USGS-0351706800 | CHEOAH RIVER NR BEARPEN GAP NR TAPOCO, NC | 1271.7 | 729 | 1.86 | -1.39 |
| USGS-02176930 | CHATTOOGA RIVER AT BURRELLS FORD, NR PINE MTN, GA | 2050 | 731 | 1.87 | 1.03 |
| USGS-03451200 | FRENCH BROAD RIVER AT HAYWOOD RD AT ASHEVILLE, NC |  | 731 | 1.88 | 1.33 |
| USGS-03287600 | N ELKHORN CR AT BRYAN STATION RD AT MONTROSE, KY | 891.54 | 390 | 2.01 | -0.67 |
| USGS-02111000 | YADKIN RIVER AT PATTERSON, NC | 1211.3 | 719 | 2.06 | 1.45 |
| USGS-03512000 | OCONALUFTEE RIVER AT BIRDTOWN, NC | 1843.25 | 687 | 2.14 | 1.68 |
| USGS-0344894205 | NORTH FORK SWANNANOA RIVER NEAR WALKERTOWN, NC | 2640.34 | 711 | 2.25 | 0.45 |
| USGS-03250322 | ROCK LICK CR AT STATE HWY 158 NR SHARKEY, KY STA D | 644.42 | 718 | 2.37 | 1.67 |
| USGS-02163001 | SALUDA RIVER NEAR WILLIAMSTON, SC | 648.56 | 679 | 2.37 | -1.45 |
| USGS-02101726 | ROCKY R AT US 64 NEAR SILER CITY, NC | 482.9 | 720 | 2.41 | -0.74 |
| USGS-02330450 | CHATTAHOOCHEE RIVER AT HELEN, GA | 1404.04 | 731 | 2.42 | 1.77 |
| USGS-02160700 | ENOREE RIVER AT WHITMIRE, SC | 299.6 | 729 | 2.51 | -0.46 |
| USGS-02160105 | TYGER RIVER NEAR DELTA, SC | 302.1 | 710 | 2.56 | -0.24 |
| USGS-0205551614 | TINKER CREEK ABOVE GLADE CREEK AT ROANOKE, VA | 887.24 | 725 | 2.56 | -0.07 |
| USGS-02141500 | CATAWBA RIVER AT RHODHISS, NC | 921.27 | 443 | 2.60 | -1.47 |
| USGS-03447687 | FRENCH BROAD RIVER NEAR FLETCHER, NC | 2032.76 | 724 | 2.62 | -2.51 |
| USGS-0344878100 | HOMINY CREEK NR WEST ASHEVILLE, NC | 1975.32 | 728 | 2.72 | -2.38 |
| USGS-02162290 | SOUTH SALUDA RIVER NEAR CLEVELAND, SC | 1089.12 | 728 | 2.86 | 0.88 |
| USGS-03456991 | PIGEON RIVER NEAR CANTON, NC | 2581.6 | 731 | 3.03 | -2.90 |
| USGS-02077200 | HYCO CREEK NEAR LEASBURG, NC | 399.3 | 719 | 3.10 | 2.69 |
| USGS-03460000 | CATALOOCHEE CREEK NEAR CATALOOCHEE, NC | 2457.3 | 731 | 3.14 | 2.73 |
| USGS-03451500 | FRENCH BROAD RIVER AT ASHEVILLE, NC | 1949.93 | 722 | 3.17 | -3.02 |
| USGS-021623975 | NORTH SALUDA RIVER ABOVE SLATER, SC | 998.06 | 680 | 3.19 | 2.21 |
| USGS-02156500 | BROAD RIVER NEAR CARLISLE, SC | 289.99 | 712 | 3.42 | -1.64 |
| USGS-02185010 | EASTATOEE CRK ON CLEO CHAPMAN HWY NEAR SUNSET, SC | 950.99 | 651 | 3.58 | 3.42 |
| USGS-02129375 | PEE DEE RIVER ABOVE JONES CREEK NEAR CORDOVA, NC | 100.18 | 428 | 3.61 | -3.54 |
| USGS-0214196125 | CATAWBA RIVER AT NC HIGHWAY 16 NR MILLERSVILLE, NC | 836.28 | 471 | 3.91 | -3.36 |
| USGS-03497300 | LITTLE RIVER ABOVE TOWNSEND, TN | 1106.92 | 731 | 4.02 | 3.95 |
| USGS-02147310 | CATAWBA RIVER AT GREAT FALLS, SC | 0 | 483 | 4.26 | -4.11 |
| USGS-03400800 | MARTINS FORK NEAR SMITH, KY | 1258.47 | 675 | 4.38 | -2.51 |
| USGS-03216070 | OHIO RIVER AT IRONTON, OH | 480.41 | 729 | 4.73 | -1.43 |
| USGS-03249500 | LICKING RIVER AT FARMERS, KY | 645.93 | 730 | 5.28 | 1.84 |
| USGS-03277450 | CARR FORK NEAR SASSAFRAS, KY | 943.6 | 730 | 5.87 | 2.28 |
| USGS-0214264790 | CATAWBA R AT RR BRIDGE AB NC 73 AT COWANS FORD, NC | 639.43 | 484 | 6.46 | -6.11 |

### Coefficients (all sites, °C)

`{"terms":["1","A1","A3","A7","elev_kft","sin_doy","cos_doy"],"b":[7.56728,0.07285,0.2469,0.28158,-1.14123,-1.40152,-2.5612]}`

### Left out

- USGS-021474095: GREAT FALLS RESERVOIR TAILRACE BL GREAT FALLS, SC (dam or lake influenced)
- USGS-02147505: CEDAR CREEK RES TAILRACE BELOW GREAT FALLS, SC (dam or lake influenced)
- USGS-02087182: not a stream (LK)
- USGS-03448050: FRENCH BROAD RIVER BELOW I-26 NEAR BENT CREEK, NC (dam or lake influenced)
- USGS-02388985: RUSSELL CRK 0.3 MI DS HEAD LAKE NR DAWSONVILLE, GA (dam or lake influenced)
- USGS-02181350: TALLULAH R AT TERRORA PWRHSE, NR TALLULAH FALLS,GA (dam or lake influenced)
- USGS-0216239615: N. SALUDA RIVER BL N. SALUDA RES. ABOVE SLATER, SC (dam or lake influenced)
- USGS-02138520: CATAWBA R AT SR1223 BL LK JAMES NR BRIDGEWATER, NC (dam or lake influenced)
- USGS-02145910: CATAWBA RIVER BL LAKE WYLIE DAM FEWELL ISLAND, SC (dam or lake influenced)
- USGS-0212378405: PEE DEE R AT HWY731 BL LK TILLERY NR NORWOOD, NC (dam or lake influenced)
- USGS-02147801: LAKE WATEREE TAILRACE ABOVE CAMDEN, SC (dam or lake influenced)
- USGS-355635078385101: not a stream (GW)
- USGS-0212880025: PEE DEE RIVER BELOW POWERHOUSE DAM NR PEE DEE, NC (dam or lake influenced)
- USGS-03455500: W F PIGEON R ABOVE LAKE LOGAN NR HAZELWOOD, NC (dam or lake influenced)
- USGS-02077303: HYCO R BL ABAY D NR MCGEHEES MILL, NC (dam or lake influenced)
- USGS-0214244102: CATAWBA RIVER BL LOOKOUT SHOALS DAM NR SHARON, NC (dam or lake influenced)
- USGS-03288180: only 184 days
- USGS-0214267602: CATAWBA RIVER DNSTRM DECK MTN IS DAM NR MTN IS, NC (dam or lake influenced)
- USGS-03460795: only 236 days
- USGS-02055379: only 281 days
- USGS-02102500: only 284 days
- USGS-02390050: only 121 days

### Live check with the site's own inputs (2026-12-17, by hand)

`node scripts/check_temp_live.mjs` ran the estimate the way `update.mjs` does (nearest NWS station's observations over the last 7 days, these coefficients) at 27 USGS gauges in the area reporting water temperature that day, and compared it with the measured value: **mean absolute error 2.92 °F, bias +2.05 °F** (the estimate ran warm). The largest misses were small Piedmont creeks after a cold snap, 5 to 8 °F too warm (Holiday Creek, Sandy Creek, Cherrystone Creek); mountain rivers were mostly within 2 °F. A warm miss in summer errs toward "too warm for trout", the safer side.
