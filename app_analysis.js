// app_analysis.js - V10.0 (v0.48 — synthèse intelligente, bio unifiée, registre structuré)

// Curation des règles « supplément » : IDs en quarantaine (non affichés) en attendant
// une revue clinique du corpus. Critères d'exclusion (vérifiés sur cas concrets) :
//  - SUP_CAUT_073 : faux positif (clé composée « ibuprofene topique » matchée par un
//    AINS oral → reco d'AINS topique injustifiée).
//  - SUP_PIMC_08 / SUP_STOP_078 : doublons du « Triple whammy » natif (SYND_045),
//    qui reste affiché car plus complet — évite 3 alertes pour le même mécanisme.
//  - SUP_STOP_043 : doublon de SUP_STOP_042 (« Antimuscarinique systemique », sous-
//    ensemble sans trospium) — on garde 042 (couverture complète).
//  - SUP_STOP_050 : doublon de SUP_STOP_049 (« Oestrogene systemique », clé « patch »
//    générique) — on garde 049 (clés plus précises).
//  - SUP_START_* (21 règles, START3) : famille entière mal modélisée — chaque règle se
//    déclenche sur la PRÉSENCE du médicament (med_keys) au lieu de son absence, sans
//    condition clinique ; et toutes les règles « supplement » sont de toute façon
//    fusionnées dans le bucket « À ÉVITER » (cf. plus bas), à l'opposé d'une omission.
//    Elles restent donc toutes en quarantaine. Les 4 critères réellement convertibles
//    (comorbidité existante, pas de doublon) ont été RÉIMPLÉMENTÉS nativement dans
//    geria_recos_final.js (INITIER), correctement modélisés (med_absent + comorbs/bio) :
//      • SUP_START_007 → IN_B04 (bêtabloquant / coronaropathie symptomatique, PAT_004)
//      • SUP_START_020 → IN_D05 (ISRS-IRSNA / trouble anxieux généralisé, PAT_044)
//      • SUP_START_021 → IN_D06 (agoniste dopaminergique / SJSR, PAT_051)
//      • SUP_START_024 → IN_E03 (érythropoïèse / anémie MRC sévère, PAT_029 + DFG<30 + Hb<10)
//    Non convertibles : SUP_START_013 (doublon IN_C01) et _032 (doublon IN_G01) ;
//    _023 (pas de code bio phosphatémie) ; _038/_045 (comorbidités PAT_055/PAT_040
//    inexistantes) ; _022/_028/_046/_048 (aucune comorbidité modélisée) ; _029/_030/_033/
//    _039 (déclencheurs non structurés : antibiothérapie/H.pylori/hypoxémie/corticothérapie) ;
//    _040/_041 (états historiques post-arrêt) ; _047 (PAT_026 trop générique) ; _059
//    (vaccin universel). Réévaluables si l'app modélise ces états cliniques.
//  - Clés médicament malformées (mots collés / posologie embarquée / schéma non
//    détectable par DCI) rendant la règle morte OU sémantiquement cassée, ET dont
//    le concept est couvert par une règle native fonctionnelle, ou indétectable :
//      • SUP_STOP_003 (nifédipine forme immédiate) → doublon mort de EV_PRISC_01.
//      • SUP_STOP_009 (antiagrégant + anticoagulant) → clé collée exprimant une
//        combinaison ; concept couvert par EV_C02 / EV_C04 / SUP_PIMC_09.
//      • SUP_STOP_058 (patch lidocaïne pour arthrose) → indication non détectable
//        et en conflit avec IN_K03 (qui recommande le patch en douleur neuropathique).
//  - Règles mortes par médicament (audit « presenceDead ») couvertes par une règle
//    fonctionnelle, ou dont l'indication n'est pas détectable :
//      • SUP_STOP_076 (oxybutynine) → doublon de EV_PRISC_03 / SUP_STOP_042.
//      • SUP_STOP_077 (tianeptine)  → doublon de EV_SFGG_AD_06.
//      • SUP_STOP_080 (clonazepam)  → couvert par EV_D08 (BZD ≥ 4 sem).
//      • SUP_STOP_057 (opioïdes LP)  → couvert par EV_K07 / EV_L01 / EV_L02 ; la
//        spécificité « libération prolongée » n'est pas détectable par DCI.
//      • SUP_STOP_044 (duloxétine, STOPP3-I7 « pour incontinence ») → indication non
//        détectable ; raviver sur le DCI nu sur-déclencherait sur toute duloxétine.
//    Ravivés à l'inverse (vraie lacune, DCI en base, pas de doublon) : SUP_STOP_037
//    (→ indométacine, PIM AINS) et SUP_STOP_079 (→ dompéridone, risque QT établi).
//  - Médicaments ajoutés en base (estradiol, œstrogènes conjugués, testostérone,
//    somatropine, mégestrol, paraffine) → règles ravivées par correction de clé :
//    SUP_STOP_049 (œstrogène systémique), _054 (testostérone), _055 (somatropine),
//    _027 (mégestrol), SUP_EU7_07 (paraffine). Pour éviter d'empiler plusieurs alertes
//    sur le même médicament, les variantes œstrogènes redondantes ou à indication non
//    détectable restent en quarantaine : SUP_STOP_012 (ATCD MTEV — non détectable, +
//    doublon testostérone/œstrogène), _051 (œstro+progestatif — pas de médicament
//    combiné modélisé), _052 (sans progestatif / statut utérin — non détectable,
//    doublon de _049).
// Revue éditoriale fine (volume d'alertes par thème) → curation_supplement_review.csv.
const SUPPLEMENT_QUARANTINE = new Set([
    'SUP_CAUT_073', 'SUP_PIMC_08', 'SUP_STOP_078', 'SUP_STOP_043', 'SUP_STOP_050',
    // SUP_STOP_053 (insuline « sliding scale » seule) : même condition et même conduite
    // qu'EV_BEERS_02 — deux cartes pour un fait (audit des cases, lot 5).
    'SUP_STOP_053',
    // SUP_STOP_011 (anticoagulant prolongé après EP) : fusionné dans SUP_STOP_010 — la base
    // ne distingue pas TVP et EP (une seule case « ATCD d'EP / TVP »), les deux sortaient ensemble.
    'SUP_STOP_011',
    // Clés malformées et/ou dose/forme non détectable.
    // (SUP_STOP_025 « fer oral fortes doses » a été RAVIVÉ après que l'extracteur
    // de texte libre injecte dose_fer_elevee dans le contexte clinique quand la
    // posologie extraite dépasse 600 mg/j — cf. text_extractor.js Tier 3.)
    // SUP_STOP_053 (insuline « sliding scale ») RAVIVÉ : insulines DCI ajoutées en base +
    // checkbox chkInsulineSlidingScale alimente le contexte_clinique "sliding_scale".
    'SUP_STOP_003', 'SUP_STOP_009', 'SUP_STOP_058',
    // Mortes par médicament : doublons de règles fonctionnelles, ou indication non détectable.
    // SUP_STOP_044 RAVIVÉ (revue 2026-10) : condition ramenée au terrain qu'il nomme —
    // contexte « incontinence » — au lieu du DCI nu qui sur-déclenchait.
    // SUP_STOP_080 conditionné (comorbs_absent épilepsie) mais MAINTENU en quarantaine :
    // EV_D08 et le protocole de déprescription portent déjà le clonazépam.
    'SUP_STOP_057', 'SUP_STOP_076', 'SUP_STOP_077', 'SUP_STOP_080',
    // SUP_STOP_026 (STOPP3-F6) : la condition a perdu sa pathologie — le critère vise
    // les antiagrégants/anticoagulants EN CAS D'ECTASIE VASCULAIRE ANTRALE GASTRIQUE
    // (« watermelon stomach »), qui ne figure que dans le message. La règle se
    // déclenchait donc chez TOUT patient anticoagulé, sous un titre « Antiagregant ou
    // anticoagulant » qui se lit comme une proscription générale. Pathologie non
    // modélisée dans MASTER_DB.PATHOLOGIES → quarantaine (même politique que _012).
    'SUP_STOP_026',
    // Variantes œstrogènes redondantes / indication non détectable (cf. SUP_STOP_049 actif).
    // SUP_STOP_051 RAVIVÉ (revue 2026-10) : œstrogène systémique + maladie artérielle
    // DÉCLARÉE (coronaropathie, AVC, AOMI) ; SUP_STOP_049 se tait alors (une carte).
    'SUP_STOP_012', 'SUP_STOP_052',
    // Famille SUP_START_* (START3) — déclenchées sur présence, jamais sur absence.
    'SUP_START_007', 'SUP_START_013', 'SUP_START_020', 'SUP_START_021', 'SUP_START_022',
    'SUP_START_023', 'SUP_START_024', 'SUP_START_028', 'SUP_START_029', 'SUP_START_030',
    'SUP_START_032', 'SUP_START_033', 'SUP_START_038', 'SUP_START_039', 'SUP_START_040',
    'SUP_START_041', 'SUP_START_045', 'SUP_START_046', 'SUP_START_047', 'SUP_START_048',
    'SUP_START_059'
]);

// #1 — Réconciliation par « cluster de mécanisme » : quand plusieurs alertes décrivent
// le MÊME mécanisme sous des libellés différents, ne garder que la plus prioritaire
// (score max) afin de réduire la redondance d'affichage. PRUDENCE : ne déclarer que des
// clusters où les variantes sont sémantiquement équivalentes (pas des angles cliniques
// distincts — DFG vs IC vs surveillance, qui doivent rester séparés). Liste à étendre
// après revue clinique (cf. curation_supplement_review.csv).
const ALERT_CLUSTERS = [
    { nom: 'triple_whammy', re: /triple whammy|triple association[^|]*(IEC|ARA2)[^|]*diur|m[ée]dicaments? n[ée]phrotoxiques en association/i }
];
function reconcileAlertClusters(alertes) {
    if (!Array.isArray(alertes) || alertes.length < 2) return alertes;
    const drop = new Set();
    ALERT_CLUSTERS.forEach(cl => {
        const membres = alertes.map((a, i) => ({ a, i })).filter(({ a }) => cl.re.test(a.titre || ''));
        if (membres.length > 1) {
            membres.sort((x, y) => (y.a.score || 0) - (x.a.score || 0)); // prioritaire en tête
            membres.slice(1).forEach(({ i }) => drop.add(i));
        }
    });
    return drop.size ? alertes.filter((a, i) => !drop.has(i)) : alertes;
}

// =========================================================
// SCORES_CONFIG — Seuils externalisés (modifiable sans toucher la logique)
// =========================================================
// HAS-BLED (Pisters, Chest 2010;138:1093). Le critère rénal est la dialyse, la greffe ou une
// créatinine ≥ 200 µmol/L — PAS un DFG < 50, qui faisait compter un point à toute IRC
// modérée. L'HTA ne compte que NON CONTRÔLÉE (PAS > 160). L'INR labile ne concerne que les
// AVK et n'est pas saisi.
function scoreHasBled(bioValues, age, sexe) {
    let score = 0; const detail = [];
    const ajoute = (c, lib) => { if (c) { score += 1; detail.push(lib + ' (+1)'); } };
    const anemie = bioValues['BIO_009'] > 0 && bioValues['BIO_009'] < (sexe === 'M' ? 13 : 12);
    ajoute(isChecked('chkHtaNonControlee'), 'HTA non contrôlée');
    ajoute(isChecked('chkDialyse') || bioValues['BIO_003'] >= SCORES_CONFIG.BIO.creat_has, 'Rein (dialyse ou créatinine ≥ 200 µmol/L)');
    ajoute(activeComorbs.includes('PAT_034'), 'Hépatopathie');
    ajoute(activeComorbs.includes('PAT_008'), 'ATCD AVC');
    ajoute(isChecked('chkSaignement') || anemie, anemie && !isChecked('chkSaignement') ? 'Prédisposition au saignement (anémie)' : 'Saignement');
    ajoute(age > SCORES_CONFIG.AGE.has_65, 'Âge > 65');
    ajoute(patientHasMedClass('ains') || patientHasMedClass('antiagregant'), 'Antiagrégant/AINS');
    ajoute(isChecked('chkAlcool'), 'Alcool');
    return { score, detail };
}
// DOAC Score (Aggarwal, Circulation 2023;148:936). Le DFG employé est celui de la saisie.
function scoreDoacAggarwal(bioValues, age) {
    let score = 0; const detail = [];
    const ajoute = (n, lib) => { score += n; detail.push(lib + ' (+' + n + ')'); };
    if (age >= 80) ajoute(5, 'Âge ≥ 80'); else if (age >= 75) ajoute(4, 'Âge 75-79'); else if (age >= 70) ajoute(3, 'Âge 70-74'); else if (age >= 65) ajoute(2, 'Âge 65-69');
    const dfg = bioValues['BIO_004'];
    if (dfg > 0 && dfg < 30) ajoute(2, 'DFG < 30'); else if (dfg > 0 && dfg <= 60) ajoute(1, 'DFG 30-60');
    const imc = getVal('patientBmi');
    if (imc > 0 && imc < 18.5) ajoute(1, 'IMC < 18,5');
    if (activeComorbs.includes('PAT_008')) ajoute(1, 'ATCD AVC/AIT');
    if (activeComorbs.some(c => ['PAT_016', 'PAT_016a', 'PAT_016b'].includes(c))) ajoute(1, 'Diabète');
    if (activeComorbs.includes('PAT_005')) ajoute(1, 'HTA');
    const nbAap = (activeMeds || []).filter(m => matchesDrugClass(sanitizeText(m.dci), m.classe || '', 'antiagregant')).length;
    if (nbAap >= 2) ajoute(3, 'Double antiagrégation'); else if (nbAap === 1) ajoute(2, 'Antiagrégant');
    if (patientHasMedClass('ains')) ajoute(1, 'AINS');
    if (isChecked('chkSaignement')) ajoute(3, 'ATCD de saignement');
    if (activeComorbs.includes('PAT_034')) ajoute(2, 'Hépatopathie');
    return { score: Math.min(score, 10), detail };
}

const SCORES_CONFIG = {
    CHA2DS2: {
        label: 'CHA₂DS₂-VA', desc: 'Risque thromboembolique dans la FA (ESC 2024)', border: 'info',
        seuils: { haut: 2 },
        conclusions: { 0: 'Risque faible — anticoagulation non recommandée', 1: 'Anticoagulation à considérer (évaluer bénéfice/risque)', haut: 'Anticoagulation recommandée (sauf CI)' }
    },
    HAS_BLED: {
        label: 'HAS-BLED', desc: 'Risque hémorragique sous anticoagulant', border: 'danger',
        seuils: { modere: 1, haut: 3 },
        conclusions: { 0: 'Risque faible', modere: 'Risque modéré — réévaluer bénéfice/risque', haut: 'Risque hémorragique élevé — prudence avec anticoagulant' }
    },
    ORBIT: {
        label: 'ORBIT-AF', desc: 'Risque de saignement sous AOD', border: 'warning',
        seuils: { modere: 3, haut: 4 },
        conclusions: { 0: 'Risque faible (2.4%/an)', modere: 'Risque modéré (4.7%/an)', haut: 'Risque hémorragique élevé (7.3%/an)' }
    },
    RISQ_PATH: {
        label: 'RISQ-PATH', desc: 'Risque d\'allongement du QT', border: 'primary',
        seuils: { modere: 5, haut: 10 },
        conclusions: { 0: 'Risque modéré', modere: 'Risque élevé — prudence avec QTc-allongeants', haut: 'Risque très élevé de TdP' }
    },
    TISDALE: {
        label: 'Score de Tisdale', desc: 'Risque de TdP en hospitalisation', border: 'dark',
        seuils: { modere: 7, haut: 11 },
        conclusions: { 0: 'Risque faible', modere: 'Risque modéré — ECG quotidien recommandé', haut: 'Risque élevé de TdP — monitoring ECG continu' }
    },
    // DOAC Score — Aggarwal R. et al., Circulation 2023;148:936-946 (dérivé de RE-LY, validé
    // dans GARFIELD-AF). La version précédente était attribuée à « Hijazi 2023 » et
    // cotait l'âge ≥ 75 à 1 point au lieu de 4 à 5 : un nonagénaire sortait en « risque faible ».
    // Catégories : très faible 0-3, faible 4-5, modéré 6-7, élevé 8-9, très élevé 10.
    DOAC: {
        label: 'DOAC Score', desc: 'Risque de saignement majeur sous AOD (Aggarwal, Circulation 2023)', border: 'warning',
        seuils: { faible: 4, modere: 6, haut: 8, tres_haut: 10 },
        conclusions: { 0: 'Risque très faible de saignement majeur', faible: 'Risque faible de saignement majeur', modere: 'Risque modéré de saignement majeur',
                       haut: 'Risque élevé — corriger les facteurs modifiables (antiagrégant, AINS) ; ne justifie pas à lui seul l\'arrêt de l\'AOD (ESC 2024)',
                       tres_haut: 'Risque très élevé — corriger les facteurs modifiables ; ne justifie pas à lui seul l\'arrêt de l\'AOD (ESC 2024)' }
    },
    // Seuils biologiques pour les scores
    BIO: {
        anemia_M: 13, anemia_F: 12,   // g/dL
        hypoK: 3.5,                     // mmol/L
        hypoCa: 2.15,                   // mmol/L
        creat_has: 200, // µmol/L — HAS-BLED « A » : dialyse, greffe ou créatinine ≥ 200 (Pisters 2010)
        irc_orbit: 60, irc_severe: 30, // ml/min DFG
        qtc_prolonge: 450               // ms
    },
    AGE: {
        cha_75: 75, cha_65: 65,
        has_65: 65,
        orbit_75: 75,
        risq_65: 65,
        tisdale_68: 68
    }
};

const medMatchesAnsmTerm = (med, term) => {
    if (!term || !med) return false;
    let dci = sanitizeText(med.dci); let classe = sanitizeText(med.classe);
    let t = sanitizeText(term);
    return matchesDrugClassAnsm(dci, classe, t);
};

function formatSuiviList(str) {
    if (!str) return "";
    let items = str.split('|').map(x => x.trim()).filter(x => x.length > 0);
    if (items.length === 0) return "";
    return `<ul class="mb-0 ps-3">` + items.map(i => `<li style="margin-bottom:3px;">${i}</li>`).join('') + `</ul>`;
}

// =========================================================
// SUIVI BIOLOGIQUE — Utilitaires + Rendus dual-mode
// =========================================================
const _FREQ_PRIORITY = { 'hebdomadaire': 1, '/semaine': 1, 'bimensuel': 2, '/2sem': 2, 'mensuel': 3, '/mois': 3, '/1m': 3, '/1-3m': 4, 'trimestriel': 5, '/3m': 5, '/3 mois': 5, 'semestriel': 7, '/6m': 7, '/6 mois': 7, 'annuel': 10, '/an': 10, '/12m': 10 };
function _getFreqScore(f) {
    if (!f) return 99;
    let fl = f.toLowerCase();
    for (const [k, v] of Object.entries(_FREQ_PRIORITY)) { if (fl.includes(k)) return v; }
    return 8;
}
function _freqCssClass(score) {
    if (score <= 1) return 'freq-hebdo';
    if (score <= 3) return 'freq-mensuel';
    if (score <= 5) return 'freq-trimestriel';
    return 'freq-annuel';
}
function _freqShortLabel(f) {
    if (!f) return '';
    let fl = f.toLowerCase();
    if (fl.includes('hebdo') || fl.includes('/semaine')) return 'H';
    if (fl.includes('bimensuel') || fl.includes('/2sem')) return '2S';
    if (fl.includes('mensuel') || fl.includes('/mois') || fl.includes('/1m')) return 'M';
    if (fl.includes('/1-3m')) return '1-3M';
    if (fl.includes('trimestriel') || fl.includes('/3m') || fl.includes('/3 mois')) return '3M';
    if (fl.includes('semestriel') || fl.includes('/6m') || fl.includes('/6 mois')) return '6M';
    if (fl.includes('annuel') || fl.includes('/an') || fl.includes('/12m')) return 'An';
    // Pas de troncature — afficher le texte complet si non reconnu
    return f;
}
function _extractFreqForBio(suiviStr, bioId) {
    if (!suiviStr) return '';
    let items = suiviStr.split('|').map(x => x.trim());
    // Chercher un item contenant le bioId ou un terme lié
    let bioName = (typeof MASTER_DB !== 'undefined' && MASTER_DB.BIOLOGIE && MASTER_DB.BIOLOGIE[bioId]) ? MASTER_DB.BIOLOGIE[bioId].NOM_STANDARD.toLowerCase() : '';
    for (const item of items) {
        let il = item.toLowerCase();
        // Matcher sur au moins 4 caractères du nom bio (accents inclus)
        let matched = false;
        if (bioName) {
            // Essayer longueurs décroissantes (8, 6, 4 chars) pour match progressif
            for (let len = Math.min(8, bioName.length); len >= 4; len--) {
                if (il.includes(bioName.substring(0, len))) { matched = true; break; }
            }
        }
        if (matched) {
            let match = item.match(/\(([^)]+)\)/);
            if (match) return match[1];
        }
    }
    return '';
}
function _bioStatusBadge(bioId, val, sexe) {
    if (!val || val <= 0) return '<span class="badge bg-secondary">—</span>';
    // Paliers propres, plus sévères que la simple sortie de bornes.
    if (bioId === 'BIO_004' && val < 30) return '<span class="badge bg-danger">Bas</span>';
    if (bioId === 'BIO_004' && val < 60) return '<span class="badge bg-warning text-dark">Abaissé</span>';
    if (bioId === 'BIO_001' && (val < 3.5 || val > 5.0)) return '<span class="badge bg-danger">Anormal</span>';
    if (bioId === 'BIO_002' && val < 130) return '<span class="badge bg-warning text-dark">Bas</span>';
    if (bioId === 'BIO_009' && val < 12) return '<span class="badge bg-warning text-dark">Anémie</span>';
    if (bioId === 'BIO_031' && val >= 450) return '<span class="badge bg-danger">Allongé</span>';
    // Bornes de signalement partagées (utils.js). Un « OK » vert n'est affiché QUE
    // pour un paramètre dont on connaît les bornes : le renvoyer par défaut
    // affirmait la normalité d'une GGT à 138 ou d'une albumine à 34.
    const ano = (typeof bioAnormal === 'function') ? bioAnormal(bioId, val, sexe) : null;
    if (ano) return `<span class="badge bg-warning text-dark">${ano.sens === 'bas' ? 'Bas' : 'Élevé'}</span>`;
    if (typeof BIO_NORMES !== 'undefined' && BIO_NORMES[bioId]) return '<span class="badge bg-success">OK</span>';
    return '<span class="badge bg-light text-muted border" title="Pas de borne de signalement pour ce paramètre">n. c.</span>';
}

/**
 * Rendu MODE TABLEAU CROISÉ : matrice bio (lignes) × médicaments+pathologies (colonnes)
 */
function _renderSuiviCross(bioPlan, bioValues, sexe) {
    const bioIds = Object.keys(bioPlan);
    if (bioIds.length === 0) return '';

    // Collecter toutes les origines (médicaments + pathologies) comme colonnes
    const origins = new Set();
    for (const entry of Object.values(bioPlan)) {
        entry.meds.forEach(m => origins.add(m));
        entry.pathos.forEach(p => origins.add(p));
    }
    const cols = [...origins].sort();
    if (cols.length === 0) return '';

    // Trier les lignes bio par fréquence la plus stricte
    const sortedBio = bioIds.map(bioId => {
        const entry = bioPlan[bioId];
        const allFreqs = [...entry.freqs, ...Object.values(entry.freqByOrigin || {})].filter(Boolean);
        const bestScore = allFreqs.length > 0 ? Math.min(...allFreqs.map(_getFreqScore)) : 99;
        return { bioId, entry, bestScore };
    }).sort((a, b) => a.bestScore - b.bestScore);

    // Header
    let html = `<div class="alert alert-info border-info shadow-sm py-2 px-2">
        <strong class="text-info" style="font-size:1.05em;">🧪 Tableau croisé — Surveillance biologique</strong>
        <span class="badge bg-info float-end">${bioIds.length} param. / ${cols.length} origines</span>
        <div class="table-responsive mt-2">
        <table class="table table-sm table-bordered mb-0 suivi-cross-table">
        <thead><tr>
            <th style="min-width:130px;">Paramètre</th>
            <th class="text-center" style="width:55px;">Valeur</th>
            <th class="text-center" style="width:50px;">Freq.</th>`;
    cols.forEach(c => {
        let label = c.charAt(0).toUpperCase() + c.slice(1);
        html += `<th class="rotate text-center" title="${escapeHtml(c)}">${escapeHtml(label)}</th>`;
    });
    html += `</tr></thead><tbody>`;

    sortedBio.forEach(({ bioId, entry, bestScore }) => {
        let bioName = (MASTER_DB.BIOLOGIE && MASTER_DB.BIOLOGIE[bioId]) ? MASTER_DB.BIOLOGIE[bioId].NOM_STANDARD : bioId;
        let val = bioValues[bioId];
        let valStr = val > 0 ? `<b>${val}</b>` : '<span class="text-muted">—</span>';
        // « Bilan lipidique » (BIO_027) n'a pas de champ propre : la saisie se fait en LDL,
        // HDL et triglycérides. La ligne montre le LDL, cible des recommandations, et les
        // deux autres en infobulle — sans quoi la colonne restait vide, bilan saisi ou non.
        if (bioId === 'BIO_027' && bioValues['BIO_027_LDL'] > 0) {
            const autres = [bioValues['BIO_027_HDL'] > 0 ? 'HDL ' + bioValues['BIO_027_HDL'] + ' g/L' : '',
                            bioValues['BIO_027_TG'] > 0 ? 'TG ' + bioValues['BIO_027_TG'] + ' g/L' : ''].filter(Boolean).join(', ');
            valStr = `<b title="${escapeHtml(autres)}">LDL ${bioValues['BIO_027_LDL']}</b>`;
        }
        let status = _bioStatusBadge(bioId, val, sexe);

        // Fréquence globale la plus stricte
        const allFreqs = [...entry.freqs, ...Object.values(entry.freqByOrigin || {})].filter(Boolean);
        allFreqs.sort((a, b) => _getFreqScore(a) - _getFreqScore(b));
        let bestFreq = allFreqs.length > 0 ? allFreqs[0] : '';
        let freqLabel = _freqShortLabel(bestFreq);
        let freqClass = _freqCssClass(bestScore);

        html += `<tr>
            <td class="bio-row-name">${escapeHtml(bioName)}</td>
            <td class="bio-val">${valStr} ${status}</td>
            <td class="text-center ${freqClass}" title="${escapeHtml(bestFreq)}"><b>${freqLabel}</b></td>`;

        cols.forEach(col => {
            let isMed = entry.meds.includes(col);
            let isPatho = entry.pathos.includes(col);
            if (isMed || isPatho) {
                let freq = (entry.freqByOrigin || {})[col] || '';
                let fLabel = _freqShortLabel(freq);
                let fClass = freq ? _freqCssClass(_getFreqScore(freq)) : '';
                let icon = isMed ? '💊' : '🏥';
                html += `<td class="cell-check ${fClass}" title="${escapeHtml(col)}${freq ? ' — ' + escapeHtml(freq) : ''}">${icon}${fLabel ? '<br><small>' + fLabel + '</small>' : ''}</td>`;
            } else {
                html += `<td class="cell-check"></td>`;
            }
        });
        html += `</tr>`;
    });

    html += `</tbody></table></div>
        <div class="mt-1" style="font-size:0.7em; color:#888;">
            💊 = médicament &nbsp; 🏥 = pathologie &nbsp;
            <b>H</b>=hebdo <b>M</b>=mensuel <b>3M</b>=trimestriel <b>6M</b>=semestriel <b>An</b>=annuel
        </div>
    </div>`;
    return html;
}

/**
 * Rendu MODE PAR MÉDICAMENT : carte par médicament avec suivi initial, périodique, alertes
 */
function _renderSuiviPerMed(suiviPerMed, bioValues) {
    if (suiviPerMed.length === 0) return '';
    let html = '';
    suiviPerMed.forEach(med => {
        html += `<div class="suivi-med-card">`;
        html += `<h6>💊 ${escapeHtml(med.dci.toUpperCase())}</h6>`;
        if (med.initial) {
            html += `<div class="suivi-section"><span class="suivi-label">Bilan initial :</span> ${formatSuiviList(med.initial)}</div>`;
        }
        if (med.periodique) {
            html += `<div class="suivi-section"><span class="suivi-label">Suivi périodique :</span> ${formatSuiviList(med.periodique)}</div>`;
        }
        if (med.bioCibles.length > 0) {
            html += `<div class="suivi-section"><span class="suivi-label">Paramètres ciblés :</span><div class="d-flex flex-wrap gap-1 mt-1">`;
            med.bioCibles.forEach(b => {
                let badge = _bioStatusBadge(b.id, b.val);
                let valTxt = b.val > 0 ? b.val : '—';
                html += `<span class="badge bg-light text-dark border" style="font-size:0.8em;">${escapeHtml(b.name)} : <b>${valTxt}</b> ${badge}</span>`;
            });
            html += `</div></div>`;
        }
        if (med.alerte) {
            html += `<div class="suivi-section mt-1"><span class="suivi-label text-warning">Alertes cliniques :</span> ${formatSuiviList(med.alerte)}</div>`;
        }
        html += `</div>`;
    });
    return html;
}

/**
 * Fonction interne de rendu appelée par analyserPrescription et par le toggle UI
 */
function _renderSuiviBio(bioPlan, suiviPerMed, bioValues, mode, addAlertFn, countsObj, sexe) {
    const targetEl = document.getElementById('alertes-suivi');
    if (!targetEl) return;

    // Si appelé depuis le toggle (pas depuis analyserPrescription), on écrit directement dans le DOM
    const directMode = !addAlertFn;
    if (directMode) {
        targetEl.innerHTML = '';
    }

    let html = '';
    if (mode === 'croix') {
        html = _renderSuiviCross(bioPlan, bioValues, sexe);
    } else {
        html = _renderSuiviPerMed(suiviPerMed, bioValues);
    }

    if (html) {
        if (directMode) {
            targetEl.innerHTML = html;
        } else {
            addAlertFn('alertes-suivi', html, 'suivi');
        }
    }

    // Traçabilité de la classification QT — affichée quel que soit le mode.
    // Signale les molécules dont le statut torsadogène n'est PAS consensuel
    // (hors listes CredibleMeds, divergence de sources, mécanisme indirect) afin
    // que le clinicien sache pondérer l'alerte QT plutôt que de la subir.
    {
        const _divs = activeMeds
            .map(m => m.db_ref)
            .filter(r => r && r.qt_divergence && r.qt_divergence.libelle);
        if (_divs.length) {
            const items = _divs.map(r => `<li class="small"><strong>${escapeHtml(r.dci)}</strong> — ${escapeHtml(r.qt_divergence.libelle)}`
                + (r.qt_divergence.detail ? ` <span class="text-muted">${escapeHtml(r.qt_divergence.detail)}</span>` : '')
                + (r.qt_divergence.source ? ` <em class="text-muted">(${escapeHtml(r.qt_divergence.source)})</em>` : '')
                + `</li>`).join('');
            const html = `<div class="alert alert-secondary border shadow-sm py-2 px-2">
                <strong>🔎 Classification QT non consensuelle (${_divs.length})</strong>
                <div class="small text-muted">Ces molécules ne figurent pas telles quelles dans les listes CredibleMeds, ou les sources divergent. L'alerte QT correspondante est à pondérer.</div>
                <ul class="mb-0 mt-1">${items}</ul>
            </div>`;
            if (directMode) { if (targetEl) targetEl.innerHTML += html; }
            else addAlertFn('alertes-suivi', html, 'suivi');
        }
    }

    // Alertes cliniques (toujours affichées quel que soit le mode)
    if (!directMode) {
        activeMeds.forEach(m => {
            let ref = m.db_ref; if (!ref) return;
            if (ref.alerte_clinique) {
                addAlertFn('alertes-suivi', `<div class="alert alert-warning border-warning shadow-sm py-2 px-2">
                    <strong class="text-warning">⚠️ ${escapeHtml(ref.dci.toUpperCase())} — Alertes cliniques</strong>
                    ${formatSuiviList(ref.alerte_clinique)}
                </div>`, 'suivi');
            }
        });
    } else {
        // Mode direct (toggle) : ajouter les alertes cliniques
        activeMeds.forEach(m => {
            let ref = m.db_ref; if (!ref) return;
            if (ref.alerte_clinique) {
                targetEl.innerHTML += `<div class="alert alert-warning border-warning shadow-sm py-2 px-2">
                    <strong class="text-warning">⚠️ ${escapeHtml(ref.dci.toUpperCase())} — Alertes cliniques</strong>
                    ${formatSuiviList(ref.alerte_clinique)}
                </div>`;
            }
        });
    }

    if (!html && !directMode) {
        if (countsObj) countsObj.suivi = 0;
    }
}

/**
 * Fonction publique appelée par le toggle radio dans index.html
 */
window.renderSuiviBiologique = function(mode) {
    const reg = window._analysisRegistry;
    if (!reg || !reg.bioPlan) return;
    _renderSuiviBio(reg.bioPlan, reg.suiviPerMed || [], reg.bioValues || {}, mode, null, null, (reg && reg.patientSexe) || getStr('patientSexe'));
};

function preCalculerScores() {
    scoreACB_global = 0; scoreCIA_global = 0; maxQTLevel_global = 0;
    globalQT_CountKR = 0; globalQT_CountCR_PR = 0; infoQT_global = [];

    // Passe 1 — ACB/CIA + QT établi (KR) et possible (PR) : inconditionnels.
    activeMeds.forEach(m => {
        let ref = m.db_ref; if (!ref) return;
        // Cache parseFloat dans db_ref pour éviter recalculs
        if (ref._acb === undefined) { ref._acb = parseFloat(ref.acb) || 0; ref._cia = parseFloat(ref.cia) || 0; }
        // Voie LOCALE : la molecule est bien anticholinergique, mais son exposition
        // systemique ne l'est pas. Elle garde son ACB sur sa fiche et n'entre pas dans
        // la charge CUMULEE, qui pilote les regles de delirium et de risque cognitif.
        const _local = (typeof estVoieLocale === 'function') && estVoieLocale(m.classe || ref.classe);
        if (!_local) {
            if (ref._acb > 0) scoreACB_global += ref._acb;
            if (ref._cia > 0) scoreCIA_global += ref._cia;
        }
        // Niveau QT via l'utilitaire partagé (utils.js) : reconnaît TOUTES les
        // notations de la base (KR / RE / « Known Risk » / « Risque Etabli »).
        const lvlQT = (typeof qtRiskLevel === 'function') ? qtRiskLevel(ref.qt_risque) : 0;
        if (lvlQT === 3) { maxQTLevel_global = Math.max(maxQTLevel_global, 2); infoQT_global.push(m.dci); globalQT_CountKR++; }
        else if (lvlQT === 2) { maxQTLevel_global = Math.max(maxQTLevel_global, 1); infoQT_global.push(m.dci); globalQT_CountCR_PR++; }
    });

    // Passe 2 — QT CONDITIONNEL (CR) : ne compte QUE si la condition propre au
    // médicament est réunie chez CE patient (ions bas, bradycardie, QT-établi
    // co-prescrit…). Un médicament CR isolé sans sa condition ne monte plus la
    // charge QT → fin des fausses alertes (diurétique seul à kaliémie normale,
    // IPP isolé, inhibiteur CYP sans substrat QT co-prescrit, etc.).
    activeMeds.forEach(m => {
        let ref = m.db_ref; if (!ref) return;
        const lvl = (typeof qtRiskLevel === 'function') ? qtRiskLevel(ref.qt_risque) : 0;
        if (lvl !== 1) return; // conditionnel (CR) ou spécial β2 (SR) uniquement
        if (_qtCrConditionMet(ref)) {
            maxQTLevel_global = Math.max(maxQTLevel_global, 1);
            infoQT_global.push(m.dci);
            globalQT_CountCR_PR++;
        }
    });
}

/**
 * Le risque QT conditionnel (CR) d'un médicament est-il ACTIVÉ chez ce patient ?
 * S'appuie sur le champ structuré `qt_cr.conditions` (geria_database.js).
 * Chaque mécanisme (inducteur électrolytique, inhibiteur PK, bradycardisant,
 * dose-dépendant) porte sa/ses condition(s) déclenchante(s) propres.
 * Absence de données structurées → comportement historique (on compte).
 */
function _qtCrConditionMet(ref) {
    const cr = ref.qt_cr;
    if (!cr || !Array.isArray(cr.conditions)) return true;
    const K  = getBioVal('patientK');   // kaliémie (NaN si absente)
    const Mg = getBioVal('bioMg');       // magnésémie (NaN si absente)
    const Ca = getBioVal('bioCa');       // calcémie (NaN si absente)
    const comorbs = (typeof activeComorbs !== 'undefined' && Array.isArray(activeComorbs)) ? activeComorbs : [];
    return cr.conditions.some(c => {
        switch (c) {
            case 'hypoK':  return K  > 0 && K  < 3.5;    // BIO_001
            case 'hypoMg': return Mg > 0 && Mg < 0.7;    // BIO_006
            case 'hypoCa': return Ca > 0 && Ca < 2.10;   // BIO_005 (hypocalcémie → ex. cinacalcet)
            case 'bradycardie': return comorbs.indexOf('PAT_035') !== -1; // bradycardie/BAV
            case 'association_qt':
            case 'substrat_qt_coprescrit': return globalQT_CountKR >= 1;  // un QT établi co-prescrit
            case 'surdosage': return false; // dose non structurée → non auto-détectable
            default: return false;
        }
    });
}

// =========================================================
// SOUS-FONCTIONS EXTRAITES DE analyserPrescription()
// =========================================================

/** Initialise le moteur V2 une seule fois */
function _initEngine() {
    if (typeof applyFullIntegration === 'function' && !window.engineInitialized) {
        applyFullIntegration();
        if (typeof GeriaEngineV2 !== 'undefined') {
            GeriaEngineV2.buildIndex();
            window.engineInitialized = true;
            console.log("🚀 Moteur GeriaEngineV2 initialisé et indexé.");
        }
    }
}

/** Lit la valeur d'un <select> d'unité ; retourne l'unité par défaut si absent. */
function _getUnit(selectId, fallback) {
    const el = document.getElementById(selectId);
    return (el && el.value) ? el.value : fallback;
}

/**
 * Convertit une B12 en pmol/L (unité canonique interne).
 * 1 pmol/L = 1.355 ng/L (= pg/mL). Norme : ≥ 150 pmol/L (≈ 200 ng/L).
 */
function _convertB12ToPmol(val, unit) {
    if (!val || val <= 0) return val;
    if (unit === 'ng/L' || unit === 'pg/mL') return Math.round((val / 1.355) * 10) / 10;
    return val; // pmol/L par défaut
}

/**
 * Convertit une B9 (folates) en nmol/L (unité canonique interne).
 * 1 nmol/L = 0.441 µg/L (= ng/mL). Norme : ≥ 7 nmol/L (≈ 3 µg/L).
 */
function _convertB9ToNmol(val, unit) {
    if (!val || val <= 0) return val;
    if (unit === 'µg/L' || unit === 'ug/L' || unit === 'ng/mL') return Math.round((val / 0.441) * 10) / 10;
    return val; // nmol/L par défaut
}

/**
 * Convertit une digoxinémie en ng/mL (unité canonique interne, ESC).
 * 1 ng/mL = 1.28 nmol/L. Cible thérapeutique sujet âgé : 0.5-0.9 ng/mL (ESC 2021 IC).
 */
function _convertDigoxToNgMl(val, unit) {
    if (!val || val <= 0) return val;
    if (unit === 'nmol/L') return Math.round((val / 1.28) * 100) / 100;
    return val; // ng/mL par défaut (= µg/L)
}

/**
 * Convertit une vitamine D en ng/mL (unité canonique interne).
 * 1 ng/mL = 2.5 nmol/L. Seuil carence < 10, insuffisance < 30.
 */
function _convertVitDToNgMl(val, unit) {
    if (!val || val <= 0) return val;
    if (unit === 'nmol/L') return Math.round((val / 2.5) * 10) / 10;
    return val; // ng/mL par défaut
}

/** Construit le contexte patient (bioValues, comorbidités, checkboxes)
 *
 * IMPORTANT — convention bioValues = NaN si absent (pas 0).
 * Toute comparaison `bioValues['BIO_xxx'] OP seuil` avec NaN renvoie false.
 * Garantit STRUCTURELLEMENT qu'un seuil bas écrit sans le pattern défensif
 * historique `val > 0 &&` ne déclenche pas de faux positif silencieux.
 * Les calculs (DFG, scores ailleurs dans le code) continuent d'utiliser
 * getVal() qui retourne 0 — la propagation NaN ne traverse que bioValues.
 */
function _buildPatientContext(patientAge, sexe, isFragile) {
    const bioValues = {
        'BIO_001': getBioVal('patientK'), 'BIO_002': getBioVal('patientNa'), 'BIO_003': getBioVal('bioCreat'), 'BIO_004': getBioVal('patientDFG'),
        'BIO_005': getBioVal('bioCa'), 'BIO_006': getBioVal('bioMg'), 'BIO_007': getBioVal('bioUree'), 'BIO_008': getBioVal('bioUric'),
        'BIO_009': getBioVal('bioHb'), 'BIO_010': getBioVal('bioPlaq'), 'BIO_011': getBioVal('bioGb'), 'BIO_012': getBioVal('bioPnn'),
        'BIO_013': getBioVal('bioAsat'), 'BIO_014': getBioVal('bioAlat'), 'BIO_015': getBioVal('bioGgt'), 'BIO_016': getBioVal('bioPal'),
        'BIO_017': getBioVal('bioBili'), 'BIO_018': getBioVal('bioCpk'), 'BIO_019': getBioVal('bioTsh'),
        'BIO_020': getBioVal('bioFer'),
        'BIO_021': _convertB12ToPmol(getBioVal('bioB12'), _getUnit('bioB12Unit', 'pmol/L')),
        'BIO_022': _convertB9ToNmol(getBioVal('bioB9'), _getUnit('bioB9Unit', 'nmol/L')),
        'BIO_023': _convertVitDToNgMl(getBioVal('bioVitD'), _getUnit('bioVitDUnit', 'ng/mL')),
        'BIO_024': getBioVal('bioCrp'), 'BIO_025': getBioVal('bioGly'), 'BIO_026': getBioVal('bioHba1c'),
        'BIO_027_LDL': getBioVal('bioLdl'), 'BIO_027_TG': getBioVal('bioTg'),
        'BIO_028': getBioVal('bioBnp'), 'BIO_030': getBioVal('bioInr'), 'BIO_031': getBioVal('bioQtc'),
        'BIO_032': getBioVal('bioPct'), 'BIO_029': getBioVal('bioLithium'),
        'BIO_033': getBioVal('bioDdim'), 'BIO_034': getBioVal('bioTropo'), 'BIO_036': getBioVal('bioLipase'),
        'BIO_035': getBioVal('bioAlbumSg'), 'BIO_037': getBioVal('bioLact'),
        'BIO_027_HDL': getBioVal('bioHdl'),
        'BIO_038': getBioVal('bioRetic'),
        'BIO_039': getBioVal('bioVgm'),
        'BIO_040': getBioVal('bioTp'),
        'BIO_041': getBioVal('bioChlore'),
        'BIO_042': getBioVal('bioOsm'),
        'BIO_049': getBioVal('bioOsmU'), 'BIO_050': getBioVal('bioNaU'),
        'BIO_051': getBioVal('bioPne'),
        'BIO_043': getBioVal('bioPrealb'),
        'BIO_044': _convertDigoxToNgMl(getBioVal('bioDigox'), _getUnit('bioDigoxUnit', 'ng/mL')),
        'BIO_045': getBioVal('bioTca'),
        'BIO_046': getBioVal('bioAlbuminurie'),
        // Alias non-canoniques (pas d'ID dans la base) : conservés sous préfixe BIO_
        // Le CST etait saisi dans les deux UIs mais n'existait pas dans
        // MASTER_DB.BIOLOGIE : aucune regle ne pouvait s'en servir (INV-B). Il a
        // desormais son code canonique BIO_047 ; l'alias historique est conserve
        // pour les lectures existantes.
        'BIO_CST': getBioVal('bioCst'), 'BIO_047': getBioVal('bioCst'), 'BIO_PHOS': getBioVal('bioPhos'),
        // Le phosphore était saisi et lu (SYND_040) sans code canonique : aucune borne,
        // aucune ligne de suivi, et SYND_040 désignait la calcémie comme paramètre cible.
        'BIO_048': getBioVal('bioPhos'),
        'BIO_TEMP': getBioVal('bioTemp'),
        'BIO_T4': getBioVal('bioT4'), 'BIO_T3': getBioVal('bioT3')
    };

    // Auto-injection des PAT codes depuis les checkboxes cliniques.
    // La table vit dans utils.js (CASE_PATHOLOGIE) : `removeComorb` doit pouvoir
    // l'INVERSER pour decocher la case quand on retire la pastille, sans quoi la
    // comorbidite est repoussee ici a l'analyse suivante.
    const checkboxPatMap = CASE_PATHOLOGIE;
    for (const [chkId, patCode] of Object.entries(checkboxPatMap)) {
        if (isChecked(chkId) && !activeComorbs.includes(patCode)) {
            if (typeof MASTER_DB !== 'undefined' && MASTER_DB.PATHOLOGIES && MASTER_DB.PATHOLOGIES[patCode]) {
                activeComorbs.push(patCode);
            }
        }
    }
    if (isFragile && !activeComorbs.includes('PAT_031') && typeof MASTER_DB !== 'undefined' && MASTER_DB.PATHOLOGIES && MASTER_DB.PATHOLOGIES['PAT_031']) {
        activeComorbs.push('PAT_031');
    }

    // Contexte clinique
    const ctxClinique = [];
    // ── Une case cochée et une comorbidité de la liste : le même fait clinique ──
    // Un contexte doit naître du FAIT, pas du chemin de saisie. Déclarer « dysphagie »
    // par la liste déroulante ne générait pas le contexte `dysphagie`, si bien que
    // les règles qui en dépendent restaient muettes — mesuré : EV_F07 perdue sur une
    // dysphagie, EV_B04 et EV_D17 sur une bradycardie, SUP_DEP_060 et SUP_DEP_065 en
    // soins palliatifs, IN_D02 sur une dépression, et les trois règles de surveillance
    // psychiatrique SUP_PSYC_01 à 03 sur une schizophrénie chronique.
    //
    // TROIS CASES SONT VOLONTAIREMENT ABSENTES de cette table : elles ajoutent une
    // QUALIFICATION que la comorbidité ne porte pas, et l'inférer serait affirmer un
    // terrain non déclaré —
    //   • `chkDialyse` : être dialysé est un stade, pas la maladie rénale ;
    //   • `chkScaAigu` / `chkStent` : PAT_004 est le syndrome coronarien CHRONIQUE,
    //     en déduire un syndrome aigu serait une contradiction ;
    //   • `chkHtaNonControlee` : « HTA » n'est pas « HTA non contrôlée » — c'est
    //     précisément la distinction qui gate EV_D03.
    const CASE_EQUIVALENTE = {
        chkAvc: 'PAT_008', chkAtcdUlcere: 'PAT_021', chkPalliatif: 'PAT_030',
        chkDepression: 'PAT_032', chkGlaucome: 'PAT_033', chkFoie: 'PAT_034',
        chkBrady: 'PAT_035', chkTvp: 'PAT_036', chkDysphagie: 'PAT_038',
        chkIncontinence: 'PAT_039', chkAnxieteTAG: 'PAT_044', chkPsychoseTardive: 'PAT_045',
        chkBipolaire: 'PAT_046', chkCatatonie: 'PAT_047', chkDelirium: 'PAT_048',
        chkInsomnie: 'PAT_049', chkTcsp: 'PAT_050', chkSjsr: 'PAT_051', chkSaos: 'PAT_052',
        chkDemence: 'PAT_010', demTypeMA: 'PAT_011', chkLewy: 'PAT_012',
        demTypeDLFT: 'PAT_013', demTypeDP: 'PAT_014', demTypeVasc: 'PAT_041',
        demTypeMixte: 'PAT_042', chkMci: 'PAT_043',
        chkSchizoChronique: 'PAT_055', chkSchizoAffectif: 'PAT_056', chkTroubleDelirant: 'PAT_057',
        chkBipolaireI: 'PAT_058', chkBipolaireII: 'PAT_059', chkDepressionRecurrente: 'PAT_060',
        chkDysthymie: 'PAT_061', chkTOC: 'PAT_062', chkTroublePanique: 'PAT_063',
        chkTAGChronique: 'PAT_064', chkESPT: 'PAT_065', chkTroublePersonnalite: 'PAT_066',
        chkUsageAlcool: 'PAT_067', chkUsageSubstances: 'PAT_068', chkTSADI: 'PAT_069'
    };
    const _declare = (chkId) => isChecked(chkId)
        || (!!CASE_EQUIVALENTE[chkId] && activeComorbs.includes(CASE_EQUIVALENTE[chkId]))
        || (typeof caseParPrecision === 'function' && caseParPrecision(chkId, activeMeds));
    if(_declare('chkBrady')) ctxClinique.push("bradycardie");
    if(_declare('chkIncontinence')) ctxClinique.push("incontinence");
    if(_declare('chkStenoseAortique')) ctxClinique.push("stenose_aortique");
    // Une dose d'aspirine n'est pas un saignement : déclarer « aspirine > 100 mg/j » faisait
    // affirmer un antécédent d'hémorragie (STOPP C2 en rouge, « saignement spontané récent »,
    // ISRS + anticoagulant « après hémorragie majeure », ORBIT-AF +2). Elle n'arme plus que
    // sa propre règle (STOPP C1, contexte dose_aspirine_elevee).
    if(_declare('chkSaignement')) { ctxClinique.push("risque_hemorragique"); ctxClinique.push("atcd_hemorragie"); }
    if(_declare('chkHbp')) ctxClinique.push("hbp");
    if(_declare('chkDepression')) ctxClinique.push("depression");
    if(_declare('chkConstipation')) ctxClinique.push("constipation_chronique");
    if(_declare('chkDysphagie')) ctxClinique.push("dysphagie");
    if(_declare('chkArthrose')) ctxClinique.push("arthrose");
    // ── Audit des cases, lot 1 (5.30) ─────────────────────────────────────────────
    // MTEV : un ANTÉCÉDENT n'est pas une indication d'anticoagulation en cours ; seule la
    // MTEV en cours de traitement ou récidivante l'est (IN_M01).
    if(isChecked('chkMtevActive')) ctxClinique.push("mtev_active");
    // Constantes mesurées. FC < 50 : la bradycardie de STOPP B4 ; FC < 60 : le seuil des
    // inhibiteurs de l'acétylcholinestérase (STOPP D17). PAS ≥ 160 : HTA non contrôlée, le
    // seuil de la case. Chute de PAS ≥ 20 mmHg au lever : hypotension orthostatique,
    // déclarée comme la pathologie — un fait mesuré vaut un fait coché.
    { const fc = getVal('patientFC'), pas = getVal('patientPAS'), pasD = getVal('patientPASdebout');
      if (fc > 0 && fc < 50) ctxClinique.push("bradycardie");
      if (fc > 0 && fc < 60) ctxClinique.push("fc_inf_60");
      if (pas >= 160) ctxClinique.push("hta_non_controlee");
      if (pas > 0 && pasD > 0 && pas - pasD >= 20 && !activeComorbs.includes("PAT_009")) activeComorbs.push("PAT_009"); }
    // Child-Pugh : même règle que la carte de l'onglet Scores (saisie manuelle, sinon les cinq
    // items ; hépatopathie cochée sans score = classe C par prudence). « Cirrhose sévère » =
    // classe B ou C ; l'encéphalopathie est l'item du score, pas la seule hépatopathie.
    { const man = getStr('cpManual'); let cp = null;
      if (man && man !== '0') cp = man;
      else if (_declare('chkFoie')) { const sc = getVal('cpBili') + getVal('cpAlb') + getVal('cpTp') + getVal('cpAscite') + getVal('cpEnceph'); cp = sc >= 6 ? (sc <= 6 ? 'A' : (sc <= 9 ? 'B' : 'C')) : 'C'; }
      if (cp === 'B' || cp === 'C') ctxClinique.push("child_pugh_bc");
      if ((cp || _declare('chkFoie')) && getVal('cpEnceph') >= 2) ctxClinique.push("encephalopathie_hepatique"); }
    // QT : arythmie, bradycardie, QTc ≥ 470 ms ou hypokaliémie (SFGG/SF3PA/SFPC 2026, item 30).
    { const qtc = getVal('bioQtc'), k = getVal('patientK');
      if (activeComorbs.includes('PAT_006') || activeComorbs.includes('PAT_035') || _declare('chkBrady') || qtc >= 470 || (k > 0 && k < 3.5)) ctxClinique.push("terrain_qt"); }
    // Gabapentinoïde + opioïde à dose élevée (équivalent morphine ≥ 50 mg/j, gabapentine
    // ≥ 900 mg/j, prégabaline > 300 mg/j) : le sur-risque de dépression respiratoire et de
    // décès est dose-dépendant (Gomes 2017, 2018 ; CDC 2022). Doses issues des précisions.
    if (typeof dosesSedatives === 'function') {
        const _ds = dosesSedatives(activeMeds);
        const _opio = activeMeds.some(m => typeof medPrecisionFamily === 'function' && medPrecisionFamily(m.classe, m.dci) === 'opioide');
        if (_ds.gaba.length && _opio && (_ds.mme.total >= SEUIL_MME_ELEVE || _ds.gaba.some(g => g.elevee))) ctxClinique.push("gaba_opioide_dose_elevee");
        // Benzodiazépine/Z + opioïde : même logique (Park 2015 ; CDC 2022), plus le terrain
        // respiratoire (BPCO, apnées du sommeil).
        const _bzd = activeMeds.some(m => typeof medPrecisionFamily === 'function' && medPrecisionFamily(m.classe, m.dci) === 'bzd');
        if (_bzd && _opio && (_ds.mme.total >= SEUIL_MME_ELEVE || _ds.diazepam.total > SEUIL_DIAZEPAM_ELEVE
            || activeComorbs.includes('PAT_023') || activeComorbs.includes('PAT_052'))) ctxClinique.push("bzd_opioide_dose_elevee");
    }
    // Douleur déclarée non contrôlée par le clinicien (le statut, pas un score : cf. utils.js).
    if (getStr('douleurStatut') === 'non_controlee') ctxClinique.push("douleur_non_controlee");
    if(_declare('chkChutes')) ctxClinique.push("chutes");
    if(_declare('chkInstitution')) ctxClinique.push("institution");
    if(_declare('chkConfine')) ctxClinique.push("confinement");
    if(isFragile) ctxClinique.push("fragilite");
    if(_declare('chkAnorexie') || (getVal('patientBmi') > 0 && getVal('patientBmi') < 18.5)) ctxClinique.push("denutrition");
    if(_declare('chkGlaucome')) ctxClinique.push("glaucome");
    if(_declare('chkPalliatif')) ctxClinique.push("palliatif", "esperance_vie_reduite", "stoppfrail");
    if(_declare('chkAtcdUlcere')) ctxClinique.push("atcd_ulcere", "atcd_hemorragie_digestive");
    if(_declare('chkAspirineForte')) ctxClinique.push("dose_aspirine_elevee");
    // « Seule (sans basale) » : une insuline basale à l'ordonnance dément la case, comme elle
    // dément la précision (CASE_PRECISION, utils.js). Le contexte ne naît pas d'une contradiction.
    if(_declare('chkInsulineSlidingScale') && !(typeof activeMeds !== 'undefined' && activeMeds.some(m => m && _INSULINE_BASALE.test(sanitizeText(m.dci || ''))))) ctxClinique.push("sliding_scale");
    // L'albuminémie n'est PAS un critère de dénutrition : le cadre GLIM la traite comme
    // un marqueur d'INFLAMMATION et de pronostic. Le contexte s'appelait
    // `denutrition_severe`, ce qui faisait dire à la donnée ce qu'elle ne dit pas.
    if(getVal('bioAlbumSg') > 0 && getVal('bioAlbumSg') < 30) ctxClinique.push("hypoalbuminemie");
    if(_declare('chkFoie')) ctxClinique.push("hepatopathie");
    if(_declare('chkTvp')) ctxClinique.push("mtev");
    if(_declare('chkAvc')) ctxClinique.push("avc");
    if(_declare('chkDialyse')) ctxClinique.push("hemodialyse");
    // DFG < 15 : les AOD n'y sont pas recommandés — l'AVK n'y est pas une 1ère intention discutable (STOPP C11).
    { const _dfg = getVal('patientDFG'); if (_dfg > 0 && _dfg < 15) ctxClinique.push("dfg_inf_quinze"); }
    // Insomnie déclarée (STOPP D25) — le même fait peut venir de l'indication de l'antihistaminique.
    if (activeComorbs.includes('PAT_027')) ctxClinique.push("insomnie");
    if(_declare('chkStent') || _declare('chkScaAigu')) ctxClinique.push("coronarien_aigu");
    if(_declare('chkHtaNonControlee')) ctxClinique.push("hta_non_controlee");
    if(_declare('chkAlcool')) ctxClinique.push("alcool");
    if(_declare('chkTabac')) ctxClinique.push("tabac");
    // Dispositifs implantés : un contexte par nature de dispositif — les trois prothèses
    // articulaires n'en font qu'un. Écrits en clair : l'audit d'atteignabilité lit les
    // push littéraux (table DISPOSITIFS de utils.js pour les seuls libellés).
    if(_declare('chkSAD')) ctxClinique.push("sonde_urinaire_demeure");
    if(_declare('chkPTH') || _declare('chkPTG') || _declare('chkPTE')) ctxClinique.push("prothese_articulaire");
    if(_declare('chkSepsis')) ctxClinique.push("sepsis");
    if(_declare('chkArret')) ctxClinique.push("arret_cardiaque");
    // MMSE saisi (5.70) : sans lui, « démence sévère (MMSE < 10) » ne se vérifiait pas.
    // Un champ vide n'est pas un score : rien n'est inféré.
    {
        const _mmseEl = (typeof document !== 'undefined') && document.getElementById('scoreMMSE');
        const _mmseTxt = _mmseEl ? String(_mmseEl.value || '').trim() : '';
        const _mmse = _mmseTxt === '' ? NaN : Number(_mmseTxt.replace(',', '.'));
        // Seul le palier « non sévère » est lu (EV_SF06) ; un MMSE < 10 ne produit pas
        // de contexte propre : la règle sort déjà, faute de preuve contraire.
        if (!isNaN(_mmse) && _mmse >= 10 && _mmse <= 30) ctxClinique.push("mmse_non_severe");
    }
    // Cardioversion : situation distincte de l'arrêt cardiaque (case scindée en 5.70) —
    // elle appelle l'anticoagulation péri-procédurale, pas une prudence hémodynamique.
    if(_declare('chkCardioversion')) ctxClinique.push("cardioversion_fa");
    if(_declare('chkLqts')) ctxClinique.push("qt_long_congenital");

    // Troubles cognitifs & neuropsychocomportementaux (SFGG 2024 SPC)
    if(_declare('chkDemence')) ctxClinique.push("demence", "trouble_neurocognitif_majeur");
    if(_declare('demTypeMA')) ctxClinique.push("alzheimer");
    if(_declare('chkLewy')) ctxClinique.push("corps_de_lewy", "dcl");
    if(_declare('demTypeDP')) ctxClinique.push("demence_parkinsonienne");
    if(_declare('demTypeDLFT')) ctxClinique.push("dlft");
    if(_declare('demTypeVasc')) ctxClinique.push("demence_vasculaire");
    if(_declare('demTypeMixte')) ctxClinique.push("demence_mixte");
    if(_declare('chkSpcAgitation')) ctxClinique.push("spc_agitation", "agitation");
    if(_declare('chkSpcPsychose')) ctxClinique.push("spc_psychose", "hallucinations");
    if(_declare('chkSpcApathie')) ctxClinique.push("spc_apathie");
    if(_declare('chkSpcDepressionSpc')) ctxClinique.push("spc_depression");
    if(_declare('chkSpcInsomnie')) ctxClinique.push("spc_insomnie", "inversion_nycthemerale");
    if(_declare('chkSpcDesinhibition')) ctxClinique.push("spc_desinhibition", "errance");
    if(_declare('chkSpcTca')) ctxClinique.push("spc_tca");
    if(_declare('chkMci')) ctxClinique.push("mci", "tnc_leger");
    if(_declare('chkMbiMotiv') || _declare('chkMbiAffect') || _declare('chkMbiImpuls') || _declare('chkMbiSocial') || _declare('chkMbiIdeat')) ctxClinique.push("mbi");
    if(_declare('chkPsyPrim')) ctxClinique.push("psy_primaire");
    if(_declare('chkAnxieteTAG')) ctxClinique.push("tag", "anxiete_generalisee");
    if(_declare('chkPsychoseTardive')) ctxClinique.push("psychose_tardive");
    if(_declare('chkBipolaire')) ctxClinique.push("trouble_bipolaire");
    if(_declare('chkCatatonie')) ctxClinique.push("catatonie");

    // ── Maladie psychiatrique primaire CHRONIQUE (antérieure à 65 ans) — Bloc 1 ──
    // Ces contextes pilotent la recontextualisation des PIM psychotropes (Bloc 2) :
    //   psychose_chronique        → antipsychotiques = traitement de fond (≠ PIM à arrêter)
    //   trouble_thymique_chronique → lithium / thymorégulateurs = traitement de fond
    // psychiatrie_primaire_chronique = drapeau-parapluie (bandeau de synthèse).
    //
    // Item 5 — RIGUEUR SUR LA CHRONICITÉ : les contextes « _chronique » (qui
    // désarment les réflexes de déprescription) ne sont générés que si la maladie
    // a réellement débuté avant 65 ans. Si l'utilisateur renseigne un « âge de
    // début » ≥ 65, il s'agit d'une forme TARDIVE (secondaire/organique possible),
    // pour laquelle la déprescription reste envisageable → on ne pousse PAS les
    // contextes chroniques (mais on garde le diagnostic de base + un drapeau
    // `psychiatrie_debut_tardif`). Âge de début non renseigné = chronicité
    // présumée (la case l'affirme).
    const _psyOnset = getVal('psyOnsetAge');
    const _onsetChronique = (!_psyOnset || _psyOnset <= 0 || _psyOnset < 65);
    // Pousse les contextes « chroniques » uniquement si le début est < 65 ans ;
    // sinon marque une forme tardive. `base` = contextes toujours poussés.
    const _pushPsy = (base, chroniques) => {
        (base || []).forEach(c => ctxClinique.push(c));
        if (_onsetChronique) (chroniques || []).forEach(c => ctxClinique.push(c));
        else ctxClinique.push('psychiatrie_debut_tardif');
    };
    if(_declare('chkSchizoChronique'))     _pushPsy(["schizophrenie"], ["psychose_chronique", "psychiatrie_primaire_chronique"]);
    if(_declare('chkSchizoAffectif'))      _pushPsy(["trouble_schizoaffectif"], ["psychose_chronique", "trouble_thymique_chronique", "psychiatrie_primaire_chronique"]);
    if(_declare('chkTroubleDelirant'))     _pushPsy(["trouble_delirant"], ["psychose_chronique", "psychiatrie_primaire_chronique"]);
    if(_declare('chkBipolaireI'))          _pushPsy(["trouble_bipolaire"], ["trouble_thymique_chronique", "psychiatrie_primaire_chronique"]);
    if(_declare('chkBipolaireII'))         _pushPsy(["trouble_bipolaire"], ["trouble_thymique_chronique", "psychiatrie_primaire_chronique"]);
    if(_declare('chkDepressionRecurrente'))_pushPsy(["depression_recurrente", "depression"], ["trouble_thymique_chronique", "psychiatrie_primaire_chronique"]);
    if(_declare('chkDysthymie'))           _pushPsy(["dysthymie", "depression"], ["trouble_thymique_chronique", "psychiatrie_primaire_chronique"]);
    if(_declare('chkTOC'))                 _pushPsy(["toc"], ["psychiatrie_primaire_chronique"]);
    if(_declare('chkTroublePanique'))      _pushPsy(["trouble_panique", "anxiete_chronique"], ["psychiatrie_primaire_chronique"]);
    if(_declare('chkTAGChronique'))        _pushPsy(["tag", "anxiete_generalisee", "anxiete_chronique"], ["psychiatrie_primaire_chronique"]);
    if(_declare('chkESPT'))                _pushPsy(["espt"], ["psychiatrie_primaire_chronique"]);
    if(_declare('chkTroublePersonnalite')) _pushPsy(["trouble_personnalite"], ["psychiatrie_primaire_chronique"]);
    if(_declare('chkUsageAlcool'))         _pushPsy(["trouble_usage_alcool", "addiction", "alcool"], ["psychiatrie_primaire_chronique"]);
    if(_declare('chkUsageSubstances'))     _pushPsy(["trouble_usage_substances", "addiction"], ["psychiatrie_primaire_chronique"]);
    if(_declare('chkTSADI'))               _pushPsy(["tsa_di"], ["psychiatrie_primaire_chronique"]);
    if(isChecked('chkAntipsyLAI'))          ctxClinique.push("antipsychotique_lai");
    // Un fait, deux chemins : le delirium déclaré par la liste (PAT_048) produit le même contexte.
    if(_declare('chkDelirium')) {
        ctxClinique.push("delirium", "confusion");
        if(isChecked('delHyper')) ctxClinique.push("delirium_hyperactif");
        else if(isChecked('delHypo')) ctxClinique.push("delirium_hypoactif");
        else ctxClinique.push("delirium_mixte");
    }
    if(isChecked('chkSommeil')) ctxClinique.push("trouble_sommeil_primaire");
    if(isChecked('chkInsomnie')) ctxClinique.push("insomnie_chronique");
    if(isChecked('chkTcsp')) ctxClinique.push("tcsp");
    if(isChecked('chkSjsr')) ctxClinique.push("sjsr");
    if(isChecked('chkSaos')) ctxClinique.push("saos");

    // Précisions par médicament saisies via le modal (durée/intensité) → contextes
    // cliniques. Elles désarment des faux positifs (ex. corticothérapie brève explicite,
    // douleur sévère justifiant un opioïde fort) sans modifier le comportement par défaut
    // quand rien n'est précisé.
    // Un LABA presente DIRECTEMENT (salmeterol, formoterol, indacaterol, olodaterol)
    // pose le meme contexte que celui declare via la composition d'une association fixe :
    // la regle « LABA sans corticoide inhale dans l'asthme » n'a ainsi qu'un seul point
    // d'entree, quel que soit le mode de saisie.
    if (typeof activeMeds !== 'undefined' && Array.isArray(activeMeds)) {
        activeMeds.forEach(m => {
            if (/\bu?LABA\b/i.test(m && m.classe || '')) ctxClinique.push('laba_associe');
        });
        // Sténose aortique (STOPP B20) : un diurétique prescrit pour une SURCHARGE
        // (insuffisance cardiaque, rénale, hépatique, syndrome néphrotique) n'y est pas
        // un antihypertenseur — il traite la congestion, que la sténose aggrave. Le
        // critère ne vise que les molécules prescrites pour baisser la pression. Ce
        // contexte dit qu'il en reste au moins une ; il est calculé molécule par
        // molécule, sans quoi un bêtabloquant associé au diurétique se tairait aussi.
        const _ahCles = ['iec', 'ara2', 'inhibiteurcalcique', 'diuretique', 'betabloquant'];
        const _ahHorsSurcharge = activeMeds.some(m => {
            if (!m) return false;
            const d = sanitizeText(m.dci || ''), c = sanitizeText(m.classe || '');
            if (/voietopique/.test(c)) return false;
            const ah = c.includes('hypertens') || _ahCles.some(k => matchesDrugClass(d, c, k));
            if (!ah) return false;
            const ind = m.precisions && m.precisions.indication_diu;
            const surcharge = ind && ind !== 'hta' && ind !== 'oedemes';
            return !(surcharge && matchesDrugClass(d, c, 'diuretique'));
        });
        if (_ahHorsSurcharge) ctxClinique.push("antihypertenseur_hors_surcharge");

        // Anticoagulant oral + antiagrégant après SCA ou angioplastie (ESC 2023 SCA) :
        // la conduite dépend du NOMBRE d'antithrombotiques et du DÉLAI depuis
        // l'événement. Seuls l'aspirine et les inhibiteurs de P2Y12 comptent ici.
        const _mc = (m, k) => m && matchesDrugClass(sanitizeText(m.dci || ''), sanitizeText(m.classe || ''), k);
        const _aco = activeMeds.some(m => _mc(m, 'aod') || _mc(m, 'avk'));
        const _asp = activeMeds.some(m => _mc(m, 'aspirine'));
        const _p2y12 = activeMeds.filter(m => ['clopidogrel', 'prasugrel', 'ticagrelor'].some(k => _mc(m, k))).length;
        const _nAap = (_asp ? 1 : 0) + _p2y12;
        if (_aco && _nAap >= 2 && _asp && _p2y12) ctxClinique.push("tritherapie_antithrombotique");
        else if (_aco && _nAap === 1) ctxClinique.push("bitherapie_aco_antiagregant");
    }
    // Délai depuis le SCA ou l'angioplastie. Une date absente, invalide ou postérieure au
    // jour de l'analyse n'est pas un délai : rien n'est inféré, la date est demandée.
    {
        const _ds = getStr('dateAngioplastie');
        const _t = _ds ? Date.parse(_ds + 'T00:00:00') : NaN;
        const _j = isNaN(_t) ? NaN : Math.floor((Date.now() - _t) / 86400000);
        if (isNaN(_j) || _j < 0) {
            ctxClinique.push("coro_date_absente");
            // Case « stent récent » ou « SCA récent » sans date : l'association est
            // présumée dans sa fenêtre — on ne reproche pas un schéma recommandé.
            if (_declare('chkStent') || _declare('chkScaAigu')) ctxClinique.push("antithrombotique_coro_justifie");
        } else {
            if (_j <= 365) ctxClinique.push("antithrombotique_coro_justifie");
            if (_j > 30) ctxClinique.push("coro_delai_sup_un_mois");
            if (_j >= 183 && _j <= 365) ctxClinique.push("coro_delai_six_douze_mois");
            if (_j > 365) ctxClinique.push("coro_delai_sup_douze_mois");
        }
    }
    if (typeof activeMeds !== 'undefined' && Array.isArray(activeMeds)) {
        // TAG coché et prégabaline sans indication précisée (même sans fenêtre de précision ouverte).
        if (ctxClinique.includes('tag') && activeMeds.some(m => m && /pr[eé]gabaline/i.test(m.dci || '')
                && !(m.precisions && m.precisions.indication_gaba)))
            ctxClinique.push('pregabaline_tag_premiere');
        activeMeds.forEach(m => {
            const p = m && m.precisions; if (!p) return;
            // Détection de famille centralisée (drug_classes.js) — partagée avec app_ui.js.
            const fam = (typeof medPrecisionFamily === 'function') ? medPrecisionFamily(m.classe, m.dci) : null;
            // Durée explicite (legacy : champ texte 'courte')
            if (fam === 'cortico' && p.duree === 'courte') ctxClinique.push('cortico_duree_breve');
            if (fam === 'opioide' && p.indication === 'severe') ctxClinique.push('douleur_severe');
            if (fam === 'opioide' && p.indication === 'legere') ctxClinique.push('douleur_legere');
            if (fam === 'opioide' && p.indication === 'moderee') ctxClinique.push('douleur_moderee');
            if (fam === 'ipp' && p.duree === 'courte') ctxClinique.push('ipp_duree_breve');
            // Gabapentinoïde : STOPP v3 L5 vise la douleur NON neuropathique — c'est
            // l'indication déclarée qui le dit, jamais la seule molécule.
            if (fam === 'gabapentinoide' && p.indication_gaba) ctxClinique.push('gaba_indication_precisee');
            if (fam === 'gabapentinoide' && p.indication_gaba === 'autre') ctxClinique.push('gaba_hors_neuropathique');
            // Prégabaline dans le TAG (5.93) : NICE CG113 la réserve aux patients qui ne tolèrent
            // ni les ISRS ni les IRSN. Indication TAG déclarée, ou TAG coché sans indication
            // précisée (SUP_GABA_02 se tait alors) : la ligne doit être dite.
            if (fam === 'gabapentinoide' && /pr[eé]gabaline/i.test(m.dci || '') && p.indication_gaba === 'tag')
                ctxClinique.push('pregabaline_tag_premiere');
            // Tricyclique : indication et ligne déclarées (5.84). Hors dépression, le critère SFGG
            // « 1ère ligne d'un EDM » ne décrit pas la prescription ; après échec d'un traitement
            // de 1ère intention, la ligne qu'il réserve au tricyclique est précisément atteinte.
            if (fam === 'tricyclique' && p.indication_tca && p.indication_tca !== 'depression') ctxClinique.push('tca_hors_depression');
            if (fam === 'tricyclique' && p.ligne === 'apres_echec') ctxClinique.push('tca_apres_echec');
            // Phénothiazine en seconde ligne déclarée : STOPP D21 est satisfait.
            if (fam === 'antipsychotique' && p.ligne === 'apres_echec'
                && /chlorpromazine|levomepromazine|cyamemazine|propericiazine|pipotiazine|fluphenazine/.test(sanitizeText(m.dci || ''))) ctxClinique.push('phenothiazine_apres_echec');
            // AVK dans la FA (STOPP C11) : un AOD contre-indiqué ou non toléré fait de l'AVK le
            // traitement de référence, non une 1ère intention discutable (5.85).
            if (fam === 'avk' && (p.ligne_avk === 'aod_ci' || p.ligne_avk === 'aod_echec')) ctxClinique.push('avk_aod_exclu');
            // Amiodarone après bêtabloquant, digoxine, vérapamil ou diltiazem : STOPP B6 satisfait.
            if (fam === 'antiarythmique' && p.ligne === 'apres_echec' && /amiodarone/.test(sanitizeText(m.dci || ''))) ctxClinique.push('amiodarone_apres_echec');
            // Antihistaminique H1 de 1ère génération : STOPP D24 vise l'allergie et le prurit en
            // 1ère intention, D25 l'insomnie. Beers 2023 l'écarte quelle que soit l'indication.
            if (fam === 'antihistaminique_h1' && p.indication_ah1 && p.indication_ah1 !== 'allergie') ctxClinique.push('antihistaminique_hors_allergie');
            if (fam === 'antihistaminique_h1' && p.indication_ah1 === 'insomnie') ctxClinique.push('antihistaminique_insomnie');
            if (fam === 'antihistaminique_h1' && p.ligne === 'apres_echec') ctxClinique.push('antihistaminique_apres_echec');
            // Fébuxostat après l'allopurinol (ACR 2020), propylthiouracile après le thiamazole (ATA 2016).
            if (fam === 'febuxostat' && p.ligne === 'apres_echec') ctxClinique.push('febuxostat_apres_echec');
            if (fam === 'propylthiouracile' && p.ligne === 'apres_echec') ctxClinique.push('propylthiouracile_apres_echec');
            // IRSN / vortioxétine après sertraline ou mirtazapine (SFGG 2024, dépression des TNC).
            if (fam === 'antidepresseur_seconde_ligne' && p.ligne === 'apres_echec') ctxClinique.push('antidepresseur_apres_echec');
            // Fluoroquinolone après échec, intolérance ou allergie aux antibiotiques habituels (EMA 2018).
            if (fam === 'fluoroquinolone' && p.ligne === 'apres_echec') ctxClinique.push('fluoroquinolone_apres_echec');
            // Antihypertenseur central après intolérance ou inefficacité des autres classes (STOPP/START).
            if (fam === 'antihypertenseur_central' && p.ligne === 'apres_echec') ctxClinique.push('antihypertenseur_central_apres_echec');
            // Antipsychotique durée brève → désarme EV_D05 (durée > 3 mois / 12 sem)
            if (fam === 'antipsychotique' && p.duree === 'courte') ctxClinique.push('antipsychotique_duree_breve');
            // REMEDIES « long cours » — durée brève désarme la suggestion de déprescription
            if (fam === 'fer' && p.duree === 'courte') ctxClinique.push('fer_duree_breve');
            if (fam === 'laxatif_stim' && p.duree === 'courte') ctxClinique.push('laxatif_stim_duree_breve');
            if (fam === 'antispasmodique' && p.duree === 'courte') ctxClinique.push('antispasmodique_duree_breve');
            if (fam === 'antivertigineux' && p.duree === 'courte') ctxClinique.push('antivertigineux_duree_breve');
            // Durée brève « usage ponctuel » désarme les règles « long cours » correspondantes
            if (fam === 'ains' && p.duree === 'courte') ctxClinique.push('ains_duree_breve');
            // Voie topique : on MARQUE le libelle de classe du medicament, ce qui le fait
            // sortir de la classe `ains` (cf. _CLASS_EXCLUDE dans drug_classes.js). Toutes
            // les regles de toxicite systemique cessent alors de s'appliquer, sans qu'il
            // faille en gater aucune individuellement.
            // Composition d'un dispositif inhalé : les partenaires d'une association fixe
            // ne sont pas saisis comme médicaments distincts. On les déclare en contexte.
            if (fam === 'inhale' && p.composition) {
                if (p.composition === 'ics_laba' || p.composition === 'triple') ctxClinique.push('ics_associe');
                if (p.composition !== 'seul') ctxClinique.push('laba_associe');
            }
            if (fam === 'ains' && p.voie === 'topique') {
                ctxClinique.push('ains_topique');
                if (!/VOIE TOPIQUE/.test(m.classe || '')) m.classe = (m.classe || '') + ' — VOIE TOPIQUE';
            } else if (fam === 'ains' && p.voie === 'orale') {
                m.classe = String(m.classe || '').replace(/ — VOIE TOPIQUE/g, '');
            }
            // Indication du diurétique de l'anse. STOPP v3 lui consacre deux critères
            // que SEULE l'indication sépare : première intention dans l'HTA (B7) et
            // œdèmes isolés (B8). Faute de la connaître, les deux se déclenchaient
            // ensemble et affirmaient chacun une indication différente pour la même
            // ligne d'ordonnance. Renseignée, elle en désarme au moins un — et une
            // indication de surcharge (insuffisance cardiaque, rénale, hépatique,
            // syndrome néphrotique) les désarme tous les deux.
            if (fam === 'diuretique' && p.indication_diu) {
                if (p.indication_diu === 'hta') ctxClinique.push('diuretique_indication_hta');
                else if (p.indication_diu === 'oedemes') ctxClinique.push('diuretique_indication_oedemes');
                else ctxClinique.push('diuretique_indication_surcharge');
            }
            // Terbinafine cutanée : même mécanisme que les AINS topiques — on MARQUE le
            // libellé de classe, ce qui la sort de sa classe et désarme d'un coup toutes
            // les règles de toxicité systémique, présentes et futures.
            if (fam === 'terbinafine') {
                if (p.voie_terbinafine === 'topique') {
                    ctxClinique.push('terbinafine_topique');
                    if (!/VOIE TOPIQUE/.test(m.classe || '')) m.classe = (m.classe || '') + ' — VOIE TOPIQUE';
                } else if (p.voie_terbinafine === 'orale') {
                    m.classe = String(m.classe || '').replace(/ — VOIE TOPIQUE/g, '');
                }
            }
            // Macrogol : constipation chronique (10-20 g/j) ou préparation colique
            // (2 à 4 L en quelques heures). Le second usage n'a de commun avec le
            // premier que la molécule.
            if (fam === 'macrogol' && p.indication_peg === 'preparation') ctxClinique.push('peg_preparation_colique');
            if (fam === 'macrogol' && p.indication_peg === 'constipation') ctxClinique.push('peg_constipation');
            // Méthotrexate : le schéma conditionne la prévention de la toxicité.
            // Faible dose hebdomadaire → acide folique 5 mg/sem. Haute dose oncologique
            // → sauvetage folinique protocolisé : la consigne « acide folique » n'a plus
            // de sens et ne doit pas être affichée comme une omission.
            if (fam === 'methotrexate' && p.mtx_schema === 'haute') ctxClinique.push('mtx_haute_dose');
            if (fam === 'methotrexate' && p.mtx_schema === 'faible') ctxClinique.push('mtx_faible_dose');
            // Amphotéricine B buvable : non absorbée. Comme pour les AINS topiques, on
            // MARQUE le libellé de classe, ce qui la sort des classes systémiques —
            // plus d'hypokaliémie, plus de néphrotoxicité, plus d'interaction générale.
            if (fam === 'amphotericine') {
                if (p.voie_ampho === 'orale') {
                    ctxClinique.push('amphotericine_orale');
                    if (!/VOIE ORALE NON ABSORBEE/.test(m.classe || '')) m.classe = (m.classe || '') + ' — VOIE ORALE NON ABSORBEE';
                } else if (p.voie_ampho === 'iv') {
                    m.classe = String(m.classe || '').replace(/ — VOIE ORALE NON ABSORBEE/g, '');
                }
            }
            if (fam === 'opioide' && p.duree === 'courte') ctxClinique.push('opioide_duree_breve');
            // STOPP D8 vise la benzodiazépine ≥ 4 semaines : une durée déclarée < 1 mois
            // la fait taire. La précision était demandée et lue par personne.
            if (fam === 'bzd' && p.duree === 'courte') ctxClinique.push('bzd_duree_breve');
            if (fam === 'digoxine' && p.duree === 'courte') ctxClinique.push('digoxine_duree_breve');
            if (fam === 'metoclopramide' && p.duree === 'courte') ctxClinique.push('metoclopramide_duree_breve');
            if (fam === 'loperamide' && p.duree === 'courte') ctxClinique.push('loperamide_duree_breve');
            // Durée extraite (objet {jours, classe}) — source extracteur de texte libre
            const dureeObj = p.duree && typeof p.duree === 'object' ? p.duree : null;
            if (dureeObj) {
                if (fam === 'cortico' && dureeObj.classe === 'courte') ctxClinique.push('cortico_duree_breve');
                if (fam === 'ipp' && dureeObj.classe === 'courte') ctxClinique.push('ipp_duree_breve');
                if (fam === 'antipsychotique' && dureeObj.classe === 'courte') ctxClinique.push('antipsychotique_duree_breve');
            }
            // Précisions « surveillance récente OK » (Phase 1)
            // Désarment les règles « sans surveillance » quand le clinicien atteste que
            // le bilan/ECG/observance est en place.
            if ((fam === 'iec_ara2' || fam === 'epargnant_k') && p.k_recent === 'oui') ctxClinique.push('k_recent_ok');
            if (fam === 'diuretique' && p.iono_recent === 'oui') ctxClinique.push('iono_recent_ok');
            if (fam === 'lithium' && p.lithium_recent === 'oui') ctxClinique.push('lithium_recent_ok');
            if (fam === 'avk' && p.inr_recent === 'oui') ctxClinique.push('inr_recent_ok');
            if ((fam === 'antiarythmique' || fam === 'anticholinesterase') && p.ecg_recent === 'oui') ctxClinique.push('ecg_recent_ok');
            if (fam === 'digoxine' && p.digox_recent === 'oui') ctxClinique.push('digox_recent_ok');
            if (fam === 'clozapine' && p.nfs_recent === 'oui') ctxClinique.push('nfs_recent_ok');
            // Posologie extraite → contextes dose-dépendants
            if (typeof p.dose === 'number') {
                const dci = (m.dci || '').toLowerCase();
                if (fam === 'fer' && p.dose > 600) ctxClinique.push('dose_fer_elevee');
                // Calcium ≤ 1000 mg/j : sous le seuil REMEDIES (CV) → SUP_REM_02 désarmé.
                if (fam === 'calcium' && p.dose <= 1000) ctxClinique.push('calcium_dose_acceptable');
                if (/amitriptyline/i.test(dci) && p.dose > 75) ctxClinique.push('dose_amitriptyline_elevee');
                if (/acide\s*acetylsalicylique|aspirine/i.test(dci) && p.dose > 100) ctxClinique.push('dose_aspirine_elevee');
                // QT dose-dépendants : seuils RCP gériatriques (SFGG/SF3PA/SFPC 2026 item 18, ANSM/FDA 2011)
                if (/citalopram/i.test(dci) && !/escitalopram/i.test(dci) && p.dose > 20) ctxClinique.push('dose_citalopram_elevee');
                if (/escitalopram/i.test(dci) && p.dose > 10) ctxClinique.push('dose_escitalopram_elevee');
                // Digoxine : dose toxique chez ≥ 65 ans (Beers 2023, STOPP B12)
                if (/digoxine/i.test(dci) && p.dose > 125) ctxClinique.push('dose_digoxine_elevee');
                // Digoxine ≤ 125 µg/j : sous le seuil de toxicité → désarme EV_E01 (digoxine + DFG < 30).
                if (/digoxine/i.test(dci) && p.dose <= 125) ctxClinique.push('dose_digoxine_basse');
                // Statine dose basse (sous le seuil « haute intensité ») → désarme SUP_PIMC_12.
                // Haute intensité (AHA/ACC 2018) = atorvastatine 40-80 mg, rosuvastatine 20-40 mg.
                // Donc SEULES les doses STRICTEMENT inférieures (atorva < 40, rosuva < 20) sont « dose basse ».
                if (fam === 'statine') {
                    if (/atorvastatine/i.test(dci) && p.dose < 40) ctxClinique.push('statine_dose_basse');
                    else if (/rosuvastatine/i.test(dci) && p.dose < 20) ctxClinique.push('statine_dose_basse');
                }
            }
        });
    }

    return { bioValues, ctxClinique };
}

// =========================================================
// Bloc 2 — RECONTEXTUALISATION DES PIM PSYCHOTROPES
// (maladie psychiatrique primaire chronique chez le sujet âgé)
// =========================================================
// Allowlist STRICTE d'IDs de règles : on ne requalifie QUE des alertes dont la
// recommandation gériatrique par défaut (« arrêter/éviter ») devient inadaptée
// lorsque le médicament est le TRAITEMENT DE FOND d'une maladie psychiatrique
// primaire chronique. On ne touche JAMAIS une alerte de sécurité dure
// (QT — EV_N05, Parkinson/DCL, dysphagie, syndrome malin) : ces risques
// persistent quelle que soit l'indication.
const RECONTEXTE_PSY_RULES = {
    // Antipsychotiques = traitement de fond d'une psychose primaire chronique
    'EV_B18':      { contexte_any: ['psychose_chronique'], cible: 'antipsychotique' }, // long cours + maladie vasculaire
    'EV_D05':      { contexte_any: ['psychose_chronique'], cible: 'antipsychotique' }, // durée chez le dément (≠ SCPD ici)
    'EV_D16':      { contexte_any: ['psychose_chronique'], cible: 'antipsychotique' }, // « comme hypnotique » (en fait psychose)
    'EV_K02':      { contexte_any: ['psychose_chronique'], cible: 'antipsychotique' }, // chez le chuteur
    'EV_PRISC_02': { contexte_any: ['psychose_chronique'], cible: 'antipsychotique' }, // dose PRISCUS > 2 mg/j
    // Thymorégulateurs / antidépresseurs = traitement de fond d'un trouble
    // thymique chronique (bipolaire, dépression récurrente). EV_K05 est
    // class-large (tout antiépileptique) → garde `requiert_med_keys` pour ne
    // requalifier QUE si un vrai thymorégulateur est présent (et non p. ex. une
    // gabapentine antalgique). EV_K08 (antidépresseur) ne nécessite pas de garde
    // (dans un trouble dépressif récurrent, l'antidépresseur EST le traitement).
    'EV_K05':      { contexte_any: ['trouble_thymique_chronique'], cible: 'thymoregulateur',
                     requiert_med_keys: ['valproate', 'divalproate', 'valpromide', 'acide valproique', 'carbamazepine', 'lamotrigine', 'lithium'] }, // antiépileptique/thymorég. chez le chuteur
    'EV_K08':      { contexte_any: ['trouble_thymique_chronique'], cible: 'thymoregulateur' }  // antidépresseur chez le chuteur
};
const RECONTEXTE_PSY_NOTE = {
    antipsychotique: "⚕️ Traitement de fond d'une psychose primaire chronique — NE PAS déprescrire systématiquement. Viser la dose minimale efficace et renforcer la surveillance (QTc, syndrome métabolique, dyskinésie tardive) plutôt qu'arrêter.",
    thymoregulateur: "⚕️ Traitement de fond d'un trouble thymique chronique — NE PAS déprescrire systématiquement. Maintenir, optimiser la dose et renforcer la surveillance (lithémie, fonction rénale, thyroïde) plutôt qu'arrêter."
};
// Renvoie la note de recontextualisation si le contexte chronique l'exige, sinon ''.
function _recontexteNotePsy(cible, ctxClinique) {
    const set = ctxClinique instanceof Set ? ctxClinique : new Set(ctxClinique || []);
    if (cible === 'antipsychotique' && set.has('psychose_chronique')) return RECONTEXTE_PSY_NOTE.antipsychotique;
    if (cible === 'thymoregulateur' && set.has('trouble_thymique_chronique')) return RECONTEXTE_PSY_NOTE.thymoregulateur;
    return '';
}
// Marque les alertes du moteur (eviterFinal) à requalifier. N'enlève rien :
// ajoute _recontextualise + _recontexteNote, consommés par renderSingleAlert.
function recontextualiserPsychiatrieChronique(alertes, ctxClinique) {
    if (!Array.isArray(alertes) || !alertes.length) return;
    const set = new Set(ctxClinique || []);
    if (!set.has('psychose_chronique') && !set.has('trouble_thymique_chronique')) return;
    // Test de présence d'un médicament requis (garde de précision pour les règles
    // « class-large » comme EV_K05). Utilise matchesDrugClass si dispo, sinon un
    // matching texte tolérant sur dci/classe.
    const _medPresent = (keys) => {
        if (typeof activeMeds === 'undefined' || !Array.isArray(activeMeds)) return false;
        const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
        return activeMeds.some(m => {
            const dci = norm(m.dci), classe = norm(m.classe);
            return keys.some(k => {
                const nk = norm(k);
                if (typeof matchesDrugClass === 'function' && matchesDrugClass(dci, classe, nk)) return true;
                return dci.includes(nk) || classe.includes(nk);
            });
        });
    };
    alertes.forEach(a => {
        const cfg = a && a.id && RECONTEXTE_PSY_RULES[a.id];
        if (!cfg) return;
        if (!cfg.contexte_any.some(c => set.has(c))) return;
        // Garde de précision : la règle n'est requalifiée que si un médicament
        // de fond réellement concerné est présent (évite de « ramollir » à tort).
        if (cfg.requiert_med_keys && !_medPresent(cfg.requiert_med_keys)) return;
        const note = _recontexteNotePsy(cfg.cible, set);
        if (!note) return;
        a._recontextualise = true;
        a._recontexteNote = note;
    });
}

// =========================================================
// MEMOIZATION — évite les re-analyses identiques
// =========================================================
let _lastAnalysisHash = null;
let _lastAnalysisResult = null;

function _computeAnalysisHash() {
    const parts = [
        getVal('patientAge'), getStr('patientSexe'), getVal('patientPoids'),
        getVal('patientBmi'),
        getStr('cpManual'),
        isChecked('patientFragile'),
        activeComorbs.slice().sort().join(','),
        activeMeds.map(m => m.dci + (m.precisions ? ':' + JSON.stringify(m.precisions) : '')).sort().join(','),
        window.suspendedMeds.map(m => m.dci).sort().join(',')
    ];
    // TOUS les champs numériques lus par _buildPatientContext / les scores.
    // ⚠️ Cette liste DOIT couvrir tout getVal() consommé par l'analyse, sinon une
    // modification de ce seul champ renverrait un résultat MÉMOÏSÉ périmé (bug de
    // sécurité clinique). Un test anti-dérive (tests.js) vérifie la couverture.
    _HASH_NUMERIC_FIELDS.forEach(id => parts.push(getVal(id)));
    // Sélecteurs d'unité (changent la valeur convertie B12/B9) + scoreCFS.
    parts.push(getVal('scoreCFS'));
    parts.push(getVal('scoreMMSE'));
    parts.push(getStr('dateAngioplastie'));
    // Âge de début psychiatrique (Item 5) — gate la chronicité, donc l'analyse.
    parts.push(getVal('psyOnsetAge'));
    _HASH_SELECT_FIELDS.forEach(id => { const el = document.getElementById(id); parts.push(el ? el.value : ''); });
    // Inclure toutes les checkboxes cliniques
    ['chkStent','chkAlcool','chkAnorexie','chkTabac','chkAvc','chkTvp','chkMtevActive','chkSaignement',
     'chkBrady','chkHtaNonControlee','chkArret','chkCardioversion','chkScaAigu','chkLqts','chkDialyse',
     'chkFoie','chkSepsis','chkPalliatif','chkAtcdUlcere','chkChutes','chkDepression',
     'chkInstitution','chkConfine','chkSAD','chkPTH','chkPTG','chkPTE',
     'chkIncontinence','chkHbp','chkConstipation','chkDysphagie','chkGlaucome',
     'chkStenoseAortique','chkAspirineForte','chkInsulineSlidingScale','chkLewy',
     // Troubles cognitifs & neuropsychocomportementaux
     'chkDemence','demTypeMA','demTypeDP','demTypeDLFT','demTypeVasc','demTypeMixte',
     'chkSpcAgitation','chkSpcPsychose','chkSpcApathie','chkSpcDepressionSpc',
     'chkSpcInsomnie','chkSpcDesinhibition','chkSpcTca',
     'chkMci','chkMbiMotiv','chkMbiAffect','chkMbiImpuls','chkMbiSocial','chkMbiIdeat',
     'chkPsyPrim','chkAnxieteTAG','chkPsychoseTardive','chkBipolaire','chkCatatonie',
     'chkDelirium','delHyper','delHypo','delMixte',
     'chkSommeil','chkInsomnie','chkTcsp','chkSjsr','chkSaos',
     // Maladie psychiatrique primaire chronique (Bloc 1)
     'chkSchizoChronique','chkSchizoAffectif','chkTroubleDelirant','chkBipolaireI','chkBipolaireII',
     'chkDepressionRecurrente','chkDysthymie','chkTOC','chkTroublePanique','chkTAGChronique',
     'chkESPT','chkTroublePersonnalite','chkUsageAlcool','chkUsageSubstances','chkTSADI',
     'chkAntipsyLAI'
    ].forEach(id => parts.push(isChecked(id)));
    // Alertes masquées par l'utilisateur (bouton ✖) : DOIVENT entrer dans le hash,
    // sinon masquer/réafficher ne change pas le hash → analyserPrescription renvoie
    // le DOM mémoïsé NON filtré (le masquage ne s'appliquerait ni à l'écran ni au PDF).
    parts.push('mask:' + (window._maskedAlerts ? [...window._maskedAlerts].sort().join(',') : ''));
    // Assumer une alerte change son score, sa couleur et le rapport : sans cette
    // ligne, la memoisation resservirait l'analyse precedente et le clic resterait
    // sans effet visible.
    parts.push('assum:' + (window._justifiedAlerts
        ? [...window._justifiedAlerts.entries()].map(e => e[0] + '=' + (e[1] && e[1].motif || '')).sort().join(',')
        : ''));
    // La synthèse pharmaceutique (onglet « Avis pharma ») est recopiée dans la synthèse :
    // sans elle dans le hash, une ligne modifiée ou retirée y restait sous sa forme
    // précédente tant que l'ordonnance ne changeait pas.
    parts.push('concil:' + (window.conciliationData ? JSON.stringify([window.conciliationData.includeInPdf, window.conciliationData.discussion, window.conciliationData.lignes]) : ''));
    return parts.join('|');
}

// Liste canonique des champs numériques lus par l'analyse — partagée par la
// mémoïsation (_computeAnalysisHash) ET _buildPatientContext (bioValues + scores +
// contextes). Exposée sur window pour le test anti-dérive (tests.js).
const _HASH_NUMERIC_FIELDS = [
    'patientDFG', 'patientK', 'patientNa',
    'bioCreat', 'bioCa', 'bioMg', 'bioUree', 'bioUric', 'bioHb', 'bioPlaq',
    'bioGb', 'bioPnn', 'bioPne', 'bioAsat', 'bioAlat', 'bioGgt', 'bioPal', 'bioBili',
    'bioCpk', 'bioTsh', 'bioFer', 'bioB12', 'bioB9', 'bioVitD', 'bioCrp',
    'bioGly', 'bioHba1c', 'bioLdl', 'bioHdl', 'bioTg', 'bioBnp', 'bioInr', 'bioQtc',
    'bioPct', 'bioLithium', 'bioDdim', 'bioTropo', 'bioLipase', 'bioAlbumSg',
    'bioLact', 'bioCst', 'bioPhos', 'bioTemp', 'bioT4', 'bioT3', 'bioTp', 'bioTca',
    'bioChlore', 'bioOsm', 'bioOsmU', 'bioNaU', 'bioPrealb', 'bioAlbuminurie',
    'bioDigox', 'bioVgm', 'bioRetic',
    // Scores de douleur : affichés en synthèse et dans les règles de douleur.
    'douleurEN', 'douleurAlgoplus',
    // Constantes : FC (bradycardie mesurée), PAS couché et debout (HTA non contrôlée,
    // hypotension orthostatique mesurée).
    'patientFC', 'patientPAS', 'patientPASdebout',
    // Child-Pugh manuel (utilisé si cpManual=1)
    'cpBili', 'cpAlb', 'cpTp', 'cpAscite', 'cpEnceph'
];
const _HASH_SELECT_FIELDS = ['bioB12Unit', 'bioB9Unit', 'bioVitDUnit', 'bioDigoxUnit', 'bioTropoReactif', 'douleurStatut'];
if (typeof window !== 'undefined') { window._HASH_NUMERIC_FIELDS = _HASH_NUMERIC_FIELDS; window._HASH_SELECT_FIELDS = _HASH_SELECT_FIELDS; }

function analyserPrescription() {
    if (typeof MASTER_DB === 'undefined') return;
    // La grille « Avis pharma » suit l'ordonnance AVANT le calcul du hash : un médicament
    // retiré ne doit pas survivre dans la synthèse pharmaceutique recopiée au rapport.
    if (typeof window !== 'undefined' && typeof window.conciliationSync === 'function') window.conciliationSync();

    // Memoization : skip si rien n'a changé
    const hash = _computeAnalysisHash();
    if (hash === _lastAnalysisHash && _lastAnalysisResult) {
        // Restaurer le DOM depuis le cache
        for (const [divId, html] of Object.entries(_lastAnalysisResult)) {
            const el = document.getElementById(divId);
            if (el) el.innerHTML = html;
        }
        GeriaLog.info('Analyse identique — résultats restaurés depuis le cache');
        return;
    }

    _initEngine();

    preCalculerScores();
    const patientAge = getVal('patientAge'); const sexe = getStr('patientSexe'); const isFragile = isChecked('patientFragile') || getVal('scoreCFS') >= 7;
    let cpClass = null; // Hoisted for use in posology section
    // Validation entrées critiques
    if (patientAge <= 0 || patientAge > 120) {
        let el = document.getElementById('alertes-scores');
        if(el) el.innerHTML = '<div class="alert alert-danger">Veuillez saisir un âge valide (18-120 ans) avant de lancer l\'analyse.</div>';
        _lastAnalysisHash = null;
        return;
    }

    const { bioValues, ctxClinique } = _buildPatientContext(patientAge, sexe, isFragile);

    const divs = ['alertes-scores', 'alertes-eviter', 'alertes-initier', 'alertes-interact', 'alertes-ansm', 'alertes-auc', 'alertes-bio', 'alertes-usage', 'alertes-suivi', 'alertes-guidelines', 'alertes-synthese', 'alertes-scores-exp'];
    divs.forEach(id => { let el = document.getElementById(id); if(el) el.innerHTML = ''; });

    // ── Scores composites expérimentaux (nouveau panneau) ──
    try {
        const expEl = document.getElementById('alertes-scores-exp');
        if (expEl && typeof renderCompositeScoresPanel === 'function') {
            // Construire la liste enrichie depuis activeMeds + MASTER_DB
            const dbMeds = (typeof MASTER_DB !== 'undefined' && MASTER_DB.MEDICAMENTS) ? MASTER_DB.MEDICAMENTS : [];
            const ordoFull = (typeof activeMeds !== 'undefined' ? activeMeds : []).map(am => {
                if (am.db_ref) return am.db_ref;
                const found = dbMeds.find(d => (d.dci || '').toLowerCase() === (am.dci || '').toLowerCase());
                return found || am;
            }).filter(Boolean);
            // Passer les valeurs bio pour potentialiser le score saignement (INR, Hb, Plaq)
            const bioContext = {
                inr: parseFloat(document.getElementById('bioInr')?.value || '0') || 0,
                hb: parseFloat(document.getElementById('bioHb')?.value || '0') || 0,
                plaq: parseFloat(document.getElementById('bioPlaq')?.value || '0') || 0,
                dfg: parseFloat(document.getElementById('patientDFG')?.value || '0') || 0
            };
            expEl.innerHTML = renderCompositeScoresPanel(ordoFull, bioContext);
        }
    } catch(e) { console.warn('Scores composites:', e); }
    let counts = { eviter: 0, initier: 0, interact: 0, ansm: 0, auc: 0, bio: 0, usage: 0, suivi: 0 };

    // ── Registre structuré d'alertes (pour synthèse transversale) ──
    const _registry = { byMed: {}, byDomain: {}, actions: [] };
    const _regAddMed = (dci, domain, entry) => {
        const k = (dci || '').toLowerCase();
        if (!k) return;
        if (!_registry.byMed[k]) _registry.byMed[k] = {};
        if (!_registry.byMed[k][domain]) _registry.byMed[k][domain] = [];
        _registry.byMed[k][domain].push(entry);
    };
    const _regAddDomain = (domain, entry) => {
        if (!_registry.byDomain[domain]) _registry.byDomain[domain] = [];
        _registry.byDomain[domain].push(entry);
    };

    // Onglets rendus en HTML brut (hors moteur de règles) dont chaque bloc reçoit
    // un ✖ de masquage session. Le moteur (geria_engine_v2) gère déjà le sien pour
    // les alertes de règle, clé « id: » ; ici la clé est le titre + la sévérité.
    // `alertes-eviter` en fait partie depuis que les blocs REDIGES SUR PLACE y sont
    // nombreux : contre-indications medicament/pathologie, doublons therapeutiques,
    // cascades iatrogenes, encart des symptomes psycho-comportementaux. Seules les alertes
    // du MOTEUR y portaient les boutons (poses par `renderSingleAlert`) — une « CI Syndrome
    // Dementiel » ne pouvait donc etre ni masquee ni assumee, alors que les deux alertes
    // voisines sur la meme molecule l'etaient. Aucun risque de double injection : le moteur
    // ecrit son HTML par `innerHTML =`, jamais par `addAlert`.
    const ONGLETS_MASQUABLES = new Set(['alertes-bio', 'alertes-interact', 'alertes-ansm', 'alertes-auc', 'alertes-eviter']);

    // Batch DOM: accumulate HTML, flush once at end
    const _htmlBuffers = {};
    divs.forEach(id => _htmlBuffers[id] = []);
    const addAlert = (targetId, htmlStr, countKey) => {
        if(!htmlStr) return;
        // Alertes bio (HTML brut) : extraction du titre + masquage session via ✖
        // — la clé est stable (titre + sévérité), donc les filtres écran/synthèse/PDF
        // restent cohérents tant que la valeur biologique source n'a pas changé.
        // Le masquage session, jusque-là réservé aux alertes bio, couvre aussi les
        // onglets d'interactions : une paire jugée non pertinente (association
        // assumée, molécule suspendue) encombrait la liste sans pouvoir être écartée.
        if (ONGLETS_MASQUABLES.has(targetId)) {
            const titleMatch = String(htmlStr).match(/<strong[^>]*>([\s\S]*?)<\/strong>/i);
            const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : '';
            const severity = /alert-danger|alert-stopp/.test(htmlStr) ? 'danger' : 'warning';
            if (title) {
                const maskKey = 'tt:' + title + '|' + severity;
                // Filtre amont : si l'alerte a été masquée, on n'ajoute rien (écran +
                // synthèse + PDF en cohérence + compteur du badge cohérent).
                if (window._maskedAlerts && window._maskedAlerts.has(maskKey)) return;
                // Injection du bouton ✖ juste après le <div class="alert …">.
                const safeKey = cleAttributJs(maskKey);
                const safeTitre = cleAttributJs(title);
                const btn = `<button type="button" class="btn-close float-end ms-2" style="font-size:0.7em;" aria-label="Masquer cette alerte" title="Masquer pour la session" onclick="if(typeof maskGeriaAlert==='function')maskGeriaAlert('${safeKey}');return false;"></button>`;
                // Une alerte ASSUMÉE reste affichée : elle descend d'un cran de couleur
                // et porte le motif. Le même état que pour les alertes du moteur, mais
                // ces blocs-ci sont du HTML rédigé sur place — le plafond de score n'a
                // pas de prise sur eux, on agit donc sur la classe CSS.
                const _assum = (typeof isAlertJustified === 'function') && isAlertJustified(maskKey);
                let btnAssume;
                if (_assum) {
                    btnAssume = `<button type="button" class="btn btn-link p-0 float-end ms-2" style="font-size:0.7em;text-decoration:none;color:#0d9488;" title="Retirer la justification" onclick="if(typeof unjustifyGeriaAlert==='function')unjustifyGeriaAlert('${safeKey}');return false;">↺ retirer</button>`;
                    htmlStr = String(htmlStr).replace(/alert-danger|alert-stopp/g, 'alert-warning');
                    const motif = (typeof justificationMotif === 'function') ? justificationMotif(maskKey) : '';
                    const bandeau = `<div class="mt-1 p-2 rounded" style="background:#ecfdf5;border-left:3px solid #0d9488;"><small><strong>Prescription assumée par le prescripteur</strong> — surveillance maintenue.${motif ? ' <em>' + escapeHtml(motif) + '</em>' : ''}</small></div>`;
                    htmlStr = String(htmlStr).replace(/<\/div>\s*$/, bandeau + '</div>');
                } else {
                    btnAssume = `<button type="button" class="btn btn-link p-0 float-end ms-2" style="font-size:0.7em;text-decoration:none;color:#0d9488;" title="Prescription justifiée : l'alerte reste affichée et surveillée" onclick="if(typeof justifyGeriaAlert==='function')justifyGeriaAlert('${safeKey}','${safeTitre}');return false;">✓ assumer</button>`;
                }
                htmlStr = String(htmlStr).replace(/(<div\s+class="alert[^"]*"[^>]*>)/i, '$1' + btn + btnAssume);
                if (targetId === 'alertes-bio') _regAddDomain('bio', { titre: title, message: '', severity });
            }
        }
        if(_htmlBuffers[targetId]) _htmlBuffers[targetId].push(htmlStr);
        else { let el = document.getElementById(targetId); if(el) el.innerHTML += htmlStr; }
        if(countKey) counts[countKey]++;
    };
    // Onglet Bio rangé en trois rubriques, dans cet ordre : ce qui est anormal
    // (syndromes, bilan associé, lecture urinaire), ce que plusieurs anomalies disent
    // ENSEMBLE (associations 🧩), puis comment lire (pièges 🔎). Ce qui n'est pas une
    // carte (date du bilan, en tête) reste en tête. L'en-tête de rubrique n'a ni classe
    // `alert` ni `<strong>` : il n'est ni compté, ni masquable, ni relu par les exports.
    // Une rubrique seule ne reçoit pas d'en-tête : il n'y aurait rien à distinguer.
    const _rubriquesBio = (parts) => {
        const tete = [], syndromes = [], associations = [], pieges = [];
        parts.forEach(p => {
            const s = String(p);
            if (!/class="alert/.test(s)) tete.push(s);
            else if (/data-rubrique="anomalie"/.test(s)) syndromes.push(s); // anomalie isolée, rendue par la table
            else if (/data-association=/.test(s)) associations.push(s);
            else if (/<strong[^>]*>\s*🔎/.test(s)) pieges.push(s);
            else syndromes.push(s);
        });
        const groupes = [['Anomalies et syndromes', syndromes], ['Associations évocatrices', associations], ["Pièges d'interprétation", pieges]].filter(g => g[1].length);
        if (groupes.length < 2) return parts;
        const entete = t => `<div class="bio-rubrique" style="font-size:0.72rem;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#0f766e;border-bottom:1px solid #99f6e4;margin:14px 0 6px;padding-bottom:2px;">${t}</div>`;
        return tete.concat(...groupes.map(([t, l]) => [entete(t)].concat(l)));
    };
    const flushAlerts = () => {
        if (_htmlBuffers['alertes-bio'] && _htmlBuffers['alertes-bio'].length) _htmlBuffers['alertes-bio'] = _rubriquesBio(_htmlBuffers['alertes-bio']);
        for(const [id, parts] of Object.entries(_htmlBuffers)) {
            if(parts.length === 0) continue;
            let el = document.getElementById(id);
            if(el) el.innerHTML += parts.join('');
        }
    };

    // =========================================================
    // 1. 🚀 BRANCHEMENT AU NOUVEAU MOTEUR EXPERT (GERIA ENGINE V2)
    // =========================================================
    let divScores = document.getElementById('alertes-scores');

    const ctx = {
        activeMeds: activeMeds,
        activeComorbs: activeComorbs,
        bioValues: bioValues,
        patientAge: patientAge,
        patientSexe: sexe,
        isFragile: isFragile,
        // Fragilité sévère STOPPFrail : CFS ≥ seuil (réf. CLINICAL_THRESHOLDS) ou palliatif.
        // `_declare` et non `isChecked` : déclarer les soins palliatifs par la LISTE des
        // comorbidités doit valoir déclaration, comme la case. Sans cela, les règles de
        // déprescription STOPPFrail (SUP_DEP_060, SUP_DEP_065) restaient muettes selon
        // le seul chemin de saisie — c'est le même défaut que les contextes, un niveau
        // plus bas.
        fragiliteSevere: (getVal('scoreCFS') >= ((typeof CLINICAL_THRESHOLDS !== 'undefined' && CLINICAL_THRESHOLDS.CFS_FRAGILITE_SEVERE) || 6)) || isChecked('chkPalliatif') || activeComorbs.includes('PAT_030'),
        // Soins palliatifs / espérance de vie < 1 an (deux chemins de saisie) : lu par
        // `frailty_exclude`, comme la fragilité CFS ≥ 7.
        finDeVie: isChecked('chkPalliatif') || activeComorbs.includes('PAT_030'),
        scoreACB_global: scoreACB_global,
        contexte_clinique: ctxClinique
    };

    // ÉVALUATION V2
    if (typeof GeriaEngineV2 !== 'undefined') {
        const recos = GeriaEngineV2.evaluer(ctx);
        if (recos) {
            // Affichage du Dashboard Global
            if (divScores && recos.dashboard) addAlert('alertes-scores', GeriaEngineV2.renderDashboard(recos.dashboard));

            // Affichage des Recommandations (Triées et Sourcées)
            // Les règles « supplement » (PIM/interactions Beers, PRISCUS, EU(7)-PIM,
            // REMEDIES) sont évaluées par le moteur mais relèvent de l'onglet « éviter » :
            // on les fusionne ici (dédup par titre) — elles n'étaient pas rendues.
            const eviterAll = (recos.eviter || []).slice();
            // Clé de dédup = titre + sévérité (et non titre seul) : ne fusionne que de
            // vrais doublons, sans masquer deux règles distinctes au libellé identique
            // mais de gravité différente.
            const eviterKey = a => (a.titre || '').trim() + '|' + (a.severite || '');
            const seenEviter = new Set(eviterAll.map(eviterKey));

            // Dédup PAR MÉDICAMENT (réduction du bruit de l'import SUP_*) : une règle
            // « supplement » purement générique (flag PIM sur la seule présence d'un
            // médicament, sans autre condition) est masquée si CHAQUE médicament qu'elle
            // vise est déjà couvert par une autre alerte « éviter » de sévérité ≥.
            // Garde-fous : on ne supprime jamais une règle native, ni la SEULE couverture
            // d'un médicament, ni un signal de sévérité supérieure. En cas de doute sur le
            // matching (matchesDrugClass indisponible), on conserve l'alerte.
            const _normTxt = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
            const _sevRank = s => ({ danger: 3, warning: 2, info: 1 }[s] || 0);
            const _canMatch = typeof matchesDrugClass === 'function';
            const _medsConcerned = a => {
                const keys = (a.condition && a.condition.med_keys) || a.med_keys || [];
                if (!keys.length || !_canMatch) return [];
                return activeMeds.filter(m => {
                    const dci = _normTxt(m.dci), classe = _normTxt(m.classe);
                    return keys.some(k => matchesDrugClass(dci, classe, _normTxt(k)));
                }).map(m => m.core_id || _normTxt(m.dci));
            };
            // Générique STRICT : la condition ne contient QUE med_keys (aucun autre gate —
            // ni comorbidité, bio, contexte, fragilité, âge, ACB, QT, polypharmacie…).
            // Toute règle portant une sémantique clinique distincte (ex. STOPPFrail gaté
            // sur la fragilité) est ainsi exclue du masquage.
            const _isGenericPim = a => {
                const c = a.condition || {};
                return Object.keys(c).every(k => k === 'med_keys' || k === 'type') && !!c.med_keys;
            };
            const _medCoverSev = {};
            eviterAll.forEach(a => _medsConcerned(a).forEach(mid => { _medCoverSev[mid] = Math.max(_medCoverSev[mid] || 0, _sevRank(a.severite)); }));

            (recos.supplement || []).forEach(a => {
                if (a.id && SUPPLEMENT_QUARANTINE.has(a.id)) return;
                const k = eviterKey(a);
                if (seenEviter.has(k)) return;
                const meds = _medsConcerned(a);
                if (_isGenericPim(a) && meds.length && meds.every(mid => (_medCoverSev[mid] || 0) >= _sevRank(a.severite))) {
                    return; // flag PIM générique déjà couvert ailleurs (sévérité ≥) → masqué
                }
                seenEviter.add(k);
                eviterAll.push(a);
                meds.forEach(mid => { _medCoverSev[mid] = Math.max(_medCoverSev[mid] || 0, _sevRank(a.severite)); });
            });
            eviterAll.sort((a, b) => (b.score || 0) - (a.score || 0));
            let eviterFinal = reconcileAlertClusters(eviterAll);

            // Filtrage des alertes masquées par l'utilisateur (Phase 2) — appliqué AVANT
            // rendu HTML, registre, comptage et synthèse, pour que le masque soit cohérent
            // sur l'écran, la synthèse et l'export PDF.
            const _filterMasked = (typeof filterMaskedAlerts === 'function') ? filterMaskedAlerts : (x => x);
            eviterFinal = _filterMasked(eviterFinal);
            const initierFiltered = recos.initier ? _filterMasked(recos.initier) : null;

            // ── Absorption des contre-indications médicament/pathologie ───────────
            // Une même prescription est jugée par DEUX corpus : les règles gériatriques
            // (`geria_recos_final.js`) et les contre-indications par pathologie
            // (`PATHO_MED_INTERDITS`). Quand les deux portent sur le MÊME médicament et
            // la MÊME maladie, le lecteur reçoit deux cartes qui disent une seule chose :
            // une cyamémazine chez une démente sortait en « Antipsychotique chez patient
            // dément » ET en « CI Syndrome Démentiel », toutes deux motivées par la
            // mortalité et le déclin cognitif. 65 clauses de la table sont dans ce cas.
            //
            // Le recouvrement n'est PAS deviné par ressemblance de texte — ce que la
            // doctrine des fusions interdit — mais établi sur l'ÉQUIVALENCE DE CONDITION :
            // la règle du moteur cite cette pathologie et ses `med_keys` résolvent cette
            // molécule. Et elle doit être RETENUE : absorber dans une règle qui ne s'est
            // pas déclenchée ferait disparaître l'information.
            //
            // Rien n'est supprimé : le motif de la clause est reporté sous la règle qui
            // la couvre. Et une clause dont le verdict est PLUS FORT que toutes ses
            // porteuses garde sa propre carte — c'est le cas des cinq contre-indications
            // absolues (halopéridol et chlorpromazine dans la DCL, halopéridol et
            // métoclopramide dans la maladie de Parkinson, aspirine sur ulcère évolutif).
            window._contraPathoAbsorbees = new Set();
            if (typeof checkMedContraPathologies === 'function' && activeComorbs.length && _canMatch) {
                const _rangClause = g => {
                    const t = String(g || '').toUpperCase();
                    if (t.includes('ABSOLUE')) return 4;
                    if (t.includes('CONTRE-INDICATION')) return 3;
                    if (t.includes('DECONSEILLE') || t.includes('DÉCONSEILLE') || t.includes('DEPRESCRIRE') || t.includes('DÉPRESCRIRE')) return 2;
                    return 1;
                };
                eviterFinal.forEach(a => { a._absorbe = null; });
                // Recouvrements DÉCLARÉS, pour les règles qui ne citent pas la pathologie
                // dans leur condition mais dont le MOTIF est celui de la clause. Jamais
                // devinés sur le texte : chaque entrée se justifie ici.
                //   • EV_F02 (IPP au long cours) ↔ ostéoporose : le message de la règle
                //     nomme lui-même les fractures parmi les risques du traitement prolongé.
                //     Sous pantoprazole chez une ostéoporotique, « IPP au long cours » et
                //     « Prudence ostéoporose » disaient la même chose sur deux cartes.
                //   • EV_D25 (antihistaminique H1 pour insomnie) ↔ insomnie : depuis 5.85 la règle
                //     lit l'insomnie par contexte (pathologie OU indication déclarée), plus par
                //     `comorbs` — la carte « Déconseillé Insomnie » redevenait un doublon.
                const ABSORPTION_DECLAREE = { EV_F02: ['PAT_025'], EV_D25: ['PAT_027'] };
                activeMeds.forEach(m => {
                    if (/VOIE TOPIQUE/.test(m.classe || '')) return;
                    let clauses = [];
                    try { clauses = checkMedContraPathologies(m.dci, m.classe, activeComorbs) || []; }
                    catch (e) { return; }
                    clauses.forEach(cl => {
                        const porteuses = eviterFinal.filter(r => {
                            const c = r.condition || {};
                            const cite = [].concat(c.comorbs || [], c.comorbs_any || []).includes(cl.patho)
                                || (ABSORPTION_DECLAREE[r.id] || []).includes(cl.patho);
                            if (!cite) return false;
                            return (c.med_keys || []).some(k => {
                                try { return matchesDrugClass(sanitizeText(m.dci), sanitizeText(m.classe || ''), k); }
                                catch (e) { return false; }
                            });
                        });
                        if (!porteuses.length) return;
                        const maxRegle = Math.max(...porteuses.map(r => ({ danger: 3, warning: 2, info: 1 }[r.severite] || 0)));
                        if (_rangClause(cl.gravite) > maxRegle) return; // verdict plus fort : garde sa carte
                        window._contraPathoAbsorbees.add(sanitizeText(m.dci) + '|' + cl.patho + '|' + sanitizeText(cl.raison || ''));
                        const cible = porteuses[0];
                        cible._absorbe = cible._absorbe || [];
                        const txt = String(cl.raison || '').trim();
                        if (txt && !cible._absorbe.includes(txt)) cible._absorbe.push(txt);
                    });
                });
            }

            // ── Bloc 2 — Recontextualisation des PIM psychotropes pour maladie ──
            // psychiatrique primaire CHRONIQUE. Quand le patient gériatrique porte
            // une psychose/bipolarité ancienne, certains « à éviter » gériatriques
            // ne sont PAS des prescriptions inappropriées mais le TRAITEMENT DE FOND
            // de sa maladie : on ne les masque pas (le risque dose/QT/métabolique
            // reste réel) — on REQUALIFIE la recommandation en « maintien à
            // surveiller, ne pas déprescrire ». Allowlist d'IDs (jamais une alerte
            // de sécurité dure : QT, Parkinson, dysphagie ne sont pas touchées).
            recontextualiserPsychiatrieChronique(eviterFinal, ctx.contexte_clinique || []);

            const eviterHtml = eviterFinal.length ? GeriaEngineV2.renderAlertesTriees(eviterFinal, 'eviter') : '';
            const initierHtml = initierFiltered ? GeriaEngineV2.renderAlertesTriees(initierFiltered, 'initier') : '';
            document.getElementById('alertes-eviter').innerHTML = eviterHtml;
            document.getElementById('alertes-initier').innerHTML = initierHtml;

            counts.eviter = eviterFinal.length;
            counts.initier = initierFiltered ? initierFiltered.length : 0;
            // Registre: éviter/initier depuis le moteur V2 (post-filtrage des masquées)
            //
            // `a.med_keys` n'existe sur AUCUNE règle : les 154 règles « éviter » qui en
            // portent les déclarent sous `condition.med_keys`. Cette boucle n'a donc
            // jamais rien inscrit dans le registre PAR MÉDICAMENT — la section
            // « médicaments à retirer / substituer » de la synthèse, et le bandeau de
            // gravité qui en dérive, ne voyaient que la table des contre-indications par
            // pathologie. Le bandeau pouvait ainsi annoncer « Dossier sans alerte
            // critique » au-dessus de quatre cartes rouges ; le défaut est resté invisible
            // tant qu'une contre-indication de pathologie accompagnait le tableau.
            //
            // On inscrit en outre sous la DCI RÉELLEMENT PRESCRITE, et non sous la clé de
            // la règle : la synthèse afficherait « antipsychotique » à la place de
            // « cyamémazine ».
            const _clesDe = a => (a.condition && a.condition.med_keys) || a.med_keys || [];
            const _medsDe = a => {
                const keys = _clesDe(a);
                if (!keys.length || !_canMatch) return [];
                return activeMeds.filter(m => keys.some(k => {
                    try { return matchesDrugClass(sanitizeText(m.dci), sanitizeText(m.classe || ''), k); }
                    catch (e) { return false; }
                }));
            };
            // La sévérité inscrite est celle qui est AFFICHÉE, pas celle qui est déclarée.
            // Les deux divergent par construction : le score trie au-dessus du plancher,
            // si bien qu'une règle déclarée `warning` peut sortir en rouge (phénothiazine
            // FORTA D, antidiabétique du fragile). Le bandeau résume ce que le lecteur a
            // sous les yeux — s'aligner sur la déclaration le ferait mentir. Corollaire
            // utile : une alerte ASSUMÉE, dont le score est plafonné sous la bande rouge,
            // cesse d'être comptée comme critique, ce qui est exactement l'intention.
            // Une règle déclarée `danger` mais affichée sous la bande rouge (plafond d'une
            // alerte ASSUMÉE) reprend la couleur de son affichage : retomber sur la
            // déclaration la recomptait « danger » dans le bandeau, sous une carte orange.
            const _sevAffichee = a => {
                if (a.triage && a.triage.priority === 1) return 'danger';
                if (a.severite === 'danger' && a.triage) return a.triage.color === 'info' ? 'info' : 'warning';
                return a.severite || 'warning';
            };
            eviterFinal.forEach(a => {
                const sev = _sevAffichee(a);
                // Les alertes INFORMATIVES ne sont pas inscrites au registre par
                // médicament : il alimente la rubrique « médicaments à retirer ou
                // substituer », et « mesurer la TA couché-debout » est une consigne de
                // surveillance, pas un argument contre la prescription. Elle reste
                // affichée à l'écran, à sa place.
                if (sev !== 'info') _medsDe(a).forEach(m => _regAddMed(m.dci, 'eviter', {
                    text: a.titre || a.message || '',
                    severity: sev,
                    source: a.sources_label || ''
                }));
                _regAddDomain('eviter', { titre: a.titre || '', meds: _clesDe(a), severity: sev });
            });
            if (initierFiltered) initierFiltered.forEach(a => {
                _regAddDomain('initier', {
                    titre: a.titre || '',
                    message: a.message || '',
                    alternatives: a.alternatives || '',
                    sources_label: a.sources_label || '',
                    meds: a.med_absent || [],
                    severity: 'info'
                });
            });
        } else {
            addAlert('alertes-scores', `<div class="alert alert-warning">Le moteur d'évaluation n'a retourné aucun résultat.</div>`);
        }
    } else {
        addAlert('alertes-scores', `<div class="alert alert-danger">⚠️ Le moteur GeriaEngineV2 est introuvable. Avez-vous actualisé la page ?</div>`);
    }

    // =========================================================
    // 2. SCORES CLINIQUES (Risq-Path, Tisdale, CHA2DS2, etc.)
    // =========================================================
    if(divScores) {
        const SC = SCORES_CONFIG; const SB = SC.BIO; const SA = SC.AGE;

        // Helper rendu score (avec tooltip explicatif)
        const SCORE_TOOLTIPS = {
            CHA2DS2: 'IC +1 | HTA +1 | Âge≥75 +2 | Diabète +1 | AVC/AIT +2 | Vasculaire +1 | Âge 65-74 +1. Source: ESC 2024 (sexe retiré).',
            HAS_BLED: 'HTA non contrôlée (PAS > 160) +1 | Rein (dialyse, greffe, créatinine ≥ 200 µmol/L) +1 | Foie (cirrhose ou bilirubine > 2 N avec transaminases > 3 N) +1 | AVC +1 | Saignement ou prédisposition (anémie) +1 | INR labile +1 | Âge > 65 +1 | Antiagrégant/AINS +1 | Alcool +1. Source: Pisters 2010.',
            ORBIT: 'Âge≥75 +1 | Anémie +2 | Saignement +2 | DFG<60 +1 | Antiagrégant +1. Source: O\'Brien 2015.',
            RISQ_PATH: 'Âge≥65 +1 | Femme +1 | Obésité +1 | HypoK +2 | HypoCa +2 | IRC sévère +2 | Inflammation +1 | Cardiopathie +1 | FA +1 | Démence +1 | Méd QT(KR) +3. Source: Tisdale 2013 adapté.',
            TISDALE: 'Âge≥68 +1 | Femme +1 | Diurétique +1 | HypoK +2 | QTc≥450 +2 | Méd QT +3 | Sepsis +2 | IC +3. Source: Tisdale 2013.',
            DOAC: 'Âge 65-69 +2 | 70-74 +3 | 75-79 +4 | ≥ 80 +5 | DFG 30-60 +1 | DFG < 30 +2 | IMC < 18,5 +1 | AVC/AIT/embolie +1 | Diabète +1 | HTA +1 | Aspirine +2 | Double antiagrégation +3 | AINS +1 | ATCD de saignement +3 | Hépatopathie +2 (plafond 10). Source: Aggarwal, Circulation 2023.'
        };
        const renderScore = (cfg, score, details) => {
            let conc = cfg.conclusions[0];
            let dangerClass = 'success';
            if (cfg.seuils.tres_haut && score >= cfg.seuils.tres_haut) { conc = cfg.conclusions.tres_haut; dangerClass = 'danger'; }
            else if (cfg.seuils.haut && score >= cfg.seuils.haut) { conc = cfg.conclusions.haut; dangerClass = 'danger'; }
            else if (cfg.seuils.modere && score >= cfg.seuils.modere) { conc = cfg.conclusions.modere; dangerClass = 'muted'; }
            else if (cfg.seuils.faible && score >= cfg.seuils.faible) { conc = cfg.conclusions.faible; }
            const tipKey = Object.keys(SCORES_CONFIG).find(k => SCORES_CONFIG[k] === cfg) || '';
            const tipText = SCORE_TOOLTIPS[tipKey] || '';
            const tooltip = tipText ? ` <span class="score-tooltip" tabindex="0"><span class="badge bg-light text-dark border" style="font-size:0.6em; cursor:help;">?</span><span class="score-tip-text">${escapeHtml(tipText)}</span></span>` : '';
            addAlert('alertes-scores', `<div class="alert alert-light border border-${cfg.border} mb-2 shadow-sm"><strong class="text-${cfg.border}">${cfg.label} : ${score} point(s)</strong>${tooltip} <em class="text-muted small">— ${cfg.desc}</em><br><small class="text-muted">${details.join(', ') || 'Aucun'}</small><br><small class="fw-bold text-${dangerClass}">${conc}</small></div>`);
        };

        // Scores d'anticoagulation : ils n'ont d'objet que dans la FA (CHA₂DS₂-VA) ou
        // sous anticoagulant (HAS-BLED, ORBIT-AF, DOACscore). Affichés à tout patient,
        // ils annonçaient « Anticoagulation recommandée » chez une patiente de 78 ans
        // SANS fibrillation atriale — sur son seul âge — et trois risques de saignement
        // « sous anticoagulant » à qui n'en reçoit pas. Même règle que les puces de la
        // synthèse, qui ne les montraient déjà qu'en cas de FA.
        const _fa = activeComorbs.includes('PAT_006');
        const _anticoagule = patientHasMedClass('anticoagulant');
        // CHA₂DS₂-VA (ESC 2024 — sexe retiré du calcul)
        let scoreCha = 0; let ttCha = [];
        if(patientAge >= SA.cha_75) { scoreCha += 2; ttCha.push("Âge ≥75 (+2)"); } else if(patientAge >= SA.cha_65) { scoreCha += 1; ttCha.push("Âge ≥65 (+1)"); }
        if(activeComorbs.some(c=>['PAT_002','PAT_003'].includes(c))) { scoreCha += 1; ttCha.push("IC (+1)"); }
        if(activeComorbs.includes('PAT_005')) { scoreCha += 1; ttCha.push("HTA (+1)"); }
        if(activeComorbs.some(c=>['PAT_016','PAT_016a','PAT_016b'].includes(c))) { scoreCha += 1; ttCha.push("Diabète (+1)"); }
        if(activeComorbs.includes('PAT_008')) { scoreCha += 2; ttCha.push("ATCD AVC (+2)"); }
        if(activeComorbs.some(c=>['PAT_004','PAT_007'].includes(c))) { scoreCha += 1; ttCha.push("Vasc (+1)"); }
        let chaConc = scoreCha === 0 ? SC.CHA2DS2.conclusions[0] : (scoreCha === 1 ? SC.CHA2DS2.conclusions[1] : SC.CHA2DS2.conclusions.haut);
        if (_fa) addAlert('alertes-scores', `<div class="alert alert-light border border-${SC.CHA2DS2.border} mb-2 shadow-sm"><strong class="text-${SC.CHA2DS2.border}">${SC.CHA2DS2.label} : ${scoreCha} point(s)</strong> <em class="text-muted small">— ${SC.CHA2DS2.desc}</em><br><small class="text-muted">${ttCha.join(', ') || 'Aucun'}</small><br><small class="fw-bold text-${scoreCha >= SC.CHA2DS2.seuils.haut ? 'danger' : 'success'}">${chaConc}</small></div>`);

        // HAS-BLED
        const _hb = scoreHasBled(bioValues, patientAge, sexe);
        let scoreHas = _hb.score; let ttHas = _hb.detail;
        if (_fa || _anticoagule) renderScore(SC.HAS_BLED, scoreHas, ttHas);

        // ORBIT-AF
        let scoreOrbit = 0; let ttOrbit = [];
        if(patientAge >= SA.orbit_75) { scoreOrbit += 1; ttOrbit.push("Âge ≥75 (+1)"); }
        if(bioValues['BIO_009'] > 0 && ((sexe === 'M' && bioValues['BIO_009'] < SB.anemia_M) || (sexe === 'F' && bioValues['BIO_009'] < SB.anemia_F))) { scoreOrbit += 2; ttOrbit.push("Anémie (+2)"); }
        if(isChecked('chkSaignement')) { scoreOrbit += 2; ttOrbit.push("Saignement (+2)"); }
        if(bioValues['BIO_004'] > 0 && bioValues['BIO_004'] < SB.irc_orbit) { scoreOrbit += 1; ttOrbit.push("DFG <60 (+1)"); }
        if(patientHasMedClass('antiagreg')) { scoreOrbit += 1; ttOrbit.push("Antiagrégant (+1)"); }
        if (_fa || _anticoagule) renderScore(SC.ORBIT, scoreOrbit, ttOrbit);

        // DOAC Score (Aggarwal, Circulation 2023)
        const _dc = scoreDoacAggarwal(bioValues, patientAge);
        let scoreDoac = _dc.score; let ttDoac = _dc.detail;
        if (_fa || _anticoagule) renderScore(SC.DOAC, scoreDoac, ttDoac);

        // Scores de risque QT : ils guident la prescription d'un médicament allongeant
        // le QT. Sans médicament à risque QT, sans QTc mesuré ni QT long déclaré, ils
        // n'ont pas d'objet — même règle que les scores d'anticoagulation (3.94), et ils
        // sortaient chez tout le monde sur le seul âge et le seul sexe.
        const _qtPertinent = (globalQT_CountKR + globalQT_CountCR_PR) > 0
            || bioValues['BIO_031'] > 0 || isChecked('chkLqts');
        // RISQ-PATH
        let scoreRisq = 0; let ttRisq = [];
        if(patientAge >= SA.risq_65) { scoreRisq += 1; ttRisq.push("Âge ≥65 (+1)"); }
        if(sexe === 'F') { scoreRisq += 1; ttRisq.push("Femme (+1)"); }
        if(getVal('patientBmi') >= 30) { scoreRisq += 1; ttRisq.push("Obésité (+1)"); }
        if(bioValues['BIO_001'] > 0 && bioValues['BIO_001'] <= SB.hypoK) { scoreRisq += 2; ttRisq.push("HypoK (+2)"); }
        if(bioValues['BIO_005'] > 0 && bioValues['BIO_005'] < SB.hypoCa) { scoreRisq += 2; ttRisq.push("HypoCa (+2)"); }
        if(bioValues['BIO_004'] > 0 && bioValues['BIO_004'] <= SB.irc_severe) { scoreRisq += 2; ttRisq.push("IRC Sévère (+2)"); }
        if(bioValues['BIO_024'] > 5) { scoreRisq += 1; ttRisq.push("Inflammation (+1)"); }
        if(['PAT_005','PAT_002','PAT_003'].some(c=>activeComorbs.includes(c))) { scoreRisq += 1; ttRisq.push("HTA/IC (+1)"); }
        if(activeComorbs.includes('PAT_006')) { scoreRisq += 1; ttRisq.push("FA (+1)"); }
        if(['PAT_010','PAT_011','PAT_012','PAT_013','PAT_014'].some(c=>activeComorbs.includes(c))) { scoreRisq += 1; ttRisq.push("Démence/Park (+1)"); }
        if(globalQT_CountKR > 0) { scoreRisq += (3 * globalQT_CountKR); ttRisq.push(`Médoc QT (+${3*globalQT_CountKR})`); }
        if (_qtPertinent) renderScore(SC.RISQ_PATH, scoreRisq, ttRisq);

        // Tisdale
        let scoreTisdale = 0; let ttTisdale = [];
        if(patientAge >= SA.tisdale_68) { scoreTisdale += 1; ttTisdale.push("Âge ≥68 (+1)"); }
        if(sexe === 'F') { scoreTisdale += 1; ttTisdale.push("Femme (+1)"); }
        if(patientHasMedClass('diuretique')) { scoreTisdale += 1; ttTisdale.push("Diurétique (+1)"); }
        if(bioValues['BIO_001'] > 0 && bioValues['BIO_001'] <= SB.hypoK) { scoreTisdale += 2; ttTisdale.push("HypoK (+2)"); }
        if(bioValues['BIO_031'] >= SB.qtc_prolonge) { scoreTisdale += 2; ttTisdale.push("QTc ≥450 (+2)"); }
        if(globalQT_CountKR > 0) { scoreTisdale += 3; ttTisdale.push("Médoc QT (+3)"); }
        if (_qtPertinent) renderScore(SC.TISDALE, scoreTisdale, ttTisdale);

        // Charge Anticholinergique — Boustani 2008 ACB Scale (révisée AGS Beers 2023)
        // Seuils retenus :
        //   ACB ≥ 3   : haute charge — RR confusion x1.5, RR mortalité x1.26 (Fox 2011 JAGS)
        //   ACB 1-2   : charge modérée — surveillance
        //   ACB = 0   : aucune
        // CIA — échelle d'imprégnation anticholinergique de Briet et al. 2017 (échelle
        // française, complémentaire à l'ACB de Boustani)
        // BHE (Rudolph 2008 ARS) distingue passage central vs périphérique pour cibler la déprescription.
        let acbClass = scoreACB_global >= 3 ? 'danger' : (scoreACB_global >= 1 ? 'warning' : 'success');
        // Un anticholinergique par voie LOCALE (LAMA inhalé, collyre) ne compte pas dans la
        // charge cumulée mais figure bien sur sa fiche : annoncer « aucun médicament
        // anticholinergique détecté » serait alors contredit par l'écran lui-même.
        const _acbLocaux = (typeof activeMeds !== 'undefined' ? activeMeds : []).filter(m => {
            const ref = m && m.db_ref; if (!ref) return false;
            const v = parseFloat(ref.acb) || parseFloat(ref.cia) || 0;
            return v > 0 && (typeof estVoieLocale === 'function') && estVoieLocale(m.classe || ref.classe);
        }).map(m => m.dci);
        let acbInterp = scoreACB_global >= 3 ? 'Risque cognitif élevé — confusion, chutes, mortalité (Fox 2011, Beers 2023)'
            : (scoreACB_global >= 1 ? 'Charge modérée, surveiller (Boustani 2008)'
            : (_acbLocaux.length
                ? 'Charge systémique nulle — ' + _acbLocaux.join(', ') + ' : anticholinergique par voie LOCALE, '
                  + 'non comptabilisé dans la charge cumulée (biodisponibilité systémique de l\'ordre de 2 à 3 % '
                  + 'pour un LAMA inhalé). Les effets locaux restent possibles : sécheresse buccale, glaucome '
                  + 'par projection oculaire, rétention urinaire.'
                : 'Charge nulle — aucun médicament anticholinergique détecté'));
        let ciaInterp = scoreCIA_global >= 3 ? 'Risque sédatif élevé — chutes, somnolence'
            : (scoreCIA_global >= 1 ? 'Charge modérée'
            : 'Charge nulle — aucun médicament sédatif détecté');
        // Classer les médicaments ACB par passage de la BHE.
        // Les voies LOCALES sont sorties du total (cf. passe 1) : les laisser dans la
        // LISTE des contributeurs rendait la somme incompréhensible — l'écran affichait
        // « Score ACB : 5 » puis citait un uméclidinium inhalé qui n'y entrait pas.
        // Elles sont donc listées à part, avec la raison de leur exclusion.
        const _estLocal = (m) => (typeof estVoieLocale === 'function')
            && estVoieLocale(m.classe || (m.db_ref && m.db_ref.classe) || '');
        const voiesLocales = activeMeds.filter(m => m.db_ref && _estLocal(m)
            && (parseFloat(m.db_ref.acb) > 0 || parseFloat(m.db_ref.cia) > 0))
            // On garde la VALEUR : l'information n'est pas effacée, elle est sortie du
            // cumul. Un lecteur doit pouvoir vérifier pourquoi la somme ne l'inclut pas.
            .map(m => {
                const parts = [];
                if (parseFloat(m.db_ref.acb) > 0) parts.push('ACB ' + m.db_ref.acb);
                if (parseFloat(m.db_ref.cia) > 0) parts.push('CIA ' + m.db_ref.cia);
                return `${escapeHtml(m.dci)} (${parts.join(', ')})`;
            });
        let acbCentral = []; let acbPeripheral = []; let acbUnknown = [];
        activeMeds.filter(m => m.db_ref && parseFloat(m.db_ref.acb) > 0 && !_estLocal(m)).forEach(m => {
            let bhe = String(m.db_ref.bhe || '').trim();
            let bheVal = parseFloat(bhe);
            let label = `${escapeHtml(m.dci)} (ACB ${m.db_ref.acb})`;
            if (bheVal >= 1 || bhe.includes('1')) acbCentral.push(label);
            else if (bhe === '0' || bhe === '0.0' || bhe.includes('ne traverse pas')) acbPeripheral.push(label);
            else acbUnknown.push(label);
        });
        let ciaMeds = activeMeds.filter(m => m.db_ref && parseFloat(m.db_ref.cia) > 0 && !_estLocal(m)).map(m => `${escapeHtml(m.dci)} (CIA ${m.db_ref.cia})`);
        let bheHtml = '';

        if (acbCentral.length > 0) bheHtml += `<br><span class="text-danger small">🧠 <em>Traverse la BHE (effets centraux) :</em> <b>${acbCentral.join(', ')}</b></span>`;
        if (acbPeripheral.length > 0) bheHtml += `<br><span class="text-success small">🛡️ <em>Ne traverse pas la BHE (effets périphériques) :</em> ${acbPeripheral.join(', ')}</span>`;
        if (acbUnknown.length > 0) bheHtml += `<br><span class="text-muted small"><em>BHE non documentée :</em> ${acbUnknown.join(', ')}</span>`;
        // En DERNIER : la mention est une justification de la somme, pas une des
        // molécules qui la composent. Placée en tête, elle chassait du rapport la liste
        // des vrais contributeurs (le PDF tronque le détail d'un score).
        if (voiesLocales.length > 0) bheHtml += `<br><span class="text-muted small">💨 <em>Non comptés dans le total (voie locale, exposition systémique négligeable) :</em> ${voiesLocales.join(', ')}</span>`;
        addAlert('alertes-scores', `<div class="alert alert-light border border-${acbClass} mb-2 shadow-sm">
            <strong class="text-${acbClass}">Score ACB : ${scoreACB_global}</strong> <em class="text-muted small">— Charge anticholinergique cumulée</em><br>
            <small class="text-muted">${acbInterp}</small>${bheHtml}<br>
            <strong class="text-${scoreCIA_global >= 3 ? 'danger' : (scoreCIA_global >= 1 ? 'warning' : 'success')}">Score CIA : ${scoreCIA_global}</strong> <em class="text-muted small">— Charge sédative/cognitive cumulée</em><br>
            <small class="text-muted">${ciaInterp}${ciaMeds.length > 0 ? ' — ' + ciaMeds.join(', ') : ''}</small>
        </div>`);

        // --- Doses équivalentes des sédatifs (opioïdes, benzodiazépines, gabapentinoïdes) ---
        // Repères de risque calculés depuis les doses saisies (✎) — jamais une table de
        // rotation. Ne sort que si un de ces médicaments est prescrit.
        if (typeof dosesSedatives === 'function') {
            const ds = dosesSedatives(activeMeds);
            const lignes = [];
            if (ds.mme.detail.length || ds.mme.inconnus.length || ds.mme.sansEquivalent.length) {
                let t = ds.mme.detail.length ? `Équivalent morphine orale : <b>${ds.mme.total} mg/j</b> (${ds.mme.detail.map(x => escapeHtml(x.dci) + ' ' + escapeHtml(x.dose) + ' → ' + x.equiv).join(' ; ')})` : 'Équivalent morphine orale : non calculé';
                if (ds.mme.total >= SEUIL_MME_ELEVE) t += ` — au-delà de ${SEUIL_MME_ELEVE} mg/j (CDC 2022 : réévaluer)`;
                if (ds.mme.inconnus.length) t += ` — dose à préciser (✎) : ${escapeHtml(ds.mme.inconnus.join(', '))}`;
                if (ds.mme.sansEquivalent.length) t += ` — sans équivalent retenu par la CDC : ${escapeHtml(ds.mme.sansEquivalent.join(', '))}`;
                lignes.push(t);
            }
            if (ds.diazepam.detail.length || ds.diazepam.inconnus.length) {
                let t = ds.diazepam.detail.length ? `Équivalent diazépam : <b>${String(ds.diazepam.total).replace('.', ',')} mg/j</b> (${ds.diazepam.detail.map(x => escapeHtml(x.dci) + ' ' + escapeHtml(x.dose)).join(' ; ')} — table d'Ashton, approximative)` : 'Équivalent diazépam : non calculé';
                if (ds.diazepam.inconnus.length) t += ` — dose à préciser (✎) : ${escapeHtml(ds.diazepam.inconnus.join(', '))}`;
                lignes.push(t);
            }
            ds.gaba.forEach(g => lignes.push(`${escapeHtml(g.dci)} : ${g.dose != null ? g.dose + ' mg/j' + (g.elevee ? ` — dose élevée (repère ${g.dci === 'Gabapentine' ? '≥ ' : '> '}${g.seuil} mg/j)` : '') : 'dose à préciser (✎)'}`));
            if (lignes.length) addAlert('alertes-scores', `<div class="alert alert-light border mb-2 shadow-sm">
                <strong>Doses équivalentes des sédatifs</strong> <em class="text-muted small">— repères de risque de dépression respiratoire, pas une table de rotation</em><br>
                <small class="text-muted">${lignes.join('<br>')}</small></div>`);
        }

        // =========================================================
        // SCREENINGS GÉRIATRIQUES STANDARDISÉS
        // =========================================================

        // --- Score de Fragilité CFS (déjà saisi) — interprétation enrichie ---
        {
            const cfs = getVal('scoreCFS');
            if (cfs >= 1) {
                let cfsColor = cfs <= 3 ? 'success' : (cfs <= 5 ? 'warning' : 'danger');
                let cfsLabels = { 1: 'Très en forme', 2: 'En forme', 3: 'Gère bien', 4: 'Vulnérable', 5: 'Légèrement fragile', 6: 'Modérément fragile', 7: 'Sévèrement fragile', 8: 'Très sévèrement fragile', 9: 'Phase terminale' };
                let cfsConc = cfs <= 3 ? 'Patient robuste — pas de restriction thérapeutique liée à la fragilité.' :
                    (cfs === 4 ? 'Vulnérable — surveillance rapprochée, prévention des décompensations.' :
                    (cfs <= 6 ? 'Fragile — adapter les cibles thérapeutiques (HbA1c, PA), déprescrire si bénéfice incertain, éviter les médicaments à forte charge anticholinergique.' :
                    (cfs <= 8 ? 'Très fragile — approche palliative à discuter, STOPPFrail applicable, objectif confort.' :
                    'Phase terminale — seuls les traitements de confort sont justifiés.')));
                addAlert('alertes-scores', `<div class="alert alert-light border border-${cfsColor} mb-2 shadow-sm">
                    <strong class="text-${cfsColor}">CFS : ${cfs}/9 — ${cfsLabels[cfs] || ''}</strong> <em class="text-muted small">— Clinical Frailty Scale (Rockwood 2005)</em>
                    <br><small class="fw-bold text-${cfsColor}">${cfsConc}</small>
                </div>`);
            }
        }

        // Score de Child-Pugh (saisie manuelle OU calcul automatique)
        let cpManualEl = document.getElementById('cpManual');
        let cpManualVal = cpManualEl ? cpManualEl.value : '0';
        let cpScore = 0;
        cpClass = null; // reset (declared at function scope)
        let cpSource = '';

        if (cpManualVal !== '0') {
            // Saisie manuelle directe de la classe Child-Pugh
            cpClass = cpManualVal; // 'A', 'B' ou 'C'
            cpScore = cpClass === 'A' ? 6 : (cpClass === 'B' ? 8 : 12); // Score estimé médian
            cpSource = '(saisie manuelle)';
        } else if (isChecked('chkFoie')) {
            // Calcul automatique à partir des 5 items — uniquement si hépatopathie cochée
            cpScore = getVal('cpBili') + getVal('cpAlb') + getVal('cpTp') + getVal('cpAscite') + getVal('cpEnceph');
            if (cpScore >= 6) {
                cpClass = cpScore <= 6 ? 'A' : (cpScore <= 9 ? 'B' : 'C');
                cpSource = `(${cpScore} pts calculés)`;
            }
        }

        // Pont Child-Pugh → PAT_034 : injection automatique même sans chkFoie
        if (cpClass && !activeComorbs.includes('PAT_034')) {
            if (typeof MASTER_DB !== 'undefined' && MASTER_DB.PATHOLOGIES && MASTER_DB.PATHOLOGIES['PAT_034']) {
                activeComorbs.push('PAT_034');
            }
        }
        // Pont Child-Pugh → contexte_clinique
        if (cpClass && !ctxClinique.includes("hepatopathie")) {
            ctxClinique.push("hepatopathie");
        }

        if (cpClass || isChecked('chkFoie')) {
            if (!cpClass) cpClass = 'C'; // Si checkbox "Hépatopathie sévère" cochée sans score → considérer C par prudence
            if (!cpSource) cpSource = '(hépatopathie sévère cochée, classe C par prudence)';
            let cpColor = cpClass === 'A' ? 'success' : (cpClass === 'B' ? 'warning' : 'danger');
            let cpConc = cpClass === 'A' ? 'Bonne fonction hépatique — peu d\'adaptations'
                : (cpClass === 'B' ? 'Insuffisance modérée — réduire doses des médicaments à métabolisme hépatique'
                : 'Insuffisance sévère — CI de nombreux médicaments hépatotoxiques');

            // Médicaments à forte liaison albumine (risque surdosage si IHC)
            let hepatoMeds = activeMeds.filter(m => {
                let ref = m.db_ref; if (!ref) return false;
                let alb = parseFloat(ref.albumine) || 0;
                return alb >= 85;
            }).map(m => escapeHtml(m.dci.toUpperCase()));
            let hepatoAlert = hepatoMeds.length > 0 ? `<br><span class="text-danger small fw-bold">Médicaments à forte liaison albumine (risque surdosage) : ${hepatoMeds.join(', ')}</span>` : '';

            // Score Child-Pugh dans l'onglet Scores (sans adaptations médicamenteuses)
            addAlert('alertes-scores', `<div class="alert alert-light border border-${cpColor} mb-2 shadow-sm">
                <strong class="text-${cpColor}">Child-Pugh : Classe ${cpClass}</strong> <small class="text-muted">${cpSource}</small>
                <em class="text-muted small"> — Sévérité de l'insuffisance hépatique</em><br>
                <small class="fw-bold text-${cpColor}">${cpConc}</small>
                ${hepatoAlert}
            </div>`);

            // ---- Adaptations posologiques hépatiques → Onglet Doses ----
            if (typeof CHILD_PUGH_ADAPTATIONS !== 'undefined') {
                let drugAlertList = [];
                activeMeds.forEach(m => {
                    let key = m.dci.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
                    let adapt = CHILD_PUGH_ADAPTATIONS[key];
                    if (!adapt) {
                        for (let k of Object.keys(CHILD_PUGH_ADAPTATIONS)) {
                            if (key.includes(k) || k.includes(key)) { adapt = CHILD_PUGH_ADAPTATIONS[k]; break; }
                        }
                    }
                    if (adapt) {
                        let info = adapt[cpClass];
                        if (info) {
                            let alertColor = info.ci ? 'danger' : (info.reduire ? 'warning' : 'info');
                            let icon = info.ci ? '🛑 CI' : (info.reduire ? '⚠️ Adapter' : 'ℹ️');
                            drugAlertList.push(`<span class="badge bg-${alertColor} me-1">${icon} ${escapeHtml(m.dci.toUpperCase())}</span> <small>${escapeHtml(info.msg)}</small>`);
                        }
                    }
                });
                if (drugAlertList.length > 0) {
                    addAlert('alertes-usage', `<div class="alert alert-light border border-${cpColor} shadow-sm">
                        <strong class="text-${cpColor}">🫁 Adaptations hépatiques — Child-Pugh ${cpClass}</strong>
                        <span class="badge bg-secondary float-end" style="font-size:0.65em;">Child-Pugh</span>
                        <br>${drugAlertList.join('<br>')}
                    </div>`, 'usage');
                }
            }
        }
    }

    // =========================================================
    // 3. MOTEUR BIOLOGIQUE (Syndromes d'Iatrogénie)
    // =========================================================
    // Clauses de conduite CONDITIONNELLES à la présence d'un médicament : un
    // conseil drug-spécifique qui n'est pertinent QUE si le médicament est
    // prescrit (≠ médicament intrinsèque au syndrome comme lithium/AVK/amiodarone,
    // qui restent toujours affichés). Curaté et extensible. Cf. bug : « arrêt
    // héparine si TIH suspectée » affiché dans une thrombopénie sans héparine.
    const _aMedRegex = (re) => (typeof activeMeds !== 'undefined' && Array.isArray(activeMeds)) &&
        activeMeds.some(m => re.test((m.dci || '') + ' ' + (m.classe || '')));
    // Chaque entrée : une clause spécifique d'une molécule NOMMÉE, retirée si la
    // molécule n'est pas prescrite (les syndromes concernés se déclenchent sur une
    // valeur bio à causes multiples). On ne gate PAS les check-lists multi-classes
    // (AINS/IEC/ARA2 dans l'IRA/hyperK) = principes de gestion, déjà personnalisés
    // par la ligne d'imputabilité iatrogène.
    const CONDUITE_CLAUSES_CONDITIONNELLES = [
        { clause: /h[ée]parine|\bTIH\b|score 4T/i,          present: () => _aMedRegex(/h[ée]parine|hbpm|enoxaparine|tinzaparine|dalteparine|nadroparine|fondaparinux|calciparine|lovenox|innohep|fragmine|fraxiparine/i) },
        { clause: /amiodarone/i,                             present: () => _aMedRegex(/amiodarone|cordarone/i) },
        { clause: /(arr[êe]t|adapter)[^,]*\bAVK\b|dose AVK/i, present: () => _aMedRegex(/\bavk\b|warfarine|fluindione|acenocoumarol|coumadine|previscan|sintrom|antivitamine k/i) },
        { clause: /metformine/i,                             present: () => _aMedRegex(/metformine|glucophage|stagid|metformin/i) },
        { clause: /arr[êe]t lithium/i,                       present: () => _aMedRegex(/lithium|teralithe|neurolithium/i) },
        // « Adaptation diurétiques de l'anse (titrer sur poids/diurèse) » et « arrêt AINS »
        // (SYND_029) étaient affichés à un patient qui ne recevait ni l'un ni l'autre.
        { clause: /diur[ée]tique(s)? de l'anse/i,             present: () => _aMedRegex(/furosemide|lasilix|bumetanide|burinex|torasemide|torsemide|pirlefine/i) },
        { clause: /arr[êe]t AINS/i,                           present: () => _aMedRegex(/ains|ibuprofene|naproxene|diclofenac|ketoprofene|piroxicam|celecoxib|etoricoxib|meloxicam|indometacine|nimesulide|acide niflumique|acide mefenamique|aceclofenac|flurbiprofene|tenoxicam|dexketoprofene/i) }
    ];
    const _conduitePertinente = (conduite) => {
        if (!conduite) return conduite;
        let parts = conduite.split(/,(?![^(]*\))/); // virgules hors parenthèses
        CONDUITE_CLAUSES_CONDITIONNELLES.forEach(cc => {
            if (!cc.present()) parts = parts.filter(p => !cc.clause.test(p));
        });
        const out = parts.map(p => p.trim()).filter(Boolean).join(', ');
        // Recapitalise si la 1re clause a été retirée.
        return out ? out.charAt(0).toUpperCase() + out.slice(1) : 'Surveillance';
    };

    // Bilan associé : un trouble ionique en cache souvent un autre (hypophosphatémie,
    // hypokaliémie et hypomagnésémie vont ensemble dans la renutrition et l'alcoolisme ;
    // l'hypokaliémie ne se corrige pas tant que le magnésium manque). On montre ce qui est
    // DOSÉ avec sa lecture, et on demande ce qui ne l'est pas — jamais l'inverse.
    const _bilanAssocie = (params, ecg) => {
        const parts = params.map(([id, lib]) => {
            const v = bioValues[id];
            if (!(v > 0)) return `${lib} non dosée — à doser`;
            const a = (typeof bioAnormal === 'function') ? bioAnormal(id, v, sexe) : null;
            return `${lib} ${v}${a ? (a.sens === 'bas' ? ' (basse)' : ' (élevée)') : ''}`;
        });
        if (ecg) parts.push(ecg);
        return `<br><em>Bilan associé :</em> ${parts.join(' ; ')}.`;
    };
    const _bas = id => { const v = bioValues[id]; const a = v > 0 && typeof bioAnormal === 'function' ? bioAnormal(id, v, sexe) : null; return !!(a && a.sens === 'bas'); };

    const checkBioSyndrome = (syndId, conditionRemplie, opts) => {
        if(!conditionRemplie) return;
        opts = opts || {};
        try {
            let s = MASTER_DB.SYNDROMES[syndId]; if(!s) return;
            let causes = [];
            if(s.IMPUTABILITE_FREQ) causes = medsImputables(termesImputabilite(s.IMPUTABILITE_FREQ));
            let imputStr = causes.length > 0 ? `<br><em>Imputabilité iatrogène détectée :</em> <b>${causes.join(', ').toUpperCase()}</b>` : '';
            // Causes non médicamenteuses : l'ordonnance n'explique pas tout. Elles ne sont pas
            // dans la liste d'imputabilité (que le moteur cherche dans l'ordonnance) mais dans
            // leur propre champ, affiché tel quel.
            const autresStr = s.CAUSES_AUTRES ? `<br><em>Autres causes à rechercher :</em> ${escapeHtml(s.CAUSES_AUTRES)}` : '';
            // Sévérité : par défaut depuis la base (GRAVITE), surchargeable par valeur (opts.severe).
            let isSevere = (typeof opts.severe === 'boolean') ? opts.severe
                : (String(s.GRAVITE).includes('Sévère') || String(s.GRAVITE).includes('Severe'));
            // Libellé : surchargeable pour les syndromes gradués (ex. hyponatrémie légère/modérée/sévère).
            let nom = opts.labelOverride || s.NOM_SYNDROME;
            // `opts.rendre === false` : le syndrome est CALCULÉ mais pas affiché — son
            // contenu est repris par un encart qui le couvre déjà. Sert à l'anémie, dont
            // la conduite de SYND_005 (« bilan martial, réticulocytes, VGM ») est le
            // doublon de l'encart d'orientation, tandis que son imputabilité iatrogène
            // ne l'est pas : on récupère la seconde et on laisse tomber la première.
            if (opts.rendre === false) return { nom, causes, imputStr, autresStr, isSevere };
            addAlert('alertes-bio', `<div class="alert alert-${isSevere ? 'danger alert-stopp' : 'warning border-warning'} shadow-sm"><strong>${isSevere ? '🚨' : '⚠️'} ${nom}</strong>${imputStr}${autresStr}${opts.bilan || ''}<br><small>${_conduitePertinente(s.CONDUITE_IMMEDIATE) || 'Surveillance'}</small></div>`, 'bio');
        } catch(e) { GeriaLog.warn('Erreur syndrome bio:', e.message); }
    };

    // ── De quand datent ces valeurs ? ───────────────────────────────────────────
    // Elles n'avaient aucune date : « créatinine 126 µmol/L » se lisait pareil qu'il
    // s'agisse du prélèvement de la veille ou de celui du trimestre dernier — et c'est
    // pourtant ce qui décide s'il faut agir sur le chiffre ou le refaire d'abord.
    // Pas de `<strong>` dans ce bloc : `addAlert` n'y injecte donc ni bouton de masquage
    // ni bouton « assumer », ce qui est voulu — une date n'est pas une alerte, on ne
    // l'écarte pas.
    {
        const bd = (typeof bilanBioDate === 'function') ? bilanBioDate(getStr('bioDate')) : null;
        if (bd) {
            addAlert('alertes-bio', `<div class="alert alert-light border shadow-sm py-2">
                <em class="text-muted">🗓️ Bilan biologique du <b>${escapeHtml(bd.libelle)}</b> — ${escapeHtml(bd.anciennete)}.</em></div>`, null);
        } else {
            addAlert('alertes-bio', `<div class="alert alert-light border shadow-sm py-2">
                <em class="text-muted">🗓️ Date du bilan non renseignée — l'ancienneté des valeurs ci-dessous n'est pas connue, et elle ne figurera pas sur l'export.</em></div>`, null);
        }
    }

    // --- SYND_001 : Cytolyse Hépatique (ASAT > 3N ou ALAT > 3N) ---
    if(bioValues['BIO_013'] > 135 || bioValues['BIO_014'] > 105) checkBioSyndrome('SYND_001', true);

    // --- SYND_002 : Rhabdomyolyse (CPK > 5N) ---
    if(bioValues['BIO_018'] > 850) checkBioSyndrome('SYND_002', true);

    // --- SYND_003 : QTc allongé — gradué + distinction sexe ---
    // H : limite normale > 450 ; F : > 470. Palier DANGER ≥ 500 (risque torsades).
    {
        const qtc = bioValues['BIO_031'];
        if (qtc > 0) {
            const seuilSexe = (sexe === 'F') ? 470 : 450;
            if (qtc >= seuilSexe) {
                const severe = qtc >= 500;
                const grade = qtc >= 500 ? `sévère (≥ 500 ms — risque torsades)` : `prolongé (≥ ${seuilSexe} ms)`;
                checkBioSyndrome('SYND_003', true, { severe, labelOverride: `QTc ${grade} — ${qtc} ms` });
            }
        }
    }

    // --- SYND_004 : Thrombopénie — graduée (modérée 100-149 / sévère < 100 / très sévère < 50) ---
    {
        const plaq = bioValues['BIO_010'];
        if (plaq > 0 && plaq < 150) {
            const severe = plaq < 50;
            const grade = plaq < 50 ? 'très sévère (< 50)' : plaq < 100 ? 'sévère (50-99)' : 'modérée (100-149)';
            checkBioSyndrome('SYND_004', true, { severe, labelOverride: `Thrombopénie ${grade} — ${plaq} G/L` });
        }
    }

    // --- Fonction rénale : stadification KDIGO (DFG) rendue textuellement en bio ---
    // Le DFG alimentait déjà les scores et l'adaptation posologique, mais n'apparaissait
    // pas comme anomalie biologique explicite. On l'affiche ici (stade G KDIGO).
    {
        const dfgR = bioValues['BIO_004'];
        if (dfgR > 0 && dfgR < 60) {
            let stade, cls, icon, conduite;
            if (dfgR < 15)      { stade = 'G5 — insuffisance rénale terminale'; cls = 'danger alert-stopp'; icon = '🚨'; conduite = 'Néphroprotection, préparation suppléance (dialyse/greffe), adaptation posologique majeure, éviction néphrotoxiques.'; }
            else if (dfgR < 30) { stade = 'G4 — insuffisance rénale sévère'; cls = 'danger'; icon = '🚨'; conduite = 'Avis néphrologique, adaptation/arrêt des médicaments à élimination rénale, éviter AINS et produits de contraste, surveiller K+ et le bilan phosphocalcique.'; }
            else if (dfgR < 45) { stade = 'G3b — insuffisance rénale modérée'; cls = 'warning border-warning'; icon = '⚠️'; conduite = 'Adapter les posologies (AOD, metformine, etc.), surveiller K+ et fonction rénale, éviter AINS/néphrotoxiques.'; }
            else                { stade = 'G3a — insuffisance rénale légère à modérée'; cls = 'warning border-warning'; icon = '⚠️'; conduite = 'Adaptation posologique selon molécules, surveillance annuelle du DFG et de l\'albuminurie, prudence AINS.'; }
            // SYND_015 (« IRC stade avancé », DFG < 30) sortait en seconde carte rouge sur le
            // MÊME chiffre, sa conduite redisant celle-ci. Il est calculé sans être rendu ; sa
            // seule part propre, l'imputabilité iatrogène, est reprise ici.
            const _sy015 = dfgR < 30 ? (checkBioSyndrome('SYND_015', true, { rendre: false }) || {}) : {};
            const noteImputRen = (_sy015.causes && _sy015.causes.length)
                ? `<br><span class="small"><b>Néphrotoxiques à réévaluer :</b> ${escapeHtml(_sy015.causes.join(', ').toUpperCase())}.</span>` : '';
            addAlert('alertes-bio', `<div class="alert alert-${cls} shadow-sm"><strong>${icon} Insuffisance rénale chronique ${stade}</strong> (DFG ${dfgR} ml/min/1,73m²)
                <br><em>Conduite :</em> ${conduite}${noteImputRen}</div>`, 'bio');
        }
    }

    // --- Carence martiale : critères ASH 2026 (carenceMartiale(), utils.js) ---
    // Le contexte est lu sur ce qui est DÉCLARÉ : pathologie inflammatoire chronique de la
    // reco 5 (MRC, insuffisance cardiaque, cancer) ou CRP > 5 mg/L ; facteur de risque
    // persistant du tableau 1 (IPP ou anti-H2 prescrit, ulcère, RGO, jambes sans repos).
    const _ctxMartial = (() => {
        const inflPath = [['PAT_029', 'maladie rénale chronique'], ['PAT_002', 'insuffisance cardiaque'],
            ['PAT_003', 'insuffisance cardiaque'], ['PAT_020', 'cancer']]
            .filter(([id]) => activeComorbs.includes(id)).map(([, l]) => l);
        const crpM = bioValues['BIO_024'];
        const infl = [...new Set(inflPath)];
        if (crpM > 5) infl.push(`CRP ${crpM} mg/L`);
        const risque = [];
        const antisec = medsImputables(['ipp', 'antih2']);
        if (antisec.length) risque.push(`antisécrétoire au long cours (${antisec.join(', ')})`);
        if (activeComorbs.includes('PAT_021')) risque.push('ulcère gastroduodénal');
        if (activeComorbs.includes('PAT_053')) risque.push('RGO');
        if (activeComorbs.includes('PAT_051')) risque.push('syndrome des jambes sans repos');
        const res = carenceMartiale({ fer: bioValues['BIO_020'], cst: bioValues['BIO_CST'],
            inflammation: infl.length > 0, facteurRisque: risque.length > 0 });
        res.motifs = infl.length ? infl : risque;
        // Phrase qui dit le critère retenu ET sa source (demande de Julien, 16/12/2026).
        res.phrase = !res.retenue ? '' : res.contexte === 'inflammation'
            ? `Carence martiale retenue en contexte inflammatoire (${res.motifs.join(', ')}) : ${res.critere} — critères CST < 20 % (à jeun) ou ferritine < 100 µg/L, ${ASH_FER_2026}, recommandation 5.`
            : res.contexte === 'facteur_risque'
            ? `Carence martiale retenue : ${res.critere} — seuil relevé de 30 à 50 µg/L devant un facteur de risque persistant (${res.motifs.join(', ')}) — ${ASH_FER_2026}, recommandation 2.`
            : `Carence martiale retenue : ${res.critere} (ferritine ≤ 30 µg/L chez l'adulte sans inflammation ; ≤ 50 µg/L en cas de signes ou de facteur de risque persistant) — ${ASH_FER_2026}, recommandation 2.`;
        return res;
    })();

    // --- SYND_005 : Anémie (Hb < 13 H / < 12 F) ---
    {
        let hb = bioValues['BIO_009'];
        let seuilAnemia = (sexe === 'M') ? 13 : 12;
        if (hb > 0 && hb < seuilAnemia) {
            // L'anémie sortait DEUX fois dans la synthèse : « Anémie » (SYND_005) et
            // « Anémie — orientation du bilan ». Le premier n'apporte qu'une chose que le
            // second n'a pas — l'imputabilité iatrogène —, sa conduite étant le doublon
            // de l'arbre du VGM. On le calcule sans l'afficher et on récupère cette part.
            const _synd005 = checkBioSyndrome('SYND_005', true, { rendre: false }) || {};
            // Sous-typage anémie : ferriprive vs macrocytaire vs rénale
            let fer = bioValues['BIO_020']; let cst = bioValues['BIO_CST']; let crp = bioValues['BIO_024'];
            let b12 = bioValues['BIO_021']; let b9 = bioValues['BIO_022']; let dfg = bioValues['BIO_004'];

            // SYND_006 : Anémie Ferriprive — critères ASH 2026 (carenceMartiale, utils.js).
            //   - sans inflammation : ferritine ≤ 30 (≤ 50 si facteur de risque persistant) ;
            //   - inflammation déclarée : CST < 20 % OU ferritine < 100.
            //   - un CST < 20 % isolé sans inflammation ne suffit pas (la reco 2 ne porte
            //     que sur la ferritine ; thalassémie, préanalytique).
            // Les anciens critères (ferritine < 30, ou 30-299 + CST < 20 + CRP > 5 —
            // ESC 2023 / HAS 2022) sont remplacés.
            if (_ctxMartial.retenue) checkBioSyndrome('SYND_006', true, {
                labelOverride: `Anémie ferriprive — ${_ctxMartial.critere}`,
                bilan: `<br><span class="small">${escapeHtml(_ctxMartial.phrase)}</span>` });
            // SYND_007 : Anémie Macrocytaire / Carence B12-B9
            if ((b12 > 0 && b12 < 150) || (b9 > 0 && b9 < 7)) checkBioSyndrome('SYND_007', true);

            // ── Orientation du bilan : UN message, construit à partir du VGM ──────
            // Une seule anémie produisait quatre encarts : le syndrome SYND_005, un
            // « bilan martial recommandé », un « doser B12 et folates », et un
            // sous-typage par le VGM — les trois derniers posés côte à côte, sans que
            // l'un tienne compte de l'autre. Sur une patiente à VGM 100,9 le rapport
            // réclamait donc un bilan martial en premier, alors que la macrocytose
            // oriente d'abord vers B12/B9, la thyroïde et la myélodysplasie.
            //
            // Le VGM figure sur toute NFS : c'est lui qui ouvre l'arbre, et son absence
            // est elle-même une information à donner. On ne redemande pas un dosage
            // déjà revenu — la liste ne contient que ce qui manque.
            const _dose = v => v > 0;
            const vgmA = bioValues['BIO_039'], retic = bioValues['BIO_038'];
            const martial = [];
            if (!_dose(fer)) martial.push('ferritine');
            if (!_dose(cst)) martial.push('coefficient de saturation');
            if (!_dose(crp)) martial.push('CRP');
            const vitam = [];
            if (!_dose(b12)) vitam.push('vitamine B12');
            if (!_dose(b9)) vitam.push('folates');
            const phrase = (intro, l) => l.length ? `${intro} ${l.join(', ')}.` : '';

            let cadre, conduite;
            if (!_dose(vgmA)) {
                cadre = "VGM non renseigné — c'est lui qui oriente le bilan, et il figure sur toute numération.";
                conduite = "Le reprendre sur la NFS avant de choisir les dosages : sous 80 fL l'enquête est martiale, au-dessus de 100 fL elle est vitaminique et thyroïdienne. "
                    + phrase('À défaut, demander :', martial.concat(vitam));
            } else if (vgmA < 80) {
                cadre = `Anémie microcytaire (VGM ${vgmA} fL).`;
                conduite = "Carence martiale jusqu'à preuve du contraire, et chez le sujet âgé elle impose de chercher un saignement digestif occulte — d'autant plus sous anticoagulant, antiagrégant ou AINS. Autres causes : thalassémie, anémie inflammatoire chronique. "
                    + phrase('Compléter par :', martial)
                    + (_dose(fer) ? ` Ferritine ${fer} µg/L${_ctxMartial.contexte === 'inflammation' ? ' — contexte inflammatoire : carence envisageable si ferritine < 100 µg/L ou CST < 20 % (ASH 2026, reco 5)' : ''}.` : '');
            } else if (vgmA > 100) {
                cadre = `Anémie macrocytaire (VGM ${vgmA} fL).`;
                conduite = "L'enquête commence par les carences vitaminiques, non par le bilan martial : B12 et folates d'abord, puis TSH, consommation d'alcool, médicaments (méthotrexate, hydroxyurée, antiépileptiques) et, si tout revient normal, syndrome myélodysplasique. "
                    + phrase('Compléter par :', vitam)
                    + (_dose(b12) ? ` B12 ${b12}.` : '') + (_dose(b9) ? ` Folates ${b9}.` : '')
                    + (_dose(b12) && b12 >= 150 ? ' Une B12 normale n\'exclut pas une carence : acide méthylmalonique en seconde ligne si la clinique l\'évoque, et ne pas retarder le traitement devant des signes neurologiques (BSH, Devalia 2014).' : '');
            } else {
                cadre = `Anémie normocytaire (VGM ${vgmA} fL).`;
                conduite = "C'est le sous-type le moins spécifique : inflammation, insuffisance rénale, hémolyse, atteinte médullaire, ou carence débutante avant que le VGM ne bouge. Les réticulocytes tranchent entre origine centrale et périphérique. "
                    + phrase('Compléter par :', martial.concat(vitam));
            }
            const noteRetic = _dose(retic)
                ? `<br><span class="small">Réticulocytes ${retic} G/L : anémie ${retic < 50 ? 'arégénérative — origine centrale ou carentielle' : 'régénérative — hémolyse ou hémorragie récente'}.</span>`
                : '';
            // SYND_039 (« Anémie rénale ») sortait en seconde carte sur la même anémie. Sa conduite
            // est reprise ici, et dépend de ce qui est DÉJÀ prescrit : sous agent stimulant
            // l'érythropoïèse, l'anémie rénale n'est plus une hypothèse mais un traitement à
            // piloter (KDIGO Anémie 2012).
            const ase = (dfg > 0 && dfg < 45 && hb < 11)
                ? (activeMeds || []).filter(m => matchesDrugClass(sanitizeText(m.dci), sanitizeText(m.classe || ''), 'epoetine')).map(m => m.dci.toUpperCase())
                : [];
            const noteRenale = !(dfg > 0 && dfg < 45 && hb < 11) ? ''
                : ase.length
                ? `<br><span class="small">Anémie de la maladie rénale chronique traitée par ${escapeHtml(ase.join(', '))} : ne pas viser une Hb au-delà de 11,5 g/dL ni la porter intentionnellement au-dessus de 13 ; statut martial (ferritine, CST) au moins tous les 3 mois sous ASE — fer IV à discuter si CST ≤ 30 % et ferritine ≤ 500 µg/L (KDIGO Anémie 2012).</span>`
                : `<br><span class="small">DFG ${dfg} ml/min avec Hb &lt; 11 : la part rénale (déficit en érythropoïétine) doit être considérée, sans dispenser du reste du bilan — corriger d'abord une carence martiale, puis discuter un ASE si Hb &lt; 10 g/dL, avec avis néphrologique (KDIGO Anémie 2012).</span>`;
            const noteImput = (_synd005.causes && _synd005.causes.length)
                ? `<br><span class="small"><b>Imputabilité iatrogène à considérer :</b> ${escapeHtml(_synd005.causes.join(', ').toUpperCase())} — chercher un saignement occulte avant de conclure à une autre cause.</span>`
                : '';
            addAlert('alertes-bio', `<div class="alert alert-warning border-warning shadow-sm">
                <strong>⚠️ Anémie — orientation du bilan</strong>
                <br><span class="small">Hb ${hb} g/dL (seuil ${seuilAnemia} chez ${sexe === 'M' ? "l'homme" : 'la femme'}). ${escapeHtml(cadre)}</span>
                <br><span class="small">${escapeHtml(conduite)}</span>${noteImput}${noteRetic}${noteRenale}
            </div>`, 'bio');

            // SYND_039 : Anémie rénale (Hb < 11 + DFG < 45) — reprise dans la carte ci-dessus.
            if (hb < 11 && dfg > 0 && dfg < 45) checkBioSyndrome('SYND_039', true, { rendre: false });
        }
    }

    // --- Carence martiale SANS anémie (ASH 2026) ---
    // Le texte de l'ASH veut que la carence soit diagnostiquée « irrespective of the presence
    // of anemia » : une ferritine à 25 sous IPP chez une patiente à Hb normale ne sortait que
    // par son badge. Carte informative — le titre porte le critère et la source, le PDF ne
    // gardant que le titre d'une carte informative.
    {
        const hbM = bioValues['BIO_009'];
        const anemie = hbM > 0 && hbM < ((sexe === 'M') ? 13 : 12);
        if (_ctxMartial.retenue && !anemie) {
            addAlert('alertes-bio', `<div class="alert alert-info shadow-sm"><strong>ℹ️ Carence martiale sans anémie — ${escapeHtml(_ctxMartial.critere)} (ASH 2026)</strong>
                <br><small>${escapeHtml(_ctxMartial.phrase)}${hbM > 0 ? '' : ' Hémoglobine non renseignée.'} La carence se diagnostique et se prend en charge avant l'anémie : en chercher la cause (chez le sujet âgé, saignement digestif occulte — d'autant plus sous anticoagulant, antiagrégant ou AINS —, malabsorption, antisécrétoire au long cours) et discuter la supplémentation.</small></div>`, 'bio');
        }
    }

    // --- Hémoglobine au-dessus de la cible sous agent stimulant l'érythropoïèse ---
    // L'encart d'anémie ne sort que si l'Hb est basse : sous ASE, c'est l'Hb HAUTE qui est
    // le risque (AVC, thrombose — TREAT, CHOIR). KDIGO Anémie 2012 : ne pas maintenir
    // au-delà de 11,5 g/dL (3.5.1, 2C), jamais intentionnellement au-delà de 13 (3.6, 1A).
    {
        const hbA = bioValues['BIO_009'];
        const aseH = (activeMeds || []).filter(m => matchesDrugClass(sanitizeText(m.dci), sanitizeText(m.classe || ''), 'epoetine')).map(m => m.dci);
        if (aseH.length && hbA > 11.5) {
            const haut = hbA > 13;
            addAlert('alertes-bio', `<div class="alert alert-${haut ? 'danger alert-stopp' : 'warning border-warning'} shadow-sm"><strong>${haut ? '🚨' : '⚠️'} Hémoglobine au-dessus de la cible sous ASE</strong> (Hb ${hbA} g/dL — ${escapeHtml(aseH.join(', ').toUpperCase())})
                <br><small>${haut ? "Au-delà de 13 g/dL : suspendre ou réduire l'ASE — excès d'AVC et de thromboses (KDIGO Anémie 2012, 3.6, 1A)." : "Ne pas maintenir l'Hb au-delà de 11,5 g/dL sous ASE : réduire la dose plutôt que suspendre (KDIGO Anémie 2012, 3.5.1, 2C)."}</small></div>`, 'bio');
        }
    }

    // --- SYND_008 : Insuffisance Rénale Fonctionnelle (Urée/Créat > 100) ---
    if (bioValues['BIO_007'] > 0 && bioValues['BIO_003'] > 0) {
        let ratioUreCreat = (bioValues['BIO_007'] * 1000) / bioValues['BIO_003'];
        if (ratioUreCreat > 100) checkBioSyndrome('SYND_008', true);
    }

    // --- SYND_009 : Hyponatrémie — graduée (légère 130-134 / modérée 125-129 / sévère < 125) ---
    // Seuil clinique = < 135 (et non < 130) : l'hyponatrémie légère 130-134 est fréquente
    // chez l'âgé (SIADH iatrogène ISRS/thiazidiques) et justifie une alerte. Cohérent avec
    // le badge bio de la synthèse (< 135). DANGER si < 125, sinon VIGILANCE.
    {
        const na = bioValues['BIO_002'];
        if (na > 0 && na < 135) {
            const severe = na < 125;
            const grade = na < 125 ? 'sévère (< 125)' : na < 130 ? 'modérée (125-129)' : 'légère (130-134)';
            // Lecture urinaire (arbre de l'ESE/ESICM/ERBP 2014) — seulement si l'hyponatrémie
            // est hypotonique ou d'osmolalité inconnue : au-delà de 275 mOsm/kg, la carte
            // « hyponatrémie non hypotonique » prend le relais et l'urine ne tranche rien.
            const _lectureUrinaire = () => {
                const posm = bioValues['BIO_042'], uosm = bioValues['BIO_049'], una = bioValues['BIO_050'];
                if (posm >= 275) return '';
                const pref = '<br><em>Urines :</em> ';
                if (!(uosm > 0) && !(una > 0)) return pref + "osmolalité et natriurèse urinaires non dosées — à doser sur un échantillon prélevé en même temps que la natrémie, avant toute correction (ESE 2014).";
                if (uosm > 0 && uosm <= 100) return pref + `osmolalité urinaire ${uosm} mOsm/kg (≤ 100) : urines diluées, excès d'eau relatif — potomanie ou apports pauvres en solutés (« tea and toast »). Ce n'est pas un SIADH (ESE 2014).`;
                if (!(una > 0)) return pref + `osmolalité urinaire ${uosm} mOsm/kg (> 100) : doser la natriurèse pour poursuivre (ESE 2014).`;
                const lu = uosm > 0 ? `osmolalité ${uosm} mOsm/kg, ` : 'osmolalité urinaire non dosée, ';
                if (una <= 30) return pref + `${lu}natriurèse ${una} mmol/L (≤ 30) : volume circulant efficace bas — pertes digestives ou déshydratation, insuffisance cardiaque, cirrhose (ESE 2014).`;
                const diu = medsImputables(['diuretique']);
                if (diu.length) return pref + `${lu}natriurèse ${una} mmol/L (> 30) sous ${escapeHtml(diu.join(', '))} : ininterprétable sous diurétique — le diurétique lui-même est la première cause à retenir (ESE 2014).`;
                const tsh = bioValues['BIO_019'], dfgU = bioValues['BIO_004'];
                const ecarter = [
                    tsh > 0 ? (tsh > 10 ? `hypothyroïdie (TSH ${tsh} : à traiter d'abord)` : `hypothyroïdie (TSH ${tsh}, écartée)`) : 'hypothyroïdie (TSH à doser)',
                    'insuffisance surrénale (cortisol à doser)',
                    dfgU > 0 ? (dfgU < 30 ? `insuffisance rénale (DFG ${dfgU} : perte rénale de sel possible)` : `insuffisance rénale (DFG ${dfgU}, écartée)`) : 'insuffisance rénale (créatinine à doser)'
                ];
                return pref + `${lu}natriurèse ${una} mmol/L (> 30), sans diurétique : SIADH probable si le patient est euvolémique, après avoir écarté ${ecarter.join(', ')}. Autres causes de natriurèse élevée : vomissements, perte rénale de sel (ESE 2014).`;
            };
            checkBioSyndrome('SYND_009', true, { severe, labelOverride: `Hyponatrémie ${grade} — Na ${na} mmol/L`,
                bilan: _lectureUrinaire() + (ctxClinique.includes('chutes') ? `<br><em>Chutes déclarées :</em> même légère et chronique, l'hyponatrémie s'associe aux chutes, à l'instabilité et aux troubles de l'attention (Renneboog, Am J Med 2006) — la corriger fait partie de la prévention des chutes.` : '') });
        }
    }

    // --- SYND_010 : Hyperkaliémie — graduée (modérée 5.0-5.5 / sévère 5.5-6.5 / critique ≥ 6.5) ---
    {
        const k = bioValues['BIO_001'];
        if (k > 5.0) {
            const severe = k >= 5.5;
            const grade = k >= 6.5 ? 'critique (≥ 6.5 — risque FV/arrêt)' : k >= 5.5 ? 'sévère (5.5-6.4)' : 'modérée (5.0-5.4)';
            checkBioSyndrome('SYND_010', true, { severe, labelOverride: `Hyperkaliémie ${grade} — K ${k} mmol/L` });
        }
    }

    // --- SYND_011 : Hypokaliémie — graduée (légère 3.0-3.4 / sévère < 3.0 / critique < 2.5) ---
    {
        const k = bioValues['BIO_001'];
        if (k > 0 && k < 3.5) {
            const severe = k < 3.0;
            const grade = k < 2.5 ? 'critique (< 2.5 — risque arythmie/torsades)' : k < 3.0 ? 'sévère (2.5-2.9)' : 'légère (3.0-3.4)';
            checkBioSyndrome('SYND_011', true, { severe, labelOverride: `Hypokaliémie ${grade} — K ${k} mmol/L`,
                bilan: _bilanAssocie([['BIO_006', 'magnésémie']], (k < 3.0 || _bas('BIO_006')) ? 'ECG (ondes U, troubles du rythme)' : '') });
        }
    }

    // --- SYND_012/013 : Dysthyroïdie (TSH + T4/T3) ---
    // T4 et T3 LIBRES, en pmol/L — ce que rendent les laboratoires. Le champ était en
    // nmol/L (fraction totale, seuils 60 / 120) : une T4 libre normale saisie (ex. 15)
    // était lue « < 60 » et faisait annoncer une hypothyroïdie AVÉRÉE au lieu de
    // subclinique. Bornes de signalement retenues : T4L 12-22, T3L 3,1-6,8 pmol/L ;
    // l'intervalle du laboratoire prévaut (il dépend du réactif).
    const T4L_BAS = 12, T4L_HAUT = 22, T3L_HAUT = 6.8;
    let tsh = bioValues['BIO_019']; let t4 = bioValues['BIO_T4']; let t3 = bioValues['BIO_T3'];
    if (tsh > 0) {
        if (tsh > 4.0) {
            // Hypothyroïdie (SYND_013) : alerte détaillée custom ci-dessous (pas de
            // checkBioSyndrome générique, qui ferait un doublon d'affichage ET de comptage).
            let isOvert = (t4 > 0 && t4 < T4L_BAS) || tsh > 10;
            let thyroSev = isOvert ? 'danger' : 'warning';
            let thyroCauses = [];
            let hypoTerms = MASTER_DB.SYNDROMES['SYND_013'] && MASTER_DB.SYNDROMES['SYND_013'].IMPUTABILITE_FREQ ? termesImputabilite(MASTER_DB.SYNDROMES['SYND_013'].IMPUTABILITE_FREQ) : [];
            thyroCauses = medsImputables(hypoTerms);
            let thyroImput = thyroCauses.length > 0 ? `<br><em>Imputabilité iatrogène :</em> <b>${thyroCauses.join(', ').toUpperCase()}</b>` : '';
            let thyroLabel = isOvert ? (thyroCauses.length > 0 ? 'Hypothyroïdie iatrogène avérée' : 'Hypothyroïdie avérée') : (thyroCauses.length > 0 ? 'Hypothyroïdie iatrogène subclinique' : 'Hypothyroïdie subclinique');
            const _ats = medsImputables(['carbimazole', 'thiamazole', 'propylthiouracile']);
            const _levo = medsImputables(['levothyroxine', 'liothyronine']);
            let thyroConc = _ats.length
                ? `Sous antithyroïdien de synthèse (${_ats.join(', ')}) : surdosage le plus probable — réduire la dose (sauf schéma « bloquer-substituer » décidé par l'endocrinologue), contrôle TSH et T4L à 4-6 semaines (ETA 2018). Ne pas ajouter de lévothyroxine d'emblée.`
                : _levo.length
                ? `Sous ${_levo.join(', ')} : substitution insuffisante — vérifier l'observance, la prise à jeun et à distance du calcium, du fer et des IPP, puis augmenter par paliers de 12,5 à 25 µg ; contrôle TSH à 6-8 semaines.`
                : isOvert ? 'Traitement substitutif par lévothyroxine recommandé. Débuter 12.5-25 µg/j chez le sujet âgé, titrer par paliers de 12.5 µg toutes les 6-8 semaines.' : (tsh > 10 ? 'TSH > 10 — substitution recommandée même si subclinique.' : 'TSH 4-10 — à contrôler à 6-8 semaines, substituer si symptômes ou progression.');
            addAlert('alertes-bio', `<div class="alert alert-${thyroSev} shadow-sm"><strong>${isOvert ? '🚨' : '⚠️'} ${thyroLabel}</strong> (TSH ${tsh} mUI/L${t4 > 0 ? ', T4L ' + t4 + ' pmol/L' : ''})${thyroImput}<br><em>Conduite :</em> ${thyroConc}</div>`, 'bio');
        } else if (tsh < 0.4 && tsh > 0) {
            // Hyperthyroïdie (SYND_012, ou SYND_019 si thyrotoxicose sévère) : alerte
            // détaillée custom ci-dessous (pas de checkBioSyndrome générique = doublon).
            let isOvert = (t4 > 0 && t4 > T4L_HAUT) || (t3 > 0 && t3 > T3L_HAUT);
            let thyroLabel = isOvert ? 'Hyperthyroïdie avérée' : 'Hyperthyroïdie subclinique';
            let thyroCauses = [];
            let hyperTerms = MASTER_DB.SYNDROMES['SYND_012'] && MASTER_DB.SYNDROMES['SYND_012'].IMPUTABILITE_FREQ ? termesImputabilite(MASTER_DB.SYNDROMES['SYND_012'].IMPUTABILITE_FREQ) : [];
            thyroCauses = medsImputables(hyperTerms);
            const _levoH = medsImputables(['levothyroxine', 'liothyronine']);
            let thyroImput = thyroCauses.length > 0 ? `<br><em>Imputabilité iatrogène :</em> <b>${thyroCauses.join(', ').toUpperCase()}</b>` : '';
            addAlert('alertes-bio', `<div class="alert alert-${isOvert ? 'danger' : 'warning'} shadow-sm"><strong>${isOvert ? '🚨' : '⚠️'} ${thyroLabel}</strong> (TSH ${tsh} mUI/L${t4 > 0 ? ', T4L ' + t4 + ' pmol/L' : ''}${t3 > 0 ? ', T3L ' + t3 + ' pmol/L' : ''})<br>${thyroImput}<em>Conduite :</em> ${_levoH.length ? `Sous ${_levoH.join(', ')} : surdosage — réduire la dose par paliers de 12,5 à 25 µg, contrôle TSH à 6-8 semaines ; chez le sujet âgé, une TSH freinée expose à la FA et à l'ostéoporose.` : isOvert ? 'Avis endocrino, rechercher cause (Basedow, nodule toxique, amiodarone). Risque FA et ostéoporose.' : 'Contrôle à 6-8 semaines, ECG (risque FA), densitométrie si post-ménopause.'}</div>`, 'bio');
        }
    }

    // --- SYND_014 : Agranulocytose / Neutropénie Sévère (PNN < 0.5) ---
    if (bioValues['BIO_012'] > 0 && bioValues['BIO_012'] < 0.5) checkBioSyndrome('SYND_014', true);
    // Neutropénie modérée (PNN < 1.5 mais > 0.5) — alerte informative
    else if (bioValues['BIO_012'] > 0 && bioValues['BIO_012'] < 1.5) {
        addAlert('alertes-bio', `<div class="alert alert-warning border-warning shadow-sm"><strong>⚠️ Neutropénie modérée</strong> (PNN ${bioValues['BIO_012']} G/L)
            <br><em>Conduite :</em> Contrôle NFS à 48-72h, rechercher cause iatrogène, arrêt médicament suspect si PNN en baisse.</div>`, 'bio');
    }

    // --- SYND_015 : IRC avancée (DFG < 30) — repris dans la carte de stade KDIGO, plus haut.

    // --- SYND_016 : Hyperuricémie (> 420 µmol/L H, > 360 F) ---
    {
        let seuilUric = (sexe === 'M') ? 420 : 360;
        const uric = bioValues['BIO_008'];
        const goutte = activeComorbs.includes('PAT_024');
        const hypoUric = medsImputables(['allopurinol', 'febuxostat']);
        if (uric > seuilUric) {
            // La conduite de SYND_016 (colchicine, AINS, hypo-uricémiant) est celle de la
            // GOUTTE. Sans goutte déclarée, un urate élevé n'est pas un accès goutteux, et
            // l'hyperuricémie asymptomatique ne se traite pas (ACR 2020, recommandation
            // conditionnelle contre le traitement hypo-uricémiant).
            if (goutte) checkBioSyndrome('SYND_016', true);
            else {
                const s16 = checkBioSyndrome('SYND_016', true, { rendre: false }) || {};
                addAlert('alertes-bio', `<div class="alert alert-info shadow-sm"><strong>ℹ️ Hyperuricémie sans goutte déclarée</strong> (${uric} µmol/L)${s16.imputStr || ''}
                    <br><small>Une hyperuricémie asymptomatique ne se traite pas par hypo-uricémiant (ACR 2020, recommandation conditionnelle) ; colchicine et allopurinol relèvent de la goutte avérée. Rechercher une cause médicamenteuse${hypoUric.length ? '' : ' ; déclarer la goutte si elle existe'}.</small></div>`, 'bio');
            }
        }
        // Un hypo-uricémiant sans goutte déclarée : l'indication n'est pas au dossier.
        // On ne la devine pas (lithiase urique, prévention d'une lyse tumorale existent) :
        // on la demande, comme EV_D22 pour un agoniste dopaminergique.
        if (hypoUric.length && !goutte) {
            addAlert('alertes-bio', `<div class="alert alert-info shadow-sm"><strong>ℹ️ Hypo-uricémiant sans goutte déclarée</strong> (${escapeHtml(hypoUric.join(', '))})
                <br><small>Préciser l'indication — goutte, lithiase urique, prévention d'une lyse tumorale. Une hyperuricémie asymptomatique n'en est pas une (ACR 2020).${uric > 0 ? ` Uricémie ${uric} µmol/L.` : ''}</small></div>`, 'bio');
        }
    }

    // --- SYND_017 : Hypoglycémie (Glycémie < 3.9 mmol/L) ---
    if (bioValues['BIO_025'] > 0 && bioValues['BIO_025'] < 3.9) checkBioSyndrome('SYND_017', true);

    // --- SYND_018 : Hyperglycémie Sévère (Glycémie > 20 ou HbA1c > 10%) ---
    if ((bioValues['BIO_025'] > 20) || (bioValues['BIO_026'] > 10)) checkBioSyndrome('SYND_018', true);

    // --- Calcémie corrigée par l'albumine (formule de Payne) ---
    // Ca corrigé = Ca mesuré + 0.02 × (40 − albumine g/L). Indispensable chez le
    // sujet âgé hypoalbuminémique : la calcémie totale sous-estime le Ca ionisé,
    // d'où fausse hypocalcémie et vraie hypercalcémie manquée. On corrige seulement
    // si l'albumine est dosée ; sinon on retient la valeur brute.
    let caEval, caLabel;
    {
        const caRaw = bioValues['BIO_005'];
        const alb = bioValues['BIO_035'];
        if (caRaw > 0 && alb > 0 && alb < 40) {
            caEval = Math.round((caRaw + 0.02 * (40 - alb)) * 100) / 100;
            caLabel = `Ca corrigé ${caEval} mmol/L (brut ${caRaw}, albumine ${alb} g/L)`;
        } else {
            caEval = caRaw;
            caLabel = `Ca ${caRaw} mmol/L`;
        }
    }

    // --- SYND_020 : Hypocalcémie — graduée (légère 2.0-2.19 / sévère < 2.0 / symptomatique < 1.9) ---
    if (caEval > 0 && caEval < 2.20) {
        const severe = caEval < 1.9;
        const grade = caEval < 1.9 ? 'symptomatique (< 1.9)' : caEval < 2.0 ? 'modérée (< 2.0)' : 'légère (2.0-2.19)';
        checkBioSyndrome('SYND_020', true, { severe, labelOverride: `Hypocalcémie ${grade} — ${caLabel}`,
            bilan: _bilanAssocie([['BIO_006', 'magnésémie'], ['BIO_023', 'vitamine D']], caEval < 2.0 ? 'ECG (allongement du QT)' : '') });
    }

    // --- SYND_021 : Hypercalcémie — graduée (légère 2.65-3.0 / sévère 3.0-3.5 / crise > 3.5) ---
    if (caEval > 2.65) {
        const severe = caEval > 3.0;
        const grade = caEval > 3.5 ? 'crise hypercalcémique (> 3.5 — urgence)' : caEval > 3.0 ? 'sévère (3.0-3.5)' : 'légère (2.65-3.0)';
        checkBioSyndrome('SYND_021', true, { severe, labelOverride: `Hypercalcémie ${grade} — ${caLabel}` });
    }

    // --- SYND_022 : Hypomagnésémie — graduée (légère 0.70-0.75 / modérée 0.50-0.70 / sévère < 0.50, Manuel MSD) ---
    {
        const mg = bioValues['BIO_006'];
        if (mg > 0 && mg < 0.75) {
            const severe = mg < 0.50;
            const grade = mg < 0.50 ? 'critique (< 0.50 — risque torsades)' : mg < 0.70 ? 'modérée (0.50-0.69)' : 'légère (0.70-0.74)';
            checkBioSyndrome('SYND_022', true, { severe, labelOverride: `Hypomagnésémie ${grade} — Mg ${mg} mmol/L`,
                bilan: _bilanAssocie([['BIO_001', 'kaliémie'], ['BIO_005', 'calcémie']], (mg < 0.5 || _bas('BIO_001')) ? 'ECG (QT, torsades de pointes)' : '') });
        }
    }

    // --- SYND_023 : Syndrome Inflammatoire Marqué (CRP > 100) ---
    if (bioValues['BIO_024'] > 100) checkBioSyndrome('SYND_023', true);

    // --- SYND_024 : Sepsis Biologique (PCT > 2 ng/mL) ---
    if (bioValues['BIO_032'] > 2) checkBioSyndrome('SYND_024', true);

    // --- Surdosage en vitamine D : intoxication au-delà de 150 ng/mL (375 nmol/L) ---
    // (Endocrine Society, Holick JCEM 2011). Le seuil est celui de la toxicité, non d'une
    // cible : on ne signale pas un taux élevé mais sans danger.
    if (bioValues['BIO_023'] > 150) {
        const vitD = medsImputables(['cholecalciferol', 'ergocalciferol', 'calcifediol', 'calcitriol', 'alfacalcidol']);
        const hyperCa = caEval > 2.65;
        addAlert('alertes-bio', `<div class="alert alert-${hyperCa ? 'danger alert-stopp' : 'warning border-warning'} shadow-sm"><strong>${hyperCa ? '🚨' : '⚠️'} Surdosage en vitamine D</strong> (25-OH D ${bioValues['BIO_023']} ng/mL — intoxication au-delà de 150)${vitD.length ? `<br><em>Imputabilité iatrogène détectée :</em> <b>${escapeHtml(vitD.join(', ').toUpperCase())}</b>` : ''}
            <br><small>Suspendre la supplémentation ; contrôler calcémie, phosphorémie et fonction rénale${hyperCa ? ' — hypercalcémie associée' : ''} (Endocrine Society, Holick 2011).</small></div>`, 'bio');
    }

    // --- SYND_025 : Carence en Vitamine D Sévère (< 10 ng/mL) ---
    if (bioValues['BIO_023'] > 0 && bioValues['BIO_023'] < 10) checkBioSyndrome('SYND_025', true);
    // Insuffisance en vitamine D (10-30 ng/mL) — alerte modérée
    else if (bioValues['BIO_023'] > 0 && bioValues['BIO_023'] < 30) {
        addAlert('alertes-bio', `<div class="alert alert-warning border-warning shadow-sm"><strong>⚠️ Insuffisance en Vitamine D</strong> (${bioValues['BIO_023']} ng/mL — seuil recommandé ≥ 30)
            <br><em>Conduite :</em> Supplémentation cholécalciférol 800-1000 UI/j ou charge mensuelle, supplémenter calcium si apports insuffisants.</div>`, 'bio');
    }

    // --- Hypoalbuminémie : ce que l'albumine dit, et ce qu'elle ne dit PAS ---
    // Le cadre GLIM ne retient pas l'albuminémie comme critère de dénutrition : elle
    // chute sous l'effet de l'inflammation, de l'hémodilution ou d'une fuite rénale ou
    // digestive, indépendamment des apports. La donner pour un marqueur nutritionnel
    // ferait poser un diagnostic que le chiffre ne porte pas — et détournerait de la
    // seule mesure utile, qui est de chercher la cause. Elle reste en revanche un
    // marqueur pronostique fort, et elle modifie la pharmacologie des médicaments
    // fortement liés (cf. SUP_ALB_01).
    // UN SEUL encart, et il contredisait le second. `SYND_033` (« Dénutrition /
    // Hypoalbuminémie ») sortait juste en dessous, sur le MÊME chiffre, avec la lecture
    // que ce bloc-ci vient précisément d'écarter : « Évaluation nutritionnelle (MNA),
    // compléments nutritionnels oraux ». Le lecteur recevait donc, à trois lignes
    // d'intervalle, « l'albumine n'est pas un critère de dénutrition » puis un
    // diagnostic de dénutrition posé sur l'albumine. Même remède que pour l'anémie :
    // le syndrome est CALCULÉ sans être rendu, et sa seule part propre — l'imputabilité
    // iatrogène (corticoïdes, chimiothérapies, régimes inappropriés) — est reprise ici.
    {
        const alb = bioValues['BIO_035'];
        if (alb > 0 && alb < 35) {
            const severe = alb < 30;
            const sy = checkBioSyndrome('SYND_033', true, { rendre: false }) || {};
            const imput = (sy.causes && sy.causes.length)
                ? `<br><em>Imputabilité iatrogène détectée :</em> <b>${escapeHtml(sy.causes.join(', ').toUpperCase())}</b>`
                : '';
            // La GRADATION de SYND_033 est conservée, c'est son CONTENU qui était faux :
            // sous 30 g/L, l'encart reste rouge. La fusion des deux cartes ne doit pas
            // servir de prétexte à baisser l'alarme — mesuré sur `cov_SUP_ALB_01`
            // (albuminémie 26 g/L), qui avait perdu sa carte rouge et, avec elle, son
            // bandeau de synthèse. Entre 30 et 35 g/L, en revanche, la lecture juste est
            // informative : la seule carte orange qu'il y avait là était celle qui
            // portait le diagnostic nutritionnel écarté.
            addAlert('alertes-bio', `<div class="alert alert-${severe ? 'danger alert-stopp' : 'light border'} shadow-sm"><strong>${severe ? '🚨' : 'ℹ️'} Albuminémie basse (${alb} g/L${severe ? ' — hypoalbuminémie sévère' : ' — norme ≥ 35'})</strong>${imput}
                <br><small><em>Ce que cela signifie :</em> l'albuminémie est un marqueur d'<b>inflammation</b> et de <b>pronostic</b>, et non un critère de dénutrition — le cadre GLIM ne la retient pas pour ce diagnostic. Elle baisse avec l'inflammation, l'hémodilution, une fuite rénale ou digestive, indépendamment des apports alimentaires. <em>Conduite :</em> chercher la cause (syndrome inflammatoire, protéinurie, hépatopathie, entéropathie exsudative) et poser le diagnostic nutritionnel sur ses propres critères — perte de poids, indice de masse corporelle, masse musculaire.${severe ? ' Sous 30 g/L, penser aussi à la fraction libre des médicaments fortement liés aux protéines.' : ''}</small></div>`, 'bio');
        }
    }

    // --- SYND_026 : Carence en Folates / B9 (< 7 nmol/L) ---
    if (bioValues['BIO_022'] > 0 && bioValues['BIO_022'] < 7) checkBioSyndrome('SYND_026', true);

    // --- SYND_027 : Surdosage AVK / INR Suprathérapeutique (INR > 4) ---
    if (bioValues['BIO_030'] > 4.0) checkBioSyndrome('SYND_027', true);

    // --- SYND_028 : Lithiémie — graduée sujet âgé (cible 0.4-0.8 / vigilance > 0.8 / toxique > 1.2 / sévère > 1.5) ---
    {
        const li = bioValues['BIO_029'];
        if (li > 0.8) {
            const severe = li > 1.2;
            const grade = li > 2.0 ? 'sévère (> 2.0 — toxicité, néphrotoxicité)' : li > 1.5 ? 'surdosage (1.5-2.0)' : li > 1.2 ? 'toxique sujet âgé (> 1.2)' : 'vigilance (> 0.8 — limite haute sujet âgé)';
            checkBioSyndrome('SYND_028', true, { severe, labelOverride: `Lithiémie ${grade} — ${li} mEq/L`,
                bilan: `<br><em>Piège d'interprétation :</em> lithiémie interprétable seulement 12 h après la dernière prise ; un prélèvement sur tube hépariné au lithium la fausse vers le haut — une valeur inattendue se recontrôle sur tube sec avant de traiter une intoxication.` });
        }
    }

    // --- SYND_029 : NT-proBNP au-dessus du seuil d'âge ---
    // Un NT-proBNP élevé n'est PAS à lui seul une décompensation cardiaque : chez le
    // sujet âgé il monte aussi avec l'insuffisance rénale, la FA, l'anémie, l'embolie
    // pulmonaire ou le sepsis, et le seuil d'exclusion de l'ESC est bien plus bas que
    // le seuil d'inclusion. Sans insuffisance cardiaque codée, on annonce donc une
    // élévation à interpréter — pas un diagnostic — et on ne propose pas un plan de
    // décompensation (titration de diurétique) fondé sur une hypothèse.
    {
        let bnp = bioValues['BIO_028'];
        if (bnp > 0) {
            let seuilBnp = patientAge > 75 ? 1800 : (patientAge > 50 ? 900 : 450);
            if (bnp > seuilBnp) {
                const icConnue = activeComorbs.some(c => ['PAT_002', 'PAT_003'].includes(c));
                if (icConnue) {
                    checkBioSyndrome('SYND_029', true);
                } else {
                    const dfgB = bioValues['BIO_004'];
                    const differentiel = [];
                    if (dfgB > 0 && dfgB < 60) differentiel.push(`insuffisance rénale (DFG ${dfgB} ml/min — le NT-proBNP s'élève par défaut d'élimination)`);
                    if (activeComorbs.includes('PAT_006')) differentiel.push('fibrillation auriculaire');
                    if (bioValues['BIO_009'] > 0 && bioValues['BIO_009'] < 11) differentiel.push(`anémie (Hb ${bioValues['BIO_009']} g/dL)`);
                    const diffStr = differentiel.length
                        ? `<br><em>Facteurs confondants présents chez ce patient :</em> ${differentiel.join(', ')}.`
                        : '';
                    addAlert('alertes-bio', `<div class="alert alert-warning border-warning shadow-sm"><strong>⚠️ NT-proBNP élevé (${bnp} pg/mL) — pas d'insuffisance cardiaque renseignée</strong>${diffStr}
                        <br><small><em>Interprétation :</em> au-delà du seuil d'âge (&gt; ${seuilBnp} pg/mL après ${patientAge > 75 ? '75' : patientAge > 50 ? '50' : '50'} ans), mais un NT-proBNP élevé n'affirme pas à lui seul une décompensation cardiaque chez le sujet âgé (insuffisance rénale, FA, anémie, embolie pulmonaire, sepsis, âge). <em>Conduite :</em> confronter à la clinique (dyspnée, œdèmes, prise de poids, crépitants), échocardiographie si le diagnostic d'insuffisance cardiaque n'a jamais été porté. Ne pas instaurer ni titrer un diurétique sur le seul chiffre.</small></div>`, 'bio');
                }
            }
        }
    }

    // --- SYND_030 : Dyslipidémie / Hypertriglycéridémie Sévère ---
    // Le seuil de SYND_030 est écrit en mmol/L (« TG > 5.6 mmol/L », ESC/EAS 2019 — soit
    // 500 mg/dL) ; le champ est saisi en g/L. Comparer 5.6 au champ brut déclenchait à
    // 5.6 g/L, soit 6.3 mmol/L. Conversion : 1 mmol/L de triglycérides = 0.8854 g/L
    // (trioléine, 885.4 g/mol — même facteur que l'import PDF).
    if (bioValues['BIO_027_TG'] / 0.8854 > 5.6) checkBioSyndrome('SYND_030', true);

    // --- SYND_031 : Cholestase Biologique (GGT > 3N ou PAL > 2N) ---
    if ((bioValues['BIO_015'] > 150 || bioValues['BIO_016'] > 135)) checkBioSyndrome('SYND_031', true);

    // --- SYND_032 : Ictère / Hyperbilirubinémie — gradué (ictère 35-50 / cholestase 50-100 / sévère > 100) ---
    {
        const bili = bioValues['BIO_017'];
        if (bili > 35) {
            const severe = bili > 100;
            const grade = bili > 200 ? 'sévère (> 200 — risque encéphalopathie si cirrhose)' : bili > 100 ? 'marquée (100-200)' : bili > 50 ? 'cholestase clinique (50-100)' : 'ictère débutant (35-50)';
            checkBioSyndrome('SYND_032', true, { severe, labelOverride: `Hyperbilirubinémie ${grade} — ${bili} µmol/L` });
        }
    }

    // --- SYND_033 : traité PLUS HAUT, dans l'encart unique « Albuminémie basse ». ---
    // Ce bloc rendait une SECONDE carte sur le même chiffre, et elle disait l'inverse
    // de la première : « Hypoalbuminémie modérée / Dénutrition — évaluation
    // nutritionnelle (MNA), compléments nutritionnels oraux ». Or le cadre GLIM ne
    // retient pas l'albuminémie comme critère de dénutrition (cf. la section dédiée de
    // CLAUDE.md) : c'est exactement la lecture que l'encart d'au-dessus écarte. Ne pas
    // rétablir un rendu ici — l'imputabilité iatrogène du syndrome y est déjà reprise.

    // --- SYND_034 : Pancréatite Aiguë Biologique (Lipase > 3N = 180 UI/L) ---
    if (bioValues['BIO_036'] > 180) checkBioSyndrome('SYND_034', true);

    // --- SYND_035 : Suspicion MTEV / Embolie Pulmonaire (D-Dimères > 500 µg/L, seuil ajusté âge) ---
    {
        let ddim = bioValues['BIO_033'];
        let seuilDdim = patientAge > 50 ? patientAge * 10 : 500;
        if (ddim > seuilDdim) checkBioSyndrome('SYND_035', true);
    }

    // --- SYND_036 : Troponine hs — les seuils dépendent du RÉACTIF ---
    // Les anciens seuils mêlaient deux dosages : 99e percentile hs-cTnI (Abbott Architect,
    // F 16 / H 34 ng/L) et « rule-in » de l'algorithme ESC 0h/1h pour la hs-cTnT (Roche, 52).
    // Réactif déclaré (`bioTropoReactif`) :
    //   hs-cTnI Abbott : 99e percentile F 16 / H 34 ng/L ; rule-in ESC 0h/1h ≥ 64 ng/L ;
    //   hs-cTnT Roche  : 99e percentile 14 ng/L ;          rule-in ESC 0h/1h ≥ 52 ng/L.
    // Non déclaré : on signale au-delà du plus bas des 99e percentiles (14 ng/L) sans graduer
    // de « rule-in », et on demande le réactif — un seuil d'un autre dosage serait faux.
    {
        const tn = bioValues['BIO_034'];
        const reactif = (document.getElementById('bioTropoReactif') || {}).value || '';
        const R = reactif === 'cTnI' ? { nom: 'hs-cTnI', p99: sexe === 'F' ? 16 : 34, ruleIn: 64 }
            : reactif === 'cTnT' ? { nom: 'hs-cTnT', p99: 14, ruleIn: 52 }
            : { nom: '', p99: 14, ruleIn: null };
        if (tn > R.p99) {
            const severe = R.ruleIn != null && tn >= R.ruleIn;
            const grade = !R.nom
                ? `> 14 ng/L (réactif non précisé : préciser hs-cTnI ou hs-cTnT pour interpréter)`
                : severe ? `${R.nom} ≥ ${R.ruleIn} ng/L (rule-in ESC 0h/1h)`
                : `${R.nom} > 99e percentile (${R.p99} ng/L)`;
            const dfgT = bioValues['BIO_004'];
            checkBioSyndrome('SYND_036', true, { severe, labelOverride: `Troponine ${grade} — ${tn} ng/L`,
                bilan: (dfgT > 0 && dfgT < 30) ? `<br><em>Piège d'interprétation :</em> insuffisance rénale (DFG ${dfgT}) — une élévation chronique est fréquente, un dosage isolé est peu spécifique : juger sur la cinétique de deux dosages (ESC 2023, syndromes coronariens aigus).` : '' });
        }
    }

    // --- SYND_037 : Pancytopénie (Hb < 10 + Plaq < 100 + GB < 2) ---
    if (bioValues['BIO_009'] > 0 && bioValues['BIO_009'] < 10 && bioValues['BIO_010'] > 0 && bioValues['BIO_010'] < 100 && bioValues['BIO_011'] > 0 && bioValues['BIO_011'] < 2) {
        checkBioSyndrome('SYND_037', true);
    }

    // --- SYND_038 : Hyperlactatémie / Acidose Lactique (Lactates > 2 mmol/L) ---
    if (bioValues['BIO_037'] > 2) checkBioSyndrome('SYND_038', true);

    // --- SYND_040 : Désordre Phospho-Calcique IRC (Phosphore > 1.45 + DFG < 45) ---
    if (bioValues['BIO_048'] > 1.45 && bioValues['BIO_004'] > 0 && bioValues['BIO_004'] < 45) checkBioSyndrome('SYND_040', true);

    // --- Hypophosphatémie — graduée (légère 0,65-0,80 / modérée 0,32-0,65 / sévère < 0,32 mmol/L,
    //     Manuel MSD « Hypophosphatémie ») ---
    // Chez le sujet âgé, la cause à ne pas manquer est le SYNDROME DE RENUTRITION : le
    // patient dénutri que l'on réalimente (orale, entérale, parentérale) consomme son phosphore
    // au moment où l'insuline repart (NICE CG32). L'imputabilité ne cite que des molécules
    // vérifiables à l'ordonnance : sels d'aluminium (chélation digestive) et diurétiques.
    {
        const p = bioValues['BIO_048'];
        if (p > 0 && p < 0.80) {
            const grade = p < 0.32 ? 'sévère' : p < 0.65 ? 'modérée' : 'légère';
            const cls = p < 0.32 ? 'alert-danger' : p < 0.65 ? 'alert-warning' : 'alert-info';
            const imput = [];
            if (patientHasMedClass('phosphate d\'aluminium') || patientHasMedClass('sucralfate')) imput.push('sel d\'aluminium (chélation digestive du phosphore)');
            if (patientHasMedClass('diuretique')) imput.push('diurétique');
            const conduite = p < 0.32
                ? 'Risque de faiblesse musculaire, d\'insuffisance respiratoire, de rhabdomyolyse et de troubles du rythme : supplémentation intraveineuse sous surveillance, contrôle du calcium, du potassium et du magnésium.'
                : p < 0.65
                    ? 'Supplémentation orale en phosphore ; contrôle à quelques jours avec potassium et magnésium.'
                    : 'Contrôle ; rechercher une carence d\'apport.';
            addAlert('alertes-bio', `<div class="alert ${cls} shadow-sm"><strong>${p < 0.32 ? '🚨' : '⚠️'} Hypophosphatémie ${grade} — P ${p} mmol/L</strong>`
                + `<br><em>À éliminer d'abord :</em> un syndrome de renutrition (patient dénutri réalimenté — surveiller phosphore, potassium et magnésium les premiers jours).`
                + (imput.length ? `<br><em>Imputabilité iatrogène :</em> <b>${escapeHtml(imput.join(', '))}</b>` : '')
                + `<br><em>Autres causes à rechercher :</em> alcool, alcalose respiratoire, carence en vitamine D, hyperparathyroïdie, correction d'une hyperglycémie par l'insuline`
                // Kaliémie et magnésémie baissent avec le phosphore (renutrition, alcool) : on
                // les demande, et l'ECG dès que le trouble n'est plus léger ou qu'un autre ion manque.
                + _bilanAssocie([['BIO_001', 'kaliémie'], ['BIO_006', 'magnésémie'], ['BIO_005', 'calcémie']],
                    (p < 0.65 || _bas('BIO_001') || _bas('BIO_006')) ? 'ECG' : '')
                + `<br><em>Conduite :</em> ${conduite}</div>`, 'bio');
        }
    }

    // --- SYND_041 : Neutropénie Fébrile sous Chimiothérapie (PNN < 1.0 + T > 38.3°C) ---
    if (bioValues['BIO_012'] > 0 && bioValues['BIO_012'] < 1.0 && bioValues['BIO_TEMP'] > 38.3) checkBioSyndrome('SYND_041', true);

    // --- SYND_042 : Hypernatrémie — graduée (modérée 145-150 / sévère 150-160 / critique > 160) ---
    {
        const na = bioValues['BIO_002'];
        if (na > 145) {
            const severe = na > 155;
            const grade = na > 160 ? 'critique (> 160 — encéphalopathie/coma)' : na > 155 ? 'sévère (155-160)' : na > 150 ? 'modérée (150-155)' : 'légère (145-150)';
            checkBioSyndrome('SYND_042', true, { severe, labelOverride: `Hypernatrémie ${grade} — Na ${na} mmol/L` });
        }
    }

    // --- Digoxinémie (BIO_044) — fenêtre thérapeutique étroite (ESC 2021 IC, sujet âgé) ---
    // Cible 0.5-0.9 ng/mL chez l'âgé ; > 1.2 = surdosage probable ; > 2.0 = toxicité.
    {
        const dig = bioValues['BIO_044'];
        if (dig > 0.9) {
            const severe = dig > 1.2;
            const grade = dig > 2.0 ? 'toxique (> 2.0)' : dig > 1.2 ? 'surdosage (1.2-2.0)' : 'limite haute sujet âgé (> 0.9)';
            const cls = dig > 1.2 ? 'danger' : 'warning border-warning';
            const icon = dig > 1.2 ? '🚨' : '⚠️';
            const digCauses = [];
            ['amiodarone', 'verapamil', 'spironolactone', 'macrolide', 'itraconazole', 'quinidine', 'propafenone'].forEach(d => { if (patientHasMedClass(d)) digCauses.push(d); });
            const digImput = digCauses.length > 0 ? `<br><em>Interactions augmentant la digoxinémie :</em> <b>${digCauses.join(', ').toUpperCase()}</b>` : '';
            const irc = bioValues['BIO_004'] > 0 && bioValues['BIO_004'] < 50 ? `<br><em>Facteur de risque :</em> IRC (DFG ${bioValues['BIO_004']} ml/min) — accumulation rénale.` : '';
            addAlert('alertes-bio', `<div class="alert alert-${cls} shadow-sm"><strong>${icon} Digoxinémie ${grade} — ${dig} ng/mL</strong>${digImput}${irc}
                <br><em>Cible ESC 2021 sujet âgé :</em> 0.5-0.9 ng/mL. <em>Piège :</em> la valeur n'est interprétable qu'à l'équilibre et prélevée au moins 8 h après la dernière prise (RCP) — un prélèvement plus précoce la surestime.
                <br><em>Conduite :</em> ${dig > 1.2 ? 'Arrêt transitoire digoxine, ECG (BAV, arythmie), contrôler K+/Mg, doser à 24-48h. Fab anti-digoxine si toxicité menaçante.' : 'Réduire dose de 25 %, contrôler digoxinémie à 1 semaine, surveiller fonction rénale et K+.'}</div>`, 'bio');
        }
    }

    // Une seule fonction d'affichage pour les deux lots de pièges : carte informative,
    // gravité fixe par nature (un piège dit comment lire, il ne gradue rien).
    const _piegeBio = (titre, texte) => addAlert('alertes-bio', `<div class="alert alert-info shadow-sm"><strong>🔎 ${titre}</strong><br><small>${texte}</small></div>`, 'bio');
    // =====================================================================
    // PIÈGES D'INTERPRÉTATION — un chiffre juste peut être mal lu.
    // Chaque piège ne sort que si le dossier le réunit (valeur ET circonstance), en carte
    // informative : il ne change aucune gravité, il dit comment lire. Le titre porte le
    // message entier, puisque le rapport PDF ne garde que le titre d'une carte informative.
    // =====================================================================
    {
        const piege = _piegeBio;
        const v = id => bioValues[id];
        const hbP = v('BIO_009'), ferP = v('BIO_020'), cstP = v('BIO_047'), dfgP = v('BIO_004');
        const seuilHbP = sexe === 'M' ? 13 : 12;
        const ase = medsImputables(['epoetine']);

        // HbA1c : elle mesure la glycation sur la durée de vie des hématies. Tout ce qui
        // allonge cette durée la surestime, tout ce qui la raccourcit la sous-estime.
        const a1c = v('BIO_026');
        if (a1c > 0) {
            const ferriprive = _ctxMartial.retenue;
            const raisons = [];
            if (ase.length) raisons.push(`agent stimulant l'érythropoïèse (${ase.join(', ')})`);
            if (dfgP > 0 && dfgP < 30) raisons.push(`insuffisance rénale (DFG ${dfgP})`);
            if (hbP > 0 && hbP < seuilHbP && !ferriprive) raisons.push(`anémie (Hb ${hbP} g/dL)`);
            if (ferriprive) {
                piege(`HbA1c ${a1c} % possiblement surestimée par la carence martiale`,
                    "La carence en fer allonge la durée de vie des hématies et élève l'HbA1c sans hyperglycémie : ne pas intensifier le traitement sur ce seul chiffre ; s'appuyer sur les glycémies, et ne relire l'HbA1c qu'après correction de la carence — la normalisation des indices érythrocytaires peut prendre jusqu'à 6 mois (English, Diabetologia 2015).");
            } else if (raisons.length) {
                piege(`HbA1c ${a1c} % peu fiable : ${raisons.join(', ')}`,
                    "Un renouvellement accéléré ou perturbé des hématies fausse l'HbA1c, le plus souvent vers le bas — c'est alors l'hypoglycémie qu'elle masque. Juger l'équilibre sur les glycémies capillaires, la mesure continue du glucose ou la fructosamine (ADA, Standards of Care ; English, Diabetologia 2015).");
            }
        }

        // Hyponatrémie de translocation : le glucose attire l'eau hors des cellules.
        const naP = v('BIO_002'), glyP = v('BIO_025');
        if (naP > 0 && naP < 135 && glyP > 11) {
            const naCorr = Math.round((naP + 2.4 * (glyP - 5.6) / 5.6) * 10) / 10;
            piege(`Natrémie à corriger pour la glycémie : ≈ ${naCorr} mmol/L`,
                `Glycémie ${glyP} mmol/L : la natrémie baisse d'environ 2,4 mmol/L par 5,6 mmol/L de glucose au-dessus de la normale (Hillier, Am J Med 1999 ; le facteur classique de 1,6 la sous-corrige). Une hyponatrémie qui disparaît après correction ne relève pas d'un bilan d'hyponatrémie.`);
        }

        // Pseudo-hyperkaliémie : le potassium sort des plaquettes ou des leucocytes dans le tube.
        const kP = v('BIO_001'), plqP = v('BIO_010'), gbP = v('BIO_011');
        if (kP > 5.0 && (plqP > 500 || gbP > 100)) {
            piege(`Hyperkaliémie à recontrôler : pseudo-hyperkaliémie possible (${plqP > 500 ? `plaquettes ${plqP} G/L` : `leucocytes ${gbP} G/L`})`,
                "Une thrombocytose ou une hyperleucocytose marquées libèrent du potassium pendant la coagulation du prélèvement. Avant de traiter un patient sans signe ECG, recontrôler sur plasma (tube hépariné) ou sang total, sans garrot prolongé (Šálek, Biochem Med 2018).");
        }

        // D-dimères : le seuil s'ajuste à l'âge après 50 ans (âge × 10 µg/L FEU).
        const ddP = v('BIO_033');
        if (ddP > 500 && patientAge >= 50 && ddP <= patientAge * 10) {
            piege(`D-dimères ${ddP} µg/L sous le seuil ajusté à l'âge (${patientAge * 10} µg/L)`,
                "Au-delà de 50 ans, le seuil d'exclusion de l'embolie pulmonaire est l'âge × 10 µg/L (ADJUST-PE, Righini, JAMA 2014) — valable seulement si la probabilité clinique n'est pas forte, et pour un dosage dont le seuil standard est 500 µg/L FEU.");
        }

        // TSH : elle monte avec l'âge, et une maladie aiguë la dérègle.
        const tshP = v('BIO_019'), t4P = v('BIO_T4');
        const traiteThyro = medsImputables(['levothyroxine', 'liothyronine', 'carbimazole', 'thiamazole', 'propylthiouracile']).length > 0;
        const p975 = patientAge >= 80 ? 7.5 : patientAge >= 70 ? 5.9 : null;
        const aigu = v('BIO_024') > 100 || v('BIO_032') > 2;
        if (tshP > 0 && aigu && (tshP > 4 || tshP < 0.4)) {
            piege(`TSH ${tshP} mUI/L dosée pendant une maladie aiguë : à recontrôler après guérison`,
                "Une infection ou une inflammation sévère perturbent TSH et hormones thyroïdiennes sans maladie de la thyroïde (syndrome de maladie non thyroïdienne). Ne pas instaurer ni modifier un traitement sur ce dosage ; le refaire à distance (AACE/ATA).");
        } else if (tshP > 4 && p975 && tshP <= p975 && !traiteThyro && !(t4P > 0 && t4P < 12)) {
            piege(`TSH ${tshP} mUI/L dans les valeurs observées à ${patientAge} ans`,
                `Chez les sujets de ${patientAge >= 80 ? '80 ans et plus' : '70 à 79 ans'} indemnes de maladie thyroïdienne, le 97,5ᵉ percentile de la TSH est ${String(p975).replace('.', ',')} mUI/L (NHANES III, Surks, JCEM 2007) : une TSH modérément élevée isolée, T4L normale, n'est pas en soi une hypothyroïdie infraclinique. Recontrôler avant de conclure.`);
        }

        // Créatinine et masse musculaire : peu de muscle, peu de créatinine, DFG surestimé.
        const imcP = getVal('patientBmi');
        if (v('BIO_003') > 0 && patientAge >= 70 && imcP > 0 && imcP < 22) {
            piege(`DFG estimé possiblement surestimé : IMC ${imcP}, faible masse musculaire probable`,
                "La créatinine dépend de la masse musculaire : chez le sujet âgé maigre ou sarcopénique, elle reste basse et l'estimation du DFG est trop favorable — d'où des posologies trop fortes. Doser la cystatine C et utiliser l'équation créatinine-cystatine (KDIGO 2024). Seuil d'IMC : critère GLIM du sujet de 70 ans et plus.");
        }

        // Hémoconcentration : une déshydratation masque une anémie ou une hypoalbuminémie.
        const ureeP = v('BIO_007'), creatP = v('BIO_003');
        // Rapport urée/créatinine très élevé AVEC anémie : c'est l'hémorragie digestive haute
        // qu'il faut évoquer (lot 2), pas une Hb faussement haute — on ne dit pas les deux.
        const ratioP = (ureeP > 0 && creatP > 0) ? (ureeP * 1000) / creatP : 0;
        const saignementProbable = ratioP > 121 && hbP > 0 && hbP < seuilHbP;
        const deshydrate = naP > 145 || (ratioP > 100 && !saignementProbable);
        if (deshydrate && (hbP > 0 || v('BIO_035') > 0)) {
            piege("Hémoglobine et albumine à relire après réhydratation (hémoconcentration probable)",
                `${naP > 145 ? `Natrémie ${naP} mmol/L` : 'Rapport urée/créatinine élevé'} : la contraction du volume plasmatique élève l'hémoglobine et l'albumine. Une anémie ou une hypoalbuminémie peuvent n'apparaître qu'une fois le patient réhydraté.`);
        }
    }

    // =====================================================================
    // PIÈGES D'INTERPRÉTATION (lot 2) et PRÉSENTATIONS ATYPIQUES du sujet âgé.
    // Même doctrine que le lot 1 : valeur ET circonstance réunies, carte informative,
    // titre autoportant. Une présentation atypique s'arme sur un CONTEXTE déclaré
    // (confusion, chutes, troubles cognitifs légers) — jamais sur l'âge seul.
    // =====================================================================
    {
        const piege = _piegeBio;
        const v = id => bioValues[id];
        const haut = id => { const x = v(id); const a = x > 0 && typeof bioAnormal === 'function' ? bioAnormal(id, x, sexe) : null; return !!(a && a.sens === 'haut'); };
        const normal = id => { const x = v(id); return x > 0 && typeof bioAnormal === 'function' && !bioAnormal(id, x, sexe); };
        const ctx = c => ctxClinique.includes(c);
        const creat = v('BIO_003'), uree = v('BIO_007'), hb = v('BIO_009');

        // Créatinine qui monte sans que le DFG baisse : sécrétion tubulaire bloquée.
        const secretion = medsImputables(['trimethoprime', 'cotrimoxazole', 'cimetidine', 'cobicistat', 'ritonavir']);
        if (creat > 0 && secretion.length) {
            piege(`Créatinine possiblement majorée sans baisse du DFG réel (${secretion.join(', ')})`,
                "Ces molécules bloquent la sécrétion tubulaire de la créatinine (transporteurs OCT2/MATE) : la créatinine monte et le DFG estimé baisse alors que la filtration est inchangée, de façon réversible à l'arrêt. Ne pas conclure à une insuffisance rénale aiguë sur ce seul chiffre ; l'urée, la diurèse et la cystatine C aident à trancher (Lepist, Kidney Int 2014 ; German, J Acquir Immune Defic Syndr 2012).");
        }
        const fibrate = medsImputables(['fenofibrate']);
        if (creat > 0 && fibrate.length) {
            piege("Créatinine majorée de façon réversible par le fénofibrate",
                "Dans l'étude FIELD, la créatinine a augmenté d'environ 10 µmol/L sous fénofibrate et s'est normalisée à l'arrêt : ce n'est pas une néphrotoxicité. Un DFG estimé abaissé sous fénofibrate surestime l'atteinte rénale (Davis, Diabetologia 2011).");
        }

        // Pseudothrombopénie à l'EDTA : agrégats in vitro.
        const plq = v('BIO_010');
        if (plq > 0 && plq < 100 && !(hb > 0 && hb < 10) && !(v('BIO_011') > 0 && v('BIO_011') < 2)) {
            piege(`Thrombopénie isolée (${plq} G/L) : écarter une pseudothrombopénie avant toute décision`,
                "Les anticorps dépendants de l'EDTA agrègent les plaquettes dans le tube et l'automate les compte trop bas (environ 0,1 % des patients). Avant d'arrêter un anticoagulant ou un antiagrégant, demander la recherche d'agrégats sur frottis et un recomptage sur tube citraté.");
        }

        // Leucocytose sous corticoïdes : démargination des neutrophiles.
        const cortico = medsImputables(['corticoide']);
        if (v('BIO_011') > 10 && cortico.length) {
            piege(`Leucocytose sous corticoïde (${cortico.join(', ')}) : pas forcément une infection`,
                "Les corticoïdes élèvent les neutrophiles dès le premier jour et pendant tout le traitement, même à faible dose. Une déviation à gauche (plus de 6 % de formes jeunes) oriente plutôt vers une infection (Shoenfeld, Am J Med 1981).");
        }

        // Phosphatases alcalines : foie ou os.
        // Avec une hypercalcémie, l'association « hypercalcémie + PAL osseuses » le dit déjà.
        // Avec une hypercalcémie ou une carence profonde en vitamine D, une association le dit déjà.
        if (haut('BIO_016') && normal('BIO_015') && !(caEval > 2.65) && !(v('BIO_023') > 0 && v('BIO_023') < 12)) {
            piege(`Phosphatases alcalines élevées (${v('BIO_016')} UI/L) avec GGT normale : origine osseuse probable`,
                "La GGT est spécifique du foie : normale, elle oriente une élévation des PAL vers l'os (fracture en consolidation, maladie de Paget, métastases osseuses, ostéomalacie et carence en vitamine D) plutôt que vers une cholestase (ACG, Kwo 2017).");
        }

        // ASAT d'origine musculaire.
        if (haut('BIO_013') && haut('BIO_018') && !(v('BIO_014') > v('BIO_013'))) {
            piege("ASAT élevées avec CPK élevées : origine musculaire possible",
                "L'ASAT n'est pas spécifique du foie (muscle, hématies) ; l'ALAT l'est davantage. Une ASAT prédominante avec des CPK élevées après une chute, un effort ou sous statine évoque le muscle plutôt qu'une hépatopathie (ACG, Kwo 2017).");
        }

        // Rapport urée/créatinine élevé et anémie : hémorragie digestive haute.
        const ratioUC = (uree > 0 && creat > 0) ? (uree * 1000) / creat : 0;
        if (ratioUC > 121 && hb > 0 && hb < (sexe === 'M' ? 13 : 12)) {
            const antithrombo = medsImputables(['anticoagulant', 'antiagregant', 'ains']);
            piege("Urée disproportionnée à la créatinine avec anémie : penser à une hémorragie digestive haute",
                `Le sang digéré est une charge protéique : un rapport urée/créatinine élevé (équivalent d'un rapport BUN/créatinine > 30) multiplie par 7,5 la probabilité d'une hémorragie digestive haute (Srygley, JAMA 2012)${antithrombo.length ? ` — sous ${antithrombo.join(', ')}` : ''}. Rechercher un méléna ; la déshydratation donne le même rapport sans anémie.`);
        }

        // Hyperferritinémie sans surcharge.
        const fer = v('BIO_020'), cst = v('BIO_047');
        if (haut('BIO_020') && cst > 0 && cst < 45) {
            piege(`Ferritine élevée (${fer} µg/L) avec saturation de la transferrine à ${cst} % : pas de surcharge en fer`,
                "La surcharge se lit sur la saturation de la transferrine (> 45 %), pas sur la ferritine seule (EASL, hémochromatose 2022). Une ferritine haute avec une saturation normale relève le plus souvent de l'inflammation, de l'alcool, d'un syndrome métabolique ou d'une cytolyse.");
        }

        // Procalcitonine et insuffisance rénale.
        const pct = v('BIO_032'), dfg = v('BIO_004');
        if (pct > 0.5 && pct < 2 && dfg > 0 && dfg < 30) {
            piege(`Procalcitonine ${pct} ng/mL peu spécifique en insuffisance rénale avancée`,
                "En dialyse, jusqu'à 44 % des patients sans infection bactérienne ont une procalcitonine entre 0,6 et 1,5 ng/mL ; les seuils proposés varient de 0,5 à 15 ng/mL (revue systématique, 2022). Juger sur la clinique et la cinétique plutôt que sur une valeur isolée.");
        }

        // NT-proBNP et obésité.
        const bnp = v('BIO_028'), imc = getVal('patientBmi');
        if (bnp > 0 && imc >= 30) {
            const red = imc >= 40 ? 40 : imc >= 35 ? 30 : 25;
            piege(`NT-proBNP ${bnp} pg/mL à lire avec l'obésité (IMC ${imc}) : seuils d'exclusion abaissés de ${red} %`,
                "L'obésité abaisse les peptides natriurétiques : un NT-proBNP « normal » exclut moins bien l'insuffisance cardiaque. La Heart Failure Association de l'ESC propose d'abaisser les seuils de 25, 30 et 40 % pour un IMC de 30-34,9, 35-39,9 et ≥ 40.");
        }

        // T4 libre et héparine : lipolyse in vitro.
        const heparine = medsImputables(['heparine']);
        if (v('BIO_T4') > 22 && heparine.length) {
            piege(`T4 libre élevée sous héparine (${heparine.join(', ')}) : artefact possible`,
                "L'héparine libère une lipase qui produit, dans le tube, des acides gras libres déplaçant la T4 de ses protéines de liaison : la T4 libre mesurée est faussement élevée, surtout si les triglycérides sont hauts et le dosage différé (Jaume, Thyroid 1996). Contrôler à distance de l'injection avant de conclure à une hyperthyroïdie.");
        }

        // TSH abaissée par les corticoïdes.
        if (v('BIO_019') > 0 && v('BIO_019') < 0.4 && cortico.length && !(v('BIO_T4') > 22) && !(v('BIO_T3') > 6.8)) {
            piege(`TSH basse sous corticoïde (${cortico.join(', ')}) avec T4L non élevée : effet médicamenteux probable`,
                "Glucocorticoïdes, agonistes dopaminergiques et analogues de la somatostatine freinent la sécrétion de TSH sans hyperthyroïdie ni hypothyroïdie centrale cliniquement significative (Haugen, Best Pract Res Clin Endocrinol Metab 2009). Ne pas traiter le chiffre ; recontrôler après la corticothérapie.");
        }

        // Température : la fièvre du sujet âgé commence plus bas, et peut manquer.
        const t = v('BIO_TEMP'), crp = v('BIO_024');
        if (t >= 37.8 && t < 38) {
            piege(`Température ${t} °C : c'est une fièvre chez le sujet âgé`,
                "Définition gériatrique (IDSA, High 2009) : une mesure orale > 37,8 °C, des mesures répétées > 37,2 °C (orale) ou > 37,5 °C (rectale), ou une hausse de plus de 1,1 °C par rapport à la température habituelle. La température de base baisse avec l'âge et la fragilité.");
        } else if (t > 0 && t < 37.8 && (crp > 50 || pct >= 0.5)) {
            piege("Syndrome inflammatoire sans fièvre : une infection reste possible",
                `${crp > 50 ? `CRP ${crp} mg/L` : `Procalcitonine ${pct} ng/mL`} avec ${t} °C. Chez le sujet âgé, la fièvre manque ou reste modérée dans 20 à 30 % des infections sévères (Norman, Clin Infect Dis 2000) ; l'infection peut se révéler par une confusion, une chute ou un déclin fonctionnel.`);
        }

        // Présentation atypique : confusion aiguë.
        if (ctx('delirium')) {
            const params = [['BIO_002', 'natrémie'], ['BIO_005', 'calcémie'], ['BIO_025', 'glycémie'], ['BIO_003', 'créatinine'], ['BIO_009', 'hémoglobine'], ['BIO_024', 'CRP']];
            const manque = params.filter(([id]) => !(v(id) > 0)).map(([, l]) => l);
            const pistes = ['globe vésical', ctx('constipation_chronique') || medsImputables(['opioide']).length ? 'fécalome (constipation ou opioïde au dossier)' : 'fécalome', 'douleur non exprimée', 'infection sans fièvre', 'syndrome coronarien sans douleur', 'hypoxie'];
            piege(`Confusion aiguë : bilan de première intention${manque.length ? ` — manquent ${manque.join(', ')}` : ' complet'}`,
                `HAS 2009 : ionogramme, urée, créatinine, calcémie, glycémie capillaire, hémogramme, CRP, saturation en oxygène, bandelette urinaire et ECG ; le médicament est le premier suspect (introduction, changement de dose, sevrage). Causes souvent silencieuses : ${pistes.join(', ')}. Une bactériurie seule, sans signe urinaire ni fièvre, n'explique pas une confusion et ne se traite pas (IDSA, bactériurie asymptomatique 2019).`);
        }

        // Présentation atypique : troubles cognitifs légers déclarés.
        if (ctx('mci')) {
            const params = [['BIO_019', 'TSH'], ['BIO_021', 'vitamine B12'], ['BIO_005', 'calcémie'], ['BIO_002', 'natrémie'], ['BIO_025', 'glycémie'], ['BIO_009', 'hémoglobine']];
            const manque = params.filter(([id]) => !(v(id) > 0)).map(([, l]) => l);
            if (manque.length) {
                piege(`Troubles cognitifs : causes curables à écarter — manquent ${manque.join(', ')}`,
                    "Le bilan initial d'un trouble cognitif (HAS 2011) recherche ce qui se traite : hypothyroïdie, carence en B12 ou en folates, hypercalcémie, hyponatrémie, dysglycémie, anémie ; puis la dépression et les médicaments à charge anticholinergique.");
            }
        }
    }

    // =====================================================================
    // ASSOCIATIONS ÉVOCATRICES — plusieurs anomalies qui, RÉUNIES, désignent un
    // diagnostic qu'aucune n'évoque seule (CRAB du myélome, lyse tumorale, angiocholite,
    // syndrome malin des neuroleptiques, BRASH, triade de Hakim…). Table déclarée : chaque
    // entrée porte sa sévérité, et la couleur en découle (jamais un littéral). Une
    // association est une SUSPICION : « warning » au plus, le texte dit quoi faire.
    // =====================================================================
    {
        const v = id => bioValues[id];
        const dose = id => v(id) > 0;
        const borne = (id, sens) => { const x = v(id); const a = x > 0 && typeof bioAnormal === 'function' ? bioAnormal(id, x, sexe) : null; return !!(a && a.sens === sens); };
        const hautX = (id, k) => { const n = (typeof BIO_NORMES !== 'undefined') ? BIO_NORMES[id] : null; const h = n ? (n.haut != null ? n.haut : ((sexe === 'M' ? n.h : n.f) || {}).haut) : null; return h != null && v(id) > k * h; };
        const ctx = c => ctxClinique.includes(c);
        const comorb = (...ids) => ids.some(i => activeComorbs.includes(i));
        const ca = caEval, na = v('BIO_002'), k = v('BIO_001'), gly = v('BIO_025'), hb = v('BIO_009'), dfg = v('BIO_004');
        const anemie = hb > 0 && hb < (sexe === 'M' ? 13 : 12);
        const temp = v('BIO_TEMP');
        const ASSOCIATIONS_BIO = [
            {   id: 'crab', severite: 'warning',
                criteres: () => [ca > 2.75 && 'calcémie > 2,75', !comorb('PAT_029') && (v('BIO_003') > 177 || (dfg > 0 && dfg < 40)) && 'insuffisance rénale inexpliquée', (hb > 0 && hb < 10) && 'Hb inférieure à 10 g/dL'].filter(Boolean),
                quand(c) { return c.length >= 2; },
                titre: c => `Critères CRAB réunis (${c.join(', ')}) : rechercher un myélome`,
                texte: () => "Hypercalcémie, insuffisance rénale, anémie et lésions osseuses sont les atteintes d'organe du myélome (IMWG, Rajkumar, Lancet Oncol 2014). Électrophorèse et immunofixation des protéines sériques, dosage des chaînes légères libres ; non spécifiques isolément, elles le deviennent associées. Une insuffisance rénale chronique déclarée n'est pas comptée : avec l'anémie, elle s'explique d'abord par elle-même." },
            {   id: 'hpt', severite: 'info',
                quand() { return ca > 2.65 && dose('BIO_048') && v('BIO_048') < 0.80; },
                titre: () => "Hypercalcémie avec phosphore bas : hyperparathyroïdie primaire probable",
                texte: () => "La PTH fait baisser le phosphore par son effet phosphaturique. Doser la PTH en même temps qu'une calcémie : normale ou haute, elle signe une hyperparathyroïdie ; effondrée, elle oriente vers une cause tumorale (PTHrp) ou la vitamine D (5ᵉ atelier international, Bilezikian 2022 ; NICE NG132)." },
            {   id: 'lyse', severite: 'warning',
                criteres: () => [v('BIO_008') >= 476 && 'urate ≥ 476 µmol/L', k >= 6 && 'K ≥ 6', v('BIO_048') >= 1.45 && 'phosphore ≥ 1,45', (ca > 0 && ca <= 1.75) && 'calcémie ≤ 1,75'].filter(Boolean),
                quand(c) { return comorb('PAT_020') && c.length >= 2; },
                titre: c => `Lyse tumorale biologique possible (${c.join(', ')})`,
                texte: () => "Deux anomalies ou plus parmi urate, potassium, phosphore et calcium définissent la lyse tumorale biologique (Cairo-Bishop) dans les jours qui entourent un traitement anticancéreux. Hydratation, hypo-uricémiant, ECG et suivi rapproché de la créatinine ; l'insuffisance rénale chronique seule peut réunir hyperkaliémie et hyperphosphatémie." },
            {   id: 'angiocholite', severite: 'warning',
                quand() { const A = temp >= 38 || v('BIO_024') >= 10 || v('BIO_011') > 10; const B = v('BIO_017') >= 34 || hautX('BIO_016', 1.5) || hautX('BIO_015', 1.5); return A && B; },
                titre: () => "Inflammation et cholestase associées : suspicion d'angiocholite",
                texte: () => "Les critères de suspicion de Tokyo 2018 sont réunis (inflammation systémique + cholestase biologique). Chez le sujet âgé la douleur et la fièvre manquent souvent : imagerie des voies biliaires sans attendre." },
            {   id: 'smn', severite: 'warning',
                quand() { return temp > 38 && hautX('BIO_018', 4) && medsImputables(['antipsychotique', 'metoclopramide']).length > 0; },
                titre: () => `Fièvre, CPK élevées et ${medsImputables(['antipsychotique', 'metoclopramide']).join(', ')} : syndrome malin des neuroleptiques ?`,
                texte: () => "Fièvre > 38 °C et CPK ≥ 4 fois la normale sous antagoniste dopaminergique font partie des critères du consensus international (Gurrera, J Clin Psychiatry 2011), avec rigidité et trouble de la conscience. Urgence : arrêt de l'antagoniste dopaminergique, réhydratation, surveillance rénale. Même tableau à l'arrêt brutal d'un antiparkinsonien." },
            {   id: 'shh', severite: 'warning',
                quand() { return gly >= 33.3 && na > 0 && (2 * na + gly) > 300; },
                titre: () => `Glycémie ${gly} mmol/L et osmolalité efficace ${Math.round(2 * na + gly)} mOsm/kg : syndrome hyperosmolaire ?`,
                texte: () => "Glycémie ≥ 33,3 mmol/L (600 mg/dL) et osmolalité efficace (2 × Na + glucose) > 300 mOsm/kg sont deux des critères du syndrome hyperglycémique hyperosmolaire (ADA/EASD 2024), avec l'absence de cétose et d'acidose franches à vérifier. Le sujet âgé y arrive par une soif émoussée." },
            {   id: 'na_non_hypo', severite: 'info',
                quand() { return na > 0 && na < 135 && v('BIO_042') >= 275; },
                titre: () => `Hyponatrémie avec osmolalité ${v('BIO_042')} mOsm/kg : non hypotonique`,
                texte: () => "Une hyponatrémie n'est hypotonique que sous 275 mOsm/kg (ESE/ESICM/ERBP 2014). Au-delà : translocation (hyperglycémie, mannitol) ou pseudohyponatrémie (hypertriglycéridémie, paraprotéine avec électrode indirecte). Ni restriction hydrique ni bilan de SIADH avant d'avoir tranché." },
            {   id: 'trou_osm', severite: 'info',
                ecart: () => Math.round(v('BIO_042') - (2 * na + gly + v('BIO_007'))),
                quand() { return dose('BIO_042') && na > 0 && gly > 0 && dose('BIO_007') && this.ecart() > 10; },
                titre() { return `Trou osmolaire de ${this.ecart()} mOsm/kg`; },
                texte: () => "Osmolalité mesurée supérieure de plus de 10 mOsm/kg à la calculée (2 × Na + glucose + urée) : une substance osmotique non dosée est présente — éthanol, mannitol, glycérol, ou alcool toxique (méthanol, éthylène glycol) ; l'insuffisance rénale et le choc l'élargissent aussi (Kraut, Am J Kidney Dis 2011). Un trou normal n'exclut pas une intoxication vue tard." },
            {   id: 'aldo', severite: 'info',
                quand() { return k > 0 && k < 3.5 && comorb('PAT_005') && medsImputables(['diuretique']).length === 0; },
                titre: () => "Hypokaliémie chez un hypertendu sans diurétique : rechercher un hyperaldostéronisme primaire",
                texte: () => "Le dépistage par le rapport aldostérone/rénine est recommandé chez l'hypertendu hypokaliémique (Endocrine Society, Funder 2016 ; la mise à jour 2025 l'étend à tout hypertendu). Corriger la kaliémie avant le dosage, qui l'interprète." },
            {   id: 'surrenale', severite: 'info',
                quand() { return na > 0 && na < 135 && k > 5.0 && !(dfg > 0 && dfg < 30) && medsImputables(['iec', 'ara2', 'sacubitril', 'spironolactone', 'eplerenone', 'finerenone', 'amiloride', 'triamterene', 'trimethoprime', 'ains', 'heparine', 'potassium']).length === 0; },
                titre: () => "Hyponatrémie et hyperkaliémie sans médicament ni insuffisance rénale pour les expliquer : insuffisance surrénale ?",
                texte: () => `Cette association fait partie des signes qui doivent faire doser cortisol et ACTH (Endocrine Society, Bornstein 2016)${medsImputables(['corticoide']).length ? ' — corticothérapie au dossier : penser à une insuffisance corticotrope à la décroissance ou à l\'arrêt' : ', surtout après l\'arrêt d\'une corticothérapie'}. Urgence si hypotension, vomissements ou fièvre.` },
            {   id: 'brash', severite: 'warning',
                quand() { return k > 5.0 && ctx('bradycardie') && dfg > 0 && dfg < 60 && medsImputables(['betabloquant', 'verapamil', 'diltiazem', 'digoxine', 'amiodarone']).length > 0; },
                titre: () => `Bradycardie, hyperkaliémie, insuffisance rénale et ${medsImputables(['betabloquant', 'verapamil', 'diltiazem', 'digoxine', 'amiodarone']).join(', ')} : syndrome BRASH ?`,
                texte: () => "Hyperkaliémie même modérée et ralentisseur du nœud auriculo-ventriculaire s'aggravent l'un l'autre : la bradycardie abaisse le débit rénal, qui majore la kaliémie et l'accumulation du ralentisseur (Farkas, J Emerg Med 2020). Traiter l'hyperkaliémie, suspendre le ralentisseur, restaurer la perfusion rénale." },
            {   id: 'mat', severite: 'info',
                quand() { return anemie && v('BIO_010') > 0 && v('BIO_010') < 150 && !(v('BIO_011') > 0 && v('BIO_011') < 4); },
                titre: () => `Anémie et thrombopénie (${v('BIO_010')} G/L) : rechercher des schizocytes`,
                texte: () => `Une microangiopathie thrombotique (purpura thrombotique thrombocytopénique, syndrome hémolytique et urémique) associe anémie hémolytique mécanique et thrombopénie${(dfg > 0 && dfg < 60) ? ', ici avec une atteinte rénale' : ''}. Frottis (schizocytes), LDH, haptoglobine, réticulocytes, test de Coombs ; c'est une urgence (BSH, Scully 2023).` },
            {   id: 'alcool_bio', severite: 'info',
                quand() { const a = v('BIO_013'), l = v('BIO_014'); return a > 0 && l > 0 && a / l >= 2 && borne('BIO_013', 'haut') && (borne('BIO_015', 'haut') || v('BIO_039') > 100); },
                titre: () => `ASAT/ALAT ≥ 2 avec ${v('BIO_039') > 100 ? 'macrocytose' : 'GGT élevée'} : profil évocateur d'une consommation d'alcool`,
                texte: () => `${ctx('alcool') ? 'Cohérent avec la consommation déclarée. ' : 'Aucune consommation déclarée : l\'aborder. '}Le rapport ASAT/ALAT ≥ 2 n'est pas spécifique (cirrhose de toute cause, foie de choc) et une ALAT au-delà de 500 UI/L oriente ailleurs ; GGT et VGM s'y ajoutent sans le rendre certain.` },
            {   id: 'wernicke', severite: 'warning',
                quand() { return ctx('alcool') && ctx('delirium') && (ctx('denutrition') || ctx('anorexie')); },
                titre: () => "Alcool, confusion et dénutrition : encéphalopathie de Wernicke à évoquer",
                texte: () => "Chez le consommateur d'alcool, deux signes sur quatre suffisent (carence d'apport, signes oculaires, syndrome cérébelleux, confusion ou trouble mnésique) : thiamine 200 mg trois fois par jour, de préférence IV, AVANT tout apport glucosé (EFNS, Galvin 2010)." },
            {   id: 'hakim', severite: 'info',
                quand() { return ctx('chutes') && ctx('incontinence') && (ctx('mci') || comorb('PAT_010', 'PAT_011', 'PAT_012', 'PAT_013', 'PAT_041', 'PAT_042', 'PAT_043')); },
                titre: () => "Chutes, troubles cognitifs et incontinence : penser à l'hydrocéphalie à pression normale",
                texte: () => "La triade de Hakim (trouble de la marche, troubles cognitifs, troubles urinaires) n'a pas à être complète : les critères internationaux exigent le trouble de la marche et un autre signe, les critères japonais deux des trois. Imagerie cérébrale ; c'est une cause de démence accessible à un traitement." }
            ,
            // ----- Lot 2 (4.60) -----
            {   id: 'hemolyse', severite: 'info',
                quand() { return anemie && borne('BIO_038', 'haut') && borne('BIO_017', 'haut'); },
                titre: () => "Anémie régénérative avec bilirubine élevée : hémolyse ?",
                texte: () => `Réticulocytes ${v('BIO_038')} G/L et bilirubine ${v('BIO_017')} µmol/L. Compléter par LDH (parfois normale), haptoglobine, bilirubine non conjuguée et test direct à l'antiglobuline — dont la positivité fortuite est fréquente à l'hôpital ; penser à une hémolyse médicamenteuse (BSH, Hill 2017). Un saignement récent donne aussi des réticulocytes hauts, sans bilirubine.` },
            {   id: 'rhabdo_ira', severite: 'warning',
                quand() { return hautX('BIO_018', 5) && (borne('BIO_003', 'haut') || (dfg > 0 && dfg < 60)); },
                titre: () => `CPK ${v('BIO_018')} UI/L avec atteinte rénale : rhabdomyolyse compliquée ?`,
                texte: () => `L'insuffisance rénale aiguë est la complication la plus grave de la rhabdomyolyse et en aggrave nettement le pronostic (Bosch, NEJM 2009)${k > 5 ? ` — kaliémie ${k} mmol/L : ECG` : ''}. Hydratation, arrêt des statines et fibrates, recherche d'une chute avec station au sol prolongée ; surveillance de la créatinine, du potassium, du phosphore et du calcium.` },
            {   id: 'agranulocytose', severite: 'warning',
                meds: () => medsImputables(['carbimazole', 'thiamazole', 'propylthiouracile', 'clozapine']),
                quand() { const pnn = v('BIO_012'); return this.meds().length > 0 && pnn > 0 && (pnn < 1.0 || (pnn < 1.5 && temp >= 38)); },
                titre() { return `Neutropénie (PNN ${v('BIO_012')} G/L)${temp >= 38 ? ' fébrile' : ''} sous ${this.meds().join(', ')} : agranulocytose médicamenteuse ?`; },
                texte: () => "Sous antithyroïdien de synthèse, toute fièvre ou angine impose une numération avec formule, et une agranulocytose l'arrêt immédiat du médicament et une antibiothérapie à large spectre si fièvre (ATA 2016). La clozapine a sa propre surveillance des PNN et ses seuils d'arrêt (RCP)." },
            {   id: 'crise_thyro', severite: 'warning',
                quand() { const tsh = v('BIO_019'); return tsh > 0 && tsh < 0.1 && (v('BIO_T4') > 22 || v('BIO_T3') > 6.8) && (temp >= 38 || ctx('delirium')); },
                titre: () => `Thyrotoxicose avec ${temp >= 38 ? 'fièvre' : 'confusion'} : crise thyrotoxique ?`,
                texte: () => `Fièvre, troubles de conscience, tachycardie ou FA${comorb('PAT_006') ? ' (déclarée)' : ''}, insuffisance cardiaque et troubles digestifs composent le score de Burch-Wartofsky, qui fonde le diagnostic (ATA 2016). Urgence : bêtabloquant, antithyroïdien, corticoïde, traitement du facteur déclenchant (infection, iode, arrêt d'un antithyroïdien).` },
            {   id: 'myxoedeme', severite: 'warning',
                quand() { const tsh = v('BIO_019'), t4 = v('BIO_T4'); const averee = (tsh > 10) || (tsh > 4 && t4 > 0 && t4 < 12); return averee && ctx('delirium') && ((temp > 0 && temp < 35) || (na > 0 && na < 130) || (gly > 0 && gly < 3.9)); },
                titre: () => "Hypothyroïdie avérée, confusion et hypothermie, hyponatrémie ou hypoglycémie : coma myxœdémateux ?",
                texte: () => "Altération de la conscience, hypothermie, hyponatrémie, hypoglycémie, hypotension et bradycardie sont les éléments du score diagnostique de Popoveniuc (2014) ; le « coma » est souvent une simple confusion chez le sujet âgé. Urgence : lévothyroxine IV, hydrocortisone avant elle tant qu'une insuffisance surrénale n'est pas écartée, réchauffement passif." },
            {   id: 'ihaigue', severite: 'warning',
                quand() { const inr = v('BIO_030'); return inr > 1.5 && medsImputables(['anticoagulant']).length === 0 && (hautX('BIO_013', 3) || hautX('BIO_014', 3)); },
                titre: () => `Cytolyse avec INR ${v('BIO_030')} sans anticoagulant : atteinte hépatique aiguë avec coagulopathie`,
                texte: () => `${ctx('delirium') ? "Avec la confusion déclarée, la définition de l'insuffisance hépatique aiguë est réunie (INR > 1,5 et encéphalopathie). " : "Une encéphalopathie, même discrète, ferait parler d'insuffisance hépatique aiguë. "}Avis hépatologique précoce (EASL, Wendon 2017)${medsImputables(['paracetamol']).length ? ' ; sous paracétamol : N-acétylcystéine sans attendre la paracétamolémie' : ''}.` },
            {   id: 'diabete_insipide', severite: 'warning',
                posm: () => v('BIO_042') > 0 ? v('BIO_042') : (na > 0 ? 2 * na + (gly || 0) + (v('BIO_007') || 0) : 0),
                quand() { const u = v('BIO_049'); return na > 145 && u > 0 && this.posm() > 0 && u < this.posm(); },
                titre() { return `Hypernatrémie avec urines moins concentrées que le plasma (${v('BIO_049')} contre ${Math.round(this.posm())} mOsm/kg) : diabète insipide ?`; },
                texte: () => `Une hypernatrémie s'accompagne normalement d'urines concentrées ; des urines diluées signent un défaut de concentration rénale${medsImputables(['lithium']).length ? ' — sous lithium, un diabète insipide néphrogénique touche 20 à 40 % des traitements prolongés' : ''}. La réponse à la desmopressine sépare la forme centrale de la néphrogénique ; en attendant, ne pas restreindre l'eau.` },
            {   id: 'serotoninergique', severite: 'warning',
                meds: () => medsImputables(['isrs', 'irsn', 'tramadol', 'linezolide', 'mirtazapine', 'trazodone', 'fentanyl', 'methadone', 'sumatriptan', 'selegiline', 'rasagiline', 'moclobemide', 'iproniazide', 'lithium']),
                quand() { return this.meds().length >= 2 && (temp > 38 || ctx('delirium')); },
                titre() { return `${temp > 38 ? 'Fièvre' : 'Confusion'} sous ${this.meds().join(' + ')} : syndrome sérotoninergique ?`; },
                texte: () => "Les critères de Hunter (Dunkley, QJM 2003) exigent un agent sérotoninergique et un signe neuromusculaire : clonus spontané, inductible ou oculaire avec agitation ou sueurs, tremblement avec hyperréflexie, ou hypertonie avec fièvre > 38 °C. Rechercher le clonus aux membres inférieurs ; arrêter les agents en cause." },
            {   id: 'hsd', severite: 'info',
                meds: () => medsImputables(['anticoagulant', 'clopidogrel', 'ticagrelor', 'prasugrel']),
                quand() { return ctx('chutes') && this.meds().length > 0 && (ctx('delirium') || ctx('mci') || comorb('PAT_010', 'PAT_011', 'PAT_012', 'PAT_013', 'PAT_041', 'PAT_042', 'PAT_043')); },
                titre() { return `Chutes sous ${this.meds().join(', ')} avec troubles cognitifs ou confusion : hématome sous-dural ?`; },
                texte: () => "Un hématome sous-dural chronique se révèle par un fléchissement cognitif ou de la marche après une chute parfois oubliée. Après un traumatisme crânien sous anticoagulant ou antiagrégant autre que l'aspirine seule, NICE (NG232, 2023) recommande d'envisager un scanner cérébral dans les 8 heures ; à distance, devant un déclin inexpliqué." },
            {   id: 'ictere_aeg', severite: 'info',
                quand() { return v('BIO_017') >= 34 && (hautX('BIO_016', 1.5) || hautX('BIO_015', 1.5)) && !(temp >= 38) && (ctx('denutrition') || ctx('anorexie')); },
                titre: () => "Ictère cholestatique sans fièvre avec amaigrissement ou anorexie : obstacle tumoral à écarter",
                texte: () => "Un ictère indolore et apyrétique avec altération de l'état général évoque d'abord un obstacle bilio-pancréatique. La cholestase se documente par l'échographie puis, selon elle, scanner ou bili-IRM (ACG, Kwo 2017)." },
            {   id: 'hyperca_os', severite: 'info',
                quand() { return ca > 2.65 && borne('BIO_016', 'haut') && !borne('BIO_015', 'haut'); },
                titre: () => "Hypercalcémie avec phosphatases alcalines osseuses : atteinte osseuse ?",
                texte: () => "PAL élevées et GGT normale situent l'élévation dans l'os (ACG, Kwo 2017). Avec une hypercalcémie : métastases osseuses, hyperparathyroïdie avec ostéite, maladie de Paget immobilisée. Le myélome, lui, donne typiquement des PAL normales malgré des lésions lytiques." }
            ,
            // ----- Éosinophiles (4.70) — une éosinophilie se lit avec ce qui l'accompagne -----
            {   id: 'dress', severite: 'warning',
                meds: () => medsImputables(['allopurinol', 'carbamazepine', 'oxcarbazepine', 'lamotrigine', 'phenytoine', 'phenobarbital', 'cotrimoxazole', 'vancomycine']),
                quand() { return v('BIO_051') >= 0.7 && this.meds().length > 0 && (temp >= 38.5 || borne('BIO_013', 'haut') || borne('BIO_014', 'haut')); },
                titre() { return `Éosinophilie (${v('BIO_051')} G/L)${temp >= 38.5 ? ', fièvre' : ''}${(borne('BIO_013', 'haut') || borne('BIO_014', 'haut')) ? ', cytolyse' : ''} sous ${this.meds().join(', ')} : DRESS ?`; },
                texte: () => "Le score RegiSCAR (Kardaun 2013) compte l'éosinophilie (1 point de 0,7 à 1,5 G/L, 2 au-delà), la fièvre, l'éruption, les adénopathies, les lymphocytes atypiques et l'atteinte d'organe (foie, rein, poumon, cœur). Le délai est de plusieurs semaines après l'introduction : rechercher l'éruption, et arrêter le médicament suspect sans attendre le score complet." },
            {   id: 'nia', severite: 'info',
                meds: () => medsImputables(['ipp', 'ains', 'penicilline', 'cephalosporine', 'allopurinol', 'rifampicine']),
                quand() { return borne('BIO_051', 'haut') && !comorb('PAT_029') && (borne('BIO_003', 'haut') || (dfg > 0 && dfg < 60)) && this.meds().length > 0; },
                titre() { return `Atteinte rénale avec éosinophilie sous ${this.meds().join(', ')} : néphrite interstitielle aiguë médicamenteuse ?`; },
                texte: () => "Les néphrites interstitielles aiguës sont surtout médicamenteuses — antibiotiques, AINS et, de plus en plus, IPP (Praga, Nephrol Dial Transplant 2015). L'éosinophilie manque souvent : son absence n'écarte rien. Suspendre le médicament suspect ; avis néphrologique (sédiment, protéinurie, biopsie selon l'évolution)." },
            {   id: 'eosinophilie', severite: 'info', rubrique: 'anomalie',
                quand() { return borne('BIO_051', 'haut') && !ASSOCIATIONS_BIO.some(x => (x.id === 'dress' || x.id === 'nia') && x.quand()); },
                titre: () => v('BIO_051') >= 1.5 ? `Hyperéosinophilie (${v('BIO_051')} G/L)` : `Éosinophilie (${v('BIO_051')} G/L)`,
                texte: () => `${v('BIO_051') >= 1.5 ? "Au-delà de 1,5 G/L de façon persistante, c'est une hyperéosinophilie, à explorer même sans symptôme (ICOG-EO, Valent 2012). " : "Seuil : 0,5 G/L (ICOG-EO, Valent 2012). "}Causes à rechercher : médicament (toute molécule récente), parasitose, allergie, insuffisance surrénale, cancer ou hémopathie.${(() => { const d = ASSOCIATIONS_BIO.find(x => x.id === 'dress').meds(); return d.length ? ` Sous ${d.join(', ')}, surveiller l'apparition d'un DRESS : fièvre, éruption, cytolyse.` : ''; })()}${medsImputables(['corticoide']).length ? ' Sous corticoïde, une éosinophilie est inattendue : écarter une anguillulose (sérologie, ou ivermectine si exposition), dont la corticothérapie peut faire une forme maligne.' : ''}` }
            ,
            // ----- Syndrome néphrotique (4.71) -----
            {   id: 'nephrotique', severite: 'warning',
                quand() { return v('BIO_046') >= 2200 && v('BIO_035') > 0 && v('BIO_035') < 30; },
                titre: () => `Albuminurie ${v('BIO_046')} mg/g et albuminémie ${v('BIO_035')} g/L : syndrome néphrotique`,
                texte: () => `Protéinurie de rang néphrotique (≥ 3,5 g/j, soit environ 2,2 g/g d'albuminurie) avec albuminémie < 30 g/L, le plus souvent œdèmes et hypercholestérolémie (KDIGO 2021). Chez le sujet âgé, d'abord glomérulonéphrite extramembraneuse (cancer associé à rechercher), amylose (électrophorèse, immunofixation, chaînes légères libres), néphropathie diabétique, lésions glomérulaires minimes${medsImputables(['ains']).length ? ` — sous ${medsImputables(['ains']).join(', ')}, cause médicamenteuse possible` : ''}. Avis néphrologique (biopsie) ; le risque thromboembolique est majoré.` },
            {   id: 'nephrotique_rang', severite: 'info',
                quand() { return v('BIO_046') >= 2200 && !(v('BIO_035') > 0 && v('BIO_035') < 30); },
                titre: () => `Albuminurie de rang néphrotique (${v('BIO_046')} mg/g)${v('BIO_035') > 0 ? ` avec albuminémie ${v('BIO_035')} g/L` : ''}`,
                texte: () => v('BIO_035') > 0
                    ? "L'albuminémie n'est pas abaissée : protéinurie de rang néphrotique sans syndrome néphrotique complet (KDIGO 2021). Elle reste une atteinte glomérulaire à explorer — avis néphrologique."
                    : "Au-delà d'environ 2,2 g/g, l'albuminurie est de rang néphrotique : doser l'albuminémie pour savoir si un syndrome néphrotique est constitué (< 30 g/L, KDIGO 2021)." }
            ,
            // ----- Lot 3 (4.90) -----
            {   id: 'sepsis_lactates', severite: 'warning',
                quand() { return v('BIO_037') > 2 && (v('BIO_032') >= 2 || v('BIO_024') > 100 || temp >= 38 || (temp > 0 && temp < 36)); },
                titre: () => `Lactates ${v('BIO_037')} mmol/L avec syndrome infectieux ou inflammatoire : hypoperfusion ?`,
                texte: () => `Au-delà de 2 mmol/L, les lactates font partie de la définition du choc septique quand des vasopresseurs sont nécessaires (Sepsis-3, Singer 2016) ; les recommandations de la Surviving Sepsis Campaign (2021) les font doser et recontrôler. Pression artérielle, diurèse, marbrures, conscience${medsImputables(['metformine']).length ? ' — la metformine élève aussi les lactates, surtout si le DFG baisse' : ''}.` },
            {   id: 'triple_whammy', severite: 'warning',
                meds: () => [medsImputables(['ains']), medsImputables(['iec', 'ara2', 'sacubitril']), medsImputables(['diuretique'])],
                quand() { const [a, b, c] = this.meds(); return a.length && b.length && c.length && (borne('BIO_003', 'haut') || (dfg > 0 && dfg < 60)); },
                titre() { return `Atteinte rénale sous AINS + bloqueur du SRAA + diurétique (${this.meds().flat().join(', ')}) : « triple whammy »`; },
                texte: () => "L'association triple augmente le risque d'insuffisance rénale aiguë (rapport des taux 1,31), surtout dans les 30 premiers jours (Lapi, BMJ 2013) ; la double association ne l'augmente pas. Arrêter l'AINS en premier, suspendre transitoirement le bloqueur du SRAA et le diurétique en cas de déshydratation, contrôler créatinine et kaliémie." },
            {   id: 'avk_saignement', severite: 'warning',
                quand() { return medsImputables(['avk']).length > 0 && v('BIO_030') >= 4 && anemie; },
                titre: () => `INR ${v('BIO_030')} sous ${medsImputables(['avk']).join(', ')} avec anémie : saignement à rechercher`,
                texte: () => `${v('BIO_030') >= 10 ? "INR ≥ 10 : arrêt de l'AVK et vitamine K" : v('BIO_030') >= 6 ? "INR entre 6 et 10 sans saignement : sauter une prise, vitamine K 1 à 2 mg per os, INR le lendemain" : "INR au-dessus de la cible : sauter une prise ou réduire la dose"} (HAS 2008). Une anémie associée fait d'abord rechercher un saignement ; s'il est grave, hospitalisation, vitamine K et concentré de complexe prothrombinique sans attendre l'INR.` },
            // (Pas d'entrée « torsades » : la carte QTc de SYND_003 demande déjà de corriger K et
            // Mg, et l'onglet Éviter porte le risque de torsade — un fait, une carte.)
            {   id: 'pancreatite_biliaire', severite: 'warning',
                quand() { return hautX('BIO_036', 3) && hautX('BIO_014', 3); },
                titre: () => `Lipase > 3 N et ALAT > 3 N : pancréatite d'origine biliaire probable`,
                texte: () => "Au cours d'une pancréatite aiguë, une ALAT au moins triplée a une valeur prédictive positive de 95 % pour l'origine lithiasique (Tenner, Am J Gastroenterol 1994) : échographie des voies biliaires (ACG 2024), et discuter la cholécystectomie à distance." },
            {   id: 'pancreatite_ca', severite: 'info',
                quand() { return hautX('BIO_036', 3) && ca > 2.65; },
                titre: () => "Lipase > 3 N avec hypercalcémie : pancréatite hypercalcémique ?",
                texte: () => "L'hypercalcémie est une cause de pancréatite aiguë, que le bilan étiologique recherche avec les lipides (ACG 2024) ; en chercher elle-même la cause (PTH, cancer, vitamine D)." },
            {   id: 'tih', severite: 'info',
                // Sous 100 G/L, la carte « thrombopénie sévère » (SYND_004) porte déjà la TIH sous héparine.
                quand() { const plq = v('BIO_010'); return plq >= 100 && plq < 150 && medsImputables(['heparine']).length > 0; },
                titre: () => `Thrombopénie (${v('BIO_010')} G/L) sous ${medsImputables(['heparine']).join(', ')} : calculer le score 4T`,
                texte: () => "Le score 4T (ampleur de la chute, délai depuis l'introduction, thrombose, autre cause) fixe la probabilité de thrombopénie induite par l'héparine : faible (≤ 3), ni test ni changement d'anticoagulant ; intermédiaire ou forte, dosage des anticorps anti-PF4 et anticoagulant non hépariné (ASH 2018)." },
            {   id: 'hemochromatose', severite: 'info',
                quand() { const cst = v('BIO_047'); return cst > (sexe === 'M' ? 50 : 45) && v('BIO_020') > 300; },
                titre: () => `Saturation de la transferrine ${v('BIO_047')} % et ferritine ${v('BIO_020')} µg/L : surcharge en fer possible`,
                texte: () => "Une saturation élevée avec une ferritine augmentée fait rechercher une hémochromatose (génotypage HFE, mutation C282Y) — EASL 2022 ; la ferritine seule, sans saturation élevée, relève plutôt de l'inflammation, de l'alcool ou d'un syndrome métabolique." },
            {   id: 'osteomalacie', severite: 'info',
                quand() { return v('BIO_023') > 0 && v('BIO_023') < 12 && borne('BIO_016', 'haut') && !borne('BIO_015', 'haut'); },
                titre: () => `Carence profonde en vitamine D (${v('BIO_023')} ng/mL) avec PAL osseuses : ostéomalacie ?`,
                texte: () => "Sous 30 nmol/L (12 ng/mL), la carence est franche (consensus de Munns 2016) ; associée à des phosphatases alcalines d'origine osseuse, elle évoque une ostéomalacie, cause de douleurs osseuses, de faiblesse musculaire proximale et de chutes. Recharge en vitamine D et apports calciques, contrôle des PAL." },
            {   id: 'prealbumine', severite: 'info', rubrique: 'piege',
                quand() { return borne('BIO_043', 'bas') && v('BIO_024') > 10; },
                titre: () => `Préalbumine ${v('BIO_043')} g/L avec CRP ${v('BIO_024')} mg/L : abaissée par l'inflammation, pas un marqueur de dénutrition`,
                texte: () => "Albumine et préalbumine reflètent l'inflammation plutôt que l'état nutritionnel et ne doivent pas servir de marqueurs nutritionnels (ASPEN, Evans 2021) ; elles gardent une valeur pronostique. Le diagnostic de dénutrition repose sur la perte de poids, l'IMC, la masse musculaire et les apports (GLIM)." }
        ];
        ASSOCIATIONS_BIO.forEach(a => {
            const c = a.criteres ? a.criteres() : null;
            if (!a.quand(c)) return;
            const cls = 'alert-' + a.severite + (a.severite === 'info' ? '' : ' border-' + a.severite);
            addAlert('alertes-bio', `<div class="alert ${cls} shadow-sm" data-association="${a.id}"${a.rubrique ? ` data-rubrique="${a.rubrique}"` : ''}><strong>${a.rubrique === 'piege' ? '🔎' : '🧩'} ${a.titre(c)}</strong><br><small>${a.texte(c)}</small></div>`, 'bio');
        });
    }

    // --- TCA (BIO_045) — surveillance HNF (cible 1.5-2.5 vs témoin) ---
    {
        const tca = bioValues['BIO_045'];
        if (tca > 0 && patientHasMedClass('heparine')) {
            if (tca > 2.5) {
                addAlert('alertes-bio', `<div class="alert alert-${tca > 3.0 ? 'danger' : 'warning border-warning'} shadow-sm"><strong>${tca > 3.0 ? '🚨' : '⚠️'} TCA supra-thérapeutique sous HNF (ratio ${tca})</strong>
                    <br><em>Cible :</em> 1.5-2.5 vs témoin.
                    <br><em>Conduite :</em> ${tca > 3.0 ? 'Arrêt transitoire HNF, contrôle à 4-6h, surveiller hémorragie. Protamine si saignement actif.' : 'Réduire débit HNF de 25 %, contrôle à 6h.'}</div>`, 'bio');
            } else if (tca < 1.5) {
                addAlert('alertes-bio', `<div class="alert alert-info border-info shadow-sm"><strong>💡 TCA infra-thérapeutique sous HNF (ratio ${tca})</strong>
                    <br><em>Cible :</em> 1.5-2.5. Augmenter débit HNF de 10-15 %, contrôle à 6h.</div>`, 'bio');
            }
        }
    }

    // --- Albuminurie / RAC (BIO_046) — stadification KDIGO ---
    // A1 < 30, A2 30-300, A3 ≥ 300 (mg/g RAC ou mg/24h). Impact pronostique CV + indication iSGLT2/ARMi.
    {
        const acr = bioValues['BIO_046'];
        if (acr >= 30) {
            const a3 = acr >= 300;
            const stade = a3 ? 'A3 — protéinurie sévère (≥ 300)' : 'A2 — microalbuminurie (30-299)';
            const cls = a3 ? 'danger' : 'warning border-warning';
            const icon = a3 ? '🚨' : '⚠️';
            const diabete = activeComorbs.some(c => ['PAT_016', 'PAT_016a', 'PAT_016b'].includes(c)) || (bioValues['BIO_026'] > 6.5);
            const indication = diabete
                ? 'Diabète + albuminurie → indication forte IEC/ARA2 + iSGLT2 (dapagliflozine, empagliflozine) — réduction progression IRC et CV (KDIGO 2022).'
                : 'Atteinte rénale précoce → IEC/ARA2 à doses néphroprotectrices, contrôle TA cible < 130/80.';
            addAlert('alertes-bio', `<div class="alert alert-${cls} shadow-sm"><strong>${icon} Albuminurie KDIGO ${stade} — ${acr} mg/g (ou mg/24h)</strong>
                <br><em>Conduite :</em> ${indication}</div>`, 'bio');
        }
    }

    // Le sous-typage par le VGM a ete FUSIONNE dans le message unique « Anemie —
    // orientation du bilan » (plus haut) : il vivait ici, a distance des deux encarts
    // qui reclamaient l'un le bilan martial, l'autre les vitamines, sans qu'aucun ne
    // tienne compte du VGM que celui-ci venait d'etablir.

    // --- TP bas (< 50%) — Risque hémorragique ---
    if (bioValues['BIO_040'] > 0 && bioValues['BIO_040'] < 50) {
        let tpCauses = [];
        ['avk', 'anticoag', 'rivaroxaban', 'apixaban', 'dabigatran'].forEach(d => { if (patientHasMedClass(d)) tpCauses.push(d); });
        let tpImput = tpCauses.length > 0 ? `<br><em>Imputabilité :</em> <b>${tpCauses.join(', ').toUpperCase()}</b>` : '';
        addAlert('alertes-bio', `<div class="alert alert-danger shadow-sm"><strong>🚨 TP bas (${bioValues['BIO_040']}%) — Risque hémorragique</strong>${tpImput}
            <br><em>Conduite :</em> ${bioValues['BIO_040'] < 30 ? 'TP < 30% — urgence hémostatique, vitamine K IV si AVK, PFC si IHC sévère.' : 'Rechercher cause : insuffisance hépatique, AVK, CIVD. Adapter anticoagulation.'}</div>`, 'bio');
    }

    // --- Hypochlorémie (< 98 mmol/L, seuil clinique standard) ou Hyperchlorémie (> 110) ---
    if (bioValues['BIO_041'] > 0) {
        if (bioValues['BIO_041'] < 98) {
            const clV = bioValues['BIO_041'];
            const marquee = clV < 95; // < 95 = marquée ; 95-97 = légère
            addAlert('alertes-bio', `<div class="alert alert-${marquee ? 'warning border-warning' : 'info border-info'} shadow-sm"><strong>${marquee ? '⚠️' : '💡'} Hypochlorémie ${marquee ? 'marquée' : 'légère'} (${clV} mmol/L)</strong>
                <br><em>Causes fréquentes :</em> Vomissements, aspirations gastriques, diurétiques (furosémide, thiazidiques). Alcalose métabolique associée probable.
                <br><em>Conduite :</em> ${marquee ? 'Corriger la cause, NaCl IV si sévère.' : 'Rechercher pertes digestives/diurétiques, contrôler ionogramme et équilibre acido-basique.'}</div>`, 'bio');
        } else if (bioValues['BIO_041'] > 110) {
            addAlert('alertes-bio', `<div class="alert alert-warning border-warning shadow-sm"><strong>⚠️ Hyperchlorémie (${bioValues['BIO_041']} mmol/L)</strong>
                <br><em>Causes fréquentes :</em> Perfusion NaCl excessive, acidose tubulaire, IRC. Acidose hyperchlorémique possible.
                <br><em>Conduite :</em> Trou anionique, gaz du sang, adapter les perfusions.</div>`, 'bio');
        }
    }

    // --- Hyperosmolalité (> 300 mOsm/kg) — Déshydratation ---
    if (bioValues['BIO_042'] > 300) {
        let osmCauses = [];
        ['diuretique', 'lithium', 'mannitol'].forEach(d => { if (patientHasMedClass(d)) osmCauses.push(d); });
        let osmImput = osmCauses.length > 0 ? `<br><em>Imputabilité :</em> <b>${osmCauses.join(', ').toUpperCase()}</b>` : '';
        addAlert('alertes-bio', `<div class="alert alert-${bioValues['BIO_042'] > 320 ? 'danger' : 'warning'} shadow-sm">
            <strong>${bioValues['BIO_042'] > 320 ? '🚨' : '⚠️'} Hyperosmolalité (${bioValues['BIO_042']} mOsm/kg)</strong>${osmImput}
            <br><em>Conduite :</em> ${bioValues['BIO_042'] > 320 ? 'Déshydratation sévère — réhydratation IV par soluté hypotonique. Rechercher coma hyperosmolaire si diabétique.' : 'Déshydratation modérée — réhydratation PO/IV, adapter diurétiques.'}</div>`, 'bio');
    }

    // --- Préalbumine (transthyrétine) — Marqueur de suivi nutritionnel ---
    // Normes : 0.20-0.40 g/L | Seuils révisés (Bouillanne 2017) : sévère < 0.12, modéré < 0.17
    // NB : HAS 2021 ne retient plus la préalbumine comme critère diagnostique de dénutrition,
    //       mais reste utile en suivi d'efficacité de la renutrition (demi-vie 2-4 jours).
    if (bioValues['BIO_043'] > 0 && bioValues['BIO_043'] < 0.12) {
        addAlert('alertes-bio', `<div class="alert alert-danger shadow-sm"><strong>🚨 Préalbumine très basse (${bioValues['BIO_043']} g/L) — dénutrition sévère</strong>
            <br><em>Normes :</em> 0.20 – 0.40 g/L | Seuil sévère < 0.12 g/L (Bouillanne 2017)
            <br><em>Interprétation :</em> Dénutrition protéino-énergétique sévère (marqueur précoce, demi-vie 2-4 jours). Attention : abaissée aussi en syndrome inflammatoire (CRP élevée) et insuffisance hépatique.
            <br><em>Conduite :</em> Support nutritionnel urgent : CNO hypercaloriques/hyperprotidiques, envisager nutrition entérale. Adapter posologies des médicaments à forte liaison protéique. Contrôle à J15.</div>`, 'bio');
    } else if (bioValues['BIO_043'] > 0 && bioValues['BIO_043'] < 0.17) {
        addAlert('alertes-bio', `<div class="alert alert-warning border-warning shadow-sm"><strong>⚠️ Préalbumine basse (${bioValues['BIO_043']} g/L) — dénutrition modérée</strong>
            <br><em>Normes :</em> 0.20 – 0.40 g/L | Seuil modéré < 0.17 g/L (Bouillanne 2017)
            <br><em>Conduite :</em> Enrichissement des repas, CNO, réévaluation à J15. Éliminer un syndrome inflammatoire surajouté (CRP).</div>`, 'bio');
    } else if (bioValues['BIO_043'] > 0 && bioValues['BIO_043'] < 0.20) {
        addAlert('alertes-bio', `<div class="alert alert-info border-info shadow-sm"><strong>💡 Préalbumine limite basse (${bioValues['BIO_043']} g/L)</strong>
            <br><em>Normes :</em> 0.20 – 0.40 g/L
            <br><em>Conduite :</em> Surveillance nutritionnelle rapprochée. Enrichir les repas, peser régulièrement. Contrôle à 1 mois.</div>`, 'bio');
    }

    // --- Supplémentation vitamine D : couverture déléguée à STOPP/START v3 ---
    // L'ancienne alerte HAS 2011 hardcodée a été retirée pour éviter le doublon avec
    // IN_H03 (vit D ostéoporose) + IN_H05 (vit D carence < 20 ng/mL) du moteur
    // GERIA_RECOS_DB. Voir geria_recos_final.js.


    // --- Carence B12 isolée (sans anémie) — fréquente sous metformine/IPP ---
    if (bioValues['BIO_021'] > 0 && bioValues['BIO_021'] < 150 && !(bioValues['BIO_009'] > 0 && bioValues['BIO_009'] < 12)) {
        let b12Causes = [];
        ['metformine', 'omeprazole', 'esomeprazole', 'lansoprazole', 'pantoprazole', 'rabeprazole', 'phenytoine'].forEach(d => { if(patientHasMedClass(d)) b12Causes.push(d); });
        let b12Imput = b12Causes.length > 0 ? `<br><em>Imputabilité iatrogène :</em> <b>${b12Causes.join(', ').toUpperCase()}</b>` : '';
        addAlert('alertes-bio', `<div class="alert alert-warning border-warning shadow-sm"><strong>⚠️ Carence en Vitamine B12 (sans anémie)</strong> (B12 : ${bioValues['BIO_021']} pmol/L)${b12Imput}
            <br><em>Conduite :</em> Supplémentation B12 IM ou forte dose PO (1000 µg/j), contrôle à 3 mois. Neuropathie périphérique possible même sans anémie.</div>`, 'bio');
    }

    // --- HbA1c informative (cibles gériatriques individualisées — ADA 2025 §13 Table 13.1) ---
    if (bioValues['BIO_026'] > 0) {
        let hba1c = bioValues['BIO_026'];
        if (hba1c > 8.5 && patientAge >= 75) {
            addAlert('alertes-bio', `<div class="alert alert-danger shadow-sm"><strong>🚨 HbA1c élevée chez le sujet âgé</strong> (HbA1c ${hba1c}%)
                <br><em>Cibles ADA 2025 :</em> < 7.5% (robuste) | < 8% (complexe) | < 8.5% (très fragile/EHPAD)
                <br><em>Conduite :</em> Réévaluer traitement antidiabétique, attention hypoglycémies sous sulfamides/insuline.</div>`, 'bio');
        } else if (hba1c < 6.5 && patientAge >= 75 && (patientHasMedClass('sulfamide') || patientHasMedClass('insuline') || patientHasMedClass('glinide'))) {
            addAlert('alertes-bio', `<div class="alert alert-warning border-warning shadow-sm"><strong>⚠️ HbA1c basse sous traitement hypoglycémiant</strong> (HbA1c ${hba1c}%)
                <br><em>Risque :</em> Hypoglycémie iatrogène chez le sujet âgé (chutes, confusion, AVC).
                <br><em>Conduite :</em> Envisager réduction de dose ou arrêt sulfamide/insuline. Cibles ADA 2025 : < 7.5% (robuste), < 8% (complexe), < 8.5% (très fragile).</div>`, 'bio');
        }
    }

    // ── Symptômes psycho-comportementaux (SCPD) et MBI ─────────────────────────
    // Sept symptômes étaient saisis (NPI-C, agitation selon IPA 2015) et lus par
    // personne : le clinicien répondait, l'analyse n'en tenait aucun compte. Ils
    // produisent désormais deux choses — la conduite de première intention, groupée en
    // UN encart, et des garde-fous médicamenteux qui n'existaient pas.
    //
    // Une case COCHÉE est une déclaration du clinicien : elle peut donc armer une
    // alerte. Une case NON cochée ne prouve rien et n'en désarme aucune — c'est la
    // distinction posée pour EV_D16, et elle tient ici aussi.
    {
        const SPC = [
            { ctx: 'spc_agitation',     nom: 'Agitation ou agressivité',
              conduite: "les critères IPA 2015 exigent une durée d'au moins deux semaines, un retentissement majeur, et surtout que le symptôme ne soit pas attribuable à une autre étiologie — chercher donc la douleur, la rétention urinaire, le fécalome, l'infection, l'effet indésirable médicamenteux, l'environnement inadapté (démarche DICE). Interventions non médicamenteuses en première intention : psycho-éducation des aidants et des équipes, musicothérapie. Si un traitement s'impose, il dépend du type d'agitation : agressivité physique fréquente ou sévère → antipsychotique atypique ; agressivité verbale (cris, irritabilité) et agitation anxieuse → citalopram jusqu'à 20 mg ou escitalopram jusqu'à 10 mg en première intention (essai CitAD), efficacité jugée à 6 semaines." },
            { ctx: 'spc_psychose',      nom: 'Idées délirantes ou hallucinations',
              conduite: "éliminer d'abord une cause secondaire — delirium, infection, iatrogénie (anticholinergiques, dopaminergiques, corticoïdes), trouble sensoriel. Un antipsychotique atypique n'est indiqué qu'en cas de risque auto ou hétéro-agressif imminent, de participation anxieuse importante ou d'altération franche du fonctionnement, et hors contre-indication (maladie à corps de Lewy, maladie de Parkinson). Les antipsychotiques typiques sont à éviter ; benzodiazépines et antiépileptiques ne sont pas indiqués dans cette cible." },
            { ctx: 'spc_apathie',       nom: 'Apathie',
              conduite: "la distinguer rigoureusement du syndrome dépressif : l'apathie émousse les affects positifs ET négatifs, la dépression associe tristesse et sensibilité accrue aux affects négatifs. Approches non pharmacologiques en priorité (musicothérapie en première intention, activité physique intégrée à une prise en charge individualisée). La seule molécule retenue par le groupe d'experts est le méthylphénidate dans la maladie d'Alzheimer, hors AMM, sur ordonnance sécurisée (28 jours non renouvelables), après bilan cardiologique." },
            { ctx: 'spc_depression',    nom: 'Dépression ou anxiété associée',
              conduite: "aucune molécule ne dispose d'une preuve robuste dans cette indication ; le consensus retient les ISRS — sertraline, escitalopram, citalopram —, la sertraline pour sa titration progressive et son moindre effet sur le QTc. Éviter la paroxétine (la plus anticholinergique) et la fluoxétine (demi-vie longue), toutes deux inhibitrices du CYP2D6. Les benzodiazépines n'ont aucune indication en traitement de fond de l'anxiété, seulement en usage ponctuel." },
            { ctx: 'spc_insomnie',      nom: 'Troubles du sommeil, inversion nycthémérale',
              conduite: "d'abord les règles d'hygiène veille/sommeil (réduction du temps passé au lit, sieste courte de moins de 30 minutes, activité physique diurne, exposition à la lumière du jour), et la luminothérapie, qui améliore le rythme circadien. Chercher une douleur : un antalgique de palier 1 au coucher est une alternative documentée. Si un médicament s'impose, la mélatonine à libération prolongée à partir de 2 mg (les compléments alimentaires dosés sous 2 mg ne sont pas recommandés) ; les benzodiazépines anxiolytiques n'ont pas leur place comme hypnotique." },
            { ctx: 'spc_desinhibition', nom: 'Désinhibition, errance',
              conduite: "vérifier d'abord l'absence de cause iatrogène : agonistes dopaminergiques, dopathérapie et prégabaline peuvent induire des comportements sexuels inappropriés. Sécuriser l'environnement, créer des activités occupationnelles et sociales. En cas de comportement sexuel inapproprié retentissant, la paroxétine jusqu'à 20 mg est la seule situation où cet ISRS est recommandé. Pour une déambulation sévère résistant aux approches non médicamenteuses, l'avis des experts propose la gabapentine jusqu'à 300 mg par jour ou l'acide valproïque." },
            { ctx: 'spc_tca',           nom: 'Troubles du comportement alimentaire',
              conduite: "les troubles de la déglutition, la dénutrition et la perte de poids ne sont pas des troubles du comportement alimentaire et relèvent de leur propre démarche. Avant de conclure : état bucco-dentaire, douleur, traitement anorexigène à réévaluer, prise médicamenteuse en début de repas au goût désagréable (la différer en fin de repas), textures modifiées rendant l'aliment non identifiable. Les traitements pharmacologiques ont montré peu d'intérêt, hors dégénérescence lobaire fronto-temporale." }
        ];
        const declares = SPC.filter(x => ctxClinique.includes(x.ctx));
        if (declares.length > 0) {
            const items = declares.map(x =>
                `<li><b>${escapeHtml(x.nom)}</b> — ${escapeHtml(x.conduite)}</li>`).join('');
            addAlert('alertes-eviter', `<div class="alert alert-info border-info shadow-sm">
                <strong>🧠 Symptômes psycho-comportementaux déclarés (${declares.length}) — conduite de première intention</strong>
                <span class="badge bg-secondary float-end" style="font-size:0.65em;">SFGG/FCM/SF3PA 2024</span>
                <br><span class="small">Avant tout psychotrope : rechercher une cause organique ou iatrogène, puis les approches non médicamenteuses. Le psychotrope ne vient qu'ensuite, à dose minimale et pour une durée définie — l'antipsychotique atypique est prévu pour 3 mois à la dose minimale efficace avec arrêt progressif (AMM de la rispéridone : 6 semaines).</span>
                <ul class="mb-0 mt-1 small">${items}</ul>
            </div>`, 'eviter');
        }

        // Garde-fous armés par un symptôme DÉCLARÉ.
        //
        // Ces trois messages ont une source unique — les recommandations SFGG/FCM/SF3PA
        // de septembre 2024 — et c'est elle qui décide de la molécule nommée, pas le
        // raisonnement de bon sens. Deux des trois disaient autre chose avant relecture
        // du texte : l'apathie visait l'antipsychotique quand le document incrimine les
        // ISRS, et le sommeil condamnait les « apparentés » alors que le document leur
        // reconnaît deux études favorables. Une alerte qui nomme une classe s'aligne sur
        // la source ou ne la nomme pas.
        const _classeDe = (cle) => activeMeds.filter(m => {
            const d = sanitizeText(m.dci), c = sanitizeText(m.classe || '');
            try { return matchesDrugClass(d, c, cle); } catch (e) { return false; }
        }).map(m => escapeHtml(m.dci.toUpperCase()));

        // Le rapport PDF coupe une alerte « warning » à 450 caractères, à la fin d'une
        // phrase. Un encart unique portant trois volets y perdrait les deux derniers —
        // et c'est justement le volet zopiclone, celui que la lecture du document a
        // corrigé, qui disparaîtrait derrière le volet benzodiazépine. Chaque famille
        // reçoit donc SON alerte : elle ne nomme que les molécules qu'elle concerne, et
        // dispose de son propre budget. Ce n'est pas le « une alerte par symptôme » que
        // l'encart groupé écarte — c'est une alerte par CONDUITE distincte.
        const _spcAlerte = (titre, corps) => addAlert('alertes-eviter',
            `<div class="alert alert-warning border-warning shadow-sm">
                <strong>⚠️ ${titre}</strong>
                <span class="badge bg-secondary float-end" style="font-size:0.65em;">SFGG/FCM/SF3PA 2024</span>
                <br><span class="small">${corps}</span>
            </div>`, 'eviter');

        // Apathie. Le document est explicite sur deux points qui vont à rebours de
        // l'intuition : les ISRS, prescrits ici en croyant traiter une dépression,
        // POURRAIENT accroître l'apathie (Anand 2018) ; et la seule molécule que le
        // groupe d'experts retienne est le méthylphénidate, hors AMM.
        if (ctxClinique.includes('spc_apathie')) {
            const isrs = _classeDe('isrs');
            const psy = [...new Set(_classeDe('antipsychotique').concat(_classeDe('benzodiazepine')))];
            if (isrs.length > 0) {
                _spcAlerte("Apathie déclarée sous ISRS : distinguer l'apathie de la dépression",
                    `Les ISRS figurent parmi les molécules qui <b>pourraient accroître le niveau d'apathie</b> (Anand 2018) — concerné : <b>${isrs.join(', ')}</b>. Le risque est de traiter comme une dépression ce qui est un syndrome apathique : l'apathie émousse les affects positifs comme négatifs, la dépression associe une tristesse de l'humeur et une sensibilité accrue aux affects négatifs. Réévaluer l'indication avant d'augmenter la dose.`);
            }
            if (psy.length > 0) {
                // « psychotrope sédatif » et non « antipsychotique ou benzodiazépine » :
                // la clé `benzodiazepine` capte aussi les apparentés (zopiclone), et un
                // titre qui nomme une classe à laquelle la molécule listée n'appartient
                // pas est exactement le défaut que l'audit des titres poursuit.
                _spcAlerte("Apathie déclarée sous psychotrope sédatif",
                    `L'apathie n'est une indication ni d'antipsychotique, ni de benzodiazépine ou apparenté, et la sédation qu'ils induisent en aggrave l'expression. Concerné : <b>${psy.join(', ')}</b>. Réévaluer l'indication qui a motivé la prescription. Les approches non pharmacologiques sont prioritaires ; la seule molécule retenue par le groupe d'experts est le méthylphénidate dans la maladie d'Alzheimer, hors AMM, après bilan cardiologique.`);
            }
        }
        // Troubles du sommeil. Le document ne met pas toutes les molécules sur le même
        // plan : les benzodiazépines ANXIOLYTIQUES n'ont pas leur place comme hypnotique,
        // tandis que la zopiclone à 3,75 mg dispose de deux études favorables sur
        // l'endormissement et leur est jugée supérieure — mais pour 14 à 28 jours, pas
        // pour un traitement de fond.
        if (ctxClinique.includes('spc_insomnie')) {
            // La zopiclone est rattachée en base à la famille des benzodiazépines
            // (« apparenté »). La lister des deux côtés ferait dire au message qu'elle
            // n'a pas sa place ET qu'elle a deux études favorables : c'est précisément
            // la conflation que le document défait. Les Z sont retirés du groupe BZD.
            // Et à l'intérieur des Z, le document ne retient QUE la zopiclone (et
            // l'eszopiclone, indisponible en France) : le zolpidem n'y figure pas. Lui
            // servir la phrase écrite pour la zopiclone reviendrait à lui prêter des
            // données qu'il n'a pas.
            const _nom = m => escapeHtml(m.dci.toUpperCase());
            const zopi  = activeMeds.filter(m => /zopiclone/i.test(m.dci)).map(_nom);
            const zolp  = activeMeds.filter(m => /zolpidem/i.test(m.dci)).map(_nom);
            const zdrug = zopi.concat(zolp);
            const bzd = _classeDe('benzodiazepine').filter(d => !zdrug.includes(d));
            const NON_MEDIC = " Reprendre d'abord l'hygiène veille/sommeil et la luminothérapie, et chercher une douleur — un antalgique de palier 1 au coucher est une alternative documentée.";
            if (bzd.length > 0) {
                _spcAlerte("Trouble du sommeil de la démence traité par benzodiazépine anxiolytique",
                    `Les benzodiazépines anxiolytiques n'ont pas leur place comme hypnotique dans une maladie neurocognitive : efficacité modeste et risque documenté de majoration du trouble neurocognitif en utilisation prolongée (Gomm 2016). Concerné : <b>${bzd.join(', ')}</b>. Elles ne se conçoivent qu'en usage ponctuel.` + NON_MEDIC);
            }
            if (zopi.length > 0) {
                _spcAlerte("Zopiclone dans le trouble du sommeil de la démence : vérifier dose et durée",
                    `C'est la molécule de ce groupe qui dispose de données favorables sur l'endormissement, jugée supérieure aux benzodiazépines anxiolytiques — mais à <b>3,75 mg</b> et pour <b>14 à 28 jours</b>, avec sevrage progressif. Au-delà, les risques prennent le dessus : sédation et chutes, accoutumance, aggravation cognitive, effet paradoxal. Concerné : <b>${zopi.join(', ')}</b>.` + NON_MEDIC);
            }
            if (zolp.length > 0) {
                _spcAlerte("Zolpidem dans le trouble du sommeil de la démence : hors recommandation",
                    `Parmi les apparentés, seule la zopiclone est retenue par les recommandations dans cette indication — le zolpidem n'y figure pas et ne bénéficie donc pas de ces données. Concerné : <b>${zolp.join(', ')}</b>. Réévaluer l'indication et planifier une décroissance.` + NON_MEDIC);
            }
            if (bzd.length + zopi.length + zolp.length > 0) {
                // La mélatonine est l'alternative médicamenteuse du document ; elle est
                // portée une seule fois, quel que soit le nombre d'hypnotiques en cours.
                addAlert('alertes-eviter', `<div class="alert alert-info border-info shadow-sm">
                    <strong>💊 Alternative médicamenteuse dans le trouble du sommeil de la démence</strong>
                    <span class="badge bg-secondary float-end" style="font-size:0.65em;">SFGG/FCM/SF3PA 2024</span>
                    <br><span class="small">Si un médicament reste nécessaire : mélatonine à libération prolongée à partir de 2 mg, une à deux heures avant le coucher. Les compléments alimentaires dosés sous 2 mg ne sont pas recommandés — dosages incertains et mise en garde de nutrivigilance de l'ANSES.</span>
                </div>`, 'eviter');
            }
        }
        // Désinhibition. Trois classes peuvent la PRODUIRE : le document signale que les
        // agonistes dopaminergiques, la dopathérapie et la prégabaline sont pourvoyeurs
        // de comportements sexuels inappropriés. Une désinhibition déclarée chez un
        // patient qui en reçoit une est d'abord une piste iatrogène.
        if (ctxClinique.includes('spc_desinhibition')) {
            const dopa = _classeDe('dopaminergique');
            const preg = activeMeds.filter(m => /pregabaline/i.test(sanitizeText(m.dci)))
                                   .map(m => escapeHtml(m.dci.toUpperCase()));
            const inducteurs = [...new Set(dopa.concat(preg))];
            if (inducteurs.length > 0) {
                addAlert('alertes-eviter', `<div class="alert alert-warning border-warning shadow-sm">
                    <strong>⚠️ Désinhibition déclarée sous traitement pourvoyeur</strong>
                    <span class="badge bg-secondary float-end" style="font-size:0.65em;">SFGG/FCM/SF3PA 2024</span>
                    <br><span class="small">Agonistes dopaminergiques, dopathérapie et prégabaline sont signalés comme pourvoyeurs de comportements sexuels inappropriés. Concerné : <b>${inducteurs.join(', ')}</b>. Avant d'ajouter un psychotrope, examiner la responsabilité de ce traitement et la possibilité d'en réduire la dose — la cause iatrogène se traite en la retirant, pas en la couvrant.</span>
                </div>`, 'eviter');
            }
        }

        // MBI — les symptômes comportementaux d'apparition TARDIVE et persistants ne
        // sont pas un trouble psychiatrique primaire : ils précèdent souvent le déclin
        // cognitif. Le message vise à éviter qu'on les traite comme une psychiatrie de
        // l'adulte jeune.
        if (ctxClinique.includes('mbi')) {
            addAlert('alertes-eviter', `<div class="alert alert-info border-info shadow-sm">
                <strong>🧠 Trouble comportemental émergent (MBI) — évaluation cognitive</strong>
                <span class="badge bg-secondary float-end" style="font-size:0.65em;">MBI-C</span>
                <br><span class="small">Des symptômes comportementaux apparus après 50 ans et persistant au moins six mois, chez un patient sans trouble psychiatrique antérieur, constituent un marqueur de risque de déclin cognitif — et non un trouble psychiatrique primaire. Proposer une évaluation cognitive plutôt que d'instaurer un psychotrope au long cours, et réévaluer les traitements déjà en place à cette lumière.</span>
            </div>`, 'eviter');
        }
    }

    // Médicaments abaissant le seuil épileptogène (si épilepsie active)
    // Données lues depuis MASTER_DB champ epileptogene (eleve/modere/faible)
    if (activeComorbs.includes('PAT_015')) {
        let found = [];
        activeMeds.forEach(m => {
            let ref = m.db_ref || {};
            if (ref.epileptogene) {
                let niveau = ref.epileptogene === 'eleve' ? '🔴' : ref.epileptogene === 'modere' ? '🟠' : '🟡';
                found.push({ med: escapeHtml(m.dci.toUpperCase()), desc: escapeHtml(ref.epileptogene_desc || ref.epileptogene), niveau: niveau });
            }
        });
        if (found.length > 0) {
            found.sort((a, b) => a.niveau < b.niveau ? -1 : 1); // élevé en premier
            let list = found.map(f => `<li>${f.niveau} <b>${f.med}</b> — ${f.desc}</li>`).join('');
            addAlert('alertes-eviter', `<div class="alert alert-danger alert-stopp shadow-sm"><strong>🚨 Médicaments abaissant le seuil épileptogène</strong>
                <span class="badge bg-secondary float-end" style="font-size:0.65em;">Epilepsie active</span>
                <br><span class="small">Patient épileptique — les médicaments suivants augmentent le risque de crise :</span>
                <ul class="mb-0 ps-3 small">${list}</ul>
            </div>`, 'eviter');
        }
    }

    // =========================================================
    // 3a. DÉTECTION CASCADE IATROGÉNIQUE
    // =========================================================
    {
        const cascadePatterns = [
            // NB : la combinaison IEC + bêtabloquant + diurétique est un SOCLE THÉRAPEUTIQUE légitime
            // dans l'IC/HTA (ESC 2021/2023). On ne la traite donc plus comme une cascade iatrogène.
            // La détection d'hypotension / chutes iatrogène est couverte par les alertes
            // spécifiques (EV_K01, EV_K02, dashboard polypharmacie).
            // Les DOPAMINERGIQUES ajoutés à un neuroleptique relèvent de STOPP D23, porté par
            // SUP_STOP_015 (qui exige l'agent causal) : les garder ici faisait sortir la même
            // cascade deux fois. Ce bloc garde les CORRECTEURS ANTICHOLINERGIQUES, que la
            // règle STOPP ne couvre pas — et qui ajoutent une charge atropinique au sujet âgé.
            { trigger: ['neuroleptique', 'antipsychotique'],
              effect: 'syndrome extrapyramidal', cascade: ['trihexyphenidyle', 'tropatepine', 'biperidene'],
              desc: 'Neuroleptique → Syndrome extrapyramidal → Ajout d\'un correcteur anticholinergique (charge atropinique, confusion, rétention). Privilégier la réduction ou le changement du neuroleptique plutôt que l\'ajout.' },
            // Ne PAS employer ici la clé générique « antimuscarinique » : par inclusion
            // de sous-chaîne elle atteint l'alias « antimuscariniqueinhale » et capte les
            // LAMA de la BPCO (uméclidinium, tiotropium). Un patient sous Incruse se
            // voyait annoncer une cascade « antimuscarinique vésical → confusion →
            // antipsychotique » qui ne le concernait pas. Les DCI vésicales sont nommées.
            { trigger: ['oxybutynine', 'solifenacine', 'toltérodine', 'tolterodine', 'fesoterodine', 'trospium', 'flavoxate'],
              effect: 'confusion / rétention urinaire', cascade: ['antipsychotique', 'neuroleptique'],
              desc: 'Antimuscarinique vésical → Confusion et/ou rétention urinaire → Ajout d\'un antipsychotique pour « agitation ». Cascade classique : le trouble du comportement est ICI iatrogène. Arrêter l\'antimuscarinique (mirabégron ou rééducation périnéale) AVANT d\'ajouter un neuroleptique, dont la surmortalité chez le dément est établie.' },
            { trigger: ['diuretique'],
              effect: 'hypokaliémie/déshydratation', cascade: ['potassium', 'sel'],
              desc: 'Diurétique → Hypokaliémie → Ajout potassium. Réévaluer l\'indication du diurétique, vérifier les doses.' },
            { trigger: ['opioid'],
              effect: 'constipation', cascade: ['laxatif'],
              desc: 'Opioïde → Constipation → Ajout laxatif. Si opioïde non indispensable, envisager rotation ou déprescription.' },
            { trigger: ['inhibiteurscholinesterase', 'donepezil', 'rivastigmine', 'galantamine'],
              effect: 'troubles digestifs', cascade: ['antiemetique', 'metoclopramide', 'domperidone'],
              desc: 'Anti-Alzheimer → Nausées/Diarrhées → Ajout antiémétique (risque extrapyramidal). Réévaluer le bénéfice de l\'anticholinestérasique.' },
            { trigger: ['ains'],
              effect: 'HTA/gastropathie', cascade: ['ipp', 'antihypertenseur'],
              desc: 'AINS → HTA secondaire + Gastropathie → Ajout IPP + Majoration antihypertenseur. Préférer le paracétamol.' },
            { trigger: ['corticoide'],
              effect: 'hyperglycémie/ostéoporose', cascade: ['insuline', 'antidiabetique', 'bisphosphonate'],
              desc: 'Corticoïde → Hyperglycémie + Ostéoporose → Ajout antidiabétique + Bisphosphonate. Évaluer la possibilité de sevrage.' }
            // Retiré : « BZD → somnolence/chutes », sans médicament de cascade. Une cascade
            // est un effet indésirable TRAITÉ par un second médicament ; celle-ci n'en avait
            // pas, et se déclenchait sur l'hypnotique seul. Elle redisait donc, sous un nom
            // qui n'était pas le sien, ce que portent déjà STOPP D8/D11/K1/K4 et le
            // protocole de déprescription — sur une zopiclone, c'était la cinquième carte.
            // Toute entrée de cette table DOIT nommer un médicament de cascade.
        ];

        let cascadeAlerts = [];
        cascadePatterns.forEach(p => {
            let triggerMeds = activeMeds.filter(m => p.trigger.some(cls => matchesDrugClass(sanitizeText(m.dci), sanitizeText(m.classe || ''), cls)));
            if (triggerMeds.length === 0) return;
            const triggerDcis = new Set(triggerMeds.map(m => sanitizeText(m.dci)));
            let cascadeMeds = p.cascade.length > 0 ? activeMeds.filter(m => !triggerDcis.has(sanitizeText(m.dci)) && p.cascade.some(cls => matchesDrugClass(sanitizeText(m.dci), sanitizeText(m.classe || ''), cls))) : [];
            if (p.cascade.length > 0 && cascadeMeds.length === 0) return;
            let trigNames = triggerMeds.map(m => m.dci.toUpperCase()).join(', ');
            let cascNames = cascadeMeds.length > 0 ? cascadeMeds.map(m => m.dci.toUpperCase()).join(', ') : '';
            cascadeAlerts.push({ trigger: trigNames, cascade: cascNames, effect: p.effect, desc: p.desc });
        });

        if (cascadeAlerts.length > 0) {
            let cascadeHtml = cascadeAlerts.map(c =>
                `<li class="mb-2"><span class="text-danger fw-bold">${c.trigger}</span> → ${c.effect}${c.cascade ? ` → <span class="text-warning fw-bold">${c.cascade}</span>` : ''}
                <br><small class="text-muted">${c.desc}</small></li>`
            ).join('');
            addAlert('alertes-eviter', `<div class="alert alert-warning border-warning shadow-sm">
                <strong>🔄 Cascades iatrogéniques détectées (${cascadeAlerts.length})</strong>
                <span class="badge bg-secondary float-end" style="font-size:0.65em;">Rochon 1997 / Scott 2015</span>
                <ul class="mb-0 ps-3 mt-1">${cascadeHtml}</ul>
            </div>`, 'eviter');
        }
    }

    // =========================================================
    // 3a-bis. DÉPRESCRIPTION GUIDÉE (BZD / Opioïdes / IPP / Statines)
    // =========================================================
    {
        const deprescriptionGuides = [];

        // BZD / Z-drugs — rapport d'élaboration HAS, juin 2015 (texte intégral) : 5-10 % toutes les
        // 1-2 semaines (NICE, repris p. 11), 4 à 10 semaines (p. 27), suivi p. 27-28. Le rapport ne
        // décrit JAMAIS le passage à une demi-vie courte avant le sevrage : la seule substitution
        // citée est l'inverse (diazépam, cas choisis, p. 11, 17, 20, 27).
        // La clé `benzodiazepine` couvre les hypnotiques Z ; « hypnotique » captait en plus, par le
        // libellé, la doxylamine et le phénobarbital, qui recevaient ce protocole.
        // Sont hors sujet : traitement < 1 mois (démarche HAS au-delà de 30 jours), catatonie et soins
        // palliatifs (comme EV_D08), clobazam et clonazépam dans l'épilepsie (HAS p. 44 : anxiété, insomnie).
        const _bzdLongue = d => /^(diazepam|clorazepate|prazepam|nordazepam|clobazam|clonazepam|chlordiazepoxide|nitrazepam)$/.test(d);
        const bzdMeds = activeMeds.filter(m => {
            const d = sanitizeText(m.dci);
            if (!matchesDrugClass(d, sanitizeText(m.classe || ''), 'benzodiazepine')) return false;
            if ((m.precisions || {}).duree === 'courte') return false;
            return !(/^(clobazam|clonazepam)$/.test(d) && activeComorbs.includes('PAT_015'));
        });
        if (bzdMeds.length > 0 && (isFragile || patientAge >= 75 || isChecked('chkChutes'))
            && !activeComorbs.includes('PAT_030') && !isChecked('chkPalliatif') && !isChecked('chkCatatonie')) {
            const nonLongues = bzdMeds.filter(m => !_bzdLongue(sanitizeText(m.dci)));
            const longues = bzdMeds.filter(m => _bzdLongue(sanitizeText(m.dci)));
            deprescriptionGuides.push({
                meds: bzdMeds.map(m => m.dci.toUpperCase()).join(', '),
                classe: 'Benzodiazépines / Z-drugs',
                color: 'info',
                protocol: `<b>Protocole de sevrage</b> (prise quotidienne depuis plus de 30 jours) : décroître la molécule en cours, de 5 à 10 % toutes les 1 à 2 semaines ou d'un huitième toutes les 2 semaines, par paliers plus petits aux faibles doses. Durée : environ 10 semaines à 10 % par semaine, plusieurs mois à un rythme plus lent.
                    <br><b>Plus lent et suivi renforcé</b> si dépression, insomnie chronique, trouble anxieux, troubles cognitifs, échec antérieur ou alcool. Symptômes de sevrage : prolonger le palier ; s'ils sont importants, revenir à la dose précédente.`
                    + (longues.length > 0 ? `<br><b>Demi-vie longue (${longues.map(m => m.dci.toUpperCase()).join(', ')})</b> : ne pas passer à une demi-vie courte avant le sevrage.` : '')
                    + (nonLongues.length > 0 ? `<br><b>Passage au diazépam</b> : pas systématique. À réserver aux échecs de la décroissance directe, à une forte dépendance ou à un dosage qui ne se fractionne pas, après contrôle de la fonction hépatique. Chez le sujet âgé, sa demi-vie s'allonge (accumulation, chutes) : avis spécialisé.` : '')
                    + `<br><b>Suivi :</b> une semaine après la première baisse, puis à chaque palier, et jusqu'à 6 mois après l'arrêt. Une simple réduction de dose est déjà un bénéfice.
                    <br><em>Accompagnement :</em> hygiène du sommeil et TCC, qui améliorent les chances d'arrêt. Aucun médicament de remplacement systématique : mélatonine au cas par cas, pas d'antihistaminique (charge anticholinergique).
                    <br><em>Rythme plus rapide publié dans l'insomnie (deprescribing.org 2018) :</em> 25 % toutes les 2 semaines, puis 12,5 % en fin de sevrage.`,
                source: 'HAS, juin 2015'
            });
        }

        // Opioïdes
        const opioidMeds = activeMeds.filter(m => matchesDrugClass(sanitizeText(m.dci), sanitizeText(m.classe || ''), 'opioid'));
        if (opioidMeds.length > 0 && (isFragile || patientAge >= 80)) {
            deprescriptionGuides.push({
                meds: opioidMeds.map(m => m.dci.toUpperCase()).join(', '),
                classe: 'Opioïdes',
                color: 'info',
                protocol: `<b>Réévaluation systématique :</b> Évaluer le bénéfice antalgique (EVA). Si douleur non cancéreuse chronique > 3 mois, envisager sevrage progressif.
                    <br>Réduction de 10% de la dose totale par semaine. Surveiller syndrome de sevrage (agitation, diarrhée, myalgies).
                    <br><em>Alternatives :</em> Paracétamol, TENS, kinésithérapie, duloxétine (si douleur neuropathique).`,
                source: 'CDC 2022 / Sociétés de douleur'
            });
        }

        // IPP au long cours
        const ippMeds = activeMeds.filter(m => matchesDrugClass(sanitizeText(m.dci), sanitizeText(m.classe || ''), 'ipp'));
        if (ippMeds.length > 0 && !isChecked('chkAtcdUlcere') && !activeComorbs.includes('PAT_021')) {
            let hasIndicationIPP = patientHasMedClass('ains') || patientHasMedClass('anticoag') || patientHasMedClass('antiagreg');
            if (!hasIndicationIPP) {
                deprescriptionGuides.push({
                    meds: ippMeds.map(m => m.dci.toUpperCase()).join(', '),
                    classe: 'IPP (sans indication claire)',
                    color: 'warning',
                    protocol: `<b>Sevrage :</b> Réduction à demi-dose pendant 4 semaines, puis passage à la demande, puis arrêt.
                        <br>Risque rebond acide : prévenir le patient (brûlures transitoires 1-2 semaines).
                        <br><em>Risques IPP au long cours :</em> Hyponatrémie, hypomagnésémie, carence B12/fer, fractures ostéoporotiques, C. difficile.`,
                    source: 'deprescribing.org / HAS'
                });
            }
        }

        // Statines chez le très fragile (CFS ≥ 7) sans ATCD cardiovasculaire.
        // NB : ne PAS utiliser matchesDrugClass(...,'statine') — « statine » est
        // sous-chaîne de « cilaSTATINE » (imipénem/cilastatine, antibiotique) →
        // faux positif. Tous les vrais statines finissent en « -vastatine »
        // (cilastatine n'a pas le « va ») ; la classe « Statine » les couvre aussi.
        const statinMeds = activeMeds.filter(m => {
            const d = sanitizeText(m.dci), cl = sanitizeText(m.classe || '');
            return /vastatine/.test(d) || cl.includes('statine');
        });
        if (statinMeds.length > 0 && getVal('scoreCFS') >= 7 && !activeComorbs.some(c => ['PAT_004', 'PAT_007', 'PAT_008'].includes(c))) {
            deprescriptionGuides.push({
                meds: statinMeds.map(m => m.dci.toUpperCase()).join(', '),
                classe: 'Statines (patient très fragile, prévention primaire)',
                color: 'info',
                protocol: `<b>Recommandation :</b> Chez le patient très fragile (CFS ≥ 7) en prévention primaire, le bénéfice des statines est incertain.
                    <br>Arrêt envisageable après discussion avec le patient/famille. Pas de protocole de sevrage nécessaire.`,
                source: 'STOPPFrail 2017 / Holmes 2015'
            });
        }

        if (deprescriptionGuides.length > 0) {
            let depHtml = deprescriptionGuides.map(d =>
                `<div class="alert alert-${d.color} py-2 mb-2 shadow-sm" style="border-left:4px solid;">
                    <strong>${d.classe} : ${d.meds}</strong>
                    <span class="badge bg-dark float-end" style="font-size:0.6em;">${d.source}</span>
                    <br><small>${d.protocol}</small>
                </div>`
            ).join('');
            addAlert('alertes-eviter', `<div class="card mb-2 shadow-sm">
                <div class="card-header py-2" style="background:linear-gradient(135deg,#ffecd2,#fcb69f);"><strong>📋 Protocoles de déprescription guidée (${deprescriptionGuides.length})</strong></div>
                <div class="card-body p-2">${depHtml}</div>
            </div>`, 'eviter');
        }
    }

    // ── Dopathérapie : ce que l'association déclarée contient déjà ────────────
    // Une ligne « Lévodopa + carbidopa + entacapone » EST un inhibiteur de la COMT : y
    // ajouter l'entacapone ou l'opicapone double l'inhibition (RCP Ongentys : ne pas
    // associer deux inhibiteurs de la COMT). Et un second inhibiteur de la
    // décarboxylase est soit une saisie en double, soit une redondance. Table déclarée,
    // la couleur vient de l'entrée.
    {
        const DOUBLONS_DOPA = [
            { test: (a, d) => a.icomt && /^(entacapone|opicapone|tolcapone)$/.test(d), severite: 'warning',
              titre: 'Double inhibition de la COMT',
              texte: (a, dp) => `L'association déclarée (lévodopa ${a.libelle}) contient déjà de l'entacapone ; ${dp} y ajoute un second inhibiteur de la COMT. Ne pas associer deux inhibiteurs de la COMT (RCP Comtan, Ongentys) : dyskinésies, hypotension orthostatique, sans gain attendu.` },
            { test: (a, d) => d === 'carbidopa' && a.ddc === 'carbidopa', severite: 'info',
              titre: 'Carbidopa saisie deux fois',
              texte: (a) => `La carbidopa est déjà contenue dans l'association déclarée (lévodopa ${a.libelle}) : la ligne séparée est vraisemblablement une double saisie, à retirer de l'ordonnance analysée.` },
            { test: (a, d) => d === 'carbidopa' && a.ddc === 'benserazide', severite: 'warning',
              titre: 'Deux inhibiteurs de la dopa-décarboxylase',
              texte: (a) => `La lévodopa est déclarée associée au bensérazide, et de la carbidopa est prescrite en plus : deux inhibiteurs de la décarboxylase périphérique, sans bénéfice attendu. Vérifier l'ordonnance.` }
        ];
        activeMeds.forEach(m => {
            const a = (typeof associationDopa === 'function') ? associationDopa(m) : null;
            if (!a) return;
            activeMeds.forEach(o => {
                if (o === m) return;
                const d = sanitizeText(o.dci);
                DOUBLONS_DOPA.forEach(r => {
                    if (!r.test(a, d)) return;
                    addAlert('alertes-eviter', `<div class="alert alert-${r.severite} shadow-sm"><strong>${r.severite === 'info' ? 'ℹ️' : '⚠️'} ${escapeHtml(r.titre)} : ${escapeHtml(o.dci.toUpperCase())}</strong>
                        <br><span class="small">${escapeHtml(r.texte(a, o.dci.toLowerCase()))}</span></div>`, 'eviter');
                });
            });
        });
    }

    // =========================================================
    // 3a-bis. DÉTECTION DE DOUBLONS THÉRAPEUTIQUES (même classe)
    //   — Alerte "A EVITER" lorsque ≥ 2 médicaments d'une même classe
    //     sont co-prescrits sans justification EBM documentée.
    // =========================================================
    if (typeof DRUG_CLASSES !== 'undefined' && typeof matchesDrugClass === 'function') {
        // Classes à surveiller pour doublon — avec justification autorisée éventuelle
        const DUPLICATE_WATCH = [
            { key: 'iec',                          label: 'IEC',                          note: "Association IEC non recommandée (risque hyperK+/IRA ; ESC 2021)." },
            { key: 'ara2',                         label: 'ARA2',                         note: "Association ARA2 non recommandée (ONTARGET, VA NEPHRON-D)." },
            { key: 'betabloquant',                 label: 'Bêtabloquants',                note: "Association BB systémiques non recommandée (bradycardie, hypoTA)." },
            { key: 'isrs',                         label: 'ISRS',                         note: "Association de 2 ISRS = syndrome sérotoninergique (Beers 2023, STOPP D14).", severite: 'danger', exception: "Exception : NaSSA (mirtazapine, miansérine) + ISRS/IRSN n'est PAS un doublon (« California Rocket Fuel » de Stahl 2007 — augmentation potentialisatrice acceptée en dépression résistante chez l'âgé). Cette association sort du DUPLICATE_WATCH." },
            { key: 'irsn',                         label: 'IRSN',                         note: "Association de 2 IRSN non justifiée (sérotoninergique).", severite: 'danger', exception: "Exception : NaSSA (mirtazapine, miansérine) + IRSN n'est PAS un doublon (« California Rocket Fuel »). Cette association sort du DUPLICATE_WATCH." },
            { key: 'antidepresseur_tricyclique',   label: 'Antidépresseurs tricycliques', note: "Association ATC non justifiée (anticholinergique, cardiotox).", severite: 'danger' },
            { key: 'benzodiazepine',               label: 'Benzodiazépines',              note: "Association BZD déconseillée (STOPP D5, Beers 2023) — chutes, confusion.", exception: "Exception parfois : 1 hypnotique court + 1 anxiolytique, mais à éviter chez le sujet âgé." },
            { key: 'ipp',                          label: 'IPP',                          note: "Association IPP non justifiée." },
            { key: 'chelateur_potassium',          label: 'Chélateurs du potassium',      note: "Deux traitements de l'hyperkaliémie associés (résine et cyclosilicate) : cumul du risque d'hypokaliémie et de la charge sodée, sans association évaluée dans les RCP. Relais non soldé ?", severite: 'warning' },
            { key: 'ains',                         label: 'AINS',                         note: "Association AINS formellement contre-indiquée (saignements, IRA).", severite: 'danger' },
            { key: 'antipsychotique',              label: 'Antipsychotiques',             note: "Association neuroleptiques à éviter (QT, sédation, surmortalité démence).", exception: "Exception transitoire possible pendant un switch progressif." },
            { key: 'diuretique_thiazidique',       label: 'Diurétiques thiazidiques',     note: "Association thiazidique non justifiée." },
            { key: 'diuretique_anse',              label: 'Diurétiques de l\'anse',       note: "Association de l\'anse non justifiée." },
            { key: 'opioid',                       label: 'Opioïdes',                     note: "Association opioïdes forts déconseillée (sédation, dépression respiratoire).", exception: "Exception : 1 opioïde fond + 1 opioïde interdose (même DCI ou LP+IR) si douleur chronique cancéreuse." },
            { key: 'statine',                      label: 'Statines',                     note: "Association de statines non justifiée." },
            { key: 'sulfamide_hypoglycemiant',     label: 'Sulfamides hypoglycémiants',   note: "Association sulfamides contre-indiquée (hypoglycémie sévère).", severite: 'danger' },
            { key: 'glinide',                      label: 'Glinides',                     note: "Association glinides non justifiée." },
            { key: 'anticoagulant',                label: 'Anticoagulants curatifs',      note: "Association AOD/AVK/HBPM curative = risque hémorragique majeur.", severite: 'danger', exception: "Exception : bridge AVK/HBPM transitoire péri-opératoire." },
            { key: 'antiagregant',                 label: 'Antiagrégants',                note: "Association d\'antiagrégants = risque hémorragique accru.", exception: "Exception : DAPT post-SCA/stent (aspirine + inhibiteur P2Y12) pendant durée limitée (ESC)." },
            { key: 'macrolide',                    label: 'Macrolides',                   note: "Association macrolides non justifiée." },
            { key: 'fluoroquinolone',              label: 'Fluoroquinolones',             note: "Association FQ non justifiée." },
            { key: 'valproate_salts',              label: 'Sels de valproate (Dépakine / Dépakote / Dépamide)', note: "Association de 2 sels de valproate = surdosage en acide valproïque (hépatotoxicité, hyperammoniémie, thrombopénie). Un seul sel de valproate à la fois.", severite: 'danger' }
        ];

        const dupFound = [];
        // Exception « California Rocket Fuel » (Stahl 2007) :
        // NaSSA (mirtazapine, miansérine) + ISRS/IRSN n'est PAS un doublon thérapeutique
        // mais une potentialisation acceptée en dépression résistante chez l'âgé.
        const NASSA_DCIS = new Set(['mirtazapine', 'mianserine']);
        const hasNaSSA = activeMeds.some(m => NASSA_DCIS.has((m.dci || '').toLowerCase().trim()));
        DUPLICATE_WATCH.forEach(cls => {
            const members = activeMeds.filter(m => {
                const dci = sanitizeText(m.dci || '');
                const classe = sanitizeText(m.classe || '');
                return matchesDrugClass(dci, classe, cls.key);
            });
            // Dédupliquer par DCI (ignorer 2 formes du même médicament : LP + IR)
            let uniqDcis = [...new Set(members.map(m => (m.dci || '').toLowerCase().trim()))];
            // Filtrer NaSSA + ISRS/IRSN (California Rocket Fuel — exception légitime)
            if (hasNaSSA && (cls.key === 'isrs' || cls.key === 'irsn' || cls.key === 'antidepresseur')) {
                uniqDcis = uniqDcis.filter(d => !NASSA_DCIS.has(d));
            }
            // Une association que la base DÉCLARE déjà comme interaction (entrée
            // ddi_interact_v2 de l'une citant l'autre, gravité au moins égale) sort dans
            // l'onglet Interactions : la redire ici en « doublon » faisait deux cartes pour
            // une seule conduite (oxazépam + zopiclone : « Doublon — Benzodiazépines » ET
            // « Co-prescription à risque », la seconde plus grave). Équivalence établie sur
            // les DONNÉES, jamais sur la ressemblance des textes.
            const _rang = { info: 0, warning: 1, danger: 2 };
            const _fiche = d => (MASTER_DB.MEDICAMENTS || []).find(m => sanitizeText(m.dci) === sanitizeText(d));
            const _gravitePaire = (a, b) => {
                const lu = (f, autre) => ((f && f.ddi_interact_v2) || [])
                    .filter(e => (e.dcis || []).some(x => sanitizeText(x) === sanitizeText(autre)))
                    .map(e => _rang[e.severite] ?? 0);
                return Math.max(-1, ...lu(_fiche(a), b), ...lu(_fiche(b), a));
            };
            const _couverte = uniqDcis.length >= 2 && uniqDcis.every((a, i) => uniqDcis.every((b, j) =>
                j <= i || _gravitePaire(a, b) >= (_rang[cls.severite || 'warning'] ?? 1)));
            if (uniqDcis.length >= 2 && !_couverte) {
                dupFound.push({
                    label: cls.label,
                    note: cls.note,
                    exception: cls.exception || '',
                    severite: cls.severite || 'warning',
                    dcis: uniqDcis
                });
            }
        });

        if (dupFound.length > 0) {
            // Bloc 2 — recontextualisation : la bithérapie antipsychotique peut être
            // un choix délibéré (résistance, augmentation clozapine) dans une psychose
            // primaire chronique. On garde l'alerte (risque cumulé QT/métabolique réel)
            // mais on requalifie « à éviter » → « parfois justifié, surveiller ».
            const _ctxDup = (typeof ctx !== 'undefined' && ctx && ctx.contexte_clinique) ? ctx.contexte_clinique : [];
            const _notePsyApsy = _recontexteNotePsy('antipsychotique', _ctxDup);
            dupFound.forEach(d => {
                const dciList = d.dcis.map(x => `<strong>${escapeHtml(x.toUpperCase())}</strong>`).join(' + ');
                const _recontextDup = (d.label === 'Antipsychotiques' && _notePsyApsy)
                    ? `<br><div class="mt-1 p-2 rounded" style="background:#e7f1ff;border-left:3px solid #0d6efd;"><small><strong>${escapeHtml(_notePsyApsy)}</strong></small></div>`
                    : '';
                // Sévérité par classe : un doublon d'anticoagulants curatifs (never event)
                // ne doit pas être gradué comme un doublon de statines. La recontextualisation
                // psychiatrique, quand elle s'applique, redescend l'alerte à `warning`.
                const _dupSev = (_recontextDup ? 'warning' : (d.severite || 'warning'));
                const _dupCritique = _dupSev === 'danger';
                addAlert('alertes-eviter', `<div class="alert alert-${_dupCritique ? 'danger border-danger' : 'warning border-warning'} shadow-sm">
                    <strong>${_dupCritique ? '🔴' : '⚠️'} Doublon thérapeutique — ${escapeHtml(d.label)}</strong>
                    <span class="badge bg-dark float-end" style="font-size:0.65em;">Doublon classe</span>
                    <br><span class="small">${dciList}</span>
                    <br><small>${escapeHtml(d.note)}</small>
                    ${d.exception ? `<br><small class="text-info fst-italic">${escapeHtml(d.exception)}</small>` : ''}
                    ${_recontextDup}
                    <br><span class="badge bg-${_dupCritique ? 'danger' : 'warning text-dark'}" style="font-size:0.7em;">${_recontextDup ? 'Parfois justifié — surveiller' : (_dupCritique ? 'ACTION IMMÉDIATE — vérifier l\'indication des deux lignes' : 'A ÉVITER sauf justification EBM')}</span>
                </div>`, 'eviter');
                d.dcis.forEach(dci => _regAddMed(dci, 'eviter', {
                    severity: _dupSev,
                    text: `Doublon thérapeutique (${d.label}) : ${d.dcis.join(' + ')}`,
                    gravite: 'A EVITER',
                    source: 'Doublon classe'
                }));
            });
        }
    }

    // =========================================================
    // 3b. CONTRE-INDICATIONS MÉDICAMENT / PATHOLOGIE (pathology_rules_v3)
    // =========================================================
    // Une `raison` de contre-indication peut nommer un traitement que le patient ne
    // recoit pas. Dans la demence, la clause « anticholinergique » se justifie par
    // « aggravation cognitive — antagonisme du traitement pro-cholinergique » : chez une
    // patiente sans anticholinesterasique, la seconde moitie de la phrase decrit un
    // antagonisme qui n'a rien a antagoniser. Meme mecanisme declare que
    // CONDUITE_CLAUSES_CONDITIONNELLES et POSO_CLAUSES_CONDITIONNELLES — la clause est
    // retiree quand sa condition est fausse, jamais devinee par ressemblance.
    const RAISON_CLAUSES_CONDITIONNELLES = [
        { clause: /\s*[—-]\s*antagonisme du traitement pro-cholinergique/i,
          present: () => activeMeds.some(m => {
              try { return matchesDrugClass(sanitizeText(m.dci), sanitizeText(m.classe || ''), 'anticholinesterasique'); }
              catch (e) { return false; }
          }) }
    ];
    const _raisonPertinente = (raison) => {
        let out = String(raison || '');
        RAISON_CLAUSES_CONDITIONNELLES.forEach(c => { if (!c.present()) out = out.replace(c.clause, ''); });
        return out.trim();
    };
    if (typeof checkMedContraPathologies === 'function' && activeComorbs.length > 0) {
        activeMeds.forEach(m => {
            // Une forme TOPIQUE n'expose pas aux contre-indications systemiques : le gel
            // de diclofenac ne releve pas de la CI « ulcere gastro-duodenal ». Le marqueur
            // est pose plus haut, a partir de la precision de voie saisie par l'utilisateur.
            if (/VOIE TOPIQUE/.test(m.classe || '')) return;
            const alerts = checkMedContraPathologies(m.dci, m.classe, activeComorbs);
            // Une molécule peut relever de PLUSIEURS clauses d'une même pathologie — la
            // rispéridone est à la fois « antipsychotique » et « anticholinergique » dans
            // la démence à corps de Lewy. Elle sortait alors deux fois pour la même
            // maladie, en « CI » puis en « Déconseillé », le second n'ajoutant rien au
            // premier sinon du bruit. On ne garde que le degré le plus élevé par couple
            // (médicament, pathologie) : le motif retenu est celui qui engage le plus.
            const RANG = { 'CI': 3, 'Déconseillé': 2, 'Prudence': 1 };
            const prefixeDe = g => (String(g).includes('CONTRE-INDICATION') || String(g).includes('ABSOLUE'))
                ? 'CI' : (String(g).includes('PRUDENCE') ? 'Prudence' : 'Déconseillé');
            const plusFort = new Map();
            alerts.forEach(a => {
                const r = RANG[prefixeDe(a.gravite)] || 0;
                if (!plusFort.has(a.patho_nom) || r > plusFort.get(a.patho_nom)) plusFort.set(a.patho_nom, r);
            });
            // Ne garder que le degré le plus fort ne veut pas dire jeter les autres MOTIFS.
            // Une cyamémazine relève, dans la démence, de la clause « anticholinergique »
            // (contre-indication) et de la clause « antipsychotique » (déconseillé) : ne
            // montrer que la première faisait lire une charge atropinique là où le lecteur
            // attend d'abord qu'on lui parle du neuroleptique. Les motifs écartés sont
            // repris sous l'alerte retenue.
            const autresMotifs = new Map();
            alerts.forEach(a => {
                // Un motif DÉJÀ absorbé par une règle du moteur ne doit pas être repris
                // ici : il serait lu deux fois, sur deux cartes voisines.
                if (window._contraPathoAbsorbees
                    && window._contraPathoAbsorbees.has(sanitizeText(m.dci) + '|' + a.patho + '|' + sanitizeText(a.raison || ''))) return;
                if ((RANG[prefixeDe(a.gravite)] || 0) < plusFort.get(a.patho_nom)) {
                    if (!autresMotifs.has(a.patho_nom)) autresMotifs.set(a.patho_nom, []);
                    autresMotifs.get(a.patho_nom).push(_raisonPertinente(a.raison));
                }
            });
            const seenCI = new Set(); // un même médicament peut matcher la CI via sa classe ET son DCI
            alerts.forEach(a => {
                let isSevere = String(a.gravite).includes('CONTRE-INDICATION') || String(a.gravite).includes('ABSOLUE');
                let alertPrefix = prefixeDe(a.gravite);
                if ((RANG[alertPrefix] || 0) < plusFort.get(a.patho_nom)) return;
                // Déjà reportée sous la règle du moteur qui la couvre (voir l'absorption
                // plus haut) : on ne fait pas une seconde carte pour la redire.
                if (window._contraPathoAbsorbees
                    && window._contraPathoAbsorbees.has(sanitizeText(m.dci) + '|' + a.patho + '|' + sanitizeText(a.raison || ''))) return;
                const ciSig = alertPrefix + '|' + a.patho_nom; // = titre affiché ; évite le doublon
                if (seenCI.has(ciSig)) return;
                seenCI.add(ciSig);
                // Enrichir avec source ESC si disponible
                let sourceLabel = 'Pathology Rules';
                if (typeof PATHOLOGY_RULES_DB !== 'undefined' && PATHOLOGY_RULES_DB[a.patho]) {
                    let ref = PATHOLOGY_RULES_DB[a.patho].REFERENCE;
                    if (ref) sourceLabel = ref.split('|')[0].trim();
                    let srcEbm = PATHOLOGY_RULES_DB[a.patho].SOURCES_EBM;
                    if (srcEbm && srcEbm.EVITER) {
                        let termLc = sanitizeText(a.med);
                        for (const [k, v] of Object.entries(srcEbm.EVITER)) {
                            if (sanitizeText(k).includes(termLc) || termLc.includes(sanitizeText(k))) {
                                sourceLabel = v; break;
                            }
                        }
                    }
                }
                // « (Générique) » distingue l'ombrelle de ses sous-types dans le sélecteur ;
                // dans un titre d'alerte, c'est un mot de nomenclature interne servi au
                // lecteur — « CI Syndrome Démentiel (Générique) » ne lui dit rien de plus
                // que « CI Syndrome Démentiel ».
                const pathoAffiche = (typeof nomPathoAffiche === 'function') ? nomPathoAffiche(a.patho_nom) : a.patho_nom;
                addAlert('alertes-eviter', `<div class="alert alert-${isSevere ? 'danger alert-stopp' : 'warning border-warning'} shadow-sm">
                    <strong>${isSevere ? '🚨' : '⚠️'} ${escapeHtml(m.dci.toUpperCase())} — ${alertPrefix} ${escapeHtml(pathoAffiche)}</strong>
                    <span class="badge bg-secondary float-end" style="font-size:0.65em;" title="${sourceLabel}">${sourceLabel.length > 30 ? sourceLabel.substring(0, 30) + '...' : sourceLabel}</span>
                    <br><span class="small">${_raisonPertinente(a.raison)}${a.condition ? ` <em class="text-muted">(${a.condition})</em>` : ''}${(autresMotifs.get(a.patho_nom) || []).length ? `<br><em class="text-muted">Également concerné à un moindre degré : ${(autresMotifs.get(a.patho_nom) || []).join(' ; ')}</em>` : ''}${a.exception ? `<br><em class="text-info">Exception : ${a.exception}</em>` : ''}</span>
                    <br><span class="badge bg-${isSevere ? 'danger' : 'warning'} text-${isSevere ? 'white' : 'dark'}" style="font-size:0.7em;">${a.gravite}</span>
                </div>`, 'eviter');
                // Le registre alimente la synthese : il doit porter le MEME texte que
                // l'ecran — nom de pathologie sans « (Générique) », et raison debarrassee
                // des clauses dont la condition est fausse. Il gardait les deux.
                _regAddMed(m.dci, 'eviter', { severity: isSevere ? 'danger' : 'warning', text: `${alertPrefix} ${pathoAffiche} — ${_raisonPertinente(a.raison)}`, gravite: a.gravite, source: sourceLabel });
            });
        });
    }

    // =========================================================
    // 4. MOTEUR DES INTERACTIONS (TABAC, DDI, ANSM & AUC)
    // =========================================================
    // Paires du thésaurus ANSM repliées dans l'onglet Interactions (cf. plus bas) :
    // l'onglet ANSM doit le DIRE, y compris quand il n'a plus rien d'autre à montrer.
    let _ansmReplies = [];
    // Interactions dont la carte a été assumée : relevées à part dans la synthèse et le PDF.
    let _interactAssumees = [];
    try {
        if (isChecked('chkTabac')) {
            // Liste clinique historique, complétée par les substrats dont DDI-Predictor
            // prédit une baisse d'exposition chez le fumeur (10-20 cigarettes/j).
            let cyp1a2_drugs = ['clozapine', 'olanzapine', 'duloxetine', 'theophylline', 'erlotinib', 'haloperidol', 'fluvoxamine', 'agomelatine'];
            let affected = activeMeds.filter(m => cyp1a2_drugs.some(d => sanitizeText(m.dci).includes(d)) || pkLignes(m.dci, 'ctx:tabac').length);
            if (affected.length > 0) {
                let medNames = affected.map(m => {
                    const p = pkLignes(m.dci, 'ctx:tabac')[0];
                    return escapeHtml(m.dci.toUpperCase()) + (p ? ` <span class="small fw-normal">(AUC ${pkRatio(p.auc)} prédit)</span>` : '');
                }).join(', ');
                addAlert('alertes-auc', `<div class="alert alert-warning border-warning shadow-sm"><strong style="font-size:1.05em; color:#d97706;">🚬 Interaction Tabac (Induction CYP1A2)</strong><br>Le tabagisme accélère le métabolisme et diminue l'exposition à : <b>${medNames}</b>.<br><em class="text-danger small">⚠️ Attention : arrêt brutal = risque de surdosage.</em></div>`, 'auc');
            }
        }

        // Dédoublonnage UI cross-source (alert fatigue, CDS 2024) :
        // une alerte (cible, classe, severite) émise par 2 sources n'est affichée qu'une fois.
        const ddiSeenInteractions = new Set();

        // ── Une interaction est une PAIRE, pas deux cartes ─────────────────────────
        // La base décrit chaque association depuis ses DEUX molécules : lévothyroxine →
        // pantoprazole (« espacer ≥ 4 h ») ET pantoprazole → lévothyroxine (« absorption
        // pH-dépendante, espacer »). Rendues par hôte, elles faisaient deux cartes pour un
        // seul fait — et le thésaurus ANSM en ajoutait une troisième dans l'onglet voisin.
        // Sur un dossier de 13 médicaments, trois des quatre cartes ANSM redisaient une
        // ligne déjà présente.
        // Les cartes sont donc COLLECTÉES puis rendues une fois toutes les sources lues :
        //   • la paire vue depuis la seconde molécule est repliée sous la première, son
        //     commentaire gardé (« vu depuis … ») s'il apporte autre chose ;
        //   • la paire du thésaurus ANSM déjà présente est repliée sous la même ligne,
        //     TEXTE OFFICIEL INCHANGÉ, niveau et source affichés — on déplace la
        //     transcription, on ne la réécrit pas ;
        //   • la gravité retenue est la PLUS FORTE des lectures : replier ne baisse jamais
        //     l'alarme ;
        //   • l'onglet ANSM dit combien de paires il a confiées à l'onglet Interactions.
        // Le registre de synthèse est alimenté AVANT le repli, à l'identique : la synthèse
        // et le bandeau ne changent pas.
        // DCI d'une ligne d'ordonnance, partenaires déclarés compris (sanitisées).
        const _composants = (am) => {
            const a = (typeof associationDopa === 'function') ? associationDopa(am) : null;
            return [sanitizeText(am.dci)].concat(a ? a.partenaires.map(sanitizeText) : []);
        };
        const _cartesV2 = [];
        const _paireVue = new Map();   // paire non ordonnée → groupe qui la porte
        const _clePaire = (a, b) => [sanitizeText(a), sanitizeText(b)].sort().join('||');
        const _RANG_SEV = { info: 1, warning: 2, danger: 3 };
        const _plusFort = (a, b) => ((_RANG_SEV[a] || 0) >= (_RANG_SEV[b] || 0) ? a : b);
        const _RE_CI_ABSOLUE = /CONTRE-?INDICATION ABSOLUE|CI ABSOLUE/i;
        const _regInteractDiffere = [];     // écritures de registre en attente du rendu
        const _pairesAssumees = new Set();  // paires portées par une carte assumée

        // Une forme galénique NON ABSORBÉE ne participe à aucune interaction
        // systémique, ni comme source ni comme partenaire : l'amphotéricine B buvable
        // ne provoque pas l'hypokaliémie que la forme injectable partage avec les
        // diurétiques et les corticoïdes. Le marqueur est posé sur le libellé de
        // classe à partir de la précision de voie (même mécanisme que les AINS topiques).
        const _nonAbsorbe = (med) => /VOIE ORALE NON ABSORBEE/.test(String(med && med.classe || ''));

        // Le libellé de classe d'une entrée ddi_interact_v2 ÉNUMÈRE les molécules que
        // l'entrée couvre, pas celles que le patient prend. Affiché tel quel, il annonce
        // une association inexistante : sous furosémide + venlafaxine, l'entrée
        // « Carbamazépine / IRSS — hyponatrémie (SIADH) » faisait lire au prescripteur
        // le nom d'un antiépileptique absent de l'ordonnance.
        // Quand le libellé nomme une molécule NON prescrite, on n'affiche que sa partie
        // MÉCANISME (après le dernier tiret cadratin) ; le libellé officiel reste
        // accessible en infobulle. Les libellés qui ne nomment qu'une classe
        // (« Macrolides », « AINS ») n'affirment rien de faux et sont conservés.
        // Une interaction dont le dommage est une ANOMALIE BIOLOGIQUE ne se juge pas
        // pareillement selon que le bilan est inconnu ou qu'il est sous les yeux.
        // Sous furosémide + venlafaxine, le cumul SIADH sortait en « interaction
        // critique » chez une patiente dont la natrémie mesurée était à 142 mmol/L :
        // le risque est réel, il n'est pas CONSTITUÉ, et le rouge le disait pourtant.
        //
        // Trois lectures, et une seule règle : le chiffre mesuré parle du patient.
        //   • paramètre anormal   → la sévérité déclarée est maintenue, et la valeur
        //                           est affichée : l'alerte devient un constat ;
        //   • paramètre normal    → `danger` redescend à `warning`, avec la valeur et
        //                           la surveillance à tenir. Rien n'est masqué ;
        //   • paramètre inconnu   → rien ne change. Une absence de dosage n'est pas une
        //                           normalité, et c'est le cas le plus fréquent.
        // La sévérité n'est JAMAIS relevée par ce chemin — un bilan perturbé peut avoir
        // d'autres causes, et le scoring reste seul juge au-dessus du plancher.
        const DDI_MODULATION_BIO = [
            // BIO_002 = natrémie, BIO_001 = kaliémie (et non l'inverse : les deux codes
            // se suivent dans un ordre qui n'est pas celui de l'ionogramme imprimé).
            { motif: /hyponatr|siadh/i,                     bio: 'BIO_002', nom: 'natrémie', unite: 'mmol/L' },
            { motif: /hypokali|hypokali[ée]mi|cumul hypok/i, bio: 'BIO_001', nom: 'kaliémie', unite: 'mmol/L' }
        ];
        // ── Associations sédatives : le risque respiratoire dépend de la DOSE ──────────
        // Benzodiazépine (ou Z) + opioïde, gabapentinoïde + opioïde : le surrisque de décès
        // croît avec la dose de chacun (Park, BMJ 2015 ; Gomes, PLoS Med 2017 et Ann Intern
        // Med 2018). Oxazépam 5 mg + morphine 1 mg n'est pas la même ordonnance qu'oxazépam
        // 60 mg + morphine 60 mg. La gravité de la PAIRE est plafonnée en orange tant que
        // le contexte « dose élevée ou terrain respiratoire » (calculé dans
        // `_buildPatientContext`, porté aussi par SUP_BZD_OPIO_01 / SUP_GABA_01/03) est
        // absent. Toutes les sources sont plafonnées — fiche, thésaurus ANSM, Micromedex —
        // sans que leur texte soit réécrit. Paire déclarée par FAMILLE de précision, jamais
        // par le texte de l'entrée : opioïde + opioïde n'est pas concerné.
        const _famPrecision = (dci) => {
            const am = activeMeds.find(x => sanitizeText(x.dci) === sanitizeText(dci));
            return (am && typeof medPrecisionFamily === 'function') ? medPrecisionFamily(am.classe, am.dci) : null;
        };
        const _PAIRES_SEDATIVES = [
            { a: 'bzd', b: 'opioide', ctx: 'bzd_opioide_dose_elevee' },
            { a: 'gabapentinoide', b: 'opioide', ctx: 'gaba_opioide_dose_elevee' }
        ];
        const _plafondSedatif = (dciA, dciB) => {
            const fa = _famPrecision(dciA), fb = _famPrecision(dciB);
            const p = _PAIRES_SEDATIVES.find(x => (fa === x.a && fb === x.b) || (fa === x.b && fb === x.a));
            if (!p) return null;
            return { plafonne: !ctxClinique.includes(p.ctx) };
        };
        // La note dit ce qui est SU : doses déclarées sous les repères, ou doses manquantes.
        // Une dose non renseignée n'est pas une dose faible — elle est demandée, et la
        // carte reste orange comme pour toute association sédative non qualifiée.
        const _noteSedative = (() => {
            let ds = null;
            try { ds = dosesSedatives(activeMeds); } catch (e) { ds = null; }
            const manquantes = ds ? [...ds.mme.inconnus, ...ds.diazepam.inconnus,
                ...ds.gaba.filter(x => x.dose == null).map(x => x.dci)] : [];
            const tete = manquantes.length
                ? `Dose non renseignée (${manquantes.join(', ')}) : à préciser (✎) pour situer le risque.`
                : `Doses déclarées sous les repères de risque.`;
            return `${tete} Rouge au-delà de 20 mg/j d'équivalent diazépam, à partir de 50 mg/j d'équivalent morphine, de 900 mg/j de gabapentine ou au-delà de 300 mg/j de prégabaline, ou sur BPCO / apnées du sommeil. En deçà : vigilance (sédation, chutes, fréquence respiratoire), pas interaction critique — voir « Doses équivalentes des sédatifs » (onglet Scores).`;
        })();
        const _moduleParBiologie = (classe, commentaire, severite, bioVals, sexePatient) => {
            if (severite !== 'danger') return { severite, note: '' };
            const texte = `${classe} ${commentaire}`;
            for (const r of DDI_MODULATION_BIO) {
                if (!r.motif.test(texte)) continue;
                const v = bioVals && bioVals[r.bio];
                if (v === undefined || v === null || v === '' || isNaN(parseFloat(v))) return { severite, note: '' };
                const val = parseFloat(v);
                // `bioAnormal` rend `null` pour DEUX situations opposées : le paramètre
                // est normal, ou aucune borne n'est publiée pour lui. Les confondre
                // ferait passer « pas de référence » pour « tout va bien ». La présence
                // d'une borne se vérifie donc à part, avant de lire le verdict.
                const aUneBorne = (typeof BIO_NORMES !== 'undefined') && !!BIO_NORMES[r.bio];
                if (!aUneBorne) return { severite, note: '' };
                let anormal = null;
                try { anormal = bioAnormal(r.bio, val, sexePatient); } catch (e) { return { severite, note: '' }; }
                if (anormal) {
                    return { severite, note: `${r.nom.charAt(0).toUpperCase() + r.nom.slice(1)} déjà perturbée chez ce patient : ${val} ${r.unite}. Le risque n'est plus théorique.` };
                }
                return { severite: 'warning',
                         note: `${r.nom.charAt(0).toUpperCase() + r.nom.slice(1)} mesurée à ${val} ${r.unite}, dans les bornes : le risque reste à surveiller, il n'est pas constitué. Contrôler après toute modification de dose.` };
            }
            return { severite, note: '' };
        };

        // ── Un risque de PREMIÈRE DOSE n'est pas un risque en cours ─────────────────
        // GeriaAssist lit une ordonnance, jamais son histoire : il ne sait pas si
        // l'association date d'hier ou de dix ans. Une soixantaine d'entrées
        // `ddi_interact_v2` décrivent pourtant un risque confiné à la MISE EN ROUTE —
        // « hypotension 1ère dose », « réduire la dose à l'initiation » — et sortaient
        // au présent, sous le titre « Co-prescription à risque », chez une patiente
        // sous irbésartan + hydrochlorothiazide depuis des années.
        // Pire : ces deux-là forment une association que l'entrée elle-même déclare
        // RECOMMANDÉE (« Association recommandée en HTA. Surveillance Na+/créat J7 »),
        // et elle était graduée en orange comme un risque de co-prescription.
        //
        // Deux qualificatifs DÉCLARÉS, jamais devinés. La clé est le couple
        // (DCI hôte, libellé de l'entrée) et non le seul libellé : « Bêta-bloquants »
        // est employé par six entrées dont une seule relève de la première dose — les
        // cinq autres parlent de bradycardie ou de masquage d'hypoglycémie, risques
        // permanents. Un couple non déclaré garde son rendu actuel : la table échoue
        // fermée.
        //   • INSTAURATION → la phase est DITE, et la gradation retombe à informatif.
        //     Jamais depuis `danger` : plusieurs risques d'initiation sont de vrais
        //     dangers (digoxine + amiodarone, wash-out de l'Entresto).
        //   • RECOMMANDEE  → l'entrée dit que l'association est une stratégie validée.
        //     Ce qui reste est une surveillance, pas un reproche.
        const _cleDdi = (dciHote, classe) => sanitizeText(dciHote || '') + '|' + sanitizeText(classe || '');
        const DDI_RISQUE_INSTAURATION = new Set([
            // Bloqueur du SRAA ajouté à un diurétique (ou l'inverse) : l'hypotension
            // est celle de la première dose, elle se prévient en réduisant le diurétique
            // et en initiant le soir. Elle ne dit rien d'une association installée.
            'benazepril|diuretiqueshypotension1eredose',
            'candesartan|diuretiqueshypotension1eredose',
            'captopril|diuretiqueshypotension1eredosetcourteaggravante',
            'cilazapril|diuretiqueshypotension1eredose',
            'doxazosine|diuretiqueshypotension1eredose',
            'enalapril|diuretiqueshypotension1eredose',
            'fosinopril|diuretiqueshypotension1eredose',
            'irbesartan|diuretiqueshypotension1eredose',
            'lisinopril|diuretiqueshypotension1eredose',
            'losartan|diuretiqueshypotension1eredose',
            'moexipril|diuretiqueshypotension1eredose',
            'olmesartan|diuretiqueshypotension1eredose',
            'perindopril|diuretiqueshypotension1eredose',
            'prazosine|diuretiqueshypotension1eredose',
            'quinapril|diuretiqueshypotension1eredose',
            'ramipril|diuretiqueseffetadditifhypotenseur',
            'sacubitrilvalsartan|diuretiqueshypotension1eredose',
            'telmisartan|diuretiqueshypotension1eredose',
            'trandolapril|diuretiqueshypotension1eredose',
            'valsartan|diuretiqueshypotension1eredose',
            'zofenopril|diuretiqueshypotension1eredose',
            // Le même fait, vu depuis le diurétique.
            'bumetanide|iecara2hypotension1eredose',
            'torasemide|iecara2hypotension1eredose',
            'furosemide|iecara2',
            'chlortalidone|iecara2hypotension1eredosehyponatremie',
            'hydrochlorothiazide|iecara2hypotension1eredosehyponatremie',
            'indapamide|iecara2hypotension1eredosehyponatremie',
            'trazosine|betabloquants',
            // NE PAS y ajouter « doxazosine / prazosine / terazosine —
            // Antihypertenseurs (cumul hypotension) » ni « isosorbide » : ces entrées
            // décrivent un cumul PERMANENT, dont la première dose n'est que le pic.

            // Chute initiale du DFG sous iSGLT2 associé à un bloqueur du SRAA : 10 à 20 %
            // ATTENDUS et TRANSITOIRES, c'est l'entrée elle-même qui le dit. Le contrôle
            // de créatinine se fait à 1-2 semaines ; passé ce cap, la néphroprotection est
            // le bénéfice recherché, pas un risque à resignaler chaque année.
            'canagliflozin|iecara2synergiecardiorenale',
            'dapagliflozin|iecara2arnisynergiecardiorenalerecommandee',
            'empagliflozin|iecara2arnieffetadditifrenalbeneficecardiorenalmaissurveillance'
            // N'ONT PAS leur place ici, malgré le mot « initiation » dans leur texte —
            // c'est la SURVEILLANCE qui s'y fait à J3-J7, pas le risque qui s'y arrête :
            //   • allopurinol / fébuxostat / fluvastatine / rosuvastatine + AVK :
            //     l'inhibition enzymatique dure tant que les deux molécules coexistent ;
            //   • amiodarone / dronédarone / quinidine + digoxine : idem (P-gp), et
            //     `danger` de surcroît — la table ne descend jamais depuis le rouge ;
            //   • corticoïde + insuline/sulfamide (hyperglycémie) ou + diurétique
            //     (hypokaliémie) : le risque dure autant que la corticothérapie, et
            //     « insulinothérapie transitoire » qualifie le traitement, pas le risque.
        ]);
        const DDI_ASSOCIATION_RECOMMANDEE = new Set([
            // Bloqueur du SRAA + thiazidique : association de première ligne dans l'HTA
            // (ESC/ESH 2024 ; ALLHAT, HYVET, ACCOMPLISH, ASCOT chez le sujet âgé).
            'chlortalidone|iecara2hypotension1eredosehyponatremie',
            'hydrochlorothiazide|iecara2hypotension1eredosehyponatremie',
            'indapamide|iecara2hypotension1eredosehyponatremie',

            // Bloqueur du SRAA + antagoniste minéralocorticoïde : pilier de l'IC à FE
            // réduite et de la MRC diabétique (RALES, EPHESUS, EMPHASIS-HF, PARADIGM-HF,
            // FIDELIO/FIGARO-DKD). L'hyperkaliémie, elle, est un risque PERMANENT : ces
            // entrées ne figurent PAS dans la table précédente et gardent leur bande
            // orange. Seul le titre change — on ne reproche pas une co-prescription qu'on
            // recommande, on en surveille le potassium.
            'benazepril|armdiuretiquesepargneurskkclhyperkaliemie',
            'captopril|armdiuretiquesepargneurskkclhyperkaliemiecumulee',
            'enalapril|armdiuretiquesepargneurskselskclhyperkaliemie',
            'losartan|armdiuretiquesepargneurskkclhyperkaliemiecumulee',
            'ramipril|armdiuretiquesepargneurskselskclhyperkaliemiecumulee',
            'sacubitrilvalsartan|armdiuretiquesepargneurskkclhyperkaliemiecumulee',
            'eplerenone|iecara2arnihyperkaliemiecumuleeassociationhfrefpostidmavecsurveillance',
            'spironolactone|iecara2arnihyperkaliemiecumuleeassociationrecommandeehfrefmrcavecsurveillance',
            'finerenone|iecara2arnihyperkaliemiesurveillanceetroite',

            // Bêtabloquant + ivabradine dans l'IC à FE réduite, FC ≥ 70 sous dose maximale
            // tolérée (SHIFT ; ESC IC 2023). La bradycardie reste à surveiller.
            'bisoprolol|ivabradinehfrefassociesurveillancebradycardie',
            'metoprolol|ivabradinehfrefassocie',

            // Synergies cardiorénales et métaboliques du diabète de type 2 (ESC 2023,
            // ADA 2025) — déjà informatives, mais titrées « co-prescription à risque ».
            'canagliflozin|iecara2synergiecardiorenale',
            'dapagliflozin|iecara2arnisynergiecardiorenalerecommandee',
            'empagliflozin|iecara2arnieffetadditifrenalbeneficecardiorenalmaissurveillance',
            'metformine|isglt2synergiefavorablesurveillancedeshydratation',
            'metformine|glp1rasynergiefavorablepeudhypoglycemie',
            'alogliptine|metformineisglt2synergiefavorable',
            'linagliptine|metformineisglt2synergiefavorable',
            'saxagliptine|metformineisglt2synergiefavorable',
            'sitagliptine|metformineisglt2synergiefavorable',
            'vildagliptine|metformineisglt2synergiefavorable',
            'dulaglutide|isglt2metforminesynergiefavorablecardiorenal',
            'exenatide|isglt2metforminesynergiefavorable',
            'liraglutide|isglt2metforminesynergiefavorable',
            'tirzepatide|isglt2metforminesynergiefavorable',

            // Deux co-prescriptions dont l'entrée dit qu'elles DOIVENT exister.
            'fumarateferreux|vitcsynergieabsorptionx23',
            'prednisone|bisphosphonatescalciumvitdpreventiongioprecommandeesidose75mgjprolonge'

            // ── Deux pièges de lecture, et c'est POUR EUX que cette table est déclarée ──
            // Une expression régulière sur « recommand… » capterait 49 entrées, dont :
            //   • « Association NON recommandée » (amlodipine + vérapamil/diltiazem) et
            //     « Tériparatide NON recommandée en 1ère ligne » (prednisone) — elle ferait
            //     lire l'inverse exact de ce que l'entrée dit ;
            //   • huit entrées où le mot porte sur AUTRE CHOSE que l'association :
            //     « gastroprotection IPP recommandée » (aspirine + ISRS, qui est un risque
            //     hémorragique), « contraception mécanique recommandée » (dexaméthasone),
            //     « méthode alternative recommandée » (oxcarbazépine — échec contraceptif),
            //     « chambre d'inhalation recommandée » (fluticasone), « génotypage
            //     recommandé » (phénytoïne), « recommandation BSR » (méthotrexate + alcool,
            //     qui est une CI relative), « FDA/EMA recommandent ÉVITER » (esoméprazole +
            //     clopidogrel), « espacer les prises » (phosphate d'aluminium).
            // EXCLUE volontairement : « Semaglutide >> iSGLT2 / Metformine / iDPP4 » —
            // l'entrée couvre trois partenaires, deux recommandés et un DÉCONSEILLÉ
            // (redondance sémaglutide + iDPP4). Un commentaire unique servant plusieurs
            // `dcis` ne peut pas être qualifié en bloc : il faudrait scinder l'entrée,
            // remède habituel de cette famille.
        ]);

        const _libelleInteraction = (g) => {
            const classe = String(g.classe || '').trim();
            const nclasse = sanitizeText(classe);
            const cite = (g.absents || []).some(d => d.length > 5 && nclasse.includes(d));
            if (!cite || !classe) return { texte: classe, complet: '' };
            const i = classe.lastIndexOf('—');
            const mecanisme = i > 0 ? classe.slice(i + 1).trim() : '';
            if (mecanisme.length >= 4) return { texte: mecanisme, complet: classe };
            // Pas de partie mécanisme exploitable : on ne garde aucune énumération.
            return { texte: 'Interaction documentée', complet: classe };
        };

        activeMeds.forEach(m => {
            let ref = m.db_ref; if(!ref) return;
            if (_nonAbsorbe(m)) return;

            // ------ Schéma v2 structuré (ddi_interact_v2) ------
            // Chaque entrée : { classe, dcis:[], commentaire, severite } — on matche uniquement sur
            // les DCIs nominatives, avec self-guard sur la source (DCI + classe du médicament courant).
            if (Array.isArray(ref.ddi_interact_v2) && ref.ddi_interact_v2.length > 0) {
                const selfDci = sanitizeText(ref.dci || '');
                const selfClasse = sanitizeText(ref.classe || '');
                // Tokens atomiques de la DCI source (ex. "Sacubitril/Valsartan" → ["sacubitril","valsartan"])
                const selfParts = selfDci.split(/[\/\+\s,-]+/).filter(p => p && p.length >= 4);

                const foundGroups = []; // { classe, matched:[{dci, interactor}], commentaire, severite }
                // Une association déclarée (lévodopa + carbidopa ± entacapone) apporte les
                // fiches de ses partenaires : c'est la carbidopa qui porte la CI absolue
                // avec les IMAO non sélectifs, l'entacapone la sienne. Chaque entrée garde
                // la trace de sa fiche d'origine (`_via`) pour que la ligne le dise.
                const _entrees = ref.ddi_interact_v2.slice();
                const _asso = (typeof associationDopa === 'function') ? associationDopa(m) : null;
                if (_asso) _asso.partenaires.forEach(dp => {
                    const fp = MASTER_DB.MEDICAMENTS.find(x => x.dci === dp);
                    // Une entrée du partenaire qui vise EXACTEMENT les mêmes molécules qu'une
                    // entrée de la fiche hôte n'ajoute rien : la CI IMAO est portée par la
                    // lévodopa comme par la carbidopa. Égalité d'ensembles, pas de texte.
                    const _memes = (x, y) => { const X = new Set((x || []).map(sanitizeText)); const Y = (y || []).map(sanitizeText);
                        return X.size === Y.length && Y.every(v => X.has(v)); };
                    (fp && fp.ddi_interact_v2 || []).forEach(e => {
                        if (ref.ddi_interact_v2.some(h => _memes(h.dcis, e.dcis))) return;
                        _entrees.push(Object.assign({}, e, { _via: dp }));
                    });
                    sanitizeText(dp).split(/[\/\+\s,-]+/).filter(x => x.length >= 4).forEach(x => selfParts.push(x));
                });
                _entrees.forEach(entry => {
                    if (!entry || !Array.isArray(entry.dcis) || entry.dcis.length === 0) return;
                    const matched = [];
                    entry.dcis.forEach(dciCanon => {
                        const cDci = sanitizeText(dciCanon);
                        if (!cDci) return;
                        // Self-guard sur DCI (composants)
                        for (const sp of selfParts) {
                            if (cDci === sp || (sp.length >= 4 && cDci.includes(sp)) || (cDci.length >= 4 && sp.includes(cDci))) return;
                        }
                        // Chercher dans les AUTRES meds actifs (hors source)
                        const hit = activeMeds.find(am => {
                            if (am === m) return false;
                            if (_nonAbsorbe(am)) return false;
                            return _composants(am).some(amDci => {
                                // Clé courte : jamais de sous-chaîne. « Fer » (fiche lévodopa)
                                // trouvait « cholécalci-FER-ol » : chélation annoncée entre la
                                // lévodopa et la vitamine D. Même garde que le thésaurus.
                                if (cDci.length < 4) {
                                    const al = (typeof _ANSM_TERME_COURT !== 'undefined') ? _ANSM_TERME_COURT[cDci] : null;
                                    return amDci === cDci || (!!al && matchesDrugClass(amDci, sanitizeText(am.classe || ''), al));
                                }
                                return amDci.includes(cDci) || cDci.includes(amDci);
                            });
                        });
                        if (hit) matched.push({ dci: dciCanon, interactor: hit.dci });
                    });
                    if (matched.length > 0) {
                        const classeKey = sanitizeText(entry.classe || '');
                        const sevKey = entry.severite || 'warning';
                        const newMatched = matched.filter(x => {
                            const sig = `${sanitizeText(x.interactor)}::${classeKey}::${sevKey}`;
                            if (ddiSeenInteractions.has(sig)) return false;
                            ddiSeenInteractions.add(sig);
                            return true;
                        });
                        if (newMatched.length > 0) {
                            const pris = new Set(newMatched.map(x => sanitizeText(x.dci)));
                            const mod = _moduleParBiologie(entry.classe || '', entry.commentaire || '',
                                                           entry.severite || 'warning', bioValues, sexe);
                            const cleDdi = _cleDdi(entry._via || ref.dci, entry.classe);
                            const instauration = DDI_RISQUE_INSTAURATION.has(cleDdi);
                            const recommandee = DDI_ASSOCIATION_RECOMMANDEE.has(cleDdi);
                            // La gradation ne retombe que depuis `warning` : un risque
                            // d'initiation peut être un vrai danger, et le plafond ne
                            // doit jamais effacer celui-là.
                            let sevFinale = (instauration && mod.severite === 'warning') ? 'info' : mod.severite;
                            // Plafond sédatif : seulement si TOUTES les paires de l'entrée
                            // sont sédatives et sous les repères de dose.
                            const plaf = newMatched.map(x => _plafondSedatif(ref.dci, x.interactor));
                            const plafonne = plaf.every(p => p && p.plafonne);
                            if (plafonne && sevFinale === 'danger') sevFinale = 'warning';
                            foundGroups.push({
                                classe: entry.classe || '',
                                matched: newMatched,
                                instauration, recommandee,
                                // Molécules couvertes par l'entrée que ce patient ne prend PAS :
                                // si le libellé les nomme, il annonce une association qui n'existe pas.
                                absents: entry.dcis.map(sanitizeText).filter(d => d && !pris.has(d)),
                                commentaire: entry.commentaire || '',
                                via: entry._via || '',
                                severite: sevFinale,
                                sevBrute: plafonne && mod.severite === 'danger' ? 'warning' : mod.severite,
                                plafondSedatif: plafonne,
                                noteBio: mod.note
                            });
                        }
                    }
                });

                if (foundGroups.length > 0) {
                    // Registre de synthèse : calculé AVANT le repli (mêmes groupes), mais
                    // ÉCRIT après le rendu — seul le rendu sait si la carte qui porte la
                    // paire a été ASSUMÉE. Écrit ici, le registre ignorait l'assomption :
                    // la carte passait en orange à l'écran et restait « interaction
                    // critique » dans la synthèse, le bandeau et le PDF.
                    const isDanger = foundGroups.some(g => g.severite === 'danger');
                    const surveillanceSeule = !isDanger && foundGroups.every(g => g.instauration || g.recommandee);
                    _regInteractDiffere.push({
                        dci: m.dci,
                        surveillanceSeule,
                        flatList: foundGroups.map(g => `${g.classe}:${g.matched.map(x=>x.interactor).join('/')}`).join(' | '),
                        groupes: foundGroups.map(g => ({
                            danger: g.severite === 'danger',
                            paires: g.matched.map(x => _clePaire(ref.dci, x.interactor)),
                            text: `${ref.dci.toUpperCase()} ↔ ${g.matched.map(x => x.interactor.toUpperCase()).join(', ')} — ${_libelleInteraction(g).texte}`
                        }))
                    });

                    // Repli de la paire vue depuis l'autre molécule.
                    foundGroups.forEach(g => {
                        g.matched = g.matched.filter(x => {
                            const cle = _clePaire(ref.dci, x.interactor);
                            const porteur = _paireVue.get(cle);
                            if (!porteur) { _paireVue.set(cle, g); return true; }
                            porteur.autreCote = porteur.autreCote || [];
                            porteur.autreCote.push({ hote: ref.dci, lib: _libelleInteraction(g).texte, commentaire: g.commentaire });
                            // Un verdict ne se perd JAMAIS au repli : si l'autre côté déclare une
                            // contre-indication absolue, la ligne qui reste la porte. Sans cela
                            // « CI ABSOLUE — VÉRAPAMIL » disparaissait sous la carte du partenaire
                            // (mesuré : trois dossiers du panel).
                            if (_RE_CI_ABSOLUE.test((g.classe || '') + ' ' + (g.commentaire || ''))) porteur.ciAbsolue = true;
                            porteur.recommandee = porteur.recommandee || g.recommandee;
                            // Confiné à la mise en route seulement si les DEUX lectures le disent.
                            porteur.instauration = porteur.instauration && g.instauration;
                            porteur.sevBrute = _plusFort(porteur.sevBrute, g.sevBrute);
                            porteur.plafondSedatif = porteur.plafondSedatif && g.plafondSedatif;
                            porteur.severite = (porteur.instauration && porteur.sevBrute === 'warning') ? 'info' : porteur.sevBrute;
                            return false;
                        });
                    });
                    const gardes = foundGroups.filter(g => g.matched.length > 0);
                    if (gardes.length > 0) _cartesV2.push({ m, ref, groupes: gardes });
                }
                return; // v2 traité : on ne retombe pas sur le chemin texte libre pour cette entrée
            }

            // ------ Fallback : schéma texte libre (ddi_interact) ------
            if(ref.ddi_interact && ref.ddi_interact !== "Aucune majeure documentee" && ref.ddi_interact !== "nan") {
                let interactors = ref.ddi_interact.split(/[,\/]/).map(x=>x.trim()).filter(x=>x.length > 2);
                let found = [];
                const selfKey = sanitizeText(ref.dci || '');
                interactors.forEach(inter => {
                    let cInter = sanitizeText(inter);
                    if (!cInter) return;
                    // Self-match guard : ne pas flagger le médicament contre sa propre dci
                    if (selfKey && (selfKey.includes(cInter) || cInter.includes(selfKey))) return;
                    // Chercher uniquement parmi les AUTRES médicaments (exclure la source)
                    const hasOther = activeMeds.some(am => {
                        if (am === m) return false;
                        const amDci = sanitizeText(am.dci);
                        const amClasse = sanitizeText(am.classe);
                        if (amDci.includes(cInter) || amClasse.includes(cInter)) return true;
                        return (typeof matchesDrugClass === 'function') && matchesDrugClass(amDci, amClasse, cInter);
                    });
                    if (hasOther) found.push(inter);
                });
                if(found.length > 0) {
                    addAlert('alertes-interact', `<div class="alert alert-danger shadow-sm"><strong>🚨 Co-prescription à risque : ${escapeHtml(ref.dci.toUpperCase())}</strong><br>Interaction détectée avec : <b>${found.map(f => escapeHtml(f)).join(', ')}</b></div>`, 'interact');
                    _regAddMed(m.dci, 'interact', { text: `Interaction avec ${found.join(', ')}`, severity: 'danger' });
                    _regAddDomain('interact', {
                        text: `${ref.dci.toUpperCase()} ↔ ${found.join(', ').toUpperCase()}`,
                        severity: 'danger'
                    });
                }
            }
        });

        let groupedAnsm = {}; const _pkCartes = [];

        // --- Pré-indexation DDI_GENERAL_DB (ANSM + BNF/Micromedex fusionnées) ---
        let ddiGeneralDb = typeof DDI_GENERAL_DB !== 'undefined' && Array.isArray(DDI_GENERAL_DB) ? DDI_GENERAL_DB : null;
        let ddiGeneralIndex = new Map(); // medKey -> [{idx, side:'t1'|'t2'}]
        if (ddiGeneralDb) {
            activeMeds.forEach(med => {
                let key = sanitizeText(med.dci);
                let hits = [];
                const _aso = (typeof associationDopa === 'function') ? associationDopa(med) : null;
                const _formes = [med].concat(_aso ? _aso.partenaires.map(dp => {
                    const fp = MASTER_DB.MEDICAMENTS.find(x => x.dci === dp);
                    return { dci: dp, classe: fp ? fp.classe : '' };
                }) : []);
                ddiGeneralDb.forEach((d, idx) => {
                    if (_formes.some(f => medMatchesAnsmTerm(f, d.d1 || ""))) hits.push({idx, side:'t1'});
                    if (_formes.some(f => medMatchesAnsmTerm(f, d.d2 || ""))) hits.push({idx, side:'t2'});
                });
                ddiGeneralIndex.set(key, hits);
            });
        }

        for(let i=0; i<activeMeds.length; i++) {
            for(let j=i+1; j<activeMeds.length; j++) {
                let mA = activeMeds[i], mB = activeMeds[j];
                let pairName = `${mA.dci.toUpperCase()} + ${mB.dci.toUpperCase()}`;
                let dciA = sanitizeText(mA.dci); let dciB = sanitizeText(mB.dci);
                let matchesAuc = [];

                // Rapports d'AUC (ddi_pk.js) : les deux sens, chacun est une carte —
                // « exposition à A modifiée par B » n'est pas « à B modifiée par A ».
                [[mA, mB], [mB, mA]].forEach(([sub, inter]) => {
                    const lignes = pkLignes(sub.dci, inter.dci);
                    if (lignes.length) _pkCartes.push({ sub, inter, lignes });
                });

                // DDI_GENERAL_DB (ANSM + BNF/Micromedex) — utilise l'index pré-calculé
                if (ddiGeneralDb) {
                    let hitsA = ddiGeneralIndex.get(dciA) || [];
                    let hitsB = ddiGeneralIndex.get(dciB) || [];
                    let bByIdx = new Map();
                    hitsB.forEach(h => { if(!bByIdx.has(h.idx)) bByIdx.set(h.idx, new Set()); bByIdx.get(h.idx).add(h.side); });
                    hitsA.forEach(hA => {
                        let bSides = bByIdx.get(hA.idx);
                        if (!bSides) return;
                        let crossMatch = (hA.side === 't1' && bSides.has('t2')) || (hA.side === 't2' && bSides.has('t1'));
                        if (!crossMatch) return;
                        let d = ddiGeneralDb[hA.idx];
                        if(!groupedAnsm[pairName]) groupedAnsm[pairName] = { isDanger: false, raw: [], meds: [mA, mB] };
                        // Exploiter toutes les sources de la paire fusionnée
                        (d.details || []).forEach(detail => {
                            let niveau = String(detail.level || "Interaction").toUpperCase();
                            let desc = String(detail.desc || "");
                            let src = detail.source || 'ANSM';
                            let isDanger = niveau.includes("CONTRE-INDICATION") || niveau.includes("DECONSEILLE") || niveau.includes("MAJEUR");
                            if(isDanger) groupedAnsm[pairName].isDanger = true;
                            if(!groupedAnsm[pairName].raw.some(ex => ex.source === src && ex.desc.toLowerCase() === desc.toLowerCase())) {
                                groupedAnsm[pairName].raw.push({ level: niveau, desc: desc, isDanger: isDanger, source: src });
                            }
                        });
                    });
                }
            }
        }

        // ── Onglet AUC : une carte par sens, trois natures de valeur jamais confondues ──
        // MESURÉ (étude chez l'homme, RCP), PRÉDIT (DDI-Predictor), et HÉRITÉ (valeur
        // de l'ancienne base sans référence traçable). La couleur suit l'ampleur de la
        // valeur la plus fiable disponible — mesurée d'abord, puis prédite.
        const _pct = auc => (auc >= 1 ? '+' : '−') + Math.round(Math.abs(auc - 1) * 100) + ' %';
        const _remTxt = codes => codes.map(c => (typeof DDI_PK_REMARQUES !== 'undefined' && DDI_PK_REMARQUES[c]) || '').filter(Boolean);
        _pkCartes.forEach(({ sub, inter, lignes }) => {
            const mes = lignes.filter(e => e.n === 'mesure'), pred = lignes.filter(e => e.n === 'predit'), her = lignes.filter(e => e.n === 'non_source');
            const ref = mes.length ? mes : pred.length ? pred : her;
            const pire = ref.reduce((a, e) => (Math.abs(Math.log(e.auc)) > Math.abs(Math.log(a.auc)) ? e : a));
            const amp = pkAmpleur(pire.auc);
            if (amp === 'nulle') return;
            const cls = amp === 'forte' ? 'alert-danger border-danger' : amp === 'moderee' ? 'alert-warning border-warning' : 'alert-info border-info';
            const sens = pire.auc >= 1 ? 'augmentée' : 'diminuée';
            // Promédicament : le rapport porte sur le métabolite actif (codéine → morphine).
            const objet = (pire.rem || []).includes('R1') ? 'exposition au métabolite actif' : 'exposition';
            const adv = amp === 'forte' ? 'fortement ' : amp === 'moderee' ? 'nettement ' : '';
            let html = '';
            mes.forEach(e => {
                html += `<li>🔬 <span class="fw-bold">Mesuré : ${pkRatio(e.auc)}</span> (exposition ${_pct(e.auc)})`
                    + (e.ref ? ` <span class="text-muted small">— ${escapeHtml(e.ref)}</span>` : '') + '</li>';
            });
            if (pred.length) {
                const doses = pred.map(e => `${pkRatio(e.auc)} <span class="text-muted small">[P5–P95 : ${pkRatio(e.p5).slice(1)}–${pkRatio(e.p95).slice(1)}]</span>`
                    + ((e.dose || e.var) ? ` <span class="small">${escapeHtml([e.var, e.dose ? inter.dci.toLowerCase() + ' ' + e.dose : ''].filter(Boolean).join(', '))}</span>` : ''));
                const rems = _remTxt([...new Set(pred.flatMap(e => e.rem || []))]);
                html += `<li>🧮 <span class="fw-bold">Prédit (DDI-Predictor) :</span> ${doses.join(' ; ')}`
                    + (rems.length ? `<br><em class="text-muted small">${escapeHtml(rems.join(' ; '))}</em>` : '') + '</li>';
            }
            her.forEach(e => {
                html += `<li>⚪ Valeur héritée, sans référence tracée : ${pkRatio(e.auc)}`
                    + (e.mec ? ` <span class="text-muted small">— ${escapeHtml(e.mec)}</span>` : '') + ' <span class="small">(ordre de grandeur à vérifier)</span></li>';
            });
            const prodrogue = lignes.some(e => (e.rem || []).includes('R1'))
                ? `<div class="small mt-1">Promédicament : une baisse est une perte d'efficacité, une hausse un excès du métabolite actif.</div>` : '';
            const pied = pred.length ? `<div class="small text-muted mt-1">Prédiction : modèle in vivo des CYP (adulte, métaboliseur normal, état d'équilibre) ; les transporteurs ne sont pas pris en compte.</div>` : '';
            addAlert('alertes-auc', `<div class="alert ${cls} shadow-sm"><strong style="font-size:1.05em;">📈 ${escapeHtml(sub.dci.toUpperCase())} : ${objet} ${adv}${sens} par ${escapeHtml(inter.dci.toUpperCase())}</strong><ul class="mb-0 ps-3">${html}</ul>${prodrogue}${pied}</div>`, 'auc');
        });

        // Le thésaurus ANSM regroupe AVK et AOD sous « ANTICOAGULANTS ORAUX », mais
        // rédige les modalités de surveillance pour les AVK (« contrôle biologique au
        // 8e jour », « contrôle plus fréquent de l'INR »). Affichée telle quelle à un
        // patient sous apixaban, la consigne est inapplicable : l'INR ne surveille pas
        // un AOD. Le texte officiel n'est pas réécrit — on ajoute la mise au point.
        const _AVK_RE = /antivitamine\s*k|\bavk\b|\binr\b/i;
        const _noteAodAvk = (data) => {
            if (!Array.isArray(data.meds)) return '';
            const aod = data.meds.find(m => /^AOD/i.test(String(m && m.classe || '')));
            if (!aod) return '';
            if (data.meds.some(m => /^AVK/i.test(String(m && m.classe || '')))) return '';
            if (!data.raw.some(x => _AVK_RE.test(x.desc))) return '';
            return `<div class="mt-2 p-2 border-start border-3 border-primary bg-light small">`
                + `<strong>⚠️ Transposition aux AOD :</strong> le thésaurus ANSM range ${escapeHtml(aod.dci)} `
                + `sous « anticoagulants oraux » et rédige la surveillance pour les <strong>antivitamines K</strong>. `
                + `<strong>L'INR ne surveille pas un AOD</strong> et le contrôle « au 8<sup>e</sup> jour » ne s'y transpose pas. `
                + `Le risque hémorragique de l'association reste valable : surveiller cliniquement (saignement, hémoglobine), `
                + `contrôler la fonction rénale, et discuter une gastroprotection.</div>`;
        };
        // ── Repli des paires ANSM déjà présentes, puis rendu des cartes d'interaction ──
        const _ansmReplieesIci = new Set();
        const _ligneAnsm = (x) => `<br><span class="small"><span class="${x.isDanger ? 'text-danger' : 'text-dark'} fw-bold">${x.isDanger ? '🔴' : '🟠'} ${escapeHtml(x.level)}</span> <span class="badge ${x.source === 'ANSM' ? 'bg-primary' : 'bg-info'}" style="font-size:0.6em;">${escapeHtml(x.source)}</span> <span class="text-muted">${escapeHtml(x.desc)}</span></span>`;
        for (const [pair, data] of Object.entries(groupedAnsm)) {
            if (!Array.isArray(data.meds) || data.meds.length < 2) continue;
            const porteur = _paireVue.get(_clePaire(data.meds[0].dci, data.meds[1].dci));
            if (!porteur) continue;
            (porteur.ansm = porteur.ansm || []).push(data);
            // Le thésaurus peut être plus sévère que la base : c'est lui qui l'emporte.
            // Sauf paire sédative sous les repères de dose : le plafond vaut pour toutes
            // les lectures, le texte officiel reste affiché tel quel.
            if (data.isDanger && !porteur.plafondSedatif) { porteur.sevBrute = 'danger'; porteur.severite = 'danger'; }
            _ansmReplieesIci.add(pair);
        }
        _cartesV2.forEach(({ ref, groupes }) => {
            const isDanger = groupes.some(g => g.severite === 'danger');
            // Une carte dont TOUTES les entrées sont des risques de mise en route
            // ou des associations recommandées n'est pas une co-prescription à
            // risque : c'est une surveillance, et le titre le dit.
            //
            // Le TITRE et la GRAVITÉ sont deux questions distinctes, et les
            // confondre serait le défaut inverse de celui qu'on corrige :
            // spironolactone + IEC est recommandée dans l'insuffisance cardiaque
            // ET porte une hyperkaliémie qui tue. Elle garde donc sa bande orange
            // — la surveillance du potassium est due — mais cesse d'être présentée
            // comme un reproche. Seules les cartes dont toutes les entrées sont
            // déjà informatives prennent la couleur informative.
            // Le titre suit la NATURE de l'association, la couleur sa GRAVITÉ. Depuis que
            // le thésaurus est replié ici, une association recommandée peut recevoir la
            // lecture la plus sévère d'une source tierce (BNF : spironolactone + IEC
            // « majeure — hyperkaliémie ») : elle devient rouge, elle reste recommandée.
            // « Co-prescription à risque » lui ferait reprocher ce qu'on lui recommande.
            const surveillanceSeule = groupes.every(g => g.instauration || g.recommandee);
            const toutInformatif = groupes.every(g => g.severite === 'info');
            const groupHtml = groupes.map(g => {
                const drugs = g.matched.map(x => escapeHtml(x.interactor.toUpperCase())).join(', ');
                const com = g.commentaire ? ` <em class="text-muted">(${escapeHtml(g.commentaire)})</em>` : '';
                const nb = g.noteBio ? `<br><span class="small">${escapeHtml(g.noteBio)}</span>` : '';
                const reco = g.recommandee
                    ? `<br><span class="small text-muted">Association <b>recommandée</b> dans cette indication : ce qui est dû ici est une surveillance, pas un changement.</span>` : '';
                const phase = g.instauration
                    ? `<br><span class="small text-muted">Risque de <b>mise en route</b> : il porte sur l'instauration et sur toute augmentation de dose. L'application lit une ordonnance, pas son ancienneté — sur un traitement déjà installé et bien toléré, cette ligne ne demande rien d'autre que d'y repenser à la prochaine modification.</span>` : '';
                // L'autre molécule de la paire : son commentaire n'est repris que s'il
                // apporte autre chose que celui déjà affiché.
                const autre = (g.autreCote || [])
                    .filter(o => o.commentaire && sanitizeText(o.commentaire) !== sanitizeText(g.commentaire))
                    .map(o => `<br><span class="small text-muted">Vu depuis ${escapeHtml(o.hote.toUpperCase())} : ${escapeHtml(o.commentaire)}</span>`).join('');
                const ansm = (g.ansm || []).map(d => d.raw.map(_ligneAnsm).join('') + _noteAodAvk(d)).join('');
                const ciAutre = (g.ciAbsolue && !_RE_CI_ABSOLUE.test((g.classe || '') + ' ' + (g.commentaire || '')))
                    ? `<br><span class="small text-danger fw-bold">🚫 Contre-indication absolue (déclarée depuis l'autre molécule de la paire)</span>` : '';
                const lib = _libelleInteraction(g);
                const tt = lib.complet ? ` title="Libellé complet de l'entrée : ${escapeHtml(lib.complet)}"` : '';
                const via = g.via ? `<br><span class="small text-muted">Porté par la ${escapeHtml(g.via.toLowerCase())} déclarée dans l'association.</span>` : '';
                const dose = g.plafondSedatif
                    ? `<br><span class="small text-muted">${escapeHtml(_noteSedative)}</span>` : '';
                return `<li><b${tt}>${escapeHtml(lib.texte)}</b> → ${drugs}${com}${ciAutre}${via}${nb}${reco}${phase}${dose}${autre}${ansm}</li>`;
            }).join('');
            // Refléter la gravité maximale dans le TITRE (et pas seulement dans le
            // détail déplié) : une contre-indication absolue doit être visible au
            // premier coup d'œil.
            const ciAbsolue = groupes.some(g => g.ciAbsolue || _RE_CI_ABSOLUE.test((g.classe || '') + ' ' + (g.commentaire || '')));
            const alertClass = (isDanger || ciAbsolue) ? 'alert-danger'
                : (surveillanceSeule && toutInformatif && !ciAbsolue) ? 'alert-info' : 'alert-warning';
            const icon = ciAbsolue ? '🚫' : (isDanger ? '🚨'
                : (surveillanceSeule && toutInformatif) ? 'ℹ️' : '⚠️');
            const titreInteract = ciAbsolue
                ? `CI ABSOLUE — ${escapeHtml(ref.dci.toUpperCase())}`
                : surveillanceSeule
                ? `Association à surveiller : ${escapeHtml(ref.dci.toUpperCase())}`
                : `Co-prescription à risque : ${escapeHtml(ref.dci.toUpperCase())}`;
            // Même clé que celle que `addAlert` calcule pour le bouton « assumer ».
            const cleCarte = 'tt:' + `${icon} ${titreInteract}` + '|' + (alertClass === 'alert-danger' ? 'danger' : 'warning');
            if (typeof isAlertJustified === 'function' && isAlertJustified(cleCarte)) {
                groupes.forEach(g => g.matched.forEach(x => _pairesAssumees.add(_clePaire(ref.dci, x.interactor))));
                _interactAssumees.push({
                    titre: groupes.map(g => `${ref.dci.toUpperCase()} ↔ ${g.matched.map(x => x.interactor.toUpperCase()).join(', ')}`).join(' ; '),
                    motif: (typeof justificationMotif === 'function') ? justificationMotif(cleCarte) : ''
                });
            }
            addAlert('alertes-interact', `<div class="alert ${alertClass} shadow-sm"><strong>${icon} ${titreInteract}</strong><ul class="mb-0 mt-1">${groupHtml}</ul></div>`, 'interact');
        });
        // Registre, maintenant que l'assomption est connue. Une paire assumée n'est plus
        // une « interaction critique » (synthèse, bandeau, PDF) : elle est relevée à part,
        // avec le motif — même traitement que les alertes du moteur, plafonnées sous la
        // bande rouge. Elle reste au registre des médicaments, en orange.
        // Chaque côté de la paire écrit son propre texte (« A ↔ B », puis « B ↔ A ») :
        // la synthèse comptait deux « interactions critiques » pour une seule
        // association, et le bandeau autant de « danger ». Une paire, une ligne.
        const _pairesCritiquesVues = new Set();
        _regInteractDiffere.forEach(r => {
            const assumee = p => _pairesAssumees.has(p);
            const dangerActif = r.groupes.some(g => g.danger && !g.paires.every(assumee));
            if (!r.surveillanceSeule) _regAddMed(r.dci, 'interact', { text: `Interaction ${r.flatList}`, severity: dangerActif ? 'danger' : 'warning' });
            r.groupes.forEach(g => {
                if (!g.danger || g.paires.every(assumee)) return;
                const nouvelles = g.paires.filter(p => !_pairesCritiquesVues.has(p));
                if (!nouvelles.length) return;
                nouvelles.forEach(p => _pairesCritiquesVues.add(p));
                _regAddDomain('interact', { text: g.text, severity: 'danger' });
            });
        });

        for (const [pair, data] of Object.entries(groupedAnsm)) {
            if (_ansmReplieesIci.has(pair)) continue;
            let boxClass = data.isDanger ? "danger alert-stopp" : "warning";
            // Séparer les sources ANSM et Micromedex/BNF
            let ansmItems = data.raw.filter(x => x.source === 'ANSM');
            let otherItems = data.raw.filter(x => x.source !== 'ANSM');
            let itemsHtml = '';
            if (ansmItems.length > 0) {
                itemsHtml += ansmItems.map(x => `<li style="margin-bottom: 6px;"><span class="${x.isDanger ? 'text-danger' : 'text-dark'} fw-bold">${x.isDanger ? '🔴' : '🟠'} ${x.level}</span> <span class="badge bg-primary" style="font-size:0.6em;">ANSM</span><br><span class="small text-muted">${x.desc}</span></li>`).join('');
            }
            if (otherItems.length > 0) {
                itemsHtml += otherItems.map(x => `<li style="margin-bottom: 6px;"><span class="${x.isDanger ? 'text-danger' : 'text-dark'} fw-bold">${x.isDanger ? '🔴' : '🟠'} ${x.level}</span> <span class="badge bg-info" style="font-size:0.6em;">${x.source}</span><br><span class="small text-muted">${x.desc}</span></li>`).join('');
            }
            let allSources = [...new Set(data.raw.map(x => x.source))];
            let sourceLabel = allSources.join(' + ');
            addAlert('alertes-ansm', `<div class="alert alert-${boxClass} shadow-sm"><strong style="font-size:1.05em;">${data.isDanger ? '🚨' : '⚡'} Interactions ${sourceLabel} : ${pair}</strong><ul class="mb-0 ps-3">${itemsHtml}</ul>${_noteAodAvk(data)}</div>`, 'ansm');
        }
        // Jamais de réduction silencieuse : l'onglet dit ce qu'il a confié à l'autre.
        // Pas de <strong> — ce n'est pas une alerte, elle ne se masque ni ne s'assume.
        _ansmReplies = [..._ansmReplieesIci];
        if (_ansmReplies.length) {
            addAlert('alertes-ansm', `<div class="alert alert-light border small text-muted">${_ansmReplies.length} interaction${_ansmReplies.length > 1 ? 's' : ''} du thésaurus figure${_ansmReplies.length > 1 ? 'nt' : ''} dans l'onglet <em>Interactions</em>, sous la ligne qui décrit la même paire, avec ${_ansmReplies.length > 1 ? 'leur' : 'son'} niveau et ${_ansmReplies.length > 1 ? 'leur' : 'son'} texte officiels : ${_ansmReplies.map(p => escapeHtml(p)).join(' ; ')}.</div>`, null);
        }
    } catch(e) { console.error("Erreur Interactions", e); }

    // =========================================================
    // 5. POSOLOGIES ET PROTOCOLES BIOLOGIQUES INTÉGRÉS V2
    // =========================================================
    // Certaines fiches portent DEUX régimes dans un même champ, séparés par « | »,
    // parce que la molécule sert à deux choses (macrogol : 10-20 g/j en constipation,
    // 2 à 4 L en préparation colique). Affichés ensemble, ils obligent le lecteur à
    // trancher lui-même. Si la précision de saisie a tranché, on n'affiche que le
    // segment correspondant, et on garde l'autre en infobulle — on ne supprime rien.
    const _USAGES_POSO = [
        { ctx: 'peg_preparation_colique', motif: /pr[ée]paration/i },
        { ctx: 'peg_constipation',        motif: /constipation/i }
    ];
    const _posoSelonUsage = (med, texte) => {
        const brut = String(texte || '');
        if (brut.indexOf('|') < 0) return brut;
        const usage = _USAGES_POSO.find(u => ctxClinique.indexOf(u.ctx) >= 0);
        if (!usage) return brut;
        const segments = brut.split('|').map(x => x.trim()).filter(Boolean);
        const retenu = segments.filter(seg => usage.motif.test(seg));
        if (!retenu.length || retenu.length === segments.length) return brut;
        const ecartes = segments.filter(seg => !usage.motif.test(seg)).join(' | ');
        return `${retenu.join(' ')} <span class="text-muted small" title="${escapeHtml(ecartes)}">(autre usage documenté — au survol)</span>`;
    };
    activeMeds.forEach(m => {
        let ref = m.db_ref; if (!ref) return;

        let hasPoso = ref.poso_hab || ref.poso_ger || ref.poso_ren || ref.atb_legere || ref.atb_moderee || ref.atb_severe; 
        let dfg = bioValues['BIO_004']; let alb = parseFloat(ref.albumine) || 0;

        if (hasPoso || alb >= 85) {
            // Une posologie peut porter une clause qui ne vaut QUE si une autre molécule
            // est prescrite. Le pantoprazole annonçait « PRÉFÉRABLE chez patient sous
            // clopidogrel (peu CYP2C19 vs oméprazole/lansoprazole) » à un lecteur dont
            // l'ordonnance ne comportait pas de clopidogrel : une comparaison entre trois
            // IPP dont deux ne le concernent pas, pour une indication qu'il n'a pas.
            // Même mécanisme que CONDUITE_CLAUSES_CONDITIONNELLES : la clause est
            // DÉCLARÉE avec la condition qui la rend vraie, jamais devinée par ressemblance.
            // Sept champs `poso_ger` de la base portent une clause de ce type ; seules
            // celles dont la condition est VÉRIFIABLE par l'application figurent ici —
            // « si achlorhydrie » ne se décide pas depuis une ordonnance.
            const POSO_CLAUSES_CONDITIONNELLES = [
                { dci: /^pantoprazole$/i, clause: /\.\s*PRÉFÉRABLE chez patient sous clopidogrel[^.]*\)/i, requiert: ['clopidogrel'] },
                { dci: /^carbonate de calcium$/i, clause: /\s*;\s*SI IPP\s*:[^;]*\)/i, requiert: ['ipp'] },
                { dci: /^bezafibrate$/i, clause: /\s*Préférer fénofibrate si association statine\.?/i, requiert: ['statine'] }
            ];
            const _posoSansClauseInutile = (dci, texte) => {
                let out = String(texte);
                POSO_CLAUSES_CONDITIONNELLES.forEach(c => {
                    if (!c.dci.test(String(dci).trim())) return;
                    const presente = c.requiert.some(k => activeMeds.some(am => {
                        try { return matchesDrugClass(sanitizeText(am.dci), sanitizeText(am.classe || ''), k); }
                        catch (e) { return false; }
                    }));
                    if (!presente) out = out.replace(c.clause, '');
                });
                return out.trim();
            };
            let html = `<div class="alert alert-success border border-success shadow-sm"><strong class="text-success">💊 Posologies : ${escapeHtml(ref.dci.toUpperCase())}</strong><br>`;
            // Une posologie qui énumère PLUSIEURS usages (« Constipation … | Préparation
            // colique … ») laisse le lecteur choisir lui-même le régime qui s'applique.
            // Quand l'usage a été précisé à la saisie, on ne montre que le sien — les
            // autres restent consultables au survol.
            if (ref.poso_hab) html += `<em>Standard :</em> ${_posoSelonUsage(m, ref.poso_hab)}<br>`;
            if (ref.poso_ger) html += `<em>👴 Gériatrique :</em> <b>${_posoSansClauseInutile(ref.dci, ref.poso_ger)}</b><br>`;
            
            if (ref.poso_ren) {
                let isDanger = (dfg > 0 && dfg < 50 && (ref.poso_ren.toLowerCase().includes('ci') || ref.poso_ren.toLowerCase().includes('contre-ind')));
                let color = isDanger ? 'text-danger fw-bold' : (dfg > 0 && dfg < 50 ? 'text-warning text-dark fw-bold' : 'text-dark');
                html += `<span class="${color}"><em>🧪 Fonction Rénale :</em> ${ref.poso_ren}</span><br>`;
            }
            if (ref.atb_legere || ref.atb_moderee || ref.atb_severe) {
                let isLegere = (dfg > 60 && dfg <= 90); let isModeree = (dfg > 30 && dfg <= 60); let isSevere = (dfg > 15 && dfg <= 30); let isTerminale = (dfg > 0 && dfg <= 15); let isUnk = !(dfg > 0);
                html += `<div class="mt-2 p-2 bg-white rounded border border-success border-opacity-50"><b>Adaptations ATB selon DFG :</b><br>`;
                if(ref.atb_legere) html += `<span class="${isLegere ? 'bg-warning bg-opacity-25 fw-bold px-1 rounded' : 'text-muted'}">- Légère (60-90) : ${ref.atb_legere}</span><br>`;
                if(ref.atb_moderee) html += `<span class="${isModeree ? 'bg-warning bg-opacity-50 fw-bold px-1 rounded' : 'text-muted'}">- Modérée (30-60) : ${ref.atb_moderee}</span><br>`;
                if(ref.atb_severe) html += `<span class="${isSevere ? 'bg-danger text-white fw-bold px-1 rounded' : 'text-muted'}">- Sévère (15-30) : ${ref.atb_severe}</span><br>`;
                if(ref.atb_terminale) html += `<span class="${isTerminale ? 'bg-danger text-white fw-bold px-1 rounded' : 'text-muted'}">- Terminale (<15) : ${ref.atb_terminale}</span>`;
                html += `</div>`;
            }
            if (alb >= 85) html += `<span class="text-danger small d-block border-top pt-1 mt-1 border-success border-opacity-25"><em>🩸 Forte liaison à l'albumine :</em> <b>${alb}%</b> (Risque surdosage si dénutrition).</span>`;
            // Child-Pugh per-med hepatic adaptation
            if (typeof CHILD_PUGH_ADAPTATIONS !== 'undefined' && cpClass) {
                let cpKey = ref.dci.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
                let cpAdapt = CHILD_PUGH_ADAPTATIONS[cpKey];
                if (!cpAdapt) { for (let k of Object.keys(CHILD_PUGH_ADAPTATIONS)) { if (cpKey.includes(k) || k.includes(cpKey)) { cpAdapt = CHILD_PUGH_ADAPTATIONS[k]; break; } } }
                if (cpAdapt && cpAdapt[cpClass]) {
                    let cpInfo = cpAdapt[cpClass];
                    let cpMedColor = cpInfo.ci ? 'danger' : (cpInfo.reduire ? 'warning' : 'info');
                    html += `<span class="text-${cpMedColor} small d-block border-top pt-1 mt-1 border-success border-opacity-25"><em>🫁 Hépatique (Child-Pugh ${cpClass}) :</em> <b>${cpInfo.msg}</b>${cpAdapt.src ? ` <small class="text-muted">[${cpAdapt.src}]</small>` : ''}</span>`;
                }
            }
            html += `</div>`;
            addAlert('alertes-usage', html, 'usage');
            // Registre: adaptation posologique
            let usageDetails = [];
            if (ref.poso_ger) usageDetails.push('Dose gériatrique');
            if (ref.poso_ren && dfg > 0 && dfg < 60) usageDetails.push('Adaptation rénale');
            if (alb >= 85) usageDetails.push('Forte liaison albumine');
            if (typeof CHILD_PUGH_ADAPTATIONS !== 'undefined' && cpClass) {
                let cpKey2 = ref.dci.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
                let cpA2 = CHILD_PUGH_ADAPTATIONS[cpKey2];
                if (!cpA2) { for (let k of Object.keys(CHILD_PUGH_ADAPTATIONS)) { if (cpKey2.includes(k) || k.includes(cpKey2)) { cpA2 = CHILD_PUGH_ADAPTATIONS[k]; break; } } }
                if (cpA2 && cpA2[cpClass]) usageDetails.push(`Hépatique CP-${cpClass}`);
            }
            if (usageDetails.length) _regAddMed(m.dci, 'usage', { text: usageDetails.join(', '), severity: 'info' });
        }

        // Collecter bio_cible pour suivi unifié (per-drug)
        if (Array.isArray(ref.bio_cible)) {
            ref.bio_cible.forEach(bioId => {
                if (!_registry._bioPlan) _registry._bioPlan = {};
                if (!_registry._bioPlan[bioId]) _registry._bioPlan[bioId] = { meds: [], pathos: [], freqs: [], sources: [], freqByOrigin: {} };
                _registry._bioPlan[bioId].meds.push(ref.dci);
            });
        }
        // Alertes cliniques (suivi) per med — on les garde dans le registre
        if (ref.suivi_initial || ref.suivi_periodique || ref.alerte_clinique) {
            _regAddMed(m.dci, 'suivi', {
                initial: ref.suivi_initial || '',
                periodique: ref.suivi_periodique || '',
                alerte: ref.alerte_clinique || ''
            });
        }
    });

    // =========================================================
    // 5b. SUIVI BIOLOGIQUE — Collecte des données + rendu dual-mode
    // =========================================================
    {
        // Initialiser le plan bio unifié
        const bioPlan = _registry._bioPlan || {};

        // Une fréquence de surveillance qui ne vaut que SOUS un traitement (« sous ATS »,
        // « si clozapine », « à l'introduction d'un ISRS ») n'a pas sa place au plan d'un
        // patient qui ne le reçoit pas. `si_med` : classe DÉCLARÉE ou DCI exacte — jamais
        // une sous-chaîne (« fludrocortisone » contient « cortisone »).
        const _cleClasse = (typeof DRUG_CLASSES !== 'undefined')
            ? new Set(Object.entries(DRUG_CLASSES).flatMap(([id, d]) => [id, ...((d && d.aliases) || [])].map(x => sanitizeText(x))))
            : new Set();
        const _siMed = (cle) => {
            const k = sanitizeText(cle);
            return (activeMeds || []).some(m => {
                const d = sanitizeText(m.dci);
                if (d === k) return true;
                if (!_cleClasse.has(k)) return false;
                try { return matchesDrugClass(d, sanitizeText(m.classe || ''), k); } catch (e) { return false; }
            });
        };
        const _siComorb = (liste) => liste.some(p => activeComorbs.includes(p));
        const _regleRetenue = (r) => (!r.si_med || r.si_med.some(_siMed)) && (!r.si_comorb || _siComorb(r.si_comorb));

        // Source 2: PATHO_BIO_MONITOR (via getRequiredBioMonitoring)
        if (typeof getRequiredBioMonitoring === 'function' && activeComorbs.length > 0) {
            try {
                const bioMonitors = getRequiredBioMonitoring(activeComorbs, _siMed);
                for (const [bioId, data] of Object.entries(bioMonitors)) {
                    if (!bioPlan[bioId]) bioPlan[bioId] = { meds: [], pathos: [], freqs: [], sources: [], freqByOrigin: {} };
                    data.pathos.forEach((p, i) => {
                        // Ce nom voyage jusqu'aux infobulles du tableau croise de suivi :
                        // il passe par le meme point d'affichage que partout ailleurs.
                        let patName = (typeof nomPathoAffiche === 'function')
                            ? nomPathoAffiche(MASTER_DB.PATHOLOGIES[p]?.NOM_STANDARD || p)
                            : (MASTER_DB.PATHOLOGIES[p]?.NOM_STANDARD || p);
                        if (!bioPlan[bioId].pathos.includes(patName)) bioPlan[bioId].pathos.push(patName);
                        let freq = data.frequences[i] || data.frequences[0] || '';
                        if (freq && !bioPlan[bioId].freqs.includes(freq)) bioPlan[bioId].freqs.push(freq);
                        if (freq) bioPlan[bioId].freqByOrigin[patName] = freq;
                        let src = data.sources[i] || data.sources[0] || '';
                        if (src && !bioPlan[bioId].sources.includes(src)) bioPlan[bioId].sources.push(src);
                    });
                }
            } catch(e) { console.error("Erreur BioMonitor:", e); }
        }

        // Source 3: SURVEILLANCE_CIBLE + BIOLOGIE.REGLES from PATHOLOGY_RULES_DB
        if (typeof PATHOLOGY_RULES_DB !== 'undefined') {
            activeComorbs.forEach(patId => {
                const rule = PATHOLOGY_RULES_DB[patId];
                if (!rule || !rule.BIOLOGIE) return;
                let patName = (typeof nomPathoAffiche === 'function') ? nomPathoAffiche(rule.NOM || patId) : (rule.NOM || patId);
                // Un paramètre dont la seule règle de la pathologie est conditionnelle à
                // un traitement absent n'est pas une cible de cette pathologie chez CE
                // patient : la natrémie du TAG n'a d'objet que sous ISRS.
                const _conditionnelsAbsents = new Set((rule.BIOLOGIE.REGLES || [])
                    .filter(r => r && r.bio && (r.si_med || r.si_comorb) && !_regleRetenue(r)).map(r => r.bio));
                (rule.BIOLOGIE.SURVEILLANCE_CIBLE || []).forEach(bioId => {
                    if (_conditionnelsAbsents.has(bioId)) return;
                    if (!bioPlan[bioId]) bioPlan[bioId] = { meds: [], pathos: [], freqs: [], sources: [], freqByOrigin: {} };
                    if (!bioPlan[bioId].pathos.includes(patName)) bioPlan[bioId].pathos.push(patName);
                });
                // Fréquences explicites définies dans BIOLOGIE.REGLES (ex: ECG annuel démence)
                (rule.BIOLOGIE.REGLES || []).forEach(r => {
                    if (!r || !r.bio || !r.frequence) return;
                    if (!_regleRetenue(r)) return;
                    if (!bioPlan[r.bio]) bioPlan[r.bio] = { meds: [], pathos: [], freqs: [], sources: [], freqByOrigin: {} };
                    if (!bioPlan[r.bio].pathos.includes(patName)) bioPlan[r.bio].pathos.push(patName);
                    if (!bioPlan[r.bio].freqs.includes(r.frequence)) bioPlan[r.bio].freqs.push(r.frequence);
                    bioPlan[r.bio].freqByOrigin[patName] = r.frequence;
                });
            });
        }

        // ── Paramètres dont la pertinence dépend d'une AUTRE prescription ──
        // Certains `bio_cible` ne décrivent pas la surveillance de la molécule elle-même
        // mais celle d'une association. L'INR figure ainsi dans la cible du paracétamol
        // parce qu'une prise chronique à forte dose déséquilibre un AVK : sans AVK au
        // dossier il n'y a rien à surveiller, et le plan annuel de cette patiente sous
        // apixaban réclamait pourtant « INR mensuel » — une consigne inapplicable, l'INR
        // ne mesurant pas l'effet d'un anticoagulant oral direct.
        const _prescritRegex = (re) => Array.isArray(activeMeds)
            && activeMeds.some(m => re.test((m.dci || '') + ' ' + (m.classe || '')));
        const BIO_CONDITIONNEL = [
            { bio: 'BIO_030', requiert: () => _prescritRegex(/\bavk\b|warfarine|fluindione|acenocoumarol|coumadine|previscan|sintrom|antivitamine\s*k/i),
              motif: 'INR — ne mesure que l\'effet d\'un antivitamine K' }
        ];
        BIO_CONDITIONNEL.forEach(bc => {
            if (bioPlan[bc.bio] && !bc.requiert()) delete bioPlan[bc.bio];
        });

        // Enrichir freqByOrigin pour les médicaments
        for (const [bioId, entry] of Object.entries(bioPlan)) {
            entry.meds.forEach(medDci => {
                if (!entry.freqByOrigin[medDci]) {
                    // Chercher la fréquence dans le suivi_periodique du médicament
                    const med = activeMeds.find(m => m.dci === medDci);
                    if (med && med.db_ref && med.db_ref.suivi_periodique) {
                        entry.freqByOrigin[medDci] = _extractFreqForBio(med.db_ref.suivi_periodique, bioId);
                    }
                }
            });
        }

        // ── FALLBACK : fréquences par défaut (pratique gériatrique standard) ──
        //   Appliqué uniquement si AUCUNE fréquence n'a été renseignée par le
        //   pathology rules, le médicament, ou le bio monitor. Conservateur.
        //   Référence : HAS bilan gériatrique, pratique de médecine interne du sujet âgé.
        const _DEFAULT_BIO_FREQ = {
            'BIO_001': 'Semestriel (trimestriel si diurétique/IEC/ARM)',
            'BIO_002': 'Semestriel (trimestriel si ISRS/thiazide)',
            'BIO_003': 'Semestriel',
            'BIO_004': 'Semestriel',
            'BIO_005': 'Annuel',
            'BIO_006': 'Annuel (selon contexte : IPP, diurétique)',
            'BIO_007': 'Semestriel si IC ou IR',
            'BIO_008': 'Annuel (si goutte ou diurétique)',
            'BIO_009': 'Annuel (NFS)',
            'BIO_010': 'Annuel (NFS)',
            'BIO_011': 'Annuel (NFS)',
            'BIO_012': 'Annuel (NFS)',
            'BIO_013': 'Annuel',
            'BIO_014': 'Annuel',
            'BIO_015': 'Annuel',
            'BIO_016': 'Annuel',
            'BIO_017': 'Annuel',
            // Valeur PAR DÉFAUT : elle s'applique à toute origine, donc ne nomme aucun
            // traitement (la statine a sa propre règle, conditionnée par `si_med`).
            'BIO_018': 'À la demande (myalgies, faiblesse musculaire)',
            'BIO_019': 'Annuel',
            'BIO_020': 'Annuel',
            'BIO_021': 'Annuel',
            'BIO_022': 'Annuel',
            'BIO_023': 'Annuel',
            'BIO_024': 'À la demande (pas de surveillance systématique)',
            'BIO_025': 'Annuel (ou selon suivi diabète)',
            'BIO_026': 'Semestriel (diabète)',
            'BIO_027_LDL': 'Annuel',
            'BIO_027_TG': 'Annuel',
            'BIO_028': 'Semestriel (IC)',
            'BIO_029': 'Trimestriel sous lithium',
            'BIO_030': 'Mensuel sous AVK (ou selon stabilité)',
            'BIO_031': 'Annuel',
            'BIO_032': 'À la demande (marqueur aigu)',
            'BIO_033': 'À la demande',
            'BIO_034': 'À la demande (aigu)',
            'BIO_035': 'Annuel',
            'BIO_036': 'À la demande',
            'BIO_037': 'À la demande (aigu)',
            'BIO_038': 'À la demande (bilan anémie)',
            'BIO_039': 'Annuel (NFS)',
            'BIO_040': 'Annuel (mensuel si AVK)',
            'BIO_041': 'Semestriel (ionogramme)',
            'BIO_042': 'À la demande (dysnatrémie)',
            'BIO_043': 'À la demande (bilan nutritionnel)',
            'BIO_044': 'Trimestriel sous digoxine (ESC 2021)',
            'BIO_045': 'Toutes les 6h en initiation HNF, quotidien à l\'équilibre',
            'BIO_046': 'Annuel si HTA/diabète/IRC (KDIGO 2022)',
            'BIO_CST': 'Annuel',
            'BIO_PHOS': 'Annuel',
            'BIO_048': 'Annuel',
            'BIO_T4': 'Selon TSH',
            'BIO_T3': 'Selon TSH'
        };
        for (const [bioId, entry] of Object.entries(bioPlan)) {
            if (entry.freqs.length === 0 && _DEFAULT_BIO_FREQ[bioId]) {
                entry.freqs.push(_DEFAULT_BIO_FREQ[bioId]);
                entry.freqByOrigin['Défaut gériatrique'] = _DEFAULT_BIO_FREQ[bioId];
            }
        }

        // Collecter les données suivi per-médicament (pour le mode "par médicament")
        const suiviPerMed = [];
        activeMeds.forEach(m => {
            let ref = m.db_ref; if (!ref) return;
            let hasSuivi = ref.suivi_initial || ref.suivi_periodique || ref.alerte_clinique || (Array.isArray(ref.bio_cible) && ref.bio_cible.length > 0);
            if (!hasSuivi) return;
            suiviPerMed.push({
                dci: ref.dci,
                initial: ref.suivi_initial || '',
                periodique: ref.suivi_periodique || '',
                alerte: ref.alerte_clinique || '',
                bioCibles: (ref.bio_cible || []).map(id => {
                    let name = (MASTER_DB.BIOLOGIE && MASTER_DB.BIOLOGIE[id]) ? MASTER_DB.BIOLOGIE[id].NOM_STANDARD : id;
                    let val = bioValues[id];
                    return { id, name, val };
                })
            });
        });

        // Stocker dans le registre pour re-rendu dynamique
        _registry.bioPlan = bioPlan;
        _registry.suiviPerMed = suiviPerMed;
        _registry.bioValues = bioValues;

        // Afficher le toggle si des données existent
        const bioIds = Object.keys(bioPlan);
        if (bioIds.length > 0 || suiviPerMed.length > 0) {
            const toggleEl = document.getElementById('suivi-mode-toggle');
            if (toggleEl) toggleEl.style.display = '';
        }

        // Rendu initial (mode par défaut = tableau croisé)
        const currentMode = document.querySelector('input[name="suiviMode"]:checked');
        _renderSuiviBio(bioPlan, suiviPerMed, bioValues, currentMode ? currentMode.value : 'croix', addAlert, counts, sexe);
    }


    if(counts.eviter === 0) document.getElementById('alertes-eviter').innerHTML = '<div class="alert alert-light">Aucune prescription inappropriée détectée.</div>';
    if(counts.initier === 0) document.getElementById('alertes-initier').innerHTML = '<div class="alert alert-light">Aucune omission majeure détectée.</div>';
    if(counts.usage === 0) document.getElementById('alertes-usage').innerHTML = '<div class="alert alert-light">Aucune adaptation posologique spécifique requise.</div>';
    if(counts.suivi === 0) document.getElementById('alertes-suivi').innerHTML = '<div class="alert alert-light">Aucun suivi biologique spécifique.</div>';
    // « Aucune interaction » serait FAUX quand les paires ont été repliées dans l'onglet
    // Interactions : on garde alors la note qui le dit.
    if(counts.ansm === 0 && !_ansmReplies.length) document.getElementById('alertes-ansm').innerHTML = '<div class="alert alert-light">Aucune interaction du thésaurus ANSM détectée.</div>';
    if(counts.interact === 0) document.getElementById('alertes-interact').innerHTML = '<div class="alert alert-light">Aucun risque clinique ou Pharmacocinétique détecté.</div>';
    // L'onglet AUC restait entièrement VIDE quand aucune paire n'était documentée — seul
    // des dix onglets à ne rien dire, ce qui se lit comme une panne. Il est rare par
    // construction : il n'affiche que les paires pour lesquelles une étude a MESURÉ le
    // rapport d'aires sous la courbe. Le dire explicitement vaut mieux qu'une page blanche.
    if(counts.auc === 0) document.getElementById('alertes-auc').innerHTML = '<div class="alert alert-light">Aucune interaction pharmacocinétique chiffrée pour cette ordonnance.<br><span class="small">Cet onglet montre les rapports d\'AUC <b>mesurés</b> (étude chez l\'homme, RCP) et ceux <b>prédits</b> par DDI-Predictor quand l\'exposition est au moins doublée ou divisée par deux. Son silence ne dit pas qu\'une association est sans risque : le modèle ne couvre que les interactions médiées par les CYP, et les risques cliniques figurent dans l\'onglet Interactions et le thésaurus ANSM dans le sien.</span></div>';
    if(counts.bio === 0) document.getElementById('alertes-bio').innerHTML = '<div class="alert alert-light">Aucune anomalie syndromique biologique.</div>';

    // =========================================================
    // 8. ONGLET GUIDELINES — Recommandations EBM par pathologie
    // =========================================================
    const divGuidelines = document.getElementById('alertes-guidelines');
    // Chaque recommandation de société savante peut être écartée pour la session :
    // toutes ne concernent pas le patient qu'on a devant soi (objectif abandonné,
    // ligne thérapeutique déjà arbitrée). La clé est « gl:<pathologie>|<classe> » —
    // elle reste donc stable d'une analyse à l'autre tant que la comorbidité est
    // cochée, et le masquage ne déborde pas sur une autre pathologie.
    // Le motif ne capture que les blocs de traitement (« alert … py-1 px-2 ») sans
    // <div> imbriqué : le HTML environnant (cartes, <details>) reste intact.
    const _BLOC_RECO_RE = /<div class="alert alert-[a-z]+ py-1 px-2[^"]*"[^>]*>((?:(?!<\/?div)[\s\S])*?)<\/div>/g;
    const _recosMasquables = (pathoId, html) => String(html).replace(_BLOC_RECO_RE, (bloc, corps) => {
        const m = corps.match(/<strong[^>]*>([\s\S]*?)<\/strong>/i);
        const label = m ? m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '';
        if (!label) return bloc;
        const maskKey = 'gl:' + pathoId + '|' + label;
        if (window._maskedAlerts && window._maskedAlerts.has(maskKey)) return '';
        const safeKey = cleAttributJs(maskKey);
        const btn = `<button type="button" class="btn-close float-end ms-2" style="font-size:0.6em;" aria-label="Masquer cette recommandation" title="Masquer cette recommandation pour la session" onclick="if(typeof maskGeriaAlert==='function')maskGeriaAlert('${safeKey}');return false;"></button>`;
        return bloc.replace(/(<div class="alert[^"]*"[^>]*>)/i, '$1' + btn);
    });
    if (divGuidelines && typeof PATHOLOGY_RULES_DB !== 'undefined' && activeComorbs.length > 0) {
        let guidelinesHtml = '';
        activeComorbs.forEach(pathoId => {
            const rule = PATHOLOGY_RULES_DB[pathoId];
            if (!rule || !rule.TRAITEMENTS) return;
            const _glStart = guidelinesHtml.length;

            // Résoudre la référence complète via GUIDELINE_INDEX
            let refFull = rule.REFERENCE || '';
            let refDetails = '';
            if (typeof GUIDELINE_INDEX !== 'undefined' && rule.SOURCES_EBM) {
                const allKeys = new Set();
                ['INITIER', 'EVITER'].forEach(cat => {
                    if (rule.SOURCES_EBM[cat]) {
                        Object.values(rule.SOURCES_EBM[cat]).forEach(v => {
                            // Extract guideline keys like ESC_HF_2023, COMPASS, etc.
                            const matches = v.match(/[A-Z][A-Z0-9_]+/g);
                            if (matches) matches.forEach(k => { if (GUIDELINE_INDEX[k]) allKeys.add(k); });
                        });
                    }
                });
                if (allKeys.size > 0) {
                    refDetails = Array.from(allKeys).map(k =>
                        `<li class="small text-muted">${(GUIDELINE_INDEX[k] && GUIDELINE_INDEX[k].ref) || k}</li>`
                    ).join('');
                }
            }

            guidelinesHtml += `<div class="card border-0 shadow-sm mb-3">
                <div class="card-header ga-card-header-recos">
                    <strong>${(typeof nomPathoAffiche === 'function') ? nomPathoAffiche(rule.NOM) : rule.NOM}</strong>
                    <br><small style="opacity:0.85;">${refFull}</small>
                </div>
                <div class="card-body p-2">`;

            // Références bibliographiques détaillées
            if (refDetails) {
                guidelinesHtml += `<details class="mb-2">
                    <summary class="small fw-bold" style="color:#6f42c1; cursor:pointer;">Références bibliographiques</summary>
                    <ul class="ps-3 mt-1 mb-0" style="font-size:0.8em;">${refDetails}</ul>
                </details>`;
            }

            // INITIER
            const initier = rule.TRAITEMENTS.INITIER;
            if (initier && initier.length > 0) {
                guidelinesHtml += `<div class="mb-2"><strong class="text-success small">A INITIER</strong></div>`;
                initier.forEach(trt => {
                    // Chercher la source EBM spécifique
                    let srcEbm = '';
                    if (rule.SOURCES_EBM && rule.SOURCES_EBM.INITIER && trt.classe) {
                        for (const [k, v] of Object.entries(rule.SOURCES_EBM.INITIER)) {
                            if (trt.classe && (sanitizeText(trt.classe).includes(sanitizeText(k)) || sanitizeText(k).includes(sanitizeText(trt.classe.split('(')[0].trim())))) {
                                srcEbm = v; break;
                            }
                        }
                    }

                    // Composants (quadrithérapie IC, bithérapie HTA)
                    let composantsHtml = '';
                    if (trt.composants && Array.isArray(trt.composants) && trt.composants.length > 0) {
                        composantsHtml = `<ul class="ps-3 mb-1">${trt.composants.map(c => {
                            if (typeof c === 'string') return `<li class="small">${c}</li>`;
                            return `<li class="small">${c.classe || ''} ${c.niveau ? `<span class="badge bg-success" style="font-size:0.6em;">Niveau ${c.niveau}</span>` : ''}${c.note ? ` <em class="text-muted" style="font-size:0.85em;">${c.note}</em>` : ''}</li>`;
                        }).join('')}</ul>`;
                    }

                    if (trt.classe || trt.indication || composantsHtml) {
                    guidelinesHtml += `<div class="alert alert-success py-1 px-2 mb-1 shadow-sm" style="border-left:3px solid #198754;">
                        <strong class="small">${trt.classe || ''}</strong>
                        ${trt.niveau_preuve ? ` <span class="badge bg-success" style="font-size:0.6em;">Niveau ${trt.niveau_preuve}</span>` : ''}
                        ${srcEbm ? ` <span class="badge bg-dark float-end" style="font-size:0.6em;" title="${srcEbm}">${srcEbm.length > 40 ? srcEbm.substring(0,40)+'...' : srcEbm}</span>` : ''}
                        ${trt.dci_exemples ? `<br><small class="text-muted">DCI : ${trt.dci_exemples.join(', ')}</small>` : ''}
                        ${trt.indication ? `<br><small>${trt.indication}</small>` : (trt.posologie ? `<br><small>${trt.posologie}</small>` : '')}
                        ${trt.exception ? `<br><small class="text-muted fst-italic">${trt.exception}</small>` : ''}
                        ${composantsHtml}
                        ${trt.condition ? `<br><small class="text-muted fst-italic">Condition : ${trt.condition}</small>` : ''}
                        ${trt.note ? `<br><small class="text-info">${trt.note}</small>` : ''}
                        ${trt.contre_indication_dfg ? `<br><small class="text-danger">${trt.contre_indication_dfg}</small>` : ''}
                        ${trt.ref && !srcEbm ? ` <span class="badge bg-secondary float-end" style="font-size:0.6em;">${trt.ref}</span>` : ''}
                    </div>`;
                    }
                });
            }

            // CRISE_AIGUE (ex: Goutte)
            const criseAigue = rule.TRAITEMENTS.CRISE_AIGUE;
            if (criseAigue && criseAigue.length > 0) {
                guidelinesHtml += `<div class="mb-2 mt-2"><strong class="text-warning small">TRAITEMENT DE LA CRISE</strong></div>`;
                criseAigue.forEach(trt => {
                    guidelinesHtml += `<div class="alert alert-warning py-1 px-2 mb-1 shadow-sm" style="border-left:3px solid #ffc107;">
                        <strong class="small">${trt.classe || ''}</strong>
                        ${trt.indication ? `<br><small>${trt.indication}</small>` : (trt.posologie ? `<br><small>${trt.posologie}</small>` : '')}
                        ${trt.note ? `<br><small class="text-muted">${trt.note}</small>` : ''}
                    </div>`;
                });
            }

            // TRAITEMENT_FOND (ex: Goutte)
            const traitFond = rule.TRAITEMENTS.TRAITEMENT_FOND;
            if (traitFond && traitFond.length > 0) {
                guidelinesHtml += `<div class="mb-2 mt-2"><strong class="text-success small">TRAITEMENT DE FOND</strong></div>`;
                traitFond.forEach(trt => {
                    let srcEbm = '';
                    if (rule.SOURCES_EBM && rule.SOURCES_EBM.INITIER) {
                        for (const [k, v] of Object.entries(rule.SOURCES_EBM.INITIER)) {
                            if (trt.classe && (sanitizeText(trt.classe).includes(sanitizeText(k)) || sanitizeText(k).includes(sanitizeText(trt.classe.split('(')[0].trim())))) {
                                srcEbm = v; break;
                            }
                        }
                    }
                    guidelinesHtml += `<div class="alert alert-success py-1 px-2 mb-1 shadow-sm" style="border-left:3px solid #198754;">
                        <strong class="small">${trt.classe || ''}</strong>
                        ${trt.niveau_preuve ? ` <span class="badge bg-success" style="font-size:0.6em;">Niveau ${trt.niveau_preuve}</span>` : ''}
                        ${srcEbm ? ` <span class="badge bg-dark float-end" style="font-size:0.6em;">${srcEbm}</span>` : ''}
                        ${trt.indication ? `<br><small>${trt.indication}</small>` : (trt.posologie ? `<br><small>${trt.posologie}</small>` : '')}
                        ${trt.note ? `<br><small class="text-info">${trt.note}</small>` : ''}
                    </div>`;
                });
            }

            // ANTICOAGULATION (ex: FA)
            const anticoag = rule.TRAITEMENTS.ANTICOAGULATION;
            if (anticoag) {
                guidelinesHtml += `<div class="mb-2 mt-2"><strong class="text-primary small">ANTICOAGULATION</strong></div>`;
                guidelinesHtml += `<div class="alert alert-primary py-1 px-2 mb-1 shadow-sm" style="border-left:3px solid #0d6efd;">
                    <small>${anticoag.indication || ''}</small>
                    ${anticoag.premiere_ligne ? `<br><strong class="small">${anticoag.premiere_ligne.classe || ''}</strong> <small class="text-muted">${anticoag.premiere_ligne.note || ''}</small>` : ''}
                </div>`;
                if (anticoag.regles_specifiques_doac) {
                    anticoag.regles_specifiques_doac.forEach(d => {
                        guidelinesHtml += `<div class="small ps-3 mb-1"><strong>${d.dci || ''}</strong> : ${d.dose_pleine || ''} ${d.dose_reduite ? `| Réduite : ${d.dose_reduite}` : ''} ${d.ci_dfg ? `| CI : DFG ${d.ci_dfg}` : ''}</div>`;
                    });
                }
            }

            // CONTROLE_FREQUENCE (ex: FA — bêtabloquants, diltiazem, digoxine)
            const cFreq = rule.TRAITEMENTS.CONTROLE_FREQUENCE;
            if (cFreq) {
                guidelinesHtml += `<div class="mb-2 mt-2"><strong class="text-success small">CONTRÔLE DE LA FRÉQUENCE</strong></div>`;
                const pl = Array.isArray(cFreq.premiere_ligne) ? cFreq.premiere_ligne.join(', ') : (cFreq.premiere_ligne || '');
                guidelinesHtml += `<div class="alert alert-success py-1 px-2 mb-1 shadow-sm" style="border-left:3px solid #198754;">
                    ${pl ? `<strong class="small">1re ligne :</strong> <small>${pl}</small>` : ''}
                    ${cFreq.cible_fc ? `<br><small><strong>Cible FC :</strong> ${cFreq.cible_fc}</small>` : ''}
                    ${cFreq.cible_fc_strict ? `<br><small><strong>Cible stricte :</strong> ${cFreq.cible_fc_strict}</small>` : ''}
                    ${Array.isArray(cFreq.notes) ? `<ul class="ps-3 mb-0 mt-1">${cFreq.notes.map(n => `<li class="small text-muted">${n}</li>`).join('')}</ul>` : ''}
                </div>`;
            }

            // CONTROLE_RYTHME (ex: FA — antiarythmiques)
            const cRyt = rule.TRAITEMENTS.CONTROLE_RYTHME;
            if (cRyt && Array.isArray(cRyt.antiarythmiques) && cRyt.antiarythmiques.length > 0) {
                guidelinesHtml += `<div class="mb-2 mt-2"><strong class="text-info small">CONTRÔLE DU RYTHME (antiarythmiques)</strong></div>`;
                cRyt.antiarythmiques.forEach(a => {
                    guidelinesHtml += `<div class="alert alert-info py-1 px-2 mb-1 shadow-sm" style="border-left:3px solid #0dcaf0;">
                        <strong class="small">${a.dci || ''}</strong>
                        ${a.indication ? `<br><small>${a.indication}</small>` : ''}
                        ${a.note ? `<br><small class="text-muted fst-italic">${a.note}</small>` : ''}
                        ${a.ci ? `<br><small class="text-danger">CI : ${a.ci}</small>` : ''}
                    </div>`;
                });
            }

            // EVITER (liste déroulante — médicaments non prescrits)
            const eviter = rule.TRAITEMENTS.EVITER;
            if (eviter && eviter.length > 0) {
                let eviterItems = '';
                eviter.forEach(trt => {
                    let srcEbm = '';
                    if (rule.SOURCES_EBM && rule.SOURCES_EBM.EVITER) {
                        for (const [k, v] of Object.entries(rule.SOURCES_EBM.EVITER)) {
                            if (trt.classe && (sanitizeText(trt.classe).includes(sanitizeText(k)) || sanitizeText(k).includes(sanitizeText(trt.classe.split('(')[0].trim())))) {
                                srcEbm = v; break;
                            }
                        }
                    }
                    if (trt.classe || trt.raison) {
                    // alert-light : ne pas compter dans le badge du tab Guidelines
                    // (updateTabCounters exclut .alert-light). Cf. user : les "à éviter"
                    // ne sont PAS prescrits chez ce patient — simple information de principe.
                    eviterItems += `<div class="alert alert-light py-1 px-2 mb-1" style="border-left:3px solid #adb5bd;">
                        <strong class="small text-muted">${trt.classe || ''}</strong>
                        ${trt.gravite ? ` <span class="badge bg-light text-muted border" style="font-size:0.6em;">${trt.gravite}</span>` : ''}
                        ${srcEbm ? ` <span class="badge bg-light text-muted border float-end" style="font-size:0.6em;" title="${srcEbm}">${srcEbm.length > 40 ? srcEbm.substring(0,40)+'...' : srcEbm}</span>` : ''}
                        ${!srcEbm && trt.ref_stopp ? ` <span class="badge bg-light text-muted border float-end me-1" style="font-size:0.6em;">${trt.ref_stopp}</span>` : ''}
                        ${trt.raison ? `<br><small class="text-muted">${trt.raison}</small>` : ''}
                        ${trt.condition ? `<br><small class="text-muted fst-italic">${trt.condition}</small>` : ''}
                    </div>`;
                    }
                });
                guidelinesHtml += `<details class="mb-2 mt-2"><summary class="text-muted small fw-bold" style="cursor:pointer;">À éviter en cas de prescription future (${eviter.length}) — information de principe</summary><div class="mt-1">${eviterItems}</div></details>`;
            }

            // Helper : ne proposer une déprescription que si le patient prend
            // réellement un médicament de la classe visée.
            const _activeMedsHasClass = (classLabel) => {
                if (!classLabel || typeof activeMeds === 'undefined' || activeMeds.length === 0) return false;
                // Extraire le mot-clé principal : ignorer parenthèses, conditions
                // ("si ...", "> 8 semaines", "(ACB ≥ 3)") pour ne garder que
                // la classe thérapeutique.
                const core = String(classLabel)
                    .split('(')[0]
                    .split(/\s+si\s+/i)[0]
                    .split(/\s+>\s*/)[0]
                    .split(/\s+\d/)[0]
                    .trim();
                const key = (typeof sanitizeText === 'function') ? sanitizeText(core) : core.toLowerCase();
                if (!key || key.length < 3) return false;
                return activeMeds.some(m => {
                    const dci = (typeof sanitizeText === 'function') ? sanitizeText(m.dci || '') : (m.dci || '').toLowerCase();
                    const cls = (typeof sanitizeText === 'function') ? sanitizeText(m.classe || '') : (m.classe || '').toLowerCase();
                    if (typeof matchesDrugClassAnsm === 'function') return matchesDrugClassAnsm(dci, cls, key);
                    if (typeof matchesDrugClass === 'function') return matchesDrugClass(dci, cls, key);
                    return dci.includes(key) || cls.includes(key) || key.includes(cls);
                });
            };

            // DEPRESCRIPTION (soins palliatifs, fragilité)
            // On filtre par activeMeds pour ne pas proposer de déprescrire
            // un médicament que le patient ne prend pas (bug #3).
            const deprescription = rule.TRAITEMENTS.DEPRESCRIPTION;
            if (deprescription) {
                if (deprescription.a_arreter_systematiquement) {
                    const aArr = deprescription.a_arreter_systematiquement.filter(d => _activeMedsHasClass(d.classe));
                    if (aArr.length > 0) {
                        guidelinesHtml += `<div class="mb-2 mt-2"><strong class="text-warning small">DEPRESCRIPTION</strong></div>`;
                        aArr.forEach(d => {
                            guidelinesHtml += `<div class="alert alert-warning py-1 px-2 mb-1" style="border-left:3px solid #ffc107;">
                                <strong class="small">${d.classe || ''}</strong>${d.raison ? `<br><small>${d.raison}</small>` : ''}
                            </div>`;
                        });
                    }
                }
                if (deprescription.a_conserver) {
                    guidelinesHtml += `<div class="mb-2 mt-2"><strong class="text-success small">A CONSERVER / OPTIONS UTILES</strong></div>`;
                    deprescription.a_conserver.forEach(d => {
                        const onBoard = _activeMedsHasClass(d.classe);
                        const badge = onBoard ? ' <span class="badge bg-success" style="font-size:0.6em;">en cours</span>' : ' <span class="badge bg-light text-muted border" style="font-size:0.6em;">option à envisager</span>';
                        guidelinesHtml += `<div class="alert alert-success py-1 px-2 mb-1" style="border-left:3px solid #198754;">
                            <strong class="small">${d.classe || ''}</strong>${badge}${d.indication ? `<br><small>${d.indication}</small>` : ''}
                        </div>`;
                    });
                }
            }

            // DEPRESCRIPTION_CIBLES (fragilité) — filtrer par activeMeds
            const depCibles = rule.TRAITEMENTS.DEPRESCRIPTION_CIBLES;
            if (depCibles) {
                const depFilt = depCibles.filter(d => _activeMedsHasClass(d.classe));
                if (depFilt.length > 0) {
                    guidelinesHtml += `<div class="mb-2 mt-2"><strong class="text-warning small">CIBLES DE DEPRESCRIPTION</strong></div>`;
                    depFilt.forEach(d => {
                        guidelinesHtml += `<div class="alert alert-warning py-1 px-2 mb-1" style="border-left:3px solid #ffc107;">
                            <strong class="small">${d.classe || ''}</strong>
                            ${d.ref ? ` <span class="badge bg-secondary float-end" style="font-size:0.6em;">${d.ref}</span>` : ''}
                            ${d.action ? `<br><small>${d.action}</small>` : ''}
                        </div>`;
                    });
                }
            }

            // CIBLES HbA1c (diabète)
            const cibles = rule.TRAITEMENTS.CIBLES_HBA1C;
            if (cibles) {
                guidelinesHtml += `<div class="mb-2 mt-2"><strong class="text-info small">CIBLES HbA1c INDIVIDUALISEES</strong>
                    ${cibles.ref ? ` <span class="badge bg-dark" style="font-size:0.6em;">${cibles.ref}</span>` : ''}</div>`;
                ['general', 'sujet_age_robuste', 'sujet_age_fragile', 'fin_de_vie'].forEach(k => {
                    if (cibles[k]) {
                        guidelinesHtml += `<div class="small ps-2 mb-1">${cibles[k].max ? `<strong>HbA1c ≤ ${cibles[k].max}%</strong> — ` : ''}${cibles[k].note || ''}</div>`;
                    }
                });
            }

            // INTERACTIONS CRITIQUES
            // Une interaction n'est un danger ACTIF que si toute la combinaison est
            // réellement prescrite. Sinon c'est une information de principe : on la
            // bascule en « Contre-indiqué en cas de prescription future » (gris, repliée)
            // au lieu du rouge alarmant, qui était trop fort pour une simple mise en garde.
            const interCrit = rule.INTERACTIONS_CRITIQUES;
            if (interCrit && interCrit.length > 0) {
                // Un élément (ex. « IEC ou ARA2 ou ARNI ») est présent si au moins une de
                // ses alternatives correspond à un médicament actif ; la combinaison est
                // prescrite si TOUS ses éléments sont présents.
                const _comboElementPresent = (elem) => String(elem || '')
                    .split(/\bou\b/i)
                    .some(alt => _activeMedsHasClass(alt.trim()));
                const _comboPrescribed = (combo) => Array.isArray(combo) && combo.length > 0
                    && combo.every(_comboElementPresent);

                const interActive = interCrit.filter(ic => _comboPrescribed(ic.combinaison));
                const interFuture = interCrit.filter(ic => !_comboPrescribed(ic.combinaison));

                if (interActive.length > 0) {
                    guidelinesHtml += `<div class="mb-2 mt-2"><strong class="text-danger small">INTERACTIONS CRITIQUES SPECIFIQUES</strong></div>`;
                    interActive.forEach(ic => {
                        guidelinesHtml += `<div class="alert alert-danger py-1 px-2 mb-1 bg-danger bg-opacity-10" style="border-left:3px solid #dc3545;">
                            <strong class="small">${ic.combinaison ? ic.combinaison.join(' + ') : ''}</strong>
                            ${ic.gravite ? ` <span class="badge bg-danger" style="font-size:0.6em;">${ic.gravite}</span>` : ''}
                            ${ic.risque ? `<br><small class="text-danger">${ic.risque}</small>` : ''}
                            ${ic.conduite ? `<br><small>${ic.conduite}</small>` : ''}
                            ${ic.surveillance ? `<br><small class="text-info">${ic.surveillance}</small>` : ''}
                        </div>`;
                    });
                }

                if (interFuture.length > 0) {
                    let futItems = '';
                    interFuture.forEach(ic => {
                        futItems += `<div class="alert alert-light py-1 px-2 mb-1" style="border-left:3px solid #adb5bd;">
                            <strong class="small text-muted">${ic.combinaison ? ic.combinaison.join(' + ') : ''}</strong>
                            ${ic.gravite ? ` <span class="badge bg-light text-muted border" style="font-size:0.6em;">${ic.gravite}</span>` : ''}
                            ${ic.risque ? `<br><small class="text-muted">${ic.risque}</small>` : ''}
                            ${ic.conduite ? `<br><small class="text-muted">${ic.conduite}</small>` : ''}
                            ${ic.surveillance ? `<br><small class="text-muted">${ic.surveillance}</small>` : ''}
                        </div>`;
                    });
                    guidelinesHtml += `<details class="mb-2 mt-2"><summary class="text-muted small fw-bold" style="cursor:pointer;">Contre-indiqué en cas de prescription future (${interFuture.length}) — information de principe</summary><div class="mt-1">${futItems}</div></details>`;
                }
            }

            // PRINCIPES (notes générales, ex: KC)
            const principes = rule.TRAITEMENTS.PRINCIPES;
            if (principes && principes.length > 0) {
                principes.forEach(p => {
                    if (p.note) guidelinesHtml += `<div class="alert alert-light py-1 px-2 mb-1 border"><small class="text-muted fst-italic">${p.note}</small></div>`;
                });
            }

            // SURVEILLANCE_TOXICITE (ex: KC tumeur solide — protocoles de surveillance par classe)
            const survTox = rule.TRAITEMENTS.SURVEILLANCE_TOXICITE;
            if (survTox && survTox.length > 0) {
                guidelinesHtml += `<div class="mb-2 mt-2"><strong class="text-info small">SURVEILLANCE DES TOXICITES</strong></div>`;
                survTox.forEach(st => {
                    let bioList = (st.bio || []).map(b => {
                        let name = (MASTER_DB.BIOLOGIE && MASTER_DB.BIOLOGIE[b]) ? MASTER_DB.BIOLOGIE[b].NOM_STANDARD : b;
                        return name;
                    }).join(', ');
                    guidelinesHtml += `<div class="alert alert-info py-1 px-2 mb-1 shadow-sm" style="border-left:3px solid #0dcaf0;">
                        <strong class="small">${st.classe || ''}</strong>
                        ${st.risque ? `<br><small class="text-danger">${st.risque}</small>` : ''}
                        ${st.schema ? `<br><small>${st.schema}</small>` : ''}
                        ${bioList ? `<br><small class="text-muted">Bio : ${bioList}</small>` : ''}
                        ${st.conduite ? `<br><small class="text-info fw-bold">${st.conduite}</small>` : ''}
                        ${st.conduite_neutropenie_febrile ? `<br><small class="text-danger fw-bold">${st.conduite_neutropenie_febrile}</small>` : ''}
                        ${st.conduite_grade3 ? `<br><small class="text-warning fw-bold">${st.conduite_grade3}</small>` : ''}
                    </div>`;
                });
            }

            guidelinesHtml += `</div></div>`;
            guidelinesHtml = guidelinesHtml.slice(0, _glStart)
                + _recosMasquables(pathoId, guidelinesHtml.slice(_glStart));
        });

        if (guidelinesHtml) {
            divGuidelines.innerHTML = guidelinesHtml;
        } else {
            divGuidelines.innerHTML = '<div class="alert alert-light">Aucune guideline spécifique pour les pathologies sélectionnées.</div>';
        }
    } else if (divGuidelines) {
        divGuidelines.innerHTML = activeComorbs.length === 0
            ? '<div class="alert alert-light">Ajoutez des comorbidités pour voir les recommandations des sociétés savantes.</div>'
            : '<div class="alert alert-light">Données PATHOLOGY_RULES_DB non disponibles.</div>';
    }

    // =========================================================
    // 🧠 SYNTHÈSE — version recentrée (v0.53)
    //   Contenu ciblé :
    //    1. Médicaments à AJOUTER (omissions INITIER)
    //    2. Médicaments à RETIRER / SUBSTITUER (CI, PIM, doublons)
    //    3. Problèmes biologiques (anomalies détectées)
    //   L'utilisateur ne souhaite PAS voir ici :
    //    - la vue transversale par médicament
    //    - le schéma de surveillance bio (déjà dans onglet Suivi)
    //    - les indicateurs chiffrés (déjà dans les badges d'onglets)
    // =========================================================
    {
        let synthHtml = '';

        // ── 1. MÉDICAMENTS À AJOUTER ──
        const toAdd = (_registry.byDomain.initier || []).map(a => ({
            titre: a.titre || '',
            message: a.message || '',
            alternatives: a.alternatives || '',
            source: a.sources_label || ''
        }));

        // ── 2. MÉDICAMENTS À RETIRER / SUBSTITUER ──
        //    (CI, PIM, doublons — classés par gravité)
        const toRemove = [];
        for (const [dci, domains] of Object.entries(_registry.byMed)) {
            if (!domains.eviter) continue;
            domains.eviter.forEach(e => {
                let isCI = e.gravite && (String(e.gravite).includes('CONTRE-INDICATION') || String(e.gravite).includes('ABSOLUE'));
                // La gravité d'une entrée du registre venait du SEUL champ `gravite`, que
                // seule la table des contre-indications par pathologie renseigne. Une
                // alerte `danger` du moteur — dabigatran sous DFG 30, antimuscarinique
                // dans la démence — était donc comptée comme un simple avertissement, et
                // le bandeau de synthèse pouvait annoncer « Dossier sans alerte critique »
                // au-dessus de quatre cartes rouges. Le défaut restait invisible tant
                // qu'une contre-indication de pathologie accompagnait le tableau ; il est
                // apparu le jour où ces cartes, devenues redondantes, ont été absorbées.
                const estDanger = isCI || e.severity === 'danger';
                toRemove.push({
                    dci: dci,
                    action: isCI ? 'ARRÊTER' : 'SUBSTITUER / RÉÉVALUER',
                    severity: estDanger ? 'danger' : 'warning',
                    priority: estDanger ? 1 : 2,
                    reason: e.text || '',
                    source: e.source || ''
                });
            });
        }
        toRemove.sort((a, b) => a.priority - b.priority);
        // ── Une ligne par MÉDICAMENT, pas par règle ──────────────────────────────
        // La cyamémazine ressortait TROIS fois dans « médicaments à retirer » — une par
        // règle qui la vise — et trois fois encore dans les actions prioritaires. Le
        // lecteur relit le même nom sans savoir s'il s'agit de trois problèmes ou d'un
        // seul. Les motifs sont regroupés sous la molécule : c'est elle qu'on décide de
        // garder ou de retirer, pas la règle.
        //
        // La ligne prend le degré le PLUS FORT de ses motifs — un « à arrêter » ne doit
        // pas se diluer dans deux « à réévaluer » —, et les motifs sont dédupliqués entre
        // eux (deux règles peuvent formuler la même chose).
        {
            const parMed = new Map();
            for (const r of toRemove) {
                const cle = (r.dci || '').toLowerCase();
                if (!parMed.has(cle)) { parMed.set(cle, { ...r, motifs: [], sources: [] }); }
                const e = parMed.get(cle);
                const raison = (r.reason || '').trim();
                if (raison && !e.motifs.some(x => x.slice(0, 60).toLowerCase() === raison.slice(0, 60).toLowerCase())) e.motifs.push(raison);
                if (r.source && !e.sources.includes(r.source)) e.sources.push(r.source);
                if (r.priority < e.priority) { e.priority = r.priority; e.action = r.action; }
                if (r.severity === 'danger') e.severity = 'danger';
            }
            const groupes = [...parMed.values()].map(e => ({
                ...e,
                reason: e.motifs.join(' · '),
                source: e.sources.slice(0, 2).join(' | ')
            }));
            groupes.sort((a, b) => a.priority - b.priority);
            toRemove.length = 0;
            toRemove.push(...groupes);
        }

        // ── 3. PROBLÈMES BIOLOGIQUES ──
        //    On récupère les alertes de l'onglet Bio (SYND_xxx déclenchés)
        const bioIssues = (_registry.byDomain.bio || []).map(a => ({
            titre: a.titre || a.text || '',
            message: a.message || '',
            severity: a.severity || 'warning'
        }));

        // ── 4. INTERACTIONS CRITIQUES (danger seulement, dédupliquées) ──
        //    L'utilisateur consulte d'abord la Synthèse → doit voir les interactions
        //    danger sans aller sur l'onglet dédié. Limite : top 8 par texte unique.
        const interactCritical = [];
        {
            const seenSig = new Set();
            (_registry.byDomain.interact || []).forEach(a => {
                if (a.severity !== 'danger') return;
                const sig = (a.text || '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 200);
                if (seenSig.has(sig)) return;
                seenSig.add(sig);
                interactCritical.push({ text: a.text || '', severity: a.severity });
                if (interactCritical.length >= 8) return;
            });
        }

        // =====================================================
        // ── NOUVEAUTÉS Commit 1 : EN-TÊTE + PROFIL + BIO + TOP ACTIONS + BANDEAU
        // =====================================================

        // Données structurées partagées écran ↔ PDF (single source of truth).
        // Alimentées par les synthBuild* avant retour HTML, exposées via _registry.synthData.
        const synthData = {
            riskChips: [],         // [{ label, level, title }]
            topActions: [],        // [{ icon, txt, level, kind }]
            banner: null,          // { level, icon, msg, nbDanger, nbWarning, nbOmissions }
            mechanismClusters: null,  // lien vers var existante (rempli plus bas)
            interactCritical: null,
            bioIssues: null,
            toAdd: null,
            toRemoveFiltered: null,
            aberrantInputs: []     // [{ field, value, range }] — saisies hors plages plausibles
        };

        // [Z] Détection de saisies aberrantes (typo unité, inversion décimale, ordre
        // de grandeur). Bornes physiologiquement plausibles incluant les extrêmes
        // cliniques (pas les bornes "normales"). Non bloquant — flag visuel.
        {
            const ranges = [
                { field: 'Âge',      val: patientAge,            min: 18,   max: 115, unit: 'ans' },
                { field: 'Poids',    val: parseFloat(getVal && getVal('patientPoids')) || 0, min: 25, max: 300, unit: 'kg', skipZero: true },
                { code: 'BIO_004',   field: 'DFG',       min: 1,    max: 200,  unit: 'ml/min' },
                { code: 'BIO_001',   field: 'K+',        min: 1.5,  max: 8.5,  unit: 'mmol/L' },
                { code: 'BIO_002',   field: 'Na+',       min: 105,  max: 180,  unit: 'mmol/L' },
                { code: 'BIO_003',   field: 'Créat',     min: 10,   max: 3000, unit: 'µmol/L' },
                { code: 'BIO_009',   field: 'Hb',        min: 3,    max: 22,   unit: 'g/dL' },
                { code: 'BIO_010',   field: 'Plaquettes',min: 1,    max: 2000, unit: 'G/L' },
                { code: 'BIO_026',   field: 'HbA1c',     min: 3,    max: 20,   unit: '%' },
                { code: 'BIO_030',   field: 'INR',       min: 0.5,  max: 15,   unit: '' },
                { code: 'BIO_031',   field: 'QTc',       min: 250,  max: 700,  unit: 'ms' },
                { code: 'BIO_019',   field: 'TSH',       min: 0.001,max: 200,  unit: 'mUI/L' },
                { code: 'BIO_025',   field: 'Glycémie',  min: 0.5,  max: 50,   unit: 'mmol/L' },
                { code: 'BIO_017',   field: 'Bili',      min: 1,    max: 1000, unit: 'µmol/L' },
                { code: 'BIO_005',   field: 'Calcémie',  min: 1.0,  max: 4.0,  unit: 'mmol/L' },
                { code: 'BIO_006',   field: 'Magnésium', min: 0.3,  max: 2.0,  unit: 'mmol/L' },
                { code: 'BIO_029',   field: 'Lithium',   min: 0,    max: 5,    unit: 'mEq/L' },
                { code: 'BIO_034',   field: 'Troponine', min: 0,    max: 100000, unit: 'ng/L' },
                { code: 'BIO_044',   field: 'Digoxinémie', min: 0,  max: 10,   unit: 'ng/mL' },
                { code: 'BIO_045',   field: 'TCA',       min: 0.5,  max: 10,   unit: 'ratio' },
                { code: 'BIO_046',   field: 'Albuminurie', min: 0,  max: 10000, unit: 'mg/g' },
                { code: 'BIO_039',   field: 'VGM',       min: 40,   max: 140,  unit: 'fL' },
                { code: 'BIO_023',   field: 'Vit D',     min: 0,    max: 200,  unit: 'ng/mL' }
            ];
            ranges.forEach(r => {
                let v = r.code ? bioValues[r.code] : r.val;
                if (v == null || v === '' || isNaN(v)) return;
                const num = parseFloat(v);
                if (!isFinite(num)) return;
                if (r.skipZero && num === 0) return;
                if (num === 0 && r.code) return;  // 0 = non saisi pour les bio
                if (num < r.min || num > r.max) {
                    synthData.aberrantInputs.push({
                        field: r.field,
                        value: num + (r.unit ? ' ' + r.unit : ''),
                        range: r.min + '-' + r.max + (r.unit ? ' ' + r.unit : '')
                    });
                }
            });
        }

        // [A] EN-TÊTE NARRATIF PATIENT
        const synthBuildHeader = () => {
            const sexeLabel = sexe === 'F' ? 'Mme' : (sexe === 'M' ? 'M.' : 'Patient(e)');
            const ageStr = patientAge > 0 ? `${patientAge} ans` : 'âge non renseigné';
            const fragLabel = (typeof getVal === 'function' && getVal('scoreCFS') >= 7) ? ' fragile sévère (CFS ' + getVal('scoreCFS') + ')'
                : (isFragile ? ' fragile (CFS ' + (getVal('scoreCFS') || '≥6') + ')' : '');
            const nbComorbs = (activeComorbs || []).length;
            const nbMeds = (activeMeds || []).length;
            const polyLabel = nbMeds >= 10 ? ' — <span class="text-danger fw-bold">polypharmacie majeure</span>'
                : nbMeds >= 5 ? ' — polypharmacie' : '';
            // Top 3 comorbs (pour synthèse en 1 ligne)
            const comorbLabels = (activeComorbs || []).slice(0, 5).map(c => {
                const p = (typeof MASTER_DB !== 'undefined' && MASTER_DB.PATHOLOGIES) ? MASTER_DB.PATHOLOGIES[c] : null;
                return p ? ((typeof nomPathoAffiche === 'function') ? nomPathoAffiche(p.NOM_STANDARD || c) : (p.NOM_STANDARD || c)) : c;
            });
            const moreComorbs = nbComorbs > 5 ? ` +${nbComorbs - 5}` : '';
            const comorbStr = comorbLabels.length ? comorbLabels.join(', ') + moreComorbs : 'aucune comorbidité saisie';
            const dispo = (typeof dispositifsDeclares === 'function') ? dispositifsDeclares().map(d => d.libelle) : [];
            const dispoStr = (dispo.length ? '<br><span class="small text-muted">Porteur de : ' + escapeHtml(dispo.join(', ')) + '</span>' : '')
                + ((typeof douleurDeclaree === 'function' && douleurDeclaree()) ? '<br><span class="small ' + (douleurDeclaree().statut === 'non_controlee' ? 'fw-semibold" style="color:#b45309;' : 'text-muted') + '">' + escapeHtml(douleurDeclaree().texte) + '</span>' : '');
            return `<div class="card mb-2 shadow-sm" style="border-left:4px solid #0d6efd;">
                <div class="card-body py-2 px-3">
                    <strong>${sexeLabel} ${ageStr}${fragLabel}</strong>
                    <span class="text-muted"> — ${nbComorbs} comorbidité${nbComorbs > 1 ? 's' : ''} · ${nbMeds} médicament${nbMeds > 1 ? 's' : ''}${polyLabel}</span>
                    <br><span class="small text-muted">${escapeHtml(comorbStr)}</span>${dispoStr}
                </div>
            </div>`;
        };

        // [B] PROFIL DE RISQUE (chips de scores composites)
        const synthBuildRiskProfile = () => {
            const chipsData = [];   // [{label, level, title}]
            const pushChip = (label, level, title) => chipsData.push({ label, level, title: title || '' });
            // CHA₂DS₂-VA (recalcul léger, ESC 2024 sans sexe)
            let cha = 0;
            if (patientAge >= 75) cha += 2; else if (patientAge >= 65) cha += 1;
            if (activeComorbs.some(c => ['PAT_002', 'PAT_003'].includes(c))) cha += 1;
            if (activeComorbs.includes('PAT_005')) cha += 1;
            if (activeComorbs.some(c => ['PAT_016', 'PAT_016a', 'PAT_016b'].includes(c))) cha += 1;
            if (activeComorbs.includes('PAT_008')) cha += 2;
            if (activeComorbs.some(c => ['PAT_004', 'PAT_007'].includes(c))) cha += 1;
            if (activeComorbs.includes('PAT_006')) {
                pushChip(`CHA₂DS₂-VA ${cha}`, cha >= 2 ? 'danger' : (cha >= 1 ? 'warning' : 'success'), 'ESC 2024 — anticoag si ≥2');
            }
            // HAS-BLED
            // Même calcul que l'onglet Scores : deux implémentations avaient divergé.
            const hb = scoreHasBled(bioValues || {}, patientAge, sexe).score;
            if (activeComorbs.includes('PAT_006')) {
                pushChip(`HAS-BLED ${hb}`, hb >= 3 ? 'danger' : (hb >= 1 ? 'warning' : 'success'), 'Pisters 2010 — risque hémorragique sous anticoag');
            }
            // ACB
            if (scoreACB_global > 0) {
                const lbl = scoreACB_global >= 3 ? 'élevée' : 'modérée';
                pushChip(`ACB ${scoreACB_global} (${lbl})`, scoreACB_global >= 3 ? 'danger' : (scoreACB_global >= 1 ? 'warning' : 'success'), 'Boustani 2008 — risque cognitif/chutes');
            }
            // QT
            if (typeof maxQTLevel_global !== 'undefined' && maxQTLevel_global > 0) {
                const lvl = maxQTLevel_global >= 3 ? 'Établi (KR)' : maxQTLevel_global >= 2 ? 'Possible' : 'Conditionnel';
                pushChip(`QT ${lvl}`, maxQTLevel_global >= 3 ? 'danger' : 'warning', 'CredibleMeds');
            }
            // Polypharmacie
            const nbMeds = (activeMeds || []).length;
            if (nbMeds >= 10) pushChip(`Polypharmacie majeure ${nbMeds}`, 'danger', '≥10 médicaments');
            else if (nbMeds >= 5) pushChip(`Polypharmacie ${nbMeds}`, 'warning', '');
            // Expose pour le PDF
            synthData.riskChips = chipsData;
            if (!chipsData.length) return '';
            const chips = chipsData.map(c => `<span class="badge bg-${c.level === 'warning' ? 'warning text-dark' : c.level} me-1"${c.title ? ` title="${escapeHtml(c.title)}"` : ''}>${c.label}</span>`);
            return `<div class="card mb-2 shadow-sm">
                <div class="card-body py-2 px-3">
                    <strong class="small">🎯 Profil de risque : </strong>
                    ${chips.join(' ')}
                </div>
            </div>`;
        };

        // [I] BIO EN 1 LIGNE — anomalies les plus saillantes
        const synthBuildBioSummary = () => {
            const bv = bioValues || {};
            const issues = [];
            if (bv['BIO_004'] > 0 && bv['BIO_004'] < 60) {
                const grade = bv['BIO_004'] < 30 ? 'sévère' : bv['BIO_004'] < 45 ? 'modérée' : 'légère';
                issues.push(`<span class="badge bg-warning text-dark">DFG ${bv['BIO_004']} (IRC ${grade})</span>`);
            }
            if (bv['BIO_001'] > 0 && (bv['BIO_001'] < 3.5 || bv['BIO_001'] > 5.0)) {
                const dir = bv['BIO_001'] < 3.5 ? 'hypoK' : 'hyperK';
                const col = (bv['BIO_001'] < 3.0 || bv['BIO_001'] > 5.5) ? 'danger' : 'warning text-dark';
                issues.push(`<span class="badge bg-${col}">K+ ${bv['BIO_001']} (${dir})</span>`);
            }
            if (bv['BIO_002'] > 0 && (bv['BIO_002'] < 135 || bv['BIO_002'] > 145)) {
                const dir = bv['BIO_002'] < 135 ? 'hypoNa' : 'hyperNa';
                issues.push(`<span class="badge bg-warning text-dark">Na ${bv['BIO_002']} (${dir})</span>`);
            }
            if (bv['BIO_009'] > 0 && bv['BIO_009'] < 12) {
                const grade = bv['BIO_009'] < 8 ? 'sévère' : bv['BIO_009'] < 10 ? 'modérée' : 'légère';
                const col = bv['BIO_009'] < 10 ? 'danger' : 'warning text-dark';
                issues.push(`<span class="badge bg-${col}">Hb ${bv['BIO_009']} (anémie ${grade})</span>`);
            }
            if (bv['BIO_026'] > 0 && bv['BIO_026'] > 7) {
                const col = bv['BIO_026'] > 9 ? 'danger' : 'warning text-dark';
                issues.push(`<span class="badge bg-${col}">HbA1c ${bv['BIO_026']}% (mal équilibré)</span>`);
            }
            if (bv['BIO_031'] > 0 && bv['BIO_031'] >= 450) {
                const col = bv['BIO_031'] >= 500 ? 'danger' : 'warning text-dark';
                issues.push(`<span class="badge bg-${col}">QTc ${bv['BIO_031']} ms</span>`);
            }
            if (bv['BIO_030'] > 0 && (bv['BIO_030'] < 2 || bv['BIO_030'] > 3.5)) {
                const dir = bv['BIO_030'] < 2 ? 'sous-dosé' : 'surdosé';
                issues.push(`<span class="badge bg-warning text-dark">INR ${bv['BIO_030']} (${dir})</span>`);
            }
            if (bv['BIO_019'] > 0 && (bv['BIO_019'] < 0.4 || bv['BIO_019'] > 4)) {
                issues.push(`<span class="badge bg-warning text-dark">TSH ${bv['BIO_019']}</span>`);
            }
            if (!issues.length) return '';
            return `<div class="card mb-2 shadow-sm">
                <div class="card-body py-2 px-3">
                    <strong class="small">🧪 Biologie clé : </strong>
                    ${issues.join(' ')}
                </div>
            </div>`;
        };

        // [C] TOP ACTIONS PRIORITAIRES (mix danger éviter + initier + interact)
        const synthBuildTopActions = () => {
            const actions = [];
            // Interactions critiques en premier
            interactCritical.slice(0, 3).forEach(it => actions.push({
                icon: '🚨', txt: (it.text || '').slice(0, 130), level: 'danger', kind: 'INTERACTION'
            }));
            // Puis méd à retirer danger
            toRemove.filter(r => r.severity === 'danger').slice(0, 5).forEach(r => {
                actions.push({
                    icon: '➖', txt: `${r.dci.toUpperCase()} : ${(r.reason || 'à retirer').slice(0, 110)}`,
                    level: 'danger', kind: r.action
                });
            });
            // Puis bio danger
            bioIssues.filter(b => b.severity === 'danger').slice(0, 3).forEach(b => actions.push({
                icon: '🧪', txt: (b.titre || '').slice(0, 130), level: 'danger', kind: 'BIO'
            }));
            // Puis omissions piliers/anticoag critiques (par mots-clés)
            (toAdd || []).filter(a => /pilier|anticoag.*FA|piliers? HFrEF|sgl[mt]2|aldost/i.test(a.titre + ' ' + a.message))
                .slice(0, 3).forEach(a => actions.push({
                    icon: '➕', txt: (a.titre || '').slice(0, 130), level: 'warning', kind: 'OMISSION'
                }));
            const top = actions.slice(0, 5);
            // Exposé pour l'export TEXTE, qui le consomme encore ; le rapport PDF ne le
            // reprend plus depuis l'allègement, et l'ÉCRAN ne l'affiche plus non plus.
            // Le bloc reprenait mot pour mot les trois premières lignes de « médicaments
            // à retirer » situées juste dessous : sur une ordonnance où une seule molécule
            // pose problème, il annonçait « Top 3 actions » qui étaient trois fois la même
            // molécule. Le point d'entrée du dossier, c'est le bandeau de gravité.
            synthData.topActions = top;
            return '';
            const items = top.map((a, i) => `<li class="mb-1">
                ${a.icon} <span class="badge bg-${a.level} text-white" style="font-size:0.6em;">${a.kind}</span>
                <span class="small">${escapeHtml(a.txt)}</span>
            </li>`).join('');
            return `<div class="card mb-3 shadow-sm" style="border-left:4px solid #dc3545;">
                <div class="card-header py-2" style="background:linear-gradient(135deg,#fff3cd,#ffe69c);color:#664d03;">
                    <strong>⚡ Top ${top.length} actions prioritaires</strong>
                </div>
                <div class="card-body py-2 px-3">
                    <ol class="mb-0 ps-3">${items}</ol>
                </div>
            </div>`;
        };

        // [E] BANDEAU GLOBAL — gravité du dossier
        const synthBuildBanner = () => {
            const nbDanger = toRemove.filter(r => r.severity === 'danger').length
                + interactCritical.length
                + bioIssues.filter(b => b.severity === 'danger').length;
            const nbWarning = toRemove.filter(r => r.severity === 'warning').length
                + bioIssues.filter(b => b.severity === 'warning').length;
            const nbOmissions = (toAdd || []).length;
            let level = 'success', icon = '✅', msg = 'Dossier sans alerte critique';
            if (nbDanger >= 3) { level = 'danger'; icon = '🔴'; msg = 'Dossier à HAUT risque'; }
            else if (nbDanger >= 1) { level = 'danger'; icon = '🟠'; msg = 'Dossier avec alertes critiques'; }
            else if (nbWarning >= 3 || nbOmissions >= 3) { level = 'warning'; icon = '🟡'; msg = 'Dossier nécessitant vigilance'; }
            else if (nbWarning >= 1 || nbOmissions >= 1) { level = 'info'; icon = '🔵'; msg = 'Actions de réévaluation suggérées'; }
            // Expose pour le PDF
            synthData.banner = { level, icon, msg, nbDanger, nbWarning, nbOmissions };
            const counts = [];
            if (nbDanger > 0) counts.push(`<strong>${nbDanger} danger</strong>`);
            if (nbWarning > 0) counts.push(`${nbWarning} vigilance`);
            if (nbOmissions > 0) counts.push(`${nbOmissions} omission${nbOmissions > 1 ? 's' : ''}`);
            return `<div class="alert alert-${level === 'success' ? 'success' : level === 'info' ? 'info' : (level === 'warning' ? 'warning' : 'danger')} mb-2 py-2 px-3 shadow-sm" style="font-size:1.05em;">
                <span style="font-size:1.3em;">${icon}</span> <strong>${msg}</strong>
                ${counts.length ? '<span class="small ms-2">— ' + counts.join(' · ') + '</span>' : ''}
            </div>`;
        };

        // =====================================================
        // ── NOUVEAUTÉS Commit 2 : REGROUPEMENT MÉCANISMES + LIMITE + RX ACTIVE
        // =====================================================

        // [D] DÉTECTION DE MÉCANISMES RÉCURRENTS — fusionne N alertes du même
        // mécanisme en une seule entrée synthétique.
        const mechanismClusters = [];
        const seenMedsInClusters = new Set();
        const classifyMed = (dci) => {
            const m = (activeMeds || []).find(x => (x.dci || '').toLowerCase() === dci.toLowerCase());
            return m ? (m.classe || '') : '';
        };
        // Cluster anticholinergique : utilise scoreACB_global déjà calculé
        if (scoreACB_global >= 3) {
            const acbMeds = (activeMeds || [])
                .filter(m => m.db_ref && parseFloat(m.db_ref.acb) >= 2)
                .map(m => m.dci.toLowerCase());
            if (acbMeds.length >= 2) {
                mechanismClusters.push({
                    label: `🧠 Charge anticholinergique (ACB ${scoreACB_global})`,
                    severity: 'danger',
                    summary: `${acbMeds.length} médicaments cumulent ACB élevé → risque de confusion, chutes, déclin cognitif`,
                    meds: acbMeds.slice(0, 6),
                    advice: 'Cibler une réduction ACB <3 : prioriser remplacement par alternatives non anticholinergiques (mirabégron, sertraline, antiH2 si IPP suffit, hydroxyzine→trazodone, etc.).',
                    source: 'Boustani 2008 / Beers 2023'
                });
                acbMeds.forEach(d => seenMedsInClusters.add(d));
            }
        }
        // Cluster QT : utilise maxQTLevel_global déjà calculé
        if (typeof maxQTLevel_global !== 'undefined' && maxQTLevel_global >= 2) {
            const qtMeds = (activeMeds || [])
                .filter(m => m.db_ref && String(m.db_ref.qt_risque || '').match(/\(KR\)|\(KP\)/i))
                .map(m => m.dci.toLowerCase());
            if (qtMeds.length >= 1) {
                mechanismClusters.push({
                    label: `❤️ Charge QT-allongeante`,
                    severity: maxQTLevel_global >= 3 ? 'danger' : 'warning',
                    summary: `${qtMeds.length} médicament(s) prolongeant le QTc — risque additif de torsades de pointes`,
                    meds: qtMeds.slice(0, 6),
                    advice: 'ECG + ionogramme (K+, Mg2+) ; ne pas associer 2 QT-prolongateurs ; vérifier QTc <500 ms et corriger hypokaliémie/hypomagnésémie.',
                    source: 'CredibleMeds'
                });
                qtMeds.forEach(d => seenMedsInClusters.add(d));
            }
        }
        // Cluster FRID (chutes) : ≥3 médicaments à risque de chute
        const fridMeds = (activeMeds || [])
            .filter(m => m.db_ref && m.db_ref.scores && parseFloat(m.db_ref.scores.chute) >= 2)
            .map(m => m.dci.toLowerCase());
        if (fridMeds.length >= 3) {
            mechanismClusters.push({
                label: `🚶 Risque de chute (FRID ${fridMeds.length})`,
                severity: 'warning',
                summary: `${fridMeds.length} médicaments à risque de chute concomitants (FRID = Fall-Risk-Increasing Drugs)`,
                meds: fridMeds.slice(0, 6),
                advice: 'Évaluer indication de chaque sédatif/antihypertenseur central/BZD/opioïde ; mesurer TA couché-debout ; envisager déprescription.',
                source: 'STOPP K1-K12'
            });
            fridMeds.forEach(d => seenMedsInClusters.add(d));
        }
        // Filtrer toRemove pour retirer les méds déjà englobés dans un cluster
        // (évite l'effet "Amitriptyline listée 4 fois")
        const toRemoveFiltered = toRemove.filter(r => !seenMedsInClusters.has((r.dci || '').toLowerCase()));

        // [F] TABLEAU RX ACTIVE — médicaments groupés par grande classe
        const synthBuildActiveRx = () => {
            const meds = (activeMeds || []);
            if (meds.length === 0) return '';
            const buckets = { 'Cardiovasculaire': [], 'SNC / Psychotrope': [], 'Antidiabétique': [], 'Antalgique / AINS': [], 'Endocrine / Hormone': [], 'Gastro / IPP / Lax.': [], 'Anticoagulant / Antiagrégant': [], 'Autre': [] };
            const classify = (m) => {
                const cl = (m.classe || '').toLowerCase();
                const dci = (m.dci || '').toLowerCase();
                if (/anticoag|antiagreg|aod|avk|warfar|fluindion|acenocouma|aspirine|clopidogrel|apixaban|rivaroxaban|dabigatran|edoxaban/i.test(cl + dci)) return 'Anticoagulant / Antiagrégant';
                if (/cardio|hypertens|β-bloq|beta.?bloq|inhibiteur de l.?enzyme|iec|ara2|antagoniste.*angiotensine|diuretique|inhibiteur calcique|antiarythm|nitre|sgl?t2|arni|aldost|spironolactone/i.test(cl)) return 'Cardiovasculaire';
                if (/antidépresseur|antidepresseur|antipsychot|hypnotique|benzodiazépine|benzodiazepine|opio|antiépile|antiepile|nootro|antiparkin|iache|anticholin/i.test(cl)) return 'SNC / Psychotrope';
                if (/antidia|insuline|metformin|sulfonyl|gliptin|sglt|glp.?1/i.test(cl)) return 'Antidiabétique';
                if (/ains|paracetamol|opio|antalg|colchicine|fentanyl|morphine|tramadol|codeine|gabapent|prégaba|pregaba/i.test(cl)) return 'Antalgique / AINS';
                if (/œstro|oestro|thyro|androgène|androgene|testost|somatropi|gh\b|hormono/i.test(cl)) return 'Endocrine / Hormone';
                if (/ipp|pompe à protons|laxatif|antémét|antiemet|antiémét|antispasm|antiacid|sucralfat|alginat/i.test(cl)) return 'Gastro / IPP / Lax.';
                return 'Autre';
            };
            meds.forEach(m => buckets[classify(m)].push(m));
            const groups = Object.entries(buckets).filter(([k, v]) => v.length > 0);
            if (!groups.length) return '';
            const items = groups.map(([groupName, list]) => {
                const dcis = list.map(m => {
                    const dose = m.precisions && typeof m.precisions.dose === 'number' ? ` <span class="text-muted small">${m.precisions.dose}${m.precisions.unite || 'mg'}${m.precisions.periode ? '/' + m.precisions.periode : ''}</span>` : '';
                    return `<span class="badge bg-light text-dark border me-1 mb-1">${escapeHtml(m.dci)}${dose}</span>`;
                }).join('');
                return `<div class="mb-2"><strong class="small text-muted">${escapeHtml(groupName)} (${list.length})</strong><br>${dcis}</div>`;
            }).join('');
            return `<details class="card mb-2 shadow-sm">
                <summary class="card-header py-2 small" style="cursor:pointer;">
                    💊 <strong>Prescription active (${meds.length})</strong>
                    <span class="text-muted ms-2">— cliquer pour déplier</span>
                </summary>
                <div class="card-body py-2 px-3">${items}</div>
            </details>`;
        };

        // [H] HELPER : rendu d'une liste avec limite + bouton "voir plus"
        const renderLimited = (items, max, renderItem) => {
            if (items.length <= max) return items.map(renderItem).join('');
            const visible = items.slice(0, max).map(renderItem).join('');
            const hidden = items.slice(max).map(renderItem).join('');
            return visible + `<details class="mt-1">
                <summary class="small text-muted" style="cursor:pointer;">▾ Voir ${items.length - max} de plus…</summary>
                <div class="mt-2">${hidden}</div>
            </details>`;
        };

        // [G] SECTION ARRÊTS / SEVRAGES — lus depuis la dernière extraction de texte libre
        // (window.GeriaExtractorLastStopped populé par extractor_ui.js après applySelected).
        // Informationnel uniquement (non appliqué au state patient) — sert à alerter
        // qu'un médicament dans le compte-rendu N'EST PAS une prescription active.
        const synthBuildStoppedMeds = () => {
            const stopped = (typeof window !== 'undefined' && Array.isArray(window.GeriaExtractorLastStopped))
                ? window.GeriaExtractorLastStopped : [];
            if (!stopped.length) return '';
            const chips = stopped.slice(0, 8).map(s => {
                return `<span class="badge bg-light text-dark border me-1 mb-1" style="text-decoration:line-through;">
                    ${escapeHtml(s.dci || s.raw || '?')}
                </span>`;
            }).join('');
            const overflow = stopped.length > 8 ? `<span class="small text-muted">+${stopped.length - 8} autres</span>` : '';
            return `<div class="card mb-2 shadow-sm" style="border-left:4px solid #ffc107;">
                <div class="card-body py-2 px-3">
                    <strong class="small">🛑 Médicaments arrêtés/sevrés détectés dans le texte (${stopped.length})</strong>
                    <span class="small text-muted ms-2">— informationnel, non appliqué au state patient</span>
                    <div class="mt-1">${chips} ${overflow}</div>
                </div>
            </div>`;
        };

        // [J] HELPER : lien vers un onglet détaillé (compatible classic + modern)
        const tabLink = (tabId, label) => {
            return `<a href="#${tabId}" class="ms-2 small text-decoration-none"
                onclick="try{var t=document.getElementById('${tabId}');if(t){var bt=document.querySelector('[data-bs-target=\\'#'+'${tabId}'+'\\']');if(bt){bt.click();}else if(typeof showView==='function'){showView('${tabId}');}t.scrollIntoView({behavior:'smooth',block:'start'});}}catch(e){};return false;"
                title="Voir l'onglet détaillé">→ ${label}</a>`;
        };

        // [Y] Banner saisies aberrantes (rendu au-dessus du bandeau de gravité)
        const synthBuildAberrantBanner = () => {
            if (!synthData.aberrantInputs.length) return '';
            const items = synthData.aberrantInputs.map(a =>
                `<span class="badge bg-warning text-dark me-1" title="Plage plausible : ${escapeHtml(a.range)}">${escapeHtml(a.field)} = ${escapeHtml(a.value)}</span>`
            ).join('');
            return `<div class="alert alert-warning py-2 px-3 mb-2 shadow-sm" style="border-left:4px solid #fd7e14;">
                <strong>⚠️ Saisies hors plages plausibles (${synthData.aberrantInputs.length})</strong>
                <span class="small ms-2 text-muted">— vérifier l'unité / la valeur saisie</span>
                <div class="mt-1">${items}</div>
            </div>`;
        };

        const headerHtml = synthBuildAberrantBanner() + synthBuildBanner() + synthBuildHeader() + synthBuildRiskProfile() + synthBuildBioSummary() + synthBuildStoppedMeds() + synthBuildActiveRx() + synthBuildTopActions();

        // Bloc Mécanismes (entre TOP et sections détaillées)
        let mechanismHtml = '';
        if (mechanismClusters.length > 0) {
            mechanismHtml = `<div class="card mb-3 shadow-sm"><div class="card-header py-2" style="background:linear-gradient(135deg,#cff4fc,#9eeaf9);color:#055160;">
                <strong>🔍 Mécanismes récurrents (${mechanismClusters.length})</strong>
                <span class="small ms-2" style="opacity:0.85;">Agrégation des alertes par mécanisme partagé</span>
            </div><div class="card-body p-2">`;
            mechanismClusters.forEach(cl => {
                const medChips = cl.meds.map(d => `<span class="badge bg-light text-dark border me-1">${escapeHtml(d)}</span>`).join('');
                mechanismHtml += `<div class="border-start border-${cl.severity} border-3 ps-2 py-1 mb-2">
                    <span class="badge bg-${cl.severity} me-1" style="font-size:0.65em;">${cl.severity === 'danger' ? 'DANGER' : 'VIGILANCE'}</span>
                    <strong class="small">${cl.label}</strong>
                    ${cl.source ? ` <span class="badge bg-light text-muted border float-end" style="font-size:0.6em;">${escapeHtml(cl.source)}</span>` : ''}
                    <br><span class="small">${escapeHtml(cl.summary)}</span>
                    <div class="mt-1">${medChips}</div>
                    <em class="text-muted small d-block mt-1">${escapeHtml(cl.advice)}</em>
                </div>`;
            });
            mechanismHtml += `</div></div>`;
        }

        // ── Rendu ──
        if (toAdd.length === 0 && toRemove.length === 0 && bioIssues.length === 0 && interactCritical.length === 0) {
            synthHtml = headerHtml + '<div class="alert alert-success shadow-sm"><strong>✅ Aucune action majeure identifiée</strong><br><small>Aucune omission, aucune prescription inappropriée, aucune anomalie biologique significative.</small></div>';
        } else {
            synthHtml = headerHtml + mechanismHtml;

            // Section 1 : à AJOUTER (limite 6)
            if (toAdd.length > 0) {
                synthHtml += `<div class="card mb-3 shadow-sm"><div class="card-header py-2" style="background:linear-gradient(135deg,#d1e7dd,#a3cfbb);color:#0f5132;">
                    <strong>➕ Médicaments à ajouter (${toAdd.length})</strong>
                    <span class="small ms-2" style="opacity:0.85;">Omissions thérapeutiques identifiées</span>${tabLink('alertes-initier', 'À INITIER')}
                </div><div class="card-body p-2">`;
                synthHtml += renderLimited(toAdd, 6, a => `<div class="border-start border-success border-3 ps-2 py-1 mb-2">
                    <strong class="small">${escapeHtml(a.titre)}</strong>
                    ${a.source ? ` <span class="badge bg-light text-muted border float-end" style="font-size:0.6em;">${escapeHtml(a.source)}</span>` : ''}
                    ${a.message ? `<br><span class="small">${escapeHtml(a.message)}</span>` : ''}
                    ${a.alternatives ? `<br><em class="text-success small">Exemples : ${escapeHtml(a.alternatives)}</em>` : ''}
                </div>`);
                synthHtml += `</div></div>`;
            }

            // Section 2 : à RETIRER / SUBSTITUER (limite 8, mécanismes déjà retirés)
            if (toRemoveFiltered.length > 0) {
                const headerSuffix = (toRemove.length !== toRemoveFiltered.length) ? ` <span class="small text-muted">— ${toRemove.length - toRemoveFiltered.length} agrégé(s) ci-dessus</span>` : '';
                synthHtml += `<div class="card mb-3 shadow-sm"><div class="card-header py-2" style="background:linear-gradient(135deg,#f8d7da,#f1aeb5);color:#58151c;">
                    <strong>➖ Médicaments à retirer ou substituer (${toRemoveFiltered.length})</strong>
                    <span class="small ms-2" style="opacity:0.85;">Prescriptions inappropriées${headerSuffix}</span>${tabLink('alertes-eviter', 'À ÉVITER')}
                </div><div class="card-body p-2">`;
                synthHtml += renderLimited(toRemoveFiltered, 8, a => `<div class="border-start border-${a.severity} border-3 ps-2 py-1 mb-2">
                    <span class="badge bg-${a.severity} me-1" style="font-size:0.65em;">${a.action}</span>
                    <strong class="small">${escapeHtml(a.dci.toUpperCase())}</strong>
                    ${a.source ? ` <span class="badge bg-light text-muted border float-end" style="font-size:0.6em;">${escapeHtml(a.source)}</span>` : ''}
                    ${a.reason ? `<br><span class="small text-muted">${escapeHtml(a.reason)}</span>` : ''}
                </div>`);
                synthHtml += `</div></div>`;
            }

            // Section 3 : INTERACTIONS CRITIQUES (danger) — placée AVANT bio pour priorité visuelle
            if (interactCritical.length > 0) {
                synthHtml += `<div class="card mb-3 shadow-sm"><div class="card-header py-2" style="background:linear-gradient(135deg,#f8d7da,#f1aeb5);color:#58151c;">
                    <strong>🚨 Interactions critiques (${interactCritical.length})</strong>
                    <span class="small ms-2" style="opacity:0.85;">Co-prescriptions à risque danger</span>${tabLink('alertes-interact', 'INTERACTIONS')}
                </div><div class="card-body p-2">`;
                synthHtml += renderLimited(interactCritical, 6, it => `<div class="border-start border-danger border-3 ps-2 py-1 mb-2">
                    <span class="badge bg-danger me-1" style="font-size:0.65em;">DANGER</span>
                    <span class="small">${escapeHtml(it.text)}</span>
                </div>`);
                synthHtml += `</div></div>`;
            }
            // Une interaction assumée sort des « critiques » mais ne disparaît pas : relevé
            // calme, une ligne par décision, avec le motif du prescripteur.
            if (_interactAssumees.length > 0) {
                synthHtml += `<div class="small text-muted mb-3 ps-2" style="border-left:3px solid #0d9488;">
                    <strong style="color:#0d9488;">Interactions assumées par le prescripteur (${_interactAssumees.length})</strong>
                    ${_interactAssumees.map(x => `<div>${escapeHtml(x.titre)}${x.motif ? ' — <em>' + escapeHtml(x.motif) + '</em>' : ''}</div>`).join('')}
                </div>`;
            }

            // Section 4 : PROBLÈMES BIOLOGIQUES
            if (bioIssues.length > 0) {
                synthHtml += `<div class="card mb-3 shadow-sm"><div class="card-header py-2" style="background:linear-gradient(135deg,#fff3cd,#ffe69c);color:#664d03;">
                    <strong>🧪 Problèmes biologiques (${bioIssues.length})</strong>
                    <span class="small ms-2" style="opacity:0.85;">Anomalies à prendre en compte</span>${tabLink('alertes-bio', 'BIO')}
                </div><div class="card-body p-2">`;
                bioIssues.forEach(b => {
                    synthHtml += `<div class="border-start border-${b.severity} border-3 ps-2 py-1 mb-2">
                        <strong class="small">${escapeHtml(b.titre)}</strong>
                        ${b.message ? `<br><span class="small text-muted">${escapeHtml(b.message)}</span>` : ''}
                    </div>`;
                });
                synthHtml += `</div></div>`;
            }
        }

        // ── Bloc de tête de la synthèse : fonction rénale (gras, tout en haut) +
        //    Conclusion générale (commentaire libre de la page 1) + propositions
        //    de l'onglet « Avis pharma » (2ᵉ position). Prépendu à synthHtml.
        let topBlock = '';
        const _dfgVal = (document.getElementById('patientDFG') || {}).value || '';
        const _dfgN = parseFloat(_dfgVal);
        if (!isNaN(_dfgN) && _dfgN > 0) {
            const _stg = _dfgN >= 90 ? 'normale (stade 1)' : _dfgN >= 60 ? 'stade 2' : _dfgN >= 45 ? 'IRC modérée (stade 3A)' : _dfgN >= 30 ? 'IRC modérée (stade 3B)' : _dfgN >= 15 ? 'IRC sévère (stade 4)' : 'IRC terminale (stade 5)';
            const _rcol = _dfgN < 30 ? '#dc3545' : _dfgN < 45 ? '#fd7e14' : '#0d6efd';
            topBlock += `<div class="mb-2" style="font-weight:700;color:${_rcol};">🫘 Fonction rénale : DFG ${escapeHtml(_dfgVal)} ml/min — ${_stg}</div>`;
        }
        const _free = (document.getElementById('freeTextNote') || {}).value || '';
        if (_free.trim()) {
            topBlock += `<div class="card mb-3 border-secondary"><div class="card-header py-2 bg-light"><strong>Conclusion générale</strong></div><div class="card-body p-2"><span class="small" style="white-space:pre-wrap;">${escapeHtml(_free)}</span></div></div>`;
        }
        if (window.conciliationData && window.conciliationData.includeInPdf && typeof window.buildConciliationReportBlock === 'function') {
            const _cb = window.buildConciliationReportBlock();
            if (_cb) topBlock += `<div class="mb-3">${_cb}</div>`;
        }
        synthHtml = topBlock + synthHtml;

        if (!synthHtml) synthHtml = '<div class="alert alert-light">Lancez l\'analyse pour voir la synthèse.</div>';
        addAlert('alertes-synthese', synthHtml);

        // Lier les structures partagées écran ↔ PDF (banner / topActions / riskChips
        // déjà alimentés par les synthBuild*).
        synthData.mechanismClusters = mechanismClusters;
        synthData.interactCritical = interactCritical;
        synthData.interactAssumees = _interactAssumees.slice();
        synthData.bioIssues = bioIssues;
        synthData.toAdd = toAdd;
        synthData.toRemoveFiltered = toRemoveFiltered;
        _registry.synthData = synthData;
    }

    // Exposer le registre pour PDF et synthèse texte
    window._analysisRegistry = _registry;

    // Flush all accumulated HTML into DOM (single reflow)
    flushAlerts();

    ['btnPdf','btnCopier','btnCompare','btnPrint'].forEach(id => { let b = document.getElementById(id); if(b) b.style.display = id === 'btnPrint' ? 'inline-flex' : 'inline-block'; });

    // Post-analyse : compteurs onglets, sauvegarde session
    if (typeof updateTabCounters === 'function') updateTabCounters();
    if (typeof _saveSession === 'function') _saveSession();

    // Sauvegarder le résultat pour la memoization
    // Barre « assumer plusieurs » — posée AVANT la mémoïsation, pour qu'un résultat
    // restauré depuis le cache la porte aussi.
    if (typeof _barreAssumerEnMasse === 'function') { try { _barreAssumerEnMasse(); } catch (e) { /* non bloquant */ } }
    const divs_memo = ['alertes-scores', 'alertes-eviter', 'alertes-initier', 'alertes-interact', 'alertes-ansm', 'alertes-auc', 'alertes-bio', 'alertes-usage', 'alertes-suivi', 'alertes-guidelines', 'alertes-synthese'];
    _lastAnalysisResult = {};
    divs_memo.forEach(id => { const el = document.getElementById(id); if (el) _lastAnalysisResult[id] = el.innerHTML; });
    _lastAnalysisHash = hash;

    if (typeof GeriaLog !== 'undefined') GeriaLog.info(`Analyse terminée — ${activeMeds.length} médicaments, ${activeComorbs.length} comorbidités, ${counts.eviter} éviter, ${counts.initier} initier, ${counts.ansm} ANSM`);
}
