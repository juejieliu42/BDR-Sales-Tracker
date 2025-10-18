from datetime import date
from sqlalchemy import Column, Date, Float, Index, Integer, String, Text
from sqlalchemy.orm import validates

from database import Base


class Metric(Base):
    __tablename__ = 'metrics'

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String(128), nullable=False, index=True, default='')
    date = Column(Date, nullable=False, default=date.today, index=True)
    dials = Column(Integer, nullable=False, default=0)
    emails = Column(Integer, nullable=False, default=0)
    meetings = Column(Integer, nullable=False, default=0)  # legacy
    conversations = Column(Integer, nullable=False, default=0)
    qdcs = Column(Integer, nullable=False, default=0)
    sqos = Column(Integer, nullable=False, default=0)

    __table_args__ = (
        Index('idx_metrics_user_date', 'user_id', 'date'),
    )


class Account(Base):
    __tablename__ = 'accounts'

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String(128), nullable=False, index=True, default='')
    name = Column(String(255), nullable=False)
    domain = Column(String(255), nullable=True)
    erp_system = Column(String(255), nullable=True)
    contacts = Column(Text, nullable=True)
    last_touch = Column(Date, nullable=True)
    next_step = Column(Text, nullable=True)
    bucket = Column(String(50), nullable=True)
    notes = Column(Text, nullable=True)
    natb_need = Column(Text, nullable=True)
    natb_authority = Column(Text, nullable=True)
    natb_timeline = Column(Text, nullable=True)
    natb_budget = Column(Text, nullable=True)


class Commission(Base):
    __tablename__ = 'commissions'

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String(128), nullable=False, index=True, default='')
    month = Column(String(7), nullable=False)  # YYYY-MM for easy ordering
    base_salary = Column(Float, nullable=False)
    quota = Column(Integer, nullable=False)
    per_deal_up_to_quota = Column(Float, nullable=False)
    per_deal_above_quota = Column(Float, nullable=False)
    annual_target = Column(Float, nullable=False)
    deals_closed = Column(Integer, nullable=False, default=0)
    monthly_commission = Column(Float, nullable=False, default=0.0)
    ytd_commission = Column(Float, nullable=False, default=0.0)
    total_comp = Column(Float, nullable=False, default=0.0)

    @validates('month')
    def validate_month(self, _key, month: str):
        if month and len(month) == 7 and month[4] == '-':
            return month
        raise ValueError('month must be formatted as YYYY-MM')
