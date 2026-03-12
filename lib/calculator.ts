// lib/calculator.ts

// 1. 계산에 필요한 입력값(Input) 정의
export interface InsuranceInput {
    totalSalary: number;        // 총 월급여
    nonTaxable: number;         // 비과세액
    isPriorityCompany: boolean; // 우선지원대상기업 여부
    workerCount: number;        // 상시 근로자 수
    age: number;                // 만 연령
  }
  
  // 2. 4대 보험 계산 메인 함수
  export function calculateInsurances(input: InsuranceInput) {
    // 기준소득월액 (총급여 - 비과세)
    const baseIncome = input.totalSalary - input.nonTaxable;
    if (baseIncome <= 0) return null;
  
    // 공통 유틸리티: 10원 미만 절사
    const floor10 = (amount: number) => Math.floor(amount / 10) * 10;
  
    // ---------------------------------------------------------
    // 1. 국민연금 (상/하한 적용, 4.5%)
    // ---------------------------------------------------------
    let pensionIncome = baseIncome;
    if (pensionIncome < 390000) pensionIncome = 390000;
    if (pensionIncome > 6170000) pensionIncome = 6170000;
    
    // 만 60세 이상은 국민연금 0원 처리
    const pensionTotal = input.age >= 60 ? 0 : floor10(pensionIncome * 0.045);
  
    // ---------------------------------------------------------
    // 2. 건강보험 & 장기요양보험 (상/하한 적용, 3.545%)
    // ---------------------------------------------------------
    let healthIncome = baseIncome;
    if (healthIncome < 279256) healthIncome = 279256;
    if (healthIncome > 115312500) healthIncome = 115312500;
  
    const healthTotal = floor10(healthIncome * 0.03545);
    // 장기요양은 건강보험료 산출금액의 12.95% (근로자/사업주 각각 50%이므로 최종적으로 건강보험료의 6.475% 부담)
    const longTermCareTotal = floor10(healthTotal * 0.1295 / 2);
  
    // ---------------------------------------------------------
    // 3. 고용보험 (MECE 분기 로직 적용)
    // ---------------------------------------------------------
    // 근로자 부담분 (실업급여 0.9%, 만 65세 이상은 면제)
    const empEmployee = input.age >= 65 ? 0 : floor10(baseIncome * 0.009);
    
    // 사업주 부담분 알파(고용안정·직능) 산정
    let employerAlphaRate = 0;
    if (input.isPriorityCompany) {
      employerAlphaRate = 0.0025; // 우선지원대상 (대부분의 150인 미만)
    } else if (input.workerCount < 150) {
      employerAlphaRate = 0.0045; 
    } else if (input.workerCount >= 150 && input.workerCount < 1000) {
      employerAlphaRate = 0.0065;
    } else {
      employerAlphaRate = 0.0085; // 1000인 이상 또는 국가/지자체
    }
  
    // 사업주는 실업급여(0.9%) + 알파 부담 (단, 65세 이상 신규고용이면 실업급여분 면제 로직 필요하나 MVP에서는 일반 케이스로 가정)
    const empEmployer = floor10(baseIncome * (0.009 + employerAlphaRate));
  
    // ---------------------------------------------------------
    // 최종 결과값 반환 (Return)
    // ---------------------------------------------------------
    return {
      pension: { employee: pensionTotal, employer: pensionTotal },
      health: { employee: healthTotal, employer: healthTotal },
      longTermCare: { employee: longTermCareTotal, employer: longTermCareTotal },
      employment: { employee: empEmployee, employer: empEmployer },
      summary: {
        totalEmployee: pensionTotal + healthTotal + longTermCareTotal + empEmployee,
        totalEmployer: pensionTotal + healthTotal + longTermCareTotal + empEmployer
      }
    };
  }

// ==========================================
// 근로소득세 (간이세액표) 계산 엔진
// ==========================================

export interface IncomeTaxInput {
    totalSalary: number;
    nonTaxable: number;
    dependents: number; // 본인 포함 부양가족 수
    children: number;   // 20세 이하 자녀 수
  }
  
  export function calculateIncomeTax(input: IncomeTaxInput) {
    const taxableIncome = input.totalSalary - input.nonTaxable;
    
    // 과세대상 급여가 106만원 이하면 세금 0원 (면세점)
    if (taxableIncome <= 1060000) {
      return { nationalTax: 0, localTax: 0 };
    }
  
    // 1. 연환산 급여액
    const annualSalary = taxableIncome * 12;
  
    // 2. 근로소득공제
    let earnedIncomeDeduction = 0;
    if (annualSalary <= 5000000) earnedIncomeDeduction = annualSalary * 0.7;
    else if (annualSalary <= 15000000) earnedIncomeDeduction = 3500000 + (annualSalary - 5000000) * 0.4;
    else if (annualSalary <= 45000000) earnedIncomeDeduction = 7500000 + (annualSalary - 15000000) * 0.15;
    else if (annualSalary <= 100000000) earnedIncomeDeduction = 12000000 + (annualSalary - 45000000) * 0.05;
    else earnedIncomeDeduction = 14750000 + (annualSalary - 100000000) * 0.02;
  
    // 3. 근로소득금액
    const earnedIncomeAmount = annualSalary - earnedIncomeDeduction;
  
    // 4. 인적공제 (1인당 150만원)
    const familyDeduction = input.dependents * 1500000;
  
    // 5. 연금보험료 등 특별공제 추산액 (국세청 간이세액 산식 기준)
    let specialDeduction = 0;
    if (input.dependents === 1) {
      if (annualSalary <= 30000000) specialDeduction = 3100000 + annualSalary * 0.04;
      else if (annualSalary <= 45000000) specialDeduction = 3100000 + annualSalary * 0.04 - (annualSalary - 30000000) * 0.05;
      else if (annualSalary <= 70000000) specialDeduction = 3100000 + annualSalary * 0.015;
      else specialDeduction = 3100000 + annualSalary * 0.005;
    } else {
      if (annualSalary <= 30000000) specialDeduction = 3600000 + annualSalary * 0.04;
      else if (annualSalary <= 45000000) specialDeduction = 3600000 + annualSalary * 0.04 - (annualSalary - 30000000) * 0.05;
      else if (annualSalary <= 70000000) specialDeduction = 3600000 + annualSalary * 0.02;
      else specialDeduction = 3600000 + annualSalary * 0.01;
    }
  
    // 6. 과세표준
    let taxBase = earnedIncomeAmount - familyDeduction - specialDeduction;
    if (taxBase < 0) taxBase = 0;
  
    // 7. 산출세액 (기본세율 적용: 6% ~ 45%)
    let calculatedTax = 0;
    if (taxBase <= 14000000) calculatedTax = taxBase * 0.06;
    else if (taxBase <= 50000000) calculatedTax = 840000 + (taxBase - 14000000) * 0.15;
    else if (taxBase <= 88000000) calculatedTax = 6240000 + (taxBase - 50000000) * 0.24;
    else if (taxBase <= 150000000) calculatedTax = 15360000 + (taxBase - 88000000) * 0.35;
    else if (taxBase <= 300000000) calculatedTax = 37060000 + (taxBase - 150000000) * 0.38;
    else if (taxBase <= 500000000) calculatedTax = 94060000 + (taxBase - 300000000) * 0.40;
    else if (taxBase <= 1000000000) calculatedTax = 174060000 + (taxBase - 500000000) * 0.42;
    else calculatedTax = 384060000 + (taxBase - 1000000000) * 0.45;
  
    // 8. 근로소득 세액공제
    let taxCredit = 0;
    if (calculatedTax <= 500000) taxCredit = calculatedTax * 0.55;
    else taxCredit = 275000 + (calculatedTax - 500000) * 0.3;
  
    // 세액공제 한도
    let taxCreditLimit = 0;
    if (annualSalary <= 33000000) taxCreditLimit = 740000;
    else if (annualSalary <= 70000000) taxCreditLimit = Math.max(660000, 740000 - (annualSalary - 33000000) * 0.008);
    else taxCreditLimit = Math.max(500000, 660000 - (annualSalary - 70000000) * 0.5);
  
    if (taxCredit > taxCreditLimit) taxCredit = taxCreditLimit;
  
    // 9. 자녀세액공제
    let childCredit = 0;
    if (input.children === 1) childCredit = 150000;
    else if (input.children === 2) childCredit = 350000;
    else if (input.children >= 3) childCredit = 350000 + (input.children - 2) * 300000;
  
    // 10. 연간 결정세액
    let annualTax = calculatedTax - taxCredit - childCredit;
    if (annualTax < 0) annualTax = 0;
  
    // 11. 월간 간이세액 (10원 미만 절사)
    let monthlyTax = Math.floor((annualTax / 12) / 10) * 10;
    let localTax = Math.floor((monthlyTax * 0.1) / 10) * 10;
  
    return {
      nationalTax: monthlyTax,
      localTax: localTax
    };
  }