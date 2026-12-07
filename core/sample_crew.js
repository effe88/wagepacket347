(function (root) {
  'use strict';

  /**
   * Authentic 5-Worker Federal Davis-Bacon Construction Crew
   * Wage Determination #CA20260022 Mod 4 (San Francisco Bay Area Federal Building)
   *
   * Intentional Realistic Compliance Trap:
   * - Project Bona Fide Fringe Credit (Col 6A) = $10.00/hr ($20,800/yr / 2,080 hrs)
   * - Worker #3 (Devon Morales, Laborer J) requires $18.45/hr total fringe -> $8.45/hr Col 6B cash-in-lieu.
   * - Gusto payroll only paid $5.00/hr cash-in-lieu (missed Mod 4 +$3.45/hr fringe update).
   * - Across 40.0 ST + 4.0 OT = 44.0 hours -> Exact $3.45/hr shortfall = $151.80 DOL back-wage exposure!
   */

  const SAMPLE_PROJECT = {
    contractorName: 'Apex Federal Electrical & Mechanical LLC',
    contractorAddress: '1420 Harbor Industrial Pkwy, Suite 300, Oakland, CA 94607',
    contractorRole: 'subcontractor',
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

  const SAMPLE_FRINGE_PLANS = [
    { id: 'health', name: 'Health & Welfare (Kaiser / BlueShield)', contributionCents: 1144000, period: 'annual' },
    { id: 'pension', name: 'Pension / 401(k) Safe Harbor Match', contributionCents: 520000, period: 'annual' },
    { id: 'vacation', name: 'Vacation / Paid Time Off Plan', contributionCents: 312000, period: 'annual' },
    { id: 'apprentice', name: 'JATC / Apprenticeship Training Fund', contributionCents: 104000, period: 'annual' }
  ];

  const SAMPLE_WAGE_DETERMINATION = [
    { classification: 'Electrician', requiredBaseCents: 5850, requiredFringeCents: 2420, raBasePct: 65, raFringePct: 100 },
    { classification: 'Laborer', requiredBaseCents: 3600, requiredFringeCents: 1845, raBasePct: 60, raFringePct: 100 },
    { classification: 'Sheet Metal Worker', requiredBaseCents: 5400, requiredFringeCents: 2250, raBasePct: 60, raFringePct: 100 },
    { classification: 'Plumber', requiredBaseCents: 5620, requiredFringeCents: 2380, raBasePct: 60, raFringePct: 100 }
  ];

  const SAMPLE_GUSTO_CSV = [
    'Gusto Payroll Journal — Federal Certified Export (Period 2026-11-30 to 2026-12-06)',
    'Employee Name,Last 4 ID,Classification,J/RA,Mon ST,Tue ST,Wed ST,Thu ST,Fri ST,Sat ST,Sun ST,Mon OT,Tue OT,Wed OT,Thu OT,Fri OT,Sat OT,Sun OT,Regular Hours,Overtime Hours,Base Hourly Rate,Cash Fringe Rate,OT Rate Paid,Gross Pay,FICA,Fed Tax,State Tax,Other Deductions',
    'Marcus Vance,4812,Electrician,J,8,8,8,8,8,0,0,0,0,0,2,2,0,0,40.0,4.0,58.50,14.20,101.95,3315.80,253.66,512.00,198.95,65.00',
    'Elena Rostova,7739,Electrician,RA 65%,8,8,8,8,8,0,0,0,0,0,0,0,0,0,40.0,0.0,38.03,14.20,71.25,2089.20,159.82,284.00,104.46,25.00',
    'Devon Morales,3104,Laborer,J,8,8,8,8,8,0,0,0,0,2,2,0,0,0,40.0,4.0,36.00,5.00,59.00,1876.00,143.51,238.00,84.42,20.00',
    'Caleb Mercer,9051,Sheet Metal Worker,J,8,8,8,8,8,0,0,0,0,0,0,2,0,0,40.0,2.0,54.00,12.50,93.50,2847.00,217.80,435.00,162.30,45.00',
    'Hannah Kim,6298,Plumber,J,8,8,8,8,6,0,0,0,0,0,0,0,0,0,38.0,0.0,56.20,13.80,98.10,2660.00,203.49,398.00,149.20,40.00'
  ].join('\n');

  const SAMPLE_QBO_CSV = [
    'Employee,Worker ID,Work Class,Level,Mon Reg,Tue Reg,Wed Reg,Thu Reg,Fri Reg,Sat Reg,Sun Reg,Mon OT,Tue OT,Wed OT,Thu OT,Fri OT,Sat OT,Sun OT,Pay Rate,Cash Fringe Paid,Total Pay,SS/Med,Federal Withholding,State Withholding,Other Ded',
    'Marcus Vance,4812,Electrician,J,8,8,8,8,8,0,0,0,0,0,2,2,0,0,58.50,14.20,3315.80,253.66,512.00,198.95,65.00',
    'Devon Morales,3104,Laborer,J,8,8,8,8,8,0,0,0,0,2,2,0,0,0,36.00,5.00,1876.00,143.51,238.00,84.42,20.00'
  ].join('\n');

  const SAMPLE_GENERIC_CSV = [
    'Full Name,SSN Last 4,Trade,Status,ST Hours,OT Hours,Base Rate,Cash In Lieu,Gross,FICA,Fed Tax,State Tax,Other',
    '"Vance, Marcus",4812,Electrician,J,40,4,58.50,14.20,3315.80,253.66,512.00,198.95,65.00',
    '"Morales, Devon",3104,Laborer,J,40,4,36.00,5.00,1876.00,143.51,238.00,84.42,20.00'
  ].join('\n');

  const api = {
    SAMPLE_PROJECT,
    SAMPLE_FRINGE_PLANS,
    SAMPLE_WAGE_DETERMINATION,
    SAMPLE_GUSTO_CSV,
    SAMPLE_QBO_CSV,
    SAMPLE_GENERIC_CSV
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.WagePacket347Samples = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
