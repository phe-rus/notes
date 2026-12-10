# Invoice

| Item | Qty | Price | Total |
| --- | --- | --- | --- |
| Pens | 3 | $5.50 | =B2*C2 |
| Paper | 2 | $12.00 | =B3*C3 |
| Subtotal | | | =SUM(D2:D3) |
| Tax 15% | | | =ROUND(D4*15%,2) |
| Grand total | | | =D4+D5 |
| Size | | | =IF(D6>20,"Big order","Small order") |
| Bad | | | =D2/0 |
| Typo | | | =SUMM(D2) |
