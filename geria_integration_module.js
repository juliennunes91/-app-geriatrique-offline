// ═══════════════════════════════════════════════════════════════════════════════
// 🔗 GERIA_INTEGRATION_MODULE — Pont entre PATHOLOGY_RULES_DB et GERIA_RECOS_DB
// ═══════════════════════════════════════════════════════════════════════════════
// Version : 1.0 — Mars 2026
// Prérequis : Charger AVANT geria_engine_v2.js et APRÈS geria_recos_final.js
//   <script src="geria_pathology_rules_v3.js"></script>
//   <script src="geria_recos_final.js"></script>
//   <script src="geria_integration_module.js"></script>  ← CE FICHIER
//   <script src="geria_engine_v2.js"></script>
//
// Ce module fournit :
//   1. REFERENTIEL_CSV_DB — 222 recommandations gériatriques sourcées (8 référentiels)
//   2. RECOS_SUPPLEMENT — 80 règles supplémentaires pour GeriaEngineV2
//   3. CROSS_REFERENCE_PATHO — Mapping PAT_xxx ↔ EV/IN rules
//   4. PATHO_BIO_MONITOR — Protocoles de surveillance biologique par pathologie
//   5. applyFullIntegration() — Fonction de fusion complète
// ═══════════════════════════════════════════════════════════════════════════════

// REFERENTIEL_CSV_DB supprimé (v0.42) : 222 recommandations, jamais lu par l'app.
// L'enrichissement multi-sources est assuré par PIM_DICT dans geria_engine_v2.js.

// REFERENTIEL_CSV_DB retiré v0.43 — données vérifiées redondantes et non référencées


// ═══════════════════════════════════════════════════════════════════════════════
// 2. RECOS_SUPPLEMENT — 80 règles non encore dans GERIA_RECOS_DB
// ═══════════════════════════════════════════════════════════════════════════════
// GeriaEngineV2.buildIndex() les intègre automatiquement à l'index inversé.
// Inclut : règles DEPRESCRIPTION, CAUTION/FORTA, PRISCUS-spécifiques, et
//          nouvelles règles STOPP v3 / Dalleur 2025 non encore converties.
// ═══════════════════════════════════════════════════════════════════════════════

// REVUE 2026-10 : 60 règles de ce module n'avaient que med_keys pour condition, alors que leur
// message affirmait un terrain (« antécédent de cancer du sein », « glaucome à angle fermé »,
// « traitement de l'HTA »…). Une telle règle sort chez TOUT patient qui reçoit la molécule ;
// absorbée sous un critère propre tant que celui-ci sort, elle RESSORT seule dès qu'une
// précision le fait taire (SUP_STOP_001/002, diurétique de l'anse). Chacune a été :
//  - CONDITIONNÉE sur le terrain qu'elle affirme quand GeriaAssist sait le saisir ;
//  - RETIRÉE quand le terrain n'est pas saisissable, quand un critère propre conditionné la
//    double, ou quand c'est un START écrit à l'envers (med_keys au lieu de med_absent) ;
//  - CONSERVÉE telle quelle quand son seul terrain est l'âge (paroxétine, dompéridone…).
// Invariant : runIntegrationTerrainAudit (tests.js).
const RECOS_SUPPLEMENT_INTEGRATION = [
    // SUP_STOP_001 (« Diurétique de l'anse en première ligne pour HTA ») RETIRÉ : import
    // défectueux de STOPP B7 — condition réduite à la seule présence d'un diurétique de
    // l'anse (il sortait chez TOUT patient sous furosémide, HTA ou non, et malgré une
    // indication déclarée), message tronqué, « alternatives » valant « 8 ». Le critère
    // est porté correctement par EV_B07 (HTA, med_absent, précision indication_diu).
    // SUP_STOP_002 (« Diurétique de l'anse pour œdèmes des chevilles isolés ») RETIRÉ,
    // même défaut que SUP_STOP_001 : STOPP B8 réduit à la présence d'un diurétique de
    // l'anse. Masqué sous EV_B08 tant que celui-ci sortait, il RESSORTAIT seul dès qu'une
    // indication déclarée (précision indication_diu) faisait taire EV_B08 — défaisant
    // exactement ce que la précision devait obtenir. Porté par EV_B08.
    // SUP_STOP_003 (« Nifedipine forme immediate ») RETIRÉ — doublon de la règle « Nifédipine à libération immédiate » (clé morte « nifedipine gelules 10mg »).
    {
        "id": "SUP_STOP_004",
        "csv_ref": "RECO_0026",
        "sources": [
            "BEERS",
            "FORTA",
            "PRISCUS",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0026",
        "section": "Cardiovasculaire",
        "titre": "Alpha-1 bloquants comme antihypertenseurs",
        "message": "Traitement de l'HTA (indication premiere ligne ou deuxieme ligne) — Hypotension orthostatique, syncope, augmentation mortalite cardiovasculaire (ALLHAT)",
        "severite": "danger",
        "condition": {
            "med_keys": [
                "doxazosine",
                "prazosine",
                "terazosine",
                "urapidil"
            ],
            "comorbs": ["PAT_005"],
            "contexte_clinique_absent": ["hbp"]
        },
        "alternatives": "Acceptable si indication urologiques (BPH). A eviter comme antihypertenseur seul",
        "forta": "D (FORTA D pour HTA)",
        "priscus": "Oui",
        "nb_sources": 8
    },
    {
        // 5.91 — l'urapidil n'a pas d'indication urologique : une HBP déclarée ne fait pas de lui
        // un traitement de la prostate. Complément exact de SUP_STOP_004 (qui se tait sur HBP).
        "id": "SUP_STOP_004b",
        "csv_ref": "RECO_0026",
        "sources": [
            "BEERS",
            "FORTA",
            "PRISCUS",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0026",
        "section": "Cardiovasculaire",
        "titre": "Alpha-1 bloquants comme antihypertenseurs",
        "message": "Urapidil dans l'HTA (sans indication urologique, même en cas d'HBP) — Hypotension orthostatique, syncope, augmentation mortalite cardiovasculaire (ALLHAT)",
        "severite": "danger",
        "condition": {
            "med_keys": ["urapidil"],
            "comorbs": ["PAT_005"],
            "contexte_clinique": ["hbp"]
        },
        "alternatives": "A eviter comme antihypertenseur : IEC/ARA2, inhibiteur calcique, thiazidique. L'urapidil ne traite pas l'HBP.",
        "forta": "D (FORTA D pour HTA)",
        "priscus": "Oui",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_005",
        "csv_ref": "RECO_0027",
        "sources": [
            "BEERS",
            "FORTA",
            "PRISCUS",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0027",
        "section": "Cardiovasculaire",
        // Flécaïnide et propafénone retirées : EV_PIM_02 porte déjà « classe Ic + cardiopathie
        // structurelle » ; dronédarone retirée : EV_PIM_01 porte « dronédarone + IC ». Les
        // cartes sortaient côte à côte. Reste ce qu'aucune autre règle ne dit.
        "titre": "Sotalol ou disopyramide et insuffisance cardiaque",
        "message": "Insuffisance cardiaque associee ou FEVG alteree (<40%) — Effet proarythmique, inotropisme negatif, decompensation cardiaque",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "sotalol",
                "disopyramide"
            ],
            "comorbs_any": ["PAT_002", "PAT_003"]
        },
        "alternatives": "Sotalol et dronedarone: augmentent mortalite si FEVG alteree. Disopyramide: fort effet anti-cholinergique",
        "forta": "D (FORTA D si FEVG alteree)",
        "priscus": "Oui",
        "nb_sources": 8
    },
    // SUP_STOP_006 (« Amiodarone ») RETIRÉ — terrain affirmé (« association allongeant le QTc ou dysthyroïdie ») non vérifiable par sa condition ; le cumul QT est traité par le moteur QT.
    // SUP_START_007 (« Beta-bloquant ») RETIRÉ — règle START écrite avec med_keys : son sens était inversé (un START propose d'INITIER un traitement absent). Inerte en pratique ; les START utiles sont portés par IN_* (med_absent).
    {
        "id": "SUP_STOP_008",
        "csv_ref": "RECO_0042",
        "sources": [
            "STOPP3",
            "PRISCUS",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "STOPP3-C3",
        "section": "Coagulation",
        "titre": "Aspirine + clopidogrel au long cours prevention AVC",
        "message": "Prevention secondaire AVC (sauf: stent coronaire <12 mois, SCA concurrent, stenose carotidienne symptomatique >50%) — Pas de benefice sur la prevention des recidives au-dela de 4 semaines. Risque hemorragique augmente",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "aspirine"
            ],
            "med_keys_2": [
                "clopidogrel"
            ]
        },
        "alternatives": "Bitherapie antiagregante justifiee uniquement dans les indications specifiees et pour duree limitee",
        "priscus": "Oui",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_009",
        "csv_ref": "RECO_0044",
        "sources": [
            "STOPP3",
            "BEERS",
            "PRISCUS",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "STOPP3-C5",
        "section": "Coagulation",
        "titre": "Antiagregant + anticoagulant",
        "message": "Maladie coronarienne, cerebrovasculaire ou arterielle peripherique STABLE — Pas de benefice additionnel. Risque hemorragique majeur",
        "severite": "warning",
        "condition": {
            "type": "manual_review"
        },
        "_condition_origine": "{\n            \"med_keys\": [\n                \"aspirineclopidogrel  aodavk\"\n            ]\n        }",
        "_motif_quarantaine": "Cle(s) medicament collee(s) a l'import CSV. La regle est deja dans SUPPLEMENT_QUARANTINE (app_analysis.js) et n'est donc pas rendue ; mais la cle collee a fini par matcher PAR ACCIDENT via le repli d'alias du matcheur (ex. \"ains topiques diclofenac gel\" resolvait celecoxib, ibuprofene et ketoprofene). Condition ramenee a manual_review : le moteur la rejette d'emblee et l'audit de resolution des cles ne recolte plus ces chaines. Condition d'origine conservee ci-dessus.",
        "alternatives": "L'anticoagulation seule est suffisante en maladie vasculaire stable hors indication specifique d'antiagregation",
        "priscus": "Oui",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_010",
        "csv_ref": "RECO_0047",
        "sources": [
            "STOPP3",
            "PIM_CHECK"
        ],
        "ref_code": "STOPP3-C8",
        "section": "Coagulation",
        // Lot 5 de l'audit : le titre affirmait « premier épisode », « > 6 mois », « sans facteur
        // persistant » — rien de cela n'est saisi. La règle DEMANDE (info), se tait sur une MTEV
        // en cours ou récidivante (chkMtevActive) et devant une FA, autre indication déclarée.
        // SUP_STOP_011 (EP > 12 mois) y est fusionnée : une seule case « ATCD d'EP / TVP ».
        "titre": "Anticoagulant et antécédent de MTEV : durée et caractère provoqué à vérifier",
        "message": "Anticoagulant oral chez un patient aux antécédents de TVP ou d'EP, sans MTEV en cours ni récidivante déclarée. STOPP : après un premier épisode sans facteur de risque persistant, pas de bénéfice démontré au-delà de 6 mois pour une TVP, de 12 mois pour une EP ; le risque hémorragique, lui, continue. L'application ne connaît ni la date ni le caractère provoqué de l'épisode.",
        "severite": "info",
        "condition": {
            "med_keys": [
                "aod",
                "avk"
            ],
            "contexte_clinique": ["mtev"],
            "contexte_clinique_absent": ["mtev_active"],
            "comorbs_absent": ["PAT_006"]
        },
        "alternatives": "Vérifier la date et le caractère provoqué de l'épisode ; réévaluer la poursuite (à 6 mois pour une TVP, 12 mois pour une EP). Si poursuite justifiée, discuter la dose réduite d'AOD (rivaroxaban 10 mg, apixaban 2,5 mg x 2).",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_011",
        "csv_ref": "RECO_0048",
        "sources": [
            "STOPP3",
            "PIM_CHECK"
        ],
        "ref_code": "STOPP3-C9",
        "section": "Coagulation",
        "titre": "Anticoagulant prolonge premier episode EP",
        "message": "Premier episode d'EP >12 mois sans facteur de risque persistant — Pas de benefice prouve au-dela de 12 mois. Risque hemorragique continu",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "aod",
                "avk"
            ],
            "contexte_clinique": ["mtev"]
        },
        "alternatives": "Reevaluer a 12 mois. Baisser dose AOD (rivaroxaban 10mg, apixaban 2.5mg) si poursuite justifiee",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_012",
        "csv_ref": "RECO_0054",
        "sources": [
            "STOPP3",
            "BEERS",
            "PRISCUS",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "STOPP3-C15",
        "section": "Coagulation",
        "titre": "Oestrogene ou androgene systemique",
        "message": "Antecedent de thrombose veineuse profonde ou embolie pulmonaire — Recidive thromboembolique veneuse",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "oestradiol oralpatch",
                "testosterone"
            ],
            "contexte_clinique": "mtev"
        },
        "alternatives": "CI absolue si ATCD TVP/EP personnel. Exception: oestrogene local (voie vaginale) = risque systemique minimal",
        "priscus": "Oui",
        "nb_sources": 8
    },
    // SUP_START_013 (« Anticoagulant ») RETIRÉ — règle START écrite avec med_keys : son sens était inversé (un START propose d'INITIER un traitement absent). Inerte en pratique ; les START utiles sont portés par IN_* (med_absent).
    {
        "id": "SUP_STOP_014",
        "csv_ref": "RECO_0064",
        "sources": [
            "STOPP3",
            "BEERS",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "STOPP3-D7",
        "section": "SNC",
        "titre": "ISRS",
        "message": "Saignement significatif en cours ou recent (hemorragie digestive, AVC hemorragique) — Risque hemorragique supplementaire par effet antiplaquettaire des ISRS",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "tous les isrs"
            ],
            "contexte_clinique_any": ["atcd_hemorragie", "atcd_hemorragie_digestive"]
        },
        "alternatives": "Evaluer alternative. Si maintien ISRS: protection gastrique (IPP), surveillance hemostase",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_015",
        "csv_ref": "RECO_0080",
        "sources": [
            "STOPP3",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "STOPP3-D23",
        "section": "SNC",
        "titre": "Levodopa ou agoniste dopaminergique pour syndrome parkinsonien iatrogene",
        "message": "Syndrome parkinsonien induit par les antipsychotiques ou autres medicaments (cascade prescriptive) — Cascade iatrogene: augmentation des effets indesirables dopaminergiques sans traiter la cause",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "levodopa",
                "pramipexole",
                "ropinirole"
            ],
            "_note": "Une CASCADE exige son agent causal : la regle sortait sur toute dopatherapie, y compris chez un patient sans neuroleptique ni antiemetique, et sur un ropinirole prescrit pour des jambes sans repos. Elle exige desormais un medicament pourvoyeur de syndrome parkinsonien (med_keys_2), et se tait quand une pathologie qui justifie la dopatherapie est declaree.",
            "med_keys_2": [
                "antipsychotique",
                "metoclopramide",
                "metopimazine",
                "flunarizine",
                "cinnarizine"
            ],
            "comorbs_absent": [
                "PAT_014",
                "PAT_012",
                "PAT_051"
            ]
        },
        "alternatives": "Traitement correct: arreter ou reduire l'agent causal. Si antipsychotique necessaire: changer pour quetiapine/clozapine",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_016",
        "csv_ref": "RECO_0083",
        "sources": [
            "BEERS",
            "FORTA",
            "PRISCUS",
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0083",
        "section": "SNC",
        "titre": "Paroxetine",
        "message": "Tout patient age (quelle que soit l'indication) — Effet anticholinergique fort parmi les ISRS (ACB=1-2). Hyponatremie. Syndrome de sevrage severe. Interactions CYP2D6",
        "severite": "danger",
        "condition": {
            "med_keys": [
                "paroxetine"
            ]
        },
        "alternatives": "Sertraline, escitalopram, ou mirtazapine preferes chez le sujet age",
        "forta": "D (FORTA: paroxetine D)",
        "priscus": "Oui",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_017",
        "csv_ref": "RECO_0084",
        "sources": [
            "FORTA",
            "PRISCUS",
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0084",
        "section": "SNC",
        "titre": "Fluoxetine",
        "message": "Sujet age (particulierement si associe a d'autres medications) — Longue demi-vie (norfluoxetine actif t1/2 = 7-9 jours), risque accumulation, interactions CYP2D6 majeures, hyponatremie",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "fluoxetine"
            ]
        },
        "alternatives": "Escitalopram ou sertraline preferes chez le sujet age",
        "forta": "D (FORTA: C)",
        "priscus": "Oui",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_018",
        "csv_ref": "RECO_0085",
        "sources": [
            "BEERS",
            "FORTA",
            "PRISCUS",
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0085",
        "section": "SNC",
        "titre": "Barbituriques",
        "message": "Tout usage (sauf epilepsie refractaire sous surveillance specialisee) — Dependance, confusion, chutes, interactions enzymatiques majeures (inducteurs CYP)",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "phenobarbital",
                "pentobarbital"
            ]
        },
        "alternatives": "Exception: phenobarbital pour epilepsie refractaire si indication specialisee",
        "forta": "D (FORTA D)",
        "priscus": "Oui",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_019",
        "csv_ref": "RECO_0086",
        "sources": [
            "BEERS",
            "FORTA",
            "PRISCUS",
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0086",
        "section": "SNC",
        "titre": "Medicaments myorelaxants",
        "message": "Tout patient age — Sedation excessive, confusion, chutes, effets anticholinergiques, tolerance limitee chez le sujet age",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "carisoprodol",
                "chlorzoxazone",
                "cyclobenzaprine",
                "methocarbamol",
                "orphenadrine",
                "tizanidine"
            ]
        },
        "alternatives": "Thiocolchicoside: usage court <7j uniquement. Baclofen: titration tres prudente, accumulation si IRC",
        "forta": "D (FORTA D: plupart des myorelaxants)",
        "priscus": "Oui",
        "nb_sources": 8
    },
    // SUP_START_020 (« ISRS (ou IRSNA si ISRS CI, ou pregabaline) ») RETIRÉ — règle START écrite avec med_keys : son sens était inversé (un START propose d'INITIER un traitement absent). Inerte en pratique ; les START utiles sont portés par IN_* (med_absent).
    // SUP_START_021 (« Agoniste dopaminergique ») RETIRÉ — règle START écrite avec med_keys : son sens était inversé (un START propose d'INITIER un traitement absent). Inerte en pratique ; les START utiles sont portés par IN_* (med_absent).
    // SUP_START_022 (« Propranolol ») RETIRÉ — règle START écrite avec med_keys : son sens était inversé (un START propose d'INITIER un traitement absent). Inerte en pratique ; les START utiles sont portés par IN_* (med_absent).
    // SUP_START_023 (« Chelateurs du phosphore ») RETIRÉ — règle START écrite avec med_keys : son sens était inversé (un START propose d'INITIER un traitement absent). Inerte en pratique ; les START utiles sont portés par IN_* (med_absent).
    // SUP_START_024 (« Analogue de l'erythropoietine ») RETIRÉ — règle START écrite avec med_keys : son sens était inversé (un START propose d'INITIER un traitement absent). Inerte en pratique ; les START utiles sont portés par IN_* (med_absent).
    {
        "id": "SUP_STOP_025",
        "csv_ref": "RECO_0111",
        "sources": [
            "STOPP3",
            "PIM_CHECK"
        ],
        "ref_code": "STOPP3-F4",
        "section": "Gastro",
        "titre": "Fer oral a doses elevees",
        "message": "Doses elevees de fer oral (equivalent en element fer >200 mg/j) — Pas d'amelioration de l'absorption au-dela de ces doses. Effets indesirables digestifs augmentes",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "ferreux",
                "ferrique"
            ],
            "contexte_clinique": "dose_fer_elevee",
            "_med_keys_legacy_dropped": [
                "fumarate ferreux 600 mgj",
                "sulfate ferreux 600 mgj",
                "gluconate ferreux 1800 mgj"
            ]
        },
        "alternatives": "Dose maximale utile: 100-200 mg/j d'element fer. Si malabsorption: fer IV prefere",
        "nb_sources": 8
    },
    // SUP_STOP_026 (« Antiagregant ou anticoagulant ») RETIRÉ — terrain affirmé (ectasie vasculaire antrale gastrique) non saisissable dans GeriaAssist.
    {
        "id": "SUP_STOP_027",
        "csv_ref": "RECO_0115",
        "sources": [
            "STOPP3",
            "BEERS",
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "STOPP3-F8",
        "section": "Gastro",
        "titre": "Acetate de megestrol",
        "message": "Stimulation de l'appetit chez le sujet age (quelle qu'en soit l'indication) — Thrombose (MTEV), oedemes, insuffisance surrenalienne, mortalite sans efficacite prouvee",
        "severite": "danger",
        "condition": {
            "med_keys": [
                "megestrol"
            ]
        },
        "alternatives": "Complement nutritionnel oral, evaluation nutritionnelle dietetique. Mirtazapine si depression+anorexie associees",
        "nb_sources": 8
    },
    // SUP_START_028 (« Fibre alimentaire ») RETIRÉ — règle START écrite avec med_keys : son sens était inversé (un START propose d'INITIER un traitement absent). Inerte en pratique ; les START utiles sont portés par IN_* (med_absent).
    // SUP_START_029 (« Probiotiques ») RETIRÉ — règle START écrite avec med_keys : son sens était inversé (un START propose d'INITIER un traitement absent). Inerte en pratique ; les START utiles sont portés par IN_* (med_absent).
    // SUP_START_030 (« Eradication H.pylori ») RETIRÉ — règle START écrite avec med_keys : son sens était inversé (un START propose d'INITIER un traitement absent). Inerte en pratique ; les START utiles sont portés par IN_* (med_absent).
    {
        "id": "SUP_STOP_031",
        "csv_ref": "RECO_0124",
        "sources": [
            "STOPP3",
            "PRISCUS",
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "STOPP3-G2",
        "section": "Respiratoire",
        "titre": "Corticosteroides systemiques a la place des inhales dans BPCO",
        "message": "Traitement de maintenance BPCO moderee a severe (a la place des CSI inhales) — Effets indesirables systemiques des corticosteroides (diabete, osteoporose, infections)",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "prednisolone",
                "methylprednisolone"
            ],
            "comorbs": ["PAT_023"]
        },
        "alternatives": "CSI inhales (fluticasone, budesonide) sont le standard de soin. Corticosteroides systemiques uniquement pour exacerbations aigues",
        "priscus": "Oui",
        "nb_sources": 8
    },
    // SUP_START_032 (« LAMA ou LABA ») RETIRÉ — règle START écrite avec med_keys : son sens était inversé (un START propose d'INITIER un traitement absent). Inerte en pratique ; les START utiles sont portés par IN_* (med_absent).
    // SUP_START_033 (« Oxygenotherapie de longue duree ») RETIRÉ — règle START écrite avec med_keys : son sens était inversé (un START propose d'INITIER un traitement absent). Inerte en pratique ; les START utiles sont portés par IN_* (med_absent).
    // SUP_STOP_034 (« Corticoide systemique au long cours en monotherapie ») RETIRÉ — terrain affirmé (polyarthrite rhumatoïde) non saisissable dans GeriaAssist.
    {
        "id": "SUP_STOP_035",
        "csv_ref": "RECO_0134",
        "sources": [
            "STOPP3",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "STOPP3-H5",
        "section": "Musculo",
        "titre": "Corticoide systemique pour arthrose",
        "message": "Arthrose (toute localisation) — Pas d'indication systemique dans l'arthrose. Effets indesirables majeurs (sauf injection intra-articulaire)",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "prednisolone",
                "methylprednisolone"
            ],
            "contexte_clinique": "arthrose"
        },
        "alternatives": "Injections intra-articulaires de corticoide: indication limitee, maximum 3/an par articulation",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_036",
        "csv_ref": "RECO_0137",
        "sources": [
            "STOPP3",
            "BEERS",
            "PRISCUS",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "STOPP3-H8",
        "section": "Musculo",
        "titre": "Bisphosphonates oraux",
        "message": "Antecedent d'oesophagite, gastrite, duodenite, ulcere gastroduodenal ou saignement digestif haut (actuel ou recent) — Rechute ou exacerbation de la maladie oesogastrique",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "alendronate",
                "risedronate",
                "ibandronate"
            ],
            "contexte_clinique_any": ["atcd_ulcere", "dysphagie"]
        },
        "alternatives": "Bisphosphonate IV (acide zoledronique 1x/an) si voie orale contre-indiquee. Denosumab: alternative",
        "priscus": "Oui",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_037",
        "csv_ref": "RECO_0139",
        "sources": [
            "BEERS",
            "FORTA",
            "PRISCUS",
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0139",
        "section": "Musculo",
        "titre": "Indomethacine et ketorolac",
        "message": "Tout patient age (voie orale ou parenterale) — Risque plus eleve d'effets indesirables que les autres AINS (GI, renaux, SNC, hematologiques)",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "indometacine",
                "ketorolac"
            ]
        },
        "alternatives": "Alternatives: paracetamol, AINS selectifs COX-2 si necessary",
        "forta": "D (FORTA D)",
        "priscus": "Oui",
        "nb_sources": 8
    },
    // SUP_START_038 (« Traitement de fond (DMARD) rhumatologie ») RETIRÉ — règle START écrite avec med_keys : son sens était inversé (un START propose d'INITIER un traitement absent). Inerte en pratique ; les START utiles sont portés par IN_* (med_absent).
    {
        "id": "SUP_START_039",
        "csv_ref": "RECO_0141",
        "sources": [
            "STOPP3",
            "BEERS",
            "FORTA",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "START3-H2",
        "section": "Musculo",
        "titre": "Bisphosphonate + Vitamine D + Calcium",
        "message": "Corticotherapie systemique au long cours (>3 mois) — Prevention de l'osteoporose induite par les corticosteroides",
        "severite": "warning",
        "condition": {
            "type": "manual_review"
        },
        "_condition_origine": "{\n            \"med_keys\": [\n                \"alendronaterisedronate  cholecalciferol  calcium\"\n            ]\n        }",
        "_motif_quarantaine": "Cle(s) medicament collee(s) a l'import CSV. La regle est deja dans SUPPLEMENT_QUARANTINE (app_analysis.js) et n'est donc pas rendue ; mais la cle collee a fini par matcher PAR ACCIDENT via le repli d'alias du matcheur (ex. \"ains topiques diclofenac gel\" resolvait celecoxib, ibuprofene et ketoprofene). Condition ramenee a manual_review : le moteur la rejette d'emblee et l'audit de resolution des cles ne recolte plus ces chaines. Condition d'origine conservee ci-dessus.",
        "alternatives": "Bisphosphonate des la premiere prescription de corticoide >3 mois. Densitometrie osseuse a la baseline",
        "forta": "A (FORTA A)",
        "nb_sources": 8
    },
    {
        "id": "SUP_START_040",
        "csv_ref": "RECO_0145",
        "sources": [
            "STOPP3",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "START3-H6",
        "section": "Musculo",
        "titre": "Traitement anti-resorptif apres arret denosumab",
        "message": "Apres arret de >=2 doses de denosumab (effet rebond documente) — Prevention du rebond de resorption osseuse et des fractures vertebrales post-arret denosumab",
        "severite": "warning",
        "condition": {
            "type": "manual_review"
        },
        "_condition_origine": "{\n            \"med_keys\": [\n                \"bisphosphonate alendronate\",\n                \"acide zoledronique\"\n            ]\n        }",
        "_motif_quarantaine": "Cle(s) medicament collee(s) a l'import CSV. La regle est deja dans SUPPLEMENT_QUARANTINE (app_analysis.js) et n'est donc pas rendue ; mais la cle collee a fini par matcher PAR ACCIDENT via le repli d'alias du matcheur (ex. \"ains topiques diclofenac gel\" resolvait celecoxib, ibuprofene et ketoprofene). Condition ramenee a manual_review : le moteur la rejette d'emblee et l'audit de resolution des cles ne recolte plus ces chaines. Condition d'origine conservee ci-dessus.",
        "alternatives": "Bisphosphonate IV (acide zoledronique) 3-6 mois apres derniere injection denosumab = plus efficace",
        "nb_sources": 8
    },
    {
        "id": "SUP_START_041",
        "csv_ref": "RECO_0146",
        "sources": [
            "STOPP3",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "START3-H7",
        "section": "Musculo",
        "titre": "Traitement anti-resorptif apres arret teriparatide",
        "message": "Apres arret de teriparatide ou abaloparatide (prevention perte du gain osseux) — Prevention de la perte de la densite osseuse acquise sous teriparatide",
        "severite": "warning",
        "condition": {
            "type": "manual_review"
        },
        "_condition_origine": "{\n            \"med_keys\": [\n                \"bisphosphonate ou denosumab\"\n            ]\n        }",
        "_motif_quarantaine": "Cle(s) medicament collee(s) a l'import CSV. La regle est deja dans SUPPLEMENT_QUARANTINE (app_analysis.js) et n'est donc pas rendue ; mais la cle collee a fini par matcher PAR ACCIDENT via le repli d'alias du matcheur (ex. \"ains topiques diclofenac gel\" resolvait celecoxib, ibuprofene et ketoprofene). Condition ramenee a manual_review : le moteur la rejette d'emblee et l'audit de resolution des cles ne recolte plus ces chaines. Condition d'origine conservee ci-dessus.",
        "alternatives": "Sans relais anti-resorptif: perte rapide du benefice osseux dans les 12-18 mois",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_042",
        "csv_ref": "RECO_0150",
        "sources": [
            "STOPP3",
            "BEERS",
            "PRISCUS",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "STOPP3-I2",
        "section": "Urogénital",
        "titre": "Antimuscarinique systemique",
        "message": "Glaucome a angle ferme — Exacerbation aigue du glaucome",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "oxybutynine",
                "tolterodine",
                "solifenacine",
                "darifenacine",
                "fesoterodine",
                "trospium"
            ],
            "contexte_clinique": "glaucome"
        },
        "alternatives": "Mirabegron: alternative si glaucome. Consultation ophtalmo pour confirmer le type de glaucome",
        "priscus": "Oui",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_043",
        "csv_ref": "RECO_0151",
        "sources": [
            "STOPP3",
            "PRISCUS",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "STOPP3-I3",
        "section": "Urogénital",
        "titre": "Antimuscarinique systemique",
        "message": "Symptomes du bas appareil urinaire lies a une HBP avec volume post-mictionnel eleve (>200 mL) — Retention urinaire aigue chez l'homme age",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "oxybutynine",
                "tolterodine",
                "solifenacine",
                "darifenacine",
                "fesoterodine"
            ],
            "contexte_clinique": "hbp"
        },
        "alternatives": "Mesurer le residu post-mictionnel systematiquement. Si >200 mL: eviter tout antimuscarinique",
        "priscus": "Oui",
        "nb_sources": 8
    },
    // Clé morte réparée et terrain conditionné (revue 2026-10).
    {
        "id": "SUP_STOP_044",
        "csv_ref": "RECO_0155",
        "sources": [
            "STOPP3",
            "PIM_CHECK"
        ],
        "ref_code": "STOPP3-I7",
        "section": "Urogénital",
        "titre": "Duloxétine chez un patient incontinent : vérifier l'indication",
        "message": "Dans l'incontinence urinaire, la duloxétine n'a d'indication que dans l'incontinence d'EFFORT ; elle est sans effet dans l'incontinence par urgenturie, et ses effets indésirables (nausées, hyponatrémie, chutes) demeurent. Si elle est prescrite pour l'incontinence, en vérifier le type.",
        "severite": "warning",
        "condition": { "med_keys": ["duloxetine"], "contexte_clinique": "incontinence" },
        "alternatives": "Duloxetine: uniquement dans l'incontinence d'effort (stress). Antimuscarinique ou mirabegron si urgence",
        "nb_sources": 8
    },
    // SUP_START_045 (« Inhibiteur de la 5-alpha reductase ») RETIRÉ — règle START écrite avec med_keys : son sens était inversé (un START propose d'INITIER un traitement absent). Inerte en pratique ; les START utiles sont portés par IN_* (med_absent).
    // SUP_START_046 (« Oestrogene local voie vaginale ») RETIRÉ — règle START écrite avec med_keys : son sens était inversé (un START propose d'INITIER un traitement absent). Inerte en pratique ; les START utiles sont portés par IN_* (med_absent).
    // SUP_START_047 (« Oestrogene local voie vaginale ») RETIRÉ — règle START écrite avec med_keys : son sens était inversé (un START propose d'INITIER un traitement absent). Inerte en pratique ; les START utiles sont portés par IN_* (med_absent).
    // SUP_START_048 (« Inhibiteur de la PDE5 ») RETIRÉ — règle START écrite avec med_keys : son sens était inversé (un START propose d'INITIER un traitement absent). Inerte en pratique ; les START utiles sont portés par IN_* (med_absent).
    // SUP_STOP_049 RÉTABLI sous sa forme juste (revue 2026-10). Son message affirmait un
    // « antécédent de cancer du sein » (STOPP J5) qu'aucune saisie ne vérifie ; le retirer
    // avait supprimé la SEULE alerte sur l'œstrogène systémique. Le critère juste est celui
    // de Beers 2023 : éviter l'œstrogène systémique chez la femme âgée, quel que soit le
    // terrain. Il se tait devant une maladie artérielle déclarée, où SUP_STOP_051 porte un
    // motif plus fort — une molécule, une carte.
    {
        "id": "SUP_STOP_049",
        "csv_ref": "RECO_0166",
        "sources": [
            "BEERS"
        ],
        "ref_code": "BEERS-2023-ESTROGENS",
        "section": "Endocrine",
        "titre": "Œstrogène systémique (oral ou patch) chez la femme âgée",
        "message": "Œstrogène systémique chez la femme âgée — Beers 2023 : à éviter (potentiel carcinogène pour le sein et l'endomètre ; aucune protection cardiovasculaire ni cognitive démontrée).",
        "severite": "warning",
        "condition": { "med_keys": ["estradiol", "estrogenes conjugues"], "comorbs_absent": ["PAT_004", "PAT_007", "PAT_008"] },
        "alternatives": "Œstrogène par voie vaginale à faible dose : acceptable (exposition systémique minimale). Réévaluer l'indication et la durée.",
        "nb_sources": 1
    },
    {
        "id": "SUP_STOP_050",
        "csv_ref": "RECO_0167",
        "sources": [
            "STOPP3",
            "BEERS",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "STOPP3-J6",
        "section": "Endocrine",
        "titre": "Oestrogene systemique (oral ou patch)",
        "message": "Antecedent de thrombose veineuse profonde ou embolie pulmonaire — Recidive thromboembolique",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "oestradiol oral",
                "patch",
                "oestrogenes conjugues"
            ],
            "contexte_clinique": "mtev"
        },
        "alternatives": "CI absolue si ATCD TVP/EP. Exception: oestrogene local (vaginal) - voir I3/I4",
        "nb_sources": 8
    },
    // Clé morte réparée et terrain conditionné (revue 2026-10).
    {
        "id": "SUP_STOP_051",
        "csv_ref": "RECO_0168",
        "sources": [
            "STOPP3",
            "BEERS",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "STOPP3-J7",
        "section": "Endocrine",
        "titre": "Œstrogène systémique et maladie artérielle établie",
        "message": "Maladie artérielle établie (coronaropathie, AVC/AIT, artériopathie des membres inférieurs) sous œstrogène systémique — risque de thrombose artérielle aiguë.",
        "severite": "warning",
        "condition": { "med_keys": ["estradiol", "estrogenes conjugues"], "comorbs_any": ["PAT_004", "PAT_007", "PAT_008"] },
        "alternatives": "CI si maladie arterielle etablie. Oestrogene seul transdermal: profil thromboembolique plus favorable",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_052",
        "csv_ref": "RECO_0169",
        "sources": [
            "STOPP3",
            "BEERS",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "STOPP3-J8",
        "section": "Endocrine",
        "titre": "Oestrogene systemique sans progestatif",
        "message": "Uterus intact (non hypersterectomisee) — Cancer de l'endometre (hyperplasie puis neoplasie endometriale)",
        "severite": "warning",
        "condition": {
            "type": "manual_review"
        },
        "_condition_origine": "{\n            \"med_keys\": [\n                \"oestradiol seul oral ou patch\"\n            ]\n        }",
        "_motif_quarantaine": "Cle(s) medicament collee(s) a l'import CSV. La regle est deja dans SUPPLEMENT_QUARANTINE (app_analysis.js) et n'est donc pas rendue ; mais la cle collee a fini par matcher PAR ACCIDENT via le repli d'alias du matcheur (ex. \"ains topiques diclofenac gel\" resolvait celecoxib, ibuprofene et ketoprofene). Condition ramenee a manual_review : le moteur la rejette d'emblee et l'audit de resolution des cles ne recolte plus ces chaines. Condition d'origine conservee ci-dessus.",
        "alternatives": "Oestrogene seul uniquement si hysterectomie. Si uterus present: oestrogene+progestatif obligatoire",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_053",
        "csv_ref": "RECO_0172",
        "sources": [
            "BEERS",
            "FORTA",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0172",
        "section": "Endocrine",
        "titre": "Insuline en schéma « sliding scale » seule (sans basale)",
        "message": "Diabétique sous insuline sliding scale SEULE (sans insuline basale) — alternance hypoglycémies / hyperglycémies, contrôle glycémique médiocre. PIM Beers 2023 / FORTA chez le sujet âgé.",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "insuline aspart", "insuline lispro", "insuline glulisine",
                "insuline humaine",
                "insuline glargine", "insuline detemir", "insuline degludec"
            ],
            "contexte_clinique": "sliding_scale"
        },
        "alternatives": "Schéma basal-bolus préféré. Si injection unique : insuline basale (glargine, degludec) 1×/j plus prédictible. Cible HbA1c individualisée (ADA 2025).",
        "forta": "C/D (FORTA)",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_054",
        "csv_ref": "RECO_0173",
        "sources": [
            "BEERS",
            "FORTA",
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0173",
        "section": "Endocrine",
        "titre": "Testosterone ou androgene",
        "message": "\"Homme age avec hypogonadisme non confirme biologiquement ou symptomes vagues de \"\"vieillissement\"\"\" — Risque thrombotique (MTEV, AVC, IDM), polyglobulie, apnee du sommeil aggravee, cancer prostate",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "testosterone"
            ]
        },
        "alternatives": "Indiquer uniquement si hypogonadisme confirme (testosterone totale <8 nmol/L) + symptomes. Surveillance PSA, NFS, hematocrite",
        "forta": "D (FORTA D)",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_055",
        "csv_ref": "RECO_0174",
        "sources": [
            "BEERS",
            "FORTA",
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0174",
        "section": "Endocrine",
        "titre": "Hormone de croissance (GH)",
        "message": "Traitement de l'aging ou amelioration des performances physiques (anti-aging) — Risque de diabete, oedemes, syndrome du canal carpien, neoplasie",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "somatropine",
                "somatropin"
            ]
        },
        "alternatives": "Indication limitee: deficit severe confirme en GH d'origine hypothalamo-hypophysaire",
        "forta": "D (FORTA D)",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_056",
        "csv_ref": "RECO_0186",
        "sources": [
            "STOPP3",
            "BEERS",
            "PRISCUS",
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "STOPP3-K11",
        "section": "Chutes",
        "titre": "Antihypertenseurs d'action centrale chez chuteur",
        "message": "Patient avec antecedent de chutes (ou TOUT patient age en prevention) — Alteration du sensorium, hypotension orthostatique",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "methyldopa",
                "clonidine",
                "moxonidine",
                "rilmenidine",
                "guanfacine"
            ]
        },
        "alternatives": "Ces molecules sont inappropriees chez le sujet age quelle que soit l'indication. Substituer systematiquement",
        "priscus": "Oui",
        "nb_sources": 8
    },
    // SUP_STOP_057 (« Opioide longue duree seul sans opioide de secours ») RETIRÉ — terrain invérifiable : GeriaAssist ne distingue ni la forme LP de l'opioïde ni l'absence d'interdose.
    // SUP_STOP_058 (« Patch de lidocaine pour arthrose chronique ») RETIRÉ — lidocaïne en patch absente de MASTER_DB (clé morte) ; le terrain « arthrose » ne dirait pas l'indication du patch.
    // SUP_START_059 (« Vaccin SARS-CoV2 ») RETIRÉ — règle START écrite avec med_keys : son sens était inversé (un START propose d'INITIER un traitement absent). Inerte en pratique ; les START utiles sont portés par IN_* (med_absent).
    {
        "id": "SUP_DEP_060",
        "csv_ref": "RECO_0202",
        "sources": [
            "BEERS",
            "FORTA",
            "PRISCUS",
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0202",
        "section": "Cardiovasculaire",
        "titre": "Statines (STOPP/FRAIL)",
        "message": "Patient fragile severe (CFS >=6) ou esperance de vie estimee <1 an (soins palliatifs) — Rapport benefice/risque defavorable: pas de benefice cardiovasculaire documente sur horizon de vie residuel",
        "severite": "info",
        "condition": {
            "med_keys": [
                "atorvastatine",
                "rosuvastatine",
                "simvastatine"
            ],
            "fragilite": "severe"
        },
        "alternatives": "Arreter progressivement les statines chez le patient en fin de vie ou fragilite severe. Benefice preventif nul a court terme",
        "forta": "D (FORTA D: fragilite severe)",
        "priscus": "Oui",
        "nb_sources": 8
    },
    {
        "id": "SUP_DEP_061",
        "csv_ref": "RECO_0203",
        "sources": [
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0203",
        "section": "Cardiovasculaire",
        "titre": "Antihypertenseurs (STOPP/FRAIL)",
        "message": "Patient fragile severe avec PA bien controlee, hypotension orthostatique ou asthenie severe — \"Risque de chutes, d'hypotension, d'insuffisance renale aigue",
        "severite": "info",
        "condition": {
            "med_keys": [
                "iec",
                "ara2",
                "inhibiteur calcique",
                "beta-bloquants",
                "diuretiques"
            ],
            "fragilite": "severe"
        },
        "alternatives": "8",
        "nb_sources": 0
    },
    {
        "id": "SUP_DEP_062",
        "csv_ref": "RECO_0204",
        "sources": [
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0204",
        "section": "Coagulation",
        "titre": "Anticoagulants (STOPP/FRAIL)",
        "message": "Patient fragile severe avec risque de chute tres eleve (CFS >=7) et risque hemorragique majeur sans MTE recente — Rapport risque hemorragique/benefice antithrombotique defavorable chez le chuteur extreme",
        "severite": "info",
        "condition": {
            "med_keys": [
                "aod",
                "avk"
            ],
            "fragilite": "severe"
        },
        "alternatives": "Decision individuelle, multidisciplinaire. Discussions avec le patient et les proches. Continuer si FA + risque AVC tres eleve (CHA2DS2 >6)",
        "nb_sources": 8
    },
    {
        "id": "SUP_DEP_063",
        "csv_ref": "RECO_0205",
        "sources": [
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0205",
        "section": "Endocrine",
        "titre": "Bisphosphonates (STOPP/FRAIL)",
        "message": "Patient fragile severe ou esperance de vie <3 ans (pas de benefice fracturaire documente sur horizon court) — Pas de benefice osseux significatif avant 1-3 ans. Effets indesirables gastrointestinaux et renaux",
        "severite": "info",
        "condition": {
            "med_keys": [
                "alendronate",
                "risedronate",
                "acide zoledronique"
            ],
            "fragilite": "severe"
        },
        "alternatives": "Arreter si fragilite severe. Continuer vitamin D + calcium si carence confirmee (benefice sur chutes)",
        "nb_sources": 8
    },
    {
        "id": "SUP_DEP_064",
        "csv_ref": "RECO_0206",
        "sources": [
            "BEERS",
            "FORTA",
            "PRISCUS",
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0206",
        "section": "Gastro",
        "titre": "IPP (STOPP/FRAIL)",
        "message": "Patient fragile sans indication clara (pas de RGO, pas d'ulcere, pas de corticoide/AINS, pas d'antiagregant) — Effets indesirables cumules: hypomagnesemie, fractures, infections. Polypharmacie",
        "severite": "info",
        "condition": {
            "med_keys": [
                "ipp omeprazole",
                "pantoprazole",
                "etc"
            ],
            "fragilite": "severe"
        },
        "alternatives": "Les IPP sont tres largement sur-prescrits. Tentative d'arret par reduction graduelle dans les 4-8 semaines si pas d'indication",
        "forta": "C (FORTA: sans indication)",
        "priscus": "Oui",
        "nb_sources": 8
    },
    {
        "id": "SUP_DEP_065",
        "csv_ref": "RECO_0207",
        "sources": [
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0207",
        "section": "Métabolisme",
        "titre": "Deprescription preventive globale chez le fragile severe (STOPP/FRAIL)",
        "message": "Patient fragile severe (CFS >=7) ou en fin de vie avec ordonnance chargee (polypharmacie >=10 medicaments) — Elimination des medicaments preventifs dont le benefice se manifeste a un horizon superieur a l'esperance de vie. Reduction des effets indesirables, amelioration de la qualite de vie",
        "severite": "info",
        "condition": {
            "_commentaire": "Cles remises aux formes qui RESOLVENT reellement : les pluriels d'origine (statines, antihypertenseurs, bisphosphonates) resolvaient mal ou pas du tout — \"bisphosphonates\" ne captait que le denosumab, \"antihypertenseurs\" que les antihypertenseurs centraux. Les trois cles en prose (aspirine prevention primaire, multivitamines sans carence, supplements sans indication) sont RETIREES : elles designent une INDICATION, non un medicament, et ne pourront jamais resoudre.",
            "med_keys": [
                "statine",
                "antihypertenseur",
                "bisphosphonate"
            ],
            "fragilite": "severe"
        },
        "alternatives": "Approche STOPP/FRAIL: revue systematique de toutes les medications preventives en fin de vie. Score FRAIL ou CFS avant deprescription",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_066",
        "csv_ref": "RECO_0208",
        "sources": [
            "BEERS",
            "PRISCUS",
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0208",
        "section": "SNC",
        "titre": "Chlorpromazine, thioridazine, melperone (fortes doses)",
        "message": "Tout patient age (PRISCUS 2.0) — Effets anticholinergiques majeurs, risque de chutes, QTc prolongation (thioridazine surtout)",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "chlorpromazine",
                "thioridazine",
                "melperone"
            ]
        },
        "alternatives": "Thioridazine: usage tres restreint (retinopathie pigmentaire, arythmies). Non disponible dans de nombreux pays",
        "priscus": "Oui",
        "nb_sources": 8
    },
    // SUP_STOP_067 (« Antiarythmiques classe Ic en premisses chez le sujet age ») RETIRÉ — doublon non conditionné d'EV_PIM_02 (flécaïnide/propafénone + cardiopathie, comorbs_any).
    {
        "id": "SUP_STOP_068",
        "csv_ref": "RECO_0210",
        "sources": [
            "BEERS",
            "FORTA",
            "PRISCUS",
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0210",
        "section": "SNC",
        "titre": "Amitriptyline a fortes doses (>75 mg/j)",
        "message": "Tout patient age (PRISCUS 2.0: dose seuil) — Effets anticholinergiques, cardiotoxicite, risque de chutes proportionnels a la dose",
        "severite": "danger",
        "condition": {
            "med_keys": [
                "amitriptyline"
            ],
            "contexte_clinique": "dose_amitriptyline_elevee"
        },
        "alternatives": "Amitriptyline a eviter chez le sujet age. Si utilise: dose minimale (<25-50 mg/j), duree courte",
        "forta": "D (FORTA D)",
        "priscus": "Oui",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_069",
        "csv_ref": "RECO_0211",
        "sources": [
            "BEERS",
            "FORTA",
            "PRISCUS",
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0211",
        "section": "Endocrine",
        "titre": "Glibenclamide et glimepiride",
        "message": "Diabete de type 2 chez sujet age >65 ans — Hypoglycemies prolongees et severes (surtout glibenclamide t1/2 long, metabolites actifs)",
        "severite": "danger",
        "condition": {
            "med_keys": [
                "glibenclamide",
                "glimepiride"
            ]
        },
        "alternatives": "Preferer gliclazide LP ou DPP-4 inhibiteur ou metformine selon DFG. Cibles glycemiques moins strictes apres 75 ans",
        "forta": "D (FORTA D)",
        "priscus": "Oui",
        "nb_sources": 8
    },
    // SUP_CAUT_070 (« Digoxine FORTA C (IC) ») RETIRÉ — doublon non conditionné d'EV_FORTA_02 (digoxine dans l'IC, comorbs_any).
    {
        "id": "SUP_CAUT_071",
        "csv_ref": "RECO_0213",
        "sources": [
            "FORTA",
            "PRISCUS",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0213",
        "section": "Cardiovasculaire",
        "titre": "Amiodarone FORTA C (FA refractaire)",
        "message": "FA refractaire aux autres traitements — FORTA C: efficace mais toxicite cumulee importante (thyroide, poumon, hepatique, oculaire, QT)",
        "severite": "info",
        "condition": {
            "med_keys": [
                "amiodarone"
            ],
            "comorbs": ["PAT_006"]
        },
        "alternatives": "Surveillance semi-annuelle: TSH+FT4, bilan hepatique, EFR+radio thorax, bilan ophtalmique",
        "forta": "C (FORTA C)",
        "priscus": "Oui",
        "nb_sources": 8
    },
    {
        "id": "SUP_CAUT_072",
        "csv_ref": "RECO_0214",
        "sources": [
            "BEERS",
            "FORTA",
            "PRISCUS",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0214",
        "section": "SNC",
        "titre": "Pregabaline et gabapentine FORTA C/D",
        "message": "Neuropathie, epilepsie ou anxiete generalisee — FORTA C: efficace mais risque de sedation, confusion, chutes, abus/dependance chez le sujet age",
        "severite": "info",
        "condition": {
            "med_keys": [
                "pregabaline",
                "gabapentine"
            ]
        },
        "alternatives": "8",
        "forta": "\"C/D (FORTA C: indication neuropathie",
        "priscus": "D: si hors indication)\"",
        "nb_sources": 0
    },
    {
        "id": "SUP_CAUT_073",
        "csv_ref": "RECO_0215",
        "sources": [
            "BEERS",
            "FORTA",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0215",
        "section": "Musculo",
        "titre": "AINS topiques FORTA B",
        "message": "Arthrose localisee accessible topiquement (genou, mains, epaules) — FORTA B: efficacite sur la douleur locale comparable aux AINS oraux avec moins d'effets systemiques",
        "severite": "info",
        "condition": {
            "type": "manual_review"
        },
        "_condition_origine": "{\n            \"med_keys\": [\n                \"ains topiques diclofenac gel\",\n                \"ketoprofene gel\",\n                \"ibuprofene topique\"\n            ]\n        }",
        "_motif_quarantaine": "Cle(s) medicament collee(s) a l'import CSV. La regle est deja dans SUPPLEMENT_QUARANTINE (app_analysis.js) et n'est donc pas rendue ; mais la cle collee a fini par matcher PAR ACCIDENT via le repli d'alias du matcheur (ex. \"ains topiques diclofenac gel\" resolvait celecoxib, ibuprofene et ketoprofene). Condition ramenee a manual_review : le moteur la rejette d'emblee et l'audit de resolution des cles ne recolte plus ces chaines. Condition d'origine conservee ci-dessus.",
        "alternatives": "A privilegier avant les AINS oraux si zone accessible. Eviter sur peau lesee ou muqueuses",
        "forta": "B (FORTA B)",
        "nb_sources": 8
    },
    {
        "id": "SUP_CAUT_074",
        "csv_ref": "RECO_0216",
        "sources": [
            "FORTA",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0216",
        "section": "SNC",
        "titre": "Mirtazapine FORTA B",
        "message": "Depression avec insomnie et/ou anorexie associees — FORTA B: bonne tolerance chez le sujet age mais risque de sedation, prise de poids, chutes",
        "severite": "info",
        "condition": {
            "med_keys": [
                "mirtazapine"
            ]
        },
        "alternatives": "Mirtazapine utile si depression + insomnie + anorexie. Prise unique le soir. Surveiller le poids",
        "forta": "B (FORTA B)",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_075",
        "csv_ref": "RECO_0217",
        "sources": [
            "BEERS",
            "FORTA",
            "PRISCUS",
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0217",
        "section": "SNC",
        "titre": "Trihexyphenidyle (Artane), biperiden (Akineton)",
        "message": "Tout patient age de plus de 65 ans (sauf indication specifique specialisee) — Effets anticholinergiques puissants: confusion, retention urinaire, glaucome, secheresse buccale. Score ACB=3",
        "severite": "warning",
        "condition": {
            "med_keys": [
                "trihexyphenidyle",
                "biperidene",
                "tropatepine"
            ]
        },
        "alternatives": "Reserves aux EPS reels et recement apparus. Si indispensables: doses minimales, durees courtes",
        "forta": "D (FORTA D)",
        "priscus": "Oui",
        "nb_sources": 8
    },
    // SUP_STOP_076 (« Oxybutynine ») RETIRÉ — doublon de la règle « Oxybutynine (toutes formes) » (clé morte « oxybutynine ditropan »).
    // SUP_STOP_077 (« Tianeptine ») RETIRÉ — doublon de la règle « Tianeptine — éviter chez le sujet âgé » (clé morte « stablon »).
    // SUP_STOP_078 (« Medicaments nefrotoxiques en association chez le sujet age ») RETIRÉ — doublon non conditionné d'EV_SYND_045 (triple whammy, med_keys/_2/_3).
    {
        "id": "SUP_STOP_079",
        "csv_ref": "RECO_0221",
        "sources": [
            "FORTA",
            "PRISCUS",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0221",
        "section": "Gastro",
        "titre": "Domperidone",
        "message": "Tout patient age (particulierement si maladie cardiaque ou QTc allonge) — Risque de mort subite cardiaque (decede 1,8x risque, CE 2014). Prolongation QTc dose-dependante",
        "severite": "danger",
        "condition": {
            "med_keys": [
                "domperidone"
            ]
        },
        "alternatives": "Dose maximale: 10 mg x3/j, duree maximale 7 jours. CI si QTc allonge, medicaments QT, hepatopathie severe. Metoclopramide: duree <5j",
        "forta": "D (FORTA D)",
        "priscus": "Oui",
        "nb_sources": 8
    },
    // Clé morte réparée et terrain conditionné (revue 2026-10).
    {
        "id": "SUP_STOP_080",
        "csv_ref": "RECO_0222",
        "sources": [
            "FORTA",
            "PRISCUS",
            "STOPPFRAIL",
            "REMEDIES",
            "PIM_CHECK"
        ],
        "ref_code": "RECO_0222",
        "section": "SNC",
        "titre": "Clonazépam sans épilepsie déclarée",
        "message": "Clonazépam sans épilepsie déclarée — benzodiazépine à longue durée d'action, sans indication en dehors de l'épilepsie : chutes, sédation prolongée, dépendance élevée.",
        "severite": "warning",
        "condition": { "med_keys": ["clonazepam"], "comorbs_absent": ["PAT_015"] },
        "alternatives": "Clonazepam uniquement pour epilepsie (indication AMM). Prescriptions chez le sujet age comme anxiolytique: inappropriees",
        "forta": "D (FORTA D: hors epilepsie)",
        "priscus": "Oui",
        "nb_sources": 8
    },
    {
        "id": "SUP_STOP_081",
        "csv_ref": "RECO_0223",
        "sources": [
            "ANSM",
            "FDA",
            "SFGG"
        ],
        "ref_code": "QTL-CITALOPRAM",
        "section": "SNC",
        "titre": "Citalopram > 20 mg/j chez le sujet age",
        "message": "Risque d'allongement du QT dose-dependant (FDA Drug Safety 2011, ANSM 2011). Dose max recommandee 20 mg/j chez >= 65 ans (RCP). Surveillance ECG si maintenu, CI absolue si arythmie / hypokaliemie / QT prolonge.",
        "severite": "danger",
        "condition": {
            "med_keys": [
                "citalopram"
            ],
            "contexte_clinique": "dose_citalopram_elevee"
        },
        "alternatives": "Reduire a <= 20 mg/j. Si reponse insuffisante, switch vers sertraline (item 29 SFGG/SF3PA/SFPC 2026 ; dose max RCP escitalopram 10 mg/j, item 18). Sur terrain QT, ni citalopram ni escitalopram (item 30).",
        "forta": "C si dose RCP, D si > 20 mg/j",
        "priscus": "Non (dose-dependant)",
        "nb_sources": 3
    },
    {
        "id": "SUP_STOP_082",
        "csv_ref": "RECO_0224",
        "sources": [
            "ANSM",
            "FDA",
            "SFGG"
        ],
        "ref_code": "QTL-ESCITALOPRAM",
        "section": "SNC",
        "titre": "Escitalopram > 10 mg/j chez le sujet age",
        "message": "Risque d'allongement du QT dose-dependant. Dose max recommandee 10 mg/j chez >= 65 ans (RCP, SFGG/SF3PA/SFPC 2026 item 18). CI relative si arythmie / hypokaliemie / QT prolonge.",
        "severite": "danger",
        "condition": {
            "med_keys": [
                "escitalopram"
            ],
            "contexte_clinique": "dose_escitalopram_elevee"
        },
        "alternatives": "Reduire a <= 10 mg/j. Si reponse insuffisante, switch vers sertraline (profil QT favorable, item 11 SFGG/SF3PA/SFPC 2026).",
        "forta": "B si dose RCP, D si > 10 mg/j",
        "priscus": "Non (dose-dependant)",
        "nb_sources": 3
    },
    {
        "id": "SUP_STOP_083",
        "csv_ref": "RECO_0225",
        "sources": [
            "BEERS",
            "STOPP",
            "FORTA"
        ],
        "ref_code": "DIGOXINE-DOSE",
        "section": "Cardio",
        "titre": "Digoxine > 125 microg/j chez le sujet age",
        "message": "Risque de toxicite digitalique majore (Beers 2023, STOPP B12). Dose recommandee chez >= 65 ans : 62,5-125 microg/j, adaptee a la fonction renale. Au-dela : nausees, troubles de la conduction, troubles visuels.",
        "severite": "danger",
        "condition": {
            "med_keys": [
                "digoxine"
            ],
            "contexte_clinique": "dose_digoxine_elevee"
        },
        "alternatives": "Reduire la dose. Doser la digoxinemie (cible 0,5-0,9 ng/mL). Adapter au DFG. Surveillance kaliemie (hypoK potentialise la toxicite).",
        "forta": "C si dose et DFG adaptes, D si > 125 microg/j",
        "priscus": "Oui (forte dose)",
        "nb_sources": 3
    }
];

// CROSS_REFERENCE_PATHO retiré v0.43 — mapping jamais utilisé


// ═══════════════════════════════════════════════════════════════════════════════
// 4. PATHO_BIO_MONITOR — Protocoles de surveillance biologique par pathologie
// ═══════════════════════════════════════════════════════════════════════════════
// Dérivé de PATHOLOGY_RULES_DB. Permet à l'interface de rappeler les bilans
// biologiques requis pour chaque pathologie active du patient.
// ═══════════════════════════════════════════════════════════════════════════════

// Une fréquence PAR PARAMÈTRE, et la condition de traitement qui la rend vraie.
// Chaque règle portait une seule chaîne (« TSH/6-8sem post-modif, PNN/2-4sem sous ATS »)
// recopiée sur tous ses paramètres : la ligne ASAT de l'onglet Suivi affichait la
// consigne de la TSH, et la PNN sous antithyroïdien sortait chez une hypothyroïdienne
// sous lévothyroxine. `si_med` : classes déclarées ou DCI exactes — le paramètre n'est
// retenu que si l'une est prescrite (voir `pkSiMed` côté analyse). Un paramètre sans
// fréquence connue garde « » : il est rattaché à la pathologie, sans échéance inventée.
const PATHO_BIO_MONITOR = [
    { id: "BIO_MON_IC", pathos: ["PAT_002", "PAT_003"], source: "ESC_HF_2023", parametres: {
        BIO_028: { f: "Trimestriel, et après chaque titration" },
        BIO_001: { f: "Trimestriel, et après chaque titration" },
        BIO_002: { f: "Trimestriel, et après chaque titration" },
        BIO_003: { f: "Trimestriel, et après chaque titration" },
        BIO_009: { f: "Trimestriel, et après chaque titration" } } },
    { id: "BIO_MON_FA", pathos: ["PAT_006"], source: "ESC_AF_2024", parametres: {
        BIO_031: { f: "Avant et après introduction d'un antiarythmique", si_med: ["antiarythmique"] },
        BIO_030: { f: "Tous les 8 à 28 jours sous AVK selon la stabilité", si_med: ["avk"] },
        BIO_019: { f: "Tous les 6 mois sous amiodarone", si_med: ["amiodarone"] },
        BIO_003: { f: "Sous AOD : intervalle en mois = DFG / 10", si_med: ["aod"] } } },
    { id: "BIO_MON_DT2", pathos: ["PAT_016", "PAT_016a", "PAT_016b"], source: "ADA_2025", parametres: {
        BIO_026: { f: "Tous les 3 à 6 mois" },
        BIO_025: { f: "Tous les 3 à 6 mois" },
        BIO_003: { f: "Semestriel" },
        BIO_004: { f: "Semestriel" },
        BIO_021: { f: "Annuel sous metformine", si_med: ["metformine"] } } },
    { id: "BIO_MON_MRC", pathos: ["PAT_029"], source: "KDIGO_CKD_2024", parametres: {
        BIO_003: { f: "Selon le stade : G3a tous les 6 mois, G3b tous les 3 mois, G4-5 tous les 1 à 3 mois" },
        BIO_004: { f: "Selon le stade : G3a tous les 6 mois, G3b tous les 3 mois, G4-5 tous les 1 à 3 mois" },
        BIO_001: { f: "Selon le stade : G3a tous les 6 mois, G3b tous les 3 mois, G4-5 tous les 1 à 3 mois" },
        BIO_005: { f: "Selon le stade (bilan phosphocalcique dès G3b)" },
        BIO_048: { f: "Selon le stade (bilan phosphocalcique dès G3b)" },
        BIO_009: { f: "Selon le stade (anémie rénale dès G3)" },
        BIO_023: { f: "" } } },
    { id: "BIO_MON_THYROID", pathos: ["PAT_017", "PAT_018"], source: "ETA_2023", parametres: {
        BIO_019: { f: "6 à 8 semaines après chaque modification de dose" },
        BIO_012: { f: "Toutes les 2 à 4 semaines sous antithyroïdien de synthèse", si_med: ["antithyroidien"] },
        BIO_013: { f: "Si signe d'appel sous antithyroïdien de synthèse", si_med: ["antithyroidien"] } } },
    { id: "BIO_MON_EPILEPSIE", pathos: ["PAT_015"], source: "ILAE_2024", parametres: {
        BIO_002: { f: "Tous les 3 à 6 mois sous carbamazépine ou oxcarbazépine", si_med: ["carbamazepine", "oxcarbazepine"] },
        BIO_013: { f: "Semestriel sous valproate", si_med: ["valproate"] },
        BIO_010: { f: "Semestriel sous valproate", si_med: ["valproate"] },
        BIO_023: { f: "Annuel sous inducteur enzymatique", si_med: ["carbamazepine", "oxcarbazepine", "phenytoine", "phenobarbital", "primidone"] } } },
    { id: "BIO_MON_PARKINSON", pathos: ["PAT_014"], source: "DGN_PD_2024", parametres: {
        BIO_012: { f: "Hebdomadaire 18 semaines sous clozapine, puis mensuel", si_med: ["clozapine"] },
        BIO_031: { f: "Avant et sous dompéridone", si_med: ["domperidone"] },
        BIO_013: { f: "Semestriel sous entacapone ou tolcapone", si_med: ["entacapone", "tolcapone"] } } },
    { id: "BIO_MON_GOUTTE", pathos: ["PAT_024"], source: "EULAR_2023", parametres: {
        BIO_008: { f: "Tous les 1 à 3 mois pendant la titration, puis semestriel" },
        BIO_003: { f: "Semestriel" },
        BIO_004: { f: "Semestriel" } } },
    { id: "BIO_MON_OSTEO", pathos: ["PAT_025"], source: "IOF_2024", parametres: {
        BIO_023: { f: "Avant traitement anti-ostéoporotique, puis annuel" },
        BIO_005: { f: "Avant, puis 2 à 4 semaines après dénosumab ou bisphosphonate IV", si_med: ["denosumab", "acide zoledronique", "ibandronate"] },
        BIO_003: { f: "Avant bisphosphonate", si_med: ["acide zoledronique", "alendronate", "ibandronate", "risedronate"] } } },
    // TSH « si immunothérapie » retirée : aucune immunothérapie n'existe en base, la
    // condition est invérifiable et la consigne sortait chez tout patient cancéreux.
    { id: "BIO_MON_CANCER", pathos: ["PAT_020"], source: "ESMO_2024", parametres: {
        BIO_012: { f: "Avant chaque cure de chimiothérapie" },
        BIO_010: { f: "Avant chaque cure de chimiothérapie" },
        BIO_009: { f: "Avant chaque cure de chimiothérapie" },
        BIO_034: { f: "" },
        BIO_035: { f: "" } } },
    { id: "BIO_MON_DYSLIP", pathos: ["PAT_019"], source: "ESC_DYSLIP_2019", parametres: {
        BIO_027: { f: "6 à 8 semaines après introduction ou modification, puis annuel" },
        BIO_018: { f: "Si myalgies sous statine", si_med: ["statine"] },
        BIO_013: { f: "Avant statine, puis si myalgies", si_med: ["statine"] } } },
    { id: "BIO_MON_AOMI", pathos: ["PAT_007"], source: "ESC_PAD_2024", parametres: {
        BIO_027: { f: "Annuel" },
        BIO_009: { f: "Semestriel sous antithrombotique", si_med: ["antiagregant", "anticoagulant"] },
        BIO_003: { f: "" },
        BIO_026: { f: "" } } }
];


// ═══════════════════════════════════════════════════════════════════════════════
// 5. FONCTIONS D'INTÉGRATION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Enrichit une alerte GeriaEngineV2 avec les données du REFERENTIEL_CSV_DB.
 * Ajoute les colonnes Beers, FORTA, PRISCUS, STOPPFrail, nb_sources.
 */
// enrichAlertWithCSV supprimé : fonction jamais appelée (0 références)
// L'enrichissement multi-sources est assuré par renderAlertesEviterEnriched() + PIM_DICT

// getRelevantRulesForPathos supprimé : fonction jamais appelée (0 références)
// GeriaEngineV2.evaluer() scanne directement toutes les règles EVITER/INITIER

/**
 * Pour une liste de pathologies actives, retourne les BIO à surveiller
 * avec fréquences et sources.
 */
// `aMed(cle)` : vrai si une molécule de la classe (ou de cette DCI) est prescrite. Sans
// lui, aucun paramètre conditionnel n'est retenu — on n'affirme pas un traitement.
function getRequiredBioMonitoring(activePathoList, aMed) {
    let bioMap = {}; // BIO_xxx → { frequences: [], sources: [], pathos: [] }
    const _aMed = typeof aMed === 'function' ? aMed : () => false;

    PATHO_BIO_MONITOR.forEach(rule => {
        const relevant = rule.pathos.some(p => activePathoList.includes(p));
        if (!relevant) return;

        Object.entries(rule.parametres || {}).forEach(([bioId, prm]) => {
            if (prm.si_med && !prm.si_med.some(_aMed)) return;
            if (!bioMap[bioId]) bioMap[bioId] = { frequences: [], sources: [], pathos: [] };
            bioMap[bioId].frequences.push(prm.f || '');
            bioMap[bioId].sources.push(rule.source);
            rule.pathos.filter(p => activePathoList.includes(p)).forEach(p => {
                if (!bioMap[bioId].pathos.includes(p)) bioMap[bioId].pathos.push(p);
            });
        });
    });
    
    // Dédupliquer et prendre la fréquence la plus stricte
    return bioMap;
}

/**
 * Applique l'intégration complète :
 * 1. Fusionne PATHOLOGY_RULES_V2_ENRICHMENT dans PATHOLOGY_RULES_DB (si disponible)
 * 2. Log les stats d'intégration
 */
function applyFullIntegration() {
    // Fusionner RECOS_SUPPLEMENT_INTEGRATION dans RECOS_SUPPLEMENT (source unique)
    if (typeof RECOS_SUPPLEMENT !== 'undefined' && typeof RECOS_SUPPLEMENT_INTEGRATION !== 'undefined') {
        const existingIds = new Set(RECOS_SUPPLEMENT.map(r => r.id));
        RECOS_SUPPLEMENT_INTEGRATION.forEach(r => {
            if (!existingIds.has(r.id)) RECOS_SUPPLEMENT.push(r);
        });
    }

    const suppCount = typeof RECOS_SUPPLEMENT !== 'undefined' ? RECOS_SUPPLEMENT.length : 0;
    const bioCount = PATHO_BIO_MONITOR.length;
    const pathoCount = typeof PATHOLOGY_RULES_DB !== 'undefined' ? Object.keys(PATHOLOGY_RULES_DB).length : 0;
    console.log(`[INTEGRATION] Module chargé : ${suppCount} règles RECOS_SUPPLEMENT, ${bioCount} protocoles BIO_MONITOR, ${pathoCount} pathologies EBM`);
    return { suppCount, bioCount, pathoCount };
}
