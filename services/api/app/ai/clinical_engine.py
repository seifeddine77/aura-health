from typing import List, Dict, Any


def _extract_profile_snippet(system_prompt: str) -> Dict[str, Any]:
    """Parse injected profile, constitution, locale, and biomarker lines from system_prompt safely."""
    ctx: Dict[str, Any] = {
        "conditions": "",
        "allergies": "",
        "medications": "",
        "tcm_constitution": "",
        "lab_highlights": "",
        "locale": "en",
    }
    if not system_prompt:
        return ctx

    in_lab_block = False
    for line in system_prompt.splitlines():
        low = line.lower()
        if "preferred language / locale:" in low:
            raw_loc = low.split(":", 1)[1].strip()
            if raw_loc.startswith("fr"):
                ctx["locale"] = "fr"
            elif raw_loc.startswith("ar"):
                ctx["locale"] = "ar"
            continue
        if "[lab biomarker context]" in low:
            in_lab_block = True
            continue
        elif "[end lab biomarker context]" in low:
            in_lab_block = False
            continue

        if in_lab_block and line.strip().startswith("-"):
            ctx["lab_highlights"] += (line.strip() + " ")
        elif "- known conditions:" in low:
            ctx["conditions"] = line.split(":", 1)[1].strip()
        elif "- known allergies:" in low:
            ctx["allergies"] = line.split(":", 1)[1].strip()
        elif "- current medications" in low:
            ctx["medications"] = line.split(":", 1)[1].strip()
        elif "- tcm constitution:" in low:
            ctx["tcm_constitution"] = line.split(":", 1)[1].strip()
        elif "tcm_constitution" in low and ":" in line and not ctx["tcm_constitution"]:
            ctx["tcm_constitution"] = line.split(":", 1)[1].strip()

    return ctx


def _truncate_topic(query: str, max_len: int = 80) -> str:
    """Normalize whitespace and trim at word boundary so chat headers never chop mid-word."""
    normalized = " ".join((query or "").split())
    if not normalized:
        return "your health inquiry"
    if len(normalized) <= max_len:
        return normalized
    clipped = normalized[:max_len].rsplit(" ", 1)[0].strip()
    return f"{clipped or normalized[:max_len]}..."


def _generate_localized_response(
    topic_label: str,
    q: str,
    ctx: Dict[str, Any],
    locale: str,
) -> List[str]:
    """Produce structured 6-section integrative consultation content in French or Arabic."""
    is_fr = locale == "fr"
    context_parts = []
    if ctx["conditions"]:
        context_parts.append(ctx["conditions"])
    if ctx["tcm_constitution"]:
        context_parts.append(ctx["tcm_constitution"])
    if ctx["medications"]:
        context_parts.append(ctx["medications"])
    labs_note = ctx["lab_highlights"].strip()

    if is_fr:
        ctx_line = f" En tenant compte de votre contexte ({', '.join(context_parts)})." if context_parts else ""
        if labs_note:
            ctx_line += f" Marqueurs biologiques pris en compte : {labs_note}."

        if any(k in q for k in ["ferritin", "ferritine", "fer", "iron", "anemia", "anémie", "fatigue"]):
            summary = f"Concernant **{topic_label}**, la ferritine reflète vos réserves cellulaires de fer, souvent abaissées bien avant l'apparition d'une anémie sur l'hémoglobine.{ctx_line}"
            modern = "En médecine fonctionnelle, la ferritine est essentielle à la synthèse mitochondriale d'ATP et à l'activité enzymatique thyroïdienne (**TPO** et **5'-désiodase**). Une fenêtre optimale vise souvent **50–100 ng/mL**, associée à la vitamine C et à distance du thé ou du café."
            tcm = "*Approche holistique traditionnelle (pratique constitutionnelle non substitutive aux essais cliniques)* :\nEn MTC, des réserves basses de ferritine avec fatigue matinale et frilosité s'associent fréquemment à un **Vide de Qi de la Rate et de Sang**. Des plats chauds mijotés, bouillons, graines de sésame noir et boissons tièdes protègent le feu digestif."
            follow_up = [
                "Demander un bilan martial complet (ferritine, fer sérique, coefficient de saturation) à votre médecin.",
                "Associer les sources de fer à de la vitamine C naturelle à distance du café/thé (60 min).",
            ]
            questions = [
                "'Mes réserves de ferritine actuelles peuvent-elles expliquer ma fatigue ou ralentir la conversion T4 vers T3 ?'",
                "'Quel dosage et quelle durée de réévaluation (8 à 12 semaines) me conseillez-vous ?'",
            ]
        elif any(k in q for k in ["tsh", "thyroid", "thyroïde", "sommeil", "sleep", "3am", "insomn", "digest", "bloat", "ballon", "cortisol"]):
            summary = f"En analysant **{topic_label}**, les signaux neuro-endocriniens (thyroïde, cortisol nocturne et transformation digestive) interagissent étroitement avec vos rythmes circadiens.{ctx_line}"
            modern = "L'équilibre fonctionnel relie la conversion périphérique thyroïdienne (**TSH**, **T3 libre**, **T4 libre**), la stabilité glycémique nocturne (réveils entre 1h et 3h liés aux pics adrénergiques) et l'intégrité enzymatique digestive."
            tcm = "*Approche holistique traditionnelle (pratique constitutionnelle non substitutive aux essais cliniques)* :\nSelon l'**Horloge des Organes MTC**, le créneau **1h–3h** correspond au **Méridien du Foie** et la transformation alimentaire dépend du **Qi de la Rate (7h–11h)**. Privilégier des repas chauds le soir avant 20h et le calme respiratoire restaure l'harmonie Yin/Yang."
            follow_up = [
                "Suivre vos scores d'énergie, sommeil et digestion sur 7 jours dans le suivi quotidien AuraHealth.",
                "Favoriser l'exposition à la lumière naturelle dans les 30 minutes suivant le réveil.",
            ]
            questions = [
                "'Un bilan thyroïdien élargi (TSH, T3L, T4L, anti-TPO) ou martial est-il pertinent dans mon cas ?'",
                "'Quelles adaptations alimentaires ou horaires permettraient d'améliorer mon sommeil et ma récupération ?'",
            ]
        else:
            summary = f"Merci pour votre question sur **{topic_label}**. Une approche intégrative relie vos symptômes ressentis aux cofacteurs biochimiques, au rythme circadien et au terrain constitutionnel.{ctx_line}"
            modern = "La médecine fonctionnelle examine les réserves micronutritionnelles (ferritine, vitamine D, B12, magnésium), l'équilibre glycémique, l'inflammation muqueuse et la charge de stress autonome afin d'agir sur les leviers profonds."
            tcm = "*Approche holistique traditionnelle (pratique constitutionnelle non substitutive aux essais cliniques)* :\nEn Médecine Traditionnelle Chinoise, l'équilibre repose sur la circulation fluide du **Qi**, la nutrition du **Sang** et le respect des cycles horaires (Rate le matin, Foie la nuit) via une alimentation tiède et la respiration."
            follow_up = [
                "Enregistrez votre check-in quotidien (énergie, sommeil, digestion, stress) pour dégager des tendances.",
                "Importez vos analyses biologiques pour croiser les valeurs avec les intervalles fonctionnels.",
            ]
            questions = [
                "'Quels marqueurs sanguins de base (NFS, ferritine, TSH, vitamine D, CRP-us) permettraient d'objectiver mes symptômes ?'",
                "'Y a-t-il des interactions possibles entre des plantes/compléments et mon traitement actuel ?'",
            ]

        when_care = (
            "Consultez rapidement un médecin en cas d'aggravation ou de persistance des symptômes. **Appelez immédiatement les urgences (15 / 112 / 190)** en cas de douleur thoracique, essoufflement brutal, paralysie soudaine ou malaise."
        )
        return [
            f"### 1. Résumé simple\n{summary}\n\n",
            f"### 2. Perspective Médecine Fonctionnelle\n{modern}\n\n",
            f"### 3. Perspective Traditionnelle (MTC)\n{tcm}\n\n",
            "### 4. Prochaines étapes et suivi\n" + "\n".join(f"• {x}" for x in follow_up) + "\n\n",
            "### 5. Questions pour votre médecin\n" + "\n".join(f"{i+1}. {x}" for i, x in enumerate(questions)) + "\n\n",
            (
                f"### 6. Quand consulter en urgence\n{when_care}\n\n"
                "---\n*Avertissement : AuraHealth fournit des informations éducatives sur la santé et ne pose aucun diagnostic médical.*"
            ),
        ]

    # Arabic ("ar") localized 6-section response
    ctx_line = f" مع مراعاة ملفك الصحي ({', '.join(context_parts)})." if context_parts else ""
    if labs_note:
        ctx_line += f" المؤشرات المخبرية المرفقة: {labs_note}."

    summary = f"بخصوص استفسارك حول **{topic_label}**، يربط النهج التكاملي بين الأعراض اليومية والمؤشرات الحيوية المخبرية وتوازن الطاقة الحيوية في الجسم.{ctx_line}"
    modern = "من منظور الطب الوظيفي الحديث، ترتبط الطاقة المزمنة والنوم والهضم بتوازن مخزون الحديد (**الفيريتين**)، وإشارات الغدة الدرقية (**TSH**)، وفيتامين د، وتنظيم السكر الليلي واستجابة التوتر."
    tcm = "*النهج الشمولي التقليدي (إرشاد توازني تكاملي لا يغني عن التجارب السريرية والطبيب)* :\nيرتكز الطب الصيني التقليدي على انسيابية **تشي (Qi)**، وتغذية الدم، وحماية حرارة الطحال الهضمية عبر الوجبات الدافئة واحترام أوقات الساعة البيولوجية للأعضاء."
    follow_up = [
        "سجل تقييمك اليومي (الطاقة، النوم، الهضم، التوتر) لمدة 7 أيام لاكتشاف الأنماط المتكررة.",
        "أضف نتائج التحاليل المخبرية لمقارنتها مع النطاقات الوظيفية المثلى.",
    ]
    questions = [
        "'ما هي التحاليل المخبرية الأساسية (الفيريتين، TSH، فيتامين د) المناسبة لتفسير أعراضي الحالية؟'",
        "'هل توجد تداخلات محتملة بين أي مكملات غذائية أو أعشاب وأدويتي الحالية؟'",
    ]
    when_care = "استشر طبيبك إذا استمرت الأعراض أو تفاقمت. **اتصل بالطوارئ فوراً** عند الشعور بألم حاد في الصدر، ضيق شديد في التنفس، دوار مفاجئ أو تنميل."
    return [
        f"### 1. الملخص المبسط\n{summary}\n\n",
        f"### 2. منظور الطب الوظيفي الحديث\n{modern}\n\n",
        f"### 3. المنظور التقليدي التكاملي (TCM)\n{tcm}\n\n",
        "### 4. خطوات المتابعة المقترحة\n" + "\n".join(f"• {x}" for x in follow_up) + "\n\n",
        "### 5. أسئلة لطرحها على طبيبك\n" + "\n".join(f"{i+1}. {x}" for i, x in enumerate(questions)) + "\n\n",
        (
            f"### 6. متى يجب طلب الرعاية العاجلة\n{when_care}\n\n"
            "---\n*إخلاء مسؤولية: يقدم تطبيق أورا هيلث معلومات تثقيفية صحية فقط ولا يغني عن التشخيص أو العلاج الطبي.*"
        ),
    ]


def generate_personalized_response(
    system_prompt: str,
    messages: List[Dict[str, str]],
) -> List[str]:
    """
    Produce a medically grounded, personalized 6-part integrative health answer
    tailored to the exact user inquiry, conversation context, health profile, and lab markers.
    Note: strictly educational, non-diagnostic, and non-prescriptive.
    """
    last_query = messages[-1]["content"] if messages else "health inquiry"
    topic_label = _truncate_topic(last_query)
    q = last_query.lower()
    ctx = _extract_profile_snippet(system_prompt)

    if ctx.get("locale") in ("fr", "ar"):
        return _generate_localized_response(topic_label, q, ctx, ctx["locale"])

    personalization_note = ""
    if ctx["conditions"] or ctx["medications"] or ctx["tcm_constitution"]:
        parts = []
        if ctx["conditions"]:
            parts.append(f"noted background ({ctx['conditions']})")
        if ctx["tcm_constitution"]:
            parts.append(f"TCM constitution pattern ({ctx['tcm_constitution']})")
        if ctx["medications"]:
            parts.append(f"current regimen ({ctx['medications']})")
        if parts:
            personalization_note = (
                f" Considering your {', '.join(parts)}, keeping interactions and root cofactors aligned is essential."
            )

    if ctx["lab_highlights"].strip():
        personalization_note += f" Referenced laboratory markers in your context: {ctx['lab_highlights'].strip()}."

    # Topic Matching Engine
    if any(k in q for k in ["ferritin", "iron", "anemia", "hemoglobin", "oxygen", "t3", "deiodinase"]):
        summary = (
            f"Looking at **{topic_label}**, serum ferritin measures your intracellular iron storage vault—often "
            "the earliest micronutrient reserve to drop long before red blood cell hemoglobin falls into clinical anemia."
            + personalization_note
        )
        modern = (
            "In Functional Medicine, ferritin is indispensable for mitochondrial ATP synthesis (cytochrome c oxidase) and "
            "acts as a mandatory enzymatic cofactor for **thyroid peroxidase (TPO)** and **5'-deiodinase**, which converts inactive "
            "thyroxine (T4) into metabolically active triiodothyronine (T3). While standard lab cutoffs often permit ferritin as low as "
            "15 ng/mL, functional optimal windows typically target **50–100 ng/mL** for restored oxygenation, hair follicle cycling, and morning vigor. "
            "Vitamin C improves non-heme iron absorption while tannins (coffee/tea) and high-calcium meals transiently inhibit uptake."
        )
        tcm = (
            "*Traditional Holistic Approach (Note: Traditional practice based on constitutional balance rather than clinical trial evidence)*:\n"
            "Traditional Chinese Medicine associates low ferritin and pale cold fatigue with **Spleen Qi and Blood Deficiency**. "
            "Rather than viewing blood strictly as red blood cells, TCM regards Blood as the nutritive fluid synthesized when Spleen Qi "
            "transforms warm cooked food. Slow-simmered dark poultry/beef bone broths, black sesame, jujube dates, cooked spinach, and "
            "avoiding raw iced beverages protect Spleen digestive fire."
        )
        follow_up = [
            "Discuss testing a full iron study (serum ferritin, serum iron, TIBC, transferrin saturation) and reticulocyte hemoglobin with your doctor.",
            "Pair iron-rich whole foods with citrus or bell pepper Vitamin C sources, separated from coffee or green tea by 60 minutes.",
            "Evaluate potential root causes of iron depletion (heavy menstrual cycles, celiac/malabsorption, or PPI acid-blocking use).",
        ]
        questions = [
            "'Could my ferritin level below 30 ng/mL be contributing to fatigue or suboptimal T4-to-T3 conversion even if hemoglobin looks normal?'",
            "'Should we pair an iron bisglycinate trial with Vitamin C and retest ferritin in 8 to 12 weeks?'",
            "'Are there underlying absorption factors (such as stomach acid or gluten sensitivity) worth screening for?'",
        ]
        when_care = (
            "Schedule prompt evaluation with your physician if fatigue is accompanied by shortness of breath on light exertion, rapid pulse, "
            "severe dizziness, or pale nail beds. **Seek immediate emergency care** for chest pain, fainting, or acute breathlessness."
        )

    elif any(k in q for k in ["tsh", "thyroid", "hypothyroid", "antibod", "tpo", "metabolism", "levothyroxine"]):
        summary = (
            f"Regarding **{topic_label}**, subtle thyroid elevations (such as TSH between 2.5 and 4.5 mIU/L) sit in a nuanced gray zone: "
            "often labeled conventional normal, yet capable of slowing basal cellular thermogenesis and morning alertness."
            + personalization_note
        )
        modern = (
            "TSH is a pituitary signaling messenger rather than a direct measure of active hormone entering your cells. Optimal functional ranges "
            "cluster around **1.0–2.5 mIU/L**, accompanied by balanced **Free T4** and **Free T3**. Root drivers of sluggish conversion include "
            "elevated reverse T3 from chronic stress/cortisol, selenium/zinc/ferritin shortfalls, and autoimmune **anti-TPO or anti-thyroglobulin antibodies** "
            "(Hashimoto's pattern). Note that if taking thyroid medication, always coordinate timing (fasted away from iron/calcium/coffee) directly with your prescriber."
        )
        tcm = (
            "*Traditional Holistic Approach (Note: Traditional practice based on constitutional balance rather than clinical trial evidence)*:\n"
            "Subclinical hypothyroidism with morning heaviness aligns closely with **Kidney Yang and Spleen Qi Deficiency**. Kidney Yang represents the basal metabolic flame "
            "warming the extremities and awakening drive at dawn. Nourishing routines include warm spiced breakfasts (cinnamon, ginger), acupressure on **KD-3 (Taixi)** "
            "and **ST-36 (Zusanli)**, and conserving evening rest to prevent Yang exhaustion."
        )
        follow_up = [
            "Request a complete thyroid panel (TSH, Free T3, Free T4, Reverse T3, anti-TPO, anti-Tg) drawn fasting in the early morning.",
            "Track basal morning body temperature upon waking for 5 days alongside afternoon energy dips.",
            "Ensure selenium-rich foods (1–2 Brazil nuts daily) and cooked cruciferous vegetables rather than excessive raw goitrogens.",
        ]
        questions = [
            "'Would testing Free T3, Free T4, and thyroid peroxidase antibodies (anti-TPO) clarify whether peripheral conversion or autoimmunity is involved?'",
            "'Are my ferritin, selenium, and Vitamin D levels adequate cofactors to support thyroid cellular signaling?'",
            "'Should any timing adjustments around supplements or coffee be made relative to lab draws or thyroid support?'",
        ]
        when_care = (
            "Consult your physician if you observe neck swelling, voice hoarseness, rapid weight fluctuations, heart palpitations, or persistent depression. "
            "**Seek urgent emergency evaluation** for chest tightness, racing erratic heartbeat, or extreme confusion."
        )

    elif any(k in q for k in ["3am", "sleep", "insomnia", "magnesium", "cortisol", "melatonin", "waking", "circadian"]):
        summary = (
            f"Exploring **{topic_label}**, nocturnal awakenings—especially around 1am to 3am—frequently bridge nighttime metabolic glucose regulation "
            "with circadian Liver meridian energetic rhythms."
            + personalization_note
        )
        modern = (
            "Biochemically, deep slow-wave sleep depends on GABAergic inhibitory tone and stable hepatic glycogen reserves. If evening glucose dips prematurely "
            "around 2am–4am, the adrenal medulla releases counter-regulatory **epinephrine and cortisol**, triggering an abrupt alert state with racing thoughts. "
            "**Magnesium bisglycinate** offers superior blood-brain barrier bioavailability without GI laxative effects, partnering with glycine to gently lower core "
            "body temperature and modulate NMDA receptors."
        )
        tcm = (
            "*Traditional Holistic Approach (Note: Traditional practice based on constitutional balance rather than clinical trial evidence)*:\n"
            "In the TCM **24-Hour Organ Clock**, **1:00 AM to 3:00 AM** is the peak window of the **Liver Meridian (Wood Element)**, governing blood detoxification and "
            "smooth planning. When Liver Qi stagnates from unresolved daily tension or heats up into Liver Fire, it destabilizes the *Hun* (ethereal soul), producing early waking "
            "and vivid thoughts. Evening practices like sour jujube tea (*Suan Zao Ren*), screen dimness after 9pm, and gentle torso twists release trapped meridian tension."
        )
        follow_up = [
            "Experiment with an evening dinner balanced in complex fiber and slow-digesting protein; avoid refined sugar or alcohol within 3 hours of bed.",
            "Anchor dawn circadian light within 20 minutes of waking to set your nocturnal melatonin timer 14 hours later.",
            "Discuss a 4-point salivary diurnal cortisol rhythm test or magnesium RBC test with your clinician.",
        ]
        questions = [
            "'Could my 3am awakenings be connected to nighttime hypoglycemia or a premature cortisol awakening spike?'",
            "'Is bioavailable magnesium bisglycinate safe alongside my current health profile and medications?'",
            "'Would screening for sleep apnea or iron/ferritin deficits (associated with restless sleep) be appropriate?'",
        ]
        when_care = (
            "Speak with your healthcare provider if sleep fragmentation causes daytime micro-sleeps, loud witnessed snoring/gasping, or persistent cognitive fog. "
            "**Seek emergency medical attention** for nocturnal waking triggered by crushing chest discomfort, severe shortness of breath, or fainting."
        )

    elif any(k in q for k in ["gut", "bloat", "sibo", "digestion", "stomach", "spleen", "microbiome", "damp", "acid", "brain fog"]):
        summary = (
            f"Addressing **{topic_label}**, post-meal bloating coupled with cognitive fog reflects an interconnected gut-brain axis signal rather than "
            "an isolated digestive symptom."
            + personalization_note
        )
        modern = (
            "In Functional Medicine, upper abdominal heaviness after eating often stems from **hypochlorhydria** (low stomach acid), pancreatic enzyme insufficiency, "
            "or **Small Intestinal Bacterial Overgrowth (SIBO)**. When carbohydrates ferment early, gas pressure builds while lipopolysaccharides (LPS) cross "
            "stressed intestinal tight junctions (elevated **zonulin**). Those inflammatory cytokines signal microglia along the **vagus nerve**, manifesting directly "
            "as postprandial fatigue and brain fog."
        )
        tcm = (
            "*Traditional Holistic Approach (Note: Traditional practice based on constitutional balance rather than clinical trial evidence)*:\n"
            "TCM positions the **Spleen and Stomach** (Earth Element) as the central cauldron transforming food into pure *Gu Qi* (nutritive energy). Cold, raw, or overly rich meals "
            "dampen Spleen Yang, creating **Internal Dampness** and turbid Phlegm that clouds the clear head ('Brain Fog'). Eating while calm, chewing thoroughly, sipping warm "
            "**fresh ginger and tangerine peel (*Chen Pi*) tea**, and choosing soups or steamed vegetables rebuild digestive fire."
        )
        follow_up = [
            "Eat meals in a relaxed parasympathetic posture (5 deep slow breaths before the first bite) without cold beverages during meals.",
            "Keep a 5-day food-and-bloat log noting reaction timing (30 min = stomach/acid; 2+ hours = small intestine fermentation).",
            "Explore digestive bitters before meals and ask your clinician about stool microbiome testing or H. pylori/SIBO breath tests.",
        ]
        questions = [
            "'Could my post-meal bloating and brain fog point toward SIBO, hypochlorhydria, or celiac/food sensitivities?'",
            "'Would targeted stool testing (calprotectin, elastase) or a hydrogen-methane breath test offer useful data?'",
            "'Are mucosal barrier nutrients like L-glutamine or zinc carnosine safe to explore in my case?'",
        ]
        when_care = (
            "Book prompt medical review if you notice unintentional weight loss, visible blood in stool, persistent nocturnal abdominal pain, or chronic vomiting. "
            "**Seek urgent emergency care** for sudden severe rigid abdominal pain, high fever with abdomen tenderness, or vomiting blood."
        )

    elif any(k in q for k in ["lipid", "cholesterol", "hdl", "ldl", "crp", "heart", "triglyceride", "vascular", "apob"]):
        summary = (
            f"Evaluating **{topic_label}**, traditional total cholesterol numbers alone rarely tell the full cardiovascular story; particle burden, insulin sensitivity, "
            "and vascular inflammation give far clearer insight."
            + personalization_note
        )
        modern = (
            "Modern lipidology evaluates **Apolipoprotein B (ApoB)**, **Triglyceride-to-HDL ratio**, **fasting insulin**, and **hs-CRP** alongside LDL-C. "
            "Mild cholesterol elevations without elevated triglycerides or systemic inflammation (low hs-CRP) frequently mirror thyroid slowing, low soluble fiber intake, "
            "or temporary stress mobilization rather than arterial plaque risk. Soluble fibers (psyllium, oat beta-glucan), omega-3 EPA/DHA, and olive polyphenols actively "
            "support endothelial health."
        )
        tcm = (
            "*Traditional Holistic Approach (Note: Traditional practice based on constitutional balance rather than clinical trial evidence)*:\n"
            "Excess circulating lipids and sluggish vascular clearance correspond to **Phlegm-Dampness stagnation** combined with constrained **Liver Qi** (Wood failing to regulate Earth). "
            "Traditional supportive habits emphasize invigorating movement after meals, hawthorn berry (*Shan Zha*) or green tea infusions, bitter leafy greens, and reducing sticky refined sugars."
        )
        follow_up = [
            "Request advanced lipid stratification (ApoB, Lp(a), Fasting Insulin, and hs-CRP) before making major conclusions from Total Cholesterol alone.",
            "Aim for 30g+ of diverse soluble dietary fiber daily (chia, flax, oats, legumes, artichokes).",
            "Incorporate a brisk 15-minute walk after your largest daily meal to improve skeletal muscle glucose & triglyceride uptake.",
        ]
        questions = [
            "'Could we check ApoB, Lipoprotein(a), and fasting insulin alongside my standard lipid panel?'",
            "'Given my hs-CRP and HDL levels, how do you assess my overall cardiometabolic risk?'",
            "'Would thyroid screening (TSH) be relevant, since sluggish thyroid hormone reduces hepatic LDL clearance?'",
        ]
        when_care = (
            "Follow up regularly with your primary physician or cardiologist regarding longitudinal lipid risk. **Call emergency services immediately** for chest pressure, "
            "radiating jaw/arm pain, acute shortness of breath, or sudden dizziness."
        )

    elif any(k in q for k in ["vitamin d", "immunity", "bone", "k2", "sunlight", "fatigue", "mood"]):
        summary = (
            f"Focusing on **{topic_label}**, Vitamin D behaves more like a neuroendocrine secosteroid hormone than a simple vitamin, orchestrating immune tolerance, "
            "calcium trafficking, and mitochondrial resilience."
            + personalization_note
        )
        modern = (
            "While many conventional labs mark 30 ng/mL as sufficient strictly to prevent rickets, functional integrative medicine targets **45–70 ng/mL** of 25-OH Vitamin D "
            "for optimal T-regulatory immune balance and winter mood defense. Importantly, Vitamin D activation relies on **magnesium** cofactors, while pairing Vitamin D3 "
            "with **Vitamin K2 (MK-7)** directs absorbed calcium cleanly into bone matrix rather than soft tissues."
        )
        tcm = (
            "*Traditional Holistic Approach (Note: Traditional practice based on constitutional balance rather than clinical trial evidence)*:\n"
            "Sunlight and active Vitamin D align with **Wei Qi (Defensive Qi)** and **Kidney Essence (Jing)**. Strong Defensive Qi shields the Lung exterior against seasonal chills, "
            "while Kidney Essence anchors bone marrow vitality. Gentle midday outdoor sunlight exposure, mushroom broth (shiitake), and Qi-tonifying astragalus warming soups complement this."
        )
        follow_up = [
            "Take any clinician-approved Vitamin D with a meal containing healthy fat for maximal micellar absorption.",
            "Ensure adequate magnesium and leafy-green Vitamin K intake alongside Vitamin D.",
            "Retest 25-OH Vitamin D after 3 months of seasonal sun or protocol adjustments to stay in the sweet spot.",
        ]
        questions = [
            "'What optimal 25-OH Vitamin D target range do you recommend for my immune and bone baseline?'",
            "'Should Vitamin D3 be paired with Vitamin K2 and magnesium given my labs and current medications?'",
            "'When would you suggest re-testing my Vitamin D blood level?'",
        ]
        when_care = (
            "Discuss dosing with a clinician—very high unmonitored supplementation can raise calcium excessively. **Seek prompt care** for unexplained persistent thirst, confusion, "
            "kidney flank pain, or severe weakness."
        )

    elif any(k in q for k in ["constitution", "tongue", "organ clock", "meridian", "spleen qi", "liver qi", "yin", "yang", "tcm"]):
        summary = (
            f"Connecting **{topic_label}**, both Traditional Chinese Medicine constitutional diagnostics and modern systems biology search for upstream patterns—identifying "
            "how circulation, digestion, heat production, and nervous system recovery shape daily resilience."
            + personalization_note
        )
        modern = (
            "From a modern physiological angle, TCM archetypes map strikingly well to measurable systems: **Spleen Qi deficiency** parallels digestive enzyme output and microvascular gut health; "
            "**Kidney Yang deficiency** mirrors basal metabolic rate, thyroid T3 signaling, and adrenal tone; **Yin deficiency** correlates with autonomic sympathetic arousal and cellular hydration; "
            "and **Qi stagnation** aligns with vagal tone suppression and stress cortisol reactivity."
        )
        tcm = (
            "*Traditional Holistic Approach (Note: Traditional practice based on constitutional balance rather than clinical trial evidence)*:\n"
            "Constitutional cultivation follows the principle *Fu Zheng Qu Xie*—supporting core vitality gently through thermal food harmony, circadian Organ Clock alignment "
            "(eating deeply during Earth 7–11am hours, resting during Liver 1–3am regeneration), and non-invasive meridian balancing via breathing and acupressure."
        )
        follow_up = [
            "Complete or revisit the interactive **TCM Constitution Quiz** and **24h Organ Clock** in AuraHealth's Clinical Toolsets.",
            "Observe subtle daily feedback cues: afternoon coldness vs heat flushes, post-meal energy vs heaviness, and morning tongue coating.",
            "Use your Daily Check-In logs to track how warm meals and earlier sleep shift your baseline over 14 days.",
        ]
        questions = [
            "'Are there nutritional or micronutrient labs (ferritin, B12, magnesium, thyroid) that align with my primary constitutional fatigue or warmth patterns?'",
            "'Are any herbal infusions (such as ginger, chrysanthemum, or peppermint) likely to interact with my prescribed medications?'",
            "'What lifestyle metrics—sleep consistency, morning light, or gentle zone-2 cardio—are safest for building my stamina?'",
        ]
        when_care = (
            "Constitutional patterns are educational wellness guides and never replace clinical evaluation. **Seek urgent medical care** for acute chest pain, sudden paralysis, "
            "unexplained high fever, or sudden neurological changes."
        )

    else:
        summary = (
            f"Thank you for sharing **{topic_label}**. An integrative investigation connects observable daily symptoms with upstream biochemical cofactors, circadian signaling, "
            "and constitutional energy reserves."
            + personalization_note
        )
        modern = (
            "From a **Modern & Functional Medicine** standpoint, persistent symptoms often trace back to subtle nutrient reserves (ferritin, magnesium RBC, B12, Vitamin D), "
            "glycemic variability, low-grade mucosal inflammation, or autonomic stress imbalance. Reviewing targeted lab panels alongside objective tracking of sleep quality, digestion, "
            "and recovery helps pinpoint root levers rather than masking surface discomfort."
        )
        tcm = (
            "*Traditional Holistic Approach (Note: Traditional practice based on constitutional balance rather than clinical trial evidence)*:\n"
            "In **Traditional Chinese Medicine**, functional well-being depends on harmonious flow between **Qi** (vital energy), **Blood** (nourishment), and balanced **Yin & Yang**. "
            "Preserving digestive Spleen Qi through warm, unprocessed meals, honoring circadian Organ Clock rest windows, and regulating stress via slow abdominal breathing reinforce your foundation."
        )
        follow_up = [
            "Log your energy, sleep, and digestion scores in the **Daily Symptom Tracker** for 7 days to expose circadian triggers.",
            "Upload or attach any recent laboratory blood work so we can cross-reference Functional Optimal ranges.",
            "Prioritize morning outdoor daylight, balanced hydration with trace electrolytes, and calm meal digestion.",
        ]
        questions = [
            "'Which foundational blood biomarkers (CBC, Ferritin, CMP, TSH, Vitamin D, hs-CRP) could best illuminate my current symptoms?'",
            "'Could my symptoms reflect a mild micronutrient deficiency or stress-hormone rhythm shift?'",
            "'Are there any potential interactions between dietary herbs or supplements and my current treatment plan?'",
        ]
        when_care = (
            "Consult a qualified physician if symptoms escalate, persist beyond two weeks, or impair daily living. **Seek immediate emergency care** if you ever develop sudden "
            "chest pain, breathing difficulty, sudden numbness/slurred speech, or fainting."
        )

    sections = [
        f"### 1. Simple Summary\n{summary}\n\n",
        f"### 2. Modern / Functional Medicine Perspective\n{modern}\n\n",
        f"### 3. Traditional (TCM) Perspective\n{tcm}\n\n",
        "### 4. Follow-up Suggestions\n" + "\n".join(f"• {item}" for item in follow_up) + "\n\n",
        "### 5. Questions to Ask My Doctor\n" + "\n".join(f"{idx+1}. {item}" for idx, item in enumerate(questions)) + "\n\n",
        (
            f"### 6. When to Seek Care\n{when_care}\n\n"
            "---\n*Disclaimer: AuraHealth provides educational health information only and does not diagnose, treat, or replace professional medical care.*"
        ),
    ]
    return sections
