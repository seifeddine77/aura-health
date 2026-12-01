import logging
import re
from typing import Optional, Dict, Any, List, Tuple
from app.schemas.lab import (
    MarkerStatus,
    ExtractedBiomarker,
    LabExtractionOutput,
    ManualMarkerInput,
)
from app.core.config import settings

logger = logging.getLogger("aurahealth.biomarkers")

# Expanded canonical biomarker registry with conventional AND functional optimal ranges
CANONICAL_MARKERS: Dict[str, Dict[str, Any]] = {
    "FERRITIN": {
        "name": "Ferritin (Iron Reserve)",
        "unit": "ng/mL",
        "aliases": ["ferritin", "ferritine"],
        "standard_range": {"female": (20.0, 200.0), "male": (30.0, 400.0), "all": (20.0, 200.0)},
        "functional_optimal": (50.0, 100.0),
        "explanation": "Intracellular iron reserve required for mitochondrial ATP production, oxygenation, and thyroid peroxidase activity.",
    },
    "TSH": {
        "name": "Thyroid Stimulating Hormone (TSH)",
        "unit": "mIU/L",
        "aliases": ["tsh", "thyroid stimulating hormone", "thyrotropin"],
        "standard_range": {"all": (0.45, 4.5)},
        "functional_optimal": (1.0, 2.5),
        "explanation": "Pituitary signal regulating thyroid output; values >2.5 mIU/L may indicate early subclinical slowing.",
    },
    "FREE_T3": {
        "name": "Free Triiodothyronine (Free T3)",
        "unit": "pg/mL",
        "aliases": ["free t3", "ft3", "t3 libre"],
        "standard_range": {"all": (2.3, 4.2)},
        "functional_optimal": (3.2, 4.0),
        "explanation": "Metabolically active thyroid hormone directly driving mitochondrial thermogenesis and cellular alertness.",
    },
    "FREE_T4": {
        "name": "Free Thyroxine (Free T4)",
        "unit": "ng/dL",
        "aliases": ["free t4", "ft4", "t4 libre"],
        "standard_range": {"all": (0.8, 1.8)},
        "functional_optimal": (1.1, 1.5),
        "explanation": "Primary thyroid storage hormone converted in liver and kidney tissues to active T3.",
    },
    "VIT_D_25OH": {
        "name": "Vitamin D (25-OH)",
        "unit": "ng/mL",
        "aliases": ["vitamin d", "vit d", "25-oh", "25(oh)d", "cholecalciferol"],
        "standard_range": {"all": (30.0, 100.0)},
        "functional_optimal": (50.0, 80.0),
        "explanation": "Secosteroid immune regulator vital for mucosal resilience, bone density, and neurotransmitter synthesis.",
    },
    "B12": {
        "name": "Vitamin B12 (Cobalamin)",
        "unit": "pg/mL",
        "aliases": ["vitamin b12", "vit b12", "b12", "cobalamin"],
        "standard_range": {"all": (200.0, 900.0)},
        "functional_optimal": (550.0, 850.0),
        "explanation": "Methylation cofactor crucial for myelin maintenance, DNA replication, and red blood cell maturation.",
    },
    "HBA1C": {
        "name": "Hemoglobin A1c",
        "unit": "%",
        "aliases": ["hba1c", "a1c", "glycated hemoglobin"],
        "standard_range": {"all": (4.0, 5.6)},
        "functional_optimal": (4.8, 5.2),
        "explanation": "90-day glycemic average reflecting long-term glucose regulation and glycation stress.",
    },
    "FASTING_GLUCOSE": {
        "name": "Fasting Blood Glucose",
        "unit": "mg/dL",
        "aliases": ["glucose", "fasting glucose", "blood sugar", "glycemie"],
        "standard_range": {"all": (65.0, 99.0)},
        "functional_optimal": (75.0, 88.0),
        "explanation": "Baseline circulating sugar reflecting hepatic glucose output and insulin sensitivity.",
    },
    "FASTING_INSULIN": {
        "name": "Fasting Insulin",
        "unit": "uIU/mL",
        "aliases": ["insulin", "fasting insulin", "insuline"],
        "standard_range": {"all": (2.6, 24.9)},
        "functional_optimal": (2.5, 6.0),
        "explanation": "Earliest metabolic sentinel rising years before glucose elevates; optimal values reflect clean metabolic flexibility.",
    },
    "HEMOGLOBIN": {
        "name": "Hemoglobin",
        "unit": "g/dL",
        "aliases": ["hemoglobin", "hemoglobine", "hgb"],
        "standard_range": {"female": (12.0, 15.5), "male": (13.5, 17.5), "all": (12.0, 16.5)},
        "functional_optimal": (13.2, 15.0),
        "explanation": "Oxygen-transporting protein inside red blood cells.",
    },
    "CRP_HS": {
        "name": "hs-CRP (Systemic Inflammation)",
        "unit": "mg/L",
        "aliases": ["hs-crp", "hscrp", "crp", "c-reactive protein"],
        "standard_range": {"all": (0.0, 3.0)},
        "functional_optimal": (0.0, 0.8),
        "explanation": "Hepatic acute-phase marker tracking subclinical systemic and endothelial inflammation.",
    },
    "MAGNESIUM_RBC": {
        "name": "RBC Magnesium",
        "unit": "mg/dL",
        "aliases": ["magnesium", "rbc magnesium", "mg"],
        "standard_range": {"all": (4.2, 6.8)},
        "functional_optimal": (5.6, 6.5),
        "explanation": "Intracellular magnesium pool supporting 300+ enzymatic reactions, GABA relaxation, and deep delta sleep.",
    },
    "CHOL_TOTAL": {
        "name": "Total Cholesterol",
        "unit": "mg/dL",
        "aliases": ["total cholesterol", "cholesterol total", "total chol"],
        "standard_range": {"all": (125.0, 200.0)},
        "functional_optimal": (150.0, 195.0),
        "explanation": "Combined circulating lipoproteins; must always be evaluated alongside HDL, Triglycerides, and ApoB.",
    },
    "CHOL_HDL": {
        "name": "HDL (Protective Cholesterol)",
        "unit": "mg/dL",
        "aliases": ["hdl", "hdl cholesterol", "hdl-c"],
        "standard_range": {"all": (40.0, 100.0)},
        "functional_optimal": (55.0, 85.0),
        "explanation": "Reverse-cholesterol transport lipoprotein supporting vascular clearance.",
    },
    "CHOL_LDL": {
        "name": "LDL Cholesterol",
        "unit": "mg/dL",
        "aliases": ["ldl", "ldl cholesterol", "ldl-c"],
        "standard_range": {"all": (0.0, 100.0)},
        "functional_optimal": (50.0, 90.0),
        "explanation": "Primary atherogenic cholesterol transporter when oxidized or in high particle counts.",
    },
    "TRIGLYCERIDES": {
        "name": "Triglycerides",
        "unit": "mg/dL",
        "aliases": ["triglycerides", "trig", "tg"],
        "standard_range": {"all": (0.0, 150.0)},
        "functional_optimal": (45.0, 90.0),
        "explanation": "Blood lipid carriers highly responsive to refined carbohydrate load, insulin signaling, and omega-3 intake.",
    },
}


def get_functional_bounds(marker_code: str) -> Tuple[Optional[float], Optional[float]]:
    spec = CANONICAL_MARKERS.get(marker_code.upper())
    if spec and "functional_optimal" in spec:
        return spec["functional_optimal"]
    return (None, None)


def normalize_marker_status(
    value: Optional[float],
    ref_low: Optional[float],
    ref_high: Optional[float],
) -> MarkerStatus:
    """Classify biomarker value as low, normal, or high according to clinical reference intervals."""
    if value is None:
        return "unknown"
    if ref_low is not None and value < ref_low:
        return "low"
    if ref_high is not None and value > ref_high:
        return "high"
    return "normal"


def parse_markers_from_text(text: str, user_sex: str = "female") -> List[ExtractedBiomarker]:
    """Parse real biomarker values from raw pasted lab text or extracted document strings."""
    found: List[ExtractedBiomarker] = []
    seen_codes = set()
    lines_or_segments = re.split(r"[\n,;]+", text)

    for seg in lines_or_segments:
        seg_clean = seg.strip()
        if not seg_clean:
            continue
        low_seg = seg_clean.lower()

        for code, spec in CANONICAL_MARKERS.items():
            if code in seen_codes:
                continue
            matched_alias = None
            for alias in sorted(spec["aliases"], key=len, reverse=True):
                if re.search(rf"\b{re.escape(alias)}\b", low_seg):
                    matched_alias = alias
                    break
            if not matched_alias:
                continue

            # Extract first float after alias
            idx = low_seg.find(matched_alias)
            after = seg_clean[idx + len(matched_alias) :]
            num_match = re.search(r"[:=\s]*(-?\d+(?:\.\d+)?)", after)
            if not num_match:
                num_match = re.search(r"(-?\d+(?:\.\d+)?)", seg_clean)
            if not num_match:
                continue

            val = float(num_match.group(1))
            std_ranges = spec["standard_range"]
            ref_low, ref_high = std_ranges.get(user_sex, std_ranges.get("all", (None, None)))
            func_low, func_high = spec.get("functional_optimal", (None, None))
            status = normalize_marker_status(val, ref_low, ref_high)

            seen_codes.add(code)
            found.append(
                ExtractedBiomarker(
                    marker_code=code,
                    marker_name=spec["name"],
                    value=val,
                    unit=spec["unit"],
                    ref_low=ref_low,
                    ref_high=ref_high,
                    functional_low=func_low,
                    functional_high=func_high,
                    status=status,
                    explanation=spec["explanation"],
                )
            )
            break

    return found


def summarize_biomarker_status(biomarkers: List[Any], locale: str = "en") -> str:
    """Compute a cohesive plain-language panel summary localized to en, fr, or ar."""
    low_markers = [b for b in biomarkers if getattr(b, "status", None) == "low"]
    high_markers = [b for b in biomarkers if getattr(b, "status", None) == "high"]
    suboptimal_markers = []
    for b in biomarkers:
        val = getattr(b, "value", None)
        if getattr(b, "status", None) != "normal" or val is None:
            continue
        f_low = getattr(b, "functional_low", None)
        f_high = getattr(b, "functional_high", None)
        if f_low is None or f_high is None:
            f_low, f_high = get_functional_bounds(getattr(b, "marker_code", ""))
        num_val = float(val)
        if (f_low is not None and num_val < float(f_low)) or (f_high is not None and num_val > float(f_high)):
            suboptimal_markers.append(b)

    def fmt_list(items):
        return ", ".join(
            f"{b.marker_name} ({float(b.value):g} {b.unit})" for b in items if b.value is not None
        )

    if locale == "fr":
        parts = []
        if low_markers:
            parts.append("des valeurs basses pour " + fmt_list(low_markers))
        if high_markers:
            parts.append("des valeurs élevées pour " + fmt_list(high_markers))
        if suboptimal_markers:
            parts.append("des valeurs sous-optimales sur le plan fonctionnel pour " + fmt_list(suboptimal_markers))
        if parts:
            return f"Ce bilan de {len(biomarkers)} biomarqueurs met en évidence " + " et ".join(parts) + "."
        return f"L'ensemble des {len(biomarkers)} biomarqueurs analysés se situe dans les intervalles cliniques et optimaux fonctionnels."

    if locale == "ar":
        parts = []
        if low_markers:
            parts.append("انخفاضاً في " + fmt_list(low_markers))
        if high_markers:
            parts.append("ارتفاعاً في " + fmt_list(high_markers))
        if suboptimal_markers:
            parts.append("تراجعاً عن النطاق الوظيفي الأمثل في " + fmt_list(suboptimal_markers))
        if parts:
            return f"يُبرز هذا التحليل المكوّن من {len(biomarkers)} مؤشرات " + " و".join(parts) + "."
        return f"تقع جميع المؤشرات الحيوية المحللة ({len(biomarkers)}) ضمن النطاقات السريرية القياسية والوظيفية المثلى."

    summary_parts = []
    if low_markers:
        summary_parts.append("below-range values for " + fmt_list(low_markers))
    if high_markers:
        summary_parts.append("elevated values for " + fmt_list(high_markers))
    if suboptimal_markers:
        summary_parts.append("functionally suboptimal trends in " + fmt_list(suboptimal_markers))

    if summary_parts:
        return f"This {len(biomarkers)}-biomarker panel highlights " + " and ".join(summary_parts) + "."
    return f"All {len(biomarkers)} analyzed biomarkers sit within both standard clinical and optimal functional intervals."


def build_integrative_analysis_from_markers(
    biomarkers: List[ExtractedBiomarker],
    lab_name: str = "Laboratory Panel",
    locale: str = "en",
) -> LabExtractionOutput:
    """Dynamically synthesize Plain Summary, Functional Perspective, TCM Interpretation, and Doctor Questions."""
    from datetime import date

    loc = "fr" if str(locale).startswith("fr") else ("ar" if str(locale).startswith("ar") else "en")
    summary = summarize_biomarker_status(biomarkers, locale=loc)

    modern_notes = []
    tcm_notes = []
    follow_ups = []
    questions = []

    codes = {b.marker_code for b in biomarkers}
    has_low_ferritin = any(b.marker_code == "FERRITIN" and (b.status == "low" or (b.value or 100) < 40) for b in biomarkers)
    has_strain_tsh = any(b.marker_code == "TSH" and (b.status != "normal" or (b.value or 0) > 2.5) for b in biomarkers)
    has_low_vitd = any(b.marker_code == "VIT_D_25OH" and (b.status == "low" or (b.value or 100) < 45) for b in biomarkers)
    has_lipids = bool(codes & {"CHOL_TOTAL", "CHOL_LDL", "TRIGLYCERIDES"})

    if loc == "fr":
        if has_low_ferritin:
            modern_notes.append("Une ferritine basse ou sous-optimale limite la respiration mitochondriale et ralentit l'activation thyroïdienne T4 vers T3.")
            tcm_notes.append("Des réserves martiales abaissées correspondent à un **Vide de Qi de la Rate et de Sang**, diminuant la nutrition des tissus et des extrémités.")
            follow_ups.append("Évaluer ferritine, saturation de la transferrine et associer le fer à la vitamine C.")
            questions.append("Mes réserves actuelles de ferritine peuvent-elles contribuer à ma fatigue ou à une conversion thyroïdienne lente ?")
        if has_strain_tsh:
            modern_notes.append("Une TSH supérieure à 2,5 mUI/L peut signaler un début de fatigue thyroïdienne ; doser T3 libre, T4 libre et anticorps anti-TPO complète l'analyse.")
            tcm_notes.append("Une TSH élevée s'aligne sur un ralentissement du **Yang des Reins et du Qi de la Rate**.")
            follow_ups.append("Demander un bilan thyroïdien complet à jeun le matin (T3L, T4L, anti-TPO).")
            questions.append("Serait-il pertinent de contrôler T3 libre, T4 libre et anticorps anti-TPO en complément de la TSH ?")
        if has_low_vitd:
            modern_notes.append("Une vitamine D 25-OH sous-optimale fragilise l'immunité régulatrice, la minéralisation osseuse et le tonus diurne.")
            tcm_notes.append("Un déficit en vitamine D rejoint une baisse du **Wei Qi (Qi défensif)** et de l'Essence des Reins.")
            follow_ups.append("Discuter d'un apport vitamine D3 + K2 pris au repas avec du magnésium.")
            questions.append("Quel taux cible de vitamine D 25-OH et quel suivi saisonnier recommandez-vous ?")
        if has_lipids:
            modern_notes.append("Les lipides cardiométaboliques s'interprètent idéalement avec ApoB, insuline à jeun et CRP-us.")
            tcm_notes.append("Des lipides élevés évoquent une **stagnation d'Humidité-Mucosités** liée au Qi du Foie ; légumes amers et marche post-repas soutiennent l'équilibre.")
            follow_ups.append("Ajouter ApoB et insuline à jeun lors du prochain bilan métabolique préventif.")
            questions.append("Le dosage de l'ApoB ou du rapport Triglycérides/HDL apporterait-il une précision utile sur mon profil vasculaire ?")
        if not modern_notes:
            modern_notes.append("Les biomarqueurs évalués reflètent une régulation métabolique stable et un équilibre inflammatoire préservé.")
        if not tcm_notes:
            tcm_notes.append("Les indicateurs soutiennent un état harmonieux **Ping He (Qi & Sang équilibrés)** entretenu par une alimentation chaude de saison.")
        if not follow_ups:
            follow_ups.append("Poursuivre un suivi biologique saisonnier tous les 3 à 6 mois en parallèle des bilans quotidiens.")
        if not questions:
            questions.append("Y a-t-il des marqueurs préventifs complémentaires (ApoB, insuline à jeun, homocystéine) utiles lors du prochain bilan ?")

        return LabExtractionOutput(
            report_date=date.today().isoformat(),
            patient_name_detected=None,
            lab_name=lab_name,
            biomarkers=biomarkers,
            summary_plain_language=summary,
            modern_perspective="En médecine fonctionnelle : " + " ".join(modern_notes),
            traditional_tcm_perspective="En Médecine Traditionnelle Chinoise (MTC) : " + " ".join(tcm_notes),
            suggested_follow_up=follow_ups,
            questions_for_doctor=questions,
        )

    if loc == "ar":
        if has_low_ferritin:
            modern_notes.append("انخفاض الفيريتين يحد من إنتاج الطاقة في الميتوكوندريا ويضعف تحويل هرمون الغدة الدرقية T4 إلى T3.")
            tcm_notes.append("تراجع مخزون الحديد يتوافق مع **ضعف تشي الطحال والدم** مما يقلل تغذية الخلايا.")
            follow_ups.append("مناقشة تحليل الحديد الكامل ونسبة تشبع الترانسفيرين مع الطبيب.")
            questions.append("هل يمكن أن يفسر مستوى الفيريتين الحالي الإرهاق أو بطء نشاط الغدة الدرقية؟")
        if has_strain_tsh:
            modern_notes.append("ارتفاع TSH فوق 2.5 قد يشير إلى إجهاد مبكر في الغدة الدرقية؛ فحص T3 الحر وT4 الحر والأجسام المضادة يكمل الصورة.")
            tcm_notes.append("يرتبط ارتفاع TSH ببطء **يانغ الكلى وتشي الطحال**.")
            follow_ups.append("طلب تحليل كامل للغدة الدرقية صباحاً على الريق (Free T3, Free T4, anti-TPO).")
            questions.append("هل تنصح بفحص Free T3 وFree T4 والأجسام المضادة بجانب TSH؟")
        if has_low_vitd:
            modern_notes.append("نقص فيتامين د يؤثر في التوازن المناعي وكثافة العظام والمزاج اليومي.")
            tcm_notes.append("انخفاض فيتامين د يرتبط بضعف **طاقة الدفاع (Wei Qi)**.")
            follow_ups.append("مناقشة الجرعة المناسبة لفيتامين D3 مع K2 والمغنيسيوم مع الطبيب.")
            questions.append("ما هو المستوى المستهدف الأنسب لفيتامين د في حالتي؟")
        if not modern_notes:
            modern_notes.append("تعكس المؤشرات المحللة استقراراً أيضياً جيداً وتوازناً التهابياً سليماً.")
        if not tcm_notes:
            tcm_notes.append("تشير القيم إلى توازن متناغم (**Ping He**) يدعمه الغذاء الدافئ المتوازن.")
        if not follow_ups:
            follow_ups.append("متابعة الفحوصات المخبرية الدورية كل 3 إلى 6 أشهر مع التقييم اليومي للنوم والهضم.")
        if not questions:
            questions.append("هل هناك مؤشرات وقائية إضافية تنصح بإدراجها في الفحص القادم؟")

        return LabExtractionOutput(
            report_date=date.today().isoformat(),
            patient_name_detected=None,
            lab_name=lab_name,
            biomarkers=biomarkers,
            summary_plain_language=summary,
            modern_perspective="من منظور الطب الوظيفي الحديث: " + " ".join(modern_notes),
            traditional_tcm_perspective="من منظور الطب الصيني التقليدي: " + " ".join(tcm_notes),
            suggested_follow_up=follow_ups,
            questions_for_doctor=questions,
        )

    if has_low_ferritin:
        modern_notes.append(
            "Suboptimal or low ferritin limits mitochondrial cellular respiration and weakens thyroid hormone T4-to-T3 activation."
        )
        tcm_notes.append(
            "Depleted iron storage aligns with **Spleen Qi and Blood Deficiency**, diminishing nourishment to brain and extremities."
        )
        follow_ups.append("Evaluate ferritin, iron saturation, and pairing heme/bisglycinate iron with Vitamin C.")
        questions.append("Could my ferritin reserves be contributing to fatigue or sluggish thyroid conversion?")

    if has_strain_tsh:
        modern_notes.append(
            "TSH above 2.5 mIU/L may indicate early thyroid signaling strain; measuring Free T3, Free T4, and anti-TPO antibodies completes the picture."
        )
        tcm_notes.append(
            "Elevated TSH correlates with **Kidney Yang and Spleen Qi sluggishness**, slowing inner metabolic fire."
        )
        follow_ups.append("Request a complete fasting thyroid panel (Free T3, Free T4, anti-TPO) in the morning.")
        questions.append("Could we test Free T3, Free T4, and thyroid antibodies alongside TSH?")

    if has_low_vitd:
        modern_notes.append(
            "Suboptimal 25-OH Vitamin D compromises immune tolerance, bone mineralization, and daytime mood stability."
        )
        tcm_notes.append(
            "Low Vitamin D parallels weakened **Wei Qi (Defensive Qi)** and Kidney Essence resilience."
        )
        follow_ups.append("Discuss daily Vitamin D3 + K2 dosing with meals and magnesium cofactors.")
        questions.append("What Vitamin D3 target and maintenance strategy fits my labs?")

    if has_lipids:
        modern_notes.append(
            "Cardiometabolic lipids are best interpreted alongside ApoB, fasting insulin, and hs-CRP to isolate true particle atherogenicity."
        )
        tcm_notes.append(
            "Elevated blood lipids mirror **Phlegm-Dampness stagnation** tied to sluggish Liver Qi circulation; bitter greens and post-meal movement aid clearance."
        )
        follow_ups.append("Track ApoB and fasting insulin on your next preventive metabolic screen.")
        questions.append("Would checking ApoB or Triglyceride/HDL ratio better clarify my vascular profile?")

    if not modern_notes:
        modern_notes.append(
            "Evaluated biomarkers reflect stable metabolic regulation, balanced inflammatory signaling, and preserved organ reserve."
        )
    if not tcm_notes:
        tcm_notes.append(
            "Overall constitutional indicators support balanced **Ping He (Harmonious Qi & Blood)** homeostasis when sustained with warm seasonal meals."
        )
    if not follow_ups:
        follow_ups.append("Continue tracking seasonal biomarkers every 3–6 months alongside daily sleep and digestion check-ins.")
    if not questions:
        questions.append("Are there any preventative longevity markers (ApoB, Fasting Insulin, homocysteine) we should include next time?")

    return LabExtractionOutput(
        report_date=date.today().isoformat(),
        patient_name_detected=None,
        lab_name=lab_name,
        biomarkers=biomarkers,
        summary_plain_language=summary,
        modern_perspective="From a functional medicine perspective, " + " ".join(modern_notes),
        traditional_tcm_perspective="From a Traditional Chinese Medicine (TCM) perspective, " + " ".join(tcm_notes),
        suggested_follow_up=follow_ups,
        questions_for_doctor=questions,
    )


def create_manual_lab_extraction(
    markers: List[ManualMarkerInput],
    raw_text: Optional[str] = None,
    user_sex: str = "female",
    panel_name: str = "Manual Lab Panel",
    locale: str = "en",
) -> LabExtractionOutput:
    """Convert structured manual inputs and/or pasted text into normalized LabExtractionOutput."""
    extracted: List[ExtractedBiomarker] = []

    if raw_text and raw_text.strip():
        extracted.extend(parse_markers_from_text(raw_text, user_sex=user_sex))

    existing_codes = {m.marker_code for m in extracted}
    for item in markers:
        code = (item.marker_code or item.marker_name).upper().replace(" ", "_")[:30]
        # Match against known registry for default ranges if omitted
        matched_spec = None
        for reg_code, spec in CANONICAL_MARKERS.items():
            if code == reg_code or item.marker_name.lower() in [a.lower() for a in spec["aliases"]]:
                code = reg_code
                matched_spec = spec
                break

        if code in existing_codes and any(b.value == item.value for b in extracted):
            continue

        ref_low = item.ref_low
        ref_high = item.ref_high
        func_low, func_high = (None, None)
        explanation = "Custom patient-logged clinical biomarker."
        unit = item.unit

        if matched_spec:
            std = matched_spec["standard_range"]
            default_low, default_high = std.get(user_sex, std.get("all", (None, None)))
            if ref_low is None:
                ref_low = default_low
            if ref_high is None:
                ref_high = default_high
            func_low, func_high = matched_spec.get("functional_optimal", (None, None))
            explanation = matched_spec["explanation"]
            if not unit:
                unit = matched_spec["unit"]

        status = normalize_marker_status(item.value, ref_low, ref_high)
        extracted.append(
            ExtractedBiomarker(
                marker_code=code,
                marker_name=item.marker_name.strip(),
                value=item.value,
                unit=unit,
                ref_low=ref_low,
                ref_high=ref_high,
                functional_low=func_low,
                functional_high=func_high,
                status=status,
                explanation=explanation,
            )
        )

    if not extracted:
        raise ValueError(
            "No recognized biomarkers were found in the submitted text or fields. Please enter at least one valid biomarker and value."
        )

    return build_integrative_analysis_from_markers(extracted, lab_name=panel_name, locale=locale)


def extract_text_from_pdf_bytes(file_bytes: bytes) -> str:
    """Extract uncompressed text and FlateDecode stream text segments from digital PDF bytes using stdlib zlib."""
    import zlib

    chunks: List[str] = []
    # Raw plain text fallback segments
    raw_ascii = file_bytes.decode("latin-1", errors="ignore")
    chunks.append(raw_ascii)

    # Decompress FlateDecode PDF streams cleanly
    for match in re.finditer(rb"stream\r?\n(.*?)\r?\nendstream", file_bytes, flags=re.DOTALL):
        stream_data = match.group(1)
        try:
            decompressed = zlib.decompress(stream_data).decode("latin-1", errors="ignore")
            # Extract PDF literal strings inside parentheses e.g. (Ferritin: 24.5 ng/mL) Tj
            literals = re.findall(r"\(([^()\\]{1,200})\)", decompressed)
            if literals:
                chunks.append("\n".join(literals))
            chunks.append(decompressed)
        except Exception:
            continue

    return "\n".join(chunks)


def extract_lab_report_from_file(
    file_bytes: bytes,
    filename: str,
    user_sex: str = "all",
    user_age: int = 35,
    locale: str = "en",
) -> LabExtractionOutput:
    """Extract, parse, and normalize lab values using Anthropic Vision API or real PDF/CSV/TXT parsing."""
    # 1. Production Vision LLM integration via direct HTTPS API (httpx)
    if (
        settings.ANTHROPIC_API_KEY
        and settings.ANTHROPIC_API_KEY.startswith("sk-ant")
        and not settings.ANTHROPIC_API_KEY.startswith("sk-ant-api-your-key")
    ):
        try:
            import base64
            import json
            import httpx

            lower_fn = filename.lower()
            if lower_fn.endswith(".pdf"):
                media_type = "application/pdf"
            elif lower_fn.endswith(".png"):
                media_type = "image/png"
            elif lower_fn.endswith(".webp"):
                media_type = "image/webp"
            else:
                media_type = "image/jpeg"

            b64_data = base64.b64encode(file_bytes).decode("utf-8")
            prompt = (
                "Extract all lab test markers from this document into strict JSON matching this schema:\n"
                "{\n"
                '  "biomarkers": [{"marker_code": "...", "marker_name": "...", "value": 0.0, "unit": "...", "ref_low": 0.0, "ref_high": 0.0, "explanation": "..."}],\n'
                '  "summary_plain_language": "...",\n'
                '  "modern_perspective": "...",\n'
                '  "traditional_tcm_perspective": "...",\n'
                '  "suggested_follow_up": ["..."],\n'
                '  "questions_for_doctor": ["..."]\n'
                "}\n"
                "Do not diagnose diseases or prescribe medication. Frame TCM as a complementary traditional approach. "
                f"Respond narrative fields (summary_plain_language, modern_perspective, traditional_tcm_perspective, suggested_follow_up, questions_for_doctor, explanation) in language code '{locale}'."
            )

            resp = httpx.post(
                f"{settings.ANTHROPIC_API_BASE_URL.rstrip('/')}/v1/messages",
                headers={
                    "x-api-key": settings.ANTHROPIC_API_KEY,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                json={
                    "model": settings.ANTHROPIC_CHAT_MODEL,
                    "max_tokens": settings.ANTHROPIC_MAX_TOKENS,
                    "messages": [
                        {
                            "role": "user",
                            "content": [
                                {
                                    "type": "document" if media_type == "application/pdf" else "image",
                                    "source": {
                                        "type": "base64",
                                        "media_type": media_type,
                                        "data": b64_data,
                                    },
                                },
                                {"type": "text", "text": prompt},
                            ],
                        }
                    ],
                },
                timeout=45.0,
            )
            resp.raise_for_status()
            payload = resp.json()
            raw_json = payload["content"][0]["text"]
            # Strip optional markdown json fences
            clean_json = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw_json.strip())
            parsed = json.loads(clean_json)
            out = LabExtractionOutput(**parsed)
            for b in out.biomarkers:
                fl, fh = get_functional_bounds(b.marker_code)
                b.functional_low = fl
                b.functional_high = fh
                b.status = normalize_marker_status(b.value, b.ref_low, b.ref_high)
            return out
        except Exception as e:
            logger.error(f"Vision API extraction failed for {filename}: {type(e).__name__}: {str(e)}")

    # 2. Extract real biomarker values from CSV, TXT, or digital PDF text streams
    try:
        decoded_text = (
            extract_text_from_pdf_bytes(file_bytes)
            if filename.lower().endswith(".pdf") or file_bytes.startswith(b"%PDF")
            else file_bytes.decode("utf-8", errors="ignore")
        )
        if decoded_text.strip():
            parsed_markers = parse_markers_from_text(decoded_text, user_sex=user_sex)
            if len(parsed_markers) >= 1:
                return build_integrative_analysis_from_markers(
                    parsed_markers,
                    lab_name=f"Extracted from {filename}",
                    locale=locale,
                )
    except Exception as exc:
        logger.warning(f"Text/PDF biomarker extraction failed for {filename}: {type(exc).__name__}")

    # 3. Never fabricate mock lab values for unreadable files / images without Vision OCR API key
    raise ValueError(
        "No recognizable biomarker measurements could be extracted automatically from this file. "
        "For scanned image/PDF lab reports, configure ANTHROPIC_API_KEY or enter your values via 'Log Manually / Paste Text'."
    )
