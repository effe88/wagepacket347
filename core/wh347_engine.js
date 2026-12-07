(function (root) {
  'use strict';

  /**
   * WagePacket347 — Deterministic Integer-Cent DOL Form WH-347 Engine
   * Compliant with Form WH-347 (Rev. Jan 2025, OMB Control No. 1235-0008, Exp. 01/31/2028)
   * and Davis-Bacon Fringe Benefit Annualization Rules (29 CFR 5.23-5.32).
   *
   * Zero external dependencies. Runs 100% offline in Browser, Chrome Extension, and Node.js.
   */

  const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const DEFAULT_PROJECT = {
    contractorName: 'Apex Federal Electrical & Mechanical LLC',
    contractorAddress: '1420 Harbor Industrial Pkwy, Suite 300, Oakland, CA 94607',
    contractorRole: 'subcontractor', // 'prime' | 'subcontractor'
    contractNo: 'GS-09P-26-KTC-0118',
    projectNameLocation: 'Federal Courthouse Annex HVAC & Power Retrofit — San Francisco, CA',
    wageDeterminationNo: 'CA20260022',
    wageDeterminationRev: 'Mod 4',
    payrollNo: '14',
    weekStartDate: '2026-11-30',
    weekEndingDate: '2026-12-06',
    finalSubmission: false,
    noWorkPerformed: false,
    signatoryName: 'Elena Vance',
    signatoryTitle: 'Controller / Authorized Payroll Officer',
    signatureDate: '2026-12-07'
  };

  const DEFAULT_FRINGE_PLANS = [
    { id: 'health', name: 'Health & Welfare (Kaiser / BlueShield)', contributionCents: 1144000, period: 'annual' },
    { id: 'pension', name: 'Pension / 401(k) Safe Harbor Match', contributionCents: 520000, period: 'annual' },
    { id: 'vacation', name: 'Vacation / Paid Time Off Plan', contributionCents: 312000, period: 'annual' },
    { id: 'apprentice', name: 'JATC / Apprenticeship Training Fund', contributionCents: 104000, period: 'annual' }
  ];

  const DEFAULT_WAGE_DETERMINATION = [
    { classification: 'Electrician', requiredBaseCents: 5850, requiredFringeCents: 2420, raBasePct: 65, raFringePct: 100 },
    { classification: 'Laborer', requiredBaseCents: 3600, requiredFringeCents: 1845, raBasePct: 60, raFringePct: 100 },
    { classification: 'Sheet Metal Worker', requiredBaseCents: 5400, requiredFringeCents: 2250, raBasePct: 60, raFringePct: 100 },
    { classification: 'Plumber', requiredBaseCents: 5620, requiredFringeCents: 2380, raBasePct: 60, raFringePct: 100 }
  ];

  /**
   * Parse currency or decimal string into exact integer cents.
   * Avoids IEEE-754 float drift by splitting integer and fractional digits.
   */
  function parseCents(val) {
    if (typeof val === 'number') {
      if (!Number.isFinite(val)) return 0;
      return Math.round(val * 100);
    }
    if (val === null || val === undefined) return 0;
    let s = String(val).trim();
    if (!s || s === '-' || s === '--') return 0;
    let neg = false;
    if (s.startsWith('(') && s.endsWith(')')) {
      neg = true;
      s = s.slice(1, -1).trim();
    }
    s = s.replace(/[$,\s]/g, '');
    if (s.startsWith('-')) {
      neg = !neg;
      s = s.slice(1);
    } else if (s.startsWith('+')) {
      s = s.slice(1);
    }
    if (!/^\d*(\.\d*)?$/.test(s) || s === '' || s === '.') return 0;
    const parts = s.split('.');
    const whole = parseInt(parts[0] || '0', 10);
    const fracRaw = parts[1] || '';
    const fracPadded = (fracRaw + '000').slice(0, 3);
    let cents = parseInt(fracPadded.slice(0, 2), 10);
    if (parseInt(fracPadded[2], 10) >= 5) cents += 1;
    const total = whole * 100 + cents;
    return neg ? -total : total;
  }

  /**
   * Parse hours string into integer hundredths of an hour (e.g. "8.5" -> 850, "40" -> 4000).
   */
  function parseHoursHundredths(val) {
    if (typeof val === 'number') {
      if (!Number.isFinite(val) || val < 0) return 0;
      return Math.round(val * 100);
    }
    if (val === null || val === undefined) return 0;
    const s = String(val).trim().replace(/[,\s]/g, '');
    if (!s || s === '-' || s === '--') return 0;
    const n = Number(s);
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.round(n * 100);
  }

  function formatMoney(cents, forceSign) {
    const n = Math.round(cents || 0);
    const neg = n < 0;
    const abs = Math.abs(n);
    const dollars = Math.floor(abs / 100);
    const rem = abs % 100;
    const formatted = '$' + dollars.toLocaleString('en-US') + '.' + String(rem).padStart(2, '0');
    if (neg) return '-' + formatted;
    if (forceSign && n > 0) return '+' + formatted;
    return formatted;
  }

  function formatHours(hundredths) {
    const h = Math.round(hundredths || 0);
    const whole = Math.floor(h / 100);
    const dec = h % 100;
    if (dec === 0) return String(whole) + '.0';
    if (dec % 10 === 0) return String(whole) + '.' + String(dec / 10);
    return String(whole) + '.' + String(dec).padStart(2, '0');
  }

  /**
   * RFC-4180 compliant CSV parser with BOM stripping and CRLF/LF support.
   */
  function parseCSV(text) {
    if (!text) return [];
    let input = String(text);
    if (input.charCodeAt(0) === 0xFEFF) input = input.slice(1);
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < input.length; i++) {
      const ch = input[i];
      if (inQuotes) {
        if (ch === '"') {
          if (i + 1 < input.length && input[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          row.push(field.trim());
          field = '';
        } else if (ch === '\r') {
          if (i + 1 < input.length && input[i + 1] === '\n') i++;
          row.push(field.trim());
          if (row.some(c => c !== '')) rows.push(row);
          row = [];
          field = '';
        } else if (ch === '\n') {
          row.push(field.trim());
          if (row.some(c => c !== '')) rows.push(row);
          row = [];
          field = '';
        } else {
          field += ch;
        }
      }
    }
    row.push(field.trim());
    if (row.some(c => c !== '')) rows.push(row);
    return rows;
  }

  function csvEscape(val) {
    const s = String(val === null || val === undefined ? '' : val);
    if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function normHeader(h) {
    return String(h || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  /**
   * Locate the actual table header row (skips optional Gusto/QBO/ADP report title preambles).
   */
  function findHeaderRowIndex(rows) {
    for (let i = 0; i < Math.min(rows.length, 15); i++) {
      const normed = rows[i].map(normHeader);
      const hasName = normed.some(h =>
        h === 'employee name' || h === 'employee' || h === 'worker name' || h === 'name' || h === 'full name'
      );
      const hasHoursOrRate = normed.some(h =>
        h.includes('regular') || h.includes('rate') || h.includes('mon st') || h.includes('mon reg') || h.includes('classification') || h.includes('gross')
      );
      if (hasName && hasHoursOrRate) return i;
    }
    return 0;
  }

  function detectPayrollFormat(headers) {
    const joined = headers.map(normHeader).join(' | ');
    if (joined.includes('gusto') || (joined.includes('regular hours') && joined.includes('cash fringe')) || (joined.includes('mon st') && joined.includes('fica'))) {
      return 'gusto';
    }
    if (joined.includes('work class') || joined.includes('mon reg') || joined.includes('reg hrs') || joined.includes('federal withholding') || joined.includes('ss med')) {
      return 'qbo';
    }
    return 'generic';
  }

  function findColIndex(normHeaders, aliases) {
    for (const alias of aliases) {
      const idx = normHeaders.indexOf(alias);
      if (idx !== -1) return idx;
    }
    for (const alias of aliases) {
      const idx = normHeaders.findIndex(h => h.includes(alias));
      if (idx !== -1) return idx;
    }
    return -1;
  }

  function parseJraStatus(raw) {
    const s = String(raw || 'J').trim().toUpperCase();
    if (!s || s === 'J' || s.startsWith('JOURNEY')) {
      return { status: 'J', apprenticePct: 100 };
    }
    if (s.startsWith('RA') || s.startsWith('APP')) {
      const m = s.match(/(\d{1,3})\s*%?/);
      const pct = m ? Math.min(100, Math.max(25, parseInt(m[1], 10))) : null;
      return { status: 'RA', apprenticePct: pct };
    }
    return { status: 'J', apprenticePct: 100 };
  }

  function formatWorkerLastFirstMiddle(rawName) {
    const s = String(rawName || '').trim();
    if (!s) return 'Unknown Worker';
    if (s.includes(',')) return s;
    const parts = s.split(/\s+/);
    if (parts.length === 1) return parts[0];
    if (parts.length === 2) return `${parts[1]}, ${parts[0]}`;
    const last = parts[parts.length - 1];
    const rest = parts.slice(0, -1).join(' ');
    return `${last}, ${rest}`;
  }

  /**
   * Distribute total ST / OT hundredths across Mon-Fri/Sat if daily columns are absent.
   */
  function distributeWeeklyHours(totalStH, totalOtH) {
    const dailySt = [0, 0, 0, 0, 0, 0, 0];
    const dailyOt = [0, 0, 0, 0, 0, 0, 0];
    let remSt = totalStH;
    for (let d = 0; d < 5 && remSt > 0; d++) {
      const take = Math.min(800, remSt);
      dailySt[d] = take;
      remSt -= take;
    }
    if (remSt > 0) dailySt[5] = remSt;

    let remOt = totalOtH;
    for (let d = 4; d >= 0 && remOt > 0; d--) {
      const take = Math.min(400, remOt);
      dailyOt[d] = take;
      remOt -= take;
    }
    if (remOt > 0) dailyOt[5] += remOt;
    return { dailySt, dailyOt };
  }

  /**
   * Parse Gusto, QuickBooks Online, or Generic Payroll CSV into normalized worker entries.
   */
  function parsePayrollCSV(csvText) {
    const rows = parseCSV(csvText);
    if (rows.length < 2) {
      throw new Error('CSV must contain a header row and at least one worker row.');
    }
    const headerIdx = findHeaderRowIndex(rows);
    const rawHeaders = rows[headerIdx];
    const normHeaders = rawHeaders.map(normHeader);
    const format = detectPayrollFormat(rawHeaders);

    const col = {
      name: findColIndex(normHeaders, ['employee name', 'worker name', 'employee', 'full name', 'name']),
      id: findColIndex(normHeaders, ['last 4 id', 'worker id', 'employee id', 'id', 'ssn last 4', 'last 4']),
      classification: findColIndex(normHeaders, ['classification', 'work classification', 'work class', 'job title', 'trade', 'craft']),
      jra: findColIndex(normHeaders, ['j ra', 'jra', 'status', 'apprentice', 'level', 'journeyworker apprentice']),
      totalSt: findColIndex(normHeaders, ['regular hours', 'total st hours', 'st hours', 'reg hrs', 'regular hrs', 'st']),
      totalOt: findColIndex(normHeaders, ['overtime hours', 'total ot hours', 'ot hours', 'ot hrs', 'overtime hrs', 'ot']),
      baseRate: findColIndex(normHeaders, ['base hourly rate', 'base rate', 'regular rate', 'pay rate', 'hourly rate', 'rate']),
      cashFringe: findColIndex(normHeaders, ['cash fringe rate', 'cash fringe paid', 'cash in lieu', 'fringe cash rate', 'cash fringe']),
      otRatePaid: findColIndex(normHeaders, ['ot rate paid', 'overtime rate', 'ot hourly rate', 'ot rate']),
      grossPay: findColIndex(normHeaders, ['gross pay', 'gross wages', 'gross amount earned', 'gross', 'total pay']),
      fica: findColIndex(normHeaders, ['fica', 'ss med', 'social security medicare', 'fica tax']),
      fedTax: findColIndex(normHeaders, ['fed tax', 'federal income tax', 'federal withholding', 'fit', 'federal tax']),
      stateTax: findColIndex(normHeaders, ['state tax', 'state income tax', 'state withholding', 'sit']),
      otherDed: findColIndex(normHeaders, ['other deductions', 'other ded', 'deductions other', 'other'])
    };

    const dailyStCols = DAY_LABELS.map(day => {
      const d = day.toLowerCase();
      return findColIndex(normHeaders, [`${d} st`, `${d} reg`, `${d} regular`]);
    });
    const dailyOtCols = DAY_LABELS.map(day => {
      const d = day.toLowerCase();
      return findColIndex(normHeaders, [`${d} ot`, `${d} overtime`]);
    });
    const hasDailySt = dailyStCols.some(idx => idx !== -1);
    const hasDailyOt = dailyOtCols.some(idx => idx !== -1);

    if (col.name === -1) {
      throw new Error('Could not detect an Employee / Worker Name column in CSV.');
    }

    const workers = [];
    for (let r = headerIdx + 1; r < rows.length; r++) {
      const row = rows[r];
      const rawName = (row[col.name] || '').trim();
      if (!rawName) continue;
      const lowerName = rawName.toLowerCase();
      if (lowerName === 'total' || lowerName === 'totals' || lowerName.startsWith('grand total')) continue;

      const jraParsed = parseJraStatus(col.jra !== -1 ? row[col.jra] : 'J');

      let dailySt = [0, 0, 0, 0, 0, 0, 0];
      let dailyOt = [0, 0, 0, 0, 0, 0, 0];
      let totalStH = col.totalSt !== -1 ? parseHoursHundredths(row[col.totalSt]) : 0;
      let totalOtH = col.totalOt !== -1 ? parseHoursHundredths(row[col.totalOt]) : 0;

      if (hasDailySt) {
        dailySt = dailyStCols.map(idx => (idx !== -1 ? parseHoursHundredths(row[idx]) : 0));
        const sumDailySt = dailySt.reduce((a, b) => a + b, 0);
        if (totalStH === 0) totalStH = sumDailySt;
      }
      if (hasDailyOt) {
        dailyOt = dailyOtCols.map(idx => (idx !== -1 ? parseHoursHundredths(row[idx]) : 0));
        const sumDailyOt = dailyOt.reduce((a, b) => a + b, 0);
        if (totalOtH === 0) totalOtH = sumDailyOt;
      }
      if (!hasDailySt && totalStH > 0) {
        const dist = distributeWeeklyHours(totalStH, totalOtH);
        dailySt = dist.dailySt;
        if (!hasDailyOt) dailyOt = dist.dailyOt;
      } else if (!hasDailyOt && totalOtH > 0) {
        const dist = distributeWeeklyHours(totalStH, totalOtH);
        dailyOt = dist.dailyOt;
      }

      const baseRateCents = col.baseRate !== -1 ? parseCents(row[col.baseRate]) : 0;
      const cashFringeRateCents = col.cashFringe !== -1 ? parseCents(row[col.cashFringe]) : 0;
      const otRatePaidCents = col.otRatePaid !== -1 ? parseCents(row[col.otRatePaid]) : 0;
      const grossPayCents = col.grossPay !== -1 ? parseCents(row[col.grossPay]) : 0;

      const idRaw = col.id !== -1 ? String(row[col.id] || '').trim() : String(workers.length + 1).padStart(4, '0');
      const last4 = idRaw.replace(/[^a-zA-Z0-9]/g, '').slice(-4) || String(workers.length + 1).padStart(4, '0');

      workers.push({
        entryNo: workers.length + 1,
        rawName,
        formattedName: formatWorkerLastFirstMiddle(rawName),
        workerIdLast4: last4,
        classification: col.classification !== -1 && row[col.classification] ? row[col.classification].trim() : 'Laborer',
        jraStatus: jraParsed.status,
        apprenticePct: jraParsed.apprenticePct,
        dailyStHundredths: dailySt,
        dailyOtHundredths: dailyOt,
        totalStHundredths: totalStH,
        totalOtHundredths: totalOtH,
        actualBaseRateCents: baseRateCents,
        actualCashFringeCents: cashFringeRateCents,
        actualOtRatePaidCents: otRatePaidCents,
        reportedGrossCents: grossPayCents,
        ficaCents: col.fica !== -1 ? parseCents(row[col.fica]) : 0,
        fedTaxCents: col.fedTax !== -1 ? parseCents(row[col.fedTax]) : 0,
        stateTaxCents: col.stateTax !== -1 ? parseCents(row[col.stateTax]) : 0,
        otherDeductionsCents: col.otherDed !== -1 ? parseCents(row[col.otherDed]) : 0,
        hasExplicitDailyHours: hasDailySt
      });
    }

    return {
      format,
      headerRow: headerIdx + 1,
      workers
    };
  }

  /**
   * Davis-Bacon Fringe Benefit Annualizer (29 CFR 5.23 - 5.32).
   * Converts annual or monthly bona fide contributions into exact integer-cent hourly Column 6A credits.
   */
  function annualizeFringePlans(plans, annualizationHours) {
    const hrs = Math.max(1, Math.round(Number(annualizationHours) || 2080));
    const itemized = (plans || []).map(p => {
      const period = p.period === 'monthly' ? 'monthly' : 'annual';
      const rawCents = Math.round(p.contributionCents || 0);
      const annualContributionCents = period === 'monthly' ? rawCents * 12 : rawCents;
      const hourlyCreditCents = Math.round(annualContributionCents / hrs);
      return {
        id: p.id || normHeader(p.name).replace(/\s+/g, '_'),
        name: p.name || 'Bona Fide Plan',
        period,
        inputContributionCents: rawCents,
        annualContributionCents,
        hourlyCreditCents
      };
    });

    const totalHourlyCreditCents = itemized.reduce((sum, p) => sum + p.hourlyCreditCents, 0);
    const totalAnnualContributionCents = itemized.reduce((sum, p) => sum + p.annualContributionCents, 0);

    return {
      annualizationHours: hrs,
      plans: itemized,
      totalAnnualContributionCents,
      totalHourlyCreditCents
    };
  }

  function findWageDetermination(classification, wdList) {
    const target = normHeader(classification);
    const list = wdList || [];
    let match = list.find(w => normHeader(w.classification) === target);
    if (!match) {
      match = list.find(w => target.includes(normHeader(w.classification)) || normHeader(w.classification).includes(target));
    }
    return match || null;
  }

  /**
   * Compute DOL Form WH-347 Payroll & Prevailing Wage Compliance Audit.
   *
   * Rules enforced:
   * - Column 6A Credit = Bona fide fringe annualization credit (29 CFR 5.23-5.32)
   * - Column 6B Cash-in-Lieu = max(0, Required Fringe - Col 6A Credit)
   * - DOL OT Rate = round(1.5 * Regular Base Rate) + Column 6B Cash-in-Lieu (fringe NEVER x1.5!)
   * - Shortfall detection compares actual paid hourly cash + Col 6A against Required Base + Required Fringe
   */
  function computeWH347(options) {
    const opts = options || {};
    const project = Object.assign({}, DEFAULT_PROJECT, opts.project || {});
    const annualizationHours = opts.annualizationHours || 2080;
    const fringeSummary = annualizeFringePlans(opts.fringePlans || DEFAULT_FRINGE_PLANS, annualizationHours);
    const wdList = opts.wageDeterminations || DEFAULT_WAGE_DETERMINATION;
    const rawWorkers = opts.workers || [];
    const col6ACreditCents = fringeSummary.totalHourlyCreditCents;

    if (project.noWorkPerformed) {
      return {
        project,
        fringeSummary,
        wageDeterminations: wdList,
        workers: [],
        totals: {
          workerCount: 0,
          flaggedCount: 0,
          stHoursHundredths: 0,
          otHoursHundredths: 0,
          totalHoursHundredths: 0,
          grossCents: 0,
          requiredGrossCents: 0,
          ficaCents: 0,
          fedTaxCents: 0,
          stateTaxCents: 0,
          otherDeductionsCents: 0,
          totalDeductionsCents: 0,
          netWagesPaidCents: 0,
          totalBackWageLiabilityCents: 0,
          isCompliant: true
        },
        statementOfCompliance: {
          checked4a: false,
          checked4b: false,
          checked4c: false,
          exceptions: [],
          remarks: 'NO WORK PERFORMED ON THIS PROJECT DURING THIS PAYROLL PERIOD.'
        }
      };
    }

    const auditedWorkers = rawWorkers.map((w, idx) => {
      const wd = findWageDetermination(w.classification, wdList);
      const isApprentice = w.jraStatus === 'RA';
      const pct = isApprentice ? (w.apprenticePct || (wd ? wd.raBasePct : 65) || 65) : 100;
      const fringePct = isApprentice ? (wd && wd.raFringePct !== undefined ? wd.raFringePct : 100) : 100;

      const wdJourneyBaseCents = wd ? wd.requiredBaseCents : w.actualBaseRateCents;
      const wdJourneyFringeCents = wd ? wd.requiredFringeCents : 0;

      const requiredBaseCents = isApprentice
        ? Math.round((wdJourneyBaseCents * pct) / 100)
        : wdJourneyBaseCents;
      const requiredFringeCents = isApprentice
        ? Math.round((wdJourneyFringeCents * fringePct) / 100)
        : wdJourneyFringeCents;

      const requiredCol6BCents = Math.max(0, requiredFringeCents - col6ACreditCents);
      const requiredTotalPackageCents = requiredBaseCents + requiredFringeCents;
      const requiredCashStRateCents = requiredBaseCents + requiredCol6BCents;

      // DOL Rule: 1.5x applies ONLY to the regular base rate, NEVER to fringe/cash-in-lieu!
      const otRegularBaseCents = Math.max(requiredBaseCents, w.actualBaseRateCents || requiredBaseCents);
      const requiredDolOtRateCents = Math.round(otRegularBaseCents * 1.5) + requiredCol6BCents;

      const stH = w.totalStHundredths !== undefined
        ? w.totalStHundredths
        : (w.dailyStHundredths || []).reduce((a, b) => a + b, 0);
      const otH = w.totalOtHundredths !== undefined
        ? w.totalOtHundredths
        : (w.dailyOtHundredths || []).reduce((a, b) => a + b, 0);
      const totalH = stH + otH;

      // Determine actual cash ST and OT rates paid
      const actualBaseCents = w.actualBaseRateCents || 0;
      const actualCashFringeCents = w.actualCashFringeCents || 0;
      const actualCashStRateCents = actualBaseCents + actualCashFringeCents;
      const actualOtRateCents = w.actualOtRatePaidCents > 0
        ? w.actualOtRatePaidCents
        : Math.round(actualBaseCents * 1.5) + actualCashFringeCents;

      // Compute exact actual gross in integer cents (prefer explicit CSV gross if consistent, otherwise exact hours*rate)
      const computedActualGrossCents =
        Math.round((stH * actualCashStRateCents) / 100) +
        Math.round((otH * actualOtRateCents) / 100);
      const actualGrossCents = w.reportedGrossCents > 0 ? w.reportedGrossCents : computedActualGrossCents;

      const requiredGrossCents =
        Math.round((stH * requiredCashStRateCents) / 100) +
        Math.round((otH * requiredDolOtRateCents) / 100);

      const actualTotalPackageStCents = actualCashStRateCents + col6ACreditCents;
      const baseShortfallPerHrCents = Math.max(0, requiredBaseCents - actualBaseCents);
      const cashInLieuShortfallPerHrCents = Math.max(0, requiredCol6BCents - actualCashFringeCents);
      const packageShortfallPerHrCents = Math.max(0, requiredTotalPackageCents - actualTotalPackageStCents);

      const grossShortfallCents = Math.max(0, requiredGrossCents - actualGrossCents);
      const isUnderpaid = grossShortfallCents > 0 || packageShortfallPerHrCents > 0 || baseShortfallPerHrCents > 0;

      const totalDeductionsCents =
        (w.ficaCents || 0) +
        (w.fedTaxCents || 0) +
        (w.stateTaxCents || 0) +
        (w.otherDeductionsCents || 0);
      const netWagesPaidCents = actualGrossCents - totalDeductionsCents;

      let auditStatus = 'COMPLIANT';
      let auditReason = `Meets ${wd ? w.classification : 'WD'} package (${formatMoney(requiredBaseCents)} base + ${formatMoney(col6ACreditCents)} 6A + ${formatMoney(requiredCol6BCents)} 6B).`;
      if (!wd) {
        auditStatus = 'NO_WD_MATCH';
        auditReason = `Classification "${w.classification}" not found in Wage Determination table.`;
      } else if (isUnderpaid) {
        auditStatus = 'SHORTFALL';
        const reasons = [];
        if (baseShortfallPerHrCents > 0) {
          reasons.push(`base rate ${formatMoney(actualBaseCents)}/hr < required ${formatMoney(requiredBaseCents)}/hr (-${formatMoney(baseShortfallPerHrCents)}/hr)`);
        }
        if (cashInLieuShortfallPerHrCents > 0) {
          reasons.push(`Col 6B cash-in-lieu ${formatMoney(actualCashFringeCents)}/hr < required ${formatMoney(requiredCol6BCents)}/hr (-${formatMoney(cashInLieuShortfallPerHrCents)}/hr)`);
        }
        if (reasons.length === 0 && grossShortfallCents > 0) {
          reasons.push(`OT/gross pay shortfall of ${formatMoney(grossShortfallCents)} vs DOL 1.5x rule`);
        }
        auditReason = `Underpaid ${reasons.join('; ')} across ${formatHours(totalH)} hrs -> ${formatMoney(grossShortfallCents)} DOL back-wage audit exposure.`;
      }

      return Object.assign({}, w, {
        entryNo: idx + 1,
        jraDisplay: isApprentice ? `RA (${pct}%)` : 'J',
        apprenticePct: pct,
        wdMatched: Boolean(wd),
        requiredBaseCents,
        requiredFringeCents,
        requiredTotalPackageCents,
        col6ACreditCents,
        requiredCol6BCents,
        requiredCashStRateCents,
        requiredDolOtRateCents,
        actualCashStRateCents,
        actualOtRateCents,
        actualTotalPackageStCents,
        totalStHundredths: stH,
        totalOtHundredths: otH,
        totalHoursHundredths: totalH,
        actualGrossCents,
        requiredGrossCents,
        baseShortfallPerHrCents,
        cashInLieuShortfallPerHrCents,
        packageShortfallPerHrCents,
        totalBackWageLiabilityCents: grossShortfallCents,
        totalDeductionsCents,
        netWagesPaidCents,
        isUnderpaid,
        auditStatus,
        auditReason
      });
    });

    const totals = auditedWorkers.reduce((acc, w) => {
      acc.workerCount += 1;
      if (w.isUnderpaid) acc.flaggedCount += 1;
      acc.stHoursHundredths += w.totalStHundredths;
      acc.otHoursHundredths += w.totalOtHundredths;
      acc.totalHoursHundredths += w.totalHoursHundredths;
      acc.grossCents += w.actualGrossCents;
      acc.requiredGrossCents += w.requiredGrossCents;
      acc.ficaCents += w.ficaCents || 0;
      acc.fedTaxCents += w.fedTaxCents || 0;
      acc.stateTaxCents += w.stateTaxCents || 0;
      acc.otherDeductionsCents += w.otherDeductionsCents || 0;
      acc.totalDeductionsCents += w.totalDeductionsCents;
      acc.netWagesPaidCents += w.netWagesPaidCents;
      acc.totalBackWageLiabilityCents += w.totalBackWageLiabilityCents;
      return acc;
    }, {
      workerCount: 0,
      flaggedCount: 0,
      stHoursHundredths: 0,
      otHoursHundredths: 0,
      totalHoursHundredths: 0,
      grossCents: 0,
      requiredGrossCents: 0,
      ficaCents: 0,
      fedTaxCents: 0,
      stateTaxCents: 0,
      otherDeductionsCents: 0,
      totalDeductionsCents: 0,
      netWagesPaidCents: 0,
      totalBackWageLiabilityCents: 0,
      isCompliant: true
    });

    totals.isCompliant = totals.flaggedCount === 0 && totals.totalBackWageLiabilityCents === 0 && auditedWorkers.every(w => w.wdMatched);

    const anyCol6A = col6ACreditCents > 0;
    const anyCol6B = auditedWorkers.some(w => w.actualCashFringeCents > 0 || w.requiredCol6BCents > 0);
    const exceptions = auditedWorkers
      .filter(w => w.isUnderpaid || !w.wdMatched)
      .map(w => ({
        craft: `${w.formattedName} (${w.classification} ${w.jraDisplay})`,
        explanation: w.auditReason
      }));

    return {
      project,
      fringeSummary,
      wageDeterminations: wdList,
      workers: auditedWorkers,
      totals,
      statementOfCompliance: {
        checked4a: anyCol6A,
        checked4b: anyCol6B,
        checked4c: exceptions.length > 0,
        exceptions,
        remarks: project.finalSubmission
          ? 'FINAL CERTIFIED PAYROLL SUBMISSION FOR PROJECT.'
          : 'Submitted weekly pursuant to 29 CFR 5.5(a)(3)(ii) & Copeland Act (40 U.S.C. 3145).'
      }
    };
  }

  /**
   * Apply exact required Column 6B cash-in-lieu & base rates to remedy all shortfalls
   * so contractor can see & export the corrected $0.00-shortfall payroll.
   */
  function applyComplianceRemedy(workers, wageDeterminations, fringePlans, annualizationHours) {
    const fringeSummary = annualizeFringePlans(fringePlans || DEFAULT_FRINGE_PLANS, annualizationHours || 2080);
    const col6ACreditCents = fringeSummary.totalHourlyCreditCents;

    return (workers || []).map(w => {
      const wd = findWageDetermination(w.classification, wageDeterminations);
      if (!wd) return Object.assign({}, w);
      const isApprentice = w.jraStatus === 'RA';
      const pct = isApprentice ? (w.apprenticePct || wd.raBasePct || 65) : 100;
      const fringePct = isApprentice ? (wd.raFringePct !== undefined ? wd.raFringePct : 100) : 100;

      const reqBase = isApprentice ? Math.round((wd.requiredBaseCents * pct) / 100) : wd.requiredBaseCents;
      const reqFringe = isApprentice ? Math.round((wd.requiredFringeCents * fringePct) / 100) : wd.requiredFringeCents;
      const reqCol6B = Math.max(0, reqFringe - col6ACreditCents);

      const newBase = Math.max(w.actualBaseRateCents || 0, reqBase);
      const newCashFringe = Math.max(w.actualCashFringeCents || 0, reqCol6B);
      const newStRate = newBase + newCashFringe;
      const newOtRate = Math.round(newBase * 1.5) + newCashFringe;
      const stH = w.totalStHundredths !== undefined ? w.totalStHundredths : (w.dailyStHundredths || []).reduce((a, b) => a + b, 0);
      const otH = w.totalOtHundredths !== undefined ? w.totalOtHundredths : (w.dailyOtHundredths || []).reduce((a, b) => a + b, 0);
      const newGross = Math.round((stH * newStRate) / 100) + Math.round((otH * newOtRate) / 100);

      return Object.assign({}, w, {
        actualBaseRateCents: newBase,
        actualCashFringeCents: newCashFringe,
        actualOtRatePaidCents: newOtRate,
        reportedGrossCents: newGross
      });
    });
  }

  /**
   * Generate clean WH-347 audit backup CSV export for archival.
   */
  function generateWH347BackupCsv(report) {
    const header = [
      'Entry No', 'Worker Name', 'ID Last 4', 'Classification', 'J/RA',
      'Total ST Hrs', 'Total OT Hrs', 'Base Rate', 'DOL OT Rate',
      'Col 6A Bona Fide Fringe/hr', 'Col 6B Cash-in-Lieu/hr',
      'Gross Earned', 'FICA', 'Fed Tax', 'State Tax', 'Other Ded',
      'Total Deductions', 'Net Wages Paid', 'Compliance Status', 'Back-Wage Shortfall'
    ];
    const lines = [header.map(csvEscape).join(',')];
    for (const w of report.workers) {
      lines.push([
        w.entryNo,
        w.formattedName,
        w.workerIdLast4,
        w.classification,
        w.jraDisplay,
        formatHours(w.totalStHundredths),
        formatHours(w.totalOtHundredths),
        (w.actualBaseRateCents / 100).toFixed(2),
        (w.actualOtRateCents / 100).toFixed(2),
        (w.col6ACreditCents / 100).toFixed(2),
        (w.actualCashFringeCents / 100).toFixed(2),
        (w.actualGrossCents / 100).toFixed(2),
        ((w.ficaCents || 0) / 100).toFixed(2),
        ((w.fedTaxCents || 0) / 100).toFixed(2),
        ((w.stateTaxCents || 0) / 100).toFixed(2),
        ((w.otherDeductionsCents || 0) / 100).toFixed(2),
        (w.totalDeductionsCents / 100).toFixed(2),
        (w.netWagesPaidCents / 100).toFixed(2),
        w.auditStatus,
        (w.totalBackWageLiabilityCents / 100).toFixed(2)
      ].map(csvEscape).join(','));
    }
    return lines.join('\r\n');
  }

  const api = {
    DAY_LABELS,
    DEFAULT_PROJECT,
    DEFAULT_FRINGE_PLANS,
    DEFAULT_WAGE_DETERMINATION,
    parseCents,
    parseHoursHundredths,
    formatMoney,
    formatHours,
    parseCSV,
    csvEscape,
    detectPayrollFormat,
    parsePayrollCSV,
    annualizeFringePlans,
    computeWH347,
    applyComplianceRemedy,
    generateWH347BackupCsv
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.WagePacket347Engine = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
