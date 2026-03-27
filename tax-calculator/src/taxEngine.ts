// ============================================================
// TAX CALCULATION ENGINE
// Federal (2025), Pennsylvania State, Lower Gwynedd Township
// ============================================================

export type FilingStatus = 'single' | 'married_jointly' | 'married_separately' | 'head_of_household';

export interface TaxInputs {
  filingStatus: FilingStatus;
  grossWages: number;
  freelanceIncome: number;
  interestIncome: number;
  ordinaryDividends: number;
  qualifiedDividends: number;
  shortTermCapitalGains: number;
  longTermCapitalGains: number;
  traditional401k: number;
  hsaContributions: number;
  fsaContributions: number;
  healthInsurancePremiums: number;
  pa529Contributions: number;
  dependents: number;
  age: number;
  useItemized: boolean;
  mortgageInterest: number;
  charitableContributions: number;
  otherFederalDeductions: number;
  medicalExpenses: number;
  worksInLowerGwynedd: boolean;
}

export interface TaxBreakdown {
  // Federal
  federalGrossIncome: number;
  federalAGI: number;
  federalStandardDeduction: number;
  federalItemizedDeduction: number;
  federalDeductionUsed: number;
  federalTaxableIncome: number;
  federalIncomeTax: number;
  federalEffectiveRate: number;
  federalMarginalRate: number;
  socialSecurityTax: number;
  medicareTax: number;
  additionalMedicareTax: number;
  niitTax: number;
  selfEmploymentTax: number;
  childTaxCredit: number;
  federalTotalTax: number;

  // Pennsylvania
  paGrossIncome: number;
  paTaxableIncome: number;
  paIncomeTax: number;
  paEffectiveRate: number;

  // Local
  localEIT: number;
  localServicesTax: number;
  localTotalTax: number;

  // Summary
  totalTaxBurden: number;
  totalEffectiveRate: number;
  annualTakeHome: number;
  monthlyTakeHome: number;
}

// ---- Federal 2025 Tax Brackets ----

const FEDERAL_BRACKETS: Record<FilingStatus, { rate: number; min: number; max: number }[]> = {
  single: [
    { rate: 0.10, min: 0,       max: 11925 },
    { rate: 0.12, min: 11925,   max: 48475 },
    { rate: 0.22, min: 48475,   max: 103350 },
    { rate: 0.24, min: 103350,  max: 197300 },
    { rate: 0.32, min: 197300,  max: 250525 },
    { rate: 0.35, min: 250525,  max: 626350 },
    { rate: 0.37, min: 626350,  max: Infinity },
  ],
  married_jointly: [
    { rate: 0.10, min: 0,       max: 23850 },
    { rate: 0.12, min: 23850,   max: 96950 },
    { rate: 0.22, min: 96950,   max: 206700 },
    { rate: 0.24, min: 206700,  max: 394600 },
    { rate: 0.32, min: 394600,  max: 501050 },
    { rate: 0.35, min: 501050,  max: 751600 },
    { rate: 0.37, min: 751600,  max: Infinity },
  ],
  married_separately: [
    { rate: 0.10, min: 0,       max: 11925 },
    { rate: 0.12, min: 11925,   max: 48475 },
    { rate: 0.22, min: 48475,   max: 103350 },
    { rate: 0.24, min: 103350,  max: 197300 },
    { rate: 0.32, min: 197300,  max: 250525 },
    { rate: 0.35, min: 250525,  max: 375800 },
    { rate: 0.37, min: 375800,  max: Infinity },
  ],
  head_of_household: [
    { rate: 0.10, min: 0,       max: 17000 },
    { rate: 0.12, min: 17000,   max: 64850 },
    { rate: 0.22, min: 64850,   max: 103350 },
    { rate: 0.24, min: 103350,  max: 197300 },
    { rate: 0.32, min: 197300,  max: 250500 },
    { rate: 0.35, min: 250500,  max: 626350 },
    { rate: 0.37, min: 626350,  max: Infinity },
  ],
};

const STANDARD_DEDUCTIONS: Record<FilingStatus, number> = {
  single: 15000,
  married_jointly: 30000,
  married_separately: 15000,
  head_of_household: 22500,
};

const ADDITIONAL_STANDARD_DEDUCTION_65 = 1600; // per person for single/hoh; 1300 each for MFJ/MFS

// Long-term capital gains / qualified dividends brackets (2025)
const LTCG_BRACKETS: Record<FilingStatus, { rate: number; min: number; max: number }[]> = {
  single: [
    { rate: 0.00, min: 0,       max: 48350 },
    { rate: 0.15, min: 48350,   max: 533400 },
    { rate: 0.20, min: 533400,  max: Infinity },
  ],
  married_jointly: [
    { rate: 0.00, min: 0,       max: 96700 },
    { rate: 0.15, min: 96700,   max: 600050 },
    { rate: 0.20, min: 600050,  max: Infinity },
  ],
  married_separately: [
    { rate: 0.00, min: 0,       max: 48350 },
    { rate: 0.15, min: 48350,   max: 300000 },
    { rate: 0.20, min: 300000,  max: Infinity },
  ],
  head_of_household: [
    { rate: 0.00, min: 0,       max: 64750 },
    { rate: 0.15, min: 64750,   max: 566700 },
    { rate: 0.20, min: 566700,  max: Infinity },
  ],
};

// NIIT thresholds
const NIIT_THRESHOLDS: Record<FilingStatus, number> = {
  single: 200000,
  married_jointly: 250000,
  married_separately: 125000,
  head_of_household: 200000,
};

// Additional Medicare Tax threshold
const ADDITIONAL_MEDICARE_THRESHOLDS: Record<FilingStatus, number> = {
  single: 200000,
  married_jointly: 250000,
  married_separately: 125000,
  head_of_household: 200000,
};

function calcBracketTax(income: number, brackets: { rate: number; min: number; max: number }[]): number {
  let tax = 0;
  for (const bracket of brackets) {
    if (income <= bracket.min) break;
    const taxable = Math.min(income, bracket.max) - bracket.min;
    tax += taxable * bracket.rate;
  }
  return tax;
}

function getMarginalRate(income: number, brackets: { rate: number; min: number; max: number }[]): number {
  for (const bracket of brackets) {
    if (income <= bracket.max) return bracket.rate;
  }
  return brackets[brackets.length - 1].rate;
}

export function calculateTaxes(inputs: TaxInputs): TaxBreakdown {
  const {
    filingStatus,
    grossWages,
    freelanceIncome,
    interestIncome,
    ordinaryDividends,
    qualifiedDividends,
    shortTermCapitalGains,
    longTermCapitalGains,
    traditional401k,
    hsaContributions,
    fsaContributions,
    healthInsurancePremiums,
    pa529Contributions,
    dependents,
    age,
    useItemized,
    mortgageInterest,
    charitableContributions,
    otherFederalDeductions,
    medicalExpenses,
    worksInLowerGwynedd,
  } = inputs;

  // Medical expenses: deductible above 7.5% of AGI (computed after AGI, applied to itemized)
  // We'll use a two-pass approach — compute AGI first, then medical deduction

  // ---- FICA ----
  const ssWageBase = 176100;
  const ficaWages = grossWages; // pre-tax deductions don't reduce FICA wages
  const socialSecurityTax = Math.min(ficaWages, ssWageBase) * 0.062;
  const medicareTax = ficaWages * 0.0145;

  // Self-employment tax (on net freelance income)
  const selfEmploymentTax = freelanceIncome > 0 ? freelanceIncome * 0.9235 * 0.153 : 0;
  const seDeduction = selfEmploymentTax / 2; // deductible half of SE tax

  // ---- Federal AGI ----
  const totalOrdinaryIncome =
    grossWages +
    freelanceIncome +
    interestIncome +
    ordinaryDividends +
    shortTermCapitalGains;

  const preTaxDeductions = traditional401k + hsaContributions + fsaContributions + healthInsurancePremiums;
  const federalGrossIncome = totalOrdinaryIncome + longTermCapitalGains;
  const federalAGI = Math.max(
    0,
    totalOrdinaryIncome - preTaxDeductions - seDeduction + longTermCapitalGains
  );

  // ---- Standard vs Itemized Deduction ----
  let stdDeduction = STANDARD_DEDUCTIONS[filingStatus];
  if (age >= 65) {
    if (filingStatus === 'single' || filingStatus === 'head_of_household') {
      stdDeduction += ADDITIONAL_STANDARD_DEDUCTION_65;
    } else {
      stdDeduction += ADDITIONAL_STANDARD_DEDUCTION_65; // simplified: one person
    }
  }

  // State and local taxes (SALT) capped at $10,000
  const stateTaxesPaid = 0; // user pays these; we won't double-count
  const saltCap = filingStatus === 'married_separately' ? 5000 : 10000;
  const medicalThreshold = federalAGI * 0.075;
  const medicalDeductible = Math.max(0, medicalExpenses - medicalThreshold);
  const itemizedDeduction =
    Math.min(saltCap, stateTaxesPaid) +
    mortgageInterest +
    charitableContributions +
    medicalDeductible +
    otherFederalDeductions;

  const federalDeductionUsed = useItemized
    ? Math.max(stdDeduction, itemizedDeduction)
    : stdDeduction;

  // ---- Federal Taxable Income ----
  // Ordinary income portion
  const ordinaryAGI = federalAGI - longTermCapitalGains - qualifiedDividends;
  const deductionAgainstOrdinary = Math.min(federalDeductionUsed, ordinaryAGI);
  const ordinaryTaxableIncome = Math.max(0, ordinaryAGI - deductionAgainstOrdinary);
  const remainingDeduction = federalDeductionUsed - deductionAgainstOrdinary;

  // LTCG / Qualified dividends taxable
  const ltcgTotal = longTermCapitalGains + qualifiedDividends;
  const ltcgTaxableIncome = Math.max(0, ltcgTotal - remainingDeduction);

  const federalTaxableIncome = ordinaryTaxableIncome + ltcgTaxableIncome;

  // ---- Federal Income Tax ----
  const ordinaryTax = calcBracketTax(ordinaryTaxableIncome, FEDERAL_BRACKETS[filingStatus]);

  // LTCG stacks on top of ordinary income for bracket purposes
  const ltcgBaseIncome = ordinaryTaxableIncome;
  let ltcgTax = 0;
  const ltcgBrackets = LTCG_BRACKETS[filingStatus];
  for (const bracket of ltcgBrackets) {
    const effectiveLow = Math.max(bracket.min, ltcgBaseIncome) - ltcgBaseIncome;
    const effectiveHigh = Math.max(bracket.max, ltcgBaseIncome) - ltcgBaseIncome;
    if (ltcgTaxableIncome <= 0) break;
    const taxable = Math.min(ltcgTaxableIncome, effectiveHigh) - Math.max(0, effectiveLow);
    if (taxable > 0) ltcgTax += taxable * bracket.rate;
  }
  // Simpler LTCG calculation stacked on ordinary
  ltcgTax = 0;
  const totalForLTCG = ordinaryTaxableIncome + ltcgTaxableIncome;
  ltcgTax = calcBracketTax(totalForLTCG, ltcgBrackets) - calcBracketTax(ordinaryTaxableIncome, ltcgBrackets);

  let federalIncomeTax = ordinaryTax + ltcgTax;

  // Child Tax Credit
  const childTaxCredit = Math.min(dependents * 2000, federalIncomeTax);
  federalIncomeTax = Math.max(0, federalIncomeTax - childTaxCredit);

  // Additional Medicare Tax
  const additionalMedicareThreshold = ADDITIONAL_MEDICARE_THRESHOLDS[filingStatus];
  const additionalMedicareTax = Math.max(0, ficaWages + freelanceIncome - additionalMedicareThreshold) * 0.009;

  // Net Investment Income Tax (3.8%)
  const niitThreshold = NIIT_THRESHOLDS[filingStatus];
  const netInvestmentIncome = interestIncome + ordinaryDividends + shortTermCapitalGains + longTermCapitalGains;
  const niitBase = Math.min(netInvestmentIncome, Math.max(0, federalAGI - niitThreshold));
  const niitTax = niitBase * 0.038;

  const federalTotalTax = federalIncomeTax + socialSecurityTax + medicareTax + additionalMedicareTax + niitTax + selfEmploymentTax;

  const federalEffectiveRate = federalGrossIncome > 0 ? (federalTotalTax / federalGrossIncome) * 100 : 0;
  const federalMarginalRate = getMarginalRate(ordinaryTaxableIncome, FEDERAL_BRACKETS[filingStatus]) * 100;

  // ---- Pennsylvania State Tax ----
  // PA taxes most income at flat 3.07%; PA 529 contributions are deductible
  const paGrossIncome = grossWages + freelanceIncome + interestIncome + ordinaryDividends + shortTermCapitalGains + longTermCapitalGains;
  // PA does not allow 401k pre-tax deductions from EIT perspective (W-2 box 16 typically = box 1 already)
  // PA 529 deduction: up to $18,000/beneficiary for 2025 (simplified: full amount entered)
  const paTaxableIncome = Math.max(0, paGrossIncome - pa529Contributions);
  const paIncomeTax = paTaxableIncome * 0.0307;
  const paEffectiveRate = paGrossIncome > 0 ? (paIncomeTax / paGrossIncome) * 100 : 0;

  // ---- Local Taxes (Lower Gwynedd Township / Wissahickon SD) ----
  // EIT: 1% total (0.5% township + 0.5% Wissahickon School District)
  // Applied to earned income (wages + net self-employment)
  const earnedIncome = grossWages + Math.max(0, freelanceIncome);
  const localEIT = worksInLowerGwynedd ? earnedIncome * 0.01 : 0;
  const localServicesTax = worksInLowerGwynedd ? 52 : 0; // $52/year LST
  const localTotalTax = localEIT + localServicesTax;

  // ---- Summary ----
  const totalTaxBurden = federalTotalTax + paIncomeTax + localTotalTax;
  const totalEffectiveRate = federalGrossIncome > 0 ? (totalTaxBurden / federalGrossIncome) * 100 : 0;
  const annualTakeHome = federalGrossIncome - totalTaxBurden - preTaxDeductions;
  const monthlyTakeHome = annualTakeHome / 12;

  return {
    federalGrossIncome,
    federalAGI,
    federalStandardDeduction: stdDeduction,
    federalItemizedDeduction: itemizedDeduction,
    federalDeductionUsed,
    federalTaxableIncome,
    federalIncomeTax,
    federalEffectiveRate,
    federalMarginalRate,
    socialSecurityTax,
    medicareTax,
    additionalMedicareTax,
    niitTax,
    selfEmploymentTax,
    childTaxCredit,
    federalTotalTax,
    paGrossIncome,
    paTaxableIncome,
    paIncomeTax,
    paEffectiveRate,
    localEIT,
    localServicesTax,
    localTotalTax,
    totalTaxBurden,
    totalEffectiveRate,
    annualTakeHome,
    monthlyTakeHome,
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatPercent(rate: number): string {
  return rate.toFixed(2) + '%';
}
