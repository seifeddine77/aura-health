export type PatternKey =
  | 'qi_deficiency'
  | 'yang_deficiency'
  | 'yin_deficiency'
  | 'phlegm_dampness'
  | 'qi_stagnation'
  | 'blood_stasis'
  | 'balanced';

export interface QuizOption {
  label: string;
  sub: string;
  scores: Partial<Record<PatternKey, number>>;
  tongueSwatch?: string;
}

export interface QuizQuestion {
  id: string;
  dimension: string;
  prompt: string;
  options: QuizOption[];
}

export interface ArchetypeProfile {
  key: PatternKey;
  title: string;
  tcmName: string;
  badgeColor: string;
  badgeBg: string;
  summary: string;
  modernCorrelate: string;
  tcmStrategy: string;
  favorFoods: string[];
  minimizeFoods: string[];
  acupoints: string;
  promptQuery: string;
}

export const QUESTIONS: QuizQuestion[] = [
  {
    id: 'energy',
    dimension: 'Vital Qi & Stamina',
    prompt: 'How do your energy levels behave throughout a typical day?',
    options: [
      {
        label: 'Steady & resilient from morning to evening',
        sub: 'Rarely need extra stimulants to function smoothly',
        scores: { balanced: 3 },
      },
      {
        label: 'Low morning drive, tired after meals or speech',
        sub: 'Energy drains rapidly with light physical exertion',
        scores: { qi_deficiency: 3, phlegm_dampness: 1 },
      },
      {
        label: 'Wired or restless late at night despite tiredness',
        sub: 'Unwinding feels difficult once stimulated',
        scores: { yin_deficiency: 2, qi_stagnation: 2 },
      },
    ],
  },
  {
    id: 'temperature',
    dimension: 'Thermal Regulation (Yin / Yang)',
    prompt: 'What is your natural thermal comfort and extremity warmth?',
    options: [
      {
        label: 'Balanced body warmth in normal temperatures',
        sub: 'Hands and feet adapt easily to indoor environments',
        scores: { balanced: 3 },
      },
      {
        label: 'Frequently cold hands, feet, or lower abdomen',
        sub: 'Seek warm drinks and extra layers even indoors',
        scores: { yang_deficiency: 3, qi_deficiency: 1 },
      },
      {
        label: 'Warm palms, soles, or subtle evening flushing',
        sub: 'Prefer cool environments and feel warmer after sunset',
        scores: { yin_deficiency: 3 },
      },
    ],
  },
  {
    id: 'digestion',
    dimension: 'Spleen Qi & Digestive Transit',
    prompt: 'How does your digestion respond 30–90 minutes after eating?',
    options: [
      {
        label: 'Light, settled, and energized post-meal',
        sub: 'Predictable daily transit without distention',
        scores: { balanced: 3 },
      },
      {
        label: 'Bloating, fullness, or post-lunch brain fog',
        sub: 'Iced/raw foods feel heavy or slow down clarity',
        scores: { qi_deficiency: 2, phlegm_dampness: 2 },
      },
      {
        label: 'Acid tendency, fluctuating motility under stress',
        sub: 'Digestion reacts quickly to schedule pressure',
        scores: { qi_stagnation: 3 },
      },
    ],
  },
  {
    id: 'sleep',
    dimension: 'Circadian Rhythm & Shen',
    prompt: 'How consistent is your sleep architecture at night?',
    options: [
      {
        label: 'Fall asleep within 20 min and wake refreshed',
        sub: 'Continuous uninterrupted deep sleep cycles',
        scores: { balanced: 3 },
      },
      {
        label: 'Waking between 1 AM and 3 AM with racing thoughts',
        sub: 'Sigh frequently or feel chest tension before bed',
        scores: { qi_stagnation: 3, blood_stasis: 1 },
      },
      {
        label: 'Light fragmented sleep with thirst or warm sheets',
        sub: 'Mind feels active, early dawn restlessness',
        scores: { yin_deficiency: 3 },
      },
    ],
  },
  {
    id: 'fluids',
    dimension: 'Body Fluids & Heaviness',
    prompt: 'Do you notice fluid retention or morning sluggishness?',
    options: [
      {
        label: 'Alert within 20 minutes of waking, clear head',
        sub: 'Muscles feel light and responsive',
        scores: { balanced: 3 },
      },
      {
        label: 'Heavy limbs, puffiness, or cloudy morning fog',
        sub: 'Worse on damp humid days or after sweets/dairy',
        scores: { phlegm_dampness: 3, qi_deficiency: 1 },
      },
      {
        label: 'Dry skin, dry lips, or dry eyes by afternoon',
        sub: 'Tend to sip fluids frequently with dryness',
        scores: { yin_deficiency: 3 },
      },
    ],
  },
  {
    id: 'stress',
    dimension: 'Stress Resilience & Qi Flow',
    prompt: 'How do emotional or cognitive stressors register physically?',
    options: [
      {
        label: 'Adapt smoothly and recover quickly once resolved',
        sub: 'Breathing remains deep and unhurried',
        scores: { balanced: 3 },
      },
      {
        label: 'Neck/jaw tightness, hypochondriac tension, or PMS flares',
        sub: 'Mood and energy visibly improve after brisk movement',
        scores: { qi_stagnation: 3 },
      },
      {
        label: 'Overwhelmed into physical exhaustion or chilliness',
        sub: 'Stress rapidly depletes morning stamina',
        scores: { qi_deficiency: 2, yang_deficiency: 2 },
      },
    ],
  },
  {
    id: 'circulation',
    dimension: 'Microcirculation & Recovery',
    prompt: 'How do skin complexion, bruising, and recovery look?',
    options: [
      {
        label: 'Even natural glow and clean workout recovery',
        sub: 'Rarely experience localized fixed aches',
        scores: { balanced: 3 },
      },
      {
        label: 'Dark under-eye rings, slow bruise healing, or fixed stiffness',
        sub: 'Dull complexion or cold fingers/toes',
        scores: { blood_stasis: 3, yang_deficiency: 1 },
      },
      {
        label: 'Pale complexion with occasional orthostatic dizziness',
        sub: 'Fatigued after heavy cycles or blood loss',
        scores: { qi_deficiency: 3 },
      },
    ],
  },
  {
    id: 'immunity',
    dimension: 'Defensive Wei Qi & Seasonal Adaptation',
    prompt: 'How does your body react to seasonal transitions or drafts?',
    options: [
      {
        label: 'Rarely catch seasonal bugs; bounce back swiftly',
        sub: 'Robust mucosal and skin tolerance',
        scores: { balanced: 3 },
      },
      {
        label: 'Sensitive to cold wind, spontaneous daytime sweating',
        sub: 'Long recovery window after minor respiratory colds',
        scores: { qi_deficiency: 2, yang_deficiency: 2 },
      },
      {
        label: 'Congestion, sinus pressure, or sluggish lymphatic clearance',
        sub: 'Feels heavier during damp spring/autumn weather',
        scores: { phlegm_dampness: 3 },
      },
    ],
  },
  {
    id: 'tongue',
    dimension: 'Tongue Observation Helper',
    prompt: 'Examine your natural morning tongue in daylight before brushing:',
    options: [
      {
        label: 'Fresh rosy pink body with thin clean white coat',
        sub: 'Supple outline without teeth indentations or cracks',
        scores: { balanced: 3 },
        tongueSwatch: '#F48FB1',
      },
      {
        label: 'Pale, slightly puffy body with scalloped side teeth marks',
        sub: 'Indicates Spleen Qi & metabolic Yang sluggishness',
        scores: { qi_deficiency: 2, yang_deficiency: 2, phlegm_dampness: 1 },
        tongueSwatch: '#F8BBD0',
      },
      {
        label: 'Bright red tongue with minimal / scant coating',
        sub: 'Reflects depleted Yin fluids and mild internal heat',
        scores: { yin_deficiency: 3 },
        tongueSwatch: '#E11D48',
      },
      {
        label: 'Slightly purplish hue, dark sublingual veins, or greasy coat',
        sub: 'Signals Blood circulation stagnation or damp accumulation',
        scores: { blood_stasis: 2, qi_stagnation: 1, phlegm_dampness: 2 },
        tongueSwatch: '#9D174D',
      },
    ],
  },
];

export const ARCHETYPES: Record<PatternKey, ArchetypeProfile> = {
  balanced: {
    key: 'balanced',
    title: 'Balanced Harmony (Ping He)',
    tcmName: 'Smooth Yin-Yang Equilibrium',
    badgeColor: '#059669',
    badgeBg: '#DCFCE7',
    summary:
      'Your Qi, Blood, thermal regulation, and nervous system recovery show resilient equilibrium.',
    modernCorrelate:
      'Aligns with stable glycemic variability, balanced autonomic HRV recovery, robust thyroid deiodination, and low systemic inflammatory tone (hs-CRP).',
    tcmStrategy:
      'Maintain seasonal rhythm alignment via the 24h Organ Clock, whole seasonal meals, and 30 minutes of moderate daily movement.',
    favorFoods: ['Colorful steamed vegetables', 'Wild fish & pasture protein', 'Sprouted grains & berries'],
    minimizeFoods: ['Ultra-processed sugars', 'Excess late-night eating'],
    acupoints: 'ST-36 (Zusanli) weekly preventive tonification',
    promptQuery: 'What preventive functional longevity labs and seasonal TCM habits help maintain a Balanced (Ping He) constitution?',
  },
  qi_deficiency: {
    key: 'qi_deficiency',
    title: 'Spleen Qi & Mitochondrial Deficit',
    tcmName: 'Qi Deficiency Pattern (Qi Xu)',
    badgeColor: '#D97706',
    badgeBg: '#FEF3C7',
    summary:
      'Fatigue intensifies after exertion or meals, signaling reduced digestive energy conversion and cellular stamina.',
    modernCorrelate:
      'Strongly parallels depleted intracellular iron stores (Ferritin < 50 ng/mL), subclinical B12/CoQ10 shortfall, mild hypochlorhydria, or low basal mitochondrial ATP turnover.',
    tcmStrategy:
      'Tonify Middle Burner Spleen Qi through slow eating, warm cooked foods, and gentle resistance + breathwork without over-exhausting workouts.',
    favorFoods: ['Warm slow-cooked oats & congee', 'Bone broth, chicken soup, sweet potato', 'Fresh ginger & astragalus root'],
    minimizeFoods: ['Ice-water & raw salads upon waking', 'Heavy deep-fried or excess refined sugar'],
    acupoints: 'ST-36 (Zusanli) & CV-6 (Qihai — Sea of Qi)',
    promptQuery: 'My TCM Constitution points to Spleen Qi Deficiency with fatigue. How do ferritin, B-vitamins, and warm foods rebuild energy?',
  },
  yang_deficiency: {
    key: 'yang_deficiency',
    title: 'Kidney Yang & Thyroid Warming Deficit',
    tcmName: 'Yang Deficiency Pattern (Yang Xu)',
    badgeColor: '#0369A1',
    badgeBg: '#E0F2FE',
    summary:
      'Persistent cold extremities, morning sluggishness, and seeking warmth reflect low metabolic heat output.',
    modernCorrelate:
      'Often mirrors upper-range TSH (> 2.5 mIU/L), suboptimal Free T3 cellular signaling, morning cortisol sluggishness, or low iron-dependent thermogenesis.',
    tcmStrategy:
      'Protect core lower-back warmth, take dawn sunlight walks, and kindle Yang cleanly with culinary warming spices rather than harsh stimulants.',
    favorFoods: ['Warm lamb/beef stew with ginger & cinnamon', 'Walnuts, black sesame & roasted root veggies', 'Cardamom & fennel herbal tea'],
    minimizeFoods: ['Cold iced smoothies & chilled yogurt', 'Raw uncooked crucifers in cold mornings'],
    acupoints: 'KD-3 (Taixi) & GV-4 (Mingmen — Gate of Vitality)',
    promptQuery: 'How does Kidney Yang deficiency relate to TSH/Free T3 thyroid thermogenesis and cold hands and feet?',
  },
  yin_deficiency: {
    key: 'yin_deficiency',
    title: 'Yin Fluid & Autonomic Settling Deficit',
    tcmName: 'Yin Deficiency Pattern (Yin Xu)',
    badgeColor: '#E11D48',
    badgeBg: '#FFE4E6',
    summary:
      'Evening restlessness, dryness, and subtle afternoon warmth point to depleted cooling restoration reserves.',
    modernCorrelate:
      'Frequently connects to nocturnal sympathetic tone activation, flattened diurnal cortisol downslope, cellular dehydration, or perimenopausal autonomic shifts.',
    tcmStrategy:
      'Nourish moist cellular repair before 11 PM, dim harsh evening lighting, and integrate calming slow nasal breathwork.',
    favorFoods: ['Steamed pears, white fungus, asparagus & avocado', 'Omega-3 flax, wild salmon & sesame seeds', 'Chrysanthemum & goji berry tea'],
    minimizeFoods: ['Late-afternoon espresso & drying spices (chili)', 'Late-night bright screens'],
    acupoints: 'KD-6 (Zhaohai) & SP-6 (Sanyinjiao)',
    promptQuery: 'My assessment highlights Yin Deficiency with evening restlessness and dryness. How do magnesium, electrolytes, and sleep hygiene support Yin?',
  },
  phlegm_dampness: {
    key: 'phlegm_dampness',
    title: 'Spleen Dampness & Metabolic Sluggishness',
    tcmName: 'Phlegm-Dampness Pattern (Tan Shi)',
    badgeColor: '#0F766E',
    badgeBg: '#CCFBF1',
    summary:
      'Heaviness, post-meal brain fog, puffiness, and sluggish lymphatic flow reflect damp accumulation obstructing clarity.',
    modernCorrelate:
      'Correlates closely with early insulin resistance (elevated triglycerides/fasting insulin), intestinal dysbiosis/SIBO fermentation, or sluggish bile flow.',
    tcmStrategy:
      'Dry Internal Dampness via brisk post-meal walking, aromatic digestive bitters, and clean fasting intervals between meals.',
    favorFoods: ['Arugula, artichoke, celery & radish', 'Dried tangerine peel (Chen Pi) & ginger tea', 'Soaked adzuki beans & buckwheat'],
    minimizeFoods: ['Heavy dairy, refined pastries & cold sweets', 'Constant grazing between meals'],
    acupoints: 'SP-9 (Yinlingquan) & ST-40 (Fenglong)',
    promptQuery: 'How do Spleen Dampness and post-meal brain fog connect to insulin sensitivity, bile flow, and SIBO?',
  },
  qi_stagnation: {
    key: 'qi_stagnation',
    title: 'Liver Qi Stagnation & Vagal Tension',
    tcmName: 'Qi Stagnation Pattern (Qi Yu)',
    badgeColor: '#7C3AED',
    badgeBg: '#EDE9FE',
    summary:
      'Stress reactivity, neck tightness, sighing, and 1–3 AM awakenings reflect constrained smooth energetic circulation.',
    modernCorrelate:
      'Matches lowered heart rate variability (HRV), elevated catecholamine/cortisol reactivity, diaphragm tightness, and visceral motility sensitivity (IBS pattern).',
    tcmStrategy:
      'Course the Liver meridian daily with rhythmic outdoor walking, torso unwinding stretches, and sour-aromatic herbs.',
    favorFoods: ['Crisp greens, broccoli sprouts & lemon water', 'Rosebud, mint, or chamomile infusion', 'Moderate fermented kimchi/sauerkraut'],
    minimizeFoods: ['Excess alcohol at night & high-dose caffeine', 'Suppressing breaks during high-focus blocks'],
    acupoints: 'LR-3 (Taichong) & PC-6 (Neiguan)',
    promptQuery: 'How do Liver Qi stagnation and vagal tone explain stress headaches, 3am waking, and neck tension?',
  },
  blood_stasis: {
    key: 'blood_stasis',
    title: 'Microcirculatory & Blood Flow Sluggishness',
    tcmName: 'Blood Stasis Pattern (Xue Yu)',
    badgeColor: '#9D174D',
    badgeBg: '#FCE7F3',
    summary:
      'Fixed stiffness, cool fingers, and slower tissue recovery point to suboptimal endothelial & microvascular flow.',
    modernCorrelate:
      'Links to endothelial nitric oxide reactivity, elevated hs-CRP or ferritin imbalance, and sedentary microcirculatory pooling.',
    tcmStrategy:
      'Warm vessels gently with daily Zone-2 movement, polyphenol-rich deeply pigmented plants, and diaphragmatic breathing.',
    favorFoods: ['Beets, pomegranate, turmeric with black pepper', 'Hawthorn berry tea & dark leafy greens', 'Extra virgin olive oil & wild omega-3'],
    minimizeFoods: ['Trans-fats, excess sitting > 90 min without movement', 'Ice-cold shocks to limbs'],
    acupoints: 'SP-10 (Xuehai — Sea of Blood) & LI-4 (Hegu)',
    promptQuery: 'How can functional vascular labs (hs-CRP, omega index, ferritin) and TCM Blood-invigorating habits improve microcirculation?',
  },
};

const AXIS_LABELS_I18N: Record<'en' | 'fr' | 'ar', Record<PatternKey, string>> = {
  en: {
    qi_deficiency: 'Vital Qi Deficit',
    yang_deficiency: 'Yang Warmth Deficit',
    qi_stagnation: 'Liver Qi Tension',
    phlegm_dampness: 'Spleen Dampness',
    yin_deficiency: 'Yin Fluid Deficit',
    blood_stasis: 'Blood Stasis Tendency',
    balanced: 'Harmony (Ping He)',
  },
  fr: {
    qi_deficiency: 'Déficit de Qi Vital',
    yang_deficiency: 'Déficit de Chaleur Yang',
    qi_stagnation: 'Tension du Qi du Foie',
    phlegm_dampness: 'Humidité de la Rate',
    yin_deficiency: 'Déficit de Liquides Yin',
    blood_stasis: 'Stase Microcirculatoire',
    balanced: 'Harmonie (Ping He)',
  },
  ar: {
    qi_deficiency: 'نقص طاقة تشي الحيوية',
    yang_deficiency: 'نقص دفء اليانغ',
    qi_stagnation: 'احتقان تشي الكبد',
    phlegm_dampness: 'رطوبة الطحال',
    yin_deficiency: 'نقص سوائل الين',
    blood_stasis: 'ركود الدورة الدموية',
    balanced: 'توازن متناغم (بينغ هي)',
  },
};

const QUESTIONS_I18N: Record<'fr' | 'ar', Record<string, { dimension: string; prompt: string; options: Array<{ label: string; sub: string }> }>> = {
  fr: {
    energy: {
      dimension: 'Qi Vital & Endurance',
      prompt: 'Comment évolue votre niveau d’énergie au fil d’une journée type ?',
      options: [
        { label: 'Stable et résilient du matin au soir', sub: 'Peu besoin de stimulants pour fonctionner aisément' },
        { label: 'Élan matinal faible, fatigue après repas ou effort', sub: 'L’énergie chute vite lors d’efforts légers' },
        { label: 'Agité ou tendu tard le soir malgré la fatigue', sub: 'Difficile de déconnecter une fois stimulé' },
      ],
    },
    temperature: {
      dimension: 'Thermorégulation (Yin / Yang)',
      prompt: 'Quel est votre confort thermique et la chaleur de vos extrémités ?',
      options: [
        { label: 'Chaleur corporelle équilibrée', sub: 'Mains et pieds s’adaptent bien à l’intérieur' },
        { label: 'Mains, pieds ou bas-ventre souvent froids', sub: 'Recherche de boissons chaudes et couches supplémentaires' },
        { label: 'Paumes, plantes chaudes ou bouffées le soir', sub: 'Préférence pour la fraîcheur après le coucher du soleil' },
      ],
    },
    digestion: {
      dimension: 'Qi de la Rate & Digestion',
      prompt: 'Comment réagit votre digestion 30 à 90 minutes après les repas ?',
      options: [
        { label: 'Légère, apaisée et énergisée après le repas', sub: 'Transit quotidien régulier sans pesanteur' },
        { label: 'Ballonnements, plénitude ou brouillard post-déjeuner', sub: 'Les aliments glacés ou crus pèsent sur la clarté' },
        { label: 'Acidité ou transit fluctuant sous stress', sub: 'La digestion réagit vite à la pression' },
      ],
    },
    sleep: {
      dimension: 'Rythme Circadien & Shen',
      prompt: 'Quelle est la qualité et la continuité de votre sommeil ?',
      options: [
        { label: 'Endormissement rapide et réveil reposé', sub: 'Cycles de sommeil profond continus' },
        { label: 'Réveil entre 1h et 3h avec pensées rapides', sub: 'Soupirs fréquents ou tension thoracique le soir' },
        { label: 'Sommeil léger avec soif ou chaleur nocturne', sub: 'Esprit actif, agitation en fin de nuit' },
      ],
    },
    fluids: {
      dimension: 'Liquides & Sensation de Lourdeur',
      prompt: 'Observez-vous une rétention d’eau ou une lourdeur matinale ?',
      options: [
        { label: 'Réveil alerte en 20 minutes, esprit clair', sub: 'Muscles légers et réactifs' },
        { label: 'Membres lourds, gonflements ou brume matinale', sub: 'Accentué par temps humide ou après sucres/laitages' },
        { label: 'Peau, lèvres ou yeux secs dès l’après-midi', sub: 'Tendance à boire souvent par sensation de sécheresse' },
      ],
    },
    stress: {
      dimension: 'Résilience au Stress & Flux du Qi',
      prompt: 'Comment les tensions émotionnelles se traduisent-elles physiquement ?',
      options: [
        { label: 'Adaptation fluide et récupération rapide', sub: 'Respiration ample et calme' },
        { label: 'Nuque/mâchoire tendue, pression costale ou SPM', sub: 'L’humeur et l’énergie s’améliorent après marche vive' },
        { label: 'Surcharge menant à l’épuisement ou au froid', sub: 'Le stress épuise rapidement l’élan matinal' },
      ],
    },
    circulation: {
      dimension: 'Microcirculation & Récupération',
      prompt: 'Comment décririez-vous votre teint, vos bleus et votre récupération ?',
      options: [
        { label: 'Teint uniforme et bonne récupération sportive', sub: 'Rarement de douleurs localisées fixes' },
        { label: 'Cernes marqués, ecchymoses lentes ou raideurs fixes', sub: 'Teint terne ou doigts/orteils froids' },
        { label: 'Teint pâle avec vertiges orthostatiques ponctuels', sub: 'Fatigue après cycles abondants ou baisse de réserves' },
      ],
    },
    immunity: {
      dimension: 'Wei Qi Défensif & Saisons',
      prompt: 'Comment votre corps réagit-il aux changements de saison et courants d’air ?',
      options: [
        { label: 'Résistant aux virus saisonniers, récupération rapide', sub: 'Muqueuses et tolérance cutanée solides' },
        { label: 'Sensible au vent froid, sueurs spontanées de jour', sub: 'Convalescence plus longue après un rhume léger' },
        { label: 'Congestion, pression sinusienne ou lymphe lente', sub: 'Lourdeur accrue par temps humide' },
      ],
    },
    tongue: {
      dimension: 'Observation de la Langue',
      prompt: 'Observez votre langue naturelle le matin à la lumière avant brossage :',
      options: [
        { label: 'Rose frais avec fin enduit blanc propre', sub: 'Contour souple sans marques de dents ni fissures' },
        { label: 'Pâle, légèrement gonflée avec empreintes dentaires', sub: 'Signe de lenteur du Qi de la Rate et du Yang' },
        { label: 'Rouge vif avec enduit très fin ou absent', sub: 'Reflète un manque de liquides Yin et chaleur douce' },
        { label: 'Teinte violacée, veines sublinguales sombres ou enduit gras', sub: 'Signale une stase circulatoire ou accumulation d’humidité' },
      ],
    },
  },
  ar: {
    energy: {
      dimension: 'طاقة تشي الحيوية والتحمل',
      prompt: 'كيف تتصرف مستويات طاقتك خلال اليوم المعتاد؟',
      options: [
        { label: 'ثابتة ومرنة من الصباح حتى المساء', sub: 'نادراً ما تحتاج لمنبهات إضافية للعمل بسلاسة' },
        { label: 'نشاط صباحي منخفض وإرهاق بعد الأكل أو الكلام', sub: 'تستنزف الطاقة بسرعة مع مجهود بدني بسيط' },
        { label: 'توتر أو يقظة ليلية رغم التعب الجسدي', sub: 'صعوبة في الاسترخاء بعد التحفيز الذهني' },
      ],
    },
    temperature: {
      dimension: 'التنظيم الحراري (الين / اليانغ)',
      prompt: 'كيف هي راحتك الحرارية ودفء الأطراف لديك؟',
      options: [
        { label: 'دفء جسدي متوازن في الحرارة العادية', sub: 'تتكيف اليدان والقدمان بسهولة في الداخل' },
        { label: 'برودة متكررة في اليدين والقدمين أو أسفل البطن', sub: 'تفضل المشروبات الدافئة والملابس الإضافية' },
        { label: 'سخونة في راحتي اليدين والقدمين مساءً', sub: 'تفضل الأجواء الباردة وتشعر بدفء بعد الغروب' },
      ],
    },
    digestion: {
      dimension: 'تشي الطحال والهضم',
      prompt: 'كيف يستجيب هضمك بعد 30–90 دقيقة من تناول الطعام؟',
      options: [
        { label: 'خفيف ومستقر ومفعم بالنشاط بعد الوجبة', sub: 'حركة أمعاء يومية منتظمة دون انتفاخ' },
        { label: 'انتفاخ أو امتلاء أو ضبابية ذهن بعد الغداء', sub: 'الأطعمة المثلجة أو النيئة تثقل الصفاء الذهني' },
        { label: 'حموضة أو تقلب حركة الأمعاء مع التوتر', sub: 'يتأثر الهضم سريعاً بضغط المواعيد' },
      ],
    },
    sleep: {
      dimension: 'الإيقاع اليومي وروح شين',
      prompt: 'ما مدى انتظام وعمق نومك ليلاً؟',
      options: [
        { label: 'نوم سريع خلال 20 دقيقة واستيقاظ منتعش', sub: 'دورات نوم عميق متواصلة دون انقطاع' },
        { label: 'استيقاظ بين 1 و3 فجراً مع أفكار متسارعة', sub: 'تنهّد متكرر أو شد صدري قبل النوم' },
        { label: 'نوم خفيف متقطع مع عطش أو حرارة بالفراش', sub: 'ذهن نشط وأرق مبكر قبل الفجر' },
      ],
    },
    fluids: {
      dimension: 'سوائل الجسم والثقل',
      prompt: 'هل تلاحظ احتباس سوائل أو ثقلاً صباحياً؟',
      options: [
        { label: 'تيقظ خلال 20 دقيقة وصفاء ذهن صباحي', sub: 'العضلات خفيفة وسريعة الاستجابة' },
        { label: 'ثقل الأطراف أو تورم أو ضبابية صباحية', sub: 'يزداد في الأجواء الرطبة أو بعد السكريات والألبان' },
        { label: 'جفاف الجلد أو الشفتين أو العينين عصراً', sub: 'تميل لشرب الماء باستمرار بسبب الجفاف' },
      ],
    },
    stress: {
      dimension: 'المرونة النفسية وانسياب تشي',
      prompt: 'كيف تظهر الضغوط النفسية والذهنية على جسدك؟',
      options: [
        { label: 'تكيف سلس وتعافٍ سريع بعد زوال الضغط', sub: 'يبقى التنفس عميقاً وهادئاً' },
        { label: 'شد في الرقبة والفك أو توتر تحت الأضلاع', sub: 'يتحسن المزاج والطاقة بوضوح بعد المشي السريع' },
        { label: 'إرهاق بدني سريع أو قشعريرة تحت الضغط', sub: 'يستنزف التوتر طاقة الصباح بسرعة' },
      ],
    },
    circulation: {
      dimension: 'الدورة الدقيقة والتعافي',
      prompt: 'كيف تبدو نضارة البشرة والتعافي من الكدمات؟',
      options: [
        { label: 'إشراقة متوازنة وتعافٍ جيد بعد التمرين', sub: 'نادراً ما تعاني من آلام موضعية ثابتة' },
        { label: 'هالات داكنة أو بطء زوال الكدمات أو تيبس ثابت', sub: 'شحوب أو برودة في أصابع اليدين والقدمين' },
        { label: 'شحوب عام مع دوار خفيف عند الوقوف أحياناً', sub: 'تعب ملحوظ عند انخفاض مخزون الحديد' },
      ],
    },
    immunity: {
      dimension: 'مناعة وي تشي والتكيف الفصلي',
      prompt: 'كيف يتفاعل جسمك مع تغير الفصول وتيارات الهواء؟',
      options: [
        { label: 'نادراً ما تصاب بنزلات موسمية وتتعافى سريعاً', sub: 'تحمل قوي للأغشية المخاطية والجلد' },
        { label: 'حساسية للهواء البارد أو تعرق نهاري عفوي', sub: 'فترة تعافٍ طويلة بعد الزكام البسيط' },
        { label: 'احتقان الجيوب الأنفية أو بطء التصريف اللمفاوي', sub: 'شعور أثقل في الأجواء الرطبة' },
      ],
    },
    tongue: {
      dimension: 'مساعد ملاحظة اللسان',
      prompt: 'تأمل لسانك صباحاً في ضوء النهار قبل تنظيف الأسنان:',
      options: [
        { label: 'وردي نضر مع طبقة بيضاء رقيقة ونظيفة', sub: 'حواف مرنة دون آثار أسنان أو تشققات' },
        { label: 'شاحب ومنتفخ قليلاً مع علامات أسنان جانبية', sub: 'يشير إلى بطء طاقة تشي الطحال واليانغ' },
        { label: 'أحمر زاهٍ مع قلة أو غياب الطبقة السطحية', sub: 'يعكس نقص سوائل الين وحرارة داخلية لطيفة' },
        { label: 'يميل للبنفسجي أو أوردة داكنة أو طبقة دهنية', sub: 'يشير إلى ركود دوراني أو تراكم رطوبة' },
      ],
    },
  },
};

const ARCHETYPES_I18N: Record<'fr' | 'ar', Record<PatternKey, Omit<ArchetypeProfile, 'key' | 'badgeColor' | 'badgeBg'>>> = {
  fr: {
    balanced: {
      title: 'Harmonie Équilibrée (Ping He)',
      tcmName: 'Équilibre Yin-Yang Fluide',
      summary: 'Votre Qi, votre Sang, votre thermorégulation et la récupération nerveuse montrent un équilibre résilient.',
      modernCorrelate: 'Correspond à une glycémie stable, une bonne variabilité cardiaque (VFC), une conversion thyroïdienne efficace et un faible tonus inflammatoire (CRP-us).',
      tcmStrategy: 'Maintenez votre alignement avec l’horloge biologique 24h, des repas de saison complets et 30 min d’activité modérée.',
      favorFoods: ['Légumes vapeur colorés', 'Poissons sauvages & protéines', 'Céréales germées & baies'],
      minimizeFoods: ['Sucres ultra-transformés', 'Repas tardifs copieux'],
      acupoints: 'ST-36 (Zusanli) en tonification préventive hebdomadaire',
      promptQuery: 'Quels bilans préventifs de longévité fonctionnelle et habitudes MTC soutiennent une constitution Ping He équilibrée ?',
    },
    qi_deficiency: {
      title: 'Déficit de Qi de la Rate & Énergie Cellulaire',
      tcmName: 'Profil Déficit de Qi (Qi Xu)',
      summary: 'La fatigue s’accentue après l’effort ou les repas, signalant une conversion énergétique digestive ralentie.',
      modernCorrelate: 'Évoque fréquemment des réserves martiales basses (Ferritine < 50 ng/mL), un déficit en B12/CoQ10 ou un métabolisme mitochondrial ralenti.',
      tcmStrategy: 'Tonifiez le Foyer Moyen en mangeant calmement des plats chauds cuits, avec renforcement doux sans épuisement.',
      favorFoods: ['Porridge chaud avoine/congee', 'Bouillon d’os, volaille, patate douce', 'Gingembre frais & astragale'],
      minimizeFoods: ['Boissons glacées et crudités le matin', 'Fritures lourdes et sucres raffinés'],
      acupoints: 'ST-36 (Zusanli) & CV-6 (Qihai — Mer du Qi)',
      promptQuery: 'Mon profil MTC indique un déficit de Qi de la Rate avec fatigue. Comment la ferritine, les vitamines B et les repas chauds soutiennent-ils l’énergie ?',
    },
    yang_deficiency: {
      title: 'Déficit de Yang du Rein & Thermogenèse Thyroïdienne',
      tcmName: 'Profil Déficit de Yang (Yang Xu)',
      summary: 'Extrémités froides persistantes, lenteur matinale et besoin de chaleur traduisent une faible production thermique.',
      modernCorrelate: 'Accompagne souvent une TSH dans la moitié haute (> 2,5 mUI/L), une T3 libre sous-optimale ou un cortisol matinal paresseux.',
      tcmStrategy: 'Protégez la chaleur des lombaires, marchez à la lumière du matin et soutenez le Yang par des épices douces réchauffantes.',
      favorFoods: ['Mijotés chauds gingembre & cannelle', 'Noix, sésame noir, légumes rôtis', 'Infusion cardamome & fenouil'],
      minimizeFoods: ['Smoothies glacés & yaourts sortis du frigo', 'Crucifères crus le matin'],
      acupoints: 'KD-3 (Taixi) & GV-4 (Mingmen — Porte de la Vitalité)',
      promptQuery: 'Comment le déficit de Yang du Rein est-il relié à la TSH/T3 libre et aux mains et pieds froids ?',
    },
    yin_deficiency: {
      title: 'Déficit des Liquides Yin & Apaisement Autonome',
      tcmName: 'Profil Déficit de Yin (Yin Xu)',
      summary: 'Agitation vespérale, sécheresse et légère chaleur en fin de journée signalent des réserves apaisantes amoindries.',
      modernCorrelate: 'Lié à une activation sympathique nocturne, une courbe de cortisol aplatie le soir ou une déshydratation cellulaire.',
      tcmStrategy: 'Nourrissez la régénération avant 23h, tamisez la lumière bleue et pratiquez une respiration nasale lente.',
      favorFoods: ['Poires pochées, asperges & avocat', 'Oméga-3 lin, saumon sauvage & sésame', 'Tisane chrysanthème & baies de goji'],
      minimizeFoods: ['Café tardif et épices très piquantes', 'Écrans lumineux tard le soir'],
      acupoints: 'KD-6 (Zhaohai) & SP-6 (Sanyinjiao)',
      promptQuery: 'Mon bilan indique un déficit de Yin avec agitation nocturne et sécheresse. Comment magnésium, électrolytes et hygiène du sommeil aident-ils ?',
    },
    phlegm_dampness: {
      title: 'Humidité de la Rate & Ralentissement Métabolique',
      tcmName: 'Profil Mucosités-Humidité (Tan Shi)',
      summary: 'Lourdeur des membres, brouillard post-prandial et rétention reflètent une accumulation d’humidité interne.',
      modernCorrelate: 'Correspond souvent à une résistance précoce à l’insuline (triglycérides/insuline à jeun), un SIBO/dysbiose ou un flux biliaire paresseux.',
      tcmStrategy: 'Drainez l’Humidité par une marche vive après repas, des amers digestifs aromatiques et des pauses entre repas.',
      favorFoods: ['Roquette, artichaut, céleri & radis', 'Zeste de mandarine (Chen Pi) & gingembre', 'Haricots azuki & sarrasin'],
      minimizeFoods: ['Produits laitiers lourds & pâtisseries', 'Grignotage constant entre les repas'],
      acupoints: 'SP-9 (Yinlingquan) & ST-40 (Fenglong)',
      promptQuery: 'Comment l’humidité de la Rate et le brouillard après repas rejoignent-ils sensibilité à l’insuline, bile et SIBO ?',
    },
    qi_stagnation: {
      title: 'Stagnation du Qi du Foie & Tension Vagale',
      tcmName: 'Profil Stagnation du Qi (Qi Yu)',
      summary: 'Réactivité au stress, nuque tendue, soupirs et réveils de 1h à 3h traduisent une circulation énergétique contrainte.',
      modernCorrelate: 'Correspond à une VFC abaissée, une réactivité catécholaminergique accrue, tension diaphragmatique et hypersensibilité viscérale.',
      tcmStrategy: 'Faites circuler le méridien du Foie chaque jour par la marche en plein air, étirements du buste et plantes aromatiques douces.',
      favorFoods: ['Verdure croquante & eau citronnée', 'Infusion menthe, camomille ou rose', 'Aliments fermentés modérés'],
      minimizeFoods: ['Alcool tardif & excès de caféine', 'Travail prolongé sans pauses respiratoires'],
      acupoints: 'LR-3 (Taichong) & PC-6 (Neiguan)',
      promptQuery: 'Comment la stagnation du Qi du Foie et le nerf vague expliquent-ils réveils à 3h et tensions cervicales ?',
    },
    blood_stasis: {
      title: 'Ralentissement Microcirculatoire & Stase du Sang',
      tcmName: 'Profil Stase du Sang (Xue Yu)',
      summary: 'Raideurs localisées, doigts frais et récupération tissulaire lente indiquent une microcirculation sous-optimale.',
      modernCorrelate: 'Rejoint la réactivité endothéliale (oxyde nitrique), l’inflammation bas grade (CRP-us) ou la sédentarité prolongée.',
      tcmStrategy: 'Activez la circulation par l’endurance douce Zone 2, les polyphénols végétaux colorés et la respiration abdominale.',
      favorFoods: ['Betterave, grenade, curcuma & poivre noir', 'Aubépine & légumes verts foncés', 'Huile d’olive vierge & oméga-3'],
      minimizeFoods: ['Acides gras trans & station assise > 90 min', 'Chocs glacés sur les extrémités'],
      acupoints: 'SP-10 (Xuehai — Mer du Sang) & LI-4 (Hegu)',
      promptQuery: 'Comment les marqueurs vasculaires (CRP-us, oméga-3, ferritine) et habitudes MTC améliorent-ils la microcirculation ?',
    },
  },
  ar: {
    balanced: {
      title: 'توازن متناغم (Ping He)',
      tcmName: 'اتزان سلس بين الين واليانغ',
      summary: 'تظهر طاقة تشي والدم والتنظيم الحراري والتعافي العصبي توازناً مرناً وقوياً.',
      modernCorrelate: 'يتوافق مع استقرار سكر الدم، وتوازن تقلب معدل ضربات القلب (HRV)، وكفاءة الغدة الدرقية، وانخفاض الالتهاب الجهازي.',
      tcmStrategy: 'حافظ على تناغم ساعة الأعضاء 24 ساعة، والوجبات الموسمية الكاملة، و30 دقيقة من الحركة المعتدلة يومياً.',
      favorFoods: ['خضار مطهوة على البخار', 'أسماك برية وبروتين طبيعي', 'حبوب منبتة وتوت'],
      minimizeFoods: ['السكريات فائقة المعالجة', 'الأكل المتأخر الثقيل ليلاً'],
      acupoints: 'ST-36 (زوسانلي) للدعم الوقائي الأسبوعي',
      promptQuery: 'ما التحاليل الوقائية وعادات الطب الصيني للحفاظ على بنية Ping He المتوازنة؟',
    },
    qi_deficiency: {
      title: 'نقص تشي الطحال والطاقة الخلوية',
      tcmName: 'نمط نقص تشي (Qi Xu)',
      summary: 'يزداد الإرهاق بعد المجهود أو الأكل، مما يشير إلى تراجع تحويل الطاقة الهضمية والقدرة الخلوية.',
      modernCorrelate: 'يرتبط كثيراً بانخفاض مخزون الحديد (الفيريتين < 50)، أو نقص فيتامين B12/CoQ10 أو تباطؤ الميتوكوندريا.',
      tcmStrategy: 'قوِّ الطحال عبر الأكل الهادئ والوجبات الدافئة المطهوة جيداً وتمارين المقاومة اللطيفة.',
      favorFoods: ['شوفان مطهو دافئ وشوربات', 'مرق العظم والدجاج والبطاطا الحلوة', 'زنجبيل طازج وجذر الأستراغالوس'],
      minimizeFoods: ['الماء المثلج والسلطات النيئة صباحاً', 'المقالي الثقيلة والسكريات المكررة'],
      acupoints: 'ST-36 (زوسانلي) وCV-6 (بحر تشي)',
      promptQuery: 'اختباري يشير لنقص تشي الطحال والإرهاق. كيف يدعم الفيريتين وفيتامينات B والأكل الدافئ طاقتي؟',
    },
    yang_deficiency: {
      title: 'نقص يانغ الكلى والتدفئة الدرقية',
      tcmName: 'نمط نقص اليانغ (Yang Xu)',
      summary: 'برودة الأطراف المستمرة وبطء الصباح والحاجة للدفء تعكس انخفاض الإنتاج الحراري الاستقلابي.',
      modernCorrelate: 'يعكس غالباً ارتفاع TSH النسبي (> 2.5)، أو ضعف تحويل T3 الحر، أو بطء كورتيزول الصباح.',
      tcmStrategy: 'احمِ دفء أسفل الظهر، وامشِ في شمس الصباح الباكر، ونشط اليانغ بالتوابل الدافئة المعتدلة.',
      favorFoods: ['يخنات دافئة بالزنجبيل والقرفة', 'الجوز والسمسم الأسود والخضار المشوية', 'شاي الهيل والشمر'],
      minimizeFoods: ['العصائر المثلجة والزبادي المبرد', 'الخضار النيئة في الصباح البارد'],
      acupoints: 'KD-3 (تايشي) وGV-4 (بوابة الحيوية)',
      promptQuery: 'كيف يرتبط نقص يانغ الكلى بوظائف الغدة الدرقية TSH/Free T3 وبرودة اليدين والقدمين؟',
    },
    yin_deficiency: {
      title: 'نقص سوائل الين والهدوء العصبي',
      tcmName: 'نمط نقص الين (Yin Xu)',
      summary: 'الأرق المسائي والجفاف والدفء الطفيف عصراً تشير إلى استنزاف مخزون التهدئة والترطيب الخلوي.',
      modernCorrelate: 'يرتبط بتنشيط الجهاز الودي ليلاً أو تسطح انخفاض الكورتيزول المسائي أو الجفاف الخلوي.',
      tcmStrategy: 'غَذِّ الترميم الخلوي قبل الساعة 11 مساءً، وخفف الإضاءة القوية، ومارس التنفس الأنفي البطيء.',
      favorFoods: ['الكمثرى المطهوة والهليون والأفوكادو', 'أوميغا-3 والسمك وبذور الكتان والسمسم', 'شاي الأقحوان وتوت الغوجي'],
      minimizeFoods: ['الإسبريسو بعد العصر والتوابل الحارة', 'الشاشات الساطعة ليلاً'],
      acupoints: 'KD-6 (زاوهاي) وSP-6 (سانينجياو)',
      promptQuery: 'التقييم يبرز نقص الين والأرق والجفاف. كيف يدعم المغنيسيوم والإلكتروليتات ونظافة النوم توازن الين؟',
    },
    phlegm_dampness: {
      title: 'رطوبة الطحال والبطء الاستقلابي',
      tcmName: 'نمط البلغم والرطوبة (Tan Shi)',
      summary: 'الثقل وضبابية الذهن بعد الوجبات والانتفاخ تعكس تراكم رطوبة تعيق الصفاء والحركة.',
      modernCorrelate: 'يرتبط بمقاومة الإنسولين المبكرة (الدهون الثلاثية/إنسولين الصيام) أو اختلال توازن الأمعاء أو بطء العصارة الصفراوية.',
      tcmStrategy: 'جفف الرطوبة بالمشي السريع بعد الأكل والأعشاب الهضمية المرة وفترات راحة بين الوجبات.',
      favorFoods: ['الجرجير والخرشوف والكرفس والفجل', 'قشر اليوسفي المجفف والزنجبيل', 'الحنطة السوداء والفاصوليا'],
      minimizeFoods: ['الألبان الثقيلة والمعجنات والحلويات الباردة', 'التنقير المستمر بين الوجبات'],
      acupoints: 'SP-9 (يينلينغتشيوان) وST-40 (فينغلونغ)',
      promptQuery: 'كيف ترتبط رطوبة الطحال وضبابية الذهن بحساسية الإنسولين وتدفق الصفراء وتخمر الأمعاء؟',
    },
    qi_stagnation: {
      title: 'احتقان تشي الكبد وتوتر العصب المبهم',
      tcmName: 'نمط احتقان تشي (Qi Yu)',
      summary: 'الحساسية للضغط وشد الرقبة والتنهد والاستيقاظ بين 1 و3 فجراً تعكس تقييد تدفق الطاقة السلس.',
      modernCorrelate: 'يتطابق مع انخفاض HRV وزيادة تفاعل الكورتيزول وشد الحجاب الحاجز وحساسية القولون العصبي.',
      tcmStrategy: 'حرر مسار الكبد يومياً بالمشي المنتظم في الهواء الطلق وتمارين فك الجذع والأعشاب العطرية اللطيفة.',
      favorFoods: ['الخضار الورقية والماء بالليمون', 'شاي النعناع والبابونج والورد', 'كمية معتدلة من المخمرات'],
      minimizeFoods: ['الكافيين الزائد مساءً', 'الجلوس المتواصل دون فواصل تنفس'],
      acupoints: 'LR-3 (تايتشونغ) وPC-6 (نيغوان)',
      promptQuery: 'كيف يفسر احتقان تشي الكبد والعصب المبهم الصداع التوتري والاستيقاظ الساعة 3 فجراً؟',
    },
    blood_stasis: {
      title: 'بطء الدورة الدقيقة وركود الدم',
      tcmName: 'نمط ركود الدم (Xue Yu)',
      summary: 'التيبس الثابت وبرودة الأصابع وبطء تعافي الأنسجة تشير إلى كفاءة دون المثلى للدورة الدقيقة.',
      modernCorrelate: 'يرتبط بمرونة الأوعية (أكسيد النيتريك)، أو ارتفاع hs-CRP، أو الجلوس المديد.',
      tcmStrategy: 'نَشِّط الأوعية بلطف عبر المشي الهوائي المعتدل والنباتات الغنية بالبوليفينولات والتنفس الحجابي.',
      favorFoods: ['الشمندر والرمان والكركم مع الفلفل الأسود', 'شاي الزعرور والخضار الداكنة', 'زيت الزيتون البكر وأوميغا-3'],
      minimizeFoods: ['الدهون المتحولة والجلوس > 90 دقيقة', 'التعرض المفاجئ للبرد القارس'],
      acupoints: 'SP-10 (بحر الدم) وLI-4 (هيغو)',
      promptQuery: 'كيف تحسن فحوصات الأوعية الدقيقة وعادات تنشيط الدم في الطب الصيني الدورة الدموية؟',
    },
  },
};

function shortLang(language: string = 'en'): 'en' | 'fr' | 'ar' {
  const code = (language || 'en').split('-')[0].toLowerCase();
  if (code === 'fr' || code === 'ar') return code;
  return 'en';
}

export function getLocalizedQuestions(language: string = 'en'): QuizQuestion[] {
  const lang = shortLang(language);
  if (lang === 'en') return QUESTIONS;
  const dict = QUESTIONS_I18N[lang];
  return QUESTIONS.map((q) => {
    const tr = dict[q.id];
    if (!tr) return q;
    return {
      ...q,
      dimension: tr.dimension,
      prompt: tr.prompt,
      options: q.options.map((opt, idx) => ({
        ...opt,
        label: tr.options[idx]?.label || opt.label,
        sub: tr.options[idx]?.sub || opt.sub,
      })),
    };
  });
}

export function getLocalizedArchetype(key: PatternKey, language: string = 'en'): ArchetypeProfile {
  const base = ARCHETYPES[key] || ARCHETYPES.qi_deficiency;
  const lang = shortLang(language);
  if (lang === 'en') return base;
  const tr = ARCHETYPES_I18N[lang][base.key];
  return tr ? { ...base, ...tr } : base;
}

export function getAxisLabel(key: PatternKey, language: string = 'en'): string {
  const lang = shortLang(language);
  return AXIS_LABELS_I18N[lang][key] || AXIS_LABELS_I18N.en[key];
}

export function findArchetypeBySaved(
  savedTitle?: string,
  savedKey?: string,
  language: string = 'en'
): ArchetypeProfile {
  if (savedKey && savedKey in ARCHETYPES) {
    return getLocalizedArchetype(savedKey as PatternKey, language);
  }
  const allKeys = Object.keys(ARCHETYPES) as PatternKey[];
  for (const k of allKeys) {
    if (
      ARCHETYPES[k].title === savedTitle ||
      ARCHETYPES_I18N.fr[k].title === savedTitle ||
      ARCHETYPES_I18N.ar[k].title === savedTitle
    ) {
      return getLocalizedArchetype(k, language);
    }
  }
  return getLocalizedArchetype('qi_deficiency', language);
}
