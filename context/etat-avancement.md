# État d'avancement — GeriaAssist

*Dernière mise à jour : 31/12/2026 — **version 8.68** (sevrage des benzodiazépines, HAS 2015),
`BUILD_ID` `20261231-sevrage-bzd-has2015`, cache `geriaassist-v227`.*

> **Reprise après plantage** : lire ce fichier en entier, puis `decisions.md` et
> `pieges.md`. Vérifier l'état réel avec `git log --oneline -5` et `git status` : tout ce
> qui est décrit ici comme livré est commité et poussé sur `main`. S'il y a des fichiers
> modifiés non commités, ils appartiennent au chantier « En cours » ci-dessous.

---

## 1. Le projet en une page

**GeriaAssist** — aide à la revue d'ordonnance du sujet âgé (Dr Julien Nunes, gériatre).
Application web **100 % hors ligne, sans build ni serveur** : on ouvre `index.html` en
double-clic (`file://`, Chrome, réseau d'établissement souvent bloqué). Aussi distribuée
en APK Android (coquille WebView, `android/`, compilée en CI GitHub Actions).

Entrées : âge, sexe, poids, créatinine/DFG, biologie (47 paramètres), comorbidités
(69 pathologies `PAT_xxx`), cases cliniques (contextes), médicaments (606 DCI) avec
**précisions** (indication, forme, dose). Sortie : onglets d'alertes + rapport PDF pour un
tiers (confrère, pharmacien, IDE).

**Onglets de résultats** (`alertes-*`) : synthèse (bandeau de gravité), éviter (STOPP,
Beers, PRISCUS, FORTA, contre-indications par pathologie, doublons, cascades), initier
(START, omissions), interactions (`ddi_interact_v2` + ANSM replié), ANSM (thésaurus),
AUC (interactions PK chiffrées), bio, usage/posologie, suivi (plan biologique), scores
(ACB, CIA, QT, chutes…), guidelines (sociétés savantes par pathologie). Onglets à part :
PAAM (auto-administration EHPAD), Vaccination, Scores psy, Conciliation.

**Utilisateur** : clinicien, relit des dossiers réels et signale ce qui est faux ou
redondant. Répondre **en français, concis**. Un signalement = un commit. Travailler sur
`main`, commiter et pousser après chaque livraison.

---

## 2. Carte des fichiers

Ordre de chargement (identique dans les deux UIs) :
`lib/html2pdf`, `lib/bootstrap` → **`ddi_general.js`** → **`ddi_pk.js`** → `app_legend.js`
→ **`geria_database.js`** → **`geria_pathology_rules_v3.js`** → **`geria_recos_final.js`**
→ `geria_integration_module.js` → **`utils.js`** → `patient_state.js` → **`drug_classes.js`**
→ **`geria_engine_v2.js`** → `lib/tesseract` → **`app_core.js`** → **`app_ui.js`** →
`app_paam.js` → `app_conciliation.js` → `app_psy_scores.js` → `app_vaccination.js` →
`app_update.js` → `ocr_module.js` → `child_pugh_adaptations.js` → `composite_scores.js` →
**`app_analysis.js`** → `text_extractor.js` → `extractor_ui.js` → `bio_import.js`.

| Fichier | Rôle |
|---|---|
| `geria_database.js` | `MASTER_DB` : MEDICAMENTS (606), PATHOLOGIES (69), BIOLOGIE (47). Fiche médicament = poso, rénal, ACB, QT, scores, suivi, `ddi_interact_v2`… |
| `geria_recos_final.js` | Règles **gériatriques** (STOPP/START v3, Beers 2023, PRISCUS, FORTA, STOPPFrail) + `RECOS_SUPPLEMENT` (`SUP_*`) + `SOURCES`. |
| `geria_integration_module.js` | Règles importées `SUP_STOP_*` (revues en 3.71/3.72). |
| `geria_pathology_rules_v3.js` | `PATHOLOGY_RULES_DB` (guidelines par pathologie : ESC, KDIGO, GOLD…), `GUIDELINE_INDEX`, `PATHO_MED_INTERDITS_V4_CLASSES` (CI médicament/pathologie). |
| `drug_classes.js` | `DRUG_CLASSES` (82 classes), `matchesDrugClass()`, `medPrecisionFamily()`, exclusions. |
| `geria_engine_v2.js` | Moteur de règles : `checkRuleOptimized`, `computeAlertScore` (plancher de sévérité, plafond « assumé »), `renderSingleAlert`, dédoublonnage. |
| `app_analysis.js` | `analyserPrescription()` : contexte patient, toutes les alertes, interactions, AUC, bio, synthèse, mémoïsation. **Le plus gros fichier.** |
| `app_core.js` | `resetPatient()`, export/import JSON, `buildPdfContent()` (rapport PDF). |
| `app_ui.js` | Saisie, pastilles, recherche, `calculerDFG()` (CKD-EPI ≥ 75 ans), cascades UI, assumer en masse. |
| `utils.js` | Points de passage uniques : `sanitizeText`, `qtRiskLevel`, `bioAnormal`/`BIO_NORMES`, `bilanBioDate`, `nomPathoAffiche`, `cleAttributJs`, `CASE_PATHOLOGIE`, `DISPOSITIFS`, `DOPA_ASSOCIATIONS`, `pkLignes`/`pkRatio`/`pkAmpleur`. |
| `ddi_general.js` | Thésaurus ANSM + BNF fusionnés (2669 paires) — transcription, **jamais réécrite**. |
| `ddi_pk.js` | **GÉNÉRÉ** (ne pas éditer) : 2278 rapports d'AUC (mesurés / prédits / hérités). |
| `bio_import.js`, `ocr_module.js` | Import bilan PDF (pdf.js 3.11 local) et OCR ordonnance (Tesseract inline). |
| `sw.js` | Service worker (liste des assets + `BUILD_ID`). |
| `index.html` / `index_modern.html` | Deux UIs, **mêmes IDs et handlers**, toute modif à faire dans les deux. |

Outils (`tools/`) : `build_ddi_pk.cjs` (régénère `ddi_pk.js` ; `--verifier`, `--rapport`),
`build_ocr_offline.cjs`, `build_modern_offline.cjs` (Tailwind + polices, réseau requis),
`coverage_panel.cjs` (couverture des règles, `--generate`), `tests_ui_playwright.cjs`.
Données sources : `tools/vendor/ddi_predictor/auc_ratios_2026-10.csv` (brut),
`tools/data/pk_mesures.json` (à la main), `tools/vendor/tesseract/`.

---

## 3. Tests et commandes

| Commande | Durée | Quand |
|---|---|---|
| `node -e "const {analyzeCase}=require('./oracle_harness'); …"` | secondes | pendant le travail, et pour chaque mutation |
| `node tests.js` | 3-4 min, ~1250 tests | **une fois** avant commit, en arrière-plan |
| `GOLDEN_UPDATE=1 node tests.js` | 3-4 min | si la dérive est voulue, puis relancer une fois |
| `node tools/tests_ui_playwright.cjs` | ~1 min, 19 tests | après toute modif d'UI, PDF, import, reset |
| `node tools/build_ddi_pk.cjs` | secondes | après modif de `pk_mesures.json` ou ajout de DCI |

`analyzeCase({age, sexe, dfg, bio:{BIO_xxx:v}, comorbs:['PAT_xxx'], flags:['chkXxx'],
meds:['DCI'], precisions:{DCI:{…}}, assumees})` → objet par onglet + `_html[onglet]`.

**Filet de régression** : `tests_golden_master.json` (114 dossiers du `PANEL`, 8 onglets :
éviter, initier, bio, interact, suivi, usage, scores, synthèse — **pas** AUC ni
guidelines), `pathology_rules_golden.json`, `rule_keys_golden.json`,
`class_members_golden.json`. Relire la dérive par script (sauvegarder le golden avant).
Tout nouvel invariant est **validé par mutation** (casser → le test échoue → restaurer).

À chaque livraison : version +0.01 (correctif) ou +0.10 (fonctionnalité) dans les **deux**
pieds de page (`<span id="appVersion">`) + `BUILD_ID` et numéro de cache dans `sw.js`,
dans le même commit ; section `CLAUDE.md` ; mise à jour de `context/`.

---

## 4. Historique des livraisons (récent → ancien)

- **8.67** (16/12) — Carence martiale alignée sur l'ASH 2026 (Powers, Blood Adv 2026, PDF transmis) : `carenceMartiale()`
  (`utils.js`) — ferritine ≤ 30, ≤ 50 sur facteur de risque (IPP/anti-H2, ulcère, RGO, SJSR) ; en inflammation (MRC, IC,
  cancer, CRP > 5) CST < 20 % ou ferritine < 100. SYND_006, piège HbA1c, badge (borne 30 incluse, deux sexes), nouvelle carte
  info « carence martiale sans anémie ». Source citée en toutes lettres dans le texte affiché.
- **8.57** (10/12) — Avis pharma : fiche Terbinafine (onychomycose 1re, BAD 2014). Tous les lots sont faits (11a et 11b écartés).
- **8.56** (10/12) — Avis pharma : EASL 2022 encéphalopathie hépatique (rifaximine, lactulose, lactitol) ; lot 11b écarté par Julien.
- **8.55** (09/12) — Avis pharma, lot 12b : 13 fiches (ESC/ERS 2022, EULAR SSc 2023, ANSM 2023, STOPP p. 14, Beers 2023,
  KDIGO 2009 greffe, EULAR lupus 2023). Lot 12 terminé : il ne reste que le lot 11b, en attente de Julien (11a écarté).
- **8.45** (09/12) — Avis pharma, lot 12a : collyres antiglaucomateux et pilocarpine, 12 fiches (EGS 2025, NICE NG81,
  EULAR Sjögren 2019). Suivant : lot 12b (immunosuppresseurs, oncologie, divers).
- **8.36** (09/12) — Avis pharma : HTAP (ESC/ERS 2022) pour sildénafil et tadalafil, BPCO sur le rapport GOLD 2026 complet.
  Lot 11a (antibiotiques) écarté à la demande de Julien. Suivant : lot 12 (11b à confirmer).
- **8.35** (09/12) — Avis pharma, lot 10 : os, vitamine D, calcium, thiamine, 15 fiches (SFR/GRIO 2018, HAS CT 2026
  romosozumab, EFNS 2010, START p. 33-34). Suivant : lot 11a (antibiotiques).
- **8.26** (09/12) — Avis pharma : l'anticholinergique de l'hyperactivité vésicale chez le chuteur (STOPP p. 25) passe
  de « éviter » à la note (`NOTE_ANTIM`), à la demande de Julien (« un peu trop strict »). `HBP_ALPHA` inchangé.
- **8.25** (09/12) — Avis pharma, lot 9 : urologie et néphrologie, 20 fiches (EAU 2026 homme et femme, KDIGO 2024 MRC,
  START p. 39, STOPP p. 15, 23, 25, Beers 2023). Correction : le critère STOPP « α-bloquant chez le chuteur » est p. 25 (et
  non p. 24). Suivant : lot 10 (os, vitamines, calcium).
- **8.15** (09/12) — Avis pharma, lot 8b : antihistaminiques, antitussifs, sevrage tabagique, 17 fiches (STOPP p. 18,
  Beers 2023, SFD 2019 urticaire chronique, HAS 2014 tabac) ; nicotine 1re et bupropion 2e. Lot 8 terminé ; suivant : lot 9.
- **8.05** (09/12) — Avis pharma, lot 8a : BPCO et asthme, 19 fiches (carnet GOLD 2023 p. 37-38, STOPP p. 22, GOLD 2026
  p. 41, GINA 2026). Suivant : lot 8b (antihistaminiques, antitussifs, varénicline…).
- **7.95** (09/12) — Avis pharma, lot 7b-2 : antiémétiques, prokinétiques, antispasmodiques, 13 fiches (MASCC/ESMO 2023,
  Beers 2023 p. 2062). Lot 7 terminé. Suivant : lot 8 (respiratoire et allergie).
- **7.85** (09/12) — Avis pharma, lot 7b-1 : laxatifs et lopéramide, 10 fiches (START p. 30 et 41, protocole de la
  constipation du carnet p. 32, Beers 2023 p. 2062 pour la paraffine). Suivant : lot 7b-2 (antiémétiques, prokinétiques,
  antispasmodiques, trimébutine).
- **7.75** (09/12) — Avis pharma, lot 7a : IPP, anti-H2, sucralfate, alginate, phosphate d'aluminium, rifaximine, 11 fiches
  (HAS CT réévaluation des IPP 2020, START p. 30-31, STOPP p. 14 en note, AASLD/EASL 2014). Suivant : lot 7b (laxatifs,
  antiémétiques, antispasmodiques, antidiarrhéiques).
- **7.65** (09/12) — Avis pharma, lot 6b-3 : antipsychotiques restants et nicotine, 16 fiches (STOPP D21, SFGG 2024 SPC
  p. 38, 41-42, AAC pimavansérine). Lot 6b terminé. Suivant : lot 7 (voir `docs/plan_indications.md`).
- **7.55** (09/12) — Avis pharma, lot 6b-2 : benzodiazépines, hypnotiques, anxiolytiques, 20 fiches (SFGG 2024 SPC p. 51-52,
  79-80, 95-96 ; Beers 2023 ; STOPP p. 18-19, 25). Suivant : lot 6b-3 (antipsychotiques).
- **7.45** (09/12) — Avis pharma, lot 6b-1 : antidépresseurs restants, 13 fiches (consensus 2026, STOPP p. 18, SFETD,
  RCP). Suivant : lot 6b-2 (benzodiazépines, hypnotiques, anxiolytiques), puis 6b-3 (antipsychotiques).
- **7.35** (09/12) — Avis pharma, lot 6a-4 : vertiges et antiémétiques, 5 fiches (AAO-HNS Ménière 2020 KAS 7 et 9,
  Beers 2023 tableau 2, RCP). Lot 6a terminé. Suivant : lot 6b (psychotropes restants).
- **7.25** (09/12) — Avis pharma, lot 6a-3 : épilepsie, 14 fiches + lamotrigine découpée (NICE NG217 5.1-5.2 ; HAS 2020
  en note, elle ne hiérarchise pas les crises focales). Suivant : lot 6a-4 (vertiges, antiémétiques).
- **7.15** (09/12) — Avis pharma, lot 6a-2 : démences, 6 fiches (NICE NG97, NG71 1.5, START p. 35, STOPP p. 20) ;
  avis HAS 2016 (SMR insuffisant) en note. Suivant : lot 6a-3 (épilepsie), puis 6a-4 (vertiges, antiémétiques).
- **7.05** (09/12) — Avis pharma, lot 6a-1 : Parkinson, 16 fiches. HAS 2016 (PDF transmis) mis à jour par NICE
  NG71 2017 et DGN 2024 : lévodopa 1re, adjuvants des fluctuations 2e, amantadine 3e (dyskinésies) et « éviter »
  en monothérapie, anticholinergiques « éviter ». Suivant : lot 6a-2 (démences, épilepsie, vertiges).
- **6.95** (09/12) — Avis pharma, lot 5b : opioïdes (RCP, START p. 41 opioïde fort en 3e, STOPP p. 17/25/26
  en note), migraine (SFEMC 2021 : triptan 1re ; « éviter » > 65 ans tiré du RCP de 4 triptans), douleur
  neuropathique (SFETD 2020, version courte : gabapentine/IRSN/tricycliques 1re, prégabaline et tramadol 2e,
  opioïdes forts 3e ; sujet âgé p. 10 en ligne non hiérarchisée). 25 fiches + lignes DN de duloxétine,
  clomipramine, venlafaxine (hors AMM). Lot 5 terminé ; diazépam/tianeptine/eskétamine → 6b, piribédil/
  ropinirole/rotigotine → 6a, lopéramide/trimébutine → 7. Suite : lot 6a.
- **6.85** (09/12) — Avis pharma, lot 5a : goutte (ACR 2020), PR (EULAR 2022), lupus (EULAR 2023), AINS (RCP,
  STOPP p. 16), myorelaxants, paracétamol, néfopam. 28 fiches ; cyclobenzaprine sans fiche. Suite : lot 5b
  (opioïdes, migraine, douleur neuropathique, divers).
- **6.76** (09/12) — Avis pharma, lipides : recommandations ESC/EAS 2019 (PDF transmis par Julien) —
  statine 1re, ézétimibe 2e, anti-PCSK9 3e, place des fibrates, statine du sujet âgé. Suite : lot 5.
- **6.75** (08/12) — Avis pharma, lot 4b : thyroïde (HAS 2022 hypo/hyper, AE), corticoïdes (indications RCP,
  STOPP PR > 3 mois et fond de BPCO), estradiol (HAS 2025 THM), endocrinologie (RCP seul). 18 fiches ;
  cortisone et estrogènes conjugués sans fiche. Lot 4 terminé ; suite : lot 5 (douleur, goutte, rhumato).
- **6.65** (08/12) — Avis pharma, lot 4a diabète : 24 fiches + ligne DT2 des deux iSGLT2 déjà en base.
  HAS 2024 (stratégie DT2, texte intégral des recommandations) : metformine 1re, ajouts en 2e (ordre
  préférentiel R.74 dit dans le texte), insuline basale 3e, prandiale 4e ; STOPP p. 15 (glibenclamide,
  gliclazide LP à éviter). Sans fiche : pioglitazone, exénatide, natéglinide, mitiglinide. Suite : lot 4b.
- **6.55** (08/12) — Avis pharma, lipides : mise à jour ciblée ESC/EAS 2025 (PDF transmis par Julien,
  tables 2 et 3) — non-statines si statine impossible, acide bempédoïque, ézétimibe d'emblée dans le
  SCA (« divergence » avec la HAS). Fibrates non traités par ce document : place RCP inchangée.
- **6.54** (08/12) — Avis pharma, lot 3 : 17 fiches (HBPM, HNF, fondaparinux, ASE, fer oral, folates,
  B12, cilostazol). SPLF 2019 MTEV, KDIGO 2012 anémie, HAS avis Ferinject 2019, START p. 33-34.
  Suivant : lot 4 (diabète, thyroïde, corticoïdes, endocrinologie).
- **6.44** (08/12) — Avis pharma, lot 2b-3 : places angor (HAS SCC p. 43) et post-infarctus (p. 47,
  START p. 28), ivabradine en 2e ligne ; 6 fiches (isosorbide, naftidrofuryl, pentoxifylline,
  disopyramide, esmolol, clévidipine). Lot 2b terminé ; suivant : lot 3 (antithrombotiques hors FA,
  anémie, hématologie).
- **6.34** (08/12) — Avis pharma, lot 2b-2 : 20 fiches antiagrégants et hypolipémiants (RCP, guide
  HAS 2021 du SCC, STOPP/START, ESC FA Table 6). Suivant : lot 2b-3 (angor, nitrés, vasodilatateurs,
  quinidine/disopyramide, formes IV, cilazapril/moexipril).

- **6.24** (08/12) — Avis pharma, lot 2b-1 (HTA) : 41 fiches ajoutées (thiazidiques, épargneurs
  de K, inhibiteurs calciques, IEC, ARA2, bêtabloquants, alpha-bloquants, centraux, midodrine,
  nimodipine ; RCP 4.1 BDPM/EPAR) et place dans l'HTA des molécules du lot 2a. Sources : HAS/SFHTA
  2016 (texte intégral), STOPP/START. Suivant : lot 2b-2 (coronaire, lipides, antiagrégants).

- **6.14** (08/12) — ESC FA 2024 relue sur le PDF complet transmis par Julien : les lignes AOD,
  AVK, digoxine, diltiazem/vérapamil, antiarythmiques citent désormais les Rec. Tables 7, 14 et 18
  (sotalol IIb A ; dronédarone I A y compris IC à FE modérément réduite ou préservée ; flécaïnide /
  propafénone hors dysfonction VG, HVG sévère, coronaropathie ; AOD à dose pleine, III B pour une
  dose réduite hors critères ; antiagrégant ajouté à l'ACO III B). Aucun rang modifié.
  À reprendre au lot 2b-2 : Rec. Table 6, III A — antiagrégant en alternative à l'ACO dans la FA.

- **6.13** (08/12) — Avis pharma, lot 2a : indications et lignes de 37 molécules de l'IC et de la
  FA (RCP 4.1 BDPM/EPAR, ESC 2026 IC, ESC 2024 FA partiellement lue, STOPP/START). Constat
  « divergence » entre sources. **Plan complet de la base : `docs/plan_indications.md`** (13 lots,
  543 molécules, demandé par Julien le 08/12 — enchaîner sans redemander). **Prochain lot** : 2b HTA et maladie coronaire (indications déjà
  listées sans place) — trouver une recommandation lisible en texte intégral (ESC HTA 2024, ESC
  SCC 2024), ou demander le PDF à Julien. Sources retenues pour 2b : fiche mémo HAS HTA 2016,
  guide HAS SCC 2021, carnet STOPP/START.

- **6.03** (08/12) — Avis pharma : indication (AMM / AAC / hors AMM) et ligne de traitement par
  médicament (`indications_db.js`). Lot 1 = 29 psychotropes : RCP 4.1 relus dans la BDPM/EPAR,
  places tirées du consensus SFGG/SF3PA/SFPC 2026, des recos SPC SFGG 2024 et de STOPP D21.
  **Suite proposée à Julien** : étendre par domaines (cardio, antalgiques, diabète…) — chaque lot
  = RCP relus + une recommandation lue au texte intégral par domaine. Méthylphénidate absent de
  la base (apathie de la MA, hors AMM SFGG 2024) : à ajouter par la procédure médicament.

- **5.92** (29/11) — Antihypertenseur central : famille `antihypertenseur_central` (champ `ligne`) →
  `antihypertenseur_central_apres_echec` fait taire `EV_B11` (carnet STOPP/START p. 9 : « sauf
  intolérance ou inefficacité des autres classes »).

- **5.93** (29/11) — Prégabaline dans le TAG : option d'indication `tag_apres_echec` ; `SUP_GABA_TAG_01`
  (info, NICE CG113 lu par source secondaire) sur TAG déclaré (indication ou case cochée sans
  indication). Les pistes de nième ligne proposées le 29/11 sont toutes traitées.

- **5.91** (29/11) — Alpha-1 bloquants : `SUP_STOP_004` (antihypertenseur, HTA, se tait sur HBP)
  reçoit l'urapidil ; `SUP_STOP_004b` le couvre quand une HBP est déclarée (pas d'indication
  urologique). `EV_K09` titré « Alpha-bloquant chez patient chuteur » (carnet STOPP/START p. 25 :
  inapproprié chez l'hypertendu chuteur) ; `SUP_INT_005` exige `sexe: "F"`. Restent : `EV_B11`
  (ligne — le carnet STOPP/START p. 9 donne l'exception « sauf intolérance ou inefficacité des
  autres classes » pour méthyldopa, clonidine, moxonidine), prégabaline dans le TAG.

- **5.90** (29/11) — Fluoroquinolones : la ligne se demande, `SUP_FQ_01` (info, EMA 2018).
  Pistes suivantes validées par Julien : antihypertenseurs centraux (`EV_B11`, ligne — attendre
  STOPP v3 au texte : Beers 2023 n'ouvre l'exception qu'à la clonidine), alpha-bloquants
  (indication HBP/HTA, pas de ligne : Beers « avoid use as an antihypertensive »), prégabaline
  dans le TAG (ligne, NICE CG113 non lu : site injoignable). Opioïdes forts : écarté par Julien.

- **5.89** (29/11) — Item 30 à la lettre : plus d'exception de dose pour citalopram/escitalopram
  sur terrain QT (`EV_SFGG_AD_03`). Attribution de `SUP_STOP_081` corrigée (item 18, pas 30).

- **5.88** (28/11) — Consensus SFGG/SF3PA/SFPC 2026 lu au texte intégral : IRSN / vortioxétine en
  2e ligne hors TNC (`SUP_AD_LIGNE_01`), IRSN + HTA non contrôlée (`SUP_IRSN_HTA_01`), citations
  corrigées.

- **5.87** (28/11) — IRSN / vortioxétine dans la dépression d'un TNC : 2e intention après
  sertraline / mirtazapine (SFGG/FCM/SF3PA 2024, texte intégral), ligne demandée (`SUP_AD_TNC_01`).

- **5.86** (28/11) — Fébuxostat (ACR 2020 : allopurinol en 1ère intention ; switch si maladie
  cardiovasculaire) et propylthiouracile (ATA 2016 : thiamazole préféré), ligne demandée.

- **5.85** (28/11) — Bilan des « nième ligne » : STOPP D2 exige la dépression et lit la ligne ;
  place de l'AVK (C11, + DFG < 15), ligne de l'amiodarone (B6, muette sous BB/digoxine/vérapamil/
  diltiazem), indication et ligne de l'antihistaminique H1 (D24 ; D25 lit l'indication insomnie ;
  relais Beers `SUP_AH1_01`).

- **5.84** (28/11) — Lot 5 clos : une carte « initier un antidépresseur » (SFGG), SUP_DLFT_01
  (anticholinestérasique dans la DLFT), précision « ligne de traitement » (tricyclique, phénothiazine).

- **5.83** (28/11) — Arbitrages du lot 5 : case « ATCD d'AVC ischémique / AIT », IN_C02 muet en
  soins palliatifs, IN_B10 muet sous diltiazem/vérapamil/digoxine.

- **5.82** (28/11) — Audit des cases, lot 5 (10 cases jamais relues) : IN_C02 muet sous
  anticoagulant, palliatif dans `frailty_exclude`, MTEV (SUP_STOP_010/011 fusionnés, info),
  sliding scale démentie par une basale. Arbitrages ouverts en fin de `docs/audit_cases_cliniques.md`.

- **5.81** (28/11) — A8 : score PIM global, la moyenne des alertes remplacée par une somme
  saturante (critiques score/100, importantes score/200, informatives 0).

- **5.80** (28/11) — A5 : champ `dateAngioplastie`, `SUP_ATC_01`→`05` (ACO + antiagrégant après
  SCA/angioplastie, ESC 2023 SCA) ; EV_C04 / SUP_PIMC_09 muets dans la fenêtre recommandée.

- **5.70** (28/11) — Arbitrages A1, A2, A4, A6, A7 de l'audit : IN_D03 retiré, champ MMSE,
  B20 muet sur diurétique de surcharge, case cardioversion séparée (`SUP_CV_01`), règle TCSP.

- **5.60** (27/11) — Audit des cases, lots 3-4 : D09 sans Z, démence parkinsonienne / MCI / delirium dans
  les règles anticholinergiques, IAChE + bradycardie en une carte, catatonie, bipolarité (`SUP_BIP_01`).
  Audit terminé : arbitrages restants en fin de `docs/audit_cases_cliniques.md`.

- **5.50** (27/11) — Audit des cases, lot 2 : H3 sous paracétamol, tricyclique + HBP/constipation
  (`SUP_TCA_01`), LAMA + HBP, B10 selon l'indication, Beers incontinence (`SUP_INC_01`), START F1 sur RGO.

- **5.40** (27/11) — BZD + opioïde selon la dose (orange ; rouge `SUP_BZD_OPIO_01` si équiv.
  diazépam > 20, MME ≥ 50, BPCO/SAOS — Park BMJ 2015) ; plafond de la carte d'interaction pour
  les paires sédatives ; STOPP L1 sur douleur légère déclarée ; durée de BZD lue ; L2 + SYND_048
  fusionnés ; protocoles de déprescription en informatif.

- **5.30** (27/11) — Audit des cases, lot 1 corrigé : HTA non contrôlée, Child-Pugh,
  encéphalopathie, QT/dose citalopram, MTEV en cours, FC/PAS/PAS debout, sepsis, paracétamol.

- **5.20** (27/11) — Doses des sédatifs : équivalents morphine (CDC 2022) et diazépam (Ashton),
  gabapentinoïde + opioïde orange par défaut, rouge à dose élevée (`SUP_GABA_03`).

- **5.10** (27/11) — Asplénie : PAT_070, recommandations, fiche pénicilline V, SUP_ASPL_01.

- **5.01** (27/11) — Gabapentinoïde : indication demandée à l'ajout ; STOPP L5 ne sort que
  sur « autre », l'indication manquante est demandée (info).

- **5.00** (27/11) — Gabapentinoïde + benzodiazépine : orange (fiches harmonisées) ; rouge
  seulement sur BPCO/SAOS (`SUP_GABA_01`) ; opioïde inchangé.

- **4.99** (27/11) — Import de texte : synonymes du cancer (carcinome…), douleurs
  neuropathiques, faute de frappe dans une expression (« Troubls du sommeil »).

- **4.98** (27/11) — OCR : prétraitement des captures en petite police (agrandissement,
  niveaux de gris, contraste) — 0 → 7 médicaments exacts sur la capture fictive en 9 px.

- **4.97** (27/11) — Douleur : statut déclaré + EN/EVA + Algoplus, en synthèse, PDF et
  export ; trois règles (sans antalgique, sous antalgique, troubles cognitifs).

- **4.96** (27/11) — Laxatifs de lest (ispaghul, sterculia) : fiches, classe `mucilage`,
  trois règles mécaniques (dysphagie, opioïde, confinement).

- **4.95** (27/11) — Dose d'aspirine et schéma d'insuline demandés à l'ajout ; une dose
  d'aspirine n'arme plus l'antécédent hémorragique.

- **4.94** (26/11) — « Assumer plusieurs » dans tous les onglets de résultats, et barre
  « tous onglets » en tête de la synthèse.

- **4.93** (26/11) — Import de texte : cases cliniques proposées (chutes, PTH/PTG/PTE, SAD,
  constipation chronique) ; apostrophe typographique normalisée (« d’Alzheimer »).

- **4.92** (26/11) — HAS-BLED (critère rénal = créatinine ≥ 200 / dialyse ; HTA non
  contrôlée) et DOAC Score (Aggarwal 2023, âge 2-5 points) recalculés sur leur publication.

- **4.91** (25/11) — Trois signalements d'usage : file d'attente des modales de précision
  (import de plusieurs médicaments) ; OCR (dosage collé, chiffre lu pour une lettre, DCI
  française, mot coupé, « vitamine » n'est plus une marque) ; grille « Avis pharma »
  synchronisée sur l'ordonnance (bouton « Actualiser », sync à chaque analyse, ré-analyse
  au retrait d'un médicament).

- **4.90** (04/11) — Associations lot 3 (9) : sepsis/lactates, triple whammy, AVK + anémie,
  pancréatites biliaire et hypercalcémique, TIH 100-150, hémochromatose, ostéomalacie,
  préalbumine (piège).
- **4.80** (04/11) — Onglet Bio en trois rubriques : anomalies et syndromes, associations,
  pièges d'interprétation.
- **4.71** (04/11) — Syndrome néphrotique (albuminurie de rang néphrotique + albuminémie < 30).
- **4.70** (04/11) — Champ éosinophiles (PNE) : DRESS, néphrite interstitielle aiguë,
  éosinophilie / hyperéosinophilie ; importé du PDF.
- **4.60** (04/11) — Associations lot 2 (12) : hémolyse, rhabdomyolyse + IRA, agranulocytose,
  crise thyrotoxique, coma myxœdémateux, atteinte hépatique aiguë, diabète insipide,
  syndrome sérotoninergique, hématome sous-dural, ictère + AEG, hypercalcémie + PAL osseuses.
- **4.50** (04/11) — Champs urinaires (osmolalité, natriurèse) et lecture de l'hyponatrémie selon
  l'arbre ESE 2014, SIADH en diagnostic d'exclusion.
- **4.40** (04/11) — Associations évocatrices (table `ASSOCIATIONS_BIO`, 15 entrées : CRAB,
  hyperparathyroïdie, lyse, angiocholite, SMN, SHH, hyponatrémie non hypotonique, trou
  osmolaire, hyperaldostéronisme, insuffisance surrénale, BRASH, MAT, alcool, Wernicke,
  Hakim) ; catalogue porté à 116 entrées.
- **4.30** (04/11) — Pièges lot 2 (créatinine et sécrétion tubulaire, pseudothrombopénie,
  leucocytose cortisonique, PAL osseuses, ASAT musculaires, hémorragie digestive, ferritine,
  PCT, NT-proBNP/obésité, T4L/héparine, TSH/corticoïdes, fièvre gériatrique) et présentations
  atypiques (confusion HAS 2009, troubles cognitifs HAS 2011, hyponatrémie et chutes) ;
  catalogue de 95 entrées dans `docs/`.
- **4.20** (04/11) — Pièges d'interprétation de la biologie (12, sourcés, cartes 🔎 informatives
  sur circonstance réunie) : HbA1c et anémie/ASE/IRC, Na et glycémie, pseudo-hyperkaliémie,
  D-dimères ajustés, TSH et âge / maladie aiguë, DFG et masse musculaire, hémoconcentration,
  troponine et IRC, digoxinémie ≥ 8 h, B12 normale. Tableau biblio dans `CLAUDE.md`.
- **4.11** (04/11) — Trouble ionique : « Bilan associé » (ions dosés lus, non dosés demandés,
  ECG) ; causes non médicamenteuses par syndrome (`CAUSES_AUTRES`).
- **4.10** (04/11) — Biologie ↔ correcteur : listes d'imputabilité lisibles (découpage,
  termes en DCI, matcheur sans sous-chaîne, DCI prescrite affichée) ; surcorrection signalée
  (ASE/Hb, vitamine D > 150, thyroïde sous traitement, hypo-uricémiant sans goutte) ;
  `EV_J09` ne juge plus l'indication sur la TSH sous traitement ; conduites hyponatrémie,
  hypercalcémie, vitamine D réécrites sur ESE 2014, SfE 2016, GRIO.
- **4.01** (04/11) — Relecture de 3.94-4.00 : un dossier JSON d'avant 3.97 (T4/T3 totales en
  nmol/L) n'est plus relu comme T4L/T3L — valeur non reprise, ressaisie demandée.
- **4.00** (04/11) — Suivi : la ligne « Bilan lipidique » montre le LDL saisi.
- **3.99** (04/11) — Troponine : sélecteur de réactif (hs-cTnI Abbott 16/34, rule-in 64 ;
  hs-cTnT Roche 14, rule-in 52), réglage mémorisé.
- **3.98** (04/11) — Phosphore : code canonique `BIO_048`, bornes 0,80-1,45, suivi MRC,
  alerte d'hypophosphatémie graduée (renutrition, sels d'aluminium, diurétiques).
- **3.97** (04/11) — T4 et T3 en fraction LIBRE (pmol/L), bornes 12-22 / 3,1-6,8 ; import PDF
  de la T4L/T3L.
- **3.96** (04/11) — Audit de cohérence de la biologie : 13 codes LOINC corrigés, seuil
  triglycérides de `SYND_030` comparé en mmol/L, bornes de saisie alignées entre UIs.
- **3.95** (04/11) — Onglet Suivi : `PATHO_BIO_MONITOR` réécrit paramètre par paramètre,
  60 règles bio de pathologie conditionnées (`si_med` / `si_comorb`), défaut CPK neutre ;
  RISQ-PATH / Tisdale seulement si médicament QT, QTc saisi ou QT long.
- **3.94** (03/11) — Dossier réel (F 78 ans, TAG chronique, 2 BZD + miansérine) : une paire
  BZD comptée une fois dans « interactions critiques » ; une alerte assumée n'est plus
  recomptée « danger » au bandeau ; `SUP_REM_10` absorbé par `EV_REM_01` ; scores
  d'anticoagulation affichés seulement si FA (CHA₂DS₂-VA) ou FA/anticoagulant (saignement).
- **3.93** (29/10) — Interactions PK refondues : `ddi_merged_V2.js` supprimé, `ddi_pk.js`
  généré depuis DDI-Predictor (extraction 280 × 170 fournie par l'utilisateur, accord de
  M. Tod) + valeurs mesurées sourcées. Appariement exact, une carte par sens, couleur FDA,
  tabac chiffré.
- **3.83** (29/10) — Onglet guidelines IC (`PAT_002`/`PAT_003`) réécrit sur ESC 2026
  (texte intégral fourni par l'utilisateur).
- **3.73** — OCR : appariement exact des DCI et marques (24 → 4 médicaments détectés).
- **3.72 / 3.71** — Revue des 60 règles du module d'intégration (terrain vérifié ou
  retiré), œstrogène systémique (Beers) rétabli.
- **3.70** — Dossier IRC G4 : une carte IRC, une carte anémie (ASE), doublons retirés.
- **3.69** — « Nouveau patient » efface tout (inventaire testé).
- **3.68** — Dispositifs implantés (SAD, PTH/PTG/PTE).
- **3.58 / 3.57** — UI moderne locale ; OCR et import PDF hors ligne en `file://`.
- **3.56** — Bicarbonate de sodium, Kayexalate, Lokelma.
- **3.55** — Import d'un bilan biologique PDF.
- **3.44 / 3.45** — Dopathérapie (associations), bensérazide, iproniazide.
- **3.34** et avant — fusions BZD, alertes assumées (unitaire puis en masse), synthèse par
  médicament, contre-indications par pathologie réindexées, SPC/MBI (SFGG 2024),
  hypoalbuminémie, CKD-EPI ≥ 75 ans, rapport PDF lisible, vaccination, mise à jour depuis
  le logiciel, ESC 2026 côté règles gériatriques (ARM, CST, finérénone).

---

## 5. En cours

**Arbitrages de l'audit** : A1, A2, A4, A6, A7 livrés en 5.70, A5 en 5.80. **A3 abandonné**
(hypnotiques Z : l'utilisateur ne veut pas de durée « < 2 semaines » — sevrage refusé en
institution). **A8 livré en 5.81** (somme saturante). **Lot 5** (5.82) clos en 5.83-5.84. Bilan des molécules de 2e/3e ligne fait (28/11) :
livré en 5.84-5.85 ; fébuxostat et PTU livrés en 5.86 ; IRSN/vortioxétine livrés en 5.87 pour la dépression des TNC
(rapport SFGG 2024 sur les SPC fourni par l'utilisateur) ; hors TNC, livrés en 5.88 sur le consensus 2026
lu au texte intégral (PDF fourni par l'utilisateur).
Non retenus : antibiotiques de réserve, évolocumab, romosozumab, roflumilast, pimavansérine,
midodrine, varénicline, ézétimibe, montélukast, silodosine, bisacodyl.
ESC 2023 SCA lue par source secondaire (revue Storey, ICR 2024 ; ESC CardioPractice) : la
prolongation de la trithérapie à 1 mois et le schéma de l'angioplastie programmée ne sont
pas codés, faute de texte vérifié.

Non vérifié sur source (à ne pas présenter comme sourcé) : bornes T4L 12-22 / T3L 3,1-6,8
(choix de l'utilisateur) ; 99ᵉ percentile hs-cTnI 16/34 ng/L non retrouvé par recherche ;
GRIO 2019 (« doses faibles, intervalles courts ») lu par source secondaire, grio.org bloqué.
Non traité : bicarbonate plasmatique absent ; chélateurs du phosphore (sévélamer) absents de
la base ; fer oral sur ferritine haute = seule alerte générique « réponse non vérifiée ».


---

## 6. Prochaines étapes / points ouverts (par priorité suggérée)

1. **196 valeurs PK « héritées sans référence »** (`tools/data/pk_mesures.json`,
   `n: "non_source"`) : retrouver la référence (→ `mesure` + `ref`) ou retirer, puis
   `node tools/build_ddi_pk.cjs`.
2. **Molécules DDI-Predictor absentes de la base** (lidocaïne, quinine, ranolazine,
   glipizide, triazolam…) : `node tools/build_ddi_pk.cjs --rapport` ; ajout selon la
   procédure médicament de `CLAUDE.md`.
3. **`ESC2026 HF.pdf`** à la racine (document sous droits) : à retirer si le dépôt est
   public — **décision de l'utilisateur**, signalée, pas encore tranchée.
4. Source gériatrique `ESC_HF` encore libellée « ESC 2021/2023 » : relire les critères qui
   la citent avant de la renommer.
5. `IN_E03` : `med_absent` morts (agents stimulant l'érythropoïèse absents de la base).
6. Constats ouverts de `runContexteOrphelinAudit` : questions SPC, 5 items MBI,
   albuminémie < 30 g/L partiellement lues.
7. `global_score` : la moyenne des scores d'alerte remonte quand on retire des alertes
   informatives — formule à arbitrer.
8. Pas de paramètre « bicarbonate plasmatique » dans `MASTER_DB.BIOLOGIE`.

---

## 7. Contraintes permanentes (à ne jamais oublier)

- **Aucune donnée patient réelle dans le dépôt** (comptes rendus, JSON de dossiers : nom,
  date de naissance, INS). Tests sur dossiers **fictifs** uniquement.
- **Clé de signature Android** : générée en local par l'utilisateur, jamais dans la
  conversation ni dans le conteneur (secrets CI `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`,
  `KEY_ALIAS`, `KEY_PASSWORD`).
- Toute donnée chiffrée cite sa **source primaire exacte** (bon chiffre ≠ bonne source).
- Rien d'externe au chargement : pas de CDN, pas de `fetch`, pas d'`import()` (règle
  `file://`).
- Ne jamais réécrire le texte ANSM : ajouter une mise au point au rendu.
- Environnement : le SDK Android ne s'installe pas en local (CI seulement) ; le proxy
  bloque les sites d'éditeurs — demander les PDF à l'utilisateur ; un conteneur
  réinitialisé se répare par `git fetch origin main && git checkout -B main origin/main`.

**Tranché (04/11)** : le PDF de synthèse reste sans cartes de l'onglet Bio (seul le plan
biologique y figure) — refus de l'utilisateur « pour le moment » ; ne pas le reproposer sans
nouvelle demande.
