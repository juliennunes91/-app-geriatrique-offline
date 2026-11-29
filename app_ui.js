// app_ui.js - V9.0 (v0.45 — DocumentFragment, a11y, validation feedback)
function initUI() {
    if(typeof MASTER_DB === 'undefined') return;

    // =====================================================================
    // 1. DDI : ddi_general.js (ANSM+BNF fusionnées) + ddi_pk.js (rapports d'AUC)
    // =====================================================================
    if (typeof DDI_GENERAL_DB !== 'undefined') {
        console.log(`[DDI] DDI_GENERAL_DB chargé : ${DDI_GENERAL_DB.length} interactions (ANSM + BNF/Micromedex fusionnées)`);
    }
    if (typeof DDI_PK_DB !== 'undefined') {
        console.log(`[DDI] DDI_PK_DB chargé : ${DDI_PK_DB.length} rapports d'AUC (mesurés et prédits)`);
    }

    // POSOLOGIE_DB, SUIVI_BIOLOGIQUE_DB, ATB_DB : données migrées dans MASTER_DB (v0.40)
    // Fichiers renommés posologie_data_old.js, suivi_data_old.js, atb_data_old.js

    allComorbs.length = 0; unifiedMedsMap.clear();

    // Pathologies umbrella masquées du sélecteur : un sous-type plus précis existe
    // et hérite de toute la logique (scores, règles, surveillance). PAT_016 (diabète
    // non précisé) reste défini en base comme clé canonique interne mais n'est plus
    // proposé — préférer DT1 (PAT_016a) ou DT2 (PAT_016b).
    const PATHO_HIDDEN_FROM_PICKER = new Set(['PAT_016']);
    for (const key in MASTER_DB.PATHOLOGIES) {
        let p = MASTER_DB.PATHOLOGIES[key];
        if (PATHO_HIDDEN_FROM_PICKER.has(p.ID_PATHO)) continue;
        // `search` est une LISTE de jetons, pas une chaine concatenee : coller le nom et
        // les synonymes AVANT de normaliser cree des correspondances fantomes a la
        // jointure de deux mots (« … (FA) | Fibrillation … » -> « fafibrillation »).
        allComorbs.push({ id: p.ID_PATHO, label: p.NOM_STANDARD,
            search: _jetonsRecherche(p.NOM_STANDARD + " ; " + (p.SYNONYMES || "")) });
    }
    MASTER_DB.MEDICAMENTS.forEach(m => {
        let key = sanitizeText(m.dci);
        if(!key) return;
        unifiedMedsMap.set(key, { dci_pure: m.dci, princeps: m.princeps || "", classe: m.classe || "Médicament", core_id: key, albumine: parseFloat(m.albumine) || 0, db_ref: m });
    });

    setupAutocomplete('inputComorb', 'listComorb', searchComorbList, selectComorb);
    setupAutocomplete('inputMed', 'listMed', searchMedList, selectMed);
}

// getVal, getStr, isChecked → définis dans utils.js

function calculerDFG(autoSwitch = true) {
    const age = getVal('patientAge'); const poids = getVal('patientPoids'); const creat = getVal('bioCreat'); const sexe = getStr('patientSexe');
    const methodSelect = document.getElementById('dfgMethodSelect'); const dfgInput = document.getElementById('patientDFG');
    if(!methodSelect || !dfgInput) return;
    // Validation plausibilité
    const ageEl = document.getElementById('patientAge');
    const creatEl = document.getElementById('bioCreat');
    if (age > 0 && (age < 18 || age > 120)) { dfgInput.value = ''; if(ageEl) { ageEl.classList.add('is-invalid'); ageEl.title = 'Âge hors limites (18-120)'; } return; }
    if(ageEl) ageEl.classList.remove('is-invalid');
    if (creat > 0 && creat > 2000) { dfgInput.value = ''; if(creatEl) { creatEl.classList.add('is-invalid'); creatEl.title = 'Créatinine hors limites'; } return; }
    if(creatEl) creatEl.classList.remove('is-invalid');
    dfgInput.title = '';
    let cgValue = 0; let ckdEpiValue = 0;
    if (age > 0 && creat > 0) {
        let scrMgDl = creat / 88.4; let kappa = (sexe === 'F') ? 0.7 : 0.9; let alpha = (sexe === 'F') ? -0.241 : -0.302;
        let min = Math.min(scrMgDl / kappa, 1); let max = Math.max(scrMgDl / kappa, 1);
        // CKD-EPI 2021 race-free (Inker NEJM 2021) — préféré par KDIGO 2024 pour le diagnostic CKD.
        ckdEpiValue = 142 * Math.pow(min, alpha) * Math.pow(max, -1.200) * Math.pow(0.9938, age) * (sexe === 'F' ? 1.012 : 1);
        // Cockcroft-Gault — encore utilisé par les RCP/AMM pour adapter les posologies (DOAC, gabapentine, allopurinol).
        if (poids > 0) { let constante = (sexe === 'M') ? 1.23 : 1.04; cgValue = ((140 - age) * poids * constante) / creat; }
    }
    // Choix automatique de l'estimateur.
    // Cockcroft-Gault porte l'âge dans sa formule même — (140 − âge) — et s'appuie sur
    // le poids TOTAL : chez le sujet âgé sarcopénique il sous-estime nettement le DFG.
    // Sur cette patiente de 84 ans (55 kg, créatinine 126 µmol/L) il rend 25 ml/min
    // quand CKD-EPI 2021 rend 36 : la divergence enjambe le seuil de 30 qui
    // contre-indique plusieurs molécules. KDIGO 2024 recommande CKD-EPI 2021 pour
    // estimer et stadifier la fonction rénale — c'est donc lui qu'on retient d'emblée
    // à partir de 75 ans, même quand le poids est renseigné.
    if (autoSwitch && methodSelect.value === 'manuel' && creat > 0 && age > 0) {
        methodSelect.value = (age >= 75 || poids <= 0) ? 'ckdepi' : 'cg';
    }

    if (methodSelect.value === 'cg') {
        if (cgValue > 0) { dfgInput.value = Math.round(cgValue); dfgInput.placeholder = ""; } else dfgInput.value = "";
        dfgInput.style.backgroundColor = 'rgba(255, 193, 7, 0.25)';
        dfgInput.style.color = '#212529';
    }
    else if (methodSelect.value === 'ckdepi') {
        if (ckdEpiValue > 0) { dfgInput.value = Math.round(ckdEpiValue); dfgInput.placeholder = ""; } else dfgInput.value = "";
        dfgInput.style.backgroundColor = 'rgba(13, 202, 240, 0.25)';
        dfgInput.style.color = '#212529';
    }
    else {
        dfgInput.style.backgroundColor = '';
        dfgInput.style.color = '';
    }

    // Les deux estimateurs ne servent pas à la même chose : CKD-EPI 2021 stadifie la
    // maladie rénale (KDIGO 2024), Cockcroft-Gault reste celui sur lequel les RCP ont
    // calé leurs paliers d'adaptation posologique (AOD, gabapentine, allopurinol).
    // Tant qu'ils tombent dans le même palier, la distinction est théorique. Dès qu'ils
    // l'enjambent, elle décide d'une dose — l'écart doit alors se voir.
    const noteDfg = document.getElementById('dfgDivergenceNote');
    if (noteDfg) {
        const PALIERS = [15, 30, 50, 60];
        const palier = v => PALIERS.filter(s => v >= s).length;
        if (cgValue > 0 && ckdEpiValue > 0 && palier(cgValue) !== palier(ckdEpiValue)) {
            const retenu = methodSelect.value === 'cg' ? 'Cockcroft-Gault' : 'CKD-EPI 2021';
            noteDfg.innerHTML = `<span class="text-warning-emphasis">⚠️ Les deux formules ne donnent pas le même palier :</span> `
                + `CKD-EPI 2021 <strong>${Math.round(ckdEpiValue)}</strong> ml/min, Cockcroft-Gault <strong>${Math.round(cgValue)}</strong> ml/min `
                + `(valeur retenue : ${retenu}). Le stade de la maladie rénale se lit sur CKD-EPI ; les paliers d'adaptation `
                + `posologique des RCP (anticoagulants oraux directs, gabapentine, allopurinol) ont été établis sur Cockcroft-Gault. `
                + `Vérifier la dose sur les deux avant de conclure.`;
            noteDfg.style.display = '';
        } else {
            noteDfg.innerHTML = '';
            noteDfg.style.display = 'none';
        }
    }

    // Avertissement sarcopénie : DFGe surestime la fonction rénale réelle quand la masse musculaire
    // s'effondre (sujet âgé, dénutri, IMC < 21, poids < 50 kg, créat < 50 µmol/L). KDIGO 2024
    // recommande la cystatine C dans ce cas pour confirmer le DFG.
    if (dfgInput && age >= 75 && creat > 0 && creat < 50 && (poids > 0 && poids < 50)) {
        dfgInput.title = 'DFGe possiblement surestimé (sarcopénie : créat < 50 µmol/L + poids < 50 kg). Confirmer par DFGe-cystatine C (KDIGO 2024).';
        dfgInput.classList.add('border-warning');
    } else if (dfgInput) {
        dfgInput.classList.remove('border-warning');
    }
}

function setupAutocomplete(inputId, listId, searchFunc, selectFunc) {
    const input = document.getElementById(inputId); const list = document.getElementById(listId);
    if(!input || !list) return;
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-owns', listId);
    let _debounceTimer = null;
    let _activeIdx = -1;

    function _updateList() {
        const val = input.value.trim(); list.innerHTML = ''; _activeIdx = -1;
        if(val.length < 2) { list.style.display = 'none'; input.setAttribute('aria-expanded', 'false'); return; }
        const matches = searchFunc(val);
        if(matches.length > 0) {
            matches.slice(0, 8).forEach((match, i) => {
                let li = document.createElement('li'); li.textContent = match.display;
                li.setAttribute('role', 'option'); li.setAttribute('data-idx', i);
                li.addEventListener('click', () => { input.value = ''; list.style.display = 'none'; input.setAttribute('aria-expanded', 'false'); selectFunc(match.data); });
                list.appendChild(li);
            }); list.style.display = 'block'; input.setAttribute('aria-expanded', 'true');
        } else {
            let li = document.createElement('li'); li.textContent = 'Aucun résultat'; li.className = 'text-muted fst-italic'; li.style.pointerEvents = 'none';
            list.appendChild(li); list.style.display = 'block'; input.setAttribute('aria-expanded', 'true');
        }
    }

    input.addEventListener('input', function() {
        clearTimeout(_debounceTimer);
        _debounceTimer = setTimeout(_updateList, 150);
    });

    // Navigation clavier : flèches haut/bas + Entrée + Échap
    input.addEventListener('keydown', function(e) {
        const items = list.querySelectorAll('li[role="option"]');
        if (!items.length) return;
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            _activeIdx = Math.min(_activeIdx + 1, items.length - 1);
            items.forEach((li, i) => li.classList.toggle('bg-primary', i === _activeIdx));
            items.forEach((li, i) => li.classList.toggle('text-white', i === _activeIdx));
            items[_activeIdx].scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            _activeIdx = Math.max(_activeIdx - 1, 0);
            items.forEach((li, i) => li.classList.toggle('bg-primary', i === _activeIdx));
            items.forEach((li, i) => li.classList.toggle('text-white', i === _activeIdx));
            items[_activeIdx].scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'Enter' && _activeIdx >= 0) {
            e.preventDefault();
            items[_activeIdx].click();
        } else if (e.key === 'Escape') {
            list.style.display = 'none'; input.setAttribute('aria-expanded', 'false'); _activeIdx = -1;
        }
    });

    document.addEventListener('click', function(e) { if (e.target !== input && !list.contains(e.target)) { list.style.display = 'none'; _activeIdx = -1; } });
}

// Découpe un libellé en jetons normalisés. Les séparateurs (virgule, slash, parenthèse,
// point-virgule, espace) sont des FRONTIÈRES : on ne doit jamais matcher à cheval sur deux
// mots. C'est ce qui faisait sortir le fentanyl sur « ains » — ses princeps « Effentora,
// Instanyl » devenaient « effentorainstanyl », qui contient « ains ».
function _jetonsRecherche(txt) {
    return String(txt || '')
        .split(/[\s,;/|()\[\].+–—-]+/)
        .map(t => sanitizeText(t))
        .filter(Boolean);
}
// Une requête COURTE (1 à 3 caractères) ne matche qu'en DÉBUT de mot. Sans cette règle,
// « fa » remontait le syndrome coronarien via « in-FA-rctus ». Au-delà de 3 caractères on
// autorise la sous-chaîne, pour que « gesic » trouve encore Durogesic.
function _jetonsMatchent(jetons, q) {
    return q.length <= 3 ? jetons.some(t => t.startsWith(q))
                         : jetons.some(t => t.includes(q));
}

function searchComorbList(val) {
    const cleanVal = sanitizeText(val);
    if (!cleanVal) return [];
    return allComorbs
        .filter(c => _jetonsMatchent(c.search, cleanVal) || c.id.toLowerCase().includes(cleanVal))
        .map(c => ({ display: c.label, data: c.id }));
}
function searchMedList(val) {
    const cleanVal = sanitizeText(val); let seenSignatures = new Set();
    if (!cleanVal) return [];
    // Trois rangs, dans cet ordre : la DCI, puis le nom commercial, puis la CLASSE.
    // Taper « AINS » ou « IPP » doit lister la classe — mais après les molécules dont
    // le nom correspond, sinon une recherche précise se noie dans sa propre classe.
    const parRang = [[], [], []];
    unifiedMedsMap.forEach((data, key) => {
        // Le champ `princeps` est une LISTE de noms commerciaux : il faut la découper AVANT
        // de normaliser. Concaténée, « Effentora, Instanyl » donnait « effentorainstanyl »,
        // d'où le fentanyl proposé à qui tape « ains ».
        let rang = -1;
        if (key.includes(cleanVal)) rang = 0;
        else if (_jetonsMatchent(_jetonsRecherche(data.princeps), cleanVal)) rang = 1;
        else if (_jetonsMatchent(_jetonsRecherche(data.classe), cleanVal)) rang = 2;
        if (rang < 0) return;
        const signature = sanitizeText(data.dci_pure);
        if (seenSignatures.has(signature)) return;
        seenSignatures.add(signature);
        parRang[rang].push({ display: data.dci_pure, data: data });
    });
    return parRang[0].concat(parRang[1], parRang[2]);
}

// Une même pathologie se déclare de deux façons : par la liste déroulante, ou par la
// cascade de cases à cocher « Troubles cognitifs & neuropsychocomportementaux ». Les
// deux chemins alimentaient `activeComorbs` sans se connaître : choisir « Maladie
// d'Alzheimer » dans la liste laissait la cascade fermée, donc les questions sur les
// symptômes psycho-comportementaux inaccessibles, et cocher la case ajoutait en plus
// le générique. On relie les deux : le choix dans la liste coche la case, ouvre le
// parent et déroule la cascade — ensuite, c'est le même état pour tout le monde.
const COMORB_CASCADE = {
    PAT_011: { case: 'demTypeMA',   parent: 'chkDemence', bloc: 'cascadeDemence' },
    PAT_012: { case: 'chkLewy',     parent: 'chkDemence', bloc: 'cascadeDemence' },
    PAT_013: { case: 'demTypeDLFT', parent: 'chkDemence', bloc: 'cascadeDemence' },
    PAT_014: { case: 'demTypeDP',   parent: 'chkDemence', bloc: 'cascadeDemence' },
    PAT_041: { case: 'demTypeVasc', parent: 'chkDemence', bloc: 'cascadeDemence' },
    PAT_042: { case: 'demTypeMixte',parent: 'chkDemence', bloc: 'cascadeDemence' },
    PAT_010: { case: 'chkDemence',  parent: null,         bloc: 'cascadeDemence' },
    PAT_043: { case: 'chkMci',      parent: null,         bloc: 'cascadeMci' }
};
function _refleterDansCascade(id) {
    const c = COMORB_CASCADE[id];
    if (!c) return;
    const coche = el => { const e = document.getElementById(el); if (e && !e.checked) e.checked = true; };
    if (c.parent) coche(c.parent);
    coche(c.case);
    // Dérouler le bloc : la case cochée par programme ne déclenche pas `onchange`.
    if (c.bloc && typeof toggleCascade === 'function' && c.parent) toggleCascade(c.parent, c.bloc);
    else if (c.bloc && typeof toggleCascade === 'function') toggleCascade(c.case, c.bloc);
}
function selectComorb(id) {
    if(!activeComorbs.includes(id)) { activeComorbs.push(id); }
    _refleterDansCascade(id);
    renderTags();
}
function selectMed(data) {
    if(!activeMeds.some(m => sanitizeText(m.dci) === sanitizeText(data.dci_pure))) {
        const med = { label: data.dci_pure + (data.princeps ? ` (${data.princeps})` : ''), core_id: data.core_id, dci: data.dci_pure, classe: data.classe, albumine: data.albumine || 0, db_ref: data.db_ref };
        activeMeds.push(med);
        renderTags();
        if(_medPrecisionSpec(med)) openMedPrecisionModal(med.dci);
    }
}
function addComorbManual() { let input = document.getElementById('inputComorb'); if(!input) return; const val = input.value.trim(); if(val) { let match = searchComorbList(val); if(match.length > 0) selectComorb(match[0].data); } input.value = ''; document.getElementById('listComorb').style.display = 'none'; }
function addMedManual() { let input = document.getElementById('inputMed'); if(!input) return; const val = input.value.trim(); if(val) { let match = searchMedList(val); if(match.length > 0) selectMed(match[0].data); } input.value = ''; document.getElementById('listMed').style.display = 'none'; }
// Retirer une comorbidité doit la retirer POUR DE BON. Deux défauts se cumulaient :
//
//   1. La case à cocher qui la déclare restait cochée, et `_buildPatientContext` la
//      repoussait dans `activeComorbs` à l'analyse suivante. L'écran n'affichait plus
//      la pastille, l'analyse comptait toujours la pathologie — mesuré : retirer
//      « trouble cognitif léger » puis relancer rendait exactement le même résultat.
//      Les deux chemins de saisie déclarent le MÊME fait (cf. CLAUDE.md) : retirer le
//      fait doit donc retirer les deux. Décocher est un retour VISIBLE, à la différence
//      d'un registre de rétractations invisible qui ferait de nouveau diverger l'écran
//      et l'analyse.
//   2. `activeComorbs = activeComorbs.filter(…)` REMPLACE le tableau au lieu de le
//      modifier, ce qui rompt l'alias posé par `patient_state.js`
//      (`let activeComorbs = PatientState._internals.comorbs`) : les deux pointaient
//      ensuite sur des tableaux différents. Aucun consommateur ne le lisait encore,
//      mais la « source unique de vérité » n'en était plus une. On retire EN PLACE.
function removeComorb(val) {
    if (typeof CASE_PATHOLOGIE !== 'undefined') {
        Object.entries(CASE_PATHOLOGIE).forEach(([chkId, patCode]) => {
            if (patCode !== val) return;
            const e = document.getElementById(chkId);
            if (e && e.checked) { e.checked = false; if (typeof e.onchange === 'function') e.onchange(); }
        });
    }
    for (let i = activeComorbs.length - 1; i >= 0; i--) if (activeComorbs[i] === val) activeComorbs.splice(i, 1);
    renderTags();
}
// Retirer un médicament après une analyse laissait tous les onglets — synthèse comprise —
// sur l'ordonnance précédente jusqu'au prochain clic sur « Lancer l'analyse » : l'écran
// montrait une pastille en moins et des alertes sur la molécule retirée. Comme pour la
// suspension, l'analyse est relancée — seulement si une analyse est déjà affichée.
function _reanalyserSiAffichee() {
    if (typeof _lastAnalysisResult !== 'undefined' && _lastAnalysisResult && typeof analyserPrescription === 'function') analyserPrescription();
    else if (typeof window.conciliationSync === 'function') window.conciliationSync();
}
// La case qui qualifie un médicament (dose d'aspirine, schéma d'insuline) suit sa précision :
// cochée quand la précision l'affirme, décochée quand elle la dément ou quand plus aucun
// médicament concerné n'est prescrit — une case « aspirine > 100 mg/j » sans aspirine ne
// décrit plus rien.
function _refleterCasesPrecision() {
    if (typeof CASE_PRECISION === 'undefined') return;
    Object.entries(CASE_PRECISION).forEach(([id, c]) => {
        const e = document.getElementById(id); if (!e) return;
        const concernes = activeMeds.filter(c.med);
        let v = e.checked;
        if (!concernes.length) v = false;
        else if (concernes.some(m => m.precisions && Object.keys(m.precisions).length)) v = caseParPrecision(id, activeMeds);
        if (v !== e.checked) { e.checked = v; if (typeof e.onchange === 'function') e.onchange(); }
    });
}
function removeMed(dci) {
    for (let i = activeMeds.length - 1; i >= 0; i--) if (activeMeds[i].dci === dci) activeMeds.splice(i, 1);
    _refleterCasesPrecision();
    renderTags();
    _reanalyserSiAffichee();
}
function toggleSuspend(dci) {
    let idx = activeMeds.findIndex(m => m.dci === dci);
    if(idx > -1) { window.suspendedMeds.push(activeMeds[idx]); activeMeds.splice(idx, 1); }
    else { let sIdx = window.suspendedMeds.findIndex(m => m.dci === dci); if(sIdx > -1) { activeMeds.push(window.suspendedMeds[sIdx]); window.suspendedMeds.splice(sIdx, 1); } }
    renderTags(); if(typeof analyserPrescription === 'function') analyserPrescription();
}

// =========================================================================
// Précisions par médicament (durée / posologie / indication) — modal optionnel
// Le médicament est ajouté immédiatement ; le modal propose d'affiner et peut
// être « passé ». Les précisions alimentent contexte_clinique côté moteur.
// =========================================================================
// Champs du modal par famille. La détection de famille est centralisée dans
// drug_classes.js (medPrecisionFamily) — partagée avec app_analysis.js.
const MED_PRECISION_FIELDS = {
    cortico: ['duree', 'dose'],
    opioide: ['indication', 'dose'],
    ipp: ['duree'],
    bzd: ['duree', 'dose'],
    ains: ['voie', 'duree'],
    fer: ['duree', 'dose'],
    calcium: ['dose'],
    laxatif_stim: ['duree'],
    antispasmodique: ['duree'],
    antivertigineux: ['duree'],
    // Phase 1 — précisions de surveillance bio/durée pour les règles contexte-dépendantes
    iec_ara2: ['k_recent'],
    epargnant_k: ['k_recent'],
    diuretique: ['indication_diu', 'iono_recent'],
    lithium: ['lithium_recent'],
    avk: ['inr_recent', 'ligne_avk'],
    antiarythmique: ['ecg_recent'],
    anticholinesterase: ['ecg_recent'],
    digoxine: ['digox_recent', 'dose', 'duree'],
    metoclopramide: ['duree'],
    loperamide: ['duree', 'dose'],
    clozapine: ['nfs_recent'],
    statine: ['dose'],
    antipsychotique: ['duree'],
    inhale: ['composition'],
    methotrexate: ['mtx_schema'],
    macrogol: ['indication_peg'],
    terbinafine: ['voie_terbinafine'],
    amphotericine: ['voie_ampho'],
    levodopa: ['association_dopa'],
    aspirine: ['dose'],
    gabapentinoide: ['indication_gaba', 'dose'],
    isrs_qt: ['dose'],
    insuline: ['schema_insuline'],
    tricyclique: ['indication_tca', 'ligne'],
    antihistaminique_h1: ['indication_ah1', 'ligne'],
    febuxostat: ['ligne'],
    propylthiouracile: ['ligne'],
    antidepresseur_seconde_ligne: ['ligne'],
    fluoroquinolone: ['ligne'],
    antihypertenseur_central: ['ligne']
};
const PRECISION_FIELD_DEFS = {
    duree: { label: 'Durée de traitement', type: 'select',
        options: [['', 'Non précisé'], ['courte', '< 1 mois'], ['moyenne', '1 à 3 mois'], ['longue', '> 3 mois / chronique']] },
    indication: { label: 'Indication / intensité de la douleur', type: 'select',
        options: [['', 'Non précisé'], ['legere', 'Douleur légère'], ['moderee', 'Douleur modérée'], ['severe', 'Douleur sévère']] },
    dose: { label: 'Posologie (mg/jour)', type: 'number', placeholder: 'ex. 10' },
    dose_patch: { label: 'Dispositif transdermique (µg/h)', type: 'number', placeholder: 'ex. 12' },
    composition: { label: 'Composition du dispositif inhalé', type: 'select',
        options: [['', 'Non précisé (traité comme molécule seule)'],
                  ['seul', 'Molécule seule (ex. Incruse, Onbrez, Pulmicort)'],
                  ['laba', 'Association LAMA + LABA, SANS corticoïde (ex. Anoro, Ultibro, Spiolto)'],
                  ['ics_laba', 'Association corticoïde inhalé + LABA (ex. Symbicort, Seretide, Atectura)'],
                  ['triple', 'Trithérapie corticoïde + LAMA + LABA (ex. Trelegy, Trimbow, Enerzair)']] },
    voie: { label: 'Voie d\'administration', type: 'select',
        options: [['', 'Non précisé (traité comme systémique)'], ['orale', 'Orale / systémique'],
                  ['topique', 'Topique (gel, emplâtre, crème)']] },
    // Deux critères STOPP visent le diurétique de l'anse et se distinguent par la
    // seule INDICATION : première intention dans l'HTA (B7), œdèmes isolés (B8).
    // Sans la question, les deux se déclenchaient ensemble — en affirmant chacun une
    // indication différente pour la même prescription.
    indication_diu: { label: 'Indication du diurétique', type: 'select',
        options: [['', 'Non précisée'],
                  ['ic', 'Insuffisance cardiaque / surcharge — congestion'],
                  ['irc', 'Surcharge de l\'insuffisance rénale chronique'],
                  ['cirrhose', 'Ascite / insuffisance hépatique'],
                  ['nephrotique', 'Syndrome néphrotique'],
                  ['hta', 'Hypertension artérielle'],
                  ['oedemes', 'Œdèmes des membres inférieurs isolés']] },
    voie_terbinafine: { label: 'Voie d\'administration de la terbinafine', type: 'select',
        options: [['', 'Non précisé (traité comme voie orale)'],
                  ['orale', 'Comprimé (voie orale)'],
                  ['topique', 'Crème ou solution cutanée (non absorbée)']] },
    indication_peg: { label: 'Usage du macrogol', type: 'select',
        options: [['', 'Non précisé (traité comme constipation chronique)'],
                  ['constipation', 'Traitement de la constipation (1 à 2 sachets par jour)'],
                  ['preparation', 'Préparation colique avant endoscopie (2 à 4 L)']] },
    mtx_schema: { label: 'Schéma thérapeutique du méthotrexate', type: 'select',
        options: [['', 'Non précisé (traité comme faible dose hebdomadaire)'],
                  ['faible', 'Faible dose HEBDOMADAIRE — rhumatologie / dermatologie (7,5-25 mg/semaine)'],
                  ['haute', 'Haute dose — protocole oncologique avec sauvetage folinique']] },
    voie_ampho: { label: 'Voie d\'administration de l\'amphotéricine B', type: 'select',
        options: [['', 'Non précisé (traité comme injectable)'],
                  ['orale', 'Suspension BUVABLE (candidose orale/digestive — non absorbée)'],
                  ['iv', 'INJECTABLE IV (désoxycholate ou liposomale)']] },
    k_recent: { label: 'Kaliémie contrôlée < 1 mois et normale ?', type: 'select',
        options: [['', 'Non précisé'], ['oui', 'Oui — récente et normale'], ['non', 'Non / anormale']] },
    lithium_recent: { label: 'Lithémie contrôlée < 3 mois (cible thérapeutique) ?', type: 'select',
        options: [['', 'Non précisé'], ['oui', 'Oui — dans la cible'], ['non', 'Non / hors cible']] },
    inr_recent: { label: 'INR sous contrôle (cible atteinte) ?', type: 'select',
        options: [['', 'Non précisé'], ['oui', 'Oui — stable dans la cible'], ['non', 'Non / instable']] },
    ecg_recent: { label: 'ECG / QTc < 6 mois ?', type: 'select',
        options: [['', 'Non précisé'], ['oui', 'Oui — fait et QTc normal'], ['non', 'Non / QTc allongé']] },
    nfs_recent: { label: 'NFS hebdomadaire en place (clozapine) ?', type: 'select',
        options: [['', 'Non précisé'], ['oui', 'Oui — surveillance active'], ['non', 'Non / interrompue']] },
    iono_recent: { label: 'Ionogramme (K+/Na+/créat) < 6 mois ?', type: 'select',
        options: [['', 'Non précisé'], ['oui', 'Oui — récent et normal'], ['non', 'Non / anormal']] },
    // Les partenaires déclarés entrent dans l'analyse : c'est la fiche carbidopa qui
    // porte la CI absolue avec les IMAO non sélectifs, la fiche entacapone la sienne.
    association_dopa: { label: 'Association de la lévodopa', type: 'select',
        options: [['', 'Non précisée (partenaires non analysés)']].concat(
            Object.entries(typeof DOPA_ASSOCIATIONS !== 'undefined' ? DOPA_ASSOCIATIONS : {}).map(([k, v]) => [k, 'Lévodopa ' + v.libelle])) },
    indication_gaba: { label: 'Indication du gabapentinoïde', type: 'select',
        options: [['', 'Non précisée'],
                  ['neuropathique', 'Douleur neuropathique'],
                  ['epilepsie', 'Épilepsie'],
                  ['tag', 'Trouble anxieux généralisé (prégabaline) — 1ère intention ou ligne non précisée'],
                  ['tag_apres_echec', 'Trouble anxieux généralisé (prégabaline) — après intolérance des ISRS et IRSN'],
                  ['autre', 'Autre : douleur non neuropathique, insomnie…']] },
    schema_insuline: { label: 'Schéma d\'insuline', type: 'select',
        options: [['', 'Non précisé'],
                  ['basal_bolus', 'En complément d\'une insuline basale (basal-bolus)'],
                  ['sliding', 'Seule, en doses de correction (« sliding scale »), sans basale']] },
    // Ligne de traitement : plusieurs critères (tricyclique, phénothiazine) réservent une
    // molécule à la seconde ligne. L'ordonnance ne dit pas ce qui a été essayé avant :
    // la question se pose. Non précisée, la règle sort (forme la plus exposante).
    ligne: { label: 'Ligne de traitement', type: 'select',
        options: [['', 'Non précisée'],
                  ['premiere', '1ère intention'],
                  ['apres_echec', 'Après échec, intolérance ou contre-indication (allergie…) d\'un traitement de 1ère intention']] },
    indication_tca: { label: 'Indication du tricyclique', type: 'select',
        options: [['', 'Non précisée'],
                  ['depression', 'Épisode dépressif'],
                  ['douleur', 'Douleur neuropathique ou prévention de la migraine'],
                  ['autre', 'Autre (TOC, énurésie, insomnie…)']] },
    // AVK dans la FA : STOPP v3 C11 vise l'AVK en 1ère intention. Il reste le traitement de
    // référence quand un AOD est contre-indiqué (valve mécanique, sténose mitrale modérée à
    // sévère) ou n'a pas été toléré — ce que l'ordonnance ne dit pas (5.85).
    ligne_avk: { label: 'Place de l\'AVK', type: 'select',
        options: [['', 'Non précisée'],
                  ['premiere', '1ère intention (un AOD était possible)'],
                  ['aod_ci', 'AOD contre-indiqué (valve mécanique, sténose mitrale modérée à sévère…)'],
                  ['aod_echec', 'Après échec ou intolérance d\'un AOD']] },
    indication_ah1: { label: 'Indication de l\'antihistaminique', type: 'select',
        options: [['', 'Non précisée'],
                  ['allergie', 'Allergie ou prurit'],
                  ['insomnie', 'Insomnie'],
                  ['anxiete', 'Anxiété'],
                  ['nausees', 'Nausées, vertiges, mal des transports'],
                  ['autre', 'Autre (stimulation de l\'appétit…)']] },
    digox_recent: { label: 'Digoxinémie contrôlée (cible 0,5-0,9 ng/mL) ?', type: 'select',
        options: [['', 'Non précisé'], ['oui', 'Oui — dans la cible'], ['non', 'Non / hors cible']] }
};
const _PHENOTHIAZINE_LIGNE = /chlorpromazine|l[eé]vom[eé]promazine|cyam[eé]mazine|prop[eé]riciazine|pipotiazine|fluph[eé]nazine/i;
function _medPrecisionSpec(med) {
    if (!med) return null;
    const key = (typeof medPrecisionFamily === 'function') ? medPrecisionFamily(med.classe, med.dci) : null;
    if (!key) return null;
    // Le fentanyl se prescrit en dispositif transdermique : sa dose se dit en µg/h.
    if (key === 'opioide' && /fentanyl/i.test(med.dci || '')) return { key: key, fields: ['indication', 'dose_patch'] };
    // Phénothiazine : STOPP v3 D21 la réserve à la seconde ligne — la ligne se demande. Les
    // autres antipsychotiques n'ont pas la question (elle ne changerait rien).
    if (key === 'antipsychotique' && _PHENOTHIAZINE_LIGNE.test(med.dci || '')) return { key: key, fields: ['duree', 'ligne'] };
    // Amiodarone : STOPP v3 B6 la réserve après bêtabloquant, digoxine, vérapamil ou diltiazem
    // dans les tachycardies supraventriculaires. Les autres antiarythmiques n'ont pas la question.
    if (key === 'antiarythmique' && /amiodarone/i.test(med.dci || '')) return { key: key, fields: ['ecg_recent', 'ligne'] };
    return { key: key, fields: MED_PRECISION_FIELDS[key] || [] };
}
function _medPrecisionEsc(e) { if (e.key === 'Escape') closeMedPrecisionModal(); }
// File d'attente des précisions. Un import (OCR, texte libre, dossier) ajoute plusieurs
// médicaments d'affilée, et chaque ajout ouvrait sa modale en FERMANT la précédente : seul
// le dernier médicament de la liste se voyait demander sa précision, les autres partaient
// en silence sur la forme par défaut (la plus exposante). Les ouvertures automatiques sont
// donc mises en file et présentées l'une après l'autre ; « Passer tout » vide la file.
const _precisionsEnAttente = [];
let _precisionsTotal = 0;
function _retirerOverlayPrecision() {
    const o = document.getElementById('medPrecisionOverlay');
    if (o && o.remove) o.remove();
    if (document.removeEventListener) document.removeEventListener('keydown', _medPrecisionEsc);
}
function closeMedPrecisionModal(opts) {
    _retirerOverlayPrecision();
    if (opts && opts.tout) _precisionsEnAttente.length = 0;
    // Suivante de la file, si elle est toujours à l'ordonnance.
    while (_precisionsEnAttente.length) {
        const dci = _precisionsEnAttente.shift();
        if (activeMeds.some(m => m.dci === dci)) { openMedPrecisionModal(dci, { _suite: true }); return; }
    }
    _precisionsTotal = 0;
}
function _comptePrecisions() {
    const total = Math.max(_precisionsTotal, 1 + _precisionsEnAttente.length);
    if (total <= 1) return '';
    return 'Médicament ' + (total - _precisionsEnAttente.length) + ' sur ' + total + ' à préciser';
}
function openMedPrecisionModal(dci, opts) {
    const med = activeMeds.find(m => m.dci === dci);
    if (!med) return;
    const spec = _medPrecisionSpec(med);
    if (!spec) return;
    // Préférence : si l'utilisateur a désactivé la modale, on ne l'affiche pas
    // pour les ouvertures auto (ajout d'un médicament). Le clic explicite sur ✎
    // force l'ouverture (opts.force = true).
    const forced = opts && opts.force;
    if (!forced && typeof geriaPrefs === 'object' && geriaPrefs && geriaPrefs.skipPrecisionsModal) return;
    const ouverte = document.getElementById('medPrecisionOverlay');
    if (!forced && !(opts && opts._suite) && ouverte) {
        // Une précision est déjà demandée : celle-ci attend son tour.
        if (!_precisionsEnAttente.includes(dci)) { _precisionsEnAttente.push(dci); _precisionsTotal++; }
        const compte = ouverte.querySelector('[data-precision-compte]');
        if (compte) compte.textContent = _comptePrecisions();
        const tout = ouverte.querySelector('[data-precision-tout]');
        if (tout) tout.style.display = '';
        return;
    }
    if (!(opts && opts._suite)) { if (!ouverte) _precisionsTotal = 1; }
    _retirerOverlayPrecision();
    const prec = med.precisions || {};
    const overlay = document.createElement('div');
    overlay.id = 'medPrecisionOverlay';
    overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:20000;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,.55);padding:16px;';
    const card = document.createElement('div');
    card.style.cssText = 'background:#fff;color:#1e293b;max-width:420px;width:100%;border-radius:14px;box-shadow:0 20px 50px rgba(0,0,0,.3);padding:20px;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;';
    const h = document.createElement('div'); h.style.cssText = 'font-weight:700;font-size:15px;margin-bottom:4px;'; h.textContent = 'Préciser la prescription';
    const sub = document.createElement('div'); sub.style.cssText = 'font-size:13px;color:#64748b;margin-bottom:14px;'; sub.textContent = med.label || med.dci;
    const compte = document.createElement('div'); compte.setAttribute('data-precision-compte', '');
    compte.style.cssText = 'font-size:12px;color:#0f766e;font-weight:600;margin-bottom:2px;';
    compte.textContent = _comptePrecisions();
    card.appendChild(compte); card.appendChild(h); card.appendChild(sub);
    const controls = {};
    spec.fields.forEach(fk => {
        const def = PRECISION_FIELD_DEFS[fk]; if (!def) return;
        const wrap = document.createElement('div'); wrap.style.cssText = 'margin-bottom:12px;';
        const lab = document.createElement('label'); lab.textContent = def.label; lab.style.cssText = 'display:block;font-size:12px;font-weight:600;margin-bottom:4px;color:#334155;';
        wrap.appendChild(lab);
        let ctrl;
        if (def.type === 'select') {
            ctrl = document.createElement('select');
            def.options.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; if ((prec[fk] || '') === v) o.selected = true; ctrl.appendChild(o); });
        } else {
            ctrl = document.createElement('input'); ctrl.type = 'number'; ctrl.min = '0'; if (def.placeholder) ctrl.placeholder = def.placeholder;
            if (prec[fk] != null && prec[fk] !== '') ctrl.value = prec[fk];
        }
        ctrl.style.cssText = 'width:100%;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px;box-sizing:border-box;';
        wrap.appendChild(ctrl); controls[fk] = ctrl; card.appendChild(wrap);
    });
    const btns = document.createElement('div'); btns.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:8px;';
    const skip = document.createElement('button'); skip.type = 'button'; skip.textContent = 'Passer';
    skip.style.cssText = 'padding:8px 14px;border:1px solid #cbd5e1;background:#fff;color:#475569;border-radius:8px;cursor:pointer;font-size:14px;';
    skip.addEventListener('click', () => closeMedPrecisionModal());
    const skipAll = document.createElement('button'); skipAll.type = 'button'; skipAll.textContent = 'Passer tout';
    skipAll.setAttribute('data-precision-tout', '');
    skipAll.title = 'Ne pas préciser les médicaments restants (ils restent modifiables par ✎)';
    skipAll.style.cssText = 'padding:8px 14px;border:1px solid #cbd5e1;background:#fff;color:#475569;border-radius:8px;cursor:pointer;font-size:14px;margin-right:auto;';
    if (!_precisionsEnAttente.length) skipAll.style.display = 'none';
    skipAll.addEventListener('click', () => closeMedPrecisionModal({ tout: true }));
    const save = document.createElement('button'); save.type = 'button'; save.textContent = 'Enregistrer';
    save.style.cssText = 'padding:8px 14px;border:0;background:#0d9488;color:#fff;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600;';
    save.addEventListener('click', () => {
        const p = {};
        spec.fields.forEach(fk => { const v = controls[fk].value; if (v !== '' && v != null) p[fk] = (PRECISION_FIELD_DEFS[fk].type === 'number') ? parseFloat(String(v).replace(',', '.')) : v; });
        med.precisions = Object.keys(p).length ? p : undefined;
        _refleterCasesPrecision();
        renderTags();
        if (typeof analyserPrescription === 'function') analyserPrescription();
        closeMedPrecisionModal();
    });
    btns.appendChild(skipAll); btns.appendChild(skip); btns.appendChild(save); card.appendChild(btns);
    overlay.appendChild(card);
    overlay.addEventListener('click', e => { if (e.target === overlay) closeMedPrecisionModal(); });
    if (document.addEventListener) document.addEventListener('keydown', _medPrecisionEsc);
    document.body.appendChild(overlay);
    const first = card.querySelector('select,input'); if (first && first.focus) first.focus();
}

// Le libellé d'un médicament vaut « DCI (princeps) », et certains princeps sont des
// paragraphes entiers : la naloxone en compte 260 caractères. Bootstrap posant
// `white-space: nowrap` sur `.badge`, la pastille faisait 2024 px de large dans une
// colonne de 484 px — les commandes de fin de ligne (suspendre / préciser / retirer)
// partaient hors écran et devenaient INATTEIGNABLES.
// La pastille devient donc une boîte flex bornée à la largeur de son conteneur : seul
// le LIBELLÉ se rétrécit et se termine par une ellipse, les boutons ne bougent jamais.
// La DCI ouvrant le libellé, c'est la liste des princeps qui est coupée — et le texte
// complet reste disponible au survol.
// Styles posés EN LIGNE : l'UI classique est en Bootstrap, la moderne en Tailwind, et
// une règle écrite dans une seule des deux feuilles ne corrigerait qu'une interface.
function _tagBadgeLayout(span) {
    span.style.display = 'inline-flex';
    span.style.alignItems = 'center';
    span.style.maxWidth = '100%';
    span.style.verticalAlign = 'middle';
}
function _tagLabelNode(texte, complet) {
    const lbl = document.createElement('span');
    lbl.textContent = texte;
    lbl.title = complet || texte;         // le libellé entier reste consultable
    lbl.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;';
    return lbl;
}

// Le champ `princeps` ÉNUMÈRE tous les noms commerciaux d'une molécule — c'est ce qui
// rend la recherche tolérante, mais c'est illisible sur une pastille : celle de
// l'uméclidinium fait 133 caractères, celle de la fluticasone 243. Bornée par une
// ellipse, elle masquait justement ce qui décide — Incruse (LAMA seul), Anoro
// (LAMA + LABA) ou Trelegy (trithérapie avec corticoïde inhalé).
// La pastille porte donc la DCI, et UN nom commercial seulement s'il tient. Dès qu'une
// précision a été saisie, c'est ELLE qui s'affiche : c'est le renseignement qui change
// la nature du produit, pas la liste des marques. Le libellé complet reste en
// infobulle, et la recherche continue de couvrir tous les princeps.
const _LONGUEUR_PASTILLE = 38;
function _premierPrinceps(princeps) {
    // Certaines fiches préfixent l'usage (« Constipation : Forlax, … ») : on retire
    // l'étiquette, pas le nom.
    const brut = String(princeps || '').replace(/^[^:]{3,28}\s*:\s*/, '').trim();
    // Le champ mêle des séparateurs de LISTE et des caractères de DOSAGE : découper
    // naïvement sur « , » ou « / » rendait « Narcan 0 » (virgule décimale) ou
    // « Narcan 0,4 mg » (barre de « mg/1 mL »). On prend donc le nom de marque tel
    // qu'il s'écrit : un ou deux mots, arrêtés par le premier chiffre, séparateur ou
    // commentaire entre parenthèses.
    const m = brut.match(/^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’-]*(?:\s+[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’-]*)?/);
    return m ? m[0].trim() : '';
}
const _RESUME_PRECISION = {
    composition:    { seul: 'molécule seule', laba: '+ LABA', ics_laba: '+ corticoïde inhalé', triple: 'trithérapie' },
    voie:           { orale: 'voie orale', topique: 'voie topique' },
    voie_ampho:     { orale: 'buvable', iv: 'injectable' },
    voie_terbinafine: { orale: 'comprimé', topique: 'voie cutanée' },
    mtx_schema:     { faible: 'faible dose hebdo.', haute: 'haute dose' },
    indication_peg: { constipation: 'constipation', preparation: 'préparation colique' },
    association_dopa: Object.fromEntries(Object.entries(typeof DOPA_ASSOCIATIONS !== 'undefined' ? DOPA_ASSOCIATIONS : {}).map(([k, v]) => [k, v.court])),
    schema_insuline: { basal_bolus: 'basal-bolus', sliding: 'sliding scale seule' },
    indication_gaba: { neuropathique: 'douleur neuropathique', epilepsie: 'épilepsie', tag: 'TAG', tag_apres_echec: 'TAG, après ISRS/IRSN', autre: 'hors douleur neuropathique' },
    indication_tca: { depression: 'dépression', douleur: 'douleur / migraine', autre: 'autre indication' },
    ligne:          { premiere: '1ère intention', apres_echec: '2e ligne ou plus' },
    ligne_avk:      { premiere: '1ère intention', aod_ci: 'AOD contre-indiqué', aod_echec: 'après échec d\'un AOD' },
    indication_ah1: { allergie: 'allergie / prurit', insomnie: 'insomnie', anxiete: 'anxiété', nausees: 'nausées / vertiges', autre: 'autre indication' },
    indication_diu: { ic: 'insuffisance cardiaque', irc: 'surcharge IRC', cirrhose: 'ascite',
                      nephrotique: 'syndrome néphrotique', hta: 'HTA', oedemes: 'œdèmes isolés' }
};
function _libellePastille(med) {
    const dci = String(med.dci || '');
    const p = med.precisions || {};
    for (const champ in _RESUME_PRECISION) {
        const r = p[champ] && _RESUME_PRECISION[champ][p[champ]];
        if (r) return dci + ' — ' + r;
    }
    const princeps = _premierPrinceps(med.db_ref && med.db_ref.princeps);
    const avec = princeps ? dci + ' (' + princeps + ')' : dci;
    return avec.length <= _LONGUEUR_PASTILLE ? avec : dci;
}

function renderTags() {
    let elComorb = document.getElementById('selectedComorbs'); let elMeds = document.getElementById('selectedMeds');
    if(elComorb) {
        const frag = document.createDocumentFragment();
        comorbsAffichables(activeComorbs).forEach(c => {
            let p = MASTER_DB.PATHOLOGIES[c]; let label = nomPathoAffiche(p ? p.NOM_STANDARD : c);
            let span = document.createElement('span'); span.className = 'badge bg-secondary tag-badge'; span.textContent = label + ' ✖';
            span.onclick = () => removeComorb(c); frag.appendChild(span);
        });
        elComorb.innerHTML = ''; elComorb.appendChild(frag);
    }
    if(elMeds) {
        const frag = document.createDocumentFragment();
        activeMeds.forEach(m => {
            let span = document.createElement('span'); span.className = 'badge bg-primary tag-badge';
            _tagBadgeLayout(span);
            let labelNode = _tagLabelNode(_libellePastille(m) + ' ', m.label);
            let btnSuspend = document.createElement('span');
            btnSuspend.textContent = '⏸️'; btnSuspend.title = 'Suspendre'; btnSuspend.style.cssText = 'cursor:pointer;flex:none;margin-left:4px;';
            btnSuspend.setAttribute('aria-label', 'Suspendre ' + m.dci);
            btnSuspend.setAttribute('role', 'button'); btnSuspend.setAttribute('tabindex', '0');
            btnSuspend.addEventListener('click', () => toggleSuspend(m.dci));
            btnSuspend.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleSuspend(m.dci); } });
            let btnRemove = document.createElement('span');
            btnRemove.textContent = '✖'; btnRemove.style.cssText = 'cursor:pointer;color:#ffcccc;margin-left:4px;flex:none;';
            btnRemove.setAttribute('aria-label', 'Retirer ' + m.dci);
            btnRemove.setAttribute('role', 'button'); btnRemove.setAttribute('tabindex', '0');
            btnRemove.addEventListener('click', () => removeMed(m.dci));
            btnRemove.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); removeMed(m.dci); } });
            span.appendChild(labelNode); span.appendChild(btnSuspend);
            // Marqueur de traçabilité QT : signale immédiatement, dès l'ajout du
            // médicament, que sa classification torsadogène n'est pas consensuelle
            // (absente des listes CredibleMeds, divergence entre sources, ou
            // mécanisme indirect). Détail au survol.
            const _qd = m.db_ref && m.db_ref.qt_divergence;
            if (_qd && _qd.libelle) {
                let badge = document.createElement('span');
                badge.textContent = ' ⚠QT?';
                badge.style.cssText = 'margin-left:4px;font-size:0.72em;font-weight:700;cursor:help;opacity:0.9;flex:none;';
                badge.title = _qd.libelle + (_qd.detail ? '\n' + _qd.detail : '') + (_qd.source ? '\nSource : ' + _qd.source : '');
                badge.setAttribute('aria-label', 'Classification QT non consensuelle pour ' + m.dci + ' : ' + _qd.libelle);
                span.appendChild(badge);
            }
            if (_medPrecisionSpec(m)) {
                const hasP = m.precisions && Object.keys(m.precisions).length;
                let btnEdit = document.createElement('span');
                btnEdit.textContent = hasP ? '📝' : '✎';
                btnEdit.title = hasP ? 'Modifier les précisions (durée/dose/indication)' : 'Préciser durée/dose/indication';
                btnEdit.style.cssText = 'cursor:pointer;margin-left:4px;flex:none;';
                btnEdit.setAttribute('aria-label', 'Préciser ' + m.dci);
                btnEdit.setAttribute('role', 'button'); btnEdit.setAttribute('tabindex', '0');
                btnEdit.addEventListener('click', () => openMedPrecisionModal(m.dci, { force: true }));
                btnEdit.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openMedPrecisionModal(m.dci, { force: true }); } });
                span.appendChild(btnEdit);
            }
            span.appendChild(btnRemove);
            frag.appendChild(span);
        });
        window.suspendedMeds.forEach(m => {
            let span = document.createElement('span'); span.className = 'badge bg-light text-muted border tag-badge'; span.style.textDecoration = 'line-through';
            _tagBadgeLayout(span);
            let labelNode = _tagLabelNode(_libellePastille(m) + ' ', m.label);
            let btnResume = document.createElement('span');
            btnResume.textContent = '▶️'; btnResume.title = 'Réactiver'; btnResume.style.cssText = 'cursor:pointer;flex:none;margin-left:4px;';
            btnResume.setAttribute('aria-label', 'Réactiver ' + m.dci);
            btnResume.setAttribute('role', 'button'); btnResume.setAttribute('tabindex', '0');
            btnResume.addEventListener('click', () => toggleSuspend(m.dci));
            btnResume.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleSuspend(m.dci); } });
            let btnDel = document.createElement('span');
            btnDel.textContent = '✖'; btnDel.style.cssText = 'cursor:pointer;margin-left:4px;flex:none;';
            btnDel.setAttribute('aria-label', 'Supprimer ' + m.dci);
            btnDel.setAttribute('role', 'button'); btnDel.setAttribute('tabindex', '0');
            btnDel.addEventListener('click', () => { window.suspendedMeds = window.suspendedMeds.filter(x => x.dci !== m.dci); renderTags(); });
            btnDel.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); window.suspendedMeds = window.suspendedMeds.filter(x => x.dci !== m.dci); renderTags(); } });
            span.appendChild(labelNode); span.appendChild(btnResume); span.appendChild(btnDel);
            frag.appendChild(span);
        });
        elMeds.innerHTML = ''; elMeds.appendChild(frag);
    }
}
function checkFrail() { let el = document.getElementById('patientFragile'); if(el) el.checked = (getVal('scoreCFS') >= 7); }

function toggleCpDetails(val) {
    const block = document.getElementById('cpDetailsBlock');
    if (!block) return;
    if (val === '0') {
        block.style.display = '';
    } else {
        block.style.display = 'none';
        // Synchroniser la checkbox hépatopathie
        let chk = document.getElementById('chkFoie');
        if (chk) chk.checked = (val === 'B' || val === 'C');
    }
}

// Quand l'utilisateur coche "Hépatopathie" sans avoir renseigné le Child-Pugh,
// ouvrir la section des paramètres cliniques et mettre le focus sur le sélecteur CP
function syncFoieToChildPugh() {
    let chk = document.getElementById('chkFoie');
    let cpManual = document.getElementById('cpManual');
    if (!chk || !cpManual) return;
    if (chk.checked && cpManual.value === '0') {
        // Ouvrir le details parent si fermé
        let details = cpManual.closest('details');
        if (details && !details.open) details.open = true;
        // Mettre en surbrillance le sélecteur
        cpManual.classList.add('border-warning');
        cpManual.focus();
        setTimeout(() => cpManual.classList.remove('border-warning'), 3000);
    }
}

// ============================================================================
// OCR — Fonctions UI pour le modal d'import d'ordonnance
// ============================================================================
let _ocrModal = null;

function ocrOpenModal() {
    if (!_ocrModal) _ocrModal = new bootstrap.Modal(document.getElementById('ocrModal'));
    ocrReset();
    _ocrModal.show();
}

function ocrReset() {
    document.getElementById('ocrStep1').style.display = '';
    document.getElementById('ocrStep2').style.display = 'none';
    document.getElementById('ocrFooter').style.display = 'none';
    document.getElementById('ocrResults').style.display = 'none';
    document.getElementById('ocrRawText').style.display = 'none';
    document.getElementById('ocrProgressBar').style.width = '0%';
    document.getElementById('ocrProgressText').textContent = '';
    document.getElementById('ocrMedList').innerHTML = '';
    document.getElementById('ocrNoMatch').style.display = 'none';
    const fi = document.getElementById('ocrFileInput');
    if (fi) fi.value = '';
}

function ocrHandleFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
        document.getElementById('ocrPreviewImg').src = reader.result;
        document.getElementById('ocrStep1').style.display = 'none';
        document.getElementById('ocrStep2').style.display = '';
        _ocrRunRecognition(reader.result);
    };
    reader.readAsDataURL(file);
}

async function ocrPasteClipboard() {
    try {
        const items = await navigator.clipboard.read();
        for (const item of items) {
            const imageType = item.types.find(t => t.startsWith('image/'));
            if (imageType) {
                const blob = await item.getType(imageType);
                ocrHandleFile(new File([blob], 'clipboard.png', { type: imageType }));
                return;
            }
        }
        alert('Aucune image dans le presse-papiers. Copiez d\'abord une capture (Ctrl+C).');
    } catch (e) {
        alert('Impossible de lire le presse-papiers. Utilisez Ctrl+V dans la fenetre ou choisissez un fichier.');
    }
}

async function _ocrRunRecognition(imageData) {
    const progressBar = document.getElementById('ocrProgressBar');
    const progressText = document.getElementById('ocrProgressText');
    const resultsDiv = document.getElementById('ocrResults');
    const rawTextDiv = document.getElementById('ocrRawText');
    const medListDiv = document.getElementById('ocrMedList');
    const noMatchDiv = document.getElementById('ocrNoMatch');
    const footerDiv = document.getElementById('ocrFooter');

    // Afficher immédiatement un état de démarrage visible
    progressBar.style.width = '5%';
    progressText.textContent = 'Démarrage...';
    document.getElementById('ocrProgress').style.display = '';

    function onProgress(status, progress) {
        const pct = Math.max(5, Math.round(progress * 100));
        progressBar.style.width = pct + '%';
        progressText.textContent = status;
    }

    try {
        const result = await OcrModule.recognize(imageData, onProgress);

        // Show raw text (collapsed)
        rawTextDiv.textContent = result.rawText || '(aucun texte detecte)';
        rawTextDiv.style.display = '';

        // Show medication matches
        if (result.medications.length === 0) {
            noMatchDiv.style.display = '';
            resultsDiv.style.display = '';
            footerDiv.style.display = '';
            return;
        }

        medListDiv.innerHTML = '';
        const alreadyActive = new Set(activeMeds.map(m => sanitizeText(m.dci)));

        result.medications.forEach((med, idx) => {
            const isAlready = alreadyActive.has(sanitizeText(med.dci));
            // Seule une reconnaissance EXACTE (DCI ou marque) est cochée d'office ; une lecture
            // approchée (faute d'OCR tolérée) est proposée, à confirmer.
            const cocheDoffice = med.score >= 80;
            const confidence = med.score >= 80 ? 'text-success' : med.score >= 50 ? 'text-warning' : 'text-danger';
            const confidenceLabel = med.score >= 80 ? 'Fiable' : med.score >= 50 ? 'Probable' : 'Incertain';

            const div = document.createElement('div');
            div.className = 'form-check mb-1';
            div.innerHTML =
                '<input class="form-check-input" type="checkbox" id="ocrMed' + idx + '" value="' + idx + '"' +
                (isAlready ? ' disabled' : (cocheDoffice ? ' checked' : '')) + '>' +
                '<label class="form-check-label" for="ocrMed' + idx + '">' +
                '<strong>' + escapeHtml(med.dci) + '</strong>' +
                (med.princeps ? ' <small class="text-muted">(' + escapeHtml(med.princeps) + ')</small>' : '') +
                ' <span class="badge bg-light border ' + confidence + '" style="font-size:0.7em;">' + confidenceLabel + '</span>' +
                (isAlready ? ' <span class="badge bg-secondary" style="font-size:0.7em;">Deja ajoute</span>' : '') +
                '</label>';
            medListDiv.appendChild(div);
        });

        // Store matches for validation
        window._ocrMatches = result.medications;
        resultsDiv.style.display = '';
        footerDiv.style.display = '';
        document.getElementById('ocrProgress').style.display = 'none';
    } catch (e) {
        console.error('[OCR] Recognition error:', e);
        progressText.textContent = 'Erreur : ' + e.message;
        progressText.className = 'text-danger small';
    }
}

function ocrValidateSelection() {
    if (!window._ocrMatches) return;
    const checkboxes = document.querySelectorAll('#ocrMedList input[type="checkbox"]:checked:not(:disabled)');
    let added = 0;
    checkboxes.forEach(cb => {
        const idx = parseInt(cb.value);
        const med = window._ocrMatches[idx];
        if (med && med.data) {
            selectMed(med.data);
            added++;
        }
    });
    window._ocrMatches = null;
    if (_ocrModal) _ocrModal.hide();
    // Free OCR worker memory after use
    OcrModule.terminate();
}

// Ctrl+V paste handler on the modal
document.addEventListener('paste', function(e) {
    const modal = document.getElementById('ocrModal');
    if (!modal || !modal.classList.contains('show')) return;
    const items = e.clipboardData.items;
    for (const item of items) {
        if (item.type.startsWith('image/')) {
            e.preventDefault();
            const file = item.getAsFile();
            if (file) ocrHandleFile(file);
            return;
        }
    }
});

window.onload = initUI;

// =========================================================================
// Préférences UI persistantes (menu Réglages) + masquage d'alertes (session)
// Chargé ici plutôt que dans geria-shell.js car ce dernier n'est pas inclus
// au runtime des deux UIs (index.html / index_modern.html).
// =========================================================================
window.geriaPrefs = window.geriaPrefs || {
    skipPrecisionsModal: false,  // ne plus ouvrir la modale précisions à l'ajout
    skipMaskConfirm: false        // masquer une alerte sans demander confirmation
};
function loadGeriaPrefs() {
    try {
        const raw = localStorage.getItem('geria-prefs');
        if (raw) Object.assign(window.geriaPrefs, JSON.parse(raw));
    } catch (e) { /* localStorage indisponible ou JSON corrompu : on garde les defaults */ }
}
function saveGeriaPrefs() {
    try { localStorage.setItem('geria-prefs', JSON.stringify(window.geriaPrefs)); } catch (e) { /* idem */ }
}
function setGeriaPref(key, value) {
    if (!(key in window.geriaPrefs)) return;
    window.geriaPrefs[key] = !!value;
    saveGeriaPrefs();
    // Refléter sur tous les checkboxes correspondants (les 2 UI peuvent cohabiter en mémoire)
    document.querySelectorAll('input[data-geria-pref="' + key + '"]').forEach(cb => { cb.checked = !!value; });
}
// Réactif de troponine du laboratoire : un réglage, pas une donnée du patient — il survit à
// « Nouveau patient » et d'une session à l'autre (les seuils hs-cTnI et hs-cTnT diffèrent).
function setTropoReactif(v) {
    try { localStorage.setItem('geria-tropo-reactif', v || ''); } catch (e) { /* stockage indisponible */ }
    document.querySelectorAll('#bioTropoReactif').forEach(s => { s.value = v || ''; });
}
function initGeriaPrefs() {
    loadGeriaPrefs();
    try {
        const r = localStorage.getItem('geria-tropo-reactif');
        if (r) document.querySelectorAll('#bioTropoReactif').forEach(s => { s.value = r; });
    } catch (e) { /* idem */ }
    Object.keys(window.geriaPrefs).forEach(k => {
        document.querySelectorAll('input[data-geria-pref="' + k + '"]').forEach(cb => { cb.checked = !!window.geriaPrefs[k]; });
    });
}

// Set d'IDs d'alertes masquées par l'utilisateur pendant la session. Filtré par
// filterMaskedAlerts() dans app_analysis.js avant rendu/synthèse/PDF — la
// cohérence écran/synthèse/PDF est ainsi garantie en une seule passe.
window._maskedAlerts = window._maskedAlerts || new Set();
function geriaAlertKey(a) {
    if (!a) return '';
    if (a.id) return 'id:' + a.id;
    if (a.ref_code) return 'rc:' + a.ref_code;
    return 'tt:' + ((a.titre || '') + '|' + (a.severite || ''));
}
function maskGeriaAlert(key) {
    if (!key) return;
    if (!window.geriaPrefs.skipMaskConfirm) {
        if (!window.confirm('Masquer cette alerte pour la session ?')) return;
    }
    window._maskedAlerts.add(key);
    if (typeof analyserPrescription === 'function') analyserPrescription();
}
// ═══════════════════════════════════════════════════════════════════════════
// ALERTES ASSUMÉES — le troisième état, entre « affichée » et « masquée »
// ═══════════════════════════════════════════════════════════════════════════
// Un PIM peut être JUSTIFIÉ chez ce patient-là : phénothiazine de seconde ligne
// après échec d'un atypique, antipsychotique en indication non psychiatrique,
// traitement de fond ancien qu'on ne déprescrit pas. L'application gradue le
// RISQUE — qui, lui, ne diminue pas —, le clinicien connaît la JUSTIFICATION, et
// les deux n'avaient aucun moyen de se rencontrer : la seule action offerte était
// de MASQUER, ce qui emportait la surveillance avec l'alerte.
//
// Une alerte assumée reste AFFICHÉE, garde son plan de suivi et ses examens, mais
// ne réclame plus une action immédiate : son score est plafonné sous la bande
// rouge et elle porte le motif écrit par le prescripteur. C'est l'inverse d'un
// bouton silence — elle devient une décision tracée, que le rapport reprend.
window._justifiedAlerts = window._justifiedAlerts || new Map();

function isAlertJustified(key) {
    return !!(key && window._justifiedAlerts && window._justifiedAlerts.has(key));
}
function justificationMotif(key) {
    const e = window._justifiedAlerts && window._justifiedAlerts.get(key);
    return (e && e.motif) || '';
}
function _closeJustifyModal() {
    const o = document.getElementById('geriaJustifyOverlay');
    if (o && o.remove) o.remove();
    if (document.removeEventListener) document.removeEventListener('keydown', _justifyEsc);
}
function _justifyEsc(e) { if (e.key === 'Escape') _closeJustifyModal(); }

function justifyGeriaAlert(key, titre) {
    if (!key) return;
    _closeJustifyModal();
    const dejaLa = justificationMotif(key);
    const overlay = document.createElement('div');
    overlay.id = 'geriaJustifyOverlay';
    overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:20000;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,.55);padding:16px;';
    const card = document.createElement('div');
    card.style.cssText = 'background:#fff;color:#1e293b;max-width:460px;width:100%;border-radius:14px;box-shadow:0 20px 50px rgba(0,0,0,.3);padding:20px;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;';
    const h = document.createElement('div'); h.style.cssText = 'font-weight:700;font-size:15px;margin-bottom:4px;';
    h.textContent = 'Assumer cette prescription';
    const sub = document.createElement('div'); sub.style.cssText = 'font-size:13px;color:#64748b;margin-bottom:12px;';
    sub.textContent = titre || '';
    const expl = document.createElement('div'); expl.style.cssText = 'font-size:12px;color:#475569;margin-bottom:12px;line-height:1.45;';
    expl.textContent = "L'alerte reste affichée et sa surveillance est maintenue : elle cesse seulement de réclamer une action immédiate. Le motif que vous inscrivez ici figurera dans le rapport.";
    card.appendChild(h); card.appendChild(sub); card.appendChild(expl);
    const lab = document.createElement('label'); lab.textContent = 'Motif (facultatif)';
    lab.style.cssText = 'display:block;font-size:12px;font-weight:600;margin-bottom:4px;color:#334155;';
    const ta = document.createElement('textarea'); ta.rows = 3; ta.value = dejaLa;
    ta.placeholder = "Ex. : seconde ligne après échec de la rispéridone ; antiémétique en soins palliatifs ; traitement de fond ancien, efficace et toléré.";
    ta.style.cssText = 'width:100%;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px;box-sizing:border-box;resize:vertical;';
    card.appendChild(lab); card.appendChild(ta);
    const btns = document.createElement('div'); btns.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:14px;';
    const annul = document.createElement('button'); annul.type = 'button'; annul.textContent = 'Annuler';
    annul.style.cssText = 'padding:8px 14px;border:1px solid #cbd5e1;background:#fff;color:#475569;border-radius:8px;cursor:pointer;font-size:14px;';
    annul.addEventListener('click', _closeJustifyModal);
    const ok = document.createElement('button'); ok.type = 'button'; ok.textContent = 'Assumer';
    ok.style.cssText = 'padding:8px 14px;border:0;background:#0d9488;color:#fff;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600;';
    ok.addEventListener('click', () => {
        window._justifiedAlerts.set(key, { motif: (ta.value || '').trim(), date: new Date().toISOString().slice(0, 10) });
        _closeJustifyModal();
        if (typeof analyserPrescription === 'function') analyserPrescription();
    });
    btns.appendChild(annul); btns.appendChild(ok); card.appendChild(btns);
    overlay.appendChild(card); document.body.appendChild(overlay);
    overlay.addEventListener('click', e => { if (e.target === overlay) _closeJustifyModal(); });
    if (document.addEventListener) document.addEventListener('keydown', _justifyEsc);
    if (ta.focus) ta.focus();
}
function unjustifyGeriaAlert(key) {
    if (!key || !window._justifiedAlerts) return;
    window._justifiedAlerts.delete(key);
    if (typeof analyserPrescription === 'function') analyserPrescription();
}
function resetJustifiedAlerts() {
    if (window._justifiedAlerts) window._justifiedAlerts.clear();
    if (typeof analyserPrescription === 'function') analyserPrescription();
}
// ── Assumer EN MASSE ─────────────────────────────────────────────────────────
// Sur une ordonnance relue en réunion, dix alertes peuvent relever de la même décision
// (« traitement de fond ancien, toléré, décision collégiale ») : les assumer une à une
// obligeait à rouvrir dix fois la même fenêtre et à recopier dix fois le même motif.
//
// Les candidates sont lues dans le DOM RENDU — les boutons « ✓ assumer » que moteur et
// blocs rédigés sur place posent déjà, avec leur clé. Un seul chemin pour les quatre
// familles de clés (`id:`, `rc:`, `tt:`, `gl:`), aucune liste parallèle à maintenir.
// Rien n'est coché d'avance : assumer reste une décision, pas un réglage par défaut.
// Tous les onglets de résultats portent des boutons « ✓ assumer » (règles START de
// l'onglet Initier, recommandations des sociétés savantes, posologies…) : la liste ne
// retenait que quatre onglets, si bien que la barre n'apparaissait en pratique que sous
// « Éviter ». La synthèse reçoit en plus une barre qui couvre TOUS les onglets.
const _ONGLETS_ASSUMABLES = ['alertes-eviter', 'alertes-initier', 'alertes-interact', 'alertes-ansm', 'alertes-auc',
    'alertes-bio', 'alertes-usage', 'alertes-suivi', 'alertes-guidelines', 'alertes-scores'];
const _LIBELLE_ONGLET = { 'alertes-eviter': 'Éviter', 'alertes-initier': 'Initier', 'alertes-interact': 'Interactions',
    'alertes-ansm': 'ANSM', 'alertes-auc': 'AUC', 'alertes-bio': 'Bio', 'alertes-usage': 'Posologies',
    'alertes-suivi': 'Suivi', 'alertes-guidelines': 'Guidelines', 'alertes-scores': 'Scores' };
const _RE_BOUTON_ASSUMER = /justifyGeriaAlert\('((?:[^'\\]|\\.)*)'\s*,\s*'((?:[^'\\]|\\.)*)'\)/;
const _desechapperJs = s => String(s || '').replace(/\\(.)/g, '$1');

function _alertesAssumables(ongletId) {
    const ids = ongletId ? [ongletId] : _ONGLETS_ASSUMABLES;
    const vus = new Set(); const out = [];
    ids.forEach(id => {
        const el = document.getElementById(id);
        if (!el || typeof el.querySelectorAll !== 'function') return;
        el.querySelectorAll('button[onclick*="justifyGeriaAlert("]').forEach(b => {
            const m = String(b.getAttribute('onclick') || '').match(_RE_BOUTON_ASSUMER);
            if (!m) return;
            const cle = _desechapperJs(m[1]);
            if (!cle || vus.has(cle) || isAlertJustified(cle)) return;
            vus.add(cle);
            // Le titre affiché, sans l'icône de gradation.
            out.push({ cle, titre: _desechapperJs(m[2]).replace(/^[^\wÀ-ÿ]+/, '').trim() || cle, onglet: id });
        });
    });
    return out;
}

function justifyGeriaAlertsEnMasse(ongletId) {
    const candidates = _alertesAssumables(ongletId);
    if (!candidates.length) return;
    _closeJustifyModal();
    const overlay = document.createElement('div');
    overlay.id = 'geriaJustifyOverlay';
    overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:20000;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,.55);padding:16px;';
    const card = document.createElement('div');
    card.style.cssText = 'background:#fff;color:#1e293b;max-width:560px;width:100%;max-height:88vh;display:flex;flex-direction:column;border-radius:14px;box-shadow:0 20px 50px rgba(0,0,0,.3);padding:20px;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;';
    const h = document.createElement('div'); h.style.cssText = 'font-weight:700;font-size:15px;margin-bottom:4px;';
    h.textContent = ongletId ? 'Assumer plusieurs alertes' : 'Assumer plusieurs alertes — tous les onglets';
    const expl = document.createElement('div'); expl.style.cssText = 'font-size:12px;color:#475569;margin-bottom:10px;line-height:1.45;';
    expl.textContent = "Cochez les alertes qui relèvent d'une même décision. Elles restent affichées et leur surveillance est maintenue ; le motif commun figurera dans le rapport, une fois pour toutes.";
    card.appendChild(h); card.appendChild(expl);

    const toutes = document.createElement('label');
    toutes.style.cssText = 'display:flex;gap:8px;align-items:center;font-size:12px;font-weight:600;color:#334155;margin-bottom:6px;cursor:pointer;';
    const cbToutes = document.createElement('input'); cbToutes.type = 'checkbox';
    toutes.appendChild(cbToutes); toutes.appendChild(document.createTextNode(`Tout cocher (${candidates.length})`));
    card.appendChild(toutes);

    const liste = document.createElement('div');
    liste.style.cssText = 'overflow:auto;border:1px solid #e2e8f0;border-radius:8px;padding:6px 8px;margin-bottom:10px;flex:1 1 auto;min-height:60px;';
    const cases = candidates.map(c => {
        const l = document.createElement('label');
        l.style.cssText = 'display:flex;gap:8px;align-items:flex-start;font-size:13px;padding:4px 0;cursor:pointer;border-bottom:1px dashed #f1f5f9;';
        const cb = document.createElement('input'); cb.type = 'checkbox'; cb.style.marginTop = '3px';
        const t = document.createElement('span');
        t.textContent = (!ongletId && _LIBELLE_ONGLET[c.onglet] ? '[' + _LIBELLE_ONGLET[c.onglet] + '] ' : '') + c.titre;
        l.appendChild(cb); l.appendChild(t); liste.appendChild(l);
        return { c, cb };
    });
    card.appendChild(liste);

    const lab = document.createElement('label'); lab.textContent = 'Motif commun (facultatif)';
    lab.style.cssText = 'display:block;font-size:12px;font-weight:600;margin-bottom:4px;color:#334155;';
    const ta = document.createElement('textarea'); ta.rows = 2;
    ta.placeholder = 'Ex. : traitement de fond ancien, efficace et toléré — décision collégiale du ' + new Date().toLocaleDateString('fr-FR') + '.';
    ta.style.cssText = 'width:100%;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px;box-sizing:border-box;resize:vertical;';
    card.appendChild(lab); card.appendChild(ta);

    const btns = document.createElement('div'); btns.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:14px;';
    const annul = document.createElement('button'); annul.type = 'button'; annul.textContent = 'Annuler';
    annul.style.cssText = 'padding:8px 14px;border:1px solid #cbd5e1;background:#fff;color:#475569;border-radius:8px;cursor:pointer;font-size:14px;';
    annul.addEventListener('click', _closeJustifyModal);
    const ok = document.createElement('button'); ok.type = 'button';
    ok.style.cssText = 'padding:8px 14px;border:0;background:#0d9488;color:#fff;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600;';
    const majBouton = () => {
        const n = cases.filter(x => x.cb.checked).length;
        ok.textContent = n ? `Assumer la sélection (${n})` : 'Assumer la sélection';
        ok.disabled = !n; ok.style.opacity = n ? '1' : '.5';
        cbToutes.checked = n === cases.length;
    };
    cases.forEach(x => x.cb.addEventListener('change', majBouton));
    cbToutes.addEventListener('change', () => { cases.forEach(x => { x.cb.checked = cbToutes.checked; }); majBouton(); });
    majBouton();
    ok.addEventListener('click', () => {
        const date = new Date().toISOString().slice(0, 10);
        const motif = (ta.value || '').trim();
        cases.filter(x => x.cb.checked).forEach(x => window._justifiedAlerts.set(x.c.cle, { motif, date }));
        _closeJustifyModal();
        if (typeof analyserPrescription === 'function') analyserPrescription();
    });
    btns.appendChild(annul); btns.appendChild(ok); card.appendChild(btns);
    overlay.appendChild(card); document.body.appendChild(overlay);
    overlay.addEventListener('click', e => { if (e.target === overlay) _closeJustifyModal(); });
    if (document.addEventListener) document.addEventListener('keydown', _justifyEsc);
}

// Point d'entrée posé par le code, pas par le HTML : les deux interfaces le reçoivent à
// l'identique, sans rien à synchroniser à la main. Une barre discrète en tête de chaque
// onglet qui compte au moins deux alertes encore assumables. Pas de classe « alert » ni
// de <strong> : ce n'est pas une alerte, elle n'est ni comptée, ni masquable.
function _barreAssumerEnMasse() {
    _ONGLETS_ASSUMABLES.forEach(id => {
        const el = document.getElementById(id);
        if (!el || typeof el.querySelector !== 'function' || typeof el.insertAdjacentHTML !== 'function') return;
        const ancienne = el.querySelector('.geria-assumer-masse');
        if (ancienne && ancienne.remove) ancienne.remove();
        const n = _alertesAssumables(id).length;
        if (n < 2) return;
        el.insertAdjacentHTML('afterbegin', `<div class="geria-assumer-masse no-print" style="display:flex;justify-content:flex-end;margin:0 0 6px 0;">`
            + `<button type="button" onclick="if(typeof justifyGeriaAlertsEnMasse==='function')justifyGeriaAlertsEnMasse('${id}');return false;" `
            + `style="font-size:12px;padding:3px 10px;border:1px solid #0d9488;color:#0d9488;background:#fff;border-radius:999px;cursor:pointer;" `
            + `title="Assumer plusieurs alertes de cet onglet avec un motif commun">✓ Assumer plusieurs… (${n})</button></div>`);
    });
    // Synthèse : une barre pour l'ensemble des onglets.
    const syn = document.getElementById('alertes-synthese');
    if (syn && typeof syn.querySelector === 'function' && typeof syn.insertAdjacentHTML === 'function') {
        const ancienne = syn.querySelector('.geria-assumer-masse');
        if (ancienne && ancienne.remove) ancienne.remove();
        const n = _alertesAssumables(null).length;
        if (n >= 2) syn.insertAdjacentHTML('afterbegin', `<div class="geria-assumer-masse no-print" style="display:flex;justify-content:flex-end;margin:0 0 6px 0;">`
            + `<button type="button" onclick="if(typeof justifyGeriaAlertsEnMasse==='function')justifyGeriaAlertsEnMasse(null);return false;" `
            + `style="font-size:12px;padding:3px 10px;border:1px solid #0d9488;color:#0d9488;background:#fff;border-radius:999px;cursor:pointer;" `
            + `title="Assumer en une fois des alertes de tous les onglets, avec un motif commun">✓ Assumer plusieurs… tous onglets (${n})</button></div>`);
    }
}
window.justifyGeriaAlertsEnMasse = justifyGeriaAlertsEnMasse;
window._barreAssumerEnMasse = _barreAssumerEnMasse;
window._alertesAssumables = _alertesAssumables;

window.isAlertJustified = isAlertJustified;
window.justificationMotif = justificationMotif;
window.justifyGeriaAlert = justifyGeriaAlert;
window.unjustifyGeriaAlert = unjustifyGeriaAlert;
window.resetJustifiedAlerts = resetJustifiedAlerts;

function resetMaskedAlerts() {
    window._maskedAlerts.clear();
    if (typeof analyserPrescription === 'function') analyserPrescription();
}
function filterMaskedAlerts(alertes) {
    if (!alertes || !alertes.length || !window._maskedAlerts.size) return alertes || [];
    return alertes.filter(a => !window._maskedAlerts.has(geriaAlertKey(a)));
}
/**
 * Associe les libellés de cases à cocher restés orphelins à leur input.
 *
 * 73 des 87 <label class="form-check-label"> de l'UI classique n'avaient pas
 * d'attribut « for » : taper le texte ne cochait rien et la seule cible tactile
 * était la case elle-même (20 px), très inconfortable au doigt sur téléphone.
 * Tous les inputs portant déjà un id, l'appariement se fait automatiquement —
 * inutile d'éditer 73 endroits du HTML, et les deux UIs en bénéficient.
 */
function linkOrphanCheckboxLabels(root) {
    (root || document).querySelectorAll('.form-check').forEach(fc => {
        const input = fc.querySelector('input[type="checkbox"], input[type="radio"]');
        const label = fc.querySelector('label.form-check-label');
        if (input && label && input.id && !label.getAttribute('for')) {
            label.setAttribute('for', input.id);
        }
    });
}
window.linkOrphanCheckboxLabels = linkOrphanCheckboxLabels;

document.addEventListener('DOMContentLoaded', initGeriaPrefs);
document.addEventListener('DOMContentLoaded', () => linkOrphanCheckboxLabels());
