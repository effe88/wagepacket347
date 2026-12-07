(function () {
  'use strict';

  document.documentElement.classList.add('js');

  const E = window.WagePacket347Engine;
  const S = window.WagePacket347Samples;

  const STORAGE_KEY_PRO = 'wp347_pro_tier';
  const STORAGE_KEY_PROFILE = 'wp347_saved_profile_v1';

  const ICON_OK = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8.5L6.5 12L13 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="square"/></svg>';
  const ICON_ALERT = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 2.2L14.2 13.2H1.8L8 2.2Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="miter"/><path d="M8 6.2V9.5M8 11.4V11.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/></svg>';

  const PLANS = {
    free: {
      title: 'Free Preview',
      price: '$0',
      period: 'forever, local browser',
      copy: 'Audit unlimited Gusto, QuickBooks Online, and ADP CSV exports inside browser memory. Preview full OMB 1235-0008 Page 1 and Page 2 sheets, run 29 CFR 5.23 fringe annualization, and print draft-watermarked proof PDFs.',
      cta: 'Audit a CSV free',
      action: 'scroll'
    },
    project: {
      title: 'Project Pass',
      price: '$89',
      period: 'one-time, single company',
      copy: 'Print clean, unwatermarked Jan 2025 OMB 1235-0008 Page 1 and Page 2 PDFs for one contractor. Includes Gusto, QuickBooks Online, and ADP parsing, 29 CFR 5.23 fringe annualization, audit backup CSV export, and saved local profiles without recurring monthly portal fees.',
      cta: 'Activate Project Pass ($89)',
      action: 'modal'
    },
    bookkeeper: {
      title: 'Bookkeeper Pass',
      price: '$149',
      period: 'one-time, unlimited clients',
      copy: 'Built for construction bookkeepers and payroll services managing multiple federal subcontractors. Includes unlimited client contractors, multi-EIN local browser profiles, commercial client filing rights, and clean OMB 1235-0008 PDF and CSV outputs.',
      cta: 'Activate Bookkeeper Pass ($149)',
      action: 'modal'
    }
  };

  const SHOWCASE_PRESETS = {
    trap: 'Devon Morales, 3104, Laborer, J, 40.0, 4.0, 36.00, 5.00, 59.00',
    fixed: 'Devon Morales, 3104, Laborer, J, 40.0, 4.0, 36.00, 8.45, 62.45',
    electrician: 'Marcus Vance, 4812, Electrician, J, 40.0, 4.0, 58.50, 14.20, 101.95',
    apprentice: 'Elena Rostova, 7739, Electrician, RA 65%, 40.0, 2.0, 38.03, 14.20, 71.25'
  };

  const state = {
    sourceLabel: '',
    sourceFormat: '',
    project: JSON.parse(JSON.stringify(E.DEFAULT_PROJECT)),
    fringePlans: JSON.parse(JSON.stringify(E.DEFAULT_FRINGE_PLANS)),
    annualizationHours: 2080,
    wageDeterminations: JSON.parse(JSON.stringify(E.DEFAULT_WAGE_DETERMINATION)),
    workers: [],
    report: null,
    tier: localStorage.getItem(STORAGE_KEY_PRO) || '',
    activePlan: 'project'
  };

  function isPro() {
    return state.tier === 'PRO' || state.tier === 'BOOKKEEPER';
  }

  function escapeHtml(val) {
    return String(val === null || val === undefined ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function updateProUI() {
    const pro = isPro();
    document.body.classList.toggle('free-mode', !pro);

    const badge = document.getElementById('planBadge');
    if (badge) {
      badge.textContent = state.tier === 'BOOKKEEPER'
        ? 'Bookkeeper Pass'
        : (pro ? 'Project Pass active' : 'Free preview');
      badge.classList.toggle('is-pro', pro);
    }

    const openBtn = document.getElementById('openLicenseBtn');
    if (openBtn) {
      openBtn.textContent = pro ? 'Clean PDF Pass active' : 'Clean PDF Pass ($89)';
    }

    const pdfTag = document.getElementById('pdfTag');
    if (pdfTag) {
      pdfTag.textContent = pro ? 'Clean PDF' : 'Draft';
      pdfTag.classList.toggle('is-ready', pro);
    }

    const csvTag = document.getElementById('csvTag');
    if (csvTag) {
      csvTag.textContent = pro ? 'Ready' : 'Pro';
      csvTag.classList.toggle('is-ready', pro);
    }

    const saveTag = document.getElementById('saveTag');
    if (saveTag) {
      saveTag.textContent = pro ? 'Ready' : 'Pro';
      saveTag.classList.toggle('is-ready', pro);
    }
  }

  function triggerDownload(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function syncProjectInputsFromState() {
    const p = state.project;
    document.getElementById('chkFinalSubmission').checked = Boolean(p.finalSubmission);
    document.getElementById('chkNoWorkPerformed').checked = Boolean(p.noWorkPerformed);
    document.getElementById('inpContractorName').value = p.contractorName || '';
    document.getElementById('inpContractorAddress').value = p.contractorAddress || '';
    document.getElementById('inpRole').value = p.contractorRole === 'prime' ? 'prime' : 'subcontractor';
    document.getElementById('inpContractNo').value = p.contractNo || '';
    document.getElementById('inpPayrollNo').value = p.payrollNo || '';
    document.getElementById('inpProjectLocation').value = p.projectNameLocation || '';
    document.getElementById('inpWdNo').value = p.wageDeterminationNo || '';
    document.getElementById('inpWdRev').value = p.wageDeterminationRev || '';
    document.getElementById('inpWeekStart').value = p.weekStartDate || '';
    document.getElementById('inpWeekEnding').value = p.weekEndingDate || '';
    document.getElementById('inpSignatoryName').value = p.signatoryName || '';
    document.getElementById('inpSignatoryTitle').value = p.signatoryTitle || '';
    document.getElementById('inpSignatureDate').value = p.signatureDate || '';
    document.getElementById('annualizationHoursInput').value = state.annualizationHours;
  }

  function switchWorkspaceTab(tabName) {
    document.querySelectorAll('.tab').forEach(t => {
      t.classList.toggle('active', t.dataset.tab === tabName);
    });
    document.querySelectorAll('.tab-panel').forEach(p => {
      p.classList.toggle('hidden', p.id !== 'tab-' + tabName);
    });
  }

  function recalculateAndRender() {
    const emptyPrompt = document.getElementById('emptyDropPrompt');
    const previewPanel = document.getElementById('tab-preview');
    const hasData = state.workers.length > 0 || state.project.noWorkPerformed;

    if (!hasData) {
      if (emptyPrompt) emptyPrompt.classList.remove('hidden');
      if (previewPanel) previewPanel.classList.add('hidden');
      document.getElementById('fileChips').innerHTML = '<span class="source-chip"><span class="plat">IDLE</span><span>Drop Gusto, QBO, or ADP CSV</span></span>';
      return;
    }

    if (emptyPrompt) emptyPrompt.classList.add('hidden');
    const activeTab = document.querySelector('.tab.active');
    if (activeTab && activeTab.dataset.tab === 'preview' && previewPanel) {
      previewPanel.classList.remove('hidden');
    }

    state.report = E.computeWH347({
      project: state.project,
      fringePlans: state.fringePlans,
      annualizationHours: state.annualizationHours,
      wageDeterminations: state.wageDeterminations,
      workers: state.workers
    });

    renderChips();
    renderHeroChips();
    renderBannerAndKpis();
    renderFormPreview();
    renderAuditTab();
    renderFringeTab();
    renderWageDeterminationTab();
    renderWorkflowFragments();
    renderLiveShowcase();
  }

  function renderChips() {
    const chips = document.getElementById('fileChips');
    chips.innerHTML = '';
    const chip = document.createElement('span');
    chip.className = 'source-chip';
    const badgeText = state.project.noWorkPerformed ? 'NO WORK' : (state.sourceFormat || 'CSV').toUpperCase();
    const labelText = state.project.noWorkPerformed
      ? 'Zero-Hours Weekly Certification'
      : `${state.sourceLabel} (${state.workers.length} workers)`;
    chip.innerHTML = `<span class="plat">${escapeHtml(badgeText)}</span><span>${escapeHtml(labelText)}</span>`;
    chips.appendChild(chip);
  }

  function renderHeroChips() {
    const r = state.report;
    const t = r.totals;

    const annVal = document.getElementById('heroAnnualChipVal');
    const annTag = document.getElementById('heroAnnualChipTag');
    if (annVal) {
      annVal.textContent = `${state.annualizationHours.toLocaleString('en-US')} hrs · Col 6A ${E.formatMoney(r.fringeSummary.totalHourlyCreditCents)}/hr`;
    }
    if (annTag) {
      annTag.textContent = state.annualizationHours === 2080 ? 'Try 1,800' : 'Reset 2,080';
    }

    const auditChip = document.getElementById('heroAuditChip');
    const auditVal = document.getElementById('heroAuditChipVal');
    const auditTag = document.getElementById('heroAuditChipTag');
    const heroFixBtn = document.getElementById('heroFixBtn');

    if (auditChip && auditVal && auditTag) {
      if (!t.isCompliant && !r.project.noWorkPerformed) {
        auditChip.classList.add('is-alert');
        auditChip.classList.remove('is-ok');
        auditVal.textContent = `${t.flaggedCount} flagged · ${E.formatMoney(t.totalBackWageLiabilityCents)} exposure`;
        auditTag.textContent = 'Fix now';
      } else {
        auditChip.classList.remove('is-alert');
        auditChip.classList.add('is-ok');
        auditVal.textContent = '0 flagged · $0.00 shortfall';
        auditTag.textContent = 'Compliant';
      }
    }

    if (heroFixBtn) {
      if (!t.isCompliant && !r.project.noWorkPerformed) {
        heroFixBtn.textContent = `Fix ${E.formatMoney(t.totalBackWageLiabilityCents)} shortfall`;
        heroFixBtn.className = 'btn btn-danger';
      } else {
        heroFixBtn.textContent = 'Reload shortfall demo';
        heroFixBtn.className = 'btn';
      }
    }

    const modeVal = document.getElementById('heroModeChipVal');
    const modeTag = document.getElementById('heroModeChipTag');
    if (modeVal && modeTag) {
      modeVal.textContent = r.project.noWorkPerformed
        ? '0 bytes sent · No Work Week'
        : `0 bytes sent · ${t.workerCount}-worker crew`;
      modeTag.textContent = r.project.noWorkPerformed ? 'Crew mode' : 'No-Work';
    }
  }

  function renderBannerAndKpis() {
    const r = state.report;
    const t = r.totals;
    const banner = document.getElementById('auditBanner');
    const title = document.getElementById('auditBannerTitle');
    const sub = document.getElementById('auditBannerSub');
    const fixBtn = document.getElementById('fixShortfallsBtn');
    const exposureCard = document.getElementById('kpiExposureCard');

    if (r.project.noWorkPerformed) {
      banner.className = 'audit-bar ok';
      title.innerHTML = `${ICON_OK}<span>No Work Performed week ready for Statement of Compliance</span>`;
      sub.textContent = `Payroll #${r.project.payrollNo} (Week Ending ${r.project.weekEndingDate}) certified with $0.00 project wages.`;
      fixBtn.classList.add('hidden');
      exposureCard.className = 'kpi-cell ok';
    } else if (!t.isCompliant) {
      banner.className = 'audit-bar alert';
      const flagged = r.workers.filter(w => w.isUnderpaid || !w.wdMatched);
      const first = flagged[0];
      title.innerHTML = `${ICON_ALERT}<span>DOL compliance catch: ${t.flaggedCount} worker flagged, ${E.formatMoney(t.totalBackWageLiabilityCents)} back-wage exposure</span>`;
      sub.textContent = first ? first.auditReason : 'Review worker prevailing wage and fringe compliance below.';
      fixBtn.classList.remove('hidden');
      exposureCard.className = 'kpi-cell danger';
    } else {
      banner.className = 'audit-bar ok';
      title.innerHTML = `${ICON_OK}<span>Davis-Bacon compliant ($0.00 prevailing wage and fringe shortfall)</span>`;
      sub.textContent = `All ${t.workerCount} workers meet Wage Determination ${r.project.wageDeterminationNo} ${r.project.wageDeterminationRev} base, fringe, and 1.5x OT rules.`;
      fixBtn.classList.add('hidden');
      exposureCard.className = 'kpi-cell ok';
    }

    document.getElementById('kpiHours').textContent = `${E.formatHours(t.totalHoursHundredths)} hrs`;
    document.getElementById('kpiHoursSub').textContent = `${E.formatHours(t.stHoursHundredths)} ST + ${E.formatHours(t.otHoursHundredths)} OT`;
    document.getElementById('kpiGross').textContent = E.formatMoney(t.grossCents);
    document.getElementById('kpiFringeNote').textContent = `Col 6A credit: ${E.formatMoney(r.fringeSummary.totalHourlyCreditCents)}/hr`;
    document.getElementById('kpiNet').textContent = E.formatMoney(t.netWagesPaidCents);
    document.getElementById('kpiDeductionsSub').textContent = `Total deductions: ${E.formatMoney(t.totalDeductionsCents)}`;
    document.getElementById('kpiExposure').textContent = E.formatMoney(t.totalBackWageLiabilityCents);
    document.getElementById('kpiExposureSub').textContent = t.flaggedCount > 0
      ? `${t.flaggedCount} worker below WD package`
      : '0 compliance exceptions';
  }

  function renderFormPreview() {
    const r = state.report;
    const p = r.project;

    const primeCheck = p.contractorRole === 'prime' ? '[X]' : '[ ]';
    const subCheck = p.contractorRole === 'subcontractor' ? '[X]' : '[ ]';
    const finalCheck = p.finalSubmission ? '[X]' : '[ ]';
    const noWorkCheck = p.noWorkPerformed ? '[X]' : '[ ]';
    document.getElementById('p1RoleFlags').textContent =
      `${primeCheck} Prime  ${subCheck} Sub  ${finalCheck} Final  ${noWorkCheck} No Work`;

    const meta = document.getElementById('p1MetaGrid');
    meta.innerHTML =
      `<div class="wh-cell span-2"><span class="wh-cell-lbl">Name of Contractor or Subcontractor and Address</span><span class="wh-cell-val">${escapeHtml(p.contractorName)}, ${escapeHtml(p.contractorAddress)}</span></div>` +
      `<div class="wh-cell"><span class="wh-cell-lbl">Payroll No.</span><span class="wh-cell-val">${escapeHtml(p.payrollNo)}</span></div>` +
      `<div class="wh-cell"><span class="wh-cell-lbl">For Week Ending</span><span class="wh-cell-val">${escapeHtml(p.weekEndingDate)}</span></div>` +
      `<div class="wh-cell span-2"><span class="wh-cell-lbl">Project and Location</span><span class="wh-cell-val">${escapeHtml(p.projectNameLocation)}</span></div>` +
      `<div class="wh-cell"><span class="wh-cell-lbl">Project or Contract No.</span><span class="wh-cell-val">${escapeHtml(p.contractNo)}</span></div>` +
      `<div class="wh-cell"><span class="wh-cell-lbl">Wage Determination No. and Rev.</span><span class="wh-cell-val">${escapeHtml(p.wageDeterminationNo)} (${escapeHtml(p.wageDeterminationRev)})</span></div>`;

    const tbody = document.getElementById('wh347Page1Tbody');
    tbody.innerHTML = '';

    if (p.noWorkPerformed) {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td colspan="24" style="padding:18px;font-weight:600;text-align:center;">NO WORK PERFORMED ON THIS PROJECT DURING THIS PAYROLL PERIOD (WEEK ENDING ${escapeHtml(p.weekEndingDate)})</td>`;
      tbody.appendChild(tr);
    } else {
      r.workers.forEach(w => {
        const rowClass = w.isUnderpaid ? 'row-shortfall' : '';
        const dailyStCells = w.dailyStHundredths.map(h => `<td>${h > 0 ? escapeHtml(E.formatHours(h)) : '0'}</td>`).join('');
        const dailyOtCells = w.dailyOtHundredths.map(h => `<td>${h > 0 ? escapeHtml(E.formatHours(h)) : '0'}</td>`).join('');
        const shortfallTag = w.isUnderpaid
          ? `<div class="shortfall-inline">SHORT ${escapeHtml(E.formatMoney(w.totalBackWageLiabilityCents))}</div>`
          : '';

        const trSt = document.createElement('tr');
        trSt.className = rowClass;
        trSt.innerHTML =
          `<td rowspan="2">${w.entryNo}</td>` +
          `<td rowspan="2" class="left"><strong>${escapeHtml(w.formattedName)}</strong>${shortfallTag}</td>` +
          `<td rowspan="2">${escapeHtml(w.workerIdLast4)}</td>` +
          `<td rowspan="2" class="left">${escapeHtml(w.classification)}</td>` +
          `<td rowspan="2">${escapeHtml(w.jraDisplay)}</td>` +
          `<td><strong>S</strong></td>` +
          dailyStCells +
          `<td class="num">${escapeHtml(E.formatHours(w.totalStHundredths))}</td>` +
          `<td class="num">${escapeHtml(E.formatMoney(w.actualCashStRateCents))}</td>` +
          `<td rowspan="2" class="num"><strong>${escapeHtml(E.formatMoney(w.actualGrossCents))}</strong></td>` +
          `<td rowspan="2" class="num">${escapeHtml(E.formatMoney(w.col6ACreditCents))}</td>` +
          `<td rowspan="2" class="num">${escapeHtml(E.formatMoney(w.actualCashFringeCents))}</td>` +
          `<td rowspan="2" class="num">${escapeHtml(E.formatMoney(w.ficaCents))}</td>` +
          `<td rowspan="2" class="num">${escapeHtml(E.formatMoney(w.fedTaxCents))}</td>` +
          `<td rowspan="2" class="num">${escapeHtml(E.formatMoney(w.stateTaxCents))}</td>` +
          `<td rowspan="2" class="num">${escapeHtml(E.formatMoney(w.otherDeductionsCents))}</td>` +
          `<td rowspan="2" class="num">${escapeHtml(E.formatMoney(w.totalDeductionsCents))}</td>` +
          `<td rowspan="2" class="num"><strong>${escapeHtml(E.formatMoney(w.netWagesPaidCents))}</strong></td>`;

        const trOt = document.createElement('tr');
        trOt.className = rowClass;
        trOt.innerHTML =
          `<td><strong>O</strong></td>` +
          dailyOtCells +
          `<td class="num">${escapeHtml(E.formatHours(w.totalOtHundredths))}</td>` +
          `<td class="num">${escapeHtml(E.formatMoney(w.actualOtRateCents))}</td>`;

        tbody.appendChild(trSt);
        tbody.appendChild(trOt);
      });
    }

    const t = r.totals;
    const totalRow = document.createElement('tr');
    totalRow.className = 'wh-total-row';
    totalRow.innerHTML =
      `<td colspan="13" class="left">PROJECT WEEKLY TOTALS (${t.workerCount} WORKERS)</td>` +
      `<td class="num">${escapeHtml(E.formatHours(t.totalHoursHundredths))}</td>` +
      `<td>-</td>` +
      `<td class="num">${escapeHtml(E.formatMoney(t.grossCents))}</td>` +
      `<td colspan="2">-</td>` +
      `<td class="num">${escapeHtml(E.formatMoney(t.ficaCents))}</td>` +
      `<td class="num">${escapeHtml(E.formatMoney(t.fedTaxCents))}</td>` +
      `<td class="num">${escapeHtml(E.formatMoney(t.stateTaxCents))}</td>` +
      `<td class="num">${escapeHtml(E.formatMoney(t.otherDeductionsCents))}</td>` +
      `<td class="num">${escapeHtml(E.formatMoney(t.totalDeductionsCents))}</td>` +
      `<td class="num">${escapeHtml(E.formatMoney(t.netWagesPaidCents))}</td>`;
    tbody.appendChild(totalRow);

    renderPage2Statement();
  }

  function renderPage2Statement() {
    const r = state.report;
    const p = r.project;
    const soc = r.statementOfCompliance;
    const plansHtml = r.fringeSummary.plans.map(pl =>
      `<tr>` +
      `<td class="left">${escapeHtml(pl.name)}</td>` +
      `<td class="num">${escapeHtml(E.formatMoney(pl.annualContributionCents))}</td>` +
      `<td class="num">${r.fringeSummary.annualizationHours.toLocaleString('en-US')} hrs</td>` +
      `<td class="num"><strong>${escapeHtml(E.formatMoney(pl.hourlyCreditCents))}/hr</strong></td>` +
      `</tr>`
    ).join('');

    const cashInLieuRows = r.workers.filter(w => w.actualCashFringeCents > 0 || w.requiredCol6BCents > 0).map(w =>
      `<li><strong>${escapeHtml(w.formattedName)}</strong> (${escapeHtml(w.classification)} ${escapeHtml(w.jraDisplay)}): Paid ${escapeHtml(E.formatMoney(w.actualCashFringeCents))}/hr cash-in-lieu (WD required Col 6B: ${escapeHtml(E.formatMoney(w.requiredCol6BCents))}/hr)</li>`
    ).join('');

    const excRows = soc.exceptions.length
      ? soc.exceptions.map(ex => `<tr><td class="left"><strong>${escapeHtml(ex.craft)}</strong></td><td class="left">${escapeHtml(ex.explanation)}</td></tr>`).join('')
      : `<tr><td class="left">None</td><td class="left">All listed employees paid at or above Wage Determination ${escapeHtml(p.wageDeterminationNo)} ${escapeHtml(p.wageDeterminationRev)}.</td></tr>`;

    document.getElementById('wh347Page2Body').innerHTML =
      `<p>Date: <strong>${escapeHtml(p.signatureDate)}</strong> | I, <strong>${escapeHtml(p.signatoryName)}</strong> (${escapeHtml(p.signatoryTitle)}), do hereby state:</p>` +
      `<p>(1) That I pay or supervise the payment of the persons employed by <strong>${escapeHtml(p.contractorName)}</strong> on the <strong>${escapeHtml(p.projectNameLocation)}</strong> (Contract ${escapeHtml(p.contractNo)}); that during the payroll period commencing on <strong>${escapeHtml(p.weekStartDate)}</strong> and ending <strong>${escapeHtml(p.weekEndingDate)}</strong>, all persons employed on said project have been paid the full weekly wages earned, that no rebates have been or will be made either directly or indirectly to or on behalf of said contractor or subcontractor from the full weekly wages earned by any person, and that no deductions have been made either directly or indirectly from the full wages earned by any person, other than permissible deductions as defined in Regulations, Part 3 (29 CFR Subtitle A).</p>` +
      `<p>(2) That any payrolls otherwise under this contract required to be submitted for the above period are correct and complete; that the wage rates for laborers or mechanics contained therein are not less than the applicable wage rates contained in Wage Determination <strong>${escapeHtml(p.wageDeterminationNo)} ${escapeHtml(p.wageDeterminationRev)}</strong> incorporated into the contract; that the classifications set forth therein for each laborer or mechanic conform with the work performed.</p>` +
      `<p>(3) That any apprentices employed in the above period are duly registered in a bona fide apprenticeship program registered with a State apprenticeship agency or the U.S. Department of Labor Employment and Training Administration.</p>` +
      `<div class="soc-box">` +
      `<p><strong>(4) Fringe Benefits Certification:</strong></p>` +
      `<p><span class="soc-check">${soc.checked4a ? 'X' : '&nbsp;'}</span><strong>(a) WHERE FRINGE BENEFITS ARE PAID TO APPROVED PLANS, FUNDS, OR PROGRAMS.</strong> In addition to basic hourly wage rates, payments to bona fide benefit programs total Column 6A Credit <strong>${escapeHtml(E.formatMoney(r.fringeSummary.totalHourlyCreditCents))}/hr</strong>:</p>` +
      `<div class="wh-table-wrap"><table class="wh-table" style="margin:5px 0 8px;"><thead><tr><th>Bona Fide Benefit Plan / Fund</th><th>Annual Contribution</th><th>Annualization Base</th><th>Col 6A Credit</th></tr></thead><tbody>${plansHtml}</tbody></table></div>` +
      `<p><span class="soc-check">${soc.checked4b ? 'X' : '&nbsp;'}</span><strong>(b) WHERE FRINGE BENEFITS ARE PAID IN CASH (Column 6B).</strong> Each worker listed has been paid the applicable basic hourly rate plus required cash fringe in lieu, except as noted in Section 4(c):</p>` +
      (cashInLieuRows ? `<ul style="margin:4px 0 8px 18px;padding:0;">${cashInLieuRows}</ul>` : `<p style="margin:2px 0 8px 18px;color:#475569;">N/A (No Work Performed or 100% covered by bona fide plans).</p>`) +
      `<p><span class="soc-check">${soc.checked4c ? 'X' : '&nbsp;'}</span><strong>(c) EXCEPTIONS</strong></p>` +
      `<div class="wh-table-wrap"><table class="wh-table"><thead><tr><th style="width:28%;">Exception (Craft / Worker)</th><th>Explanation</th></tr></thead><tbody>${excRows}</tbody></table></div>` +
      `</div>` +
      `<p><strong>Remarks:</strong> ${escapeHtml(soc.remarks)}</p>` +
      `<div class="soc-sig-grid">` +
      `<div><div class="sig-line">${escapeHtml(p.signatoryName)}, ${escapeHtml(p.signatoryTitle)}</div><div class="sig-caption">Name and Title of Signatory Party</div></div>` +
      `<div><div class="sig-line"></div><div class="sig-caption">Signature (Physical or Valid E-Signature Under 18 U.S.C. 1001)</div></div>` +
      `<div><div class="sig-line">${escapeHtml(p.signatureDate)}</div><div class="sig-caption">Date</div></div>` +
      `</div>`;
  }

  function renderAuditTab() {
    const tbody = document.getElementById('auditTbody');
    tbody.innerHTML = '';
    const r = state.report;
    if (!r.workers.length) {
      tbody.innerHTML = `<tr><td colspan="12" style="text-align:center;color:var(--muted);padding:18px;">No worker rows active (No Work Performed mode enabled).</td></tr>`;
      return;
    }
    r.workers.forEach(w => {
      const tr = document.createElement('tr');
      const statusPill = w.isUnderpaid || !w.wdMatched
        ? `<span class="pill-status bad">Short ${escapeHtml(E.formatMoney(w.totalBackWageLiabilityCents))}</span>`
        : `<span class="pill-status ok">Compliant</span>`;
      tr.innerHTML =
        `<td>${w.entryNo}</td>` +
        `<td><strong>${escapeHtml(w.formattedName)}</strong><div style="font-size:12px;color:var(--muted);">ID ${escapeHtml(w.workerIdLast4)}</div></td>` +
        `<td>${escapeHtml(w.classification)} (${escapeHtml(w.jraDisplay)})</td>` +
        `<td class="num">${escapeHtml(E.formatMoney(w.requiredBaseCents))}</td>` +
        `<td class="num">${escapeHtml(E.formatMoney(w.requiredFringeCents))}</td>` +
        `<td class="num">${escapeHtml(E.formatMoney(w.col6ACreditCents))}</td>` +
        `<td class="num">${escapeHtml(E.formatMoney(w.requiredCol6BCents))}</td>` +
        `<td class="num">${escapeHtml(E.formatMoney(w.actualCashStRateCents))}</td>` +
        `<td class="num">${escapeHtml(E.formatMoney(w.requiredDolOtRateCents))}</td>` +
        `<td class="num">${escapeHtml(E.formatMoney(w.actualOtRateCents))}</td>` +
        `<td class="num">${statusPill}</td>` +
        `<td style="font-size:13px;max-width:300px;">${escapeHtml(w.auditReason)}</td>`;
      tbody.appendChild(tr);
    });
  }

  function renderFringeTab() {
    const tbody = document.getElementById('fringePlansTbody');
    tbody.innerHTML = '';
    const summary = state.report.fringeSummary;
    document.getElementById('fringeTotalLabel').textContent = `${E.formatMoney(summary.totalHourlyCreditCents)}/hr`;

    state.fringePlans.forEach((plan, idx) => {
      const calc = summary.plans[idx];
      const tr = document.createElement('tr');
      tr.innerHTML =
        `<td><input type="text" data-fringe-field="name" data-idx="${idx}" value="${escapeHtml(plan.name)}" /></td>` +
        `<td><select data-fringe-field="period" data-idx="${idx}">` +
          `<option value="annual" ${plan.period === 'annual' ? 'selected' : ''}>Annual ($/yr)</option>` +
          `<option value="monthly" ${plan.period === 'monthly' ? 'selected' : ''}>Monthly ($/mo)</option>` +
        `</select></td>` +
        `<td class="num"><input type="number" step="0.01" min="0" data-fringe-field="amount" data-idx="${idx}" value="${(plan.contributionCents / 100).toFixed(2)}" /></td>` +
        `<td class="num">${escapeHtml(E.formatMoney(calc.annualContributionCents))}</td>` +
        `<td class="num"><strong>${escapeHtml(E.formatMoney(calc.hourlyCreditCents))}/hr</strong></td>` +
        `<td><button type="button" class="btn btn-compact" data-remove-fringe="${idx}">Remove</button></td>`;
      tbody.appendChild(tr);
    });
  }

  function renderWageDeterminationTab() {
    const tbody = document.getElementById('wdTbody');
    tbody.innerHTML = '';
    state.wageDeterminations.forEach((wd, idx) => {
      const tr = document.createElement('tr');
      tr.innerHTML =
        `<td><input type="text" data-wd-field="classification" data-idx="${idx}" value="${escapeHtml(wd.classification)}" /></td>` +
        `<td class="num"><input type="number" step="0.01" min="0" data-wd-field="base" data-idx="${idx}" value="${(wd.requiredBaseCents / 100).toFixed(2)}" /></td>` +
        `<td class="num"><input type="number" step="0.01" min="0" data-wd-field="fringe" data-idx="${idx}" value="${(wd.requiredFringeCents / 100).toFixed(2)}" /></td>` +
        `<td class="num"><input type="number" step="1" min="25" max="100" data-wd-field="raBasePct" data-idx="${idx}" value="${wd.raBasePct || 65}" /></td>` +
        `<td><button type="button" class="btn btn-compact" data-remove-wd="${idx}">Remove</button></td>`;
      tbody.appendChild(tr);
    });
  }

  function renderWorkflowFragments() {
    const r = state.report;
    if (!r) return;
    const t = r.totals;

    const wfFormat = document.getElementById('wfFormatBadge');
    const wfWorkers = document.getElementById('wfWorkersCount');
    if (wfFormat) {
      wfFormat.textContent = `${(state.sourceFormat || 'gusto').toUpperCase()} · Row 2 header`;
    }
    if (wfWorkers) {
      wfWorkers.textContent = `${t.workerCount} workers · ${E.formatHours(t.totalHoursHundredths)} total hrs`;
    }

    const wfCol6ABadge = document.getElementById('wfCol6ABadge');
    const wfFringeRows = document.getElementById('wfFringeRows');
    if (wfCol6ABadge) {
      wfCol6ABadge.textContent = `${E.formatMoney(r.fringeSummary.totalHourlyCreditCents)}/hr credit`;
    }
    if (wfFringeRows) {
      wfFringeRows.innerHTML = r.fringeSummary.plans.slice(0, 4).map(pl =>
        `<div class="frag-row"><span>${escapeHtml(pl.name)}</span><span>${escapeHtml(E.formatMoney(pl.hourlyCreditCents))}/hr</span></div>`
      ).join('');
    }

    const wfExpBadge = document.getElementById('wfExposureBadge');
    const wfPaid6B = document.getElementById('wfPaid6B');
    const wfReq6B = document.getElementById('wfReq6B');
    const wfRiskVal = document.getElementById('wfRiskVal');
    const wfFixBtn = document.getElementById('wfFixBtn');
    const targetWorker = r.workers.find(w => w.isUnderpaid) || r.workers[2] || r.workers[0];

    if (wfExpBadge && wfRiskVal && wfFixBtn) {
      if (!t.isCompliant && !r.project.noWorkPerformed) {
        wfExpBadge.textContent = `${E.formatMoney(t.totalBackWageLiabilityCents)} exposure`;
        wfExpBadge.className = 'frag-badge is-bad';
        wfRiskVal.textContent = E.formatMoney(t.totalBackWageLiabilityCents);
        wfFixBtn.textContent = 'Apply Col 6B remedy';
      } else {
        wfExpBadge.textContent = '$0.00 compliant';
        wfExpBadge.className = 'frag-badge is-ok';
        wfRiskVal.textContent = '$0.00';
        wfFixBtn.textContent = 'Reload shortfall demo';
      }
    }
    if (targetWorker && wfPaid6B && wfReq6B) {
      wfPaid6B.textContent = `${E.formatMoney(targetWorker.actualCashFringeCents)}/hr`;
      wfReq6B.textContent = `${E.formatMoney(targetWorker.requiredCol6BCents)}/hr`;
    }
  }

  function renderLiveShowcase() {
    const inputEl = document.getElementById('liveShowcaseInput');
    if (!inputEl) return;
    const raw = inputEl.value.trim();
    const parts = raw.split(',').map(s => s.trim());
    if (parts.length < 9) return;

    const syntheticCsv = [
      'Employee Name,Last 4 ID,Classification,J/RA,Regular Hours,Overtime Hours,Base Hourly Rate,Cash Fringe Rate,OT Rate Paid,Gross Pay,FICA,Fed Tax,State Tax,Other Deductions',
      `${parts[0]},${parts[1]},${parts[2]},${parts[3]},${parts[4]},${parts[5]},${parts[6]},${parts[7]},${parts[8]},0,0,0,0,0`
    ].join('\n');

    try {
      const parsed = E.parsePayrollCSV(syntheticCsv);
      if (!parsed.workers.length) return;
      const calc = E.computeWH347({
        project: Object.assign({}, state.project, { noWorkPerformed: false }),
        fringePlans: state.fringePlans,
        annualizationHours: state.annualizationHours,
        wageDeterminations: state.wageDeterminations,
        workers: parsed.workers
      });
      const w = calc.workers[0];
      if (!w) return;

      document.getElementById('scName').textContent = w.formattedName;
      document.getElementById('scCraft').textContent = `${w.classification} | ${w.jraDisplay} | ${E.formatHours(w.totalStHundredths)} ST + ${E.formatHours(w.totalOtHundredths)} OT (${E.formatHours(w.totalHoursHundredths)} hrs)`;
      document.getElementById('scReqPkg').textContent = `${E.formatMoney(w.requiredBaseCents)} + ${E.formatMoney(w.requiredFringeCents)}`;
      document.getElementById('scSplit').textContent = `${E.formatMoney(w.col6ACreditCents)} / ${E.formatMoney(w.requiredCol6BCents)}`;
      document.getElementById('scPaidSt').textContent = `${E.formatMoney(w.actualCashStRateCents)}/hr`;
      document.getElementById('scDolOt').textContent = `${E.formatMoney(w.requiredDolOtRateCents)}/hr`;

      document.getElementById('scFormula').textContent =
        `DOL 1.5x OT excludes fringe: (1.5 x ${E.formatMoney(w.requiredBaseCents)} base) + ${E.formatMoney(w.requiredCol6BCents)} Col 6B = ${E.formatMoney(w.requiredDolOtRateCents)}/hr required vs ${E.formatMoney(w.actualOtRateCents)}/hr paid.`;

      const bad = w.isUnderpaid || !w.wdMatched;
      const scStatus = document.getElementById('scStatus');
      scStatus.textContent = bad ? `Short ${E.formatMoney(w.totalBackWageLiabilityCents)}` : 'Compliant';
      scStatus.className = `sc-status ${bad ? 'bad' : 'ok'}`;

      const scExpBar = document.getElementById('scExposureBar');
      scExpBar.className = `sc-exposure ${bad ? 'bad' : 'ok'}`;
      document.getElementById('scExposureVal').textContent = E.formatMoney(w.totalBackWageLiabilityCents);
    } catch (_) {
      // keep previous valid output while user types
    }
  }

  function selectPlan(planId, animate) {
    const plan = PLANS[planId];
    if (!plan) return;
    state.activePlan = planId;

    document.querySelectorAll('.plan-btn').forEach(btn => {
      const on = btn.dataset.plan === planId;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    const stage = document.getElementById('pricingStage');
    const applyText = () => {
      document.getElementById('pricingPlanTitle').textContent = plan.title;
      document.getElementById('pricingFigure').textContent = plan.price;
      document.getElementById('pricingPeriod').textContent = plan.period;
      document.getElementById('pricingCopy').textContent = plan.copy;
      document.getElementById('pricingActionBtn').textContent = plan.cta;
    };

    if (animate && stage && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      stage.classList.add('is-fading');
      setTimeout(() => {
        applyText();
        stage.classList.remove('is-fading');
      }, 110);
    } else {
      applyText();
    }
  }

  function loadSampleCrew() {
    state.project = JSON.parse(JSON.stringify(S.SAMPLE_PROJECT));
    state.fringePlans = JSON.parse(JSON.stringify(S.SAMPLE_FRINGE_PLANS));
    state.wageDeterminations = JSON.parse(JSON.stringify(S.SAMPLE_WAGE_DETERMINATION));
    state.annualizationHours = 2080;
    const parsed = E.parsePayrollCSV(S.SAMPLE_GUSTO_CSV);
    state.workers = parsed.workers;
    state.sourceLabel = 'gusto_sample_week14.csv';
    state.sourceFormat = parsed.format;
    syncProjectInputsFromState();
    recalculateAndRender();
  }

  function applyRemedyOrReload() {
    if (state.report && !state.report.totals.isCompliant && !state.project.noWorkPerformed) {
      state.workers = E.applyComplianceRemedy(
        state.workers,
        state.wageDeterminations,
        state.fringePlans,
        state.annualizationHours
      );
      recalculateAndRender();
    } else {
      loadSampleCrew();
    }
  }

  function handleCsvText(filename, text) {
    try {
      const parsed = E.parsePayrollCSV(text);
      if (!parsed.workers.length) {
        alert('No worker payroll rows were detected in that CSV.');
        return;
      }
      state.workers = parsed.workers;
      state.project.noWorkPerformed = false;
      state.sourceLabel = filename;
      state.sourceFormat = parsed.format;
      syncProjectInputsFromState();
      recalculateAndRender();
    } catch (err) {
      alert('CSV parse error: ' + (err && err.message ? err.message : String(err)));
    }
  }

  function handleFileInput(files) {
    if (!files || !files.length) return;
    const file = files[0];
    const reader = new FileReader();
    reader.onload = e => handleCsvText(file.name, e.target.result);
    reader.readAsText(file);
  }

  function openLicenseModal(prefillKey) {
    document.getElementById('licenseMsg').textContent = '';
    if (typeof prefillKey === 'string' && prefillKey) {
      document.getElementById('licenseInput').value = prefillKey;
    }
    document.getElementById('licenseModal').classList.remove('hidden');
    document.getElementById('licenseInput').focus();
  }

  function closeLicenseModal() {
    document.getElementById('licenseModal').classList.add('hidden');
  }

  function updateFooterClock() {
    const el = document.getElementById('footerLocalTime');
    if (!el) return;
    try {
      el.textContent = new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short'
      }).format(new Date());
    } catch (_) {
      el.textContent = 'Offline local';
    }
  }

  function initScrollMotion() {
    const targets = [...document.querySelectorAll('[data-reveal], [data-open-frag]')];
    if (!targets.length) return;

    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      targets.forEach(el => el.classList.add('is-in'));
      return;
    }

    const reveal = el => el.classList.add('is-in');
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          reveal(entry.target);
          io.unobserve(entry.target);
        }
      }
    }, { rootMargin: '0px 0px -4% 0px', threshold: 0.02 });

    targets.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.96) {
        reveal(el);
      } else {
        io.observe(el);
      }
    });

    const revealAboveFold = () => {
      for (const el of targets) {
        if (el.classList.contains('is-in')) continue;
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 1.02) {
          reveal(el);
          io.unobserve(el);
        }
      }
    };
    window.addEventListener('scroll', revealAboveFold, { passive: true });
  }

  function bindEvents() {
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('fileInput');

    document.getElementById('pickFileBtn').addEventListener('click', ev => {
      ev.stopPropagation();
      fileInput.click();
    });

    dropzone.addEventListener('dragover', ev => {
      ev.preventDefault();
      dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', ev => {
      ev.preventDefault();
      dropzone.classList.remove('dragover');
      handleFileInput(ev.dataTransfer.files);
    });
    fileInput.addEventListener('change', ev => {
      handleFileInput(ev.target.files);
      fileInput.value = '';
    });

    document.getElementById('loadSampleBtn').addEventListener('click', loadSampleCrew);
    document.getElementById('reloadSampleEmptyBtn').addEventListener('click', loadSampleCrew);
    const heroFixBtn = document.getElementById('heroFixBtn');
    if (heroFixBtn) heroFixBtn.addEventListener('click', applyRemedyOrReload);
    document.getElementById('heroAuditChip').addEventListener('click', applyRemedyOrReload);
    document.getElementById('wfFixBtn').addEventListener('click', applyRemedyOrReload);

    document.getElementById('heroAnnualChip').addEventListener('click', () => {
      state.annualizationHours = state.annualizationHours === 2080 ? 1800 : 2080;
      document.getElementById('annualizationHoursInput').value = state.annualizationHours;
      recalculateAndRender();
    });

    document.getElementById('heroModeChip').addEventListener('click', () => {
      state.project.noWorkPerformed = !state.project.noWorkPerformed;
      if (!state.project.noWorkPerformed && !state.workers.length) {
        loadSampleCrew();
        return;
      }
      syncProjectInputsFromState();
      recalculateAndRender();
    });

    document.getElementById('noWorkWeekBtn').addEventListener('click', () => {
      state.project.noWorkPerformed = true;
      state.sourceLabel = 'no_work_performed';
      syncProjectInputsFromState();
      recalculateAndRender();
    });

    document.getElementById('clearBtn').addEventListener('click', () => {
      state.workers = [];
      state.sourceLabel = '';
      state.project.noWorkPerformed = false;
      recalculateAndRender();
    });

    document.getElementById('fixShortfallsBtn').addEventListener('click', () => {
      state.workers = E.applyComplianceRemedy(
        state.workers,
        state.wageDeterminations,
        state.fringePlans,
        state.annualizationHours
      );
      recalculateAndRender();
    });

    document.getElementById('printPdfBtn').addEventListener('click', () => {
      switchWorkspaceTab('preview');
      window.print();
    });

    document.getElementById('exportCsvBtn').addEventListener('click', () => {
      if (!isPro()) {
        openLicenseModal();
        return;
      }
      const csv = E.generateWH347BackupCsv(state.report);
      const fname = `wh347_payroll_${state.project.payrollNo || 'week'}_${state.project.weekEndingDate || 'export'}.csv`;
      triggerDownload(fname, csv, 'text/csv;charset=utf-8;');
    });

    document.getElementById('saveProfileBtn').addEventListener('click', () => {
      if (!isPro()) {
        openLicenseModal();
        return;
      }
      const payload = {
        project: state.project,
        fringePlans: state.fringePlans,
        annualizationHours: state.annualizationHours,
        wageDeterminations: state.wageDeterminations
      };
      localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(payload));
      alert('Project header, Wage Determination rates, and Fringe Plans saved locally in browser storage.');
    });

    document.getElementById('loadSavedBtn').addEventListener('click', () => {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_PROFILE) || 'null');
        if (!saved) {
          alert('No saved project profile found in local browser storage yet.');
          return;
        }
        if (saved.project) state.project = Object.assign({}, E.DEFAULT_PROJECT, saved.project);
        if (saved.fringePlans) state.fringePlans = saved.fringePlans;
        if (saved.annualizationHours) state.annualizationHours = saved.annualizationHours;
        if (saved.wageDeterminations) state.wageDeterminations = saved.wageDeterminations;
        syncProjectInputsFromState();
        recalculateAndRender();
      } catch (_) {
        alert('Could not read saved profile.');
      }
    });

    // Tabs
    document.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', () => switchWorkspaceTab(btn.dataset.tab));
    });

    // Workflow helper actions
    document.getElementById('copySampleCsvBtn').addEventListener('click', () => {
      const btn = document.getElementById('copySampleCsvBtn');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(S.SAMPLE_GUSTO_CSV).catch(() => {});
      }
      btn.textContent = 'Copied sample CSV';
      setTimeout(() => { btn.textContent = 'Copy sample CSV'; }, 1600);
    });
    document.getElementById('jumpFringeBtn').addEventListener('click', () => {
      switchWorkspaceTab('fringe');
      document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    document.getElementById('jumpAuditBtn').addEventListener('click', () => {
      switchWorkspaceTab('audit');
      document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // Live Showcase Input & Presets
    const scInput = document.getElementById('liveShowcaseInput');
    scInput.addEventListener('input', renderLiveShowcase);
    document.querySelectorAll('[data-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = SHOWCASE_PRESETS[btn.dataset.preset];
        if (!val) return;
        scInput.value = val;
        renderLiveShowcase();
      });
    });

    // Pricing: desktop plan selector + keyboard focus
    document.querySelectorAll('.plan-btn').forEach(btn => {
      btn.addEventListener('click', () => selectPlan(btn.dataset.plan, true));
      btn.addEventListener('focus', () => selectPlan(btn.dataset.plan, true));
    });
    document.getElementById('pricingActionBtn').addEventListener('click', () => {
      const plan = PLANS[state.activePlan];
      if (plan && plan.action === 'scroll') {
        document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        openLicenseModal();
      }
    });

    // Pricing: phone accordion
    document.querySelectorAll('.m-plan__trigger').forEach(btn => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.m-plan');
        document.querySelectorAll('.m-plan').forEach(m => m.classList.toggle('is-open', m === card));
      });
    });
    document.querySelectorAll('[data-mplan-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.mplanAction === 'free') {
          document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          openLicenseModal();
        }
      });
    });

    // Project form live bindings
    const projectMap = [
      ['inpContractorName', 'contractorName'],
      ['inpContractorAddress', 'contractorAddress'],
      ['inpRole', 'contractorRole'],
      ['inpContractNo', 'contractNo'],
      ['inpPayrollNo', 'payrollNo'],
      ['inpProjectLocation', 'projectNameLocation'],
      ['inpWdNo', 'wageDeterminationNo'],
      ['inpWdRev', 'wageDeterminationRev'],
      ['inpWeekStart', 'weekStartDate'],
      ['inpWeekEnding', 'weekEndingDate'],
      ['inpSignatoryName', 'signatoryName'],
      ['inpSignatoryTitle', 'signatoryTitle'],
      ['inpSignatureDate', 'signatureDate']
    ];
    projectMap.forEach(([elId, field]) => {
      document.getElementById(elId).addEventListener('input', ev => {
        state.project[field] = ev.target.value;
        recalculateAndRender();
      });
    });
    document.getElementById('chkFinalSubmission').addEventListener('change', ev => {
      state.project.finalSubmission = ev.target.checked;
      recalculateAndRender();
    });
    document.getElementById('chkNoWorkPerformed').addEventListener('change', ev => {
      state.project.noWorkPerformed = ev.target.checked;
      recalculateAndRender();
    });

    // Fringe annualizer inputs
    document.getElementById('annualizationHoursInput').addEventListener('input', ev => {
      const val = parseInt(ev.target.value, 10);
      if (Number.isFinite(val) && val > 0) {
        state.annualizationHours = val;
        recalculateAndRender();
      }
    });
    document.getElementById('fringePlansTbody').addEventListener('input', ev => {
      const idx = parseInt(ev.target.dataset.idx, 10);
      const field = ev.target.dataset.fringeField;
      if (Number.isNaN(idx) || !field || !state.fringePlans[idx]) return;
      if (field === 'name') state.fringePlans[idx].name = ev.target.value;
      if (field === 'period') state.fringePlans[idx].period = ev.target.value;
      if (field === 'amount') state.fringePlans[idx].contributionCents = E.parseCents(ev.target.value);
      recalculateAndRender();
    });
    document.getElementById('fringePlansTbody').addEventListener('click', ev => {
      const idxStr = ev.target.dataset.removeFringe;
      if (idxStr !== undefined) {
        state.fringePlans.splice(parseInt(idxStr, 10), 1);
        recalculateAndRender();
      }
    });
    document.getElementById('addFringePlanBtn').addEventListener('click', () => {
      state.fringePlans.push({ id: 'plan_' + Date.now(), name: 'Additional Bona Fide Plan', contributionCents: 0, period: 'annual' });
      recalculateAndRender();
    });

    // Wage Determination table inputs
    document.getElementById('wdTbody').addEventListener('input', ev => {
      const idx = parseInt(ev.target.dataset.idx, 10);
      const field = ev.target.dataset.wdField;
      if (Number.isNaN(idx) || !field || !state.wageDeterminations[idx]) return;
      if (field === 'classification') state.wageDeterminations[idx].classification = ev.target.value;
      if (field === 'base') state.wageDeterminations[idx].requiredBaseCents = E.parseCents(ev.target.value);
      if (field === 'fringe') state.wageDeterminations[idx].requiredFringeCents = E.parseCents(ev.target.value);
      if (field === 'raBasePct') state.wageDeterminations[idx].raBasePct = Math.min(100, Math.max(25, parseInt(ev.target.value, 10) || 65));
      recalculateAndRender();
    });
    document.getElementById('wdTbody').addEventListener('click', ev => {
      const idxStr = ev.target.dataset.removeWd;
      if (idxStr !== undefined) {
        state.wageDeterminations.splice(parseInt(idxStr, 10), 1);
        recalculateAndRender();
      }
    });
    document.getElementById('addWdBtn').addEventListener('click', () => {
      state.wageDeterminations.push({ classification: 'Carpenter', requiredBaseCents: 4800, requiredFringeCents: 2000, raBasePct: 60, raFringePct: 100 });
      recalculateAndRender();
    });

    // License modal & footer CTAs
    document.getElementById('openLicenseBtn').addEventListener('click', () => openLicenseModal());
    document.getElementById('footerCtaTile').addEventListener('click', () => openLicenseModal());
    const footerDemo = document.getElementById('footerDemoTrigger');
    if (footerDemo) {
      footerDemo.addEventListener('click', ev => {
        ev.preventDefault();
        openLicenseModal('WP347-PRO-2026-DEMO');
      });
    }
    document.getElementById('closeModalBtn').addEventListener('click', closeLicenseModal);
    document.getElementById('licenseModal').addEventListener('click', ev => {
      if (ev.target.id === 'licenseModal') closeLicenseModal();
    });
    document.addEventListener('keydown', ev => {
      if (ev.key === 'Escape') closeLicenseModal();
    });
    document.getElementById('activateKeyBtn').addEventListener('click', () => {
      const key = document.getElementById('licenseInput').value.trim().toUpperCase();
      const msg = document.getElementById('licenseMsg');
      if (key === 'WP347-PRO-2026-DEMO' || /^WP347-(PRO|BKP)-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(key)) {
        const tier = key.includes('-BKP-') ? 'BOOKKEEPER' : 'PRO';
        state.tier = tier;
        localStorage.setItem(STORAGE_KEY_PRO, tier);
        updateProUI();
        msg.style.color = 'var(--ok-ink)';
        msg.textContent = 'License activated. Draft watermark removed and clean OMB 1235-0008 PDF printing is enabled.';
        setTimeout(closeLicenseModal, 700);
      } else {
        msg.style.color = 'var(--bad-ink)';
        msg.textContent = 'Invalid key format. Use WP347-PRO-2026-DEMO for local verification.';
      }
    });
  }

  updateProUI();
  bindEvents();
  selectPlan('project', false);
  loadSampleCrew();
  updateFooterClock();
  setInterval(updateFooterClock, 30000);
  initScrollMotion();
})();
