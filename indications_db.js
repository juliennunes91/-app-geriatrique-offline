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
    const HTA_ALPHA = EVITER('patient à risque de chutes', SS, 'p. 24', 'STOPP : α-bloquant prescrit pour une hypertension chez un patient à risque de chutes. La fiche HAS 2016 ne cite pas les α-bloquants.');
    const NEPHRO_IEC = L(1, 'néphropathie diabétique ou IRC avec protéinurie (albuminurie > 300 mg/24 h), DFG ≥ 30', SS, 'p. 33', 'START : IEC (ARA2 si intolérance aux IEC).');
    const NEPHRO_ARA2 = L(2, 'néphropathie diabétique ou IRC avec protéinurie (albuminurie > 300 mg/24 h), DFG ≥ 30', SS, 'p. 33', 'START : IEC d\'abord ; ARA2 si intolérance aux IEC.');
    const HTA_ANSE_IRC = L(1, 'HTA avec insuffisance rénale sévère (stades 4-5)', HAS, 'p. 6 ; p. 9', 'Le diurétique de l\'anse remplace le thiazidique en cas d\'insuffisance rénale sévère.');
    const HTA_ANSE_STOPP = L(2, SA, SS, 'p. 11', 'STOPP : diurétique de l\'anse en 1re intention pour une HTA, ou pour une HTA avec incontinence urinaire.');
    const HBP_ALPHA = EVITER('patient à risque de chutes', SS, 'p. 24', 'STOPP : α-bloquant pour un prostatisme chez un patient à risque de chutes (sauf silodosine).');
    const FA_BB_AMM = (libelle) => ({ id: 'fa', libelle: libelle, statut: 'amm', lignes: [FA_FREQ_BB_DIG, START_FA_BB] });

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
                { id: 'panique', libelle: 'Trouble panique, avec ou sans agoraphobie', statut: 'amm', lignes: [] }
            ]
        },
        'Duloxetine': {
            rcp: 'https://base-donnees-publique.medicaments.gouv.fr/affichageDoc.php?specid=66334292',
            indications: [
                { id: 'edm', libelle: 'Trouble dépressif majeur', statut: 'amm', lignes: [EDM_SA_IRSN, EDM_TNC_IRSN],
                  note: 'Pas de duloxétine si DFG < 30 ml/min (item 35) ni en insuffisance hépatique (item 38).' },
                { id: 'douleur_neuro_diab', libelle: 'Douleur neuropathique diabétique périphérique', statut: 'amm', lignes: [] },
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
                { id: 'douleur_neuro', libelle: 'Douleurs neuropathiques de l\'adulte', statut: 'amm', precision: { indication_tca: 'douleur' }, lignes: [] }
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
                { id: 'epilepsie', libelle: 'Épilepsies partielles et généralisées', statut: 'amm', lignes: [] },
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
                { id: 'angor', libelle: 'Prophylaxie des crises d\'angor d\'effort (Detensiel)', statut: 'amm', rcp: BDPM('60747455'), lignes: [] },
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
                { id: 'angor', libelle: 'Prophylaxie des crises d\'angor d\'effort', statut: 'amm', lignes: [] },
                { id: 'post_idm', libelle: 'Traitement au long cours après infarctus du myocarde (Seloken 100 mg)', statut: 'amm', lignes: [] },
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
                { id: 'prevention_cv', libelle: 'Prévention cardiovasculaire : maladie athérothrombotique avérée, ou diabète avec au moins un autre facteur de risque', statut: 'amm', lignes: [] },
                { id: 'nephropathie', libelle: 'Néphropathie diabétique (micro- ou macroprotéinurie) ou non diabétique avec protéinurie ≥ 3 g/j', statut: 'amm', lignes: [NEPHRO_IEC] },
                { id: 'ic', libelle: 'Insuffisance cardiaque symptomatique', statut: 'amm', lignes: IEC_IC },
                { id: 'post_idm', libelle: 'Prévention secondaire après infarctus aigu avec signes d\'insuffisance cardiaque (instauration après 48 h)', statut: 'amm', lignes: [] }
            ]
        },
        'Perindopril': {
            rcp: BDPM('68391071'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: [HTA_1_SRAA, START_HTA] },
                { id: 'coronaire', libelle: 'Maladie coronaire stable : réduction des évènements cardiaques après infarctus et/ou revascularisation', statut: 'amm', lignes: [] },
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
                { id: 'post_idm', libelle: 'Post-infarctus avec dysfonction ventriculaire gauche (FE ≤ 40 %) sans signe clinique d\'insuffisance cardiaque', statut: 'amm', lignes: [] },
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
                { id: 'post_idm', libelle: 'Post-infarctus récent (12 h à 10 jours) avec insuffisance cardiaque ou dysfonction systolique VG, patient stable', statut: 'amm', lignes: [] },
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
                { id: 'dt2', libelle: 'Diabète de type 2 insuffisamment contrôlé (monothérapie si metformine inadaptée, ou en association)', statut: 'amm', lignes: [] },
                { id: 'mrc', libelle: 'Maladie rénale chronique', statut: 'amm', lignes: [] }
            ]
        },
        'Empagliflozin': {
            rcp: EMA('jardiance'),
            indications: [
                { id: 'ic', libelle: 'Insuffisance cardiaque chronique symptomatique', statut: 'amm', lignes: ISGLT2_IC },
                { id: 'dt2', libelle: 'Diabète de type 2 insuffisamment contrôlé (monothérapie si metformine inadaptée, ou en association)', statut: 'amm', lignes: [] },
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
                { id: 'angor', libelle: 'Angor stable chronique, rythme sinusal, FC ≥ 70/min : intolérance ou contre-indication aux bêtabloquants, ou contrôle insuffisant sous bêtabloquant', statut: 'amm', lignes: [] }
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
                { id: 'angor', libelle: 'Traitement préventif des crises d\'angor (dont angor spontané et de Prinzmetal pour la forme à libération immédiate)', statut: 'amm', rcp: BDPM('63692245'), lignes: [] },
                { id: 'hta', libelle: 'Hypertension artérielle (formes LP)', statut: 'amm', lignes: [HTA_1] },
                Object.assign({}, FA_FREQ_HORS_AMM, {
                    note: 'Pas d\'indication de FA dans les RCP français du diltiazem oral.',
                    lignes: [FA_FREQ_ICA, ICA_EVITER_IC, ICA_EVITER_STOPP] })
            ]
        },
        'Verapamil': {
            rcp: BDPM('66814925'),
            indications: [
                { id: 'angor', libelle: 'Angor sous toutes ses formes', statut: 'amm', lignes: [] },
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
                { id: 'angor', libelle: 'Angor chronique stable', statut: 'amm', lignes: [] },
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
                { id: 'angor', libelle: 'Angor stable', statut: 'amm', lignes: [] }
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
                { id: 'angor', libelle: 'Traitement préventif de l\'angor stable, en association à un bêtabloquant (formes LP)', statut: 'amm', lignes: [] }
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
                { id: 'post_idm', libelle: 'Prévention secondaire après infarctus avec dysfonction ventriculaire gauche (FE ≤ 35 %), avec ou sans signes d\'insuffisance cardiaque', statut: 'amm', lignes: [] }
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
                { id: 'angor', libelle: 'Prophylaxie des crises d\'angor', statut: 'amm', lignes: [] },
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
                { id: 'angor', libelle: 'Angor', statut: 'amm', lignes: [] },
                { id: 'post_idm', libelle: 'Prévention de la récidive après infarctus du myocarde', statut: 'amm', lignes: [] },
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
                { id: 'angor', libelle: 'Angor d\'effort', statut: 'amm', lignes: [] }
            ]
        },
        'Acebutolol': {
            rcp: BDPM('64000931'),
            indications: [
                { id: 'hta', libelle: 'Hypertension artérielle', statut: 'amm', lignes: HTA_BB },
                { id: 'angor', libelle: 'Angor d\'effort', statut: 'amm', lignes: [] },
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
                { id: 'angor', libelle: 'Angor d\'effort', statut: 'amm', lignes: [] },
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
                { id: 'angor', libelle: 'Angor d\'effort', statut: 'amm', lignes: [] }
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
