/* ============================================================================
 * indications_db.js — Indications (AMM / accès dérogatoire / hors AMM) et place
 * dans la stratégie (« nième ligne ») de chaque médicament, pour l'onglet
 * « Avis pharma » (grille de conciliation, app_conciliation.js).
 *
 * DOCTRINE — rien n'est écrit de mémoire :
 *   - une indication « AMM » reprend la rubrique 4.1 du RCP, relue dans la Base de
 *     données publique des médicaments (BDPM) ou l'EPAR de l'EMA (URL dans `rcp`) ;
 *   - une indication « AAC » (accès compassionnel) reprend les critères d'octroi
 *     publiés par l'ANSM ;
 *   - une indication « hors AMM » n'entre que si une recommandation la NOMME
 *     (référence obligatoire, test) — un usage courant sans source n'entre pas ;
 *   - une ligne (« 1re », « 2e »…) vient d'une recommandation lue au texte intégral,
 *     avec sa référence précise (item, page) et son CONTEXTE (sujet âgé, trouble
 *     neurocognitif…) : la même molécule n'a pas la même place partout.
 *   - une indication sans ligne publiée le DIT (« place non précisée par les
 *     sources retenues ») : l'absence de donnée n'est jamais une 1re ligne.
 *
 * `rang` : 1, 2, 3, 4 (ordre de la stratégie), ou null quand la source ne hiérarchise
 * pas. `avis` : 'eviter' quand la source déconseille la molécule dans l'indication
 * (ce n'est pas un rang). Lot 1 (6.03, 08/12/2026) : psychotropes du sujet âgé.
 * Lot 2a (6.13) : insuffisance cardiaque et fibrillation atriale (ESC 2026 IC, ESC 2024
 * FA, carnet STOPP/START). Une indication peut porter son propre `rcp` quand elle
 * relève d'une autre spécialité de la même DCI (Cardensiel / Detensiel).
 * Lot 2b-1 (6.24) : HTA (fiche mémo HAS 2016, carnet STOPP/START) — diurétiques,
 * inhibiteurs calciques, IEC, ARA2, bêtabloquants, alpha-bloquants, antihypertenseurs centraux.
 * Lot 2b-2 (6.34) : antiagrégants et hypolipémiants (guide HAS 2021 du syndrome coronarien
 * chronique, carnet STOPP/START, ESC 2024 FA ; hors maladie coronaire, place tirée du RCP).
 * Lot 2b-3 (6.44) : angor et post-infarctus (HAS 2021 SCC p. 43, 47 ; START p. 28), nitré,
 * vasodilatateurs, disopyramide, formes IV péri-opératoires.
 * Lot 3 (6.54) : antithrombotiques hors FA (SPLF 2019 MTEV), ASE (KDIGO 2012, START p. 33),
 * fer oral (HAS 2019, avis Ferinject), folates, vitamine B12, cilostazol (RCP harmonisé EMA).
 * 6.76 : ESC/EAS 2019 (PDF transmis) — ordre statine → ézétimibe → anti-PCSK9, fibrates, statine du sujet âgé.
 * 6.55 : ESC/EAS 2025 (mise à jour ciblée des dyslipidémies, PDF transmis) — non-statines si statine
 * impossible, acide bempédoïque, statine + ézétimibe d'emblée dans le SCA.
 * Lot 4a (6.65) : diabète de type 2 (HAS 2024, R.58-R.105 ; STOPP p. 15 sulfamides à longue durée d'action).
 * Lot 4b (6.75) : thyroïde (HAS 2022 hypo- et hyperthyroïdies), corticoïdes (STOPP p. 17, 22), THM (HAS 2025), endocrinologie.
 * Lot 5a (6.85) : goutte (ACR 2020), polyarthrite rhumatoïde (EULAR 2022), lupus (EULAR 2023), AINS (RCP, STOPP p. 16), myorelaxants.
 * Lot 5b (6.95) : opioïdes (RCP, START p. 41, STOPP p. 17, 25, 26), migraine (SFEMC 2021), douleur neuropathique (SFETD 2020).
 * Lot 6a-1 (7.05) : Parkinson (HAS 2016 annexes 5-6, NICE NG71 2017, DGN 2024, START p. 35, STOPP p. 19, 21).
 * Lot 6a-2 (7.15) : démences (NICE NG97 2018, NICE NG71 1.5, HAS CT 2016, START p. 35, STOPP p. 20).
 * Lot 6a-3 (7.25) : épilepsie (NICE NG217 2022 mis à jour, HAS 2020, STOPP p. 25).
 * Lots 6a-4 à 8a (7.35-8.05) : voir docs/plan_indications.md.
 * Lot 8b (8.15) : antihistaminiques, antitussifs, sevrage tabagique (STOPP p. 18, Beers 2023, SFD 2019, HAS 2014).
 * Lot 9 (8.25) : urologie et néphrologie (EAU 2026 homme et femme, KDIGO 2024 MRC, START p. 39, STOPP p. 15, 23, 25, Beers 2023).
 * Lot 10 (8.35) : os, vitamine D, calcium, vitamines (SFR/GRIO 2018, HAS CT 2026 romosozumab, EFNS 2010, START p. 33-34, STOPP p. 16, 24).
 * Lot 12a (8.45) : collyres antiglaucomateux, pilocarpine (EGS 2025 6e éd., NICE NG81 2022, EULAR Sjögren 2019).
 * Lot 12b (8.55) : antagonistes de l'endothéline, vasoconstricteur, mégestrol, somatropine, atropine, immunosuppresseurs, oncologie.
 * ============================================================================ */
(function (root) {
    'use strict';

    const SOURCES = {
        SFGG_SF3PA_SFPC_2026: {
            court: 'Consensus SFGG/SF3PA/SFPC 2026',
            ref: 'Houix M. et al. Optimizing antidepressant use in geriatric depression: expert consensus from French societies. Eur Psychiatry 2026;69:e72 — tableau 2 (57 items)',
            lecture: 'texte intégral'
        },
        SFGG_FCM_SF3PA_2024_SPC: {
            court: 'SFGG/FCM/SF3PA 2024 (SPC)',
            ref: 'Recommandations pour la prise en soins des symptômes psychologiques et comportementaux (SPC) dans les maladies neurocognitives — SFGG, Fédération des Centres Mémoire, SF3PA, 21/09/2024',
            lecture: 'texte intégral'
        },
        STOPP_START_2024: {
            court: 'STOPP/START v3 (carnet 2024)',
            ref: 'Les critères STOPP/START — outil d\'aide à la détection de la prescription médicamenteuse inappropriée chez la personne âgée de 65 ans ou plus, carnet v01.01.24',
            lecture: 'texte intégral'
        },
        RCP: {
            court: 'RCP (rubrique 4.1)',
            ref: 'Résumé des caractéristiques du produit — Base de données publique des médicaments (ANSM) ou EPAR (EMA), consulté le 08/12/2026',
            lecture: 'texte intégral'
        },
        ESC_HF_2026: {
            court: 'ESC 2026 (insuffisance cardiaque)',
            ref: 'Køber L, Adamo M et al. 2026 ESC Guidelines for the management of heart failure. Eur Heart J 2026;47:5346-5457 (doi 10.1093/eurheartj/ehag100) — Recommendation Table 5 et chapitre 9, tels que transcrits dans l\'onglet guidelines de GeriaAssist (PAT_002, PAT_003) depuis le texte intégral',
            lecture: 'texte intégral'
        },
        ESC_AF_2024: {
            court: 'ESC 2024 (fibrillation atriale)',
            ref: 'Van Gelder IC et al. 2024 ESC Guidelines for the management of atrial fibrillation. Eur Heart J 2024;45:3314-3414 (doi 10.1093/eurheartj/ehae176) — tables de recommandations 6 (p. 3342), 7 (p. 3344), 8 (p. 3346), 14 (p. 3351), 17 (p. 3356) et 18 (p. 3358), tableau 3 (nouvelles recommandations, p. 3322-3323) et figures de parcours AF-CARE (fig. 3 p. 3333, fig. 5 p. 3335, fig. 7 p. 3337)',
            lecture: 'texte intégral (PDF transmis par le prescripteur le 08/12/2026), tables de recommandations relues'
        },
        HAS_HTA_2016: {
            court: 'HAS 2016 (HTA)',
            ref: 'HAS. Fiche mémo « Prise en charge de l\'hypertension artérielle de l\'adulte », septembre 2016 (actualisation 2016 avec la SFHTA) — p. 5-10 et tableau 1 p. 10',
            lecture: 'texte intégral'
        },
        HAS_SCC_2021: {
            court: 'HAS 2021 (syndrome coronarien chronique)',
            ref: 'HAS. Guide du parcours de soins « Syndrome coronarien chronique », juillet 2021 — traitement médicamenteux p. 42-48',
            lecture: 'texte intégral'
        },
        ESC_EAS_LIPIDES_2025: {
            court: 'ESC/EAS 2025 (dyslipidémies, mise à jour)',
            ref: 'Mach F, Koskinas KC, Roeters van Lennep JE et al. 2025 Focused Update of the 2019 ESC/EAS Guidelines for the management of dyslipidaemias. Eur Heart J 2025;46:4359-4378 (doi 10.1093/eurheartj/ehaf190) — tables de recommandations 2 (p. 4369), 3 (p. 4370) et 5 (p. 4373)',
            lecture: 'texte intégral (PDF transmis par le prescripteur le 08/12/2026)'
        },
        ESC_EAS_LIPIDES_2019: {
            court: 'ESC/EAS 2019 (dyslipidémies)',
            ref: 'Mach F, Baigent C, Catapano AL et al. 2019 ESC/EAS Guidelines for the management of dyslipidaemias: lipid modification to reduce cardiovascular risk. Eur Heart J 2020;41:111-188 (doi 10.1093/eurheartj/ehz455) — tables de recommandations p. 145 (baisse du LDL-c), p. 148 (hypertriglycéridémie), p. 153 (sujet âgé) ; § 8.1.4.6 p. 139 et § 9.1.4.1 p. 151-152 (texte)',
            lecture: 'texte intégral (PDF transmis par le prescripteur le 09/12/2026) ; sur les points qu\'elle met à jour, la mise à jour ciblée de 2025 prévaut'
        },
        SPLF_MTEV_2019: {
            court: 'SPLF 2019 (maladie veineuse thromboembolique)',
            ref: 'Sanchez O, Benhamou Y, Bertoletti L et al. Recommandations de bonne pratique pour la prise en charge de la maladie veineuse thromboembolique chez l\'adulte. Version courte. Rev Mal Respir 2019;36:249-283 (doi 10.1016/j.rmr.2019.01.003) — R75-R90, R221-R222, R263-R268',
            lecture: 'texte intégral de la version courte'
        },
        KDIGO_ANEMIE_2012: {
            court: 'KDIGO 2012 (anémie de l\'IRC)',
            ref: 'KDIGO Clinical Practice Guideline for Anemia in Chronic Kidney Disease. Kidney Int Suppl 2012;2:279-335 — chapitres 2 (fer) et 3 (ASE), p. 283-285',
            lecture: 'texte intégral (chapitres de recommandations)'
        },
        HAS_CT_FERINJECT_2019: {
            court: 'HAS 2019 (avis Ferinject, place du fer)',
            ref: 'HAS, Commission de la transparence. Avis Ferinject (carboxymaltose ferrique), réévaluation, modifié le 19/03/2019 — place dans la stratégie thérapeutique p. 2, discussion p. 27',
            lecture: 'texte intégral'
        },
        HAS_DT2_2024: {
            court: 'HAS 2024 (diabète de type 2)',
            ref: 'HAS. Recommandation de bonne pratique « Stratégie thérapeutique du patient vivant avec un diabète de type 2 », validée par le Collège le 30/05/2024 — R.58-R.89 (stratégie médicamenteuse, p. 20-27) et R.90-R.105 (sujet âgé, p. 28-30)',
            lecture: 'texte intégral des recommandations (les dernières pages d\'annexes n\'ont pas été relues)'
        },
        HAS_HYPOTHYRO_2022: {
            court: 'HAS 2022 (hypothyroïdies de l\'adulte)',
            ref: 'HAS. Recommandation de bonne pratique « Prise en charge des hypothyroïdies chez l\'adulte », validée le 15/12/2022 (publiée en mars 2023) — accord d\'experts (AE) ; § 4.2-4.5 p. 13-15, § 6 p. 17-18, § 9 p. 21-22',
            lecture: 'texte intégral'
        },
        HAS_HYPERTHYRO_2022: {
            court: 'HAS 2022 (hyperthyroïdies)',
            ref: 'HAS. Recommandation de bonne pratique « Prise en charge des hyperthyroïdies en population générale », validée le 15/12/2022 — accord d\'experts (AE) ; § 4.1 p. 14-15, § 5.1-5.3 p. 16-17, § 6 p. 21-22',
            lecture: 'texte intégral'
        },
        HAS_CT_THM_2025: {
            court: 'HAS 2025 (réévaluation des THM)',
            ref: 'HAS, Commission de la transparence. Réévaluation sur saisine ministérielle des spécialités indiquées dans le traitement hormonal de la ménopause, avis du 24/09/2025 (CT-21190) — place dans la stratégie p. 2-4',
            lecture: 'texte intégral (les 20 000 derniers caractères, annexes, non relus)'
        },
        ACR_GOUTTE_2020: {
            court: 'ACR 2020 (goutte)',
            ref: 'FitzGerald JD, Dalbeth N, Mikuls T et al. 2020 American College of Rheumatology Guideline for the Management of Gout. Arthritis Care Res 2020;72:744-760 (doi 10.1002/acr.24180) — recommandations citées par question PICO (le texte ne les numérote pas)',
            lecture: 'texte intégral (PMC10563586), les 20 000 derniers caractères (références) non relus'
        },
        EULAR_PR_2022: {
            court: 'EULAR 2022 (polyarthrite rhumatoïde)',
            ref: 'Smolen JS, Landewé RBM, Bergstra SA et al. EULAR recommendations for the management of rheumatoid arthritis with synthetic and biological disease-modifying antirheumatic drugs: 2022 update. Ann Rheum Dis 2023;82:3-18 (doi 10.1136/ard-2022-223356) — tableau 2 (principes et recommandations 1-11)',
            lecture: 'texte intégral (les 20 000 derniers caractères non relus)'
        },
        EULAR_LUPUS_2023: {
            court: 'EULAR 2023 (lupus systémique)',
            ref: 'Fanouriakis A, Kostopoulou M, Andersen J et al. EULAR recommendations for the management of systemic lupus erythematosus: 2023 update. Ann Rheum Dis 2024;83:15-29 — tableau 1 p. 17',
            lecture: 'tableau des recommandations et texte jusqu\'aux références'
        },
        ANSM_AAC_DESURIC: {
            court: 'ANSM — accès compassionnel benzbromarone',
            ref: 'ANSM, tableau des accès dérogatoires : Desuric 100 mg (benzbromarone), AAC en cours, mise à jour du 11/04/2023',
            lecture: 'texte intégral'
        },
        ANSM_AAC_SIRDALUD: {
            court: 'ANSM — accès compassionnel tizanidine',
            ref: 'ANSM, tableau des accès dérogatoires : Sirdalud (tizanidine), AAC en cours, mise à jour du 07/02/2025',
            lecture: 'texte intégral'
        },
        SFEMC_MIGRAINE_2021: {
            court: 'SFEMC 2021 (migraine)',
            ref: 'Ducros A, de Gaalon S, Roos C et al. Revised guidelines of the French headache society for the diagnosis and management of migraine in adults. Part 2: Pharmacological treatment. Rev Neurol 2021;177:734-752 (doi 10.1016/j.neurol.2021.07.006) — recommandations citées par leur numéro (Rt), tableau 2 p. 737',
            lecture: 'texte intégral'
        },
        SFETD_DN_2020: {
            court: 'SFETD 2020 (douleur neuropathique)',
            ref: 'Moisset X, Bouhassira D, Attal N et al. Traitements pharmacologiques et non pharmacologiques de la douleur neuropathique : une synthèse des recommandations françaises. Douleur analg. 2020 (doi 10.3166/dea-2020-0113), version courte en français — tableau 1, p. 3-10',
            lecture: 'texte intégral de la version courte (la version longue, Rev Neurol 2020;176:325, non lue)'
        },
        HAS_PARKINSON_2016: {
            court: 'HAS 2016 (parcours Parkinson)',
            ref: 'HAS. Guide du parcours de soins « Maladie de Parkinson », septembre 2016 — annexe 5 (stade de début, p. 76-77, figure 1) et annexe 6 (stade avancé, p. 78-81, figure 2)',
            lecture: 'texte intégral (PDF transmis par l\'utilisateur) ; synthèse de recommandations de 2006 à 2011'
        },
        NICE_NG71_2017: {
            court: 'NICE NG71 (Parkinson, 2017)',
            ref: 'NICE guideline NG71. Parkinson\'s disease in adults, juillet 2017 — recommandations 1.3 (1re intention), 1.4 (traitement adjuvant), 1.5 (symptômes non moteurs)',
            lecture: 'page des recommandations lue en ligne, par extraits'
        },
        DGN_PARKINSON_2024: {
            court: 'DGN 2024 (Parkinson, traitement moteur)',
            ref: 'Höllerhage M, Becktepe J, Classen J et al. Pharmacotherapy of motor symptoms in early and mid-stage Parkinson\'s disease: guideline « Parkinson\'s disease » of the German Society of Neurology. J Neurol 2024;271:7071-7101 (doi 10.1007/s00415-024-12632-6)',
            lecture: 'texte intégral (PMC11561004), jusqu\'aux recommandations sur les fluctuations ; la fin n\'a pas été relue'
        },
        NICE_NG97_2018: {
            court: 'NICE NG97 (démences, 2018)',
            ref: 'NICE guideline NG97. Dementia: assessment, management and support for people living with dementia and their carers, juin 2018 — section 1.5 (interventions pharmacologiques : maladie d\'Alzheimer, démence à corps de Lewy, démences vasculaire et frontotemporale, produits à ne pas proposer)',
            lecture: 'page des recommandations lue en ligne, par extraits ; numéros des recommandations non affichés'
        },
        HAS_CT_ALZHEIMER_2016: {
            court: 'HAS CT 2016 (médicaments d\'Alzheimer)',
            ref: 'HAS, Commission de la transparence. Médicaments de la maladie d\'Alzheimer : un intérêt médical insuffisant pour justifier leur prise en charge par la solidarité nationale, communiqué du 21/10/2016 (avis du 25/01/2017) — SMR insuffisant pour Aricept, Reminyl, Exelon, Ebixa',
            lecture: 'communiqué lu en ligne ; avis détaillés non relus. Déremboursement au 01/08/2018'
        },
        NICE_NG217: {
            court: 'NICE NG217 (épilepsies)',
            ref: 'NICE guideline NG217. Epilepsies in children, young people and adults, 2022, version PDF à jour (© NICE 2024) — 4.1.2 (sujet âgé), 5.1 (crises tonico-cloniques généralisées : 5.1.1-5.1.8), 5.2 (crises focales : 5.2.1-5.2.6)',
            lecture: 'texte intégral des recommandations 5.1 et 5.2 (PDF lu en ligne)'
        },
        HAS_EPILEPSIE_2020: {
            court: 'HAS 2020 (épilepsies)',
            ref: 'HAS. Épilepsies : prise en charge des enfants et des adultes, recommandation de bonne pratique, octobre 2020 — R68 (crises focales), R73 (épilepsies généralisées idiopathiques), R191-R192 (personne âgée)',
            lecture: 'texte intégral des recommandations'
        },
        AAO_HNS_MENIERE_2020: {
            court: 'AAO-HNS 2020 (maladie de Ménière)',
            ref: 'Basura GJ et al. Clinical Practice Guideline: Ménière\'s Disease. Otolaryngol Head Neck Surg 2020;162(2S):S1-S55 — KAS 7 (suppresseurs vestibulaires, cure courte limitée aux crises, recommandation), KAS 9 (diurétiques et/ou bétahistine en traitement d\'entretien, option)',
            lecture: 'énoncés des recommandations lus (résumé du guideline publié par l\'AAO-HNS) ; texte intégral non relu'
        },
        BEERS_2023: {
            court: 'Beers 2023',
            ref: 'American Geriatrics Society 2023 updated AGS Beers Criteria. J Am Geriatr Soc 2023;71:2052-2081 — tableau 2 p. 2057 (antihistaminiques de 1re génération, dont dimenhydrinate et méclizine : éviter, qualité modérée, recommandation forte), p. 2058 (α1-bloquants comme antihypertenseurs) et p. 2062 (appareil digestif : IPP, métoclopramide, antispasmodiques anticholinergiques, huile minérale orale ; génito-urinaire : desmopressine dans la nycturie) ; tableau 3 p. 2066-2067 (démence et anticholinergiques ; SBAU de l\'homme, sauf antimuscariniques de l\'incontinence)',
            lecture: 'texte intégral'
        },
        HAS_CT_IPP_2020: {
            court: 'HAS 2020 (réévaluation des IPP)',
            ref: 'HAS, Commission de la transparence. Rapport de réévaluation des inhibiteurs de la pompe à protons chez l\'adulte et l\'enfant, avis définitif adopté le 23/09/2020 (CT-EVAL 493) — synthèse 01.3-01.4 p. 9-13 (ulcères p. 9-10, AINS p. 10, Zollinger-Ellison et RGO p. 11)',
            lecture: 'texte intégral des pages 1 à 97 (synthèse, comparateurs) ; la section 09 « place dans la stratégie » (p. 97-109) n\'a pas été relue'
        },
        AASLD_EASL_EH_2014: {
            court: 'AASLD/EASL 2014 (encéphalopathie hépatique)',
            ref: 'Vilstrup H et al. Hepatic Encephalopathy in Chronic Liver Disease: 2014 Practice Guideline by AASLD and EASL. Hepatology 2014;60:715-735 — recommandations 25 (lactulose après le 1er épisode, GRADE II-1, A, 1) et 26 (rifaximine en ajout au lactulose après le 2e épisode, GRADE I, A, 1), p. 31-32',
            lecture: 'texte intégral ; remplacée pour la grille par EASL 2022 (EASL_EH_2022), qui en reprend les recommandations'
        },
        EASL_EH_2022: {
            court: 'EASL 2022 (encéphalopathie hépatique)',
            ref: 'European Association for the Study of the Liver. EASL Clinical Practice Guidelines on the management of hepatic encephalopathy. J Hepatol 2022;77:807-824 — EH minime (covert) : disaccharides non absorbables (p. 812, LoE 3, forte) ; lactulose après le 1er épisode d\'EH clinique, 2-3 selles/j (p. 813, LoE 1, forte) ; rifaximine en ajout au lactulose après ≥ 1 épisode supplémentaire dans les 6 mois suivant le 1er (p. 813, LoE 2, forte) ; rifaximine avant un TIPS programmé (p. 814, LoE 2)',
            lecture: 'texte intégral (PDF transmis par Julien)'
        },
        MASCC_ESMO_2023: {
            court: 'MASCC/ESMO 2023 (nausées et vomissements chimio-induits)',
            ref: 'Herrstedt J et al. 2023 MASCC and ESMO guideline update for the prevention of chemotherapy- and radiotherapy-induced nausea and vomiting. ESMO Open 2024;9(2):102195 — risque élevé (NK1 + 5-HT3 + dexaméthasone + olanzapine, I A), carboplatine AUC ≥ 5 (NK1 + 5-HT3 + dexaméthasone, I A), risque modéré (5-HT3 + dexaméthasone, II C), risque faible (un seul antiémétique : dexaméthasone, 5-HT3 ou antidopaminergique comme le métoclopramide, II B)',
            lecture: 'texte intégral (les 20 000 derniers caractères, radiothérapie comprise, non relus)'
        },
        GINA_2026: {
            court: 'GINA 2026 (asthme)',
            ref: 'Global Initiative for Asthma. Summary Guide for Asthma Management and Prevention, 2026 (d\'après la Global Strategy 2026) — p. 15 (pas de β2-mimétique de courte durée seul), p. 23-26 (paliers, voie 1 corticoïde-formotérol, voie 2), p. 27 (antileucotriènes, théophylline orale non recommandée)',
            lecture: 'texte intégral du guide de synthèse (les 20 000 derniers caractères non relus)'
        },
        GOLD_2026: {
            court: 'GOLD 2026 (BPCO, rapport)',
            ref: 'Global Initiative for Chronic Obstructive Lung Disease. Global Strategy for the Diagnosis, Management, and Prevention of COPD, 2026 Report (v1.3) — p. 64-65 (traitement initial : groupe A un bronchodilatateur, de longue durée de préférence ; groupes B et E LABA + LAMA ; trithérapie d\'emblée dans le groupe E si éosinophiles ≥ 300/µL ; LABA + corticoïde inhalé non encouragé), p. 66 (suivi : exacerbation sous LABA + LAMA → trithérapie si éosinophiles ≥ 100/µL ; roflumilast si VEMS < 50 %, bronchite chronique et hospitalisation pour exacerbation), p. 69 (patient déjà sous LABA + corticoïde inhalé : poursuite possible s\'il est contrôlé), p. 92 (exacerbation : β2-mimétique de courte durée ± anticholinergique de courte durée ; méthylxanthines non recommandées)',
            lecture: 'rapport complet transmis par Julien (texte) ; figures 3.8-3.12 non relues, le texte qui les accompagne l\'a été'
        },
        ESC_ERS_HTP_2022: {
            court: 'ESC/ERS 2022 (hypertension pulmonaire)',
            ref: 'Humbert M, Kovacs G, Hoeper MM et al. 2022 ESC/ERS Guidelines for the diagnosis and treatment of pulmonary hypertension. Eur Respir J 2023;61:2200879 — Rec. Table 9 p. 60 (HTAP sans comorbidité cardiopulmonaire : association initiale ambrisentan + tadalafil ou macitentan + tadalafil, I B ; autres ARE + iPDE5, IIa B), Rec. Table 11 p. 63 (HTAP avec comorbidités cardiopulmonaires, surtout chez le sujet âgé : monothérapie initiale par iPDE5 ou ARE, IIa C), Rec. Table 10 (riociguat + iPDE5, III B), Rec. Table 22A p. 87 (traitements de l\'HTAP non recommandés dans l\'HTP du cœur gauche, III A)',
            lecture: 'texte intégral transmis par Julien'
        },
        EAU_MLUTS_2026: {
            court: 'EAU 2026 (troubles mictionnels de l\'homme)',
            ref: 'European Association of Urology. Guidelines on the Management of Non-neurogenic Male LUTS, édition 2026 — chapitre 5 : 5.2.1 α1-bloquants (« habituellement considérés comme le traitement médicamenteux de 1re ligne », forte), 5.2.2 inhibiteurs de la 5α-réductase (risque de progression, prostate > 40 mL, forte), 5.2.3 antimuscariniques (symptômes de remplissage ; pas si résidu > 150 mL), 5.2.4 agonistes β3, 5.2.5 inhibiteurs de la PDE5, 5.2.7 associations',
            lecture: 'chapitre 5 lu en ligne (uroweb.org) jusqu\'à la section 5.3.2 ; les 20 000 derniers caractères non relus'
        },
        EAU_FLUTS_2026: {
            court: 'EAU 2026 (troubles mictionnels de la femme)',
            ref: 'European Association of Urology. Guidelines on Non-neurogenic Female LUTS, édition 2026 — 4.1.4.a (rééducation vésicale en 1re ligne, forte), 4.1.4.b.1.d (anticholinergiques après échec du traitement conservateur, forte), 4.1.4.b.2.a (agonistes β3 après échec du traitement conservateur, forte), 4.1.4.b.3.c (anticholinergique au long cours avec prudence chez la femme âgée, évaluer la charge anticholinergique, forte)',
            lecture: 'chapitre 4 lu en ligne (uroweb.org) ; la partie incontinence d\'effort (duloxétine) non relue'
        },
        KDIGO_CKD_2024: {
            court: 'KDIGO 2024 (maladie rénale chronique)',
            ref: 'KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of CKD. Kidney Int 2024;105(4S):S117-S314 — PP 3.6.3 p. S159 (hyperkaliémie sous bloqueur du SRAA : faire baisser la kaliémie plutôt qu\'arrêter), PP 3.10.1-3.10.2 p. S160 (acidose métabolique : traitement pharmacologique si bicarbonate < 18 mmol/L, sans dépasser la normale), PP 3.11.2.1 (hyperkaliémie non urgente)',
            lecture: 'résumé officiel des recommandations et points de pratique (KDIGO, mis à jour 05/2026), texte intégral'
        },
        SFD_UCS_2019: {
            court: 'SFD 2019 (urticaire chronique spontanée)',
            ref: 'Société française de dermatologie, Centre de preuves en dermatologie. Recommandations pour la prise en charge de l\'urticaire chronique spontanée, novembre 2019 — algorithme : palier 1 anti-H1 de 2e génération à simple dose, palier 2 jusqu\'à quatre doses par jour, palier 3 omalizumab (privilégié) ou ciclosporine',
            lecture: 'algorithme de traitement lu en texte intégral ; texte long non relu'
        },
        HAS_TABAC_2014: {
            court: 'HAS 2014 (arrêt du tabac)',
            ref: 'HAS. Arrêt de la consommation de tabac : du dépistage individuel au maintien de l\'abstinence en premier recours, recommandation de bonne pratique, octobre 2014 — document « questions-réponses », 5 points clés : substituts nicotiniques en première intention, varénicline et bupropion en seconde intention seulement',
            lecture: 'document de synthèse « questions-réponses » lu en texte intégral ; recommandation complète non relue'
        },
        SFR_GRIO_OPM_2018: {
            court: 'SFR/GRIO 2018 (ostéoporose post-ménopausique)',
            ref: 'Briot K, Roux C, Thomas T et al. 2018 update of French recommendations on the management of postmenopausal osteoporosis. Joint Bone Spine 2018;85:519-530 (doi 10.1016/j.jbspin.2018.02.009) — encadré 3 p. 6 (fracture sévère : alendronate, risédronate, acide zolédronique, dénosumab ; acide zolédronique après fracture de hanche, grade A ; tériparatide si ≥ 2 fractures vertébrales, grade A ; voie parentérale préférée si troubles mnésiques, mauvaise observance, polymédication), p. 6-7 (raloxifène réservé au risque modéré : < 70 ans, pas de T-score fémoral ≤ −3, pas de risque de chute élevé, pas de fracture non vertébrale), p. 7 (calcium : apports alimentaires 1 000-1 200 mg/j d\'abord), p. 8 (25-OH D ≥ 30 ng/mL ; 800-1 200 UI/j ou 80 000-100 000 UI tous les 2-3 mois ; pas de 500 000-600 000 UI), p. 9 (arrêt du dénosumab : bisphosphonate 6-12 mois ; tériparatide suivi d\'un antirésorbeur)',
            lecture: 'texte intégral (version auteur, grio.org) ; ibandronate non cité ; romosozumab postérieur au texte'
        },
        HAS_CT_EVENITY_2026: {
            court: 'HAS CT 2026 (romosozumab)',
            ref: 'HAS, Commission de la Transparence, avis du 10/06/2026 (et du 10/03/2021) sur Evenity : SMR important uniquement chez la femme ménopausée de moins de 75 ans atteinte d\'ostéoporose sévère, avec au moins un antécédent de fracture sévère et sans antécédent coronarien ; SMR insuffisant ailleurs ; ASMR IV par rapport à l\'alendronate',
            lecture: 'résumé des avis (BDPM) ; avis complet non relu'
        },
        EGS_2025: {
            court: 'EGS 2025 (glaucome, 6e éd.)',
            ref: 'European Glaucoma Society. Terminology and Guidelines for Glaucoma, 6th edition. 2025 (Br J Ophthalmol, doi 10.1136/bjophthalmol-2025-egsguidelines) — Q2 et Q3 p. 21 (monothérapie initiale ; analogues des prostaglandines, médicament le plus efficace, 1er choix médical, preuve élevée, recommandation forte ; trabéculoplastie laser possible en 1re intention), « Choosing wisely » n° 11 p. 32',
            lecture: 'PDF de la 6e édition lu jusqu\'au 100 000e caractère (questions-recommandations et « Choosing wisely », p. 21-32) ; le chapitre II.3 sur le traitement médical (p. 159-206) n\'a pas été lu'
        },
        NICE_NG81: {
            court: 'NICE NG81 (glaucome, mise à jour 2022)',
            ref: 'NICE. Glaucoma: diagnosis and management. NG81, novembre 2017, mis à jour le 26 janvier 2022 — 1.4.6-1.4.8 (hypertonie oculaire), 1.4.17-1.4.22 (glaucome chronique à angle ouvert)',
            lecture: 'texte intégral (PDF de la recommandation)'
        },
        EULAR_SJOGREN_2019: {
            court: 'EULAR 2019 (Sjögren)',
            ref: 'Ramos-Casals M, Brito-Zerón P, Bombardieri S et al. EULAR recommendations for the management of Sjögren\'s syndrome with topical and systemic therapies. Ann Rheum Dis 2020;79:3-18 — principe général (traitements topiques de la sécheresse d\'abord) et recommandation sur la sécheresse buccale (stimulation pharmacologique par agoniste muscarinique si dysfonction modérée, LoE 1b, grade B)',
            lecture: 'texte en ligne (ard.bmj.com), recommandations ; numérotation non relevée'
        },
        EULAR_SSC_2023: {
            court: 'EULAR 2023 (sclérodermie systémique)',
            ref: 'Del Galdo F, Lescoat A, Conaghan PG et al. EULAR recommendations for the treatment of systemic sclerosis: 2023 update. Ann Rheum Dis 2025;84:29-40 — tableau 1, ulcères digitaux (iPDE5 et/ou iloprost IV pour les traiter, LoE 1a, A ; bosentan pour réduire le nombre de nouveaux ulcères, LoE 1a, A)',
            lecture: 'texte intégral (dépôt institutionnel)'
        },
        ANSM_VASOCONSTRICTEURS_2023: {
            court: 'ANSM 2023 (vasoconstricteurs oraux)',
            ref: 'ANSM. « En cas de rhume, évitez les médicaments vasoconstricteurs par voie orale ! », 22/10/2023, mis à jour le 10/12/2024 (infarctus, AVC, PRES, syndrome de vasoconstriction cérébrale réversible)',
            lecture: 'texte intégral (site de l\'ANSM)'
        },
        KDIGO_GREFFE_2009: {
            court: 'KDIGO 2009 (transplantation rénale)',
            ref: 'KDIGO Transplant Work Group. KDIGO clinical practice guideline for the care of kidney transplant recipients. Am J Transplant 2009;9 Suppl 3:S1-S155 — chapitre 2 p. S10 (tacrolimus en inhibiteur de la calcineurine de 1re intention, 2A ; mycophénolate en antiprolifératif de 1re intention, 2B)',
            lecture: 'chapitre 2 (immunosuppression initiale d\'entretien), texte intégral'
        },
        BAD_ONYCHO_2014: {
            court: 'BAD 2014 (onychomycoses)',
            ref: 'Ameen M et al. British Association of Dermatologists\' guidelines for the management of onychomycosis 2014. Br J Dermatol 2014;171:937-958 — terbinafine (§ 10.2.2, A, 1+, p. 944), supérieure à l\'itraconazole dans l\'onychomycose à dermatophyte (§ 10.2.4, p. 945-946), qui est l\'alternative ; fluconazole si terbinafine et itraconazole mal tolérés (§ 10.2.5, B, p. 946) ; efficacité moindre après 65 ans (p. 946)',
            lecture: 'texte en ligne (copie qmplus.qmul.ac.uk), lu jusqu\'au caractère 100 000 sur 120 000 ; la fin (tableaux de synthèse p. 951-953, références) n\'a pas été relue'
        },
        EFNS_WERNICKE_2010: {
            court: 'EFNS 2010 (encéphalopathie de Wernicke)',
            ref: 'Galvin R, Bråthen G, Ivashynka A et al. EFNS guidelines for diagnosis, therapy and prevention of Wernicke encephalopathy. Eur J Neurol 2010;17:1408-1418 — rec. 5 (thiamine 200 mg trois fois par jour, de préférence IV, avant tout apport glucidique, niveau C), rec. 8 (thiamine parentérale à tout sujet à risque admis aux urgences)',
            lecture: 'résumé (PubMed) ; texte intégral non relu'
        },
        ANSM_AAC_PIMAVANSERINE: {
            court: 'ANSM — accès compassionnel pimavansérine',
            ref: 'ANSM, tableau des accès dérogatoires : Nuplazid (pimavansérine), critères d\'octroi mis à jour le 22/04/2026',
            lecture: 'page lue en ligne'
        },
        ANSM_AAC_TRAZODONE: {
            court: 'ANSM — accès compassionnel trazodone',
            ref: 'ANSM, tableau des accès dérogatoires : Trazolan / Trittico (trazodone), mise à jour du 06/05/2026',
            lecture: 'texte intégral'
        }
    };

    const BDPM = id => 'https://base-donnees-publique.medicaments.gouv.fr/medicament/' + id + '/extrait';
    const L = (rang, contexte, source, ref, texte) => ({ rang, contexte, source, ref, texte: texte || '' });
    const EVITER = (contexte, source, ref, texte) => ({ rang: null, avis: 'eviter', contexte, source, ref, texte: texte || '' });
    const SA = 'sujet âgé';
    const TNC = 'trouble neurocognitif';
    const C26 = 'SFGG_SF3PA_SFPC_2026', SPC = 'SFGG_FCM_SF3PA_2024_SPC';

    // Indications partagées par plusieurs antidépresseurs ou antipsychotiques : une seule
    // rédaction, pour qu'une correction de source ne laisse pas de copie divergente.
    const AGITATION_TNC_ISRS = (mol, texte) => ({
        id: 'agitation_tnc', libelle: 'Agitation, agressivité, irritabilité au cours d\'un trouble neurocognitif', statut: 'hors_amm',
        lignes: [L(1, TNC, SPC, 'p. 45-46', 'ISRS = 1re intention pharmacologique, après échec des approches non médicamenteuses. ' + texte)]
    });
    const DELIRES_TNC_ISRS = {
        id: 'delires_tnc', libelle: 'Idées délirantes ou hallucinations d\'un trouble neurocognitif, avec symptômes anxieux ou dépressifs', statut: 'hors_amm',
        lignes: [L(1, TNC, SPC, 'chapitre « Délires et hallucinations », p. 70', 'ISRS (citalopram, escitalopram, sertraline) en monothérapie si symptômes légers avec composante anxio-dépressive, ou si contre-indication aux antipsychotiques.')]
    };
    const AGRESSIVITE_TNC_APA = (texte, rang) => ({
        id: 'agressivite_tnc', libelle: 'Agressivité ou symptômes psychotiques sévères d\'un trouble neurocognitif', statut: 'hors_amm',
        lignes: [rang === 'eviter'
            ? EVITER(TNC, SPC, 'p. 38-39', texte)
            : L(rang || 2, TNC, SPC, 'p. 38-41', 'Antipsychotique atypique réservé aux troubles sévères (NPI) résistant aux approches non médicamenteuses ; dans l\'agitation, les ISRS sont la 1re intention pharmacologique (p. 45). Arrêt si pas de réponse à 6 semaines. ' + (texte || ''))]
    });
    const EDM_SA_ISRS = ref => L(1, SA, C26, ref, 'ISRS en 1re intention dans l\'épisode dépressif caractérisé du sujet âgé.');
    const EDM_SA_IRSN = L(2, SA, C26, 'item 13', 'Après échec d\'un ISRS ou de la mirtazapine, en l\'absence d\'HTA mal contrôlée (contre-indication des IRSN).');
    // Lot 6b-1 : tricycliques et autres antidépresseurs (consensus 2026, carnet STOPP p. 18).
    const TCA_EDM = [
        L(2, SA, 'STOPP_START_2024', 'p. 18', 'STOPP : tricyclique en 1re intention pour une dépression majeure.'),
        EVITER(SA, C26, 'items 9, 14 et 40', 'Jamais en 1re ligne ; antidépresseurs à charge anticholinergique élevée à éviter chez le sujet âgé.')
    ];
    const TCA_DN = [
        L(1, 'Douleur neuropathique', 'SFETD_DN_2020', 'tableau 1, p. 3-4', 'Tricycliques en 1re intention, comme la gabapentine et les IRSN.'),
        L(null, SA, 'SFETD_DN_2020', 'p. 3 et 10', 'Chez le sujet âgé, tricycliques en 2e intention (accord d\'experts) ; non recommandés après 70 ans aux doses étudiées (p. 3).')
    ];
    const NOTE_IMAO = 'Consensus 2026 (discussion, p. 9) : comme la clomipramine, les IMAO sont réservés au dernier recours, après avis spécialisé, idéalement à l\'hôpital. Jamais associés à un ISRS, un IRSN ou un tricyclique (item 50).';
    // Lot 6b-2 : benzodiazépines, hypnotiques, anxiolytiques (SFGG 2024 SPC p. 51-52, 79-80, 95-96 ; Beers 2023).
    const NOTE_BEERS_BZD = 'Beers 2023 (tableau 2 p. 2060) : benzodiazépines à éviter chez le sujet âgé (troubles cognitifs, delirium, chutes, fractures), sauf épilepsie, TCSP, sevrage alcoolique ou en benzodiazépines, anxiété généralisée sévère, anesthésie. STOPP : au-delà de 4 semaines (p. 18), chutes récurrentes (p. 25).';
    const NOTE_BEERS_HYPNO = 'Beers 2023 (tableau 2 p. 2060) : benzodiazépines et hypnotiques Z à éviter chez le sujet âgé, l\'insomnie ne figurant pas parmi les exceptions. STOPP : hypnotique au-delà de 2 semaines (p. 19), chutes récurrentes (p. 25).';
    const NOTE_SPC_ANXIO = 'Dans les SPC d\'un TNC, la SFGG ne retient que des molécules à demi-vie courte sans métabolite actif : alprazolam, lorazépam, oxazépam (p. 51).';
    const BZD_LONGUE_TNC = EVITER(TNC, SPC, 'p. 51 et 95', 'Benzodiazépine à demi-vie longue : dans les SPC, molécules à demi-vie courte et sans métabolite actif seulement ; en crise, midazolam ou lorazépam préférés au diazépam et au clorazépate.');
    const HYPNO_BZD = L(2, TNC, SPC, 'p. 51-52', 'Hypnotique en 2e intention après les thérapies non médicamenteuses, insomnie sévère, court terme ; la SFGG ne retient que la zopiclone dans son tableau ; pas d\'hypnotique si une benzodiazépine est déjà prescrite.');
    const AH1_BEERS = EVITER(SA + ' (antihistaminique H1 de 1re génération)', 'BEERS_2023', 'tableau 2 p. 2057', 'Éviter : fortement anticholinergique, tolérance à l\'usage hypnotique.');
    const AH1_ALLERGIE = L(2, 'allergie ou prurit', 'STOPP_START_2024', 'p. 18', 'STOPP : antihistaminique de 1re génération inapproprié en 1re ligne d\'une allergie ou d\'un prurit.');
    const AH1_UCS = L(2, 'urticaire chronique', 'SFD_UCS_2019', 'algorithme', 'L\'algorithme commence par un anti-H1 de 2e génération ; aucune place pour un anti-H1 de 1re génération.');
    const AH2_UCS = [L(1, 'urticaire chronique spontanée', 'SFD_UCS_2019', 'algorithme, paliers 1-2', 'Anti-H1 de 2e génération à simple dose ; en cas d\'échec, jusqu\'à quatre doses par jour (hors AMM au-delà de la dose du RCP), avant omalizumab.')];
    const NOTE_AH2_RHINITE = 'Aucune recommandation sur la rhinite allergique relue dans ce lot. STOPP p. 18 réserve les anti-H1 de 1re génération à la 2e ligne d\'une allergie : un anti-H1 de 2e génération est le choix attendu chez le sujet âgé.';
    const NOTE_AH1_RHUME = 'Association à visée symptomatique du rhume : aucune recommandation ne lui donne de place. Anti-H1 de 1re génération (atropinique, sédatif) : RCP 4.4, prudence chez le sujet âgé (hypotension orthostatique, sédation, constipation, rétention urinaire).';
    // Urologie et néphrologie (lot 9) — EAU 2026, KDIGO 2024, carnet STOPP/START p. 15, 23, 25, 39, Beers 2023.
    const HBP_A1_EAU = L(1, 'symptômes du bas appareil urinaire modérés à sévères', 'EAU_MLUTS_2026', '5.2.1', 'α1-bloquant : habituellement le traitement médicamenteux de 1re ligne (recommandation forte).');
    const HBP_5ARI = [L(null, 'SBAU modérés à sévères avec risque de progression (prostate > 40 mL)', 'EAU_MLUTS_2026', '5.2.2, 5.2.7.a', 'Seul ou associé à un α1-bloquant ; effet lent (plusieurs mois), effets sexuels à annoncer.'),
        L(null, 'prostatisme symptomatique sans indication de résection', 'STOPP_START_2024', 'p. 39', 'START : α1-bloquant + inhibiteur de la 5α-réductase.')];
    const NOTE_ANTIM = 'STOPP p. 25 : à éviter dans l\'hyperactivité vésicale chez le patient à risque de chutes. STOPP p. 23 : à éviter en cas de démence, déclin cognitif, constipation, glaucome à angle fermé ou prostatisme persistant (résidu > 200 mL) ; Beers 2023 tableau 3 p. 2066 (démence). EAU femme 4.1.4.b.3.c : prudence au long cours chez la femme âgée, évaluer la charge anticholinergique.';
    const HAV_ANTIM = [L(1, 'hyperactivité vésicale de la femme, après échec de la rééducation vésicale', 'EAU_FLUTS_2026', '4.1.4.b.1.d', 'Anticholinergique (forme LP de préférence) ou agoniste β3 ; si inefficace, augmenter la dose, changer de molécule ou associer un agoniste β3.'),
        L(null, 'symptômes de remplissage de l\'homme', 'EAU_MLUTS_2026', '5.2.3, 5.2.7.b', 'Seul, ou ajouté à un α1-bloquant si les symptômes de remplissage persistent ; pas si résidu post-mictionnel > 150 mL.')];
    const PDE5_DE = L(1, 'dysfonction érectile invalidante', 'STOPP_START_2024', 'p. 39', 'START : inhibiteur de la PDE-5.');
    const NOTE_PDE5 = 'STOPP p. 11 : à éviter en cas d\'angor traité par dérivés nitrés ou de décompensation cardiaque sévère avec hypotension (PAS < 90 mmHg).';
    const NOTE_HYPERK = 'Aucune recommandation lue ne hiérarchise les chélateurs du potassium. KDIGO 2024 (PP 3.6.3) : sous bloqueur du SRAA, faire baisser la kaliémie plutôt que réduire ou arrêter le bloqueur.';
    // Os, vitamine D, calcium, vitamines (lot 10) — SFR/GRIO 2018, carnet START p. 33-34, HAS CT 2026, EFNS 2010.
    const OPM_BP = L(1, 'ostéoporose post-ménopausique avec fracture ou T-score abaissé', 'SFR_GRIO_OPM_2018', 'encadré 3 p. 6-7', 'Alendronate, risédronate, acide zolédronique ou dénosumab, sans hiérarchie entre eux ; voie parentérale préférée si troubles mnésiques, mauvaise observance ou polymédication.');
    const OPM_START = L(null, 'ostéoporose confirmée, fracture de fragilité ou T-score < −2,5', 'STOPP_START_2024', 'START p. 34', 'START : vitamine D (800-1 000 UI/j) + calcium (1-1,2 g/j) + inhibiteur de la résorption osseuse ou anabolique.');
    const NOTE_BP_CORTICO = 'START p. 34 : corticothérapie systémique > 3 mois → vitamine D + calcium + bisphosphonate. L\'AMM de cette spécialité (rubrique 4.1 relue) ne couvre pas l\'ostéoporose cortico-induite : à rapprocher de l\'acide zolédronique, du dénosumab ou du tériparatide, qui l\'ont.';
    const NOTE_STOPP_BP = 'STOPP p. 16 : bisphosphonate oral à éviter en cas d\'atteinte digestive haute (dysphagie, œsophagite, gastrite, ulcère, saignement digestif haut). STOPP p. 24 : à éviter si DFG < 30 mL/min/1,73 m².';
    const VITD_CARENCE = [L(1, 'ostéoporose ; sujet âgé', 'SFR_GRIO_OPM_2018', 'p. 8', 'Objectif 25-OH D ≥ 30 ng/mL ; entretien 800-1 200 UI/j, ou 80 000-100 000 UI tous les 2-3 mois ; pas de doses de 500 000-600 000 UI (délétères).'),
        L(null, 'confinement au domicile, chutes, ostéopénie', 'STOPP_START_2024', 'START p. 34', 'START : cholécalciférol 800-1 000 UI/j.')];
    const CA_APPOINT = [L(null, 'ostéoporose', 'SFR_GRIO_OPM_2018', 'p. 7', 'Apports alimentaires de 1 000-1 200 mg/j d\'abord ; supplément seulement si apports insuffisants. Le calcium seul ne réduit pas les fractures et a été associé à des événements cardiovasculaires.'),
        L(null, 'ostéoporose confirmée ou corticothérapie > 3 mois', 'STOPP_START_2024', 'START p. 34', 'START : calcium 1-1,2 g/j avec vitamine D et traitement anti-ostéoporotique.')];
    const NOTE_ANALOGUE_D = 'Dérivé 1α-hydroxylé : ne corrige pas une carence en vitamine D native (25-OH D), qui se traite par cholécalciférol. KDIGO MRC-TMO 2017 non relue.';
    // Lot 12a : collyres antiglaucomateux, pilocarpine — EGS 2025, NICE NG81, EULAR Sjögren 2019.
    const GLAU = 'glaucome à angle ouvert ou hypertonie oculaire';
    const PGA_1 = [L(1, GLAU, 'EGS_2025', 'Q3 p. 21', 'Analogue des prostaglandines : médicament le plus efficace, 1er choix médical (preuve élevée, recommandation forte) ; traitement débuté en monothérapie (Q2), trabéculoplastie laser possible en 1re intention.'),
        L(1, GLAU, 'NICE_NG81', '1.4.6 ; 1.4.17', 'PGA générique en 1re intention (si la trabéculoplastie sélective n\'est pas retenue ou en attendant) ; en cas d\'intolérance, d\'abord un autre PGA générique (1.4.7).')];
    const BB_COLLYRE = L(2, GLAU, 'NICE_NG81', '1.4.7 ; 1.4.8 ; 1.4.20', 'Bêtabloquant après le PGA : s\'il n\'est pas toléré (après un autre PGA générique), ou en ajout d\'une autre classe si la PIO reste trop haute.');
    const NOTE_BB_COLLYRE = 'Passage systémique (bradycardie, bronchospasme, cumul avec un bêtabloquant oral) : contre-indications du RCP 4.3 (Timoptol : asthme, BPCO sévère, bradycardie sinusale, BAV 2-3 non appareillé, insuffisance cardiaque avérée). NICE 1.4.2 : vérifier comorbidités et interactions avant tout traitement. EGS 2025, chapitre II.3 (classes) non relu.';
    const GLAU_AJOUT = L(2, 'PIO insuffisamment abaissée sous une 1re classe', 'NICE_NG81', '1.4.8 ; 1.4.20', 'Médicament d\'une autre classe en ajout (bêtabloquant, inhibiteur de l\'anhydrase carbonique ou sympathomimétique), ou trabéculoplastie, ou chirurgie.');
    const GLAU_INTOL = L(3, 'intolérance au traitement en cours', 'NICE_NG81', '1.4.7', 'Après un autre PGA générique puis un bêtabloquant : PGA non générique, inhibiteur de l\'anhydrase carbonique, sympathomimétique, myotique ou association.');
    // Lot 12b : immunosuppresseurs — KDIGO 2009 (greffe rénale), EULAR 2023 (lupus).
    const GREFFE_ICN1 = L(1, 'transplantation rénale', 'KDIGO_GREFFE_2009', 'chapitre 2 p. S10', 'Tacrolimus en inhibiteur de la calcineurine de 1re intention (2A), associé à un antiprolifératif, avec ou sans corticoïde.');
    const GREFFE_ICN2 = L(2, 'transplantation rénale', 'KDIGO_GREFFE_2009', 'chapitre 2 p. S10', 'Le tacrolimus est suggéré de préférence à la ciclosporine en 1re intention (2A).');
    const GREFFE_AP1 = L(1, 'transplantation rénale', 'KDIGO_GREFFE_2009', 'chapitre 2 p. S10', 'Mycophénolate en antiprolifératif de 1re intention (2B).');
    const GREFFE_AP2 = L(2, 'transplantation rénale', 'KDIGO_GREFFE_2009', 'chapitre 2 p. S10-S11', 'Le mycophénolate est suggéré de préférence à l\'azathioprine (moins de rejets aigus), arbitrage selon coût et tolérance.');
    const LUPUS_IS = L(2, 'lupus systémique non rénal', 'EULAR_LUPUS_2023', 'tableau 1 p. 17, rec. 3', 'Ajout d\'un immunosuppresseur (méthotrexate 1b/B, azathioprine 2b/C, mycophénolate 2a/B) si l\'hydroxychloroquine, seule ou avec corticoïde, ne suffit pas ou si la corticothérapie ne descend pas sous 5 mg/j.');
    const NOTE_ONCO = 'Place décidée en réunion de concertation pluridisciplinaire d\'oncologie : aucune recommandation lue pour ce chantier.';
    // Lot 6b-3 : antipsychotiques restants (SFGG 2024 SPC p. 38, 41-42 ; carnet STOPP p. 20).
    const PHENO_PSY = L(2, SA, 'STOPP_START_2024', 'STOPP D21', 'Phénothiazine réservée à la seconde ligne dans la psychose et les symptômes non cognitifs de la démence.');
    const SPC_FOND_AP1 = (ref, texte) => ({ id: 'spc_fond', libelle: 'Traitement de fond des SPC d\'un trouble neurocognitif', statut: 'hors_amm', lignes: [
        EVITER(TNC, SPC, ref || 'p. 42', texte || 'Antipsychotique classique ou de 1re génération : non recommandé dans les SPC des maladies neurocognitives.')] });
    const NOTE_AP_RETARD = 'SFGG 2024 (p. 41) : antipsychotiques retard non recommandés dans les SPC (risque iatrogène élevé, aucune étude).';
    // Lot 7a : antisécrétoires (HAS CT 2020 + STOPP/START p. 14, 30-31).
    const IPP_RGO = L(null, 'RGO symptomatique, après échec des mesures hygiéno-diététiques', 'HAS_CT_IPP_2020', 'p. 11', 'Antiacide, alginate, anti-H2 ou IPP, sans hiérarchie entre eux ; IPP 4 semaines au plus, puis réévaluation et dose minimale efficace.');
    const IPP_OESO = L(1, 'RGO sévère, œsophagite, sténose peptique', 'STOPP_START_2024', 'START p. 30', 'IPP.');
    const IPP_ENTRETIEN = L(null, 'traitement prolongé', 'HAS_CT_IPP_2020', 'p. 11', 'Justifié seulement en œsophagite de grade C ou D (Los Angeles), endobrachyœsophage ou RGO non érosif documenté répondant aux IPP ; dose minimale efficace (demi-dose le plus souvent).');
    const ANTISEC_UGD = L(1, 'ulcère sans Helicobacter pylori', 'HAS_CT_IPP_2020', 'p. 9', 'Antisécrétoire (IPP ou anti-H2) à pleine dose pendant 4 semaines.');
    const IPP_HP = [L(1, 'ulcère à Helicobacter pylori', 'HAS_CT_IPP_2020', 'p. 10', 'IPP associé à l\'antibiothérapie d\'éradication.'),
        L(1, 'ulcère à Helicobacter pylori', 'STOPP_START_2024', 'START p. 30', 'Traitement d\'éradication : IPP + antibiotiques, 10 jours.')];
    const IPP_AINS_PREV = [L(1, 'AINS chez le patient à risque (≥ 65 ans, antécédent d\'ulcère, antiagrégant, anticoagulant ou corticoïde associé)', 'HAS_CT_IPP_2020', 'p. 10', 'Pas d\'IPP systématique sous AINS ; arrêt avec l\'AINS.'),
        L(1, SA, 'STOPP_START_2024', 'START p. 31', 'IPP sous AINS, à court ou long terme.')];
    const IPP_AINS_CICAT = L(1, 'ulcère sous AINS', 'HAS_CT_IPP_2020', 'p. 10', 'IPP à pleine dose 4 à 8 semaines.');
    const IPP_ZE = L(1, 'syndrome de Zollinger-Ellison', 'HAS_CT_IPP_2020', 'p. 11', 'Traitement de 1re intention.');
    const NOTE_IPP = 'STOPP p. 14 : IPP à dose maximale au-delà de 8 semaines dans une œsophagite peptique ou un ulcère non compliqués — réduire ou arrêter. HAS 2020 (p. 9, 13) : mésusage fréquent chez le sujet âgé polymédiqué ; dose minimale efficace, durée la plus courte. Beers 2023 (p. 2062) : éviter l\'usage programmé au-delà de 8 semaines, sauf patient à haut risque (corticoïde oral, AINS au long cours), œsophagite érosive, Barrett, hypersécrétion pathologique ou entretien démontré nécessaire.';
    const IPP_ASPIRINE = { id: 'prevention_aspirine', libelle: 'Prévention de l\'ulcère sous aspirine à faible dose, en cas d\'antécédent d\'ulcère peptique ou d\'œsophagite de reflux', statut: 'hors_amm', lignes: [
        L(1, SA, 'STOPP_START_2024', 'START p. 31', 'IPP.')] };
    // Lot 7b-1 : laxatifs (carnet STOPP/START : START p. 30 et 41, protocole gériatrique de la constipation p. 32).
    const LAX_OSMO = L(1, 'constipation chronique, idiopathique ou secondaire', 'STOPP_START_2024', 'START p. 30', 'Laxatif osmotique (lactulose, macrogol).');
    const LAX_OPIO = L(1, 'sous opioïde au long cours', 'STOPP_START_2024', 'START p. 41', 'Laxatif associé à toute prise régulière d\'opioïde.');
    const LAX_FIBRES = L(1, 'constipation bénigne ou maladie diverticulaire', 'STOPP_START_2024', 'START p. 30', 'Supplémentation en fibres (gomme de sterculia).');
    const NOTE_LEST = 'Mucilage : boire un grand verre d\'eau à chaque prise ; risque d\'obstruction en cas de dysphagie, d\'alitement ou sous opioïde (signalé par l\'analyse).';
    // Lot 7b-2 : antiémétiques, antispasmodiques.
    const CINV_NK1 = L(1, 'chimiothérapie hautement émétisante, ou carboplatine AUC ≥ 5', 'MASCC_ESMO_2023', 'risque élevé et carboplatine (I A)', 'En association : anti-NK1 + sétron + dexaméthasone (+ olanzapine si risque élevé), avant la chimiothérapie.');
    const NOTE_SPASMO = 'Aucune recommandation lue ne hiérarchise les antispasmodiques musculotropes.';
    // Lot 8a : BPCO (carnet STOPP/START p. 22, 37-38 — GOLD 2023 ; GOLD 2026 p. 41) et asthme (GINA 2026).
    const G23 = 'p. 37 (critères GOLD 2023)', G23S = 'p. 38 (critères GOLD 2023)';
    const BPCO_BD1 = L(1, 'BPCO, groupe A (0 ou 1 exacerbation modérée)', 'GOLD_2026', 'p. 64', 'Un bronchodilatateur, de longue durée d\'action de préférence (LABA ou LAMA) ; dans le groupe B, si LABA + LAMA ne convient pas, LABA ou LAMA sans préférence.');
    const BPCO_DOUBLE = L(1, 'BPCO, groupes B et E', 'GOLD_2026', 'p. 64', 'LABA + LAMA, choix initial recommandé ; aussi en escalade après une exacerbation ou une dyspnée persistante sous un seul bronchodilatateur (p. 66).');
    const BPCO_TRIPLE = L(2, 'BPCO : exacerbation modérée ou sévère sous LABA + LAMA, éosinophiles ≥ 100/µL', 'GOLD_2026', 'p. 66', 'Ajout du corticoïde inhalé ; envisageable d\'emblée dans le groupe E si éosinophiles ≥ 300/µL (p. 64-65). Ne pas retirer le corticoïde d\'une trithérapie sans motif (pneumonies, absence de réponse).');
    const BPCO_ROFLU = L(3, 'BPCO : VEMS < 50 %, bronchite chronique et hospitalisation pour exacerbation, sous LABA + LAMA (± corticoïde inhalé)', 'GOLD_2026', 'p. 66', 'Roflumilast en ajout ; éviter chez le patient dénutri, prudence en cas de dépression (p. 151).');
    const BPCO_EXAC_BD = L(1, 'exacerbation de BPCO', 'GOLD_2026', 'p. 92', 'β2-mimétique de courte durée, avec ou sans anticholinergique de courte durée, en bronchodilatateur initial.');
    const NOTE_ICS_LABA_BPCO = 'GOLD 2026 (p. 64) : l\'association LABA + corticoïde inhalé n\'est pas encouragée dans la BPCO ; si un corticoïde inhalé est indiqué, la trithérapie est préférée. Le carnet (GOLD 2023, p. 37-38) ne lui faisait pas de place non plus.';
    const BPCO_ICS_LABA = L(null, 'BPCO sans asthme, déjà traitée par LABA + corticoïde inhalé', 'GOLD_2026', 'p. 69', 'Poursuite possible si symptômes et exacerbations sont contrôlés ; nouvelle exacerbation → trithérapie (éosinophiles ≥ 100/µL) ou LABA + LAMA (< 100/µL).');
    const ASTHME_ICS_FORMO = L(1, 'asthme, voie 1 de GINA (paliers 1 à 4)', 'GINA_2026', 'p. 23-24', 'Corticoïde + formotérol à faible dose à la demande (paliers 1-2), puis en traitement de fond et de secours (paliers 3-4).');
    const ASTHME_ICS = L(null, 'asthme, voie 2 de GINA (palier 2)', 'GINA_2026', 'p. 23, 25', 'Corticoïde inhalé à faible dose en traitement de fond ; GINA préfère la voie 1 (corticoïde-formotérol).');
    const ASTHME_ICS_LABA = L(null, 'asthme, voie 2 de GINA (paliers 3-4)', 'GINA_2026', 'p. 23, 25', 'Corticoïde + LABA en traitement de fond, avec un bronchodilatateur de secours.');
    const ASTHME_TRIPLE = L(null, 'asthme non contrôlé sous corticoïde + LABA (palier 5)', 'GINA_2026', 'p. 23, 26', 'LAMA en ajout, après évaluation spécialisée.');
    const ASTHME_SABA = L(null, 'asthme, voie 2 de GINA (secours)', 'GINA_2026', 'p. 15, 23, 25', 'Secours ; jamais seul : un corticoïde inhalé l\'accompagne.');
    const NOTE_LABA_SEUL = 'Un LABA ne se prescrit jamais sans corticoïde inhalé dans l\'asthme (RCP 4.1 : « en association avec un traitement anti-inflammatoire continu »).';
    const EDM_TNC_IRSN = L(2, TNC, SPC, 'p. 44 et tableau p. 46', 'Seconde intention, en cas de résistance au traitement de 1re ligne (sertraline, mirtazapine).');

    // ---------------------------------------------------------------- Cardiovasculaire
    const EMA = nom => 'https://www.ema.europa.eu/fr/documents/product-information/' + nom + '-epar-product-information_fr.pdf';
    const HF = 'ESC_HF_2026', AF = 'ESC_AF_2024', SS = 'STOPP_START_2024';
    const IC_R = 'IC à FE réduite (FEVG < 50 %)';
    const IC_P = 'IC à FE préservée (FEVG ≥ 50 %)';
    const BB_IC = L(1, IC_R, HF, 'Rec. Table 5, I A', 'Un des quatre piliers du traitement fondamental (bêtabloquant, IEC ou ARNI, ARM, iSGLT2), chez le patient stable ; débuter bas et titrer toutes les 1 à 2 semaines.');
    const START_IC_BB = L(1, SA, SS, 'p. 29', 'START : IEC + bêtabloquant si IC systolique stable (FE réduite).');
    const IEC_IC = [
        L(1, IC_R, HF, 'Rec. Table 5, I A', 'IEC ou ARNI d\'emblée ; passer à l\'ARNI si l\'IC reste symptomatique (I B1).'),
        L(1, SA, SS, 'p. 29', 'START : IEC + bêtabloquant si IC systolique stable (FE réduite).'),
        L(null, IC_P, HF, 'Rec. Table 5, IIb C', 'Peut être envisagé pour réduire les hospitalisations pour IC.')
    ];
    const ARA2_IC = L(2, IC_R, HF, 'Rec. Table 5, I A', 'ARA2 si l\'IEC et l\'ARNI ne sont pas tolérés.');
    const ARM_IC_R = L(1, IC_R, HF, 'Rec. Table 5, I A', 'ARM stéroïdien (spironolactone, éplérénone), un des quatre piliers ; K+ < 5,0 mmol/L et DFG > 30 avant introduction.');
    const ARM_IC_P = L(1, IC_P, HF, 'Rec. Table 5, I A', 'ARM stéroïdien ou non stéroïdien (spironolactone ou finérénone) avec l\'iSGLT2, quelle que soit la FEVG.');
    const START_IC_ARM = L(1, SA, SS, 'p. 29', 'START : spironolactone ou éplérénone si DFG > 30 mL/min/1,73 m².');
    const ISGLT2_IC = [
        L(1, IC_R, HF, 'Rec. Table 5, I A', 'Un des quatre piliers ; initier si DFG ≥ 20 mL/min, poursuivre même s\'il baisse ensuite.'),
        L(1, IC_P, HF, 'Rec. Table 5, I A', 'Avec l\'ARM, traitement fondamental de l\'IC à FE préservée.'),
        L(1, SA, SS, 'p. 29', 'START : inhibiteur SGLT2 dans l\'insuffisance cardiaque.')
    ];
    const ANSE_IC = L(null, 'IC avec congestion (toute FEVG)', HF, 'Rec. Table 5, I A', 'Posologie dynamique, adaptée à l\'état volémique : un traitement symptomatique, pas un pilier.');
    // Fibrillation atriale — contrôle de la fréquence (figures de parcours AF-CARE).
    const FA_FREQ_HORS_AMM = { id: 'fa_frequence', libelle: 'Fibrillation atriale — contrôle de la fréquence', statut: 'hors_amm' };
    const FA_FREQ_BB_DIG = L(1, 'FA, contrôle de la fréquence, toute FEVG', AF, 'Rec. Table 14 p. 3351, I B', 'Bêtabloquant et/ou digoxine en 1er choix si FEVG ≤ 40 % ; bêtabloquant, diltiazem, vérapamil ou digoxine si FEVG > 40 %. Association de deux ralentisseurs si un seul ne suffit pas, en évitant la bradycardie (IIa C) ; cible initiale souple, FC de repos < 110/min (IIa B).');
    const START_FA_BB = L(1, SA, SS, 'p. 28', 'START : bêtabloquant si FA rapide non contrôlée.');
    const FA_FREQ_ICA = L(1, 'FA, contrôle de la fréquence, FEVG > 40 %', AF, 'Rec. Table 14 p. 3351, I B', 'Bêtabloquant, diltiazem, vérapamil ou digoxine en 1er choix si FEVG > 40 %. Association de deux ralentisseurs si un seul ne suffit pas, en évitant la bradycardie (IIa C).');
    const ICA_EVITER_IC = EVITER(IC_R, HF, '§9.2-9.3', 'Contre-indiqué dans l\'IC à FE réduite (inotrope négatif).');
    const ICA_EVITER_STOPP = EVITER('IC décompensée de classe III ou IV', SS, 'p. 11', 'Prescription potentiellement inappropriée (péjoration possible d\'une IC à FE réduite).');
    // Anticoagulation de la FA.
    const AOD_FA = { id: 'fa', libelle: 'Prévention de l\'AVC et de l\'embolie systémique dans la FA non valvulaire avec au moins un facteur de risque', statut: 'amm', lignes: [
        L(1, 'FA sans valve mécanique ni sténose mitrale modérée à sévère', AF, 'Rec. Table 7 p. 3344, I A', 'AOD préféré à l\'AVK. Dose pleine : une dose réduite hors des critères propres à chaque AOD n\'est pas recommandée (III B). Ne pas y ajouter d\'antiagrégant pour prévenir l\'AVC (Rec. Table 8, III B).'),
        L(1, SA, SS, 'p. 12', 'L\'AVK en 1re ligne dans la FA est une prescription potentiellement inappropriée (sauf valve mécanique, sténose mitrale ou DFG < 15).')] };
    const AVK_INDICATIONS = note => [
        { id: 'fa', libelle: 'Fibrillation atriale, flutter, tachycardie atriale (cardiopathie emboligène)', statut: 'amm', note: note, lignes: [
            L(2, 'FA sans valve mécanique ni sténose mitrale modérée à sévère', AF, 'Rec. Table 7 p. 3344, I A ; IIb B ; I B', 'AOD préféré à l\'AVK (I A). Garder un AVK stable et bien équilibré plutôt que passer à un AOD peut se discuter à partir de 75 ans en cas de polymédication (IIb B) ; passer à un AOD si le temps dans la zone thérapeutique reste < 70 % (I B).'),
            L(2, SA, SS, 'p. 12', 'AVK en 1re ligne pour une FA : prescription potentiellement inappropriée, sauf valve mécanique, sténose mitrale modérée à sévère ou DFG < 15.')] },
        { id: 'valve', libelle: 'Prothèse valvulaire ou valvulopathie mitrale (cardiopathie emboligène)', statut: 'amm', note: note, lignes: [
            L(1, 'valve mécanique ou sténose mitrale modérée à sévère', AF, 'Rec. Table 7 p. 3344, I A ; I B', 'Exclues de la préférence pour les AOD (I A) ; INR cible 2,0-3,0 dans la FA (I B).')] },
        { id: 'idm_complique', libelle: 'Infarctus compliqué (thrombus mural, dysfonction VG sévère, dyskinésie emboligène), en relais de l\'héparine', statut: 'amm', note: note, lignes: [] },
        { id: 'mtev', libelle: 'Traitement de la TVP et de l\'EP, prévention de leurs récidives, en relais de l\'héparine', statut: 'amm', note: note, lignes: [] }
    ];
    // Antiarythmiques de classe Ic.
    const IC1_FA = L(null, 'FA, contrôle du rythme au long cours, sans altération de la fonction systolique VG, HVG sévère ni maladie coronaire', AF, 'Rec. Table 18 p. 3358, I A', 'Un des antiarythmiques recommandés hors cardiopathie. Associer un bêtabloquant, le diltiazem ou le vérapamil pour prévenir une conduction 1:1 si le rythme passe en flutter (IIa C).');
    const IC1_EVITER_IC = EVITER(IC_R, HF, '§9.1', 'À éviter dans l\'IC à FE réduite.');
    // HTA — fiche mémo HAS 2016 (avec la SFHTA) et carnet STOPP/START.
    const HAS = 'HAS_HTA_2016';
    const HTA_1 = L(1, 'HTA essentielle', HAS, 'p. 6 ; p. 8', 'Une des classes de 1re intention en monothérapie (diurétique thiazidique, inhibiteur calcique, IEC, ARA2). Bithérapie à 1 mois si l\'objectif n\'est pas atteint, puis trithérapie IEC ou ARA2 + inhibiteur calcique + thiazidique. À partir de 80 ans : PAS < 150 mmHg, en général pas plus de 3 antihypertenseurs (p. 5).');
    const HTA_1_SRAA = L(1, 'HTA essentielle', HAS, 'p. 6 ; tableau 1 p. 10', 'Une des classes de 1re intention en monothérapie (thiazidique, inhibiteur calcique, IEC, ARA2) ; IEC ou ARA2 de préférence en cas de diabète (dès la microalbuminurie), d\'insuffisance rénale ou de protéinurie. Trithérapie : IEC ou ARA2 + inhibiteur calcique + thiazidique (p. 8). À partir de 80 ans : PAS < 150 mmHg, en général pas plus de 3 antihypertenseurs (p. 5).');
    const START_HTA = L(1, SA, SS, 'p. 28', 'START : antihypertenseur à initier ou majorer si PAS ≥ 140 et/ou PAD ≥ 90 mmHg (≥ 150/90 si fragile) — IEC (captopril, lisinopril, périndopril) ou inhibiteur calcique (amlodipine, lercanidipine).');
    const HTA_BB = [
        L(2, 'HTA essentielle non compliquée', HAS, 'p. 6 ; algorithme p. 10', 'Bêtabloquant en second choix : moins protecteur que les autres classes vis-à-vis de l\'AVC.'),
        L(1, 'HTA du patient coronarien ou insuffisant cardiaque', HAS, 'tableau 1 p. 10', 'Bêtabloquant recommandé dans ces situations (dans l\'IC : bêtabloquant ayant l\'AMM dans cette indication).'),
        L(2, SA, SS, 'p. 10', 'STOPP : bêtabloquant en monothérapie pour une HTA non compliquée.')
    ];
    const HTA_SPIRO = L(4, 'HTA résistante (non contrôlée sous trithérapie), avant 80 ans', HAS, 'p. 8-9', 'Spironolactone 12,5 à 50 mg/j en 4e médicament, après élimination d\'une HTA secondaire ; contre-indiquée si DFG < 30 mL/min/1,73 m² (bêtabloquant en alternative).');
    const HTA_CENTRAL = L(2, SA, SS, 'p. 10', 'STOPP : antihypertenseur central (méthyldopa, clonidine, moxonidine) sauf intolérance ou inefficacité des autres classes. La fiche HAS 2016 ne le cite pas.');
    const HTA_ALPHA = EVITER('patient à risque de chutes', SS, 'p. 25', 'STOPP : α-bloquant prescrit pour une hypertension chez un patient à risque de chutes. La fiche HAS 2016 ne cite pas les α-bloquants.');
    const NEPHRO_IEC = L(1, 'néphropathie diabétique ou IRC avec protéinurie (albuminurie > 300 mg/24 h), DFG ≥ 30', SS, 'p. 33', 'START : IEC (ARA2 si intolérance aux IEC).');
    const NEPHRO_ARA2 = L(2, 'néphropathie diabétique ou IRC avec protéinurie (albuminurie > 300 mg/24 h), DFG ≥ 30', SS, 'p. 33', 'START : IEC d\'abord ; ARA2 si intolérance aux IEC.');
    const HTA_ANSE_IRC = L(1, 'HTA avec insuffisance rénale sévère (stades 4-5)', HAS, 'p. 6 ; p. 9', 'Le diurétique de l\'anse remplace le thiazidique en cas d\'insuffisance rénale sévère.');
    const HTA_ANSE_STOPP = L(2, SA, SS, 'p. 11', 'STOPP : diurétique de l\'anse en 1re intention pour une HTA, ou pour une HTA avec incontinence urinaire.');
    const HBP_ALPHA = EVITER('patient à risque de chutes', SS, 'p. 25', 'STOPP : α-bloquant pour un prostatisme chez un patient à risque de chutes (sauf silodosine).');
    const FA_BB_AMM = (libelle) => ({ id: 'fa', libelle: libelle, statut: 'amm', lignes: [FA_FREQ_BB_DIG, START_FA_BB] });
    // Maladie coronaire et lipides (lot 2b-2) — guide du parcours de soins HAS 2021 (SCC), carnet
    // STOPP/START (p. 12-13, START p. 28), ESC 2024 FA (Rec. Table 6). Sans recommandation lipidique
    // française en vigueur (fiche HAS 2017 abrogée en 2018), la place hors maladie coronaire vient du RCP
    // lui-même (« après une statine », « si statine contre-indiquée ») ; la mise à jour ESC/EAS 2025 (6.55)
    // y ajoute ses tables 2 et 3 ; les recommandations ESC/EAS 2019 (6.76, PDF transmis) donnent l'ordre
    // statine → ézétimibe → anti-PCSK9, la place des fibrates et celle de la statine chez le sujet âgé.
    const SCC = 'HAS_SCC_2021';
    const SCC_CTX = 'Syndrome coronarien chronique';
    const START_ATHERO_AAP = L(1, 'Athérosclérose (coronaire, cérébrovasculaire ou périphérique)', SS, 'p. 28', 'START : antiagrégant plaquettaire — aspirine (75-100 mg/j), clopidogrel, prasugrel, ticagrelor.');
    const START_ATHERO_STATINE = L(1, 'Athérosclérose, prévention secondaire', SS, 'p. 28', 'START : statine (atorvastatine, pravastatine, rosuvastatine, simvastatine 40 mg/j), sauf à ≥ 85 ans, fragile, avec une espérance de vie < 3 ans.');
    const SCC_STATINE = L(1, SCC_CTX, SCC, 'p. 46', 'Statine recommandée chez tous les patients ; simvastatine, pravastatine et fluvastatine (après angioplastie) ont une indication fondée sur la morbi-mortalité en prévention secondaire. Non-contrôle : LDL-c ≥ 0,7 g/L (p. 47).');
    const SCC_P2Y12_IDM = L(1, 'Dans l\'année suivant un infarctus, en association à l\'aspirine', SCC, 'p. 46', 'Associations autorisées : aspirine + clopidogrel 75 mg, + prasugrel 10 mg ou + ticagrelor 180 mg/j ; durée raccourcie, prolongée ou modifiée selon les risques ischémique et hémorragique. Après angioplastie : aspirine + clopidogrel 6 mois quel que soit le stent (3 mois si risque hémorragique élevé, 1 mois s\'il est très élevé).');
    const AF_AAP_PAS_ALTERNATIVE = EVITER('Fibrillation atriale', AF, 'Rec. Table 6 p. 3342, III A', 'Un antiagrégant n\'est pas recommandé comme alternative à l\'anticoagulation pour prévenir l\'AVC dans la FA.');
    const STOPP_AAP_FA = EVITER('Fibrillation atriale', SS, 'p. 12', 'STOPP : antiagrégant utilisé comme alternative à un anticoagulant pour traiter la FA.');
    const RCP_APRES_STATINE = (rcpRef, texte) => L(2, 'Hypercholestérolémie primaire ou dyslipidémie mixte', 'RCP', rcpRef, texte);
    // Angor et post-infarctus (lot 2b-3) — HAS 2021 SCC p. 43 et p. 47, START p. 28.
    const ANGOR_BB_ICA = L(1, SCC_CTX + ' (traitement anti-angineux)', SCC, 'p. 43', 'Bêtabloquant et/ou inhibiteur calcique en 1re ligne ; si les symptômes persistent, bêtabloquant + dihydropyridine. En 2e intention, ajouter un nitré d\'action longue ou le nicorandil. Titrer chaque traitement à la dose maximale tolérée, réponse évaluée à 2-4 semaines (p. 42).');
    const ANGOR_NON_DHP = L(1, SCC_CTX + ' (traitement anti-angineux)', SCC, 'p. 43', 'Bêtabloquant et/ou inhibiteur calcique en 1re ligne. Vérapamil (et diltiazem) déconseillés en association à un bêtabloquant ; vérapamil contre-indiqué dans l\'insuffisance cardiaque à FEVG altérée.');
    const ANGOR_IVA = L(2, SCC_CTX + ' (traitement anti-angineux)', 'RCP', 'rubrique 4.1 (Procoralan)', 'Si les bêtabloquants sont contre-indiqués ou mal tolérés, ou en association quand ils ne suffisent pas (rythme sinusal, FC ≥ 70/min).');
    const SCC_BB_POSTIDM = L(1, 'Après infarctus : FEVG < 40 %, hyperexcitabilité ventriculaire ou symptômes', SCC, 'p. 47', 'Bêtabloquant recommandé dans ces situations ; après un infarctus avec sus-décalage du ST, un traitement d\'au moins 1 an peut être considéré.');
    const START_SCC_BB = L(1, 'Cardiopathie ischémique', SS, 'p. 28', 'START : IEC + bêtabloquant (bisoprolol, carvédilol, métoprolol, nébivolol, propranolol).');
    const SCC_IEC = L(1, SCC_CTX + ' (dysfonction systolique VG ou diabète)', SCC, 'p. 42 ; p. 47', 'IEC recommandé en prévention des événements cardiovasculaires ; IEC ou ARA2 en cas de dysfonction systolique VG ou de diabète.');
    const START_SCC_IEC = L(1, 'Cardiopathie ischémique', SS, 'p. 28', 'START : IEC + bêtabloquant.');
    // Antithrombotiques hors FA, anémie (lot 3) — SPLF 2019 MTEV, KDIGO 2012, HAS 2019 (fer), START p. 33-34.
    const SPLF = 'SPLF_MTEV_2019', KDIGO = 'KDIGO_ANEMIE_2012', HASFER = 'HAS_CT_FERINJECT_2019';
    const MTEV_INITIAL = L(1, 'TVP proximale ou embolie pulmonaire, phase initiale', SPLF, 'R75, R78 (1+)', 'Anticoagulant immédiatement actif : HBPM ou fondaparinux, ou rivaroxaban / apixaban d\'emblée ; HBPM et fondaparinux préférés à l\'HNF. Pour les 3 premiers mois, rivaroxaban ou apixaban suggérés en 1re intention (R89, 2+). Clairance < 30 mL/min : HNF à privilégier ; HBPM non suggérées, sauf la tinzaparine jusqu\'à 20 mL/min (R268). Sujet âgé : mêmes modalités, pas de réduction de dose sur le seul âge (R263, R265).');
    const MTEV_CANCER = L(1, 'Cancer actif, TVP proximale ou embolie pulmonaire', SPLF, 'R221 (1+)', 'HBPM sans relais par AVK pendant les six premiers mois ; si l\'HBPM n\'est pas tolérée, AOD plutôt qu\'AVK quand le risque hémorragique est faible, hors cancer digestif ou urologique (R222, 2+).');
    const HNF_MTEV = L(null, 'TVP ou embolie pulmonaire', SPLF, 'R78, R79, R268', 'HBPM et fondaparinux préférés à l\'HNF (R78, 1+) ; HNF relayée par AVK à privilégier si clairance < 30 mL/min (R79, R268, 1+). Place selon la fonction rénale : non hiérarchisée ici.');
    const ASE_KDIGO = L(2, 'Anémie de l\'insuffisance rénale chronique', KDIGO, '3.1 p. 284 ; 3.4.1-3.4.2 p. 285', 'Corriger d\'abord les causes curables, dont la carence martiale (3.1, non gradé). Non dialysé : ne pas initier si Hb ≥ 10 g/dL (2D), décision individualisée en dessous (2C). Ne pas viser une Hb > 11,5 g/dL (3.5.1, 2C).');
    const ASE_START = L(2, 'DFG < 30 mL/min/1,73 m²', SS, 'p. 33', 'START : analogue de l\'érythropoïétine si anémie symptomatique non imputable à une carence en hématine ou en fer (Hb 10,0 à 12,0 g/dL).');
    const FER_ORAL = L(1, 'Carence martiale', HASFER, 'p. 27 ; p. 2', 'Préparations orales de fer habituellement recommandées en 1re intention ; le fer injectable vient quand elles ne sont pas efficaces ou ne peuvent être utilisées. Rechercher et traiter la cause de la carence et toute inflammation curable.');
    const NOTE_FER_ORAL = 'Insuffisance cardiaque à FE réduite : le fer oral n\'est pas recommandé (HAS, avis Ferinject p. 2) ; START p. 29 y propose le fer IV. STOPP p. 14 : fer élément > 200 mg/j par voie orale. Ce terrain est jugé par l\'analyse, pas par la grille.';
    const ASE_AUTRES = 'Aucune place publiée par les sources retenues (KDIGO et START ne traitent que l\'IRC).';
    // ESC/EAS 2025 (mise à jour ciblée) — seules ses tables de recommandations sont citées. Elle ne
    // traite ni des fibrates ni de l'ordre statine → ézétimibe hors SCA : ce sont les tables 2019 (6.76).
    const ESC_LIP = 'ESC_EAS_LIPIDES_2025';
    const ESC_NON_STATINE = L(2, 'Statine impossible (intolérance ou contre-indication)', ESC_LIP, 'Rec. Table 2 p. 4369, I A', 'Traitements non-statine au bénéfice cardiovasculaire démontré (ézétimibe, anticorps anti-PCSK9, acide bempédoïque), seuls ou associés, pour baisser le LDL-c et le risque CV ; choix selon la baisse supplémentaire nécessaire.');
    const ESC_BEMP_SANS_STATINE = L(2, 'Statine impossible (intolérance ou contre-indication)', ESC_LIP, 'Rec. Table 2 p. 4369, I B', 'Acide bempédoïque recommandé quand la statine est impossible, pour atteindre l\'objectif de LDL-c.');
    const ESC_BEMP_AJOUT = L(2, 'Haut ou très haut risque CV, objectif non atteint sous statine à dose maximale tolérée (± ézétimibe)', ESC_LIP, 'Rec. Table 2 p. 4369, IIa C', 'Ajout de l\'acide bempédoïque à considérer pour atteindre l\'objectif de LDL-c.');
    const ESC_SCA_EZE = L(1, 'Syndrome coronarien aigu, pendant l\'hospitalisation, patient sans hypolipémiant', ESC_LIP, 'Rec. Table 3 p. 4370, IIa B', 'Statine de forte intensité + ézétimibe d\'emblée si l\'objectif de LDL-c ne sera vraisemblablement pas atteint par la statine seule (IMPROVE-IT) ; patient déjà traité : intensifier pendant l\'hospitalisation (I C).');
    // ESC/EAS 2019 (6.76). Là où la mise à jour 2025 a réécrit une recommandation (traitements non-statine
    // quand la statine est impossible : 2019 IIa C / IIb C → 2025 I A), seule la version 2025 est citée.
    const ESC19 = 'ESC_EAS_LIPIDES_2019';
    const ESC19_STATINE = L(1, 'Hypercholestérolémie : baisse du LDL-c selon le niveau de risque cardiovasculaire', ESC19, 'Rec. p. 145, I A', 'Statine de forte intensité jusqu\'à la dose maximale tolérée, pour atteindre l\'objectif de LDL-c fixé selon le risque.');
    const ESC19_EZE_AJOUT = L(2, 'Objectif de LDL-c non atteint sous statine à la dose maximale tolérée', ESC19, 'Rec. p. 145, I B', 'Association à l\'ézétimibe recommandée.');
    const ESC19_PCSK9 = L(3, 'Objectif de LDL-c non atteint sous statine à la dose maximale tolérée + ézétimibe', ESC19, 'Rec. p. 145, I A', 'Anti-PCSK9 recommandé en prévention secondaire à très haut risque (I A) et dans l\'hypercholestérolémie familiale à très haut risque (I C) ; « peut être envisagé » en prévention primaire à très haut risque sans hypercholestérolémie familiale (IIb C).');
    const ESC19_SA_SEC = L(null, 'Sujet âgé (> 65 ans) avec maladie cardiovasculaire athéroscléreuse', ESC19, 'Rec. p. 153, I A ; I C', 'Statine recommandée comme chez le sujet plus jeune ; débuter à faible dose en cas d\'insuffisance rénale significative ou de risque d\'interaction, puis titrer jusqu\'à l\'objectif (I C).');
    const ESC19_SA_PRIM = L(null, 'Sujet âgé (> 65 ans), prévention primaire', ESC19, 'Rec. p. 153, I A ; IIb B ; I C', 'Statine recommandée selon le niveau de risque jusqu\'à 75 ans (I A) ; au-delà de 75 ans, initiation « peut être envisagée » si le risque est élevé ou très élevé (IIb B). Débuter à faible dose en cas d\'insuffisance rénale significative ou de risque d\'interaction (I C).');
    const ESC19_FIB_PANCREATITE = L(1, 'Hypertriglycéridémie sévère (TG > 10 mmol/L) : prévention de la pancréatite aiguë', ESC19, '§ 9.1.4.1 p. 151-152 (texte, non gradé)', 'Restriction calorique et lipidique et arrêt de l\'alcool obligatoires ; fénofibrate à initier, acides gras oméga-3 (2 à 4 g/j) en complément.');
    const ESC19_FIB_STATINE = L(2, 'TG > 2,3 mmol/L persistants, LDL-c à l\'objectif sous statine', ESC19, 'Rec. p. 148, IIb B (prévention primaire) ; IIb C (haut risque)', 'Fénofibrate ou bézafibrate « peuvent être envisagés » en association à la statine ; la statine est le traitement de 1re intention du patient à haut risque avec TG > 2,3 mmol/L (I B).');
    const NOTE_FIB_ESC19 = 'ESC/EAS 2019 (p. 148, IIb) : hors hypertriglycéridémie sévère, un fibrate ne vient qu\'en association à une statine qui a atteint l\'objectif de LDL-c, et seuls le fénofibrate et le bézafibrate sont nommés ; § 9.1.4.1 (p. 151-152) nomme le fénofibrate dans l\'hypertriglycéridémie sévère.';
    const NOTE_STATINE_PRIMAIRE = 'STOPP (p. 13) : statine à éviter en prévention primaire à ≥ 85 ans, fragile, avec une espérance de vie < 3 ans — ce terrain est jugé par l\'analyse, pas par la grille.';

    // Diabète de type 2 (lot 4a, 6.65) — HAS 2024. La « ligne » est le rang dans la stratégie :
    // metformine (1), ajout en bithérapie (2), insuline basale après échec des traitements non
    // insuliniques (3), intensification prandiale (4). L'ordre préférentiel au sein de la bithérapie
    // (R.74 : iSGLT2/aGLP1, puis iDPP4, sulfamide, répaglinide, acarbose) est dit dans le texte : ce
    // n'est pas un rang de ligne. Metformine contre-indiquée : l'alternative vient en 1re intention (R.60,
    // R.61), terrain que la grille ignore — dit dans le texte, sans seconde ligne qui ferait diverger
    // la source d'avec elle-même (même doctrine que l'HNF, 6.54).
    const DT2S = 'HAS_DT2_2024';
    const DT2 = 'Diabète de type 2';
    const DT2_AJOUT = 'Diabète de type 2, en ajout à la metformine';
    const SA75 = 'sujet âgé (≥ 75 ans)';
    const MET_DT2 = L(1, DT2, DT2S, 'R.58-R.59 (grade C)', 'Metformine en 1re intention (ancienneté, faible coût, tolérance, effet sur l\'HbA1c), en monothérapie initiale en l\'absence de syndrome cardinal ou d\'hyperglycémie sévère.');
    const MET_SA = L(1, SA75, DT2S, 'R.99', 'Reste la 1re intention si la fonction rénale le permet, avec vigilance sur la tolérance digestive, le poids et la vitamine B12. STOPP (p. 24) : pas en dessous d\'un DFG de 30 mL/min/1,73 m².');
    const ISGLT2_DT2 = L(2, DT2_AJOUT, DT2S, 'R.64-R.66 (grade A), R.70 (B), R.74 (AE)', 'Ajout de 1er choix : indépendamment de l\'HbA1c en cas d\'insuffisance cardiaque (R.65), de maladie cardiovasculaire avérée (R.64) ou de maladie rénale chronique (R.66) ; en prévention primaire à haut risque CV (R.70) ; 1er de l\'ordre préférentiel à risque CV modéré (R.74). En 1re intention si la metformine est contre-indiquée ou mal tolérée (R.60, grade C).');
    const AGLP1_DT2 = L(2, DT2_AJOUT, DT2S, 'R.64 (grade A), R.70 (B), R.71 (C), R.74 (AE)', 'Ajout de 1er choix avec l\'iSGLT2 : maladie cardiovasculaire avérée (R.64), prévention primaire à haut risque CV (R.70), à privilégier si IMC ≥ 30 kg/m² (R.71) ; 1er de l\'ordre préférentiel à risque CV modéré (R.74). Ne pas associer à un iDPP4 (R.80).');
    const ISGLT2_AGLP1_SA = L(2, SA75, DT2S, 'R.100', 'Mêmes indications que chez le sujet plus jeune, utilisés avec prudence (risque d\'hypovolémie et de perte de poids).');
    const IDPP4_DT2 = L(2, DT2_AJOUT, DT2S, 'R.61, R.74 (AE), R.78 (C)', '2e de l\'ordre préférentiel, après l\'iSGLT2 ou l\'aGLP1 (« option la plus simple pour la pratique clinique »), en l\'absence d\'insuffisance cardiaque, de maladie cardiovasculaire avérée, de haut risque CV ou de maladie rénale (R.61). Ne pas associer à un aGLP1 (R.80).');
    const IDPP4_SA = L(null, SA75 + ', metformine contre-indiquée ou mal tolérée', DT2S, 'R.101 (grade C)', 'Alternative à privilégier si l\'écart à l\'objectif est modéré, sans maladie cardiovasculaire, insuffisance cardiaque, haut risque CV ni maladie rénale chronique.');
    const SU_DT2 = L(2, DT2_AJOUT, DT2S, 'R.69 (AE), R.74 (AE), R.78 (C)', 'N\'est plus la stratégie préférentielle de bithérapie (hypoglycémies sévères, R.69) ; 3e de l\'ordre préférentiel, après iSGLT2/aGLP1 puis iDPP4, en surveillant le poids et les hypoglycémies.');
    const NOTE_SU_SA = 'Sujet âgé : sulfamides à utiliser avec précaution (hypoglycémies) ; ceux à longue durée d\'action ne sont pas recommandés chez les plus âgés quand une alternative existe (HAS 2024, R.102).';
    const SU_LONG_STOPP = (forme) => EVITER(SA + (forme ? ' — ' + forme : ''), SS, 'p. 15', 'STOPP : sulfamide à longue durée d\'action (glibenclamide, gliclazide à libération prolongée) dans le diabète de type 2 — hypoglycémies prolongées. HAS 2024 (R.102) : non recommandé chez les plus âgés quand une alternative existe.');
    const REPA_DT2 = L(2, DT2_AJOUT, DT2S, 'R.74 (AE), R.78 (C)', '4e de l\'ordre préférentiel, si la prise alimentaire est irrégulière, en surveillant les glycémies capillaires ; demi-vie courte, non contre-indiqué en cas de maladie rénale (R.78).');
    const ACARB_DT2 = L(2, DT2_AJOUT, DT2S, 'R.61, R.74 (AE)', '5e et dernier de l\'ordre préférentiel (inhibiteur des alpha-glucosidases intestinales) ; « dernier recours » quand la metformine est contre-indiquée ou mal tolérée (R.61).');
    const INS_BASALE = L(3, 'Diabète de type 2, après échec des traitements non insuliniques', DT2S, 'R.77, R.79, R.87 (AE)', 'Une injection quotidienne d\'insuline basale (analogue lent ou insuline intermédiaire, selon le risque d\'hypoglycémie nocturne ; la HAS ne hiérarchise pas les deux), environ 0,1 U/kg/24 h, adaptée tous les 3 jours ; avis endocrinologique dès qu\'une insuline est envisagée (R.79).');
    const INS_PRANDIALE = L(4, 'Diabète de type 2, intensification d\'une insuline basale', DT2S, 'R.88 (AE)', 'Schéma basal-bolus de préférence, ou 1 à 2 injections d\'insuline prémélangée.');
    const INS_SA = L(null, SA75, DT2S, 'R.104 (AE)', 'Insulinothérapie recommandée quand les traitements non insuliniques ne peuvent pas être utilisés ; anticiper le recours à une tierce personne.');
    const NOTE_INS_DT1 = 'Diabète de type 1 : insuline indispensable ; la source retenue (HAS 2024) ne traite que du type 2.';

    // Thyroïde, corticoïdes, endocrinologie (lot 4b, 6.75) — HAS 2022 hypo- et hyperthyroïdies (accord
    // d'experts), HAS 2025 THM, STOPP p. 15, 17, 22. Les corticoïdes n'ont de place publiée lue dans
    // aucune de leurs indications : seules les lignes « éviter » de STOPP (PR > 3 mois en monothérapie,
    // traitement de fond de la BPCO) y figurent.
    const HYPO = 'HAS_HYPOTHYRO_2022', HYPER = 'HAS_HYPERTHYRO_2022', THM = 'HAS_CT_THM_2025';
    const LT4_1 = L(1, 'Hypothyroïdie primaire avérée', HYPO, '§ 4.2 p. 13 (AE)', 'Lévothyroxine en monothérapie = traitement de référence ; dose substitutive 1,6 µg/kg/j (§ 4.3).');
    const LT4_SA = L(null, 'sujet âgé (> 65 ans)', HYPO, '§ 9.1-9.2 p. 21-22 (AE)', 'Limite haute de la TSH égale à la décennie d\'âge à partir de 60 ans ; traitement à discuter au cas par cas pour une TSH entre 10 et 20 mUI/L ; débuter bas (12,5 à 25 µg/j), surtout en cas de risque cardiovasculaire.');
    const LT4_FRUSTE_STOPP = EVITER(SA + ' — TSH < 10 mUI/L', SS, 'p. 15', 'STOPP : lévothyroxine dans une hypothyroïdie subclinique avec TSH < 10 mUI/L (risque de thyrotoxicose).');
    const LT3_EXCEPT = L(null, 'Hypothyroïdie, en association à la lévothyroxine', HYPO, '§ 4.4 p. 14-15 (AE)', 'La liothyronine seule n\'est pas recommandée ; l\'association LT4 + LT3 « pourrait être discutée exceptionnellement », contre-indiquée en cas de pathologie cardiovasculaire.');
    const ATS_1 = L(1, 'Hyperthyroïdie', HYPER, '§ 5.2 p. 16 (AE)', 'Thiamazole ou carbimazole en 1re intention ; maladie de Basedow : 12 à 18 mois (§ 5.3) ; nodule toxique ou goitre multinodulaire : irathérapie de préférence, faibles doses d\'ATS au long cours dans des cas particuliers (§ 6.1).');
    const PTU_2 = L(2, 'Hyperthyroïdie', HYPER, '§ 5.2 p. 16-17 (AE)', 'Non recommandé en contexte général ; réservé à des situations particulières, le thiamazole ou le carbimazole étant la 1re intention.');
    const NOTE_HYPER_SA = 'Sujet de 65 ans ou plus : le traitement d\'une hyperthyroïdie fruste est recommandé si la TSH reste < 0,1 mUI/L, à discuter si elle est basse mais ≥ 0,1 (HAS 2022, § 4.1 p. 15).';
    const CORT_PR_STOPP = EVITER(SA + ' — corticothérapie > 3 mois en monothérapie', SS, 'p. 17', 'STOPP : corticothérapie > 3 mois en monothérapie dans la polyarthrite rhumatoïde.');
    const CORT_BPCO_STOPP = EVITER(SA + ' — traitement de fond', SS, 'p. 22', 'STOPP : corticoïde par voie systémique en traitement de fond d\'une BPCO modérée à sévère ; privilégier les corticoïdes inhalés.');
    const CORTICO_ORAL = (rcpNom, extra) => [
        { id: 'pr', libelle: 'Polyarthrite rhumatoïde et certaines polyarthrites', statut: 'amm', lignes: [CORT_PR_STOPP] },
        { id: 'ppr_horton', libelle: 'Pseudopolyarthrite rhizomélique et maladie de Horton', statut: 'amm', lignes: [] },
        { id: 'asthme', libelle: 'Asthme persistant (de préférence en cure courte, après échec des fortes doses inhalées) ; exacerbations d\'asthme, dont l\'asthme aigu grave', statut: 'amm', lignes: [] },
        { id: 'bpco', libelle: 'BPCO, en évaluation de la réversibilité du syndrome obstructif', statut: 'amm', lignes: [CORT_BPCO_STOPP] },
        { id: 'autres', libelle: 'Autres indications du RCP (' + rcpNom + ') : collagénoses et vascularites, dermatoses bulleuses auto-immunes, MICI en poussée, hépatites auto-immune et alcoolique sévère, hémopathies lymphoïdes (avec chimiothérapie), syndromes néphrotiques, myasthénie, sclérose en plaques en poussée, œdème cérébral tumoral, uvéites, indications ORL, sarcoïdose, fibroses pulmonaires, transplantation', statut: 'amm', lignes: [] }
    ].concat(extra || []);
    const THM_CLIMAT = L(1, 'Troubles du climatère altérant la qualité de vie', THM, 'p. 2-3', 'Aucun autre médicament remboursable indiqué ; dose minimale efficace, durée la plus courte possible, bénéfice/risque réévalué au moins chaque année.');
    const THM_OSTEO = L(2, 'Prévention de l\'ostéoporose post-ménopausique', THM, 'p. 4', 'Femme à risque accru de fracture, en cas d\'intolérance ou de contre-indication aux autres traitements de prévention (aussi rubrique 4.1).');
    // Goutte, AINS, rhumatologie, myorelaxants (lot 5a, 6.85) — ACR 2020 goutte, EULAR 2022 PR, EULAR 2023
    // lupus, carnet STOPP/START (p. 16, 17, 24, 26, 34, 41), RCP. Les AINS n'ont de place publiée lue que dans
    // l'accès de goutte ; dans l'arthrose, STOPP déconseille leur usage prolongé en 1re intention.
    const ACR = 'ACR_GOUTTE_2020', PR22 = 'EULAR_PR_2022', LUP23 = 'EULAR_LUPUS_2023';
    const GOUTTE_CRISE = L(1, 'Accès goutteux', ACR, 'PICO 32 (forte)', 'Colchicine orale, AINS ou corticoïde en 1re intention, plutôt qu\'un inhibiteur de l\'IL-1 (2e intention si les autres sont inefficaces, mal tolérés ou contre-indiqués, PICO 33) ; colchicine à faible dose plutôt qu\'à forte dose.');
    const GOUTTE_IXO_1 = L(1, 'Goutte : traitement hypo-uricémiant', ACR, 'PICO 10 (forte)', 'Allopurinol préféré à tout autre hypo-uricémiant en 1re intention, y compris dans la maladie rénale chronique de stade ≥ 3 ; débuter à faible dose et titrer jusqu\'à la cible (PICO 7, forte).');
    const START_GOUTTE = L(1, 'Goutte clinique récurrente', SS, 'p. 34', 'START : inhibiteur de la xanthine oxydase (allopurinol).');
    const AINS_ARTHROSE_STOPP = EVITER(SA + ' — douleur arthrosique > 3 mois, en 1re intention', SS, 'p. 16', 'STOPP : AINS en traitement de 1re intention d\'une douleur arthrosique de plus de 3 mois. Autres critères (ulcère sans IPP, HTA sévère, IC sous diurétique de l\'anse, corticoïde, anticoagulant, artériopathie, DFG < 50) : jugés par l\'analyse.');
    const NOTE_AINS = 'STOPP p. 16, 24 : ulcère ou saignement digestif sans IPP, HTA sévère, insuffisance cardiaque sous diurétique de l\'anse, association à un corticoïde ou à un anticoagulant oral, artériopathie, DFG < 50 mL/min — ce terrain est jugé par l\'analyse, pas par la grille ; traitement de fond de la goutte > 3 mois à éviter sauf contre-indication à l\'allopurinol.';
    const AINS_RCP = (rcpNom, extra) => {
        const ind = [
            { id: 'rhumatisme_inflammatoire', libelle: 'Rhumatismes inflammatoires chroniques (polyarthrite rhumatoïde, spondylarthrite ankylosante…) : traitement symptomatique au long cours', statut: 'amm', note: NOTE_AINS, lignes: [] },
            { id: 'arthrose_long_cours', libelle: 'Arthroses douloureuses et invalidantes : traitement symptomatique au long cours', statut: 'amm', note: NOTE_AINS, lignes: [AINS_ARTHROSE_STOPP] },
            { id: 'arthrose_poussee', libelle: 'Poussée aiguë d\'arthrose : traitement de courte durée', statut: 'amm', lignes: [] }
        ];
        return ind.concat(extra || []);
    };
    const AINS_MICROCRIST = { id: 'arthrite_microcristalline', libelle: 'Arthrites microcristallines (accès goutteux…) : traitement de courte durée', statut: 'amm', note: 'STOPP p. 16 : AINS en traitement de fond d\'une goutte plus de 3 mois, sauf contre-indication à l\'allopurinol, à éviter.', lignes: [GOUTTE_CRISE] };
    const AINS_ABARTICULAIRE = { id: 'abarticulaire_rachis', libelle: 'Poussées aiguës de rhumatismes abarticulaires (tendinites, bursites…), lombalgies, radiculalgies : traitement de courte durée', statut: 'amm', lignes: [] };
    const NOTE_COX2 = 'La décision de prescrire un inhibiteur sélectif de la COX-2 repose sur l\'évaluation des risques propres au patient (rubrique 4.1). ' + NOTE_AINS;

    // Opioïdes, migraine, douleur neuropathique (lot 5b, 6.95) — RCP, carnet STOPP/START (p. 17, 25, 26, 41),
    // SFEMC 2021 (migraine), SFETD 2020 (douleur neuropathique, version courte).
    const MIG = 'SFEMC_MIGRAINE_2021', DN = 'SFETD_DN_2020';
    const START_OPIO_FORT = L(3, 'Douleur non arthrosique modérée à sévère', SS, 'p. 41', 'START : opioïde fort (oxycodone, morphine, fentanyl, buprénorphine, hydromorphone) si le paracétamol, les AINS et les opioïdes faibles sont inefficaces.');
    const DN_OPIO_FORT = L(3, 'Douleur neuropathique', DN, 'tableau 1, p. 7', 'Opioïdes forts (morphine, oxycodone LP) en 3e intention, seulement en l\'absence d\'alternative, sans dépasser 150 mg/j d\'équivalent morphine.');
    const NOTE_OPIO = 'STOPP p. 26 : opioïde à longue durée d\'action en 1re intention pour une douleur légère, en traitement de fond sans laxatif, ou sans opioïde à action immédiate ; p. 17 : au long cours dans l\'arthrose (manque d\'efficacité) ; p. 25 : chutes récurrentes. START p. 41 : laxatif sous opioïde au long cours. Ce terrain est jugé par l\'analyse, pas par la grille.';
    const TRIPTAN_CRISE = L(1, 'Crise de migraine modérée à sévère', MIG, 'Rt7b, tableau 2 p. 737', 'Triptan d\'emblée dans la crise modérée à sévère ; dans la crise légère, AINS d\'abord, triptan s\'il est insuffisant au bout d\'une heure (Rt7). Contre-indiqué en cas de risque cardiovasculaire accru (coronaropathie, infarctus, artériopathie, AVC ou AIT, HTA non contrôlée). Traitements de crise ≤ 8 jours par mois (Rt4).');
    const NOTE_TRIPTAN = 'Résistance aux triptans retenue seulement après échec d\'au moins deux triptans (SFEMC Rt14b) ; les opioïdes sont à éviter dans la migraine (Rt8).';
    const TRIPTAN_SA = (nom, texte) => EVITER('> 65 ans', 'RCP', 'rubrique 4.2 (' + nom + ')', texte);
    const NOTE_DN_SA = 'Chez le sujet âgé (accord d\'experts, SFETD p. 10) : gabapentinoïdes, emplâtres de lidocaïne et duloxétine en 1re intention, tricycliques en 2e.';

    // Maladie de Parkinson (lot 6a-1, 7.05) — HAS 2016 (guide du parcours, PDF transmis), mis à jour par
    // NICE NG71 (2017) et la recommandation allemande DGN (2024) ; START p. 35, STOPP p. 19 et 21.
    const PARK = 'HAS_PARKINSON_2016', NG71 = 'NICE_NG71_2017', DGN = 'DGN_PARKINSON_2024';
    const FLUCT = 'Stade avancé : fluctuations motrices sous lévodopa';
    const NOTE_EAN = 'Une recommandation EAN/MDS-ES sur le traitement initial (lévodopa préférée aux agonistes et aux IMAO-B) a été présentée au congrès EAN 2025 ; non publiée à notre connaissance, elle n\'est pas citée comme source.';
    // Démences (lot 6a-2, 7.15) — NICE NG97 (2018), NICE NG71 1.5 (démence parkinsonienne), START p. 35, STOPP p. 20.
    // La HAS (CT 2016) juge que ces médicaments « n'ont plus de place dans la stratégie thérapeutique » (SMR
    // insuffisant, déremboursés le 01/08/2018) : dit en note, pas en ligne « éviter » — START et NICE les placent
    // en 1re intention, et le prescripteur a retiré START D3 de l'analyse pour ce motif (5.70).
    const NG97 = 'NICE_NG97_2018';
    const NOTE_HAS_ALZ = 'HAS (Commission de la transparence, 21/10/2016) : SMR insuffisant, « n\'ont plus de place dans la stratégie thérapeutique » ; déremboursés depuis le 01/08/2018. NICE et START les maintiennent en 1re intention : la place affichée est la leur.';
    const IACHE_ALZ = [
        L(1, 'Maladie d\'Alzheimer légère à modérée', NG97, '1.5 (inhibiteurs de l\'acétylcholinestérase)', 'Donépézil, galantamine ou rivastigmine en monothérapie dans la maladie d\'Alzheimer légère à modérée ; ne pas les arrêter sur le seul critère de la sévérité.'),
        L(1, 'Maladie d\'Alzheimer légère à modérée', SS, 'p. 35', 'START : inhibiteur de l\'acétylcholinestérase (exemple : donépézil).')
    ];
    const DCL_IACHE = L(1, 'Démence à corps de Lewy légère à modérée', NG97, '1.5 (démence à corps de Lewy)', 'Proposer le donépézil ou la rivastigmine ; les envisager aussi au stade sévère.');
    const PDD_IACHE = L(1, 'Démence parkinsonienne légère ou modérée', NG71, '1.5 (démence parkinsonienne)', 'Proposer un inhibiteur de la cholinestérase ; l\'envisager au stade sévère.');
    const NOOTROPE_DEMENCE = EVITER('Démence', SS, 'p. 20', 'STOPP : nootropiques (ginkgo biloba, piracétam…) prescrits pour une démence — pas de preuve d\'efficacité. NICE NG97 1.5 : pas de préparation à base de plantes pour traiter une démence.');
    // Épilepsie (lot 6a-3, 7.25) — NICE NG217 (version à jour : rangs de 5.1 et 5.2) ; la HAS 2020 ne hiérarchise pas
    // les crises focales (R68) et ne nomme aucune molécule chez le sujet âgé (R191-R192) : dit en note. Un traitement
    // d'association de 1re intention, après échec de la monothérapie, compte pour une 2e ligne.
    const NG217 = 'NICE_NG217';
    const FOC = 'Crises focales (partielles), avec ou sans généralisation', TCG = 'Crises tonico-cloniques généralisées';
    const NOTE_EPI = 'HAS 2020 : aucune molécule privilégiée dans les crises focales (R68) ; chez la personne âgée, choix sur l\'efficacité et la tolérance, vigilance cognitive et comportementale (R191-R192). NICE 4.1.2 : interactions, dose de départ basse et titration lente. STOPP p. 25 : antiépileptique chez le chuteur récurrent (laissé à l\'analyse).';
    const NOTE_AGGRAVE = 'NICE 5.1.8 : peut aggraver les absences et les crises myocloniques.';
    const EPI_FOC_1 = L(1, FOC, NG217, '5.2.1', 'Lamotrigine ou lévétiracétam en monothérapie de 1re intention ; l\'autre si le premier échoue.');
    const EPI_FOC_2MONO = L(2, FOC, NG217, '5.2.2 et 5.2.4', 'Carbamazépine, oxcarbazépine ou zonisamide en monothérapie de 2e intention ; aussi parmi les associations de 1re intention après échec de la monothérapie.');
    const EPI_FOC_ADD1 = L(2, FOC, NG217, '5.2.4', 'Association de 1re intention après échec de la monothérapie (carbamazépine, lacosamide, lamotrigine, lévétiracétam, oxcarbazépine, topiramate, zonisamide).');
    const EPI_FOC_ADD2 = L(3, FOC, NG217, '5.2.5', 'Association de 2e intention : brivaracétam, cénobamate, eslicarbazépine, pérampanel, prégabaline, valproate de sodium.');
    const EPI_FOC_ADD3 = L(4, FOC, NG217, '5.2.6', 'Association de 3e intention : phénobarbital, phénytoïne, tiagabine, vigabatrin.');
    const EPI_TCG_ADD1 = L(2, TCG, NG217, '5.1.5', 'Association de 1re intention après échec de la monothérapie : clobazam, lamotrigine, lévétiracétam, pérampanel, valproate de sodium, topiramate.');
    const EPI_TCG_ADD2 = L(3, TCG, NG217, '5.1.6', 'Association de 2e intention : brivaracétam, lacosamide, phénobarbital, primidone, zonisamide.');
    const EPI_TCG_LTG_LEV = L(2, TCG + ' (homme, femme sans possibilité de grossesse)', NG217, '5.1.1 et 5.1.3', 'Après échec du valproate de sodium, qui est la 1re intention dans cette population ; lamotrigine ou lévétiracétam en 1re intention chez la femme en âge de procréer (5.1.2).');
    const VPA_MANIE = L(2, 'Épisode maniaque du trouble bipolaire', 'RCP', 'rubrique 4.1', 'En cas de contre-indication ou d\'intolérance au lithium.');
    const START_PARK = L(1, 'Maladie de Parkinson avec déficience fonctionnelle et handicap', SS, 'p. 35', 'START : L-DOPA ou agoniste dopaminergique.');
    const PARK_ADJ1 = [
        L(2, FLUCT, PARK, 'annexe 6, p. 79 et figure 2', 'Après optimisation de la lévodopa (fractionnement, horaires), 1re intention des adjuvants : agoniste dopaminergique non ergoté, ICOMT ou IMAO-B.'),
        L(2, FLUCT, NG71, '1.4', 'Agoniste dopaminergique, IMAO-B ou ICOMT en complément de la lévodopa en cas de dyskinésies ou de fluctuations motrices.')
    ];
    const PARK_AGONISTE_DEBUT = [
        START_PARK,
        L(null, 'Stade de début', PARK, 'annexe 5, p. 77 et figure 1', 'Agoniste non ergoté privilégié chez le sujet jeune (< 65 ans) ; chez le sujet âgé, la lévodopa peut être utilisée en 1re intention.'),
        L(null, 'Stade de début', DGN, 'partie II (« peut »)', 'Monothérapie initiale possible, titrée jusqu\'à la dose efficace ; chez le patient biologiquement plus jeune, préférer agoniste ou IMAO-B à la lévodopa.')
    ];
    const PARK_IMAOB_DEBUT = [
        L(null, 'Stade de début, gêne minime ou modérée', PARK, 'annexe 5, p. 77 et figure 1', 'IMAO-B possible quand la gêne est minime, surtout chez le sujet jeune ; agoniste si l\'efficacité est insuffisante.'),
        L(null, 'Stade de début', DGN, 'partie II (« peut »)', 'Monothérapie possible si l\'effet symptomatique, modeste, suffit.')
    ];
    const NOTE_AGONISTE = 'Agonistes : informer le patient du risque de troubles du contrôle des impulsions, d\'accès de sommeil et de symptômes psychotiques (NICE 1.3) ; hallucinations : réduire d\'abord anticholinergiques, amantadine puis agonistes (HAS p. 28). STOPP p. 19 : L-dopa ou agoniste pour un tremblement essentiel ou un syndrome parkinsonien iatrogène.';
    const PARK_ANTICHOL = [
        L(3, 'Stade avancé, tremblement', PARK, 'annexe 6, p. 79', 'En 2e intention parmi les adjuvants, à visée antitrémorique seulement, sans détérioration cognitive.'),
        EVITER('Monothérapie ; fluctuations ou dyskinésies', DGN, 'partie II (« ne devrait pas »)', 'Pas en monothérapie de la maladie de Parkinson ; usage très exceptionnel pour un tremblement non traitable autrement. NICE 1.4 : pas d\'anticholinergique dans les dyskinésies ou fluctuations.')
    ];
    const STOPP_ANTICHOL_NL = EVITER(SA, SS, 'p. 21', 'STOPP : anticholinergique pour traiter les effets extrapyramidaux induits par les neuroleptiques ; p. 20 : effets anticholinergiques chez le patient dément ou en délirium.');
    const LDOPA_PARK = [
        L(1, SA, PARK, 'annexe 5, p. 77', 'Avec retentissement fonctionnel, la lévodopa peut être utilisée en 1re intention chez le sujet âgé ; en cas de déclin cognitif, doses minimales efficaces. Chez le sujet jeune, retardée au profit d\'un agoniste.'),
        L(1, 'Stade précoce, symptômes moteurs altérant la qualité de vie', NG71, '1.3', 'Lévodopa proposée en 1re intention.'),
        START_PARK
    ];

    const MEDICAMENTS = {
        // ---------------------------------------------------------------- ISRS
        'Sertraline': {
            rcp: BDPM('61343825'),
            indications: [
                { id: 'edm', libelle: 'Épisode dépressif majeur', statut: 'amm', lignes: [
                    L(1, SA, C26, 'item 11', 'ISRS en 1re intention, en particulier la sertraline (meilleur rapport bénéfice/risque).'),
                    L(1, TNC, SPC, 'p. 44 et tableau p. 46', 'Dépression avec anhédonie et tristesse prédominantes.')] },
                { id: 'prevention_edm', libelle: 'Prévention des récidives d\'épisodes dépressifs majeurs', statut: 'amm', lignes: [] },
                { id: 'panique', libelle: 'Trouble panique, avec ou sans agoraphobie', statut: 'amm', lignes: [] },
                { id: 'toc', libelle: 'Troubles obsessionnels compulsifs', statut: 'amm', lignes: [] },
                { id: 'anxiete_sociale', libelle: 'Trouble anxiété sociale', statut: 'amm', lignes: [] },
                { id: 'espt', libelle: 'État de stress post-traumatique', statut: 'amm', lignes: [] },
                AGITATION_TNC_ISRS('Sertraline', 'Sertraline à privilégier si des doses élevées sont nécessaires (pas de plafond lié au QT) ; préconisée dans la DLFT.'),
                DELIRES_TNC_ISRS,
                { id: 'anxiete_tnc', libelle: 'Troubles anxieux d\'un trouble neurocognitif', statut: 'hors_amm', lignes: [
                    L(null, TNC, SPC, 'p. 44 et tableau p. 46', 'Non évalué dans les TNC ; utilisation possible, notamment pour éviter un recours inapproprié aux benzodiazépines.')] }
            ]
        },
        'Citalopram': {
            rcp: BDPM('69388669'),
            indications: [
                { id: 'edm', libelle: 'Épisode dépressif majeur', statut: 'amm', lignes: [
                    EDM_SA_ISRS('item 11 et message clé (sertraline, citalopram ou escitalopram)')],
                  note: 'Pas de citalopram en cas d\'arythmie, de QT long ou d\'hypokaliémie (item 30) ; 20 mg/j au plus.' },
                { id: 'panique', libelle: 'Prévention des attaques de panique avec ou sans agoraphobie', statut: 'amm', lignes: [] },
                AGITATION_TNC_ISRS('Citalopram', 'Meilleur niveau de preuve, limité par le QT : 20 mg/j au plus, ECG avant et après.'),
                DELIRES_TNC_ISRS
            ]
        },
        'Escitalopram': {
            rcp: 'https://agence-prd.ansm.sante.fr/php/ecodex/rcp/R0243165.htm',
            indications: [
                { id: 'edm', libelle: 'Épisode dépressif majeur', statut: 'amm', lignes: [
                    EDM_SA_ISRS('item 11 et message clé (sertraline, citalopram ou escitalopram)')],
                  note: 'Pas d\'escitalopram en cas d\'arythmie, de QT long ou d\'hypokaliémie (item 30) ; 10 mg/j au plus.' },
                { id: 'panique', libelle: 'Trouble panique avec ou sans agoraphobie', statut: 'amm', lignes: [] },
                { id: 'anxiete_sociale', libelle: 'Trouble anxiété sociale (phobie sociale)', statut: 'amm', lignes: [] },
                { id: 'tag', libelle: 'Trouble anxiété généralisée', statut: 'amm', lignes: [] },
                { id: 'toc', libelle: 'Troubles obsessionnels compulsifs', statut: 'amm', lignes: [] },
                AGITATION_TNC_ISRS('Escitalopram', 'Niveau de preuve parmi les meilleurs, limité par le QT : 10 mg/j au plus, ECG avant et après.'),
                DELIRES_TNC_ISRS
            ]
        },
        'Paroxetine': {
            rcp: 'https://base-donnees-publique.medicaments.gouv.fr/extrait.php?specid=64854287',
            indications: [
                { id: 'edm', libelle: 'Épisode dépressif majeur', statut: 'amm', lignes: [
                    EVITER(SA, C26, 'items 14 et 40', 'Charge anticholinergique élevée : à éviter chez le sujet âgé.')] },
                { id: 'toc', libelle: 'Trouble obsessionnel compulsif', statut: 'amm', lignes: [] },
                { id: 'panique', libelle: 'Trouble panique avec ou sans agoraphobie', statut: 'amm', lignes: [] },
                { id: 'anxiete_sociale', libelle: 'Trouble anxiété sociale', statut: 'amm', lignes: [] },
                { id: 'tag', libelle: 'Trouble anxiété généralisée', statut: 'amm', lignes: [] },
                { id: 'espt', libelle: 'État de stress post-traumatique', statut: 'amm', lignes: [] }
            ]
        },
        'Fluoxetine': {
            rcp: BDPM('66645368'),
            indications: [
                { id: 'edm', libelle: 'Épisode dépressif majeur', statut: 'amm', lignes: [
                    EVITER(TNC, SPC, 'p. 44', 'Antidépresseur à demi-vie longue, à éviter dans la dépression d\'un TNC.')],
                  note: 'Préférée, à dose réduite, en cas d\'insuffisance hépatique (consensus 2026, item 39).' },
                { id: 'toc', libelle: 'Troubles obsessionnels compulsifs', statut: 'amm', lignes: [] },
                { id: 'boulimie', libelle: 'Boulimie, en complément d\'une psychothérapie', statut: 'amm', lignes: [] }
            ]
        },
        // ---------------------------------------------------------- Autres AD
        'Mirtazapine': {
            rcp: BDPM('66964138'),
            indications: [
                { id: 'edm', libelle: 'Épisode dépressif majeur', statut: 'amm', lignes: [
                    L(1, SA, C26, 'item 12', 'Aussi en 1re intention, notamment si un effet orexigène ou une action rapide sur l\'insomnie est recherché.'),
                    L(1, TNC, SPC, 'p. 44 et tableau p. 46', 'Dépression avec caractéristiques anxieuses ou insomnie.'),
                    L(3, SA, C26, 'item 51', 'En association à un ISRS ou un IRSN, après échec de deux monothérapies bien conduites.')] },
                { id: 'sommeil_tnc', libelle: 'Troubles du sommeil d\'un trouble neurocognitif', statut: 'hors_amm', lignes: [
                    EVITER(TNC, SPC, 'p. 45 et tableau p. 46', 'Aucune étude n\'a validé son efficacité dans les troubles du sommeil de la maladie d\'Alzheimer : seulement si des symptômes dépressifs sont associés.')] },
                { id: 'agitation_tnc', libelle: 'Agitation au cours d\'un trouble neurocognitif', statut: 'hors_amm', lignes: [
                    EVITER(TNC, SPC, 'p. 45', 'Essai contrôlé négatif, rapport bénéfice/risque défavorable.')] }
            ]
        },
        'Mianserine': {
            rcp: BDPM('61179297'),
            indications: [
                { id: 'edm', libelle: 'Épisode dépressif majeur', statut: 'amm', lignes: [
                    EVITER(SA, C26, 'item 10', 'Préférer la mirtazapine à la miansérine (alerte de l\'ANSM : sédation, agranulocytose, hépatite, convulsions).')] }
            ]
        },
        'Venlafaxine': {
            rcp: BDPM('65462588'),
            indications: [
                { id: 'edm', libelle: 'Épisode dépressif majeur', statut: 'amm', lignes: [EDM_SA_IRSN, EDM_TNC_IRSN],
                  note: 'HTA contrôlée : prudence au-delà de 150 mg/j, TA à chaque palier (item 28).' },
                { id: 'prevention_edm', libelle: 'Prévention des récidives des épisodes dépressifs majeurs', statut: 'amm', lignes: [] },
                { id: 'tag', libelle: 'Trouble anxiété généralisée', statut: 'amm', lignes: [] },
                { id: 'anxiete_sociale', libelle: 'Trouble anxiété sociale (phobie sociale)', statut: 'amm', lignes: [] },
                { id: 'panique', libelle: 'Trouble panique, avec ou sans agoraphobie', statut: 'amm', lignes: [] },
                { id: 'douleur_neuro', libelle: 'Douleur neuropathique', statut: 'hors_amm', note: 'Hors AMM en France (le RCP de la venlafaxine ne la cite pas).', lignes: [
                    L(1, 'Douleur neuropathique', DN, 'tableau 1, p. 3-4', 'IRSN (duloxétine, venlafaxine) en 1re intention.')] }
            ]
        },
        'Duloxetine': {
            rcp: 'https://base-donnees-publique.medicaments.gouv.fr/affichageDoc.php?specid=66334292',
            indications: [
                { id: 'edm', libelle: 'Trouble dépressif majeur', statut: 'amm', lignes: [EDM_SA_IRSN, EDM_TNC_IRSN],
                  note: 'Pas de duloxétine si DFG < 30 ml/min (item 35) ni en insuffisance hépatique (item 38).' },
                { id: 'douleur_neuro_diab', libelle: 'Douleur neuropathique diabétique périphérique', statut: 'amm', note: NOTE_DN_SA, lignes: [
                    L(1, 'Douleur neuropathique', DN, 'tableau 1, p. 3-4, 10', 'IRSN (duloxétine, venlafaxine) en 1re intention ; chez le sujet âgé aussi (accord d\'experts, p. 10).')] },
                { id: 'tag', libelle: 'Trouble d\'anxiété généralisée', statut: 'amm', lignes: [] }
            ]
        },
        'Milnacipran': {
            rcp: BDPM('68707039'),
            indications: [
                { id: 'edm', libelle: 'Épisode dépressif majeur de l\'adulte', statut: 'amm', lignes: [EDM_SA_IRSN],
                  note: 'DFG 30-60 : 50 mg/j au plus ; DFG < 30 : 25 mg/j au plus (items 34-35).' }
            ]
        },
        'Vortioxétine': {
            rcp: 'https://www.ema.europa.eu/fr/medicines/human/EPAR/brintellix',
            indications: [
                { id: 'edm', libelle: 'Épisode dépressif majeur de l\'adulte', statut: 'amm', lignes: [
                    L(2, SA, C26, 'item 47', 'En 2e ou 3e ligne chez le sujet âgé déprimé.'),
                    EDM_TNC_IRSN] }
            ]
        },
        'Agomelatine': {
            rcp: BDPM('64798333'),
            indications: [
                { id: 'edm', libelle: 'Épisode dépressif majeur de l\'adulte', statut: 'amm', lignes: [],
                  note: 'Contre-indiquée en insuffisance hépatique, transaminases > 3 N ou TP < 50 % (item 38).' }
            ]
        },
        'Trazodone': {
            rcp: 'https://ansm.sante.fr/tableau-acces-derogatoire/trazolan-trittico',
            indications: [
                { id: 'spc_neurodegeneratif', libelle: 'Troubles du comportement d\'une maladie neurodégénérative (dont DLFT), ou d\'un trouble cognitif après échec des autres psychotropes', statut: 'aac', source_statut: 'ANSM_AAC_TRAZODONE', lignes: [
                    L(2, TNC, SPC, 'p. 45 et tableau p. 46', 'Seconde intention dans l\'agitation (après un ISRS) et dans les symptômes frontaux de la DLFT (après la sertraline).')] },
                { id: 'sommeil_alzheimer', libelle: 'Troubles du sommeil de la maladie d\'Alzheimer', statut: 'aac', source_statut: 'ANSM_AAC_TRAZODONE', lignes: [
                    L(2, TNC, SPC, 'p. 45 et tableau p. 46', 'Seconde intention dans les insomnies résistantes des TNC (niveau de preuve faible).')] },
                { id: 'edm_severe', libelle: 'Dépression sévère après échec d\'autres antidépresseurs', statut: 'aac', source_statut: 'ANSM_AAC_TRAZODONE', lignes: [] },
                { id: 'espt', libelle: 'Cauchemars et insomnie d\'un état de stress post-traumatique complexe, après échec des antidépresseurs', statut: 'aac', source_statut: 'ANSM_AAC_TRAZODONE', lignes: [] }
            ]
        },
        'Clomipramine': {
            rcp: BDPM('61426025'),
            indications: [
                { id: 'edm', libelle: 'Épisode dépressif majeur', statut: 'amm', precision: { indication_tca: 'depression' }, lignes: [
                    L(4, SA, C26, 'items 9 et 55', 'Jamais en 1re ligne ; en 4e ligne à faible dose (10 à 75 mg/j), sans trouble neurocognitif ni cardiovasculaire, de préférence en milieu hospitalier.')] },
                { id: 'toc', libelle: 'Troubles obsessionnels compulsifs', statut: 'amm', lignes: [] },
                { id: 'panique', libelle: 'Prévention des attaques de panique avec ou sans agoraphobie', statut: 'amm', lignes: [] },
                { id: 'depression_schizo', libelle: 'États dépressifs des schizophrénies, en association à un neuroleptique', statut: 'amm', lignes: [] },
                { id: 'douleur_neuro', libelle: 'Douleurs neuropathiques de l\'adulte', statut: 'amm', precision: { indication_tca: 'douleur' }, lignes: [
                    L(1, 'Douleur neuropathique', DN, 'tableau 1, p. 3-4', 'Tricycliques en 1re intention, comme la gabapentine et les IRSN.'),
                    L(null, SA, DN, 'p. 3 et 10', 'Chez le sujet âgé, tricycliques en 2e intention (accord d\'experts) ; non recommandés après 70 ans aux doses étudiées (p. 3).')] }
            ]
        },
        // ------------------------------------------------------ Antipsychotiques
        'Risperidone': {
            rcp: BDPM('63605525'),
            indications: [
                { id: 'agressivite_alzheimer', libelle: 'Agressivité persistante d\'une démence d\'Alzheimer modérée à sévère (6 semaines au plus)', statut: 'amm', lignes: [
                    L(2, TNC, SPC, 'p. 38-39', 'Seul antipsychotique ayant l\'AMM dans cette indication, après échec des approches non médicamenteuses et en cas de risque pour le patient ou autrui ; efficacité très modeste, effets extrapyramidaux et risque d\'AVC parmi les plus élevés.')] },
                { id: 'delires_tnc', libelle: 'Idées délirantes ou hallucinations d\'un trouble neurocognitif', statut: 'hors_amm', lignes: [
                    L(1, TNC, SPC, 'chapitre « Délires et hallucinations », p. 70', 'Les antipsychotiques atypiques sont la classe principalement recommandée.')] },
                { id: 'schizophrenie', libelle: 'Schizophrénie', statut: 'amm', lignes: [] },
                { id: 'manie', libelle: 'Épisodes maniaques modérés à sévères des troubles bipolaires', statut: 'amm', lignes: [] }
            ]
        },
        'Aripiprazole': {
            rcp: 'https://www.ema.europa.eu/fr/documents/product-information/abilify-epar-product-information_fr.pdf',
            indications: [
                { id: 'schizophrenie', libelle: 'Schizophrénie', statut: 'amm', lignes: [] },
                { id: 'manie', libelle: 'Épisodes maniaques des troubles bipolaires de type I et prévention des récidives', statut: 'amm', lignes: [] },
                AGRESSIVITE_TNC_APA('Meilleur rapport bénéfice/risque des antipsychotiques atypiques (Yunusa 2019) ; demi-vie de 75 h, titration lente.'),
                { id: 'delires_tnc', libelle: 'Idées délirantes ou hallucinations d\'un trouble neurocognitif', statut: 'hors_amm', lignes: [
                    L(1, TNC, SPC, 'chapitre « Délires et hallucinations », p. 70', 'Les antipsychotiques atypiques sont la classe principalement recommandée.')] },
                { id: 'depression_resistante', libelle: 'Potentialisation d\'un antidépresseur dans la dépression résistante', statut: 'hors_amm', lignes: [
                    L(3, SA, C26, 'item 52', 'Ajout temporaire en 3e ligne, antipsychotique de 1er choix : 5 à 10 mg/j au plus, après avis spécialisé.')] }
            ]
        },
        'Quetiapine': {
            rcp: 'https://base-donnees-publique.medicaments.gouv.fr/extrait.php?specid=64420401',
            indications: [
                { id: 'adjuvant_edm', libelle: 'Traitement adjuvant de l\'épisode dépressif majeur, en cas de réponse insuffisante à un antidépresseur seul (forme LP)', statut: 'amm', lignes: [
                    L(3, SA, C26, 'item 52', 'Ajout temporaire en 3e ligne, antipsychotique de 2nd choix après l\'aripiprazole (moindre tolérance et efficacité) : 50 à 150 mg/j, après avis spécialisé.')] },
                { id: 'schizophrenie', libelle: 'Schizophrénie', statut: 'amm', lignes: [] },
                { id: 'bipolaire', libelle: 'Troubles bipolaires (épisodes maniaques ou dépressifs, prévention des récidives)', statut: 'amm', lignes: [] },
                AGRESSIVITE_TNC_APA('Preuve d\'efficacité la plus faible des quatre, tolérance cardio- et cérébrovasculaire plutôt favorable, sédation (prise le soir).')
            ]
        },
        'Olanzapine': {
            rcp: BDPM('60822192'),
            indications: [
                { id: 'schizophrenie', libelle: 'Schizophrénie', statut: 'amm', lignes: [] },
                { id: 'manie', libelle: 'Épisodes maniaques modérés à sévères et prévention des récidives bipolaires', statut: 'amm', lignes: [] },
                { id: 'agressivite_tnc', libelle: 'Agressivité ou symptômes psychotiques sévères d\'un trouble neurocognitif', statut: 'hors_amm', lignes: [
                    L(4, TNC, SPC, 'p. 39', 'Uniquement en dernière intention : rapport bénéfice/risque le plus défavorable des antipsychotiques atypiques (risque cérébrovasculaire, métabolique).')] }
            ]
        },
        'Clozapine': {
            rcp: BDPM('67513540'),
            indications: [
                { id: 'psychose_parkinson', libelle: 'Troubles psychotiques de la maladie de Parkinson, en cas d\'échec de la stratégie habituelle', statut: 'amm', lignes: [
                    L(2, 'maladie de Parkinson', 'RCP', '4.1', 'Après échec de la stratégie thérapeutique habituelle.')] },
                { id: 'schizophrenie_resistante', libelle: 'Schizophrénie résistante (échec d\'au moins deux antipsychotiques) ou intolérance neurologique sévère', statut: 'amm', lignes: [
                    L(3, 'schizophrénie', 'RCP', '4.1', 'Après au moins deux antipsychotiques différents, dont un atypique, à posologie et durée suffisantes.')] },
                { id: 'spc_resistants', libelle: 'SPC sévères résistants aux antipsychotiques atypiques, ou intolérance extrapyramidale', statut: 'hors_amm', lignes: [
                    L(3, TNC, SPC, 'p. 42', 'Traitement de recours ; NFS hebdomadaire 18 semaines puis mensuelle, prescription hospitalière.')] }
            ]
        },
        'Cyamemazine': {
            rcp: BDPM('63400513'),
            indications: [
                { id: 'psychose', libelle: 'États psychotiques aigus et chroniques', statut: 'amm', lignes: [
                    L(2, SA, 'STOPP_START_2024', 'STOPP D21', 'Phénothiazine réservée à la seconde ligne dans la psychose et les symptômes non cognitifs de la démence.')] },
                { id: 'anxiete', libelle: 'Anxiété de l\'adulte, traitement de courte durée en cas d\'échec des thérapeutiques habituelles', statut: 'amm', lignes: [
                    L(2, 'adulte', 'RCP', '4.1', 'Après échec des thérapeutiques habituelles, courte durée.')] },
                { id: 'edm_severe_assoc', libelle: 'Formes sévères d\'épisode dépressif majeur, en association à un antidépresseur (4 à 6 premières semaines)', statut: 'amm', lignes: [] },
                { id: 'spc_fond', libelle: 'Traitement de fond des SPC d\'un trouble neurocognitif', statut: 'hors_amm', lignes: [
                    EVITER(TNC, SPC, 'p. 38', 'Antipsychotique de 1re génération (effets extrapyramidaux, anticholinergiques) : déconseillé comme traitement de fond.')] }
            ]
        },
        'Tiapride': {
            rcp: BDPM('67890598'),
            indications: [
                { id: 'agitation', libelle: 'États d\'agitation et d\'agressivité, traitement de courte durée', statut: 'amm', lignes: [
                    EVITER(TNC, SPC, 'p. 38', 'Dans les SPC d\'un trouble neurocognitif, les antipsychotiques de 1re génération (dont le tiapride) sont déconseillés comme traitement de fond.')] },
                { id: 'huntington', libelle: 'Chorée sévère de la maladie de Huntington', statut: 'amm', lignes: [] },
                { id: 'tics', libelle: 'Tics sévères lorsque le traitement non pharmacologique ne suffit pas', statut: 'amm', lignes: [] }
            ]
        },
        'Haloperidol': {
            rcp: BDPM('61697400'),
            indications: [
                { id: 'delirium', libelle: 'Traitement aigu du délire (confusion) en cas d\'échec des traitements non pharmacologiques', statut: 'amm', lignes: [
                    L(2, 'adulte', 'RCP', '4.1', 'Après échec des traitements non pharmacologiques.')] },
                { id: 'agressivite_demence', libelle: 'Agressivité persistante et symptômes psychotiques d\'une démence d\'Alzheimer modérée à sévère ou vasculaire', statut: 'amm', lignes: [
                    L(2, 'adulte', 'RCP', '4.1', 'En cas d\'échec des traitements non pharmacologiques et de risque pour le patient ou autrui.'),
                    EVITER(TNC, SPC, 'p. 38', 'Déconseillé comme traitement de fond (effets extrapyramidaux) ; son usage en crise comportementale relève du chapitre dédié.')] },
                { id: 'schizophrenie', libelle: 'Schizophrénie et trouble schizo-affectif', statut: 'amm', lignes: [] },
                { id: 'manie', libelle: 'Épisodes maniaques du trouble bipolaire de type I, agitation psychomotrice aiguë', statut: 'amm', lignes: [] },
                { id: 'huntington_tics', libelle: 'Tics sévères, mouvements choréiques de la maladie de Huntington (après échec des autres traitements)', statut: 'amm', lignes: [] }
            ]
        },
        // ---------------------------------------------- Benzodiazépines, hypnotiques
        'Oxazepam': {
            rcp: BDPM('60351986'),
            indications: [
                { id: 'anxiete', libelle: 'Manifestations anxieuses sévères et/ou invalidantes', statut: 'amm', lignes: [
                    L(null, TNC, SPC, 'p. 51', 'Agitation anxieuse d\'un TNC : traitement ponctuel ou intermittent, molécule à demi-vie courte, 8 à 12 semaines par an au plus ; ISRS possibles pour éviter les benzodiazépines (p. 44).')] },
                { id: 'sevrage_alcool', libelle: 'Prévention et traitement du delirium tremens et du sevrage alcoolique', statut: 'amm', lignes: [] }
            ]
        },
        'Lorazepam': {
            rcp: BDPM('63325765'),
            indications: [
                { id: 'anxiete', libelle: 'Anxiété sévère, et insomnie causée par des troubles anxieux (court terme)', statut: 'amm', lignes: [
                    L(null, TNC, SPC, 'p. 51', 'Agitation anxieuse d\'un TNC : traitement ponctuel ou intermittent, molécule à demi-vie courte, 8 à 12 semaines par an au plus.')] },
                { id: 'premedication', libelle: 'Prémédication avant une intervention ou un examen', statut: 'amm', lignes: [] }
            ]
        },
        'Alprazolam': {
            rcp: BDPM('60647049'),
            indications: [
                { id: 'anxiete', libelle: 'Manifestations anxieuses sévères, traitement symptomatique de courte durée', statut: 'amm', lignes: [
                    L(null, TNC, SPC, 'p. 51', 'Agitation anxieuse d\'un TNC : traitement ponctuel ou intermittent, 4 semaines par an au plus.')] }
            ]
        },
        'Zopiclone': {
            rcp: BDPM('61435939'),
            indications: [
                { id: 'insomnie', libelle: 'Troubles sévères du sommeil : insomnie occasionnelle ou transitoire (courte durée)', statut: 'amm', lignes: [
                    L(2, TNC, SPC, 'p. 51-52', 'Après les thérapies non médicamenteuses ; insomnie sévère, 3,75 mg, 28 jours au plus ; pas d\'hypnotique si une benzodiazépine est déjà prescrite.')] }
            ]
        },
        'Zolpidem': {
            rcp: 'https://agence-prd.ansm.sante.fr/php/ecodex/rcp/R0300031.htm',
            indications: [
                { id: 'insomnie', libelle: 'Troubles sévères du sommeil : insomnie occasionnelle ou transitoire', statut: 'amm', lignes: [
                    L(2, TNC, SPC, 'p. 51-52', 'Hypnotique en seconde intention après les thérapies non médicamenteuses ; la SFGG ne retient que la zopiclone dans son tableau (légère supériorité chez le sujet âgé).')] }
            ]
        },
        // ---------------------------------------------------- Thymorégulateurs
        'Lithium': {
            rcp: BDPM('62124478'),
            indications: [
                { id: 'prevention_bipolaire', libelle: 'Prévention des rechutes des troubles bipolaires et des états schizo-affectifs intermittents', statut: 'amm', lignes: [] },
                { id: 'manie', libelle: 'Traitement curatif des états d\'excitation maniaque ou hypomaniaque', statut: 'amm', lignes: [] },
                { id: 'depression_resistante', libelle: 'Potentialisation d\'un antidépresseur dans la dépression résistante', statut: 'hors_amm', lignes: [
                    L(3, SA, C26, 'item 53', 'Après échec de deux lignes ou d\'une association d\'antidépresseurs ; lithiémie résiduelle 0,4-0,6 mmol/L ; pas si DFG < 60 sans avis néphrologique.')] }
            ]
        },
        'Lamotrigine': {
            rcp: BDPM('68080063'),
            indications: [
                { id: 'epilepsie_focale', libelle: 'Épilepsie : crises partielles, avec ou sans généralisation secondaire', statut: 'amm', note: NOTE_EPI, lignes: [EPI_FOC_1] },
                { id: 'epilepsie_generalisee', libelle: 'Épilepsie : crises généralisées (dont tonico-cloniques)', statut: 'amm', note: 'NICE 5.1.8 : peut aggraver les crises myocloniques.', lignes: [EPI_TCG_LTG_LEV] },
                { id: 'prevention_bipolaire', libelle: 'Prévention des épisodes dépressifs du trouble bipolaire de type I', statut: 'amm', lignes: [] },
                { id: 'depression_resistante', libelle: 'Dépression résistante (doute sur un trouble bipolaire atténué)', statut: 'hors_amm', lignes: [
                    L(3, SA, C26, 'item 54', 'En 3e ou 4e ligne, après échec ou contre-indication du lithium ou de l\'aripiprazole ; titration de 25 mg par semaine (toxicité cutanée).')] }
            ]
        },
        // ====================================================== CARDIOVASCULAIRE
        // Lot 2a (6.13) : insuffisance cardiaque et fibrillation atriale. Les indications
        // HTA, coronaires, rénales et thromboemboliques veineuses sont celles du RCP ; leur
        // place dans la stratégie viendra avec le lot HTA / maladie coronaire.
        // ------------------------------------------------------------ Bêtabloquants
        'Bisoprolol': {
            rcp: BDPM('61804539'),
            indications: [
                { id: 'ic', libelle: 'Insuffisance cardiaque chronique stable avec réduction de la fonction systolique ventriculaire gauche (Cardensiel)', statut: 'amm', lignes: [BB_IC, START_IC_BB] },
                { id: 'hta', libelle: 'Hypertension artérielle (Detensiel)', statut: 'amm', rcp: BDPM('60747455'), lignes: HTA_BB },
                { id: 'angor', libelle: 'Prophylaxie des crises d\'angor d\'effort (Detensiel)', statut: 'amm', rcp: BDPM('60747455'), lignes: [ANGOR_BB_ICA] },
                Object.assign({}, FA_FREQ_HORS_AMM, { lignes: [FA_FREQ_BB_DIG, START_FA_BB] })
            ]
        },
        'Carvedilol': {
            rcp: BDPM('61271735'),
            indications: [
                { id: 'ic', libelle: 'Insuffisance cardiaque chronique stable, légère à sévère, FE ≤ 35 %, en association au traitement conventionnel', statut: 'amm', lignes: [BB_IC, START_IC_BB] },
                Object.assign({}, FA_FREQ_HORS_AMM, { lignes: [FA_FREQ_BB_DIG, START_FA_BB] })
            ]
        },
        'Nebivolol': {
            rcp: BDPM('67113350'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle essentielle', statut: 'amm', lignes: HTA_BB },
                { id: 'ic', libelle: 'Insuffisance cardiaque chronique stable, légère et modérée, en association aux traitements conventionnels, à partir de 70 ans', statut: 'amm', lignes: [BB_IC, START_IC_BB] },
                Object.assign({}, FA_FREQ_HORS_AMM, { lignes: [FA_FREQ_BB_DIG, START_FA_BB] })
            ]
        },
        'Metoprolol': {
            rcp: BDPM('68179830'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: HTA_BB },
                { id: 'angor', libelle: 'Prophylaxie des crises d\'angor d\'effort', statut: 'amm', lignes: [ANGOR_BB_ICA] },
                { id: 'post_idm', libelle: 'Traitement au long cours après infarctus du myocarde (Seloken 100 mg)', statut: 'amm', lignes: [SCC_BB_POSTIDM, START_SCC_BB] },
                { id: 'fa', libelle: 'Troubles du rythme supraventriculaires, dont la fibrillation et le flutter auriculaires (Seloken 100 mg) — contrôle de la fréquence', statut: 'amm', lignes: [FA_FREQ_BB_DIG, START_FA_BB] },
                { id: 'migraine', libelle: 'Traitement de fond de la migraine (Seloken LP)', statut: 'amm', rcp: BDPM('68679426'), lignes: [] },
                { id: 'ic', libelle: 'Insuffisance cardiaque à FE réduite', statut: 'hors_amm',
                  note: 'L\'ESC et STOPP/START nomment le métoprolol ; les essais portaient sur le succinate de métoprolol, et les spécialités françaises sont du tartrate, sans AMM dans l\'insuffisance cardiaque.',
                  lignes: [BB_IC, START_IC_BB] }
            ]
        },
        // ------------------------------------------------------------ IEC
        'Ramipril': {
            rcp: BDPM('69279730'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: [HTA_1_SRAA] },
                { id: 'prevention_cv', libelle: 'Prévention cardiovasculaire : maladie athérothrombotique avérée, ou diabète avec au moins un autre facteur de risque', statut: 'amm', lignes: [SCC_IEC, START_SCC_IEC] },
                { id: 'nephropathie', libelle: 'Néphropathie diabétique (micro- ou macroprotéinurie) ou non diabétique avec protéinurie ≥ 3 g/j', statut: 'amm', lignes: [NEPHRO_IEC] },
                { id: 'ic', libelle: 'Insuffisance cardiaque symptomatique', statut: 'amm', lignes: IEC_IC },
                { id: 'post_idm', libelle: 'Prévention secondaire après infarctus aigu avec signes d\'insuffisance cardiaque (instauration après 48 h)', statut: 'amm', lignes: [SCC_IEC, START_SCC_IEC] }
            ]
        },
        'Perindopril': {
            rcp: BDPM('68391071'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: [HTA_1_SRAA, START_HTA] },
                { id: 'coronaire', libelle: 'Maladie coronaire stable : réduction des évènements cardiaques après infarctus et/ou revascularisation', statut: 'amm', lignes: [SCC_IEC, START_SCC_IEC] },
                { id: 'ic', libelle: 'Insuffisance cardiaque à FE réduite', statut: 'hors_amm',
                  note: 'Pas d\'indication d\'insuffisance cardiaque dans le RCP de Coversyl ; le carnet STOPP/START nomme le périndopril parmi les IEC à associer au bêtabloquant.',
                  lignes: IEC_IC }
            ]
        },
        'Enalapril': {
            rcp: BDPM('64371242'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: [HTA_1_SRAA] },
                { id: 'ic', libelle: 'Insuffisance cardiaque symptomatique', statut: 'amm', lignes: IEC_IC },
                { id: 'dysfonction_vg', libelle: 'Prévention de l\'insuffisance cardiaque symptomatique en cas de dysfonction ventriculaire gauche asymptomatique (FE ≤ 35 %)', statut: 'amm', lignes: [] }
            ]
        },
        'Lisinopril': {
            rcp: BDPM('66729161'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: [HTA_1_SRAA, START_HTA] },
                { id: 'ic', libelle: 'Insuffisance cardiaque symptomatique', statut: 'amm', lignes: IEC_IC },
                { id: 'idm_aigu', libelle: 'Infarctus du myocarde en phase aiguë, dans les 24 premières heures, patient stable (6 semaines)', statut: 'amm', lignes: [] },
                { id: 'nephropathie', libelle: 'Atteinte rénale de l\'hypertendu diabétique de type 2 (néphropathie débutante)', statut: 'amm', lignes: [NEPHRO_IEC] }
            ]
        },
        'Captopril': {
            rcp: BDPM('67318234'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: [HTA_1_SRAA, START_HTA] },
                { id: 'ic', libelle: 'Insuffisance cardiaque congestive', statut: 'amm', lignes: IEC_IC },
                { id: 'idm_aigu', libelle: 'Infarctus du myocarde dans les 24 premières heures, patient stable', statut: 'amm', lignes: [] },
                { id: 'post_idm', libelle: 'Post-infarctus avec dysfonction ventriculaire gauche (FE ≤ 40 %) sans signe clinique d\'insuffisance cardiaque', statut: 'amm', lignes: [SCC_IEC, START_SCC_IEC] },
                { id: 'nephropathie', libelle: 'Néphropathie diabétique macroprotéinurique du diabète insulinodépendant', statut: 'amm', lignes: [NEPHRO_IEC] }
            ]
        },
        // ------------------------------------------------------------ ARA2 et ARNI
        'Candesartan': {
            rcp: BDPM('60323969'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle essentielle', statut: 'amm', lignes: [HTA_1_SRAA] },
                { id: 'ic', libelle: 'Insuffisance cardiaque avec FE ≤ 40 % : intolérance aux IEC, ou en complément d\'un IEC (intolérance aux antagonistes de l\'aldostérone)', statut: 'amm', lignes: [ARA2_IC] }
            ]
        },
        'Valsartan': {
            rcp: BDPM('61823653'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle essentielle', statut: 'amm', lignes: [HTA_1_SRAA] },
                { id: 'post_idm', libelle: 'Post-infarctus récent (12 h à 10 jours) avec insuffisance cardiaque ou dysfonction systolique VG, patient stable', statut: 'amm', lignes: [SCC_IEC] },
                { id: 'ic', libelle: 'Insuffisance cardiaque symptomatique : intolérance aux IEC ou aux bêtabloquants, ou en complément d\'un IEC si un ARM n\'est pas utilisable', statut: 'amm', lignes: [ARA2_IC] }
            ]
        },
        'Losartan': {
            rcp: BDPM('69197614'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle essentielle', statut: 'amm', lignes: [HTA_1_SRAA] },
                { id: 'nephropathie', libelle: 'Atteinte rénale de l\'hypertendu diabétique de type 2 avec protéinurie ≥ 0,5 g/j', statut: 'amm', lignes: [NEPHRO_ARA2] },
                { id: 'ic', libelle: 'Insuffisance cardiaque chronique (FE ≤ 40 %) lorsqu\'un IEC est inadapté (intolérance, contre-indication) — ne remplace pas un IEC bien toléré', statut: 'amm', lignes: [ARA2_IC] },
                { id: 'avc_hvg', libelle: 'Réduction du risque d\'AVC de l\'hypertendu avec hypertrophie ventriculaire gauche', statut: 'amm', lignes: [] }
            ]
        },
        'Sacubitril/Valsartan': {
            rcp: EMA('entresto'),
            indications: [
                { id: 'ic', libelle: 'Insuffisance cardiaque chronique symptomatique à fraction d\'éjection réduite', statut: 'amm', lignes: [
                    L(1, IC_R, HF, 'Rec. Table 5, I A (IEC ou ARNI d\'emblée) ; I B1 pour le passage IEC/ARA2 → ARNI', 'IEC ou ARNI d\'emblée ; passer à l\'ARNI si l\'IC reste symptomatique sous IEC ou ARA2. Délai de 36 h après la dernière prise d\'IEC.'),
                    L(2, SA, SS, 'p. 29', 'START : sacubitril-valsartan si IC à FE réduite symptomatique malgré une dose maximale d\'IEC ou de sartan.')] }
            ]
        },
        // ------------------------------------------------------------ ARM
        'Spironolactone': {
            rcp: BDPM('64565845'),
            indications: [
                { id: 'ic', libelle: 'Insuffisance cardiaque NYHA III-IV (FE ≤ 35 %), en association au traitement de fond', statut: 'amm',
                  note: 'Le RCP vise la classe III-IV avec FE ≤ 35 % ; l\'ESC 2026 recommande l\'ARM dans toute IC symptomatique.',
                  lignes: [ARM_IC_R, ARM_IC_P, START_IC_ARM] },
                { id: 'oedemes', libelle: 'États œdémateux avec hyperaldostéronisme secondaire (œdème et ascite de l\'insuffisance cardiaque, syndrome néphrotique, ascite cirrhotique)', statut: 'amm', lignes: [] },
                { id: 'hta', libelle: 'Hypertension artérielle essentielle', statut: 'amm', lignes: [HTA_SPIRO] },
                { id: 'hyperaldosteronisme', libelle: 'Hyperaldostéronisme primaire, ou réactionnel à un diurétique', statut: 'amm', lignes: [] },
                { id: 'autres', libelle: 'Myasthénie (adjuvant, capital potassique) ; hirsutisme', statut: 'amm', lignes: [] }
            ]
        },
        'Eplerenone': {
            rcp: BDPM('65681906'),
            indications: [
                { id: 'post_idm', libelle: 'Après un infarctus récent : FEVG ≤ 40 % avec signes d\'insuffisance cardiaque, en complément du traitement standard', statut: 'amm', lignes: [] },
                { id: 'ic', libelle: 'Insuffisance cardiaque chronique NYHA II avec FEVG ≤ 30 %, en complément du traitement optimal', statut: 'amm', lignes: [ARM_IC_R, START_IC_ARM] }
            ]
        },
        'Finerenone': {
            rcp: EMA('kerendia'),
            indications: [
                { id: 'mrc_dt2', libelle: 'Maladie rénale chronique avec albuminurie associée à un diabète de type 2', statut: 'amm', lignes: [] },
                { id: 'ic', libelle: 'Insuffisance cardiaque chronique symptomatique avec FEVG ≥ 40 %', statut: 'amm', lignes: [ARM_IC_P] }
            ]
        },
        // ------------------------------------------------------------ iSGLT2
        'Dapagliflozin': {
            rcp: EMA('forxiga'),
            indications: [
                { id: 'ic', libelle: 'Insuffisance cardiaque chronique symptomatique', statut: 'amm', lignes: ISGLT2_IC },
                { id: 'dt2', libelle: 'Diabète de type 2 insuffisamment contrôlé (monothérapie si metformine inadaptée, ou en association)', statut: 'amm', lignes: [ISGLT2_DT2, ISGLT2_AGLP1_SA] },
                { id: 'mrc', libelle: 'Maladie rénale chronique', statut: 'amm', lignes: [] }
            ]
        },
        'Empagliflozin': {
            rcp: EMA('jardiance'),
            indications: [
                { id: 'ic', libelle: 'Insuffisance cardiaque chronique symptomatique', statut: 'amm', lignes: ISGLT2_IC },
                { id: 'dt2', libelle: 'Diabète de type 2 insuffisamment contrôlé (monothérapie si metformine inadaptée, ou en association)', statut: 'amm', lignes: [ISGLT2_DT2, ISGLT2_AGLP1_SA] },
                { id: 'mrc', libelle: 'Maladie rénale chronique', statut: 'amm', lignes: [] }
            ]
        },
        // ------------------------------------------------------------ Diurétiques de l'anse
        'Furosemide': {
            rcp: BDPM('65606743'),
            indications: [
                { id: 'oedemes_cardio_renaux', libelle: 'Œdèmes d\'origine cardiaque ou rénale', statut: 'amm', precision: { indication_diu: ['ic', 'irc', 'nephrotique'] }, lignes: [ANSE_IC] },
                { id: 'oedemes_hepatiques', libelle: 'Œdèmes d\'origine hépatique (le plus souvent avec un épargneur de potassium)', statut: 'amm', precision: { indication_diu: 'cirrhose' }, lignes: [] },
                { id: 'hta_irc', libelle: 'HTA de l\'insuffisant rénal chronique (clairance < 30 mL/min), si les thiazidiques sont contre-indiqués', statut: 'amm', precision: { indication_diu: 'hta' }, lignes: [HTA_ANSE_IRC, HTA_ANSE_STOPP] }
            ]
        },
        'Bumetanide': {
            rcp: BDPM('68232635'),
            indications: [
                { id: 'ic', libelle: 'Insuffisance cardiaque', statut: 'amm', precision: { indication_diu: 'ic' }, lignes: [ANSE_IC] },
                { id: 'oedemes', libelle: 'Œdèmes d\'origine rénale et hépatique', statut: 'amm', precision: { indication_diu: ['irc', 'cirrhose', 'nephrotique'] }, lignes: [] }
            ]
        },
        // ------------------------------------------------------------ Autres traitements de l'IC
        'Ivabradine': {
            rcp: EMA('procoralan'),
            indications: [
                { id: 'ic', libelle: 'IC chronique NYHA II-IV avec dysfonction systolique, rythme sinusal, FC ≥ 75/min, avec le bêtabloquant ou s\'il est contre-indiqué ou mal toléré', statut: 'amm', lignes: [
                    L(2, IC_R, HF, 'Rec. Table 5, IIa B1 (IIa C si bêtabloquant non toléré)', 'FEVG ≤ 35 %, rythme sinusal, FC de repos > 70/min sous traitement fondamental aux doses maximales tolérées.')] },
                { id: 'angor', libelle: 'Angor stable chronique, rythme sinusal, FC ≥ 70/min : intolérance ou contre-indication aux bêtabloquants, ou contrôle insuffisant sous bêtabloquant', statut: 'amm', lignes: [ANGOR_IVA] }
            ]
        },
        'Vericiguat': {
            rcp: EMA('verquvo'),
            indications: [
                { id: 'ic', libelle: 'IC chronique symptomatique à FE réduite, stabilisée après une décompensation récente ayant nécessité un traitement IV', statut: 'amm', lignes: [
                    L(2, IC_R, HF, 'Rec. Table 5, IIb B1', 'FEVG < 45 % malgré un traitement fondamental optimal.')] }
            ]
        },
        'Digoxine': {
            rcp: BDPM('63593820'),
            indications: [
                { id: 'ic', libelle: 'Insuffisance cardiaque', statut: 'amm', lignes: [
                    L(2, IC_R, HF, 'Rec. Table 5, IIa B1', 'FEVG ≤ 40 % restant symptomatique malgré un traitement fondamental optimal, pour réduire les hospitalisations ; titrer sur la digoxinémie.'),
                    EVITER('décompensation d\'IC à FE préservée', SS, 'p. 11', 'Prescription potentiellement inappropriée.')] },
                { id: 'fa', libelle: 'Ralentissement ou réduction de la fibrillation ou du flutter auriculaire', statut: 'amm', lignes: [
                    FA_FREQ_BB_DIG,
                    L(2, SA, SS, 'p. 11', 'Pas en 1re intention au-delà de 3 mois pour le contrôle de la fréquence.')] }
            ]
        },
        // ------------------------------------------------------------ Anticoagulants oraux
        'Apixaban': {
            rcp: EMA('eliquis'),
            indications: [
                AOD_FA,
                { id: 'mtev', libelle: 'Traitement de la TVP et de l\'EP, prévention de leurs récidives', statut: 'amm', lignes: [] },
                { id: 'prophylaxie_ortho', libelle: 'Prévention de la MTEV après prothèse totale de hanche ou de genou programmée', statut: 'amm', lignes: [] }
            ]
        },
        'Rivaroxaban': {
            rcp: EMA('xarelto'),
            indications: [
                AOD_FA,
                { id: 'mtev', libelle: 'Traitement de la TVP et de l\'EP, prévention de leurs récidives', statut: 'amm', lignes: [] },
                { id: 'prophylaxie_ortho', libelle: 'Prévention de la MTEV après prothèse totale de hanche ou de genou programmée (10 mg)', statut: 'amm', lignes: [] },
                { id: 'coronaire_aomi', libelle: 'Prévention athérothrombotique : SCA avec biomarqueurs élevés, ou coronaropathie / AOMI symptomatique à haut risque, avec l\'aspirine (2,5 mg)', statut: 'amm', lignes: [] }
            ]
        },
        'Dabigatran': {
            rcp: EMA('pradaxa'),
            indications: [
                AOD_FA,
                { id: 'mtev', libelle: 'Traitement de la TVP et de l\'EP, prévention de leurs récidives', statut: 'amm', lignes: [] },
                { id: 'prophylaxie_ortho', libelle: 'Prévention de la MTEV après prothèse totale de hanche ou de genou programmée (75 et 110 mg)', statut: 'amm', lignes: [] }
            ]
        },
        'Edoxaban': {
            rcp: EMA('lixiana'),
            indications: [
                AOD_FA,
                { id: 'mtev', libelle: 'Traitement de la TVP et de l\'EP, prévention de leurs récidives', statut: 'amm', lignes: [] }
            ]
        },
        'Warfarine': { rcp: BDPM('63245753'), indications: AVK_INDICATIONS() },
        'Acenocoumarol': { rcp: BDPM('61510352'), indications: AVK_INDICATIONS() },
        'Fluindione': {
            rcp: BDPM('68133651'),
            indications: AVK_INDICATIONS('Le RCP limite la fluindione au renouvellement d\'un traitement équilibré : elle ne s\'instaure plus.')
        },
        // ------------------------------------------------------------ Antiarythmiques
        'Amiodarone': {
            rcp: BDPM('64408662'),
            indications: [
                { id: 'fa', libelle: 'Tachycardies supraventriculaires : ralentissement ou réduction de la FA ou du flutter ; prévention des récidives si résistance ou contre-indication aux autres traitements', statut: 'amm', lignes: [
                    L(2, SA, SS, 'p. 10', 'Prescription potentiellement inappropriée en 1re intention pour une tachycardie supraventriculaire.'),
                    L(null, 'FA avec IC à FE réduite, contrôle du rythme au long cours', AF, 'Rec. Table 18 p. 3358, I A', 'Antiarythmique recommandé dans l\'IC à FE réduite, avec surveillance attentive de la toxicité extracardiaque.')] },
                { id: 'tv', libelle: 'Prévention des récidives de tachycardie ventriculaire (menaçante, ou symptomatique et invalidante) et de fibrillation ventriculaire', statut: 'amm', lignes: [] }
            ]
        },
        'Flecainide': {
            rcp: BDPM('61264178'),
            indications: [
                { id: 'tsv', libelle: 'Prévention des récidives de tachycardies supraventriculaires documentées, sans altération de la fonction ventriculaire gauche', statut: 'amm', lignes: [IC1_FA, IC1_EVITER_IC] },
                { id: 'tv', libelle: 'Troubles du rythme ventriculaires documentés, symptomatiques et invalidants, sans altération de la fonction VG ni coronaropathie', statut: 'amm', lignes: [] },
                { id: 'dai', libelle: 'Prévention des chocs électriques chez certains porteurs de défibrillateur implantable', statut: 'amm', lignes: [] }
            ]
        },
        'Propafenone': {
            rcp: BDPM('66843923'),
            indications: [
                { id: 'tsv', libelle: 'Prévention des récidives de tachycardies supraventriculaires documentées, sans altération de la fonction ventriculaire gauche', statut: 'amm', lignes: [IC1_FA, IC1_EVITER_IC] },
                { id: 'tv', libelle: 'Troubles du rythme ventriculaires documentés, symptomatiques et invalidants, sans altération de la fonction VG ni coronaropathie', statut: 'amm', lignes: [] },
                { id: 'dai', libelle: 'Prévention des chocs électriques chez certains porteurs de défibrillateur implantable', statut: 'amm', lignes: [] }
            ]
        },
        'Dronedarone': {
            rcp: EMA('multaq'),
            indications: [
                { id: 'fa', libelle: 'Maintien du rythme sinusal après cardioversion réussie, FA paroxystique ou persistante, patient stable — jamais en cas de dysfonction systolique VG ou d\'antécédent d\'insuffisance cardiaque', statut: 'amm', lignes: [
                    L(2, 'FA paroxystique ou persistante', 'RCP', 'rubrique 4.1', 'Ne doit être prescrite qu\'après avoir envisagé les alternatives thérapeutiques (profil de tolérance).'),
                    L(null, 'FA, contrôle du rythme au long cours, y compris IC à FE modérément réduite ou préservée, maladie coronaire ou valvulaire', AF, 'Rec. Table 18 p. 3358, I A', 'Antiarythmique recommandé, y compris sur ces cardiopathies.'),
                    EVITER(IC_R, HF, '§9.1', 'À éviter dans l\'IC à FE réduite.')] }
            ]
        },
        'Sotalol': {
            rcp: BDPM('62519799'),
            indications: [
                { id: 'tsv', libelle: 'Prévention des récidives de tachycardies supraventriculaires documentées, en l\'absence d\'insuffisance cardiaque non contrôlée', statut: 'amm', lignes: [
                    L(null, 'FA, contrôle du rythme au long cours, FEVG normale ou maladie coronaire', AF, 'Rec. Table 18 p. 3358, IIb A', 'Peut être envisagé, sous surveillance étroite du QT, de la kaliémie et de la fonction rénale.')] },
                { id: 'tv', libelle: 'Prévention des récidives de tachycardie ventriculaire (menaçante, ou symptomatique et invalidante)', statut: 'amm', lignes: [] }
            ]
        },
        // ------------------------------------------------------------ Inhibiteurs calciques bradycardisants
        'Diltiazem': {
            rcp: BDPM('62255584'),
            indications: [
                { id: 'angor', libelle: 'Traitement préventif des crises d\'angor (dont angor spontané et de Prinzmetal pour la forme à libération immédiate)', statut: 'amm', rcp: BDPM('63692245'), lignes: [ANGOR_NON_DHP] },
                { id: 'hta', libelle: 'Hypertension artérielle (formes LP)', statut: 'amm', lignes: [HTA_1] },
                Object.assign({}, FA_FREQ_HORS_AMM, {
                    note: 'Pas d\'indication de FA dans les RCP français du diltiazem oral.',
                    lignes: [FA_FREQ_ICA, ICA_EVITER_IC, ICA_EVITER_STOPP] })
            ]
        },
        'Verapamil': {
            rcp: BDPM('66814925'),
            indications: [
                { id: 'angor', libelle: 'Angor sous toutes ses formes', statut: 'amm', lignes: [ANGOR_NON_DHP] },
                { id: 'tsv', libelle: 'Traitement et prévention des tachycardies paroxystiques supraventriculaires', statut: 'amm', lignes: [] },
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: [HTA_1] },
                { id: 'post_idm', libelle: 'Prévention secondaire de l\'infarctus si bêtabloquant contre-indiqué ou mal toléré, sans insuffisance cardiaque', statut: 'amm', lignes: [] },
                { id: 'avf', libelle: 'Traitement prophylactique de l\'algie vasculaire de la face', statut: 'amm', lignes: [] },
                Object.assign({}, FA_FREQ_HORS_AMM, {
                    note: 'Le RCP vise les tachycardies paroxystiques supraventriculaires ; la fibrillation atriale n\'y est pas nommée.',
                    lignes: [FA_FREQ_ICA, ICA_EVITER_IC, ICA_EVITER_STOPP] })
            ]
        },
        // ============================================================ Lot 2b-1 — HTA (6.23)
        // ------------------------------------------------------------ Diurétiques
        'Hydrochlorothiazide': {
            rcp: BDPM('66153192'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: [HTA_1] },
                { id: 'oedemes', libelle: 'Œdèmes d\'origine cardiaque ou rénale ; œdèmes d\'origine hépatique, en association à un diurétique épargneur de potassium', statut: 'amm', lignes: [] }
            ]
        },
        'Indapamide': {
            rcp: BDPM('61631770'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle essentielle de l\'adulte', statut: 'amm', lignes: [HTA_1] }
            ]
        },
        'Cicletanine': {
            rcp: BDPM('64828545'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle de l\'adulte', statut: 'amm', note: 'La fiche HAS 2016 ne nomme pas la ciclétanine : pas de place publiée.', lignes: [] }
            ]
        },
        'Aldactazine': {
            rcp: BDPM('69724251'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', note: 'Association fixe d\'un thiazidique (classe de 1re intention, HAS p. 6) et de la spironolactone (4e médicament de l\'HTA résistante, HAS p. 9) : aucune place publiée pour l\'association elle-même.', lignes: [] },
                { id: 'oedemes', libelle: 'Œdèmes d\'origine rénale, cardiaque et hépatique', statut: 'amm', lignes: [] }
            ]
        },
        'Altizide': {
            rcp: BDPM('69724251'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle (Aldactazine, seule spécialité contenant l\'altizide)', statut: 'amm', note: 'Association fixe d\'un thiazidique (classe de 1re intention, HAS p. 6) et de la spironolactone (4e médicament de l\'HTA résistante, HAS p. 9) : aucune place publiée pour l\'association elle-même.', lignes: [] },
                { id: 'oedemes', libelle: 'Œdèmes d\'origine rénale, cardiaque et hépatique (Aldactazine)', statut: 'amm', lignes: [] }
            ]
        },
        'Amiloride': {
            rcp: BDPM('63371015'),
            indications: [
                { id: 'oedemes', libelle: 'Œdèmes d\'origine cardiaque, ascite et œdèmes des cirrhotiques — essentiellement en association à un thiazidique ou à un autre diurétique hypokaliémiant', statut: 'amm', lignes: [] },
                { id: 'hta', libelle: 'Hypertension artérielle : adjuvant prévenant la déplétion potassique sous thiazidique ou autre diurétique antihypertenseur au long cours', statut: 'amm', lignes: [] }
            ]
        },
        'Triamterene': {
            rcp: BDPM('63870751'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle en cas d\'échec d\'une monothérapie par diurétique à faible dose (Prestole : triamtérène + hydrochlorothiazide)', statut: 'amm',
                  note: 'Isobar (triamtérène + méthyclothiazide) : arrêt de commercialisation déclaré le 31/03/2020.',
                  lignes: [L(2, 'HTA essentielle', 'RCP', 'rubrique 4.1 (Prestole)', 'Après échec d\'une monothérapie par diurétique à faible dose.')] }
            ]
        },
        'Piretanide': {
            rcp: BDPM('62715965'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', note: 'Eurelix : arrêt de commercialisation déclaré le 30/01/2026.', lignes: [HTA_ANSE_IRC, HTA_ANSE_STOPP] }
            ]
        },
        // ------------------------------------------------------------ Inhibiteurs calciques dihydropyridiniques
        'Amlodipine': {
            rcp: BDPM('61939921'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: [HTA_1, START_HTA] },
                { id: 'angor', libelle: 'Angor chronique stable', statut: 'amm', lignes: [ANGOR_BB_ICA] },
                { id: 'angor_vasospastique', libelle: 'Angor vasospastique (de Prinzmetal)', statut: 'amm', lignes: [] }
            ]
        },
        'Lercanidipine': {
            rcp: BDPM('67143411'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle de l\'adulte', statut: 'amm', lignes: [HTA_1, START_HTA] }
            ]
        },
        'Felodipine': {
            rcp: BDPM('69149683'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: [HTA_1] },
                { id: 'angor', libelle: 'Angor stable', statut: 'amm', lignes: [ANGOR_BB_ICA] }
            ]
        },
        'Isradipine': {
            rcp: BDPM('65664910'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: [HTA_1] }
            ]
        },
        'Manidipine': {
            rcp: BDPM('60456948'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle essentielle légère à modérée', statut: 'amm', lignes: [HTA_1] }
            ]
        },
        'Nicardipine': {
            rcp: BDPM('65984700'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle (Loxen 20 mg, comprimé)', statut: 'amm', lignes: [HTA_1] }
            ]
        },
        'Nifedipine': {
            rcp: BDPM('61636187'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle (formes LP)', statut: 'amm', lignes: [HTA_1] },
                { id: 'angor', libelle: 'Traitement préventif de l\'angor stable, en association à un bêtabloquant (formes LP)', statut: 'amm', lignes: [ANGOR_BB_ICA] }
            ]
        },
        'Nitrendipine': {
            rcp: BDPM('68126062'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', note: 'Baypress n\'est plus commercialisé (fin 2017) ; RCP lu sur le générique (Nitrendipine Viatris).', lignes: [HTA_1] }
            ]
        },
        'Nimodipine': {
            rcp: BDPM('65726536'),
            indications: [
                { id: 'hsa', libelle: 'Prévention des déficits neurologiques ischémiques sévères consécutifs à une hémorragie sous-arachnoïdienne anévrismale', statut: 'amm', lignes: [] }
            ]
        },
        // ------------------------------------------------------------ IEC
        'Benazepril': {
            rcp: BDPM('66148697'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', note: 'Briem et Cibacène ne sont plus commercialisés ; RCP lu sur le générique (Bénazépril Arrow).', lignes: [HTA_1_SRAA] },
                { id: 'nephropathie', libelle: 'Ralentissement de l\'insuffisance rénale d\'une néphropathie glomérulaire avec HTA et protéinurie, clairance 30-60 mL/min (10 mg)', statut: 'amm', lignes: [NEPHRO_IEC] }
            ]
        },
        'Fosinopril': {
            rcp: BDPM('62518708'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: [HTA_1_SRAA] },
                { id: 'ic', libelle: 'Insuffisance cardiaque congestive', statut: 'amm', lignes: IEC_IC }
            ]
        },
        'Quinapril': {
            rcp: BDPM('62206135'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', note: 'Acuitel archivé le 27/04/2025, plus disponible.', lignes: [HTA_1_SRAA] },
                { id: 'ic', libelle: 'Insuffisance cardiaque congestive', statut: 'amm', lignes: IEC_IC }
            ]
        },
        'Trandolapril': {
            rcp: BDPM('68510337'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: [HTA_1_SRAA] },
                { id: 'post_idm', libelle: 'Prévention secondaire après infarctus avec dysfonction ventriculaire gauche (FE ≤ 35 %), avec ou sans signes d\'insuffisance cardiaque', statut: 'amm', lignes: [SCC_IEC, START_SCC_IEC] }
            ]
        },
        'Zofenopril': {
            rcp: BDPM('60780754'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle légère à modérée', statut: 'amm', lignes: [HTA_1_SRAA] },
                { id: 'idm_aigu', libelle: 'Infarctus du myocarde en phase aiguë, instauré dans les 24 premières heures, patient stable non thrombolysé', statut: 'amm', lignes: [] }
            ]
        },
        // ------------------------------------------------------------ ARA2
        'Irbesartan': {
            rcp: EMA('aprovel'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle essentielle de l\'adulte', statut: 'amm', lignes: [HTA_1_SRAA] },
                { id: 'nephropathie', libelle: 'Atteinte rénale de l\'hypertendu diabétique de type 2', statut: 'amm', lignes: [NEPHRO_ARA2] }
            ]
        },
        'Telmisartan': {
            rcp: EMA('micardis'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle essentielle de l\'adulte', statut: 'amm', lignes: [HTA_1_SRAA] },
                { id: 'prevention_cv', libelle: 'Réduction de la morbidité cardiovasculaire : maladie athérothrombotique connue, ou diabète de type 2 avec atteinte d\'organe cible', statut: 'amm', lignes: [] }
            ]
        },
        'Olmesartan': {
            rcp: BDPM('67258011'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle essentielle', statut: 'amm', lignes: [HTA_1_SRAA] }
            ]
        },
        // ------------------------------------------------------------ Bêtabloquants
        'Atenolol': {
            rcp: BDPM('66739636'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: HTA_BB },
                { id: 'angor', libelle: 'Prophylaxie des crises d\'angor', statut: 'amm', lignes: [ANGOR_BB_ICA] },
                { id: 'idm_aigu', libelle: 'Infarctus du myocarde aigu, en relais de la voie IV, avant la 12e heure', statut: 'amm', lignes: [] },
                FA_BB_AMM('Arythmies supraventriculaires, dont FA et flutter (réponse insuffisante ou contre-indication aux digitaliques) — contrôle de la fréquence'),
                { id: 'tv', libelle: 'Arythmies ventriculaires', statut: 'amm', lignes: [] }
            ]
        },
        'Atenolol + chlortalidone': {
            rcp: BDPM('62980497'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle en cas d\'échec d\'une monothérapie par diurétique ou par bêtabloquant', statut: 'amm',
                  lignes: [L(2, 'HTA essentielle', 'RCP', 'rubrique 4.1 (Ténorétic)', 'Association fixe, après échec d\'une monothérapie par diurétique ou par bêtabloquant.')] }
            ]
        },
        'Propranolol': {
            rcp: BDPM('63003440'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: HTA_BB },
                { id: 'angor', libelle: 'Angor', statut: 'amm', lignes: [ANGOR_BB_ICA] },
                { id: 'post_idm', libelle: 'Prévention de la récidive après infarctus du myocarde', statut: 'amm', lignes: [SCC_BB_POSTIDM, START_SCC_BB] },
                { id: 'rythme', libelle: 'Troubles du rythme supraventriculaires et ventriculaires', statut: 'amm', lignes: [FA_FREQ_BB_DIG, START_FA_BB] },
                { id: 'cmo', libelle: 'Cardiomyopathie obstructive', statut: 'amm', lignes: [] },
                { id: 'tremblement', libelle: 'Tremblement essentiel', statut: 'amm', lignes: [] },
                { id: 'migraine', libelle: 'Traitement de fond de la migraine', statut: 'amm', lignes: [] },
                { id: 'hyperthyroidie', libelle: 'Manifestations cardiovasculaires des hyperthyroïdies', statut: 'amm', lignes: [] },
                { id: 'htp', libelle: 'Prévention des hémorragies digestives de l\'hypertension portale', statut: 'amm', lignes: [] },
                { id: 'pheochromocytome', libelle: 'Phéochromocytome, en association à un alpha-bloquant', statut: 'amm', lignes: [] }
            ]
        },
        'Celiprolol': {
            rcp: BDPM('68220145'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: HTA_BB },
                { id: 'angor', libelle: 'Angor d\'effort', statut: 'amm', lignes: [ANGOR_BB_ICA] }
            ]
        },
        'Acebutolol': {
            rcp: BDPM('64000931'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: HTA_BB },
                { id: 'angor', libelle: 'Angor d\'effort', statut: 'amm', lignes: [ANGOR_BB_ICA] },
                FA_BB_AMM('Troubles du rythme supraventriculaires, dont la fibrillation auriculaire — contrôle de la fréquence'),
                { id: 'tv', libelle: 'Troubles du rythme ventriculaires', statut: 'amm', lignes: [] }
            ]
        },
        'Labetalol': {
            rcp: BDPM('65193337'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: HTA_BB }
            ]
        },
        'Nadolol': {
            rcp: BDPM('62092895'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: HTA_BB },
                { id: 'angor', libelle: 'Angor d\'effort', statut: 'amm', lignes: [ANGOR_BB_ICA] },
                { id: 'cmo', libelle: 'Cardiomyopathie obstructive', statut: 'amm', lignes: [] },
                FA_BB_AMM('Troubles du rythme supraventriculaires, dont la fibrillation auriculaire — contrôle de la fréquence'),
                { id: 'tv', libelle: 'Troubles du rythme ventriculaires', statut: 'amm', lignes: [] },
                { id: 'hyperthyroidie', libelle: 'Manifestations cardiovasculaires des hyperthyroïdies', statut: 'amm', lignes: [] }
            ]
        },
        'Pindolol': {
            rcp: BDPM('66057308'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: HTA_BB },
                { id: 'angor', libelle: 'Angor d\'effort', statut: 'amm', lignes: [ANGOR_BB_ICA] }
            ]
        },
        // ------------------------------------------------------------ Alpha-bloquants
        'Doxazosine': {
            rcp: BDPM('67970560'),
            indications: [
                { id: 'hta', libelle: 'Hypertension essentielle (Doxazosine Teva LP 4 mg)', statut: 'amm', note: 'Selon les génériques, la rubrique 4.1 ne retient que l\'hypertrophie bénigne de la prostate (Doxazosine Viatris LP, Doxazosine Substipharm LP).', lignes: [HTA_ALPHA] },
                { id: 'hbp', libelle: 'Symptômes de l\'hypertrophie bénigne de la prostate', statut: 'amm', lignes: [HBP_ALPHA] }
            ]
        },
        'Prazosine': {
            rcp: BDPM('69537839'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', note: 'Alpress LP : arrêt de commercialisation déclaré le 01/09/2025.', lignes: [HTA_ALPHA] }
            ]
        },
        'Urapidil': {
            rcp: BDPM('68140336'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle (Eupressyl LP 30 mg)', statut: 'amm', lignes: [HTA_ALPHA] }
            ]
        },
        'Terazosine': {
            rcp: BDPM('66297890'),
            indications: [
                { id: 'hbp', libelle: 'Manifestations fonctionnelles de l\'hypertrophie bénigne de la prostate chez l\'homme (chirurgie retardée, poussées évolutives)', statut: 'amm', lignes: [HBP_ALPHA] }
            ]
        },
        // ------------------------------------------------------------ Antihypertenseurs centraux
        'Clonidine': {
            rcp: BDPM('68678872'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: [HTA_CENTRAL] }
            ]
        },
        'Methyldopa': {
            rcp: BDPM('60578560'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle modérée ou sévère', statut: 'amm', lignes: [HTA_CENTRAL] }
            ]
        },
        'Moxonidine': {
            rcp: BDPM('60993898'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: [HTA_CENTRAL] }
            ]
        },
        'Rilmenidine': {
            rcp: BDPM('67541600'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: [HTA_CENTRAL] }
            ]
        },
        // ------------------------------------------------------------ Hypotension orthostatique
        'Midodrine': {
            rcp: BDPM('62232411'),
            indications: [
                { id: 'hypotension_orthostatique', libelle: 'Hypotension orthostatique sévère avec dysautonomie avérée, notamment des maladies neurologiques dégénératives (Parkinson, atrophie multisystématisée…)', statut: 'amm', lignes: [] }
            ]
        },

        // ------------------------------------------------ Antiagrégants (lot 2b-2, 6.34)
        'Acide acetylsalicylique': {
            rcp: BDPM('64755969'),
            indications: [
                { id: 'athero', libelle: 'Prévention des complications cardiovasculaires et cérébrovasculaires de l\'athérosclérose (pathologie artérielle ischémique confirmée)', statut: 'amm', lignes: [
                    L(1, SCC_CTX + ' (antécédent d\'infarctus ou de revascularisation)', SCC, 'p. 45', 'Aspirine à faible dose (75 à 100 mg/j) recommandée.'),
                    START_ATHERO_AAP ] },
                { id: 'pontage', libelle: 'Réduction de l\'occlusion des greffons après pontage aorto-coronaire', statut: 'amm', lignes: [] },
                { id: 'fa', libelle: 'Prévention des AVC dans la fibrillation auriculaire quand un AVK est contre-indiqué ou non indiqué', statut: 'amm', lignes: [AF_AAP_PAS_ALTERNATIVE, STOPP_AAP_FA] },
                { id: 'prevention_primaire', libelle: 'Prévention primaire des maladies cardiovasculaires', statut: 'hors_amm', lignes: [
                    EVITER('Prévention primaire', SS, 'p. 13', 'STOPP : aspirine en prévention primaire des maladies cardiovasculaires.') ] }
            ]
        },
        'Clopidogrel': {
            rcp: EMA('plavix'),
            indications: [
                { id: 'athero', libelle: 'Prévention secondaire de l\'athérothrombose : infarctus récent (moins de 35 jours), AVC ischémique (7 jours à 6 mois) ou artériopathie des membres inférieurs établie', statut: 'amm', lignes: [
                    L(1, 'Artériopathie des membres inférieurs ou antécédent d\'AVC ischémique / AIT', SCC, 'p. 45', 'Le clopidogrel pourrait être préféré à l\'aspirine.'),
                    START_ATHERO_AAP ] },
                { id: 'scc_intolerance_aspirine', libelle: 'Syndrome coronarien chronique, intolérance à l\'aspirine', statut: 'hors_amm', lignes: [
                    L(2, SCC_CTX, SCC, 'p. 45', 'Alternative à l\'aspirine en cas d\'intolérance (le guide la dit hors AMM).') ] },
                { id: 'sca', libelle: 'Syndrome coronarien aigu (avec ou sans sus-décalage de ST, avec ou sans stent), en association à l\'aspirine', statut: 'amm', lignes: [SCC_P2Y12_IDM] },
                { id: 'ait_avc_mineur', libelle: 'AIT à risque modéré à élevé ou AVC ischémique mineur, en association à l\'aspirine dans les 24 heures', statut: 'amm', lignes: [] },
                { id: 'fa', libelle: 'Fibrillation auriculaire, avec l\'aspirine, si un AVK est impossible et le risque hémorragique faible', statut: 'amm', lignes: [AF_AAP_PAS_ALTERNATIVE, STOPP_AAP_FA] }
            ]
        },
        'Prasugrel': {
            rcp: EMA('efient'),
            indications: [
                { id: 'sca', libelle: 'Syndrome coronarien aigu traité par angioplastie, en association à l\'aspirine', statut: 'amm', lignes: [
                    SCC_P2Y12_IDM,
                    EVITER('≥ 75 ans, < 60 kg ou antécédent d\'AVC', SCC, 'p. 46', 'Prasugrel déconseillé à 75 ans et plus, sous 60 kg ou après un AVC. RCP (4.2) : chez le sujet de 75 ans et plus, en général déconseillé ; s\'il est jugé nécessaire, dose d\'entretien de 5 mg.') ] }
            ]
        },
        'Ticagrelor': {
            rcp: EMA('brilique'),
            indications: [
                { id: 'sca', libelle: 'Syndrome coronarien aigu, en association à l\'aspirine (90 mg)', statut: 'amm', lignes: [SCC_P2Y12_IDM] },
                { id: 'post_idm', libelle: 'Antécédent d\'infarctus à haut risque d\'événement athérothrombotique, en association à l\'aspirine (60 mg)', statut: 'amm', lignes: [
                    L(2, SCC_CTX + ', risque ischémique élevé et risque hémorragique non élevé', SCC, 'p. 45', 'Un second antithrombotique associé à l\'aspirine doit être envisagé.') ] }
            ]
        },
        'Ticlopidine': {
            rcp: BDPM('66387722'),
            indications: [
                { id: 'avc', libelle: 'Prévention des complications thrombotiques artérielles après un premier AVC ischémique athéroscléreux', statut: 'amm', lignes: [EVITER('≥ 65 ans', SS, 'p. 12', 'STOPP : ticlopidine, dans tous les cas.')] },
                { id: 'aomi', libelle: 'Prévention des accidents ischémiques majeurs, notamment coronariens, de l\'artériopathie des membres inférieurs au stade de claudication', statut: 'amm', lignes: [EVITER('≥ 65 ans', SS, 'p. 12', 'STOPP : ticlopidine, dans tous les cas.')] },
                { id: 'fav', libelle: 'Prévention des thromboses itératives des abords artério-veineux d\'hémodialyse', statut: 'amm', lignes: [EVITER('≥ 65 ans', SS, 'p. 12', 'STOPP : ticlopidine, dans tous les cas.')] },
                { id: 'stent', libelle: 'Prévention de la thrombose subaiguë sur endoprothèse coronaire', statut: 'amm', lignes: [EVITER('≥ 65 ans', SS, 'p. 12', 'STOPP : ticlopidine, dans tous les cas.')] }
            ]
        },
        'Dipyridamole': {
            rcp: BDPM('60021216'),
            indications: [
                { id: 'prothese_valvulaire', libelle: 'Prévention des accidents thrombo-emboliques chez le porteur de prothèse valvulaire, en association aux anticoagulants oraux', statut: 'amm',
                  note: 'Aucune place publiée par les sources retenues.', lignes: [] }
            ]
        },

        // ------------------------------------------------ Hypolipémiants (lot 2b-2, 6.34)
        'Atorvastatine': {
            rcp: BDPM('67143532'),
            indications: [
                { id: 'hypercholesterolemie', libelle: 'Hypercholestérolémie primaire (dont familiale hétérozygote), dyslipidémie, familiale homozygote en complément', statut: 'amm', lignes: [ESC19_STATINE] },
                { id: 'prevention_primaire', libelle: 'Prévention d\'un premier événement cardiovasculaire chez l\'adulte à risque élevé', statut: 'amm', note: NOTE_STATINE_PRIMAIRE, lignes: [ESC19_SA_PRIM] },
                { id: 'prevention_secondaire', libelle: 'Prévention secondaire : maladie coronaire ou athérosclérose établie', statut: 'hors_amm',
                  note: 'Le RCP ne porte que la prévention d\'un premier événement ; START et la HAS retiennent une statine en prévention secondaire.', lignes: [SCC_STATINE, START_ATHERO_STATINE, ESC19_SA_SEC] }
            ]
        },
        'Rosuvastatine': {
            rcp: BDPM('63191743'),
            indications: [
                { id: 'hypercholesterolemie', libelle: 'Hypercholestérolémie pure (IIa) ou dyslipidémie mixte (IIb), familiale homozygote en complément', statut: 'amm', lignes: [ESC19_STATINE] },
                { id: 'prevention_primaire', libelle: 'Prévention des événements cardiovasculaires majeurs chez le patient à haut risque de premier événement', statut: 'amm', note: NOTE_STATINE_PRIMAIRE, lignes: [ESC19_SA_PRIM] },
                { id: 'prevention_secondaire', libelle: 'Prévention secondaire : maladie coronaire ou athérosclérose établie', statut: 'hors_amm',
                  note: 'Le RCP ne porte que la prévention d\'un premier événement ; START et la HAS retiennent une statine en prévention secondaire.', lignes: [SCC_STATINE, START_ATHERO_STATINE, ESC19_SA_SEC] }
            ]
        },
        'Simvastatine': {
            rcp: BDPM('67037301'),
            indications: [
                { id: 'hypercholesterolemie', libelle: 'Hypercholestérolémie primaire ou dyslipidémie mixte, familiale homozygote en complément', statut: 'amm', lignes: [ESC19_STATINE] },
                { id: 'prevention_cv', libelle: 'Réduction de la morbi-mortalité cardiovasculaire : pathologie cardiovasculaire athéroscléreuse avérée ou diabète', statut: 'amm', note: NOTE_STATINE_PRIMAIRE, lignes: [SCC_STATINE, START_ATHERO_STATINE, ESC19_SA_SEC] }
            ]
        },
        'Pravastatine': {
            rcp: BDPM('69511004'),
            indications: [
                { id: 'hypercholesterolemie', libelle: 'Hypercholestérolémie primaire ou dyslipidémie mixte', statut: 'amm', lignes: [ESC19_STATINE] },
                { id: 'prevention_primaire', libelle: 'Prévention primaire : hypercholestérolémie modérée ou sévère à risque élevé de premier événement', statut: 'amm', note: NOTE_STATINE_PRIMAIRE, lignes: [ESC19_SA_PRIM] },
                { id: 'prevention_secondaire', libelle: 'Prévention secondaire : antécédent d\'infarctus ou d\'angor instable', statut: 'amm', lignes: [SCC_STATINE, START_ATHERO_STATINE, ESC19_SA_SEC] },
                { id: 'transplantation', libelle: 'Hyperlipidémie post-transplantation sous immunosuppresseur', statut: 'amm', lignes: [] }
            ]
        },
        'Fluvastatine': {
            rcp: BDPM('60852004'),
            indications: [
                { id: 'hypercholesterolemie', libelle: 'Hypercholestérolémie primaire ou dyslipidémie mixte', statut: 'amm', lignes: [ESC19_STATINE] },
                { id: 'post_icp', libelle: 'Prévention secondaire des événements cardiaques majeurs après angioplastie coronaire', statut: 'amm', lignes: [SCC_STATINE, ESC19_SA_SEC] }
            ]
        },
        'Ezetimibe': {
            rcp: BDPM('60981789'),
            indications: [
                { id: 'hypercholesterolemie_association', libelle: 'Hypercholestérolémie primaire non contrôlée par une statine seule, en association à la statine', statut: 'amm', lignes: [
                    RCP_APRES_STATINE('rubrique 4.1 (Ezetrol)', 'En association, chez le patient non contrôlé par une statine seule.'), ESC19_EZE_AJOUT ] },
                { id: 'hypercholesterolemie_monotherapie', libelle: 'Hypercholestérolémie primaire, en monothérapie si une statine est inappropriée ou mal tolérée', statut: 'amm', lignes: [
                    RCP_APRES_STATINE('rubrique 4.1 (Ezetrol)', 'En monothérapie, quand une statine est inappropriée ou mal tolérée.'), ESC_NON_STATINE ],
                    note: 'ESC/EAS 2025 (p. 4369, texte) : bénéfice de l\'ézétimibe sans statine chez des personnes de 75 ans et plus sans maladie coronaire (EWTOPIA 75, essai ouvert).' },
                { id: 'post_sca', libelle: 'Réduction du risque cardiovasculaire après un syndrome coronarien aigu, avec une statine', statut: 'amm', lignes: [
                    L(2, SCC_CTX, SCC, 'p. 47', 'En association si les objectifs ne sont pas atteints sous statine à la dose maximale tolérée ; remboursé après un SCA récent (< 10 jours) non contrôlé sous statine.'), ESC_SCA_EZE ] },
                { id: 'hfho', libelle: 'Hypercholestérolémie familiale homozygote, avec une statine', statut: 'amm', lignes: [] },
                { id: 'sitosterolemie', libelle: 'Sitostérolémie familiale homozygote', statut: 'amm', lignes: [] }
            ]
        },
        'Alirocumab': {
            rcp: EMA('praluent'),
            indications: [
                { id: 'hypercholesterolemie', libelle: 'Hypercholestérolémie primaire ou dyslipidémie mixte : avec une statine si l\'objectif de LDL-c n\'est pas atteint à dose maximale tolérée, ou seul si statine intolérée ou contre-indiquée', statut: 'amm', lignes: [
                    RCP_APRES_STATINE('rubrique 4.1 (Praluent)', 'Après une statine à la dose maximale tolérée, ou en cas d\'intolérance ou de contre-indication aux statines.'), ESC_NON_STATINE, ESC19_PCSK9 ] },
                { id: 'mcv_etablie', libelle: 'Maladie cardiovasculaire athéroscléreuse établie : réduction du risque cardiovasculaire par la baisse du LDL-c', statut: 'amm', lignes: [
                    L(3, SCC_CTX, SCC, 'p. 47', 'Après statine et ézétimibe ; 3e intention, SCA récent (≤ 1 an) et LDL-c ≥ 0,7 g/L (conditions de prise en charge).'), ESC19_PCSK9 ] }
            ]
        },
        'Evolocumab': {
            rcp: EMA('repatha'),
            indications: [
                { id: 'hypercholesterolemie', libelle: 'Hypercholestérolémie primaire ou dyslipidémie mixte : avec une statine si l\'objectif de LDL-c n\'est pas atteint à dose maximale tolérée, ou seul si statine intolérée ou contre-indiquée', statut: 'amm', lignes: [
                    RCP_APRES_STATINE('rubrique 4.1 (Repatha)', 'Après une statine à la dose maximale tolérée, ou en cas d\'intolérance ou de contre-indication aux statines.'), ESC_NON_STATINE, ESC19_PCSK9 ] },
                { id: 'hfho', libelle: 'Hypercholestérolémie familiale homozygote, avec d\'autres hypolipémiants', statut: 'amm', lignes: [] },
                { id: 'mcv_etablie', libelle: 'Maladie cardiovasculaire athéroscléreuse établie ou à risque élevé : réduction du risque cardiovasculaire par la baisse du LDL-c', statut: 'amm', lignes: [
                    L(3, SCC_CTX, SCC, 'p. 47', 'Après statine et ézétimibe ; 3e intention, très haut risque cardiovasculaire et LDL-c ≥ 0,7 g/L (conditions de prise en charge).'), ESC19_PCSK9 ] }
            ]
        },
        'Inclisiran': {
            rcp: EMA('leqvio'),
            indications: [
                { id: 'hypercholesterolemie', libelle: 'Hypercholestérolémie primaire ou dyslipidémie mixte : avec une statine si l\'objectif de LDL-c n\'est pas atteint à dose maximale tolérée, ou seul si statine intolérée ou contre-indiquée', statut: 'amm', lignes: [
                    RCP_APRES_STATINE('rubrique 4.1 (Leqvio)', 'Après une statine à la dose maximale tolérée, ou en cas d\'intolérance ou de contre-indication aux statines.') ],
                    note: 'ESC/EAS 2025 : l\'inclisiran ne figure pas parmi les traitements non-statine au bénéfice cardiovasculaire démontré (Rec. Table 2, note c) ; « alternative possible » aux anticorps anti-PCSK9, essais de morbi-mortalité attendus en 2026-2027 (p. 4368, texte).' }
            ]
        },
        'Acide bempedoique': {
            rcp: EMA('nilemdo'),
            indications: [
                { id: 'hypercholesterolemie', libelle: 'Hypercholestérolémie primaire ou dyslipidémie mixte : avec une statine si l\'objectif de LDL-c n\'est pas atteint à dose maximale tolérée, ou seul / avec l\'ézétimibe si statine intolérée ou contre-indiquée', statut: 'amm', lignes: [
                    RCP_APRES_STATINE('rubrique 4.1 (Nilemdo)', 'Après une statine à la dose maximale tolérée, ou en cas d\'intolérance ou de contre-indication aux statines.'), ESC_BEMP_SANS_STATINE, ESC_BEMP_AJOUT ] },
                { id: 'mcv', libelle: 'Maladie cardiovasculaire athéroscléreuse avérée ou à risque élevé : réduction du risque cardiovasculaire', statut: 'amm', lignes: [
                    L(2, 'Maladie cardiovasculaire athéroscléreuse ou risque élevé', 'RCP', 'rubrique 4.1 (Nilemdo)', 'Avec une statine à la dose maximale tolérée (± ézétimibe), ou seul / avec l\'ézétimibe si statine intolérée ou contre-indiquée.'), ESC_BEMP_SANS_STATINE, ESC_BEMP_AJOUT ] }
            ]
        },
        'Fenofibrate': {
            rcp: BDPM('69612398'),
            indications: [
                { id: 'htg_severe', libelle: 'Hypertriglycéridémie sévère, avec ou sans HDL-c bas', statut: 'amm', lignes: [ESC19_FIB_PANCREATITE] },
                { id: 'mixte_sans_statine', libelle: 'Hyperlipidémie mixte quand une statine est contre-indiquée ou non tolérée', statut: 'amm', lignes: [
                    RCP_APRES_STATINE('rubrique 4.1 (Lipanthyl)', 'Seulement si une statine est contre-indiquée ou non tolérée.') ] },
                { id: 'mixte_avec_statine', libelle: 'Hyperlipidémie mixte à risque cardiovasculaire élevé, avec une statine, si TG et HDL-c restent mal contrôlés', statut: 'amm', lignes: [
                    RCP_APRES_STATINE('rubrique 4.1 (Lipanthyl)', 'En association, quand triglycérides et HDL-c restent mal contrôlés sous statine.'), ESC19_FIB_STATINE ] }
            ]
        },
        'Ciprofibrate': {
            rcp: BDPM('66475325'),
            indications: [
                { id: 'htg_severe', libelle: 'Hypertriglycéridémie sévère, avec ou sans HDL-c bas', statut: 'amm', note: NOTE_FIB_ESC19, lignes: [] },
                { id: 'mixte_sans_statine', libelle: 'Hyperlipidémie mixte quand une statine est contre-indiquée ou non tolérée', statut: 'amm', lignes: [
                    RCP_APRES_STATINE('rubrique 4.1 (Lipanor)', 'Seulement si une statine est contre-indiquée ou non tolérée.') ] }
            ]
        },
        'Bezafibrate': {
            rcp: BDPM('62119207'),
            indications: [
                { id: 'htg_severe', libelle: 'Hypertriglycéridémie sévère, avec ou sans HDL-c bas', statut: 'amm', note: NOTE_FIB_ESC19 + ' L\'association bézafibrate + statine, que l\'ESC/EAS 2019 envisage (p. 148, IIb), est « déconseillée » par le RCP de Befizal LP (rubrique 4.5 ; contre-indiquée avec la rosuvastatine 40 mg) : elle n\'est pas retenue comme indication.', lignes: [] },
                { id: 'mixte_sans_statine', libelle: 'Hyperlipidémie mixte quand une statine est contre-indiquée ou non tolérée', statut: 'amm', lignes: [
                    RCP_APRES_STATINE('rubrique 4.1 (Befizal LP)', 'Seulement si une statine est contre-indiquée ou non tolérée.') ] }
            ]
        },
        'Gemfibrozil': {
            rcp: BDPM('68696386'),
            indications: [
                { id: 'htg_severe', libelle: 'Hypertriglycéridémie sévère, avec ou sans HDL-c bas', statut: 'amm', note: NOTE_FIB_ESC19 + ' Gemfibrozil + statine : association à éviter (ESC/EAS 2019, § 8.1.4.6 p. 139 — risque de myopathie).', lignes: [] },
                { id: 'mixte_sans_statine', libelle: 'Hyperlipidémie mixte quand une statine est contre-indiquée ou non tolérée', statut: 'amm', lignes: [
                    RCP_APRES_STATINE('rubrique 4.1 (Lipur)', 'Seulement si une statine est contre-indiquée ou non tolérée.') ] },
                { id: 'hypercholesterolemie_sans_statine', libelle: 'Hypercholestérolémie primaire quand une statine est contre-indiquée ou non tolérée', statut: 'amm', lignes: [
                    RCP_APRES_STATINE('rubrique 4.1 (Lipur)', 'Seulement si une statine est contre-indiquée ou non tolérée.') ] },
                { id: 'prevention_primaire', libelle: 'Prévention primaire chez l\'homme à non-HDL cholestérol élevé', statut: 'amm', lignes: [] }
            ]
        },
        // ------------------------------------------------ Angor, vasodilatateurs, antiarythmique Ia, formes IV (lot 2b-3, 6.44)
        'Isosorbide': {
            rcp: BDPM('60172339'),
            indications: [
                { id: 'crise_angor', libelle: 'Traitement de la crise d\'angor et prévention à très court terme (dinitrate, pulvérisation sublinguale — Isocard)', statut: 'amm',
                  note: 'Les formes orales à libération prolongée (Langoran LP, Monicor LP) ne sont plus commercialisées.', lignes: [
                    L(1, SCC_CTX, SCC, 'p. 48', 'Une bouffée sous-linguale de dérivé nitré d\'action immédiate en cas de douleur, renouvelable après 5 minutes ; appeler le 15 si la douleur persiste 5 minutes après la deuxième dose.') ] },
                { id: 'iv', libelle: 'Voie IV : insuffisance ventriculaire gauche (notamment à la phase aiguë de l\'infarctus), œdème aigu du poumon cardiogénique, angor instable', statut: 'amm', rcp: BDPM('64766264'), lignes: [] }
            ]
        },
        'Naftidrofuryl': {
            rcp: BDPM('61621776'),
            indications: [
                { id: 'claudication', libelle: 'Traitement symptomatique de la claudication intermittente des artériopathies chroniques oblitérantes des membres inférieurs', statut: 'amm',
                  note: 'Aucune place publiée par les sources retenues.', lignes: [] }
            ]
        },
        'Pentoxifylline': {
            rcp: BDPM('68156358'),
            indications: [
                { id: 'claudication', libelle: 'Traitement symptomatique de la claudication intermittente de l\'artériopathie des membres inférieurs (stade 2)', statut: 'amm',
                  note: 'Aucune place publiée par les sources retenues. Spécialités en cours d\'arrêt de commercialisation (BDPM).', lignes: [] },
                { id: 'cognitif', libelle: 'Appoint symptomatique du déficit cognitif et neurosensoriel chronique du sujet âgé (hors maladie d\'Alzheimer et autres démences)', statut: 'amm',
                  note: 'Aucune place publiée par les sources retenues.', lignes: [] }
            ]
        },
        'Disopyramide': {
            rcp: BDPM('63063487'),
            indications: [
                { id: 'tv', libelle: 'Troubles du rythme ventriculaires documentés, symptomatiques et invalidants, sans altération de la fonction VG ni coronaropathie avérée', statut: 'amm', lignes: [] },
                { id: 'tsv', libelle: 'Prévention des récidives des tachycardies supraventriculaires documentées, sans altération de la fonction VG', statut: 'amm',
                  note: 'L\'ESC 2024 FA (Rec. Table 18) ne retient pas le disopyramide parmi les antiarythmiques au long cours.', lignes: [] },
                { id: 'dai', libelle: 'Prévention des chocs électriques chez certains porteurs de défibrillateur implantable', statut: 'amm', lignes: [] }
            ]
        },
        'Esmolol': {
            rcp: BDPM('61177887'),
            indications: [
                { id: 'tsv', libelle: 'Tachycardie supraventriculaire (hors pré-excitation) : contrôle rapide de la fréquence d\'une FA ou d\'un flutter en période péri-opératoire, tachycardie sinusale non compensatoire', statut: 'amm', lignes: [] },
                { id: 'perioperatoire', libelle: 'Traitement à court terme de la tachycardie et de l\'hypertension en période péri-opératoire', statut: 'amm', lignes: [] }
            ]
        },
        'Clevidipine': {
            rcp: BDPM('64628249'),
            indications: [
                { id: 'perioperatoire', libelle: 'Réduction rapide de la pression artérielle en période péri-opératoire', statut: 'amm', lignes: [] }
            ]
        },
        // ------------------------------------------------ Antithrombotiques hors FA, anémie, hématologie (lot 3, 6.54)
        'Enoxaparine': {
            rcp: BDPM('60782303'),
            indications: [
                { id: 'mtev', libelle: 'Traitement des TVP et de l\'embolie pulmonaire (hors EP relevant d\'une thrombolyse ou d\'une chirurgie)', statut: 'amm', lignes: [MTEV_INITIAL] },
                { id: 'mtev_cancer', libelle: 'Traitement prolongé de la TVP et de l\'EP et prévention des récidives chez le patient atteint d\'un cancer actif', statut: 'amm', lignes: [MTEV_CANCER] },
                { id: 'prophylaxie_chir', libelle: 'Prophylaxie de la MTEV en chirurgie à risque modéré et élevé', statut: 'amm', lignes: [], note: 'Aucune place publiée par les sources retenues.' },
                { id: 'prophylaxie_med', libelle: 'Prophylaxie de la MTEV chez le patient médical alité pour une affection aiguë, à risque accru', statut: 'amm', lignes: [], note: 'Aucune place publiée par les sources retenues.' },
                { id: 'sca', libelle: 'Syndrome coronarien aigu (angor instable, infarctus sans et avec sus-décalage du ST)', statut: 'amm', lignes: [] },
                { id: 'hemodialyse', libelle: 'Prévention de la coagulation du circuit extracorporel en hémodialyse', statut: 'amm', lignes: [] }
            ]
        },
        'Tinzaparine': {
            rcp: BDPM('63252648'),
            indications: [
                { id: 'mtev', libelle: 'Traitement des thromboses veineuses et de la maladie thromboembolique, dont TVP et embolie pulmonaire', statut: 'amm', lignes: [MTEV_INITIAL], note: 'RCP : clairance < 30 mL/min non recommandée (dose non établie), possible sous surveillance anti-Xa ; pas d\'accumulation observée au-dessus de 20 mL/min (4.2).' },
                { id: 'mtev_cancer', libelle: 'Traitement prolongé de la MTEV et prévention des récidives chez le patient atteint d\'un cancer actif', statut: 'amm', lignes: [MTEV_CANCER] }
            ]
        },
        'Dalteparine': {
            rcp: BDPM('66032251'),
            indications: [
                { id: 'prophylaxie_chir', libelle: 'Prophylaxie de la MTEV en chirurgie à risque modéré ou élevé et en chirurgie oncologique', statut: 'amm', lignes: [], note: 'Aucune place publiée par les sources retenues.' },
                { id: 'prophylaxie_med', libelle: 'Prophylaxie des TVP chez le patient alité pour une affection médicale aiguë (IC NYHA III-IV, insuffisance respiratoire aiguë, infection ou affection rhumatologique aiguë) avec un autre facteur de risque', statut: 'amm', lignes: [], note: 'Aucune place publiée par les sources retenues.' },
                { id: 'tvp', libelle: 'Traitement curatif des TVP constituées', statut: 'amm', rcp: BDPM('64905664'), lignes: [MTEV_INITIAL] },
                { id: 'mtev_cancer', libelle: 'Traitement prolongé de la MTEV symptomatique et prévention des récidives chez le patient atteint de cancer', statut: 'amm', rcp: BDPM('60521926'), lignes: [MTEV_CANCER] },
                { id: 'sca', libelle: 'Angor instable et infarctus sans onde Q à la phase aiguë, avec l\'aspirine', statut: 'amm', rcp: BDPM('64905664'), lignes: [] },
                { id: 'hemodialyse', libelle: 'Prévention de la coagulation du circuit extracorporel en hémodialyse', statut: 'amm', lignes: [] }
            ]
        },
        'Fondaparinux': {
            rcp: EMA('arixtra'),
            indications: [
                { id: 'mtev', libelle: 'Traitement des TVP et des EP aiguës de l\'adulte, hors instabilité hémodynamique, thrombolyse ou embolectomie (5, 7,5, 10 mg)', statut: 'amm', lignes: [MTEV_INITIAL] },
                { id: 'tvs', libelle: 'Thrombose veineuse superficielle spontanée aiguë symptomatique des membres inférieurs, sans TVP associée (2,5 mg)', statut: 'amm', lignes: [], note: 'La version courte des recommandations SPLF 2019 lue ne traite pas du traitement de la TVS : aucune place publiée par les sources retenues.' },
                { id: 'prophylaxie_chir', libelle: 'Prévention de la MTEV en chirurgie orthopédique majeure du membre inférieur et en chirurgie abdominale (2,5 mg)', statut: 'amm', lignes: [], note: 'Aucune place publiée par les sources retenues.' },
                { id: 'prophylaxie_med', libelle: 'Prévention de la MTEV chez le patient médical à haut risque, alité pour une affection aiguë (2,5 mg)', statut: 'amm', lignes: [], note: 'Aucune place publiée par les sources retenues.' },
                { id: 'sca', libelle: 'Angor instable, infarctus sans et avec sus-décalage du ST (2,5 mg)', statut: 'amm', lignes: [] }
            ]
        },
        'Heparine sodique': {
            rcp: BDPM('65822577'),
            indications: [
                { id: 'mtev', libelle: 'Traitement des TVP constituées et de l\'embolie pulmonaire, à la phase aiguë', statut: 'amm', lignes: [HNF_MTEV] },
                { id: 'sca', libelle: 'Infarctus du myocarde avec ou sans onde Q et angor instable, à la phase aiguë', statut: 'amm', lignes: [] },
                { id: 'embolie_arterielle', libelle: 'Prévention des accidents thromboemboliques artériels (cardiopathie emboligène, chirurgie vasculaire)', statut: 'amm', lignes: [] },
                { id: 'circuit', libelle: 'Prévention de la coagulation des circuits de circulation extracorporelle et d\'épuration extrarénale', statut: 'amm', lignes: [] }
            ]
        },
        'Cilostazol': {
            rcp: 'https://www.ema.europa.eu/fr/documents/referral/cilostazol-containing-medicines-article-31-referral-annex-iii-cilostazol_fr.pdf',
            indications: [
                { id: 'claudication', libelle: 'Claudication intermittente sans douleur de repos ni nécrose (Fontaine II) : allonger la distance de marche', statut: 'amm', lignes: [L(2, 'Claudication intermittente', 'RCP', 'rubrique 4.1 (RCP harmonisé, arbitrage EMA art. 31)', 'Traitement de seconde intention, quand la modification du mode de vie (arrêt du tabac, exercice supervisé) et les autres interventions n\'ont pas suffi ; réévaluer à 3 mois en vue d\'un arrêt (4.2).')] }
            ]
        },
        // ASE : RCP de l'EPAR (Aranesp, NeoRecormon, Mircera, Retacrit) ; Eprex est une AMM nationale.
        'Darbepoetine alfa': {
            rcp: EMA('aranesp'),
            indications: [
                { id: 'anemie_irc', libelle: 'Anémie symptomatique de l\'insuffisance rénale chronique', statut: 'amm', lignes: [ASE_KDIGO, ASE_START] },
                { id: 'anemie_chimio', libelle: 'Anémie symptomatique sous chimiothérapie d\'une pathologie maligne non myéloïde', statut: 'amm', lignes: [], note: ASE_AUTRES }
            ]
        },
        'Epoetine alfa': {
            rcp: BDPM('69791271'),
            indications: [
                { id: 'anemie_irc', libelle: 'Anémie symptomatique de l\'insuffisance rénale chronique (dialysé ; non dialysé si anémie sévère symptomatique)', statut: 'amm', lignes: [ASE_KDIGO, ASE_START] },
                { id: 'anemie_chimio', libelle: 'Anémie sous chimiothérapie (tumeur solide, lymphome, myélome) avec risque transfusionnel', statut: 'amm', lignes: [], note: ASE_AUTRES },
                { id: 'smd', libelle: 'Anémie symptomatique (Hb ≤ 10 g/dL) d\'un syndrome myélodysplasique primitif de risque faible ou intermédiaire 1, EPO sérique < 200 mUI/mL', statut: 'amm', lignes: [], note: ASE_AUTRES },
                { id: 'chirurgie', libelle: 'Chirurgie orthopédique majeure programmée (anémie modérée, sans carence martiale) ou programme de transfusion autologue', statut: 'amm', lignes: [], note: ASE_AUTRES }
            ]
        },
        'Epoetine beta': {
            rcp: EMA('neorecormon'),
            indications: [
                { id: 'anemie_irc', libelle: 'Anémie symptomatique de l\'insuffisance rénale chronique', statut: 'amm', lignes: [ASE_KDIGO, ASE_START] },
                { id: 'anemie_chimio', libelle: 'Anémie symptomatique sous chimiothérapie d\'une tumeur maligne non myéloïde', statut: 'amm', lignes: [], note: ASE_AUTRES },
                { id: 'chirurgie', libelle: 'Augmentation du volume des dons de sang autologue (programme de transfusion différée)', statut: 'amm', lignes: [], note: ASE_AUTRES }
            ]
        },
        'Epoetine zeta': {
            rcp: EMA('retacrit'),
            indications: [
                { id: 'anemie_irc', libelle: 'Anémie symptomatique de l\'insuffisance rénale chronique (dialysé ; non dialysé si anémie sévère symptomatique)', statut: 'amm', lignes: [ASE_KDIGO, ASE_START] },
                { id: 'anemie_chimio', libelle: 'Anémie sous chimiothérapie (tumeur solide, lymphome, myélome) avec risque transfusionnel', statut: 'amm', lignes: [], note: ASE_AUTRES },
                { id: 'smd', libelle: 'Anémie symptomatique (Hb ≤ 10 g/dL) d\'un syndrome myélodysplasique primitif de risque faible ou intermédiaire 1, EPO sérique < 200 mUI/mL', statut: 'amm', lignes: [], note: ASE_AUTRES },
                { id: 'chirurgie', libelle: 'Chirurgie orthopédique majeure programmée (anémie modérée, sans carence martiale) ou programme de transfusion autologue', statut: 'amm', lignes: [], note: ASE_AUTRES }
            ]
        },
        'Methoxy-polyethyleneglycol-epoetine beta': {
            rcp: EMA('mircera'),
            indications: [
                { id: 'anemie_irc', libelle: 'Anémie symptomatique de l\'insuffisance rénale chronique', statut: 'amm', lignes: [ASE_KDIGO, ASE_START] }
            ]
        },
        // Fer oral : RCP des spécialités de la base (Tardyferon, Fumafer, Ascofer).
        'Sulfate ferreux': {
            rcp: BDPM('68269288'),
            indications: [
                { id: 'carence_martiale', libelle: 'Traitement curatif de l\'anémie par carence martiale', statut: 'amm', lignes: [FER_ORAL], note: NOTE_FER_ORAL }
            ]
        },
        'Fumarate ferreux': {
            rcp: BDPM('64404201'),
            indications: [
                { id: 'carence_martiale', libelle: 'Anémie par carence martiale', statut: 'amm', lignes: [FER_ORAL], note: NOTE_FER_ORAL }
            ]
        },
        'Ascorbate ferreux': {
            rcp: BDPM('61521103'),
            indications: [
                { id: 'carence_martiale', libelle: 'Anémie par carence martiale', statut: 'amm', lignes: [FER_ORAL], note: NOTE_FER_ORAL }
            ]
        },
        'Acide folique': {
            rcp: BDPM('69630186'),
            indications: [
                { id: 'carence_folates', libelle: 'Anémie macrocytaire par carence en acide folique ; carence d\'apport (malnutrition, éthylisme) ; malabsorption intestinale chronique', statut: 'amm', lignes: [], note: 'Aucune place publiée par les sources retenues.' },
                { id: 'methotrexate', libelle: 'Prévention de la toxicité du méthotrexate à faible dose hebdomadaire', statut: 'hors_amm', lignes: [L(1, 'Sous méthotrexate', SS, 'p. 34', 'START : acide folique en association au méthotrexate (le carnet indique « 4 mg/j »).')], note: 'Absente de la rubrique 4.1 de Speciafoldine ; l\'acide folinique (Lederfoline) n\'a l\'AMM que pour le méthotrexate des leucémies et tumeurs malignes.' }
            ]
        },
        'Acide folinique': {
            rcp: BDPM('68549952'),
            indications: [
                { id: 'methotrexate_onco', libelle: 'Prévention et correction de la toxicité du méthotrexate dans le traitement des leucémies et tumeurs malignes', statut: 'amm', lignes: [] },
                { id: 'hematotoxicite', libelle: 'Hématotoxicité du triméthoprime, de la salazopyrine ou de la pyriméthamine au long cours ou à fortes doses', statut: 'amm', lignes: [] }
            ]
        },
        'Cyanocobalamine': {
            rcp: BDPM('65647512'),
            indications: [
                { id: 'carence_b12', libelle: 'Carence en vitamine B12 par défaut d\'absorption (maladie de Biermer, gastrectomie totale, résection iléale terminale, maladie d\'Imerslund)', statut: 'amm', lignes: [], note: 'Aucune place publiée par les sources retenues. RCP (4.2) : la voie injectable est réservée aux carences par malabsorption digestive, ou à la carence d\'apport quand la voie orale est impossible.' }
            ]
        },
        // ------------------------------------------------ Diabète (lot 4a, 6.65)
        'Metformine': {
            rcp: BDPM('61052830'),
            indications: [
                { id: 'dt2', libelle: 'Diabète de type 2 (en particulier avec surcharge pondérale), après échec du régime et de l\'activité physique : seule ou associée aux autres antidiabétiques ou à l\'insuline', statut: 'amm', lignes: [MET_DT2, MET_SA] }
            ]
        },
        'Canagliflozin': {
            rcp: EMA('invokana'),
            indications: [
                { id: 'dt2', libelle: 'Diabète de type 2 insuffisamment contrôlé : monothérapie si la metformine est inappropriée (intolérance, contre-indication), ou en association', statut: 'amm', lignes: [ISGLT2_DT2, ISGLT2_AGLP1_SA] }
            ]
        },
        'Ertugliflozin': {
            rcp: EMA('steglatro'),
            indications: [
                { id: 'dt2', libelle: 'Diabète de type 2 insuffisamment contrôlé : monothérapie si la metformine est inappropriée (intolérance, contre-indication), ou en association', statut: 'amm', lignes: [ISGLT2_DT2, ISGLT2_AGLP1_SA] }
            ]
        },
        'Dulaglutide': {
            rcp: EMA('trulicity'),
            indications: [
                { id: 'dt2', libelle: 'Diabète de type 2 insuffisamment contrôlé : monothérapie si la metformine est inappropriée (intolérance, contre-indication), ou en association', statut: 'amm', lignes: [AGLP1_DT2, ISGLT2_AGLP1_SA] }
            ]
        },
        'Liraglutide': {
            rcp: EMA('victoza'),
            indications: [
                { id: 'dt2', libelle: 'Diabète de type 2 insuffisamment contrôlé : monothérapie si la metformine est inappropriée (intolérance, contre-indication), ou en association', statut: 'amm', note: 'Victoza : arrêt de commercialisation annoncé au 31/12/2026 (Novo Nordisk, toute l\'Europe).', lignes: [AGLP1_DT2, ISGLT2_AGLP1_SA] }
            ]
        },
        'Semaglutide': {
            rcp: EMA('ozempic'),
            indications: [
                { id: 'dt2', libelle: 'Diabète de type 2 insuffisamment contrôlé : monothérapie si la metformine est inappropriée (intolérance, contre-indication), ou en association', statut: 'amm', note: 'Forme orale (Rybelsus) : même indication (RCP 4.1).', lignes: [AGLP1_DT2, ISGLT2_AGLP1_SA] },
                { id: 'poids', libelle: 'Contrôle du poids : IMC ≥ 30 kg/m², ou 27 à 30 kg/m² avec au moins une comorbidité liée au poids (Wegovy)', statut: 'amm', rcp: EMA('wegovy'), lignes: [], note: 'Aucune place publiée par les sources retenues.' }
            ]
        },
        'Tirzepatide': {
            rcp: EMA('mounjaro'),
            indications: [
                { id: 'dt2', libelle: 'Diabète de type 2 insuffisamment contrôlé : monothérapie si la metformine est inappropriée (intolérance, contre-indication), ou en association', statut: 'amm', note: 'Le tirzépatide (agoniste GIP/GLP-1) n\'est pas cité par la recommandation HAS 2024 : aucune place publiée par les sources retenues.', lignes: [] },
                { id: 'poids', libelle: 'Contrôle du poids : IMC ≥ 30 kg/m², ou 27 à 30 kg/m² avec au moins une comorbidité liée au poids', statut: 'amm', lignes: [], note: 'Aucune place publiée par les sources retenues.' }
            ]
        },
        'Alogliptine': {
            rcp: EMA('vipidia'),
            indications: [
                { id: 'dt2', libelle: 'Diabète de type 2 de l\'adulte, en association aux autres antidiabétiques, insuline comprise, quand ils ne suffisent pas (pas de monothérapie au RCP)', statut: 'amm', lignes: [IDPP4_DT2, IDPP4_SA] }
            ]
        },
        'Linagliptine': {
            rcp: EMA('trajenta'),
            indications: [
                { id: 'dt2', libelle: 'Diabète de type 2 de l\'adulte : monothérapie si la metformine n\'est pas tolérée ou est contre-indiquée en raison d\'une insuffisance rénale, ou en association, insuline comprise', statut: 'amm', lignes: [IDPP4_DT2, IDPP4_SA] }
            ]
        },
        'Saxagliptine': {
            rcp: EMA('onglyza'),
            indications: [
                { id: 'dt2', libelle: 'Diabète de type 2 de l\'adulte : monothérapie si la metformine est inappropriée (intolérance, contre-indication), ou en association aux autres antidiabétiques, insuline comprise', statut: 'amm', lignes: [IDPP4_DT2, IDPP4_SA] }
            ]
        },
        'Sitagliptine': {
            rcp: EMA('januvia'),
            indications: [
                { id: 'dt2', libelle: 'Diabète de type 2 de l\'adulte : monothérapie si la metformine est contre-indiquée ou mal tolérée ; bithérapie ou trithérapie orale (metformine, sulfamide, glitazone) ; association à l\'insuline', statut: 'amm', lignes: [IDPP4_DT2, IDPP4_SA] }
            ]
        },
        'Vildagliptine': {
            rcp: EMA('galvus'),
            indications: [
                { id: 'dt2', libelle: 'Diabète de type 2 de l\'adulte : monothérapie si la metformine est inappropriée (intolérance, contre-indication), ou en association aux autres antidiabétiques, insuline comprise', statut: 'amm', lignes: [IDPP4_DT2, IDPP4_SA] }
            ]
        },
        'Glibenclamide': {
            rcp: BDPM('64823509'),
            indications: [
                { id: 'dt2', libelle: 'Diabète de type 2 de l\'adulte, quand le régime, l\'exercice physique et la réduction pondérale ne suffisent pas', statut: 'amm', lignes: [SU_DT2, SU_LONG_STOPP()] }
            ]
        },
        'Gliclazide': {
            rcp: BDPM('68831670'),
            indications: [
                { id: 'dt2', libelle: 'Diabète de type 2 de l\'adulte, quand le régime, l\'exercice physique et la réduction pondérale ne suffisent pas', statut: 'amm', note: 'La ligne « éviter » vise la forme à libération prolongée (Diamicron LP, la plus prescrite) ; le gliclazide à libération immédiate relève de la précaution générale des sulfamides chez le sujet âgé (HAS 2024, R.102).', lignes: [SU_DT2, SU_LONG_STOPP('forme à libération prolongée')] }
            ]
        },
        'Glimepiride': {
            rcp: BDPM('69506459'),
            indications: [
                { id: 'dt2', libelle: 'Diabète de type 2 de l\'adulte, quand le régime, l\'exercice physique et la réduction pondérale ne suffisent pas', statut: 'amm', note: NOTE_SU_SA, lignes: [SU_DT2] }
            ]
        },
        'Repaglinide': {
            rcp: EMA('novonorm'),
            indications: [
                { id: 'dt2', libelle: 'Diabète de type 2 de l\'adulte quand le régime, l\'exercice et la réduction pondérale ne suffisent plus ; aussi en association avec la metformine', statut: 'amm', lignes: [REPA_DT2] }
            ]
        },
        'Acarbose': {
            rcp: BDPM('63951114'),
            indications: [
                { id: 'dt2', libelle: 'Diabète de type 2, en complément du régime, en monothérapie ou en association aux autres antidiabétiques', statut: 'amm', lignes: [ACARB_DT2] }
            ]
        },
        'Insuline glargine': {
            rcp: EMA('lantus'),
            indications: [
                { id: 'diabete', libelle: 'Diabète nécessitant une insulinothérapie (type 1 ou type 2)', statut: 'amm', note: NOTE_INS_DT1, lignes: [INS_BASALE, INS_SA] }
            ]
        },
        'Insuline degludec': {
            rcp: EMA('tresiba'),
            indications: [
                { id: 'diabete', libelle: 'Diabète nécessitant une insulinothérapie (type 1 ou type 2)', statut: 'amm', note: NOTE_INS_DT1, lignes: [INS_BASALE, INS_SA] }
            ]
        },
        'Insuline detemir': {
            rcp: EMA('levemir'),
            indications: [
                { id: 'diabete', libelle: 'Diabète nécessitant une insulinothérapie (type 1 ou type 2)', statut: 'amm', note: NOTE_INS_DT1 + ' Levemir : arrêt de commercialisation de toute la gamme annoncé au 31/12/2026.', lignes: [INS_BASALE, INS_SA] }
            ]
        },
        'Insuline humaine': {
            rcp: BDPM('62619550'),
            indications: [
                { id: 'diabete', libelle: 'Diabète nécessitant une insulinothérapie (type 1 ou type 2)', statut: 'amm', note: NOTE_INS_DT1 + ' Insuline humaine rapide (Umuline Rapide, Actrapid) : intensification prandiale (HAS 2024, R.88) ; la ligne retenue est celle de l\'insuline intermédiaire (NPH : Umuline NPH, Insulatard).', lignes: [INS_BASALE, INS_SA] }
            ]
        },
        'Insuline aspart': {
            rcp: EMA('novorapid'),
            indications: [
                { id: 'diabete', libelle: 'Diabète nécessitant une insulinothérapie (type 1 ou type 2)', statut: 'amm', note: NOTE_INS_DT1, lignes: [INS_PRANDIALE, INS_SA] }
            ]
        },
        'Insuline lispro': {
            rcp: EMA('humalog'),
            indications: [
                { id: 'diabete', libelle: 'Diabète nécessitant une insulinothérapie (type 1 ou type 2)', statut: 'amm', note: NOTE_INS_DT1, lignes: [INS_PRANDIALE, INS_SA] }
            ]
        },
        'Insuline glulisine': {
            rcp: EMA('apidra'),
            indications: [
                { id: 'diabete', libelle: 'Diabète nécessitant une insulinothérapie (type 1 ou type 2)', statut: 'amm', note: NOTE_INS_DT1, lignes: [INS_PRANDIALE, INS_SA] }
            ]
        },
        // ------------------------------------------------ Thyroïde, corticoïdes, endocrinologie (lot 4b, 6.75)
        'Levothyroxine': {
            rcp: BDPM('68416845'),
            indications: [
                { id: 'hypothyroidie', libelle: 'Hypothyroïdies', statut: 'amm', lignes: [LT4_1, LT4_SA] },
                { id: 'hypothyroidie_fruste', libelle: 'Hypothyroïdie fruste (TSH élevée, T4L normale) — comprise dans « hypothyroïdies » au RCP', statut: 'amm', note: 'HAS 2022 (§ 6.1 p. 17) : traitement à envisager si TSH entre 4 et 10 mUI/L, recommandé au-delà de 10 en population générale ; après 65 ans, au cas par cas entre 10 et 20 (§ 9.2 p. 22).', lignes: [LT4_FRUSTE_STOPP] },
                { id: 'freinage_tsh', libelle: 'Circonstances, associées ou non à une hypothyroïdie, où il est nécessaire de freiner la TSH', statut: 'amm', note: 'Aucune place publiée par les sources retenues.', lignes: [] }
            ]
        },
        'Liothyronine': {
            rcp: 'https://ansm.sante.fr/uploads/2025/09/26/20250926-arret-commercialisation-cynomel-lettre-aux-pds.pdf',
            indications: [
                { id: 'conversion', libelle: 'Hypothyroïdie avec défaut, confirmé ou suspecté, de conversion de T4 en T3, généralement en association à la lévothyroxine', statut: 'amm', note: 'Cynomel arrêté le 31/10/2025 ; Thybon 20 Henning (20 µg) importé à titre dérogatoire, indications de son AMM allemande (lettre ANSM du 26/09/2025).', lignes: [LT3_EXCEPT] },
                { id: 'transitoire', libelle: 'Traitement transitoire de l\'hypothyroïdie pendant un examen diagnostique ou la préparation d\'une irathérapie du carcinome thyroïdien ; test de freinage thyroïdien', statut: 'amm', note: 'Aucune place publiée par les sources retenues.', lignes: [] }
            ]
        },
        'Liotrix': {
            rcp: BDPM('69081937'),
            indications: [
                { id: 'hypothyroidie', libelle: 'Hypothyroïdies d\'origine centrale ou périphérique', statut: 'amm', lignes: [LT3_EXCEPT] },
                { id: 'freinage_tsh', libelle: 'Freinage de la TSH, à l\'exclusion des cancers différenciés de la thyroïde', statut: 'amm', note: 'Aucune place publiée par les sources retenues.', lignes: [] }
            ]
        },
        'Tiratricol': {
            rcp: 'https://agence-prd.ansm.sante.fr/php/ecodex/rcp/R0206701.htm',
            indications: [
                { id: 'freinage_tsh', libelle: 'Freinage de la sécrétion de TSH, en particulier syndromes de résistance aux hormones thyroïdiennes et cancers thyroïdiens différenciés', statut: 'amm', note: 'Aucune place publiée par les sources retenues.', lignes: [] }
            ]
        },
        'Carbimazole': {
            rcp: BDPM('61451683'),
            indications: [
                { id: 'hyperthyroidie', libelle: 'Hyperthyroïdies', statut: 'amm', note: NOTE_HYPER_SA, lignes: [ATS_1] }
            ]
        },
        'Thiamazole': {
            rcp: BDPM('69969425'),
            indications: [
                { id: 'hyperthyroidie', libelle: 'Hyperthyroïdie : traitement médical, préparation à la chirurgie ou à l\'iode radioactif, traitement intermédiaire après iode radioactif', statut: 'amm', note: NOTE_HYPER_SA, lignes: [ATS_1] },
                { id: 'prophylaxie_iode', libelle: 'Prévention chez l\'hyperthyroïdien subclinique (adénome autonome, antécédent d\'hyperthyroïdie) exposé à l\'iode (produit de contraste)', statut: 'amm', note: 'Aucune place publiée par les sources retenues.', lignes: [] }
            ]
        },
        'Propylthiouracile': {
            rcp: BDPM('61397883'),
            indications: [
                { id: 'hyperthyroidie', libelle: 'Hyperthyroïdies', statut: 'amm', lignes: [PTU_2] }
            ]
        },
        'Prednisone': {
            rcp: BDPM('62390849'),
            indications: CORTICO_ORAL('Cortancyl')
        },
        'Prednisolone': {
            rcp: BDPM('63226984'),
            indications: CORTICO_ORAL('Solupred')
        },
        'Methylprednisolone': {
            rcp: BDPM('64639548'),
            indications: CORTICO_ORAL('Medrol')
        },
        'Betamethasone': {
            rcp: BDPM('66171354'),
            indications: CORTICO_ORAL('Célestène')
        },
        'Dexamethasone': {
            rcp: BDPM('62817482'),
            indications: CORTICO_ORAL('Dectancyl', [
                { id: 'hcs', libelle: 'Hyperplasie congénitale des surrénales, en cas d\'échec de l\'hydrocortisone', statut: 'amm', lignes: [L(2, 'Hyperplasie congénitale des surrénales', 'RCP', 'rubrique 4.1 (Dectancyl)', 'Après échec de l\'hydrocortisone.')] }
            ])
        },
        'Hydrocortisone': {
            rcp: BDPM('64124103'),
            indications: [
                { id: 'insuffisance_surrenale', libelle: 'Traitement glucocorticoïde de substitution de l\'insuffisance surrénale (primitive, hypophysaire) et de l\'hyperplasie congénitale des surrénales', statut: 'amm', note: 'Aucune place publiée par les sources retenues ; l\'avis HAS de 2024 sur l\'hydrocortisone injectable ne parle de 1re intention que pour l\'insuffisance surrénale aiguë (CT-20590, p. 7).', lignes: [] }
            ]
        },
        'Triamcinolone': {
            rcp: BDPM('65061047'),
            indications: [
                { id: 'rhinite', libelle: 'Rhinite allergique saisonnière (voie intramusculaire), après échec des autres traitements', statut: 'amm', lignes: [L(2, 'Rhinite allergique saisonnière', 'RCP', 'rubrique 4.1 (Kenacort retard)', 'Après échec des autres traitements ; forme retard, non indiquée dans les situations aiguës.')] },
                { id: 'intra_articulaire', libelle: 'Injections intra-articulaires : arthrites inflammatoires, arthrose en poussée', statut: 'amm', note: 'Aucune place publiée par les sources retenues. STOPP (p. 17) admet les injections intra-articulaires dans l\'arthrose, où il déconseille la voie orale.', lignes: [] },
                { id: 'cheloides', libelle: 'Injections intralésionnelles : cicatrices chéloïdes', statut: 'amm', lignes: [] }
            ]
        },
        'Bromocriptine': {
            rcp: BDPM('63369053'),
            indications: [
                { id: 'hyperprolactinemie', libelle: 'Conséquences cliniques de l\'hyperprolactinémie ; prolactinomes (traitement de fond, préparation ou échec de la chirurgie)', statut: 'amm', lignes: [] },
                { id: 'parkinson', libelle: 'Maladie de Parkinson, seule ou associée à la lévodopa', statut: 'amm', lignes: [] }
            ]
        },
        'Cinacalcet': {
            rcp: 'https://www.ema.europa.eu/fr/documents/overview/mimpara-epar-summary-public_fr.pdf',
            indications: [
                { id: 'hpt_secondaire', libelle: 'Hyperparathyroïdie secondaire de l\'insuffisant rénal dialysé', statut: 'amm', note: 'Indications lues dans le résumé EPAR de Mimpara (la notice complète n\'a pas pu être relue). Aucune place publiée par les sources retenues.', lignes: [] },
                { id: 'hypercalcemie', libelle: 'Hypercalcémie du carcinome parathyroïdien ou de l\'hyperparathyroïdie primaire quand l\'exérèse des parathyroïdes n\'est pas possible', statut: 'amm', lignes: [] }
            ]
        },
        'Testosterone': {
            rcp: BDPM('68178899'),
            indications: [
                { id: 'hypogonadisme', libelle: 'Traitement substitutif des hypogonadismes masculins, quand le déficit en testostérone est confirmé cliniquement et biologiquement', statut: 'amm', note: 'Libellé relu au RCP d\'Androtardyl (énantate) ; aucune place publiée par les sources retenues.', lignes: [] }
            ]
        },
        'Estradiol': {
            rcp: BDPM('65421374'),
            indications: [
                { id: 'climatere', libelle: 'Traitement hormonal des symptômes du déficit en estrogènes chez la femme ménopausée', statut: 'amm', note: 'Ne pas débuter un THM plus de 10 ans après la ménopause (CNGOF, cité par la HAS 2025 p. 18) ; RCP : expérience limitée après 65 ans. STOPP (p. 15) : antécédent de cancer du sein ou de MTEV, artériopathie — terrain jugé par l\'analyse.', lignes: [THM_CLIMAT] },
                { id: 'osteoporose', libelle: 'Prévention de l\'ostéoporose post-ménopausique chez la femme à risque accru de fracture, intolérante ou en contre-indication aux autres traitements', statut: 'amm', lignes: [THM_OSTEO] }
            ]
        },
        // ------------------------------------------------ Goutte, rhumatologie, AINS, myorelaxants (lot 5a, 6.85)
        'Colchicine': {
            rcp: BDPM('68066715'),
            indications: [
                { id: 'acces_goutte', libelle: 'Accès aigu de goutte', statut: 'amm', note: 'RCP : extrême prudence chez le sujet âgé, posologie réduite en cas d\'insuffisance rénale (0,5 mg un jour sur deux si modérée) ; STOPP p. 24 : DFG < 10 mL/min.', lignes: [GOUTTE_CRISE] },
                { id: 'prophylaxie_instauration', libelle: 'Prophylaxie des accès goutteux à l\'instauration du traitement hypo-uricémiant', statut: 'amm', lignes: [
                    L(1, 'Instauration d\'un hypo-uricémiant', ACR, 'PICO 9 (forte)', 'Prophylaxie anti-inflammatoire concomitante (colchicine, AINS ou prednisone/prednisolone) recommandée, poursuivie 3 à 6 mois plutôt que moins de 3 mois.')] },
                { id: 'fond_sans_ixo', libelle: 'Prophylaxie au long cours chez le goutteux chronique, sans hypo-uricémiant', statut: 'amm', lignes: [
                    EVITER(SA + ' — plus de 3 mois, sans inhibiteur de la xanthine oxydase', SS, 'p. 17', 'STOPP : colchicine en traitement de fond d\'une goutte plus de 3 mois, sauf contre-indication à un inhibiteur de la xanthine oxydase (allopurinol).')] },
                { id: 'microcristallin_autre', libelle: 'Autres accès microcristallins : chondrocalcinose, rhumatisme à hydroxyapatite', statut: 'amm', lignes: [] },
                { id: 'maladie_periodique', libelle: 'Maladie périodique (fièvre méditerranéenne familiale)', statut: 'amm', lignes: [] },
                { id: 'behcet', libelle: 'Maladie de Behçet', statut: 'amm', lignes: [] },
                { id: 'pericardite', libelle: 'Péricardite aiguë idiopathique (premier épisode ou récidive), en association aux AINS ou corticoïdes', statut: 'amm', lignes: [] }
            ]
        },
        'Allopurinol': {
            rcp: BDPM('64148136'),
            indications: [
                { id: 'goutte', libelle: 'Goutte : goutte tophacée, crises récidivantes, arthropathie uratique, y compris avec lithiase ou insuffisance rénale', statut: 'amm',
                  note: 'ACR 2020 : hypo-uricémiant fortement recommandé si tophus, atteinte radiographique ou au moins 2 crises par an (PICO 1-3) ; pas après une première crise isolée, sauf MRC de stade ≥ 3, uricémie > 9 mg/dL ou lithiase (PICO 5).', lignes: [GOUTTE_IXO_1, START_GOUTTE] },
                { id: 'hyperuricemie', libelle: 'Hyperuricémies symptomatiques primitives ou secondaires (hémopathies, néphropathies, iatrogènes)', statut: 'amm', note: 'Hyperuricémie asymptomatique (sans crise ni tophus) : ACR 2020 déconseille tout hypo-uricémiant (PICO 57, conditionnelle).', lignes: [] },
                { id: 'lithiase', libelle: 'Hyperuricuries, traitement et prévention de la lithiase urique ; prévention des récidives de lithiase calcique chez l\'hyperuricémique ou l\'hyperuricurique', statut: 'amm', lignes: [] }
            ]
        },
        'Febuxostat': {
            rcp: EMA('adenuric'),
            indications: [
                { id: 'goutte', libelle: 'Hyperuricémie chronique avec dépôts d\'urate (tophus, arthrite goutteuse actuelle ou passée)', statut: 'amm',
                  note: 'RCP (4.4) et ACR 2020 (PICO 22) : maladie cardiovasculaire sévère préexistante — prudence ; passer à un autre hypo-uricémiant si possible (CARES).', lignes: [
                    L(2, 'Goutte : traitement hypo-uricémiant', ACR, 'PICO 10, 24', 'Allopurinol préféré en 1re intention (forte) ; en cas d\'échec du premier inhibiteur de la xanthine oxydase, passer à l\'autre plutôt qu\'ajouter un uricosurique (conditionnelle).')] },
                { id: 'lyse_tumorale', libelle: 'Prévention et traitement de l\'hyperuricémie sous chimiothérapie des hémopathies malignes (120 mg)', statut: 'amm', lignes: [] }
            ]
        },
        'Benzbromarone': {
            rcp: 'https://ansm.sante.fr/tableau-acces-derogatoire/desuric',
            indications: [
                { id: 'goutte_severe', libelle: 'Renouvellement de traitement : goutte sévère, récidivante à court terme ou tophacée, en cas d\'inefficacité ou de contre-indication à l\'allopurinol, au probénécide et au fébuxostat', statut: 'aac', source_statut: 'ANSM_AAC_DESURIC', lignes: [
                    L(3, 'Goutte sévère', 'ANSM_AAC_DESURIC', 'critères d\'octroi', 'Après l\'allopurinol et le fébuxostat (inefficacité ou contre-indication) ; renouvellement de traitement seulement.')] }
            ]
        },
        'Methotrexate': {
            rcp: BDPM('67791835'),
            indications: [
                { id: 'pr', libelle: 'Polyarthrite rhumatoïde active de l\'adulte', statut: 'amm', note: 'START p. 34 : acide folique sous méthotrexate. STOPP p. 24 : DFG < 30 mL/min.', lignes: [
                    L(1, 'Polyarthrite rhumatoïde', PR22, 'tableau 2, rec. 4 (1a, A)', 'Le méthotrexate doit faire partie de la première stratégie thérapeutique ; corticoïde de courte durée à l\'instauration, arrêté dès que possible (rec. 6).')] },
                { id: 'psoriasis', libelle: 'Psoriasis sévère invalidant ne répondant pas à la photothérapie, à la PUVAthérapie ou aux rétinoïdes ; rhumatisme psoriasique sévère de l\'adulte', statut: 'amm', lignes: [
                    L(2, 'Psoriasis sévère', 'RCP', 'rubrique 4.1 (Imeth)', 'Après échec de la photothérapie, de la PUVAthérapie ou des rétinoïdes.')] },
                { id: 'lal', libelle: 'Traitement d\'entretien des leucémies aiguës lymphoblastiques', statut: 'amm', precision: { mtx_schema: 'haute' }, lignes: [] }
            ]
        },
        'Leflunomide': {
            rcp: EMA('arava'),
            indications: [
                { id: 'pr', libelle: 'Polyarthrite rhumatoïde active, traitement de fond', statut: 'amm', lignes: [
                    L(1, 'Polyarthrite rhumatoïde, méthotrexate contre-indiqué ou intolérance précoce', PR22, 'tableau 2, rec. 5 (1a, A)', 'Léflunomide ou sulfasalazine dans la première stratégie quand le méthotrexate est impossible ; en cas d\'échec de la première stratégie sans facteur de mauvais pronostic, un autre csDMARD peut être envisagé (rec. 7, D).')] },
                { id: 'rhumatisme_psoriasique', libelle: 'Rhumatisme psoriasique actif', statut: 'amm', lignes: [] }
            ]
        },
        'Hydroxychloroquine': {
            rcp: BDPM('67767535'),
            indications: [
                { id: 'pr', libelle: 'Traitement symptomatique d\'action lente de la polyarthrite rhumatoïde', statut: 'amm', lignes: [
                    L(null, 'Polyarthrite rhumatoïde débutante peu active, sans facteur de mauvais pronostic', PR22, 'texte des rec. 4-5', 'Peut être utilisée dans la forme débutante peu active ; ne remplace pas le méthotrexate et ne vise pas à freiner la progression structurale.')] },
                { id: 'lupus_systemique', libelle: 'Traitement d\'appoint ou prévention des rechutes des lupus systémiques', statut: 'amm', lignes: [
                    L(1, 'Lupus systémique', LUP23, 'tableau 1 p. 17, rec. 1 (1b, A)', 'Recommandée chez tous les patients sauf contre-indication ; dose cible 5 mg/kg de poids réel par jour, individualisée selon le risque de poussée et de toxicité rétinienne (2b, B).')] },
                { id: 'lupus_cutane', libelle: 'Lupus érythémateux discoïde ou subaigu', statut: 'amm', lignes: [] },
                { id: 'lucite', libelle: 'Prévention des lucites', statut: 'amm', lignes: [] }
            ]
        },
        'Chloroquine': {
            rcp: BDPM('65130778'),
            indications: [
                { id: 'paludisme', libelle: 'Traitement curatif et préventif du paludisme (selon les recommandations sur les chimiorésistances)', statut: 'amm', lignes: [] },
                { id: 'pr', libelle: 'Traitement symptomatique d\'action lente de la polyarthrite rhumatoïde', statut: 'amm', note: 'Aucune place publiée par les sources retenues (EULAR 2022 ne cite que l\'hydroxychloroquine).', lignes: [] },
                { id: 'lupus', libelle: 'Lupus érythémateux discoïde, subaigu ; appoint ou prévention des rechutes des lupus systémiques', statut: 'amm', note: 'EULAR 2023 recommande l\'hydroxychloroquine, pas la chloroquine.', lignes: [] },
                { id: 'lucite', libelle: 'Prévention des lucites', statut: 'amm', lignes: [] }
            ]
        },
        'Diclofenac': {
            rcp: BDPM('62431527'),
            indications: AINS_RCP('Voltarène', [AINS_MICROCRIST, AINS_ABARTICULAIRE,
                { id: 'dysmenorrhee', libelle: 'Dysménorrhée primaire après bilan étiologique', statut: 'amm', lignes: [] }])
        },
        'Ibuprofene': {
            rcp: BDPM('65573720'),
            indications: AINS_RCP('Brufen 400', [AINS_MICROCRIST, AINS_ABARTICULAIRE,
                { id: 'douleur_fievre', libelle: 'Affections douloureuses d\'intensité légère à modérée, états fébriles', statut: 'amm', lignes: [] },
                { id: 'dysmenorrhee', libelle: 'Dysménorrhée après recherche étiologique', statut: 'amm', lignes: [] }])
        },
        'Ketoprofene': {
            rcp: BDPM('61165486'),
            indications: AINS_RCP('Bi-Profénid LP', [AINS_MICROCRIST, AINS_ABARTICULAIRE,
                { id: 'post_traumatique', libelle: 'Affections aiguës post-traumatiques bénignes de l\'appareil locomoteur', statut: 'amm', lignes: [] }])
        },
        'Naproxene': {
            rcp: BDPM('63738842'),
            indications: AINS_RCP('Apranax', [AINS_ABARTICULAIRE,
                { id: 'stomatologie', libelle: 'Douleur des manifestations inflammatoires en stomatologie (courte durée)', statut: 'amm', lignes: [] },
                { id: 'dysmenorrhee', libelle: 'Dysménorrhée après recherche étiologique', statut: 'amm', lignes: [] }])
        },
        'Indometacine': {
            rcp: BDPM('66664685'),
            indications: AINS_RCP('Indocid', [AINS_MICROCRIST, AINS_ABARTICULAIRE])
        },
        'Acide tiaprofenique': {
            rcp: BDPM('61184134'),
            indications: AINS_RCP('Surgam', [
                { id: 'lombalgie', libelle: 'Lombalgies, affections aiguës post-traumatiques bénignes de l\'appareil locomoteur (courte durée)', statut: 'amm', lignes: [] },
                { id: 'orl_stomato', libelle: 'Douleur des manifestations inflammatoires ORL et stomatologiques', statut: 'amm', lignes: [] },
                { id: 'dysmenorrhee', libelle: 'Dysménorrhée après recherche étiologique', statut: 'amm', lignes: [] }])
        },
        'Nabumetone': {
            rcp: BDPM('60774655'),
            indications: AINS_RCP('Nabucom')
        },
        'Sulindac': {
            rcp: BDPM('65862059'),
            // La BDPM indique qu'Arthrocine « n'est ou ne sera bientôt plus disponible » : dit dans chaque note.
            indications: AINS_RCP('Arthrocine', [AINS_ABARTICULAIRE]).map(i => Object.assign({}, i, { note: (i.note ? i.note + ' ' : '') + 'Arthrocine : la BDPM indique que la spécialité « n\'est ou ne sera bientôt plus disponible ».' }))
        },
        'Meloxicam': {
            rcp: BDPM('67044235'),
            indications: [
                { id: 'arthrose_poussee', libelle: 'Poussées aiguës d\'arthrose : traitement de courte durée', statut: 'amm', lignes: [] },
                { id: 'rhumatisme_inflammatoire', libelle: 'Polyarthrite rhumatoïde, spondylarthrite ankylosante : traitement symptomatique au long cours', statut: 'amm', note: NOTE_AINS, lignes: [] }
            ]
        },
        'Aceclofenac': {
            rcp: BDPM('66300735'),
            indications: [
                { id: 'arthrose', libelle: 'Douleur et inflammation de l\'arthrose', statut: 'amm', note: NOTE_AINS, lignes: [AINS_ARTHROSE_STOPP] },
                { id: 'rhumatisme_inflammatoire', libelle: 'Douleur et inflammation de la polyarthrite rhumatoïde et de la spondylarthrite ankylosante', statut: 'amm', note: NOTE_AINS, lignes: [] }
            ]
        },
        'Celecoxib': {
            rcp: BDPM('68765423'),
            indications: [
                { id: 'arthrose', libelle: 'Soulagement des symptômes de l\'arthrose', statut: 'amm', note: NOTE_COX2, lignes: [AINS_ARTHROSE_STOPP] },
                { id: 'rhumatisme_inflammatoire', libelle: 'Soulagement des symptômes de la polyarthrite rhumatoïde et de la spondylarthrite ankylosante', statut: 'amm', note: NOTE_COX2, lignes: [] }
            ]
        },
        'Etoricoxib': {
            rcp: BDPM('63964446'),
            indications: [
                { id: 'arthrose', libelle: 'Traitement symptomatique de l\'arthrose (60 mg)', statut: 'amm', note: NOTE_COX2 + ' Les autres indications des dosages supérieurs n\'ont pas été relues.', lignes: [AINS_ARTHROSE_STOPP] }
            ]
        },
        'Piroxicam': {
            rcp: BDPM('67214342'),
            indications: [
                { id: 'arthrose', libelle: 'Traitement symptomatique de l\'arthrose', statut: 'amm', note: NOTE_AINS, lignes: [
                    L(2, 'Arthrose, polyarthrite rhumatoïde, spondylarthrite ankylosante', 'RCP', 'rubrique 4.1 (Feldene)', 'En raison de son profil de tolérance, pas en 1re intention lorsqu\'un AINS est indiqué.'), AINS_ARTHROSE_STOPP] },
                { id: 'rhumatisme_inflammatoire', libelle: 'Traitement symptomatique de la polyarthrite rhumatoïde et de la spondylarthrite ankylosante', statut: 'amm', note: NOTE_AINS, lignes: [
                    L(2, 'Arthrose, polyarthrite rhumatoïde, spondylarthrite ankylosante', 'RCP', 'rubrique 4.1 (Feldene)', 'En raison de son profil de tolérance, pas en 1re intention lorsqu\'un AINS est indiqué.')] }
            ]
        },
        'Nimesulide': {
            rcp: 'https://www.vidal.fr/actualites/3394-nexen-et-generiques-restriction-des-indications.html',
            indications: [
                { id: 'douleur_aigue', libelle: 'Douleur aiguë, dysménorrhée primaire : en seconde intention, 15 jours maximum', statut: 'amm',
                  note: 'Libellé lu dans l\'information Vidal du 15/06/2012 sur la restriction d\'AMM (ANSM), le RCP n\'ayant pas pu être relu ; ne plus prescrire dans l\'arthrose douloureuse. Commercialisation actuelle non vérifiée.', lignes: [
                    L(2, 'Douleur aiguë', 'RCP', 'restriction d\'AMM de 2012', 'En seconde intention, traitement de courte durée (15 jours maximum).')] }
            ]
        },
        'Paracetamol': {
            rcp: BDPM('60234100'),
            indications: [
                { id: 'douleur_fievre', libelle: 'Douleurs légères à modérées et/ou fièvre', statut: 'amm',
                  note: 'STOPP p. 26 : plus de 3 g/24 h en cas de mauvais état nutritionnel (IMC < 18) ou d\'hépatopathie chronique — ce terrain est jugé par l\'analyse, pas par la grille.', lignes: [
                    L(1, 'Douleur non arthrosique modérée à sévère', SS, 'p. 41', 'START : opioïde fort seulement après inefficacité du paracétamol, des AINS et des opioïdes faibles.')] }
            ]
        },
        'Nefopam': {
            rcp: BDPM('62580656'),
            indications: [
                { id: 'douleur_aigue', libelle: 'Affections douloureuses aiguës, notamment douleurs postopératoires', statut: 'amm', lignes: [
                    EVITER(SA, 'RCP', 'rubrique 4.4 (Acupan)', 'En raison de ses effets anticholinergiques, le néfopam est déconseillé chez le sujet âgé.')] }
            ]
        },
        'Baclofene': {
            rcp: BDPM('60304050'),
            indications: [
                { id: 'spasticite', libelle: 'Contractures spastiques de la sclérose en plaques, des affections médullaires et d\'origine cérébrale', statut: 'amm', lignes: [] }
            ]
        },
        'Tizanidine': {
            rcp: 'https://ansm.sante.fr/tableau-acces-derogatoire/sirdalud',
            indications: [
                { id: 'spasticite', libelle: 'Spasticité d\'origine cérébrale ou médullaire, en cas d\'échec ou d\'intolérance aux autres antispastiques', statut: 'aac', source_statut: 'ANSM_AAC_SIRDALUD', lignes: [
                    L(2, 'Spasticité', 'ANSM_AAC_SIRDALUD', 'critères d\'octroi', 'Après échec ou intolérance des autres traitements antispastiques.')] }
            ]
        },
        'Methocarbamol': {
            rcp: BDPM('67212035'),
            indications: [
                { id: 'contractures', libelle: 'Contractures musculaires douloureuses, après échec des mesures non médicamenteuses et des traitements de 1re intention', statut: 'amm', lignes: [
                    L(2, 'Contractures musculaires douloureuses', 'RCP', 'rubrique 4.1 (Lumirelax)', 'Quand les mesures non médicamenteuses et les traitements médicamenteux de 1re intention n\'ont pas suffi.')] }
            ]
        },
        'Thiocolchicoside': {
            rcp: BDPM('65617572'),
            indications: [
                { id: 'contractures_rachis', libelle: 'Traitement d\'appoint des contractures musculaires douloureuses en pathologie rachidienne aiguë (à partir de 16 ans)', statut: 'amm', lignes: [] }
            ]
        },
        // ------------------------------------------------ Lot 5b : opioïdes
        'Morphine': {
            rcp: BDPM('60696651'),
            indications: [
                { id: 'douleur_intense', libelle: 'Douleurs persistantes intenses ou rebelles aux autres analgésiques, en particulier d\'origine cancéreuse', statut: 'amm', note: NOTE_OPIO + ' Formes injectables : réduire de moitié la posologie initiale chez le sujet âgé (RCP de la morphine injectable, 4.4).', lignes: [START_OPIO_FORT, DN_OPIO_FORT] }
            ]
        },
        'Oxycodone': {
            rcp: BDPM('61287223'),
            indications: [
                { id: 'douleur_intense', libelle: 'Douleurs sévères qui ne peuvent être correctement traitées que par des opioïdes forts, en particulier d\'origine cancéreuse', statut: 'amm', note: NOTE_OPIO, lignes: [START_OPIO_FORT, DN_OPIO_FORT] }
            ]
        },
        'Fentanyl': {
            rcp: BDPM('65409532'),
            indications: [
                { id: 'douleur_chronique', libelle: 'Douleurs chroniques sévères nécessitant une administration continue au long cours d\'opioïdes (dispositif transdermique)', statut: 'amm', note: NOTE_OPIO + ' Les formes transmuqueuses (accès douloureux paroxystiques du patient cancéreux) n\'ont pas été relues.', lignes: [START_OPIO_FORT] }
            ]
        },
        'Hydromorphone': {
            rcp: BDPM('66598776'),
            indications: [
                { id: 'douleur_cancereuse', libelle: 'Douleurs intenses d\'origine cancéreuse, en cas de résistance ou d\'intolérance aux opioïdes forts', statut: 'amm', note: 'START p. 41 la cite parmi les opioïdes forts ; le RCP français la réserve à l\'échec ou à l\'intolérance d\'un autre opioïde fort. ' + NOTE_OPIO, lignes: [
                    L(2, 'Douleur cancéreuse intense', 'RCP', 'rubrique 4.1 (Sophidone LP)', 'Après résistance ou intolérance à un autre opioïde fort.')] }
            ]
        },
        'Methadone': {
            rcp: BDPM('64699513'),
            indications: [
                { id: 'douleur_cancereuse', libelle: 'Douleurs d\'origine cancéreuse modérées à sévères, non soulagées par d\'autres opioïdes de palier 3', statut: 'amm', note: 'Spécialité signalée « bientôt indisponible » dans la BDPM. Allongement du QT et demi-vie longue : titration en milieu spécialisé. ' + NOTE_OPIO, lignes: [
                    L(2, 'Douleur cancéreuse', 'RCP', 'rubrique 4.1 (Zoryon)', 'Après un autre opioïde de palier 3 insuffisant.')] },
                { id: 'substitution', libelle: 'Traitement substitutif des pharmacodépendances majeures aux opioïdes, dans une prise en charge médicale, sociale et psychologique', statut: 'amm', rcp: BDPM('61144346'), lignes: [] }
            ]
        },
        'Buprenorphine': {
            rcp: BDPM('60549391'),
            indications: [
                { id: 'douleur_intense', libelle: 'Douleurs intenses, notamment postopératoires et néoplasiques (forme antalgique sublinguale ou injectable)', statut: 'amm', note: NOTE_OPIO, lignes: [START_OPIO_FORT] },
                { id: 'substitution', libelle: 'Traitement substitutif de la pharmacodépendance aux opioïdes, dans une thérapeutique globale (adultes et adolescents de plus de 15 ans)', statut: 'amm', rcp: BDPM('63025935'), lignes: [] }
            ]
        },
        'Tramadol': {
            rcp: BDPM('64395332'),
            indications: [
                { id: 'douleur_moderee_severe', libelle: 'Douleurs modérées à sévères', statut: 'amm', note: NOTE_OPIO + ' ' + NOTE_DN_SA, lignes: [
                    L(2, 'Douleur neuropathique', DN, 'tableau 1, p. 4 et 7', 'Tramadol (forme LP) en 2e intention.')] }
            ]
        },
        'Tapentadol': {
            rcp: 'https://agence-prd.ansm.sante.fr/php/ecodex/rcp/R0350758.htm',
            indications: [
                { id: 'douleur_aigue', libelle: 'Douleurs aiguës modérées à sévères de l\'adulte, qui ne peuvent être correctement traitées qu\'avec des antalgiques opioïdes (forme à libération immédiate)', statut: 'amm', note: 'RCP de Palexia relu (ANSM, mise à jour du 21/02/2020) ; l\'indication de la forme LP n\'a pas été relue. ' + NOTE_OPIO, lignes: [] }
            ]
        },
        'Codeine': {
            rcp: BDPM('60904643'),
            indications: [
                { id: 'douleur_aigue', libelle: 'Douleurs aiguës d\'intensité modérée ne répondant pas au paracétamol ou à l\'ibuprofène seul (association paracétamol-codéine)', statut: 'amm', note: 'Migraine : opioïdes à éviter (SFEMC Rt8). STOPP p. 25 : opiacé chez le chuteur.', lignes: [
                    L(2, 'Douleur aiguë modérée', 'RCP', 'rubrique 4.1 (Codoliprane)', 'Quand le paracétamol ou l\'ibuprofène seul ne suffit pas.')] }
            ]
        },
        'Dihydrocodeine': {
            rcp: BDPM('67482372'),
            indications: [
                { id: 'douleur_moderee', libelle: 'Douleurs d\'intensité modérée (adulte et adolescent de 15 ans et plus)', statut: 'amm', note: 'STOPP p. 25 : opiacé chez le chuteur.', lignes: [] }
            ]
        },
        'Poudre d\'opium': {
            rcp: BDPM('67613291'),
            indications: [
                { id: 'douleur_aigue', libelle: 'Douleur aiguë d\'intensité modérée à intense, ou ne répondant pas aux antalgiques de palier 1 utilisés seuls (association paracétamol-opium)', statut: 'amm', note: 'STOPP p. 25 : opiacé chez le chuteur.', lignes: [
                    L(2, 'Douleur aiguë', 'RCP', 'rubrique 4.1 (Izalgi)', 'Quand un antalgique de palier 1 seul ne suffit pas.')] }
            ]
        },
        'Nalbuphine': {
            rcp: BDPM('61214830'),
            indications: [
                { id: 'douleur_intense', libelle: 'Douleurs intenses et/ou rebelles aux antalgiques de niveau plus faible (voie injectable)', statut: 'amm', lignes: [] }
            ]
        },
        'Pethidine': {
            rcp: 'https://agence-prd.ansm.sante.fr/php/ecodex/rcp/R0159586.htm',
            indications: [
                { id: 'douleur_intense', libelle: 'Douleurs intenses et/ou rebelles aux antalgiques de niveau plus faible (voie injectable)', statut: 'amm', note: 'RCP 4.4 : prudence chez le sujet âgé (rétention urinaire), posologie réduite de moitié.', lignes: [] }
            ]
        },
        'Meperidine': {
            rcp: 'https://agence-prd.ansm.sante.fr/php/ecodex/rcp/R0159586.htm',
            indications: [
                { id: 'douleur_intense', libelle: 'Douleurs intenses et/ou rebelles aux antalgiques de niveau plus faible (péthidine injectable)', statut: 'amm', note: 'Méperidine = péthidine (Péthidine Renaudin). RCP 4.4 : prudence chez le sujet âgé (rétention urinaire), posologie réduite de moitié.', lignes: [] }
            ]
        },
        'Ketamine': {
            rcp: BDPM('62768665'),
            indications: [
                { id: 'anesthesie', libelle: 'Anesthésie générale (agent unique, inducteur ou potentialisateur) et obstétrique', statut: 'amm', lignes: [] },
                { id: 'douleur_aigue', libelle: 'Analgésie de la douleur aiguë : adjuvant peropératoire, urgence (morphine inefficace ou non souhaitable), soins douloureux en soins intensifs ou palliatifs après échec des thérapeutiques habituelles', statut: 'amm', lignes: [] },
                { id: 'douleur_neuro_refractaire', libelle: 'Douleurs neuropathiques réfractaires sévères, après échec des traitements recommandés', statut: 'amm', lignes: [
                    L(2, 'Douleur neuropathique réfractaire', 'RCP', 'rubrique 4.1 (Kétamine Panpharma)', 'Après échec des traitements recommandés.')] },
                { id: 'douleur_palliative', libelle: 'Douleurs rebelles en situation palliative avancée, en association à un opioïde insuffisant ou mal toléré', statut: 'amm', lignes: [
                    L(2, 'Situation palliative avancée', 'RCP', 'rubrique 4.1 (Kétamine Panpharma)', 'En association, quand l\'opioïde est insuffisant ou mal toléré.')] }
            ]
        },
        'Naloxone': {
            rcp: BDPM('66883896'),
            indications: [
                { id: 'antagonisation', libelle: 'Dépression respiratoire postopératoire induite par les morphiniques, intoxication aiguë aux morphiniques, diagnostic différentiel des comas toxiques', statut: 'amm', note: 'Durée d\'action courte (environ 30 minutes par voie IV) : surveillance prolongée, réinjection possible ; sevrage brutal chez le patient dépendant.', lignes: [] }
            ]
        },
        'Naloxegol': {
            rcp: EMA('moventig'),
            indications: [
                { id: 'constipation_opioides', libelle: 'Constipation induite par les opioïdes, après réponse inadéquate aux laxatifs', statut: 'amm', lignes: [
                    L(2, 'Constipation sous opioïde', 'RCP', 'rubrique 4.1 (Moventig)', 'Après réponse inadéquate au(x) laxatif(s) ; START p. 41 : un laxatif (lactulose, macrogol) d\'abord.')] }
            ]
        },
        'Methylnaltrexone': {
            rcp: EMA('relistor'),
            indications: [
                { id: 'constipation_opioides', libelle: 'Constipation induite par les opioïdes, lorsque la réponse aux laxatifs a été insuffisante', statut: 'amm', lignes: [
                    L(2, 'Constipation sous opioïde', 'RCP', 'rubrique 4.1 (Relistor)', 'Après réponse insuffisante aux laxatifs.')] }
            ]
        },
        // ------------------------------------------------ Lot 5b : douleur neuropathique, migraine
        'Gabapentine': {
            rcp: BDPM('62283270'),
            indications: [
                { id: 'douleur_neuro', libelle: 'Douleurs neuropathiques périphériques (neuropathie diabétique, névralgie post-zostérienne…)', statut: 'amm', precision: { indication_gaba: 'neuropathique' }, note: NOTE_DN_SA + ' STOPP p. 26 : gabapentinoïde en dehors d\'une douleur neuropathique.', lignes: [
                    L(1, 'Douleur neuropathique', DN, 'tableau 1, p. 3-4, 6', 'Gabapentine en 1re intention, comme les IRSN et les tricycliques ; chez le sujet âgé aussi (accord d\'experts, p. 10).')] },
                { id: 'epilepsie', libelle: 'Épilepsies partielles avec ou sans généralisation secondaire (association ; monothérapie dès 12 ans)', statut: 'amm', precision: { indication_gaba: 'epilepsie' }, note: 'Non citée par NICE NG217 dans les crises focales ; 5.1.8 : peut aggraver absences et myoclonies.', lignes: [] }
            ]
        },
        'Pregabaline': {
            rcp: EMA('lyrica'),
            indications: [
                { id: 'douleur_neuro', libelle: 'Douleurs neuropathiques périphériques et centrales', statut: 'amm', precision: { indication_gaba: 'neuropathique' }, note: 'STOPP p. 26 : gabapentinoïde en dehors d\'une douleur neuropathique.', lignes: [
                    L(2, 'Douleur neuropathique', DN, 'tableau 1, p. 4 et 8', 'Prégabaline en 2e intention dans le tableau (la discussion, p. 8, la place en 3e).'),
                    L(null, SA, DN, 'p. 10 (accord d\'experts)', 'Chez le sujet âgé, les gabapentinoïdes sont retenus en 1re intention avec les emplâtres de lidocaïne et la duloxétine.')] },
                { id: 'epilepsie', libelle: 'Crises épileptiques partielles, en association', statut: 'amm', precision: { indication_gaba: 'epilepsie' }, note: NOTE_EPI, lignes: [EPI_FOC_ADD2] },
                { id: 'tag', libelle: 'Trouble anxieux généralisé', statut: 'amm', precision: { indication_gaba: ['tag', 'tag_apres_echec'] }, note: 'Aucune place relue au texte intégral d\'une recommandation (la ligne NICE de l\'analyse vient d\'une source secondaire).', lignes: [] }
            ]
        },
        'Sumatriptan': {
            rcp: BDPM('64676030'),
            indications: [
                { id: 'crise_migraine', libelle: 'Crise de migraine avec ou sans aura', statut: 'amm', note: NOTE_TRIPTAN, lignes: [TRIPTAN_CRISE,
                    TRIPTAN_SA('Imigrane', 'L\'utilisation après 65 ans n\'est pas recommandée.')] }
            ]
        },
        'Naratriptan': {
            rcp: BDPM('64876127'),
            indications: [
                { id: 'crise_migraine', libelle: 'Phase céphalalgique de la crise de migraine avec ou sans aura', statut: 'amm', note: NOTE_TRIPTAN, lignes: [TRIPTAN_CRISE,
                    TRIPTAN_SA('naratriptan', 'Sécurité et efficacité non évaluées après 65 ans : utilisation non recommandée.')] }
            ]
        },
        'Eletriptan': {
            rcp: BDPM('64350636'),
            indications: [
                { id: 'crise_migraine', libelle: 'Phase céphalalgique de la crise de migraine avec ou sans aura', statut: 'amm', note: NOTE_TRIPTAN + ' RCP 4.4 : hausse tensionnelle plus marquée chez le sujet âgé.', lignes: [TRIPTAN_CRISE,
                    TRIPTAN_SA('Relpax', 'Non évalué de façon systématique après 65 ans : non recommandé.')] }
            ]
        },
        'Frovatriptan': {
            rcp: BDPM('66901771'),
            indications: [
                { id: 'crise_migraine', libelle: 'Phase céphalalgique de la crise de migraine avec ou sans aura', statut: 'amm', note: NOTE_TRIPTAN, lignes: [TRIPTAN_CRISE,
                    TRIPTAN_SA('frovatriptan', 'Données limitées après 65 ans : utilisation non recommandée.')] }
            ]
        },
        'Zolmitriptan': {
            rcp: BDPM('68232350'),
            indications: [
                { id: 'crise_migraine', libelle: 'Phase céphalalgique de la crise de migraine', statut: 'amm', note: NOTE_TRIPTAN + ' RCP 4.2 (Zomig) : sécurité et efficacité non établies après 65 ans (sans « non recommandé », d\'où l\'absence de ligne « éviter »).', lignes: [TRIPTAN_CRISE] }
            ]
        },
        // ------------------------------------------------ Lot 6a-1 : maladie de Parkinson
        'Levodopa': {
            rcp: BDPM('64470678'),
            indications: [
                { id: 'parkinson', libelle: 'Maladie de Parkinson et syndromes parkinsoniens d\'origine neurodégénérative (association à la bensérazide ou à la carbidopa)', statut: 'amm', note: 'RCP 4.4 : surveillance de l\'hypotension orthostatique chez le sujet âgé. STOPP p. 19 : L-dopa pour un tremblement essentiel ou un syndrome parkinsonien iatrogène. Stade avancé : fractionner et rapprocher les prises avant tout adjuvant (HAS annexe 6). ' + NOTE_EAN, lignes: LDOPA_PARK }
            ]
        },
        'Benserazide': {
            rcp: BDPM('64470678'),
            indications: [
                { id: 'parkinson', libelle: 'Maladie de Parkinson et syndromes parkinsoniens d\'origine neurodégénérative (avec la lévodopa : Modopar)', statut: 'amm', note: 'Inhibiteur de la dopa-décarboxylase : sa place est celle de la lévodopa qu\'il accompagne.', lignes: LDOPA_PARK }
            ]
        },
        'Carbidopa': {
            rcp: BDPM('60092590'),
            indications: [
                { id: 'parkinson', libelle: 'Maladie de Parkinson et syndromes parkinsoniens d\'origine neurodégénérative (avec la lévodopa : Sinemet)', statut: 'amm', note: 'Inhibiteur de la dopa-décarboxylase : sa place est celle de la lévodopa qu\'il accompagne.', lignes: LDOPA_PARK }
            ]
        },
        'Pramipexole': {
            rcp: EMA('sifrol'),
            indications: [
                { id: 'parkinson_debut', libelle: 'Maladie de Parkinson idiopathique : monothérapie', statut: 'amm', note: NOTE_AGONISTE, lignes: PARK_AGONISTE_DEBUT },
                { id: 'parkinson_fluctuations', libelle: 'Maladie de Parkinson : association à la lévodopa quand son effet s\'épuise ou fluctue', statut: 'amm', note: NOTE_AGONISTE, lignes: PARK_ADJ1 },
                { id: 'sjsr', libelle: 'Syndrome des jambes sans repos idiopathique modéré à sévère (forme à libération immédiate)', statut: 'amm', lignes: [
                    L(1, 'Syndrome des jambes sans repos', SS, 'p. 35', 'START : agoniste dopaminergique après avoir écarté une carence martiale et une insuffisance rénale sévère (DFG < 30).')] }
            ]
        },
        'Ropinirole': {
            rcp: BDPM('61497951'),
            indications: [
                { id: 'parkinson_debut', libelle: 'Maladie de Parkinson : 1re intention en monothérapie pour différer la dopathérapie', statut: 'amm', note: NOTE_AGONISTE + ' Le syndrome des jambes sans repos relève d\'une autre spécialité (Adartrel), non relue.', lignes: PARK_AGONISTE_DEBUT },
                { id: 'parkinson_fluctuations', libelle: 'Maladie de Parkinson : association à la lévodopa quand son effet s\'épuise ou fluctue', statut: 'amm', note: NOTE_AGONISTE, lignes: PARK_ADJ1 }
            ]
        },
        'Rotigotine': {
            rcp: EMA('neupro'),
            indications: [
                { id: 'parkinson_debut', libelle: 'Maladie de Parkinson idiopathique au stade précoce : monothérapie (dispositif transdermique)', statut: 'amm', note: NOTE_AGONISTE, lignes: PARK_AGONISTE_DEBUT },
                { id: 'parkinson_fluctuations', libelle: 'Maladie de Parkinson avancée : association à la lévodopa en cas de fluctuations motrices', statut: 'amm', note: NOTE_AGONISTE, lignes: PARK_ADJ1 },
                { id: 'sjsr', libelle: 'Syndrome des jambes sans repos idiopathique modéré à sévère', statut: 'amm', lignes: [
                    L(1, 'Syndrome des jambes sans repos', SS, 'p. 35', 'START : agoniste dopaminergique après avoir écarté une carence martiale et une insuffisance rénale sévère (DFG < 30).')] }
            ]
        },
        'Piribedil': {
            rcp: BDPM('61598530'),
            indications: [
                { id: 'parkinson_debut', libelle: 'Maladie de Parkinson : monothérapie', statut: 'amm', note: NOTE_AGONISTE + ' RCP 4.4 : chez le sujet âgé, risque de chute (hypotension, accès de sommeil, confusion).', lignes: PARK_AGONISTE_DEBUT },
                { id: 'parkinson_fluctuations', libelle: 'Maladie de Parkinson : association à la dopathérapie, d\'emblée ou secondairement', statut: 'amm', note: NOTE_AGONISTE, lignes: PARK_ADJ1 }
            ]
        },
        'Rasagiline': {
            rcp: EMA('azilect'),
            indications: [
                { id: 'parkinson_debut', libelle: 'Maladie de Parkinson idiopathique : monothérapie', statut: 'amm', lignes: PARK_IMAOB_DEBUT },
                { id: 'parkinson_fluctuations', libelle: 'Maladie de Parkinson : association à la lévodopa en cas de fluctuations de fin de dose', statut: 'amm', lignes: PARK_ADJ1 }
            ]
        },
        'Selegiline': {
            rcp: BDPM('60498751'),
            indications: [
                { id: 'parkinson_debut', libelle: 'Maladie de Parkinson : monothérapie pour retarder la dopathérapie', statut: 'amm', lignes: PARK_IMAOB_DEBUT },
                { id: 'parkinson_fluctuations', libelle: 'Maladie de Parkinson : association à la lévodopa (fluctuations de fin de dose)', statut: 'amm', lignes: PARK_ADJ1 }
            ]
        },
        'Safinamide': {
            rcp: EMA('xadago'),
            indications: [
                { id: 'parkinson_fluctuations', libelle: 'Maladie de Parkinson fluctuante, stade intermédiaire ou avancé : association à une dose stable de lévodopa', statut: 'amm', note: 'Non cité par le guide HAS 2016 (antérieur à son remboursement), qui place les IMAO-B parmi les adjuvants de 1re intention.', lignes: [
                    L(2, FLUCT, DGN, 'partie fluctuations (« peut »)', 'Safinamide utilisable en association à la lévodopa pour traiter les fluctuations.')] }
            ]
        },
        'Entacapone': {
            rcp: EMA('comtan'),
            indications: [
                { id: 'parkinson_fluctuations', libelle: 'Maladie de Parkinson : adjuvant de la lévodopa (avec bensérazide ou carbidopa) en cas de fluctuations de fin de dose non stabilisées', statut: 'amm', lignes: PARK_ADJ1.concat([
                    L(2, FLUCT, DGN, 'partie fluctuations (« peut »)', 'Entacapone et opicapone largement équivalents.')]) }
            ]
        },
        'Opicapone': {
            rcp: EMA('ongentys'),
            indications: [
                { id: 'parkinson_fluctuations', libelle: 'Maladie de Parkinson : adjuvant de la lévodopa et d\'un inhibiteur de la dopa-décarboxylase en cas de fluctuations de fin de dose', statut: 'amm', note: 'Non cité par le guide HAS 2016 (antérieur), qui place les ICOMT parmi les adjuvants de 1re intention.', lignes: [
                    L(2, FLUCT, DGN, 'partie fluctuations (« peut »)', 'Opicapone et entacapone largement équivalents.'),
                    L(2, FLUCT, NG71, '1.4', 'ICOMT en complément de la lévodopa en cas de dyskinésies ou de fluctuations motrices.')] }
            ]
        },
        'Amantadine': {
            rcp: BDPM('67703803'),
            indications: [
                { id: 'parkinson_dyskinesies', libelle: 'Maladie de Parkinson : dyskinésies ou fluctuations sous lévodopa', statut: 'amm', note: 'Hallucinations : l\'amantadine fait partie des premiers médicaments à réduire (HAS p. 28). Demi-vie allongée chez le sujet âgé (RCP 5.2).', lignes: [
                    L(3, FLUCT, PARK, 'annexe 6, p. 79', 'En 2e intention parmi les adjuvants, parfois efficace dans les dyskinésies et les fluctuations.'),
                    L(3, 'Dyskinésies non contrôlées par l\'ajustement du traitement', NG71, '1.4', 'Amantadine envisagée si les dyskinésies persistent malgré la modification du traitement.')] },
                { id: 'parkinson_monotherapie', libelle: 'Maladie de Parkinson : monothérapie au stade de début', statut: 'amm', note: 'Le guide HAS 2016 la citait parmi les options quand la gêne est minime (niveau de preuve plus faible).', lignes: [
                    EVITER('Monothérapie initiale', DGN, 'partie II (« ne devrait pas »)', 'L\'amantadine ne devrait pas être utilisée en monothérapie de la maladie de Parkinson débutante.')] },
                { id: 'parkinsonisme_neuroleptiques', libelle: 'Syndromes parkinsoniens induits par les neuroleptiques', statut: 'amm', lignes: [] },
                { id: 'grippe_a', libelle: 'Prophylaxie et traitement précoce de la grippe A (en complément de la vaccination)', statut: 'amm', note: 'Après 65 ans : 100 mg/24 h (RCP 4.2).', lignes: [] }
            ]
        },
        'Trihexyphenidyle': {
            rcp: BDPM('67900409'),
            indications: [
                { id: 'parkinson', libelle: 'Maladie de Parkinson', statut: 'amm', note: 'RCP 4.2 : ne pas dépasser 10 mg/j chez le sujet âgé.', lignes: PARK_ANTICHOL },
                { id: 'parkinsonisme_neuroleptiques', libelle: 'Syndromes parkinsoniens induits par les neuroleptiques', statut: 'amm', lignes: [STOPP_ANTICHOL_NL] }
            ]
        },
        'Biperidene': {
            rcp: BDPM('66782153'),
            indications: [
                { id: 'parkinson', libelle: 'Maladie de Parkinson', statut: 'amm', lignes: PARK_ANTICHOL },
                { id: 'parkinsonisme_neuroleptiques', libelle: 'Syndromes parkinsoniens induits par les neuroleptiques', statut: 'amm', lignes: [STOPP_ANTICHOL_NL] }
            ]
        },
        // ------------------------------------------------ Lot 6a-2 : démences
        'Donépézil': {
            rcp: BDPM('62650485'),
            indications: [
                { id: 'alzheimer', libelle: 'Maladie d\'Alzheimer, formes légères à modérément sévères (traitement symptomatique)', statut: 'amm', note: NOTE_HAS_ALZ + ' STOPP p. 19 : à éviter si bradycardie < 60, bloc de conduction, syncopes inexpliquées ou médicament bradycardisant (laissé à l\'analyse).', lignes: IACHE_ALZ },
                { id: 'dcl', libelle: 'Démence à corps de Lewy', statut: 'hors_amm', lignes: [DCL_IACHE] },
                { id: 'demence_parkinson', libelle: 'Démence de la maladie de Parkinson', statut: 'hors_amm', lignes: [PDD_IACHE] }
            ]
        },
        'Galantamine': {
            rcp: BDPM('61601453'),
            indications: [
                { id: 'alzheimer', libelle: 'Maladie d\'Alzheimer, formes légères à modérément sévères (traitement symptomatique)', statut: 'amm', note: NOTE_HAS_ALZ + ' RCP 4.2 : réévaluer dans les 3 mois, arrêter s\'il n\'y a plus de preuve d\'effet.', lignes: IACHE_ALZ },
                { id: 'dcl', libelle: 'Démence à corps de Lewy', statut: 'hors_amm', lignes: [L(2, 'Démence à corps de Lewy légère à modérée', NG97, '1.5 (démence à corps de Lewy)', 'Galantamine seulement si le donépézil et la rivastigmine ne sont pas tolérés.')] }
            ]
        },
        'Rivastigmine': {
            rcp: EMA('exelon'),
            indications: [
                { id: 'alzheimer', libelle: 'Maladie d\'Alzheimer, formes légères à modérément sévères (traitement symptomatique)', statut: 'amm', note: NOTE_HAS_ALZ, lignes: IACHE_ALZ },
                { id: 'demence_parkinson', libelle: 'Démence légère à modérément sévère de la maladie de Parkinson idiopathique (gélules ; pas le dispositif transdermique)', statut: 'amm', note: 'HAS parcours Parkinson 2016 (p. 30) : sur avis du neurologue ; rapport efficacité/effets indésirables modeste à 24 semaines, interactions chez le sujet âgé polymédiqué.', lignes: [PDD_IACHE] },
                { id: 'dcl', libelle: 'Démence à corps de Lewy', statut: 'hors_amm', lignes: [DCL_IACHE, L(1, 'Maladie à corps de Lewy ou démence parkinsonienne', SS, 'p. 35', 'START : rivastigmine.')] }
            ]
        },
        'Memantine': {
            rcp: EMA('ebixa'),
            indications: [
                { id: 'alzheimer', libelle: 'Maladie d\'Alzheimer, formes modérées à sévères', statut: 'amm', note: NOTE_HAS_ALZ + ' STOPP p. 19 : à éviter en cas d\'épilepsie ou d\'antécédent de crise (laissé à l\'analyse).', lignes: [
                    L(2, 'Forme modérée', NG97, '1.5 (mémantine)', 'En monothérapie si les inhibiteurs de l\'acétylcholinestérase ne sont pas tolérés ou sont contre-indiqués ; en ajout à un IAChE déjà en place (à envisager).'),
                    L(null, 'Forme sévère', NG97, '1.5 (mémantine)', 'En monothérapie, ou en ajout à un IAChE déjà en place (à proposer).')
                ] },
                { id: 'dcl', libelle: 'Démence à corps de Lewy', statut: 'hors_amm', lignes: [L(2, 'Démence à corps de Lewy', NG97, '1.5 (démence à corps de Lewy)', 'Si les inhibiteurs de l\'acétylcholinestérase ne sont pas tolérés ou sont contre-indiqués.')] },
                { id: 'demence_parkinson', libelle: 'Démence de la maladie de Parkinson', statut: 'hors_amm', lignes: [L(2, 'Démence parkinsonienne', NG71, '1.5 (démence parkinsonienne)', 'Seulement si les inhibiteurs de la cholinestérase ne sont pas tolérés ou sont contre-indiqués.')] }
            ]
        },
        'Ginkgo biloba': {
            rcp: BDPM('66029390'),
            indications: [
                { id: 'troubles_cognitifs_sa', libelle: 'Troubles cognitifs du sujet âgé, traitement symptomatique (médicament à base de plantes ; démence confirmée, Parkinson, causes iatrogènes, dépressives ou métaboliques exclues)', statut: 'amm', note: 'Aucune recommandation lue ne lui donne de place.', lignes: [] },
                { id: 'demence', libelle: 'Démence', statut: 'hors_amm', note: 'Exclue de l\'AMM (RCP 4.1).', lignes: [NOOTROPE_DEMENCE] }
            ]
        },
        'Piracetam': {
            rcp: BDPM('63426508'),
            indications: [
                { id: 'deficit_cognitif_sa', libelle: 'Déficit pathologique cognitif et neurosensoriel chronique du sujet âgé, traitement d\'appoint (maladie d\'Alzheimer et autres démences exclues)', statut: 'amm', note: 'Aucune recommandation lue ne lui donne de place. RCP 4.2 : adapter la dose à la clairance de la créatinine.', lignes: [] },
                { id: 'vertiges', libelle: 'Vertiges, amélioration symptomatique', statut: 'amm', note: 'Aucune recommandation lue ne lui donne de place dans les vertiges (lot 6a-4).', lignes: [] },
                { id: 'myoclonies', libelle: 'Myoclonies d\'origine corticale', statut: 'amm', lignes: [] },
                { id: 'demence', libelle: 'Démence', statut: 'hors_amm', note: 'Exclue de l\'AMM (RCP 4.1).', lignes: [NOOTROPE_DEMENCE] }
            ]
        },
        // ------------------------------------------------ Lot 6a-3 : épilepsie
        'Levetiracetam': {
            rcp: EMA('keppra'),
            indications: [
                { id: 'epilepsie_focale', libelle: 'Épilepsie : crises partielles avec ou sans généralisation secondaire (monothérapie si nouvellement diagnostiquée, ou association)', statut: 'amm', note: NOTE_EPI + ' RCP 4.2 : adapter la dose à la fonction rénale chez le sujet âgé.', lignes: [EPI_FOC_1] },
                { id: 'epilepsie_generalisee', libelle: 'Épilepsie généralisée idiopathique : crises tonico-cloniques primaires (association)', statut: 'amm', lignes: [EPI_TCG_LTG_LEV] },
                { id: 'myoclonies', libelle: 'Épilepsie myoclonique juvénile : crises myocloniques (association)', statut: 'amm', lignes: [] }
            ]
        },
        'Carbamazepine': {
            rcp: BDPM('63045724'),
            indications: [
                { id: 'epilepsie_focale', libelle: 'Épilepsies partielles, avec ou sans généralisation secondaire', statut: 'amm', note: NOTE_EPI, lignes: [EPI_FOC_2MONO] },
                { id: 'epilepsie_generalisee', libelle: 'Épilepsies généralisées de type tonico-clonique', statut: 'amm', note: 'Non citée par NICE dans les crises tonico-cloniques généralisées. ' + NOTE_AGGRAVE, lignes: [] },
                { id: 'prevention_bipolaire', libelle: 'Prévention des rechutes des troubles bipolaires (notamment en cas de résistance relative, de contre-indication ou d\'intolérance au lithium)', statut: 'amm', lignes: [] },
                { id: 'manie', libelle: 'Épisodes maniaques ou hypomaniaques', statut: 'amm', lignes: [] },
                { id: 'nevralgie', libelle: 'Névralgies du trijumeau et du glossopharyngien', statut: 'amm', note: 'Recommandation non lue dans ce lot.', lignes: [] },
                { id: 'douleur_neuro', libelle: 'Douleurs neuropathiques périphériques de l\'adulte', statut: 'amm', lignes: [] }
            ]
        },
        'Oxcarbazepine': {
            rcp: BDPM('61556061'),
            indications: [
                { id: 'epilepsie_focale', libelle: 'Crises épileptiques partielles avec ou sans généralisation secondaire (monothérapie ou association)', statut: 'amm', note: NOTE_EPI + ' Hyponatrémie fréquente chez le sujet âgé (natrémie à surveiller).', lignes: [EPI_FOC_2MONO] }
            ]
        },
        'Zonisamide': {
            rcp: EMA('zonegran'),
            indications: [
                { id: 'epilepsie_focale', libelle: 'Épilepsie partielle avec ou sans généralisation secondaire (monothérapie si nouvellement diagnostiquée, ou association)', statut: 'amm', note: NOTE_EPI, lignes: [EPI_FOC_2MONO] }
            ]
        },
        'Lacosamide': {
            rcp: EMA('vimpat'),
            indications: [
                { id: 'epilepsie_focale', libelle: 'Crises partielles avec ou sans généralisation secondaire (monothérapie ou association)', statut: 'amm', note: NOTE_EPI + ' NICE 5.2.3 : en monothérapie, 3e intention seulement.', lignes: [EPI_FOC_ADD1] },
                { id: 'epilepsie_generalisee', libelle: 'Épilepsie généralisée idiopathique : crises tonico-cloniques primaires (association)', statut: 'amm', lignes: [EPI_TCG_ADD2] }
            ]
        },
        'Topiramate': {
            rcp: BDPM('65109823'),
            indications: [
                { id: 'epilepsie_focale', libelle: 'Épilepsie partielle avec ou sans généralisation secondaire (monothérapie ou association)', statut: 'amm', note: NOTE_EPI, lignes: [EPI_FOC_ADD1] },
                { id: 'epilepsie_generalisee', libelle: 'Crises tonico-cloniques généralisées (monothérapie ou association)', statut: 'amm', lignes: [EPI_TCG_ADD1] },
                { id: 'migraine_prophylaxie', libelle: 'Traitement prophylactique de la migraine de l\'adulte, après évaluation des alternatives', statut: 'amm', note: 'Place dans la prophylaxie non relue dans ce lot.', lignes: [] }
            ]
        },
        'Brivaracetam': {
            rcp: EMA('briviact'),
            indications: [
                { id: 'epilepsie_focale', libelle: 'Crises partielles avec ou sans généralisation secondaire (association)', statut: 'amm', note: NOTE_EPI, lignes: [EPI_FOC_ADD2] }
            ]
        },
        'Perampanel': {
            rcp: EMA('fycompa'),
            indications: [
                { id: 'epilepsie_focale', libelle: 'Crises partielles avec ou sans généralisation secondaire (association)', statut: 'amm', note: NOTE_EPI, lignes: [EPI_FOC_ADD2] },
                { id: 'epilepsie_generalisee', libelle: 'Épilepsie généralisée idiopathique : crises tonico-cloniques primaires (association)', statut: 'amm', lignes: [EPI_TCG_ADD1] }
            ]
        },
        'Valproate': {
            rcp: BDPM('60184188'),
            indications: [
                { id: 'epilepsie_generalisee', libelle: 'Épilepsies généralisées (crises cloniques, toniques, tonico-cloniques, absences, myoclonies, crises atoniques ; syndrome de Lennox-Gastaut)', statut: 'amm', note: 'Contre-indiqué en 1re intention chez la femme en âge de procréer (HAS 2020 R66, NICE 5.1.4).', lignes: [
                    L(1, TCG + ' (homme, femme sans possibilité de grossesse)', NG217, '5.1.1', 'Valproate de sodium en monothérapie de 1re intention.')] },
                { id: 'epilepsie_focale', libelle: 'Épilepsies partielles, avec ou sans généralisation secondaire', statut: 'amm', note: NOTE_EPI, lignes: [EPI_FOC_ADD2] }
            ]
        },
        'Divalproate de sodium': {
            rcp: BDPM('60797287'),
            indications: [
                { id: 'manie', libelle: 'Épisodes maniaques du trouble bipolaire, en cas de contre-indication ou d\'intolérance au lithium', statut: 'amm', lignes: [VPA_MANIE] }
            ]
        },
        'Valpromide': {
            rcp: BDPM('63737879'),
            indications: [
                { id: 'manie', libelle: 'Épisodes maniaques du trouble bipolaire, en cas de contre-indication ou d\'intolérance au lithium', statut: 'amm', lignes: [VPA_MANIE] }
            ]
        },
        'Phenobarbital': {
            rcp: BDPM('65391080'),
            indications: [
                { id: 'epilepsie_focale', libelle: 'Épilepsies partielles : crises partielles avec ou sans généralisation secondaire', statut: 'amm', note: NOTE_EPI, lignes: [EPI_FOC_ADD3] },
                { id: 'epilepsie_generalisee', libelle: 'Épilepsies généralisées : crises cloniques, toniques, tonico-cloniques', statut: 'amm', lignes: [EPI_TCG_ADD2] }
            ]
        },
        'Phenytoine': {
            rcp: BDPM('66303560'),
            indications: [
                { id: 'epilepsie_focale', libelle: 'Épilepsies partielles : crises partielles avec ou sans généralisation secondaire', statut: 'amm', note: NOTE_EPI, lignes: [EPI_FOC_ADD3] },
                { id: 'epilepsie_generalisee', libelle: 'Épilepsies généralisées : crises tonico-cloniques', statut: 'amm', note: 'Non citée par NICE dans les crises tonico-cloniques généralisées. ' + NOTE_AGGRAVE, lignes: [] },
                { id: 'nevralgie', libelle: 'Névralgie du trijumeau', statut: 'amm', note: 'Recommandation non lue dans ce lot.', lignes: [] }
            ]
        },
        'Primidone': {
            rcp: BDPM('65201684'),
            indications: [
                { id: 'epilepsie_generalisee', libelle: 'Épilepsies généralisées : crises cloniques, toniques, tonico-cloniques', statut: 'amm', lignes: [EPI_TCG_ADD2] },
                { id: 'epilepsie_focale', libelle: 'Épilepsies partielles avec ou sans généralisation secondaire', statut: 'amm', note: 'Non citée par NICE dans les crises focales.', lignes: [] }
            ]
        },
        // ------------------------------------------------ Lot 6a-4 : vertiges, antiémétiques
        'Betahistine': {
            rcp: BDPM('61965574'),
            indications: [
                { id: 'meniere', libelle: 'Syndrome de Ménière (vertiges, acouphènes, perte auditive)', statut: 'amm', note: 'Option de l\'AAO-HNS, sans hiérarchie avec les diurétiques. Aucune place publiée dans les autres vertiges.', lignes: [
                    L(null, 'Traitement d\'entretien de la maladie de Ménière', 'AAO_HNS_MENIERE_2020', 'KAS 9 (option)', 'Diurétiques et/ou bétahistine peuvent être proposés en traitement d\'entretien pour réduire les symptômes ou prévenir les crises.')
                ] }
            ]
        },
        'Meclozine': {
            rcp: BDPM('60456535'),
            indications: [
                { id: 'crise_vertigineuse', libelle: 'Traitement symptomatique de la crise vertigineuse', statut: 'amm', note: 'RCP 4.4 : effets anticholinergiques chez le sujet âgé. AAO-HNS : suppresseur vestibulaire en cure courte, pendant la crise seulement.', lignes: [
                    L(null, 'Crise de la maladie de Ménière', 'AAO_HNS_MENIERE_2020', 'KAS 7', 'Cure limitée de suppresseurs vestibulaires, pour le seul vertige et pendant les crises.'),
                    EVITER('Sujet âgé (antihistaminique H1 de 1re génération)', 'BEERS_2023', 'tableau 2 p. 2057', 'Méclizine : éviter (fortement anticholinergique, confusion, constipation, sécheresse buccale).')
                ] },
                { id: 'mal_transports', libelle: 'Prévention et traitement du mal des transports', statut: 'amm', lignes: [
                    EVITER('Sujet âgé (antihistaminique H1 de 1re génération)', 'BEERS_2023', 'tableau 2 p. 2057', 'Méclizine : éviter.')
                ] }
            ]
        },
        'Dimenhydrinate': {
            rcp: BDPM('68461541'),
            indications: [
                { id: 'mal_transports', libelle: 'Prévention et traitement du mal des transports', statut: 'amm', lignes: [
                    EVITER('Sujet âgé (antihistaminique H1 de 1re génération)', 'BEERS_2023', 'tableau 2 p. 2057', 'Dimenhydrinate : éviter (fortement anticholinergique).')
                ] }
            ]
        },
        'Flunarizine': {
            rcp: BDPM('61247136'),
            indications: [
                { id: 'migraine_prophylaxie', libelle: 'Traitement de fond de la migraine, lorsque les autres thérapeutiques sont inefficaces ou mal tolérées', statut: 'amm', note: 'RCP : 5 mg/j après 65 ans, 6 mois au plus ; arrêt en cas de dépression ou de signes extrapyramidaux (4.4). Spécialité dont la commercialisation cesse (BDPM). Cause de parkinsonisme iatrogène (STOPP D23).', lignes: [
                    L(2, 'Traitement de fond de la migraine', 'RCP', 'rubrique 4.1', 'Après échec ou intolérance des autres traitements de fond.')
                ] }
            ]
        },
        'Metopimazine': {
            rcp: BDPM('69503737'),
            indications: [
                { id: 'nausees_vomissements', libelle: 'Traitement symptomatique des nausées et vomissements', statut: 'amm', note: 'Aucune recommandation lue ne la hiérarchise. RCP 4.4 : sédation et hypotension chez le sujet âgé. Pourvoyeur de parkinsonisme iatrogène (STOPP D23).', lignes: [] }
            ]
        },
        // ------------------------------------------------ Lot 6b-1 : antidépresseurs restants
        'Amitriptyline': {
            rcp: BDPM('62633436'),
            indications: [
                { id: 'edm', libelle: 'Épisodes dépressifs majeurs de l\'adulte', statut: 'amm', precision: { indication_tca: 'depression' }, note: 'RCP 4.2 : après 65 ans, débuter à 10-25 mg/j, prudence au-delà de 100 mg/j.', lignes: TCA_EDM },
                { id: 'douleur_neuro', libelle: 'Douleurs neuropathiques périphériques de l\'adulte', statut: 'amm', precision: { indication_tca: 'douleur' }, note: 'RCP 4.2 : débuter à 10-25 mg le soir, prudence au-delà de 75 mg/j.', lignes: TCA_DN },
                { id: 'cephalees_tension', libelle: 'Traitement prophylactique des céphalées de tension de l\'adulte', statut: 'amm', lignes: [] },
                { id: 'migraine_prophylaxie', libelle: 'Traitement de fond de la migraine de l\'adulte', statut: 'amm', note: 'Place dans la prophylaxie non relue dans ce lot.', lignes: [] }
            ]
        },
        'Imipramine': {
            rcp: BDPM('67117128'),
            indications: [
                { id: 'edm', libelle: 'Épisodes dépressifs majeurs', statut: 'amm', precision: { indication_tca: 'depression' }, note: 'RCP 4.2 : chez le sujet âgé, débuter à la moitié de la posologie minimale.', lignes: TCA_EDM },
                { id: 'douleur_neuro', libelle: 'Douleurs neuropathiques de l\'adulte', statut: 'amm', precision: { indication_tca: 'douleur' }, lignes: TCA_DN }
            ]
        },
        'Trimipramine': {
            rcp: BDPM('63344192'),
            indications: [
                { id: 'edm', libelle: 'Épisodes dépressifs majeurs', statut: 'amm', note: 'RCP 4.2 : chez le sujet âgé, débuter à la moitié de la posologie minimale (chutes, confusion).', lignes: TCA_EDM }
            ]
        },
        'Doxepine': {
            rcp: BDPM('63940790'),
            indications: [
                { id: 'edm', libelle: 'Épisodes dépressifs majeurs', statut: 'amm', note: 'RCP 4.4 : sensibilité accrue du sujet âgé à l\'hypotension orthostatique et à la sédation.', lignes: TCA_EDM }
            ]
        },
        'Dosulepine': {
            rcp: BDPM('69699339'),
            indications: [
                { id: 'edm', libelle: 'Épisodes dépressifs majeurs', statut: 'amm', note: 'RCP 4.2 : chez le sujet âgé, débuter à la moitié de la posologie minimale (chutes, confusion).', lignes: TCA_EDM }
            ]
        },
        'Maprotiline': {
            rcp: BDPM('67798274'),
            indications: [
                { id: 'edm', libelle: 'Épisodes dépressifs majeurs', statut: 'amm', note: 'Indisponible : lots rappelés et production suspendue (nitrosamines), ne plus initier (ANSM, 29/07/2025). Imipraminique : iléus paralytique chez le sujet âgé ou alité (RCP 4.4). Non nommé par le carnet STOPP ni par le consensus 2026.', lignes: [] }
            ]
        },
        'Fluvoxamine': {
            rcp: BDPM('65470567'),
            indications: [
                { id: 'edm', libelle: 'Épisode dépressif majeur', statut: 'amm', note: 'Le consensus privilégie la sertraline parmi les ISRS (item 11). Inhibiteur puissant du CYP1A2 : interactions à rechercher (item 41). RCP 4.4 : augmentation posologique plus lente chez le sujet âgé.', lignes: [
                    EDM_SA_ISRS('item 11')] },
                { id: 'toc', libelle: 'Troubles obsessionnels compulsifs', statut: 'amm', lignes: [] }
            ]
        },
        'Iproniazide': {
            rcp: BDPM('61561635'),
            indications: [
                { id: 'edm', libelle: 'Épisodes dépressifs majeurs de l\'adulte', statut: 'amm', note: NOTE_IMAO + ' RCP 4.4 : risque chez les sujets âgés ou débilités.', lignes: [
                    L(2, 'Épisode dépressif majeur', 'RCP', 'rubrique 4.1', 'Les IMAO ne sont habituellement pas prescrits en 1re intention, en raison de l\'intervalle à respecter avant de passer à un autre antidépresseur.')] }
            ]
        },
        'Moclobemide': {
            rcp: BDPM('62439997'),
            indications: [
                { id: 'edm', libelle: 'Épisodes dépressifs majeurs', statut: 'amm', note: NOTE_IMAO, lignes: [] }
            ]
        },
        'Tianeptine': {
            rcp: BDPM('65411280'),
            indications: [
                { id: 'edm', libelle: 'Épisodes dépressifs majeurs', statut: 'amm', note: 'Écartée par le consensus 2026 (discussion, p. 10) : risque élevé de dépendance, cadre de prescription spécifique (ordonnance sécurisée, 28 jours). RCP : 2 comprimés/j au plus chez le sujet âgé fragile de moins de 55 kg ; hyponatrémies surtout chez le sujet âgé.', lignes: [] }
            ]
        },
        'Esketamine': {
            rcp: EMA('spravato'),
            indications: [
                { id: 'edm_resistant', libelle: 'Épisode dépressif caractérisé résistant, modéré à sévère, en association à un ISRS ou un IRSN', statut: 'amm', note: 'Pas de consensus chez le sujet âgé (consensus 2026, discussion p. 10). RCP 4.2 : dose initiale de 28 mg chez le sujet âgé.', lignes: [
                    L(3, 'Épisode dépressif caractérisé résistant', 'RCP', 'rubrique 4.1', 'Après échec d\'au moins deux antidépresseurs différents au cours de l\'épisode actuel.')] },
                { id: 'urgence_psychiatrique', libelle: 'Épisode dépressif caractérisé modéré à sévère constituant une urgence psychiatrique, traitement aigu à court terme, avec un antidépresseur oral', statut: 'amm', lignes: [] }
            ]
        },
        'Bupropion': {
            rcp: BDPM('64556383'),
            indications: [
                { id: 'sevrage_tabagique', libelle: 'Aide au sevrage tabagique avec soutien de la motivation, en cas de dépendance à la nicotine', statut: 'amm', note: 'Seule indication française (Zyban LP). RCP 4.2 : 150 mg/j en une prise chez le sujet âgé ; abaisse le seuil épileptogène (4.4).', lignes: [
                    L(2, 'sevrage tabagique', 'HAS_TABAC_2014', 'points clés', 'Varénicline et bupropion en seconde intention seulement, après les substituts nicotiniques.')] }
            ]
        },
        'Millepertuis': {
            rcp: BDPM('60448702'),
            indications: [
                { id: 'symptomes_depressifs_legers', libelle: 'Traitement à court terme des symptômes dépressifs légers', statut: 'amm', note: 'Inducteur puissant (CYP3A4, CYP2C9, CYP2C19, P-gp) : contre-indiqué avec AVK, digoxine, vérapamil, anticonvulsivants, immunosuppresseurs… (RCP 4.5). Aucune recommandation lue ne lui donne de place.', lignes: [] }
            ]
        },
        // ------------------------------------------------ Lot 6b-2 : benzodiazépines, hypnotiques, anxiolytiques
        'Diazepam': {
            rcp: BDPM('60290800'),
            indications: [
                { id: 'anxiete', libelle: 'Manifestations anxieuses sévères et/ou invalidantes, traitement symptomatique', statut: 'amm', note: NOTE_BEERS_BZD + ' RCP 4.2 : la plus faible dose possible chez le sujet âgé.', lignes: [BZD_LONGUE_TNC] },
                { id: 'sevrage_alcool', libelle: 'Prévention et traitement du delirium tremens et du sevrage alcoolique', statut: 'amm', lignes: [] }
            ]
        },
        'Clorazepate': {
            rcp: BDPM('67956742'),
            indications: [
                { id: 'anxiete', libelle: 'Manifestations anxieuses sévères et/ou invalidantes, traitement symptomatique', statut: 'amm', note: NOTE_BEERS_BZD + ' RCP 4.2 : diminuer la posologie de moitié chez le sujet âgé.', lignes: [BZD_LONGUE_TNC] },
                { id: 'sevrage_alcool', libelle: 'Prévention et traitement du delirium tremens et du sevrage alcoolique', statut: 'amm', lignes: [] }
            ]
        },
        'Bromazepam': {
            rcp: BDPM('66796142'),
            indications: [
                { id: 'anxiete', libelle: 'Manifestations anxieuses sévères et/ou invalidantes, traitement symptomatique', statut: 'amm', note: NOTE_SPC_ANXIO + ' ' + NOTE_BEERS_BZD + ' RCP 4.2 : 8 à 12 semaines au plus.', lignes: [] },
                { id: 'sevrage_alcool', libelle: 'Prévention et traitement du delirium tremens et du sevrage alcoolique', statut: 'amm', lignes: [] }
            ]
        },
        'Prazepam': {
            rcp: BDPM('62949690'),
            indications: [
                { id: 'anxiete', libelle: 'Manifestations anxieuses sévères et/ou invalidantes, traitement symptomatique', statut: 'amm', note: NOTE_SPC_ANXIO + ' ' + NOTE_BEERS_BZD, lignes: [] },
                { id: 'sevrage_alcool', libelle: 'Prévention et traitement du delirium tremens et du sevrage alcoolique', statut: 'amm', lignes: [] }
            ]
        },
        'Clotiazepam': {
            rcp: BDPM('65558647'),
            indications: [
                { id: 'anxiete', libelle: 'Manifestations anxieuses sévères et/ou invalidantes, traitement symptomatique', statut: 'amm', note: 'Non retenu par la SFGG dans les SPC (absence de preuve, p. 51). ' + NOTE_BEERS_BZD, lignes: [] },
                { id: 'sevrage_alcool', libelle: 'Prévention et traitement du delirium tremens et du sevrage alcoolique', statut: 'amm', lignes: [] }
            ]
        },
        'Clobazam': {
            rcp: BDPM('62905911'),
            indications: [
                { id: 'epilepsie', libelle: 'Épilepsies généralisées ou partielles, en association à un autre antiépileptique', statut: 'amm', note: 'Absent des listes NICE NG217 (5.1-5.2) lues au lot 6a-3. Exception Beers pour l\'épilepsie.', lignes: [] },
                { id: 'anxiete', libelle: 'Manifestations anxieuses sévères et/ou invalidantes, traitement symptomatique', statut: 'amm', note: NOTE_SPC_ANXIO + ' ' + NOTE_BEERS_BZD, lignes: [] },
                { id: 'sevrage_alcool', libelle: 'Prévention et traitement du delirium tremens et du sevrage alcoolique', statut: 'amm', lignes: [] }
            ]
        },
        'Clonazepam': {
            rcp: BDPM('68429141'),
            indications: [
                { id: 'epilepsie', libelle: 'Épilepsies généralisées ou partielles de l\'adulte et de l\'enfant (monothérapie temporaire ou association)', statut: 'amm', note: 'Seule indication française. Primo-prescription annuelle neurologue ou pédiatre, ordonnance sécurisée, 12 semaines. Absent des listes NICE NG217 (5.1-5.2). RCP 4.2 : la plus faible dose possible chez le sujet âgé.', lignes: [] }
            ]
        },
        'Chlordiazepoxide': {
            rcp: BDPM('67627992'),
            indications: [
                { id: 'anxiete_digestive', libelle: 'Manifestations anxieuses sévères avec troubles fonctionnels digestifs spasmodiques (association avec le clidinium, Librax)', statut: 'amm', lignes: [
                    EVITER('Plus de 75 ans, ou plus de 65 ans polypathologique', 'RCP', 'rubriques 4.3 et 4.4 (Librax)', 'Contre-indiqué.'),
                    EVITER(SA, 'BEERS_2023', 'tableau 2 p. 2060', 'Chlordiazépoxide, seul ou associé au clidinium : éviter.')] }
            ]
        },
        'Estazolam': {
            rcp: BDPM('69888457'),
            indications: [
                { id: 'insomnie', libelle: 'Troubles sévères du sommeil : insomnie occasionnelle ou transitoire', statut: 'amm', note: NOTE_BEERS_HYPNO + ' RCP : 4 semaines au plus, demi-dose chez le sujet âgé.', lignes: [HYPNO_BZD] }
            ]
        },
        'Loprazolam': {
            rcp: BDPM('69071035'),
            indications: [
                { id: 'insomnie', libelle: 'Insomnie occasionnelle ou transitoire sévère, traitement de courte durée', statut: 'amm', note: NOTE_BEERS_HYPNO + ' RCP : 4 semaines au plus, demi-dose chez le sujet âgé (accumulation).', lignes: [HYPNO_BZD] }
            ]
        },
        'Lormetazepam': {
            rcp: BDPM('64821401'),
            indications: [
                { id: 'insomnie', libelle: 'Insomnie sévère, traitement à court terme', statut: 'amm', note: NOTE_BEERS_HYPNO + ' Noctamide arrêté (2019-2020), génériques. RCP : 4 semaines au plus, posologie la plus faible chez le sujet âgé.', lignes: [HYPNO_BZD] }
            ]
        },
        'Nitrazepam': {
            rcp: BDPM('66205536'),
            indications: [
                { id: 'insomnie', libelle: 'Troubles sévères du sommeil : insomnie occasionnelle ou transitoire', statut: 'amm', note: NOTE_BEERS_HYPNO + ' RCP : 4 semaines au plus, 5 mg au plus chez le sujet âgé. Non remboursé.', lignes: [HYPNO_BZD] }
            ]
        },
        'Mélatonine': {
            rcp: EMA('circadin'),
            indications: [
                { id: 'insomnie_primaire', libelle: 'Insomnie primaire à partir de 55 ans, monothérapie de courte durée (13 semaines au plus)', statut: 'amm', note: 'Compléments alimentaires à la mélatonine non recommandés (ANSES, cité p. 79).', lignes: [
                    L(null, TNC, SPC, 'p. 79-80', 'Insomnie d\'un TNC (rythme veille-sommeil, qualité du sommeil, somnolence diurne) et syndrome du coucher de soleil : 2 mg LP 1 à 2 h avant le coucher, avec exposition lumineuse ; 1 à 4 mois dans les études.')] },
                { id: 'tcsp', libelle: 'Trouble du comportement en sommeil paradoxal', statut: 'hors_amm', lignes: [
                    L(null, 'TCSP', SPC, 'p. 79-80', 'Mélatonine à libération immédiate, 2 mg au coucher, paliers de 2 ou 3 mg par semaine, 25 mg au plus.')] }
            ]
        },
        'Daridorexant': {
            rcp: EMA('quviviq'),
            indications: [
                { id: 'insomnie_chronique', libelle: 'Insomnie présente depuis au moins 3 mois avec retentissement diurne significatif', statut: 'amm', note: 'SFGG 2024 (p. 79) : intérêt sur l\'endormissement et le temps de sommeil chez le sujet âgé sans TNC seulement. RCP 4.2 : données limitées après 75 ans, aucune après 85 ans ; réévaluer à 3 mois. Aucune place hiérarchisée publiée.', lignes: [] }
            ]
        },
        'Midazolam': {
            rcp: BDPM('60703989'),
            indications: [
                { id: 'sedation', libelle: 'Sédation vigile, anesthésie (prémédication, induction, entretien), sédation en soins intensifs', statut: 'amm', note: 'RCP 4.2 : après 60 ans, sédation vigile à 0,5-1 mg initialement, 3,5 mg au total en général. Exception Beers pour l\'anesthésie.', lignes: [] },
                { id: 'crise_comportementale_tnc', libelle: 'Crise comportementale d\'un trouble neurocognitif (voie sous-cutanée)', statut: 'hors_amm', lignes: [
                    L(null, TNC, SPC, 'p. 95-96', 'Après échec des approches non médicamenteuses et refus d\'un anxiolytique per os ; préféré aux benzodiazépines à demi-vie longue et aux antipsychotiques. 1 mg à la 1re prise, 3 mg par injection, 2 h entre deux prises, 9 mg/24 h au plus ; structure médicalisée.')] }
            ]
        },
        'Hydroxyzine': {
            rcp: BDPM('61519586'),
            indications: [
                { id: 'anxiete_mineure', libelle: 'Manifestations mineures de l\'anxiété chez l\'adulte', statut: 'amm', note: 'RCP 4.2 : demi-dose initiale, 50 mg/j au plus chez le sujet âgé ; allongement du QT (4.4).', lignes: [AH1_BEERS] },
                { id: 'premedication', libelle: 'Prémédication à l\'anesthésie générale', statut: 'amm', lignes: [AH1_BEERS] },
                { id: 'prurit', libelle: 'Traitement symptomatique du prurit', statut: 'amm', lignes: [
                    EVITER('1re ligne d\'un prurit', 'STOPP_START_2024', 'p. 18', 'STOPP : antihistaminique de 1re génération en 1re ligne d\'une allergie ou d\'un prurit.'), AH1_BEERS] }
            ]
        },
        'Doxylamine': {
            rcp: BDPM('62382724'),
            indications: [
                { id: 'insomnie', libelle: 'Insomnie occasionnelle de l\'adulte', statut: 'amm', note: 'RCP : 5 jours au plus ; prudence chez le sujet âgé (troubles cognitifs, sédation, chutes, 4.4).', lignes: [
                    EVITER('Insomnie', 'STOPP_START_2024', 'p. 18', 'STOPP : antihistaminique de 1re génération pour traiter une insomnie.'), AH1_BEERS] }
            ]
        },
        'Diphenhydramine': {
            rcp: BDPM('62444574'),
            indications: [
                { id: 'mal_transports', libelle: 'Prévention et traitement du mal des transports (diphénhydramine diacéfylline, Nautamine)', statut: 'amm', note: 'RCP 4.4 : sensibilité accrue du sujet âgé à l\'hypotension orthostatique, aux vertiges et à la sédation.', lignes: [AH1_BEERS] }
            ]
        },
        'Buspirone': {
            rcp: BDPM('63305905'),
            indications: [
                { id: 'tag', libelle: 'Anxiété généralisée ; anxiété réactionnelle, associée à une affection somatique ou au cours des névroses', statut: 'amm', note: 'Non benzodiazépinique. RCP 4.2 : pas d\'adaptation liée à l\'âge. Aucune recommandation lue ne lui donne de place.', lignes: [] }
            ]
        },
        // ------------------------------------------------ Lot 6b-3 : antipsychotiques restants
        'Chlorpromazine': {
            rcp: BDPM('62816804'),
            indications: [
                { id: 'psychose', libelle: 'États psychotiques aigus et chroniques (schizophrénies, délires chroniques non schizophréniques)', statut: 'amm', note: 'STOPP p. 20 : exception de la chlorpromazine dans le hoquet persistant. RCP 4.2 : demi-dose initiale chez le sujet âgé.', lignes: [PHENO_PSY] },
                SPC_FOND_AP1()
            ]
        },
        'Levomepromazine': {
            rcp: BDPM('68270422'),
            indications: [
                { id: 'psychose', libelle: 'États psychotiques aigus et chroniques (schizophrénies, délires chroniques non schizophréniques)', statut: 'amm', note: 'STOPP p. 20 : exception de la lévomépromazine antiémétique en soins palliatifs.', lignes: [PHENO_PSY] },
                { id: 'edm_severe_assoc', libelle: 'Formes sévères d\'épisode dépressif majeur, en association à un antidépresseur (4 à 6 premières semaines)', statut: 'amm', lignes: [] },
                SPC_FOND_AP1()
            ]
        },
        'Propericiazine': {
            rcp: BDPM('64775943'),
            indications: [
                { id: 'psychose', libelle: 'États psychotiques aigus et chroniques (schizophrénies, délires chroniques non schizophréniques)', statut: 'amm', lignes: [PHENO_PSY] },
                SPC_FOND_AP1()
            ]
        },
        'Pipotiazine': {
            rcp: BDPM('69069251'),
            indications: [
                { id: 'psychose_chronique', libelle: 'Traitement au long cours des états psychotiques chroniques (forme retard IM)', statut: 'amm', note: 'Arrêt de commercialisation déclaré le 30/08/2025 (BDPM). ' + NOTE_AP_RETARD, lignes: [PHENO_PSY] }
            ]
        },
        'Loxapine': {
            rcp: BDPM('69893582'),
            indications: [
                { id: 'psychose', libelle: 'États psychotiques aigus et chroniques (schizophrénies, délires chroniques non schizophréniques)', statut: 'amm', note: 'RCP 4.2 : doses diminuées de moitié chez le sujet âgé ; 4.4 : non indiquée dans la psychose liée à une démence.', lignes: [] },
                { id: 'agitation_psychotique', libelle: 'États d\'agitation, d\'agressivité et anxiété associée à des troubles psychotiques ou de la personnalité (court terme)', statut: 'amm', note: 'SFGG 2024 (p. 42) : rôle possible dans la crise comportementale, pas en traitement de fond.', lignes: [] },
                SPC_FOND_AP1('p. 38', 'Antipsychotique de 1re génération (effets extrapyramidaux, anticholinergiques) : déconseillé comme traitement de fond ; usage discuté dans la crise comportementale.')
            ]
        },
        'Amisulpride': {
            rcp: BDPM('64726693'),
            indications: [
                { id: 'schizophrenie', libelle: 'Traitement de la schizophrénie', statut: 'amm', note: 'SFGG 2024 (p. 41) : alternative possible aux autres antipsychotiques atypiques dans les SPC, mais niveau de preuve insuffisant pour la recommander. RCP : précaution chez le sujet âgé (hypotension, sédation).', lignes: [
                    L(1, 'Schizophrénie à début tardif', SPC, 'p. 41', 'Traitement de choix dans la schizophrénie tardive (peu d\'effets parkinsoniens et anticholinergiques à faible dose).')] }
            ]
        },
        'Sulpiride': {
            rcp: BDPM('67208161'),
            indications: [
                { id: 'psychose', libelle: 'États psychotiques aigus et chroniques (schizophrénies, délires chroniques non schizophréniques)', statut: 'amm', lignes: [] },
                { id: 'anxiete', libelle: 'Anxiété de l\'adulte, traitement symptomatique de courte durée en cas d\'échec des thérapeutiques habituelles (50 mg)', statut: 'amm', rcp: BDPM('62344129'), lignes: [
                    L(2, 'adulte', 'RCP', 'rubrique 4.1 (Dogmatil 50 mg)', 'Après échec des thérapeutiques habituelles, courte durée.')] },
                SPC_FOND_AP1()
            ]
        },
        'Pipamperone': {
            rcp: BDPM('64210075'),
            indications: [
                { id: 'agitation_psychotique', libelle: 'Agitation et agressivité au cours des états psychotiques aigus et chroniques (courte durée)', statut: 'amm', lignes: [] },
                SPC_FOND_AP1('p. 42', 'Antipsychotique classique : non recommandé dans les SPC ; le RCP (4.4) précise qu\'il n\'est pas indiqué dans les troubles du comportement liés à la démence.')
            ]
        },
        'Flupentixol': {
            rcp: BDPM('62571671'),
            indications: [
                { id: 'psychose', libelle: 'États psychotiques aigus et chroniques (schizophrénies, délires chroniques non schizophréniques)', statut: 'amm', note: 'Forme retard (Fluanxol LP) : ' + NOTE_AP_RETARD, lignes: [] },
                { id: 'agitation_psychotique', libelle: 'Agitation et agressivité au cours des états psychotiques aigus et chroniques (courte durée)', statut: 'amm', lignes: [] },
                SPC_FOND_AP1()
            ]
        },
        'Zuclopenthixol': {
            rcp: BDPM('61323662'),
            indications: [
                { id: 'psychose', libelle: 'États psychotiques chroniques (schizophrénies, délires chroniques non schizophréniques)', statut: 'amm', note: 'Forme retard (Clopixol AP) : ' + NOTE_AP_RETARD, lignes: [] },
                { id: 'agitation_psychotique', libelle: 'Agitation et agressivité au cours des états psychotiques aigus et chroniques (courte durée)', statut: 'amm', lignes: [] },
                SPC_FOND_AP1()
            ]
        },
        'Pimozide': {
            rcp: BDPM('62495939'),
            indications: [
                { id: 'psychose', libelle: 'États psychotiques chroniques (schizophrénies, délires chroniques non schizophréniques)', statut: 'amm', lignes: [] },
                { id: 'chorees_tics', libelle: 'Chorées et maladie des tics de Gilles de la Tourette', statut: 'amm', lignes: [] },
                SPC_FOND_AP1()
            ]
        },
        'Paliperidone': {
            rcp: EMA('xeplion'),
            indications: [
                { id: 'schizophrenie_entretien', libelle: 'Traitement d\'entretien de la schizophrénie chez l\'adulte stabilisé par la palipéridone ou la rispéridone (forme injectable à action prolongée)', statut: 'amm', note: 'RCP 4.2 : efficacité et sécurité non établies après 65 ans ; 4.4 : non étudiée chez le sujet âgé dément. ' + NOTE_AP_RETARD, lignes: [] }
            ]
        },
        'Asenapine': {
            rcp: EMA('sycrest'),
            indications: [
                { id: 'manie', libelle: 'Épisodes maniaques modérés à sévères des troubles bipolaires de type I de l\'adulte', statut: 'amm', note: 'RCP 4.2 : données limitées après 65 ans, précaution ; non recommandée dans la psychose démentielle (4.4).', lignes: [] }
            ]
        },
        'Pimavansérine': {
            rcp: 'https://ansm.sante.fr/tableau-acces-derogatoire/nuplazid',
            indications: [
                { id: 'psychose_parkinson', libelle: 'Hallucinations et idées délirantes sévères de la maladie de Parkinson, après échec des traitements disponibles', statut: 'aac', source_statut: 'ANSM_AAC_PIMAVANSERINE', lignes: [
                    L(2, 'Maladie de Parkinson', 'ANSM_AAC_PIMAVANSERINE', 'critères d\'octroi', 'Après échec des traitements disponibles.')] },
                { id: 'psychose_mcl', libelle: 'Hallucinations et idées délirantes sévères de la maladie à corps de Lewy, après échec des traitements disponibles', statut: 'aac', source_statut: 'ANSM_AAC_PIMAVANSERINE', note: 'SFGG 2024 (p. 41) : AAC dans les formes réfractaires.', lignes: [
                    L(2, 'Maladie à corps de Lewy', 'ANSM_AAC_PIMAVANSERINE', 'critères d\'octroi', 'Après échec des traitements disponibles.')] }
            ]
        },
        'Nicotine': {
            rcp: BDPM('69005619'),
            indications: [
                { id: 'sevrage_tabagique', libelle: 'Dépendance tabagique : soulager les symptômes du sevrage chez le fumeur désireux d\'arrêter', statut: 'amm', note: 'RCP 5.2 : pas d\'adaptation chez le sujet âgé.', lignes: [
                    L(1, 'sevrage tabagique', 'HAS_TABAC_2014', 'points clés', 'Les substituts nicotiniques peuvent être prescrits en première intention.')] }
            ]
        },
        // ------------------------------------------------ Lot 7a : antisécrétoires, pansements, rifaximine
        'Omeprazole': {
            rcp: BDPM('67995040'),
            indications: [
                { id: 'ugd', libelle: 'Ulcères gastriques et duodénaux : traitement et prévention des récidives', statut: 'amm', note: NOTE_IPP, lignes: [ANTISEC_UGD] },
                { id: 'eradication_hp', libelle: 'Éradication d\'Helicobacter pylori dans la maladie ulcéreuse gastroduodénale, avec des antibiotiques', statut: 'amm', lignes: IPP_HP },
                { id: 'ulcere_ains', libelle: 'Traitement des ulcères gastriques et duodénaux associés aux AINS', statut: 'amm', lignes: [IPP_AINS_CICAT] },
                { id: 'prevention_ains', libelle: 'Prévention des ulcères gastriques et duodénaux associés aux AINS chez les patients à risque', statut: 'amm', lignes: IPP_AINS_PREV },
                { id: 'oesophagite', libelle: 'Œsophagite par reflux', statut: 'amm', note: NOTE_IPP, lignes: [IPP_OESO] },
                { id: 'oesophagite_entretien', libelle: 'Traitement d\'entretien après cicatrisation d\'une œsophagite par reflux', statut: 'amm', lignes: [IPP_ENTRETIEN] },
                { id: 'rgo_symptomatique', libelle: 'Reflux gastro-œsophagien symptomatique', statut: 'amm', lignes: [IPP_RGO] },
                { id: 'zollinger_ellison', libelle: 'Syndrome de Zollinger-Ellison', statut: 'amm', lignes: [IPP_ZE] },
                IPP_ASPIRINE
            ]
        },
        'Esomeprazole': {
            rcp: BDPM('65021832'),
            indications: [
                { id: 'oesophagite', libelle: 'Œsophagite érosive par reflux', statut: 'amm', note: NOTE_IPP, lignes: [IPP_OESO] },
                { id: 'oesophagite_entretien', libelle: 'Traitement d\'entretien et prévention des récidives après cicatrisation d\'une œsophagite par reflux', statut: 'amm', lignes: [IPP_ENTRETIEN] },
                { id: 'rgo_symptomatique', libelle: 'Traitement symptomatique du reflux gastro-œsophagien', statut: 'amm', lignes: [IPP_RGO] },
                { id: 'eradication_hp', libelle: 'Éradication d\'Helicobacter pylori (cicatrisation de l\'ulcère duodénal, prévention de la récidive), avec des antibiotiques', statut: 'amm', lignes: IPP_HP },
                { id: 'ulcere_ains', libelle: 'Cicatrisation des ulcères gastriques associés aux AINS, AINS poursuivi', statut: 'amm', lignes: [IPP_AINS_CICAT] },
                { id: 'prevention_ains', libelle: 'Prévention des ulcères gastroduodénaux associés aux AINS chez les patients à risque', statut: 'amm', lignes: IPP_AINS_PREV },
                { id: 'relais_hemorragie', libelle: 'Poursuite du traitement après prévention par voie IV des récidives hémorragiques d\'ulcère gastroduodénal', statut: 'amm', note: 'Aucune recommandation lue ne la hiérarchise.', lignes: [] },
                { id: 'zollinger_ellison', libelle: 'Syndrome de Zollinger-Ellison', statut: 'amm', lignes: [IPP_ZE] },
                IPP_ASPIRINE
            ]
        },
        'Lansoprazole': {
            rcp: BDPM('60793029'),
            indications: [
                { id: 'ugd', libelle: 'Ulcères duodénaux et gastriques', statut: 'amm', note: NOTE_IPP, lignes: [ANTISEC_UGD] },
                { id: 'oesophagite', libelle: 'Œsophagite par reflux', statut: 'amm', note: NOTE_IPP, lignes: [IPP_OESO] },
                { id: 'oesophagite_entretien', libelle: 'Prévention de l\'œsophagite par reflux', statut: 'amm', lignes: [IPP_ENTRETIEN] },
                { id: 'eradication_hp', libelle: 'Éradication d\'Helicobacter pylori (ulcères associés), avec des antibiotiques', statut: 'amm', lignes: IPP_HP },
                { id: 'ulcere_ains', libelle: 'Ulcères gastriques et duodénaux bénins induits par les AINS, AINS poursuivi', statut: 'amm', lignes: [IPP_AINS_CICAT] },
                { id: 'prevention_ains', libelle: 'Prévention des ulcères induits par les AINS chez les patients à risque nécessitant un AINS au long cours', statut: 'amm', lignes: IPP_AINS_PREV },
                { id: 'rgo_symptomatique', libelle: 'Reflux gastro-œsophagien symptomatique', statut: 'amm', lignes: [IPP_RGO] },
                { id: 'zollinger_ellison', libelle: 'Syndrome de Zollinger-Ellison', statut: 'amm', lignes: [IPP_ZE] },
                IPP_ASPIRINE
            ]
        },
        'Pantoprazole': {
            rcp: BDPM('68538895'),
            indications: [
                { id: 'eradication_hp', libelle: 'Éradication d\'Helicobacter pylori et prévention de la rechute des ulcères associés, avec deux antibiotiques (40 mg)', statut: 'amm', lignes: IPP_HP },
                { id: 'ugd', libelle: 'Ulcères duodénaux et gastriques (40 mg)', statut: 'amm', note: NOTE_IPP, lignes: [ANTISEC_UGD] },
                { id: 'oesophagite', libelle: 'Formes modérées et sévères d\'œsophagite par reflux (40 mg)', statut: 'amm', note: NOTE_IPP, lignes: [IPP_OESO] },
                { id: 'zollinger_ellison', libelle: 'Syndrome de Zollinger-Ellison et hypersécrétions acides pathologiques (40 mg)', statut: 'amm', lignes: [IPP_ZE] },
                { id: 'rgo_symptomatique', libelle: 'Reflux gastro-œsophagien symptomatique (20 mg)', statut: 'amm', rcp: BDPM('60670457'), lignes: [IPP_RGO] },
                { id: 'oesophagite_entretien', libelle: 'Traitement à long terme et prévention des récidives d\'œsophagite par reflux (20 mg)', statut: 'amm', rcp: BDPM('60670457'), lignes: [IPP_ENTRETIEN] },
                { id: 'prevention_ains', libelle: 'Prévention des ulcères induits par les AINS non sélectifs chez les patients à risque sous AINS continu (20 mg)', statut: 'amm', rcp: BDPM('60670457'), lignes: IPP_AINS_PREV },
                IPP_ASPIRINE
            ]
        },
        'Rabeprazole': {
            rcp: BDPM('62909137'),
            indications: [
                { id: 'ugd', libelle: 'Ulcère duodénal évolutif, ulcère gastrique évolutif bénin', statut: 'amm', note: NOTE_IPP, lignes: [ANTISEC_UGD] },
                { id: 'oesophagite', libelle: 'Œsophagite érosive ou ulcérative symptomatique par reflux', statut: 'amm', note: NOTE_IPP, lignes: [IPP_OESO] },
                { id: 'oesophagite_entretien', libelle: 'Traitement d\'entretien des œsophagites par reflux', statut: 'amm', lignes: [IPP_ENTRETIEN] },
                { id: 'rgo_symptomatique', libelle: 'Traitement symptomatique du reflux gastro-œsophagien modéré à très sévère', statut: 'amm', lignes: [IPP_RGO] },
                { id: 'zollinger_ellison', libelle: 'Syndrome de Zollinger-Ellison', statut: 'amm', lignes: [IPP_ZE] },
                { id: 'eradication_hp', libelle: 'Éradication d\'Helicobacter pylori dans la maladie ulcéreuse gastroduodénale, avec des antibiotiques', statut: 'amm', lignes: IPP_HP },
                IPP_ASPIRINE
            ]
        },
        'Famotidine': {
            rcp: BDPM('60005856'),
            indications: [
                { id: 'ugd', libelle: 'Ulcère duodénal, ulcère gastrique bénin', statut: 'amm', lignes: [ANTISEC_UGD] },
                { id: 'prevention_recidive_ud', libelle: 'Prévention des récidives de l\'ulcère duodénal', statut: 'amm', note: 'Aucune recommandation lue ne la hiérarchise.', lignes: [] },
                { id: 'zollinger_ellison', libelle: 'Syndrome de Zollinger-Ellison', statut: 'amm', note: 'HAS 2020 (p. 11) : les IPP sont le traitement de 1re intention ; aucun rang n\'est donné aux anti-H2.', lignes: [] },
                { id: 'rgo_symptomatique', libelle: 'Traitement symptomatique de l\'œsophagite par reflux de faible intensité', statut: 'amm', lignes: [IPP_RGO] }
            ]
        },
        'Cimetidine': {
            rcp: BDPM('68053454'),
            indications: [
                { id: 'rgo_symptomatique', libelle: 'Traitement symptomatique du reflux gastro-œsophagien', statut: 'amm', note: 'Inhibiteur enzymatique (CYP) : interactions à vérifier.', lignes: [IPP_RGO] },
                { id: 'mendelson', libelle: 'Alcalinisation du liquide gastrique pour prévenir un syndrome de Mendelson (anesthésie obstétricale)', statut: 'amm', lignes: [] },
                { id: 'ugd_ir_ih', libelle: 'Ulcère gastroduodénal et œsophagite par reflux, en cas d\'insuffisance rénale ou hépatique sévère', statut: 'amm', note: 'Aucune recommandation lue ne la hiérarchise.', lignes: [] }
            ]
        },
        'Sucralfate': {
            rcp: BDPM('64577534'),
            indications: [
                { id: 'ugd', libelle: 'Ulcères gastriques et duodénaux évolutifs', statut: 'amm', note: 'HAS 2020 (p. 9) place les antisécrétoires (IPP ou anti-H2) en traitement de l\'ulcère ; le sucralfate n\'y est pas hiérarchisé. Sel d\'aluminium : constipation, chélation (espacer les prises).', lignes: [] },
                { id: 'entretien_ud', libelle: 'Traitement d\'entretien des ulcères duodénaux sans Helicobacter pylori ou après échec de l\'éradication', statut: 'amm', lignes: [] }
            ]
        },
        'Alginate de sodium / bicarbonate': {
            rcp: BDPM('66116589'),
            indications: [
                { id: 'rgo_symptomatique', libelle: 'Traitement symptomatique du reflux gastro-œsophagien', statut: 'amm', note: 'Apport sodé (bicarbonate) à considérer dans l\'insuffisance cardiaque ou l\'HTA.', lignes: [IPP_RGO] }
            ]
        },
        "Phosphate d'aluminium": {
            rcp: BDPM('61421786'),
            indications: [
                { id: 'douleurs_oeso_gastro', libelle: 'Traitement symptomatique des manifestations douloureuses des affections œso-gastro-duodénales', statut: 'amm', note: 'STOPP p. 14 : antiacide à base d\'aluminium à éviter en cas de constipation chronique lorsque des alternatives existent (laissé à l\'analyse, qui connaît le terrain).', lignes: [IPP_RGO] }
            ]
        },
        'Rifaximine': {
            rcp: BDPM('63467355'),
            indications: [
                { id: 'prevention_eh', libelle: 'Prévention des rechutes d\'encéphalopathie hépatique clinique (adulte)', statut: 'amm', note: 'RCP 5.1 : 91 % des patients de l\'essai pivot recevaient du lactulose. EASL 2022 (p. 814) : à envisager avant un TIPS programmé chez le patient aux antécédents d\'EH clinique ; dans l\'EH minime, disaccharide non absorbable « et/ou » rifaximine à titre d\'épreuve (p. 812, texte, non gradé).', lignes: [
                    L(2, 'récidive dans les 6 mois du 1er épisode', 'EASL_EH_2022', 'p. 813', 'En ajout au lactulose, qui est la 1re ligne dès le 1er épisode d\'EH clinique (p. 813).')] }
            ]
        },
        // ------------------------------------------------ Lot 7b-1 : laxatifs, antidiarrhéique
        'Macrogol': {
            rcp: BDPM('60885246'),
            indications: [
                { id: 'constipation', libelle: 'Traitement symptomatique de la constipation (adulte)', statut: 'amm', precision: { indication_peg: 'constipation' }, lignes: [
                    LAX_OSMO,
                    L(1, 'constipation du sujet hospitalisé en gériatrie', 'STOPP_START_2024', 'protocole p. 32', 'Macrogol 1 sachet/j si les mesures hygiéno-diététiques ne suffisent pas ; 2-3 sachets/j sur avis médical, puis 1-2 sachets/j au long cours.')] },
                { id: 'constipation_opioides', libelle: 'Constipation sous opioïde (prévention et traitement)', statut: 'amm', lignes: [LAX_OPIO] },
                { id: 'impaction_fecale', libelle: 'Traitement de l\'impaction fécale (adulte)', statut: 'amm', note: 'Aucune recommandation lue ne la hiérarchise.', lignes: [] },
                { id: 'preparation_colique', libelle: 'Lavage intestinal avant un examen nécessitant un intestin propre (endoscopie, radiologie)', statut: 'amm', rcp: BDPM('61095956'), precision: { indication_peg: 'preparation' }, note: '2 à 4 L en quelques heures : charge hydrique, ionogramme, risque d\'inhalation si dysphagie (signalé par l\'analyse).', lignes: [] }
            ]
        },
        'Lactulose': {
            rcp: BDPM('62729121'),
            indications: [
                { id: 'constipation', libelle: 'Traitement symptomatique de la constipation', statut: 'amm', lignes: [LAX_OSMO] },
                { id: 'constipation_opioides', libelle: 'Constipation sous opioïde (prévention et traitement)', statut: 'amm', lignes: [LAX_OPIO] },
                { id: 'encephalopathie_hepatique', libelle: 'Encéphalopathie hépatique', statut: 'amm', lignes: [
                    L(1, 'prévention des récidives après le 1er épisode', 'EASL_EH_2022', 'p. 813', 'Lactulose titré pour 2-3 selles/j ; la rifaximine s\'y ajoute en cas de récidive dans les 6 mois (p. 813).'),
                    L(1, 'EH minime (covert)', 'EASL_EH_2022', 'p. 812', 'Disaccharide non absorbable (LoE 3, forte).')] }
            ]
        },
        'Lactitol': {
            rcp: BDPM('66100784'),
            indications: [
                { id: 'constipation', libelle: 'Traitement symptomatique de la constipation', statut: 'amm', lignes: [LAX_OSMO] },
                { id: 'encephalopathie_hepatique', libelle: 'Encéphalopathie hépatique', statut: 'amm', note: 'EASL 2022 nomme le lactulose en prévention secondaire (p. 813) ; le lactitol n\'y est hiérarchisé que dans l\'EH minime, avec les disaccharides non absorbables.', lignes: [
                    L(1, 'EH minime (covert)', 'EASL_EH_2022', 'p. 812', 'Disaccharide non absorbable (LoE 3, forte).')] }
            ]
        },
        'Sorbitol': {
            rcp: BDPM('67851645'),
            indications: [
                { id: 'constipation_occasionnelle', libelle: 'Constipation occasionnelle de l\'adulte', statut: 'amm', note: 'Indication de courte durée ; START p. 30 vise la constipation chronique (lactulose, macrogol).', lignes: [] },
                { id: 'dyspepsie', libelle: 'Traitement d\'appoint des troubles dyspeptiques (digestion difficile, ballonnements)', statut: 'amm', lignes: [] }
            ]
        },
        'Sterculia': {
            rcp: BDPM('69973822'),
            indications: [
                { id: 'constipation', libelle: 'Traitement symptomatique de la constipation (médicament à base de plantes)', statut: 'amm', note: NOTE_LEST + ' START p. 41 cite la gomme de sterculia parmi les laxatifs sous opioïde ; l\'analyse garde l\'alerte d\'obstruction.', lignes: [LAX_FIBRES] }
            ]
        },
        'Ispaghul': {
            rcp: BDPM('61467730'),
            indications: [
                { id: 'constipation', libelle: 'Traitement symptomatique de la constipation (médicament à base de plantes)', statut: 'amm', note: NOTE_LEST + ' Contre-indiqué en cas de troubles de la déglutition (RCP).', lignes: [LAX_FIBRES] }
            ]
        },
        'Bisacodyl': {
            rcp: BDPM('65323898'),
            indications: [
                { id: 'constipation_occasionnelle', libelle: 'Traitement symptomatique de la constipation occasionnelle', statut: 'amm', note: 'RCP 4.4 : usage prolongé (plus de 10 jours) déconseillé ; prudence chez le sujet âgé à l\'équilibre hydrique précaire.', lignes: [
                    L(2, 'absence de selles malgré le macrogol', 'STOPP_START_2024', 'protocole p. 32', 'Bisacodyl 5 mg (ou suppositoire de glycérine) en ajout au macrogol, sur avis médical, arrêté à la reprise des selles.')] }
            ]
        },
        'Sennosides': {
            rcp: BDPM('69149943'),
            indications: [
                { id: 'constipation_occasionnelle', libelle: 'Traitement symptomatique de courte durée de la constipation occasionnelle', statut: 'amm', note: 'RCP 4.4 : utilisation prolongée déconseillée. Aucune recommandation lue ne le hiérarchise (le protocole p. 32 nomme le bisacodyl).', lignes: [] }
            ]
        },
        'Paraffine': {
            rcp: BDPM('62679978'),
            indications: [
                { id: 'constipation_occasionnelle', libelle: 'Traitement symptomatique de la constipation occasionnelle', statut: 'amm', note: 'RCP 4.3 : contre-indiquée en cas de troubles de la déglutition (inhalation bronchique) ; 4.4 : prudence chez la personne débilitée ou allongée.', lignes: [
                    EVITER(SA, 'BEERS_2023', 'tableau 2 p. 2062', 'Huile minérale par voie orale : risque d\'inhalation, alternatives plus sûres.')] }
            ]
        },
        'Loperamide': {
            rcp: BDPM('61651634'),
            indications: [
                { id: 'diarrhee', libelle: 'Traitement symptomatique des diarrhées aiguës et chroniques', statut: 'amm', note: 'Ne dispense pas de la réhydratation (RCP 4.1). Aucune recommandation lue ne le hiérarchise.', lignes: [] }
            ]
        },
        // ------------------------------------------------ Lot 7b-2 : antiémétiques, antispasmodiques
        'Metoclopramide': {
            rcp: BDPM('63177843'),
            indications: [
                { id: 'nausees_vomissements', libelle: 'Traitement symptomatique des nausées et vomissements, y compris de la crise migraineuse', statut: 'amm', note: 'RCP 4.2 : 5 jours au plus ; dose réduite chez le sujet âgé (rein, foie, fragilité). STOPP p. 14 : à éviter en cas de symptômes extrapyramidaux.', lignes: [
                    EVITER(SA, 'BEERS_2023', 'tableau 2 p. 2062', 'Éviter (effets extrapyramidaux, dyskinésie tardive), sauf gastroparésie, 12 semaines au plus.')] },
                { id: 'prevention_chimio_radio', libelle: 'Prévention des nausées et vomissements retardés des antimitotiques, et de ceux de la radiothérapie', statut: 'amm', note: 'Beers 2023 (p. 2062) : éviter hors gastroparésie ; la MASCC/ESMO le cite parmi les antiémétiques possibles en monothérapie quand le risque émétique est faible.', lignes: [
                    L(null, 'chimiothérapie à faible risque émétique', 'MASCC_ESMO_2023', 'risque faible (II B)', 'Un seul antiémétique : dexaméthasone, sétron ou antidopaminergique (métoclopramide).')] }
            ]
        },
        'Domperidone': {
            rcp: BDPM('63630635'),
            indications: [
                { id: 'nausees_vomissements', libelle: 'Soulagement des nausées et vomissements', statut: 'amm', note: 'RCP : une semaine au plus (4.2) ; contre-indiquée si QTc allongé ou cardiopathie (4.3) ; risque d\'arythmie ventriculaire grave plus élevé après 60 ans (4.4). Aucune recommandation lue ne la hiérarchise.', lignes: [] }
            ]
        },
        'Ondansetron': {
            rcp: BDPM('68663863'),
            indications: [
                { id: 'cinv', libelle: 'Prévention des nausées et vomissements aigus de la chimiothérapie moyennement émétisante', statut: 'amm', note: 'Allonge le QT (STOPP : à éviter si QTc allongé) ; allongement plus marqué après 75 ans (RCP 5.2).', lignes: [
                    L(1, 'chimiothérapie à risque émétique modéré', 'MASCC_ESMO_2023', 'risque modéré (II C)', 'Sétron + dexaméthasone le jour de la chimiothérapie ; associé à un anti-NK1 si risque élevé.')] },
                { id: 'rinv', libelle: 'Prévention et traitement des nausées et vomissements de la radiothérapie hautement émétisante', statut: 'amm', note: 'Volet radiothérapie de la MASCC/ESMO non relu.', lignes: [] }
            ]
        },
        'Aprepitant': {
            rcp: EMA('emend'),
            indications: [
                { id: 'cinv', libelle: 'Prévention des nausées et vomissements de la chimiothérapie hautement ou moyennement émétisante (80 et 125 mg)', statut: 'amm', lignes: [CINV_NK1] },
                { id: 'nvpo', libelle: 'Prévention des nausées et vomissements postopératoires (40 mg)', statut: 'amm', note: 'Aucune recommandation lue ne le hiérarchise.', lignes: [] }
            ]
        },
        'Fosaprepitant': {
            rcp: EMA('ivemend'),
            indications: [
                { id: 'cinv', libelle: 'Prévention des nausées et vomissements de la chimiothérapie hautement ou moyennement émétisante', statut: 'amm', lignes: [CINV_NK1] }
            ]
        },
        'Scopolamine': {
            rcp: BDPM('63958849'),
            indications: [
                { id: 'mal_transports', libelle: 'Prévention des symptômes du mal des transports (dispositif transdermique)', statut: 'amm', note: 'RCP 4.4 : prudence chez le sujet âgé ; confusion et hallucinations possibles.', lignes: [
                    EVITER(SA, 'BEERS_2023', 'tableau 2 p. 2062', 'Scopolamine, fortement anticholinergique : éviter.')] },
                { id: 'rales_agoniques', libelle: 'Râles agoniques par excès de sécrétions salivaires, en soins palliatifs', statut: 'amm', note: 'Aucune recommandation lue ne la hiérarchise ; en fin de vie, le bénéfice attendu prime sur la charge anticholinergique.', lignes: [] }
            ]
        },
        'Clidinium': {
            rcp: BDPM('67627992'),
            indications: [
                { id: 'anxiete_digestive', libelle: 'Manifestations anxieuses sévères avec troubles fonctionnels digestifs spasmodiques (association avec le chlordiazépoxide, Librax)', statut: 'amm', lignes: [
                    EVITER('Plus de 75 ans, ou plus de 65 ans polypathologique', 'RCP', 'rubriques 4.3 et 4.4 (Librax)', 'Contre-indiqué.'),
                    EVITER(SA, 'BEERS_2023', 'tableau 2 p. 2062', 'Antispasmodique fortement anticholinergique (clidinium-chlordiazépoxide) : éviter.')] }
            ]
        },
        'Tiemonium': {
            rcp: 'https://agence-prd.ansm.sante.fr/php/ecodex/rcp/R0202391.htm',
            indications: [
                { id: 'douleurs_digestives', libelle: 'Manifestations douloureuses aiguës des troubles fonctionnels du tube digestif et des voies biliaires', statut: 'amm', note: 'Ammonium quaternaire anticholinergique ; non cité par Beers 2023. ' + NOTE_SPASMO, lignes: [] },
                { id: 'douleurs_urinaires_gyneco', libelle: 'Manifestations douloureuses gynécologiques et urinaires spasmodiques', statut: 'amm', lignes: [] }
            ]
        },
        'Phloroglucinol': {
            rcp: BDPM('68081368'),
            indications: [
                { id: 'douleurs_digestives', libelle: 'Douleurs liées aux troubles fonctionnels du tube digestif et des voies biliaires', statut: 'amm', note: 'Non anticholinergique. ' + NOTE_SPASMO, lignes: [] },
                { id: 'colique_nephretique', libelle: 'Manifestations spasmodiques douloureuses aiguës des voies urinaires (coliques néphrétiques)', statut: 'amm', lignes: [] },
                { id: 'douleurs_gyneco', libelle: 'Manifestations spasmodiques douloureuses en gynécologie', statut: 'amm', lignes: [] }
            ]
        },
        'Trimebutine': {
            rcp: BDPM('60246750'),
            indications: [
                { id: 'tfi', libelle: 'Douleurs, troubles du transit et inconfort intestinal des troubles fonctionnels intestinaux', statut: 'amm', note: NOTE_SPASMO, lignes: [] }
            ]
        },
        'Mebeverine': {
            rcp: BDPM('61703401'),
            indications: [
                { id: 'douleurs_digestives', libelle: 'Douleurs et inconfort intestinal des troubles fonctionnels du tube digestif et des voies biliaires', statut: 'amm', note: 'Non anticholinergique. ' + NOTE_SPASMO, lignes: [] }
            ]
        },
        'Alverine': {
            rcp: BDPM('61204836'),
            indications: [
                { id: 'tfi_meteorisme', libelle: 'Manifestations fonctionnelles intestinales, notamment avec météorisme (association avec la siméticone, Météospasmyl)', statut: 'amm', note: NOTE_SPASMO, lignes: [] }
            ]
        },
        'Anetholtrithione': {
            rcp: BDPM('69980699'),
            indications: [
                { id: 'hyposialie', libelle: 'Traitement d\'appoint des hyposialies (médicamenteuses, post-radiothérapiques, de la sénescence) et des insuffisances de sécrétion lacrymale', statut: 'amm', note: 'Devant une bouche sèche, rechercher d\'abord un médicament anticholinergique en cause. Aucune recommandation lue ne la hiérarchise.', lignes: [] }
            ]
        },
        // ------------------------------------------------ Lot 8a : BPCO et asthme
        'Tiotropium': {
            rcp: BDPM('62828920'),
            indications: [
                { id: 'bpco', libelle: 'BPCO : traitement bronchodilatateur continu (seul)', statut: 'amm', precision: { composition: 'seul' }, note: 'STOPP p. 22 : LAMA à éviter en cas de glaucome à angle fermé ou d\'obstacle à la vidange vésicale.', lignes: [BPCO_BD1] },
                { id: 'bpco_laba', libelle: 'BPCO : traitement bronchodilatateur continu, associé à l\'olodatérol (Spiolto)', statut: 'amm', rcp: BDPM('63620349'), precision: { composition: 'laba' }, lignes: [BPCO_DOUBLE] },
                { id: 'asthme_severe', libelle: 'Asthme sévère avec exacerbation dans l\'année : traitement additionnel continu (Respimat)', statut: 'amm', lignes: [ASTHME_TRIPLE] }
            ]
        },
        'Umeclidinium': {
            rcp: EMA('incruse-ellipta'),
            indications: [
                { id: 'bpco', libelle: 'BPCO : traitement bronchodilatateur continu (Incruse)', statut: 'amm', precision: { composition: 'seul' }, note: 'STOPP p. 22 : glaucome à angle fermé, obstacle à la vidange vésicale.', lignes: [BPCO_BD1] },
                { id: 'bpco_laba', libelle: 'BPCO : traitement bronchodilatateur continu, associé au vilantérol (Anoro)', statut: 'amm', rcp: EMA('anoro-ellipta'), precision: { composition: 'laba' }, lignes: [BPCO_DOUBLE] },
                { id: 'bpco_triple', libelle: 'BPCO modérée à sévère insuffisamment traitée par corticoïde + LABA : trithérapie (Trelegy)', statut: 'amm', rcp: EMA('trelegy-ellipta'), precision: { composition: 'triple' }, lignes: [BPCO_TRIPLE] }
            ]
        },
        'Glycopyrronium': {
            rcp: EMA('seebri-breezhaler'),
            indications: [
                { id: 'bpco', libelle: 'BPCO : traitement bronchodilatateur continu (Seebri)', statut: 'amm', precision: { composition: 'seul' }, note: 'STOPP p. 22 : glaucome à angle fermé, obstacle à la vidange vésicale.', lignes: [BPCO_BD1] },
                { id: 'bpco_laba', libelle: 'BPCO : traitement bronchodilatateur continu, associé à l\'indacatérol (Ultibro)', statut: 'amm', rcp: EMA('ultibro-breezhaler'), precision: { composition: 'laba' }, lignes: [BPCO_DOUBLE] },
                { id: 'bpco_triple', libelle: 'BPCO modérée à sévère insuffisamment traitée par corticoïde + LABA ou LABA + LAMA : trithérapie (Trimbow, Trixeo)', statut: 'amm', rcp: EMA('trimbow'), precision: { composition: 'triple' }, lignes: [BPCO_TRIPLE] }
            ]
        },
        'Indacaterol': {
            rcp: EMA('onbrez-breezhaler'),
            indications: [
                { id: 'bpco', libelle: 'BPCO : traitement bronchodilatateur continu (Onbrez)', statut: 'amm', precision: { composition: 'seul' }, lignes: [BPCO_BD1] },
                { id: 'bpco_laba', libelle: 'BPCO : associé au glycopyrronium (Ultibro)', statut: 'amm', rcp: EMA('ultibro-breezhaler'), precision: { composition: 'laba' }, lignes: [BPCO_DOUBLE] },
                { id: 'asthme_ics_laba', libelle: 'Asthme insuffisamment contrôlé par corticoïde inhalé et β2-mimétique de courte durée : associé à la mométasone (Atectura)', statut: 'amm', rcp: EMA('atectura-breezhaler'), precision: { composition: 'ics_laba' }, lignes: [ASTHME_ICS_LABA] },
                { id: 'asthme_triple', libelle: 'Asthme non contrôlé sous LABA + corticoïde à forte dose avec exacerbation : trithérapie (Enerzair)', statut: 'amm', rcp: EMA('enerzair-breezhaler'), precision: { composition: 'triple' }, lignes: [ASTHME_TRIPLE] }
            ]
        },
        'Olodaterol': {
            rcp: BDPM('64559568'),
            indications: [
                { id: 'bpco', libelle: 'BPCO : traitement bronchodilatateur continu (Striverdi)', statut: 'amm', precision: { composition: 'seul' }, lignes: [BPCO_BD1] },
                { id: 'bpco_laba', libelle: 'BPCO : associé au tiotropium (Spiolto)', statut: 'amm', rcp: BDPM('63620349'), precision: { composition: 'laba' }, lignes: [BPCO_DOUBLE] }
            ]
        },
        'Formoterol': {
            rcp: BDPM('66732677'),
            indications: [
                { id: 'asthme', libelle: 'Asthme : traitement symptomatique continu, associé à un corticoïde inhalé ; asthme d\'effort (Foradil)', statut: 'amm', precision: { composition: 'seul' }, note: NOTE_LABA_SEUL, lignes: [] },
                { id: 'bpco', libelle: 'BPCO : obstruction bronchique (Foradil)', statut: 'amm', precision: { composition: 'seul' }, lignes: [BPCO_BD1] },
                { id: 'asthme_ics_laba', libelle: 'Asthme : associé au budésonide ou à la béclométasone, en traitement de fond et de secours (DuoResp, Symbicort, Innovair)', statut: 'amm', rcp: EMA('duoresp-spiromax'), precision: { composition: 'ics_laba' }, lignes: [ASTHME_ICS_FORMO] },
                { id: 'bpco_ics_laba', libelle: 'BPCO avec VEMS < 70 % et exacerbations malgré un bronchodilatateur de longue durée : associé au budésonide (DuoResp)', statut: 'amm', rcp: EMA('duoresp-spiromax'), note: NOTE_ICS_LABA_BPCO, lignes: [BPCO_ICS_LABA] },
                { id: 'bpco_triple', libelle: 'BPCO modérée à sévère : trithérapie (Trimbow, Trixeo)', statut: 'amm', rcp: EMA('trimbow'), precision: { composition: 'triple' }, lignes: [BPCO_TRIPLE] }
            ]
        },
        'Salmeterol': {
            rcp: BDPM('69163238'),
            indications: [
                { id: 'asthme', libelle: 'Asthme : traitement symptomatique continu, associé à un corticoïde inhalé ; asthme d\'effort (Serevent)', statut: 'amm', precision: { composition: 'seul' }, note: NOTE_LABA_SEUL, lignes: [] },
                { id: 'bpco', libelle: 'BPCO : traitement symptomatique (Serevent)', statut: 'amm', precision: { composition: 'seul' }, lignes: [BPCO_BD1] },
                { id: 'asthme_ics_laba', libelle: 'Asthme : associé à la fluticasone en traitement continu (Seretide)', statut: 'amm', rcp: BDPM('60569419'), precision: { composition: 'ics_laba' }, lignes: [ASTHME_ICS_LABA] },
                { id: 'bpco_ics_laba', libelle: 'BPCO avec VEMS < 60 %, exacerbations répétées et symptômes malgré un bronchodilatateur continu (Seretide)', statut: 'amm', rcp: BDPM('60569419'), note: NOTE_ICS_LABA_BPCO, lignes: [BPCO_ICS_LABA] }
            ]
        },
        'Budesonide': {
            rcp: BDPM('68441909'),
            indications: [
                { id: 'asthme', libelle: 'Asthme persistant : traitement continu anti-inflammatoire (Pulmicort)', statut: 'amm', precision: { composition: 'seul' }, lignes: [ASTHME_ICS] },
                { id: 'asthme_ics_laba', libelle: 'Asthme : associé au formotérol, en traitement de fond et de secours (DuoResp, Symbicort)', statut: 'amm', rcp: EMA('duoresp-spiromax'), precision: { composition: 'ics_laba' }, lignes: [ASTHME_ICS_FORMO] },
                { id: 'bpco_ics_laba', libelle: 'BPCO avec VEMS < 70 % et exacerbations malgré un bronchodilatateur de longue durée : associé au formotérol', statut: 'amm', rcp: EMA('duoresp-spiromax'), note: NOTE_ICS_LABA_BPCO, lignes: [BPCO_ICS_LABA] },
                { id: 'bpco_triple', libelle: 'BPCO modérée à sévère : trithérapie (Trixeo)', statut: 'amm', rcp: EMA('trixeo-aerosphere'), precision: { composition: 'triple' }, lignes: [BPCO_TRIPLE] }
            ]
        },
        'Beclometasone': {
            rcp: BDPM('67089369'),
            indications: [
                { id: 'asthme', libelle: 'Asthme persistant : traitement continu anti-inflammatoire (Qvar)', statut: 'amm', precision: { composition: 'seul' }, lignes: [ASTHME_ICS] },
                { id: 'asthme_ics_laba', libelle: 'Asthme : associé au formotérol (Innovair)', statut: 'amm', rcp: BDPM('60701778'), precision: { composition: 'ics_laba' }, lignes: [ASTHME_ICS_FORMO] },
                { id: 'bpco_ics_laba', libelle: 'BPCO sévère (VEMS < 50 %) avec exacerbations répétées malgré un bronchodilatateur de longue durée : associé au formotérol (Innovair)', statut: 'amm', rcp: BDPM('60701778'), note: NOTE_ICS_LABA_BPCO, lignes: [BPCO_ICS_LABA] },
                { id: 'bpco_triple', libelle: 'BPCO modérée à sévère : trithérapie (Trimbow)', statut: 'amm', rcp: EMA('trimbow'), precision: { composition: 'triple' }, lignes: [BPCO_TRIPLE] },
                { id: 'asthme_triple', libelle: 'Asthme non contrôlé sous LABA + corticoïde avec exacerbation : trithérapie (Trimbow)', statut: 'amm', rcp: EMA('trimbow'), lignes: [ASTHME_TRIPLE] }
            ]
        },
        'Fluticasone': {
            rcp: BDPM('64115257'),
            indications: [
                { id: 'asthme', libelle: 'Asthme persistant : traitement continu anti-inflammatoire (Flixotide)', statut: 'amm', precision: { composition: 'seul' }, lignes: [ASTHME_ICS] },
                { id: 'asthme_ics_laba', libelle: 'Asthme : associé au salmétérol ou au vilantérol (Seretide, Relvar)', statut: 'amm', rcp: BDPM('60569419'), precision: { composition: 'ics_laba' }, lignes: [ASTHME_ICS_LABA] },
                { id: 'bpco_ics_laba', libelle: 'BPCO avec exacerbations malgré un bronchodilatateur (Seretide, Relvar)', statut: 'amm', rcp: EMA('relvar-ellipta'), note: NOTE_ICS_LABA_BPCO, lignes: [BPCO_ICS_LABA] },
                { id: 'bpco_triple', libelle: 'BPCO modérée à sévère : trithérapie (Trelegy)', statut: 'amm', rcp: EMA('trelegy-ellipta'), precision: { composition: 'triple' }, lignes: [BPCO_TRIPLE] }
            ]
        },
        'Mometasone': {
            rcp: BDPM('60268519'),
            indications: [
                { id: 'asthme', libelle: 'Asthme persistant : traitement continu (Asmanex)', statut: 'amm', precision: { composition: 'seul' }, lignes: [ASTHME_ICS] },
                { id: 'asthme_ics_laba', libelle: 'Asthme : associée à l\'indacatérol (Atectura)', statut: 'amm', rcp: EMA('atectura-breezhaler'), precision: { composition: 'ics_laba' }, lignes: [ASTHME_ICS_LABA] },
                { id: 'asthme_triple', libelle: 'Asthme : trithérapie (Enerzair)', statut: 'amm', rcp: EMA('enerzair-breezhaler'), precision: { composition: 'triple' }, lignes: [ASTHME_TRIPLE] }
            ]
        },
        'Ciclesonide': {
            rcp: BDPM('66052179'),
            indications: [
                { id: 'asthme', libelle: 'Asthme persistant : traitement continu (adulte, adolescent)', statut: 'amm', lignes: [ASTHME_ICS] }
            ]
        },
        'Salbutamol': {
            rcp: 'https://agence-prd.ansm.sante.fr/php/ecodex/rcp/R0440104.htm',
            indications: [
                { id: 'crise_asthme', libelle: 'Crise et exacerbation d\'asthme', statut: 'amm', lignes: [ASTHME_SABA] },
                { id: 'exacerbation_bpco', libelle: 'Exacerbation de bronchite chronique obstructive', statut: 'amm', lignes: [BPCO_EXAC_BD] },
                { id: 'asthme_effort', libelle: 'Prévention de l\'asthme d\'effort', statut: 'amm', lignes: [] }
            ]
        },
        'Terbutaline': {
            rcp: BDPM('68242177'),
            indications: [
                { id: 'asthme_aigu_grave', libelle: 'Asthme aigu grave (nébulisation)', statut: 'amm', lignes: [] },
                { id: 'exacerbation_bpco', libelle: 'Poussée aiguë de BPCO de l\'adulte (nébulisation)', statut: 'amm', lignes: [BPCO_EXAC_BD] }
            ]
        },
        'Ipratropium': {
            rcp: BDPM('61267669'),
            indications: [
                { id: 'exacerbation_bpco', libelle: 'Poussée aiguë de BPCO, avec un β2-mimétique d\'action rapide (nébulisation)', statut: 'amm', lignes: [BPCO_EXAC_BD] },
                { id: 'asthme_aigu_grave', libelle: 'Asthme aigu grave, avec un β2-mimétique d\'action rapide (nébulisation)', statut: 'amm', lignes: [] }
            ]
        },
        'Montelukast': {
            rcp: BDPM('69863646'),
            indications: [
                { id: 'asthme', libelle: 'Asthme persistant léger à modéré insuffisamment contrôlé par corticoïde inhalé : traitement additif', statut: 'amm', note: 'RCP 4.4 : événements neuropsychiatriques (dépression, comportements suicidaires) — arrêter s\'ils surviennent.', lignes: [
                    L(null, 'asthme', 'GINA_2026', 'p. 27', 'Autre option de fond, moins efficace que le corticoïde inhalé, surtout contre les exacerbations.')] },
                { id: 'asthme_effort', libelle: 'Prévention de l\'asthme induit par l\'effort', statut: 'amm', lignes: [] }
            ]
        },
        'Roflumilast': {
            rcp: EMA('daxas'),
            indications: [
                { id: 'bpco_severe', libelle: 'BPCO sévère (VEMS < 50 %) avec bronchite chronique et exacerbations fréquentes, en ajout aux bronchodilatateurs', statut: 'amm', note: 'Amaigrissement, troubles digestifs et psychiatriques : surveillance du poids chez le sujet âgé (RCP 4.4).', lignes: [BPCO_ROFLU] }
            ]
        },
        'Theophylline': {
            rcp: BDPM('64447761'),
            indications: [
                { id: 'asthme', libelle: 'Asthme persistant : traitement symptomatique continu', statut: 'amm', lignes: [
                    EVITER('asthme', 'GINA_2026', 'p. 27', 'Théophylline orale non recommandée.')] },
                { id: 'bpco', libelle: 'Autres bronchopneumopathies chroniques obstructives : traitement symptomatique continu', statut: 'amm', note: 'STOPP p. 22 : à éviter en monothérapie dans la BPCO. Marge thérapeutique étroite, nombreuses interactions (CYP1A2), théophyllinémie.', lignes: [] }
            ]
        },
        'Aminophylline': {
            rcp: BDPM('69586398'),
            indications: [
                { id: 'asthme_aigu_grave', libelle: 'Asthme aigu grave insuffisamment contrôlé par un β2-mimétique nébulisé ou intraveineux', statut: 'amm', lignes: [
                    L(2, 'asthme aigu grave', 'RCP', 'rubrique 4.1', 'Seulement en cas de contrôle insuffisant par le β2-mimétique (± anticholinergique inhalé).')] }
            ]
        },
        // ------------------------------------------------ Lot 8b : antihistaminiques, antitussifs, sevrage tabagique
        'Cetirizine': {
            rcp: BDPM('60807297'),
            indications: [
                { id: 'rhinite_allergique', libelle: 'Symptômes nasaux et oculaires des rhinites allergiques saisonnières et perannuelles', statut: 'amm', note: NOTE_AH2_RHINITE + ' RCP 4.2 : pas d\'adaptation chez le sujet âgé à fonction rénale normale.', lignes: [] },
                { id: 'urticaire_chronique', libelle: 'Symptômes de l\'urticaire chronique idiopathique', statut: 'amm', lignes: AH2_UCS }
            ]
        },
        'Levocetirizine': {
            rcp: BDPM('61881763'),
            indications: [
                { id: 'rhinite_allergique', libelle: 'Rhinite allergique, y compris persistante', statut: 'amm', note: NOTE_AH2_RHINITE + ' RCP 4.2 : adapter la dose chez le sujet âgé en insuffisance rénale modérée à sévère.', lignes: [] },
                { id: 'urticaire_chronique', libelle: 'Urticaire', statut: 'amm', lignes: AH2_UCS }
            ]
        },
        'Loratadine': {
            rcp: BDPM('61010258'),
            indications: [
                { id: 'rhinite_allergique', libelle: 'Rhinite allergique', statut: 'amm', note: NOTE_AH2_RHINITE + ' RCP 4.2 : pas d\'adaptation chez le sujet âgé.', lignes: [] },
                { id: 'urticaire_chronique', libelle: 'Urticaire chronique idiopathique', statut: 'amm', lignes: AH2_UCS }
            ]
        },
        'Desloratadine': {
            rcp: BDPM('68344004'),
            indications: [
                { id: 'rhinite_allergique', libelle: 'Rhinite allergique', statut: 'amm', note: NOTE_AH2_RHINITE, lignes: [] },
                { id: 'urticaire_chronique', libelle: 'Urticaire', statut: 'amm', lignes: AH2_UCS }
            ]
        },
        'Fexofenadine': {
            rcp: BDPM('63361640'),
            indications: [
                { id: 'urticaire_chronique', libelle: 'Prurit au cours de l\'urticaire chronique (180 mg)', statut: 'amm', note: 'RCP 4.4 : données limitées chez le sujet âgé, prudence. Le dosage à 120 mg (rhinite allergique saisonnière) n\'a pas été relu.', lignes: AH2_UCS }
            ]
        },
        'Dexchlorpheniramine': {
            rcp: BDPM('65570749'),
            indications: [
                { id: 'allergie', libelle: 'Manifestations allergiques : rhinite saisonnière ou perannuelle, conjonctivite, urticaire', statut: 'amm', note: 'RCP 4.4 : prudence chez le sujet âgé (hypotension orthostatique, sédation, constipation, hypertrophie prostatique).', lignes: [AH1_ALLERGIE, AH1_UCS, AH1_BEERS] }
            ]
        },
        'Cyproheptadine': {
            rcp: BDPM('67231270'),
            indications: [
                { id: 'allergie', libelle: 'Manifestations allergiques : rhinite saisonnière ou perannuelle, conjonctivite, urticaire', statut: 'amm', note: 'Prescription obligatoire depuis le 10/07/2024 (mésusage orexigène, ANSM). RCP 4.4 : prudence chez le sujet âgé. L\'emploi dans le syndrome sérotoninergique n\'est pas une indication du RCP.', lignes: [AH1_ALLERGIE, AH1_UCS, AH1_BEERS] }
            ]
        },
        'Mequitazine': {
            rcp: BDPM('63036718'),
            indications: [
                { id: 'allergie', libelle: 'Manifestations allergiques : rhinite saisonnière ou perannuelle, conjonctivite, urticaire', statut: 'amm', note: 'Phénothiazine, anti-H1 de 1re génération (STOPP p. 18) ; Beers 2023 ne la nomme pas. RCP 4.2 et 4.4 : prise le soir, prudence chez le sujet âgé (sédation).', lignes: [AH1_ALLERGIE, AH1_UCS] }
            ]
        },
        'Alimemazine': {
            rcp: BDPM('66801066'),
            indications: [
                { id: 'insomnie', libelle: 'Insomnies occasionnelles ou transitoires de l\'adulte', statut: 'amm', lignes: [
                    EVITER('Insomnie', 'STOPP_START_2024', 'p. 18', 'STOPP : antihistaminique de 1re génération pour traiter une insomnie.'),
                    EVITER(SA, 'RCP', 'rubrique 4.4', 'L\'alimémazine est déconseillée chez le sujet âgé (hypotension orthostatique, chutes, sédation, effets atropiniques).')] }
            ]
        },
        'Promethazine': {
            rcp: BDPM('69764032'),
            indications: [
                { id: 'insomnie', libelle: 'Insomnies occasionnelles ou transitoires', statut: 'amm', lignes: [
                    EVITER('Insomnie', 'STOPP_START_2024', 'p. 18', 'STOPP : antihistaminique de 1re génération pour traiter une insomnie.'), AH1_BEERS,
                    EVITER('75 ans et plus', 'RCP', 'rubrique 4.4', 'Déconseillé chez le sujet âgé de 75 ans et plus.')] }
            ]
        },
        'Chlorpheniramine': {
            rcp: BDPM('68144352'),
            indications: [
                { id: 'rhume', libelle: 'Rhumes, rhinites, rhinopharyngites et états grippaux : écoulement nasal, larmoiements, éternuements, céphalées, fièvre (association au paracétamol, Humexlib)', statut: 'amm', note: NOTE_AH1_RHUME + ' Chlorphénamine seule : aucune spécialité française ; la fiche de la base renvoie à la Polaramine (dexchlorphéniramine).', lignes: [AH1_BEERS] }
            ]
        },
        'Pheniramine': {
            rcp: BDPM('69329731'),
            indications: [
                { id: 'rhume', libelle: 'Rhumes, rhinites, rhinopharyngites et états grippaux : écoulement nasal, larmoiements, éternuements, céphalées, fièvre (association paracétamol, vitamine C, Fervex)', statut: 'amm', note: NOTE_AH1_RHUME + ' Beers 2023 ne nomme pas la phéniramine.', lignes: [] }
            ]
        },
        'Triprolidine': {
            rcp: BDPM('69928332'),
            indications: [
                { id: 'rhume', libelle: 'Rhumes : nez bouché, écoulement nasal, céphalées, fièvre (association paracétamol, pseudoéphédrine, Actifed Rhume)', statut: 'amm', note: NOTE_AH1_RHUME + ' Pseudoéphédrine associée (vasoconstricteur). Actifed Rhume est en arrêt de commercialisation.', lignes: [AH1_BEERS] }
            ]
        },
        'Dextromethorphane': {
            rcp: BDPM('60940109'),
            indications: [
                { id: 'toux_seche', libelle: 'Traitement symptomatique des toux non productives gênantes', statut: 'amm', note: 'RCP 4.2 : demi-dose initiale chez le sujet âgé. Aucune recommandation lue ne donne de place aux antitussifs.', lignes: [] }
            ]
        },
        'Guaifenesine': {
            rcp: BDPM('63320939'),
            indications: [
                { id: 'expectoration', libelle: 'Affections respiratoires récentes avec difficulté d\'expectoration', statut: 'amm', note: 'Spécialité sans ordonnance (Vicks expectorant). Aucune recommandation lue ne donne de place aux expectorants.', lignes: [] }
            ]
        },
        'Ephedrine': {
            rcp: BDPM('60237858'),
            indications: [
                { id: 'hypotension_anesthesie', libelle: 'Traitement de l\'hypotension au cours de l\'anesthésie générale ou locorégionale ; prévention au cours de la rachianesthésie', statut: 'amm', note: 'Seule forme française : injectable, usage hospitalier. Aucune place publiée relue.', lignes: [] }
            ]
        },
        'Varenicline': {
            rcp: BDPM('63612719'),
            indications: [
                { id: 'sevrage_tabagique', libelle: 'Sevrage tabagique chez l\'adulte', statut: 'amm', note: 'RCP 4.2 : pas d\'adaptation liée à l\'âge, mais tenir compte de la fonction rénale ; clairance < 30 mL/min : 1 mg/j au plus ; non recommandée en insuffisance rénale terminale.', lignes: [
                    L(2, 'sevrage tabagique', 'HAS_TABAC_2014', 'points clés', 'Varénicline et bupropion en seconde intention seulement, après les substituts nicotiniques.')] }
            ]
        },
        // ------------------------------------------------ Lot 9 : urologie et néphrologie
        'Tamsulosine': {
            rcp: BDPM('66281345'),
            indications: [
                { id: 'hbp', libelle: 'Symptômes fonctionnels de l\'hypertrophie bénigne de la prostate', statut: 'amm', lignes: [HBP_A1_EAU, HBP_ALPHA] }
            ]
        },
        'Alfuzosine': {
            rcp: BDPM('62607587'),
            indications: [
                { id: 'hbp', libelle: 'Symptômes fonctionnels de l\'hypertrophie bénigne de la prostate', statut: 'amm', note: 'RCP 4.4 : prudence chez le sujet âgé (hypotension, accident ischémique cérébral si troubles circulatoires cérébraux).', lignes: [HBP_A1_EAU, HBP_ALPHA] },
                { id: 'rau', libelle: 'Traitement adjuvant au sondage dans la rétention aiguë d\'urine liée à l\'hypertrophie bénigne de la prostate', statut: 'amm', note: 'Aucune place publiée relue.', lignes: [] }
            ]
        },
        'Silodosine': {
            rcp: EMA('urorec'),
            indications: [
                { id: 'hbp', libelle: 'Signes et symptômes de l\'hypertrophie bénigne de la prostate', statut: 'amm', note: 'STOPP p. 25 : le critère « α-bloquant pour un prostatisme chez un patient à risque de chutes » excepte la silodosine.', lignes: [HBP_A1_EAU] }
            ]
        },
        'Finastéride': {
            rcp: BDPM('62828991'),
            indications: [
                { id: 'hbp', libelle: 'Symptômes modérés à sévères de l\'hypertrophie bénigne de la prostate ; réduction du risque de rétention aiguë d\'urine et de chirurgie (5 mg)', statut: 'amm', note: 'Le finastéride 1 mg (alopécie) n\'a pas été traité.', lignes: HBP_5ARI }
            ]
        },
        'Dutastéride': {
            rcp: BDPM('61398768'),
            indications: [
                { id: 'hbp', libelle: 'Symptômes modérés à sévères de l\'hypertrophie bénigne de la prostate ; réduction du risque de rétention aiguë d\'urine et de chirurgie', statut: 'amm', note: 'Combodart : association fixe avec la tamsulosine.', lignes: HBP_5ARI }
            ]
        },
        'Oxybutynine': {
            rcp: BDPM('63309558'),
            indications: [
                { id: 'hav', libelle: 'Incontinence urinaire, impériosité et pollakiurie par instabilité vésicale (hyperactivité vésicale idiopathique ou neurogène)', statut: 'amm', note: NOTE_ANTIM + ' RCP 4.2 : 2,5 mg deux fois par jour au début chez le sujet âgé ; 4.4 : risque de troubles cognitifs.', lignes: HAV_ANTIM }
            ]
        },
        'Solifenacine': {
            rcp: BDPM('62493347'),
            indications: [
                { id: 'hav', libelle: 'Incontinence urinaire par impériosité, pollakiurie et impériosité de l\'hyperactivité vésicale', statut: 'amm', note: NOTE_ANTIM, lignes: HAV_ANTIM }
            ]
        },
        'Toltérodine': {
            rcp: BDPM('64617270'),
            indications: [
                { id: 'hav', libelle: 'Incontinence urinaire par impériosité, pollakiurie et impériosité de l\'hyperactivité vésicale', statut: 'amm', note: NOTE_ANTIM, lignes: HAV_ANTIM }
            ]
        },
        'Trospium': {
            rcp: BDPM('65365616'),
            indications: [
                { id: 'hav', libelle: 'Incontinence urinaire par impériosité, pollakiurie et impériosité de l\'hyperactivité vésicale', statut: 'amm', note: NOTE_ANTIM + ' Ammonium quaternaire : passe peu la barrière hémato-encéphalique.', lignes: HAV_ANTIM }
            ]
        },
        'Fesoterodine': {
            rcp: EMA('toviaz'),
            indications: [
                { id: 'hav', libelle: 'Pollakiurie, impériosité et incontinence urinaire par impériosité de l\'hyperactivité vésicale', statut: 'amm', note: NOTE_ANTIM, lignes: HAV_ANTIM }
            ]
        },
        'Darifenacin': {
            rcp: EMA('emselex'),
            indications: [
                { id: 'hav', libelle: 'Incontinence urinaire par impériosité, pollakiurie et impériosité de l\'hyperactivité vésicale', statut: 'amm', note: NOTE_ANTIM + ' RCP 4.2 : 7,5 mg/j au début à partir de 65 ans, réévaluation à 2 semaines.', lignes: HAV_ANTIM }
            ]
        },
        'Flavoxate': {
            rcp: BDPM('63383409'),
            indications: [
                { id: 'hav', libelle: 'Impériosité urinaire de la femme, avec ou sans fuite, en cas de vessie instable (hors incontinence d\'effort)', statut: 'amm', note: 'Urispas : arrêt de commercialisation annoncé. RCP 4.4 : prudence chez le sujet âgé. Aucune recommandation lue ne le nomme.', lignes: [] }
            ]
        },
        'Mirabegron': {
            rcp: EMA('betmiga'),
            indications: [
                { id: 'hav', libelle: 'Impériosité, pollakiurie et incontinence urinaire par impériosité de l\'hyperactivité vésicale de l\'adulte', statut: 'amm', note: 'STOPP p. 23 : à éviter si hypertension labile ou sévère ; RCP 4.3 : contre-indiqué si PAS ≥ 180 ou PAD ≥ 110 mmHg. Sans effet anticholinergique.', lignes: [
                    L(1, 'hyperactivité vésicale de la femme, après échec de la rééducation vésicale', 'EAU_FLUTS_2026', '4.1.4.b.2.a', 'Agoniste β3 (comme l\'anticholinergique) ; en ajout possible si la solifénacine 5 mg ne suffit pas (faible).'),
                    L(null, 'symptômes de remplissage de l\'homme', 'EAU_MLUTS_2026', '5.2.4, 5.2.7.c', 'Seul, ou ajouté à un α1-bloquant si les symptômes de remplissage persistent.')] }
            ]
        },
        'Desmopressine': {
            rcp: BDPM('62822682'),
            indications: [
                { id: 'diabete_insipide', libelle: 'Diabète insipide central pitresso-sensible', statut: 'amm', note: 'RCP 4.4 : prudence chez le sujet âgé, natrémie à surveiller. STOPP p. 15 : à éviter en cas d\'incontinence urinaire ou de pollakiurie.', lignes: [] },
                { id: 'enuresie', libelle: 'Énurésie nocturne de l\'enfant de plus de 6 ans et de l\'adulte, après élimination d\'une cause organique (3 mois, renouvelable une fois)', statut: 'amm', note: 'Aucune place publiée relue.', lignes: [] },
                { id: 'nycturie', libelle: 'Nycturie avec polyurie nocturne de l\'adulte de moins de 65 ans', statut: 'amm', lignes: [
                    EVITER('65 ans et plus', 'RCP', 'rubrique 4.3', 'Contre-indiquée dans cette indication à partir de 65 ans (hyponatrémie).'),
                    EVITER(SA, 'BEERS_2023', 'tableau 2 p. 2062', 'Éviter dans la nycturie ou la polyurie nocturne (hyponatrémie ; qualité modérée, recommandation forte).')] }
            ]
        },
        'Sildenafil': {
            rcp: EMA('viagra'),
            indications: [
                { id: 'dysfonction_erectile', libelle: 'Troubles de l\'érection de l\'homme adulte (Viagra)', statut: 'amm', note: NOTE_PDE5, lignes: [PDE5_DE] },
                { id: 'htap', libelle: 'Hypertension artérielle pulmonaire de l\'adulte, classes fonctionnelles II et III (Revatio)', statut: 'amm', rcp: EMA('revatio'), note: 'ESC/ERS 2022 : traitements de l\'HTAP non recommandés dans l\'hypertension pulmonaire du cœur gauche (Rec. Table 22A, III A) ni dans celle d\'une pneumopathie interstitielle non sévère (III) ; riociguat + iPDE5 non recommandé (III B). RCP 4.2 : efficacité sur la marche de 6 minutes possiblement moindre chez le sujet âgé.', lignes: [L(1, 'HTAP idiopathique, héritable ou médicamenteuse sans comorbidité cardiopulmonaire', 'ESC_ERS_HTP_2022', 'Rec. Table 9 p. 60', 'Association initiale d\'un antagoniste des récepteurs de l\'endothéline et d\'un iPDE5 à envisager (IIa B) ; les associations de classe I sont faites avec le tadalafil.'), L(1, 'HTAP avec comorbidités cardiopulmonaires (sujet âgé : HTA, diabète, coronaropathie, obésité)', 'ESC_ERS_HTP_2022', 'Rec. Table 11 p. 63', 'Monothérapie initiale par iPDE5 ou antagoniste des récepteurs de l\'endothéline (IIa C).')] }
            ]
        },
        'Tadalafil': {
            rcp: EMA('cialis'),
            indications: [
                { id: 'dysfonction_erectile', libelle: 'Dysfonction érectile de l\'homme adulte', statut: 'amm', note: NOTE_PDE5, lignes: [PDE5_DE] },
                { id: 'hbp', libelle: 'Signes et symptômes de l\'hypertrophie bénigne de la prostate (5 mg)', statut: 'amm', note: NOTE_PDE5, lignes: [
                    L(null, 'SBAU modérés à sévères, avec ou sans dysfonction érectile', 'EAU_MLUTS_2026', '5.2.5, 5.2.7.d', 'Seul (forte), ou avec un α1-bloquant si les symptômes restent gênants (faible, effet modeste).')] },
                { id: 'htap', libelle: 'Hypertension artérielle pulmonaire de l\'adulte, classes II et III (Adcirca)', statut: 'amm', rcp: EMA('adcirca'), note: 'ESC/ERS 2022 : traitements de l\'HTAP non recommandés dans l\'hypertension pulmonaire du cœur gauche (Rec. Table 22A, III A) ni dans celle d\'une pneumopathie interstitielle non sévère (III) ; riociguat + iPDE5 non recommandé (III B).', lignes: [L(1, 'HTAP idiopathique, héritable ou médicamenteuse sans comorbidité cardiopulmonaire', 'ESC_ERS_HTP_2022', 'Rec. Table 9 p. 60', 'Association initiale ambrisentan + tadalafil ou macitentan + tadalafil (I B).'), L(1, 'HTAP avec comorbidités cardiopulmonaires (sujet âgé : HTA, diabète, coronaropathie, obésité)', 'ESC_ERS_HTP_2022', 'Rec. Table 11 p. 63', 'Monothérapie initiale par iPDE5 ou antagoniste des récepteurs de l\'endothéline (IIa C).')] }
            ]
        },
        'Bicarbonate de sodium': {
            rcp: BDPM('64610621'),
            indications: [
                { id: 'acidose_irc', libelle: 'Acidose métabolique de l\'insuffisance rénale chronique (adulte et adolescent ≥ 14 ans, Bicafres)', statut: 'amm', note: 'Bicafres en rupture : l\'ANSM autorise les préparations magistrales de gélules (500 et 1 000 mg, 2026).', lignes: [
                    L(null, 'MRC avec acidose métabolique', 'KDIGO_CKD_2024', 'PP 3.10.1-3.10.2', 'Traitement pharmacologique à envisager si bicarbonate < 18 mmol/L ; ne pas dépasser la normale, surveiller pression artérielle, kaliémie et volémie (apport sodé).')] }
            ]
        },
        'Polystyrene sulfonate de sodium': {
            rcp: BDPM('67499717'),
            indications: [
                { id: 'hyperkaliemie', libelle: 'Hyperkaliémie', statut: 'amm', note: NOTE_HYPERK, lignes: [] }
            ]
        },
        'Cyclosilicate de zirconium sodique': {
            rcp: EMA('lokelma'),
            indications: [
                { id: 'hyperkaliemie', libelle: 'Hyperkaliémie de l\'adulte', statut: 'amm', note: NOTE_HYPERK, lignes: [] }
            ]
        },
        'Potassium': {
            rcp: BDPM('60875266'),
            indications: [
                { id: 'hypokaliemie', libelle: 'Hypokaliémies, en particulier médicamenteuses (diurétiques, corticoïdes, laxatifs)', statut: 'amm', note: 'RCP 4.4 : prudence chez le sujet âgé. Aucune place publiée relue.', lignes: [] }
            ]
        },
        // ------------------------------------------------ Lot 10 : os, vitamine D, calcium, vitamines
        'Alendronate': {
            rcp: BDPM('62158815'),
            indications: [
                { id: 'opm', libelle: 'Ostéoporose post-ménopausique (réduit le risque de fractures vertébrales et de la hanche)', statut: 'amm', lignes: [OPM_BP, OPM_START], note: NOTE_STOPP_BP + ' ' + NOTE_BP_CORTICO + ' SFR/GRIO p. 9 : relais de 6 à 12 mois à l\'arrêt du dénosumab.' }
            ]
        },
        'Risedronate': {
            rcp: BDPM('64392560'),
            indications: [
                { id: 'opm', libelle: 'Ostéoporose post-ménopausique chez la femme à haut risque de fractures (Actonel 35 mg)', statut: 'amm', lignes: [OPM_BP, OPM_START], note: NOTE_STOPP_BP + ' ' + NOTE_BP_CORTICO }
            ]
        },
        'Ibandronate': {
            rcp: EMA('bonviva'),
            indications: [
                { id: 'opm', libelle: 'Ostéoporose post-ménopausique chez la femme à risque élevé de fracture (efficacité sur le col du fémur non établie)', statut: 'amm', lignes: [OPM_START], note: 'Non cité par les recommandations SFR/GRIO 2018 ; aucune place relue. ' + NOTE_STOPP_BP }
            ]
        },
        'Acide zoledronique': {
            rcp: EMA('aclasta'),
            indications: [
                { id: 'opm', libelle: 'Ostéoporose post-ménopausique et ostéoporose de l\'homme à risque élevé de fracture, y compris après une fracture de hanche récente (Aclasta 5 mg)', statut: 'amm', lignes: [L(1, 'après fracture de hanche', 'SFR_GRIO_OPM_2018', 'encadré 3 p. 6', 'Seul traitement dont l\'efficacité est démontrée après fracture de hanche (grade A).'), OPM_BP, OPM_START] },
                { id: 'giop', libelle: 'Ostéoporose associée à une corticothérapie systémique au long cours, chez la femme ménopausée et l\'homme à risque élevé de fracture', statut: 'amm', lignes: [L(null, 'corticothérapie systémique > 3 mois', 'STOPP_START_2024', 'START p. 34', 'START : vitamine D + calcium + bisphosphonate.')] },
                { id: 'paget', libelle: 'Maladie osseuse de Paget de l\'adulte', statut: 'amm', lignes: [], note: 'Aucune place relue.' }
            ]
        },
        'Denosumab': {
            rcp: EMA('prolia'),
            indications: [
                { id: 'opm', libelle: 'Ostéoporose de la femme ménopausée et de l\'homme à risque élevé de fracture (Prolia 60 mg)', statut: 'amm', lignes: [OPM_BP, OPM_START], note: 'SFR/GRIO p. 6 : remboursé après un bisphosphonate ; recours aussi en cas d\'intolérance ou d\'échec des bisphosphonates. SFR/GRIO p. 9 et START p. 34 : à l\'arrêt, relais par un bisphosphonate (6 à 12 mois) — effet rebond et fractures vertébrales multiples sinon.' },
                { id: 'giop', libelle: 'Perte osseuse associée à une corticothérapie systémique au long cours chez l\'adulte à risque élevé de fracture', statut: 'amm', lignes: [], note: 'Aucune place relue (START p. 34 nomme le bisphosphonate).' },
                { id: 'prostate', libelle: 'Perte osseuse associée au traitement hormono-ablatif du cancer de la prostate chez l\'homme à risque élevé de fracture', statut: 'amm', lignes: [], note: 'Aucune place relue. Xgeva (120 mg, oncologie) n\'est pas couvert par cette fiche.' }
            ]
        },
        'Teriparatide': {
            rcp: EMA('forsteo'),
            indications: [
                { id: 'opm', libelle: 'Ostéoporose post-ménopausique et ostéoporose masculine à risque élevé de fracture', statut: 'amm', lignes: [L(1, 'au moins deux fractures vertébrales', 'SFR_GRIO_OPM_2018', 'encadré 3 p. 6', 'Possible dès le diagnostic en l\'absence de contre-indication (grade A).'), OPM_START], note: 'SFR/GRIO p. 9 : relais par un antirésorbeur (bisphosphonate ou dénosumab) à l\'arrêt (START p. 34 aussi).' },
                { id: 'giop', libelle: 'Ostéoporose associée à une corticothérapie systémique au long cours, chez la femme et l\'homme à risque élevé de fracture', statut: 'amm', lignes: [], note: 'Aucune place relue.' }
            ]
        },
        'Romosozumab': {
            rcp: EMA('evenity'),
            indications: [
                { id: 'opm_severe', libelle: 'Ostéoporose sévère de la femme ménopausée à haut risque de fracture', statut: 'amm', lignes: [L(null, 'femme < 75 ans, au moins une fracture sévère, sans antécédent coronarien', 'HAS_CT_EVENITY_2026', 'avis du 10/06/2026', 'Seule population où le SMR est important ; ASMR IV par rapport à l\'alendronate. SMR insuffisant ailleurs.')], note: 'RCP 4.3 : contre-indiqué en cas d\'antécédent d\'infarctus du myocarde ou d\'AVC. Prescription réservée aux spécialistes (gériatrie, rhumatologie). Postérieur aux recommandations SFR/GRIO 2018.' }
            ]
        },
        'Raloxifene': {
            rcp: EMA('evista'),
            indications: [
                { id: 'opm', libelle: 'Traitement et prévention de l\'ostéoporose de la femme ménopausée (fractures vertébrales réduites, non celles de la hanche)', statut: 'amm', lignes: [L(null, 'risque fracturaire modéré', 'SFR_GRIO_OPM_2018', 'p. 6-7', 'Réservé à la femme de moins de 70 ans, sans T-score fémoral ≤ −3, sans risque de chute élevé, sans antécédent de fracture non vertébrale (grade A).')], note: 'Le terrain gériatrique habituel (≥ 70 ans, chutes) sort de la population que la SFR/GRIO lui réserve. Risque thromboembolique veineux (RCP 4.3, 4.4).' }
            ]
        },
        'Cholecalciferol': {
            rcp: BDPM('63489259'),
            indications: [
                { id: 'carence_vitd', libelle: 'Traitement et/ou prophylaxie de la carence en vitamine D', statut: 'amm', lignes: VITD_CARENCE }
            ]
        },
        'Ergocalciferol': {
            rcp: BDPM('62457493'),
            indications: [
                { id: 'carence_vitd', libelle: 'Prophylaxie et/ou traitement de la carence en vitamine D', statut: 'amm', lignes: [], note: 'Vitamine D2 : les sources relues (SFR/GRIO 2018, START p. 34) nomment la vitamine D ou le cholécalciférol, sans place propre à la D2.' }
            ]
        },
        'Calcifediol': {
            rcp: BDPM('68280975'),
            indications: [
                { id: 'carence_vitd', libelle: 'Ostéomalacie, carence en vitamine D, prévention des troubles calciques de la corticothérapie et des anticonvulsivants, prévention de la carence en vitamine D dans l\'insuffisance rénale (adulte)', statut: 'amm', lignes: [], note: 'Aucune place relue : les sources retenues nomment le cholécalciférol.' }
            ]
        },
        'Alfacalcidol': {
            rcp: BDPM('64696734'),
            indications: [
                { id: 'osteodystrophie_renale', libelle: 'Ostéodystrophie rénale (curative si clairance < 30 mL/min ; préventive chez l\'adulte non dialysé seulement en cas d\'hyperparathyroïdie authentifiée après correction de l\'hyperphosphorémie)', statut: 'amm', lignes: [], note: 'START p. 33 nomme le calcitriol, non l\'alfacalcidol. ' + NOTE_ANALOGUE_D },
                { id: 'hypoparathyroidie', libelle: 'Hypoparathyroïdies, pseudo-hypoparathyroïdies ; prévention de l\'hypocalcémie après parathyroïdectomie ; rachitismes et ostéomalacies vitamino-résistants', statut: 'amm', lignes: [], note: 'Aucune place relue.' }
            ]
        },
        'Calcitriol': {
            rcp: BDPM('61847953'),
            indications: [
                { id: 'osteodystrophie_renale', libelle: 'Ostéodystrophie rénale', statut: 'amm', lignes: [L(null, 'DFG < 30 avec hypocalcémie (Ca corrigé < 2,10 mmol/L) et hyperparathyroïdie secondaire', 'STOPP_START_2024', 'START p. 33', 'START : cholécalciférol et calcitriol.')], note: NOTE_ANALOGUE_D },
                { id: 'hypoparathyroidie', libelle: 'Hypoparathyroïdie, pseudo-hypoparathyroïdie ; ostéomalacies et rachitismes vitamino-résistants', statut: 'amm', lignes: [], note: 'Aucune place relue.' }
            ]
        },
        'Carbonate de calcium': {
            rcp: BDPM('63103152'),
            indications: [
                { id: 'osteoporose_appoint', libelle: 'Traitement d\'appoint des ostéoporoses (séniles, post-ménopausiques, sous corticothérapie, d\'immobilisation lors de la reprise de la mobilité)', statut: 'amm', lignes: CA_APPOINT },
                { id: 'carence_calcique', libelle: 'Carences calciques (croissance, grossesse, allaitement)', statut: 'amm', lignes: [], note: 'Hors du champ gériatrique.' }
            ]
        },
        'Thiamine': {
            rcp: BDPM('66676755'),
            indications: [
                { id: 'wernicke', libelle: 'Encéphalopathie de Gayet-Wernicke, en relais de la forme injectable (Benerva 250 mg)', statut: 'amm', lignes: [L(2, 'encéphalopathie de Wernicke suspectée ou avérée', 'EFNS_WERNICKE_2010', 'rec. 5', 'Thiamine 200 mg trois fois par jour, de préférence IV, avant tout apport glucidique ; la forme orale prend le relais.')] },
                { id: 'carence_b1', libelle: 'Carence en vitamine B1 (béribéri)', statut: 'amm', lignes: [], note: 'Aucune place relue. EFNS rec. 8 : thiamine parentérale à tout sujet à risque admis aux urgences.' }
            ]
        },
        // ------------------------------------------------ Lot 12a : collyres antiglaucomateux, pilocarpine
        'Latanoprost': {
            rcp: BDPM('60047271'),
            indications: [
                { id: 'gao_hto', libelle: 'Réduction de la pression intraoculaire élevée dans le glaucome à angle ouvert et l\'hypertonie intraoculaire de l\'adulte (y compris le sujet âgé)', statut: 'amm', lignes: PGA_1 }
            ]
        },
        'Bimatoprost': {
            rcp: EMA('lumigan'),
            indications: [
                { id: 'gao_hto', libelle: 'Réduction de la pression intraoculaire élevée dans le glaucome à angle ouvert et l\'hypertonie intraoculaire de l\'adulte, seul ou en association à un bêtabloquant', statut: 'amm', lignes: PGA_1 }
            ]
        },
        'Travoprost': {
            rcp: EMA('travatan'),
            indications: [
                { id: 'gao_hto', libelle: 'Réduction de la pression intraoculaire élevée dans le glaucome à angle ouvert et l\'hypertonie intraoculaire de l\'adulte', statut: 'amm', lignes: PGA_1 }
            ]
        },
        'Tafluprost': {
            rcp: 'https://www.medicines.org.uk/emc/product/5115/smpc',
            indications: [
                { id: 'gao_sans_conservateur', libelle: 'PIO élevée (glaucome à angle ouvert, hypertonie oculaire) : en monothérapie chez le patient qui bénéficierait d\'un collyre sans conservateur', statut: 'amm', lignes: [L(1, GLAU, 'EGS_2025', 'Q3 p. 21', 'PGA en 1er choix médical ; les collyres sans conservateur sont probablement mieux tolérés par la surface oculaire, à efficacité égale (commentaire de Q3).')] },
                { id: 'gao_apres_1re', libelle: 'PIO élevée : en monothérapie après réponse insuffisante, intolérance ou contre-indication au traitement de 1re intention', statut: 'amm', lignes: [L(2, 'intolérance au PGA de 1re intention', 'NICE_NG81', '1.4.7', 'En cas d\'intolérance, d\'abord un autre PGA générique, puis un bêtabloquant.')] },
                { id: 'gao_association_bb', libelle: 'PIO élevée : en association à un bêtabloquant', statut: 'amm', lignes: [], note: 'Aucune place relue pour cette association.' }
            ],
            note: 'RCP Saflutan (procédure décentralisée) lu dans sa version britannique, la fiche française n\'ayant pas été trouvée.'
        },
        'Timolol': {
            rcp: BDPM('64342874'),
            indications: [
                { id: 'gao_hto', libelle: 'Hypertonie intraoculaire ; glaucome chronique à angle ouvert', statut: 'amm', lignes: [BB_COLLYRE], note: NOTE_BB_COLLYRE }
            ]
        },
        'Betaxolol': {
            rcp: BDPM('60100877'),
            indications: [
                { id: 'gao_hto', libelle: 'Glaucome chronique à angle ouvert ; hypertonie intraoculaire (Betoptic, collyre)', statut: 'amm', lignes: [BB_COLLYRE], note: NOTE_BB_COLLYRE },
                { id: 'hta', libelle: 'Hypertension artérielle (Kerlone, voie orale)', statut: 'amm', rcp: BDPM('67702384'), lignes: HTA_BB },
                { id: 'angor', libelle: 'Prophylaxie des crises d\'angor d\'effort (Kerlone, voie orale)', statut: 'amm', rcp: BDPM('67702384'), lignes: [ANGOR_BB_ICA] }
            ]
        },
        'Carteolol': {
            rcp: BDPM('63185466'),
            indications: [
                { id: 'gao_hto', libelle: 'Hypertonie intraoculaire ; glaucome chronique à angle ouvert', statut: 'amm', lignes: [BB_COLLYRE], note: NOTE_BB_COLLYRE }
            ]
        },
        'Brimonidine': {
            rcp: BDPM('68451230'),
            indications: [
                { id: 'gao_association', libelle: 'PIO élevée (hypertonie oculaire, glaucome à angle ouvert) : en association à d\'autres traitements quand une monothérapie n\'atteint pas la PIO cible', statut: 'amm', lignes: [GLAU_AJOUT] },
                { id: 'gao_monotherapie', libelle: 'PIO élevée : en monothérapie si les bêtabloquants sont contre-indiqués ou inefficaces', statut: 'amm', lignes: [GLAU_INTOL], note: 'Le RCP lui-même réserve la monothérapie à l\'échec ou à la contre-indication des bêtabloquants.' }
            ]
        },
        'Dorzolamide': {
            rcp: BDPM('69918085'),
            indications: [
                { id: 'gao_association', libelle: 'PIO élevée (hypertonie oculaire, glaucome à angle ouvert) : en association à un collyre bêtabloquant (glaucome pseudo-exfoliatif compris)', statut: 'amm', lignes: [GLAU_AJOUT] },
                { id: 'gao_monotherapie', libelle: 'PIO élevée : en monothérapie si les bêtabloquants sont contre-indiqués ou inefficaces', statut: 'amm', lignes: [GLAU_INTOL], note: 'Le RCP lui-même réserve la monothérapie à l\'échec ou à la contre-indication des bêtabloquants.' }
            ]
        },
        'Brinzolamide': {
            rcp: EMA('azopt'),
            indications: [
                { id: 'gao_association', libelle: 'PIO élevée (hypertonie oculaire, glaucome à angle ouvert) : en association aux bêtabloquants ou aux analogues des prostaglandines', statut: 'amm', lignes: [GLAU_AJOUT] },
                { id: 'gao_monotherapie', libelle: 'PIO élevée : en monothérapie si les bêtabloquants sont contre-indiqués ou inefficaces', statut: 'amm', lignes: [GLAU_INTOL], note: 'Le RCP lui-même réserve la monothérapie à l\'échec ou à la contre-indication des bêtabloquants.' }
            ]
        },
        'Apraclonidine': {
            rcp: BDPM('60941378'),
            indications: [
                { id: 'glaucome_court_terme', libelle: 'Traitement additionnel à court terme du glaucome chronique, sous traitement maximal toléré, pour retarder le laser ou la chirurgie (Iopidine 0,5 %)', statut: 'amm', lignes: [], note: 'Aucune place relue. RCP 4.1 : effet qui n\'excède pas un mois chez la plupart des patients, bénéfice incertain en 3e médicament réduisant la sécrétion d\'humeur aqueuse.' }
            ]
        },
        'Pilocarpine': {
            rcp: BDPM('66997501'),
            indications: [
                { id: 'glaucome_chronique', libelle: 'Glaucome chronique simple (Isopto-Pilocarpine, collyre)', statut: 'amm', lignes: [GLAU_INTOL] },
                { id: 'fermeture_angle', libelle: 'Crise aiguë de glaucome par fermeture de l\'angle (collyre)', statut: 'amm', lignes: [], note: 'Aucune place relue. EGS 2025 (« Choosing wisely » n° 11, p. 32) : la fermeture aiguë de l\'angle n\'est pas toujours due au bloc pupillaire, et la pilocarpine peut l\'aggraver par mécanisme cristallinien ou rétro-cristallinien.' },
                { id: 'diagnostic_mydriase', libelle: 'Diagnostic des causes de mydriase (collyre)', statut: 'amm', lignes: [], note: 'Usage diagnostique, sans place thérapeutique.' },
                { id: 'xerostomie_radiotherapie', libelle: 'Hyposialies et xérostomies post-radiothérapiques de l\'adulte (Salagen, voie orale)', statut: 'amm', rcp: BDPM('67995282'), lignes: [], note: 'Aucune place relue.' },
                { id: 'sjogren', libelle: 'Sécheresses buccale et oculaire du syndrome de Gougerot-Sjögren, en cas d\'inefficacité des traitements locaux (Salagen, voie orale)', statut: 'amm', rcp: BDPM('67995282'), lignes: [L(2, 'syndrome de Sjögren, dysfonction salivaire modérée', 'EULAR_SJOGREN_2019', 'sécheresse buccale', 'Traitements topiques d\'abord ; stimulation pharmacologique (agoniste muscarinique, LoE 1b, grade B) si la dysfonction glandulaire est modérée ; substituts salivaires si elle est sévère.')] }
            ],
            note: 'Salagen, RCP 4.2 : prudence chez le sujet âgé (déshydratation par sueurs excessives, effets cardiaques, ophtalmologiques et neurologiques).'
        },
        // ------------------------------------------------ Lot 12b : endothéline, divers, immunosuppresseurs, oncologie
        'Bosentan': {
            rcp: EMA('tracleer'),
            indications: [
                { id: 'htap', libelle: 'Hypertension artérielle pulmonaire en classe fonctionnelle OMS III (idiopathique, héritable, sclérodermie sans atteinte interstitielle significative, Eisenmenger) ; améliorations aussi en classe II', statut: 'amm', note: 'ESC/ERS 2022 : ajout du bosentan au sildénafil non recommandé pour réduire la morbi-mortalité (Rec. Table 10, III B) ; interactions avec le sildénafil, les AVK et les contraceptifs ; bilan hépatique mensuel. Traitements de l\'HTAP non recommandés dans l\'HTP du cœur gauche (Rec. Table 22A, III A).', lignes: [
                    L(1, 'HTAP idiopathique, héritable ou médicamenteuse sans comorbidité cardiopulmonaire', 'ESC_ERS_HTP_2022', 'Rec. Table 9 p. 60', 'Association initiale d\'un antagoniste des récepteurs de l\'endothéline autre que l\'ambrisentan ou le macitentan et d\'un iPDE5 à envisager (IIa B).'),
                    L(1, 'HTAP avec comorbidités cardiopulmonaires (sujet âgé : HTA, diabète, coronaropathie, obésité)', 'ESC_ERS_HTP_2022', 'Rec. Table 11 p. 63', 'Monothérapie initiale par iPDE5 ou antagoniste des récepteurs de l\'endothéline (IIa C).')] },
                { id: 'ulceres_digitaux', libelle: 'Réduction du nombre de nouveaux ulcères digitaux de la sclérodermie systémique avec ulcères digitaux évolutifs', statut: 'amm', lignes: [L(null, 'sclérodermie systémique avec ulcères digitaux', 'EULAR_SSC_2023', 'tableau 1', 'Bosentan à envisager pour réduire le nombre de nouveaux ulcères digitaux (LoE 1a, A) ; iPDE5 et/ou iloprost IV pour traiter les ulcères constitués.')] }
            ]
        },
        'Ambrisentan': {
            rcp: EMA('volibris'),
            indications: [
                { id: 'htap', libelle: 'Hypertension artérielle pulmonaire de l\'adulte en classe fonctionnelle OMS II et III, seul ou en association (HTAP idiopathique, collagénose)', statut: 'amm', note: 'RCP 4.3 : contre-indiqué dans la fibrose pulmonaire idiopathique, avec ou sans HTP. ESC/ERS 2022 : traitements de l\'HTAP non recommandés dans l\'HTP du cœur gauche (Rec. Table 22A, III A).', lignes: [
                    L(1, 'HTAP idiopathique, héritable ou médicamenteuse sans comorbidité cardiopulmonaire', 'ESC_ERS_HTP_2022', 'Rec. Table 9 p. 60', 'Association initiale ambrisentan + tadalafil (I B).'),
                    L(1, 'HTAP avec comorbidités cardiopulmonaires (sujet âgé : HTA, diabète, coronaropathie, obésité)', 'ESC_ERS_HTP_2022', 'Rec. Table 11 p. 63', 'Monothérapie initiale par iPDE5 ou antagoniste des récepteurs de l\'endothéline (IIa C).')] }
            ]
        },
        'Pseudoephedrine': {
            rcp: BDPM('69445376'),
            indications: [
                { id: 'rhume', libelle: 'Congestion nasale d\'une rhinosinusite aiguë présumée virale avec céphalée et/ou fièvre (associations orales, ex. Rhinadvil Rhume)', statut: 'amm', note: 'RCP 4.3 : contre-indiqué après un AVC ou un infarctus, dans l\'insuffisance coronarienne sévère, l\'HTA sévère ou mal équilibrée.', lignes: [EVITER('rhume', 'ANSM_VASOCONSTRICTEURS_2023', 'actualité du 22/10/2023, mise à jour 10/12/2024', 'Ne pas utiliser les formes orales des vasoconstricteurs pour soulager le rhume (infarctus, AVC, PRES, vasoconstriction cérébrale réversible).')] }
            ]
        },
        'Megestrol': {
            rcp: BDPM('67448384'),
            indications: [
                { id: 'cancer_sein', libelle: 'Traitement palliatif des carcinomes du sein (Megace)', statut: 'amm', lignes: [], note: 'Aucune place relue. Beers 2023 (tableau 2, système endocrinien) : éviter — effet minime sur le poids, risque thrombotique et peut-être de décès.' },
                { id: 'orexigene', libelle: 'Stimulation de l\'appétit (anorexie, cachexie)', statut: 'hors_amm', lignes: [
                    EVITER(SA, 'STOPP_START_2024', 'STOPP p. 14', 'STOPP : acétate de mégestrol prescrit comme orexigène.'),
                    EVITER(SA, 'BEERS_2023', 'tableau 2 (système endocrinien)', 'Mégestrol : éviter (effet minime sur le poids, événements thrombotiques, peut-être décès ; qualité modérée, recommandation forte).')] }
            ]
        },
        'Somatropine': {
            rcp: BDPM('64679852'),
            indications: [
                { id: 'deficit_somatotrope_adulte', libelle: 'Traitement substitutif du déficit somatotrope sévère de l\'adulte (acquis à l\'âge adulte avec pathologie hypothalamo-hypophysaire, ou acquis dans l\'enfance), prouvé par un test dynamique', statut: 'amm', lignes: [L(null, 'déficit somatotrope rigoureusement établi', 'BEERS_2023', 'tableau 2 (système endocrinien)', 'Hormone de croissance : éviter, sauf déficit diagnostiqué sur des critères établis (œdème, arthralgies, canal carpien, gynécomastie, hyperglycémie ; qualité élevée, recommandation forte).')] },
                { id: 'pediatrie', libelle: 'Indications pédiatriques (retards de croissance)', statut: 'amm', lignes: [], note: 'Hors du champ gériatrique.' }
            ]
        },
        'Atropine': {
            rcp: BDPM('69984085'),
            indications: [
                { id: 'uveite', libelle: 'Inflammations uvéales (uvéites antérieures et postérieures, réactions uvéales post-agression ou chirurgicales) (Atropine Alcon 1 %, collyre)', statut: 'amm', lignes: [], note: 'Aucune place relue.' },
                { id: 'cycloplegie', libelle: 'Cycloplégie pour réfraction ; pénalisation optique de l\'amblyopie (collyre)', statut: 'amm', lignes: [], note: 'Usage diagnostique ou pédiatrique.' },
                { id: 'injectable', libelle: 'Prémédication anesthésique, antagonisme des effets muscariniques de la néostigmine, bradycardie ou BAV vagal, réanimation, intoxication par les anticholinestérasiques (solution injectable)', statut: 'amm', rcp: BDPM('61308525'), lignes: [], note: 'Usages d\'urgence et d\'anesthésie, sans place à hiérarchiser.' }
            ],
            note: 'Beers 2023 (tableau 2 p. 2062) : antispasmodiques digestifs fortement anticholinergiques, dont l\'atropine sauf collyre, à éviter — aucune forme orale antispasmodique n\'est commercialisée en France.'
        },
        'Azathioprine': {
            rcp: BDPM('64204250'),
            indications: [
                { id: 'greffe', libelle: 'Prévention du rejet du greffon après transplantation d\'organe, en association aux corticoïdes ou à d\'autres immunosuppresseurs', statut: 'amm', lignes: [GREFFE_AP2] },
                { id: 'lupus', libelle: 'Formes sévères de lupus (corticodépendance, intolérance ou réponse insuffisante aux corticoïdes)', statut: 'amm', lignes: [LUPUS_IS, L(null, 'néphropathie lupique, entretien après cyclophosphamide', 'EULAR_LUPUS_2023', 'tableau 1 p. 17, rec. 9', 'Azathioprine ou mycophénolate en relais du cyclophosphamide (1a/A).')] },
                { id: 'autoimmunes', libelle: 'Formes sévères de polyarthrite rhumatoïde, hépatite auto-immune, PTI, anémie hémolytique auto-immune, dermatomyosite, polymyosite, vascularites systémiques, pemphigus', statut: 'amm', lignes: [], note: 'Aucune place relue ; EULAR 2022 (polyarthrite rhumatoïde) ne cite pas l\'azathioprine.' },
                { id: 'mici', libelle: 'Maladie de Crohn et rectocolite hémorragique modérées à sévères nécessitant une corticothérapie', statut: 'amm', lignes: [], note: 'Aucune place relue.' }
            ]
        },
        'Ciclosporine': {
            rcp: BDPM('65981679'),
            indications: [
                { id: 'greffe', libelle: 'Prévention et traitement du rejet après transplantation d\'organe solide ; allogreffe de moelle, prévention et traitement de la réaction du greffon contre l\'hôte', statut: 'amm', lignes: [GREFFE_ICN2] },
                { id: 'uveite', libelle: 'Uvéites endogènes intermédiaires ou postérieures non infectieuses menaçant la vision, uvéite de Behçet', statut: 'amm', lignes: [], note: 'Aucune place relue.' },
                { id: 'nephrotique', libelle: 'Syndromes néphrotiques corticodépendants ou corticorésistants des glomérulopathies primitives', statut: 'amm', lignes: [], note: 'Aucune place relue.' },
                { id: 'pr', libelle: 'Polyarthrite rhumatoïde active et sévère', statut: 'amm', lignes: [], note: 'Aucune place relue ; EULAR 2022 ne cite pas la ciclosporine.' },
                { id: 'dermatologie', libelle: 'Psoriasis sévère ; dermatite atopique sévère nécessitant un traitement systémique', statut: 'amm', lignes: [], note: 'Aucune place relue.' }
            ]
        },
        'Tacrolimus': {
            rcp: BDPM('63395596'),
            indications: [
                { id: 'greffe', libelle: 'Prévention du rejet du greffon chez le transplanté hépatique, rénal ou cardiaque ; rejet résistant aux autres immunosuppresseurs (Prograf)', statut: 'amm', lignes: [GREFFE_ICN1] },
                { id: 'nephropathie_lupique', libelle: 'Néphropathie lupique, en association au mycophénolate', statut: 'hors_amm', lignes: [L(null, 'néphropathie lupique active', 'EULAR_LUPUS_2023', 'tableau 1 p. 17, rec. 8', 'Inhibiteur de la calcineurine (voclosporine ou tacrolimus) associé au mycophénolate, parmi les options d\'induction (1b/A).')] }
            ]
        },
        'Mycophenolate mofetil': {
            rcp: EMA('cellcept'),
            indications: [
                { id: 'greffe', libelle: 'Prévention du rejet aigu après allogreffe rénale, cardiaque ou hépatique, en association à la ciclosporine et aux corticoïdes (CellCept)', statut: 'amm', rcp: EMA('cellcept'), lignes: [GREFFE_AP1] },
                { id: 'lupus', libelle: 'Lupus systémique non rénal, réponse insuffisante à l\'hydroxychloroquine ou corticodépendance', statut: 'hors_amm', lignes: [LUPUS_IS] },
                { id: 'nephropathie_lupique', libelle: 'Néphropathie lupique (induction et entretien)', statut: 'hors_amm', lignes: [L(1, 'néphropathie lupique active', 'EULAR_LUPUS_2023', 'tableau 1 p. 17, rec. 8-9', 'Induction par mycophénolate ou cyclophosphamide IV faible dose (1a/A), éventuellement avec bélimumab ou un inhibiteur de la calcineurine ; entretien par mycophénolate au moins 3 ans.')] }
            ]
        },
        'Mycophenolate': {
            rcp: EMA('cellcept'),
            indications: [
                { id: 'greffe', libelle: 'Prévention du rejet aigu après allogreffe rénale, cardiaque ou hépatique, en association à la ciclosporine et aux corticoïdes (CellCept)', statut: 'amm', rcp: EMA('cellcept'), lignes: [GREFFE_AP1] },
                { id: 'lupus', libelle: 'Lupus systémique non rénal, réponse insuffisante à l\'hydroxychloroquine ou corticodépendance', statut: 'hors_amm', lignes: [LUPUS_IS] },
                { id: 'nephropathie_lupique', libelle: 'Néphropathie lupique (induction et entretien)', statut: 'hors_amm', lignes: [L(1, 'néphropathie lupique active', 'EULAR_LUPUS_2023', 'tableau 1 p. 17, rec. 8-9', 'Induction par mycophénolate ou cyclophosphamide IV faible dose (1a/A), éventuellement avec bélimumab ou un inhibiteur de la calcineurine ; entretien par mycophénolate au moins 3 ans.')] },
                { id: 'greffe_renale_sodique', libelle: 'Prévention du rejet aigu après allogreffe rénale de l\'adulte, en association à la ciclosporine et aux corticoïdes (Myfortic, mycophénolate sodique)', statut: 'amm', rcp: BDPM('69678277'), lignes: [GREFFE_AP1] }
            ]
        },
        'Tamoxifene': {
            rcp: BDPM('69392468'),
            indications: [
                { id: 'sein_adjuvant', libelle: 'Carcinome mammaire, traitement adjuvant (prévention des récidives)', statut: 'amm', lignes: [], note: NOTE_ONCO },
                { id: 'sein_avance', libelle: 'Carcinome mammaire évolué, localement ou métastatique', statut: 'amm', lignes: [], note: NOTE_ONCO }
            ]
        },
        'Abiratérone': {
            rcp: EMA('zytiga'),
            indications: [
                { id: 'mhspc', libelle: 'Cancer de la prostate métastatique hormonosensible à haut risque nouvellement diagnostiqué, avec suppression androgénique et prednisone ou prednisolone', statut: 'amm', lignes: [], note: NOTE_ONCO },
                { id: 'mcrpc', libelle: 'Cancer de la prostate métastatique résistant à la castration, peu ou pas symptomatique après échec de la suppression androgénique, ou en progression après docétaxel', statut: 'amm', lignes: [], note: NOTE_ONCO }
            ]
        },
        // ------------------------------------------------ Lot 11b (10/12) : seul traitement anti-infectieux au long cours retenu
        'Terbinafine': {
            rcp: BDPM('66387487'),
            note: 'Lot 11b écarté par Julien (pas de pathologie aiguë en EGS) ; la terbinafine est gardée comme traitement de plusieurs mois. RCP 4.2 : 6 semaines (mains), 12 semaines (pieds), parfois 6 mois ou plus ; fonction hépatique et rénale à envisager chez le sujet âgé ; 4.4 : insuffisances hépatiques graves rares.',
            indications: [
                { id: 'onychomycose', libelle: 'Onychomycoses', statut: 'amm', note: 'Itraconazole (Sporanox), alternative de la BAD : son RCP français dit que son efficacité n\'a pas été déterminée dans les onychomycoses (4.1).', lignes: [
                    L(1, 'onychomycose à dermatophyte', 'BAD_ONYCHO_2014', '§ 10.2.2 et 10.2.4, p. 944-946', 'Supérieure à l\'itraconazole in vitro et in vivo ; efficacité moindre après 65 ans (p. 946).')] },
                { id: 'dermatophytie_cutanee', libelle: 'Dermatophyties cutanées étendues ou résistantes au traitement local', statut: 'amm', note: 'Aucune recommandation lue ne la hiérarchise.', lignes: [] },
                { id: 'candidose_cutanee', libelle: 'Candidoses cutanées étendues ou résistantes au traitement local', statut: 'amm', note: 'Aucune recommandation lue ne la hiérarchise.', lignes: [] }
            ]
        },
        'Tropatepine': {
            rcp: BDPM('66631817'),
            indications: [
                { id: 'parkinsonisme_neuroleptiques', libelle: 'Syndromes parkinsoniens induits par les neuroleptiques', statut: 'amm', note: 'RCP 4.4 : risque d\'aggravation d\'une détérioration intellectuelle dans les démences.', lignes: [STOPP_ANTICHOL_NL] }
            ]
        }
    };

    const STATUTS_INDICATION = {
        amm: { court: 'AMM', long: 'Indication de l\'AMM (RCP)' },
        aac: { court: 'AAC', long: 'Accès compassionnel (ANSM) — hors AMM française' },
        hors_amm: { court: 'Hors AMM', long: 'Hors AMM, usage retenu par une recommandation' }
    };
    const LIGNES_PATIENT = [['', 'Non précisée'], ['1', '1re ligne'], ['2', '2e ligne'], ['3', '3e ligne'], ['4', '4e ligne ou plus']];

    function _cle(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
    const _index = {};
    Object.keys(MEDICAMENTS).forEach(k => { _index[_cle(k)] = k; });

    // Fiche d'un médicament par sa DCI (accents et casse indifférents) — null si le
    // médicament n'est pas encore renseigné.
    function indicationsDe(dci) {
        const k = _index[_cle(dci)];
        return k ? Object.assign({ dci: k }, MEDICAMENTS[k]) : null;
    }
    function libelleRang(l) {
        if (!l) return '';
        if (l.avis === 'eviter') return 'À éviter';
        if (l.rang == null) return 'Place non hiérarchisée';
        return l.rang === 1 ? '1re ligne' : l.rang + 'e ligne';
    }
    // Rapproche la ligne déclarée chez le patient de la place publiée. Rend un constat,
    // jamais une alerte : la source décrit une stratégie, le dossier une histoire.
    function comparerLigne(indication, lignePatient) {
        const n = parseInt(lignePatient, 10);
        if (!indication) return null;
        const lignes = indication.lignes || [];
        const evit = lignes.find(l => l.avis === 'eviter');
        if (evit) return { niveau: 'eviter', texte: 'Une source déconseille cette molécule dans cette indication'
            + (evit.contexte ? ', dans ce contexte : ' + evit.contexte : '') + ' (' + (SOURCES[evit.source] || {}).court + ', ' + evit.ref + ').' };
        const classees = lignes.filter(l => typeof l.rang === 'number');
        if (!classees.length || !n) return null;
        const rg = r => (r === 1 ? '1re' : r + 'e');
        const min = Math.min.apply(null, classees.map(l => l.rang));
        if (n < min) return { niveau: 'avant', texte: 'Prescrite en ' + rg(n) + ' ligne ; la source la situe en ' + rg(min) + ' ligne au plus tôt.' };
        // Deux sources peuvent placer la molécule différemment (ESC : ARNI d'emblée ;
        // STOPP/START : après l'IEC) : la plus tardive est dite, sans trancher.
        const plusTard = classees.filter(l => l.rang > n).sort((a, b) => b.rang - a.rang)[0];
        if (plusTard) return { niveau: 'divergence', texte: 'Position compatible avec une source ; '
            + (SOURCES[plusTard.source] || {}).court + ' (' + plusTard.ref + ') la situe en ' + rg(plusTard.rang) + ' ligne au plus tôt.' };
        return { niveau: 'conforme', texte: 'Position compatible avec la source.' };
    }
    // Pré-remplissage depuis la fenêtre de précision : une donnée saisie une fois.
    function deduireDepuisPrecisions(dci, precisions) {
        const fiche = indicationsDe(dci);
        const p = precisions || {};
        const out = {};
        if (p.ligne === 'premiere') out.ligne = '1';
        else if (p.ligne === 'apres_echec') out.ligne = '2';
        // AVK : « AOD contre-indiqué » ne dit pas si c'est une valve ou un DFG < 15 —
        // rien n'est déduit de cette réponse.
        if (p.ligne_avk === 'premiere') out.ligne = '1';
        else if (p.ligne_avk === 'aod_echec') out.ligne = '2';
        if ((p.ligne_avk === 'premiere' || p.ligne_avk === 'aod_echec') && fiche && fiche.indications.some(i => i.id === 'fa')) out.indication = 'fa';
        if (fiche) {
            const ind = fiche.indications.find(i => i.precision && Object.keys(i.precision).every(c => [].concat(i.precision[c]).indexOf(p[c]) !== -1));
            if (ind) out.indication = ind.id;
        }
        return out;
    }

    const api = { SOURCES, MEDICAMENTS, STATUTS_INDICATION, LIGNES_PATIENT, indicationsDe, libelleRang, comparerLigne, deduireDepuisPrecisions };
    root.INDICATIONS_DB = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
