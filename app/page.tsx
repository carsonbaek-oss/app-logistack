"use client"

import { useState, useMemo } from "react"
import {
  Calculator,
  Receipt,
  Layers,
  Share2,
  Download,
  MessageSquareWarning,
  ChevronDown,
  Info,
  Minus,
  Plus,
  Loader2, // 🔥 중복 없이 딱 여기에만 하나 추가되었습니다!
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  SidebarTrigger,
  SidebarProvider,
} from "@/components/ui/sidebar"
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field"

// 🔥 계산기 엔진 임포트
import { calculateInsurances, calculateIncomeTax } from "@/lib/calculator"
// ==========================================
// SIDEBAR COMPONENT
// ==========================================

const menuItems = [
  {
    id: "insurance",
    title: "4대보험 계산기",
    icon: Calculator,
  },
  {
    id: "income-tax",
    title: "근로소득세 계산기",
    icon: Receipt,
  },
]

interface AppSidebarProps {
  activeTab: string
  onTabChange: (tab: string) => void
}

function AppSidebar({ activeTab, onTabChange }: AppSidebarProps) {
  return (
    <Sidebar collapsible="icon" className="border-r">
      <SidebarHeader className="border-b p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" className="pointer-events-none">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shrink-0">
                <Layers className="h-4 w-4" />
              </div>
              <div className="flex flex-col gap-0.5 leading-none">
                <span className="font-bold">로지스택</span>
                <span className="text-xs text-muted-foreground">정확하고 빠른 세무/인사 계산기</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    onClick={() => onTabChange(item.id)}
                    isActive={activeTab === item.id}
                    tooltip={item.title}
                  >
                    <item.icon className="h-4 w-4" />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="사이드바 토글">
              <SidebarTrigger className="w-full justify-start" />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <p className="text-xs text-muted-foreground text-center group-data-[state=collapsed]:hidden mt-2">
          최신 법령 반영 (2026년 기준)
        </p>
      </SidebarFooter>
    </Sidebar>
  )
}

// ==========================================
// INSURANCE CALCULATOR COMPONENT
// ==========================================

interface InsuranceResult {
    name: string
    employeeRate: number
    employerRate: number
    employeeAmount: number
    employerAmount: number
  }
  
  function InsuranceCalculator() {
    const [salary, setSalary] = useState<string>("")
    const [nonTaxable, setNonTaxable] = useState<string>("")
    const [employeeType, setEmployeeType] = useState<string>() // 초기값 없음(선택)
    const [age, setAge] = useState<string>("")
    
    const [calculated, setCalculated] = useState(false)
    const [isCalculating, setIsCalculating] = useState(false) // 🔥 로딩 상태 추가
    const [isLegalOpen, setIsLegalOpen] = useState(false)
  
    const [results, setResults] = useState<InsuranceResult[]>([])
    const [totals, setTotals] = useState({ employee: 0, employer: 0 })
  
    // 🔥 4가지 필수값이 모두 입력되었는지 체크 (비과세소득이 0원이라도 '0'을 입력해야 함)
    const isFormValid = salary.trim() !== "" && nonTaxable.trim() !== "" && employeeType !== undefined && age.trim() !== ""
  
    const formatNumber = (num: number) => {
      return num.toLocaleString("ko-KR")
    }
  
    // 🔥 Validation: 월 급여액 (최대 10자리 숫자)
    const handleSalaryChange = (value: string) => {
      const numericValue = value.replace(/[^0-9]/g, "")
      if (numericValue.length > 10) return // 10자리 초과 방지
      setSalary(numericValue ? Number(numericValue).toLocaleString("ko-KR") : "")
    }
  
    // 🔥 Validation: 비과세 소득 (최대 10자리 숫자)
    const handleNonTaxableChange = (value: string) => {
      const numericValue = value.replace(/[^0-9]/g, "")
      if (numericValue.length > 10) return // 10자리 초과 방지
      setNonTaxable(numericValue ? Number(numericValue).toLocaleString("ko-KR") : "")
    }
  
    // 🔥 Validation: 만 연령 (최대 3자리 숫자)
    const handleAgeChange = (value: string) => {
      const numericValue = value.replace(/[^0-9]/g, "")
      if (numericValue.length > 3) return // 3자리 초과 방지
      setAge(numericValue)
    }
  
    const handleCalculate = () => {
      if (!isFormValid) return
  
      // 🔥 로딩 인터랙션 시작
      setIsCalculating(true)
      setCalculated(false)
  
      // 자연스러운 UX를 위해 0.6초(600ms) 딜레이 후 결과 노출
      setTimeout(() => {
        const monthlySalary = Number(salary.replace(/,/g, "")) || 0
        const nonTaxableAmount = Number(nonTaxable.replace(/,/g, "")) || 0
        const currentAge = Number(age) || 30
  
        if (monthlySalary - nonTaxableAmount <= 0) {
          setResults([])
          setTotals({ employee: 0, employer: 0 })
          setCalculated(true)
          setIsCalculating(false)
          return
        }
  
        // 엔진 호출
        const calc = calculateInsurances({
          totalSalary: monthlySalary,
          nonTaxable: nonTaxableAmount,
          isPriorityCompany: employeeType === "priority",
          workerCount: employeeType === "under150" ? 100 : employeeType === "under1000" ? 500 : 1500,
          age: currentAge,
        })
  
        if (calc) {
          const calculatedResults = [
            {
              name: "국민연금",
              employeeRate: 4.5,
              employerRate: 4.5,
              employeeAmount: calc.pension.employee,
              employerAmount: calc.pension.employer,
            },
            {
              name: "건강보험",
              employeeRate: 3.545,
              employerRate: 3.545,
              employeeAmount: calc.health.employee,
              employerAmount: calc.health.employer,
            },
            {
              name: "장기요양보험",
              employeeRate: 0.4591,
              employerRate: 0.4591,
              employeeAmount: calc.longTermCare.employee,
              employerAmount: calc.longTermCare.employer,
            },
            {
              name: "고용보험",
              employeeRate: 0.9,
              employerRate: employeeType === "priority" ? 1.15 : employeeType === "under150" ? 1.35 : employeeType === "under1000" ? 1.55 : 1.75,
              employeeAmount: calc.employment.employee,
              employerAmount: calc.employment.employer,
            },
          ]
          setResults(calculatedResults)
          setTotals({
            employee: calculatedResults.reduce((sum, r) => sum + r.employeeAmount, 0),
            employer: calculatedResults.reduce((sum, r) => sum + r.employerAmount, 0),
          })
        }
        setCalculated(true)
        setIsCalculating(false) // 🔥 로딩 인터랙션 종료
      }, 600)
    }
  
    const handleReset = () => {
      setSalary("")
      setNonTaxable("")
      setEmployeeType(undefined)
      setAge("")
      setCalculated(false)
      setResults([])
      setTotals({ employee: 0, employer: 0 })
    }
  
    return (
      <div className="flex w-full max-w-5xl flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">급여 정보 입력</CardTitle>
            <CardDescription>월 급여액과 비과세 소득을 입력하세요</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-4">
              <Field className="min-w-0">
                <FieldLabel htmlFor="salary">월 급여액 (원)</FieldLabel>
                <div className="relative">
                  <Input
                    id="salary"
                    inputMode="numeric"
                    value={salary}
                    onChange={(e) => handleSalaryChange(e.target.value)}
                    className="pr-8 text-right"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">원</span>
                </div>
              </Field>
              <Field className="min-w-0">
                <FieldLabel htmlFor="nonTaxable">비과세 소득 (원)</FieldLabel>
                <div className="relative">
                  <Input
                    id="nonTaxable"
                    inputMode="numeric"
                    value={nonTaxable}
                    onChange={(e) => handleNonTaxableChange(e.target.value)}
                    className="pr-8 text-right"
                    placeholder="0"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">원</span>
                </div>
              </Field>
              <Field className="min-w-0">
                <FieldLabel htmlFor="employeeType">기업 규모</FieldLabel>
                <Select value={employeeType} onValueChange={setEmployeeType}>
                  <SelectTrigger id="employeeType">
                    <SelectValue placeholder="선택" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="priority">우선지원대상기업</SelectItem>
                    <SelectItem value="under150">일반 - 150인 미만</SelectItem>
                    <SelectItem value="under1000">일반 - 150~1000인 미만</SelectItem>
                    <SelectItem value="over1000">일반 - 1000인 이상</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field className="min-w-0">
                <FieldLabel htmlFor="age">만 연령</FieldLabel>
                <div className="relative">
                  <Input
                    id="age"
                    type="text"
                    inputMode="numeric"
                    value={age}
                    onChange={(e) => handleAgeChange(e.target.value)}
                    className="pr-8 text-right"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">세</span>
                </div>
              </Field>
            </FieldGroup>
  
            <div className="flex gap-3 pt-6">
              <Button 
                onClick={handleCalculate} 
                className="flex-1 transition-all duration-200" 
                size="lg"
                disabled={!isFormValid || isCalculating} // 🔥 4개 다 없으면 비활성화, 계산중일때도 비활성화
              >
                {isCalculating ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    계산 중...
                  </>
                ) : (
                  <>
                    <Calculator className="mr-2 h-5 w-5" />
                    계산하기
                  </>
                )}
              </Button>
              <Button onClick={handleReset} variant="outline" size="lg" disabled={isCalculating}>
                초기화
              </Button>
            </div>
          </CardContent>
        </Card>
  
        {/* 결과 화면 렌더링 (애니메이션 추가) */}
        {calculated && !isCalculating ? (
          <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-2 animate-in fade-in zoom-in-95 duration-500">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">근로자 부담분</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {results.map((item) => (
                    <div key={item.name} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                      <div>
                        <span className="font-medium">{item.name}</span>
                        <span className="ml-2 text-sm text-muted-foreground">({item.employeeRate}%)</span>
                      </div>
                      <span className="font-semibold tabular-nums">{formatNumber(item.employeeAmount)}원</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-3 border-t-2 border-border">
                    <span className="font-bold">합계</span>
                    <span className="text-xl font-bold text-primary tabular-nums">{formatNumber(totals.employee)}원</span>
                  </div>
                </div>
              </CardContent>
            </Card>
  
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">사업주 부담분</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {results.map((item) => (
                    <div key={item.name} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                      <div>
                        <span className="font-medium">{item.name}</span>
                        <span className="ml-2 text-sm text-muted-foreground">({item.employerRate}%)</span>
                      </div>
                      <span className="font-semibold tabular-nums">{formatNumber(item.employerAmount)}원</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-3 border-t-2 border-border">
                    <span className="font-bold">합계</span>
                    <span className="text-xl font-bold tabular-nums">{formatNumber(totals.employer)}원</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          // 초기 상태 또는 계산 중일 때 보여줄 빈 영역
          !isCalculating && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Calculator className="h-12 w-12 text-muted-foreground/30 mb-4" />
                <p className="text-muted-foreground">
                  급여 정보를 모두 입력하고<br />계산하기 버튼을 눌러주세요
                </p>
              </CardContent>
            </Card>
          )
        )}
  
        {/* 법적 근거 토글 (코드 생략 없이 유지) */}
        <Collapsible open={isLegalOpen} onOpenChange={setIsLegalOpen}>
          <Card>
            <CollapsibleTrigger className="w-full hover:bg-muted/30 transition-colors">
              <CardHeader className="flex flex-row items-center justify-between py-4">
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">법적 근거 및 계산 로직</span>
                </div>
                <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${isLegalOpen ? "rotate-180" : ""}`} />
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="pt-0">
                <div className="space-y-4 text-sm text-muted-foreground">
                  <div>
                    <h4 className="font-semibold text-foreground mb-1">국민연금법</h4>
                    <p>제88조에 따라 사업장가입자의 연금보험료는 기준소득월액의 9%이며, 사용자와 근로자가 각각 4.5%씩 부담합니다.</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground mb-1">국민건강보험법</h4>
                    <p>제69조에 따라 직장가입자의 보험료율은 보수월액의 7.09%이며, 사용자와 근로자가 각각 50%씩 부담합니다.</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground mb-1">노인장기요양보험법</h4>
                    <p>제8조에 따라 장기요양보험료는 건강보험료의 12.95%입니다.</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground mb-1">고용보험법</h4>
                    <p>제56조에 따라 실업급여 보험료율은 1.8%이며, 사용자와 근로자가 각각 50%씩 부담합니다. 고용안정·직업능력개발 보험료는 사업주가 전액 부담합니다.</p>
                  </div>
                </div>
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>
      </div>
    )
  }

// ==========================================
// INCOME TAX CALCULATOR COMPONENT
// ==========================================


function IncomeTaxCalculator() {
  const [monthlyGross, setMonthlyGross] = useState("")
  const [nonTaxable, setNonTaxable] = useState("")
  const [dependents, setDependents] = useState(1)
  const [children, setChildren] = useState(0)
  const [calculated, setCalculated] = useState(false)
  const [results, setResults] = useState({
    nationalTax: 0,
    localTax: 0,
    totalTax: 0,
  })

  const formatNumber = (value: string) => {
    const num = value.replace(/[^0-9]/g, "")
    return num.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
  }

  const parseNumber = (value: string) => {
    return parseInt(value.replace(/,/g, "")) || 0
  }

// 🔥 수정된 handleCalculate (덮어쓰기 하세요)
const handleCalculate = () => {
    const gross = parseNumber(monthlyGross)
    const nonTax = parseNumber(nonTaxable)
  
    // 엔진에서 진짜 세금 계산 함수 호출
    const taxResult = calculateIncomeTax({
      totalSalary: gross,
      nonTaxable: nonTax,
      dependents: dependents,
      children: children
    })
  
    setResults({
      nationalTax: taxResult.nationalTax,
      localTax: taxResult.localTax,
      totalTax: taxResult.nationalTax + taxResult.localTax,
    })
    setCalculated(true)
  }

  const handleReset = () => {
    setMonthlyGross("")
    setNonTaxable("")
    setDependents(1)
    setChildren(0)
    setCalculated(false)
    setResults({ nationalTax: 0, localTax: 0, totalTax: 0 })
  }

  return (
    <TooltipProvider>
      <div className="grid w-full max-w-6xl grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-primary" />
              급여 정보 입력
            </CardTitle>
            <CardDescription>
              월 급여와 공제 정보를 입력하세요
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label htmlFor="monthly-gross" className="text-base font-medium">
                  월 급여액 (세전)
                </Label>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p>기본급, 각종 수당을 포함한 월 총 급여액을 입력하세요.</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <div className="relative">
                <Input
                  id="monthly-gross"
                  type="text"
                  value={monthlyGross}
                  onChange={(e) => setMonthlyGross(formatNumber(e.target.value))}
                  className="text-lg pr-8 text-right"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">원</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label htmlFor="non-taxable" className="text-base font-medium">
                  비과세액 (선택)
                </Label>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p>식대(월 20만원), 자가운전보조금(월 20만원) 등 비과세 항목의 합계를 입력하세요.</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <div className="relative">
                <Input
                  id="non-taxable"
                  type="text"
                  value={nonTaxable}
                  onChange={(e) => setNonTaxable(formatNumber(e.target.value))}
                  className="pr-8 text-right"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">원</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label className="text-base font-medium">
                  부양가족 수 (본인 포함)
                </Label>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p>본인을 포함한 부양가족 수를 선택하세요. 배우자, 직계존비속 등이 포함됩니다.</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setDependents(Math.max(1, dependents - 1))}
                  disabled={dependents <= 1}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-12 text-center text-lg font-semibold">{dependents}명</span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setDependents(Math.min(11, dependents + 1))}
                  disabled={dependents >= 11}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label className="text-base font-medium">
                  20세 이하 자녀 수
                </Label>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p>기본공제대상 자녀 중 20세 이하(2006년 이후 출생) 자녀 수를 선택하세요.</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setChildren(Math.max(0, children - 1))}
                  disabled={children <= 0}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-12 text-center text-lg font-semibold">{children}명</span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setChildren(Math.min(10, children + 1))}
                  disabled={children >= 10}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button onClick={handleCalculate} className="flex-1" size="lg">
                <Calculator className="h-4 w-4 mr-2" />
                계산하기
              </Button>
              <Button onClick={handleReset} variant="outline" size="lg">
                초기화
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>계산 결과</CardTitle>
            <CardDescription>
              근로소득세 간이세액표 기준 예상 세액
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {calculated ? (
              <>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                    <div>
                      <p className="text-sm text-muted-foreground">근로소득세 (국세)</p>
                      <p className="text-xs text-muted-foreground mt-1">소득세법 제134조</p>
                    </div>
                    <p className="text-xl font-bold">
                      {results.nationalTax.toLocaleString()}원
                    </p>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                    <div>
                      <p className="text-sm text-muted-foreground">지방소득세 (10%)</p>
                      <p className="text-xs text-muted-foreground mt-1">지방세법 제103조의13</p>
                    </div>
                    <p className="text-xl font-bold">
                      {results.localTax.toLocaleString()}원
                    </p>
                  </div>

                  <div className="border-t-2 border-border" />

                  <div className="flex items-center justify-between p-5 rounded-lg bg-muted">
                    <div>
                      <p className="font-semibold text-foreground">합계 세액</p>
                      <p className="text-xs text-muted-foreground mt-1">월 원천징수 예상액</p>
                    </div>
                    <p className="text-2xl font-bold text-primary">
                      {results.totalTax.toLocaleString()}원
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border p-4 space-y-2 text-sm">
                  <p className="font-medium text-foreground mb-3">입력 정보 요약</p>
                  <div className="grid grid-cols-2 gap-2 text-muted-foreground">
                    <p>월 급여액:</p>
                    <p className="text-right text-foreground">{parseNumber(monthlyGross).toLocaleString()}원</p>
                    <p>비과세액:</p>
                    <p className="text-right text-foreground">{parseNumber(nonTaxable).toLocaleString()}원</p>
                    <p>과세 대상:</p>
                    <p className="text-right text-foreground">{(parseNumber(monthlyGross) - parseNumber(nonTaxable)).toLocaleString()}원</p>
                    <p>부양가족:</p>
                    <p className="text-right text-foreground">{dependents}명</p>
                    <p>20세 이하 자녀:</p>
                    <p className="text-right text-foreground">{children}명</p>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Calculator className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">
                  급여 정보를 입력하고<br />계산하기 버튼을 눌러주세요
                </p>
              </div>
            )}

            <Collapsible>
              <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg border p-4 text-sm font-medium hover:bg-muted/50">
                법적 근거 및 유의사항
                <ChevronDown className="h-4 w-4" />
              </CollapsibleTrigger>
              <CollapsibleContent className="px-4 pt-4 text-sm text-muted-foreground space-y-2">
                <p><strong>근거 법령:</strong> 소득세법 제134조(근로소득에 대한 원천징수시기 및 방법)</p>
                <p><strong>간이세액표:</strong> 국세청 고시 근로소득 간이세액표 (2026년 개정)</p>
                <p><strong>지방소득세:</strong> 지방세법 제103조의13 (소득세의 10%)</p>
                <p className="pt-2 text-xs">
                  ※ 본 계산기는 간이세액표 기준 예상 세액으로, 실제 원천징수액과 차이가 있을 수 있습니다.
                  정확한 세액은 국세청 간이세액표를 참고하시기 바랍니다.
                </p>
              </CollapsibleContent>
            </Collapsible>
          </CardContent>
        </Card>
      </div>
    </TooltipProvider>
  )
}

// ==========================================
// MAIN PAGE COMPONENT
// ==========================================

const tabInfo = {
  insurance: {
    title: "4대보험 계산기",
    description: "국민연금, 건강보험, 장기요양보험, 고용보험을 계산합니다",
    icon: Calculator,
  },
  "income-tax": {
    title: "근로소득세 계산기",
    description: "근로소득세와 지방소득세를 계산합니다",
    icon: Receipt,
  },
}

export default function CalculatorPage() {
  const [activeTab, setActiveTab] = useState("insurance")
  const currentTab = tabInfo[activeTab as keyof typeof tabInfo]

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({
        title: "로지스택 - " + currentTab.title,
        url: window.location.href,
      })
    } else {
      await navigator.clipboard.writeText(window.location.href)
      alert("링크가 복사되었습니다.")
    }
  }

  const handleDownload = () => {
    alert("PDF 다운로드 기능은 준비 중입니다.")
  }

  const handleReport = () => {
    alert("계산 오류 신고 기능은 준비 중입니다.")
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full flex-row">
        <AppSidebar activeTab={activeTab} onTabChange={setActiveTab} />
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <header className="flex shrink-0 flex-row items-center justify-between gap-4 border-b border-border bg-background px-6 py-4">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <currentTab.icon className="h-5 w-5 shrink-0 text-primary" />
                <h1 className="truncate text-xl font-bold">{currentTab.title}</h1>
              </div>
              <p className="truncate text-sm text-muted-foreground">{currentTab.description}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden md:inline-flex items-center rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
                최신 법령 적용: 2026-03-11
              </span>
              <Button variant="outline" size="sm" onClick={handleShare}>
                <Share2 className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">공유</span>
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownload}>
                <Download className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">PDF 저장</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={handleReport} className="text-muted-foreground">
                <MessageSquareWarning className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">오류 신고</span>
              </Button>
            </div>
          </header>

          <div className="min-h-0 flex-1 overflow-auto p-6">
            <div className="mx-auto w-full max-w-6xl">
              {/* 🔥 조건부 렌더링(파괴) 대신, 투명 망토(hidden) 방식으로 변경하여 데이터 유지 */}
              <div className={activeTab === "insurance" ? "block" : "hidden"}>
                <InsuranceCalculator />
              </div>
              <div className={activeTab === "income-tax" ? "block" : "hidden"}>
                <IncomeTaxCalculator />
              </div>
            </div>
          </div>
        </main>
      </div>
    </SidebarProvider>
  )
}