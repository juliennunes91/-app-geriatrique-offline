// ============================================================================
// 🏥 GERIA_RECOS_DB - Base Intégrée de Recommandations Gériatriques
// Version 1.0 - Mars 2026
// ============================================================================
// Sources intégrées :
//   1. STOPP/START v3 (O'Mahony et al. 2023, Eur Geriatr Med)
//   2. Beers Criteria 2023 (AGS)
//   3. FORTA Classification (EURO-FORTA v2, 2023)
//   4. PIM-Check (Tommelein et al.)
//   5. PRISCUS 2.0 (Holt et al. 2022)
//   6. EU(7)-PIM List (Renom-Guiteras et al.)
//   7. STOPPFrail v2 (Curtin et al. 2021)
//   8. REMEDIES (McIntosh et al.)
// ============================================================================
// Architecture :
//   - Chaque règle possède des conditions (médicaments, comorbidités, biologie)
//   - Les clés de matching utilisent les mêmes conventions que medMatchesAnsmTerm()
//   - Les identifiants PAT_xxx et BIO_xxx correspondent au MASTER_DB
// ============================================================================

const GERIA_RECOS_DB = {

    // Métadonnées des sources
    SOURCES: {
        "STOPP3":    { nom: "STOPP/START v3",       annee: 2023, ref: "O'Mahony D. et al., Eur Geriatr Med 2023" },
        "BEERS":     { nom: "Beers Criteria",        annee: 2023, ref: "AGS Beers Criteria 2023 Update" },
        "FORTA":     { nom: "FORTA Classification",  annee: 2023, ref: "Pazan F. et Wehling M., EURO-FORTA v2, Drugs Aging 2023" },
        "PIM_CHECK": { nom: "PIM-Check",             annee: 2016, ref: "Tommelein E. et al., Br J Clin Pharmacol 2016" },
        "PRISCUS":   { nom: "PRISCUS 2.0",           annee: 2022, ref: "Holt S. et al., Dtsch Arztebl Int 2022" },
        "EU7PIM":    { nom: "EU(7)-PIM List",        annee: 2015, ref: "Renom-Guiteras A. et al., Eur J Clin Pharmacol 2015" },
        "STOPPFRAIL":{ nom: "STOPPFrail v2",         annee: 2021, ref: "Curtin D. et al., Age Ageing 2021" },
        "REMEDIES":  { nom: "REMEDIES",              annee: 2020, ref: "McIntosh J. et al., Expert Opin Drug Saf 2020" },
        "ESC_HF":    { nom: "ESC 2021/2023 IC",      annee: 2023, ref: "McDonagh TA et al., Eur Heart J 2021 + 2023 Focused Update | PARADIGM-HF | DAPA-HF | EMPEROR-Reduced | STRONG-HF" },
        "AASM_RBD":  { nom: "AASM 2023 TCSP",        annee: 2023, ref: "Howell M et al., J Clin Sleep Med 2023;19(4):769-810 (doi 10.5664/jcsm.10426)" },
        "BAP_DEMENCE": { nom: "BAP 2017 antidémentiels", annee: 2017, ref: "O'Brien JT et al., Clinical practice with anti-dementia drugs: revised (third) consensus statement from the British Association for Psychopharmacology, J Psychopharmacol 2017;31(2):147-168 — lu par source secondaire (López-Pousa, Am J Alzheimers Dis Other Demen 2012;27:260) | Kaye ED et al., J Neuropsychiatry Clin Neurosci 2010;22:19-29 | Mendez MF et al., Am J Geriatr Psychiatry 2007;15:84-87" },
        "ESC_ACS":   { nom: "ESC 2023 SCA",          annee: 2023, ref: "Byrne RA et al., 2023 ESC Guidelines for the management of acute coronary syndromes, Eur Heart J 2023;44:3720-3826 (doi 10.1093/eurheartj/ehad191) | AUGUSTUS (Lopes, NEJM 2019;380:1509) | AFIRE (Yasuda, NEJM 2019;381:1103)" },
        "ESC_AF":    { nom: "ESC 2024 AF",           annee: 2024, ref: "Van Gelder IC et al., Eur Heart J 2024 AF-CARE Guidelines" },
        "ADA":       { nom: "ADA Standards of Care", annee: 2025, ref: "American Diabetes Association Standards of Care in Diabetes 2025" },
        "KDIGO":     { nom: "KDIGO CKD",             annee: 2024, ref: "KDIGO 2024 Clinical Practice Guideline for CKD Evaluation and Management" },
        "ESMO":      { nom: "ESMO/EAU",              annee: 2024, ref: "ESMO Clinical Practice Guidelines" },
        "SFGG_SF3PA_SFPC_2026": { nom: "SFGG/SF3PA/SFPC 2026 Antidépresseurs SA", annee: 2026, ref: "Houix M. et al., Optimizing Antidepressant Use in Geriatric Depression — Expert Consensus from French societies of geriatrics, old age psychiatry and clinical pharmacy. Eur Psychiatry 2026 ; DOI 10.1192/j.eurpsy.2026.12206" },
        "SFGG_FCM_SF3PA_2024_SPC": { nom: "SFGG/FCM/SF3PA 2024 SPC", annee: 2024, ref: "Nouvelles recommandations pour la prise en soins des Symptômes Psychologiques et Comportementaux (SPC) dans les maladies neurocognitives — SFGG, Fédération des Centres Mémoire, SF3PA ; coord. Pr M. Soto (CHU Toulouse) et Dr J. Roche (CHU Lille), 21 septembre 2024" },
        "FDA":       { nom: "FDA Drug Safety",       annee: 2024, ref: "U.S. Food & Drug Administration — Drug Safety Communications" },
        "ANSM":      { nom: "ANSM",                  annee: 2024, ref: "Agence nationale de sécurité du médicament — Alertes & RCP" },
        "EMA":       { nom: "EMA",                   annee: 2025, ref: "European Medicines Agency — SmPC & PSUSA" },
        "CredibleMeds": { nom: "CredibleMeds QT",    annee: 2024, ref: "AZCERT QT Drug Lists (Risk_KR/Risk_PR/Risk_CR/Risk_TdP)" },
        "ESC":       { nom: "ESC Guidelines",        annee: 2024, ref: "European Society of Cardiology Clinical Practice Guidelines" },
        "ESC_HTN":   { nom: "ESC 2024 HTN",          annee: 2024, ref: "Mancia G et al., 2024 ESC Guidelines for the management of elevated blood pressure" },
        "SPILF":     { nom: "SPILF 2015",              annee: 2017, ref: "SPILF — Diagnostic et antibiothérapie des infections urinaires bactériennes communautaires de l'adulte (2015, actualisation 2017)" },
        "SF2H":      { nom: "SF2H 2015",               annee: 2015, ref: "SF2H/SPILF/AFU — Prévention et prise en charge des infections urinaires associées aux soins de l'adulte (2015)" },
        "ANSM_DENT": { nom: "ANSM 2011 bucco-dentaire", annee: 2011, ref: "AFSSAPS/ANSM — Prescription des antibiotiques en pratique bucco-dentaire, septembre 2011" },
        "IDSA":      { nom: "IDSA",                  annee: 2021, ref: "Infectious Diseases Society of America Clinical Practice Guidelines" },
        "GOLD":      { nom: "GOLD BPCO",              annee: 2026, ref: "Global Initiative for Chronic Obstructive Lung Disease, GOLD Report 2026 v1.3 (8 dec. 2025)" },
        "NICE":      { nom: "NICE",                    annee: 2010, ref: "NICE CG100 — Alcohol-use disorders: diagnosis and management of physical complications" },
        "EFNS":      { nom: "EFNS",                    annee: 2010, ref: "Galvin R. et al., EFNS guidelines for diagnosis, therapy and prevention of Wernicke encephalopathy, Eur J Neurol 2010" },
        "ACR":       { nom: "ACR",                   annee: 2017, ref: "American College of Rheumatology — Glucocorticoid-Induced Osteoporosis Guideline" },
        "ACR_GOUT":  { nom: "ACR 2020 goutte",        annee: 2020, ref: "FitzGerald JD et al., 2020 American College of Rheumatology Guideline for the Management of Gout, Arthritis Care Res 2020;72(6):744-760 (recommandations 7, 10, 22 lues au texte intégral)" },
        "NICE_GAD": { nom: "NICE CG113 (TAG)", annee: 2011, ref: "NICE CG113 — Generalised anxiety disorder and panic disorder in adults: management (2011, mis à jour 2019), lu par source secondaire (formulaire EPUT 2024, GPnotebook 2024)" },
        "EMA_FQ_2018": { nom: "EMA 2018 fluoroquinolones", annee: 2018, ref: "EMA, réévaluation article 31 des quinolones et fluoroquinolones (EMA/795349/2018, 16/11/2018) et annexe III (RCP 4.1 et 4.4), lues au texte intégral" },
        "ATA_HYPER": { nom: "ATA 2016 hyperthyroïdie", annee: 2016, ref: "Ross DS et al., 2016 American Thyroid Association Guidelines for Diagnosis and Management of Hyperthyroidism and Other Causes of Thyrotoxicosis, Thyroid 2016;26(10):1343-1421 (recommandations 13-14 lues au texte intégral)" },
        "IOF":       { nom: "IOF",                   annee: 2024, ref: "International Osteoporosis Foundation Recommendations" },
        "ICI":       { nom: "ICI",                   annee: 2017, ref: "International Continence Society / International Consultation on Incontinence" },
        "CredibleMeds_KR": { nom: "CredibleMeds Risk_KR", annee: 2024, ref: "Known Risk of Torsades de Pointes (CredibleMeds 2024)" }
    },

    // ========================================================================
    //  RÈGLES EVITER (STOPP / Beers / FORTA-D / PRISCUS / PIM-Check / STOPPFrail)
    // ========================================================================
    EVITER: [

        // ====================================================================
        // SECTION A : INDICATION GÉNÉRALE
        // ====================================================================
        {
            id: "EV_A01",
            sources: ["STOPP3"],
            ref_code: "STOPP3-A1",
            section: "Indication",
            titre: "Médicament sans indication clinique",
            message: "Tout médicament prescrit sans indication clinique clairement identifiée doit être réévalué.",
            severite: "warning",
            condition: { type: "manual_review" },
            alternatives: "Réévaluation complète de l'ordonnance"
        },
        {
            id: "EV_A02",
            sources: ["STOPP3"],
            ref_code: "STOPP3-A2",
            section: "Indication",
            titre: "Durée de traitement dépassée",
            message: "Tout médicament prescrit au-delà de la durée recommandée, quand celle-ci est définie, doit être réévalué.",
            severite: "warning",
            condition: { type: "manual_review" },
            alternatives: "Arrêt ou réévaluation périodique"
        },
        {
            id: "EV_A03",
            sources: ["STOPP3", "BEERS", "EU7PIM"],
            ref_code: "STOPP3-A3",
            section: "Indication",
            titre: "Duplication de classe thérapeutique",
            message: "Duplication de classe thérapeutique en usage quotidien régulier (≥ 2 AINS, ISRS, diurétiques de l'anse, IEC, anticoagulants, antipsychotiques, opioïdes). Risque de surdosage et d'effets indésirables cumulatifs.",
            severite: "danger",
            condition: { type: "duplication_check" },
            alternatives: "Optimiser la monothérapie avant d'ajouter un second agent de même classe"
        },

        // ====================================================================
        // SECTION B : CARDIOVASCULAIRE
        // ====================================================================
        {
            id: "EV_B01",
            sources: ["STOPP3", "FORTA", "BEERS"],
            ref_code: "STOPP3-B1",
            section: "Cardiovasculaire",
            titre: "Digoxine + IC à FE préservée (HFpEF)",
            message: "Digoxine pour IC à fraction d'éjection préservée : aucun bénéfice prouvé.",
            severite: "warning",
            condition: {
                med_keys: ["digoxine"],
                comorbs: ["PAT_003"]
            },
            alternatives: "Traitement étiologique de l'HFpEF"
        },
        {
            id: "EV_B02",
            sources: ["STOPP3", "BEERS"],
            ref_code: "STOPP3-B2",
            section: "Cardiovasculaire",
            titre: "Vérapamil/Diltiazem + IC FE réduite (NYHA III-IV)",
            message: "Vérapamil ou Diltiazem avec IC FE réduite (HFrEF) NYHA III-IV : risque d'aggravation de l'insuffisance cardiaque.",
            severite: "danger",
            condition: {
                med_keys: ["verapamil", "diltiazem"],
                comorbs: ["PAT_002"]
            },
            alternatives: "Bêtabloquant cardiosélectif (bisoprolol, carvédilol, nébivolol)"
        },
        {
            id: "EV_B03",
            sources: ["STOPP3"],
            ref_code: "STOPP3-B3",
            section: "Cardiovasculaire",
            titre: "Bêtabloquant + Vérapamil/Diltiazem",
            message: "Association bêtabloquant et vérapamil ou diltiazem : risque de bloc auriculo-ventriculaire.",
            severite: "danger",
            condition: {
                med_keys: ["betabloquant"],
                med_keys_2: ["verapamil", "diltiazem"]
            },
            alternatives: "Monothérapie chronotrope négative"
        },
        {
            id: "EV_B04",
            sources: ["STOPP3"],
            ref_code: "STOPP3-B4",
            section: "Cardiovasculaire",
            titre: "Bradycardisants + Bradycardie / BAV",
            message: "Médicaments bradycardisants (bêtabloquant, vérapamil, diltiazem, digoxine) avec bradycardie < 50/min, BAV II ou BAV complet : risque d'hypotension profonde, asystolie.",
            severite: "danger",
            condition: {
                med_keys: ["betabloquant", "verapamil", "diltiazem", "digoxine"],
                contexte_clinique: "bradycardie"
            },
            alternatives: "Réévaluation du traitement chronotrope négatif"
        },
        {
            id: "EV_B05",
            sources: ["STOPP3", "FORTA"],
            ref_code: "STOPP3-B5",
            section: "Cardiovasculaire",
            titre: "Bêtabloquant en monothérapie pour HTA simple",
            message: "Bêtabloquant en monothérapie pour HTA non compliquée (sans angor, anévrisme aortique) : pas de preuve d'efficacité suffisante en première intention.",
            severite: "warning",
            condition: {
                med_keys: ["betabloquant"],
                comorbs: ["PAT_005"],
                comorbs_absent: ["PAT_004", "PAT_002", "PAT_006"],
                // « En MONOTHERAPIE » est une affirmation sur l'ordonnance ENTIERE, et
                // meme plus directement falsifiable que le « 1ere intention » d'EV_B07 ou
                // d'EV_B21 : il suffit d'un second antihypertenseur pour que la phrase
                // soit fausse. Elle sortait pourtant chez une patiente sous celiprolol
                // + irbesartan + hydrochlorothiazide — une TRITHERAPIE —, en lui
                // proposant comme alternatives deux des trois molecules qu'elle prend.
                // La liste couvre les familles antihypertensives autres que le
                // betabloquant lui-meme : la clef `antihypertenseur` serait ici un
                // contresens, elle resout AUSSI les betabloquants et la regle ne se
                // declencherait jamais.
                med_absent: ["iec", "ara2", "inhibiteur calcique", "diuretique", "clonidine", "moxonidine"]
            },
            alternatives: "IEC/ARA2, inhibiteur calcique DHP, thiazidique"
        },
        {
            id: "EV_B06",
            sources: ["STOPP3"],
            ref_code: "STOPP3-B6",
            section: "Cardiovasculaire",
            titre: "Amiodarone en 1ère intention dans la FA (ou ligne non précisée)",
            message: "Amiodarone en première ligne pour les tachycardies supraventriculaires : effets indésirables majeurs (thyroïde, poumon, foie, neuropathie, photosensibilité).",
            severite: "warning",
            condition: {
                med_keys: ["amiodarone"],
                comorbs: ["PAT_006"],
                // « 1ère intention » est une affirmation sur l'ordonnance entière (cf. EV_B21) :
                // sous bêtabloquant, digoxine, vérapamil ou diltiazem, ce sont les alternatives
                // que la règle propose qui sont déjà prescrites. La ligne se déclare aussi (5.85).
                med_absent: ["betabloquant", "digoxine", "verapamil", "diltiazem"],
                contexte_clinique_absent: ["amiodarone_apres_echec"]
            },
            alternatives: "Bêtabloquant, digoxine, vérapamil ou diltiazem selon contexte"
        },
        {
            id: "EV_B07",
            sources: ["STOPP3"],
            ref_code: "STOPP3-B7",
            section: "Cardiovasculaire",
            titre: "Diurétique de l'anse en 1ère intention pour HTA",
            message: "Diurétique de l'anse en première intention pour l'HTA (sauf IC concomitante) : manque de données sur les résultats ; alternatives plus sûres et efficaces.",
            severite: "warning",
            condition: {
                med_keys: ["furosemide", "bumetanide"],
                comorbs: ["PAT_005"],
                comorbs_absent: ["PAT_002", "PAT_003"],
                // Meme correction que pour la digoxine (EV_B21) : « en PREMIERE
                // intention » se juge sur l'ordonnance entiere. La liste ci-dessous est
                // exactement celle des `alternatives` proposees par la regle — si le
                // patient recoit deja l'une d'elles, le diuretique de l'anse n'est pas
                // la premiere intention et l'alerte lui recommanderait ce qu'il prend.
                med_absent: ["iec", "ara2", "inhibiteur calcique", "diuretique_thiazidique"],
                // Une indication de surcharge rend le diuretique de l'anse legitime ;
                // une indication d'oedemes isoles releve du critere B8, pas de celui-ci.
                contexte_clinique_absent: ["diuretique_indication_surcharge", "diuretique_indication_oedemes"]
            },
            alternatives: "Thiazidique/apparenté, IEC/ARA2, inhibiteur calcique"
        },
        {
            id: "EV_B08",
            sources: ["STOPP3", "BEERS"],
            ref_code: "STOPP3-B8",
            section: "Cardiovasculaire",
            titre: "Diurétique de l'anse pour œdèmes sans IC/IHC/IRC/syndrome néphrotique",
            message: "Diurétique de l'anse pour œdèmes des chevilles sans IC, insuffisance hépatique, syndrome néphrotique ou IRC. Surélévation des jambes et contention veineuse plus appropriées.",
            severite: "warning",
            condition: {
                med_keys: ["furosemide", "bumetanide"],
                comorbs_absent: ["PAT_002", "PAT_003", "PAT_029"],
                // Idem, en miroir : c'est le critere des oedemes isoles.
                contexte_clinique_absent: ["diuretique_indication_surcharge", "diuretique_indication_hta"]
            },
            alternatives: "Surélévation des jambes, contention veineuse"
        },
        {
            id: "EV_B09",
            sources: ["STOPP3"],
            ref_code: "STOPP3-B9",
            section: "Cardiovasculaire",
            titre: "Thiazidique + hypokaliémie / hyponatrémie / hypercalcémie / goutte",
            message: "Thiazidique avec hypokaliémie significative (K+ < 3.0), hyponatrémie (Na+ < 130), hypercalcémie (Ca corr > 2.65) ou antécédent de goutte. Risque d'aggravation de ces anomalies.",
            severite: "danger",
            condition: {
                med_keys: ["hydrochlorothiazide", "indapamide", "chlortalidone", "altizide"],
                bio: { "BIO_001": { op: "<", val: 3.0 } }
            },
            alternatives: "Réévaluation diurétique, correction ionique"
        },
        {
            id: "EV_B09b",
            sources: ["STOPP3"],
            ref_code: "STOPP3-B9-Na",
            section: "Cardiovasculaire",
            titre: "Thiazidique + Hyponatrémie",
            message: "Thiazidique avec hyponatrémie significative (Na+ < 130 mmol/L) : risque d'aggravation.",
            severite: "danger",
            condition: {
                med_keys: ["hydrochlorothiazide", "indapamide", "chlortalidone", "altizide"],
                bio: { "BIO_002": { op: "<", val: 130 } }
            },
            alternatives: "Arrêt du thiazidique, correction de la natrémie"
        },
        {
            id: "EV_B10",
            sources: ["STOPP3"],
            ref_code: "STOPP3-B10",
            section: "Cardiovasculaire",
            titre: "Diurétique de l'anse pour HTA + incontinence urinaire",
            message: "Diurétique de l'anse pour l'HTA avec incontinence urinaire concomitante : peut aggraver l'incontinence.",
            severite: "warning",
            condition: {
                med_keys: ["furosemide", "bumetanide"],
                comorbs: ["PAT_005"],
                contexte_clinique: "incontinence",
                // « pour HTA » : une indication de surcharge ou d'œdèmes déclarée le dément.
                contexte_clinique_absent: ["diuretique_indication_surcharge", "diuretique_indication_oedemes"]
            },
            alternatives: "Autre classe antihypertensive"
        },
        {
            id: "EV_B11",
            sources: ["STOPP3", "BEERS", "PRISCUS"],
            ref_code: "STOPP3-B11",
            section: "Cardiovasculaire",
            titre: "Antihypertenseur central (méthyldopa, clonidine, moxonidine, rilménidine) sans échec déclaré des autres classes",
            message: "Antihypertenseur d'action centrale : moins bien toléré chez le sujet âgé (sédation, hypotension orthostatique, dépression, bradycardie). PIM selon Beers/PRISCUS. STOPP/START : inapproprié sauf intolérance ou inefficacité des autres classes d'antihypertenseurs — à préciser à l'ajout du médicament.",
            severite: "danger",
            condition: {
                med_keys: ["methyldopa", "clonidine", "moxonidine", "rilmenidine", "guanfacine"],
                // 5.92 — la ligne déclarée (après échec ou intolérance des autres classes) fait taire la règle.
                contexte_clinique_absent: ["antihypertenseur_central_apres_echec"]
            },
            alternatives: "IEC/ARA2, inhibiteur calcique, thiazidique"
        },
        {
            id: "EV_B12",
            sources: ["STOPP3"],
            ref_code: "STOPP3-B12",
            section: "Cardiovasculaire",
            titre: "IEC/ARA2 + Hyperkaliémie (K+ > 5.5)",
            message: "IEC ou ARA2 avec hyperkaliémie (K+ > 5.5 mmol/L) : risque d'hyperkaliémie dangereuse.",
            severite: "danger",
            condition: {
                med_keys: ["iec", "ara2"],
                bio: { "BIO_001": { op: ">", val: 5.5 } }
            },
            alternatives: "Arrêt ou réduction, correction kaliémie, chélateur du potassium"
        },
        {
            id: "EV_B13",
            sources: ["STOPP3"],
            ref_code: "STOPP3-B13",
            section: "Cardiovasculaire",
            titre: "Anti-aldostérone + épargnant potassique sans surveillance K+",
            message: "Anti-aldostérone (spironolactone, éplérénone) avec IEC/ARA2/amiloride/triamtérène sans monitorage du K+ (< 6 mois) : risque d'hyperkaliémie dangereuse (K+ > 6.0).",
            severite: "danger",
            condition: {
                med_keys: ["spironolactone", "eplerenone", "aldactazine"],
                med_keys_2: ["iec", "ara2", "amiloride", "triamterene"],
                // Désarmée si l'utilisateur atteste d'une kaliémie récente normale
                // (précision « K+ contrôlée < 1 mois » sur l'une des deux classes).
                contexte_clinique_absent: ["k_recent_ok"]
            },
            alternatives: "Monitorage K+ régulier (< 1 semaine post-initiation puis mensuel)"
        },
        {
            id: "EV_B14",
            sources: ["STOPP3"],
            ref_code: "STOPP3-B14",
            section: "Cardiovasculaire",
            titre: "IPDE5 + IC sévère ou dérivés nitrés",
            message: "Inhibiteur PDE5 (sildénafil, tadalafil, vardénafil) avec IC sévère (PAS < 90 mmHg) ou dérivés nitrés : risque de collapsus cardiovasculaire.",
            severite: "danger",
            condition: {
                med_keys: ["sildenafil", "tadalafil", "vardenafil", "avanafil"],
                comorbs: ["PAT_002"]
            },
            alternatives: "Contre-indication absolue de l'association"
        },
        {
            id: "EV_B15",
            sources: ["STOPP3", "BEERS"],
            ref_code: "STOPP3-B15",
            section: "Cardiovasculaire",
            titre: "Médicament allongeant le QTc + QTc déjà prolongé",
            message: "Médicament allongeant le QTc (quinolone, macrolide, ondansétron, citalopram > 20 mg/j, escitalopram > 10 mg/j, antidépresseur tricyclique, lithium, halopéridol, digoxine, antiarythmique Ia/III, phénothiazine, mirabégron) avec QTc prolongé (> 450 ms H / > 470 ms F) : risque de torsade de pointes.",
            severite: "danger",
            condition: {
                qt_check: true,
                bio: { "BIO_031": { op: ">", val: 450 } }
            },
            alternatives: "Choisir molécule sans effet sur le QTc, correction K+/Mg2+"
        },
        {
            id: "EV_B16",
            sources: ["STOPP3", "STOPPFRAIL"],
            ref_code: "STOPP3-B16",
            section: "Cardiovasculaire",
            titre: "Statine en prévention primaire ≥ 85 ans / fragile / espérance vie < 3 ans",
            message: "Statine en prévention cardiovasculaire primaire chez patient ≥ 85 ans avec fragilité établie ou espérance de vie < 3 ans : pas de preuve d'efficacité. STOPPFrail recommande l'arrêt.",
            severite: "warning",
            condition: {
                med_keys: ["atorvastatine", "rosuvastatine", "simvastatine", "pravastatine", "fluvastatine", "pitavastatine"],
                age_min: 85,
                fragile: true,
                comorbs_absent: ["PAT_004", "PAT_007", "PAT_008"]
            },
            alternatives: "Déprescription de la statine si prévention primaire"
        },
        {
            id: "EV_B17",
            sources: ["STOPP3"],
            ref_code: "STOPP3-B17",
            section: "Cardiovasculaire",
            titre: "AINS au long cours + maladie vasculaire connue",
            message: "AINS systémique au long cours avec antécédent coronarien, cérébrovasculaire ou artériopathie : risque thrombotique majoré.",
            severite: "danger",
            condition: {
                med_keys: ["ains"],
                comorbs_any: ["PAT_004", "PAT_007", "PAT_008"],
                // Désarmée si la cure est explicitement de courte durée (< 1 mois).
                contexte_clinique_absent: ["ains_duree_breve"]
            },
            alternatives: "Paracétamol, opioïdes faibles, topiques, réévaluation douleur"
        },
        {
            id: "EV_B18",
            sources: ["STOPP3"],
            ref_code: "STOPP3-B18",
            section: "Cardiovasculaire",
            titre: "Antipsychotique au long cours + maladie vasculaire connue",
            message: "Antipsychotique au long cours avec antécédent coronarien, cérébrovasculaire ou artériopathie : risque thrombotique majoré.",
            severite: "danger",
            condition: {
                med_keys: ["antipsychotique"],
                comorbs_any: ["PAT_004", "PAT_007", "PAT_008"],
                // Désarmée si la cure est explicitement de courte durée (< 1 mois).
                contexte_clinique_absent: ["antipsychotique_duree_breve"]
            },
            alternatives: "Réévaluer l'indication, réduire la dose, alternatives non pharmacologiques"
        },
        {
            id: "EV_B19",
            sources: ["STOPP3"],
            ref_code: "STOPP3-B19",
            section: "Cardiovasculaire",
            titre: "AINS/Corticoïde + IC nécessitant diurétique de l'anse",
            message: "AINS ou corticoïde systémique avec IC nécessitant un diurétique de l'anse : risque d'exacerbation de l'IC.",
            severite: "danger",
            condition: {
                med_keys: ["ains", "corticoide"],
                comorbs_any: ["PAT_002", "PAT_003"]
            },
            alternatives: "Paracétamol, corticothérapie locale, alternatives"
        },
        {
            id: "EV_B20",
            sources: ["STOPP3"],
            ref_code: "STOPP3-B20",
            section: "Cardiovasculaire",
            titre: "Antihypertenseur (hors IEC/ARA2) + sténose aortique sévère symptomatique",
            message: "Antihypertenseur (sauf IEC et ARA2) avec sténose aortique sévère symptomatique : risque d'hypotension sévère, syncope.",
            severite: "danger",
            condition: {
                med_keys: ["antihypertenseur", "inhibiteur calcique", "betabloquant", "diuretique"],
                contexte_clinique: "stenose_aortique",
                // Un diurétique déclaré pour une surcharge (IC, IRC, ascite, néphrotique)
                // n'est pas un antihypertenseur ici : il faut au moins une molécule
                // prescrite pour baisser la pression (contexte calculé par molécule).
                contexte_clinique_any: ["antihypertenseur_hors_surcharge"]
            },
            alternatives: "Évaluation pour TAVI/SAVR en priorité ; si non candidat : IEC/ARA2 avec titration très prudente"
        },
        {
            id: "EV_B21",
            sources: ["STOPP3"],
            ref_code: "STOPP3-B21",
            section: "Cardiovasculaire",
            titre: "Digoxine en 1ère ligne pour FA (contrôle de fréquence > 3 mois)",
            message: "Digoxine en première intention pour le contrôle de la fréquence ventriculaire dans la FA au long cours (> 3 mois) : surmortalité documentée. Préférer un bêtabloquant cardiosélectif.",
            severite: "warning",
            condition: {
                med_keys: ["digoxine"],
                comorbs: ["PAT_006"],
                // « PREMIERE ligne » est une affirmation sur l'ordonnance entiere, pas
                // sur la seule digoxine. Sous betabloquant, verapamil ou diltiazem, la
                // digoxine est une ASSOCIATION — position que l'ESC retient quand le
                // controle de frequence reste insuffisant. L'alerte se declenchait
                // pourtant, et proposait en alternative le betabloquant que le patient
                // recevait deja : elle parlait d'un dossier qui n'etait pas le sien.
                med_absent: ["betabloquant", "verapamil", "diltiazem"],
                // Désarmée si la prescription est explicitement transitoire (< 1 mois).
                contexte_clinique_absent: ["digoxine_duree_breve"]
            },
            alternatives: "Bisoprolol, métoprolol, nébivolol"
        },
        {
            id: "EV_B22",
            sources: ["STOPP3"],
            ref_code: "STOPP3-B22",
            section: "Cardiovasculaire",
            titre: "Digoxine avec hypokaliémie / hypomagnésémie non corrigée",
            message: "Digoxine en présence d'une hypokaliémie (K⁺ < 3.5 mmol/L) ou d'une hypomagnésémie (Mg²⁺ < 0.7 mmol/L) : le déficit potentialise la fixation de la digoxine sur la Na⁺/K⁺-ATPase et majore le risque de troubles du rythme (ESV, tachycardie atriale avec bloc, fibrillation ventriculaire), même à digoxinémie thérapeutique. Corriger le déficit électrolytique en priorité, contrôler l'ECG et réévaluer l'indication/la dose.",
            severite: "danger",
            condition: {
                med_keys: ["digoxine"],
                bio_any: { "BIO_001": { op: "<", val: 3.5 }, "BIO_006": { op: "<", val: 0.7 } }
            },
            alternatives: "Supplémentation potassique et magnésique jusqu'à normalisation, surveillance kaliémie/magnésémie et ECG ; réduction de dose ou suspension de la digoxine selon le contexte."
        },

        // ====================================================================
        // SECTION C : COAGULATION
        // ====================================================================
        {
            id: "EV_C01",
            sources: ["STOPP3"],
            ref_code: "STOPP3-C1",
            section: "Coagulation",
            titre: "Aspirine > 100 mg/j au long cours",
            message: "Aspirine au long cours à dose > 100 mg/j : pas de bénéfice supplémentaire, risque hémorragique majoré.",
            severite: "warning",
            condition: {
                med_keys: ["acide acetylsalicylique", "aspirine"],
                contexte_clinique: "dose_aspirine_elevee"
            },
            alternatives: "Réduire à 75-100 mg/j"
        },
        {
            id: "EV_C02",
            sources: ["STOPP3"],
            ref_code: "STOPP3-C2",
            section: "Coagulation",
            titre: "Antiagrégant/Anticoagulant + risque hémorragique significatif",
            message: "Antiagrégant ou anticoagulant avec risque hémorragique significatif (HTA sévère non contrôlée, diathèse hémorragique, saignement spontané récent).",
            severite: "danger",
            condition: {
                med_keys: ["anticoag", "antiagreg", "antiagregant"],
                contexte_clinique: "risque_hemorragique"
            },
            alternatives: "Réévaluer le rapport bénéfice/risque, contrôle tensionnel"
        },
        {
            id: "EV_C04",
            sources: ["STOPP3"],
            ref_code: "STOPP3-C4",
            section: "Coagulation",
            titre: "Antiagrégant + Anticoagulant dans FA (sans stent récent)",
            message: "Antiagrégant et anticoagulant simultanés en FA chronique, en l'absence de stent coronaire récent (< 12 mois) ou sténose coronaire sévère : pas de bénéfice ajouté, risque hémorragique.",
            severite: "danger",
            condition: {
                med_keys: ["antiagreg", "antiagregant", "acide acetylsalicylique", "clopidogrel"],
                med_keys_2: ["anticoag", "apixaban", "rivaroxaban", "dabigatran", "edoxaban", "acenocoumarol", "warfarine", "fluindione"],
                // Le titre affirme « dans FA » : la comorbidite doit donc etre cochee.
                // Sans elle, la regle affirmait un contexte non verifie et doublonnait
                // SUP_PIMC_09 (cas general, mieux documente).
                comorbs: ["PAT_006"],
                // Muette dans la fenêtre où l'association est le schéma recommandé
                // (SCA ou angioplastie ≤ 12 mois, ou case « récent » sans date), et
                // au-delà de 12 mois, où SUP_ATC_04 porte la conduite datée.
                contexte_clinique_absent: ["antithrombotique_coro_justifie", "coro_delai_sup_douze_mois"]
            },
            alternatives: "Anticoagulant seul si FA sans stent récent"
        },
        {
            id: "EV_C06",
            sources: ["STOPP3", "BEERS"],
            ref_code: "STOPP3-C6",
            section: "Coagulation",
            titre: "Ticlopidine : à éviter en toute circonstance",
            message: "Ticlopidine à éviter en toute circonstance : le clopidogrel et le prasugrel ont une efficacité similaire avec un meilleur profil de sécurité.",
            severite: "danger",
            condition: {
                med_keys: ["ticlopidine"]
            },
            alternatives: "Clopidogrel, prasugrel, ticagrélor"
        },
        {
            id: "EV_C07",
            sources: ["STOPP3"],
            ref_code: "STOPP3-C7",
            section: "Coagulation",
            titre: "Antiagrégant seul en remplacement de l'anticoagulant dans la FA",
            message: "Antiagrégant comme alternative à l'anticoagulant pour la prévention de l'AVC dans la FA : aucune preuve d'efficacité.",
            severite: "danger",
            condition: {
                med_keys: ["antiagreg", "acide acetylsalicylique", "clopidogrel"],
                comorbs: ["PAT_006"],
                med_absent: ["anticoag", "apixaban", "rivaroxaban", "dabigatran", "edoxaban", "acenocoumarol", "warfarine", "fluindione"]
            },
            alternatives: "Anticoagulant oral (AOD préféré, ou AVK si CI)"
        },
        {
            id: "EV_C10",
            sources: ["STOPP3"],
            ref_code: "STOPP3-C10",
            section: "Coagulation",
            titre: "AINS + Anticoagulant",
            message: "AINS avec anticoagulant (AVK, AOD) : risque de saignement gastro-intestinal majeur.",
            severite: "danger",
            condition: {
                med_keys: ["ains"],
                med_keys_2: ["anticoag", "apixaban", "rivaroxaban", "dabigatran", "edoxaban", "acenocoumarol", "warfarine", "fluindione"]
            },
            alternatives: "Paracétamol, opioïdes faibles, topiques"
        },
        {
            id: "EV_C11",
            sources: ["STOPP3"],
            ref_code: "STOPP3-C11",
            section: "Coagulation",
            titre: "AVK en 1ère intention dans la FA (ou place non précisée)",
            message: "AVK en première intention pour la FA : les AOD sont au moins aussi efficaces et plus sûrs. L'AVK reste la référence en cas de valve mécanique, de sténose mitrale modérée à sévère, de DFG < 15 ml/min ou d'intolérance à un AOD — à préciser (✎) sur la ligne de l'AVK.",
            severite: "warning",
            condition: {
                med_keys: ["acenocoumarol", "warfarine", "fluindione"],
                comorbs: ["PAT_006"],
                // Le titre énumérait des exceptions qu'aucune condition ne vérifiait. Valve et
                // sténose mitrale n'ont pas de pathologie en base : elles se déclarent avec la
                // place de l'AVK ; le DFG < 15 se lit (5.85).
                contexte_clinique_absent: ["avk_aod_exclu", "dfg_inf_quinze", "hemodialyse"]
            },
            alternatives: "AOD (apixaban, rivaroxaban, edoxaban, dabigatran)"
        },
        {
            id: "EV_C12",
            sources: ["STOPP3"],
            ref_code: "STOPP3-C12",
            section: "Coagulation",
            titre: "ISRS + Anticoagulant + antécédent hémorragique majeur",
            message: "ISRS avec anticoagulant et antécédent d'hémorragie majeure : l'effet antiplaquettaire des ISRS majore le risque hémorragique.",
            severite: "danger",
            condition: {
                med_keys: ["isrs", "citalopram", "escitalopram", "fluoxetine", "fluvoxamine", "paroxetine", "sertraline"],
                med_keys_2: ["anticoag", "apixaban", "rivaroxaban", "dabigatran", "edoxaban", "acenocoumarol", "warfarine", "fluindione"],
                contexte_clinique: "atcd_hemorragie"
            },
            alternatives: "Antidépresseur sans effet antiplaquettaire (mirtazapine, miansérine)"
        },
        {
            id: "EV_C13",
            sources: ["STOPP3"],
            ref_code: "STOPP3-C13",
            section: "Coagulation",
            titre: "Dabigatran + Diltiazem/Vérapamil",
            message: "Dabigatran avec diltiazem ou vérapamil : risque hémorragique par augmentation des taux de dabigatran.",
            severite: "danger",
            condition: {
                med_keys: ["dabigatran"],
                med_keys_2: ["diltiazem", "verapamil"]
            },
            alternatives: "Autre AOD (apixaban, rivaroxaban) ou autre antiarythmique"
        },
        {
            id: "EV_C14",
            sources: ["STOPP3"],
            ref_code: "STOPP3-C14",
            section: "Coagulation",
            titre: "AOD + inhibiteur P-gp",
            message: "AOD (apixaban, dabigatran, edoxaban, rivaroxaban) avec inhibiteur de la P-glycoprotéine (amiodarone, azithromycine, carvédilol, ciclosporine, dronédarone, itraconazole, kétoconazole, macrolides, quinine, tamoxifène, ticagrélor, vérapamil) : risque hémorragique par augmentation de l'exposition.",
            severite: "danger",
            condition: {
                med_keys: ["apixaban", "dabigatran", "edoxaban", "rivaroxaban"],
                med_keys_2: ["amiodarone", "azithromycine", "carvedilol", "ciclosporine", "dronedarone", "itraconazole", "ketoconazole", "clarithromycine", "erythromycine", "quinine", "tamoxifene", "ticagrelor", "verapamil"]
            },
            alternatives: "Évaluer le risque, adapter la dose de l'AOD, ou choisir un anticoagulant non substrat P-gp"
        },
        {
            id: "EV_C16",
            sources: ["STOPP3", "STOPPFRAIL"],
            ref_code: "STOPP3-C16",
            section: "Coagulation",
            titre: "Aspirine en prévention primaire cardiovasculaire",
            message: "Aspirine en prévention primaire cardiovasculaire : le rapport bénéfice/risque est défavorable chez le sujet âgé (risque hémorragique > bénéfice). STOPPFrail le confirme.",
            severite: "warning",
            condition: {
                med_keys: ["acide acetylsalicylique", "aspirine"],
                comorbs_absent: ["PAT_004", "PAT_007", "PAT_008"]
            },
            alternatives: "Arrêt de l'aspirine si prévention primaire pure"
        },
        {
            id: "EV_C17",
            sources: ["FDA", "ANSM"],
            ref_code: "REM-GINKGO-AC",
            section: "Coagulation",
            titre: "Ginkgo biloba + anticoagulant ou antiagrégant : risque hémorragique",
            message: "Ginkgo biloba a un effet antiplaquettaire (inhibition du PAF, ↓ agrégation) ; en association avec un anticoagulant (AVK, AOD) ou un antiagrégant, le risque hémorragique est majoré (cas documentés d'hématomes spontanés et saignements digestifs). À noter : efficacité non démontrée du ginkgo dans la démence et le déclin cognitif (EU(7)-PIM/REMEDIES) → déprescrire de préférence.",
            severite: "warning",
            condition: {
                med_keys: ["ginkgo"],
                med_keys_2: ["anticoag", "apixaban", "rivaroxaban", "dabigatran", "edoxaban", "acenocoumarol", "warfarine", "fluindione", "antiagreg", "acide acetylsalicylique", "aspirine", "clopidogrel", "prasugrel", "ticagrelor"]
            },
            alternatives: "Arrêt du ginkgo (bénéfice cognitif non démontré). Si maintenu : surveillance clinique des saignements et de l'INR (sous AVK)."
        },

        // ====================================================================
        // SECTION D : SYSTÈME NERVEUX CENTRAL
        // ====================================================================
        {
            id: "EV_D01",
            sources: ["STOPP3", "BEERS", "PRISCUS", "FORTA"],
            ref_code: "STOPP3-D1",
            section: "SNC",
            // Audit lot 2 : le titre nommait rétention, constipation et chutes, que la condition
            // ne vérifiait pas (seules des comorbidités). Rétention et constipation sont portées
            // par SUP_TCA_01 (cases), les chutes par EV_K08.
            titre: "Antidépresseur tricyclique + démence / glaucome à angle fermé / hypotension orthostatique",
            message: "Antidépresseur tricyclique avec démence, glaucome à angle fermé ou hypotension orthostatique : effet anticholinergique et alpha-bloquant, risque d'aggravation (confusion, crise de glaucome, chute). PIM selon Beers, PRISCUS et FORTA-D.",
            severite: "danger",
            condition: {
                med_keys: ["antidepresseur tricyclique", "amitriptyline", "clomipramine", "imipramine", "doxepine", "nortriptyline", "trimipramine", "maprotiline", "amoxapine", "dosulepine"],
                comorbs_any: ["PAT_010", "PAT_011", "PAT_012", "PAT_013", "PAT_014", "PAT_041", "PAT_042", "PAT_009", "PAT_033"]
            },
            alternatives: "ISRS (sertraline, escitalopram) ou mirtazapine"
        },
        {
            id: "EV_D02",
            sources: ["STOPP3", "BEERS", "PRISCUS"],
            ref_code: "STOPP3-D2",
            section: "SNC",
            titre: "Antidépresseur tricyclique en 1ère intention pour dépression majeure (ou ligne non précisée)",
            message: "Initiation d'un tricyclique en première intention pour dépression majeure : plus d'effets indésirables que les ISRS/IRSN.",
            severite: "warning",
            condition: {
                med_keys: ["antidepresseur tricyclique", "amitriptyline", "clomipramine", "imipramine", "doxepine", "nortriptyline", "trimipramine"],
                // Le titre affirme une dépression et une 1ère intention : la dépression est
                // déclarée, la ligne et l'indication se précisent (✎), comme pour SFGG item 9
                // (5.84). Sans dépression, la règle ne décrivait pas la prescription (5.85).
                comorbs: ["PAT_032"],
                contexte_clinique_absent: ["tca_apres_echec", "tca_hors_depression"]
            },
            alternatives: "ISRS (sertraline, escitalopram, citalopram ≤ 20 mg) ou IRSN (venlafaxine, duloxétine)"
        },
        {
            id: "EV_D03",
            sources: ["STOPP3"],
            ref_code: "STOPP3-D3",
            section: "SNC",
            titre: "IRSN + HTA sévère",
            message: "IRSN (venlafaxine, duloxétine) avec HTA sévère (PAS > 180 et/ou PAD > 105 mmHg) : risque d'aggravation de l'HTA.",
            severite: "danger",
            condition: {
                med_keys: ["venlafaxine", "duloxetine", "milnacipran", "desvenlafaxine"],
                comorbs: ["PAT_005"],
                // Le critere STOPP v3 D3 vise l'hypertension SEVERE (PAS > 180 et/ou
                // PAD > 105), pas toute hypertension traitee. Se declencher sur la seule
                // case « HTA » faisait annoncer en rouge une hypertension severe a des
                // patients dont aucun chiffre tensionnel n'avait ete saisi.
                contexte_clinique: ["hta_non_controlee"]
            },
            alternatives: "ISRS (sertraline, escitalopram) ou mirtazapine"
        },
        {
            id: "EV_D04",
            sources: ["STOPP3"],
            ref_code: "STOPP3-D4",
            section: "SNC",
            titre: "Antipsychotique anticholinergique + HBP symptomatique",
            message: "Antipsychotique à effets anticholinergiques modérés à marqués (chlorpromazine, clozapine, flupenthixol, fluphénazine, lévomépromazine, olanzapine, pipotiazine, promazine, thioridazine) avec HBP symptomatique ou rétention urinaire : risque de rétention urinaire.",
            severite: "danger",
            condition: {
                med_keys: ["chlorpromazine", "clozapine", "flupentixol", "olanzapine", "levomepromazine", "pipotiazine", "promazine", "thioridazine"],
                contexte_clinique: "hbp"
            },
            alternatives: "Antipsychotique à faible charge anticholinergique (aripiprazole, quétiapine faible dose)"
        },
        {
            id: "EV_D05",
            // Les recommandations SFGG/FCM/SF3PA 2024 corroborent ce critère (« 3 mois
            // à la dose minimale efficace, avec un arrêt progressif ») mais ne sont PAS
            // déclarées ici : une quatrième source pousse le score au-dessus du seuil
            // rouge et fait passer la règle de « warning » à « danger ». La bibliographie
            // n'a pas à décider de la criticité affichée — c'est l'inversion que le
            // plancher de sévérité a été posé pour empêcher.
            sources: ["STOPP3", "BEERS", "FORTA"],
            ref_code: "STOPP3-D5 / STOPP3-D15",
            section: "SNC",
            titre: "Antipsychotique chez patient dément — durée et réévaluation",
            message: "Antipsychotique chez un patient dément : la durée d'exposition doit être réévaluée (STOPP-D5 > 3 mois, STOPP-D15 > 12 semaines). Si usage ponctuel ou SCPD non confirmé, documenter l'indication et planifier la décroissance. Risques : AVC, infarctus, effets extrapyramidaux, déclin cognitif, chutes.",
            severite: "warning",
            condition: {
                med_keys: ["antipsychotique"],
                comorbs_any: ["PAT_010", "PAT_011", "PAT_012", "PAT_013", "PAT_041", "PAT_042"],
                // Désarmée si la durée précisée est < 1 mois (usage ponctuel documenté).
                contexte_clinique_absent: ["antipsychotique_duree_breve"]
            },
            alternatives: "Si SCPD confirmé ≥ 3 mois : décroissance progressive 25 %/2-4 sem. Approches non pharmacologiques (musicothérapie, Montessori, DICE). Si usage hors SCPD : reconsidérer l'indication."
        },
        {
            id: "EV_D06",
            sources: ["STOPP3"],
            ref_code: "STOPP3-D6",
            section: "SNC",
            titre: "ISRS + Hyponatrémie actuelle ou récente (Na+ < 130)",
            message: "ISRS avec hyponatrémie actuelle ou récente (Na+ < 130 mmol/L) : risque de SIADH et aggravation de l'hyponatrémie.",
            severite: "danger",
            condition: {
                med_keys: ["isrs", "citalopram", "escitalopram", "fluoxetine", "fluvoxamine", "paroxetine", "sertraline"],
                bio: { "BIO_002": { op: "<", val: 130 } }
            },
            alternatives: "Mirtazapine, miansérine (moins de risque d'hyponatrémie)"
        },
        {
            id: "EV_D08",
            sources: ["STOPP3", "BEERS", "PRISCUS", "EU7PIM", "FORTA", "PIM_CHECK", "STOPPFRAIL"],
            ref_code: "STOPP3-D8",
            section: "SNC",
            // Le titre disait « ou Z-drug » ; la condition, le message et le critère STOPP
            // (D8) ne visent que les benzodiazépines — les Z-drugs ont leur propre critère
            // (D11, deux semaines et non quatre).
            // La durée se déclare à l'ajout (précision « durée ») : < 1 mois la fait taire.
            // Non déclarée, la règle sort — et le titre le dit, au lieu d'affirmer une durée.
            titre: "Benzodiazépine ≥ 4 semaines (ou durée non précisée)",
            message: "Benzodiazépine ≥ 4 semaines sans indication de prolongation : sédation prolongée, confusion, altération de l'équilibre, chutes, accidents de la route. PIM selon toutes les listes (Beers, PRISCUS, EU(7)-PIM, FORTA-D, PIM-Check, STOPPFrail). Sevrage progressif obligatoire.",
            severite: "danger",
            condition: {
                // `benzodiazepine_stricte` et non `benzodiazepine`, qui résout aussi les
                // hypnotiques Z : une zopiclone sortait ici ET sous EV_D11.
                med_keys: ["benzodiazepine_stricte", "diazepam", "bromazepam", "lorazepam", "oxazepam", "alprazolam", "clorazepate", "prazepam", "nordazepam", "clobazam", "clonazepam", "nitrazepam", "lormetazepam", "temazepam", "midazolam"],
                comorbs_absent: ["PAT_030"],
                // Catatonie : la benzodiazépine (lorazépam) EST le traitement de première ligne.
                contexte_clinique_absent: ["bzd_duree_breve", "catatonie"]
            },
            alternatives: "Sevrage progressif (5 à 10 % toutes les 1 à 2 semaines, HAS 2015), TCC insomnie, mélatonine LP si insomnie"
        },
        {
            id: "EV_D09",
            sources: ["STOPP3"],
            ref_code: "STOPP3-D9",
            section: "SNC",
            // Audit lot 3 : la clé `benzodiazepine` captait les hypnotiques Z, pour lesquels la
            // SFGG 2024 retient la zopiclone 3,75 mg sur 14-28 jours dans le sommeil de la
            // démence — l'encart SPC le disait sous la même carte rouge. Le titre affirmait
            // aussi l'indication (« pour agitation ») que rien ne déclare.
            titre: "Benzodiazépine chez le patient dément (agitation, SCPD : aucune efficacité démontrée)",
            message: "Benzodiazépine pour agitation comportementale ou symptômes non cognitifs de la démence : aucune preuve d'efficacité, risque de chutes et de sédation paradoxale.",
            severite: "danger",
            condition: {
                med_keys: ["benzodiazepine_stricte"],
                comorbs_any: ["PAT_010", "PAT_011", "PAT_012", "PAT_013", "PAT_014", "PAT_041", "PAT_042"]
            },
            alternatives: "Approche non pharmacologique, trazodone faible dose si nécessaire"
        },
        {
            id: "EV_D10",
            sources: ["STOPP3", "BEERS", "PRISCUS"],
            ref_code: "STOPP3-D10",
            section: "SNC",
            titre: "Benzodiazépine ≥ 2 semaines pour insomnie",
            message: "Benzodiazépine ≥ 2 semaines pour insomnie : dépendance, chutes, fractures, accidents.",
            severite: "danger",
            condition: {
                med_keys: ["benzodiazepine"],
                comorbs: ["PAT_027"]
            },
            alternatives: "Hygiène du sommeil, TCC-I, mélatonine LP"
        },
        {
            id: "EV_D11",
            sources: ["STOPP3", "BEERS", "PRISCUS", "EU7PIM"],
            ref_code: "STOPP3-D11",
            section: "SNC",
            titre: "Hypnotique Z ≥ 2 semaines pour insomnie (ou durée non précisée)",
            message: "Z-drug (zolpidem, zopiclone, zaleplon) ≥ 2 semaines pour insomnie : chutes, fractures. PIM selon Beers, PRISCUS.",
            severite: "danger",
            condition: {
                med_keys: ["zolpidem", "zopiclone", "zaleplon"],
                comorbs_absent: ["PAT_030"]
            },
            alternatives: "Hygiène du sommeil, TCC-I, mélatonine LP"
        },
        {
            id: "EV_D12",
            sources: ["STOPP3", "BEERS", "FORTA"],
            ref_code: "STOPP3-D12",
            section: "SNC",
            titre: "Antipsychotique (sauf clozapine, quétiapine) + Parkinson / Démence à corps de Lewy",
            message: "Antipsychotique (sauf clozapine et quétiapine) avec maladie de Parkinson ou démence à corps de Lewy : effets extrapyramidaux sévères, aggravation du syndrome parkinsonien.",
            severite: "danger",
            condition: {
                med_keys: ["antipsychotique", "haloperidol", "risperidone", "olanzapine", "aripiprazole", "amisulpride", "chlorpromazine", "levomepromazine", "cyamemazine"],
                comorbs_any: ["PAT_014", "PAT_012"]
            },
            alternatives: "Clozapine (sous surveillance NFS) ou quétiapine faible dose si indispensable"
        },
        {
            id: "EV_D13",
            sources: ["STOPP3"],
            ref_code: "STOPP3-D13",
            section: "SNC",
            titre: "Anticholinergique correcteur des effets extrapyramidaux des antipsychotiques",
            message: "Anticholinergique (bipéridène, orphénadrine, procyclidine, trihexyphénidyle) pour corriger les effets extrapyramidaux des antipsychotiques : toxicité anticholinergique.",
            severite: "warning",
            condition: {
                med_keys: ["biperidene", "orphenadrine", "procyclidine", "trihexyphenidyle", "tropatepine"]
            },
            alternatives: "Réduire la dose de l'antipsychotique, changer pour un atypique"
        },
        {
            id: "EV_D14",
            sources: ["STOPP3", "BEERS"],
            ref_code: "STOPP3-D14",
            section: "SNC",
            titre: "Anticholinergique puissant + démence, trouble cognitif léger ou delirium",
            message: "Médicament à effet anticholinergique puissant (tricycliques, antipsychotiques type chlorpromazine/clozapine/thioridazine, antihistaminiques H1 1ère gén., antispasmodiques urinaires, hyoscine, procyclidine, benzatropine, tizanidine) avec démence ou delirium : exacerbation des troubles cognitifs.",
            severite: "danger",
            condition: {
                acb_check: true,
                comorbs_any: ["PAT_010", "PAT_011", "PAT_012", "PAT_013", "PAT_014", "PAT_041", "PAT_042", "PAT_043", "PAT_048"]
            },
            alternatives: "Médicaments à faible charge anticholinergique"
        },
        {
            id: "EV_D16",
            sources: ["STOPP3", "SFGG_FCM_SF3PA_2024_SPC"],
            ref_code: "STOPP3-D16",
            section: "SNC",
            titre: "Antipsychotique comme hypnotique (sauf psychose ou SCPD)",
            message: "Antipsychotique utilisé comme hypnotique, sauf si le trouble du sommeil est lié à une psychose ou à des SCPD : confusion, hypotension, effets extrapyramidaux, chutes.",
            severite: "warning",
            condition: {
                med_keys: ["antipsychotique"],
                comorbs: ["PAT_027"],
                comorbs_absent: ["PAT_010", "PAT_011", "PAT_012", "PAT_041", "PAT_042", "PAT_015"],
                // Le critère STOPP dit « sauf psychose ou SCPD » ; l'application le
                // traduisait par « sauf démence », faute de lire les symptômes
                // psycho-comportementaux pourtant saisis. Ils sont désormais lus — mais
                // seulement pour DÉSARMER la règle, jamais pour l'armer : leur absence
                // dans le formulaire ne prouve pas leur absence chez le patient, et on
                // ne déduit pas un fait d'une case non cochée.
                contexte_clinique_absent: ["spc_psychose", "spc_agitation", "spc_insomnie",
                                           "spc_desinhibition", "psychose_tardive"]
            },
            alternatives: "Hygiène du sommeil, mélatonine LP, trazodone faible dose"
        },
        {
            id: "EV_D17",
            sources: ["STOPP3"],
            ref_code: "STOPP3-D17",
            section: "SNC",
            titre: "Inhibiteur de l'acétylcholinestérase + bradycardie < 60 / BAV",
            message: "Inhibiteur de l'acétylcholinestérase (donépézil, rivastigmine, galantamine) avec bradycardie persistante (< 60/min), BAV ou syncopes inexpliquées récurrentes : risque de trouble conductif cardiaque, syncope et traumatisme.",
            severite: "danger",
            condition: {
                med_keys: ["donepezil", "rivastigmine", "galantamine"],
                // Seuil propre au critère D17 : < 60/min (FC mesurée), ou bradycardie déclarée.
                contexte_clinique_any: ["bradycardie", "fc_inf_60"]
            },
            alternatives: "Mémantine si indication, réévaluation du bénéfice"
        },
        {
            id: "EV_D18",
            sources: ["STOPP3"],
            ref_code: "STOPP3-D18",
            section: "SNC",
            titre: "Inhibiteur acétylcholinestérase + bradycardisant",
            message: "Inhibiteur de l'acétylcholinestérase avec bêtabloquant, digoxine, diltiazem ou vérapamil : trouble de la conduction cardiaque, syncope.",
            severite: "danger",
            condition: {
                med_keys: ["donepezil", "rivastigmine", "galantamine"],
                med_keys_2: ["betabloquant", "digoxine", "diltiazem", "verapamil"]
            },
            alternatives: "Réévaluer la co-prescription, ECG de surveillance"
        },
        {
            id: "EV_D19",
            sources: ["STOPP3"],
            ref_code: "STOPP3-D19",
            section: "SNC",
            titre: "Mémantine + antécédent d'épilepsie",
            message: "Mémantine avec antécédent de crise convulsive ou épilepsie active : risque d'abaissement du seuil épileptogène.",
            severite: "warning",
            condition: {
                med_keys: ["memantine"],
                comorbs: ["PAT_015"]
            },
            alternatives: "Réévaluer le bénéfice de la mémantine"
        },
        {
            id: "EV_D20",
            sources: ["STOPP3", "STOPPFRAIL"],
            ref_code: "STOPP3-D20",
            section: "SNC",
            titre: "Nootropique pour la démence (Ginkgo Biloba, piracétam...)",
            message: "Nootropiques (Ginkgo Biloba, piracétam, pramiracétam, phosphatidylsérine, modafinil, L-théanine, oméga-3, panax ginseng, rhodiola, créatine) pour la démence : aucune preuve d'efficacité. STOPPFrail recommande l'arrêt.",
            severite: "warning",
            condition: {
                med_keys: ["ginkgo", "piracetam", "pramiracetam"],
                comorbs_any: ["PAT_010", "PAT_011", "PAT_012", "PAT_013", "PAT_041", "PAT_042"]
            },
            alternatives: "Inhibiteurs de l'acétylcholinestérase ou mémantine si indication validée"
        },
        {
            id: "EV_D21",
            sources: ["STOPP3"],
            ref_code: "STOPP3-D21",
            section: "SNC",
            // Le titre annoncait une « 1ere intention » que l'application ne peut PAS
            // verifier : elle voit qu'une phenothiazine est prescrite, pas la place
            // qu'elle occupe dans la strategie. Meme famille que EV_B21 (digoxine) et
            // EV_B07 (diuretique de l'anse), a une difference pres : la ils avaient une
            // preuve dans l'ordonnance — l'alternative deja prescrite —, ici il n'y en a
            // aucune. Le critere STOPP est conserve, mais enonce comme une regle de
            // choix, ce qui est vrai independamment de la ligne.
            titre: "Phénothiazine chez le sujet âgé — préférer une alternative",
            message: "STOPP/START v3 réserve les phénothiazines à la seconde ligne : sédation marquée et charge anticholinergique élevée, pour une efficacité qui n'excède pas celle des antipsychotiques atypiques. Si l'indication est une psychose ou des symptômes psycho-comportementaux, une alternative mieux tolérée est à privilégier. Font exception les usages non psychiatriques, où la molécule est choisie pour une autre propriété : chlorpromazine dans le hoquet rebelle, prochlorpérazine dans les nausées et vertiges, lévomépromazine comme anti-émétique en soins palliatifs.",
            severite: "warning",
            condition: {
                med_keys: ["chlorpromazine", "levomepromazine", "cyamemazine", "propericiazine", "pipotiazine", "fluphenazine"],
                // Seconde ligne déclarée (✎, 5.84) : la position que STOPP D21 réserve à la
                // phénothiazine est atteinte, le critère est satisfait.
                contexte_clinique_absent: ["phenothiazine_apres_echec"]
            },
            alternatives: "Rispéridone faible dose (0.25-1 mg), quétiapine, aripiprazole"
        },
        {
            id: "EV_D22",
            sources: ["STOPP3"],
            ref_code: "STOPP3-D22",
            section: "SNC",
            // Le titre affirmait un TREMBLEMENT ESSENTIEL que rien ne vérifie : la condition
            // ne regardait que l'ABSENCE de maladie de Parkinson. L'alerte sortait donc
            // chez un patient atteint de DCL, ou de syndrome des jambes sans repos — où
            // ropinirole et pramipexole sont en première ligne. Elle dit désormais ce
            // qu'elle constate : une dopathérapie sans indication déclarée. C'est aussi le
            // seul endroit où l'absence de pathologie se voit, et elle a une conséquence :
            // les contre-indications propres à la maladie de Parkinson (neuroleptiques,
            // métoclopramide) ne peuvent être vérifiées que si elle est déclarée.
            titre: "Lévodopa ou agoniste dopaminergique sans indication déclarée",
            message: "Aucune pathologie parkinsonienne ni syndrome des jambes sans repos n'est déclaré. STOPP v3 (D22) écarte la lévodopa et les agonistes dopaminergiques dans le tremblement essentiel, faute d'efficacité. Si l'indication est une maladie de Parkinson, une démence à corps de Lewy ou un syndrome des jambes sans repos, la déclarer : c'est elle qui permet de vérifier les contre-indications propres à ces maladies (neuroleptiques, métoclopramide) et d'afficher leurs recommandations.",
            severite: "warning",
            condition: {
                med_keys: ["levodopa", "ropinirole", "pramipexole", "rotigotine", "piribedil"],
                comorbs_absent: ["PAT_014", "PAT_012", "PAT_051"]
            },
            alternatives: "Propranolol, primidone"
        },
        {
            id: "EV_D24",
            sources: ["STOPP3", "BEERS", "PRISCUS", "EU7PIM"],
            ref_code: "STOPP3-D24",
            section: "SNC",
            titre: "Antihistaminique H1 1ère génération en 1ère intention pour allergie/prurit (ou indication non précisée)",
            message: "Antihistaminique H1 de 1ère génération en première intention pour allergie ou prurit : sédation, effets anticholinergiques. PIM selon Beers/PRISCUS. Des antihistaminiques non sédatifs sont disponibles.",
            severite: "danger",
            condition: {
                med_keys: ["antihistaminique H1 1ere generation", "hydroxyzine", "dexchlorpheniramine", "mequitazine", "promethazine", "alimemazine", "diphenhydramine", "chlorpheniramine", "brompheniramine", "doxylamine", "carbinoxamine", "cyproheptadine"],
                // Indication et ligne se déclarent (✎). Hors allergie, ou après échec d'un
                // antihistaminique non sédatif, STOPP D24 ne décrit pas la prescription — le
                // risque, lui, demeure : SUP_AH1_01 (Beers 2023) prend le relais (5.85).
                contexte_clinique_absent: ["antihistaminique_hors_allergie", "antihistaminique_apres_echec"]
            },
            alternatives: "Cétirizine, lévocétirizine, loratadine, desloratadine, bilastine, fexofénadine"
        },
        {
            id: "EV_D25",
            sources: ["STOPP3", "BEERS", "PRISCUS"],
            ref_code: "STOPP3-D25",
            section: "SNC",
            titre: "Antihistaminique H1 1ère génération pour insomnie",
            message: "Antihistaminique H1 de 1ère génération pour insomnie : risque élevé d'effets indésirables (sédation résiduelle, anticholinergisme, chutes). Z-drugs plus sûrs en cure courte.",
            severite: "danger",
            condition: {
                med_keys: ["hydroxyzine", "doxylamine", "diphenhydramine", "alimemazine", "promethazine"],
                // Insomnie déclarée (PAT_027) ou indication « insomnie » de l'antihistaminique :
                // un fait, deux chemins de saisie (5.85).
                contexte_clinique_any: ["insomnie", "antihistaminique_insomnie"]
            },
            alternatives: "Hygiène du sommeil, mélatonine LP, Z-drug courte durée si indispensable"
        },

        // ====================================================================
        // SECTION E : SYSTÈME RÉNAL
        // ====================================================================
        {
            id: "EV_E01",
            sources: ["STOPP3"],
            ref_code: "STOPP3-E1",
            section: "Rénal",
            titre: "Digoxine ≥ 125 µg/j au long cours + DFG < 30",
            message: "Digoxine ≥ 125 µg/j au long cours (> 3 mois) avec DFG < 30 ml/min : risque de toxicité digitalique si taux plasmatique non monitoré.",
            severite: "danger",
            condition: {
                med_keys: ["digoxine"],
                bio: { "BIO_004": { op: "<", val: 30 } },
                // Désarmée si la dose précisée est ≤ 125 µg/j (sous le seuil de toxicité)
                // ou si une digoxinémie récente atteste de la sécurité de la prescription.
                contexte_clinique_absent: ["dose_digoxine_basse", "digox_recent_ok", "digoxine_duree_breve"]
            },
            alternatives: "Réduire à 62.5 µg/j ou arrêt, dosage digoxinémie"
        },
        {
            id: "EV_E02",
            sources: ["STOPP3"],
            ref_code: "STOPP3-E2",
            section: "Rénal",
            titre: "Dabigatran + DFG < 30",
            message: "Dabigatran avec DFG < 30 ml/min : risque hémorragique majeur par accumulation.",
            severite: "danger",
            condition: {
                med_keys: ["dabigatran"],
                bio: { "BIO_004": { op: "<", val: 30 } }
            },
            alternatives: "Apixaban (dose réduite possible jusqu'à DFG 15), AVK"
        },
        {
            id: "EV_E03",
            sources: ["STOPP3"],
            ref_code: "STOPP3-E3",
            section: "Rénal",
            titre: "Anti-Xa (rivaroxaban, apixaban, edoxaban) + DFG < 15",
            message: "Inhibiteur du facteur Xa (rivaroxaban, apixaban, edoxaban) avec DFG < 15 ml/min : risque hémorragique.",
            severite: "danger",
            condition: {
                med_keys: ["rivaroxaban", "apixaban", "edoxaban"],
                bio: { "BIO_004": { op: "<", val: 15 } }
            },
            alternatives: "AVK avec monitorage INR rapproché"
        },
        {
            id: "EV_E04",
            sources: ["STOPP3", "BEERS", "PRISCUS"],
            ref_code: "STOPP3-E4",
            section: "Rénal",
            titre: "AINS + DFG < 50",
            message: "AINS avec DFG < 50 ml/min : risque de détérioration de la fonction rénale.",
            severite: "danger",
            condition: {
                med_keys: ["ains"],
                bio: { "BIO_004": { op: "<", val: 50 } }
            },
            alternatives: "Paracétamol, opioïdes faibles, topiques"
        },
        {
            id: "EV_E05",
            sources: ["STOPP3"],
            ref_code: "STOPP3-E5",
            section: "Rénal",
            titre: "Colchicine + DFG < 10",
            message: "Colchicine avec DFG < 10 ml/min : risque de toxicité sévère de la colchicine.",
            severite: "danger",
            condition: {
                med_keys: ["colchicine"],
                bio: { "BIO_004": { op: "<", val: 10 } }
            },
            alternatives: "Corticoïde oral ou intra-articulaire pour la goutte"
        },
        {
            id: "EV_E06",
            sources: ["STOPP3", "BEERS"],
            ref_code: "STOPP3-E6",
            section: "Rénal",
            titre: "Metformine + DFG < 30",
            message: "Metformine avec DFG < 30 ml/min : risque d'acidose lactique.",
            severite: "danger",
            condition: {
                med_keys: ["metformine"],
                bio: { "BIO_004": { op: "<", val: 30 } }
            },
            alternatives: "iDPP4 (linagliptine), iSGLT2 si DFG > 20, insuline"
        },
        {
            id: "EV_E07",
            sources: ["STOPP3"],
            ref_code: "STOPP3-E7",
            section: "Rénal",
            titre: "Anti-aldostérone + DFG < 30",
            message: "Anti-aldostérone (spironolactone, éplérénone) avec DFG < 30 : risque d'hyperkaliémie dangereuse.",
            severite: "danger",
            condition: {
                med_keys: ["spironolactone", "eplerenone", "aldactazine"],
                bio: { "BIO_004": { op: "<", val: 30 } }
            },
            alternatives: "Arrêt ou surveillance K+ très rapprochée"
        },
        {
            id: "EV_E08",
            sources: ["STOPP3"],
            ref_code: "STOPP3-E8",
            section: "Rénal",
            titre: "Nitrofurantoïne + DFG < 45",
            message: "Nitrofurantoïne + DFG < 45 ml/min (toxicité pulmonaire, neuropathie périphérique + efficacité réduite car concentration urinaire abaissée). Seuil < 45 = STOPP/START v3 critère E8 ET contre-indication MHRA (fév. 2015) / BNF. Gradation selon le DFG :\n• DFG 30-44 ml/min : zone grise. Contre-indication de principe (STOPP v3 / MHRA / BNF), MAIS cure courte (3-7 j) tolérée avec prudence pour une cystite basse non compliquée à germe multirésistant documenté, si bénéfice > risque (MHRA « short course with caution »). NB : les critères Beers 2023 sont plus permissifs et ne l'évitent qu'en dessous de 30 (CrCl < 30).\n• DFG < 30 ml/min : contre-indication absolue, consensus de toutes les sources (STOPP v3, MHRA, BNF, Beers 2023).",
            severite: "danger",
            condition: {
                med_keys: ["nitrofurantoine"],
                bio: { "BIO_004": { op: "<", val: 45 } }
            },
            alternatives: "Fosfomycine-trométamol, pivmécillinam"
        },
        {
            id: "EV_E09",
            sources: ["STOPP3"],
            ref_code: "STOPP3-E9",
            section: "Rénal",
            titre: "Bisphosphonate + DFG < 30",
            message: "Bisphosphonate oral ou IV avec DFG < 30 ml/min : risque d'insuffisance rénale aiguë.",
            severite: "danger",
            condition: {
                med_keys: ["alendronate", "risedronate", "acide zoledronique", "ibandronate"],
                bio: { "BIO_004": { op: "<", val: 30 } }
            },
            alternatives: "Dénosumab (pas de CI rénale), surveillance calcémie"
        },
        {
            id: "EV_E10",
            sources: ["STOPP3"],
            ref_code: "STOPP3-E10",
            section: "Rénal",
            titre: "Méthotrexate + DFG < 30",
            message: "Méthotrexate avec DFG < 30 ml/min : risque de toxicité sévère du méthotrexate.",
            severite: "danger",
            condition: {
                med_keys: ["methotrexate"],
                bio: { "BIO_004": { op: "<", val: 30 } }
            },
            alternatives: "Adaptation posologique ou alternatives selon indication"
        },

        // ====================================================================
        // SECTION F : GASTROINTESTINAL
        // ====================================================================
        {
            id: "EV_F01",
            sources: ["STOPP3"],
            ref_code: "STOPP3-F1",
            section: "Gastro",
            titre: "Prochlorpérazine/Métoclopramide + Parkinson",
            message: "Prochlorpérazine ou métoclopramide avec parkinsonisme : exacerbation des symptômes parkinsoniens (antagonisme dopaminergique).",
            severite: "danger",
            condition: {
                med_keys: ["metoclopramide", "prochlorperazine", "metopimazine"],
                comorbs: ["PAT_014"]
            },
            alternatives: "Dompéridone (si QTc normal), ondansétron"
        },
        {
            id: "EV_F02",
            sources: ["STOPP3", "BEERS", "STOPPFRAIL", "FORTA"],
            ref_code: "STOPP3-F2",
            section: "Gastro",
            titre: "Inhibiteur de la pompe à protons au long cours — indication à revoir",
            message: "Le critère STOPP v3 F2 limite l'inhibiteur de la pompe à protons à pleine dose à huit semaines dans l'ulcère gastroduodénal non compliqué et l'œsophagite peptique érosive. Au-delà, réduire la dose ou arrêter, sauf indication de fond documentée (œsophagite sévère, Barrett, gastroprotection sous anticoagulant ou anti-inflammatoire). Le traitement prolongé expose aux fractures, à l'infection à Clostridioides difficile, à l'hypomagnésémie et à la néphrite interstitielle.",
            severite: "warning",
            condition: {
                med_keys: ["omeprazole", "esomeprazole", "lansoprazole", "pantoprazole", "rabeprazole", "ipp"],
                comorbs_absent: ["PAT_030"],
                contexte_clinique_absent: ["ipp_duree_breve"]
            },
            alternatives: "Réduction de dose, passage à anti-H2, arrêt avec règles hygiéno-diététiques"
        },
        {
            id: "EV_F03",
            sources: ["STOPP3"],
            ref_code: "STOPP3-F3",
            section: "Gastro",
            titre: "Médicament constipant + constipation chronique",
            message: "Médicament constipant (anticholinergiques, fer oral, opioïdes, vérapamil, antiacides aluminiques) avec constipation chronique, quand des alternatives non constipantes existent.",
            severite: "warning",
            condition: {
                med_keys: ["verapamil", "fer oral", "opioid"],
                contexte_clinique: "constipation_chronique"
            },
            alternatives: "Laxatifs osmotiques si poursuite nécessaire, alternatives non constipantes"
        },
        {
            id: "EV_F05",
            sources: ["STOPP3"],
            ref_code: "STOPP3-F5",
            section: "Gastro",
            titre: "Corticoïde + antécédent d'ulcère ou œsophagite érosive (sans IPP)",
            message: "Corticoïde systémique avec antécédent d'ulcère ou d'œsophagite érosive, sans IPP co-prescrit : risque de rechute.",
            severite: "danger",
            condition: {
                med_keys: ["corticoide", "prednisone", "prednisolone", "methylprednisolone", "dexamethasone", "betamethasone", "hydrocortisone"],
                comorbs: ["PAT_021"],
                med_absent: ["ipp", "omeprazole", "esomeprazole", "lansoprazole", "pantoprazole", "rabeprazole"]
            },
            alternatives: "Ajouter un IPP systématiquement"
        },
        {
            id: "EV_F08",
            sources: ["FDA", "ANSM"],
            ref_code: "FDA-2020-CLOZ-GI",
            section: "Gastro",
            titre: "Clozapine + constipation — hypomotilité gastro-intestinale",
            message: "La clozapine déprime le péristaltisme intestinal par son effet anticholinergique : le RCP décrit un continuum allant de la constipation (TRÈS FRÉQUENT, plus d'un patient sur dix) au fécalome, à l'occlusion et à l'iléus paralytique, ce dernier étant une CONTRE-INDICATION ABSOLUE. Le point que la pratique sous-estime : l'hypomotilité digestive tue davantage que l'agranulocytose — létalité de 27,5 % dans la série de 102 cas graves de Palmer (J Clin Psychiatry 2008), alors que seule l'agranulocytose fait l'objet d'une surveillance obligatoire. Incidence des formes graves : 37 pour 10 000 patients initiés (Every-Palmer, CNS Drugs 2017, pharmacovigilance australienne et néo-zélandaise sur 22 ans). La FDA a renforcé son encadré le 28 janvier 2020 après avoir recensé des évolutions vers colite nécrosante, ischémie intestinale et volvulus.",
            severite: "danger",
            condition: {
                med_keys: ["clozapine"],
                contexte_clinique: "constipation_chronique"
            },
            alternatives: "NE PAS attendre la plainte spontanée : l'auto-déclaration de constipation est peu sensible, interroger activement sur la fréquence des selles. Prophylaxie laxative dès la première prescription (protocole de Porirua, Every-Palmer, CNS Drugs 2017) : docusate 100 mg + séné 17,2 mg le soir, macrogol 3350 en cas d'échec — le transit colique médian passe de 110 à 62 heures. Risque majoré par la dose et par toute co-prescription anticholinergique ou opioïde : réévaluer l'ensemble de la charge anticholinergique. Devant des douleurs abdominales, des vomissements ou un arrêt du transit : urgence chirurgicale, arrêt de la clozapine.",
            recontexte_psy: false
        },
        {
            id: "EV_F07",
            sources: ["STOPP3"],
            ref_code: "STOPP3-F7",
            section: "Gastro",
            titre: "Antipsychotique + Dysphagie",
            message: "Antipsychotique avec dysphagie : risque de pneumopathie d'inhalation.",
            severite: "danger",
            condition: {
                med_keys: ["antipsychotique"],
                contexte_clinique: "dysphagie"
            },
            alternatives: "Réévaluer l'antipsychotique, textures modifiées, orthophoniste"
        },

        // ====================================================================
        // SECTION G : RESPIRATOIRE
        // ====================================================================
        {
            id: "EV_G01",
            sources: ["STOPP3"],
            ref_code: "STOPP3-G1",
            section: "Respiratoire",
            titre: "Théophylline en monothérapie pour BPCO",
            message: "Théophylline en monothérapie pour BPCO : alternatives plus sûres et efficaces. Index thérapeutique étroit, effets indésirables fréquents.",
            severite: "warning",
            condition: {
                med_keys: ["theophylline", "aminophylline"],
                comorbs: ["PAT_023"]
            },
            alternatives: "LAMA, LABA, ou association LAMA+LABA"
        },
        {
            id: "EV_G02",
            sources: ["BEERS", "STOPP3"],
            ref_code: "BEERS-2023-Theophylline",
            section: "Respiratoire",
            titre: "Théophylline chez le sujet âgé (PIM, marge thérapeutique étroite)",
            message: "Théophylline/aminophylline chez le sujet âgé : médicament potentiellement inapproprié (Beers 2023). Clairance réduite avec l'âge, marge thérapeutique étroite, toxicité (tachycardie, troubles du rythme, convulsions) et interactions multiples (CYP1A2 : macrolides, fluoroquinolones, tabac).",
            severite: "warning",
            condition: {
                med_keys: ["theophylline", "aminophylline"],
                age_min: 75
            },
            alternatives: "Privilégier LAMA/LABA (BPCO/asthme). Si maintien indispensable : dose minimale efficace, théophyllinémie, surveillance des interactions."
        },
        {
            id: "EV_G03",
            sources: ["STOPP3"],
            ref_code: "STOPP3-G3",
            section: "Respiratoire",
            titre: "LAMA + Glaucome à angle fermé / obstruction vésicale",
            message: "LAMA inhalé (tiotropium, aclidinium, uméclidinium, glycopyrronium) avec glaucome à angle fermé (exacerbation) ou obstruction vésicale (rétention urinaire).",
            // Decision du prescripteur : PRUDENCE, pas contre-indication. Pour un LAMA INHALE
            // le risque de crise de glaucome passe par la projection oculaire accidentelle
            // (technique d'inhalation), pas par un effet anticholinergique systemique — les
            // regles par pathologie le classent d'ailleurs deja « PRUDENCE ». Le plancher de
            // criticite aurait sinon impose le rouge a une precaution de technique.
            severite: "warning",
            condition: {
                med_keys: ["tiotropium", "aclidinium", "umeclidinium", "glycopyrronium"],
                // Le titre nomme l'obstruction vésicale : la case HBP / rétention la déclare.
                contexte_clinique_any: ["glaucome", "hbp"]
            },
            alternatives: "LABA seul"
        },
        {
            id: "EV_G05",
            sources: ["FDA", "GOLD"],
            ref_code: "LABA-ASTHME-ICS",
            section: "Respiratoire",
            titre: "β2 de longue durée (LABA) sans corticoïde inhalé dans l'asthme",
            message: "Un β2-agoniste de longue durée ne doit JAMAIS être utilisé seul dans l'asthme : sans corticoïde inhalé associé, il masque l'inflammation bronchique tout en laissant progresser la maladie, et expose à un risque de DÉCÈS lié à l'asthme. C'est une mise en garde de classe, présente au RCP de tous les LABA. Attention aux ASSOCIATIONS FIXES : Anoro, Ultibro et Spiolto contiennent un LABA SANS corticoïde — ils relèvent de la BPCO, pas de l'asthme. Trelegy, Trimbow, Symbicort, Seretide et Atectura en contiennent un.",
            severite: "danger",
            condition: {
                // Un seul point d'entrée : le contexte est posé soit par la molécule LABA
                // saisie directement, soit par la composition déclarée d'une association fixe.
                contexte_clinique: "laba_associe",
                comorbs: ["PAT_022"],
                med_absent: ["corticoideinhale", "beclometasone", "budesonide", "fluticasone", "mometasone", "ciclesonide"],
                contexte_clinique_absent: ["ics_associe"]
            },
            alternatives: "Associer un corticoïde inhalé, ou passer à un dispositif qui en contient un (Symbicort, Seretide, Atectura, Trelegy, Trimbow). Si le patient a une BPCO et non un asthme, vérifier le diagnostic : Anoro, Ultibro et Spiolto sont des associations LAMA + LABA destinées à la BPCO."
        },
        {
            id: "EV_G04",
            sources: ["STOPP3", "BEERS"],
            ref_code: "STOPP3-G4",
            section: "Respiratoire",
            titre: "Benzodiazépine + insuffisance respiratoire aiguë ou chronique",
            message: "Benzodiazépine avec insuffisance respiratoire aiguë ou chronique (pO2 < 8 kPa ± pCO2 > 6.5 kPa) : risque d'aggravation de l'insuffisance respiratoire.",
            severite: "danger",
            condition: {
                med_keys: ["benzodiazepine"],
                comorbs: ["PAT_023"]
            },
            alternatives: "Alternatives non sédatives, réévaluation anxiolytique"
        },

        // ====================================================================
        // SECTION H : MUSCULOSQUELETTIQUE
        // ====================================================================
        {
            id: "EV_H01",
            sources: ["STOPP3"],
            ref_code: "STOPP3-H1",
            section: "Musculo",
            titre: "AINS non-COX2 + antécédent d'ulcère/hémorragie GI (sans IPP)",
            message: "AINS non sélectif (non-COX2) avec antécédent d'ulcère ou d'hémorragie gastro-intestinale, sans IPP ou anti-H2 co-prescrit : risque de rechute.",
            severite: "danger",
            condition: {
                med_keys: ["ainsnonselectif"],
                comorbs: ["PAT_021"],
                med_absent: ["ipp", "omeprazole", "esomeprazole", "lansoprazole", "pantoprazole", "rabeprazole"]
            },
            alternatives: "Paracétamol, AINS COX-2 + IPP, topiques"
        },
        {
            id: "EV_H02",
            sources: ["STOPP3"],
            ref_code: "STOPP3-H2",
            section: "Musculo",
            titre: "AINS + HTA non contrôlée",
            message: "AINS avec HTA sévère ou non contrôlée (STOPP v3 H2 : PAS > 170 et/ou PAD > 100 mmHg de façon persistante ; case cochée ou PAS mesurée ≥ 160) : exacerbation de l'HTA.",
            severite: "danger",
            // Audit 5.30 : la seule HTA déclarée faisait sortir cette alerte rouge sur toute HTA,
            // contrôlée comprise. Elle exige désormais l'HTA non contrôlée (case ou mesure).
            condition: {
                med_keys: ["ains"],
                comorbs: ["PAT_005"],
                contexte_clinique: ["hta_non_controlee"]
            },
            alternatives: "Paracétamol, topiques, opioïdes faibles"
        },
        {
            id: "EV_H03",
            sources: ["STOPP3", "BEERS"],
            ref_code: "STOPP3-H3",
            section: "Musculo",
            titre: "AINS > 3 mois (ou durée non précisée) pour arthrose, sans paracétamol",
            message: "AINS au long cours (> 3 mois) pour douleur d'arthrose quand le paracétamol n'a pas été essayé : les antalgiques simples sont préférables et habituellement aussi efficaces.",
            severite: "warning",
            condition: {
                med_keys: ["ains"],
                contexte_clinique: "arthrose",
                // STOPP H3 : « paracétamol non essayé » — prescrit, il l'est.
                med_absent: ["paracetamol"],
                // Désarmée si la cure d'AINS est courte (poussée arthrosique).
                contexte_clinique_absent: ["ains_duree_breve"]
            },
            alternatives: "Paracétamol, topiques AINS, kinésithérapie, infiltrations"
        },
        {
            id: "EV_H06",
            sources: ["STOPP3"],
            ref_code: "STOPP3-H6",
            section: "Musculo",
            titre: "AINS ou colchicine > 3 mois pour prévention goutte (sans inhibiteur xanthine-oxydase)",
            message: "AINS ou colchicine > 3 mois pour la prévention des crises de goutte, alors qu'un inhibiteur de la xanthine-oxydase n'est pas contre-indiqué.",
            severite: "warning",
            condition: {
                med_keys: ["ains", "colchicine"],
                comorbs: ["PAT_024"],
                med_absent: ["allopurinol", "febuxostat"]
            },
            alternatives: "Allopurinol ou fébuxostat en prévention"
        },
        {
            id: "EV_H07",
            sources: ["STOPP3"],
            ref_code: "STOPP3-H7",
            section: "Musculo",
            titre: "AINS + Corticoïde concomitant (rhumatisme)",
            message: "AINS avec corticoïde concomitant pour pathologie rhumatismale : risque élevé d'ulcère gastroduodénal.",
            severite: "danger",
            condition: {
                med_keys: ["ains"],
                med_keys_2: ["corticoide", "prednisone", "prednisolone", "methylprednisolone", "dexamethasone"]
            },
            alternatives: "Choisir l'un ou l'autre, ajouter un IPP si association inévitable"
        },
        {
            id: "EV_H09",
            sources: ["STOPP3", "BEERS"],
            ref_code: "STOPP3-H9",
            section: "Musculo",
            titre: "Opioïde au long cours (ou durée non précisée) pour arthrose",
            message: "Opioïde au long cours pour l'arthrose : manque de preuve d'efficacité, effets indésirables graves (chutes, constipation, confusion, dépendance).",
            severite: "warning",
            condition: {
                med_keys: ["opioid", "tramadol", "codeine", "morphine", "oxycodone", "fentanyl", "buprenorphine"],
                contexte_clinique: "arthrose",
                comorbs_absent: ["PAT_020", "PAT_030"],
                // Désarmée si la cure d'opioïde est explicitement courte.
                contexte_clinique_absent: ["opioide_duree_breve"]
            },
            alternatives: "Paracétamol, AINS topiques, duloxétine, kinésithérapie, infiltrations"
        },

        // ====================================================================
        // SECTION I : UROGENITAL
        // ====================================================================
        {
            id: "EV_I01",
            sources: ["STOPP3", "BEERS"],
            ref_code: "STOPP3-I1",
            section: "Urogénital",
            titre: "Antimuscarinique systémique + démence ou trouble cognitif léger",
            message: "Antimuscarinique systémique avec démence ou trouble cognitif chronique : confusion accrue, agitation. PIM selon Beers.",
            severite: "danger",
            condition: {
                med_keys: ["oxybutynine", "tolterodine", "solifenacine", "fesoterodine", "trospium", "flavoxate", "darifenacine"],
                comorbs_any: ["PAT_010", "PAT_011", "PAT_012", "PAT_013", "PAT_014", "PAT_041", "PAT_042", "PAT_043"]
            },
            alternatives: "Mirabégron (si pas d'HTA sévère), rééducation périnéale"
        },
        {
            id: "EV_I04",
            sources: ["STOPP3"],
            ref_code: "STOPP3-I4",
            section: "Urogénital",
            titre: "Antimuscarinique systémique + Constipation",
            message: "Antimuscarinique systémique avec constipation : exacerbation de la constipation.",
            severite: "warning",
            condition: {
                med_keys: ["oxybutynine", "tolterodine", "solifenacine", "fesoterodine", "trospium", "flavoxate", "darifenacine"],
                contexte_clinique: "constipation_chronique"
            },
            alternatives: "Mirabégron, rééducation périnéale, laxatifs si poursuite"
        },
        {
            id: "EV_I05",
            sources: ["STOPP3"],
            ref_code: "STOPP3-I5",
            section: "Urogénital",
            titre: "Alpha-1 bloquant (sauf silodosine) + hypotension orthostatique / syncope",
            message: "Alpha-1 bloquant (alfuzosine, doxazosine, indoramine, tamsulosine, térazosine) — sauf silodosine — avec hypotension orthostatique symptomatique ou antécédent de syncope : syncope récurrente.",
            severite: "danger",
            condition: {
                med_keys: ["alfuzosine", "doxazosine", "tamsulosine", "terazosine"],
                comorbs: ["PAT_009"]
            },
            alternatives: "Silodosine (plus urosélectif), inhibiteur 5-alpha-réductase"
        },
        {
            id: "EV_I06",
            sources: ["STOPP3"],
            ref_code: "STOPP3-I6",
            section: "Urogénital",
            titre: "Mirabégron + HTA non contrôlée",
            message: "Mirabégron avec HTA sévère ou labile (STOPP v3 I6) : exacerbation de l'HTA.",
            severite: "warning",
            condition: {
                med_keys: ["mirabegron"],
                comorbs: ["PAT_005"],
                contexte_clinique: ["hta_non_controlee"]
            },
            alternatives: "Rééducation périnéale, antimuscarinique si pas de CI"
        },
        {
            id: "EV_I08",
            sources: ["STOPP3"],
            ref_code: "STOPP3-I8",
            section: "Urogénital",
            titre: "Antibiotique pour bactériurie asymptomatique",
            message: "Antibiothérapie pour bactériurie asymptomatique : pas d'indication de traitement (sauf situations spécifiques : chirurgie urologique, grossesse).",
            severite: "warning",
            condition: { type: "manual_review" },
            alternatives: "Abstention thérapeutique"
        },

        // ====================================================================
        // SECTION J : ENDOCRINE
        // ====================================================================
        {
            id: "EV_J01",
            sources: ["STOPP3", "BEERS", "PRISCUS", "FORTA"],
            ref_code: "STOPP3-J1",
            section: "Endocrine",
            titre: "Sulfamide à longue demi-vie (glibenclamide, chlorpropamide, glimépiride)",
            message: "Sulfamide hypoglycémiant à longue demi-vie chez le diabétique de type 2 : risque d'hypoglycémie prolongée. PIM selon Beers, PRISCUS et FORTA-D.",
            severite: "danger",
            condition: {
                med_keys: ["glibenclamide", "chlorpropamide", "glimepiride"]
            },
            alternatives: "Gliclazide (demi-vie plus courte), iDPP4, iSGLT2, metformine"
        },
        {
            id: "EV_J02",
            sources: ["STOPP3"],
            ref_code: "STOPP3-J2",
            section: "Endocrine",
            titre: "Thiazolidinedione + IC",
            message: "Thiazolidinedione (rosiglitazone, pioglitazone) avec IC : exacerbation de l'insuffisance cardiaque (rétention hydrosodée).",
            severite: "danger",
            condition: {
                med_keys: ["pioglitazone", "rosiglitazone"],
                comorbs_any: ["PAT_002", "PAT_003"]
            },
            alternatives: "Metformine, iDPP4, iSGLT2 (bénéfice cardiovasculaire)"
        },
        {
            id: "EV_J03",
            sources: ["STOPP3"],
            ref_code: "STOPP3-J3",
            section: "Endocrine",
            titre: "Bêtabloquant non cardiosélectif + Diabète avec hypoglycémies fréquentes",
            message: "Bêtabloquant non cardiosélectif (hors bisoprolol, nébivolol, métoprolol, carvédilol) avec diabète et hypoglycémies fréquentes : masquage des symptômes d'hypoglycémie.",
            severite: "danger",
            condition: {
                med_keys: ["propranolol", "nadolol", "sotalol", "pindolol", "timolol", "tertatolol", "labetalol"],
                comorbs_any: ["PAT_016", "PAT_016a", "PAT_016b"]
            },
            alternatives: "Bêtabloquant cardiosélectif (bisoprolol, nébivolol, métoprolol)"
        },
        {
            id: "EV_J04",
            sources: ["STOPP3"],
            ref_code: "STOPP3-J4",
            section: "Endocrine",
            titre: "iSGLT2 + Hypotension symptomatique",
            message: "Inhibiteur SGLT2 (canagliflozine, dapagliflozine, empagliflozine, ertugliflozine) avec hypotension symptomatique : exacerbation de l'hypotension (effet diurétique osmotique).",
            severite: "warning",
            condition: {
                med_keys: ["canagliflozin", "dapagliflozin", "empagliflozin", "ertugliflozin", "sglt2", "isglt2"],
                comorbs: ["PAT_009"]
            },
            alternatives: "Réduire les autres antihypertenseurs/diurétiques, hydratation"
        },
        {
            id: "EV_J09",
            sources: ["STOPP3"],
            ref_code: "STOPP3-J9",
            section: "Endocrine",
            titre: "Lévothyroxine avec TSH entre 4 et 10 : vérifier l'indication initiale",
            message: "La TSH mesurée SOUS traitement ne dit pas quelle était l'indication. Si la lévothyroxine a été instaurée pour une hypothyroïdie infraclinique (T4L normale, TSH < 10 mUI/L), STOPP v3 la juge sans bénéfice prouvé chez le sujet âgé, avec un risque de thyrotoxicose iatrogène. Si l'hypothyroïdie était avérée, cette TSH signe au contraire une substitution insuffisante : ne pas arrêter.",
            severite: "warning",
            condition: {
                med_keys: ["levothyroxine"],
                bio: { "BIO_019": [{ op: ">=", val: 4 }, { op: "<", val: 10 }] }
            },
            alternatives: "Retrouver la TSH et la T4L d'avant traitement : hypothyroïdie infraclinique → discuter l'arrêt sous contrôle de la TSH ; hypothyroïdie avérée → ajuster la dose"
        },
        {
            id: "EV_J10",
            sources: ["STOPP3"],
            ref_code: "STOPP3-J10",
            section: "Endocrine",
            titre: "Desmopressine pour incontinence/pollakiurie",
            message: "Analogue de la vasopressine (desmopressine) pour incontinence urinaire ou pollakiurie : risque d'hyponatrémie symptomatique.",
            severite: "danger",
            condition: {
                med_keys: ["desmopressine"]
            },
            alternatives: "Rééducation périnéale, antimuscarinique, mirabégron"
        },

        // ====================================================================
        // SECTION K : RISQUE DE CHUTE
        // ====================================================================
        {
            id: "EV_K01",
            sources: ["STOPP3", "BEERS"],
            ref_code: "STOPP3-K1",
            section: "Chutes",
            titre: "Benzodiazépine chez patient chuteur",
            message: "Benzodiazépine chez patient avec antécédent de chutes : sédation diurne, altération du sensorium, déséquilibre.",
            severite: "danger",
            condition: {
                // STOPP K1 vise les benzodiazépines, K4 les hypnotiques Z : la clé
                // `benzodiazepine` (« et apparentés ») faisait sortir les deux sur une
                // zopiclone, sous un titre qui la nommait benzodiazépine.
                med_keys: ["benzodiazepine_stricte"],
                contexte_clinique: "chutes"
            },
            alternatives: "Sevrage progressif, TCC, mélatonine LP"
        },
        {
            id: "EV_K02",
            sources: ["STOPP3", "BEERS"],
            ref_code: "STOPP3-K2",
            section: "Chutes",
            titre: "Antipsychotique chez patient chuteur",
            message: "Antipsychotique chez patient avec antécédent de chutes : parkinsonisme, sédation.",
            severite: "danger",
            condition: {
                med_keys: ["antipsychotique"],
                contexte_clinique: "chutes"
            },
            alternatives: "Réévaluer l'indication, réduire la dose"
        },
        {
            id: "EV_K03",
            sources: ["STOPP3"],
            ref_code: "STOPP3-K3",
            section: "Chutes",
            titre: "Vasodilatateur chez patient chuteur / hypotension orthostatique",
            message: "Vasodilatateur chez patient chuteur ou avec hypotension orthostatique persistante (PAS ≥ 20 mmHg et/ou PAD ≥ 10 mmHg) : syncope, chutes.",
            severite: "danger",
            condition: {
                med_keys: ["vasodilatateur", "nifedipine", "amlodipine", "nicardipine", "lercanidipine", "felodipine"],
                comorbs: ["PAT_009"]
            },
            alternatives: "Réduire la dose, changer de classe, mesures non pharmacologiques"
        },
        {
            id: "EV_K04",
            sources: ["STOPP3"],
            ref_code: "STOPP3-K4",
            section: "Chutes",
            titre: "Z-drug chez patient chuteur",
            message: "Z-drug (zopiclone, zolpidem, zaleplon) chez patient avec antécédent de chutes : sédation diurne, ataxie.",
            severite: "danger",
            condition: {
                med_keys: ["zolpidem", "zopiclone", "zaleplon"],
                contexte_clinique: "chutes"
            },
            alternatives: "Hygiène du sommeil, mélatonine LP"
        },
        {
            id: "EV_K05",
            sources: ["STOPP3"],
            ref_code: "STOPP3-K5",
            section: "Chutes",
            titre: "Antiépileptique chez patient chuteur",
            message: "Antiépileptique chez patient chuteur : altération du sensorium et de la fonction cérébelleuse.",
            severite: "warning",
            condition: {
                med_keys: ["antiepileptique", "valproate", "carbamazepine", "phenytoine", "phenobarbital", "pregabaline", "gabapentine", "levetiracetam", "lamotrigine", "topiramate"],
                contexte_clinique: "chutes"
            },
            alternatives: "Réévaluer l'indication et la posologie"
        },
        {
            id: "EV_K06",
            sources: ["STOPP3", "BEERS", "PRISCUS"],
            ref_code: "STOPP3-K6",
            section: "Chutes",
            titre: "Antihistaminique H1 1ère gén. chez patient chuteur",
            message: "Antihistaminique H1 de 1ère génération chez patient chuteur : altération du sensorium.",
            severite: "danger",
            condition: {
                med_keys: ["hydroxyzine", "dexchlorpheniramine", "mequitazine", "promethazine", "alimemazine", "diphenhydramine", "chlorpheniramine", "doxylamine"],
                contexte_clinique: "chutes"
            },
            alternatives: "Antihistaminique H1 2ème génération (cétirizine, loratadine)"
        },
        {
            id: "EV_K07",
            sources: ["STOPP3"],
            ref_code: "STOPP3-K7",
            section: "Chutes",
            titre: "Opioïde chez patient chuteur",
            message: "Opioïde chez patient chuteur : altération du sensorium.",
            severite: "warning",
            condition: {
                med_keys: ["opioid", "tramadol", "codeine", "morphine", "oxycodone", "fentanyl"],
                contexte_clinique: "chutes"
            },
            alternatives: "Paracétamol, AINS topiques, approches non pharmacologiques"
        },
        {
            id: "EV_K08",
            sources: ["STOPP3"],
            ref_code: "STOPP3-K8",
            section: "Chutes",
            titre: "Antidépresseur chez patient chuteur",
            message: "Antidépresseur (toutes classes) chez patient chuteur : altération du sensorium.",
            severite: "warning",
            condition: {
                med_keys: ["antidepresseur", "isrs", "irsn", "mirtazapine", "venlafaxine", "duloxetine", "sertraline", "citalopram", "escitalopram", "fluoxetine", "paroxetine"],
                contexte_clinique: "chutes"
            },
            alternatives: "Réévaluer l'indication, psychothérapie si possible"
        },
        {
            id: "EV_K09",
            sources: ["STOPP3"],
            ref_code: "STOPP3-K9",
            section: "Chutes",
            titre: "Alpha-bloquant chez patient chuteur",
            message: "Alpha-bloquant (doxazosine, prazosine, urapidil) chez patient chuteur : hypotension orthostatique, risque majoré chez l'hypertendu par le cumul des antihypertenseurs.",
            severite: "danger",
            condition: {
                med_keys: ["doxazosine", "prazosine", "urapidil"],
                contexte_clinique: "chutes"
            },
            alternatives: "Autre classe antihypertensive"
        },
        {
            id: "EV_K10",
            sources: ["STOPP3"],
            ref_code: "STOPP3-K10",
            section: "Chutes",
            titre: "Alpha-bloquant prostatique (sauf silodosine) chez patient chuteur",
            message: "Alpha-bloquant pour symptômes prostatiques (sauf silodosine) chez patient chuteur : hypotension orthostatique.",
            severite: "danger",
            condition: {
                med_keys: ["alfuzosine", "tamsulosine", "terazosine"],
                contexte_clinique: "chutes"
            },
            alternatives: "Silodosine, inhibiteur 5-alpha-réductase"
        },
        {
            id: "EV_K12",
            sources: ["STOPP3"],
            ref_code: "STOPP3-K12",
            section: "Chutes",
            titre: "Antimuscarinique pour vessie hyperactive chez patient chuteur",
            message: "Antimuscarinique pour hyperactivité vésicale ou incontinence d'urgence chez patient chuteur : altération du sensorium.",
            severite: "warning",
            condition: {
                med_keys: ["oxybutynine", "tolterodine", "solifenacine", "fesoterodine", "trospium", "darifenacine"],
                contexte_clinique: "chutes"
            },
            alternatives: "Mirabégron, rééducation périnéale"
        },

        // ====================================================================
        // SECTION L : ANTALGIQUES
        // ====================================================================
        {
            id: "EV_L01",
            sources: ["STOPP3", "BEERS"],
            ref_code: "STOPP3-L1",
            section: "Antalgiques",
            // STOPP v3 L1 : opioïde fort en première intention d'une douleur LÉGÈRE. La règle
            // sortait en rouge sur toute ligne d'opioïde fort dont l'intensité n'était pas
            // déclarée « sévère » — morphine 1 mg/j comprise. Elle exige désormais la douleur
            // légère déclarée ; sans intensité, SUP_OPIO_01 (info) la demande.
            titre: "Opioïde fort pour une douleur légère",
            message: "Opioïde fort (morphine, oxycodone, fentanyl, buprénorphine, méthadone, péthidine) prescrit pour une douleur déclarée légère, hors cancer et hors soins palliatifs : les antalgiques de palier 1 (paracétamol) sont à essayer d'abord (STOPP v3 L1). Note : le tramadol est un opioïde de palier 2 (faible) selon l'OMS, traité séparément.",
            severite: "danger",
            condition: {
                med_keys: ["morphine", "oxycodone", "fentanyl", "buprenorphine", "methadone", "pethidine"],
                comorbs_absent: ["PAT_020", "PAT_030"],
                contexte_clinique: ["douleur_legere"]
            },
            alternatives: "Paracétamol en premier, AINS si non CI, palier 2 avant palier 3"
        },
        {
            id: "EV_L02",
            sources: ["STOPP3"],
            ref_code: "STOPP3-L2",
            section: "Antalgiques",
            titre: "Opioïde quotidien régulier sans laxatif co-prescrit",
            message: "Opioïde en usage quotidien régulier (hors PRN) sans laxatif co-prescrit : constipation sévère prévisible. (Voir aussi SYND_048 ESMO 2018.)",
            severite: "info",
            condition: {
                med_keys: ["morphine", "oxycodone", "fentanyl", "buprenorphine", "tramadol", "codeine"],
                med_absent: ["macrogol", "lactulose", "bisacodyl", "naloxone"]
            },
            alternatives: "Ajouter macrogol ou laxatif osmotique systématiquement"
        },
        {
            id: "EV_L05",
            sources: ["STOPP3"],
            ref_code: "STOPP3-L5",
            section: "Antalgiques",
            titre: "Gabapentinoïde pour douleur non neuropathique",
            message: "Gabapentinoïde (gabapentine, prégabaline) prescrit pour une douleur non neuropathique (indication déclarée) : manque de preuve d'efficacité, au prix de la sédation, des chutes et des troubles cognitifs.",
            severite: "warning",
            // L'indication est déclarée à l'ajout du médicament : sans elle, la règle
            // affirmait « non neuropathique » chez tout patient sous prégabaline.
            condition: {
                med_keys: ["gabapentine", "pregabaline"],
                contexte_clinique: "gaba_hors_neuropathique"
            },
            alternatives: "Réserver aux douleurs neuropathiques documentées"
        },
        {
            id: "EV_L06",
            sources: ["STOPP3"],
            ref_code: "STOPP3-L6",
            section: "Antalgiques",
            titre: "Paracétamol ≥ 3 g/j + dénutrition (BMI < 18) ou hépatopathie",
            message: "Paracétamol ≥ 3 g/j avec dénutrition sévère (BMI < 18) ou hépatopathie chronique : risque d'hépatotoxicité. Réduire à 2 g/j max.",
            severite: "danger",
            condition: {
                med_keys: ["paracetamol"],
                contexte_clinique: "denutrition"
            },
            alternatives: "Paracétamol ≤ 2 g/j, alternatives antalgiques"
        },

        // ====================================================================
        // SECTION M : CHARGE ANTICHOLINERGIQUE
        // ====================================================================
        {
            id: "EV_M01",
            sources: ["STOPP3", "BEERS", "PRISCUS", "FORTA", "EU7PIM"],
            ref_code: "STOPP3-M1",
            section: "Anticholinergique",
            titre: "≥ 2 médicaments à effet anticholinergique concomitants",
            message: "Usage concomitant de ≥ 2 médicaments à propriétés anticholinergiques (antispasmodiques vésicaux/intestinaux, tricycliques, antihistaminiques H1 1ère gén., antipsychotiques) : toxicité anticholinergique cumulée (confusion, rétention urinaire, constipation, sécheresse buccale, tachycardie). PIM universel.",
            severite: "danger",
            condition: {
                acb_cumul: true,
                acb_seuil: 3
            },
            alternatives: "Réduire le nombre de médicaments anticholinergiques, choisir des alternatives à faible charge ACB"
        },

        // ====================================================================
        // BEERS SPÉCIFIQUES (non couverts par STOPP3)
        // ====================================================================
        {
            id: "EV_BEERS_01",
            sources: ["BEERS", "PRISCUS"],
            ref_code: "BEERS-SNC",
            section: "SNC",
            titre: "Méprobamate, barbituriques",
            message: "Méprobamate et barbituriques (sauf phénobarbital en épilepsie) : dépendance élevée, toxicité, index thérapeutique étroit. PIM absolu selon Beers et PRISCUS.",
            severite: "danger",
            condition: {
                med_keys: ["meprobamate", "phenobarbital", "barbiturique"]
            },
            alternatives: "Benzodiazépine courte durée si indispensable (lorazépam, oxazépam)"
        },
        {
            id: "EV_BEERS_02",
            sources: ["BEERS"],
            ref_code: "BEERS-ENDO",
            section: "Endocrine",
            titre: "Insuline sliding scale seule (sans basale)",
            message: "Insuline « sliding scale » seule (sans insuline basale) en gériatrie : risque de déséquilibre glycémique et d'hypoglycémie.",
            severite: "warning",
            condition: {
                // « insuline » seul est un token de classe (anti-collision) et ne résout pas
                // les DCIs spécifiques. Lister les insulines réellement en base.
                med_keys: [
                    "insuline aspart", "insuline lispro", "insuline glulisine",
                    "insuline humaine",
                    "insuline glargine", "insuline detemir", "insuline degludec"
                ],
                contexte_clinique: "sliding_scale"
            },
            alternatives: "Schéma basal-bolus adapté, cibles HbA1c individualisées (< 7.5% robuste, < 8% complexe, < 8.5% très fragile — ADA 2025)"
        },
        {
            id: "EV_BEERS_03",
            sources: ["BEERS", "PRISCUS", "EU7PIM"],
            ref_code: "BEERS-MUSC",
            section: "Musculo",
            titre: "Myorelaxants à éviter (méthocarbamol, tizanidine, baclofène systémique)",
            message: "Myorelaxants systémiques : sédation, faiblesse, chutes, efficacité non prouvée à long terme. Méthocarbamol = PIM Beers 2023 ; tizanidine et baclofène = PIM PRISCUS 2.0 / EU(7)-PIM (baclofène surtout si DFG < 60). NB : Beers 2023 EXCLUT explicitement tizanidine et baclofène de son critère myorelaxant.",
            severite: "warning",
            condition: {
                med_keys: ["methocarbamol", "tizanidine", "baclofene", "thiocolchicoside"]
            },
            alternatives: "Kinésithérapie, paracétamol, AINS topiques"
        },
        {
            id: "EV_BEERS_04",
            sources: ["BEERS", "PRISCUS"],
            ref_code: "BEERS-GI",
            section: "Gastro",
            titre: "Métoclopramide au long cours (> 12 semaines)",
            message: "Métoclopramide au long cours (> 12 semaines) : risque de dyskinésie tardive irréversible. PIM selon Beers/PRISCUS.",
            severite: "danger",
            condition: {
                med_keys: ["metoclopramide"],
                // Désarmée si la cure est explicitement de courte durée (< 1 mois).
                contexte_clinique_absent: ["metoclopramide_duree_breve"]
            },
            alternatives: "Dompéridone (si QTc normal), ondansétron, mesures hygiéno-diététiques"
        },

        // ====================================================================
        // PRISCUS 2.0 SPÉCIFIQUES
        // ====================================================================
        {
            id: "EV_PRISC_01",
            sources: ["PRISCUS", "BEERS"],
            ref_code: "PRISCUS-CV",
            section: "Cardiovasculaire",
            titre: "Nifédipine à libération immédiate",
            message: "Nifédipine à libération immédiate : hypotension brutale, ischémie réflexe. PIM absolu selon PRISCUS et Beers.",
            severite: "danger",
            condition: {
                med_keys: ["nifedipine"]
            },
            alternatives: "Nifédipine LP ou autre inhibiteur calcique DHP LP (amlodipine, lercanidipine)"
        },
        {
            id: "EV_PRISC_02",
            sources: ["PRISCUS", "EU7PIM"],
            ref_code: "PRISCUS-SNC",
            section: "SNC",
            titre: "Flupentixol, fluphénazine, halopéridol > 2 mg/j",
            message: "Antipsychotiques de 1ère génération à dose élevée (halopéridol > 2 mg/j, flupentixol, fluphénazine) : risque élevé d'effets extrapyramidaux chez le sujet âgé. PIM PRISCUS.",
            severite: "danger",
            condition: {
                med_keys: ["flupentixol", "fluphenazine", "haloperidol"]
            },
            alternatives: "Quétiapine faible dose, aripiprazole, rispéridone ≤ 1 mg"
        },
        {
            id: "EV_PRISC_03",
            sources: ["PRISCUS", "BEERS"],
            ref_code: "PRISCUS-URO",
            section: "Urogénital",
            titre: "Oxybutynine (toutes formes)",
            message: "Oxybutynine : anticholinergique le plus à risque en gériatrie (passage BHE élevé, confusion, déclin cognitif). PIM absolu selon PRISCUS et Beers.",
            severite: "danger",
            condition: {
                med_keys: ["oxybutynine"]
            },
            alternatives: "Mirabégron, trospium (ne passe pas la BHE), rééducation périnéale"
        },

        // ====================================================================
        // STOPPFrail v2 SPÉCIFIQUES (patient fragile / fin de vie)
        // ====================================================================
        {
            id: "EV_SF01",
            sources: ["STOPPFRAIL"],
            ref_code: "STOPPFrail-1",
            section: "Prévention",
            titre: "Statine (patient fragile, espérance de vie limitée)",
            message: "STOPPFrail : Statine chez patient sévèrement fragile ou en fin de vie. La prévention primaire n'apporte pas de bénéfice à court terme. Envisager l'arrêt même en prévention secondaire si espérance de vie < 1-2 ans.",
            severite: "warning",
            condition: {
                med_keys: ["atorvastatine", "rosuvastatine", "simvastatine", "pravastatine", "fluvastatine", "pitavastatine"],
                fragile: true
            },
            alternatives: "Déprescription avec réévaluation"
        },
        {
            id: "EV_SF02",
            sources: ["STOPPFRAIL"],
            ref_code: "STOPPFrail-2",
            section: "Prévention",
            titre: "Antihypertenseur chez le très fragile",
            message: "STOPPFrail : Réévaluer les antihypertenseurs chez les patients très fragiles avec PAS < 120 mmHg ou hypotension orthostatique symptomatique. Cible PAS adaptée à la fragilité (< 150 voire < 160 mmHg).",
            severite: "warning",
            condition: {
                med_keys: ["antihypertenseur", "iec", "ara2", "inhibiteur calcique", "diuretique", "betabloquant"],
                fragile: true,
                comorbs: ["PAT_009"]
            },
            alternatives: "Réduction des doses, déprescription progressive"
        },
        {
            id: "EV_SF02b",
            sources: ["STOPPFRAIL", "ESC_HTN_2024"],
            ref_code: "STOPPFrail-2bis",
            section: "Prévention",
            titre: "Mesure de la TA couché-debout — au moins deux médicaments hypotenseurs ou orthostatiques (≥ 75 ans)",
            message: "Deux médicaments hypotenseurs ou orthostatiques ou plus (antihypertenseur, antidépresseur sérotoninergique, alpha-bloquant, antiparkinsonien dopaminergique, antipsychotique) chez un patient ≥ 75 ans : mesure de TA couché-debout (1 et 3 min) à chaque consultation. Hypotension orthostatique = chute PAS ≥ 20 mmHg ou PAD ≥ 10 mmHg dans les 3 min après lever. Si symptomatique (vertige, chute, syncope) ou ∆ PAS ≥ 30 mmHg : déprescrire l'antihypertenseur le plus récent ou le plus iatrogène (priorité : alpha-bloquant > diurétique > IEC/ARA2 > BB > IC). Réf. : ESC 2024 HTN §6.5 ; STOPPFrail v2 ; Lavan/Gallagher 2017 (Lancet Healthy Longev).",
            severite: "info",
            condition: {
                med_keys: ["iec", "ara2", "inhibiteur calcique", "diuretique", "betabloquant", "alpha-bloquant", "tamsulosine", "alfuzosine", "doxazosine", "isrs", "irsn", "tricyclique", "levodopa", "agoniste da", "antipsychotique"],
                age_min: 75,
                // Sous UN seul de ces medicaments, la regle se declenchait chez la
                // quasi-totalite des dossiers geriatriques : 46 des 112 patients du
                // panel, et pratiquement tous ceux qui portent un antihypertenseur.
                // Une consigne qui sort sur tout le monde n'apprend rien sur personne —
                // elle se lit comme un en-tete, et c'est ce que le lecteur a fini par
                // signaler trois dossiers de suite.
                // Le seuil de DEUX n'est pas un artifice de volume : la conduite meme de
                // la regle — « deprescrire le plus recent ou le plus iatrogene
                // (alpha-bloquant > diuretique > IEC/ARA2 > BB > IC) » — enonce un ORDRE
                // DE PRIORITE, qui suppose plusieurs lignes a departager. Sous une seule
                // molecule, ce classement n'a rien a classer, et le risque orthostatique
                // cumulatif qui motive la mesure n'est pas constitue.
                polypharmacie: true,
                seuil: 2
            },
            alternatives: "Tracer la mesure TA couché-debout dans le dossier ; éducation patient sur le passage progressif assis→debout ; bas de contention si HO sévère ; midodrine 2.5 mg x 3/j en dernier recours (ESC 2024)"
        },
        {
            id: "EV_SF03",
            sources: ["STOPPFRAIL"],
            ref_code: "STOPPFrail-3",
            section: "Endocrine",
            titre: "Antidiabétique oral si HbA1c à cible chez fragile",
            message: "STOPPFrail : Antidiabétiques oraux à réévaluer chez les patients très fragiles si HbA1c déjà à cible (< 8-8.5% selon ADA 2025 §13). Risque d'hypoglycémie > bénéfice. Simplifier le schéma, déprescrire les sulfamides en priorité.",
            severite: "warning",
            condition: {
                med_keys: ["metformine", "gliclazide", "glibenclamide", "glimepiride", "sitagliptine", "vildagliptine", "saxagliptine", "linagliptine", "repaglinide"],
                fragile: true,
                bio: { "BIO_026": { op: "<", val: 8.0 } }
            },
            alternatives: "Assouplir les cibles, simplifier le schéma, déprescription prudente"
        },
        {
            id: "EV_SF04",
            sources: ["STOPPFRAIL"],
            ref_code: "STOPPFrail-4",
            section: "Prévention",
            titre: "Bisphosphonate / Dénosumab (espérance de vie < 2 ans)",
            message: "STOPPFrail : Anti-ostéoporotiques (bisphosphonates, dénosumab) chez patient avec espérance de vie estimée < 2 ans. Bénéfice sur les fractures non attendu à court terme.",
            severite: "warning",
            condition: {
                med_keys: ["alendronate", "risedronate", "acide zoledronique", "denosumab", "ibandronate"],
                fragile: true
            },
            alternatives: "Maintenir vitamine D + calcium, prévention des chutes"
        },
        {
            id: "EV_SF05",
            sources: ["STOPPFRAIL", "REMEDIES"],
            ref_code: "STOPPFrail-5",
            section: "Gastro",
            titre: "IPP au long cours sans indication claire chez fragile",
            message: "STOPPFrail / REMEDIES : IPP au long cours sans indication claire (pas d'ulcère, pas d'oesophagite, pas de Barrett, pas de double antiagrégation/anticoagulation) chez patient fragile. Réévaluer systématiquement.",
            severite: "warning",
            condition: {
                med_keys: ["omeprazole", "esomeprazole", "lansoprazole", "pantoprazole", "rabeprazole", "ipp"],
                fragile: true,
                // Désarmée si la cure d'IPP est explicitement courte (test thérapeutique).
                contexte_clinique_absent: ["ipp_duree_breve"]
            },
            alternatives: "Arrêt progressif (demi-dose 2-4 semaines puis arrêt), anti-H2 si besoin"
        },
        {
            id: "EV_SF06",
            sources: ["STOPPFRAIL"],
            ref_code: "STOPPFrail-6",
            section: "SNC",
            titre: "Inhibiteur acétylcholinestérase / Mémantine si démence sévère (MMSE < 10)",
            message: "Démence sévère (MMSE < 10 / stade avancé) ou absence de bénéfice : envisager l'arrêt progressif. STOPPFrail retient la MÉMANTINE ; pour les anticholinestérasiques (donépézil, rivastigmine, galantamine), l'arrêt relève de la déprescription de bon usage — le consensus Delphi STOPPFrail n'a PAS retenu les IAChE.",
            severite: "warning",
            condition: {
                med_keys: ["donepezil", "rivastigmine", "galantamine", "memantine"],
                fragile: true,
                comorbs_any: ["PAT_010", "PAT_011", "PAT_012", "PAT_013", "PAT_041", "PAT_042"],
                // MMSE saisi ≥ 10 : la démence n'est pas sévère au sens du critère.
                contexte_clinique_absent: ["mmse_non_severe"]
            },
            alternatives: "Arrêt progressif avec surveillance, soins de support"
        },
        {
            id: "EV_SF07",
            sources: ["STOPPFRAIL"],
            ref_code: "STOPPFrail-7",
            section: "Prévention",
            titre: "Supplémentation en fer oral si pas d'anémie ferriprive documentée chez fragile",
            message: "STOPPFrail : Suppléments de fer oral chez patient fragile sans anémie ferriprive documentée. Effets indésirables GI fréquents (constipation, nausées).",
            severite: "warning",
            condition: {
                med_keys: ["fumarate ferreux", "sulfate ferreux", "ascorbate ferreux"],
                fragile: true
            },
            alternatives: "Vérifier ferritine/CST avant de supplémenter"
        },

        // ====================================================================
        // SYNDROMES COMPOSITES MÉDICAMENTEUX (SYND_043 → SYND_051)
        // Règles multi-médicaments — détection automatique via med_keys + med_keys_2
        // ====================================================================
        {
            id: "EV_SYND_043",
            sources: ["BEERS", "ANSM"],
            ref_code: "SYND-043-SEROTONIN",
            section: "Interaction critique",
            titre: "Risque de syndrome sérotoninergique — association sérotoninergique + tramadol/IMAO/linézolide",
            message: "SYND_043 : Association de ≥ 2 médicaments sérotoninergiques (Tramadol + ISRS/IRSN, Linézolide + ISRS, IMAO-B + Tramadol, Mirtazapine + Tramadol) → syndrome sérotoninergique potentiellement létal. Hunter Criteria : clonus, agitation, hyperthermie, hyperréflexie. Mortalité 2-12 % si forme sévère. CONTRE-INDICATION avec IMAO/Linézolide (wash-out 14 j).",
            severite: "danger",
            condition: {
                med_keys: ["tramadol"],
                med_keys_2: ["isrs", "citalopram", "escitalopram", "fluoxetine", "fluvoxamine", "paroxetine", "sertraline", "irsn", "duloxetine", "venlafaxine", "milnacipran", "mirtazapine", "linezolide", "rasagiline", "selegiline", "safinamide", "moclobemide", "iproniazide"]
            },
            syndrome_declenche: "SYND_043",
            alternatives: "Alternatives à tramadol en cas de douleur : paracétamol, AINS courte durée si pas CI, opioïde faible non sérotoninergique (codéine PRUDENCE), palier 3 faible dose. Si ISRS indispensable : prégabaline ou gabapentine pour douleur neuropathique."
        },
        {
            id: "EV_SYND_043b",
            sources: ["BEERS", "ANSM"],
            ref_code: "SYND-043-LINEZO-ISRS",
            section: "Interaction critique",
            titre: "CI ABSOLUE : Linézolide + ISRS/IRSN/Tramadol/IMAO",
            message: "SYND_043 : Linézolide (IMAO non sélectif réversible) + tout agent sérotoninergique = CONTRE-INDICATION ABSOLUE (ANSM/EMA). Syndrome sérotoninergique sévère décrit. Wash-out 14 j si ISRS longue ½ vie (fluoxétine).",
            severite: "danger",
            condition: {
                med_keys: ["linezolide"],
                med_keys_2: ["isrs", "citalopram", "escitalopram", "fluoxetine", "fluvoxamine", "paroxetine", "sertraline", "duloxetine", "venlafaxine", "milnacipran", "mirtazapine", "tramadol", "rasagiline", "selegiline"]
            },
            syndrome_declenche: "SYND_043",
            alternatives: "Alternative antibiotique : daptomycine, vancomycine, ceftaroline selon indication"
        },
        {
            id: "EV_SFGG_AD_01",
            sources: ["SFGG_SF3PA_SFPC_2026"],
            ref_code: "SFGG-AD-49",
            section: "SNC — Antidépresseurs",
            titre: "Combinaison de 3 antidépresseurs (CI absolue)",
            message: "Consensus SFGG/SF3PA/SFPC 2026 (item 49) : ne JAMAIS prescrire 3 antidépresseurs en association — aucune indication validée, risque iatrogène majeur (sérotoninergique, sédation, hypotension).",
            severite: "danger",
            condition: {
                med_keys: ["sertraline", "citalopram", "escitalopram", "fluoxetine", "fluvoxamine", "paroxetine", "venlafaxine", "duloxetine", "milnacipran", "mirtazapine", "mianserine", "vortioxetine", "amitriptyline", "clomipramine", "imipramine"],
                polypharmacie: true,
                seuil: 3
            },
            alternatives: "Réévaluer le schéma. Stratégies validées : ISRS/IRSN + mirtazapine (combinaison 2 — item 51), augmentation par aripiprazole/lithium/quétiapine (items 52-53), ECT (item 56)."
        },
        {
            id: "EV_SFGG_AD_02",
            sources: ["SFGG_SF3PA_SFPC_2026", "BEERS"],
            ref_code: "SFGG-AD-50",
            section: "SNC — Antidépresseurs",
            titre: "Combinaisons d'antidépresseurs interdites (2 ISRS, 2 IRSN, ISRS+IRSN, ISRS-IRSN+IMAO/TCA)",
            message: "Consensus SFGG/SF3PA/SFPC 2026 (item 50) : ne pas associer 2 ISRS, 2 IRSN, ISRS+IRSN, ou ISRS/IRSN avec IMAO ou TCA — risque sérotoninergique majeur (SYND_043), redondance pharmacologique sans bénéfice supplémentaire.",
            severite: "danger",
            condition: {
                med_keys: ["sertraline", "citalopram", "escitalopram", "fluoxetine", "fluvoxamine", "paroxetine"],
                med_keys_2: ["venlafaxine", "duloxetine", "milnacipran", "amitriptyline", "clomipramine", "imipramine", "iproniazide", "moclobemide", "rasagiline", "selegiline"]
            },
            syndrome_declenche: "SYND_043",
            alternatives: "Stratégie validée après échec de 2 monothérapies : ISRS ou IRSN + mirtazapine (item 51) — n'est PAS une combinaison interdite. En 3e ligne : ajout d'aripiprazole à faible dose (titration de 1-2 mg/semaine, maximum 5-10 mg/j) ou de quétiapine 50-150 mg/j (item 52), ou de lithium (item 53)."
        },
        {
            id: "EV_SFGG_AD_03",
            sources: ["SFGG_SF3PA_SFPC_2026", "ANSM"],
            ref_code: "SFGG-AD-30",
            section: "SNC — Antidépresseurs",
            titre: "Citalopram, escitalopram ou tricyclique en cas d'arythmie / QT prolongé / hypokaliémie",
            message: "Consensus SFGG/SF3PA/SFPC 2026 (item 30) : ne pas prescrire de tricyclique, de citalopram ni d'escitalopram en cas d'arythmie, de QT prolongé ou d'hypokaliémie (seuils retenus par GeriaAssist : QTc ≥ 470 ms, K+ < 3,5 mmol/L). Préférer sertraline ou mirtazapine (item 29). ECG à J7 si QT borderline (item 31).",
            severite: "danger",
            condition: {
                med_keys: ["citalopram", "escitalopram", "amitriptyline", "clomipramine", "imipramine", "doxepine"],
                // Audit 5.30 : terrain = arythmie, bradycardie, QTc ≥ 470 ms ou hypokaliémie mesurés.
                // 5.89 : item 30 suivi à la lettre (arbitrage du prescripteur) — aucune exception
                // de dose ; les plafonds de l'item 18 (citalopram 20, escitalopram 10 mg/j) sont
                // portés par SUP_STOP_081 / SUP_STOP_082, hors terrain QT.
                contexte_clinique: ["terrain_qt"]
            },
            alternatives: "Switch vers sertraline (1ère intention sans cardio-toxicité — item 29) ou mirtazapine (orexigène/insomnie). Vortioxétine en 2e ou 3e ligne (item 47)."
        },
        {
            id: "EV_SFGG_AD_04",
            sources: ["SFGG_SF3PA_SFPC_2026", "ANSM"],
            ref_code: "SFGG-AD-10",
            section: "SNC — Antidépresseurs",
            titre: "Miansérine — préférer mirtazapine (alerte ANSM)",
            message: "Consensus SFGG/SF3PA/SFPC 2026 (item 10) : préférer mirtazapine à miansérine chez le sujet âgé (alerte ANSM Athymil 2014 : sédation marquée, agranulocytose, hépatite, convulsions). Mirtazapine = meilleure tolérance, plus d'évidence en gériatrie.",
            severite: "warning",
            condition: { med_keys: ["mianserine"] },
            alternatives: "Switch vers mirtazapine 15-45 mg/j (item 12 — orexigène/sédation utile chez l'âgé dénutri ou insomniaque)."
        },
        {
            id: "EV_SFGG_AD_05",
            sources: ["SFGG_SF3PA_SFPC_2026", "EMA"],
            ref_code: "SFGG-AD-AGOMELATINE",
            section: "SNC — Antidépresseurs",
            titre: "Agomélatine ≥ 75 ans — éviter (RCP Valdoxan 2025)",
            message: "Consensus SFGG/SF3PA/SFPC 2026 + RCP Valdoxan 2025 (EMA) : agomélatine NON recommandée ≥ 75 ans (manque de données + hépatotoxicité grave documentée). Si maintenue : BH OBLIGATOIRE M0, S3, S6, S12, S24 et arrêt si transaminases > 3 × LSN (item 38).",
            severite: "warning",
            condition: { med_keys: ["agomelatine"], age_min: 75 },
            alternatives: "Sertraline (1ère intention — item 11), mirtazapine si insomnie/dénutrition (item 12), vortioxétine en 2e ou 3e ligne (item 47)."
        },
        {
            id: "EV_SFGG_AD_06",
            sources: ["SFGG_SF3PA_SFPC_2026", "EMA"],
            ref_code: "SFGG-AD-TIANEPTINE",
            section: "SNC — Antidépresseurs",
            titre: "Tianéptine — éviter chez le sujet âgé (risque dépendance)",
            message: "Consensus SFGG/SF3PA/SFPC 2026 : tianéptine EXCLUE du panel d'antidépresseurs recommandés chez le sujet âgé (activité µ-opioïde partielle → risque de dépendance documenté, EMA PSUSA 2019). Cadre prescriptif spécifique requis.",
            severite: "warning",
            condition: { med_keys: ["tianeptine"] },
            alternatives: "Sertraline 1ère intention (item 11) ou alternatives ISRS/IRSN selon profil. Si maintien indispensable : prescription sécurisée + surveillance abus."
        },
        {
            id: "EV_SFGG_AD_07",
            sources: ["SFGG_SF3PA_SFPC_2026"],
            ref_code: "SFGG-AD-44",
            section: "SNC — Antidépresseurs",
            titre: "ISRS / IRSN / Vortioxétine + AINS — risque hémorragique majoré",
            message: "Consensus SFGG/SF3PA/SFPC 2026 (item 44) : éviter l'association ISRS/IRSN/vortioxétine + AINS (risque hémorragique additif, surtout digestif). Éducation patient sur les signes d'alerte.",
            severite: "warning",
            condition: {
                med_keys: ["sertraline", "citalopram", "escitalopram", "fluoxetine", "fluvoxamine", "paroxetine", "venlafaxine", "duloxetine", "milnacipran", "vortioxetine"],
                med_keys_2: ["ibuprofene", "naproxene", "diclofenac", "ketoprofene", "celecoxib", "etoricoxib", "meloxicam", "piroxicam", "indometacine"]
            },
            alternatives: "Préférer paracétamol pour la douleur. Si AINS indispensable : courte durée + IPP de couverture. En cas de saignement récent : préférer mirtazapine (1ère choix) ou IRSN (item 45)."
        },
        {
            id: "EV_SFGG_AD_08",
            sources: ["SFGG_SF3PA_SFPC_2026"],
            ref_code: "SFGG-AD-9",
            section: "SNC — Antidépresseurs",
            titre: "Tricyclique (TCA) en 1ère ligne pour dépression (ou ligne non précisée)",
            message: "Consensus SFGG/SF3PA/SFPC 2026 (item 9) : ne pas prescrire de tricyclique (amitriptyline, clomipramine, imipramine, doxépine, dosulépine, nortriptyline, trimipramine) en 1ère ligne d'un EDM chez le sujet âgé — ACB élevé, QT, hypotension orthostatique, chutes, confusion. Clomipramine = uniquement 4e ligne hospitalière (item 55).",
            severite: "danger",
            condition: {
                med_keys: ["amitriptyline", "clomipramine", "imipramine", "doxepine", "nortriptyline", "trimipramine", "dosulepine"],
                comorbs: ["PAT_032"],
                // L'application ne voit pas la ligne : elle se déclare (✎). Après échec d'un ISRS
                // ou d'un IRSN, ou hors dépression (douleur neuropathique, migraine), la règle ne
                // décrit pas la prescription. Non précisée, elle sort. Arbitrage du prescripteur, 5.84.
                contexte_clinique_absent: ["tca_apres_echec", "tca_hors_depression"]
            },
            alternatives: "Sertraline 1ère intention (item 11), citalopram/escitalopram (item 11), mirtazapine si insomnie/dénutrition (item 12). IRSN en 2e ligne (item 13)."
        },
        {
            id: "EV_SYND_044",
            sources: ["FDA", "BEERS"],
            ref_code: "SYND-044-RESPIR",
            section: "Interaction critique",
            titre: "Benzodiazépine ou hypnotique Z + opioïde — dépression respiratoire (encadré FDA 2016)",
            message: "Association à éviter si possible (encadré FDA 2016). Le risque est dose-dépendant : sous opioïde, décès par surdose ×1,69 entre 10 et 20 mg/j d'équivalent diazépam et ×2,34 entre 20 et 30 mg/j, par rapport à ≤ 10 mg/j (Park, BMJ 2015) ; il croît aussi avec la dose d'opioïde. Préciser les doses (✎) : l'alerte passe au rouge à dose élevée ou sur terrain respiratoire (équivalents dans l'onglet Scores).",
            // Signalement 5.40 : 5 mg d'oxazépam + 1 mg de morphine sortaient en rouge. Orange par
            // défaut ; le rouge passe à SUP_BZD_OPIO_01 (dose élevée, terrain respiratoire).
            severite: "warning",
            condition: {
                contexte_clinique_absent: ["bzd_opioide_dose_elevee"],
                med_keys: ["diazepam", "lorazepam", "oxazepam", "alprazolam", "clonazepam", "bromazepam", "midazolam", "zopiclone", "zolpidem", "eszopiclone"],
                med_keys_2: ["morphine", "oxycodone", "fentanyl", "hydromorphone", "tramadol", "codeine", "methadone", "tapentadol", "buprenorphine"]
            },
            syndrome_declenche: "SYND_044",
            alternatives: "Déprescrire la BZD (sevrage progressif, 5 à 10 % toutes les 1 à 2 semaines) ou swap vers mélatonine LP / TCC-I pour le sommeil. Si opioïde indispensable : doses minimales, courte durée, surveillance SpO2, prescription de naloxone IN (Prenoxad) à l'entourage."
        },
        {
            id: "EV_SYND_045",
            sources: ["KDIGO", "ANSM"],
            ref_code: "SYND-045-TRIPLE-WHAMMY",
            section: "Interaction critique",
            titre: "Triple whammy : AINS + IEC/ARA2 + diurétique — risque IRA",
            message: "SYND_045 : Triple whammy AINS + IEC/ARA2 + diurétique = cause la plus fréquente d'IRA iatrogène en gériatrie (Lapi BMJ 2013). NTA ischémique, hyperkaliémie. Déshydratation intercurrente (fièvre, gastro-entérite, jeûne, contraste iodé) précipite. STOP à l'AINS, sick day rules pour IEC/diurétique.",
            severite: "danger",
            condition: {
                med_keys: ["ains", "ibuprofene", "naproxene", "diclofenac", "ketoprofene", "piroxicam", "celecoxib", "etoricoxib", "meloxicam", "indometacine"],
                med_keys_2: ["iec", "ramipril", "perindopril", "enalapril", "lisinopril", "captopril", "quinapril", "benazepril", "ara2", "losartan", "valsartan", "irbesartan", "candesartan", "telmisartan", "olmesartan"],
                med_keys_3: ["diuretique", "furosemide", "bumetanide", "torasemide", "hydrochlorothiazide", "indapamide", "chlortalidone", "spironolactone", "eplerenone"]
            },
            syndrome_declenche: "SYND_045",
            alternatives: "ARRÊT AINS (remplacer par paracétamol ± opioïde faible si douleur). Contrôle créat/K+ à J3-J7. Éducation patient : sick day rules (suspendre IEC/ARA2/diurétique 48 h si déshydratation/fièvre/gastro). Si douleur chronique sous AINS : physiothérapie, infiltration locale, capsaïcine topique."
        },
        {
            id: "EV_SYND_046",
            sources: ["BEERS", "STOPP3", "HAS"],
            ref_code: "SYND-046-CHUTES",
            section: "Risque fonctionnel",
            // Le titre annonçait « FRID ≥ 3 » — un SCORE — alors que la condition ne
            // vérifie que la co-prescription de DEUX classes, une de chaque liste. Sur un
            // dossier réel, l'alerte sortait « FRID ≥ 3 » chez une patiente dont le score
            // FRID véritable valait 1 (une seule molécule à `scores.chute` ≥ 2). Le vrai
            // décompte existe et vit ailleurs — le cluster de mécanisme d'app_analysis.js,
            // qui compte les médicaments et n'apparaît qu'à partir de trois. Cette règle-ci
            // énonce donc ce qu'elle vérifie, et cite le FRID comme repère, sans
            // s'attribuer un chiffre qu'elle ne calcule pas.
            titre: "Deux classes pourvoyeuses de chutes associées",
            message: "Deux familles à risque de chute sont co-prescrites : d'une part un sédatif ou un antidépresseur (benzodiazépine, apparenté, ISRS/IRSN, tricyclique, miansérine, mirtazapine), d'autre part un opioïde, un antipsychotique ou un anticholinergique. L'association suffit à justifier une revue, indépendamment du décompte : le score FRID (Seppala, JAMDA 2018) associe trois médicaments à risque de chute ou plus à un odds ratio de 1,5 à 2,5, et il est calculé à part dans la synthèse. Test up-and-go, mesure de la TA couché-debout, revue médicamenteuse priorisée.",
            severite: "warning",
            condition: {
                med_keys: ["benzodiazepine", "bzd", "diazepam", "lorazepam", "oxazepam", "alprazolam", "clonazepam", "bromazepam", "zopiclone", "zolpidem",
                    "antidepresseur", "isrs", "irsn", "antidepresseur_tricyclique", "mirtazapine", "mianserine"],
                med_keys_2: ["morphine", "oxycodone", "fentanyl", "tramadol", "codeine", "antipsychotique", "halopéridol", "haloperidol", "risperidone", "olanzapine", "quetiapine", "oxybutynine", "hydroxyzine", "amitriptyline"]
            },
            syndrome_declenche: "SYND_046",
            alternatives: "Déprescription hiérarchisée : BZD (sevrage) > anticholinergiques (swap oxybutynine → mirabégron) > opioïdes (réduction progressive). TA couché-debout systématique. Vitamine D si < 75 nmol/L. Kinésithérapie équilibre (Otago, Tai Chi)."
        },
        {
            id: "EV_SYND_047",
            sources: ["BEERS", "STOPP3", "FORTA"],
            ref_code: "SYND-047-DELIRIUM",
            section: "Risque cognitif",
            titre: "Risque de délirium — charge anticholinergique élevée (ACB ≥ 3)",
            message: "SYND_047 : Score ACB cumulatif ≥ 3 (Boustani 2008) ou ≥ 1 médicament ACB fort (oxybutynine, amitriptyline, hydroxyzine, paroxétine) chez ≥ 75 ans = facteur majeur de délirium iatrogène. Inouye NEJM 2014 : OR 2-3. ACB ≥ 6 = déclin cognitif significatif à 2 ans. Rechercher CAM (Confusion Assessment Method), PRISME (Pain/Rétention/Infection/Stool/Médicaments/Environnement).",
            severite: "warning",
            condition: {
                acb_cumul: true,
                acb_seuil: 3
            },
            syndrome_declenche: "SYND_047",
            alternatives: "Revue ACB : swap oxybutynine → mirabégron, amitriptyline → duloxétine (douleur neuropathique), hydroxyzine → mélatonine LP, paroxétine → sertraline. Réorientation, lumière diurne, hydratation. ÉVITER antipsychotiques (sauf agitation sévère : halopéridol 0.25-0.5 mg, courte durée)."
        },
        {
            id: "EV_SYND_047b",
            sources: ["BEERS", "STOPP3", "FORTA"],
            ref_code: "SYND-047b-DELIRIUM",
            section: "Risque cognitif",
            titre: "Risque de délirium — anticholinergique fort chez le sujet âgé",
            message: "SYND_047b : au moins un médicament à charge anticholinergique FORTE (ACB 3 — oxybutynine, amitriptyline, hydroxyzine, doxépine, chlorpromazine, paroxétine) chez un patient de 75 ans ou plus, indépendamment du score cumulé. Inouye NEJM 2014 : OR 2-3 de délirium iatrogène. Rechercher CAM (Confusion Assessment Method), PRISME (Pain / Rétention / Infection / Stool / Médicaments / Environnement). Les formes inhalées et topiques sont exclues (passage systémique négligeable).",
            severite: "warning",
            condition: {
                acb_fort_min: 1,
                age_min: 75
            },
            alternatives: "Substituer par une molécule sans effet anticholinergique : oxybutynine → mirabégron ou rééducation périnéale ; amitriptyline → ISRS non paroxétine ou duloxétine ; hydroxyzine → arrêt (pas d'anxiolytique anticholinergique chez l'âgé) ; chlorpromazine → antipsychotique de 2e génération à faible ACB."
        },
        {
            id: "EV_SYND_048",
            sources: ["ESMO", "BEERS", "STOPP3"],
            ref_code: "SYND-048-CONSTIPATION",
            section: "Risque fonctionnel",
            titre: "Constipation opioïde / anticholinergique — prophylaxie laxative requise",
            message: "SYND_048 : Toute prescription d'opioïde régulier impose un laxatif prophylactique (constipation 40-90 %, pas de tolérance — ESMO 2018). Association opioïde + anticholinergique (ACB ≥ 1) + vérapamil/diltiazem + fer oral = constipation réfractaire, impaction, agitation, délirium chez l'âgé.",
            severite: "warning",
            condition: {
                med_keys: ["morphine", "oxycodone", "fentanyl", "hydromorphone", "tramadol", "codeine", "tapentadol"],
                med_absent: ["macrogol", "lactulose", "sennosides", "bisacodyl", "naloxegol", "methylnaltrexone", "laxatif"]
            },
            syndrome_declenche: "SYND_048",
            alternatives: "Macrogol 1 sachet/j systématique dès J1 de l'opioïde. Si constipation persistante : bisacodyl 5-10 mg, naloxégol 25 mg/j (PAMORA — spécifique opioïde). Hydratation ≥ 1.5 L/j, fibres, mobilisation."
        },
        {
            id: "EV_SYND_049",
            sources: ["ACR", "IOF"],
            ref_code: "SYND-049-GIOP",
            section: "Risque métabolique/osseux",
            titre: "Corticoïde systémique ≥ 3 mois — prévention sarcopénie/ostéoporose GIOP",
            message: "SYND_049 : Corticothérapie systémique ≥ 7.5 mg prednisolone/j pendant ≥ 3 mois → sarcopénie (catabolisme protéique) + ostéoporose cortico-induite (GIOP : risque fracturaire ↑ 2-10x dès 10 mg/j). ACR 2017 : Ca/vit D systématique, bisphosphonate si ≥ 7.5 mg/j prolongé ou T-score ≤ -1.5.",
            severite: "warning",
            condition: {
                med_keys: ["prednisone", "prednisolone", "methylprednisolone", "dexamethasone", "betamethasone"],
                med_absent: ["alendronate", "risedronate", "ibandronate", "acide zoledronique", "denosumab", "teriparatide"],
                contexte_clinique_absent: ["cortico_duree_breve"]
            },
            syndrome_declenche: "SYND_049",
            alternatives: "Ca 1000 mg/j + vit D 800-1200 UI/j dès J1. DMO à M0, M12. Bisphosphonate (alendronate 70 mg/sem) si T-score ≤ -1.5 OU corticothérapie ≥ 7.5 mg/j prolongée OU femme ménopausée. Apport protéique 1.2-1.5 g/kg/j. Activité physique adaptée (résistance + équilibre)."
        },
        {
            id: "EV_SYND_050",
            sources: ["ICI", "BEERS", "STOPP3"],
            ref_code: "SYND-050-INCONT",
            section: "Risque fonctionnel",
            titre: "Incontinence urinaire iatrogène — revue médicamenteuse",
            message: "SYND_050 : Diurétique vespéral + sédatif (BZD, opioïde) + anticholinergique (rétention paradoxale) + alpha-bloquant (chez femme) + IEC (toux) = incontinence urinaire iatrogène. Calendrier mictionnel + déprescription priorisée évite l'entrée en EHPAD.",
            severite: "info",
            condition: {
                med_keys: ["furosemide", "bumetanide", "torasemide", "hydrochlorothiazide", "indapamide", "chlortalidone"],
                med_keys_2: ["diazepam", "lorazepam", "oxazepam", "alprazolam", "zopiclone", "zolpidem", "oxybutynine", "hydroxyzine", "amitriptyline", "tamsulosine", "alfuzosine", "doxazosine"]
            },
            syndrome_declenche: "SYND_050",
            alternatives: "Déplacer le diurétique au matin. Swap oxybutynine → mirabégron. Déprescrire BZD (sevrage). Retirer alpha-bloquant chez femme. Switch IEC → ARA2 si toux iatrogène. Rééducation périnéale (+ biofeedback)."
        },
        {
            id: "EV_SYND_051",
            sources: ["CredibleMeds", "BEERS", "ESC"],
            ref_code: "SYND-051-QT",
            section: "Risque rythmique",
            titre: "Médicament à risque QT établi — ECG, kaliémie et magnésémie",
            message: "SYND_051 : Au moins un médicament à risque QT ÉTABLI (CredibleMeds Known Risk) est présent ; le risque de torsades croît avec le NOMBRE de molécules associées et avec l'hypokaliémie, l'hypomagnésémie ou la bradycardie. Vérifier la charge QT globale de l'ordonnance. Association ≥ 2 médicaments QT-allongeants ± hypokaliémie/hypomagnésémie/bradycardie = risque de torsades de pointes. CredibleMeds Known Risk : citalopram > 20, halopéridol, dompéridone, ondansétron, méthadone, sotalol, amiodarone, moxifloxacine, érythromycine/clarithromycine, fluconazole. Risque conditionnel (CR) : quétiapine (torsades surtout si surdosage, hypokaliémie ou LQTS congénital). ECG obligatoire avant, à J7 puis si modif.",
            severite: "warning",
            condition: {
                qt_check: true,
                med_keys: ["citalopram", "escitalopram", "haloperidol", "halopéridol", "quetiapine", "dompéridone", "domperidone", "ondansetron", "methadone", "sotalol", "amiodarone", "fluoroquinolone", "ciprofloxacine", "levofloxacine", "moxifloxacine", "macrolide", "clarithromycine", "erythromycine", "ketoconazole", "itraconazole", "voriconazole"]
            },
            syndrome_declenche: "SYND_051",
            alternatives: "ECG avant introduction + J7. Corriger K+ > 4.0, Mg++ > 0.85. Si QTc 470-499 : déprescrire le médicament le moins indispensable (citalopram > 20 → escitalopram 10 ; halopéridol → rispéridone faible dose ; fluoroquinolone → β-lactamine). Si QTc ≥ 500 : ARRÊT immédiat, scope, MgSO4 2 g IV."
        },

        // ====================================================================
        // FORTA-D SPÉCIFIQUES (à éviter formellement)
        // ====================================================================
        {
            id: "EV_FORTA_01",
            sources: ["FORTA"],
            ref_code: "FORTA-D-DIPY",
            section: "Coagulation",
            titre: "Dipyridamole (FORTA-D)",
            message: "FORTA-D : Dipyridamole à éviter chez le sujet âgé (effets vasodilatateurs, céphalées, syncope). Bénéfice non démontré en prévention cardiovasculaire chez l'âgé.",
            severite: "warning",
            condition: {
                med_keys: ["dipyridamole"]
            },
            alternatives: "Clopidogrel, aspirine faible dose"
        },
        {
            id: "EV_FORTA_02",
            sources: ["FORTA"],
            ref_code: "FORTA-D-DIGI",
            section: "Cardiovasculaire",
            titre: "Digoxine dans l'IC (FORTA-D sauf FA)",
            message: "FORTA-D : Digoxine dans l'insuffisance cardiaque en rythme sinusal — rapport bénéfice/risque défavorable chez le sujet âgé.",
            severite: "warning",
            condition: {
                med_keys: ["digoxine"],
                comorbs_any: ["PAT_002", "PAT_003"],
                comorbs_absent: ["PAT_006"]
            },
            alternatives: "Optimiser IEC/ARA2/ARNI, bêtabloquant, ARM, iSGLT2"
        },
        {
            id: "EV_FORTA_03",
            sources: ["FORTA", "BEERS", "PRISCUS"],
            ref_code: "FORTA-D-AMITRI",
            section: "SNC",
            titre: "Amitriptyline (FORTA-D)",
            message: "FORTA-D / Beers / PRISCUS : Amitriptyline — anticholinergique puissant (ACB=3), cardiotoxicité, sédation excessive. PIM absolu chez le sujet âgé.",
            severite: "danger",
            condition: {
                med_keys: ["amitriptyline"]
            },
            alternatives: "ISRS (sertraline, escitalopram), mirtazapine, duloxétine pour douleur neuropathique"
        },
        {
            id: "EV_FORTA_04",
            sources: ["FORTA", "BEERS"],
            ref_code: "FORTA-D-DOXEP",
            section: "SNC",
            titre: "Doxépine > 6 mg/j (FORTA-D)",
            message: "FORTA-D / Beers : Doxépine à dose > 6 mg/j — sédation excessive, effets anticholinergiques. Seule la doxépine ≤ 6 mg au coucher est acceptable pour l'insomnie.",
            severite: "danger",
            condition: {
                med_keys: ["doxepine"]
            },
            alternatives: "Doxépine ≤ 6 mg si insomnie, sinon ISRS"
        },

        // ====================================================================
        // PIM-CHECK SPÉCIFIQUES
        // ====================================================================
        {
            id: "EV_PIM_01",
            sources: ["PIM_CHECK"],
            ref_code: "PIM-Check-1",
            section: "Cardiovasculaire",
            titre: "Dronédarone + IC (PIM-Check)",
            message: "PIM-Check : Dronédarone avec insuffisance cardiaque — surmortalité démontrée en IC sévère (NYHA III–IV) par l'étude ANDROMEDA (Køber, NEJM 2008, arrêtée précocement pour excès de mortalité) ; surmortalité également démontrée en FA permanente (PALLAS, NEJM 2011). Contre-indication absolue en IC.",
            severite: "danger",
            condition: {
                med_keys: ["dronedarone"],
                comorbs_any: ["PAT_002", "PAT_003"]
            },
            alternatives: "Amiodarone (si nécessaire et sous surveillance) ou bêtabloquant"
        },
        {
            id: "EV_PIM_02",
            sources: ["PIM_CHECK", "PRISCUS"],
            ref_code: "PIM-Check-2",
            section: "Cardiovasculaire",
            titre: "Flécaïnide / Propafénone + cardiopathie structurelle",
            message: "PIM-Check / PRISCUS : Flécaïnide ou propafénone avec cardiopathie structurelle (IC, coronaropathie) : risque de proarythmie sévère.",
            severite: "danger",
            condition: {
                med_keys: ["flecainide", "propafenone"],
                comorbs_any: ["PAT_002", "PAT_003", "PAT_004"]
            },
            alternatives: "Amiodarone, ablation de FA, contrôle de fréquence"
        },
        {
            id: "EV_PIM_03",
            sources: ["PIM_CHECK"],
            ref_code: "PIM-Check-3",
            section: "SNC",
            titre: "Citalopram > 20 mg/j chez le sujet âgé (PIM-Check)",
            message: "PIM-Check : Citalopram à dose > 20 mg/j chez le sujet > 65 ans — allongement dose-dépendant du QTc. Dose maximale : 20 mg/j.",
            severite: "danger",
            condition: {
                med_keys: ["citalopram"],
                age_min: 65,
                contexte_clinique: "dose_citalopram_elevee"
            },
            alternatives: "Citalopram ≤ 20 mg/j, sertraline, escitalopram ≤ 10 mg"
        },
        {
            id: "EV_PIM_04",
            sources: ["PIM_CHECK"],
            ref_code: "PIM-Check-4",
            section: "SNC",
            titre: "Escitalopram > 10 mg/j chez le sujet âgé (PIM-Check)",
            message: "PIM-Check : Escitalopram à dose > 10 mg/j chez le sujet > 65 ans — allongement dose-dépendant du QTc. Dose maximale : 10 mg/j.",
            severite: "danger",
            condition: {
                med_keys: ["escitalopram"],
                age_min: 65,
                contexte_clinique: "dose_escitalopram_elevee"
            },
            alternatives: "Escitalopram ≤ 10 mg/j, sertraline"
        },

        // ====================================================================
        // REMEDIES SPÉCIFIQUES
        // ====================================================================
        {
            id: "EV_REM_01",
            sources: ["REMEDIES"],
            ref_code: "REMEDIES-1",
            section: "Prévention",
            // Titre : l'application voit cinq lignes, pas l'absence de réévaluation —
            // « sans réévaluation » affirmait un fait qu'aucune saisie ne porte.
            // Absorbe SUP_REM_10 (même condition, même conseil : deux cartes, deux
            // « assumer » pour une seule consigne).
            titre: "Polypharmacie (≥ 5 médicaments) : réévaluation annuelle de chaque traitement",
            message: "REMEDIES : au-delà de cinq médicaments, chaque traitement chronique doit être réévalué au moins une fois par an — l'indication est-elle toujours présente, le bénéfice attendu justifie-t-il encore le risque ? Rechercher les prescriptions en cascade et les médicaments sans bénéfice attendu.",
            severite: "info",
            condition: {
                polypharmacie: true,
                seuil: 5
            },
            alternatives: "Réévaluation globale (déprescription), outils STOPP/START"
        },
        {
            id: "EV_REM_02",
            sources: ["REMEDIES", "STOPPFRAIL"],
            ref_code: "REMEDIES-2",
            section: "Prévention",
            titre: "Supplément multivitamines sans carence documentée",
            message: "REMEDIES / STOPPFrail : Supplément multivitamines ou minéraux sans carence documentée — pas de bénéfice prouvé, risque d'interactions et de surdosage.",
            severite: "warning",
            condition: { type: "manual_review" },
            alternatives: "Dosages biologiques avant supplémentation"
        },

        // ====================================================================
        // SECTION N : RÈGLES HÉPATOPATHIE / ALCOOL / MTEV / QT LONG / SEPSIS
        // ====================================================================
        {
            id: "EV_N01",
            sources: ["STOPP3", "BEERS"],
            ref_code: "HEPATO-1",
            section: "Hépatologie",
            titre: "Médicament hépatotoxique + hépatopathie chronique / cirrhose",
            message: "Médicament hépatotoxique (méthotrexate, amiodarone, valproate) avec hépatopathie chronique ou cirrhose : risque d'aggravation de l'insuffisance hépatique.",
            severite: "danger",
            // Audit 5.30 : le paracétamol en est retiré — dans la cirrhose c'est l'antalgique de
            // référence, à dose plafonnée (SUP_FOIE_01) : une POSOLOGIE, pas une éviction.
            condition: {
                med_keys: ["methotrexate", "amiodarone", "valproate", "acide valproique"],
                comorbs: ["PAT_034"]
            },
            alternatives: "Réduction de dose paracétamol (max 2 g/j), alternatives non hépatotoxiques, surveillance bio hépatique rapprochée"
        },
        {
            id: "EV_N02",
            sources: ["BEERS", "STOPP3"],
            ref_code: "HEPATO-2",
            section: "Hépatologie",
            titre: "Benzodiazépine / opioïde + cirrhose sévère (Child-Pugh B ou C)",
            message: "Benzodiazépines et opioïdes = PIM du sujet âgé (Beers 2023 ; alerte renforcée sur la co-prescription BZD + opioïde) et sédatifs à éviter selon STOPP v3. En cas de cirrhose sévère, risque spécifique majoré : encéphalopathie hépatique et sédation prolongée par réduction du métabolisme hépatique (consensus hépatologique AASLD/EASL ; Beers 2023 ne comporte pas de critère médicament–maladie propre à la cirrhose).",
            severite: "danger",
            condition: {
                med_keys: ["benzodiazepine", "diazepam", "lorazepam", "oxazepam", "alprazolam", "bromazepam", "clorazepate", "opioid", "morphine", "oxycodone", "fentanyl", "tramadol", "codeine"],
                // « Sévère » : Child-Pugh B ou C (hépatopathie cochée sans score = C par prudence).
                contexte_clinique: ["hepatopathie", "child_pugh_bc"]
            },
            alternatives: "Éviter BZD/opioïdes, privilégier lactulose pour encéphalopathie, paracétamol ≤ 2 g/j pour douleur"
        },
        {
            id: "EV_N03",
            sources: ["ANSM"],
            ref_code: "ALCOOL-1",
            section: "Addiction",
            titre: "Médicament sédatif + alcool excessif",
            message: "Médicament sédatif (benzodiazépine, opioïde, antihistaminique H1, antipsychotique) avec consommation excessive d'alcool : risque majoré de sédation, dépression respiratoire, chutes.",
            severite: "danger",
            condition: {
                med_keys: ["benzodiazepine", "diazepam", "lorazepam", "oxazepam", "alprazolam", "bromazepam", "zolpidem", "zopiclone", "opioid", "morphine", "tramadol", "codeine", "hydroxyzine", "doxylamine", "promethazine"],
                contexte_clinique: "alcool"
            },
            alternatives: "Sevrage alcool, alternatives non sédatives"
        },
        {
            id: "EV_N04",
            sources: ["ANSM"],
            ref_code: "ALCOOL-2",
            section: "Addiction",
            titre: "Méthotrexate / paracétamol haute dose + alcool excessif",
            message: "Méthotrexate ou paracétamol à dose élevée avec alcool excessif : hépatotoxicité majorée.",
            severite: "danger",
            condition: {
                med_keys: ["methotrexate", "paracetamol"],
                contexte_clinique: "alcool"
            },
            alternatives: "Réduction/arrêt paracétamol (max 2 g/j), surveillance hépatique rapprochée, sevrage alcool"
        },
        {
            id: "EV_N05",
            sources: ["STOPP3"],
            ref_code: "QTL-1",
            section: "Cardiovasculaire",
            titre: "Médicament allongeant le QT + QT long congénital",
            message: "Médicament allongeant le QT avec syndrome du QT long congénital : risque majeur de torsades de pointes et mort subite.",
            severite: "danger",
            condition: {
                qt_check: true,
                contexte_clinique: "qt_long_congenital"
            },
            alternatives: "Contre-indication absolue aux allongeurs du QT, ECG obligatoire, avis cardiologique"
        },
        {
            id: "EV_N06",
            sources: ["Pharmacovigilance"],
            ref_code: "SEPSIS-1",
            section: "Infectiologie",
            titre: "Immunosuppresseur / corticoïde au long cours + sepsis aigu",
            message: "Immunosuppresseur ou corticothérapie au long cours pendant un sepsis aigu : risque d'aggravation infectieuse. Réévaluation urgente du traitement immunosuppresseur.",
            severite: "danger",
            condition: {
                med_keys: ["methotrexate", "azathioprine", "ciclosporine", "tacrolimus", "mycophenolate", "prednisone", "prednisolone", "methylprednisolone", "dexamethasone"],
                contexte_clinique: "sepsis",
                // Désarmée si la corticothérapie est explicitement de courte durée (cure brève).
                contexte_clinique_absent: ["cortico_duree_breve"]
            },
            alternatives: "Suspendre temporairement l'immunosuppression si possible, avis infectiologue"
        },
        {
            id: "EV_N07",
            sources: ["KDIGO"],
            ref_code: "SEPSIS-2",
            section: "Infectiologie",
            titre: "Médicament néphrotoxique + sepsis aigu",
            message: "Médicament néphrotoxique (AINS, aminoside, IEC/ARA2) pendant un sepsis aigu : risque d'insuffisance rénale aiguë. Suspendre temporairement.",
            severite: "danger",
            condition: {
                // Le message cite AINS, aminosides ET IEC/ARA2 comme néphrotoxiques en
                // sepsis : les classes iec/ara2 (alias reconnus par matchesDrugClass) sont
                // ajoutées pour que la règle couvre ce que son message annonce (les
                // bloqueurs du SRAA aggravent l'IRA hémodynamique du sepsis — KDIGO).
                med_keys: ["ains", "ibuprofene", "naproxene", "diclofenac", "ketoprofene", "piroxicam", "meloxicam", "celecoxib", "gentamicine", "amikacine", "tobramycine", "iec", "ara2"],
                contexte_clinique: "sepsis"
            },
            alternatives: "Suspendre AINS/aminosides/IEC/ARA2, surveiller fonction rénale, hydratation IV"
        },
        {
            id: "EV_N08",
            sources: ["STOPP3"],
            ref_code: "BRADY-2",
            section: "Cardiovasculaire",
            titre: "Association de ≥ 2 bradycardisants + bradycardie",
            message: "Association de ≥ 2 médicaments bradycardisants (bêtabloquant + digoxine, bêtabloquant + vérapamil/diltiazem, etc.) avec bradycardie sévère : risque d'asystolie.",
            severite: "danger",
            condition: {
                med_keys: ["betabloquant", "bisoprolol", "atenolol", "propranolol", "metoprolol", "nebivolol", "carvedilol"],
                med_keys_2: ["digoxine", "verapamil", "diltiazem", "ivabradine", "amiodarone"],
                contexte_clinique: "bradycardie"
            },
            alternatives: "Réévaluer la nécessité de l'association, réduire à un seul chronotrope négatif"
        },
        {
            id: "EV_N09",
            sources: ["ERC"],
            ref_code: "ARRET-1",
            section: "Cardiovasculaire",
            titre: "Médicament inotrope négatif + post-arrêt cardiaque",
            message: "Inhibiteur calcique bradycardisant (vérapamil, diltiazem), inotrope négatif, en phase post-arrêt cardiaque : risque hémodynamique.",
            severite: "warning",
            condition: {
                med_keys: ["verapamil", "diltiazem"],
                contexte_clinique: "arret_cardiaque"
            },
            alternatives: "Réévaluation cardiologique, amiodarone si antiarythmique nécessaire"
        }
    ],

    // ========================================================================
    //  RÈGLES INITIER (START / Beers START / FORTA-A / REMEDIES)
    // ========================================================================
    INITIER: [

        // ====================================================================
        // SECTION A : INDICATION GÉNÉRALE
        // ====================================================================
        {
            id: "IN_A01",
            sources: ["STOPP3"],
            ref_code: "START3-A1",
            section: "Indication",
            titre: "Initier un médicament clairement indiqué",
            message: "Quand un médicament est clairement indiqué et approprié dans le contexte clinique, sans contre-indication claire, il doit être initié selon les recommandations posologiques.",
            severite: "info",
            condition: { type: "manual_review" },
            alternatives: ""
        },

        // ====================================================================
        // SECTION B : CARDIOVASCULAIRE
        // ====================================================================
        {
            id: "IN_B01",
            sources: ["STOPP3", "FORTA"],
            ref_code: "START3-B1",
            section: "Cardiovasculaire",
            titre: "Antihypertenseur si PAS > 140 (ou > 150 si fragile)",
            message: "Initier un antihypertenseur pour PAS > 140 mmHg et/ou PAD > 90 mmHg, sauf si fragilité modérée-sévère (seuils relevés à 150/90 mmHg).",
            severite: "warning",
            condition: {
                comorbs: ["PAT_005"],
                med_absent: ["iec", "ara2", "inhibiteur calcique", "diuretique", "betabloquant", "antihypertenseur"]
            },
            alternatives: "IEC, ARA2, inhibiteur calcique DHP, thiazidique"
        },
        {
            id: "IN_B02",
            sources: ["STOPP3", "FORTA"],
            ref_code: "START3-B2",
            section: "Cardiovasculaire",
            titre: "Statine en prévention secondaire (sauf fin de vie / fragile sévère)",
            message: "Statine en prévention secondaire cardiovasculaire (coronaropathie, AVC, AOMI), sauf si statut de fin de vie ou fragilité modérée-sévère établie. Si patient fragile (CFS ≥ 7 ou EV < 1-2 ans), cette règle ne s'applique pas — voir EV_SF01 pour discuter la déprescription.",
            severite: "warning",
            condition: {
                comorbs_any: ["PAT_004", "PAT_007", "PAT_008"],
                med_absent: ["statine", "atorvastatine", "rosuvastatine", "simvastatine", "pravastatine", "fluvastatine"],
                frailty_exclude: true,
                age_max: 89
            },
            alternatives: "Atorvastatine 20-40 mg, rosuvastatine 5-10 mg — réévaluer annuellement (STOPPFrail v2 : déprescrire si EV < 1-2 ans)"
        },
        {
            id: "IN_B03",
            sources: ["STOPP3", "FORTA"],
            ref_code: "START3-B3",
            section: "Cardiovasculaire",
            titre: "IEC en post-SCA / coronaropathie",
            message: "IEC pour coronaropathie ou post-syndrome coronarien aigu.",
            severite: "warning",
            condition: {
                comorbs: ["PAT_004"],
                med_absent: ["iec", "ramipril", "perindopril", "enalapril", "lisinopril", "captopril"]
            },
            alternatives: "Ramipril 5-10 mg, périndopril 5-10 mg"
        },
        {
            id: "IN_B04",
            sources: ["STOPP3", "FORTA"],
            ref_code: "START3-B4",
            section: "Cardiovasculaire",
            titre: "Bêtabloquant pour coronaropathie symptomatique (angor)",
            message: "Bêtabloquant cardiosélectif pour coronaropathie symptomatique (ischémique) — réduction de l'angor et prévention des récidives. À maintenir longtemps après un IDM.",
            severite: "warning",
            condition: {
                comorbs: ["PAT_004"],
                med_absent: ["betabloquant", "bisoprolol", "metoprolol", "carvedilol", "nebivolol", "atenolol", "diltiazem", "verapamil"]
            },
            alternatives: "Bisoprolol, métoprolol, nébivolol ou carvédilol (cardiosélectifs préférés). Inhibiteur calcique bradycardisant (diltiazem, vérapamil) en alternative anti-angineuse si CI bêtabloquant."
        },
        {
            id: "IN_B05",
            sources: ["ESC_HF", "STOPP3", "FORTA"],
            ref_code: "START3-B5",
            section: "Cardiovasculaire",
            titre: "IEC / ARA2 / ARNI (pilier 1)",
            message: "IEC, ARA2 (si intolérance IEC) ou sacubitril/valsartan (ARNI) pour HFrEF — pilier pronostique majeur. Les trois options sont équivalentes au niveau de cette ligne thérapeutique.",
            severite: "danger",
            condition: {
                comorbs: ["PAT_002"],
                med_absent: ["iec", "ara2", "arni", "sacubitril"]
            },
            alternatives: "Ramipril, énalapril, périndopril, ou valsartan si CI IEC, ou sacubitril/valsartan (Entresto)"
        },
        {
            id: "IN_B06",
            sources: ["ESC_HF", "STOPP3", "FORTA"],
            ref_code: "START3-B6",
            section: "Cardiovasculaire",
            titre: "Bêtabloquant cardiosélectif (pilier 2)",
            message: "Bêtabloquant cardiosélectif (bisoprolol, nébivolol, métoprolol succinate, carvédilol) pour HFrEF stable — réduction de mortalité démontrée.",
            severite: "danger",
            condition: {
                comorbs: ["PAT_002"],
                med_absent: ["bisoprolol", "nebivolol", "metoprolol", "carvedilol"]
            },
            alternatives: "Bisoprolol 1.25→10 mg, carvédilol 3.125→25 mg, nébivolol 1.25→10 mg"
        },
        {
            id: "IN_B07",
            sources: ["ESC_HF", "STOPP3", "FORTA"],
            ref_code: "START3-B7",
            section: "Cardiovasculaire",
            titre: "Antagoniste des récepteurs minéralocorticoïdes (pilier 3)",
            // ESC 2026 (Kober L et al.) : l'ARM passe en classe IA INDÉPENDAMMENT de la
            // FEVG. Il était ici réservé à la fraction réduite — un patient à fraction
            // préservée ne se voyait donc rien proposer, alors que c'est le changement
            // principal de ces recommandations (FINEARTS-HF pour la finérénone). Les
            // 41-49 %, anciennement « FEVG modérément altérée », rejoignent par ailleurs
            // la fraction réduite : la catégorie intermédiaire disparaît.
            message: "Antagoniste des récepteurs minéralocorticoïdes pour insuffisance cardiaque symptomatique, quelle que soit la fraction d'éjection — classe IA de l'ESC 2026. À fraction réduite : spironolactone ou éplérénone (EMPHASIS-HF). À fraction préservée : spironolactone ou finérénone (FINEARTS-HF). ⚠ Chez le sujet âgé, vérifier DFG > 30 mL/min et kaliémie < 5,0 mmol/L avant l'introduction, puis contrôler à J7, J14, M1 : l'hyperkaliémie est la première cause d'arrêt.",
            severite: "warning",
            condition: {
                bio_strict: true,
                comorbs_any: ["PAT_002", "PAT_003"],
                // La kaliémie n'est PAS un critère de déclenchement : `bio_strict` vaut
                // pour toute la condition, donc l'exiger ferait taire la recommandation
                // d'un pilier pronostique chez tout patient sans ionogramme récent — or
                // c'est précisément le moment de le demander. Le seuil de 5,0 reste dans
                // le message, comme consigne AVANT instauration.
                bio: { "BIO_004": { op: ">", val: 30 } },
                med_absent: ["spironolactone", "eplerenone", "aldactazine", "finerenone"]
            },
            alternatives: "Spironolactone 25 mg ou éplérénone 25 mg (fraction réduite) ; spironolactone ou finérénone (fraction préservée). Kaliémie et créatininémie à J7, J14, M1, puis tous les 3 mois."
        },
        {
            id: "IN_B08",
            sources: ["ESC_HF", "STOPP3", "FORTA"],
            ref_code: "START3-B8",
            section: "Cardiovasculaire",
            titre: "iSGLT2 (pilier 4)",
            message: "Inhibiteur SGLT2 (dapagliflozine, empagliflozine) pour IC symptomatique, avec ou sans FE réduite, indépendamment du diabète — bénéfice pronostique démontré (DAPA-HF, EMPEROR-Reduced/Preserved).",
            severite: "warning",
            condition: {
                comorbs_any: ["PAT_002", "PAT_003"],
                med_absent: ["dapagliflozin", "empagliflozin", "canagliflozin", "sglt2", "isglt2"]
            },
            alternatives: "Dapagliflozine 10 mg ou empagliflozine 10 mg"
        },
        // IN_B09 (Sacubitril/Valsartan isolé) retiré : IEC, ARA2 et ARNI sont au
        // même niveau dans le pilier 1 HFrEF (cf. IN_B05 med_absent ["iec","ara2","arni","sacubitril"]).
        // Si un IEC est prescrit, le pilier 1 est considéré comme couvert (ESC 2021/2023).
        {
            id: "IN_B10",
            sources: ["ESC_AF", "STOPP3"],
            ref_code: "START3-B10",
            section: "Cardiovasculaire",
            titre: "Bêtabloquant pour FA chronique (contrôle de fréquence)",
            message: "Bêtabloquant (bisoprolol, métoprolol, nébivolol, aténolol) pour contrôle de fréquence en FA chronique. 1re ligne recommandée (ESC 2024 AF Guidelines, AF-CARE). Objectif FC repos < 110 bpm (contrôle souple) ou < 80 bpm (contrôle strict si symptomatique).",
            severite: "warning",
            condition: {
                comorbs: ["PAT_006"],
                // Diltiazem, vérapamil et digoxine sont, comme le bêtabloquant, des options de
                // contrôle de fréquence de première ligne (ESC 2024 AF) : sous l'un d'eux, le
                // contrôle est déjà assuré et proposer un bêtabloquant en plus serait un ajout,
                // pas une omission. Arbitrage du prescripteur, lot 5 de l'audit.
                med_absent: ["betabloquant", "bisoprolol", "metoprolol", "atenolol", "nebivolol", "carvedilol", "diltiazem", "verapamil", "digoxine"]
            },
            alternatives: "Bisoprolol 2.5-10 mg/j, métoprolol 50-200 mg/j, nébivolol 2.5-10 mg/j. Alternative : diltiazem/vérapamil (si FEVG préservée et CI BB)."
        },
        {
            id: "IN_B11",
            sources: ["ESC_HF", "STOPP3"],
            ref_code: "START3-B11",
            section: "Cardiovasculaire",
            titre: "Fer IV si carence martiale",
            // ESC 2026 : la définition de la carence martiale privilégie désormais un
            // coefficient de saturation de la transferrine < 20 %. La condition ne testait
            // que la ferritine < 100 : un patient à ferritine 150 et CST 15 % — cas
            // fréquent, l'inflammation chronique élevant la ferritine — ne déclenchait
            // rien, alors que le message annonçait déjà ce cas de figure.
            message: "Fer intraveineux pour insuffisance cardiaque symptomatique à fraction d'éjection réduite avec carence martiale documentée. L'ESC 2026 retient d'abord un coefficient de saturation de la transferrine < 20 %, ou une ferritine < 100 µg/L (AFFIRM-AHF, IRONMAN). Chez le sujet âgé, la ferritine seule est trompeuse : elle monte avec l'inflammation et peut masquer une carence réelle.",
            severite: "warning",
            condition: {
                bio_strict: true,
                comorbs: ["PAT_002"],
                bio_any: { "BIO_047": { op: "<", val: 20 }, "BIO_020": { op: "<", val: 100 } }
            },
            alternatives: "Carboxymaltose ferrique IV (Ferinject) 500-1000 mg"
        },

        // ====================================================================
        // SECTION C : COAGULATION
        // ====================================================================
        {
            id: "IN_C01",
            sources: ["STOPP3", "FORTA", "ESC_AF"],
            ref_code: "START3-C1",
            section: "Coagulation",
            titre: "Anticoagulant pour FA (chronique ou paroxystique)",
            // Le message citait encore le CHA₂DS₂-VASc avec ses deux seuils selon le sexe,
            // alors que l'ESC 2024 (AF-CARE) a retiré la catégorie « sexe » du score : il
            // devient CHA₂DS₂-VA, à seuil UNIQUE. L'application calcule d'ailleurs déjà le
            // CHA₂DS₂-VA dans son panneau de scores — la règle disait le contraire de ce
            // que l'écran affichait juste à côté.
            message: "Anticoagulant (AOD préféré, AVK si contre-indication) pour FA chronique ou paroxystique — prévention de l'AVC. Le score de référence est le CHA₂DS₂-VA, qui ne compte plus le sexe : anticoagulation recommandée à partir de 2, à considérer à 1. Le sexe féminin reste un modificateur de risque, non un point du score.",
            severite: "danger",
            condition: {
                comorbs: ["PAT_006"],
                med_absent: ["anticoag", "apixaban", "rivaroxaban", "dabigatran", "edoxaban", "acenocoumarol", "warfarine", "fluindione"]
            },
            alternatives: "Apixaban 5 mg x2 (ou 2.5 mg x2 si critères), rivaroxaban 20 mg, dabigatran, edoxaban"
        },
        {
            id: "IN_C02",
            sources: ["STOPP3"],
            ref_code: "START3-C2",
            section: "Coagulation",
            titre: "Antiagrégant pour maladie vasculaire",
            message: "Antiagrégant plaquettaire (aspirine, clopidogrel, prasugrel, ticagrélor) pour maladie coronarienne, cérébrovasculaire ou artériopathie périphérique.",
            severite: "warning",
            condition: {
                comorbs_any: ["PAT_004", "PAT_007", "PAT_008"],
                // Sous anticoagulant oral (FA + AVC, par exemple), l'anticoagulant seul est la
                // règle : proposer un antiagrégant contredisait STOPP C4 (EV_C04). Lot 5 de l'audit.
                med_absent: ["antiagreg", "acide acetylsalicylique", "clopidogrel", "prasugrel", "ticagrelor", "aod", "avk"],
                // En soins palliatifs (case ou PAT_030), une prévention secondaire au long cours
                // n'a plus d'objet (STOPPFrail). Arbitrage du prescripteur, lot 5.
                contexte_clinique_absent: ["palliatif"]
            },
            alternatives: "Aspirine 75-100 mg ou clopidogrel 75 mg"
        },

        // ====================================================================
        // SECTION D : SNC
        // ====================================================================
        {
            id: "IN_D01",
            sources: ["STOPP3", "FORTA"],
            ref_code: "START3-D1",
            section: "SNC",
            titre: "L-DOPA ou agoniste dopaminergique pour Parkinson avec handicap fonctionnel",
            message: "L-DOPA ou agoniste dopaminergique pour maladie de Parkinson idiopathique avec handicap fonctionnel.",
            severite: "warning",
            condition: {
                comorbs: ["PAT_014"],
                med_absent: ["levodopa", "ropinirole", "pramipexole", "rotigotine", "piribedil"]
            },
            alternatives: "L-DOPA + carbidopa/bensérazide, ou agoniste dopaminergique"
        },
        {
            id: "IN_D02",
            sources: ["STOPP3"],
            ref_code: "START3-D2",
            section: "SNC",
            titre: "Antidépresseur non tricyclique pour dépression majeure",
            message: "Antidépresseur non tricyclique pour dépression majeure caractérisée.",
            severite: "warning",
            condition: {
                contexte_clinique: "depression",
                // Sans aucun antidépresseur, IN_SFGG_AD_01 (sertraline en 1ère intention) dit la
                // même chose avec plus de précision : une seule carte. START D2 ne garde que ce
                // qu'il est seul à dire — un tricyclique prescrit, sans antidépresseur non
                // tricyclique. Arbitrage du prescripteur, lot 5 de l'audit (5.84).
                med_keys: ["antidepresseur tricyclique"],
                // Tricyclique déclaré après échec des autres classes : proposer un non-tricyclique
                // reviendrait à reproposer ce qui a échoué.
                contexte_clinique_absent: ["tca_apres_echec"],
                med_absent: ["isrs", "sertraline", "citalopram", "escitalopram", "fluoxetine", "paroxetine", "venlafaxine", "duloxetine", "mirtazapine", "mianserine"]
            },
            alternatives: "Sertraline 25-50 mg, escitalopram 5-10 mg, mirtazapine 15-30 mg"
        },
        {
            id: "IN_SFGG_AD_01",
            sources: ["SFGG_SF3PA_SFPC_2026"],
            ref_code: "SFGG-AD-11",
            section: "SNC — Antidépresseurs",
            titre: "Sertraline en 1ère intention pour dépression du sujet âgé",
            message: "Consensus SFGG/SF3PA/SFPC 2026 (item 11) : prescrire un ISRS — préférentiellement SERTRALINE — comme antidépresseur de 1ère intention chez le sujet âgé déprimé. Meilleur rapport bénéfice/risque (Kok & Reynolds JAMA 2017).",
            severite: "info",
            condition: {
                comorbs: ["PAT_032"],
                med_absent: ["sertraline", "citalopram", "escitalopram", "fluoxetine", "fluvoxamine", "paroxetine", "mirtazapine", "venlafaxine", "duloxetine", "vortioxetine", "amitriptyline", "clomipramine", "imipramine"]
            },
            alternatives: "Sertraline 25 mg/j × 1 sem puis 50 mg/j ; titration 25-50 mg/1-2 sem. Cible thérapeutique en 4-12 sem. Mirtazapine 15-45 mg/j si insomnie/dénutrition (item 12)."
        },
        // IN_D03 (START v3 D3, IAChE dans l'Alzheimer léger à modéré) RETIRÉ en 5.70 :
        // donépézil, rivastigmine, galantamine sont déremboursés en France depuis le
        // 1er août 2018 (SMR jugé insuffisant par la HAS, 2016). Arbitrage du prescripteur :
        // l'application ne propose plus de les initier. L'onglet des recommandations
        // (EAN 2023) reste une lecture de la littérature, non une proposition.
        {
            id: "IN_D04",
            sources: ["STOPP3"],
            ref_code: "START3-D4",
            section: "SNC",
            titre: "Rivastigmine pour démence à corps de Lewy / Parkinson avec démence",
            message: "Rivastigmine pour démence à corps de Lewy ou démence associée à la maladie de Parkinson.",
            severite: "warning",
            condition: {
                comorbs_any: ["PAT_012"],
                med_absent: ["rivastigmine"]
            },
            alternatives: "Rivastigmine patch 4.6→9.5→13.3 mg/24h"
        },
        {
            id: "IN_D05",
            sources: ["STOPP3", "FORTA"],
            ref_code: "START3-D5",
            section: "SNC",
            titre: "ISRS (ou IRSNA / prégabaline) pour trouble anxieux généralisé persistant et sévère",
            message: "ISRS (ou IRSNA si ISRS contre-indiqué, ou prégabaline) pour trouble anxieux généralisé persistant et sévère avec retentissement sur les activités et la qualité de vie. Évaluer d'abord les causes organiques et iatrogènes ; approche non pharmacologique en complément.",
            severite: "warning",
            condition: {
                comorbs: ["PAT_044"],
                med_absent: ["isrs", "irsna", "sertraline", "escitalopram", "citalopram", "paroxetine", "fluoxetine", "fluvoxamine", "venlafaxine", "duloxetine", "pregabaline", "buspirone"]
            },
            alternatives: "Sertraline, escitalopram (ISRS 1re ligne). Venlafaxine ou duloxétine (IRSNA), ou prégabaline en alternative."
        },
        {
            id: "IN_D06",
            sources: ["STOPP3", "FORTA"],
            ref_code: "START3-D6",
            section: "SNC",
            titre: "Agoniste dopaminergique pour syndrome des jambes sans repos",
            message: "Agoniste dopaminergique pour syndrome des jambes sans repos avec retentissement sur la qualité de vie — après exclusion d'une carence martiale (ferritine < 50 µg/L → supplémenter d'abord) et d'une IRC sévère (DFG < 30, contre-indication pramipexole).",
            severite: "warning",
            condition: {
                comorbs: ["PAT_051"],
                med_absent: ["ropinirole", "pramipexole", "rotigotine", "gabapentine", "pregabaline"]
            },
            alternatives: "Ropinirole, pramipexole ou rotigotine (patch). Alpha-2-delta ligands (gabapentine, prégabaline) en alternative."
        },

        // ====================================================================
        // SECTION E : RÉNAL
        // ====================================================================
        {
            id: "IN_E01",
            sources: ["STOPP3", "KDIGO"],
            ref_code: "START3-E1",
            section: "Rénal",
            titre: "1α-OH-cholécalciférol ou calcitriol si IRC sévère + hypocalcémie + hyperparathyroïdie secondaire",
            message: "Supplémentation en 1α-OH-cholécalciférol ou calcitriol pour IRC sévère (DFG < 30) avec hypocalcémie (Ca < 2.10) et hyperparathyroïdie secondaire associée.",
            severite: "warning",
            condition: {
                bio_strict: true,
                bio: { "BIO_004": { op: "<", val: 30 }, "BIO_005": { op: "<", val: 2.10 } },
                med_absent: ["alfacalcidol", "calcitriol"]
            },
            alternatives: "Alfacalcidol 0.25-1 µg/j ou calcitriol 0.25 µg/j"
        },
        {
            id: "IN_E03",
            sources: ["STOPP3"],
            ref_code: "START3-E3",
            section: "Rénal",
            titre: "Agent stimulant l'érythropoïèse pour anémie de l'IRC sévère",
            message: "Agent stimulant l'érythropoïèse (époétine, darbépoétine) pour IRC sévère (DFG < 30) avec anémie symptomatique (Hb < 10 g/dL) non attribuable à une carence martiale ou hématinique. Corriger d'abord les carences (fer, B12, folates) — cible Hb 10-12 g/dL.",
            severite: "warning",
            condition: {
                bio_strict: true,
                comorbs: ["PAT_029"],
                bio: { "BIO_004": { op: "<", val: 30 }, "BIO_009": { op: "<", val: 10 } },
                med_absent: ["epoetine", "darbepoetine", "erythropoietine"]
            },
            alternatives: "Darbépoétine ou époétine, après correction des carences. Cible Hb : 10-12 g/dL (ne pas dépasser)."
        },
        {
            id: "IN_E04",
            sources: ["STOPP3"],
            ref_code: "START3-E4",
            section: "Rénal",
            titre: "IEC/ARA2 pour protéinurie dans la MRC",
            message: "IEC ou ARA2 pour protéinurie (albuminurie > 300 mg/24h) dans la maladie rénale chronique — néphroprotection.",
            severite: "warning",
            condition: {
                bio_strict: true,
                comorbs: ["PAT_029"],
                bio: { "BIO_046": { op: ">", val: 300 } },
                med_absent: ["iec", "ara2"],
                // Nephroprotection a horizon pluriannuel : sans objet en fragilite
                // severe (CFS >= 7) ou l'objectif devient le confort (STOPPFrail v2).
                frailty_exclude: true
            },
            alternatives: "Ramipril, énalapril, ou valsartan, candésartan"
        },

        // ====================================================================
        // SECTION F : GASTROINTESTINAL
        // ====================================================================
        {
            id: "IN_F01",
            sources: ["STOPP3"],
            ref_code: "START3-F1",
            section: "Gastro",
            // Audit lot 2 : sortait sur l'ULCÈRE (PAT_021) seul, sans gastrotoxique — un ulcère
            // guéri n'est pas une indication d'IPP au long cours. START F1 vise le RGO (PAT_053).
            titre: "IPP pour RGO sévère ou sténose peptique",
            message: "IPP pour reflux gastro-œsophagien sévère ou sténose peptique de l'œsophage.",
            severite: "warning",
            condition: {
                comorbs: ["PAT_053"],
                med_absent: ["ipp", "omeprazole", "esomeprazole", "lansoprazole", "pantoprazole", "rabeprazole"]
            },
            alternatives: "Oméprazole 20 mg, ésoméprazole 20 mg, pantoprazole 20 mg"
        },
        {
            id: "IN_F02",
            sources: ["STOPP3"],
            ref_code: "START3-F2",
            section: "Gastro",
            titre: "IPP si aspirine faible dose + antécédent d'ulcère ou RGO",
            message: "IPP avec aspirine faible dose et antécédent d'ulcère gastroduodénal ou d'oesophagite de reflux.",
            severite: "warning",
            condition: {
                med_keys: ["acide acetylsalicylique", "aspirine"],
                comorbs: ["PAT_021"],
                med_absent: ["ipp", "omeprazole", "esomeprazole", "lansoprazole", "pantoprazole", "rabeprazole"]
            },
            alternatives: "Oméprazole 20 mg, pantoprazole 20 mg"
        },
        {
            id: "IN_F03",
            sources: ["STOPP3"],
            ref_code: "START3-F3",
            section: "Gastro",
            titre: "IPP avec AINS (cure courte ou prolongée)",
            message: "IPP co-prescrit avec tout AINS, en cure courte (< 2 semaines) ou prolongée — gastroprotection. CETTE RECOMMANDATION SUPPOSE QUE L'AINS EST MAINTENU : si une alerte de l'onglet « À éviter » contre-indique l'AINS (antécédent d'ulcère, DFG < 50, insuffisance cardiaque, maladie vasculaire), la conduite est de l'ARRÊTER, pas de le gastroprotéger.",
            severite: "warning",
            condition: {
                med_keys: ["ains"],
                med_absent: ["ipp", "omeprazole", "esomeprazole", "lansoprazole", "pantoprazole", "rabeprazole"]
            },
            alternatives: "Oméprazole 20 mg, pantoprazole 20 mg"
        },
        {
            id: "IN_F05",
            sources: ["STOPP3"],
            ref_code: "START3-F5",
            section: "Gastro",
            titre: "Laxatif osmotique pour constipation chronique bénigne",
            message: "Laxatif osmotique (lactulose, macrogol, sorbitol) pour constipation chronique bénigne, idiopathique ou secondaire.",
            severite: "info",
            condition: {
                contexte_clinique: "constipation_chronique",
                med_absent: ["macrogol", "lactulose", "sorbitol"]
            },
            alternatives: "Macrogol (Movicol), lactulose"
        },

        // ====================================================================
        // SECTION G : RESPIRATOIRE
        // ====================================================================
        {
            id: "IN_G01",
            sources: ["STOPP3", "FORTA"],
            ref_code: "START3-G1",
            section: "Respiratoire",
            titre: "LAMA ou LABA pour asthme/BPCO symptomatique (GOLD 1-2)",
            message: "LAMA (tiotropium, aclidinium, uméclidinium, glycopyrronium) ou LABA (formotérol, salmétérol, indacatérol, olodatérol) pour asthme chronique symptomatique ou BPCO GOLD 1-2.",
            severite: "warning",
            condition: {
                comorbs_any: ["PAT_022", "PAT_023"],
                med_absent: ["tiotropium", "aclidinium", "umeclidinium", "glycopyrronium", "formoterol", "salmeterol", "indacaterol", "olodaterol"]
            },
            alternatives: "Tiotropium (Spiriva), formotérol/salmétérol"
        },
        {
            id: "IN_G02",
            sources: ["STOPP3"],
            ref_code: "START3-G2",
            section: "Respiratoire",
            titre: "Corticoïde inhalé quotidien pour asthme modéré-sévère ou BPCO GOLD 3-4",
            message: "Corticoïde inhalé quotidien (béclométasone, budésonide, fluticasone, mométasone) pour asthme modéré-sévère ou BPCO GOLD 3-4 (VEMS < 50%) avec exacerbations répétées.",
            severite: "warning",
            condition: {
                comorbs_any: ["PAT_022", "PAT_023"],
                med_absent: ["beclometasone", "budesonide", "fluticasone", "mometasone", "ciclesonide", "corticoide inhale"],
                // Ne pas recommander un corticoide inhale DEJA contenu dans le dispositif :
                // Trelegy, Symbicort, Seretide, Atectura, Trimbow, Enerzair en comportent un,
                // sans qu'il soit saisi comme medicament distinct.
                contexte_clinique_absent: ["ics_associe"]
            },
            alternatives: "Budésonide, fluticasone en association LABA"
        },

        // ====================================================================
        // SECTION H : MUSCULOSQUELETTIQUE
        // ====================================================================
        {
            id: "IN_H03",
            sources: ["STOPP3"],
            ref_code: "START3-H3",
            section: "Musculo",
            titre: "Vitamine D pour ostéoporose et/ou fracture de fragilité",
            message: "Supplémentation en vitamine D pour ostéoporose (T-score ≤ -2.5) et/ou antécédent de fracture de fragilité.",
            severite: "warning",
            condition: {
                comorbs: ["PAT_025"],
                med_absent: ["cholecalciferol", "calcifediol", "vitamine d"]
            },
            alternatives: "Cholécalciférol 800-2000 UI/j ou calcifédiol"
        },
        {
            id: "IN_H04",
            sources: ["STOPP3", "FORTA"],
            ref_code: "START3-H4",
            section: "Musculo",
            titre: "Anti-résorptif ou anabolique osseux pour ostéoporose",
            message: "Traitement anti-résorptif (bisphosphonate, dénosumab) ou anabolique (tériparatide) pour ostéoporose (T-score ≤ -2.5) et/ou fracture de fragilité antérieure, en l'absence de CI (espérance de vie < 1 an).",
            severite: "warning",
            condition: {
                comorbs: ["PAT_025"],
                med_absent: ["alendronate", "risedronate", "acide zoledronique", "denosumab", "teriparatide"],
                // STOPPFrail v2 : le benefice antifracturaire d'un anti-resorptif ne se
                // materialise qu'apres 1 a 2 ans — l'initier en fragilite severe (CFS >= 7)
                // expose aux effets indesirables sans esperance de benefice.
                frailty_exclude: true
            },
            alternatives: "Alendronate 70 mg/sem, risédronate 35 mg/sem, dénosumab 60 mg/6 mois"
        },
        {
            id: "IN_H05",
            sources: ["STOPP3"],
            ref_code: "START3-H5",
            section: "Musculo",
            titre: "Vitamine D chez le sujet âgé fragile / institutionnalisé / confiné / chuteur",
            message: "Supplémentation en vitamine D recommandée de façon quasi systématique chez le sujet âgé fragile, institutionnalisé (EHPAD) ou confiné : prévalence élevée de la carence et réduction du risque de chute/fracture (HAS, recommandations gériatriques). Le dosage de la 25-OH-D n'est pas un préalable ; doser au besoin pour adapter la posologie (carence confirmée si < 20 ng/mL).",
            severite: "warning",
            condition: {
                contexte_clinique_any: ["fragilite", "institution", "confinement", "chutes"],
                med_absent: ["cholecalciferol", "calcifediol", "vitamine d"]
            },
            alternatives: "Cholécalciférol 800-4000 UI/j (carence) ou 800-2000 UI/j (entretien systématique chez le fragile/institutionnalisé)"
        },
        {
            id: "IN_H08",
            sources: ["STOPP3"],
            ref_code: "START3-H8",
            section: "Musculo",
            titre: "Inhibiteur xanthine-oxydase pour goutte récidivante",
            message: "Inhibiteur de la xanthine-oxydase (allopurinol, fébuxostat) pour crises de goutte récidivantes.",
            severite: "warning",
            condition: {
                comorbs: ["PAT_024"],
                med_absent: ["allopurinol", "febuxostat"]
            },
            alternatives: "Allopurinol 100→300 mg (titration progressive), fébuxostat 80 mg"
        },
        {
            id: "IN_H09",
            sources: ["STOPP3"],
            ref_code: "START3-H9",
            section: "Musculo",
            titre: "Acide folique avec méthotrexate",
            message: "Supplément d'acide folique systématique quand méthotrexate en cours.",
            severite: "warning",
            condition: {
                med_keys: ["methotrexate"],
                med_absent: ["acide folique", "folinate", "folinique"],
                // Le supplément hebdomadaire d'acide folique est la prévention du
                // méthotrexate à FAIBLE dose. En protocole oncologique à haute dose,
                // la prévention est un sauvetage folinique protocolisé : réclamer un
                // acide folique hebdomadaire y serait une consigne fausse.
                contexte_clinique_absent: ["mtx_haute_dose"]
            },
            alternatives: "Acide folique 5-10 mg/semaine (48h après MTX)"
        },

        // ====================================================================
        // SECTION I : UROGÉNITAL
        // ====================================================================
        {
            id: "IN_I01",
            sources: ["STOPP3"],
            ref_code: "START3-I1",
            section: "Urogénital",
            titre: "Alpha-1 bloquant sélectif pour HBP symptomatique",
            message: "Alpha-1 bloquant sélectif (tamsulosine, silodosine) pour troubles urinaires du bas appareil liés à l'HBP, quand la prostatectomie n'est pas nécessaire ou appropriée.",
            severite: "info",
            condition: {
                contexte_clinique: "hbp",
                med_absent: ["tamsulosine", "silodosine", "alfuzosine"]
            },
            alternatives: "Tamsulosine 0.4 mg, silodosine 4-8 mg"
        },

        // ====================================================================
        // SECTION J : ENDOCRINE
        // ====================================================================
        {
            id: "IN_J01",
            sources: ["STOPP3", "FORTA"],
            ref_code: "START3-J1",
            section: "Endocrine",
            titre: "IEC/ARA2 pour diabète avec protéinurie (sauf IRC sévère)",
            message: "IEC (ou ARA2 si intolérance) pour diabète avec protéinurie (> 30 mg/24h), sauf si IRC sévère (DFG < 30).",
            severite: "warning",
            condition: {
                bio_strict: true,
                comorbs_any: ["PAT_016", "PAT_016a", "PAT_016b"],
                bio: { "BIO_046": { op: ">", val: 30 }, "BIO_004": { op: ">", val: 30 } },
                med_absent: ["iec", "ara2"],
                // Nephroprotection a horizon pluriannuel : sans objet en fragilite
                // severe (CFS >= 7) ou l'objectif devient le confort (STOPPFrail v2).
                frailty_exclude: true
            },
            alternatives: "Ramipril, périndopril, ou valsartan, candésartan"
        },
        {
            id: "IN_J02",
            sources: ["ATA 2014/ETA 2013", "FORTA"],
            ref_code: "START-J2",
            section: "Endocrine",
            titre: "Lévothyroxine pour hypothyroïdie confirmée",
            message: "Substitution par lévothyroxine (LT4) pour hypothyroïdie confirmée (TSH > 10 mUI/L, ou TSH 4-10 avec symptômes). Chez le sujet âgé : débuter à faible dose (12.5-25 µg/j) et titrer lentement toutes les 6-8 semaines.",
            severite: "warning",
            condition: {
                comorbs: ["PAT_017"],
                med_absent: ["levothyroxine", "l-thyroxine", "lt4", "euthyrox", "levothyrox", "thyrosit"]
            },
            alternatives: "Lévothyroxine 25-50 µg/j (titration lente chez le sujet âgé)"
        },
        {
            id: "IN_J03",
            sources: ["ATA 2016/ETA 2018"],
            ref_code: "START-J3",
            section: "Endocrine",
            titre: "Antithyroïdien de synthèse (ATS) pour hyperthyroïdie",
            message: "Antithyroïdien de synthèse (thiamazole/carbimazole, ou propylthiouracile si CI) pour hyperthyroïdie confirmée. Le thiamazole est préféré chez le sujet âgé (meilleure tolérance hépatique).",
            severite: "warning",
            condition: {
                comorbs: ["PAT_018"],
                med_absent: ["thiamazole", "carbimazole", "propylthiouracile", "thyrozol", "neomercazole"]
            },
            alternatives: "Thiamazole 10-30 mg/j, carbimazole 20-40 mg/j"
        },
        {
            id: "IN_J04",
            sources: ["ILAE 2022", "FORTA"],
            ref_code: "START-J4",
            section: "SNC",
            titre: "Antiépileptique pour épilepsie active",
            message: "Antiépileptique pour épilepsie active ou antécédent de crises convulsives répétées. Chez le sujet âgé : lévétiracétam ou lamotrigine préférés (moins d'interactions, meilleure tolérance).",
            severite: "danger",
            condition: {
                comorbs: ["PAT_015"],
                med_absent: ["levetiracetam", "lamotrigine", "valproate", "carbamazepine", "oxcarbazepine", "lacosamide", "pregabaline", "gabapentine", "phenytoine", "topiramate", "zonisamide", "perampanel", "brivaracetam"]
            },
            alternatives: "Lévétiracétam 250-500 mg x2/j, lamotrigine 25→100-200 mg/j"
        },

        // ====================================================================
        // SECTION K : ANTALGIQUES
        // ====================================================================
        {
            id: "IN_K01",
            sources: ["STOPP3"],
            ref_code: "START3-K1",
            section: "Antalgiques",
            titre: "Opioïde fort pour douleur modérée-sévère non arthrosique",
            message: "Opioïde fort pour douleur modérée-sévère non arthrosique, quand paracétamol, AINS ou opioïdes faibles sont inappropriés ou insuffisants.",
            severite: "info",
            condition: { type: "manual_review" },
            alternatives: "Morphine orale LP, oxycodone LP, fentanyl transdermique"
        },
        {
            id: "IN_K02",
            sources: ["STOPP3"],
            ref_code: "START3-K2",
            section: "Antalgiques",
            titre: "Laxatif systématique avec opioïde quotidien",
            message: "Laxatif systématique prescrit avec tout opioïde en usage quotidien régulier (hors PRN).",
            severite: "warning",
            condition: {
                med_keys: ["morphine", "oxycodone", "fentanyl", "buprenorphine", "tramadol", "codeine"],
                med_absent: ["macrogol", "lactulose", "bisacodyl"]
            },
            alternatives: "Macrogol (Movicol) 1-3 sachets/j"
        },
        {
            id: "IN_K03",
            sources: ["STOPP3"],
            ref_code: "START3-K3",
            section: "Antalgiques",
            titre: "Patch de lidocaïne 5% pour douleur neuropathique localisée",
            message: "Patch de lidocaïne 5% pour douleur neuropathique localisée (ex : névralgies post-zostériennes).",
            severite: "info",
            condition: { type: "manual_review" },
            alternatives: "Versatis (lidocaïne 5%) 1-3 patchs/12h"
        },

        // ====================================================================
        // SECTION L : VACCINS
        // ====================================================================
        {
            id: "IN_L01",
            sources: ["STOPP3"],
            ref_code: "START3-L1",
            section: "Vaccins",
            titre: "Vaccin antigrippal annuel",
            message: "Vaccin antigrippal trivalent annuel recommandé systématiquement.",
            severite: "info",
            condition: { type: "manual_review" },
            alternatives: "Vaccin grippal haute dose (Efluelda) chez > 65 ans"
        },
        {
            id: "IN_L02",
            sources: ["STOPP3"],
            ref_code: "START3-L2",
            section: "Vaccins",
            titre: "Vaccin pneumococcique",
            message: "Vaccin pneumococcique au moins une fois selon les recommandations nationales.",
            severite: "info",
            condition: { type: "manual_review" },
            alternatives: "Prevenar 20 ou Prevenar 13 + Pneumovax selon calendrier"
        },
        {
            id: "IN_L03",
            sources: ["STOPP3"],
            ref_code: "START3-L3",
            section: "Vaccins",
            titre: "Vaccin zona (varicelle-zoster)",
            message: "Vaccin zona selon les recommandations nationales (Shingrix recommandé ≥ 65 ans).",
            severite: "info",
            condition: { type: "manual_review" },
            alternatives: "Shingrix (vaccin recombinant adjuvanté) 2 doses"
        },

        // ====================================================================
        // SECTION M : HÉPATOLOGIE / MTEV / CORONARIEN
        // ====================================================================
        {
            id: "IN_M01",
            sources: ["STOPP3"],
            ref_code: "START-MTEV1",
            section: "Cardiovasculaire",
            titre: "Anticoagulant pour MTEV (TVP/EP) documentée",
            message: "MTEV (TVP/EP) en cours de traitement ou récidivante sans anticoagulant à l'ordonnance, en l'absence de contre-indication hémorragique majeure. Un antécédent ancien de MTEV provoquée n'est pas une indication en soi.",
            severite: "warning",
            // Audit 5.30 : sortait sur tout ANTÉCÉDENT de MTEV ; exige la case « MTEV en cours
            // de traitement (< 6 mois) ou récidivante ».
            condition: {
                comorbs: ["PAT_036"],
                contexte_clinique: ["mtev_active"],
                med_absent: ["apixaban", "rivaroxaban", "dabigatran", "edoxaban", "warfarine", "fluindione", "acenocoumarol", "heparine", "enoxaparine", "tinzaparine", "fondaparinux"]
            },
            alternatives: "AOD (apixaban 5 mg x2, rivaroxaban 20 mg) ou AVK si CI AOD"
        },
        {
            id: "IN_M02",
            sources: ["STOPP3"],
            ref_code: "START-HEPATO1",
            section: "Hépatologie",
            titre: "Lactulose / rifaximine pour encéphalopathie hépatique (cirrhose)",
            message: "Encéphalopathie hépatique déclarée (item du score de Child-Pugh) sans lactulose ni rifaximine : traitement et prévention secondaire de l'encéphalopathie.",
            severite: "info",
            // Audit 5.30 : sortait sur toute hépatopathie ; exige l'encéphalopathie déclarée.
            condition: {
                comorbs: ["PAT_034"],
                contexte_clinique: ["encephalopathie_hepatique"],
                med_absent: ["lactulose", "rifaximine"]
            },
            alternatives: "Lactulose 15-30 mL x3/j ± rifaximine 550 mg x2/j"
        },
        {
            id: "IN_M03",
            sources: ["STOPP3"],
            ref_code: "START-CORO1",
            section: "Cardiovasculaire",
            titre: "Antiagrégant / statine pour syndrome coronarien",
            message: "Antiagrégant plaquettaire et statine pour syndrome coronarien chronique ou aigu (stent récent, IDM) en l'absence de contre-indication hémorragique.",
            severite: "warning",
            condition: {
                comorbs: ["PAT_004"],
                med_absent: ["aspirine", "clopidogrel", "ticagrelor", "prasugrel"]
            },
            alternatives: "Aspirine 75-100 mg/j + statine haute intensité (atorvastatine 40-80 mg)"
        },
        {
            // ESC 2026 (Damman K et al., maladies cardiovasculaires et maladie renale
            // chronique, avec l'European Renal Association) : la finerenone passe en
            // classe IA chez le diabetique de type 2 avec DFG >= 25 et albuminurie
            // >= 30 mg/g (FIDELIO-DKD, FIGARO-DKD). Elle n'etait citee par AUCUNE regle.
            // Deux garde-fous geriatriques : la regle exige l'albuminurie MESUREE
            // (bio_strict) — on ne propose pas un traitement sur une hypothese — et elle
            // se tait si un autre antagoniste des recepteurs mineralocorticoides est deja
            // prescrit, le cumul etant une contre-indication absolue (hyperkaliemie).
            id: "IN_E06",
            sources: ["ESC", "KDIGO"],
            ref_code: "ESC26-CKD-FINE",
            section: "Rénal",
            titre: "Finérénone dans la maladie rénale chronique du diabète de type 2",
            message: "Diabète de type 2 avec maladie rénale chronique albuminurique : la finérénone réduit la progression rénale et les hospitalisations pour insuffisance cardiaque (FIDELIO-DKD, FIGARO-DKD), recommandation de classe IA de l'ESC 2026 à partir d'un DFG de 25 mL/min/1,73 m² et d'une albuminurie de 30 mg/g. Elle s'ajoute au bloqueur du système rénine-angiotensine et à l'inhibiteur de SGLT2, elle ne les remplace pas. Chez le sujet âgé, contrôler la kaliémie avant l'instauration puis à un mois : l'hyperkaliémie est l'effet indésirable qui fait arrêter le traitement, et le risque monte quand le DFG baisse.",
            severite: "warning",
            condition: {
                bio_strict: true,
                // Type 2 SEULEMENT : FIDELIO-DKD et FIGARO-DKD n'ont inclus que des
                // diabetiques de type 2. On ne cite donc pas l'ombrelle PAT_016, qui
                // obligerait a inclure aussi le type 1 (invariant d'heritage des sous-types)
                // et etendrait la recommandation au-dela de ses essais.
                comorbs: ["PAT_029", "PAT_016b"],
                bio: {
                    "BIO_004": { op: ">=", val: 25 },
                    "BIO_046": { op: ">=", val: 30 },
                    "BIO_001": { op: "<", val: 5.0 }
                },
                med_absent: ["finerenone", "spironolactone", "eplerenone"],
                frailty_exclude: true
            },
            alternatives: "Finérénone 10 mg/j si DFG 25-59, 20 mg/j si DFG ≥ 60 ; kaliémie et DFG à 1 mois, puis tous les 4 mois."
        },
        {
            id: "IN_E05",
            sources: ["KDIGO", "ADA"],
            ref_code: "KDIGO24-SGLT2",
            section: "Rénal",
            titre: "Inhibiteur SGLT2 pour néphroprotection dans la MRC",
            message: "Inhibiteur SGLT2 (dapagliflozine, empagliflozine) chez l'adulte avec maladie rénale chronique et DFG ≥ 20 mL/min/1,73 m² — recommandation KDIGO 2024 de grade 1A. Le bénéfice rénal est établi AVEC ou SANS diabète (EMPA-KIDNEY comptait plus de 50 % de non-diabétiques). Réduction de la progression de la MRC : DAPA-CKD HR 0,61 (0,51-0,72) ; EMPA-KIDNEY HR 0,72 (0,64-0,82) ; CREDENCE HR 0,70 (0,59-0,82). Une fois initié, POURSUIVRE même si le DFG descend sous 20 ; la baisse initiale réversible du DFG n'est pas un motif d'arrêt.",
            severite: "warning",
            condition: {
                bio_strict: true,
                comorbs: ["PAT_029"],
                bio: { "BIO_004": { op: ">=", val: 20 } },
                // Graphies de MASTER_DB : la base porte les DCI sans « e » final
                // (Dapagliflozin, Empagliflozin…), comme la regle des piliers de l'IC.
                med_absent: ["isglt2", "sglt2", "dapagliflozin", "empagliflozin", "canagliflozin", "ertugliflozin"]
            },
            alternatives: "Dapagliflozine 10 mg/j ou empagliflozine 10 mg/j. Chez le sujet âgé, aucune limite d'âge supérieure n'existe dans KDIGO 2024 ni dans l'ADA 2026, mais deux vigilances : ACIDOCÉTOSE, y compris euglycémique, dont le sur-risque est significatif au-delà de 70 ans (IRR 3,82 [1,12-13,03] vs iDPP4, Diabetologia 2024) — suspendre en cas de jeûne, de chirurgie ou d'infection aiguë ; DÉPLÉTION VOLÉMIQUE en association à un diurétique — réévaluer la dose du diurétique à l'initiation. Le risque d'infection génitale est doublé, à tout âge."
        },
        {
            id: "IN_G03",
            sources: ["GOLD"],
            ref_code: "GOLD26-TABAC",
            section: "Respiratoire",
            titre: "Aide au sevrage tabagique chez le fumeur actif BPCO",
            message: "GOLD 2026 place le sevrage tabagique parmi les interventions les plus efficaces pour freiner la progression de la BPCO, réduire les symptômes et prolonger la survie — et en fait un PRÉREQUIS avant de considérer un patient comme pharmacologiquement optimisé. Un fumeur actif BPCO sans aide au sevrage représente donc une omission thérapeutique, quel que soit son âge. L'association d'une pharmacothérapie et d'un accompagnement comportemental augmente significativement les taux de succès.",
            severite: "warning",
            condition: {
                comorbs: ["PAT_023"],
                contexte_clinique: "tabac",
                med_absent: ["nicotine", "varenicline", "bupropion"]
            },
            alternatives: "Substitution nicotinique en première intention, en associant un patch de longue durée à une forme orale rapide (l'une des deux stratégies les plus efficaces, GOLD 2026 / OMS 2024). La varénicline est de nouveau commercialisée en France depuis juin 2025 après reformulation. Le bupropion est utilisable mais moins efficace : chez le sujet âgé, 150 mg une fois par jour, à réduire encore si DFG < 90, et à éviter en cas d'antécédent comitial ou de traumatisme crânien (risque convulsif dose-dépendant). Les cigarettes électroniques ne sont PAS recommandées par GOLD 2026."
        },
        {
            id: "IN_N01",
            sources: ["NICE", "EFNS"],
            ref_code: "NICE-CG100-B1",
            section: "Neurologique",
            titre: "Thiamine (vitamine B1) en cas de trouble de l'usage de l'alcool",
            message: "Prophylaxie de l'encéphalopathie de Gayet-Wernicke. NICE CG100 : proposer une thiamine parentérale, 200 à 300 mg/j, puis un relais oral, à tout buveur nocif ou dépendant qui est dénutri, à risque de dénutrition, ou porteur d'une hépatopathie décompensée. La carence est fréquente et l'encéphalopathie souvent méconnue chez le sujet âgé, où la confusion est volontiers attribuée à tort à une démence.",
            severite: "danger",
            condition: {
                contexte_clinique: "alcool",
                med_absent: ["thiamine", "vitamine b1"]
            },
            alternatives: "Prophylaxie : thiamine 200-300 mg/j IM ou IV pendant 3 à 5 jours, puis relais oral (NICE CG100). Encéphalopathie de Wernicke suspectée ou constituée : 200 mg trois fois par jour, de préférence par voie INTRAVEINEUSE (EFNS 2010, niveau C), poursuivis tant que l'amélioration se maintient. RÈGLE ABSOLUE : administrer la thiamine AVANT tout apport glucosé — une perfusion de sérum glucosé mobilise les réserves de thiamine pour le métabolisme glucidique et peut déclencher le syndrome de Wernicke-Korsakoff."
        }
    ]
};

// ============================================================================
// NOTE: L'ancien moteur evaluerRecommandations() a été supprimé.
// Utiliser GeriaEngineV2.evaluer() (dans geria_engine_v2.js).
// ============================================================================

// ============================================================================
// 🏥 GERIA_RECOS_SUPPLEMENT - Dictionnaires PIM par molécule
// Version 1.0 - Mars 2026
// ============================================================================
// Ce fichier COMPLÈTE GERIA_RECOS_DB (ci-dessus) avec :
//   1. Dictionnaire PIM par DCI (PRISCUS 2.0 / FORTA / EU7-PIM / Beers / PIM-Check)
//   2. Règles conditionnelles additionnelles (RECOS_SUPPLEMENT)
//
// Structure PIM_DICT : chaque entrée est indexée par DCI (minuscule, sans accents)
//   - priscus: "PIM" | "PIM-B" (conditionnel) | null
//   - priscus_cond: condition pour PIM-B (ex: "> 8 semaines", "> 1200 mg/j")
//   - priscus_alt: alternatives proposées par PRISCUS
//   - forta: "A" (indispensable) | "B" (bénéfique) | "C" (discutable) | "D" (à éviter)
//   - forta_indication: indication pour laquelle la classification s'applique
//   - eu7pim: true | false
//   - eu7pim_cond: condition spécifique EU(7)-PIM
//   - beers: true | false
//   - beers_cond: condition Beers
//   - pimcheck: true | false
//   - pimcheck_detail: détail PIM-Check
//   - risque_principal: résumé du risque principal
// ============================================================================

const PIM_DICT = {

    // ========================================================================
    // SYSTÈME NERVEUX CENTRAL — Antipsychotiques
    // ========================================================================
    "haloperidol": {
        priscus: "PIM-B", priscus_cond: "> 2 mg/j ou > 6 semaines", priscus_alt: "Rispéridone ≤ 2 mg courte durée, quétiapine",
        forta: "C", forta_indication: "Delirium/SCPD",
        eu7pim: true, eu7pim_cond: "Utilisation au long cours",
        beers: true, beers_cond: "Antipsychotique en général chez âgé",
        pimcheck: true, pimcheck_detail: "Dose max 2 mg/j gériatrie",
        risque_principal: "Effets extrapyramidaux, QTc, sédation, chutes"
    },
    "risperidone": {
        priscus: "PIM-B", priscus_cond: "> 2 mg/j ou > 6 semaines", priscus_alt: "Quétiapine faible dose",
        forta: "C", forta_indication: "SCPD",
        eu7pim: true, eu7pim_cond: "> 6 semaines pour SCPD",
        beers: true, beers_cond: "Antipsychotique chez âgé",
        pimcheck: true, pimcheck_detail: "Max 6 semaines pour SCPD, max 2 mg/j",
        risque_principal: "AVC, mortalité, EPS, chutes"
    },
    "olanzapine": {
        priscus: "PIM", priscus_alt: "Quétiapine, aripiprazole",
        forta: "D", forta_indication: "SCPD",
        eu7pim: true, beers: true,
        pimcheck: true, pimcheck_detail: "Syndrome métabolique, sédation marquée",
        risque_principal: "Sédation, prise de poids, syndrome métabolique, AVC"
    },
    "clozapine": {
        priscus: "PIM", priscus_alt: "Quétiapine",
        forta: "B", forta_indication: "Psychose dans Parkinson uniquement",
        eu7pim: true, beers: true,
        risque_principal: "Agranulocytose, sédation, métabolique, myocardite"
    },
    "chlorpromazine": {
        priscus: "PIM", priscus_alt: "Rispéridone courte durée, quétiapine",
        forta: "D", forta_indication: "Toute indication chez âgé",
        eu7pim: true, beers: true,
        risque_principal: "Sédation majeure, hypotension, anticholinergique, QTc"
    },
    "levomepromazine": {
        priscus: "PIM", priscus_alt: "Quétiapine, exception antiémétique palliatif",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "Sédation profonde, hypotension, anticholinergique"
    },
    "cyamemazine": {
        priscus: "PIM", priscus_alt: "Quétiapine faible dose",
        eu7pim: true, beers: true,
        risque_principal: "Phénothiazine : sédation, QTc, EPS"
    },
    "aripiprazole": {
        priscus: null, forta: "B", forta_indication: "Psychose chez âgé (meilleur profil métabolique)",
        eu7pim: false, beers: true, beers_cond: "Antipsychotique sauf schizophrénie/bipolaire",
        risque_principal: "Akathisie, insomnie"
    },
    "amisulpride": {
        priscus: "PIM-B", priscus_cond: "> 400 mg/j", priscus_alt: "Rispéridone faible dose",
        eu7pim: true, beers: true,
        risque_principal: "Hyperprolactinémie, EPS, QTc"
    },
    "flupentixol": {
        priscus: "PIM", priscus_alt: "Rispéridone ≤ 2 mg, aripiprazole",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "EPS sévères, sédation, QTc"
    },
    "fluphenazine": {
        priscus: "PIM", priscus_alt: "Rispéridone courte durée",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "EPS sévères, dyskinésie tardive"
    },
    "pipotiazine": {
        priscus: "PIM", eu7pim: true, beers: true,
        risque_principal: "EPS, sédation prolongée (forme LP)"
    },
    "propericiazine": {
        priscus: "PIM", eu7pim: true,
        risque_principal: "Phénothiazine : anticholinergique, sédation"
    },
    "pimozide": {
        priscus: "PIM", eu7pim: true, beers: true,
        risque_principal: "QTc majeur, EPS, interactions CYP"
    },
    "sulpiride": {
        priscus: "PIM-B", priscus_cond: "> 200 mg/j",
        eu7pim: true, risque_principal: "Hyperprolactinémie, EPS"
    },
    "tiapride": {
        priscus: null, forta: "C", forta_indication: "Agitation/SCPD",
        eu7pim: true, eu7pim_cond: "> 4 semaines",
        risque_principal: "Sédation, EPS modérés"
    },

    // ========================================================================
    // SNC — Benzodiazépines & hypnotiques
    // ========================================================================
    "diazepam": {
        priscus: "PIM", priscus_alt: "Lorazépam, oxazépam (courte durée)",
        forta: "D", eu7pim: true, beers: true,
        pimcheck: true, pimcheck_detail: "Demi-vie très longue (>100h avec métabolites)",
        risque_principal: "Sédation prolongée, accumulation, chutes, dépendance"
    },
    "bromazepam": {
        priscus: "PIM", priscus_alt: "Lorazépam courte durée",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "Sédation, chutes, dépendance"
    },
    "alprazolam": {
        priscus: "PIM", priscus_alt: "Lorazépam, oxazépam",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "Anxiolytique puissant mais dépendance rapide, rebond anxieux"
    },
    "lorazepam": {
        priscus: "PIM-B", priscus_cond: "> 2 mg/j ou > 4 semaines", priscus_alt: "Oxazépam si possible",
        forta: "C", forta_indication: "Anxiété aiguë",
        eu7pim: true, eu7pim_cond: "> 4 semaines", beers: true,
        risque_principal: "Sédation, chutes, dépendance (mais pas de métabolites actifs)"
    },
    "oxazepam": {
        priscus: "PIM-B", priscus_cond: "> 60 mg/j ou > 4 semaines",
        priscus_alt: "Mesures non pharmacologiques",
        forta: "C", eu7pim: true, eu7pim_cond: "> 4 semaines", beers: true,
        risque_principal: "Chutes, dépendance (mais profil PK favorable : pas de CYP)"
    },
    "clorazepate": {
        priscus: "PIM", priscus_alt: "Oxazépam, lorazépam",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "Demi-vie très longue, accumulation"
    },
    "prazepam": {
        priscus: "PIM", priscus_alt: "Oxazépam",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "Prodrogue du nordazépam, demi-vie longue"
    },
    "nordazepam": {
        priscus: "PIM", forta: "D", eu7pim: true, beers: true,
        risque_principal: "Demi-vie > 60h, accumulation"
    },
    "nitrazepam": {
        priscus: "PIM", forta: "D", eu7pim: true, beers: true,
        risque_principal: "Hypnotique longue durée, sédation résiduelle"
    },
    "clobazam": {
        priscus: "PIM-B", priscus_cond: "Sauf épilepsie",
        eu7pim: true, beers: true,
        risque_principal: "Sédation, métabolites actifs"
    },
    "clonazepam": {
        priscus: "PIM-B", priscus_cond: "Sauf épilepsie",
        eu7pim: true, beers: true,
        risque_principal: "Demi-vie longue, sédation"
    },
    "midazolam": {
        priscus: "PIM-B", priscus_cond: "Sauf sédation procédurale",
        beers: true, risque_principal: "Sédation profonde, dépression respiratoire"
    },
    "lormetazepam": {
        priscus: "PIM-B", priscus_cond: "> 0.5 mg/j ou > 4 semaines",
        eu7pim: true, beers: true,
        risque_principal: "Sédation, chutes"
    },
    "zolpidem": {
        priscus: "PIM-B", priscus_cond: "> 5 mg/j ou > 2 semaines",
        priscus_alt: "Mélatonine LP, hygiène du sommeil",
        forta: "D", eu7pim: true, beers: true, pimcheck: true,
        risque_principal: "Chutes nocturnes, comportements complexes, amnésie"
    },
    "zopiclone": {
        priscus: "PIM-B", priscus_cond: "> 3.75 mg/j ou > 2 semaines",
        priscus_alt: "Mélatonine LP",
        forta: "D", eu7pim: true, beers: true, pimcheck: true,
        risque_principal: "Chutes, sédation résiduelle, goût métallique"
    },

    // ========================================================================
    // SNC — Antidépresseurs
    // ========================================================================
    "amitriptyline": {
        priscus: "PIM", priscus_alt: "Sertraline, mirtazapine, escitalopram",
        forta: "D", eu7pim: true, beers: true, pimcheck: true,
        risque_principal: "ACB=3, cardiotoxicité, sédation, hypotension orthostatique"
    },
    "clomipramine": {
        priscus: "PIM", priscus_alt: "ISRS, duloxétine (si douleur)",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "ACB=3, QTc, convulsions"
    },
    "imipramine": {
        priscus: "PIM", priscus_alt: "ISRS",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "ACB=3, cardiotoxicité"
    },
    "doxepine": {
        priscus: "PIM-B", priscus_cond: "> 6 mg/j (≤ 6 mg acceptable pour insomnie)",
        forta: "D", forta_indication: "Sauf doxépine ≤ 6 mg insomnie",
        eu7pim: true, beers: true, beers_cond: "> 6 mg/j",
        risque_principal: "Sédation, anticholinergique à haute dose"
    },
    "trimipramine": {
        priscus: "PIM", priscus_alt: "Mirtazapine si insomnie, ISRS",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "ACB élevé, sédation"
    },
    "nortriptyline": {
        priscus: "PIM", priscus_alt: "ISRS, duloxétine",
        forta: "C", forta_indication: "Douleur neuropathique (C car amine secondaire, moins ACB)",
        eu7pim: true, beers: true,
        risque_principal: "Moins ACB que amines tertiaires mais cardiotoxicité"
    },
    "maprotiline": {
        priscus: "PIM", priscus_alt: "ISRS, mirtazapine",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "Convulsions, anticholinergique, cardiotoxicité"
    },
    "dosulepine": {
        priscus: "PIM", eu7pim: true, beers: true,
        risque_principal: "Le plus toxique en surdosage des tricycliques"
    },
    "citalopram": {
        priscus: "PIM-B", priscus_cond: "> 20 mg/j chez > 65 ans",
        priscus_alt: "Citalopram ≤ 20 mg, sertraline, escitalopram ≤ 10 mg",
        forta: "B", forta_indication: "Dépression (à dose correcte)",
        pimcheck: true, pimcheck_detail: "Max 20 mg/j : allongement QTc dose-dépendant",
        risque_principal: "QTc dose-dépendant > 20 mg/j"
    },
    "escitalopram": {
        priscus: "PIM-B", priscus_cond: "> 10 mg/j chez > 65 ans",
        priscus_alt: "Escitalopram ≤ 10 mg, sertraline",
        forta: "B", forta_indication: "Dépression (à dose correcte)",
        pimcheck: true, pimcheck_detail: "Max 10 mg/j : allongement QTc",
        risque_principal: "QTc dose-dépendant > 10 mg/j"
    },
    "sertraline": {
        priscus: "PIM-B", priscus_cond: "> 100 mg/j",
        forta: "A", forta_indication: "Dépression — ISRS de référence en gériatrie",
        pimcheck: false, risque_principal: "Hyponatrémie, troubles GI"
    },
    "fluoxetine": {
        priscus: "PIM", priscus_alt: "Sertraline, escitalopram",
        forta: "C", eu7pim: true, beers: true,
        risque_principal: "Demi-vie très longue (norfluoxétine ~14j), interactions CYP2D6"
    },
    "paroxetine": {
        priscus: "PIM", priscus_alt: "Sertraline, escitalopram",
        forta: "C", forta_indication: "Dépression (ACB le plus élevé des ISRS)",
        eu7pim: true, beers: true,
        pimcheck: true, pimcheck_detail: "ISRS le plus anticholinergique",
        risque_principal: "Anticholinergique (ACB=2-3), syndrome de sevrage marqué"
    },
    "fluvoxamine": {
        priscus: "PIM-B", priscus_cond: "> 100 mg/j",
        eu7pim: true, risque_principal: "Interactions CYP1A2 majeures"
    },
    "mirtazapine": {
        priscus: null, forta: "A", forta_indication: "Dépression avec insomnie/perte poids",
        eu7pim: false, beers: false,
        risque_principal: "Prise de poids, sédation (peut être bénéfique si dénutrition/insomnie)"
    },
    "venlafaxine": {
        priscus: null, priscus_cond: "Ambiguë (95% CI inclut 3)",
        forta: "B", forta_indication: "Dépression",
        pimcheck: true, pimcheck_detail: "Surveillance TA (effet noradrénergique dose-dépendant)",
        risque_principal: "HTA dose-dépendante, syndrome de sevrage"
    },
    "duloxetine": {
        priscus: null, priscus_cond: "Ambiguë",
        forta: "B", forta_indication: "Dépression + douleur neuropathique",
        risque_principal: "Nausées, HTA, hépatotoxicité rare"
    },
    "mianserine": {
        priscus: null, forta: "B", forta_indication: "Dépression chez âgé (peu ACB)",
        risque_principal: "Somnolence, agranulocytose rare"
    },
    "agomelatine": {
        priscus: null, forta: "C",
        risque_principal: "Hépatotoxicité (surveillance transaminases), peu de données gériatriques"
    },

    // ========================================================================
    // SNC — Antiépileptiques
    // ========================================================================
    "phenobarbital": {
        priscus: "PIM", priscus_alt: "Lamotrigine, lévétiracétam",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "Sédation, induction enzymatique majeure, dépendance"
    },
    "phenytoine": {
        priscus: "PIM", priscus_alt: "Lamotrigine, lévétiracétam",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "Cinétique non linéaire, induction, toxicité SNC"
    },
    "carbamazepine": {
        priscus: "PIM-B", priscus_cond: "Si alternatives disponibles",
        priscus_alt: "Lamotrigine, lévétiracétam, valproate",
        forta: "C", eu7pim: true, beers: true,
        risque_principal: "SIADH, induction enzymatique, leucopénie, ataxie"
    },
    "valproate": {
        priscus: "PIM-B", priscus_cond: "Tremblement, prise poids, hépatotoxicité",
        forta: "C", eu7pim: false,
        risque_principal: "Tremblement, prise de poids, thrombopénie, hépatotoxicité"
    },
    "gabapentine": {
        priscus: "PIM-B", priscus_cond: "> 1800 mg/j ou si DFG < 60 sans adaptation",
        forta: "B", forta_indication: "Douleur neuropathique",
        risque_principal: "Sédation, vertiges, œdèmes, abus potentiel"
    },
    "pregabaline": {
        priscus: null, priscus_cond: "Ambiguë",
        forta: "B", forta_indication: "Douleur neuropathique, anxiété généralisée",
        beers: true, beers_cond: "Risque de chutes",
        risque_principal: "Sédation, vertiges, prise de poids, abus potentiel"
    },
    "lamotrigine": {
        priscus: null, forta: "A", forta_indication: "Épilepsie chez âgé (1er choix)",
        risque_principal: "Syndrome de Stevens-Johnson (titration lente), interactions"
    },
    "levetiracetam": {
        priscus: null, forta: "A", forta_indication: "Épilepsie chez âgé (1er choix)",
        risque_principal: "Irritabilité, troubles du comportement (rare)"
    },

    // ========================================================================
    // SNC — Anticholinergiques
    // ========================================================================
    "hydroxyzine": {
        priscus: "PIM", priscus_alt: "Cétirizine, lévocétirizine",
        forta: "D", eu7pim: true, beers: true, pimcheck: true,
        risque_principal: "Anticholinergique, sédation, QTc"
    },
    "dexchlorpheniramine": {
        priscus: "PIM", priscus_alt: "Antihistaminique 2ème gén.",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "Anticholinergique, sédation"
    },
    "promethazine": {
        priscus: "PIM", forta: "D", eu7pim: true, beers: true,
        risque_principal: "Forte charge anticholinergique, sédation"
    },
    "diphenhydramine": {
        priscus: "PIM", forta: "D", eu7pim: true, beers: true,
        risque_principal: "ACB=3, sédation, confusion"
    },
    "doxylamine": {
        priscus: "PIM", priscus_alt: "Mélatonine LP",
        eu7pim: true, beers: true,
        risque_principal: "Sédation, anticholinergique"
    },
    "mequitazine": {
        priscus: "PIM", eu7pim: true,
        risque_principal: "Anticholinergique, QTc"
    },

    // ========================================================================
    // UROGÉNITAL — Antimuscariniques vésicaux
    // ========================================================================
    "oxybutynine": {
        priscus: "PIM", priscus_alt: "Mirabégron, trospium, rééducation périnéale",
        forta: "D", eu7pim: true, beers: true, pimcheck: true,
        risque_principal: "PIM absolu : passage BHE maximal, déclin cognitif, confusion (ACB=3)"
    },
    "tolterodine": {
        priscus: "PIM-B", priscus_cond: "Forme LI PIM, forme LP acceptée",
        priscus_alt: "Trospium, mirabégron",
        forta: "C", eu7pim: true, beers: true,
        risque_principal: "Anticholinergique, sécheresse buccale, constipation"
    },
    "solifenacine": {
        priscus: "PIM-B", priscus_cond: "> 5 mg/j",
        forta: "C", eu7pim: true, beers: true,
        risque_principal: "Anticholinergique, constipation, QTc"
    },
    "fesoterodine": {
        priscus: "PIM-B", priscus_cond: "> 4 mg/j",
        forta: "C", eu7pim: true, beers: true,
        risque_principal: "Anticholinergique (métabolite actif = toltérodine)"
    },
    "darifenacine": {
        priscus: "PIM", forta: "D", eu7pim: true, beers: true,
        risque_principal: "Anticholinergique sélectif M3 mais passage BHE"
    },
    "trospium": {
        priscus: null, forta: "B", forta_indication: "Hyperactivité vésicale (ne passe pas la BHE)",
        eu7pim: false, beers: false,
        risque_principal: "Constipation, sécheresse buccale (mais PAS de passage BHE)"
    },
    "mirabegron": {
        priscus: null, forta: "B", forta_indication: "Hyperactivité vésicale (agoniste β3, pas ACB)",
        eu7pim: false, beers: false,
        risque_principal: "HTA, tachycardie, IU (rare)"
    },
    "flavoxate": {
        priscus: "PIM", eu7pim: true, beers: true,
        risque_principal: "Anticholinergique, efficacité non démontrée"
    },

    // ========================================================================
    // CARDIOVASCULAIRE
    // ========================================================================
    "digoxine": {
        priscus: "PIM-B", priscus_cond: "> 0.125 mg/j ou sans monitorage",
        priscus_alt: "Bêtabloquant cardiosélectif pour contrôle fréquence",
        forta: "C", forta_indication: "FA (contrôle fréquence en 2ème intention)",
        eu7pim: true, eu7pim_cond: "> 0.125 mg/j", beers: true, beers_cond: "1ère intention FA, > 0.125 mg/j",
        pimcheck: true, pimcheck_detail: "Index thérapeutique étroit, dosage digoxinémie",
        risque_principal: "Intoxication digitalique (IRA, hypoK, interactions), mortalité FA"
    },
    "amiodarone": {
        priscus: null, priscus_cond: "Ambiguë",
        forta: "C", forta_indication: "FA (toxicité thyroïde/poumon/foie/neuro/peau)",
        eu7pim: true, beers: true, beers_cond: "1ère intention FA",
        pimcheck: true, pimcheck_detail: "Thyroïde, poumon, foie, interactions multiples",
        risque_principal: "Thyrotoxicose, fibrose pulmonaire, hépatotoxicité, neuropathie, QTc"
    },
    "dronedarone": {
        priscus: "PIM", priscus_alt: "Bêtabloquant, amiodarone sous surveillance",
        eu7pim: true, pimcheck: true,
        risque_principal: "CI en IC (surmortalité PALLAS), hépatotoxicité"
    },
    "flecainide": {
        priscus: "PIM", priscus_alt: "Bêtabloquant, amiodarone",
        eu7pim: true, pimcheck: true,
        risque_principal: "Proarythmie si cardiopathie structurelle"
    },
    "propafenone": {
        priscus: "PIM-B", priscus_cond: "Au long cours",
        priscus_alt: "Bêtabloquant, amiodarone",
        eu7pim: true, risque_principal: "Proarythmie, bêtablocage"
    },
    "nifedipine": {
        priscus: "PIM-B", priscus_cond: "Forme LI PIM absolu, LP acceptable",
        priscus_alt: "Amlodipine, lercanidipine (LP)",
        forta: "C", forta_indication: "HTA (forme LI à proscrire)",
        eu7pim: true, eu7pim_cond: "Libération immédiate", beers: true,
        risque_principal: "Forme LI : hypotension brutale, ischémie réflexe"
    },
    "methyldopa": {
        priscus: "PIM", priscus_alt: "IEC, ARA2, ICa DHP",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "Sédation, dépression, bradycardie, hépatotoxicité"
    },
    "clonidine": {
        priscus: "PIM", priscus_alt: "IEC, ARA2, ICa",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "Sédation, rebond hypertensif à l'arrêt, bradycardie"
    },
    "moxonidine": {
        priscus: "PIM", priscus_alt: "IEC, ARA2, ICa",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "Sédation, hypotension orthostatique"
    },
    "rilmenidine": {
        priscus: "PIM", priscus_alt: "IEC, ARA2, ICa",
        forta: "D", eu7pim: true,
        risque_principal: "Antihypertenseur central, sédation"
    },
    "doxazosine": {
        priscus: "PIM-B", priscus_cond: "Comme antihypertenseur (OK pour HBP à faible dose)",
        forta: "D", forta_indication: "HTA",
        eu7pim: true, beers: true, beers_cond: "Comme antihypertenseur",
        risque_principal: "Hypotension orthostatique, chutes, incontinence"
    },
    "prazosine": {
        priscus: "PIM", priscus_alt: "IEC, ARA2",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "Hypotension orthostatique sévère"
    },
    "dipyridamole": {
        priscus: "PIM", priscus_alt: "Clopidogrel, aspirine",
        forta: "D", eu7pim: true,
        risque_principal: "Vasodilatation, céphalées, syncope"
    },
    "ticlopidine": {
        priscus: "PIM", priscus_alt: "Clopidogrel",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "Agranulocytose, PTT, hépatotoxicité"
    },
    "prasugrel": {
        priscus: "PIM", priscus_alt: "Clopidogrel, ticagrélor",
        eu7pim: true, beers: true, beers_cond: "> 75 ans",
        risque_principal: "Risque hémorragique majoré chez > 75 ans"
    },

    // ========================================================================
    // ENDOCRINE — Antidiabétiques
    // ========================================================================
    "glibenclamide": {
        priscus: "PIM", priscus_alt: "Gliclazide, metformine, iDPP4",
        forta: "D", eu7pim: true, beers: true, pimcheck: true,
        risque_principal: "Hypoglycémie prolongée (demi-vie longue), surtout si IRC"
    },
    "glimepiride": {
        priscus: "PIM", priscus_alt: "Gliclazide, metformine, iDPP4",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "Hypoglycémie prolongée"
    },
    "gliclazide": {
        priscus: "PIM-B", priscus_cond: "Risque d'hypoglycémie mais demi-vie plus courte",
        forta: "C", forta_indication: "DT2 (si metformine insuffisante, ≤ 60 mg LM)",
        risque_principal: "Hypoglycémie (mais moindre que glibenclamide)"
    },
    "pioglitazone": {
        priscus: "PIM", priscus_alt: "Metformine, iDPP4, iSGLT2",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "IC, fractures, cancer vessie"
    },
    "acarbose": {
        priscus: "PIM", priscus_alt: "iDPP4, metformine",
        forta: "D", eu7pim: true,
        risque_principal: "Flatulences, diarrhée, mauvaise tolérance"
    },
    "metformine": {
        priscus: null, forta: "A", forta_indication: "DT2 — 1er choix (si DFG > 30)",
        risque_principal: "Acidose lactique si DFG < 30, troubles GI"
    },
    "sitagliptine": {
        priscus: null, forta: "A", forta_indication: "DT2 chez âgé (bonne tolérance)",
        risque_principal: "Peu d'EI, adaptation rénale"
    },
    "linagliptine": {
        priscus: null, forta: "A", forta_indication: "DT2 — pas d'adaptation rénale",
        risque_principal: "Très bonne tolérance, pas d'ajustement rénal"
    },
    "empagliflozin": {
        priscus: null, forta: "A", forta_indication: "DT2 + IC ou MRC — bénéfice cardiovasculaire",
        risque_principal: "Infections génitales, déshydratation, acidocétose rare"
    },
    "dapagliflozin": {
        priscus: null, forta: "A", forta_indication: "DT2 + IC ou MRC",
        risque_principal: "Infections génitales, déshydratation"
    },
    "repaglinide": {
        priscus: "PIM-B", priscus_cond: "Hypoglycémie possible (mais demi-vie courte)",
        forta: "C", eu7pim: true,
        risque_principal: "Hypoglycémie (moins que sulfamides)"
    },
    "insuline": {
        priscus: null, forta: "A", forta_indication: "DT2 si nécessaire (schéma simplifié)",
        beers: true, beers_cond: "Sliding scale seule (sans basale) = PIM",
        risque_principal: "Hypoglycémie (cibles assouplies si fragile)"
    },

    // ========================================================================
    // GASTRO — IPP
    // ========================================================================
    "omeprazole": {
        priscus: "PIM-B", priscus_cond: "> 8 semaines sans indication claire",
        priscus_alt: "Demi-dose, anti-H2, arrêt progressif",
        forta: "C", forta_indication: "Gastroprotection (C si > 8 sem sans indication)",
        eu7pim: true, eu7pim_cond: "> 8 semaines",
        beers: true, beers_cond: "> 8 semaines sans indication",
        pimcheck: true, pimcheck_detail: "Réévaluer > 8 sem : fractures, C.diff, hypoMg, néphrite",
        risque_principal: "Long cours : fractures, C. difficile, hypoMg, néphrite interstitielle, B12"
    },
    "esomeprazole": {
        priscus: "PIM-B", priscus_cond: "> 8 semaines sans indication claire",
        priscus_alt: "Demi-dose, anti-H2",
        forta: "C", forta_indication: "Idem oméprazole",
        eu7pim: true, eu7pim_cond: "> 8 semaines", beers: true,
        risque_principal: "Idem oméprazole"
    },
    "lansoprazole": {
        priscus: "PIM-B", priscus_cond: "> 8 semaines",
        eu7pim: true, eu7pim_cond: "> 8 semaines", beers: true,
        risque_principal: "Idem IPP"
    },
    "pantoprazole": {
        priscus: "PIM-B", priscus_cond: "> 8 semaines",
        eu7pim: true, eu7pim_cond: "> 8 semaines", beers: true,
        risque_principal: "Idem IPP"
    },
    "rabeprazole": {
        priscus: "PIM-B", priscus_cond: "> 8 semaines",
        eu7pim: true, eu7pim_cond: "> 8 semaines", beers: true,
        risque_principal: "Idem IPP"
    },

    // ========================================================================
    // GASTRO — Antiémétiques / Prokinétiques
    // ========================================================================
    "metoclopramide": {
        priscus: "PIM", priscus_alt: "Dompéridone (si QTc N), ondansétron",
        forta: "D", eu7pim: true, beers: true, pimcheck: true,
        risque_principal: "Dyskinésie tardive, EPS, syndrome parkinsonien"
    },
    "domperidone": {
        priscus: "PIM-B", priscus_cond: "> 30 mg/j ou > 1 semaine",
        priscus_alt: "Ondansétron",
        eu7pim: true, pimcheck: true, pimcheck_detail: "QTc, max 30 mg/j, max 1 semaine",
        risque_principal: "Allongement QTc, mort subite"
    },
    "metopimazine": {
        priscus: "PIM", eu7pim: true,
        risque_principal: "Phénothiazine, QTc, EPS"
    },

    // ========================================================================
    // AINS — Classification détaillée
    // ========================================================================
    "ibuprofene": {
        priscus: "PIM-B", priscus_cond: "> 1200 mg/j ou > 7 jours sans IPP",
        priscus_alt: "Paracétamol, AINS topiques",
        forta: "C", forta_indication: "Douleur (courte durée + IPP)",
        eu7pim: true, eu7pim_cond: "Long cours", beers: true,
        risque_principal: "Rénal, GI, cardiovasculaire"
    },
    "naproxene": {
        priscus: "PIM-B", priscus_cond: "> 500 mg/j ou > 7 jours sans IPP",
        forta: "C", eu7pim: true, beers: true,
        risque_principal: "GI (meilleur profil CV que autres AINS mais GI)"
    },
    "diclofenac": {
        priscus: "PIM-B", priscus_cond: "> 75 mg/j ou > 7 jours sans IPP",
        forta: "D", forta_indication: "Risque CV le plus élevé des AINS non sélectifs",
        eu7pim: true, beers: true, pimcheck: true,
        risque_principal: "Risque cardiovasculaire élevé, rénal, GI"
    },
    "piroxicam": {
        priscus: "PIM", priscus_alt: "Ibuprofène courte durée + IPP",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "Demi-vie > 50h, accumulation, GI++"
    },
    "meloxicam": {
        priscus: "PIM-B", priscus_cond: "Dose minimale, courte durée",
        forta: "C", eu7pim: true,
        risque_principal: "Rénal, GI, cardiovasculaire"
    },
    "ketoprofene": {
        priscus: "PIM-B", priscus_cond: "> 7 jours sans IPP",
        eu7pim: true, beers: true,
        risque_principal: "GI, rénal, photosensibilité"
    },
    "celecoxib": {
        priscus: "PIM-B", priscus_cond: "> 200 mg/j ou > 7 jours",
        priscus_alt: "Paracétamol, topiques",
        forta: "C", eu7pim: true, beers: true,
        risque_principal: "Risque cardiovasculaire, moins GI mais pas nul"
    },
    "etoricoxib": {
        priscus: "PIM-B", priscus_cond: "> 60 mg/j",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "HTA, risque CV, rétention hydrosodée"
    },
    "indometacine": {
        priscus: "PIM", priscus_alt: "Paracétamol, colchicine (goutte)",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "Effets centraux fréquents (céphalées, vertiges), GI, rénal"
    },

    // ========================================================================
    // MUSCULOSQUELETTIQUE
    // ========================================================================
    "thiocolchicoside": {
        priscus: "PIM", priscus_alt: "Kinésithérapie, paracétamol",
        eu7pim: true, beers: true, beers_cond: "Myorelaxant",
        risque_principal: "Sédation, convulsions, peu de preuves d'efficacité"
    },
    "methocarbamol": {
        priscus: "PIM", priscus_alt: "Kinésithérapie",
        eu7pim: true, beers: true,
        risque_principal: "Sédation, anticholinergique"
    },
    "baclofene": {
        priscus: "PIM-B", priscus_cond: "> 30 mg/j ou dose non réduite si IRC",
        beers: true, risque_principal: "Sédation, syndrome de sevrage si arrêt brutal, confusion"
    },
    "tizanidine": {
        priscus: "PIM", priscus_alt: "Baclofène faible dose si nécessaire",
        eu7pim: true, beers: true,
        risque_principal: "Sédation, hypotension, hépatotoxicité, QTc"
    },

    // ========================================================================
    // ANTALGIQUES OPIOÏDES — Classification FORTA/PRISCUS
    // ========================================================================
    "tramadol": {
        priscus: "PIM-B", priscus_cond: "> 150 mg/j ou sans adaptation rénale",
        forta: "C", forta_indication: "Douleur modérée",
        eu7pim: true, beers: true, beers_cond: "Risque de convulsions, syndrome sérotoninergique",
        pimcheck: true, pimcheck_detail: "Convulsions, SIADH, interactions",
        risque_principal: "Convulsions, SIADH, syndrome sérotoninergique, nausées"
    },
    "codeine": {
        priscus: "PIM-B", priscus_cond: "Métaboliseurs ultra-rapides CYP2D6",
        forta: "C", eu7pim: true,
        risque_principal: "Constipation, sédation, variabilité CYP2D6"
    },
    "morphine": {
        priscus: null, forta: "A", forta_indication: "Douleur sévère (opioïde de référence)",
        risque_principal: "Accumulation métabolite M6G si IRC → préférer oxycodone"
    },
    "oxycodone": {
        priscus: null, forta: "A", forta_indication: "Douleur sévère (pas de métabolites actifs rénaux)",
        risque_principal: "Constipation, sédation"
    },
    "fentanyl": {
        priscus: null, forta: "A", forta_indication: "Douleur sévère transdermique",
        risque_principal: "Dépression respiratoire, accumulation si fièvre/cachexi"
    },
    "buprenorphine": {
        priscus: null, forta: "A", forta_indication: "Douleur sévère (effet plafond, sûr en IRC)",
        risque_principal: "Nausées, constipation (mais profil sécurité favorable)"
    },
    "pethidine": {
        priscus: "PIM", priscus_alt: "Morphine, oxycodone",
        forta: "D", eu7pim: true, beers: true,
        risque_principal: "PIM absolu : métabolite neurotoxique (norpéthidine), convulsions"
    },

    // ========================================================================
    // DIVERS
    // ========================================================================
    "theophylline": {
        priscus: "PIM-B", priscus_cond: "Index thérapeutique étroit, interactions multiples",
        forta: "D", forta_indication: "BPCO (alternatives plus sûres)",
        eu7pim: true, beers: true,
        risque_principal: "Index thérapeutique étroit, arythmies, convulsions, interactions"
    },
    "nitrofurantoine": {
        priscus: null, priscus_cond: "Ambiguë",
        forta: "C", forta_indication: "IU basse (OK si DFG > 45)",
        beers: true, beers_cond: "ClCr < 30 ou long cours (neuropathie, fibrose pulmonaire)",
        risque_principal: "Neuropathie, fibrose pulmonaire si long cours"
    },
    "colchicine": {
        priscus: null, priscus_cond: "Ambiguë",
        forta: "C", eu7pim: true, eu7pim_cond: "CI si DFG < 10",
        risque_principal: "Index thérapeutique étroit, diarrhée, myopathie si IRC"
    },
    "spironolactone": {
        priscus: "PIM-B", priscus_cond: "> 25 mg/j sans monitorage K+",
        forta: "A", forta_indication: "IC (ARM à dose ≤ 25 mg avec surveillance K+)",
        pimcheck: true, pimcheck_detail: "Surveillance K+ obligatoire",
        risque_principal: "Hyperkaliémie, gynécomastie"
    },
    "furosemide": {
        priscus: null, forta: "A", forta_indication: "IC congestive",
        pimcheck: true, pimcheck_detail: "Surveillance ionogramme, DFG",
        risque_principal: "Déshydratation, hypoK, hypoNa, hyperuricémie"
    },
    "alendronate": {
        priscus: null, forta: "A", forta_indication: "Ostéoporose (1er choix)",
        risque_principal: "Œsophagite (prise debout), ostéonécrose mâchoire (rare, long cours)"
    },
    "denosumab": {
        priscus: null, forta: "A", forta_indication: "Ostéoporose (si CI bisphosphonates ou IRC)",
        risque_principal: "Hypocalcémie, rebond fracturaire à l'arrêt"
    },
    "allopurinol": {
        priscus: null, forta: "A", forta_indication: "Goutte (titration progressive)",
        risque_principal: "DRESS syndrome (titration lente 100 mg → dose cible)"
    },
    "meprobamate": {
        priscus: "PIM", forta: "D", eu7pim: true, beers: true,
        risque_principal: "PIM absolu : dépendance, toxicité, surdosage"
    },
    "pentoxifylline": {
        priscus: "PIM", priscus_alt: "Exercice physique, revascularisation",
        forta: "D", eu7pim: true,
        risque_principal: "Efficacité non prouvée en AOMI, vertiges, nausées"
    }
};

// ============================================================================
// 🔍 RÈGLES ADDITIONNELLES CONDITIONNELLES (PIM-Check / REMEDIES / EU7-PIM)
// ============================================================================

const RECOS_SUPPLEMENT = [

    // PIM-Check — Règles de co-prescription et monitoring
    {
        id: "SUP_PIMC_01", sources: ["PIM_CHECK"],
        titre: "Corticoïde systémique > 3 mois sans bilan ostéoporose",
        message: "PIM-Check : Corticothérapie systémique > 3 mois sans évaluation du risque fracturaire ni traitement préventif (vitamine D + calcium + bisphosphonate si T-score ≤ -1.5).",
        severite: "warning",
        condition: {
            med_keys: ["corticoide", "prednisone", "prednisolone", "methylprednisolone", "dexamethasone"],
            med_absent: ["alendronate", "risedronate", "acide zoledronique", "denosumab", "cholecalciferol", "vitamine d"],
            // Désarmée si la corticothérapie est explicitement de durée courte (< 1 mois).
            contexte_clinique_absent: ["cortico_duree_breve"]
        }
    },
    {
        id: "SUP_PIMC_02", sources: ["PIM_CHECK"],
        titre: "Diurétique sans ionogramme de surveillance",
        message: "PIM-Check : tout diurétique au long cours impose une surveillance ionique (K+, Na+, créatinine). En pratique gériatrique : ionogramme au moins tous les 6 mois, et après toute majoration de dose ou épisode aigu (l'intervalle relève de la bonne pratique, non d'un seuil PIM-Check chiffré).",
        severite: "warning",
        condition: {
            med_keys: ["diuretique", "furosemide", "bumetanide", "hydrochlorothiazide", "indapamide", "spironolactone"],
            // Désarmée si un ionogramme récent (ou la K+) est attesté normal.
            contexte_clinique_absent: ["iono_recent_ok", "k_recent_ok"]
        }
    },
    {
        id: "SUP_PIMC_03", sources: ["PIM_CHECK"],
        titre: "Lithium sans monitorage régulier",
        message: "PIM-Check : Lithium nécessite monitorage régulier : lithiémie, créatinine/DFG, TSH, calcémie tous les 3-6 mois.",
        severite: "warning",
        condition: {
            med_keys: ["lithium"],
            // Désarmée si lithémie récente attestée dans la cible.
            contexte_clinique_absent: ["lithium_recent_ok"]
        }
    },
    {
        id: "SUP_PIMC_04", sources: ["PIM_CHECK"],
        titre: "Méthotrexate sans supplémentation en acide folique",
        message: "PIM-Check : Méthotrexate sans acide folique co-prescrit — risque de toxicité hématologique et mucite.",
        severite: "danger",
        condition: {
            med_keys: ["methotrexate"], med_absent: ["acide folique", "folinate"],
            // Idem IN_H09 : consigne propre au schéma hebdomadaire à faible dose.
            contexte_clinique_absent: ["mtx_haute_dose"]
        },
        alternatives: "Acide folique 5 mg/sem (24-48 h après le MTX) ou acide folinique 5-10 mg/sem si MTX ≥ 15 mg/sem (BSR/NICE 2017)."
    },
    {
        // ── Hypoalbuminémie et médicaments fortement liés ──────────────────────
        // Quand l'albuminémie chute, la fraction LIBRE d'un médicament fortement lié
        // augmente : la concentration TOTALE, celle que rend le laboratoire, peut rester
        // normale alors que la forme active est élevée. Démontré pour le valproate —
        // la concentration libre corrèle aux symptômes neurologiques indésirables
        // (r = 0,384 ; p = 0,013) là où la totale ne corrèle pas (r = 0,187 ; p = 0,241),
        // aire sous la courbe 0,776 contre 0,642 (Doré M. et al., Pharmacotherapy 2017 ;
        // DOI 10.1002/phar.1965).
        //
        // LISTE VOLONTAIREMENT CURÉE, pas « tout médicament ≥ 90 % ». La base en compte
        // 177 : les alerter tous noierait le lecteur, et pour la plupart aucune
        // conséquence clinique de l'hypoalbuminémie n'est documentée. Ne figurent ici que
        // les molécules pour lesquelles elle l'est.
        //
        // AUCUN FACTEUR DE CORRECTION N'EST PROPOSÉ, et c'est délibéré : les fractions
        // libres observées vont de 22 à 83 % sans relation nette au poids, à l'âge, à la
        // créatinine ni à la dose, et il n'existe pas de recommandation consensuelle
        // d'adaptation posologique (VandenBerg A. et al., Ment Health Clin 2018 ;
        // DOI 10.9740/mhc.2017.01.013). On alerte et on oriente vers le dosage libre —
        // on ne calcule pas une correction que la littérature ne soutient pas.
        //
        // Déclenchée sur l'ALBUMINÉMIE SEULE, sans exiger d'hépatopathie déclarée : une
        // albuminémie basse abaisse la liaison quelle qu'en soit la cause — inflammation,
        // dénutrition, syndrome néphrotique, cirrhose.
        id: "SUP_ALB_01", sources: ["Pharmacovigilance"],
        titre: "Hypoalbuminémie et médicament fortement lié aux protéines",
        message: "Albuminémie basse : pour un médicament fortement lié à l'albumine, la fraction LIBRE — la seule active — augmente alors que la concentration TOTALE rendue par le laboratoire peut rester normale, voire basse. Un dosage \u00ab dans la cible \u00bb n'exclut donc pas un surdosage. Surveiller les signes cliniques de surdosage plutôt que le seul chiffre, et demander la concentration LIBRE quand le laboratoire la propose (valproate, phénytoïne). Aucun facteur de correction n'est proposé ici : les fractions libres observées varient trop d'un patient à l'autre pour qu'un calcul soit défendable.",
        severite: "warning",
        condition: {
            bio_strict: true,
            med_keys: ["valproate", "divalproate", "phenytoine", "ceftriaxone", "avk",
                       "sulfamide_hypoglycemiant", "ains"],
            bio: { "BIO_035": { op: "<", val: 30 } }
        },
        alternatives: "Corriger d'abord la cause de l'hypoalbuminémie quand elle est réversible. Pour le valproate et la phénytoïne, préférer le dosage de la fraction libre à l'ajustement sur la concentration totale."
    },
    {
        // La terbinafine orale est une cure de trois mois, souvent pour une onychomycose
        // asymptomatique. Deux garde-fous que le RCP pose et que le sujet âgé rencontre
        // constamment : la fonction rénale et le foie.
        id: "SUP_TERB_01", sources: ["ANSM"],
        titre: "Terbinafine orale et fonction rénale — usage non recommandé sous 50 ml/min",
        message: "Le RCP de la terbinafine indique que la clairance du produit est réduite d'environ moitié en dessous de 50 ml/min et que son usage n'y a pas été suffisamment étudié : il n'est pas recommandé. Chez ce patient, le débit de filtration estimé est en dessous de ce seuil. Réévaluer l'indication — une onychomycose des orteils asymptomatique ne justifie pas une cure de trois mois — et discuter un traitement local (amorolfine, ciclopirox) ou l'abstention.",
        severite: "warning",
        condition: {
            med_keys: ["terbinafine"],
            bio: { "BIO_004": { op: "<", val: 50 } },
            // La crème n'est pas absorbée : la question rénale ne se pose pas.
            contexte_clinique_absent: ["terbinafine_topique"]
        },
        alternatives: "Traitement local (amorolfine, ciclopirox) ; confirmer le dermatophyte par prélèvement mycologique avant toute cure orale."
    },
    {
        id: "SUP_TERB_02", sources: ["ANSM"],
        titre: "Terbinafine orale — surveillance hépatique et signes d'alerte",
        message: "La terbinafine orale expose à une hépatite idiosyncrasique, qui peut survenir sans hépatopathie préalable, et à des toxidermies graves. Contrôler les transaminases avant la cure puis à quatre à six semaines. Informer le patient et l'équipe : tout ictère, urines foncées, nausées persistantes ou éruption étendue impose l'arrêt immédiat. Surveiller aussi le poids — la perte du goût, fréquente et parfois prolongée après l'arrêt, fait manger moins.",
        severite: "warning",
        condition: {
            med_keys: ["terbinafine"],
            contexte_clinique_absent: ["terbinafine_topique"]
        }
    },
    {
        // Benzodiazépine/Z + opioïde à dose élevée ou sur terrain respiratoire (5.40).
        id: "SUP_BZD_OPIO_01", sources: ["FDA", "CDC"],
        titre: "Benzodiazépine et opioïde à dose élevée ou sur terrain respiratoire — dépression respiratoire",
        message: "Association benzodiazépine (ou hypnotique Z) + opioïde avec équivalent diazépam > 20 mg/j, équivalent morphine ≥ 50 mg/j, ou BPCO / apnées du sommeil. Sous opioïde, le risque de décès par surdose est ×2,34 entre 20 et 30 mg/j d'équivalent diazépam et ×3,06 au-delà de 40 mg/j (Park, BMJ 2015) ; ×2,95 entre 50 et 100 mg/j d'équivalent morphine sous benzodiazépine. Réduire l'un des deux (décroissance progressive de la benzodiazépine), surveiller vigilance et respiration ; naloxone à disposition de l'entourage.",
        severite: "danger",
        condition: { med_keys: ["benzodiazepine", "zolpidem", "zopiclone"], med_keys_2: ["opioide"], contexte_clinique: ["bzd_opioide_dose_elevee"] },
        alternatives: "Décroissance de la benzodiazépine ; dose minimale d'opioïde."
    },
    {
            id: "SUP_OPIO_01",
            sources: ["STOPP3"],
            severite: "info",
            titre: "Opioïde fort : intensité de la douleur non précisée",
            message: "L'intensité de la douleur qui motive l'opioïde fort n'est pas déclarée. STOPP v3 L1 ne le reproche qu'en première intention d'une douleur légère : préciser l'intensité sur la ligne du médicament (✎), et la réévaluer (EN, Algoplus).",
            condition: {
                med_keys: ["morphine", "oxycodone", "fentanyl", "buprenorphine", "methadone", "pethidine"],
                comorbs_absent: ["PAT_020", "PAT_030"],
                contexte_clinique_absent: ["douleur_legere", "douleur_moderee", "douleur_severe"]
            },
            alternatives: ""
        },
        {
            id: "SUP_TCA_01",
            sources: ["STOPP3", "BEERS"],
            severite: "danger",
            titre: "Antidépresseur tricyclique + HBP / rétention urinaire ou constipation chronique",
            message: "Antidépresseur tricyclique chez un patient porteur d'une HBP symptomatique, d'un antécédent de rétention urinaire ou d'une constipation chronique : l'effet anticholinergique expose à la rétention aiguë et au fécalome (STOPP v3 D1, Beers 2023).",
            condition: {
                med_keys: ["antidepresseur tricyclique", "amitriptyline", "clomipramine", "imipramine", "doxepine", "nortriptyline", "trimipramine", "maprotiline", "amoxapine", "dosulepine"],
                contexte_clinique_any: ["hbp", "constipation_chronique"]
            },
            alternatives: "ISRS (sertraline, escitalopram) ou mirtazapine"
        },
        {
            id: "SUP_INC_01",
            sources: ["BEERS"],
            severite: "warning",
            titre: "Alpha-bloquant non sélectif chez une femme incontinente",
            message: "Doxazosine, prazosine ou térazosine chez une femme atteinte d'incontinence urinaire : aggravation de l'incontinence — à éviter (Beers 2023, interactions médicament-maladie). L'œstrogène systémique, que Beers cite aussi, est porté par une règle dédiée.",
            condition: {
                sexe: "F",
                med_keys: ["doxazosine", "prazosine", "terazosine"],
                // Par la pathologie (case ou liste) : la contre-indication « Prudence
                // incontinence » de la même molécule est alors absorbée sous cette carte.
                comorbs: ["PAT_039"]
            },
            alternatives: "Autre antihypertenseur selon le terrain (IEC/ARA2, inhibiteur calcique)"
        },
        {
            id: "SUP_BIP_01",
            sources: ["CANMAT"],
            severite: "warning",
            titre: "Antidépresseur sans thymorégulateur dans un trouble bipolaire",
            message: "Antidépresseur prescrit sans thymorégulateur ni antipsychotique à visée thymique chez un patient bipolaire : risque de virage maniaque ou mixte et d'accélération des cycles. Dans le trouble bipolaire de type I, l'antidépresseur en monothérapie n'est pas recommandé (CANMAT/ISBD 2018) ; dans le type II, il peut se discuter en seconde ligne (sertraline, venlafaxine), sous surveillance.",
            condition: {
                med_keys: ["antidepresseur", "isrs", "irsn", "mirtazapine", "mianserine", "venlafaxine", "duloxetine", "antidepresseur tricyclique", "agomelatine", "vortioxetine"],
                med_absent: ["lithium", "valproate", "divalproate", "valpromide", "lamotrigine", "carbamazepine", "quetiapine", "olanzapine", "aripiprazole", "risperidone"],
                contexte_clinique: ["trouble_bipolaire"]
            },
            alternatives: "Associer un thymorégulateur (lithium, valproate, lamotrigine) ou un antipsychotique validé dans la dépression bipolaire (quétiapine)"
        },
        {
        // Maladie aiguë / sepsis : médicaments à suspendre temporairement (« sick day rules »).
        // EV_N07 porte déjà AINS, aminosides, IEC/ARA2 ; restaient la metformine (acidose
        // lactique — RCP : déshydratation, infection grave, choc), les iSGLT2 (acidocétose
        // euglycémique — ANSM), les diurétiques et les sulfamides hypoglycémiants.
        id: "SUP_SEPSIS_01", sources: ["ANSM"],
        titre: "Maladie aiguë : médicaments à suspendre temporairement",
        message: "Sepsis ou maladie aiguë déclarée : suspendre temporairement la metformine (acidose lactique — RCP : déshydratation, infection grave, choc ; doser les lactates), l'inhibiteur du SGLT2 (acidocétose, y compris à glycémie normale — ANSM), et discuter les diurétiques (déshydratation, insuffisance rénale aiguë) et les sulfamides hypoglycémiants (hypoglycémie si les apports chutent). Reprise à la guérison, fonction rénale contrôlée.",
        severite: "warning",
        condition: { contexte_clinique: ["sepsis"], med_keys: ["metformine", "isglt2", "dapagliflozin", "empagliflozin", "canagliflozin", "ertugliflozin", "diuretique", "gliclazide", "glimepiride", "glibenclamide"] },
        alternatives: "Insuline transitoire si nécessaire ; reprise progressive après la phase aiguë."
    },
    {
        // Paracétamol dans l'hépatopathie : une posologie, pas une éviction (audit 5.30).
        id: "SUP_FOIE_01", sources: ["BASL"],
        titre: "Paracétamol et hépatopathie : plafonner la dose, sans l'arrêter",
        message: "Dans l'hépatopathie chronique et la cirrhose, le paracétamol reste l'antalgique de référence (les AINS y sont contre-indiqués). Le plafonner : 2 à 3 g/j selon la sévérité, 2 g/j en cas de cirrhose décompensée, d'alcoolisation active, de dénutrition ou de faible poids (position BASL 2022 ; revues de pratique).",
        severite: "info",
        condition: { med_keys: ["paracetamol"], comorbs: ["PAT_034"] },
        alternatives: "Paracétamol ≤ 2 g/j si cirrhose décompensée ; éviter AINS."
    },
    {
        // Gabapentinoïde + opioïde : orange par défaut (fiches) ; rouge quand les doses
        // déclarées sont élevées — le sur-risque mesuré est dose-dépendant.
        id: "SUP_GABA_03", sources: ["FDA", "CDC"],
        titre: "Gabapentinoïde et opioïde à dose élevée — dépression respiratoire",
        message: "Association gabapentinoïde + opioïde à dose élevée (équivalent morphine orale ≥ 50 mg/j, gabapentine ≥ 900 mg/j ou prégabaline > 300 mg/j). Le sur-risque de décès lié aux opioïdes est dose-dépendant : gabapentine aOR 1,56-1,58 au-delà de 900 mg/j, non significatif en dessous (Gomes, PLoS Med 2017) ; prégabaline aOR 2,51 à forte dose contre 1,52 à dose faible ou modérée (Gomes, Ann Intern Med 2018). Réduire la dose de l'un des deux, titrer lentement, adapter le gabapentinoïde au DFG, surveiller vigilance et respiration. Équivalents détaillés dans l'onglet Scores.",
        severite: "danger",
        condition: { med_keys: ["pregabaline", "gabapentine"], med_keys_2: ["opioide"], contexte_clinique: ["gaba_opioide_dose_elevee"] },
        alternatives: "Doses minimales efficaces ; réévaluer la nécessité de l'opioïde ou du gabapentinoïde."
    },
    {
        // Asplénie sans antibioprophylaxie : à DISCUTER (info), pas une omission certaine —
        // la prophylaxie peut s'arrêter après 2 ans sans infection grave ni immunodépression.
        id: "SUP_ASPL_01", sources: ["HCSP", "SPILF"],
        titre: "Asplénie : antibioprophylaxie par pénicilline V à discuter",
        message: "Asplénie déclarée sans pénicilline V. Recommandation HCSP : pénicilline V 1 MUI x 2/j au moins 2 ans après la splénectomie, au-delà en cas d'infection grave antérieure ou d'immunodépression. Vérifier les vaccinations (pneumocoque, méningocoques ACWY et B, Haemophilus, grippe — onglet Vaccination) et que le patient sait que toute fièvre est une urgence.",
        severite: "info",
        condition: { comorbs: ["PAT_070"], med_absent: ["phenoxymethylpenicilline", "amoxicilline"] },
        alternatives: "Pénicilline V (Oracilline) 1 MUI x 2/j ; macrolide si allergie aux bêtalactamines."
    },
    {
        // TCSP (PAT_050, case chkTcsp) : lu par aucune règle jusqu'en 5.70. Les
        // antidépresseurs sérotoninergiques et tricycliques peuvent induire ou aggraver un
        // TCSP ; l'AASM 2023 distingue le TCSP isolé, secondaire et médicamenteux, toutes ses
        // recommandations sont conditionnelles. Texte intégral NON relu (abstract et
        // communiqué seulement) : informatif, la réévaluation est proposée, pas imposée.
        id: "SUP_TCSP_01", sources: ["AASM_RBD"],
        titre: "TCSP sous antidépresseur : rôle aggravant à envisager",
        message: "Trouble du comportement en sommeil paradoxal déclaré chez un patient sous antidépresseur sérotoninergique ou tricyclique, classes connues pour induire ou aggraver le TCSP. Rechercher la chronologie (TCSP apparu ou aggravé après l'introduction) et discuter la réévaluation de l'antidépresseur si l'indication le permet. Un TCSP isolé est aussi un marqueur prodromique de synucléinopathie (maladie de Parkinson, maladie à corps de Lewy) : suivi neurologique, et prudence avec les neuroleptiques.",
        severite: "info",
        condition: { comorbs: ["PAT_050"], med_keys: ["isrs", "irsn", "antidepresseur tricyclique", "mirtazapine"] },
        alternatives: "Sécuriser l'environnement de sommeil ; mélatonine à libération immédiate en première intention chez le sujet âgé, le clonazépam exposant aux chutes et à la confusion."
    },
    {
        // Anticholinestérasique dans la DLFT (lot 5 de l'audit, 5.84). BAP 2017 : inefficaces dans
        // la DLFT, à éviter (agitation) — recommandation lue par source secondaire. Revue de Kaye
        // 2010 : résultats inconstants, désinhibition et compulsions aggravées sous donépézil,
        // galantamine inefficace dans la forme comportementale (essai contre placebo, 34 patients).
        id: "SUP_DLFT_01", sources: ["BAP_DEMENCE"],
        titre: "Anticholinestérasique dans une DLFT : inefficace, aggravation comportementale possible",
        message: "Les inhibiteurs de l'acétylcholinestérase (donépézil, rivastigmine, galantamine) n'ont pas montré d'efficacité dans la dégénérescence lobaire fronto-temporale, où le déficit n'est pas cholinergique ; la British Association for Psychopharmacology (2017) recommande de les éviter. Des aggravations comportementales (désinhibition, compulsions, agitation) sont rapportées sous donépézil. Vérifier le diagnostic (une maladie d'Alzheimer à présentation frontale en relève), puis discuter l'arrêt.",
        severite: "warning",
        condition: { comorbs: ["PAT_013"], med_keys: ["donepezil", "rivastigmine", "galantamine"] },
        alternatives: "Troubles du comportement de la DLFT : approches non médicamenteuses en premier ; un ISRS (ou la trazodone) est l'option médicamenteuse la plus étudiée."
    },
    {
        // Dépression d'un trouble neurocognitif : SFGG/FCM/SF3PA 2024 (SPC), p. 44-45, lu au
        // texte intégral — « les antidépresseurs à choisir en première intention […] sont la
        // sertraline […] et la mirtazapine […]. Les autres antidépresseurs, ISRS ou IRSNa sont
        // possibles en cas de résistance au traitement de première ligne, comme la venlafaxine » ;
        // tableau : 2e intention duloxétine, venlafaxine LP, vortioxétine. La vortioxétine n'a pas
        // montré d'efficacité contre placebo dans la dépression de la MA (essai en double aveugle).
        // Informative : un choix de ligne, pas un risque. La ligne se déclare (5.87).
        id: "SUP_AD_TNC_01", sources: ["SFGG_FCM_SF3PA_2024_SPC"],
        titre: "IRSN ou vortioxétine dans la dépression d'un trouble neurocognitif : 2e intention (ou ligne non précisée)",
        message: "SFGG/FCM/SF3PA 2024 : dans la dépression d'un trouble neurocognitif, la 1ère intention est la sertraline (anhédonie, tristesse) ou la mirtazapine (anxiété, insomnie) ; les IRSN (venlafaxine, duloxétine) et la vortioxétine sont proposés en 2e intention, en cas de résistance au traitement de 1ère ligne. La vortioxétine n'a pas montré d'efficacité contre placebo dans la dépression de la maladie d'Alzheimer (essai en double aveugle). Préciser (✎) la ligne si un traitement de 1ère intention a déjà été essayé.",
        severite: "info",
        condition: {
            med_keys: ["venlafaxine", "desvenlafaxine", "duloxetine", "vortioxetine"],
            comorbs: ["PAT_032"],
            comorbs_any: ["PAT_010", "PAT_011", "PAT_012", "PAT_013", "PAT_014", "PAT_041", "PAT_042"],
            contexte_clinique_absent: ["antidepresseur_apres_echec"]
        },
        alternatives: "Sertraline 50-200 mg/j ou mirtazapine 15-45 mg/j en 1ère intention."
    },
    {
        // Hors trouble neurocognitif : consensus SFGG/SF3PA/SFPC 2026 (Houix, Eur Psychiatry
        // 2026;69:e72), lu au texte intégral — item 11 (ISRS, sertraline, en 1ère intention),
        // item 12 (mirtazapine en 1ère intention possible), item 13 (« en cas d'échec d'un ISRS
        // ou de la mirtazapine […] je prescris un IRSN »), item 47 (vortioxétine en 2e ou 3e
        // ligne). Complément exact de SUP_AD_TNC_01 : une seule des deux sort (5.88).
        id: "SUP_AD_LIGNE_01", sources: ["SFGG_SF3PA_SFPC_2026"],
        titre: "IRSN ou vortioxétine dans la dépression du sujet âgé : 2e intention (ou ligne non précisée)",
        message: "Consensus SFGG/SF3PA/SFPC 2026 : la 1ère intention est un ISRS, de préférence la sertraline (item 11), ou la mirtazapine si un effet orexigène ou une action rapide sur l'insomnie est recherché (item 12). Un IRSN se prescrit en cas d'échec d'un ISRS ou de la mirtazapine, en l'absence d'HTA mal contrôlée (item 13) ; la vortioxétine en 2e ou 3e ligne, faute d'études suffisantes chez le sujet âgé (item 47). Préciser (✎) la ligne si un traitement de 1ère intention a déjà été essayé.",
        severite: "info",
        condition: {
            med_keys: ["venlafaxine", "desvenlafaxine", "duloxetine", "milnacipran", "vortioxetine"],
            comorbs: ["PAT_032"],
            comorbs_absent: ["PAT_010", "PAT_011", "PAT_012", "PAT_013", "PAT_014", "PAT_041", "PAT_042"],
            contexte_clinique_absent: ["antidepresseur_apres_echec"]
        },
        alternatives: "Sertraline 25 mg/j puis 50-200 mg/j (item 11) ou mirtazapine 15-45 mg/j (item 12)."
    },
    {
        // Item 13 du consensus 2026 : IRSN « en l'absence d'HTA mal contrôlée (contre-indication
        // des IRSN) » ; item 28 : HTA contrôlée → prudence au-delà de 150 mg/j de venlafaxine,
        // TA à chaque palier. Terrain vérifié : hta_non_controlee (case, ou PAS mesurée ≥ 160).
        id: "SUP_IRSN_HTA_01", sources: ["SFGG_SF3PA_SFPC_2026"],
        titre: "IRSN et HTA non contrôlée",
        message: "Consensus SFGG/SF3PA/SFPC 2026 (item 13) : l'HTA mal contrôlée est une contre-indication des IRSN, qui élèvent la pression artérielle de façon dose-dépendante. Une fois l'HTA contrôlée, prudence au-delà de 150 mg/j de venlafaxine et mesure de la TA à chaque augmentation de dose (item 28).",
        severite: "warning",
        condition: {
            med_keys: ["venlafaxine", "desvenlafaxine", "duloxetine", "milnacipran"],
            contexte_clinique: ["hta_non_controlee"]
        },
        alternatives: "En cas d'HTA, préférer un ISRS (sertraline) ou la mirtazapine (item 26)."
    },
    {
        // Fébuxostat et maladie cardiovasculaire : ACR 2020, recommandation 22 (conditionnelle,
        // certitude modérée) — « switching to an alternative ULT agent » chez le patient sous
        // fébuxostat avec antécédent cardiovasculaire ou nouvel événement (essai CARES). 5.86.
        id: "SUP_FEBU_01", sources: ["ACR_GOUT"],
        titre: "Fébuxostat chez un patient aux antécédents cardiovasculaires",
        message: "ACR 2020 (recommandation 22, conditionnelle) : sous fébuxostat, en cas d'antécédent cardiovasculaire ou de nouvel événement cardiovasculaire, passer à un autre hypo-uricémiant si possible — surmortalité cardiovasculaire et toutes causes observée dans l'essai CARES. L'allopurinol, débuté à faible dose (≤ 100 mg/j, moins en cas de MRC stade ≥ 3) puis titré jusqu'à la cible d'uricémie, est l'alternative habituelle.",
        severite: "warning",
        condition: { med_keys: ["febuxostat"], comorbs_any: ["PAT_002", "PAT_003", "PAT_004", "PAT_007", "PAT_008"] },
        alternatives: "Allopurinol à faible dose puis titration (≤ 100 mg/j au départ, moins si DFG < 60)."
    },
    {
        // Fébuxostat en 1ère intention : ACR 2020, recommandation 10 (forte, certitude modérée)
        // — allopurinol préféré à tout autre hypo-uricémiant en 1ère intention, MRC stade ≥ 3
        // comprise. La ligne se déclare (✎) : après échec ou intolérance de l'allopurinol, le
        // fébuxostat est à sa place. Se tait quand SUP_FEBU_01 parle (une carte). 5.86.
        id: "SUP_FEBU_02", sources: ["ACR_GOUT"],
        titre: "Fébuxostat en 1ère intention (ou ligne non précisée) : l'allopurinol est préféré",
        message: "ACR 2020 (recommandation 10, forte) : l'allopurinol est l'hypo-uricémiant de première intention, y compris en cas de maladie rénale chronique de stade ≥ 3, à débuter à faible dose (≤ 100 mg/j, moins en cas de MRC) puis à titrer jusqu'à la cible. Le fébuxostat reste l'option après échec ou intolérance de l'allopurinol — à préciser (✎) sur sa ligne.",
        severite: "info",
        condition: {
            med_keys: ["febuxostat"],
            comorbs_absent: ["PAT_002", "PAT_003", "PAT_004", "PAT_007", "PAT_008"],
            contexte_clinique_absent: ["febuxostat_apres_echec"]
        },
        alternatives: "Allopurinol à faible dose puis titration jusqu'à la cible d'uricémie."
    },
    {
        // Fluoroquinolone : EMA 2018 (art. 31). Dans la cystite simple, l'exacerbation de BPCO,
        // la rhinosinusite et l'otite aiguës, « should be used only when it is considered
        // inappropriate to use other antibacterial agents that are commonly recommended » ;
        // jamais dans une infection bénigne ou non bactérienne. Risque tendineux majoré chez le
        // sujet âgé, l'insuffisant rénal, le transplanté, sous corticoïde. La ligne se déclare :
        // après échec, intolérance ou allergie (arbitrage du prescripteur, 5.90), la règle se tait.
        // Prégabaline dans le TAG : NICE CG113 (lu par source secondaire) — sertraline d'abord,
        // puis un autre ISRS ou un IRSN si inefficace, prégabaline « if the person cannot
        // tolerate SSRIs or SNRIs ». Sujet âgé : MHRA, dépression respiratoire > 65 ans. 5.93.
        id: "SUP_GABA_TAG_01", sources: ["NICE_GAD"],
        titre: "Prégabaline dans le TAG en 1ère intention (ou ligne non précisée) : réservée à l'intolérance des ISRS et IRSN",
        message: "NICE CG113 : dans le trouble anxieux généralisé, la sertraline est proposée d'abord, puis un autre ISRS ou un IRSN si elle est inefficace ; la prégabaline vient si le patient ne tolère ni les ISRS ni les IRSN. Chez le sujet âgé : sédation, vertiges, chutes, et dépression respiratoire en association aux autres dépresseurs (MHRA, au-delà de 65 ans). À préciser (✎) dans l'indication.",
        severite: "info",
        condition: { med_keys: ["pregabaline"], contexte_clinique: ["pregabaline_tag_premiere"] },
        alternatives: "Sertraline, puis autre ISRS ou IRSN (venlafaxine, duloxétine) ; prégabaline si intolérance des ISRS et IRSN."
    },
    {
        id: "SUP_FQ_01", sources: ["EMA_FQ_2018"],
        titre: "Fluoroquinolone en 1ère intention (ou ligne non précisée) : à réserver quand les antibiotiques habituels ne conviennent pas",
        message: "EMA 2018 : dans les infections courantes (cystite simple, exacerbation de BPCO, sinusite, otite), une fluoroquinolone ne s'emploie que si les antibiotiques habituellement recommandés ne conviennent pas — allergie, résistance documentée, échec ; jamais dans une infection bénigne ou non bactérienne, ni en prévention des cystites récidivantes. Le risque de tendinopathie et de rupture tendineuse est majoré chez le sujet âgé, l'insuffisant rénal et sous corticoïde (association à éviter). À préciser (✎) sur sa ligne.",
        severite: "info",
        condition: { med_keys: ["ciprofloxacine", "ofloxacine", "levofloxacine", "moxifloxacine", "norfloxacine"], contexte_clinique_absent: ["fluoroquinolone_apres_echec"] },
        alternatives: "Antibiotique recommandé pour l'infection traitée (selon l'antibiogramme et les recommandations locales) ; fluoroquinolone en cas d'allergie, de résistance ou d'échec."
    },
    {
        // Propylthiouracile : ATA 2016, recommandation 13 (forte, certitude modérée) — le
        // thiamazole (MMI ; le carbimazole en est la prodrogue) « should be used in virtually
        // every patient », sauf 1er trimestre de grossesse, crise thyrotoxique, réactions
        // mineures au MMI chez un patient qui refuse l'iode radioactif ou la chirurgie.
        // Nécrose hépatique fulminante possible (alerte FDA 2010). La ligne se déclare. 5.86.
        id: "SUP_PTU_01", sources: ["ATA_HYPER"],
        titre: "Propylthiouracile en 1ère intention (ou ligne non précisée) : thiamazole ou carbimazole préféré",
        message: "ATA 2016 (recommandation 13, forte) : le thiamazole — ou le carbimazole, sa prodrogue — est l'antithyroïdien de presque tous les patients ; le propylthiouracile est réservé à la crise thyrotoxique et aux réactions mineures au thiamazole quand l'iode radioactif ou la chirurgie sont refusés (le 1er trimestre de grossesse ne concerne pas le sujet âgé). Il expose à une nécrose hépatique fulminante, parfois mortelle (alerte FDA 2010) : consulter sans délai devant des signes d'atteinte hépatique ou d'agranulocytose (recommandation 14).",
        severite: "warning",
        condition: { med_keys: ["propylthiouracile"], contexte_clinique_absent: ["propylthiouracile_apres_echec"] },
        alternatives: "Thiamazole (ou carbimazole) ; propylthiouracile seulement en crise thyrotoxique ou après réaction au thiamazole."
    },
    {
        // Relais d'EV_D24 (STOPP D24) quand l'indication déclarée n'est pas l'allergie ou que
        // l'antihistaminique vient après échec d'un non sédatif. Beers 2023 écarte les H1 de
        // 1ère génération chez le sujet âgé QUELLE QUE SOIT l'indication : retirer
        // l'affirmation « 1ère intention pour allergie » ne doit pas retirer le risque (5.85).
        // L'insomnie a sa propre règle (EV_D25), d'où l'exclusion.
        id: "SUP_AH1_01", sources: ["BEERS"],
        titre: "Antihistaminique H1 de 1ère génération chez le sujet âgé (indication ou ligne déclarée)",
        message: "Beers 2023 : antihistaminiques H1 de 1ère génération à éviter chez le sujet âgé, quelle que soit l'indication — fortement anticholinergiques (confusion, rétention urinaire, constipation, sécheresse buccale), clairance réduite avec l'âge, tolérance à l'effet sédatif. L'indication ou la ligne déclarée sort la prescription du critère STOPP D24 ; le risque demeure. Réévaluer la durée et chercher une alternative propre à l'indication.",
        severite: "warning",
        condition: {
            med_keys: ["antihistaminique H1 1ere generation", "hydroxyzine", "dexchlorpheniramine", "mequitazine", "promethazine", "alimemazine", "diphenhydramine", "chlorpheniramine", "brompheniramine", "doxylamine", "carbinoxamine", "cyproheptadine"],
            contexte_clinique_any: ["antihistaminique_hors_allergie", "antihistaminique_apres_echec"],
            contexte_clinique_absent: ["antihistaminique_insomnie"]
        },
        alternatives: "Allergie : cétirizine, lévocétirizine, loratadine, desloratadine, bilastine. Anxiété : approche non médicamenteuse, ISRS au long cours. Nausées et vertiges : traiter la cause, durée la plus courte."
    },
    {
        // Cardioversion de FA (case scindée de l'arrêt cardiaque en 5.70). ESC 2024 AF :
        // anticoagulation thérapeutique au moins 3 semaines avant une cardioversion
        // programmée (ou ETO), et au moins 4 semaines après, QUEL QUE SOIT le score
        // CHA2DS2-VA (classe I) — le risque thromboembolique de la procédure est propre.
        id: "SUP_CV_01", sources: ["ESC_AF"],
        titre: "Cardioversion de FA sans anticoagulant prescrit",
        message: "Cardioversion de FA récente ou programmée, sans anticoagulant à l'ordonnance. ESC 2024 : anticoagulation thérapeutique au moins 3 semaines avant une cardioversion programmée (ou échographie transœsophagienne excluant un thrombus) et au moins 4 semaines après, quel que soit le score CHA2DS2-VA ; au-delà, selon le score.",
        severite: "danger",
        condition: { contexte_clinique: "cardioversion_fa", med_absent: ["anticoagulant", "aod", "avk"] },
        alternatives: "AOD à dose adaptée au DFG (ou AVK) ; vérifier la date de la cardioversion avec le cardiologue."
    },
    // ── Anticoagulant oral + antiagrégant après SCA ou angioplastie (ESC 2023 SCA, 5.80) ──
    // Contextes calculés dans app_analysis.js : nombre d'antithrombotiques (aspirine et
    // inhibiteurs de P2Y12 seulement) et délai depuis `dateAngioplastie`.
    {
        id: "SUP_ATC_01", sources: ["ESC_ACS"],
        titre: "Trithérapie anticoagulant oral + aspirine + ticagrelor ou prasugrel",
        message: "ESC 2023 SCA : le ticagrelor et le prasugrel ne sont pas recommandés dans une trithérapie antithrombotique (classe III, niveau C). L'inhibiteur de P2Y12 de la trithérapie et de la bithérapie qui la suit est le clopidogrel.",
        severite: "danger",
        condition: { med_keys: ["ticagrelor", "prasugrel"], contexte_clinique: "tritherapie_antithrombotique" },
        alternatives: "Remplacer le ticagrelor ou le prasugrel par le clopidogrel, en lien avec le cardiologue."
    },
    {
        id: "SUP_ATC_02", sources: ["ESC_ACS"],
        titre: "Trithérapie antithrombotique plus d'un mois après le SCA ou l'angioplastie",
        message: "ESC 2023 SCA : chez le patient qui requiert un anticoagulant oral, la trithérapie (anticoagulant + aspirine + clopidogrel) dure jusqu'à 1 semaine par défaut, puis l'aspirine est arrêtée : anticoagulant + clopidogrel jusqu'à 12 mois, puis anticoagulant seul. Dans AUGUSTUS, l'aspirine ajoutée augmentait les saignements (16,1 % contre 9,0 % à 6 mois) sans réduire les événements ischémiques.",
        severite: "warning",
        condition: { med_keys: ["aspirine"], contexte_clinique: ["tritherapie_antithrombotique", "coro_delai_sup_un_mois"] },
        alternatives: "Arrêter l'aspirine (anticoagulant + clopidogrel), après avis du cardiologue si le risque ischémique a fait prolonger la trithérapie."
    },
    {
        id: "SUP_ATC_03", sources: ["ESC_ACS"],
        titre: "Trithérapie antithrombotique : date de l'angioplastie ou du SCA à préciser",
        message: "Anticoagulant oral + aspirine + inhibiteur de P2Y12. ESC 2023 SCA : trithérapie jusqu'à 1 semaine par défaut, puis anticoagulant + clopidogrel jusqu'à 12 mois, puis anticoagulant seul. Sans la date de l'événement, la durée ne peut pas être jugée : la renseigner dans les paramètres cardiovasculaires.",
        severite: "info",
        condition: { med_keys: ["aspirine"], contexte_clinique: ["tritherapie_antithrombotique", "coro_date_absente"] }
    },
    {
        id: "SUP_ATC_04", sources: ["ESC_ACS"],
        titre: "Anticoagulant oral + antiagrégant plus de 12 mois après le SCA ou l'angioplastie",
        message: "ESC 2023 SCA : au-delà de 12 mois, l'anticoagulant oral se poursuit seul (classe I). Dans AFIRE (FA et coronaropathie stable plus d'un an après revascularisation), le rivaroxaban seul était non inférieur à l'association sur les événements et réduisait les saignements majeurs (1,6 % contre 2,8 % par an) ; l'essai a été arrêté pour surmortalité dans le bras association.",
        severite: "danger",
        condition: { med_keys: ["aspirine", "clopidogrel", "prasugrel", "ticagrelor"], contexte_clinique: ["bitherapie_aco_antiagregant", "coro_delai_sup_douze_mois"] },
        alternatives: "Arrêter l'antiagrégant et poursuivre l'anticoagulant seul, sauf indication propre de l'antiagrégant posée par le cardiologue."
    },
    {
        id: "SUP_ATC_05", sources: ["ESC_ACS"],
        titre: "Anticoagulant oral + antiagrégant entre 6 et 12 mois après le SCA ou l'angioplastie : arrêt de l'antiagrégant envisageable",
        message: "ESC 2023 SCA : la bithérapie anticoagulant + antiagrégant se poursuit jusqu'à 12 mois, mais l'arrêt de l'antiagrégant dès 6 mois, en poursuivant l'anticoagulant, peut être envisagé (classe IIb, niveau B).",
        severite: "info",
        condition: { med_keys: ["aspirine", "clopidogrel", "prasugrel", "ticagrelor"], contexte_clinique: ["bitherapie_aco_antiagregant", "coro_delai_six_douze_mois"] }
    },
    {
        // Indication non déclarée : on la DEMANDE, on ne l'affirme pas (STOPP v3 L5 ne vise
        // que la douleur non neuropathique). Muette si l'épilepsie ou un TAG est déclaré.
        id: "SUP_GABA_02", sources: ["STOPP3"],
        titre: "Gabapentinoïde : préciser l'indication (douleur neuropathique, épilepsie, TAG)",
        message: "STOPP v3 (L5) déconseille les gabapentinoïdes dans la douleur non neuropathique, où ils n'ont pas fait la preuve de leur efficacité. L'indication n'étant pas renseignée, elle n'est pas présumée : la préciser dans la fenêtre du médicament (✎).",
        severite: "info",
        condition: {
            med_keys: ["gabapentine", "pregabaline"],
            contexte_clinique_absent: ["gaba_indication_precisee"],
            comorbs_absent: ["PAT_015", "PAT_044", "PAT_064"]
        },
        alternatives: "Douleur nociceptive : paracétamol ; douleur neuropathique : gabapentinoïde ou duloxétine adaptés au DFG."
    },
    {
        // Gabapentinoïde + sédatif : la co-prescription seule est une vigilance (orange, fiche
        // du médicament). Le danger tient au TERRAIN respiratoire visé par la mise en garde
        // FDA de décembre 2019 : BPCO, apnées du sommeil.
        id: "SUP_GABA_01", sources: ["FDA", "ANSM"],
        titre: "Gabapentinoïde et sédatif sur terrain respiratoire à risque — dépression respiratoire",
        message: "Prégabaline ou gabapentine associée à une benzodiazépine, un hypnotique ou un opioïde, chez un patient porteur d'une BPCO ou d'apnées du sommeil : c'est le terrain de la mise en garde FDA de décembre 2019 (dépression respiratoire grave, plus fréquente chez le sujet âgé). Réduire ou arrêter l'un des deux, à la dose minimale efficace, et surveiller la vigilance et la fréquence respiratoire.",
        severite: "danger",
        condition: {
            med_keys: ["pregabaline", "gabapentine"],
            med_keys_2: ["benzodiazepine", "zolpidem", "zopiclone", "opioide"],
            comorbs_any: ["PAT_023", "PAT_052"]
        },
        alternatives: "Décroissance de la benzodiazépine ; adapter le gabapentinoïde au DFG."
    },
    {
        // Douleur déclarée non contrôlée par le clinicien, et aucun antalgique prescrit.
        id: "SUP_DOUL_01", sources: ["HAS", "SFGG"],
        titre: "Douleur non contrôlée sans antalgique prescrit",
        message: "La douleur est déclarée non contrôlée et l'ordonnance ne porte aucun antalgique. Préciser son mécanisme (nociceptif, neuropathique, mixte) et sa cause, qui se traite d'abord. Le paracétamol en prise systématique est la première intention chez le sujet âgé (au plus 3 g/j) ; les AINS sont à éviter (Beers 2023, STOPP/START v3).",
        severite: "warning",
        condition: {
            contexte_clinique: ["douleur_non_controlee"],
            med_absent: ["paracetamol", "opioide", "ains", "nefopam", "gabapentine", "pregabaline", "duloxetine", "amitriptyline"]
        },
        alternatives: "Paracétamol systématique ; traitement du mécanisme neuropathique adapté au DFG ; mesures non médicamenteuses."
    },
    {
        // Douleur non contrôlée SOUS antalgique : c'est le traitement qu'il faut revoir.
        id: "SUP_DOUL_02", sources: ["HAS", "SFGG", "STOPP3"],
        titre: "Douleur non contrôlée sous traitement antalgique — réévaluer",
        message: "La douleur reste non contrôlée sous le traitement en place. Vérifier la prise (systématique plutôt qu'à la demande, horaires, dose du paracétamol), le mécanisme (une douleur neuropathique répond mal aux antalgiques usuels), puis passer au palier suivant : START v3 retient un opioïde fort pour une douleur modérée à sévère quand le paracétamol, les AINS ou les opioïdes faibles sont insuffisants. Rechercher une cause aggravante (fécalome, rétention, escarre, fracture).",
        severite: "warning",
        condition: {
            contexte_clinique: ["douleur_non_controlee"],
            med_keys: ["paracetamol", "opioide", "ains", "nefopam", "gabapentine", "pregabaline", "duloxetine", "amitriptyline"]
        },
        alternatives: "Réévaluation à chaque palier avec la même échelle (EN/EVA, ou Algoplus si la communication verbale est altérée)."
    },
    {
        // Douleur non contrôlée chez un patient aux troubles cognitifs : elle s'exprime
        // par le comportement, et c'est là qu'on la cherche avant tout psychotrope.
        id: "SUP_DOUL_03", sources: ["HAS", "SFGG"],
        titre: "Douleur non contrôlée et troubles cognitifs — cause d'agitation ou de confusion",
        message: "Chez le patient aux troubles cognitifs, une douleur non contrôlée s'exprime par l'agitation, l'opposition, la confusion ou le repli : la traiter vient avant tout psychotrope (recommandations SFGG / FCM / SF3PA 2024 sur les symptômes psycho-comportementaux). L'auto-évaluation devient peu fiable : échelle comportementale Algoplus, un score ≥ 2 signant une douleur probable (Rat, Eur J Pain 2011).",
        severite: "info",
        condition: {
            contexte_clinique: ["douleur_non_controlee"],
            contexte_clinique_any: ["demence", "trouble_neurocognitif_majeur", "delirium", "spc_agitation"]
        },
        alternatives: "Évaluation Algoplus répétée ; antalgique d'épreuve et réévaluation du comportement."
    },
    {
        // Laxatif de lest et déglutition : le mucilage gonfle au contact de l'eau.
        id: "SUP_LEST_01", sources: ["ANSM"],
        titre: "Laxatif de lest et troubles de la déglutition — contre-indiqué",
        message: "Le mucilage (ispaghul, sterculia) gonfle au contact de l'eau : en cas de troubles de la déglutition, il expose à l'obstruction de l'œsophage. Le RCP de l'ispaghul le contre-indique en cas de difficultés de déglutition, de maladie de l'œsophage ou du cardia.",
        severite: "danger",
        condition: { med_keys: ["mucilage"], contexte_clinique: ["dysphagie"] },
        alternatives: "Macrogol (sachet dilué), adapté aux troubles de la déglutition avec la texture prescrite."
    },
    {
        // Laxatif de lest et ralentisseur du transit : l'association expose au fécalome.
        id: "SUP_LEST_02", sources: ["ANSM"],
        titre: "Laxatif de lest sous opioïde ou lopéramide — risque d'obstruction",
        message: "Un laxatif de lest augmente le volume des selles ; associé à un médicament qui ralentit le transit (opioïde, lopéramide), il expose à l'obstruction intestinale et au fécalome — le RCP de l'ispaghul demande une surveillance. Il ne prévient pas la constipation induite par les opioïdes.",
        severite: "warning",
        condition: { med_keys: ["mucilage"], med_keys_2: ["opioide", "loperamide"] },
        alternatives: "Sous opioïde régulier : macrogol en prévention systématique (STOPP/START v3 K2), naloxégol si constipation réfractaire."
    },
    {
        // Laxatif de lest chez le patient confiné : apport hydrique et mobilité manquent.
        id: "SUP_LEST_03", sources: ["ANSM"],
        titre: "Laxatif de lest chez un patient confiné au lit — apport hydrique à vérifier",
        message: "Pris avec une quantité insuffisante de liquide, le mucilage peut causer une obstruction de l'œsophage ou un fécalome (RCP de l'ispaghul). Chez le patient alité ou confiné, l'apport hydrique et la mobilité manquent souvent : vérifier que chaque prise est accompagnée d'un grand verre d'eau, et ne pas la donner au coucher.",
        severite: "warning",
        condition: { med_keys: ["mucilage"], contexte_clinique: ["confinement"] },
        alternatives: "Macrogol si l'apport hydrique ne peut être garanti."
    },
    {
        // La préparation colique n'est pas une posologie du même médicament : c'est un
        // autre acte. Deux à quatre litres avalés en quelques heures chez un sujet âgé
        // exposent à la déshydratation, à l'hyponatrémie et à l'hypokaliémie ; en cas de
        // troubles de la déglutition, au passage dans les voies aériennes.
        id: "SUP_PEG_01", sources: ["HAS", "SFGG"],
        titre: "Préparation colique chez le sujet âgé — volume, ionogramme et déglutition",
        message: "Préparation colique déclarée : le macrogol est ici avalé en grand volume (2 à 4 L) sur quelques heures, et non en traitement de fond. Chez le sujet âgé, cette charge hydrique expose à la déshydratation, à l'hyponatrémie et à l'hypokaliémie, d'autant plus qu'un diurétique, un IEC, un ARA2 ou un antidépresseur sérotoninergique est co-prescrit. Contrôler le ionogramme et la créatininémie avant et après la préparation, et prévoir un apport hydrique adapté. En cas de troubles de la déglutition, le volume à ingérer fait courir un risque d'inhalation : discuter le fractionnement, l'assistance à la prise, ou une alternative avec l'endoscopiste.",
        severite: "warning",
        condition: {
            med_keys: ["macrogol"],
            contexte_clinique: ["peg_preparation_colique"]
        },
        alternatives: "Discuter avec l'endoscopiste la suspension transitoire des diurétiques et des bloqueurs du système rénine-angiotensine le jour de la préparation."
    },
    {
        // Contrepartie du désarmement de IN_H09 / SUP_PIMC_04 en protocole oncologique :
        // la prévention change de nature, elle ne disparaît pas. Le sauvetage folinique
        // est protocolisé et la toxicité dépend de l'élimination rénale du MTX, que le
        // sujet âgé prolonge et que plusieurs coprescriptions banales aggravent.
        id: "SUP_MTX_01", sources: ["ANSM", "ESMO"],
        titre: "Méthotrexate haute dose chez le sujet âgé — élimination et sauvetage folinique",
        message: "Protocole à haute dose déclaré : la prévention n'est pas l'acide folique hebdomadaire mais le SAUVETAGE FOLINIQUE protocolisé (folinate de calcium), guidé par la méthotrexatémie. Chez le sujet âgé, la clairance rénale abaissée prolonge l'exposition et expose à l'aplasie et à la mucite. Hyperhydratation + alcalinisation des urines (pH > 7), méthotrexatémie et créatininémie répétées jusqu'au retour sous le seuil, glucarpidase si insuffisance rénale aiguë avec MTX élevé.",
        severite: "warning",
        condition: {
            med_keys: ["methotrexate"],
            contexte_clinique: ["mtx_haute_dose"]
        },
        alternatives: "Proscrire pendant la cure les médicaments qui retardent l'élimination du méthotrexate : AINS, IPP, probénécide, sulfamides, pénicillines à forte dose."
    },
    {
        id: "SUP_PIMC_05", sources: ["PIM_CHECK"],
        titre: "AVK sans surveillance INR régulière documentée",
        message: "PIM-Check : AVK nécessite un INR régulier (tous les 8-28 jours selon stabilité).",
        severite: "warning",
        condition: {
            med_keys: ["acenocoumarol", "warfarine", "fluindione"],
            // Désarmée si INR récent attesté stable dans la cible.
            contexte_clinique_absent: ["inr_recent_ok"]
        }
    },
    {
        id: "SUP_PIMC_06", sources: ["PIM_CHECK"],
        titre: "Inhibiteur acétylcholinestérase sans ECG de référence",
        message: "PIM-Check : IAChE (donépézil, rivastigmine, galantamine) — ECG de référence recommandé avant initiation (risque de bradycardie, BAV).",
        severite: "warning",
        condition: {
            med_keys: ["donepezil", "rivastigmine", "galantamine"],
            // Désarmée si ECG récent attesté normal (précision médicament IAChE).
            contexte_clinique_absent: ["ecg_recent_ok"]
        }
    },
    {
        id: "SUP_PIMC_07", sources: ["PIM_CHECK"],
        titre: "Antiarythmique classe I/III sans ECG régulier",
        message: "PIM-Check : antiarythmiques classe I (flécaïnide, propafénone) et III (amiodarone, dronédarone, sotalol) — surveillance ECG/QTc requise. En pratique : ECG avec mesure du QTc au moins tous les 6 mois (et à chaque changement de dose ou d'interaction ; l'intervalle relève de la bonne pratique, non d'un seuil PIM-Check chiffré).",
        severite: "warning",
        condition: {
            med_keys: ["flecainide", "propafenone", "amiodarone", "dronedarone", "sotalol"],
            // Désarmée si ECG/QTc < 6 mois documenté (précision médicament).
            contexte_clinique_absent: ["ecg_recent_ok"]
        }
    },
    {
        id: "SUP_PIMC_08", sources: ["PIM_CHECK"],
        titre: "Triple association IEC/ARA2 + diurétique + AINS",
        message: "PIM-Check : Triple association IEC/ARA2 + diurétique + AINS = « triple whammy » — risque élevé d'IRA.",
        severite: "danger",
        condition: { med_keys: ["iec", "ara2"], med_keys_2: ["ains"] }
    },
    {
        id: "SUP_PIMC_09", sources: ["PIM_CHECK"],
        titre: "Anticoagulant + antiagrégant sans indication documentée de double thérapie",
        message: "PIM-Check : Association anticoagulant + antiagrégant — risque hémorragique majeur. Justification de la double thérapie nécessaire (stent récent ?).",
        severite: "danger",
        condition: { med_keys: ["anticoag", "apixaban", "rivaroxaban", "dabigatran", "edoxaban", "acenocoumarol", "warfarine", "fluindione"], med_keys_2: ["antiagreg", "acide acetylsalicylique", "clopidogrel"],
            // Indication documentée (SCA/angioplastie ≤ 12 mois) : le titre deviendrait faux.
            // Au-delà de 12 mois, SUP_ATC_04 porte la conduite datée — une carte.
            contexte_clinique_absent: ["antithrombotique_coro_justifie", "coro_delai_sup_douze_mois"] },
        alternatives: "Réévaluer l'indication : si SCA < 12 mois ou stent récent < 6-12 mois → maintenir (ESC 2024). Sinon, arrêter l'antiagrégant (priorité anticoag en FA) ou l'anticoag selon le bilan bénéfice/risque hémorragique."
    },
    {
        id: "SUP_PIMC_10", sources: ["PIM_CHECK"],
        titre: "IEC/ARA2 sans contrôle créatinine/K+ post-initiation",
        message: "PIM-Check : IEC ou ARA2 — contrôle créatinine et K+ recommandé dans les 7-14 jours après initiation ou changement de dose.",
        severite: "warning",
        condition: {
            med_keys: ["iec", "ara2"],
            // Désarmée si K+ récent attesté normal (précision IEC/ARA2).
            contexte_clinique_absent: ["k_recent_ok"]
        }
    },
    {
        id: "SUP_PIMC_11", sources: ["PIM_CHECK"],
        titre: "Clozapine sans NFS hebdomadaire",
        message: "PIM-Check : Clozapine — NFS obligatoire (hebdomadaire pendant 18 semaines, puis mensuelle) pour dépistage agranulocytose.",
        severite: "danger",
        condition: {
            med_keys: ["clozapine"],
            // Désarmée si la surveillance NFS est attestée active.
            contexte_clinique_absent: ["nfs_recent_ok"]
        },
        alternatives: "Mettre en place NFS hebdomadaire pendant 18 semaines puis mensuelle (ANSM, RCP Leponex). Suspendre la clozapine si PNN < 1,5 G/L ou leucocytes < 3 G/L."
    },
    {
        id: "SUP_PIMC_12", sources: ["PIM_CHECK"],
        titre: "Statine haute dose chez > 75 ans sans réévaluation",
        message: "PIM-Check : Statine haute intensité (atorvastatine ≥ 40 mg, rosuvastatine ≥ 20 mg — définition AHA/ACC 2018) chez > 75 ans — réévaluer le rapport bénéfice/risque. Risque musculaire accru.",
        severite: "warning",
        condition: {
            med_keys: ["atorvastatine", "rosuvastatine"],
            age_min: 75,
            // Désarmée si la dose précisée est ≤ seuil ESC/EAS « haute intensité ».
            contexte_clinique_absent: ["statine_dose_basse"]
        }
    },

    // REMEDIES — Déprescription et rationalisation
    {
        id: "SUP_REM_01", sources: ["REMEDIES"],
        titre: "Fer oral au long cours sans vérification de la réponse",
        message: "REMEDIES : Fer oral au long cours (> 3 mois) — vérifier NFS et ferritine pour confirmer la réponse. Arrêter si ferritine normalisée.",
        severite: "warning",
        condition: {
            // « ferreux »/« ferrique » couvrent tous les sels de fer sans le faux match
            // de la clé nue « fer » sur « calciFERol » (vitamine D) — bug corrigé.
            med_keys: ["ferreux", "ferrique"],
            // Désarmée si la cure est de courte durée (< 1 mois — phase d'induction).
            contexte_clinique_absent: ["fer_duree_breve"]
        }
    },
    {
        id: "SUP_REM_02", sources: ["REMEDIES"],
        titre: "Supplémentation calcique > 1000 mg/j",
        message: "REMEDIES : Supplémentation calcique > 1000 mg/j — risque cardiovasculaire discuté. Favoriser l'apport alimentaire. Max 500-600 mg/j en supplément.",
        severite: "warning",
        condition: {
            med_keys: ["carbonate de calcium", "calcium"],
            // Désarmée si la dose précisée est ≤ 1000 mg/j (sous le seuil REMEDIES).
            contexte_clinique_absent: ["calcium_dose_acceptable"]
        }
    },
    {
        id: "SUP_REM_03", sources: ["REMEDIES", "STOPPFRAIL"],
        titre: "Médicament anti-Alzheimer chez le patient fragile — réévaluer le bénéfice",
        message: "REMEDIES / STOPPFrail : IAChE ou mémantine si démence sévère (MMSE < 10) ou absence de bénéfice observé depuis ≥ 6 mois — envisager arrêt progressif.",
        severite: "warning",
        // Titre corrige : il affirmait « si demence severe », que l'application ne peut PAS
        // verifier (le MMSE n'alimente aucun contexte). Gater sur la comorbidite demence a ete
        // essaye puis ECARTE : deux patients du panel sous donepezil n'ont pas la demence cochee,
        // et perdre l'alerte pour un dossier incomplet coute plus que l'imprecision du titre.
        // Le critere de severite (MMSE < 10) reste dans le message, a l'usage du prescripteur.
        condition: { med_keys: ["donepezil", "rivastigmine", "galantamine", "memantine"], fragile: true }
    },
    {
        id: "SUP_REM_04", sources: ["REMEDIES"],
        titre: "Laxatif stimulant au long cours",
        message: "REMEDIES : Laxatif stimulant (bisacodyl, séné, picosulfate) au long cours — préférer laxatif osmotique (macrogol, lactulose). Stimulants réservés au court terme.",
        severite: "warning",
        condition: {
            med_keys: ["bisacodyl", "sene"],
            // Désarmée si l'utilisation est ponctuelle/courte (indication appropriée du stimulant).
            contexte_clinique_absent: ["laxatif_stim_duree_breve"]
        }
    },
    {
        id: "SUP_REM_05", sources: ["REMEDIES"],
        titre: "Antispasmodique GI au long cours",
        message: "REMEDIES : Antispasmodique GI (mébévérine, alvérine, phloroglucinol, trimébutine) au long cours — efficacité non démontrée en continu. Réévaluer périodiquement.",
        severite: "info",
        condition: {
            med_keys: ["mebeverine", "alverine", "phloroglucinol", "trimebutine"],
            // Désarmée si l'utilisation est courte (cure brève, post-crise).
            contexte_clinique_absent: ["antispasmodique_duree_breve"]
        }
    },
    {
        id: "SUP_REM_06", sources: ["REMEDIES", "STOPPFRAIL"],
        titre: "Supplémentation multivitamines sans carence documentée",
        message: "REMEDIES / STOPPFrail : Multivitamines/minéraux sans carence biologique documentée — pas de bénéfice prouvé, risque d'interactions.",
        severite: "info",
        condition: { type: "manual_review" }
    },
    {
        id: "SUP_REM_07", sources: ["REMEDIES"],
        titre: "Anti-vertigineux au long cours (bétahistine, méclizine)",
        message: "REMEDIES : Anti-vertigineux (bétahistine, méclizine, flunarizine, cinnarizine) au long cours — efficacité limitée au-delà de la crise, effets sédatifs.",
        severite: "warning",
        condition: {
            med_keys: ["betahistine", "meclozine", "flunarizine", "cinnarizine"],
            // Désarmée si l'utilisation est ponctuelle (crise de vertige).
            contexte_clinique_absent: ["antivertigineux_duree_breve"]
        }
    },
    {
        id: "SUP_REM_08", sources: ["REMEDIES", "EU7PIM"],
        titre: "Vasodilatateurs cérébraux/périphériques (efficacité non prouvée)",
        message: "REMEDIES / EU(7)-PIM : Vasodilatateurs cérébraux/périphériques (pentoxifylline, naftidrofuryl, nicergoline, vinpocétine) — efficacité non prouvée, effets indésirables. (Nootropiques ginkgo/piracétam : voir EV_D20.)",
        severite: "warning",
        condition: { med_keys: ["pentoxifylline", "naftidrofuryl", "nicergoline"] }
    },
    {
        id: "SUP_REM_09", sources: ["REMEDIES"],
        titre: "Double anticoagulation non justifiée",
        message: "REMEDIES : Deux anticoagulants simultanés (ex: AOD + HBPM) sans justification claire (relais, ponctuel post-opératoire).",
        severite: "danger",
        condition: { type: "manual_review" },
        alternatives: "Choisir un seul anticoagulant. Si relais nécessaire (ex. AVK → AOD), pas de chevauchement au-delà de 24-48 h selon le profil pharmacocinétique."
    },
    // SUP_REM_10 (« Réévaluation annuelle de chaque traitement chronique ») retiré :
    // même condition et même conseil qu'EV_REM_01, qui l'absorbe.

    // EU(7)-PIM supplémentaires — molécules spécifiques
    {
        id: "SUP_EU7_01", sources: ["EU7PIM"],
        titre: "Cinnarizine / Flunarizine",
        message: "EU(7)-PIM : cinnarizine et flunarizine = médicaments potentiellement inappropriés chez le sujet âgé (parkinsonisme, dépression, prise de poids). Usage prolongé déconseillé — durée la plus courte possible (les fourchettes de durée type 4-8 semaines relèvent de la bonne pratique, non d'un seuil EU(7)-PIM chiffré).",
        severite: "warning",
        condition: { med_keys: ["cinnarizine", "flunarizine"] }
    },
    {
        id: "SUP_EU7_02", sources: ["EU7PIM", "PRISCUS"],
        titre: "Dimenhydrinate (antiémétique)",
        message: "EU(7)-PIM / PRISCUS : Dimenhydrinate — antihistaminique H1 sédatif (ACB élevé). Préférer ondansétron.",
        severite: "warning",
        condition: { med_keys: ["dimenhydrinate"] }
    },
    {
        id: "SUP_EU7_03", sources: ["EU7PIM"],
        titre: "Scopolamine (antiémétique)",
        message: "EU(7)-PIM : Scopolamine — anticholinergique puissant (ACB=3). Risque de confusion, rétention urinaire, glaucome.",
        severite: "danger",
        condition: { med_keys: ["scopolamine", "hyoscine"] },
        alternatives: "Métoclopramide faible dose (5-10 mg, courte durée, surveiller signes extrapyramidaux) ou ondansétron 4-8 mg (surveiller QTc)."
    },
    {
        id: "SUP_EU7_04", sources: ["EU7PIM", "PRISCUS"],
        titre: "Mébévérine au long cours",
        message: "EU(7)-PIM / PRISCUS : Mébévérine au long cours — efficacité non prouvée en continu. Alternatives : mesures hygiéno-diététiques, psyllium.",
        severite: "info",
        condition: {
            med_keys: ["mebeverine"],
            // Désarmée si l'utilisation est courte (cure post-crise).
            contexte_clinique_absent: ["antispasmodique_duree_breve"]
        }
    },
    {
        id: "SUP_EU7_05", sources: ["EU7PIM", "PRISCUS"],
        titre: "Loperamide au long cours ou à forte dose",
        message: "EU(7)-PIM / PRISCUS : lopéramide au long cours (> 3 j) — risque de mégacôlon toxique et de rétention fécale ; à forte dose, allongement du QT / torsades (alerte FDA 2016). Dose maximale AMM = 16 mg/j ; réserver à l'usage ponctuel (le seuil de dose exact n'est pas chiffré par EU(7)-PIM/PRISCUS).",
        severite: "warning",
        condition: {
            med_keys: ["loperamide"],
            // Désarmée si l'utilisation est ponctuelle (cure brève < 3 jours).
            contexte_clinique_absent: ["loperamide_duree_breve"]
        }
    },
    {
        id: "SUP_EU7_06", sources: ["EU7PIM"],
        titre: "Antacides contenant aluminium",
        message: "EU(7)-PIM : Antacides contenant aluminium (phosphalugel, maalox) — constipation, hypophosphatémie, encéphalopathie si usage prolongé ou IRC.",
        severite: "warning",
        condition: { med_keys: ["aluminium", "phosphalugel"] }
    },
    {
        id: "SUP_EU7_07", sources: ["EU7PIM", "PRISCUS"],
        titre: "Paraffine liquide (laxatif)",
        message: "EU(7)-PIM / PRISCUS : Paraffine liquide — risque de pneumopathie lipidique par aspiration, malabsorption vitamines liposolubles.",
        severite: "warning",
        condition: { med_keys: ["paraffine"] }
    },

    // ========================================================================
    // Interactions manquantes intégrées depuis GERIA_DB (Beers 2023 / REMEDIES)
    // ========================================================================
    {
        id: "SUP_INT_001", sources: ["BEERS"],
        titre: "Lithium + IEC/ARA2 : surveiller lithémie",
        message: "Beers 2023 : Les IEC/ARA2 modifient la volémie et réduisent la clairance rénale du lithium → risque de toxicité (marge thérapeutique étroite). Surveiller la lithémie de façon rapprochée.",
        severite: "warning",
        condition: {
            med_keys: ["lithium"], med_keys_2: ["iec", "ara2"],
            // Désarmée si lithémie récente attestée dans la cible.
            contexte_clinique_absent: ["lithium_recent_ok"]
        }
    },
    {
        id: "SUP_INT_012", sources: ["ANSM"],
        titre: "Lithium + AINS ou diurétique thiazidique : toxicité lithique",
        message: "ANSM (Thésaurus des interactions) : les AINS et les diurétiques thiazidiques réduisent la clairance rénale du lithium → ↑ lithémie et risque de toxicité (tremblements, confusion, troubles digestifs, atteinte rénale), marge thérapeutique étroite. Éviter l'association ou surveiller étroitement lithémie et fonction rénale. NB : la Table 5 de Beers 2023 ne retient, pour le lithium, que les diurétiques de l'anse et les IEC/ARA2/ARNI.",
        severite: "danger",
        condition: { med_keys: ["lithium"], med_keys_2: ["ains", "ibuprofene", "naproxene", "diclofenac", "ketoprofene", "celecoxib", "hydrochlorothiazide", "indapamide", "thiazidique"] },
        alternatives: "Remplacer l'AINS par paracétamol ou opioïde faible. Remplacer le thiazide par IEC/ARA2 ou inhibiteur calcique. Si association inévitable : doser la lithémie à J7-J14 et adapter."
    },
    {
        id: "SUP_INT_002", sources: ["BEERS"],
        titre: "Phénytoïne + Cotrimoxazole : risque de toxicité",
        message: "Beers 2023 (Table 5) : Le TMP-SMX inhibe le métabolisme de la phénytoïne → surdosage (nystagmus, ataxie, convulsions). Éviter l'association ou doser la phénytoïnémie.",
        severite: "danger",
        condition: { med_keys: ["phenytoine"], med_keys_2: ["cotrimoxazole", "trimethoprime", "sulfamethoxazole"] },
        alternatives: "Préférer un autre antibiotique selon antibiogramme (amoxicilline, fosfomycine pour cystite, nitrofurantoïne selon DFG). Si cotrimoxazole indispensable : doser la phénytoïnémie à J3-J5."
    },
    {
        id: "SUP_INT_003", sources: ["BEERS"],
        titre: "Théophylline + Fluoroquinolones : toxicité théophylline",
        message: "Beers 2023 : Les fluoroquinolones (ciprofloxacine, norfloxacine) inhibent le métabolisme hépatique de la théophylline → risque de surdosage (tachycardie, convulsions). Éviter l'association.",
        severite: "danger",
        condition: { med_keys: ["theophylline"], med_keys_2: ["ciprofloxacine", "norfloxacine", "levofloxacine", "ofloxacine", "moxifloxacine"] },
        alternatives: "Préférer amoxicilline-acide clavulanique ou azithromycine selon indication. Si fluoroquinolone indispensable : réduire théophylline de 50% et doser la théophyllinémie à J3."
    },
    {
        id: "SUP_INT_004", sources: ["BEERS"],
        titre: "AVK + Amiodarone : surveiller INR étroitement",
        message: "Beers 2023 : L'amiodarone inhibe le métabolisme des AVK (CYP2C9) → risque hémorragique majeur. Réduire la dose d'AVK de 30-50% et contrôler l'INR 2×/semaine pendant 4-6 semaines.",
        severite: "danger",
        condition: {
            med_keys: ["warfarine", "fluindione", "acenocoumarol", "avk"],
            med_keys_2: ["amiodarone"],
            // Désarmée si INR récent attesté stable dans la cible (précision AVK).
            contexte_clinique_absent: ["inr_recent_ok"]
        },
        alternatives: "Réduire la dose d'AVK de 30-50% à l'introduction de l'amiodarone, contrôler INR à J3, J7, J14 puis selon stabilité. Effet inhibiteur persistant plusieurs semaines après arrêt de l'amiodarone (T½ longue)."
    },
    {
        id: "SUP_INT_005", sources: ["BEERS"],
        titre: "Alpha-bloquant + Diurétique de l'anse (femme)",
        message: "Beers 2023 : Association alpha-bloquant + diurétique de l'anse : risque d'incontinence urinaire aggravée chez la femme âgée.",
        severite: "warning",
        condition: { sexe: "F", med_keys: ["doxazosine", "prazosine", "terazosine", "urapidil"], med_keys_2: ["furosemide", "bumetanide"] }
    },
    {
        id: "SUP_INT_006", sources: ["REMEDIES"],
        titre: "Colchicine + Macrolide : CONTRE-INDICATION ABSOLUE",
        message: "REMEDIES I-19 : Colchicine + macrolide (sauf spiramycine) = surdosage potentiellement fatal : pancytopénie, défaillance multiviscérale. URGENCE : changer l'antibiotique.",
        severite: "danger",
        condition: { med_keys: ["colchicine"], med_keys_2: ["clarithromycine", "erythromycine", "azithromycine", "roxithromycine", "josamycine"] },
        alternatives: "ARRÊTER la colchicine pendant la durée du macrolide OU remplacer le macrolide par amoxicilline / doxycycline / spiramycine (épargnée) selon l'indication."
    },
    {
        id: "SUP_INT_007", sources: ["REMEDIES"],
        titre: "IEC/ARA2 + Cotrimoxazole : hyperkaliémie sévère",
        message: "REMEDIES I-9/I-10 : L'association IEC/ARA2 + cotrimoxazole (ou sels de potassium) expose à une hyperkaliémie sévère, potentiellement létale. Surveillance kaliémie impérative.",
        severite: "danger",
        condition: { med_keys: ["iec", "ara2"], med_keys_2: ["cotrimoxazole", "trimethoprime", "sulfamethoxazole"] },
        alternatives: "Préférer un autre antibiotique (amoxicilline, fosfomycine, nitrofurantoïne si DFG > 45). Si cotrimoxazole indispensable : K+ et créatinine à J3 et J5."
    },
    {
        id: "SUP_INT_008", sources: ["REMEDIES"],
        titre: "Bêtabloquant + Inhibiteur acétylcholinestérase : bradycardie",
        message: "REMEDIES I-1 : L'association bêtabloquant + IAChE (donépézil, rivastigmine, galantamine) expose à un risque de trouble de conduction, bradycardie excessive et syncope. ECG de surveillance recommandé.",
        severite: "warning",
        condition: { med_keys: ["betabloquant"], med_keys_2: ["donepezil", "rivastigmine", "galantamine"] }
    },
    {
        id: "SUP_INT_009", sources: ["BEERS"],
        titre: "AVK + ISRS : surveillance INR",
        message: "Beers 2023 : Les ISRS inhibent la recapture plaquettaire et interfèrent avec le métabolisme des AVK → risque hémorragique accru. Surveillance INR recommandée.",
        severite: "warning",
        condition: {
            med_keys: ["warfarine", "fluindione", "acenocoumarol", "avk"],
            med_keys_2: ["isrs", "citalopram", "escitalopram", "sertraline", "paroxetine", "fluoxetine"],
            // Désarmée si INR récent attesté stable dans la cible.
            contexte_clinique_absent: ["inr_recent_ok"]
        }
    },
    {
        id: "SUP_INT_010", sources: ["BEERS"],
        titre: "Digoxine + Amiodarone : surveiller digoxinémie",
        message: "Beers 2023 : L'amiodarone inhibe le transport rénal (P-gp) de la digoxine → accumulation et toxicité digitalique. Réduire la dose de digoxine de 50% et doser la digoxinémie.",
        severite: "danger",
        condition: {
            med_keys: ["digoxine"], med_keys_2: ["amiodarone"],
            // Désarmée si digoxinémie récente attestée dans la cible (0,5-0,9 ng/mL).
            contexte_clinique_absent: ["digox_recent_ok"]
        },
        alternatives: "Réduire la digoxine de 50% à l'introduction de l'amiodarone. Doser la digoxinémie à J7 (cible 0,5-0,9 ng/mL chez l'âgé). Surveiller signes de toxicité (nausées, troubles visuels, bradycardie)."
    },
    {
        id: "SUP_INT_011", sources: ["ANSM"],
        titre: "Inhibiteur calcique non-DHP + Bêtabloquant : trouble conductif",
        message: "ANSM (Thésaurus des interactions) : L'association vérapamil ou diltiazem + bêtabloquant expose au risque de BAV, bradycardie sévère, insuffisance cardiaque aiguë (association déconseillée ; contre-indiquée pour le vérapamil IV). À éviter sauf indication spécifique. NB : cette paire ne figure pas dans la Table 5 de Beers 2023.",
        severite: "danger",
        condition: { med_keys: ["verapamil", "diltiazem"], med_keys_2: ["betabloquant"] },
        alternatives: "Choisir UN SEUL : maintenir le bêtabloquant (priorité HFrEF/post-SCA) et remplacer le non-DHP par un DHP (amlodipine) ou un autre antihypertenseur. Si vérapamil/diltiazem indispensable (FA réfractaire au BB), arrêt progressif du BB sous ECG."
    },

    // ========================================================================
    // SURVEILLANCE — PSYCHIATRIE PRIMAIRE CHRONIQUE DU SUJET ÂGÉ (Bloc 3)
    // Surveillances cliniques spécifiques des traitements de fond psychotropes
    // au long cours. Gatées sur le contexte « psychiatrie_primaire_chronique »
    // (ne se déclenchent QUE si une maladie psychiatrique chronique est déclarée
    // — Bloc 1) afin de ne pas bruiter les usages gériatriques ponctuels (SCPD).
    // Complètent la recontextualisation (Bloc 2) : « ne pas arrêter → surveiller
    // CECI ». Volontairement distinctes des SUP_PIMC_03/11 (lithémie, NFS) qu'elles
    // ne dupliquent pas (atteintes d'organe, dépistage clinique, schéma).
    // ========================================================================
    {
        // Trois regles distinctes disaient au lecteur une seule chose : « surveillez cet
        // antipsychotique de fond ». Elles sortaient cote a cote, sous trois titres
        // commencant tous par « Antipsychotique au long cours : », chacune avec son
        // encadre et son bloc d'alternatives — trois cartes pour UN plan de surveillance.
        // Elles sont fusionnees.
        //
        // La fusion imposait de trancher une divergence de perimetre, et c'est elle qui
        // motive le choix : le depistage de la dyskinesie tardive etait arme aussi sur
        // `psychiatrie_debut_tardif`, la surveillance metabolique et l'ECG non. Or rien
        // ne justifie de surveiller la glycemie et le QTc d'un schizophrene vieilli et
        // pas ceux d'une psychose d'apparition tardive traitee au long cours — l'age est
        // un facteur de risque des DEUX. Le perimetre retenu est donc l'union, ce qui
        // comble au passage un trou : ces patients n'avaient aucune surveillance
        // metabolique ni cardiaque proposee.
        id: "SUP_PSYC_01", sources: ["HAS", "Maudsley"],
        titre: "Antipsychotique au long cours : plan de surveillance",
        message: "Antipsychotique de fond : trois surveillances à tenir ensemble. " +
            "① Dyskinésie tardive — échelle AIMS au moins 1 fois/an, tous les 3-6 mois si facteurs de risque (âge avancé, dose cumulée élevée, durée prolongée, sexe féminin, antipsychotique typique) : atteinte potentiellement irréversible si elle n'est pas détectée tôt. " +
            "② Métabolique — poids/IMC/tour de taille, glycémie à jeun ou HbA1c, bilan lipidique, pression artérielle : bilan de référence, à 3 mois, puis au moins annuel (rapproché sous olanzapine et clozapine). Le syndrome métabolique cumulé est une cause majeure de surmortalité cardiovasculaire de ces patients. " +
            "③ Cardiaque et endocrinien — ECG avec mesure du QTc à l'instauration, puis annuel et à chaque changement de dose ou de molécule (torsades de pointes, risque majoré par l'âge, l'hypokaliémie et les associations QT-allongeantes) ; prolactine en cas de galactorrhée, de troubles sexuels, d'aménorrhée ou d'ostéoporose, surtout sous rispéridone, amisulpride ou halopéridol.",
        severite: "warning",
        condition: {
            med_keys: ["antipsychotique"],
            // `psychiatrie_debut_tardif` INCLUS : la rigueur de chronicite (psyOnsetAge
            // >= 65) sert a ne pas deprescrire un traitement de fond ancien — elle n'a
            // aucune raison d'eteindre la surveillance d'un antipsychotique en cours.
            contexte_clinique_any: ["psychiatrie_primaire_chronique", "psychose_chronique",
                "psychiatrie_debut_tardif"]
        },
        alternatives: "Dyskinésie tardive : réduire la dose si possible, envisager un switch vers la clozapine (moins dyskinétique), discuter valbénazine/déutétrabénazine — ne jamais augmenter l'antipsychotique pour masquer les mouvements. Dérive métabolique : mesures hygiéno-diététiques et activité physique adaptée, puis molécule plus neutre (aripiprazole) après avis psychiatrique, et traitement des facteurs de risque cardiovasculaire. QTc allongé (> 470 ms chez l'homme, > 480 ms chez la femme, ou Δ > 60 ms) : corriger kaliémie et magnésémie, réduire la dose, éviter les associations QT, préférer un antipsychotique à faible risque QT. Hyperprolactinémie symptomatique : aripiprazole (effet réducteur)."
    },
    {
        id: "SUP_PSYC_04", sources: ["HAS", "CANMAT"],
        titre: "Lithium au long cours : surveillance d'organe (rein, thyroïde, parathyroïde)",
        message: "Lithium de fond dans un trouble thymique chronique : au-delà de la lithémie, surveiller les atteintes d'organe du traitement prolongé — DFG (insuffisance rénale chronique progressive, stadifier), TSH (hypothyroïdie 10-30 %), calcémie/PTH (hyperparathyroïdie/hypercalcémie 10-15 %), et rechercher un diabète insipide néphrogénique (polyurie, polydipsie, natrémie). Réévaluer la balance bénéfice/risque si DFG < 45.",
        severite: "warning",
        condition: {
            med_keys: ["lithium"],
            contexte_clinique_any: ["trouble_thymique_chronique", "psychiatrie_primaire_chronique"]
        },
        alternatives: "Maintenir le lithium si efficace et toléré (effet anti-suicide). Si néphrotoxicité progressive : avis néphro + psychiatre, envisager un relais (valproate, lamotrigine) sans arrêt brutal. Supplémenter LT4 si hypothyroïdie (ne pas arrêter le lithium pour autant)."
    },
    {
        id: "SUP_PSYC_05", sources: ["ANSM", "Maudsley"],
        titre: "Clozapine chez le sujet âgé : risques spécifiques (au-delà de la NFS)",
        message: "Clozapine chez le sujet âgé : seuil de toxicité abaissé (clairance réduite). Au-delà de la NFS (agranulocytose), surveiller : constipation sévère / iléus / occlusion (1ère cause de décès — laxatif prophylactique systématique, jamais d'anticholinergique associé), pneumopathie d'inhalation, myocardite à l'instauration (CRP + troponine hebdomadaires les 4 premières semaines), sédation et hypotension. Le sevrage tabagique majore la clozapinémie (CYP1A2) — réduire la dose à l'arrêt du tabac.",
        severite: "danger",
        condition: {
            med_keys: ["clozapine"],
            age_min: 65
        },
        alternatives: "Laxatif osmotique prophylactique systématique. Titration plus lente chez l'âgé. Surveillance cardiaque rapprochée à l'instauration. Réévaluer la clozapinémie lors de tout changement de statut tabagique ou d'ajout d'inhibiteur/inducteur du CYP1A2."
    },
    {
        // Le dispositif déclaré ne déclenche rien seul : un rappel qui sortirait chez tout
        // porteur de sonde se lirait comme un en-tête. Il sort quand un ANTIBIOTIQUE est
        // prescrit — c'est là que la colonisation attendue se confond avec une infection.
        id: "SUP_SAD_01", sources: ["SPILF", "SF2H"],
        titre: "Antibiotique chez un porteur de sonde urinaire à demeure : infection ou colonisation ?",
        message: "Sous sonde à demeure, la bactériurie est attendue : une colonisation asymptomatique ne se traite pas (SPILF 2015, grade E-I), sauf avant un geste urologique — l'antibiotique n'obtiendrait qu'une stérilisation transitoire des urines et sélectionnerait des bactéries multirésistantes. Ne pas changer la sonde pour réaliser l'ECBU (SF2H 2015, D-III).",
        severite: "info",
        condition: {
            med_keys: ["antibiotique"],
            contexte_clinique: "sonde_urinaire_demeure"
        },
        alternatives: "Vérifier que l'antibiotique répond à une infection symptomatique (fièvre, frissons, douleur sus-pubienne ou lombaire, sepsis) et non à un ECBU positif isolé. Réévaluer à 48-72 h sur l'antibiogramme."
    },
    {
        id: "SUP_PROTH_01", sources: ["ANSM_DENT"],
        titre: "Porteur de prothèse articulaire : pas d'antibioprophylaxie avant un soin dentaire",
        message: "Les porteurs de prothèse articulaire ne sont plus considérés comme à risque d'infection prothétique lors d'un geste bucco-dentaire : aucune antibioprophylaxie n'est recommandée, quels que soient l'ancienneté de la prothèse et le terrain (ANSM 2011, grade C). Si l'antibiotique prescrit vise cette prévention, il n'a pas d'indication.",
        severite: "info",
        condition: {
            med_keys: ["antibiotique"],
            contexte_clinique: "prothese_articulaire"
        },
        alternatives: "La prévention de l'infection prothétique passe par l'hygiène bucco-dentaire et des soins dentaires réguliers."
    },
    {
        id: "SUP_PSYC_06", sources: ["Maudsley", "ANSM"],
        titre: "Clozapine / Olanzapine chez le fumeur : interaction tabac (CYP1A2)",
        message: "Patient fumeur sous clozapine ou olanzapine : la fumée de tabac (hydrocarbures aromatiques polycycliques, ≠ nicotine) INDUIT le CYP1A2 et abaisse les concentrations plasmatiques. Piège majeur : lors d'un SEVRAGE tabagique (hospitalisation, arrêt), la levée de l'induction fait GRIMPER la clozapinémie/olanzapinémie de 50-70 % en 1-2 semaines → risque de surdosage (sédation, convulsions, myocardite, iléus). Anticiper une réduction de dose et un dosage plasmatique.",
        severite: "warning",
        condition: {
            med_keys: ["clozapine", "olanzapine"],
            contexte_clinique: "tabac"
        },
        alternatives: "À l'arrêt du tabac : réduire progressivement la clozapine/olanzapine (≈ -10 %/jour sur ~1 semaine, cible ~ -30 % à -50 %) sous contrôle de la clozapinémie. À la reprise du tabac : réajuster à la hausse. Les substituts nicotiniques n'ont PAS d'effet inducteur (c'est la combustion, pas la nicotine) — ne pas s'y fier pour maintenir l'induction."
    },
    {
        id: "SUP_PSYC_07", sources: ["Maudsley", "HAS"],
        titre: "Antipsychotique d'action prolongée (LAI/dépôt) : réversibilité lente",
        message: "Antipsychotique retard (LAI / dépôt : rispéridone, palipéridone, aripiprazole, halopéridol décanoate, zuclopenthixol, flupentixol…) : la molécule est libérée pendant des SEMAINES à des MOIS après la dernière injection. En cas d'effet indésirable (syndrome extrapyramidal, dyskinésie, sédation, hypotension, syndrome malin, allongement du QT), la réversibilité est LENTE — ne pas attendre d'amélioration rapide à l'arrêt. Toute décision de réduction/arrêt/switch doit anticiper ce relargage prolongé. La surveillance (métabolique, QTc, dyskinésie tardive) est identique aux formes orales.",
        severite: "info",
        condition: {
            contexte_clinique: "antipsychotique_lai"
        },
        alternatives: "Avantage : observance garantie (utile dans la psychose chronique). Contrepartie : réversibilité réduite → titration prudente, ne jamais surdoser un LAI pour un effet rapide (préférer une couverture orale transitoire). En cas d'effet indésirable grave : traitement symptomatique + attendre l'élimination ; ne pas ré-injecter. Documenter la date de la dernière injection dans le dossier."
    }
];


// ============================================================================
// 🔧 FONCTIONS D'ÉVALUATION COMPLÉMENTAIRES
// ============================================================================

/**
 * Recherche le statut PIM d'une DCI dans le dictionnaire.
 * @param {string} dci - DCI du médicament
 * @returns {Object|null} entrée PIM ou null
 */
function getPimStatus(dci) {
    if (!dci) return null;
    const key = dci.toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]/g, '');
    
    for (const [dictKey, entry] of Object.entries(PIM_DICT)) {
        const normalizedDictKey = dictKey.replace(/[^a-z0-9]/g, '');
        if (key.includes(normalizedDictKey) || normalizedDictKey.includes(key)) {
            return { dci_matched: dictKey, ...entry };
        }
    }
    return null;
}

/**
 * Génère un badge HTML de classification PIM pour un médicament donné.
 */
function renderPimBadges(dci) {
    const pim = getPimStatus(dci);
    if (!pim) return '';
    
    let badges = [];
    
    if (pim.priscus === "PIM") badges.push(`<span class="badge bg-danger" style="cursor:help;" title="PRISCUS 2.0 : MPI absolu${pim.priscus_cond ? ' — ' + pim.priscus_cond : ''}${pim.priscus_alt ? ' | Alt: ' + pim.priscus_alt : ''}">PRISCUS PIM</span>`);
    else if (pim.priscus === "PIM-B") badges.push(`<span class="badge bg-warning text-dark" style="cursor:help;" title="PRISCUS 2.0 : MPI conditionnel — ${pim.priscus_cond || 'Condition non précisée'}${pim.priscus_alt ? ' | Alt: ' + pim.priscus_alt : ''}">PRISCUS PIM-B</span>`);

    if (pim.forta === "D") badges.push(`<span class="badge bg-danger" style="cursor:help;" title="FORTA D : À éviter chez le sujet âgé${pim.forta_indication ? ' — ' + pim.forta_indication : ''}">FORTA-D</span>`);
    else if (pim.forta === "C") badges.push(`<span class="badge bg-warning text-dark" style="cursor:help;" title="FORTA C : Défavorable, alternatives préférables${pim.forta_indication ? ' — ' + pim.forta_indication : ''}">FORTA-C</span>`);
    else if (pim.forta === "B") badges.push(`<span class="badge bg-info" style="cursor:help;" title="FORTA B : Bénéfice limité, utilisation prudente${pim.forta_indication ? ' — ' + pim.forta_indication : ''}">FORTA-B</span>`);
    else if (pim.forta === "A") badges.push(`<span class="badge bg-success" style="cursor:help;" title="FORTA A : Bénéfice clairement démontré${pim.forta_indication ? ' — ' + pim.forta_indication : ''}">FORTA-A</span>`);

    if (pim.eu7pim) badges.push(`<span class="badge bg-secondary" style="cursor:help;" title="EU(7)-PIM : Listé comme MPI par le consensus européen${pim.risque_principal ? ' — ' + pim.risque_principal : ''}">EU7-PIM</span>`);
    if (pim.beers) badges.push(`<span class="badge bg-dark" style="cursor:help;" title="Beers 2023 (AGS) : MPI chez le sujet âgé${pim.beers_cond ? ' — ' + pim.beers_cond : ''}">Beers</span>`);
    if (pim.pimcheck) badges.push(`<span class="badge bg-primary" style="cursor:help;" title="PIM-Check : Interaction potentiellement inappropriée${pim.pimcheck_detail ? ' — ' + pim.pimcheck_detail : ''}">PIM-Check</span>`);
    
    if (badges.length === 0) return '';
    return `<div class="mt-1">${badges.join(' ')}</div>`;
}

/**
 * Génère un résumé PIM détaillé pour la fiche d'un médicament.
 */
// renderPimDetail supprimé : fonction de rendu jamais appelée (0 références)
// Le rendu PIM actif passe par renderPimBadges() et getPimStatus()
// ============================================================================
// 🔗 GERIA_CROSS_REF - Table de Correspondances Croisées Inter-Sources
// Version 1.0 - Mars 2026
// ============================================================================
// Ce fichier crée des GROUPES de règles cliniquement équivalentes,
// permettant d'afficher UNE SEULE alerte fusionnée (au lieu de doublons)
// avec TOUTES les sources qui la supportent.
// ============================================================================

const CROSS_REF_GROUPS = [

    // ========================================================================
    // GROUPE 1 : BENZODIAZÉPINES — Toutes situations confondues
    // ========================================================================
    {
        group_id: "GRP_BZD_GENERAL",
        theme: "Benzodiazépines chez le sujet âgé",
        description: "Regroupement de toutes les règles ciblant les BZD dans différents contextes (durée, insomnie, SCPD, chutes, insuffisance respiratoire). Chaque contexte reste distinct mais partage le même socle multi-sources.",
        merged_sources: ["STOPP3", "BEERS", "PRISCUS", "EU7PIM", "FORTA", "PIM_CHECK", "STOPPFRAIL"],
        // EV_K04 retiré : c'est un critère Z-drug, déclaré aussi dans GRP_ZDRUG, et
        // `enrichRuleWithCrossRef` retient le PREMIER groupe trouvé — il atterrissait ici.
        rule_ids: ["EV_D08", "EV_D09", "EV_D10", "EV_G04", "EV_K01"],
        pim_dict_keys: ["diazepam", "bromazepam", "alprazolam", "lorazepam", "oxazepam", "clorazepate", "prazepam", "nordazepam", "nitrazepam", "clobazam", "clonazepam", "lormetazepam", "zolpidem", "zopiclone"],
        // Une carte pour la molécule, les critères en complément — même choix que
        // GRP_ZDRUG et GRP_TCA. Sous lorazépam chez une chuteuse, « ≥ 4 semaines » et
        // « chuteur » sortaient en deux cartes rouges pour une seule conduite (sevrer).
        // La base de la carte est le membre le plus GRAVE (deduplicateAlerts) : une
        // insuffisance respiratoire (G04) ne peut pas être rétrogradée par la fusion.
        fusion_strategy: "merge_display",
        note: "Chaque règle a un contexte clinique différent (durée, insomnie, SCPD, chutes, IR). On garde les conditions distinctes mais on affiche le support multi-sources complet sur chacune."
    },

    // ========================================================================
    // GROUPE 2 : ANTIDÉPRESSEURS TRICYCLIQUES
    // ========================================================================
    {
        group_id: "GRP_TCA",
        theme: "Antidépresseurs tricycliques chez le sujet âgé",
        merged_sources: ["STOPP3", "BEERS", "PRISCUS", "FORTA", "EU7PIM"],
        rule_ids: ["EV_D01", "SUP_TCA_01", "EV_D02", "EV_FORTA_03", "EV_FORTA_04", "EV_SFGG_AD_08"],
        pim_dict_keys: ["amitriptyline", "clomipramine", "imipramine", "doxepine", "trimipramine", "nortriptyline", "maprotiline", "dosulepine"],
        fusion_strategy: "merge_display",  // fusionner en une alerte unique si mêmes meds détectés
        note: "EV_D01 (TCA + comorbidités) et EV_D02 (TCA en 1ère intention) couvrent des contextes différents. EV_FORTA_03/04 sont des cas particuliers (amitriptyline, doxépine) — à absorber dans l'alerte TCA générale avec mention spécifique."
    },

    // ========================================================================
    // GROUPE 3 : ANTIPSYCHOTIQUES + DÉMENCE / SCPD
    // ========================================================================
    {
        group_id: "GRP_AP_DEMENCE",
        theme: "Antipsychotiques dans la démence / SCPD",
        merged_sources: ["STOPP3", "BEERS", "FORTA", "PRISCUS", "EU7PIM"],
        rule_ids: ["EV_D05", "EV_D12", "EV_D16", "EV_D21", "EV_B18", "EV_K02", "EV_PRISC_02"],
        pim_dict_keys: ["haloperidol", "risperidone", "olanzapine", "chlorpromazine", "levomepromazine", "cyamemazine", "flupentixol", "fluphenazine", "pipotiazine", "amisulpride", "aripiprazole", "pimozide"],
        fusion_strategy: "distinct_context",
        note: "Contextes distincts : D5=SCPD>3m, D12=Parkinson/DCL, D15=SCPD>12sem, D16=hypnotique, D21=phénothiazine 1ère ligne, B18=maladie vasculaire, K2=chutes. Garder séparés mais enrichir les sources."
    },

    // ========================================================================
    // GROUPE 4 : ANTIHISTAMINIQUES H1 1ère GÉNÉRATION
    // ========================================================================
    {
        group_id: "GRP_ANTIH1_1G",
        theme: "Antihistaminiques H1 1ère génération",
        merged_sources: ["STOPP3", "BEERS", "PRISCUS", "EU7PIM", "FORTA"],
        rule_ids: ["EV_D24", "EV_D25", "EV_K06", "SUP_AH1_01"],
        pim_dict_keys: ["hydroxyzine", "dexchlorpheniramine", "promethazine", "diphenhydramine", "doxylamine", "mequitazine", "alimemazine", "chlorpheniramine", "brompheniramine", "carbinoxamine", "cyproheptadine"],
        fusion_strategy: "distinct_context",
        note: "D24=allergie/prurit, D25=insomnie, K6=chutes. Contextes différents, même classe."
    },

    // ========================================================================
    // GROUPE 5 : DIGOXINE — Toutes situations
    // ========================================================================
    {
        group_id: "GRP_DIGOXINE",
        theme: "Digoxine chez le sujet âgé",
        merged_sources: ["STOPP3", "BEERS", "FORTA", "PRISCUS", "EU7PIM", "PIM_CHECK"],
        rule_ids: ["EV_B01", "EV_B04", "EV_B21", "EV_E01", "EV_FORTA_02"],
        pim_dict_keys: ["digoxine"],
        fusion_strategy: "distinct_context",
        note: "B1=HFpEF, B4=bradycardie, B21=FA 1ère ligne, E1=IRC, FORTA_02=IC sans FA. Fusionner sources sur la fiche digoxine, garder contextes distincts."
    },

    // ========================================================================
    // GROUPE 6 : IPP AU LONG COURS
    // ========================================================================
    {
        group_id: "GRP_IPP",
        theme: "IPP au long cours (> 8 semaines)",
        merged_sources: ["STOPP3", "BEERS", "FORTA", "STOPPFRAIL", "REMEDIES", "PRISCUS", "EU7PIM", "PIM_CHECK"],
        rule_ids: ["EV_F02", "EV_SF05"],
        pim_dict_keys: ["omeprazole", "esomeprazole", "lansoprazole", "pantoprazole", "rabeprazole"],
        fusion_strategy: "merge_display",
        note: "F02 et SF05 ciblent exactement le même problème (IPP > 8 sem sans indication). Fusionner en une seule alerte avec toutes les sources."
    },

    // ========================================================================
    // GROUPE 7 : SULFAMIDES HYPOGLYCÉMIANTS À LONGUE DEMI-VIE
    // ========================================================================
    {
        group_id: "GRP_SULFA_HYPO",
        theme: "Sulfamides hypoglycémiants à longue demi-vie",
        merged_sources: ["STOPP3", "BEERS", "PRISCUS", "FORTA", "EU7PIM", "PIM_CHECK"],
        rule_ids: ["EV_J01"],
        pim_dict_keys: ["glibenclamide", "glimepiride", "gliclazide"],
        fusion_strategy: "merge_display",
        note: "Toutes les sources convergent. Le PIM_DICT ajoute la granularité par molécule (gliclazide = PIM-B conditionnel vs glibenclamide = PIM absolu)."
    },

    // ========================================================================
    // GROUPE 8 : AINS — Toutes situations
    // ========================================================================
    {
        group_id: "GRP_AINS",
        theme: "AINS chez le sujet âgé",
        merged_sources: ["STOPP3", "BEERS", "PRISCUS", "FORTA", "EU7PIM", "PIM_CHECK"],
        rule_ids: ["EV_B17", "EV_B19", "EV_C10", "EV_E04", "EV_H01", "EV_H02", "EV_H03", "EV_H07", "EV_H09", "SUP_PIMC_08"],
        pim_dict_keys: ["ibuprofene", "naproxene", "diclofenac", "piroxicam", "meloxicam", "ketoprofene", "celecoxib", "etoricoxib", "indometacine"],
        fusion_strategy: "distinct_context",
        note: "Nombreux contextes : B17=vasculaire, B19=IC, C10=anticoag, E4=IRC, H1=UGD, H2=HTA sévère, H3>3m, H7+corticoïde, H9=arthrose opioïde, PIMC_08=triple whammy. PRISCUS 2.0 apporte la granularité dose/durée par molécule."
    },

    // ========================================================================
    // GROUPE 9 : ANTIMUSCARINIQUES VÉSICAUX
    // ========================================================================
    {
        group_id: "GRP_ANTIMUSC",
        theme: "Antimuscariniques vésicaux",
        merged_sources: ["STOPP3", "BEERS", "PRISCUS", "FORTA", "EU7PIM"],
        rule_ids: ["EV_I01", "EV_I04", "EV_K12", "EV_PRISC_03"],
        pim_dict_keys: ["oxybutynine", "tolterodine", "solifenacine", "fesoterodine", "darifenacine", "trospium", "flavoxate"],
        fusion_strategy: "distinct_context",
        note: "I1=démence, I4=constipation, K12=chutes, PRISC_03=oxybutynine spécifique. Le PIM_DICT différencie le trospium (FORTA-B, pas PIM) du reste."
    },

    // ========================================================================
    // GROUPE 10 : STATINES — Déprescription chez fragile
    // ========================================================================
    {
        group_id: "GRP_STATINE_DEPRESC",
        theme: "Statines en prévention primaire / patient fragile",
        merged_sources: ["STOPP3", "STOPPFRAIL", "PIM_CHECK"],
        rule_ids: ["EV_B16", "EV_SF01", "SUP_PIMC_12"],
        pim_dict_keys: ["atorvastatine", "rosuvastatine", "simvastatine", "pravastatine", "fluvastatine"],
        fusion_strategy: "merge_display",
        note: "B16, SF01 et PIMC_12 convergent. Fusionner en une alerte unique : 'Réévaluer la statine si prévention primaire, fragilité ou > 85 ans'."
    },

    // ========================================================================
    // GROUPE 11 : INHIBITEURS ACÉTYLCHOLINESTÉRASE / MÉMANTINE
    // ========================================================================
    {
        group_id: "GRP_IACHE",
        theme: "IAChE / Mémantine — Surveillance et déprescription",
        merged_sources: ["STOPP3", "FORTA", "STOPPFRAIL", "REMEDIES", "PIM_CHECK"],
        rule_ids: ["EV_D19", "EV_SF06", "SUP_PIMC_06", "SUP_REM_03"],
        pim_dict_keys: ["donepezil", "rivastigmine", "galantamine", "memantine"],
        fusion_strategy: "distinct_context",
        note: "D17=bradycardie, D18=bradycardisant, D19=épilepsie, SF06=démence sévère, PIMC_06=ECG, REM_03=sans bénéfice. Contextes différents mais toutes les sources se complètent."
    },

    // Bradycardie sous IAChE : STOPP D17 (bradycardie), D18 (bradycardisant) et REMEDIES
    // (bêtabloquant + IAChE) sortaient en trois cartes, deux rouges, pour une conduite.
    {
        group_id: "GRP_IACHE_BRADY",
        theme: "Inhibiteur de l'acétylcholinestérase et bradycardie",
        merged_sources: ["STOPP3", "REMEDIES"],
        rule_ids: ["EV_D17", "EV_D18", "SUP_INT_008"],
        pim_dict_keys: [],
        fusion_strategy: "merge_display",
        note: "Une conduite : ECG, réduire ou arrêter le bradycardisant ou l'IAChE."
    },

    // ========================================================================
    // GROUPE 12 : ANTIHYPERTENSEURS CENTRAUX
    // ========================================================================
    {
        group_id: "GRP_ANTIHTA_CENTRAL",
        theme: "Antihypertenseurs d'action centrale",
        merged_sources: ["STOPP3", "BEERS", "PRISCUS", "EU7PIM", "FORTA"],
        rule_ids: ["EV_B11"],
        pim_dict_keys: ["methyldopa", "clonidine", "moxonidine", "rilmenidine"],
        fusion_strategy: "merge_display",
        note: "Consensus universel toutes sources. PIM_DICT fournit les alternatives par molécule."
    },

    // ========================================================================
    // GROUPE 13 : ANTICOAGULATION — FA et risque hémorragique
    // ========================================================================
    {
        group_id: "GRP_ANTICOAG_FA",
        theme: "Anticoagulation dans la FA — choix et associations",
        merged_sources: ["STOPP3", "BEERS", "PIM_CHECK"],
        rule_ids: ["EV_C04", "EV_C07", "EV_C10", "EV_C11", "EV_C12", "EV_C13", "EV_C14", "SUP_PIMC_09"],
        pim_dict_keys: ["ticlopidine", "prasugrel", "dipyridamole", "digoxine", "amiodarone"],
        fusion_strategy: "distinct_context",
        note: "Règles d'association anticoag+AAP (C4, PIMC_09), choix AVK vs AOD (C11), ISRS+anticoag (C12), dabigatran+diltiazem (C13), AOD+Pgp (C14). Garder distincts."
    },

    // ========================================================================
    // GROUPE 14 : NOOTROPIQUES / VASODILATATEURS CÉRÉBRAUX
    // ========================================================================
    {
        group_id: "GRP_NOOTROP",
        theme: "Nootropiques et vasodilatateurs cérébraux (efficacité non prouvée)",
        merged_sources: ["STOPP3", "STOPPFRAIL", "REMEDIES", "EU7PIM"],
        rule_ids: ["EV_D20", "SUP_REM_08"],
        pim_dict_keys: ["pentoxifylline", "piracetam", "nicergoline"],
        fusion_strategy: "distinct_context",
        note: "Chevauchement retiré : EV_D20 = nootropiques (ginkgo, piracétam) pour la démence ; SUP_REM_08 = vasodilatateurs cérébraux (pentoxifylline, naftidrofuryl, nicergoline). Jeux de médicaments désormais disjoints."
    },

    // ========================================================================
    // GROUPE 15 : FER ORAL — Déprescription
    // ========================================================================
    {
        group_id: "GRP_FER",
        theme: "Fer oral — Indication et durée",
        merged_sources: ["STOPPFRAIL", "REMEDIES"],
        rule_ids: ["EV_SF07", "SUP_REM_01"],
        pim_dict_keys: [],
        fusion_strategy: "merge_display",
        note: "SF07 et REM_01 convergent. Fusionner : 'Fer oral sans carence documentée ou > 3 mois sans vérification'."
    },

    // ========================================================================
    // GROUPE 16 : OPIOÏDES — Toutes situations
    // ========================================================================
    {
        group_id: "GRP_OPIOID",
        theme: "Opioïdes chez le sujet âgé",
        merged_sources: ["STOPP3", "BEERS", "PRISCUS", "FORTA", "EU7PIM"],
        rule_ids: ["EV_L01", "EV_H09", "EV_K07"],
        pim_dict_keys: ["tramadol", "codeine", "morphine", "oxycodone", "fentanyl", "buprenorphine", "pethidine"],
        fusion_strategy: "distinct_context",
        note: "L1=1ère intention douleur légère, L2=sans laxatif, H9=arthrose, K7=chutes. FORTA différencie les molécules (péthidine=D, morphine/oxycodone/buprénorphine=A)."
    },

    // Deux règles, une consigne : « opioïde sans laxatif ». STOPP L2 (info) et SYND_048
    // (ESMO) sortaient en deux cartes côte à côte. Une carte, la plus grave pour base.
    {
        group_id: "GRP_OPIOID_LAXATIF",
        theme: "Opioïde sans laxatif",
        merged_sources: ["STOPP3", "ESMO"],
        rule_ids: ["EV_SYND_048", "EV_L02"],
        pim_dict_keys: [],
        fusion_strategy: "merge_display",
        note: "L2 et SYND_048 disent la même conduite : laxatif prophylactique sous opioïde régulier."
    },

    // ========================================================================
    // GROUPE 17 : ANTISPASMODIQUES GI
    // ========================================================================
    {
        group_id: "GRP_ANTISPAS_GI",
        theme: "Antispasmodiques GI au long cours",
        merged_sources: ["REMEDIES", "EU7PIM", "PRISCUS"],
        rule_ids: ["SUP_REM_05", "SUP_EU7_04"],
        pim_dict_keys: ["mebeverine"],
        fusion_strategy: "merge_display",
        note: "Fusionner REM_05 et EU7_04 : 'Antispasmodiques GI au long cours — efficacité non prouvée en continu'."
    },

    // ========================================================================
    // GROUPE 18 : MÉTOCLOPRAMIDE / ANTIÉMÉTIQUES PROKINÉTIQUES
    // ========================================================================
    {
        group_id: "GRP_PROCINET",
        theme: "Métoclopramide et prokinétiques",
        merged_sources: ["STOPP3", "BEERS", "PRISCUS", "EU7PIM", "FORTA", "PIM_CHECK"],
        rule_ids: ["EV_F01", "EV_BEERS_04"],
        pim_dict_keys: ["metoclopramide", "domperidone", "metopimazine"],
        fusion_strategy: "merge_display",
        note: "F01 (Parkinson) et BEERS_04 (long cours) se complètent. PIM_DICT donne la granularité : domperidone=PIM-B conditionnel (dose/durée)."
    },

    // ========================================================================
    // GROUPE 19 : IC FE RÉDUITE — Piliers thérapeutiques (START)
    // ========================================================================
    {
        group_id: "GRP_IC_START",
        theme: "Piliers thérapeutiques de l'IC à FEVG réduite (HFrEF)",
        merged_sources: ["ESC_HF"],
        rule_ids: ["IN_B05", "IN_B06", "IN_B07", "IN_B08", "IN_B11"],
        pim_dict_keys: ["spironolactone", "empagliflozin", "dapagliflozin"],
        fusion_strategy: "merge_display",
        note: "Les 4 piliers HFrEF (IEC/ARA2/ARNI, BB, ARM, iSGLT2) + fer IV. Source unique affichée : ESC 2021/2023. STOPP3 et FORTA restent la base réglementaire mais ne sont pas affichés (ESC fait référence)."
    },

    // ========================================================================
    // GROUPE 20 : ANTIDIABÉTIQUES FRAGILE (STOPPFrail / REMEDIES)
    // ========================================================================
    {
        group_id: "GRP_DT2_FRAGILE",
        theme: "Antidiabétiques — Cibles assouplies chez le fragile",
        merged_sources: ["STOPPFRAIL", "BEERS", "PRISCUS", "FORTA"],
        rule_ids: ["EV_SF03", "EV_J01", "EV_J03"],
        pim_dict_keys: ["glibenclamide", "glimepiride", "gliclazide", "pioglitazone", "acarbose", "repaglinide"],
        fusion_strategy: "distinct_context",
        note: "SF03=HbA1c<8% fragile, J01=sulfamide longue demi-vie, J03=BB non sélectif+hypo. Complémentaires."
    },

    // ========================================================================
    // GROUPE 21 : DIURÉTIQUES — Surveillance et indication
    // ========================================================================
    {
        group_id: "GRP_DIURET",
        theme: "Diurétiques — Indication, surveillance, risques ioniques",
        merged_sources: ["STOPP3", "BEERS", "PIM_CHECK"],
        rule_ids: ["EV_B07", "EV_B08", "EV_B09", "EV_B09b", "EV_B10", "SUP_PIMC_02"],
        pim_dict_keys: ["furosemide"],
        fusion_strategy: "distinct_context",
        note: "B7=1ère intention HTA, B8=œdèmes sans IC, B9/9b=dyskaliémie/Na, B10=incontinence, PIMC_02=iono surveillance. Chaque contexte reste distinct."
    },

    // ========================================================================
    // GROUPE 22 : MYORELAXANTS
    // ========================================================================
    {
        group_id: "GRP_MYORELAX",
        theme: "Myorelaxants chez le sujet âgé",
        merged_sources: ["BEERS", "PRISCUS", "EU7PIM"],
        rule_ids: ["EV_BEERS_03"],
        pim_dict_keys: ["thiocolchicoside", "methocarbamol", "baclofene", "tizanidine"],
        fusion_strategy: "merge_display",
        note: "PIM universel selon Beers/PRISCUS. PIM_DICT donne la granularité (baclofène=PIM-B conditionnel)."
    },

    // ========================================================================
    // GROUPE 23 : Z-DRUGS (chevauchement avec BZD)
    // ========================================================================
    {
        group_id: "GRP_ZDRUG",
        theme: "Z-drugs (zolpidem, zopiclone)",
        merged_sources: ["STOPP3", "BEERS", "PRISCUS", "EU7PIM", "FORTA", "PIM_CHECK"],
        rule_ids: ["EV_D11", "EV_K04"],
        pim_dict_keys: ["zolpidem", "zopiclone"],
        // Une carte, deux critères. Même molécule, même conduite (sevrer l'hypnotique,
        // hygiène du sommeil, TCC-I) : les rendre séparément faisait lire deux fois
        // « arrêter la zopiclone » à deux lignes d'intervalle. Les deux messages restent
        // — le second en complément —, comme pour les tricycliques (GRP_TCA).
        fusion_strategy: "merge_display",
        note: "D11=≥2 sem insomnie, K4=chutes. Lié au GRP_BZD_GENERAL mais classe distincte."
    },

    // ========================================================================
    // GROUPE 24 : ISRS — Doses et risques
    // ========================================================================
    {
        group_id: "GRP_ISRS",
        theme: "ISRS — Doses maximales et hyponatrémie",
        merged_sources: ["STOPP3", "PIM_CHECK", "PRISCUS", "FORTA"],
        rule_ids: ["EV_D06", "EV_C12", "EV_PIM_03", "EV_PIM_04"],
        pim_dict_keys: ["citalopram", "escitalopram", "fluoxetine", "paroxetine", "sertraline", "fluvoxamine"],
        fusion_strategy: "distinct_context",
        note: "D6=hypoNa, C12=ISRS+anticoag+hémorragie, PIM03=citalopram>20mg, PIM04=escitalopram>10mg. Complémentaires."
    },

    // ========================================================================
    // GROUPE 25 : ANTIARYTHMIQUES CLASSE I/III
    // ========================================================================
    {
        group_id: "GRP_ANTIARYTHM",
        theme: "Antiarythmiques classe I et III",
        merged_sources: ["STOPP3", "PRISCUS", "EU7PIM", "PIM_CHECK"],
        rule_ids: ["EV_B06", "EV_PIM_01", "EV_PIM_02", "SUP_PIMC_07"],
        pim_dict_keys: ["amiodarone", "dronedarone", "flecainide", "propafenone"],
        fusion_strategy: "distinct_context",
        note: "B6=amiodarone 1ère ligne, PIM01=dronédarone+IC, PIM02=flécaïnide+cardiopathie, PIMC07=ECG surveillance."
    }
];

// ============================================================================
// 🔧 FONCTIONS DE FUSION D'ALERTES
// ============================================================================

/**
 * Enrichit les sources d'une règle avec les sources croisées du groupe.
 * Retourne la règle enrichie (sources + related_rules).
 */
function enrichRuleWithCrossRef(rule) {
    const group = CROSS_REF_GROUPS.find(g => g.rule_ids.includes(rule.id));
    if (!group) return rule;
    
    return {
        ...rule,
        cross_ref_group: group.group_id,
        cross_ref_theme: group.theme,
        all_sources: [...new Set([...rule.sources, ...group.merged_sources])],
        related_rules: group.rule_ids.filter(id => id !== rule.id),
        pim_dict_keys: group.pim_dict_keys || [],
        fusion_strategy: group.fusion_strategy
    };
}

/**
 * Filtre les alertes pour éviter les doublons de même groupe en mode merge_display.
 * Garde uniquement la première règle du groupe et y agrège toutes les infos.
 */
function deduplicateAlerts(alerts) {
    const seen = new Set();
    const result = [];
    
    alerts.forEach(alert => {
        const enriched = enrichRuleWithCrossRef(alert);
        
        if (enriched.fusion_strategy === "merge_display" && enriched.cross_ref_group) {
            if (seen.has(enriched.cross_ref_group)) return; // déjà affiché
            seen.add(enriched.cross_ref_group);
            
            // Trouver toutes les alertes du même groupe pour enrichir le message
            const groupAlerts = alerts.filter(a => {
                const e = enrichRuleWithCrossRef(a);
                return e.cross_ref_group === enriched.cross_ref_group;
            });
            
            // La carte fusionnée prend la base du membre le plus GRAVE, pas du premier
            // rencontré : sans quoi l'ordre d'arrivée déciderait de la couleur, et une
            // fusion pourrait baisser l'alarme.
            const _base = groupAlerts.reduce((m, a) => ((a.score || 0) > (m.score || 0) ? a : m), groupAlerts[0]);
            if (_base !== alert) Object.assign(enriched, enrichRuleWithCrossRef(_base));
            groupAlerts.sort((x, y) => (x === _base ? -1 : y === _base ? 1 : 0));
            // Fusionner les messages — garder les sources propres (pas cross-ref)
            const primarySources = [...new Set(groupAlerts.flatMap(a => a.sources || []))];
            const allMessages = groupAlerts.map(a => a.message);
            const allAlternatives = [...new Set(groupAlerts.map(a => a.alternatives).filter(Boolean))];

            result.push({
                ...enriched,
                sources: primarySources,
                sources_label: primarySources.map(s => GERIA_RECOS_DB.SOURCES[s] ? GERIA_RECOS_DB.SOURCES[s].nom : s).join(' | '),
                message: allMessages[0], // message principal
                complementary_messages: allMessages.slice(1),
                alternatives: allAlternatives.join(' — '),
                merged: true,
                merged_count: groupAlerts.length
            });
        } else {
            // Mode distinct_context : garder les sources propres à la règle
            result.push({
                ...enriched,
                sources: enriched.sources,
                sources_label: (enriched.sources || [])
                    .map(s => GERIA_RECOS_DB.SOURCES[s] ? GERIA_RECOS_DB.SOURCES[s].nom : s).join(' | ')
            });
        }
    });
    
    return result;
}

/**
 * Génère le rendu HTML enrichi avec badges PIM_DICT pour les alertes EVITER.
 */
function renderAlertesEviterEnriched(alertes) {
    const deduped = deduplicateAlerts(alertes);
    
    if (!deduped || deduped.length === 0) {
        return '<div class="alert alert-light">Aucune prescription inappropriée détectée.</div>';
    }
    
    return deduped.map(a => {
        const cls = a.severite === 'danger' ? 'danger alert-stopp' : 'warning';
        const icon = a.severite === 'danger' ? '🛑' : '⚠️';
        const mergeNote = a.merged ? `<small class="text-muted">(${a.merged_count} critères convergents fusionnés)</small>` : '';
        
        // Badges PIM par molécule (via PIM_DICT)
        let pimBadgesHtml = '';
        if (a.pim_dict_keys && a.pim_dict_keys.length > 0 && typeof renderPimBadges === 'function') {
            // Rechercher quels meds du patient sont dans le groupe
            const matchedDcis = a.pim_dict_keys.filter(k => {
                if (typeof activeMeds !== 'undefined') {
                    return activeMeds.some(m => m.dci && m.dci.toLowerCase().includes(k));
                }
                return false;
            });
            pimBadgesHtml = matchedDcis.map(d => renderPimBadges(d)).join('');
        }
        
        return `<div class="alert alert-${cls} shadow-sm">
            <strong>${icon} ${a.titre}</strong>
            <span class="badge bg-secondary float-end" style="font-size:0.7em;">${a.sources_label}</span>
            ${mergeNote}
            <br>${a.message}
            ${a.complementary_messages && a.complementary_messages.length > 0 ? 
                `<div class="mt-1 small text-muted">${a.complementary_messages.map(m => `• ${m}`).join('<br>')}</div>` : ''}
            ${pimBadgesHtml}
            ${a.alternatives ? `<br><em class="text-success small">💡 ${a.alternatives}</em>` : ''}
        </div>`;
    }).join('');
}

// CROSS_REF_STATS supprimé : objet informatif jamais lu par le code (dérivé de CROSS_REF_GROUPS)
