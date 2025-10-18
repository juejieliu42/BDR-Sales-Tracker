
from datetime import date, datetime
from typing import List, Optional
import re

from pydantic import BaseModel, Field, validator


class AuthenticatedUser(BaseModel):
    id: str
    email: Optional[str] = None
    full_name: Optional[str] = None


class MetricBase(BaseModel):
    date: date
    dials: int = 0
    emails: int = 0
    conversations: int = 0
    qdcs: int = 0
    sqos: int = 0


class MetricCreate(MetricBase):
    pass


class MetricUpdate(BaseModel):
    date: Optional[date]
    dials: Optional[int]
    emails: Optional[int]
    conversations: Optional[int]
    qdcs: Optional[int]
    sqos: Optional[int]


class MetricRead(MetricBase):
    id: int
    user_id: str

    class Config:
        orm_mode = True


class MetricTotals(BaseModel):
    label: str
    dials: int
    emails: int
    conversations: int
    qdcs: int
    sqos: int


class MetricsSummary(BaseModel):
    daily: MetricTotals
    weekly: MetricTotals
    monthly: MetricTotals


class AccountBase(BaseModel):
    name: str
    domain: Optional[str] = None
    erp_system: Optional[str] = None
    contacts: Optional[str] = None
    last_touch: Optional[date] = None
    next_step: Optional[str] = None
    bucket: Optional[str] = None
    notes: Optional[str] = None
    natb_need: Optional[str] = None
    natb_authority: Optional[str] = None
    natb_timeline: Optional[str] = None
    natb_budget: Optional[str] = None


class AccountCreate(AccountBase):
    pass


class AccountUpdate(BaseModel):
    name: Optional[str]
    domain: Optional[str]
    erp_system: Optional[str]
    contacts: Optional[str]
    last_touch: Optional[date]
    next_step: Optional[str]
    bucket: Optional[str]
    notes: Optional[str]
    natb_need: Optional[str]
    natb_authority: Optional[str]
    natb_timeline: Optional[str]
    natb_budget: Optional[str]


class AccountRead(AccountBase):
    id: int
    user_id: str

    class Config:
        orm_mode = True


class CommissionBase(BaseModel):
    month: str = Field(..., pattern=r'^\d{4}-\d{2}$')
    base_salary: float
    quota: int
    per_deal_up_to_quota: float
    per_deal_above_quota: float
    annual_target: float
    deals_closed: int

    @validator('month', pre=True)
    def normalize_month(cls, value: str) -> str:
        if value is None:
            raise ValueError('month must be formatted as YYYY-MM')
        value = value.strip() if isinstance(value, str) else str(value)
        if re.fullmatch(r'^\d{4}-\d{2}$', value):
            return value
        for fmt in ('%Y-%m-%d', '%Y/%m/%d', '%Y/%m', '%Y.%m'):
            try:
                return datetime.strptime(value, fmt).strftime('%Y-%m')
            except ValueError:
                continue
        raise ValueError('month must be formatted as YYYY-MM')


class CommissionCreate(CommissionBase):
    pass


class CommissionUpdate(BaseModel):
    month: Optional[str] = Field(None, pattern=r'^\d{4}-\d{2}$')
    base_salary: Optional[float]
    quota: Optional[int]
    per_deal_up_to_quota: Optional[float]
    per_deal_above_quota: Optional[float]
    annual_target: Optional[float]
    deals_closed: Optional[int]

    @validator('month', pre=True, always=True)
    def normalize_month(cls, value):
        if value is None:
            return value
        return CommissionBase.normalize_month(value)


class CommissionRead(CommissionBase):
    id: int
    user_id: str
    monthly_commission: float
    ytd_commission: float
    total_comp: float

    class Config:
        orm_mode = True


class CommissionSummary(BaseModel):
    base_salary: float
    annual_target: float
    ytd_commission: float
    total_comp: float
    latest_monthly_commission: float
    deals_closed_ytd: int
    progress_to_target: float

class AnalyticsTotals(BaseModel):
    dials: int
    conversations: int
    qdcs: int
    sqos: int


class AnalyticsAverages(BaseModel):
    dials: float
    conversations: float
    qdcs: float
    sqos: float


class AnalyticsConversions(BaseModel):
    dial_to_conversation: float
    conversation_to_qdc: float
    qdc_to_sqo: float


class AnalyticsRange(BaseModel):
    start: date
    end: date
    days: int


class AnalyticsComparison(BaseModel):
    range: AnalyticsRange
    totals: AnalyticsTotals
    averages: AnalyticsAverages
    conversions: AnalyticsConversions


class AnalyticsSummaryResponse(BaseModel):
    range: AnalyticsRange
    totals: AnalyticsTotals
    averages: AnalyticsAverages
    conversions: AnalyticsConversions
    previous: AnalyticsComparison


class AnalyticsTrendPoint(BaseModel):
    date: date
    dials: int
    conversations: int
    qdcs: int
    sqos: int


class AnalyticsTrendResponse(BaseModel):
    range: AnalyticsRange
    points: List[AnalyticsTrendPoint]


class AnalyticsFunnelStage(BaseModel):
    key: str
    label: str
    value: int
    conversion_to_next: Optional[float]


class AnalyticsFunnelResponse(BaseModel):
    range: AnalyticsRange
    totals: AnalyticsTotals
    conversions: AnalyticsConversions
    stages: List[AnalyticsFunnelStage]
