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

const remoteAreaAllowances = {
    A: 50000,
    B: 40000,
    C: 30000,
    D: 20000,
    E: 10000
};

export function calculateAllowableDeductions({
    assessableIncome,
    retirementContribution = 0,
    annualTuition = 0,
    lifeInsurancePremium = 0,
    healthInsurancePremium = 0,
    houseInsurancePremium = 0,
    remoteAreaCategory = ''
}) {
    const amounts = {
        assessableIncome: Number(assessableIncome),
        retirementContribution: Number(retirementContribution),
        annualTuition: Number(annualTuition),
        lifeInsurancePremium: Number(lifeInsurancePremium),
        healthInsurancePremium: Number(healthInsurancePremium),
        houseInsurancePremium: Number(houseInsurancePremium)
    };

    for (const [name, amount] of Object.entries(amounts)) {
        if (!Number.isFinite(amount) || amount < 0) {
            throw new RangeError(`${name} must be a non-negative finite number.`);
        }
    }

    if (remoteAreaCategory && !Object.hasOwn(remoteAreaAllowances, remoteAreaCategory)) {
        throw new RangeError('Remote area category must be A, B, C, D, E, or empty.');
    }

    const deductions = {
        retirementFund: Math.min(amounts.retirementContribution, 500000, amounts.assessableIncome / 3),
        educationFee: Math.min(amounts.annualTuition * 0.25, 25000),
        lifeInsurance: Math.min(amounts.lifeInsurancePremium, 40000),
        healthInsurance: Math.min(amounts.healthInsurancePremium, 20000),
        houseInsurance: Math.min(amounts.houseInsurancePremium, 10000),
        remoteAreaAllowance: remoteAreaAllowances[remoteAreaCategory] || 0
    };

    deductions.total = Object.values(deductions).reduce((total, amount) => total + amount, 0);
    deductions.taxableIncome = Math.max(0, amounts.assessableIncome - deductions.total);
    return deductions;
}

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
