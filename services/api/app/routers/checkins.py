import uuid
from datetime import datetime, date, timedelta, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import select
from pydantic import BaseModel, Field, ConfigDict

from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.checkin import DailyCheckIn
from app.models.user import User

router = APIRouter(prefix="/v1/checkins", tags=["Daily Symptom & Vitality Check-In"])


class CheckInCreate(BaseModel):
    checkin_date: Optional[date] = None
    energy_score: int = Field(..., ge=1, le=5)
    sleep_score: int = Field(..., ge=1, le=5)
    digestion_score: int = Field(..., ge=1, le=5)
    stress_score: int = Field(..., ge=1, le=5)
    symptoms: List[str] = Field(default_factory=list)
    notes: Optional[str] = None


class CheckInResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    checkin_date: date
    energy_score: int
    sleep_score: int
    digestion_score: int
    stress_score: int
    symptoms: List[str]
    notes: Optional[str] = None
    tcm_insight: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class CheckInSummaryResponse(BaseModel):
    logs: List[CheckInResponse]
    streak_days: int
    avg_energy: float
    avg_sleep: float
    avg_digestion: float
    avg_stress: float
    latest_insight: str


def generate_integrative_checkin_insight(
    energy: int,
    sleep: int,
    digestion: int,
    stress: int,
    symptoms: List[str],
    locale: str = "en",
) -> str:
    """Synthesize real-time Functional Medicine + TCM interpretation localized to en, fr, or ar."""
    lower_syms = " ".join(s.lower() for s in symptoms)
    insights = []

    if locale == "fr":
        if sleep <= 2 or "3am" in lower_syms or "insomnia" in lower_syms or "réveil" in lower_syms or "sommeil" in lower_syms:
            insights.append(
                "Cortisol nocturne / Qi du Foie : un sommeil agité ou un réveil précoce vers 1h–3h reflète souvent une chute glycémique nocturne ou un vide de Sang du Foie. Privilégiez un dîner protéiné équilibré et des aliments riches en magnésium."
            )
        if digestion <= 2 or "bloat" in lower_syms or "reflux" in lower_syms or "ballonnement" in lower_syms:
            insights.append(
                "Transformation digestive (Qi de la Rate) : une digestion lente ou des ballonnements après les repas évoquent une faiblesse enzymatique ou de l'Humidité-Rate en MTC. Favorisez les plats chauds cuits et une infusion au gingembre."
            )
        if energy <= 2 or "fatigue" in lower_syms or "cold" in lower_syms or "froid" in lower_syms:
            insights.append(
                "Vitalité mitochondriale et Yang des Reins : une fatigue matinale marquée avec extrémités froides peut accompagner des réserves de ferritine basses ou une conversion thyroïdienne lente. Exposez-vous à la lumière naturelle le matin."
            )
        if stress <= 2 or "anxiety" in lower_syms or "headache" in lower_syms or "anxiété" in lower_syms:
            insights.append(
                "Tonus vagal & apaisement du Shen : une surcharge sympathique freine la circulation fluide du Qi. Pratiquez la respiration lente 4-7-8 ou une pression douce sur PC-6 (Neiguan)."
            )
        if not insights:
            if energy >= 4 and sleep >= 4 and digestion >= 4:
                insights.append(
                    "Équilibre optimal (Ping He) : votre rythme circadien, la fonction digestive Rate/Estomac et votre résilience autonome sont alignés aujourd'hui."
                )
            else:
                insights.append(
                    "Équilibre modéré : maintenez une glycémie stable avec protéines et fibres dès le petit-déjeuner et accordez-vous 15 minutes de marche douce."
                )
        return " ".join(insights)

    if locale == "ar":
        if sleep <= 2 or "3am" in lower_syms or "insomnia" in lower_syms or "أرق" in lower_syms:
            insights.append(
                "الكورتيزول الليلي وتدفق تشي الكبد: اضطراب النوم أو الاستيقاظ بين 1 و3 فجراً يرتبط غالباً بهبوط السكر الليلي أو ضعف دم الكبد. احرص على وجبة عشاء متوازنة بالبروتين والمغنيسيوم."
            )
        if digestion <= 2 or "bloat" in lower_syms or "reflux" in lower_syms or "انتفاخ" in lower_syms:
            insights.append(
                "التحول الهضمي (تشي الطحال): الانتفاخ بعد الأكل يشير إلى بطء الهضم أو رطوبة الطحال. يفضل تناول وجبات دافئة مطبوخة وشاي الزنجبيل قبل الغداء."
            )
        if energy <= 2 or "fatigue" in lower_syms or "cold" in lower_syms or "إرهاق" in lower_syms:
            insights.append(
                "حيوية الميتوكوندريا ويانغ الكلى: الإرهاق الصباحي وبرودة الأطراف قد يرتبطان بانخفاض الفيريتين أو بطء الغدة الدرقية. التعرض لضوء الصباح يدعم طاقة الخلية."
            )
        if stress <= 2 or "anxiety" in lower_syms or "headache" in lower_syms or "قلق" in lower_syms:
            insights.append(
                "العصب الحائر وتهدئة الروح (Shen): التوتر المرتفع يعيق انسياب الطاقة. جرب التنفس العميق 4-7-8 لتهدئة الجهاز العصبي."
            )
        if not insights:
            if energy >= 4 and sleep >= 4 and digestion >= 4:
                insights.append(
                    "توازن مثالي (Ping He): إيقاعك اليومي والهضم واستقرار الجهاز العصبي في حالة انسجام ممتازة اليوم."
                )
            else:
                insights.append(
                    "توازن معتدل: حافظ على استقرار سكر الدم بوجبة إفطار غنية بالبروتين والألياف مع مشي خفيف لمدة 15 دقيقة."
                )
        return " ".join(insights)

    if sleep <= 2 or "3am" in lower_syms or "insomnia" in lower_syms:
        insights.append(
            "Nocturnal cortisol / Liver Qi reflection: Restless sleep or early-morning waking often aligns with nocturnal glucose dips or Liver Blood deficiency (1am–3am meridian). Prioritize balanced evening protein and magnesium-rich foods."
        )
    if digestion <= 2 or "bloat" in lower_syms or "reflux" in lower_syms:
        insights.append(
            "Digestive Transformation (Spleen Qi): Post-meal bloating or sluggish digestion suggests suboptimal stomach acid/enzymatic output or TCM Spleen Qi dampness. Favor warm cooked meals and fresh ginger infusion before lunch."
        )
    if energy <= 2 or "fatigue" in lower_syms or "cold" in lower_syms:
        insights.append(
            "Mitochondrial & Kidney Yang vitality: Low morning energy and cold extremities often correlate with subclinical iron/ferritin depletion or sluggish thyroid conversion. Gentle morning sunlight within 30 minutes of waking supports circadian ATP output."
        )
    if stress <= 2 or "anxiety" in lower_syms or "headache" in lower_syms:
        insights.append(
            "Vagal tone & Shen calming: Elevated sympathetic load tightens smooth Qi circulation. Try 4-7-8 diaphragmatic breathing or gentle PC-6 (Inner Gate) acupressure."
        )

    if not insights:
        if energy >= 4 and sleep >= 4 and digestion >= 4:
            insights.append(
                "Optimal Balance (Ping He): Your circadian rhythm, Spleen transformation, and autonomic resilience are aligned today. Maintain steady hydration and whole-food mineral diversity."
            )
        else:
            insights.append(
                "Moderate equilibrium: Keep blood sugar steady with fiber + protein at breakfast and aim for 15 minutes of gentle movement to encourage smooth Qi circulation."
            )

    return " ".join(insights)


@router.get("", response_model=CheckInSummaryResponse)
def list_checkins(
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Fetch recent daily check-ins along with averages and personalized insights."""
    user = db.execute(select(User).where(User.id == user_id)).scalar_one_or_none()
    locale = (user.locale if user else "en") or "en"
    stmt = (
        select(DailyCheckIn)
        .where(DailyCheckIn.user_id == user_id)
        .order_by(DailyCheckIn.checkin_date.desc(), DailyCheckIn.created_at.desc())
        .limit(settings.MAX_CHECKINS_FETCH)
    )
    rows = db.execute(stmt).scalars().all()

    if not rows:
        empty_msg = {
            "fr": "Enregistrez votre premier bilan quotidien pour relier énergie, sommeil, digestion et rythmes MTC.",
            "ar": "سجل فحصك اليومي الأول لربط مستويات الطاقة والنوم والهضم بإيقاعات الطب الصيني التقليدي.",
        }.get(
            locale,
            "Log your first daily check-in to start correlating energy, sleep, digestion, and TCM rhythms.",
        )
        return CheckInSummaryResponse(
            logs=[],
            streak_days=0,
            avg_energy=0.0,
            avg_sleep=0.0,
            avg_digestion=0.0,
            avg_stress=0.0,
            latest_insight=empty_msg,
        )

    n = len(rows)
    avg_energy = round(sum(r.energy_score for r in rows) / n, 1)
    avg_sleep = round(sum(r.sleep_score for r in rows) / n, 1)
    avg_digestion = round(sum(r.digestion_score for r in rows) / n, 1)
    avg_stress = round(sum(r.stress_score for r in rows) / n, 1)

    # Calculate consecutive days streak ending today or yesterday
    unique_dates = sorted({r.checkin_date for r in rows}, reverse=True)
    streak = 0
    cursor = date.today()
    if unique_dates and unique_dates[0] == cursor - timedelta(days=1):
        cursor = cursor - timedelta(days=1)
    for d in unique_dates:
        if d == cursor:
            streak += 1
            cursor -= timedelta(days=1)
        else:
            break

    latest = rows[0]
    return CheckInSummaryResponse(
        logs=[CheckInResponse.model_validate(r) for r in rows],
        streak_days=streak,
        avg_energy=avg_energy,
        avg_sleep=avg_sleep,
        avg_digestion=avg_digestion,
        avg_stress=avg_stress,
        latest_insight=latest.tcm_insight
        or generate_integrative_checkin_insight(
            latest.energy_score,
            latest.sleep_score,
            latest.digestion_score,
            latest.stress_score,
            latest.symptoms or [],
            locale=locale,
        ),
    )


@router.post("", response_model=CheckInResponse, status_code=status.HTTP_201_CREATED)
def upsert_daily_checkin(
    body: CheckInCreate,
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """Log or update today's check-in metrics and generate an integrative insight."""
    target_date = body.checkin_date or date.today()
    if target_date > date.today():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Cannot log a symptom check-in for a future date.",
        )
    user = db.execute(select(User).where(User.id == user_id)).scalar_one_or_none()
    locale = (user.locale if user else "en") or "en"
    insight = generate_integrative_checkin_insight(
        body.energy_score,
        body.sleep_score,
        body.digestion_score,
        body.stress_score,
        body.symptoms,
        locale=locale,
    )

    existing = db.execute(
        select(DailyCheckIn).where(
            DailyCheckIn.user_id == user_id,
            DailyCheckIn.checkin_date == target_date,
        )
    ).scalar_one_or_none()

    if existing:
        existing.energy_score = body.energy_score
        existing.sleep_score = body.sleep_score
        existing.digestion_score = body.digestion_score
        existing.stress_score = body.stress_score
        existing.symptoms = body.symptoms
        existing.notes = body.notes
        existing.tcm_insight = insight
        db.commit()
        db.refresh(existing)
        return CheckInResponse.model_validate(existing)

    entry = DailyCheckIn(
        id=uuid.uuid4(),
        user_id=user_id,
        checkin_date=target_date,
        energy_score=body.energy_score,
        sleep_score=body.sleep_score,
        digestion_score=body.digestion_score,
        stress_score=body.stress_score,
        symptoms=body.symptoms,
        notes=body.notes,
        tcm_insight=insight,
        created_at=datetime.now(timezone.utc),
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return CheckInResponse.model_validate(entry)
