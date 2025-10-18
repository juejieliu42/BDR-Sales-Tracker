import csv
from io import StringIO
import os
from datetime import date, datetime, timedelta
from typing import List, Optional

import requests
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import func
from sqlalchemy.orm import Session

import models
import schemas
from database import SessionLocal, engine
from dotenv import load_dotenv
from cache import cache

load_dotenv()

models.Base.metadata.create_all(bind=engine)

_supabase_url = os.getenv('SUPABASE_URL')
if _supabase_url:
    SUPABASE_URL = _supabase_url.rstrip('/')
else:
    SUPABASE_URL = ''
SUPABASE_SERVICE_ROLE_KEY = os.getenv('SUPABASE_SERVICE_ROLE_KEY', '')
SUPABASE_TIMEOUT_SECONDS = float(os.getenv('SUPABASE_TIMEOUT_SECONDS', '5'))
DEFAULT_SUPABASE_URL = 'https://your-project.supabase.co'
DEFAULT_SUPABASE_SERVICE_ROLE_KEY = 'service-role-key'
SUPABASE_ENABLED = (
    bool(SUPABASE_URL)
    and bool(SUPABASE_SERVICE_ROLE_KEY)
    and SUPABASE_URL != DEFAULT_SUPABASE_URL
    and SUPABASE_SERVICE_ROLE_KEY != DEFAULT_SUPABASE_SERVICE_ROLE_KEY
)

app = FastAPI(title="BDR Sales Tracker API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


security = HTTPBearer(auto_error=SUPABASE_ENABLED)


def _ensure_supabase_config() -> None:
    if not SUPABASE_ENABLED:
        return
    if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Supabase authentication is not configured.",
        )


def _fetch_supabase_user(token: str) -> schemas.AuthenticatedUser:
    if not SUPABASE_ENABLED:
        return schemas.AuthenticatedUser(id='demo-user', email='demo@example.com', full_name='Demo User')
    _ensure_supabase_config()
    try:
        response = requests.get(
            f"{SUPABASE_URL}/auth/v1/user",
            headers={
                'Authorization': f'Bearer {token}',
                'apikey': SUPABASE_SERVICE_ROLE_KEY,
            },
            timeout=SUPABASE_TIMEOUT_SECONDS,
            verify=False,  # Disable SSL verification for local development
        )
    except requests.RequestException as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to verify authentication token.",
        ) from exc

    if response.status_code != status.HTTP_200_OK:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token.",
        )

    data = response.json()
    user_id = data.get('id')
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid Supabase user payload.")

    metadata = data.get('user_metadata') or {}
    user = schemas.AuthenticatedUser(
        id=str(user_id),
        email=data.get('email'),
        full_name=metadata.get('full_name') or metadata.get('name'),
    )
    print(f"[AUTH] User ID: {user.id} | Email: {user.email}")
    return user


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
) -> schemas.AuthenticatedUser:
    try:
        token = credentials.credentials if credentials else None
        if not SUPABASE_ENABLED:
            return _fetch_supabase_user(token or '')
        if not token:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing authentication token.")
        return _fetch_supabase_user(token)
    except Exception as e:
        print(f"ERROR in get_current_user: {type(e).__name__}: {e}")
        import traceback
        traceback.print_exc()
        raise


def _csv_response(filename: str, header: list[str], rows: list[list]) -> StreamingResponse:
    buffer = StringIO()
    writer = csv.writer(buffer)
    writer.writerow(header)
    writer.writerows(rows)
    buffer.seek(0)
    response = StreamingResponse(iter([buffer.getvalue()]), media_type="text/csv")
    response.headers["Content-Disposition"] = f'attachment; filename="{filename}"'
    return response


def _empty_metric_totals(label: str) -> schemas.MetricTotals:
    return schemas.MetricTotals(
        label=label,
        dials=0,
        emails=0,
        conversations=0,
        qdcs=0,
        sqos=0,
    )


def _aggregate_metrics(db: Session, start: date, end: date, label: str, user_id: str) -> schemas.MetricTotals:
    result = (
        db.query(
            func.coalesce(func.sum(models.Metric.dials), 0),
            func.coalesce(func.sum(models.Metric.emails), 0),
            func.coalesce(func.sum(models.Metric.conversations), 0),
            func.coalesce(func.sum(models.Metric.qdcs), 0),
            func.coalesce(func.sum(models.Metric.sqos), 0),
        )
        .filter(models.Metric.user_id == user_id)
        .filter(models.Metric.date.between(start, end))
        .one()
    )

    return schemas.MetricTotals(
        label=label,
        dials=result[0],
        emails=result[1],
        conversations=result[2],
        qdcs=result[3],
        sqos=result[4],
    )



def _metrics_totals(db: Session, start: date, end: date, user_id: str) -> dict:
    results = (
        db.query(
            func.coalesce(func.sum(models.Metric.dials), 0),
            func.coalesce(func.sum(models.Metric.conversations), 0),
            func.coalesce(func.sum(models.Metric.qdcs), 0),
            func.coalesce(func.sum(models.Metric.sqos), 0),
        )
        .filter(models.Metric.user_id == user_id)
        .filter(models.Metric.date.between(start, end))
        .one()
    )
    return {
        "dials": int(results[0] or 0),
        "conversations": int(results[1] or 0),
        "qdcs": int(results[2] or 0),
        "sqos": int(results[3] or 0),
    }


def _ensure_valid_range(start: date, end: date) -> int:
    days = (end - start).days + 1
    if days <= 0:
        raise HTTPException(status_code=400, detail="Invalid date range.")
    return days


def _safe_percent(numerator: int, denominator: int) -> float:
    if denominator == 0:
        return 0.0
    return round((numerator / denominator) * 100, 1)


def _build_analytics_block(db: Session, start: date, end: date, user_id: str) -> schemas.AnalyticsComparison:
    totals = _metrics_totals(db, start, end, user_id)
    days = _ensure_valid_range(start, end)
    averages = schemas.AnalyticsAverages(
        dials=round(totals["dials"] / days, 2) if days else 0.0,
        conversations=round(totals["conversations"] / days, 2) if days else 0.0,
        qdcs=round(totals["qdcs"] / days, 2) if days else 0.0,
        sqos=round(totals["sqos"] / days, 2) if days else 0.0,
    )
    conversions = schemas.AnalyticsConversions(
        dial_to_conversation=_safe_percent(totals["conversations"], totals["dials"]),
        conversation_to_qdc=_safe_percent(totals["qdcs"], totals["conversations"]),
        qdc_to_sqo=_safe_percent(totals["sqos"], totals["qdcs"]),
    )
    analytics_totals = {key: totals[key] for key in ("dials", "conversations", "qdcs", "sqos")}
    range_model = schemas.AnalyticsRange(start=start, end=end, days=days)
    return schemas.AnalyticsComparison(
        range=range_model,
        totals=schemas.AnalyticsTotals(**analytics_totals),
        averages=averages,
        conversions=conversions,
    )


def calculate_monthly_commission(deals_closed: int, quota: int, rate_quota: float, rate_over: float) -> float:
    if deals_closed <= quota:
        return deals_closed * rate_quota
    quota_commission = quota * rate_quota
    over_quota_deals = deals_closed - quota
    return quota_commission + over_quota_deals * rate_over


def parse_year_month(month_str: str) -> tuple[int, int]:
    try:
        dt = datetime.strptime(month_str, "%Y-%m")
        return dt.year, dt.month
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid month format. Use YYYY-MM.") from exc


def recompute_commissions_for_year(db: Session, user_id: str, year: int) -> None:
    records = (
        db.query(models.Commission)
        .filter(models.Commission.user_id == user_id)
        .filter(models.Commission.month.like(f"{year}-%"))
        .order_by(models.Commission.month)
        .all()
    )

    running_total = 0.0
    for record in records:
        record.monthly_commission = calculate_monthly_commission(
            deals_closed=record.deals_closed,
            quota=record.quota,
            rate_quota=record.per_deal_up_to_quota,
            rate_over=record.per_deal_above_quota,
        )
        running_total += record.monthly_commission
        record.ytd_commission = running_total
        record.total_comp = record.base_salary + record.ytd_commission

    db.commit()


@app.get("/metrics", response_model=List[schemas.MetricRead])
def list_metrics(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_user: schemas.AuthenticatedUser = Depends(get_current_user)):
    # Check cache first
    cache_key = f"metrics:{current_user.id}:{skip}:{limit}"
    cached_result = cache.get(cache_key)
    if cached_result is not None:
        return cached_result

    # Query database
    result = (
        db.query(models.Metric)
        .filter(models.Metric.user_id == current_user.id)
        .order_by(models.Metric.date.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    # Cache for 30 seconds
    cache.set(cache_key, result, ttl=30)
    return result





@app.get("/metrics/export")
def export_metrics(
    start: Optional[date] = None,
    end: Optional[date] = None,
    db: Session = Depends(get_db),
    current_user: schemas.AuthenticatedUser = Depends(get_current_user),
):
    query = db.query(models.Metric).filter(models.Metric.user_id == current_user.id)
    if start:
        query = query.filter(models.Metric.date >= start)
    if end:
        query = query.filter(models.Metric.date <= end)

    records = query.order_by(models.Metric.date).all()

    header = ["id", "date", "dials", "emails", "conversations", "qdcs", "sqos"]
    rows = [
        [
            metric.id,
            metric.date.isoformat(),
            metric.dials,
            metric.emails,
            metric.conversations,
            metric.qdcs,
            metric.sqos,
        ]
        for metric in records
    ]
    return _csv_response("metrics.csv", header, rows)

@app.post("/metrics", response_model=schemas.MetricRead, status_code=201)
def create_metric(metric: schemas.MetricCreate, db: Session = Depends(get_db), current_user: schemas.AuthenticatedUser = Depends(get_current_user)):
    db_metric = models.Metric(**metric.dict())
    db_metric.user_id = current_user.id
    db.add(db_metric)
    db.commit()
    db.refresh(db_metric)

    # Invalidate metrics cache
    cache.delete_pattern(f"metrics:{current_user.id}")
    cache.delete_pattern(f"metrics_summary:{current_user.id}")

    return db_metric


@app.put("/metrics/{metric_id}", response_model=schemas.MetricRead)
def update_metric(metric_id: int, metric: schemas.MetricUpdate, db: Session = Depends(get_db), current_user: schemas.AuthenticatedUser = Depends(get_current_user)):
    db_metric = (
        db.query(models.Metric)
        .filter(models.Metric.id == metric_id, models.Metric.user_id == current_user.id)
        .first()
    )
    if not db_metric:
        raise HTTPException(status_code=404, detail="Metric not found")

    for field, value in metric.dict(exclude_unset=True).items():
        setattr(db_metric, field, value)

    db.commit()
    db.refresh(db_metric)

    # Invalidate metrics cache
    cache.delete_pattern(f"metrics:{current_user.id}")
    cache.delete_pattern(f"metrics_summary:{current_user.id}")

    return db_metric


@app.delete("/metrics/{metric_id}", status_code=204)
def delete_metric(metric_id: int, db: Session = Depends(get_db), current_user: schemas.AuthenticatedUser = Depends(get_current_user)):
    deleted = (
        db.query(models.Metric)
        .filter(models.Metric.id == metric_id, models.Metric.user_id == current_user.id)
        .delete()
    )
    if not deleted:
        raise HTTPException(status_code=404, detail="Metric not found")
    db.commit()

    # Invalidate metrics cache
    cache.delete_pattern(f"metrics:{current_user.id}")
    cache.delete_pattern(f"metrics_summary:{current_user.id}")


@app.get("/today")
def get_today():
    """Return server's current date in ISO format"""
    return {"date": date.today().isoformat()}


@app.get("/metrics/summary", response_model=schemas.MetricsSummary)
def metrics_summary(db: Session = Depends(get_db), current_user: schemas.AuthenticatedUser = Depends(get_current_user)):
    # Check cache first
    today = date.today()
    cache_key = f"metrics_summary:{current_user.id}:{today.isoformat()}"
    cached_result = cache.get(cache_key)
    if cached_result is not None:
        return cached_result

    daily = _aggregate_metrics(db, today, today, label=today.strftime("%b %d"), user_id=current_user.id)

    weekly_start = today - timedelta(days=6)
    weekly = _aggregate_metrics(db, weekly_start, today, label=f"{weekly_start:%b %d} - {today:%b %d}", user_id=current_user.id)

    monthly_start = today.replace(day=1)
    monthly = _aggregate_metrics(db, monthly_start, today, label=today.strftime("%B %Y"), user_id=current_user.id)

    result = schemas.MetricsSummary(daily=daily, weekly=weekly, monthly=monthly)

    # Cache for 60 seconds
    cache.set(cache_key, result, ttl=60)
    return result



@app.get("/api/analytics/summary", response_model=schemas.AnalyticsSummaryResponse)
def analytics_summary(
    start: Optional[date] = None,
    end: Optional[date] = None,
    db: Session = Depends(get_db),
    current_user: schemas.AuthenticatedUser = Depends(get_current_user),
):
    if start is None or end is None:
        end = date.today()
        start = end - timedelta(days=29)
    if start > end:
        raise HTTPException(status_code=400, detail="start must be on or before end")

    current_block = _build_analytics_block(db, start, end, current_user.id)

    previous_end = start - timedelta(days=1)
    previous_start = previous_end - timedelta(days=current_block.range.days - 1)
    previous_block = _build_analytics_block(db, previous_start, previous_end, current_user.id)

    return schemas.AnalyticsSummaryResponse(
        range=current_block.range,
        totals=current_block.totals,
        averages=current_block.averages,
        conversions=current_block.conversions,
        previous=previous_block,
    )


@app.get("/api/analytics/trend", response_model=schemas.AnalyticsTrendResponse)
def analytics_trend(window: int = 30, db: Session = Depends(get_db), current_user: schemas.AuthenticatedUser = Depends(get_current_user)):
    if window <= 0:
        raise HTTPException(status_code=400, detail="window must be greater than zero")
    if window > 365:
        window = 365

    end = date.today()
    start = end - timedelta(days=window - 1)

    rows = (
        db.query(
            models.Metric.date,
            func.coalesce(func.sum(models.Metric.dials), 0),
            func.coalesce(func.sum(models.Metric.conversations), 0),
            func.coalesce(func.sum(models.Metric.qdcs), 0),
            func.coalesce(func.sum(models.Metric.sqos), 0),
        )
        .filter(models.Metric.user_id == current_user.id)
        .filter(models.Metric.date.between(start, end))
        .group_by(models.Metric.date)
        .all()
    )

    by_date = {
        row[0]: {
            "dials": int(row[1] or 0),
            "conversations": int(row[2] or 0),
            "qdcs": int(row[3] or 0),
            "sqos": int(row[4] or 0),
        }
        for row in rows
    }

    points = []
    for offset in range(window):
        current_day = start + timedelta(days=offset)
        day_data = by_date.get(
            current_day, {"dials": 0, "conversations": 0, "qdcs": 0, "sqos": 0}
        )
        points.append(
            schemas.AnalyticsTrendPoint(
                date=current_day,
                dials=day_data["dials"],
                conversations=day_data["conversations"],
                qdcs=day_data["qdcs"],
                sqos=day_data["sqos"],
            )
        )

    range_model = schemas.AnalyticsRange(start=start, end=end, days=window)
    return schemas.AnalyticsTrendResponse(range=range_model, points=points)


@app.get("/api/analytics/funnel", response_model=schemas.AnalyticsFunnelResponse)
def analytics_funnel(window: int = 30, db: Session = Depends(get_db), current_user: schemas.AuthenticatedUser = Depends(get_current_user)):
    if window <= 0:
        raise HTTPException(status_code=400, detail="window must be greater than zero")
    if window > 365:
        window = 365

    end = date.today()
    start = end - timedelta(days=window - 1)
    block = _build_analytics_block(db, start, end, current_user.id)

    stages = [
        schemas.AnalyticsFunnelStage(
            key="dials",
            label="Dials",
            value=block.totals.dials,
            conversion_to_next=block.conversions.dial_to_conversation,
        ),
        schemas.AnalyticsFunnelStage(
            key="conversations",
            label="Conversations",
            value=block.totals.conversations,
            conversion_to_next=block.conversions.conversation_to_qdc,
        ),
        schemas.AnalyticsFunnelStage(
            key="qdcs",
            label="QDCs",
            value=block.totals.qdcs,
            conversion_to_next=block.conversions.qdc_to_sqo,
        ),
        schemas.AnalyticsFunnelStage(
            key="sqos",
            label="SQOs",
            value=block.totals.sqos,
            conversion_to_next=None,
        ),
    ]

    return schemas.AnalyticsFunnelResponse(
        range=block.range,
        totals=block.totals,
        conversions=block.conversions,
        stages=stages,
    )


@app.get("/accounts", response_model=List[schemas.AccountRead])
def list_accounts(db: Session = Depends(get_db), current_user: schemas.AuthenticatedUser = Depends(get_current_user)):
    # Check cache first
    cache_key = f"accounts:{current_user.id}"
    cached_result = cache.get(cache_key)
    if cached_result is not None:
        return cached_result

    # Query database
    result = (
        db.query(models.Account)
        .filter(models.Account.user_id == current_user.id)
        .order_by(models.Account.name)
        .all()
    )

    # Cache for 60 seconds
    cache.set(cache_key, result, ttl=60)
    return result





@app.get("/accounts/export")
def export_accounts(db: Session = Depends(get_db), current_user: schemas.AuthenticatedUser = Depends(get_current_user)):
    records = (
        db.query(models.Account)
        .filter(models.Account.user_id == current_user.id)
        .order_by(models.Account.name)
        .all()
    )
    header = [
        "id",
        "name",
        "domain",
        "erp_system",
        "contacts",
        "last_touch",
        "next_step",
        "bucket",
        "notes",
        "need",
        "authority",
        "timeline",
        "budget",
    ]
    rows = [
        [
            account.id,
            account.name,
            account.domain or "",
            account.erp_system or "",
            account.contacts or "",
            account.last_touch.isoformat() if account.last_touch else "",
            account.next_step or "",
            account.bucket or "",
            account.notes or "",
            account.natb_need or "",
            account.natb_authority or "",
            account.natb_timeline or "",
            account.natb_budget or "",
        ]
        for account in records
    ]
    return _csv_response("accounts.csv", header, rows)

@app.post("/accounts", response_model=schemas.AccountRead, status_code=201)
def create_account(account: schemas.AccountCreate, db: Session = Depends(get_db), current_user: schemas.AuthenticatedUser = Depends(get_current_user)):
    db_account = models.Account(**account.dict())
    db_account.user_id = current_user.id
    db.add(db_account)
    db.commit()
    db.refresh(db_account)

    # Invalidate accounts cache
    cache.delete_pattern(f"accounts:{current_user.id}")

    return db_account


@app.put("/accounts/{account_id}", response_model=schemas.AccountRead)
def update_account(account_id: int, account: schemas.AccountUpdate, db: Session = Depends(get_db), current_user: schemas.AuthenticatedUser = Depends(get_current_user)):
    db_account = (
        db.query(models.Account)
        .filter(models.Account.id == account_id, models.Account.user_id == current_user.id)
        .first()
    )
    if not db_account:
        raise HTTPException(status_code=404, detail="Account not found")

    for field, value in account.dict(exclude_unset=True).items():
        setattr(db_account, field, value)

    db.commit()
    db.refresh(db_account)

    # Invalidate accounts cache
    cache.delete_pattern(f"accounts:{current_user.id}")

    return db_account


@app.delete("/accounts/{account_id}", status_code=204)
def delete_account(account_id: int, db: Session = Depends(get_db), current_user: schemas.AuthenticatedUser = Depends(get_current_user)):
    deleted = (
        db.query(models.Account)
        .filter(models.Account.id == account_id, models.Account.user_id == current_user.id)
        .delete()
    )
    if not deleted:
        raise HTTPException(status_code=404, detail="Account not found")
    db.commit()

    # Invalidate accounts cache
    cache.delete_pattern(f"accounts:{current_user.id}")


@app.get("/commissions", response_model=List[schemas.CommissionRead])
def list_commissions(db: Session = Depends(get_db), current_user: schemas.AuthenticatedUser = Depends(get_current_user)):
    # Check cache first
    cache_key = f"commissions:{current_user.id}"
    cached_result = cache.get(cache_key)
    if cached_result is not None:
        return cached_result

    # Query database
    result = (
        db.query(models.Commission)
        .filter(models.Commission.user_id == current_user.id)
        .order_by(models.Commission.month)
        .all()
    )

    # Cache for 60 seconds
    cache.set(cache_key, result, ttl=60)
    return result





@app.get("/commissions/export")
def export_commissions(db: Session = Depends(get_db), current_user: schemas.AuthenticatedUser = Depends(get_current_user)):
    records = (
        db.query(models.Commission)
        .filter(models.Commission.user_id == current_user.id)
        .order_by(models.Commission.month)
        .all()
    )
    header = [
        "id",
        "month",
        "base_salary",
        "quota",
        "per_deal_up_to_quota",
        "per_deal_above_quota",
        "annual_target",
        "deals_closed",
        "monthly_commission",
        "ytd_commission",
        "total_comp",
    ]
    rows = [
        [
            commission.id,
            commission.month,
            commission.base_salary,
            commission.quota,
            commission.per_deal_up_to_quota,
            commission.per_deal_above_quota,
            commission.annual_target,
            commission.deals_closed,
            commission.monthly_commission,
            commission.ytd_commission,
            commission.total_comp,
        ]
        for commission in records
    ]
    return _csv_response("commissions.csv", header, rows)

@app.post("/commissions", response_model=schemas.CommissionRead, status_code=201)
def create_commission(commission: schemas.CommissionCreate, db: Session = Depends(get_db), current_user: schemas.AuthenticatedUser = Depends(get_current_user)):
    year, _ = parse_year_month(commission.month)
    db_commission = models.Commission(**commission.dict())
    db_commission.user_id = current_user.id
    db.add(db_commission)
    db.flush()
    recompute_commissions_for_year(db, current_user.id, year)
    db.refresh(db_commission)

    # Invalidate commissions cache
    cache.delete_pattern(f"commissions:{current_user.id}")
    cache.delete_pattern(f"commissions_summary:{current_user.id}")

    return db_commission


@app.put("/commissions/{commission_id}", response_model=schemas.CommissionRead)
def update_commission(commission_id: int, commission: schemas.CommissionUpdate, db: Session = Depends(get_db), current_user: schemas.AuthenticatedUser = Depends(get_current_user)):
    db_commission = (
        db.query(models.Commission)
        .filter(models.Commission.id == commission_id, models.Commission.user_id == current_user.id)
        .first()
    )
    if not db_commission:
        raise HTTPException(status_code=404, detail="Commission record not found")

    current_month = db_commission.month
    for field, value in commission.dict(exclude_unset=True).items():
        setattr(db_commission, field, value)

    db.flush()
    year, _ = parse_year_month(db_commission.month)
    recompute_commissions_for_year(db, current_user.id, year)

    # if the month changed, recompute old month year too
    if commission.month and commission.month != current_month:
        old_year, _ = parse_year_month(current_month)
        if old_year != year:
            recompute_commissions_for_year(db, current_user.id, old_year)
        else:
            # ensure month ordering recalc when month changed within same year
            recompute_commissions_for_year(db, current_user.id, year)

    db.refresh(db_commission)

    # Invalidate commissions cache
    cache.delete_pattern(f"commissions:{current_user.id}")
    cache.delete_pattern(f"commissions_summary:{current_user.id}")

    return db_commission


@app.delete("/commissions/{commission_id}", status_code=204)
def delete_commission(commission_id: int, db: Session = Depends(get_db), current_user: schemas.AuthenticatedUser = Depends(get_current_user)):
    db_commission = (
        db.query(models.Commission)
        .filter(models.Commission.id == commission_id, models.Commission.user_id == current_user.id)
        .first()
    )
    if not db_commission:
        raise HTTPException(status_code=404, detail="Commission record not found")

    year, _ = parse_year_month(db_commission.month)
    db.delete(db_commission)
    db.flush()
    recompute_commissions_for_year(db, current_user.id, year)

    # Invalidate commissions cache
    cache.delete_pattern(f"commissions:{current_user.id}")
    cache.delete_pattern(f"commissions_summary:{current_user.id}")


@app.get("/commissions/summary", response_model=schemas.CommissionSummary)
def commission_summary(db: Session = Depends(get_db), current_user: schemas.AuthenticatedUser = Depends(get_current_user)):
    # Check cache first
    cache_key = f"commissions_summary:{current_user.id}"
    cached_result = cache.get(cache_key)
    if cached_result is not None:
        return cached_result

    records = (
        db.query(models.Commission)
        .filter(models.Commission.user_id == current_user.id)
        .order_by(models.Commission.month)
        .all()
    )
    if not records:
        result = schemas.CommissionSummary(
            base_salary=0.0,
            annual_target=0.0,
            ytd_commission=0.0,
            total_comp=0.0,
            latest_monthly_commission=0.0,
            deals_closed_ytd=0,
            progress_to_target=0.0,
        )
        # Cache empty result for 30 seconds
        cache.set(cache_key, result, ttl=30)
        return result

    latest = records[-1]
    summary_year, _ = parse_year_month(latest.month)
    year_records = [r for r in records if r.month.startswith(f"{summary_year}-")]

    deals_closed_ytd = sum(r.deals_closed for r in year_records)
    ytd_commission = sum(r.monthly_commission for r in year_records)
    base_salary = latest.base_salary
    annual_target = latest.annual_target
    total_comp = base_salary + ytd_commission
    progress = (ytd_commission / annual_target) if annual_target else 0.0

    result = schemas.CommissionSummary(
        base_salary=base_salary,
        annual_target=annual_target,
        ytd_commission=ytd_commission,
        total_comp=total_comp,
        latest_monthly_commission=latest.monthly_commission,
        deals_closed_ytd=deals_closed_ytd,
        progress_to_target=progress,
    )

    # Cache for 60 seconds
    cache.set(cache_key, result, ttl=60)
    return result

