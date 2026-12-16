// utils.js - Utilitaires partagés (source unique de vérité)
// Remplace les copies dupliquées dans app_core.js, geria_engine_v2.js, tests.js

// Échappement HTML — prévient les injections XSS dans les interpolations
const escapeHtml = str => {
    if (!str) return "";
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
};

// ─────────────────────────────────────────────────────────────────────────────
// Niveau de risque QT/torsades à partir du champ `qt_risque` (MASTER_DB).
// SOURCE UNIQUE DE VÉRITÉ : la base emploie plusieurs notations héritées pour
// une même catégorie CredibleMeds. Toute lecture du risque QT DOIT passer par
// cette fonction — un simple includes('(KR)') laissait 19 des 33 médicaments à
// risque ÉTABLI invisibles (méthadone, dompéridone, moxifloxacine, pimozide…),
// car ils sont notés « (RE) », « Risque Etabli » ou « CredibleMeds Known Risk ».
//   3 = risque établi/connu (KR, RE, Known Risk)
//   2 = risque possible (PR)
//   1 = risque conditionnel (CR) ou spécial β2-mimétique (SR — sous hypokaliémie)
//   0 = aucun risque répertorié
const QT_LEVEL_ETABLI = 3, QT_LEVEL_POSSIBLE = 2, QT_LEVEL_CONDITIONNEL = 1;
const qtRiskLevel = (qtRisque) => {
    const t = String(qtRisque == null ? '' : qtRisque);
    if (!t) return 0;
    if (/\bKR\b|\(RE\)|Known Risk|Risque [EÉ]tabli/i.test(t)) return QT_LEVEL_ETABLI;
    if (/\(PR\)/.test(t)) return QT_LEVEL_POSSIBLE;
    if (/\(CR\)|\(SR\)/.test(t)) return QT_LEVEL_CONDITIONNEL;
    return 0;
};

// Nettoyeur universel (enlève accents, espaces, majuscules) avec cache LRU
const sanitizeText = (() => {
    const _cache = new Map();
    const MAX_CACHE = 5000;
    return str => {
        if (!str) return "";
        const k = String(str);
        let v = _cache.get(k);
        if (v !== undefined) return v;
        v = k.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
        if (_cache.size >= MAX_CACHE) {
            // Supprimer les 1000 plus anciennes entrées au lieu de tout vider
            const it = _cache.keys();
            for (let i = 0; i < 1000; i++) _cache.delete(it.next().value);
        }
        _cache.set(k, v);
        return v;
    };
})();

// Accès DOM : lecture de valeur numérique, texte, checkbox
// getVal : convention héritée — retourne 0 si champ vide/absent. Utilisée pour
// les calculs (DFG, scores) où 0 est un absent acceptable et où la prop. NaN
// casserait la chaîne arithmétique (DFG affiché "NaN", etc.).
const getVal = id => {
    let el = document.getElementById(id);
    if (!el || !el.value) return 0;
    let v = parseFloat(el.value.replace(',', '.'));
    return isNaN(v) ? 0 : v;
};
// getBioVal : version safe pour les valeurs biologiques — retourne NaN si vide.
// Toute comparaison avec NaN renvoyant false, on garantit STRUCTURELLEMENT
// l'absence de faux positif si un futur seuil bas est écrit sans le pattern
// défensif "val > 0 &&" (ex. `if (bioValues['BIO_xxx'] < 30)`).
const getBioVal = id => {
    const el = document.getElementById(id);
    if (!el || el.value == null || String(el.value).trim() === '') return NaN;
    const v = parseFloat(String(el.value).replace(',', '.'));
    return Number.isFinite(v) ? v : NaN;
};
// ---------------------------------------------------------------------------
// VOIE LOCALE — source unique de vérité
// ---------------------------------------------------------------------------
// Une molécule administrée par voie inhalée, topique, oculaire ou nasale n'expose
// pas l'organisme comme la même molécule par voie systémique. Deux conséquences
// dans cette application :
//   - elle ne doit pas alimenter les SCORES CUMULÉS (charge anticholinergique) ;
//   - elle ne doit pas satisfaire les règles de toxicité SYSTÉMIQUE.
// Cas concret : les LAMA inhalés (tiotropium, uméclidinium, glycopyrronium,
// ipratropium) portent un ACB de 2 à 3 en base, ce qui est vrai de la molécule
// mais pas de son exposition réelle — la biodisponibilité systémique du tiotropium
// inhalé est de l'ordre de 2 à 3 %. Les compter dans la charge anticholinergique
// cumulée faisait franchir le seuil de risque cognitif à un patient dont toute la
// charge venait d'un bronchodilatateur.
// Le marqueur « VOIE TOPIQUE » est ajouté au libellé de classe par app_analysis.js
// quand l'utilisateur précise la voie d'un AINS.
const VOIE_LOCALE_RE = /inhal|voie topique|topique|cutan|percutan|ophtalm|collyre|nasal|intraarticulaire|\bICS\b|\bLAMA\b|\bSAMA\b/i;
const estVoieLocale = classe => VOIE_LOCALE_RE.test(String(classe || ''));

const getStr = id => { let el = document.getElementById(id); return el ? el.value : ""; };
const isChecked = id => { let el = document.getElementById(id); return el ? el.checked : false; };

// Affiche/cache un conteneur de sous-options en fonction de l'état d'une checkbox parente.
// Utilisé par la rubrique « Troubles cognitifs & neuropsychocomportementaux » (SFGG 2024).
window.toggleCascade = function(parentId, containerId) {
    const parent = document.getElementById(parentId);
    const container = document.getElementById(containerId);
    if (!parent || !container) return;
    container.style.display = parent.checked ? '' : 'none';
};

// ═══════════════════════════════════════════════════════════════════════════
// NORMES BIOLOGIQUES — seuils de SIGNALEMENT, pas intervalles de référence
// ═══════════════════════════════════════════════════════════════════════════
// `_bioStatusBadge` ne connaissait que six paramètres et affichait un badge VERT
// « OK » pour tous les autres : une GGT à 138 UI/L, une albumine à 34 g/L et une
// CRP à 10 mg/L ressortaient comme normales. Un vert par défaut est pire que pas
// de badge du tout — il affirme une normalité que rien n'a vérifiée.
//
// Ces bornes servent à DÉCIDER DE SIGNALER, pas à rendre un compte-rendu : les
// intervalles de référence varient d'un laboratoire à l'autre (technique, calibrant)
// et ceux du laboratoire prévalent toujours. Elles sont volontairement absentes là
// où aucun seuil unique n'a de sens : INR (dépend de l'indication), troponine
// (dépend du réactif), NT-proBNP (dépend de l'âge — traité par SYND_029), bilan
// lipidique (cible fonction du risque cardiovasculaire).
// `f` / `h` : bornes propres à la femme / à l'homme quand elles diffèrent.
const BIO_NORMES = {
    BIO_001: { bas: 3.5,  haut: 5.0 },                                   // Kaliémie mmol/L
    BIO_002: { bas: 135,  haut: 145 },                                   // Natrémie mmol/L
    BIO_003: { f: { bas: 45, haut: 90 }, h: { bas: 60, haut: 110 } },    // Créatininémie µmol/L
    BIO_004: { bas: 60 },                                                // DFG ml/min — < 60 = stade 3 KDIGO
    BIO_005: { bas: 2.20, haut: 2.60 },                                  // Calcémie mmol/L
    BIO_006: { bas: 0.70, haut: 1.05 },                                  // Magnésémie mmol/L
    BIO_007: { bas: 2.5,  haut: 8.0 },                                   // Urée mmol/L
    BIO_008: { f: { bas: 150, haut: 360 }, h: { bas: 200, haut: 420 } }, // Uricémie µmol/L
    BIO_009: { f: { bas: 12, haut: 16.5 }, h: { bas: 13, haut: 18 } },   // Hémoglobine g/dL — seuils OMS
    BIO_010: { bas: 150,  haut: 400 },                                   // Plaquettes G/L
    BIO_011: { bas: 4,    haut: 10 },                                    // Leucocytes G/L
    BIO_012: { bas: 1.5,  haut: 7 },
    BIO_051: { haut: 0.5 },                                              // PNE G/L — éosinophilie > 0,5 (ICOG-EO, Valent 2012)                                     // PNN G/L
    BIO_013: { haut: 45 },                                               // ASAT UI/L
    BIO_014: { haut: 35 },                                               // ALAT UI/L
    BIO_015: { f: { haut: 40 }, h: { haut: 60 } },                       // GGT UI/L
    BIO_016: { bas: 40,   haut: 130 },                                   // PAL UI/L
    BIO_017: { haut: 21 },                                               // Bilirubine totale µmol/L
    BIO_018: { f: { haut: 145 }, h: { haut: 170 } },                     // CPK UI/L
    BIO_019: { bas: 0.4,  haut: 4.5 },                                   // TSH mUI/L
    // Ferritine µg/L (= ng/mL) — borne basse INCLUSE à 30 dans les deux sexes : ASH 2026,
    // recommandation 2 (adulte hors grossesse, ≤ 30 au lieu de ≤ 15). Voir carenceMartiale().
    BIO_020: { f: { bas: 30, basInclus: true, haut: 150 }, h: { bas: 30, basInclus: true, haut: 300 } },
    BIO_021: { bas: 148 },                                               // Vitamine B12 pmol/L
    BIO_022: { bas: 7 },                                                 // Vitamine B9 nmol/L
    BIO_023: { bas: 30 },                                                // Vitamine D ng/mL
    BIO_024: { haut: 5 },                                                // CRP mg/L
    BIO_025: { bas: 3.9,  haut: 6.0 },                                   // Glycémie à jeun mmol/L
    BIO_026: { haut: 8.0 },                                              // HbA1c % — cible assouplie chez l'âgé
    BIO_029: { bas: 0.4,  haut: 0.8 },                                   // Lithiémie mEq/L — cible gériatrique
    BIO_031: { f: { haut: 470 }, h: { haut: 450 } },                     // QTc ms
    BIO_032: { haut: 0.5 },                                              // Procalcitonine ng/mL
    BIO_033: { haut: 500 },                                              // D-dimères µg/L FEU
    BIO_035: { bas: 35,   haut: 50 },                                    // Albumine sérique g/L
    BIO_036: { haut: 60 },                                               // Lipasémie UI/L
    BIO_037: { haut: 2.0 },                                              // Lactatémie mmol/L
    BIO_038: { bas: 25,   haut: 100 },                                   // Réticulocytes ×10⁹/L
    BIO_039: { bas: 80,   haut: 100 },                                   // VGM fL
    BIO_040: { bas: 70 },                                                // TP %
    BIO_041: { bas: 98,   haut: 107 },                                   // Chlorémie mmol/L
    BIO_042: { bas: 275,  haut: 295 },                                   // Osmolalité mOsm/kg
    BIO_043: { bas: 0.20 },                                              // Préalbumine g/L
    BIO_044: { bas: 0.5,  haut: 0.9 },                                   // Digoxinémie ng/mL — cible gériatrique
    BIO_045: { bas: 0.8,  haut: 1.2 },                                   // TCA ratio
    BIO_046: { haut: 30 },                                               // Albuminurie mg/24h
    BIO_047: { bas: 20 },                                                // CST % — seuil de carence martiale (ESC 2026)
    BIO_048: { bas: 0.80, haut: 1.45 }                                   // Phosphatémie mmol/L (adulte)
};

/**
 * Statut d'une valeur biologique vis-à-vis des bornes de signalement.
 * @returns null si aucune borne connue OU valeur dans les bornes ;
 *          sinon { sens: 'bas'|'haut', borne: number }.
 * `sexe` accepte 'F' / 'M' ; toute autre valeur retombe sur les bornes féminines,
 * plus basses, donc plus sensibles — on préfère signaler à tort que taire.
 */
const bioAnormal = (bioId, val, sexe) => {
    const v = parseFloat(val);
    if (!isFinite(v) || v <= 0) return null;
    let n = BIO_NORMES[bioId];
    if (!n) return null;
    if (n.f || n.h) n = (String(sexe).toUpperCase() === 'M') ? n.h : n.f;
    if (!n) return null;
    if (typeof n.bas === 'number' && (n.basInclus ? v <= n.bas : v < n.bas)) return { sens: 'bas', borne: n.bas };
    if (typeof n.haut === 'number' && v > n.haut) return { sens: 'haut', borne: n.haut };
    return null;
};

// ═══════════════════════════════════════════════════════════════════════════
// CARENCE MARTIALE — critères ASH 2026, point de passage unique
// ═══════════════════════════════════════════════════════════════════════════
// Source : American Society of Hematology 2026 guidelines for diagnosis of iron
// deficiency — Powers JM et al., Blood Adv 2026;10(21):7353,
// doi:10.1182/bloodadvances.2025015950. Recommandations CONDITIONNELLES, preuve faible
// (reco 2) ou très faible (reco 5). Lues au texte intégral (PDF transmis par Julien).
//   - Reco 2, adulte sans inflammation : ferritine ≤ 30 ng/mL (au lieu de ≤ 15) ;
//     ≤ 50 ng/mL en cas de signes ou de facteur de risque persistant (tableau 1 :
//     IPP ou antiacide au long cours, gastrite / ulcère, RGO, saignement, cancer
//     digestif, syndrome des jambes sans repos…).
//   - Reco 5, anémie inflammatoire (IRC, insuffisance cardiaque, cancer, MICI,
//     rhumatisme inflammatoire, infection) : carence envisageable si CST < 20 %
//     (prélevé à jeun) OU ferritine < 100 ng/mL.
//   - Aucun seuil propre au sujet âgé dans le texte.
// Le contexte (inflammation, facteur de risque) est DÉCLARÉ par l'appelant : la fonction
// ne devine rien. Une valeur non dosée ne vaut ni carence ni normalité. `critere` est
// écrit sans chevron : il entre dans des titres, dont il casserait la clé de masquage.
const ASH_FER_2026 = "ASH 2026 (American Society of Hematology 2026 guidelines for diagnosis of iron deficiency — Powers JM et al., Blood Adv 2026;10(21):7353, doi:10.1182/bloodadvances.2025015950 ; recommandations conditionnelles, niveau de preuve faible)";
const carenceMartiale = ({ fer, cst, inflammation, facteurRisque } = {}) => {
    const f = parseFloat(fer), c = parseFloat(cst);
    const ferD = isFinite(f) && f > 0, cstD = isFinite(c) && c > 0;
    if (inflammation) {
        const parCst = cstD && c < 20, parFer = ferD && f < 100;
        const criteres = [];
        if (parFer) criteres.push(`ferritine ${f} µg/L, seuil 100`);
        if (parCst) criteres.push(`CST ${c} %, seuil 20 %`);
        return { retenue: parCst || parFer, contexte: 'inflammation', seuil: 100,
            critere: criteres.join(' ; '), evaluable: ferD || cstD };
    }
    const seuil = facteurRisque ? 50 : 30;
    return { retenue: ferD && f <= seuil, contexte: facteurRisque ? 'facteur_risque' : 'standard', seuil,
        critere: ferD ? `ferritine ${f} µg/L, seuil ${seuil}` : '', evaluable: ferD };
};

// ═══════════════════════════════════════════════════════════════════════════
// PATHOLOGIES OMBRELLES — présentes pour les règles, invisibles à l'affichage
// ═══════════════════════════════════════════════════════════════════════════
// La cascade « Troubles cognitifs » impose de cocher le parent (« Syndrome
// démentiel ») pour révéler le type. Les deux cases alimentent `activeComorbs`,
// si bien que cocher « Maladie d'Alzheimer » faisait apparaître DEUX comorbidités :
// « Syndrome Démentiel (Générique) » et « Maladie d'Alzheimer ».
//
// L'ombrelle ne peut pas être supprimée de l'analyse : huit règles gériatriques
// la citent, et surtout la démence VASCULAIRE (PAT_041) comme la démence MIXTE
// (PAT_042) ne figurent dans aucune de leurs listes — sans le générique, ces deux
// patients perdraient toutes les règles de la démence. Elle est donc conservée
// pour le raisonnement et retirée du seul AFFICHAGE, dès qu'un type plus précis
// est déclaré : c'est le type qui informe le lecteur, le générique ne dit rien
// de plus. Même principe que le diabète non précisé, masqué du sélecteur.
const PATHO_OMBRELLES = {
    PAT_010: ['PAT_011', 'PAT_012', 'PAT_013', 'PAT_014', 'PAT_041', 'PAT_042']
};
// « (Générique) » distingue l'ombrelle de ses sous-types DANS LE SÉLECTEUR. Servi au
// lecteur — pastille, titre d'alerte, synthèse, rapport, infobulle du tableau de suivi —
// c'est un mot de nomenclature interne qui n'apprend rien. Un seul point de passage, sans
// quoi la mention ressort par le chemin qu'on a oublié de corriger : elle l'a fait deux fois.
// Une clé passée dans un `onclick="…maskGeriaAlert('CLÉ')…"` traverse DEUX analyseurs :
// le navigateur décode d'abord les entités HTML, puis JavaScript lit le résultat. Échapper
// l'apostrophe en `&#39;` — le réflexe HTML — la redonne donc TELLE QUELLE à JavaScript,
// qui y voit la fin de sa chaîne : le handler est syntaxiquement cassé et le clic ne fait
// rien, en silence. 31 boutons du panel étaient inertes pour cette raison, tous portant un
// libellé à apostrophe (« Inhibiteur de l'Acétylcholinestérase », « Diurétiques de l'anse »,
// « Arrêt ou réduction brutale de l'antipsychotique de fond »).
// L'échappement doit donc être celui de JAVASCRIPT (`\'`), qui survit au décodage HTML ;
// seuls le guillemet double et le chevron relèvent de l'échappement HTML.
const cleAttributJs = (cle) => String(cle || '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');

// Liste d'imputabilite d'un syndrome (« A, B (precision, detail), C/D ») -> termes
// cherches dans l'ordonnance. Les virgules et barres A L'INTERIEUR d'une parenthese
// ne separent rien : « Sulfonylurees (Glibenclamide, Gliclazide) » coupe a la virgule
// donnait « Sulfonylurees (Glibenclamide », qui ne designait aucun medicament.
const termesImputabilite = (liste) => {
    const out = []; let prof = 0, cur = '';
    for (const ch of String(liste || '')) {
        if (ch === '(') prof++;
        if (ch === ')') prof = Math.max(0, prof - 1);
        if ((ch === ',' || ch === '/') && prof === 0) { out.push(cur); cur = ''; } else cur += ch;
    }
    out.push(cur);
    return out.map(x => x.replace(/\s*\([^)]*\)/g, '').trim()).filter(Boolean);
};

const nomPathoAffiche = (nom) => String(nom || '').replace(/\s*\((?:Générique|Generique)\)\s*$/i, '').trim();

const comorbsAffichables = (liste) => {
    if (!Array.isArray(liste) || liste.length < 2) return liste || [];
    const presents = new Set(liste);
    const masquer = new Set();
    for (const ombrelle in PATHO_OMBRELLES) {
        if (!presents.has(ombrelle)) continue;
        if (PATHO_OMBRELLES[ombrelle].some(sub => presents.has(sub))) masquer.add(ombrelle);
    }
    return masquer.size ? liste.filter(c => !masquer.has(c)) : liste;
};

// ── Date du bilan biologique ────────────────────────────────────────────────
// Les valeurs saisies n'avaient aucune date : un rapport lu par un tiers — confrère,
// pharmacien, IDE — voyait « créatinine 126 µmol/L » sans savoir si le prélèvement
// datait de la veille ou du trimestre précédent. Or c'est ce qui décide s'il faut agir
// sur le chiffre ou le refaire d'abord.
//
// Point de passage unique, pour que l'écran et le PDF disent exactement la même chose.
// L'ANCIENNETÉ est calculée et affichée telle quelle, sans verdict : « il y a 3 mois »
// est un fait, « bilan trop ancien » serait un seuil que rien ne fixe — il dépend du
// paramètre (une kaliémie sous diurétique ne vieillit pas comme une TSH) et de la
// question posée. On donne au lecteur de quoi trancher, on ne tranche pas pour lui.
// Rend `null` si la saisie est vide ou invalide : l'absence de date reste l'absence de
// date, elle ne devient pas « aujourd'hui ».
const bilanBioDate = (valeur, aujourdhui) => {
    const s = String(valeur || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const d = new Date(s + 'T12:00:00');
    if (isNaN(d.getTime())) return null;
    const ref = aujourdhui ? new Date(aujourdhui) : new Date();
    ref.setHours(12, 0, 0, 0);
    const jours = Math.round((ref.getTime() - d.getTime()) / 86400000);
    const [a, m, j] = s.split('-');
    const libelle = `${j}/${m}/${a}`;
    // Une date POSTÉRIEURE au jour de l'analyse est une faute de saisie, pas un bilan
    // à venir : on le dit plutôt que d'afficher « il y a -12 jours ».
    let anciennete;
    if (jours < 0) anciennete = 'date postérieure au jour de l\'analyse, à vérifier';
    else if (jours === 0) anciennete = "aujourd'hui";
    else if (jours === 1) anciennete = 'hier';
    else if (jours < 31) anciennete = `il y a ${jours} jours`;
    else if (jours < 365) { const mo = Math.round(jours / 30.44); anciennete = `il y a ${mo} mois`; }
    else {
        let an = Math.floor(jours / 365.25);
        let reste = Math.round((jours - an * 365.25) / 30.44);
        // L'arrondi du reste peut atteindre 12 (730 jours donnaient « 1 an et 12 mois ») :
        // on reporte alors sur l'année.
        if (reste >= 12) { an += 1; reste = 0; }
        anciennete = reste >= 1 ? `il y a ${an} an${an > 1 ? 's' : ''} et ${reste} mois`
                                : `il y a ${an} an${an > 1 ? 's' : ''}`;
    }
    return { iso: s, libelle, jours, anciennete, futur: jours < 0 };
};

// ── Une case a cocher DECLARE une pathologie ────────────────────────────────
// Table unique, lue dans les DEUX sens :
//   • `_buildPatientContext` (app_analysis.js) l'emploie pour injecter le PAT_xxx
//     dans activeComorbs quand la case est cochee — un fait clinique ne doit pas
//     dependre du chemin de saisie ;
//   • `removeComorb` (app_ui.js) l'INVERSE pour decocher la case quand on retire
//     la pastille. Sans cela la comorbidite etait repoussee a l'analyse suivante :
//     l'ecran n'affichait plus rien, l'analyse la comptait toujours.
// Plusieurs cases peuvent declarer la MEME pathologie (chkStent et chkScaAigu pour
// le syndrome coronarien) : le retrait les decoche toutes, sans quoi l'une d'elles
// la ferait revenir seule.
// ── Dispositifs implantés ────────────────────────────────────────────────────────
// Déclarés par case à cocher (section « Habitudes de vie & État général »). Ce ne sont pas
// des pathologies : ils ne vont pas dans activeComorbs. Table unique des LIBELLÉS
// (synthèse, export texte, PDF) ; les contextes sont écrits en clair dans
// app_analysis.js, où l'audit d'atteignabilité les lit.
const DISPOSITIFS = [
    { id: 'chkSAD', libelle: 'sonde urinaire à demeure' },
    { id: 'chkPTH', libelle: 'prothèse totale de hanche' },
    { id: 'chkPTG', libelle: 'prothèse totale de genou' },
    { id: 'chkPTE', libelle: "prothèse totale d'épaule" }
];
const dispositifsDeclares = () => DISPOSITIFS.filter(d => {
    const el = (typeof document !== 'undefined') ? document.getElementById(d.id) : null;
    return !!(el && el.checked);
});

// ── Douleur ──────────────────────────────────────────────────────────────────────
// Le statut est une DÉCLARATION du clinicien (non évaluée / absente / contrôlée / non
// contrôlée) ; les scores la documentent mais ne la remplacent pas : un Algoplus ≥ 2 dit
// « douleur probable » (Rat, Eur J Pain 2011), pas « douleur non contrôlée sous ce
// traitement ». Point de passage unique pour la synthèse, l'export texte et le PDF.
const DOULEUR_LIBELLES = { absente: 'absente', controlee: 'présente, contrôlée', non_controlee: 'non contrôlée' };
function douleurDeclaree() {
    if (typeof document === 'undefined') return null;
    const v = id => { const e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; };
    const statut = v('douleurStatut'), en = v('douleurEN'), algo = v('douleurAlgoplus');
    const scores = [];
    if (en !== '' && !isNaN(parseFloat(en))) scores.push('EN/EVA ' + parseFloat(en) + '/10');
    if (algo !== '' && !isNaN(parseFloat(algo))) scores.push('Algoplus ' + parseFloat(algo) + '/5');
    const libelle = DOULEUR_LIBELLES[statut] || (scores.length ? 'statut non renseigné' : 'non évaluée');
    return { statut, libelle, scores, texte: 'Douleur : ' + libelle + (scores.length ? ' (' + scores.join(', ') + ')' : '') };
}

// ── Doses équivalentes des sédatifs (dépression respiratoire) ─────────────────────
// Calculées depuis la dose saisie dans la fenêtre de précision (mg/j ; µg/h pour un patch
// de fentanyl). Ce sont des REPÈRES de risque, jamais des tables de rotation d'opioïdes.
//   Opioïdes — équivalent morphine orale (mg/j), CDC 2022 (MMWR Recomm Rep 71(RR-3)) ;
//   la buprénorphine n'y figure pas : elle est dite « sans équivalent retenu ».
//   Benzodiazépines — dose équivalente à 10 mg de diazépam, table d'Ashton (2007) ; les
//   hypnotiques Z sont écartés, les sources divergent (Ashton contre NHS Scotland).
const MME_FACTEURS = { morphine: 1, codeine: 0.15, tramadol: 0.2, oxycodone: 1.5, hydromorphone: 5, tapentadol: 0.4, methadone: 4.7 };
const MME_FENTANYL_PATCH = 2.4;            // µg/h → mg/j d'équivalent morphine (CDC 2022)
const DIAZEPAM_10MG = { diazepam: 10, alprazolam: 0.5, bromazepam: 5, clonazepam: 0.5, lorazepam: 1, oxazepam: 20 };
// Seuils de dose « élevée » pour l'association gabapentinoïde + opioïde :
//   ≥ 50 mg/j d'équivalent morphine (CDC 2022 : réévaluer avant de franchir 50) ;
//   gabapentine ≥ 900 mg/j (Gomes, PLoS Med 2017 : aOR 1,56-1,58 au-delà, NS en dessous) ;
//   prégabaline > 300 mg/j (Gomes, Ann Intern Med 2018 : aOR 2,51 à forte dose — seuil relu
//   sur résumé). Repères de risque, pas des contre-indications.
const SEUIL_MME_ELEVE = 50, SEUIL_GABAPENTINE_ELEVE = 900, SEUIL_PREGABALINE_ELEVE = 300;
// Benzodiazépine + opioïde : > 20 mg/j d'équivalent diazépam (Park, BMJ 2015, tableau 3 :
// HR 2,34 à 20-30 mg/j, 1,69 à 10-20 mg/j, par rapport à ≤ 10 mg/j).
const SEUIL_DIAZEPAM_ELEVE = 20;
function dosesSedatives(meds) {
    const out = { mme: { total: 0, detail: [], inconnus: [], sansEquivalent: [] }, diazepam: { total: 0, detail: [], inconnus: [] }, gaba: [] };
    const fam = m => (typeof medPrecisionFamily === 'function') ? medPrecisionFamily(m.classe, m.dci) : null;
    (meds || []).forEach(m => {
        const d = sanitizeText(m.dci), p = m.precisions || {};
        const f = fam(m);
        if (f === 'opioide') {
            if (d === 'fentanyl') {
                if (Number(p.dose_patch) > 0) { const v = Number(p.dose_patch) * MME_FENTANYL_PATCH; out.mme.total += v; out.mme.detail.push({ dci: m.dci, dose: p.dose_patch + ' µg/h', equiv: Math.round(v) }); }
                else out.mme.inconnus.push(m.dci);
            } else if (MME_FACTEURS[d] != null) {
                if (Number(p.dose) > 0) { const v = Number(p.dose) * MME_FACTEURS[d]; out.mme.total += v; out.mme.detail.push({ dci: m.dci, dose: p.dose + ' mg/j', equiv: Math.round(v) }); }
                else out.mme.inconnus.push(m.dci);
            } else out.mme.sansEquivalent.push(m.dci);
        }
        if (DIAZEPAM_10MG[d] != null) {
            if (Number(p.dose) > 0) { const v = Number(p.dose) * 10 / DIAZEPAM_10MG[d]; out.diazepam.total += v; out.diazepam.detail.push({ dci: m.dci, dose: p.dose + ' mg/j', equiv: Math.round(v * 10) / 10 }); }
            else out.diazepam.inconnus.push(m.dci);
        }
        if (d === 'gabapentine' || d === 'pregabaline') {
            const dose = Number(p.dose) > 0 ? Number(p.dose) : null;
            const seuil = d === 'gabapentine' ? SEUIL_GABAPENTINE_ELEVE : SEUIL_PREGABALINE_ELEVE;
            out.gaba.push({ dci: m.dci, dose, elevee: dose != null && (d === 'gabapentine' ? dose >= seuil : dose > seuil), seuil });
        }
    });
    out.mme.total = Math.round(out.mme.total);
    out.diazepam.total = Math.round(out.diazepam.total * 10) / 10;
    return out;
}

// Deux cases cliniques ne décrivent pas le patient mais UN médicament : la dose d'aspirine
// et le schéma d'insuline. Les poser dans la liste des paramètres cliniques obligeait à les
// chercher loin de la ligne qu'elles qualifient ; elles sont donc demandées dans la fenêtre
// de précision, à l'ajout du médicament. Un fait, deux chemins de saisie, le même état : la
// précision vaut la case (et la coche, pour que l'écran le montre).
const _INSULINE_BASALE = /^insuline(degludec|detemir|glargine)$/;
const CASE_PRECISION = {
    chkAspirineForte: {
        med: m => sanitizeText(m.dci) === 'acideacetylsalicylique',
        vrai: (p) => Number(p.dose) > 100
    },
    chkInsulineSlidingScale: {
        med: m => /^insuline/.test(sanitizeText(m.dci)) && !_INSULINE_BASALE.test(sanitizeText(m.dci)),
        // « Seule » : une insuline basale prescrite à côté dément le schéma déclaré.
        vrai: (p, meds) => p.schema_insuline === 'sliding' && !(meds || []).some(x => _INSULINE_BASALE.test(sanitizeText(x.dci)))
    }
};
function caseParPrecision(chkId, meds) {
    const c = CASE_PRECISION[chkId];
    return !!c && (meds || []).some(m => c.med(m) && m.precisions && c.vrai(m.precisions, meds));
}

const CASE_PATHOLOGIE = {
        'chkAvc': 'PAT_008', 'chkAtcdUlcere': 'PAT_021', 'chkDialyse': 'PAT_029',
        'chkPalliatif': 'PAT_030', 'chkDepression': 'PAT_032', 'chkGlaucome': 'PAT_033',
        'chkFoie': 'PAT_034', 'chkBrady': 'PAT_035', 'chkTvp': 'PAT_036',
        'chkStent': 'PAT_004', 'chkScaAigu': 'PAT_004', 'chkHtaNonControlee': 'PAT_005',
        'chkIncontinence': 'PAT_039', 'chkDysphagie': 'PAT_038',
        'chkLewy': 'PAT_012',
        // Troubles cognitifs & neuropsychocomportementaux (SFGG 2024 SPC)
        'chkDemence': 'PAT_010',
        'demTypeMA': 'PAT_011', 'demTypeDP': 'PAT_014', 'demTypeDLFT': 'PAT_013',
        'demTypeVasc': 'PAT_041', 'demTypeMixte': 'PAT_042',
        'chkMci': 'PAT_043',
        'chkAnxieteTAG': 'PAT_044',
        'chkPsychoseTardive': 'PAT_045',
        'chkBipolaire': 'PAT_046',
        'chkCatatonie': 'PAT_047',
        'chkDelirium': 'PAT_048',
        'chkInsomnie': 'PAT_049',
        'chkTcsp': 'PAT_050',
        'chkSjsr': 'PAT_051',
        'chkSaos': 'PAT_052',
        // Maladie psychiatrique primaire CHRONIQUE (antérieure à 65 ans) — Bloc 1
        'chkSchizoChronique': 'PAT_055',
        'chkSchizoAffectif': 'PAT_056',
        'chkTroubleDelirant': 'PAT_057',
        'chkBipolaireI': 'PAT_058',
        'chkBipolaireII': 'PAT_059',
        'chkDepressionRecurrente': 'PAT_060',
        'chkDysthymie': 'PAT_061',
        'chkTOC': 'PAT_062',
        'chkTroublePanique': 'PAT_063',
        'chkTAGChronique': 'PAT_064',
        'chkESPT': 'PAT_065',
        'chkTroublePersonnalite': 'PAT_066',
        'chkUsageAlcool': 'PAT_067',
        'chkUsageSubstances': 'PAT_068',
        'chkTSADI': 'PAT_069'
    };

// ── Dopathérapie : une ligne « Lévodopa », plusieurs médicaments ─────────────────
// La lévodopa ne se prescrit jamais seule : elle est associée à un inhibiteur de la
// dopa-décarboxylase (bensérazide — Modopar ; carbidopa — Sinemet), parfois à un
// inhibiteur de la COMT (entacapone — Stalevo, Lecigon). Saisie seule, elle faisait
// disparaître de l'analyse tout ce que portent ses partenaires : dans la base, c'est la
// fiche CARBIDOPA qui porte la contre-indication absolue avec les IMAO non sélectifs
// (linézolide compris) et l'antagonisme des neuroleptiques, et la fiche ENTACAPONE la
// sienne. `partenaires` liste les DCI telles qu'elles existent dans MASTER_DB. La fiche
// bensérazide ne porte que ce que le RCP Modopar lui attribue (CI IMAO) : les
// interactions fer et B6 sont celles de la lévodopa/carbidopa, pas les siennes.
const DOPA_ASSOCIATIONS = {
    benserazide:              { libelle: '+ bensérazide (Modopar)',                    court: '+ bensérazide',            ddc: 'benserazide', partenaires: ['Benserazide'] },
    carbidopa:                { libelle: '+ carbidopa (Sinemet)',                      court: '+ carbidopa',              ddc: 'carbidopa',   partenaires: ['Carbidopa'] },
    carbidopa_entacapone:     { libelle: '+ carbidopa + entacapone (Stalevo)',         court: '+ carbidopa + entacapone', ddc: 'carbidopa',   partenaires: ['Carbidopa', 'Entacapone'], icomt: true },
    gel_carbidopa:            { libelle: 'gel intestinal + carbidopa (Duodopa)',       court: 'gel intestinal',           ddc: 'carbidopa',   partenaires: ['Carbidopa'], continu: true },
    gel_carbidopa_entacapone: { libelle: 'gel intestinal + carbidopa + entacapone (Lecigon)', court: 'gel + entacapone',  ddc: 'carbidopa',   partenaires: ['Carbidopa', 'Entacapone'], icomt: true, continu: true },
    sc_foslevodopa:           { libelle: 'foslévodopa + foscarbidopa sous-cutanée (Vyalev)',  court: 'SC continue',       ddc: 'carbidopa',   partenaires: ['Carbidopa'], continu: true }
};
// Composition DÉCLARÉE d'une ligne d'ordonnance : la DCI saisie, puis ses partenaires.
const associationDopa = (med) => {
    const v = med && med.precisions && med.precisions.association_dopa;
    return (v && DOPA_ASSOCIATIONS[v]) || null;
};

// ── Interactions pharmacocinétiques chiffrées (ddi_pk.js) ──────────────────────
// Appariement EXACT par DCI, jamais par sous-chaîne : l'ancienne lecture de
// ddi_merged_V2.js testait `dci.includes(nomAnglais)`, si bien que « citalopram »
// prêtait ses chiffres à l'escitalopram. Clé : substrat|interacteur, ou
// substrat|ctx:tabac pour un interacteur qui est un contexte clinique.
let _PK_INDEX = null;
const pkIndex = () => {
    if (_PK_INDEX) return _PK_INDEX;
    _PK_INDEX = new Map();
    if (typeof DDI_PK_DB === 'undefined' || !Array.isArray(DDI_PK_DB)) return _PK_INDEX;
    DDI_PK_DB.forEach(e => {
        const k = sanitizeText(e.s) + '|' + (e.i ? sanitizeText(e.i) : 'ctx:' + e.ctx);
        if (!_PK_INDEX.has(k)) _PK_INDEX.set(k, []);
        _PK_INDEX.get(k).push(e);
    });
    return _PK_INDEX;
};
const pkLignes = (substratDci, interacteurDci) =>
    pkIndex().get(sanitizeText(substratDci) + '|' + (String(interacteurDci).startsWith('ctx:') ? interacteurDci : sanitizeText(interacteurDci))) || [];
// ×2,5 · ×0,25 · ×12 — l'ordre de grandeur, pas une fausse précision.
const pkRatio = (x) => {
    const v = Number(x);
    return '×' + (v >= 10 ? String(Math.round(v)) : String(Math.round(v * 100) / 100)).replace('.', ',');
};
// Bandes FDA 2020 (Clinical Drug Interaction Studies), celles de l'extraction DDI-Predictor.
const pkAmpleur = (auc) => {
    const m = auc >= 1 ? auc : 1 / auc;
    return m >= 5 ? 'forte' : m >= 2 ? 'moderee' : m >= 1.25 ? 'faible' : 'nulle';
};
