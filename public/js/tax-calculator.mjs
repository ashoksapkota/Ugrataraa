const oldYearSlabs = {
    single: [
        { width: 500000, rate: 0.01, socialSecurityTax: true },
        { width: 200000, rate: 0.10 },
        { width: 300000, rate: 0.20 },
        { width: 1000000, rate: 0.30 },
        { width: 3000000, rate: 0.36 },
        { width: Infinity, rate: 0.39 }
    ],
    married: [
        { width: 600000, rate: 0.01, socialSecurityTax: true },
        { width: 200000, rate: 0.10 },
        { width: 300000, rate: 0.20 },
        { width: 900000, rate: 0.30 },
        { width: 3000000, rate: 0.36 },
        { width: Infinity, rate: 0.39 }
    ]
};

const currentYearSlabs = [
    { width: 1000000, rate: 0.01, socialSecurityTax: true },
    { width: 500000, rate: 0.10 },
    { width: 1000000, rate: 0.20 },
    { width: 1500000, rate: 0.27 },
    { width: Infinity, rate: 0.29 }
];

export function calculateIncomeTax({
    year,
    taxableIncome,
    maritalStatus = 'single',
    socialSecurityExempt = false,
    femaleTaxCredit = false
}) {
    const income = Number(taxableIncome);
    if (!Number.isFinite(income) || income < 0) {
        throw new RangeError('Taxable income must be a non-negative finite number.');
    }

    let slabs;
    if (year === '2082/83') {
        slabs = oldYearSlabs[maritalStatus];
        if (!slabs) throw new RangeError('FY 2082/83 marital status must be single or married.');
    } else if (year === '2083/84') {
        slabs = currentYearSlabs;
    } else {
        throw new RangeError('Unsupported tax year.');
    }

    let remainingIncome = income;
    let tax = 0;
    for (const slab of slabs) {
        const taxableInSlab = Math.min(remainingIncome, slab.width);
        const rate = slab.socialSecurityTax && socialSecurityExempt ? 0 : slab.rate;
        tax += taxableInSlab * rate;
        remainingIncome -= taxableInSlab;
        if (remainingIncome <= 0) break;
    }

    const rebate = femaleTaxCredit ? tax * 0.10 : 0;
    return {
        baseTax: tax,
        rebate,
        tax: Math.max(0, tax - rebate)
    };
}
