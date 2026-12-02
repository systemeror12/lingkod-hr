# Partial-month authorities for basic salary, PERA, and the contribution bases

**Research question:** When a monthly-paid Appointed Personnel assumes duty or separates inside a calendar month, what do national authorities say about that month's basic salary, PERA, and the GSIS, PhilHealth, Pag-IBIG, and Employees' Compensation (EC) contributions? Which points block [#622][i622]?

**As of:** 2026-11-30 (Philippine Standard Time). First written 2026-11-28. Every source in the [register](#sources) was re-opened on 2026-11-30, and the gaps were searched again.

**Scope:** As in [partial-month-basic-salary-authorities.md](partial-month-basic-salary-authorities.md): civilian Appointed Personnel in a National Government Agency. This record answers [#727][i727]. It follows [#613][i613] and reads the sources #613 left open. It states what the sources say and chooses no product rule beyond what a source states.

## Decision

| Component | Exception it lifts | Mid-month start | Mid-month separation | Outcome |
|---|---|---|---|---|
| Basic salary | `BASIC_SALARY_PARTIAL_MONTH` | **First paid day settled:** the date of actual assumption (A1). Divisor, paid days, and rounding: no authority found. | No authority found for the last paid day, divisor, paid days, or rounding. | **Blocking** |
| PERA | `PERA_PARTIAL_MONTH` | No authority found. PERA is paid only when basic pay is also paid (A9). | No authority found. | **Blocking** |
| GSIS | `GSIS_PARTIAL_MONTH` | The statute's base is "basic pay or salary received" (A4). The revised IRR's official text was not reached. | As for the start. | **Blocking** |
| PhilHealth | `PHILHEALTH_PARTIAL_MONTH` | **Base settled:** the fixed basic rate, not the amount paid (A5, A6). Whether a premium is due for the month: no authority found. | As for the start. | **Blocking** |
| Pag-IBIG | `PAGIBIG_PARTIAL_MONTH` | The statute's base is "basic monthly salary plus mandated cost of living allowance" (A7). No primary source says whether that is the rate or the amount paid. | As for the start. | **Blocking** |
| EC | `EMPLOYEES_COMPENSATION_PARTIAL_MONTH` | **Due for the month:** coverage starts on the date of employment, and the first contribution is that month's (A8, A10). | **Due for the month:** the obligation ends at the end of the month of separation (A8, A10). | **Partly settled.** Amount: the lower of 1% of basic salary or ₱100, effective 2003-01-01 (A10, A13). No source says whether "basic salary" is the rate or the amount paid. In a partial month the amount paid is below the rate, so the two readings agree, at ₱100, only when the month's basic salary is at least ₱10,000. |

No component can be built yet. Basic salary still blocks, and every other component rests on its line. #621's calculator writes no contribution or PERA line without a basic salary line. So [#622][i622] stays blocked, and no sibling build ticket is opened. What #622 can now take is the first paid day.

The 2026-11-30 pass changed no outcome. It added PD 626 art. 168, the effectivity of the EC amount (A13), and the 1987 EC text the amount replaced (A14). It found third-party copies of the GSIS and Pag-IBIG IRRs, recorded as [leads](#leads-not-authorities), not authorities.

## Marks

As in [partial-month-basic-salary-authorities.md](partial-month-basic-salary-authorities.md#marks), with **Partial** widened to cover a source that states part of a rule:

- **National:** a source states the rule.
- **Partial:** a source states part of the rule, or states it for another case.
- **No authority found:** no source read states the point.

## Basic salary

### Points #622 needs

The table updates the one in [partial-month-basic-salary-authorities.md](partial-month-basic-salary-authorities.md#points-622-needs). Only the rows marked as changed differ.

| Point | What the sources say | Mark |
|---|---|---|
| Divisor | Unchanged. No source read applies a divisor to a partial month. The DBM Manual on PCC, ch. 3, was re-read for "fraction", "partial", "pro-rat", and "assum" and adds nothing for a monthly-paid Employee. | No authority found (blocks #622) |
| Paid days | Unchanged. | No authority found (blocks #622) |
| **First paid day** (changed) | ORAOHRA sec. 23: the date of actual assumption, as shown in the Certification of Assumption to Duty, "shall be the basis for the payment of his/her salary" (A1). Its examples reckon salary "on the day of the assumption", not the appointment date (A1). Sec. 17: an appointment takes effect on the date it is signed, and the appointee who has assumed duty is paid "at once" without waiting for CSC approval (A2). COA lists the Certificate of Assumption among the documents for a first salary (A3). | **National** |
| Last paid day on separation | ORAOHRA Rule X (secs. 104 to 106) sets resignation and separation dates for the service record. It has no salary rule. ORAOHRA sec. 23, example (a), says only that a transferee's service record in the old agency ends the day before assumption in the new one. COA lists clearance, the approved DTR, and leave credits for a last salary (A3), with no computation. | No authority found (blocks #622) |
| Weekends and holidays at the boundary | **Start side, changed:** with salary reckoned from the day of assumption (A1), days before the assumption date are not paid. For an assumption on Monday 2026-08-03, Saturday 2026-08-01 and Sunday 2026-08-02 come before the first paid day. **Separation side:** unchanged. No source says whether a weekend or holiday after the last day of service is paid. | Partial (separation side blocks #622) |
| Same rule for start and separation | Unchanged. | No authority found (blocks #622) |
| Rounding | Unchanged. | No authority found (blocks #622) |

### Worked example: first paid day only

| Case | Input | What the sources settle | Still blocked |
|---|---|---|---|
| Mid-month start | SG-11 Step 1, ₱31,705 (NBC 601, Annex A). Assumes duty Monday 2026-08-03, per CS Form No. 4. | First paid day: 2026-08-03 (A1). 2026-08-01 and 2026-08-02 are not paid. | The August amount: divisor, paid days, and rounding |
| Mid-month separation | Same rate. Last day of service Friday 2026-08-14. | Nothing | The last paid day, whether 2026-08-15 and 2026-08-16 are paid, and the amount |

The weekdays were checked with `node`. August 2026 has 21 weekdays. Holiday status was not checked against a proclamation.

## PERA

Unchanged from [pera-authorities.md](pera-authorities.md), open question 1. BC No. 2009-3 grants the monthly PERA for full-time service of 22 working days (item 5.2) and reduces it only for absences and leave without pay (item 5.4). Item 5.1: "The PERA shall be paid only when basic pay (salary, wage, or base pay) is also paid." (A9). No item covers a mid-month start or separation, and item 10.0 sends cases it does not cover to the DBM. The DBM Manual on PCC, sec. 3.9.2.3, was re-read. It prorates PERA by days worked only for personnel "paid on daily or part-time basis", and its ₱500 amount is superseded. It is not applied.

**Blocking.** Item 5.1 conditions PERA on basic pay. It does not say whether the condition is tested for each day or for the month, so it fixes no partial-month amount.

## GSIS

| Point | What the sources say | Mark |
|---|---|---|
| Base | RA 8291 sec. 2(i): compensation is "the basic pay or salary received by an employee" (A4). Sec. 5(a) applies the rates to "monthly compensation". Read literally, the base for a partial month is the salary received that month, which is the blocked basic salary amount. The revised IRR (GSIS Board Resolution No. 88, s. 2010) was approved subject to a final text that the published resolution marks "Not included/filed with ONAR" ([national-payroll-rule-versions-2027.md](national-payroll-rule-versions-2027.md), R17). No official copy of that text was reached. A third-party copy uses both "fixed monthly compensation" and "actual monthly salary" ([leads](#leads-not-authorities)). [national-payroll-rule-versions-2027.md](national-payroll-rule-versions-2027.md), open question 3, already flags the GSIS base as unconfirmed. | Partial: the statute points to salary received, and the IRR is unread |
| Due in the start or separation month | RA 8291 sec. 6(a): the employer "shall deduct each month from the monthly salary or compensation of each employee the contribution payable by him" (A4). No source read addresses a partial month. | No authority found |

**Blocking.** Even on the statute's reading, the base is the basic salary #622 cannot compute yet.

## PhilHealth

| Point | What the sources say | Mark |
|---|---|---|
| Base | Circular 2020-0005 sec. IV.F defines the Monthly Basic Salary as "the fixed basic rate of an employee" and excludes "those deductions to the employee's pay occasioned by his/her under time, tardiness, leave(s) without pay, absences, or other similar circumstances" (A5). Sec. V.B computes the premium "straight based on the monthly basic salary". Circular 2018-0001 sec. III states the same definition (A6). The base is the rate, not the amount paid. | **National** |
| Due in the start or separation month | No source read says whether a premium is due for a month of partial employment, or for which month the first and last premiums fall. PhilHealth's remittance reports tag employees as newly hired (NH) or separated (S) with an effectivity date (A11; Circular No. 13, s. 2010, item 1.3, under [Read and not relied on](#read-and-not-relied-on)). These are reporting instructions, not premium rules, and they are not relied on. | No authority found |

**Blocking** on whether a premium is due. Separately, no PhilHealth rate is issued for 2026 or later ([national-payroll-rule-versions-2027.md](national-payroll-rule-versions-2027.md), R19).

### Worked example: base only

For both the mid-month start and the mid-month separation in August 2026, the Monthly Basic Salary is ₱31,705, the SG-11 Step 1 rate, not the amount paid for the days served (A5). No premium is computed, because the sources settle neither whether one is due for that month nor the 2026 rate.

## Pag-IBIG

| Point | What the sources say | Mark |
|---|---|---|
| Base | RA 9679 sec. 4(b): compensation is "basic monthly salary plus mandated cost of living allowance" (A7). Sec. 7 applies the rates to "monthly compensation" and lets the Board of Trustees fix the maximum. No primary source read says whether "basic monthly salary" is the rate or the amount paid for a partial month. The official IRR and HDMF Circular No. 460 were not reached ([Not reachable](#not-opened-or-not-reachable)). A third-party copy of the IRR defines basic monthly salary as compensation "received in a month" ([leads](#leads-not-authorities)). | No authority found |
| Due in the start or separation month | Sec. 7: employees contribute "every month". No primary source read addresses a partial month. | No authority found |

**Blocking.** If the Maximum Fund Salary is ₱10,000, as DBM CL No. 2024-2 reports ([national-payroll-rule-versions-2027.md](national-payroll-rule-versions-2027.md), R21, unconfirmed), the two readings of the base differ only when the month's salary falls below that figure.

## Employees' Compensation

| Point | What the sources say | Mark |
|---|---|---|
| Start of liability | PD 626 art. 168: the employee's compulsory coverage takes effect "on the date of his employment". Art. 181(a): "beginning as of the last day of the month when an employee's compulsory coverage takes effect and every month thereafter during his employment, his employer shall prepare to remit to the System a contribution" (A8). The ECC Amended Rules, footnote 2: GSIS members "are covered under the Employees' Compensation Program (ECP) from the first day of their employment" (A10). An Employee who starts mid-month is covered that month, and the contribution for that month is due. | **National** |
| End of liability | PD 626 art. 181(d): when a covered employee "is separated from employment, his employer's obligation to pay the monthly contribution arising from that employment shall cease at the end of the month of contingency" (A8). The ECC Amended Rules, Rule V sec. 1(3): it "shall cease on the last day of the month of contingency" (A10). The separation month is due. The month after it is not. | **National** |
| Amount and base | ECC Amended Rules, Rule V sec. 1(1): for the public sector, "one percent of the basic salary or One hundred pesos (P 100) per month per employee whichever is lower", citing Board Resolution No. 02-04-235, dated 2002-04-11 (A10). DBM CL No. 2003-05 item 1.0 dates that amount "effective January 1, 2003" (A13). Rule VI sec. 3 calls the base "the wage base for contributions or the actual salary". Neither says whether "basic salary" is the rate or the amount paid for a partial month. The 1987 text it replaced used "one percent of the actual wages or salary received by him as of the last day of the month but not to exceed P30" (A14). No source says whether the change of words was meant to change the base, so the history is recorded and not applied. Both readings give ₱100 whenever the month's basic salary is at least ₱10,000. | Partial: settled when the month's basic salary is at least ₱10,000; open below that |

**Partly settled, and still blocking.** The EC line rests on the basic salary line, which #622 cannot compute yet. EC also has no loaded rule version ([national-payroll-rule-versions-2027.md](national-payroll-rule-versions-2027.md), R23). A10 and A13 give the public-sector amount and its effectivity, so they are leads for R23. Board Resolution No. 02-04-235 itself was not opened.

### Worked examples

| Case | Input | Liability | Amount |
|---|---|---|---|
| Mid-month start | SG-11 Step 1, ₱31,705. Assumes duty Monday 2026-08-03. | Coverage starts 2026-08-03 (A8 art. 168, A10). The August 2026 contribution is due as of 2026-08-31 (A8 art. 181(a)). | Rate reading: 1% × ₱31,705 = ₱317.05, so ₱100. Paid-salary reading: ₱100 if #622's August basic salary is at least ₱10,000, otherwise 1% of it. |
| Mid-month separation | Same rate. Last day of service Friday 2026-08-14. | The obligation ends at the end of August 2026 (A8 art. 181(d), A10). The August contribution is due. No September contribution is due. | As for the start. |

## Analogies rejected

The analogies listed in [partial-month-basic-salary-authorities.md](partial-month-basic-salary-authorities.md#analogies-rejected) stay rejected. Add these:

- **Pro-rating PERA by days worked.** DBM Manual on PCC sec. 3.9.2.3.2 does this for daily-paid and part-time personnel only, at a superseded amount. BC No. 2009-3 item 5.4 does it for absences and leave without pay only.
- **Treating a partial month as days without pay.** CSC MC No. 8, s. 2014 and BC No. 2009-3 item 5.4 govern an Employee in service who is absent or on leave without pay. Days before assumption or after separation are not leave without pay.
- **Reading the PhilHealth base rule into GSIS or Pag-IBIG.** PhilHealth defines its own base (A5). RA 8291 and RA 9679 define theirs in other words.
- **The GSIS "current daily compensation" divisor.** RA 8291 sec. 2(k) divides by "the number of working days in the month of contingency but not to exceed twenty-two (22) days" to compute benefits, not salary or contributions.
- **The 1987 EC base.** "Actual wages or salary received" (A14) is the replaced text. It is not read back into the 2002 amount.
- **EO No. 258, s. 1940.** It authorizes paying a new appointee's salary for up to three months while the appointment is pending, and pays "the salary which has accrued to the date of the termination of his services" if the appointment is disapproved (A12). It states no computation.

## Unresolved gaps

| Gap | Blocks | What could settle it |
|---|---|---|
| Basic salary divisor, paid days, last paid day, separation-side weekend, one rule or two, rounding | #622, and all six components | A DBM or CSC issuance, a COA decision, or the GAAM Volume I text; or a DBM resolution under BC No. 2019-1 sec. 6.0 |
| PERA for a partial month | `PERA_PARTIAL_MONTH` | A DBM issuance, or a DBM resolution under BC No. 2009-3 item 10.0 |
| GSIS base and the revised IRR sec. 11 | `GSIS_PARTIAL_MONTH` | The official text of the revised IRR of RA 8291 (GSIS Board Resolution No. 88, s. 2010), or a GSIS billing rule |
| PhilHealth premium due for a month of partial employment | `PHILHEALTH_PARTIAL_MONTH` | A PhilHealth circular on premiums for newly hired and separated members |
| Pag-IBIG base and the partial month | `PAGIBIG_PARTIAL_MONTH` | The official RA 9679 IRR; HDMF Circular No. 460; an HDMF circular on contributions in the first and last month |
| EC base below ₱10,000 | `EMPLOYEES_COMPENSATION_PARTIAL_MONTH`, in that range only | Board Resolution No. 02-04-235 itself, or a GSIS EC billing rule |
| COA decisions on mid-month salary | #622, if one holds a rule | The COA decisions database. coa.gov.ph returned HTTP 403 on 2026-11-28 and 2026-11-30, and no decision was found in searches |
| GAAM Volume I | #622, if it holds a rule | An official copy; none located |

## Sources

Each source was read on the date in its Verified column. A scanned PDF with no text layer was read page by page as an image.

| # | Issuer and document | Date and effectivity | What was read | URL | Verified |
|---|---|---|---|---|---|
| A1 | CSC, 2017 ORAOHRA, Revised July 2018 (MC No. 14, s. 2018), Rule VI sec. 23 | Effective 2018-08-25 (see [partial-month-basic-salary-authorities.md](partial-month-basic-salary-authorities.md), register entry 8) | Scan pp. 35 to 38 (printed pp. 33 to 36), read as images. Sec. 23: "The date of the actual assumption of duties of the appointee, as indicated in the Certification of Assumption to Duty (CS Form No. 4, Series of 2017), shall be the basis for the payment of his/her salary and determination of service rendered in government." Example (b): "The payment of salary to the new position shall be reckoned on the day of the assumption." | https://csc.gov.ph/phocadownload/userupload/irmo/mc/2018/MC%20No.%2014%20s.%202018.pdf | 2026-11-30 |
| A2 | Same, Rule VI secs. 17 and 19 | As A1 | Sec. 17: "An appointment issued in accordance with pertinent laws and rules shall take effect immediately on the date it was signed by the appointing officer/authority." "If the apointee has taken his/her oath of office and assumed the duties of the position, he/she shall be entitled to receive his/her salary at once without awaiting the approval/validation of his/her appointment by the Commission." (The scan spells it "apointee".) Sec. 19: a late-submitted appointee "shall be entitled to the payment of salary from the government immediately following the effectivity of the appointment and assumption to duty." | As A1 | 2026-11-30 |
| A3 | COA Circular No. 2023-004, Updated Documentary Requirements for Common Government Transactions | Dated 2023-06-14. Effective 15 days after publication (item 5.0) | Items 4.1.1 (First Salary: includes "Certificate of Assumption" and "Approved Daily Time Record (DTR)") and 4.1.5 (Last Salary: clearance, approved DTR, authority to deduct, leave credits). Documentary only. Read from a UP Manila RGAO copy, because coa.gov.ph returned HTTP 403. | https://rgao.upm.edu.ph/media/2024/02/COA-CIRCULAR-NO.-2023-004-June-14-2023_UPDATED-Documentary-Requirements-for-Common-Govt-Transactions.pdf | 2026-11-30 |
| A4 | RA No. 8291, GSIS Act of 1997 | Approved 1997-05-30. Effective 15 days after publication (sec. 4) | Secs. 2(i), 2(k), 5(a), 6(a) | https://lawphil.net/statutes/repacts/ra1997/ra_8291_1997.html | 2026-11-30 |
| A5 | PhilHealth Circular No. 2020-0005, Rev. 1 | Signed 2020-02-19. Effective 15 days after publication (sec. VIII) | Scan pp. 2 to 5, read as images. Secs. IV.F, V.B, and VIII | https://www.philhealth.gov.ph/circulars/2020/circ2020-0005.pdf | 2026-11-30 |
| A6 | PhilHealth Circular No. 2018-0001, Clarificatory Guidelines on the Computation of Premium for the Members Under the Formal Economy | Signed in January 2018 (handwritten day unclear; master-copy stamp 2018-01-26). Effective 15 days after publication (sec. IV) | Full text, 2 pages; the signature block read as an image | https://www.philhealth.gov.ph/circulars/2018/circ2018-0001.pdf | 2026-11-30 |
| A7 | RA No. 9679, HDMF Law of 2009 | Approved 2009-07-21. Effective 15 days after publication (sec. 31) | Secs. 4(b) and 7 | https://lawphil.net/statutes/repacts/ra2009/ra_9679_2009.html | 2026-11-30 |
| A8 | PD No. 626 (1974), amending Title II, Book IV of the Labor Code | 1974-12-27 | Arts. 166, 168, and 181(a) to (d). The ECC FAQ cites art. 181(d) as "Art. 189 [183], par. (d)" under the Labor Code's renumbering. | https://lawphil.net/statutes/presdecs/pd1974/pd_626_1974.html | 2026-11-30 |
| A9 | DBM BC No. 2009-3, PERA | Effective 2009-07-01 for NGAs | Scan p. 3, items 5.1 to 5.8, read as an image. Recorded in [pera-authorities.md](pera-authorities.md), P3 to P5 and P10. | https://www.dbm.gov.ph/wp-content/uploads/Issuances/2009/Budget%20Circular/BC2009-3/BC2009-3.pdf | 2026-11-30 |
| A10 | ECC, Amended Rules on Employees' Compensation (booklet, 2014 edition) | PDF created 2015-09-24. The public-sector amount cites Board Resolution No. 02-04-235, dated 2002-04-11, effective 2003-01-01 (A13). | Rule I and footnote 2 (Circular No. 04-008, 2014-04-28); Rule V secs. 1 and 2; Rule VI sec. 3 | https://ecc.gov.ph/wp-content/uploads/2015/09/Booklet_Amended_Rules_on_EC_2014.pdf | 2026-11-30 |
| A11 | PhilHealth EPRS Advisory ID 3, Updating/Uploading of Basic Salary (supporting, not relied on) | 2017-12-01 | Full text | https://eprs01.philhealth.gov.ph/adv_archive_details.asp?id=3&h=142b0f0f4fa345bc5c3bce048cabd9c5 | 2026-11-30 |
| A12 | Executive Order No. 258, s. 1940 | 1940-03-12 | Full text | https://www.lawphil.net/executive/execord/eo1940/eo_258_1940.html | 2026-11-30 |
| A13 | DBM Circular Letter No. 2003-05, FY 2003 Funding Requirements for the Increase in the Maximum Limit of Employees' Compensation Insurance Premium, as published in the NAR (vol. 14, nos. 1-2, April to June 2003) | Adopted 2003-04-21 | Full text. Item 1.0: "Per Employees Compensation Commission (ECC) Board Resolution No. 02-04-235, the maximum limit of ECIP contributions has been increased from P30.00 to 1% of the basic salary or P100.00 per month per employee whichever is lower, effective January 1, 2003." Items 2.0 to 5.0 limit FY 2003 funding to ₱360 a year, for that year only. | https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/44538 | 2026-11-30 |
| A14 | ECC Amended Rules on Employees' Compensation, 1987 text, as published in the NAR (vol. 1, no. 2, January to March 1990) (history only, not applied) | 1987-07-21. Replaced for the public sector by A10 and A13. | Rule V sec. 1(1): "one percent of the actual wages or salary received by him as of the last day of the month but not to exceed P30 per employee" (ECC Resolution No. 1451, 1979-12-27) | https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/11/48368 | 2026-11-30 |

### Read and not relied on

- **ORAOHRA Rule X (secs. 104 to 106)** and a whole-text search of the ORAOHRA for "salary". These came from the Legaldex text copy (https://legaldex.com/laws/2017-omnibus-rules-on-appointments-and-other-human-resource-actions-3), because the scan has no text layer. They found no last-salary rule. A1 and A2 were checked against the scan. Re-run 2026-11-30.
- **ECC FAQ Handbook** (item 5) and **ECC Employer's Guide on the ECP**. Both repeat A8 and A10. The Employer's Guide states a flat "P100 per employee per month". Read 2026-11-28.
- **DBM Manual on PCC, ch. 3** (secs. 3.9.2.3, 3.9.6.3, Annex E). It adds no partial-month rule for a monthly-paid Employee. Sec. 3.9.2.3 re-read 2026-11-30.
- **PhilHealth Circular No. 13, s. 2010** (https://www.philhealth.gov.ph/circulars/2010/circ13_2010.pdf), on the RF-1 remittance report. Item 1.3 asks for remarks with an effectivity date: "NH - for newly hired employees", "NE", and "S - for separated employees". Reporting only. Read 2026-11-30.
- **PhilHealth, Duties and Responsibilities of an Employer** (https://www.philhealth.gov.ph/partners/employers/duties_responsibilities.pdf) and **EPRS Advisory ID 14** (2025-01-02). Enrollment within 30 days of assumption, notice of separation within 30 days, and remittance deadlines. No premium rule for a partial month. Read 2026-11-30.

### Leads, not authorities

Third-party text copies, read 2026-11-30. None is an official text, so none is relied on. Each names words to check once the official text is reached.

- **Revised IRR of RA 8291, Legaldex copy** (https://legaldex.com/laws/revised-implementing-rules-and-regulations-of-republic-act-no-8291), noted "Published in the Malaya on July 1, 2010". Sec. 1.14: compensation is "The fixed monthly salary received by an employee". Sec. 4.1.5: monthly contributions are "based on his fixed monthly compensation". Sec. 5: membership takes effect on "the date of the member's assumption to duty". Sec. 11.1: from 2003-01-01 the rates are 9% and 12% "based on the actual monthly salary of the member". Sec. 13.1: the share is deducted "from the fixed monthly compensation". Its words point both to the rate and to the amount paid, and it states no partial-month rule.
- **1997 IRR of RA 8291, Chan Robles copy** (https://chanrobles.com/RULES%20AND%20REGULATIONS%20IMPLEMENTING%20THE%20GOVERNMENT%20SERVICE%20INSURANCE%20SYSTEM%20ACT%20OF%201997.pdf). Superseded by the 2010 revision. Sec. 1.10 repeats "basic pay or salary received". Rule III has no partial-month rule.
- **IRR of RA 9679, Legaldex copy** (https://legaldex.com/laws/rules-and-regulations-implementing-republic-act-no-9679). Rule III sec. 1(c): "Basic monthly salary shall refer to compensation for services in whatever form paid, including but not limited to fees, salaries, wages, and similar items received in a month." Rule V sec. 4: the employee's coverage takes effect "on the date of his or her employment". Rule VII sec. 6: on separation, the monthly contributions "shall cease", with no month stated. If the official text matches, the Pag-IBIG base is the amount received in the month, which is the blocked basic salary.

### Not opened or not reachable

Tried again on 2026-11-30, except where marked.

- **Revised IRR of RA 8291, official text:** the Senate LDR and issuances-library copies returned HTTP 403, and gsis.gov.ph returned "Request Rejected" (a script challenge on 2026-11-28). The Supreme Court E-Library copy of GSIS Board Resolution No. 88, s. 2010 (NAR vol. 21, no. 3; https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/10/56361) marks the attached IRR "Not included/filed with ONAR".
- **RA 9679 IRR and HDMF Circular No. 460:** pagibigfund.gov.ph served reCAPTCHA. The Wayback Machine's 2025-05-01 capture of its circulars page holds only the reCAPTCHA page, and the Wayback index returned "Temporarily Offline". A search of the UP Law Center site found nothing. On 2026-11-28 the UP Law ONAR link returned 404.
- **ECC Board Resolution No. 02-04-235** and **ECC Circular No. 04-008:** known here only through A10 and A13.
- **COA decisions and GAAM Volume I:** coa.gov.ph returned HTTP 403, and searches located neither. The Official Gazette returned HTTP 403.
- **Revised Administrative Code salary provisions:** not located (2026-11-28).

### Secondary only, not cited

Search summaries from sweldoph, gabotaf, respicio.ph, ndvlaw, Forvis Mazars, Grant Thornton, laborcode.ph, and the Supreme Court OCA Circular No. 25-2024 (Pag-IBIG amounts). A search found no ECC resolution after 2014 that changes the public-sector EC amount. That is a search result, not a source.

[i613]: https://github.com/systemeror12/lingkod-hr/issues/613
[i622]: https://github.com/systemeror12/lingkod-hr/issues/622
[i727]: https://github.com/systemeror12/lingkod-hr/issues/727
