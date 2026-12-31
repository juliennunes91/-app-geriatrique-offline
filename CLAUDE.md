# GeriaAssist — Instructions projet

## Mémoire du projet

Le dossier `context/` est la mémoire durable du projet. **Lire `context/etat-avancement.md`
en début de session.**

Mettre à jour `context/` sans attendre qu'on le demande :
- avant chaque commit ;
- après toute décision d'architecture ou de règle clinique ;
- avant une compaction ou en fin de session.

Fichiers :
- `etat-avancement.md` : où on en est, prochaines étapes (à **réécrire**, pas à empiler) ;
- `decisions.md` : date, décision, raison (ajout en fin de fichier) ;
- `pieges.md` : bugs rencontrés et solutions.

Rester concis : idées clés, pas de journal détaillé. Le détail de chaque chantier vit dans
les sections ci-dessous ; `context/` dit où l'on en est et pourquoi.

## Architecture dual-UI

Ce projet maintient **deux interfaces utilisateur en parallèle**, partageant le même backend JavaScript :

- **`index.html`** — Interface classique Bootstrap (stable, référence)
- **`index_modern.html`** — Interface moderne Tailwind « Precision Curator »

Les deux fichiers chargent les mêmes scripts JS dans le même ordre et exposent les **mêmes IDs d'éléments** pour que les fonctions JS (`analyserPrescription()`, `calculerDFG()`, `renderAlertes()`, etc.) fonctionnent sans adaptation.

## Règle de synchronisation (IMPORTANT)

**À chaque modification de `index.html`, il faut appliquer la modification équivalente dans `index_modern.html`.**

Règles d'adaptation :
- Préserver tous les **IDs d'éléments** à l'identique (ex : `patientAge`, `chkFoie`, `alertes-synthese`)
- Préserver tous les **handlers `onclick`/`oninput`/`onchange`** à l'identique
- Préserver tous les **attributs `name`, `value`, `min`, `max`, `step`, `placeholder`** à l'identique
- Adapter les **classes Bootstrap → Tailwind** selon le design Precision Curator (palette cyan/teal clinique, `rounded-xl`, `bg-surface-container-lowest`, etc.)
- Adapter les **composants Bootstrap spécifiques** (modals, tabs, nav) vers leur équivalent Tailwind custom déjà présent dans `index_modern.html`

Types de modifications à synchroniser :
- Ajout/suppression/renommage d'un champ input, select, checkbox
- Ajout/suppression d'un onglet (`tab-*` + `alertes-*`)
- Modification d'un handler JS ou d'un attribut
- Nouveau bouton, nouveau modal, nouvelle section
- Changement de texte de label visible

## Méthode de travail — le temps de réponse

`node tests.js` prend **3 à 4 minutes** ; une session l'a lancé plus de dix fois pour une
seule livraison, et c'est ce qui a porté une réponse au-delà de 30 minutes. Règles :

- **Vérifier par un appel ciblé** (`node -e` + `analyzeCase(...)`) pendant qu'on corrige ;
  la suite complète ne tourne **qu'une fois** avant commit (et une seconde seulement après
  `GOLDEN_UPDATE`).
- **Mutations ciblées** : muter, rejouer le seul scénario concerné par `analyzeCase`,
  restaurer — jamais la suite complète par mutation (quatre mutations = un quart d'heure).
- **Relire la dérive du golden par script** (diff `avant`/`après`, comptage par titre,
  contrôle « aucune gravité abaissée ») plutôt qu'en relançant la suite.
- Lancer la suite Node et Playwright **en arrière-plan** et rédiger CLAUDE.md pendant ce
  temps.
- Un signalement = un commit ; ne pas empiler trois chantiers avant la première livraison.
- Pour attendre une tâche de fond, **ne jamais** écrire `while pgrep -f "node tests.js"` :
  le motif se trouve dans la ligne de commande de la boucle elle-même, qui s'attend sans
  fin. Lancer la tâche avec `run_in_background` et attendre sa notification.

## Onglet PAAM (Auto-administration)

L'onglet **PAAM** (Prise en charge de l'Auto-Administration des Médicaments)
implémente la procédure EHPAD du CH Cosne-Cours-sur-Loire (Annexe 1) :

- Module dédié : `app_paam.js` (chargé après `app_ui.js`)
- Conteneur DOM : `#paam-container` dans `tab-paam` (présent dans les deux UIs)
- Modèle : `window.paamData` (purgé par `resetPatient()`, sérialisé via export JSON)
- Pré-remplissage best-effort depuis MMSE, ADL, dysphagie, délirium, médicaments actifs

L'export PDF GeriaAssist intègre l'annexe PAAM si l'utilisateur a coché « Inclure
la PAAM dans l'export PDF » (toggle dans l'onglet). Un bouton **Export PDF PAAM
seul** génère un PDF dédié (annexe 1 du document du CH).

## Onglet « Avis pharma » — la grille suit l'ordonnance

`app_conciliation.js` (identifiants `conciliation*` historiques). La grille était
**additive** : remplie au chargement (ordonnance vide), puis seulement sur clic. Un
médicament retiré y restait en « Maintien », et le rapport de synthèse, qui l'inclut par
défaut, le proposait encore. `conciliationSync()` est appelée **à chaque analyse** (avant le
hash), à l'export PDF et par le bouton « 🔄 Actualiser depuis l'ordonnance » :

- médicament actif absent → ligne ajoutée (`auto`, `origine` = nom normalisé) ;
- ligne `auto` **intacte** (Maintien, sans posologie ni commentaire) dont le médicament a
  quitté l'ordonnance → retirée ;
- ligne **travaillée** → jamais supprimée, signalée `horsOrdonnance` (« retiré de
  l'ordonnance » / « suspendu »), y compris dans le rapport.

La grille entre dans le hash de mémoïsation. `removeMed()` relance l'analyse si une analyse
est déjà affichée (`_reanalyserSiAffichee`), comme `toggleSuspend()`. Couvert par Playwright,
validé par mutation.

**Indications et ligne de traitement (6.03)** — `indications_db.js` (chargé avant
`app_conciliation.js`, aussi dans `sw.js`). Pour chaque médicament : indications **AMM** (rubrique
4.1 du RCP relue dans la BDPM ou l'EPAR, URL dans `rcp`), **AAC** (critères ANSM) et **hors AMM**
(seulement si une recommandation les nomme), chacune avec ses `lignes` : `rang` 1-4 ou `null`
(non hiérarchisé), `avis: 'eviter'`, `contexte` (sujet âgé, TNC…), `source` + `ref` (item, page).
La grille propose l'indication du patient et sa ligne réelle (pré-remplies depuis les précisions
`ligne` / `indication_tca`, `deduireDepuisPrecisions`), affiche la place publiée et un **constat**
(`comparerLigne` : « avant », « conforme », « éviter ») — jamais une alerte, l'analyse n'est pas
touchée. Colonne « Indication · ligne » dans les deux PDF ; sérialisé avec la grille. Une
indication pré-remplie (`preRempli`) ne rend pas la ligne « travaillée ». Lot 1 : 29 psychotropes
(consensus SFGG/SF3PA/SFPC 2026, SFGG 2024 SPC, STOPP D21). Pour étendre : RCP relu + une
recommandation lue, jamais de mémoire ; une indication sans place publiée le dit. Tests Node
(intégrité, hors AMM sourcé) et Playwright, validé par mutation.

**Lot 2a — IC et FA (6.13)** : 37 molécules (bêtabloquants, IEC, ARA2, ARNI, ARM, iSGLT2,
diurétiques de l'anse, ivabradine, vériciguat, digoxine, AOD, AVK, antiarythmiques, diltiazem,
vérapamil). Sources : **ESC 2026 IC** (clé `ESC_HF_2026` — reprise de la transcription de
l'onglet guidelines PAT_002/PAT_003, faite sur le texte intégral), **ESC 2024 FA** (`ESC_AF_2024` —
relue en 6.14 sur le PDF complet transmis par Julien : chaque ligne cite sa table de recommandations,
7 anticoagulation, 14 fréquence, 18 antiarythmiques au long cours), **carnet STOPP/START** p. 10-12, 28-29. Les indications
HTA, coronaires, rénales et MTEV sont listées depuis le RCP, **sans place** (lot suivant).
Nouveautés de structure : une indication peut porter son propre `rcp` (Cardensiel / Detensiel) ;
`precision` accepte une liste (`indication_diu: ['ic','irc','nephrotique']`) ; `ligne_avk`
pré-remplit l'AVK (`aod_ci` ne déduit rien : valve ou DFG < 15 ?) ; `comparerLigne` rend
**« divergence »** quand une source place la molécule plus tard qu'une autre (ARNI : ESC d'emblée,
STOPP/START après l'IEC) et dit le **contexte** d'un déconseil (diltiazem : IC à FE réduite).
Pièges de statut : diltiazem et vérapamil oraux n'ont pas la FA au RCP français, bisoprolol
(Detensiel/Cardensiel), carvédilol et nébivolol non plus → hors AMM adossé à l'ESC et à START ;
métoprolol français = tartrate, sans AMM d'IC ; périndopril sans AMM d'IC ; fluindione limitée
au renouvellement d'un traitement équilibré.

**Lot 2b-1 — HTA (6.24)** : 41 fiches ajoutées (thiazidiques et apparentés, épargneurs de
potassium, inhibiteurs calciques, IEC, ARA2, bêtabloquants, alpha-bloquants, centraux,
midodrine, nimodipine) et la place dans l'HTA donnée aux molécules du lot 2a. Source
`HAS_HTA_2016` (fiche mémo HAS/SFHTA, texte intégral) : thiazidique, inhibiteur calcique, IEC,
ARA2 en 1re intention (p. 6) ; bêtabloquant en second choix, 1er chez le coronarien ou
l'insuffisant cardiaque (tableau 1 p. 10) → « divergence » à la 1re ligne ; spironolactone en
4e médicament (p. 9) ; anse seulement en IR sévère. STOPP/START : central après échec des autres
classes (p. 10), α-bloquant à éviter chez le chuteur (p. 25, la HAS ne les cite pas), IEC puis
ARA2 dans la néphropathie (START p. 33). Les contre-indications de terrain (thiazidique et
goutte…) restent à l'analyse : la grille parle de la place, pas du terrain. Sans fiche, dits dans
`docs/plan_indications.md` : éprosartan (AMM abrogée), torasémide (aucune AMM française),
chlortalidone seule, hydralazine orale, trazosine (aucune spécialité), cilazapril, moexipril.

**Lot 2b-2 — antiagrégants et hypolipémiants (6.34)** : 20 fiches (aspirine, clopidogrel,
prasugrel, ticagrélor, ticlopidine, dipyridamole, cinq statines, ézétimibe, alirocumab, évolocumab,
inclisiran, acide bempédoïque, quatre fibrates). Source `HAS_SCC_2021` (guide du parcours de soins
du syndrome coronarien chronique, texte intégral, p. 42-48) : aspirine 75-100 mg en 1re ligne,
clopidogrel si intolérance (**hors AMM** selon le guide) ou préféré dans l'AOMI / après AVC, P2Y12 +
aspirine dans l'année suivant l'infarctus, statine pour tous, ézétimibe puis anti-PCSK9 en 3e
intention. STOPP : ticlopidine dans tous les cas, aspirine en prévention primaire, antiagrégant à la
place de l'anticoagulant dans la FA (avec ESC FA Rec. Table 6, III A). **Atorvastatine et
rosuvastatine n'ont pas la prévention secondaire au RCP** : indication hors AMM adossée à START p. 28
et à la HAS. Hors maladie coronaire, aucune recommandation lipidique française en vigueur (fiche HAS
2017 abrogée en 2018) et les tables ESC/EAS 2025 sont illisibles (images, accès refusé) : la place
« après une statine » vient du RCP lui-même. Prasugrel : ligne « éviter » de terrain (≥ 75 ans,
< 60 kg, AVC) gardée, comme l'α-bloquant — c'est le cas général en gériatrie. Statine en prévention
primaire à ≥ 85 ans fragile : dit en `note`, laissé à l'analyse.
**ESC/EAS 2025 lipides (6.55)** — PDF de la *mise à jour ciblée* transmis par Julien (clé
`ESC_EAS_LIPIDES_2025`, texte intégral, 20 pages) : Rec. Table 2 p. 4369 (non-statines au bénéfice
démontré — ézétimibe, anti-PCSK9, acide bempédoïque — si statine impossible, I A ; acide bempédoïque
I B, et en ajout IIa C), Rec. Table 3 p. 4370 (statine + ézétimibe d'emblée dans le SCA, IIa B → la
grille rend « divergence » avec la HAS, qui place l'ézétimibe en 2e ligne). L'inclisiran n'est **pas**
compté parmi les traitements au bénéfice démontré (note c) : dit en note. Ce document **ne traite pas
des fibrates** ni de l'ordre statine → ézétimibe hors SCA.
**ESC/EAS 2019 lipides (6.76)** — texte intégral transmis par Julien (clé `ESC_EAS_LIPIDES_2019`, Eur
Heart J 2020;41:111-188) : statine de forte intensité 1re (Rec. p. 145, I A), ézétimibe 2e (I B), anti-PCSK9
après statine + ézétimibe (I A en prévention secondaire → « divergence » avec le RCP, qui permet la 2e
ligne) ; fénofibrate 1re dans l'HTG sévère > 10 mmol/L (§ 9.1.4.1, texte), fénofibrate ou bézafibrate en
ajout à une statine à l'objectif si TG > 2,3 (Rec. p. 148, IIb) ; sujet âgé (Rec. p. 153) en lignes non
hiérarchisées (> 75 ans en prévention primaire : IIb B). Là où 2025 a réécrit une recommandation
(non-statines si statine impossible), seule 2025 est citée. Bézafibrate + statine : « déconseillée » au
RCP de Befizal (4.5) → pas d'indication hors AMM créée, dit en note.

**Lot 2b-3 — angor, post-infarctus, nitrés, vasodilatateurs (6.44)** : les indications angor des
bêtabloquants et inhibiteurs calciques reçoivent la 1re ligne (HAS SCC p. 43 ; vérapamil/diltiazem
avec la mise en garde bêtabloquant et IC à FE altérée), l'ivabradine la 2e (RCP Procoralan 4.1) ;
post-infarctus : bêtabloquant (HAS p. 47 + START p. 28), IEC (HAS p. 42, 47). Six fiches : isosorbide
(crise d'angor, HAS p. 48 ; formes LP plus commercialisées), naftidrofuryl, pentoxifylline,
disopyramide, esmolol, clévidipine — indications du RCP **sans place publiée**, dit en note. Sans
fiche : quinidine (aucune spécialité antiarythmique française), nicergoline (retirée en 2013),
cilazapril, moexipril. Lot 2b terminé ; lot 3 livré en 6.54 (`docs/plan_indications.md`).

**Lot 3 — antithrombotiques hors FA, anémie, hématologie (6.54)** : 17 fiches. Sources
`SPLF_MTEV_2019` (version courte, texte intégral : HBPM/fondaparinux en phase initiale R75-R78,
HBPM six mois dans le cancer actif R221, HNF préférée si clairance < 30 R79/R268 — d'où une ligne
**non hiérarchisée** pour l'HNF, sa place dépendant du rein), `KDIGO_ANEMIE_2012` (ASE en 2e ligne
après correction de la carence martiale, avec START p. 33), `HAS_CT_FERINJECT_2019` (fer oral en
1re intention, p. 27 ; IC à FE réduite dite en note). Acide folique sous méthotrexate : hors AMM
(START p. 34). Cilostazol : 2e intention écrite dans le RCP harmonisé (arbitrage EMA). Dalteparine :
chaque indication porte le `rcp` du dosage qui l'a (Fragmine 7 500 curatif, 18 000 cancer).

**Lot 4a — diabète (6.65)** : 24 fiches, plus la ligne DT2 de la dapagliflozine et de l'empagliflozine.
Source `HAS_DT2_2024` (recommandation « Stratégie thérapeutique du patient vivant avec un diabète de
type 2 », mai 2024, texte intégral des recommandations, cité par numéro de recommandation) : metformine
en 1re ligne (R.58-R.59, sujet âgé R.99) ; ajouts de bithérapie en **2e ligne**, l'ordre préférentiel
de R.74 (iSGLT2/aGLP1 → iDPP4 → sulfamide → répaglinide → acarbose) étant écrit dans le texte et non
en rangs ; insuline basale en 3e (R.77, R.87, analogue lent ou NPH sans hiérarchie), prandiale en 4e
(R.88). Metformine contre-indiquée (R.60, R.61) : dit dans le texte ; iDPP4 du sujet âgé (R.101) en
ligne **non hiérarchisée**. STOPP p. 15 : glibenclamide et gliclazide LP en « éviter » (la ligne du
gliclazide dit qu'elle vise la forme LP). Glimépiride : précaution R.102 en note. Tirzépatide : non cité
par la HAS, sans place. Sans fiche : pioglitazone (AMM suspendue en France en 2011), exénatide et
natéglinide (retirés de l'UE), mitiglinide (aucune AMM européenne). Levemir et Victoza : arrêt de
commercialisation au 31/12/2026, dit en note.

**Lot 4b — thyroïde, corticoïdes, endocrinologie (6.75)** : 18 fiches. `HAS_HYPOTHYRO_2022` et
`HAS_HYPERTHYRO_2022` (accord d'experts, texte intégral) : lévothyroxine 1re (§ 4.2), sujet âgé § 9 et
LT3 « exceptionnellement » (§ 4.4) en lignes non hiérarchisées ; thiamazole/carbimazole 1re, PTU 2e
(§ 5.2) ; STOPP p. 15 : lévothyroxine si TSH < 10 en « éviter » sur l'indication *hypothyroïdie fruste*,
découpée de « hypothyroïdies ». Corticoïdes oraux : `CORTICO_ORAL()` groupe les indications du RCP pour
que STOPP p. 17 (PR > 3 mois en monothérapie) et p. 22 (fond de BPCO) portent sur leur ligne ; aucune
place lue ailleurs. `HAS_CT_THM_2025` (réévaluation des THM) : estradiol 1re dans le climatère, 2e dans la
prévention de l'ostéoporose. Sans fiche : cortisone, estrogènes conjugués. Liothyronine : Cynomel arrêté,
Thybon importé (AMM allemande, dit en note). Cinacalcet lu dans le résumé EPAR.

**Lot 5a — goutte, rhumatologie, AINS, myorelaxants (6.85)** : 28 fiches. `ACR_GOUTTE_2020` (texte intégral,
cité par question PICO — le texte ne numérote pas ses recommandations) : allopurinol 1re (PICO 10), fébuxostat
2e (PICO 10, 24 ; maladie CV sévère en note), colchicine/AINS/corticoïde 1re dans l'accès (PICO 32). STOPP
p. 17 vise la colchicine **seule** au long cours : l'indication RCP « prophylaxie » est découpée
(`prophylaxie_instauration` 1re, ACR PICO 9 ; `fond_sans_ixo` « éviter »). `EULAR_PR_2022` (tableau 2) :
méthotrexate 1re (rec. 4), léflunomide 1re **si méthotrexate impossible** (rec. 5 ; rec. 7 dite dans le texte,
pas en second rang), hydroxychloroquine non hiérarchisée ; `EULAR_LUPUS_2023` : hydroxychloroquine 1re. AINS :
`AINS_RCP()` groupe les indications pour que STOPP p. 16 (1re intention au long cours dans l'arthrose) ne
porte que sur `arthrose_long_cours`. AAC : benzbromarone (Desuric, 3e), tizanidine (Sirdalud, 2e). Néfopam :
« éviter » tiré du RCP (4.4, sujet âgé). Le test « médicament non renseigné » vise désormais la
cyclobenzaprine (sans spécialité française), le paracétamol ayant sa fiche.

**Lot 5b — opioïdes, migraine, douleur neuropathique (6.95)** : 25 fiches. `START_OPIO_FORT` (rang 3, START
p. 41 : après paracétamol, AINS, opioïdes faibles) ; STOPP p. 17/25/26 dans `NOTE_OPIO`. Hydromorphone et
méthadone antalgique au 2e rang de leur RCP. `SFETD_DN_2020` (version courte, texte intégral) : gabapentine,
IRSN, tricycliques 1re, prégabaline et tramadol 2e, opioïdes forts 3e ; la place du sujet âgé (p. 10, accord
d'experts) va en ligne **non hiérarchisée** — deux rangs d'une même source feraient une fausse divergence.
`SFEMC_MIGRAINE_2021` : triptan 1re (Rt7b) ; « non recommandé après 65 ans » au RCP 4.2 → `TRIPTAN_SA`
(« éviter ») pour sumatriptan, naratriptan, élétriptan, frovatriptan ; le zolmitriptan (« non établi ») en note.
Prégabaline : indications reliées à `indication_gaba` (neuropathique / épilepsie / TAG).

**Lot 6a-1 — Parkinson (7.05)** : 16 fiches. `HAS_PARKINSON_2016` (annexes 5-6, PDF transmis) **mise à jour** par
`NICE_NG71_2017` et `DGN_PARKINSON_2024` (texte intégral PMC) : lévodopa 1re (`LDOPA_PARK`, aussi pour carbidopa et
bensérazide) ; RCP découpé en `parkinson_debut` (agoniste / IMAO-B sans rang) et `parkinson_fluctuations`
(`PARK_ADJ1`, 2e) ; amantadine `parkinson_dyskinesies` 3e et `parkinson_monotherapie` « éviter » (DGN) ;
anticholinergiques `PARK_ANTICHOL` (HAS 3e + « éviter » DGN/NICE) et `STOPP_ANTICHOL_NL` (p. 21). EAN 2025 en note
(`NOTE_EAN`), non publiée. Sans fiche : benztropine, orphénadrine.

**Lot 6a-2 — démences (7.15)** : 6 fiches. `NICE_NG97_2018` (1.5) + START p. 35 : IAChE 1re (`IACHE_ALZ`), mémantine 2e
dans la forme modérée ; DCL et démence parkinsonienne (NG71 1.5) en hors AMM sauf rivastigmine gélules (AMM PDD).
`HAS_CT_ALZHEIMER_2016` (SMR insuffisant) en **note** (`NOTE_HAS_ALZ`), jamais en « éviter ». Nootropiques :
`NOOTROPE_DEMENCE` (STOPP p. 20) sur une indication hors AMM « démence ». La clé d'une fiche est la DCI **exacte** de
`MASTER_DB` (« Donépézil », accentué).

**Lot 6a-3 — épilepsie (7.25)** : 14 fiches. `NICE_NG217` (PDF à jour, 5.1-5.2) : constantes `EPI_FOC_1` (1re),
`EPI_FOC_2MONO` / `EPI_FOC_ADD1` (2e), `EPI_FOC_ADD2` (3e), `EPI_FOC_ADD3` (4e), `EPI_TCG_*` pour les tonico-cloniques
(valproate 1re chez l'homme et la femme sans possibilité de grossesse). `HAS_EPILEPSIE_2020` dans `NOTE_EPI` (R68 ne
hiérarchise pas). Indications découpées `epilepsie_focale` / `epilepsie_generalisee` (lamotrigine comprise) ; celle
des gabapentinoïdes garde l'id `epilepsie` (précision `indication_gaba`).

**Lot 6a-4 — vertiges, antiémétiques (7.35)** : 5 fiches. `AAO_HNS_MENIERE_2020` (énoncés KAS) : bétahistine KAS 9
(entretien, option, `rang: null`), méclozine KAS 7 (cure courte en crise). `BEERS_2023` (tableau 2 p. 2057) : méclozine et
dimenhydrinate « éviter ». Flunarizine 2e ligne par son RCP ; métopimazine sans place. Sans fiche : cinnarizine,
prochlorpérazine (aucune spécialité française). Lot 6a terminé.

**Lot 6b-1 — antidépresseurs restants (7.45)** : 13 fiches. `TCA_EDM` (STOPP p. 18 rang 2 + consensus 2026 items 9/14/40
« éviter ») et `TCA_DN` (SFETD) pour les tricycliques ; `NOTE_IMAO` (dernier recours, discussion p. 9). Eskétamine 3e et
iproniazide 2e par leur RCP. Sans fiche : amoxapine, désipramine, nortriptyline, desvenlafaxine.

**Lot 6b-2 — benzodiazépines, hypnotiques, anxiolytiques (7.55)** : 20 fiches. `BZD_LONGUE_TNC` (SPC p. 51, 95 : diazépam,
clorazépate), `HYPNO_BZD` (2e intention, p. 51-52), `AH1_BEERS` (« éviter », p. 2057) ; `NOTE_BEERS_BZD` / `NOTE_BEERS_HYPNO` en
note seulement. Mélatonine (p. 79-80) et midazolam s/c (p. 95-96, hors AMM) sans rang. Sans fiche : nordazépam, méprobamate,
zaleplon.

**Lot 6b-3 — antipsychotiques restants (7.65)** : 16 fiches. `PHENO_PSY` (STOPP D21, 2e ligne), `SPC_FOND_AP1(ref, texte)`
(indication hors AMM « fond des SPC » en « éviter », SFGG p. 38/42), `NOTE_AP_RETARD` (p. 41). Amisulpride 1re dans la
schizophrénie tardive (p. 41) ; pimavansérine en AAC (`ANSM_AAC_PIMAVANSERINE`). Lot 6b terminé.

**Lot 7a — antisécrétoires, pansements, rifaximine (7.75)** : 11 fiches. `HAS_CT_IPP_2020` (synthèse p. 9-13, section 09 non
relue) : constantes `ANTISEC_UGD` (IPP ou anti-H2 1re, p. 9), `IPP_HP`, `IPP_AINS_PREV` (patient à risque, avec START p. 31),
`IPP_AINS_CICAT`, `IPP_ZE`, `IPP_RGO` (antiacide/alginate/anti-H2/IPP **sans rang**, p. 11), `IPP_ENTRETIEN` (sans rang),
`IPP_OESO` (START p. 30, 1re) ; `IPP_ASPIRINE` hors AMM (START p. 31) ; STOPP p. 14 dans `NOTE_IPP`. Rifaximine 2e
(`EASL_EH_2022` p. 813, en ajout au lactulose, depuis 8.56 ; lactulose et lactitol 1re dans l'EH minime, p. 812). Pantoprazole : les indications du 20 mg portent leur `rcp`. Sans fiche :
ranitidine (retirée).

**Lot 7b-1 — laxatifs (7.85)** : 10 fiches. `LAX_OSMO` (START p. 30), `LAX_OPIO` (START p. 41), `LAX_FIBRES` (START p. 30) ;
protocole de la constipation du carnet (p. 32, source `STOPP_START_2024`) : macrogol 1re, bisacodyl 2e en ajout. Paraffine :
« éviter » Beers 2023 p. 2062. Macrogol : `precision: { indication_peg }` sur `constipation` / `preparation_colique` (Moviprep).
Sterculia sous opioïde : START p. 41 en note seulement (alerte d'obstruction des mucilages, `SUP_LEST_02`).

**Lot 7b-2 — antiémétiques, antispasmodiques (7.95)** : 13 fiches. `MASCC_ESMO_2023` : `CINV_NK1` (aprépitant, fosaprépitant,
1re en association), ondansétron 1re (risque modéré), métoclopramide sans rang (risque faible). Beers 2023 p. 2062 en « éviter » :
métoclopramide (indication symptomatique seulement — l'oncologie garde la MASCC, Beers en note), scopolamine (mal des
transports), clidinium. Sans fiche : casopitant, dicyclomine, propanthéline. Lot 7 terminé.

**Lot 8a — BPCO et asthme (8.05)** : 19 fiches. Indications découpées par la précision `composition` (`seul`, `laba`, `ics_laba`,
`triple`) ; chaque association porte son `rcp`. BPCO : `BPCO_BD1`, `BPCO_DOUBLE` (1re), `BPCO_TRIPLE` (2e), `BPCO_ROFLU` (3e) —
carnet GOLD 2023 p. 37-38 (source `STOPP_START_2024`) ; `BPCO_EXAC_BD` (`GOLD_2026` p. 41). Corticoïde + LABA dans la BPCO :
`NOTE_ICS_LABA_BPCO`, sans ligne. Asthme (`GINA_2026`) : `ASTHME_ICS_FORMO` 1re, les autres sans rang ; théophylline « éviter ».
Piège : les constantes posées avant `EDM_TNC_IRSN` ne peuvent pas employer `SS`, déclaré plus bas — écrire `'STOPP_START_2024'`.

**Lot 8b — antihistaminiques, antitussifs, sevrage tabagique (8.15)** : 17 fiches. `AH2_UCS` (`SFD_UCS_2019`, 1re dans l'urticaire
chronique ; une seule ligne, la quadruple dose dans le texte — deux rangs d'une même source feraient une fausse divergence) ;
rhinite sans place (`NOTE_AH2_RHINITE`). `AH1_ALLERGIE` (STOPP p. 18, 2e) + `AH1_BEERS` pour les molécules que Beers nomme ;
alimémazine et prométhazine « éviter » (STOPP p. 18, RCP 4.4). `HAS_TABAC_2014` : nicotine 1re, varénicline et bupropion 2e.
Sans fiche : carbinoxamine, clémastine, bromphéniramine. Lot 8 terminé.

**Lot 9 — urologie et néphrologie (8.25)** : 20 fiches. `HBP_A1_EAU` (EAU 2026 homme 5.2.1, 1re) + `HBP_ALPHA` (STOPP p. 25,
« éviter » chez le chuteur, sauf silodosine) ; `HBP_5ARI` sans rang (EAU 5.2.2, START p. 39). `HAV_ANTIM` : 1re après rééducation
chez la femme (EAU 2026 femme 4.1.4.b.1.d), sans rang chez l'homme ; le chuteur (STOPP p. 25) est dit dans `NOTE_ANTIM` (8.26 : « éviter » jugé trop
strict), avec STOPP p. 23 et Beers tableau 3. Desmopressine : nycturie « éviter » (RCP 4.3 ≥ 65 ans, Beers p. 2062). `PDE5_DE` (START p. 39).
Bicarbonate : `KDIGO_CKD_2024` PP 3.10.1, sans rang. Le carnet place le critère « α-bloquant chez le chuteur » p. 25 (pas p. 24).

**Lot 10 — os, vitamine D, calcium, vitamines (8.35)** : 15 fiches. `OPM_BP` (`SFR_GRIO_OPM_2018` encadré 3, 1re sans hiérarchie :
alendronate, risédronate, acide zolédronique, dénosumab) + `OPM_START` (START p. 34, sans rang) ; acide zolédronique 1re après
fracture de hanche, tériparatide 1re si ≥ 2 fractures vertébrales ; raloxifène et romosozumab (`HAS_CT_EVENITY_2026`) sans rang.
L'ostéoporose cortico-induite n'est une indication que là où le RCP relu la porte (`NOTE_BP_CORTICO` sinon). `VITD_CARENCE`
(SFR p. 8, 1re ; START p. 34), `CA_APPOINT` (sans rang), `NOTE_ANALOGUE_D` (alfacalcidol, calcitriol ; START p. 33 pour le
calcitriol). Thiamine orale 2e (`EFNS_WERNICKE_2010` rec. 5). Sans fiche : pidolate de calcium.

**8.36 — documents transmis** : `ESC_ERS_HTP_2022` (sildénafil, tadalafil : 1re en association, Rec. Table 9, ou seuls avec
comorbidités cardiopulmonaires, Table 11) ; `GOLD_2026` = rapport complet (constantes BPCO sur p. 64-66 ; `BPCO_ICS_LABA` sans
rang, p. 69). Lot 11a (antibiotiques) écarté par Julien, référent antibiotique.

**Lot 12a — collyres antiglaucomateux, pilocarpine (8.45)** : 12 fiches. `EGS_2025` (Q3 p. 21 ; chapitre II.3 non lu) + `NICE_NG81` :
`PGA_1` (1re), `BB_COLLYRE` (2e, `NOTE_BB_COLLYRE` : RCP 4.3), `GLAU_AJOUT` (2e en ajout) et `GLAU_INTOL` (3e en monothérapie, que
le RCP des IAC et de la brimonidine réserve à l'échec des bêtabloquants). Tafluprost découpé selon le RCP (RCP britannique).
Pilocarpine : collyre 3e, fermeture de l'angle en note (EGS « Choosing wisely » n° 11), Salagen Sjögren 2e (`EULAR_SJOGREN_2019`).

**Lot 12b (8.55)** : 13 fiches. ARE sur `ESC_ERS_HTP_2022`, bosentan ulcères digitaux `EULAR_SSC_2023` (sans rang) ; pseudoéphédrine
« éviter » (`ANSM_VASOCONSTRICTEURS_2023`) ; mégestrol orexigène hors AMM « éviter » (STOPP p. 14, Beers) ; greffe rénale
`KDIGO_GREFFE_2009` (`GREFFE_ICN1/2`, `GREFFE_AP1/2`) ; lupus `LUPUS_IS` (rec. 3, 2e) et néphropathie lupique à part (deux rangs
d'une même source dans une indication feraient une fausse divergence) ; oncologie sans place (`NOTE_ONCO`). Sans fiche : belladone,
hyoscyamine.

**8.56-8.57 (10/12)** : `EASL_EH_2022` (PDF transmis, texte intégral) remplace AASLD/EASL 2014 (rifaximine 2e p. 813, lactulose 1re,
disaccharides 1re dans l'EH minime p. 812). Lot 11b écarté par Julien ; seule la terbinafine a sa fiche (`BAD_ONYCHO_2014`, onychomycose 1re).

**Modales de précision en file** : un import (OCR, texte libre) appelle `selectMed` plusieurs
fois, et chaque ouverture fermait la précédente — seul le dernier médicament se voyait
demander sa précision. Les ouvertures automatiques attendent leur tour
(`_precisionsEnAttente`), la modale annonce « Médicament 2 sur 3 », « Passer tout » vide la
file. Le clic explicite sur ✎ (`force`) passe devant.

**OCR — corrections de lecture** (`_corrigerLecture`, `ocr_module.js`), avant découpage :
mot coupé en fin de ligne recollé ; dosage collé détaché (« FORXIGA10mg ») **avant** de lire
un chiffre entre deux lettres comme une lettre (« F0RXIGA », « R1SPERIDONE ») ; DCI française
en « -ine » appariée à la DCI internationale de la base (« DAPAGLIFLOZINE » → Dapagliflozin),
exacte. « Vitamine » est un mot générique — il faisait lire toute vitamine D comme B12 ; une
lettre isolée (« B » de « B12 ») complète un nom exact mais n'autorise aucune faute.

## Import de texte libre — les cases cliniques aussi (4.93)

`text_extractor.js` ne cherchait que les pathologies de `MASTER_DB.PATHOLOGIES`. Or chutes,
prothèses, sonde à demeure, constipation chronique sont des **cases à cocher** : « chutes à
répétition » et « Prothèse Hanche dte » d'une observation réelle restaient sans proposition.
Table déclarée `CASES_CLINIQUES` (id de case, libellé, motifs sur le texte normalisé), groupe
« ☑️ Cases cliniques » dans l'aperçu, application par `setCase` (coche + `change`), négation
lue comme pour les pathologies. **« PTH » seul est aussi la parathormone** : il ne vaut
prothèse qu'avec un côté (« PTH droite ») ; « prothèse … hanche » suffit.

Même texte : l'apostrophe typographique (« Maladie d’Alzheimer », U+2019) faisait manquer la
pathologie — `norm()` la ramène à l'apostrophe droite, un caractère pour un.

**Observation de 4.99** (seule l'ostéoporose était lue) : la pathologie « Cancer / Tumeur
solide » n'avait pour synonymes que « cancer, néoplasie, tumeur » — carcinome,
adénocarcinome, sarcome, mélanome, métastase ajoutés ; « douleurs neuropathiques » rejoint
« Douleur chronique » (`PAT_054`) ; et la tolérance aux fautes ne portait que sur un mot isolé,
si bien que « Troubls du sommeil » échappait à « troubles du sommeil ». `findFuzzyHits`
compare désormais aussi les **expressions** mot à mot (une faute par mot de 6 lettres et
plus, deux dès 9, mots courts exacts) ; la lecture est proposée en « fuzzy », non exacte.
Restent non lus, faute de pathologie en base : néphrectomie (rein unique), **splénectomie
(asplénie — vaccinations)**.

## Onglet Vaccination

Relevé du carnet vaccinal du sujet âgé. Module dédié : `app_vaccination.js` (chargé
après `app_psy_scores.js`), conteneur `#vaccination-container` dans `tab-vaccination`
(présent dans les deux UIs), modèle `window.vaccinationData`.

**Quatre statuts, dont un qui n'est pas un détail d'ergonomie** : `fait` (avec date),
`a_faire`, `refus`, et surtout **`inconnu`** — le cas le plus fréquent en pratique,
quand le carnet n'est pas disponible. Un vaccin dont on ne sait rien n'est ni fait ni à
faire : le noter « à faire » expose à une injection redondante, le noter « fait » à une
absence de protection tenue pour acquise. Le rapport lui consacre donc sa propre
rubrique, « statut non documenté — à vérifier au carnet ».

- **Invariant statut/date** : quitter `fait` purge la date. Une date de vaccination sans
  vaccination faite est une contradiction que l'export irait imprimer. Testé, et validé
  par mutation.
- Liste de référence pré-remplie au statut `inconnu` (grippe, pneumocoque, COVID-19,
  dTP, zona, VRS) — **repères de périodicité, non des recommandations opposables** : le
  calendrier vaccinal en vigueur prévaut. Le pré-remplissage est non destructif.
- Les trois critères START v3 sur les vaccins (`IN_L01`, `IN_L02`, `IN_L03`) sont
  déclarés `type: "manual_review"` : le moteur les rejette d'emblée et ils ne se
  déclenchent jamais (ils font partie des 13 règles indéclenchables par construction).
  Cet onglet est l'endroit où cette revue manuelle a lieu.
- Sérialisé dans l'export JSON (clé `vaccination`), purgé par `resetPatient()`, intégré
  au PDF de synthèse sur toggle explicite (`buildVaccinationReportBlock`).
- `app_vaccination.js` est chargé par `oracle_harness.js` : ses invariants sont testables
  sans navigateur, contrairement à PAAM et à l'avis pharmaceutique.

## Maladie psychiatrique primaire chronique (psychogériatrie)

Patients gériatriques porteurs d'une pathologie psychiatrique **chronique
ancienne** (antérieure à 65 ans), indépendante du vieillissement (ex.
schizophrène de 75 ans malade depuis ses 20 ans).

- 15 pathologies `PAT_055`→`PAT_069` (catégorie `Psychiatrie chronique`),
  avec entrées `PATHOLOGY_RULES_DB` + `PATHO_SYNDROME_MAP` (axées maintenance).
- Cascade UI « Maladie psychiatrique primaire chronique » (`chkPsyChronique`)
  dans les deux UIs — 15 checkboxes `chkSchizoChronique`, `chkBipolaireI`, etc.
- Contextes-clés générés : `psychose_chronique`, `trouble_thymique_chronique`,
  `psychiatrie_primaire_chronique`.

**Recontextualisation des PIM (Bloc 2)** : quand `psychose_chronique` /
`trouble_thymique_chronique` est présent, certaines alertes « à éviter »
gériatriques sont **requalifiées** (et non masquées) en « traitement de fond
à surveiller, ne pas déprescrire » via `recontextualiserPsychiatrieChronique()`
dans `app_analysis.js` (allowlist stricte d'IDs : `EV_B18`, `EV_D05`, `EV_D16`,
`EV_K02`, `EV_PRISC_02` + doublon antipsychotique). **Ne jamais** y inclure une
alerte de sécurité dure (QT, Parkinson/DCL, dysphagie). Le rendu du bandeau est
dans `renderSingleAlert()` (geria_engine_v2.js) via `a._recontextualise`.

**Surveillance dédiée (Bloc 3)** : 7 règles `SUP_PSYC_01`→`SUP_PSYC_07`
(`RECOS_SUPPLEMENT`), gatées sur `psychiatrie_primaire_chronique` /
`trouble_thymique_chronique` (sauf clozapine `age_min: 65`, LAI sur contexte,
tabac sur contexte) : **plan de surveillance de l'antipsychotique au long cours**
(`SUP_PSYC_01` — dyskinésie tardive/AIMS, métabolique, ECG-QTc + prolactine : trois règles
fusionnées en une, leurs trois titres commençant tous par « Antipsychotique au long
cours : » et sortant côte à côte ; la fusion a imposé de retenir l'**union** des périmètres,
ce qui donne enfin une surveillance métabolique et cardiaque aux psychoses d'apparition
tardive), lithium au long cours (rein/thyroïde/parathyroïde),
clozapine du sujet âgé, tabac↔clozapine/olanzapine (CYP1A2, `SUP_PSYC_06`),
antipsychotique retard LAI/dépôt (`SUP_PSYC_07`, contexte `antipsychotique_lai`
via `chkAntipsyLAI`). Complètent la recontextualisation sans dupliquer
SUP_PIMC_03/11.

**Symétrie thymique (Bloc 2)** : `trouble_thymique_chronique` requalifie
`EV_K08` (antidépresseur chuteur) et `EV_K05` (antiépileptique chuteur, garde
`requiert_med_keys` = vrai thymorégulateur présent, sinon ne touche pas p. ex.
une gabapentine antalgique).

**Rigueur chronicité (`psyOnsetAge`)** : champ « âge de début » dans la cascade.
Si ≥ 65 → forme tardive → les contextes `_chronique` ne sont PAS générés
(pas de recontextualisation), contexte `psychiatrie_debut_tardif` à la place.
Câblé dans `_pushPsy()` (app_analysis.js) + hash mémoïsation + reset.

**Scores psychiatriques** : `app_psy_scores.js` (chargé après `app_paam.js`) —
AIMS (dyskinésie tardive, critère Schooler-Kane) + syndrome métabolique
(NCEP ATP III, TG/HDL depuis la bio + tour de taille/TA saisis). Conteneur
`#psy-scores-container` (onglet Scores exp., non écrasé par
`analyserPrescription`). `window.psyScoresData` purgé par `resetPatient()`,
sérialisé en JSON. Export **« Plan de surveillance psychiatrique »**
(`exporterPsySurveillancePDF()`) : diagnostics + traitements de fond +
calendrier de surveillance daté (modèle PAAM).

## Pathologies ombrelles — présentes pour les règles, invisibles à l'affichage

La cascade « Troubles cognitifs » impose de cocher le parent (« Syndrome démentiel »,
`PAT_010`) pour révéler le type : cocher « Maladie d'Alzheimer » faisait donc apparaître
**deux comorbidités**, le générique et le type.

L'ombrelle ne peut pas être retirée de l'analyse : huit règles la citent. `PATHO_OMBRELLES`
et `comorbsAffichables()` (`utils.js`) la retirent du **seul affichage** — pastilles,
synthèse texte, PDF — dès qu'un type plus précis est déclaré. Même principe que le diabète
non précisé, masqué du sélecteur.

**Piège corrigé au passage** : `PAT_041` (démence vasculaire) et `PAT_042` (mixte) ne
figuraient dans **aucune** liste `comorbs_any` des huit règles de la démence — elles ne
fonctionnaient que parce que la cascade cochait aussi le générique. Dépendance invisible,
et fatale le jour où l'on retirerait l'ombrelle « pour simplifier ». Les deux sont
désormais citées partout, et un test vérifie que chaque sous-type déclenche seul les mêmes
règles que l'Alzheimer.

`COMORB_CASCADE` (`app_ui.js`) relie les deux chemins de saisie : choisir un type dans la
liste déroulante coche la case correspondante, coche son parent et déroule la cascade —
sans quoi les questions sur les symptômes psycho-comportementaux restaient inaccessibles
à qui passait par la liste.

## Un fait clinique, deux chemins de saisie — le même état

Une pathologie se déclare soit par la **liste déroulante** des comorbidités, soit par une
**case à cocher**. Les deux alimentaient `activeComorbs`, mais seule la case poussait le
`contexte_clinique` : déclarer « dysphagie » par la liste ne générait pas `dysphagie`, et
les règles qui en dépendent restaient muettes. Mesuré avant correction — `EV_F07` sur une
dysphagie, `EV_B04` et `EV_D17` sur une bradycardie, `SUP_DEP_060`/`SUP_DEP_065` en soins
palliatifs, `IN_D02` sur une dépression, `SUP_PSYC_01` à `03` sur une schizophrénie
chronique. **Le résultat dépendait du chemin de saisie, jamais du dossier.**

`CASE_EQUIVALENTE` + `_declare()` (`app_analysis.js`) rendent les deux chemins
équivalents : un contexte naît du FAIT. Le même défaut existait un niveau plus bas sur
`fragiliteSevere`, qui lisait `isChecked('chkPalliatif')` en dur.

**Trois cases restent volontairement hors de la table** — elles ajoutent une
QUALIFICATION que la comorbidité ne porte pas, et l'inférer serait affirmer un terrain
non déclaré :
- `chkDialyse` : être dialysé est un stade, pas la maladie rénale (`PAT_029`) ;
- `chkScaAigu` / `chkStent` : `PAT_004` est le syndrome coronarien **chronique** ;
- `chkHtaNonControlee` : « HTA » n'est pas « HTA non contrôlée » — c'est précisément la
  distinction qui gate `EV_D03`.

Le test correspondant vérifie les deux sens : équivalence là où elle est vraie, et
**non-inférence** là où elle serait fausse.

## Retirer une comorbidité doit la retirer POUR DE BON

Retirer la pastille d'une comorbidité puis relancer l'analyse rendait **exactement le
même résultat**. Deux défauts se cumulaient, et le premier est le plus grave qui soit
dans cette application : **l'écran et l'analyse divergeaient** — plus de pastille à
l'écran, la pathologie toujours comptée dans le raisonnement.

1. **La case à cocher qui déclare la pathologie restait cochée**, et la boucle
   d'auto-injection de `_buildPatientContext` repoussait le `PAT_xxx` dans
   `activeComorbs` à l'analyse suivante. C'est la contrepartie du principe « un fait
   clinique, deux chemins de saisie » : les deux chemins déclarent le même fait, donc
   **retirer le fait doit retirer les deux**. `removeComorb()` décoche désormais toute
   case qui déclare la pathologie retirée — un retour **visible**, préférable à un
   registre de rétractations invisible qui ferait de nouveau diverger l'écran et
   l'analyse. Plusieurs cases peuvent déclarer la même pathologie (`chkStent` et
   `chkScaAigu` pour `PAT_004`) : elles sont toutes décochées, sans quoi l'une d'elles
   la ferait revenir seule.
2. **`activeComorbs = activeComorbs.filter(…)` REMPLACE le tableau** au lieu de le
   modifier, ce qui rompait l'alias posé par `patient_state.js`
   (`let activeComorbs = PatientState._internals.comorbs`) : après le premier retrait,
   les deux pointaient sur des tableaux différents. Aucun consommateur ne lisait encore
   `PatientState`, mais la « source unique de vérité » n'en était plus une. Le retrait
   se fait **en place** (`splice`), pour `removeComorb` comme pour `removeMed`.

La table `CASE_PATHOLOGIE` (`utils.js`) est le point de passage unique, lue dans les
**deux sens** : `_buildPatientContext` l'emploie pour injecter, `removeComorb` pour
inverser. Elle vivait en local dans `app_analysis.js`, donc inaccessible à l'interface —
c'est ce qui rendait l'inversion impossible.

**Ce défaut n'est pas atteignable par le harnais Node** : il vit dans l'état de
l'interface (case cochée, ordre des appels). Il est couvert par
`tools/tests_ui_playwright.cjs`, validé par mutation dans les deux sens.

## « Nouveau patient » ne laisse rien du dossier précédent

`resetPatient()` (`app_core.js`) tient des listes **nommées** de champs, et chaque ajout à
l'interface pouvait y échapper sans bruit. Après « Nouveau », restaient à l'écran la
**synthèse** du patient précédent (`alertes-synthese` manquait à la liste des conteneurs
vidés — c'est l'onglet ouvert par défaut), le **texte libre** importé, le **commentaire au
prescripteur** (qui partait dans le PDF du patient suivant), quatre cases cliniques
(institution, confinement, arthrose, insuline en « sliding scale ») et les unités B12/B9.

Invariant (test Node) : **tout `input`/`textarea`/`select` des deux interfaces est nommé dans
`resetPatient()`, ou déclaré dans `PREFERENCES`** (réglages et modes d'affichage, qui doivent
survivre) ; tout conteneur `alertes-*` y est vidé. Un champ ajouté sans y penser fait échouer
le test. Validé par mutation. Le scénario réel (analyse puis « Nouveau ») est rejoué dans
Chromium par `tools/tests_ui_playwright.cjs`.

## Une case qui qualifie un médicament se demande avec le médicament (4.95)

« Aspirine > 100 mg/j » et « insuline sliding scale seule » étaient deux cases des
paramètres cliniques, loin de la ligne qu'elles qualifient. Elles sont désormais demandées
dans la fenêtre de précision : **posologie** pour l'aspirine (famille `aspirine`), **schéma**
pour une insuline rapide ou humaine (`schema_insuline` : basal-bolus / correction seule).
`CASE_PRECISION` + `caseParPrecision()` (`utils.js`) rendent la précision équivalente à la
case dans `_declare()` ; `_refleterCasesPrecision()` (`app_ui.js`) coche ou décoche la case
pour que l'écran le montre, et la décoche quand plus aucun médicament concerné n'est
prescrit. « Seule » : une insuline basale prescrite à côté dément le schéma déclaré.

**Défaut trouvé au passage** : la case aspirine poussait aussi `risque_hemorragique` et
`atcd_hemorragie` et comptait 2 points « saignement » dans ORBIT-AF. Une dose n'est pas un
saignement : STOPP C2 sortait en rouge (« saignement spontané récent »), ainsi que les règles
ISRS + anticoagulant « après hémorragie majeure ». Elle n'arme plus que STOPP C1.

## Une précision est une donnée clinique, pas un détail d'affichage

`_collectPatientData()` sérialisait `{dci, classe, label, core_id}` — **sans
`precisions`**. Recharger un dossier exporté perdait donc la précision saisie, en
silence. Or c'est elle qui distingue le méthotrexate hebdomadaire de l'oncologique, le
macrogol de la préparation colique, l'amphotéricine B buvable de l'injectable, et
l'indication du diurétique de l'anse. Perdue, l'application retombe sur le **défaut par
défaut — la forme la plus exposante** — ou, pire, **réarme une règle qu'une précision
avait désarmée** (`IN_H09` et `SUP_PIMC_04` sous méthotrexate haute dose). Sérialisée et
relue des deux côtés, pour `meds` comme pour `suspended`.

## Un médicament, une carte ; une interaction, une ligne

Dossier réel : 13 médicaments, et **trois molécules produisaient huit cartes** dans
l'onglet « éviter » ; l'onglet Interactions et le thésaurus ANSM se répétaient l'un
l'autre. Cinq causes, aucune devinée par ressemblance de texte :

1. **Un hypnotique Z n'est pas une benzodiazépine.** La clé `benzodiazepine` désigne
   « benzodiazépines ET apparentés » (c'est son alias). STOPP v3 sépare pourtant les deux
   familles : D8/K1 pour les benzodiazépines, D11/K4 pour les Z. Une zopiclone déclenchait
   donc les quatre critères, dont deux titrés « Benzodiazépine ». Classe
   `benzodiazepine_stricte` (17 molécules, **sans `classeMatch`** : le libellé des Z dit
   « non-benzodiazépine » et une sous-chaîne les y ferait rentrer), employée par `EV_D08`
   et `EV_K01`. Le titre d'`EV_D08` disait « ou Z-drug » ; sa condition et son message ne
   l'ont jamais dit.
2. **Deux critères, une molécule, une conduite : une carte.** `GRP_ZDRUG` passe en
   `merge_display` (comme `GRP_TCA`) — D11 (durée) et K4 (chutes) sortent sous une seule
   carte, le second message en complément. `EV_K04` figurait AUSSI dans `GRP_BZD_GENERAL`,
   et `enrichRuleWithCrossRef` retient le premier groupe trouvé : il atterrissait là.
   `deduplicateAlerts` prend désormais pour base le membre le plus **grave**, pas le
   premier rencontré — une fusion ne doit jamais pouvoir baisser l'alarme.
   `GRP_BZD_GENERAL` est passé à son tour en `merge_display` (arbitrage du prescripteur) :
   sous lorazépam chez une chuteuse, « ≥ 4 semaines » et « chuteur » faisaient deux cartes
   rouges pour une seule conduite. Le critère « insuffisance respiratoire » (G04) reste
   lisible dans la carte fusionnée, et la base du membre le plus grave garantit qu'il ne
   peut pas être rétrogradé — un test le vérifie.
3. **Une cascade exige un médicament de cascade.** L'entrée « BZD → somnolence/chutes »
   avait `cascade: []` et sortait sur l'hypnotique seul : elle redisait les critères STOPP
   sous un nom qui n'était pas le sien. Retirée.
4. **Absorption déclarée** — `ABSORPTION_DECLAREE` (`app_analysis.js`) pour les règles
   dont le MOTIF couvre une clause de pathologie qu'elles ne citent pas dans leur
   condition. Seule entrée : `EV_F02` ↔ ostéoporose (son message nomme les fractures).
   Le motif de la clause est reporté sous la règle, rien n'est perdu.
5. **« FER » captait 23 molécules, dont 20 sans fer** — par « ré-FÉR-ence » dans leur
   libellé (macrogol, allopurinol, amoxicilline, fosfomycine, cétirizine…), « FER-menté »,
   « inter-FÉR-ent », « calci-FÉR-ol ». Le garde des clés courtes existait dans
   `matchesDrugClass` et manquait dans `matchesDrugClassAnsm`. Un terme < 4 caractères ne
   matche plus par sous-chaîne ; il passe par un alias déclaré
   (`_ANSM_TERME_COURT = { fer: 'feroral' }`) — les interactions ANSM « fer » sont
   d'absorption digestive, donc du fer oral. Le denylist sur `…calciferol` traitait un
   symptôme.

### L'interaction est une paire

La base décrit chaque association depuis ses **deux** molécules, et le thésaurus ANSM en
ajoute une troisième lecture dans l'onglet voisin. Les cartes `ddi_interact_v2` sont
désormais **collectées** puis rendues une fois toutes les sources lues (`_cartesV2`,
`_paireVue`) :

- la paire vue depuis la seconde molécule est repliée sous la première ; son commentaire
  reste (« Vu depuis … ») s'il apporte autre chose ;
- la paire ANSM déjà présente est repliée sous la même ligne, **texte officiel inchangé**,
  niveau et source affichés — la transcription est déplacée, pas réécrite ;
- la gravité retenue est la **plus forte** des lectures, et un verdict de contre-indication
  absolue déclaré depuis l'autre côté est **porté** par la ligne qui reste (sans quoi
  « CI ABSOLUE — VÉRAPAMIL » disparaissait sous la carte du partenaire — trois dossiers) ;
- l'onglet ANSM **dit** ce qu'il a confié à l'autre, et ne prétend plus « aucune
  interaction » quand il les a toutes confiées ;
- le **titre suit la nature, la couleur la gravité** : une association recommandée qui
  reçoit la lecture BNF « majeure » (spironolactone + IEC) devient rouge et reste titrée
  « Association à surveiller ».

Mesuré sur les 112 dossiers : **72 → 55 cartes** d'interactions, **aucune** gravité
abaissée, **aucune** contre-indication perdue.

## Dopathérapie : une ligne « Lévodopa », plusieurs médicaments

La lévodopa ne se prescrit jamais seule — inhibiteur de la dopa-décarboxylase (bensérazide :
Modopar ; carbidopa : Sinemet), parfois inhibiteur de la COMT (entacapone : Stalevo,
Lecigon), parfois en pompe (Duodopa, Lecigon, Vyalev). Saisie seule, elle faisait
**disparaître de l'analyse tout ce que portent ses partenaires** : dans la base, c'est la
fiche **carbidopa** qui porte la contre-indication absolue avec les IMAO non sélectifs
(linézolide compris) et l'antagonisme des neuroleptiques, la fiche **entacapone** la sienne.

- Précision `association_dopa` (famille `levodopa` dans `medPrecisionFamily`, `^lévodopa$`
  — la méthyldopa est un antihypertenseur). Table `DOPA_ASSOCIATIONS` (`utils.js`) : pour
  chaque association, les **partenaires tels qu'ils existent dans `MASTER_DB`**.
- **Les fiches des partenaires rejoignent celle de la lévodopa** dans l'onglet
  Interactions, la ligne disant « porté par la carbidopa déclarée dans l'association » ;
  une entrée qui vise exactement les mêmes molécules qu'une entrée de la fiche hôte n'est
  pas répétée (égalité d'ensembles, pas de texte). Côté partenaire et côté thésaurus ANSM,
  la ligne est reconnue par toute sa composition déclarée (`_composants`).
- **Trou de données comblé** : la CI IMAO non sélectifs appartient à la lévodopa (RCP
  Modopar / Sinemet, 4.3) et manquait à sa fiche — sous Modopar, rien ne sortait.
- **Fiche `Benserazide`** (RCP Modopar 4.2/4.3/5.2) : partenaire de l'association Modopar.
  Elle ne porte **que** la CI IMAO non sélectifs, dont l'ensemble de `dcis` est identique à
  celui de la lévodopa — donc repliée, jamais une seconde ligne. Les interactions fer et B6
  sont celles de la lévodopa/carbidopa : ne pas les lui prêter (un test le vérifie).
- **L'iproniazide** (Marsilid), seul IMAO non sélectif commercialisé en France, manquait à
  la CI IMAO des trois fiches : lévodopa + Marsilid ne sortait pas.
- **Doublons déclarés** (`DOUBLONS_DOPA`) : Stalevo + entacapone/opicapone (double
  inhibition de la COMT) ; Sinemet + carbidopa (double saisie, informatif) ; Modopar +
  carbidopa (deux inhibiteurs de la décarboxylase).
- **« Fer » trouvait « cholécalci-FER-ol »** dans le matching `ddi_interact_v2` : la fiche
  lévodopa annonçait une chélation avec la vitamine D. Même garde des clés courtes que le
  thésaurus, par l'alias `_ANSM_TERME_COURT`.

### Le lien avec les pathologies parkinsoniennes

Deux règles affirmaient un terrain qu'elles ne vérifiaient pas :

- **`EV_D22`** titrait « tremblement essentiel bénin » sur la seule **absence** de maladie de
  Parkinson — donc aussi sur une DCL ou un syndrome des jambes sans repos, où ropinirole et
  pramipexole sont en première ligne. Elle dit désormais ce qu'elle constate, « sans
  indication déclarée », se tait sur `PAT_014` / `PAT_012` / `PAT_051`, et rappelle que
  c'est la pathologie déclarée qui permet de vérifier les contre-indications
  (neuroleptiques, métoclopramide). **Pas d'inférence** : on ne coche pas Parkinson parce
  qu'une lévodopa est prescrite, on le demande.
- **`SUP_STOP_015`** (STOPP D23, parkinsonisme iatrogène) décrit une **cascade** mais
  n'exigeait aucun agent causal — et sa clé `levodopacarbidopa` ne désignait aucun
  médicament : elle ne s'était donc jamais déclenchée sur la lévodopa. Elle exige
  désormais un pourvoyeur (neuroleptique, métoclopramide, métopimazine, flunarizine,
  cinnarizine) et se tait devant une pathologie qui justifie la dopathérapie. Le bloc
  « Cascades iatrogéniques » ne garde, pour les neuroleptiques, que les **correcteurs
  anticholinergiques** (trihexyphénidyle, tropatépine, bipéridène), que STOPP D23 ne
  couvre pas — sans quoi la même cascade sortait deux fois.

## Correcteurs de l'insuffisant rénal : bicarbonate, Kayexalate, Lokelma

Trois fiches (`Bicarbonate de sodium`, `Polystyrene sulfonate de sodium`,
`Cyclosilicate de zirconium sodique`), chacune sourcée sur son RCP. Trois points de câblage :

- **Une DCI composée s'écrit normalisée dans `drug_classes.js`** (`bicarbonatedesodium`,
  sans espaces) : `_DCI_SET` est comparé à la DCI passée par `sanitizeText`, et une forme
  avec espaces n'y est jamais trouvée — en silence.
- **Le thésaurus ANSM inverse l'ordre** (« SODIUM (BICARBONATE DE) ») : alias
  `sodiumbicarbonatede` de la classe `bicarbonate_sodium`, sans quoi la précaution
  d'emploi lithium + bicarbonate ne sortait pas. Validé par mutation.
- **Ne pas écrire « hypokaliémiant » dans le libellé d'une résine** : c'est un alias de la
  classe `diuretique`. Les libellés disent « traitement de l'hyperkaliémie ».
- Doublon `chelateur_potassium` dans `DUPLICATE_WATCH` (résine + cyclosilicate).
- Point ouvert : pas de paramètre « bicarbonate plasmatique » dans `MASTER_DB.BIOLOGIE`,
  donc pas de champ ni d'alerte sur la cible de 22 mmol/L — le suivi est écrit en clair.

## Laxatifs de lest : ispaghul, sterculia (4.96)

Deux fiches (`Ispaghul` — Spagulax, Psylia, Transilane, psyllium ; `Sterculia` — Normafibe,
ex-Normacol granulés), classe **`mucilage`**. Leur risque est **mécanique** (le mucilage
gonfle au contact de l'eau), d'où trois règles qui ne sortent que sur un terrain :
`SUP_LEST_01` dysphagie (contre-indication du RCP de l'ispaghul, rouge), `SUP_LEST_02` sous
opioïde ou lopéramide (obstruction, fécalome ; ne prévient pas la constipation des opioïdes),
`SUP_LEST_03` patient confiné (apport hydrique). Interactions d'absorption : espacer de
30 min à 1 h (lévothyroxine en orange, digoxine, AVK, carbamazépine, antidiabétiques).

**Piège de la Passe 2** : un premier alias `laxatifdelest` CONTENAIT « laxatif » ; la clé
générique `laxatif` (EV_SYND_048, opioïde sans laxatif) ne résolvait plus que les deux
mucilages — macrogol, lactulose et bisacodyl sortaient de la clé. Révélé par
`rule_keys_golden.json`. **Aucun alias ne doit contenir une clé générique employée par les
règles.** Un test vérifie que le macrogol reste un « laxatif ».

Sources lues par **extraits de recherche** (RCP ANSM, BDPM et Vidal injoignables depuis la
session) : à relire au RCP avant de tenir les formulations pour définitives.

## Douleur : contrôlée ou non (4.97)

Rien ne disait si la douleur était contrôlée. Champ **`douleurStatut`** (non évaluée /
absente / présente, contrôlée / non contrôlée) et deux scores facultatifs, **`douleurEN`**
(EN/EVA 0-10) et **`douleurAlgoplus`** (0-5), dans « Gériatrie & Syndromes » des deux UIs ;
export JSON, `resetPatient()`, hash. `douleurDeclaree()` (`utils.js`) est le point de passage
unique de la synthèse, de l'export texte et du PDF — et **l'absence d'évaluation est dite**
(« Douleur : non évaluée »), comme la date du bilan.

**Le statut est une déclaration, le score une mesure** : seul `non_controlee` produit le
contexte `douleur_non_controlee`. Un Algoplus ≥ 2 dit « douleur probable » (Rat 2011), pas
« douleur non contrôlée sous ce traitement » — il est affiché, jamais inféré en statut.
Trois règles : `SUP_DOUL_01` sans aucun antalgique, `SUP_DOUL_02` sous antalgique
(réévaluer prise, mécanisme, palier — START v3), `SUP_DOUL_03` avec troubles cognitifs
(cause d'agitation et de confusion, Algoplus ; SFGG 2024). Validées par mutation.

## Asplénie (5.10)

Pathologie **`PAT_070`** « Asplénie / splénectomie » (CIM-10 D73.0 ; synonymes splénectomie,
hyposplénisme — lue par l'import de texte), avec son entrée de recommandations : pénicilline V
1 MUI x 2/j au moins 2 ans après la splénectomie (au-delà si infection grave ou
immunodépression), vaccinations pneumocoque, méningocoques ACWY et B, Hib, grippe **selon le
calendrier en vigueur** (les schémas pneumococciques ont changé : ne pas les figer), fièvre =
urgence. Fiche **`Phenoxymethylpenicilline`** (Oracilline). `SUP_ASPL_01` (info) : asplénie
sans pénicilline V ni amoxicilline → prophylaxie **à discuter**, pas omission certaine.
Sources HCSP lues par source secondaire (SPILF/SFLS 2019, Vidal) : rapport HCSP non joint.

## Audit des cases cliniques — lot 1 corrigé (5.30)

`docs/audit_cases_cliniques.md` (méthode, constats) ; inventaire généré par
`node tools/inventaire_cases.cjs`. Doctrine : **le titre d'une règle dit le terrain que sa
condition vérifie** — sinon on ajoute la question, jamais on ne devine.

- `EV_H02` (AINS) et `EV_I06` (mirabégron) exigent l'**HTA non contrôlée** (case, ou PAS
  mesurée ≥ 160) : ils sortaient en rouge sur toute HTA.
- `EV_N01` n'évince plus le **paracétamol** dans l'hépatopathie ; `SUP_FOIE_01` (info) en dit
  la posologie (2-3 g/j, 2 g/j si décompensée, alcool, dénutrition — BASL 2022).
- `EV_N02` « cirrhose sévère » = **Child-Pugh B ou C** (contexte `child_pugh_bc`, calculé dans
  `_buildPatientContext` avec la même règle que la carte Scores : saisie manuelle, sinon cinq
  items, hépatopathie cochée sans score = C par prudence) ; `IN_M02` exige l'**encéphalopathie**
  (item du score, contexte `encephalopathie_hepatique`).
- `EV_SFGG_AD_03` : terrain `terrain_qt` (FA, bradycardie, QTc ≥ 470, K⁺ < 3,5 — item 30
  SFGG/SF3PA/SFPC 2026), **sans exception de dose** depuis 5.89 (item 30 suivi à la lettre,
  arbitrage du prescripteur). La dose (famille `isrs_qt`) reste demandée : elle arme
  `SUP_STOP_081` / `082` (citalopram > 20, escitalopram > 10 mg/j — plafonds RCP, item 18).
- `IN_M01` : un **antécédent** de MTEV n'est pas une indication d'anticoagulation — case
  `chkMtevActive` « MTEV en cours de traitement (< 6 mois) ou récidivante » (deux UIs).
- **Constantes** `patientFC`, `patientPAS`, `patientPASdebout` (deux UIs, export, reset, hash) :
  FC < 50 → `bradycardie` (STOPP B4), FC < 60 → `fc_inf_60` (STOPP D17, `EV_D17` lit l'un ou
  l'autre) ; PAS ≥ 160 → `hta_non_controlee` ; chute ≥ 20 mmHg au lever → hypotension
  orthostatique déclarée (`PAT_009`, comme le pont Child-Pugh → `PAT_034`).
- `SUP_SEPSIS_01` (« sick day rules ») : metformine, iSGLT2, diurétiques, sulfamides
  hypoglycémiants à suspendre en maladie aiguë (EV_N07 couvrait AINS, aminosides, IEC/ARA2).

## Audit des cases cliniques — lot 2 corrigé (5.50)

Gériatrie et syndromes. Même doctrine que le lot 1 (titre = terrain vérifié) :

- `EV_H03` (STOPP H3, « paracétamol non essayé ») se tait sous paracétamol ; `EV_H03`,
  `EV_H09`, `EV_D11` disent « (ou durée non précisée) » quand la durée n'est pas déclarée.
- `EV_D01` (tricyclique) ne nomme plus que démence / glaucome / hypotension orthostatique ;
  **`SUP_TCA_01`** (HBP, constipation chronique) rejoint `GRP_TCA` — une carte ; les chutes
  restent à `EV_K08`.
- `EV_G03` (LAMA) lit aussi l'HBP (`contexte_clinique_any`).
- `EV_B10` (« diurétique pour HTA » + incontinence) se tait sur indication de surcharge ou
  d'œdèmes déclarée.
- **`SUP_INC_01`** (Beers 2023) : doxazosine, prazosine, térazosine chez la femme
  incontinente (condition `sexe: "F"`) ; l'œstrogène systémique reste à `SUP_STOP_049`.
- `IN_F01` (START F1, RGO) lit `PAT_053` et non plus l'ulcère (`PAT_021`) : un ulcère guéri
  n'est pas une indication d'IPP au long cours.

## Audit des cases cliniques — lots 3 et 4 corrigés (5.60)

Rapport final et arbitrages restants : fin de `docs/audit_cases_cliniques.md`.

- `EV_D09` (BZD chez le dément) : `benzodiazepine_stricte` — la zopiclone n'y tombe plus
  (SFGG 2024 la retient 14-28 j à 3,75 mg) ; titre au terrain vérifié. Fusionnée sous la carte
  BZD (`GRP_BZD_GENERAL`) : un test lit son **message**, pas son identifiant.
- **Démence parkinsonienne `PAT_014`** ajoutée à `EV_D01`, `EV_D09`, `EV_D14`, `EV_I01` ;
  **MCI `PAT_043`** à `EV_D14`, `EV_I01` (Beers : « dementia or cognitive impairment ») ;
  **delirium `PAT_048`** à `EV_D14`, dont le titre le nommait. Le contexte `delirium` naît du
  fait (`_declare`), plus de la seule case.
- IAChE + bradycardie : `EV_D17`, `EV_D18`, `SUP_INT_008` en une carte (`GRP_IACHE_BRADY`).
- `IN_D03` : « stade à vérifier » (aucun MMSE saisi).
- **Catatonie** : `EV_D08` se tait (le lorazépam en est le traitement).
- **`SUP_BIP_01`** (CANMAT/ISBD 2018) : antidépresseur sans thymorégulateur dans un trouble
  bipolaire.

## Arbitrages de l'audit tranchés par le prescripteur (5.70)

- **A4 sténose aortique** (`EV_B20`) : un diurétique déclaré pour une SURCHARGE (`indication_diu`
  ic / irc / cirrhose / néphrotique) n'y est plus un antihypertenseur. Contexte
  `antihypertenseur_hors_surcharge`, calculé **molécule par molécule** (`app_analysis.js`) : un
  bêtabloquant associé garde l'alerte. Indication non précisée → forme la plus exposante (sort).
- **A6** : `chkArret` = post-arrêt cardiaque seul (`EV_N09`) ; **`chkCardioversion`** (deux UIs,
  reset, hash) → `cardioversion_fa` → `SUP_CV_01` (danger) sans anticoagulant (ESC 2024 AF :
  ≥ 3 sem avant, ≥ 4 sem après, quel que soit le CHA2DS2-VA).
- **A1** : `IN_D03` (START D3, IAChE) **retiré** — déremboursés en France depuis 08/2018.
  L'onglet guidelines (EAN 2023) reste une lecture de la littérature.
- **A2** : champ **`scoreMMSE`** (0-30, deux UIs, reset, export, hash ; le PAAM le lisait déjà
  sans qu'il existe). MMSE ≥ 10 saisi → `mmse_non_severe` fait taire `EV_SF06` (un nom de
  contexte ne porte pas de chiffre : l'audit INV-M ne lit que `[a-zA-Z_]`). Vide = non évalué, rien n'est inféré. Harnais : `analyzeCase({mmse})`.
- **A7** : `SUP_TCSP_01` (info) — TCSP (`PAT_050`) sous ISRS, IRSN, tricyclique ou mirtazapine.
  Source `AASM_RBD` (Howell, JCSM 2023) lue par abstract et communiqué seulement : les classes
  nommées ne sont **pas vérifiées au texte intégral** — d'où l'informatif.

## Audit des cases cliniques — lot 5 (5.82)

Dix cases n'avaient été relues dans aucun lot (recoupement inventaire ↔ rapport). Corrigé :
`IN_C02` ne propose plus d'antiagrégant sous AOD/AVK ; **`frailty_exclude` lit `finDeVie`**
(soins palliatifs, case ou `PAT_030`), pas seulement CFS ≥ 7 ; `SUP_STOP_010` absorbe `011`,
devient informative, se tait sur MTEV en cours/récidivante et sur FA ; la case « sliding scale »
est démentie par une insuline basale prescrite (contexte non produit), `SUP_STOP_053` en
quarantaine (doublon d'`EV_BEERS_02`). Arbitrages restants : fin de `docs/audit_cases_cliniques.md`.

**Arbitrages tranchés (5.83)** : la case `chkAvc` dit « AVC **ischémique** / AIT » (`PAT_008` = I63 ;
un AVC hémorragique recevait statine et antiagrégant) ; `IN_C02` se tait en soins palliatifs
(contexte `palliatif`) ; `IN_B10` ne propose pas de bêtabloquant sous diltiazem, vérapamil ou
digoxine (contrôle de fréquence de première ligne déjà assuré, ESC 2024 AF).

**Suite (5.84)** : `IN_D02` (START D2) ne sort plus que sous **tricyclique** — sans antidépresseur,
`IN_SFGG_AD_01` (sertraline) dit la même chose : une carte. `SUP_DLFT_01` (orange) :
anticholinestérasique dans une DLFT (`PAT_013`) — BAP 2017 (lue par source secondaire), Kaye 2010.
**La ligne de traitement se demande** (précision `ligne`, `app_ui.js`) quand un critère réserve une
molécule à la seconde ligne — l'ordonnance ne dit pas ce qui a été essayé avant. Famille
`tricyclique` (`indication_tca` + `ligne`) : `tca_apres_echec` fait taire `EV_SFGG_AD_08` et
`IN_D02`, `tca_hors_depression` (douleur, migraine…) `EV_SFGG_AD_08` seul (la dépression reste à
traiter). Phénothiazines (`_PHENOTHIAZINE_LIGNE`, champs `duree` + `ligne`) :
`phenothiazine_apres_echec` fait taire `EV_D21`. Non précisée → la règle sort. Pour l'étendre à
une autre molécule de 2e ligne : ajouter `ligne` à ses champs, produire un contexte
`<famille>_apres_echec`, le lire en `contexte_clinique_absent` — jamais une question sans règle qui
la lise.

**Bilan des 2e/3e lignes (5.85)** : `EV_D02` (STOPP D2) exige la dépression (`PAT_032`) et lit
`tca_apres_echec` / `tca_hors_depression` ; `EV_SFGG_AD_08` rejoint `GRP_TCA` (une carte).
**AVK** (`EV_C11`) : champ `ligne_avk` (1ère intention / AOD contre-indiqué — valve mécanique,
sténose mitrale — / après échec d'un AOD) → `avk_aod_exclu` ; DFG < 15 → `dfg_inf_quinze` (et
hémodialyse) ; le titre n'énumère plus d'exceptions non vérifiées. **Amiodarone** (`EV_B06`) :
`ligne` (cas particulier de la famille `antiarythmique`) → `amiodarone_apres_echec`, et
`med_absent` bêtabloquant / digoxine / vérapamil / diltiazem (comme `EV_B21`). **Antihistaminique
H1 de 1ère génération** : famille `antihistaminique_h1` (`indication_ah1` + `ligne`) ; hors
allergie (`antihistaminique_hors_allergie`) ou après échec (`antihistaminique_apres_echec`), `EV_D24` se tait et
**`SUP_AH1_01`** (Beers 2023, orange) dit que le risque demeure ; l'indication « insomnie »
(`antihistaminique_insomnie`) arme `EV_D25`, qui lit aussi `insomnie` (produit par `PAT_027`). 

**5.86** : familles `febuxostat` et `propylthiouracile` (champ `ligne`). `SUP_FEBU_02` (info, ACR
2020 rec. 10 forte : allopurinol en 1ère intention, MRC comprise) se tait après échec déclaré et
devant une maladie cardiovasculaire, où `SUP_FEBU_01` (orange, rec. 22 conditionnelle, CARES) parle
seul — la ligne ne fait pas taire ce risque. `SUP_PTU_01` (orange, ATA 2016 rec. 13 forte, nécrose
hépatique fulminante) se tait après échec du thiamazole. ACR et ATA lus au **texte intégral**.
**5.87 — IRSN / vortioxétine dans la dépression d'un trouble neurocognitif** : famille
`antidepresseur_seconde_ligne` (venlafaxine, desvenlafaxine, duloxétine, vortioxétine ; champ
`ligne`) → `antidepresseur_apres_echec`. `SUP_AD_TNC_01` (info) : dépression (`PAT_032`) + trouble
neurocognitif (démences `PAT_010`-`014`, `041`, `042`) sous l'une d'elles, ligne non précisée → la
sertraline (anhédonie, tristesse) ou la mirtazapine (anxiété, insomnie) sont la 1ère intention.
Source : recommandations **SFGG/FCM/SF3PA 2024 sur les SPC**, lues au texte intégral (p. 44-45 :
« les autres antidépresseurs, ISRS ou IRSNa, sont possibles en cas de résistance au traitement de
première ligne ») — périmètre **limité à la dépression des TNC**. **5.88 — consensus SFGG/SF3PA/SFPC 2026 lu au texte intégral** (Houix, *Eur Psychiatry*
2026;69:e72, tableau 2, 57 items) : hors TNC, `SUP_AD_LIGNE_01` (info) — IRSN (milnacipran compris)
ou vortioxétine dans une dépression, ligne non précisée → ISRS / sertraline (item 11) ou mirtazapine
(item 12) d'abord, IRSN après échec (item 13), vortioxétine en 2e ou 3e ligne (item 47) ; complément
exact de `SUP_AD_TNC_01` (`comorbs_absent` les démences : une carte). `SUP_IRSN_HTA_01` (orange) :
IRSN + `hta_non_controlee` (item 13 : « contre-indication des IRSN » ; item 28). Citations
corrigées : aripiprazole en **3e** ligne, 5-10 mg/j max (item 52, `EV_SFGG_AD_02`) ; vortioxétine
« si bénéfice cognitif » n'est pas dans l'item 47 (`EV_SFGG_AD_03`, `_05`). **Écart tranché en 5.89** :
l'item 30 ne prévoit aucune exception de dose sur terrain QT ; `isrs_qt_dose_basse` est retiré.
**5.90 — fluoroquinolones** (EMA 2018, art. 31, communiqué et annexe III lus au texte intégral) :
famille `fluoroquinolone` (champ `ligne`) → `fluoroquinolone_apres_echec`. `SUP_FQ_01` (info) :
dans les infections courantes, une fluoroquinolone ne vient que si les antibiotiques habituels ne
conviennent pas (allergie, résistance, échec — arbitrage du prescripteur) ; risque tendineux du sujet
âgé. Le libellé « après échec » de la question `ligne` dit aussi « contre-indication (allergie…) ».
**5.91 — alpha-1 bloquants** : `SUP_STOP_004` (comme antihypertenseur, HTA déclarée, se tait sur
HBP) reçoit l'urapidil ; `SUP_STOP_004b`, complément exact, le couvre sur HBP déclarée (il n'a pas
d'indication urologique). `EV_K09` (STOPP K9, carnet p. 25 « si hypertension » = terrain du
patient chuteur, pas indication) ne dit plus « antihypertenseur » ; `SUP_INT_005` exige `sexe: "F"`.
**5.92 — antihypertenseur central** : famille `antihypertenseur_central` (clonidine, moxonidine,
rilménidine, méthyldopa, guanfacine ; champ `ligne`) → `antihypertenseur_central_apres_echec` fait
taire `EV_B11` (carnet STOPP/START p. 9 : « sauf si intolérance ou inefficacité des autres
classes »). Pas de `med_absent` : une autre classe co-prescrite ne dit pas si elle a échoué.
**5.93 — prégabaline dans le TAG** : l'indication `indication_gaba` porte la ligne (`tag` /
`tag_apres_echec`) — un champ `ligne` serait posé aussi dans la douleur neuropathique, où elle est de
1ère ligne. `pregabaline_tag_premiere` (indication `tag`, ou TAG coché sans indication) arme
`SUP_GABA_TAG_01` (info, NICE CG113 : sertraline, puis ISRS/IRSN, prégabaline si intolérance ; lu
par source secondaire, site NICE injoignable).

## Anticoagulant oral + antiagrégant après SCA ou angioplastie (5.80)

La case « stent récent (< 6 mois) » ne permettait de juger aucune durée. Champ **`dateAngioplastie`**
(date de l'angioplastie ou du SCA, deux UIs, export, reset, hash ; harnais
`analyzeCase({dateAngioplastie})`). `app_analysis.js` compte les antithrombotiques — aspirine et
inhibiteurs de P2Y12 seulement — et le délai (contextes sans chiffre, l'audit INV-M ne lit pas
les chiffres) : `tritherapie_antithrombotique`, `bitherapie_aco_antiagregant`,
`coro_date_absente`, `coro_delai_sup_un_mois`, `coro_delai_six_douze_mois`,
`coro_delai_sup_douze_mois`, `antithrombotique_coro_justifie` (≤ 12 mois, ou case stent/SCA
cochée sans date). Une date future ou invalide vaut absence de date.

Règles (ESC 2023 SCA, clé `ESC_ACS`) : `SUP_ATC_01` ticagrelor/prasugrel en trithérapie (III C,
rouge) ; `SUP_ATC_02` trithérapie > 1 mois (défaut ≤ 1 semaine, orange) ; `SUP_ATC_03` trithérapie
sans date (info, la demande) ; `SUP_ATC_04` bithérapie > 12 mois (ACO seul, classe I ; AFIRE —
rouge, comme STOPP C4 qu'elle remplace alors) ; `SUP_ATC_05` bithérapie 6-12 mois (arrêt
envisageable, IIb B, info). **`EV_C04` et `SUP_PIMC_09` se taisent** dans la fenêtre
recommandée (ils reprochaient le schéma ESC) et au-delà de 12 mois (une carte). L'ESC a été lue
par **source secondaire** (Storey, *ICR* 2024, citations mot pour mot ; ESC CardioPractice) : la
prolongation de la trithérapie à 1 mois et le schéma de l'angioplastie programmée ne sont pas
codés.

## Dispositifs implantés : sonde à demeure, prothèses articulaires

Quatre cases dans « Habitudes de vie & État général » (deux UIs) : `chkSAD`, `chkPTH`,
`chkPTG`, `chkPTE`. Table unique `DISPOSITIFS` (`utils.js`) pour les libellés de la synthèse
(« Porteur de : … »), de l'export texte et du PDF. Les contextes (`sonde_urinaire_demeure`,
`prothese_articulaire`) sont écrits **en clair** dans `app_analysis.js` : l'audit
d'atteignabilité ne lit que les `ctxClinique.push("…")` littéraux, et une production depuis la
table le faisait échouer. Ce ne sont pas des pathologies — ils n'entrent pas dans
`activeComorbs`.

**Une case ne doit pas être une question orpheline** (`runContexteOrphelinAudit`) : chaque
contexte est lu par une règle, et **le dispositif seul ne déclenche rien** — un rappel sur
tout porteur de sonde se lirait comme un en-tête (leçon d'`EV_SF02b`). Les deux règles
sortent quand un **antibiotique** est prescrit, là où le dispositif change la décision :

- `SUP_SAD_01` (SPILF 2015, SF2H 2015) — sous sonde, la bactériurie est attendue : une
  colonisation ne se traite pas (E-I), on ne change pas la sonde pour l'ECBU (D-III) ;
- `SUP_PROTH_01` (ANSM 2011) — aucune antibioprophylaxie avant un soin dentaire chez le
  porteur de prothèse articulaire (grade C).

**Classe `antibiotique` créée pour l'occasion** : la clé brute ne résolvait que 62 des 85
antibiotiques — toute DCI déjà déclarée ailleurs (fluoroquinolones, macrolides, aminosides)
y échappait par la garde de match exact. `classeMatch: ['antibiotique']` sur le libellé, et
`_CLASS_EXCLUDE` écarte la rifaximine (non absorbée). 81 résolus ; les seuls écarts sont la
rifaximine et deux faux amis (maprotiline « tétracyclique », tamoxifène).

## Architecture des données cliniques

**Attribution des sources (important)** :
- `geria_recos_final.js` → outils **gériatriques** uniquement (STOPP/START, FORTA, Beers, STOPPFrail)
- `geria_pathology_rules_v3.js` → guidelines **par pathologie** (ESC, GOLD, KDIGO, etc.)

Le cross-référencement (affichage d'une source ESC sur une alerte STOPP/START) se fait via `findEbmSource()` dans `geria_engine_v2.js` — **ne pas mélanger** les sources entre les deux fichiers.

## Recos de l'insuffisance cardiaque — ESC 2026, relues dans le texte intégral

L'onglet guidelines (`PAT_002` / `PAT_003`, `geria_pathology_rules_v3.js`) citait encore
l'ESC 2021/2023 alors que les règles gériatriques (`IN_B07`, `IN_B11`, finérénone) avaient
déjà été alignées sur l'ESC 2026 : un ARM « I A » côté règles, « IIb » côté onglet, sur le
même dossier. Réécrits depuis les tableaux de recommandations du texte intégral (Køber,
Adamo *et al.*, Eur Heart J 2026;47:5346-5457 — clé `ESC_HF_2026` de `GUIDELINE_INDEX`) :

- **Le seuil est FEVG < 50 %** pour les quatre piliers (BB, IEC/ARNI/ARA2, ARM stéroïdien,
  iSGLT2, tous I A) : l'ESC 2026 fusionne FEr et FEmr. `PAT_003` (FEp) reçoit iSGLT2 I A,
  **ARM (spironolactone ou finérénone) I A**, sémaglutide/tirzépatide IIa B1 (obésité).
- **Niveaux B1/B2** : nouveauté 2026 (B1 = essai randomisé unique de qualité, B2 = non
  randomisé). Les écrire tels quels, ne pas les rabattre sur « B ».
- **Carence martiale = CST < 20 %** (et non plus ferritine < 100 ou 100-299 + CST < 20 %) :
  la règle bio de `PAT_002` porte sur `BIO_047`, la ferritine reste paramètre associé.
- Contre-indications relues : AINS/COX-2 **III B2**, saxagliptine seule (l'alogliptine
  n'est plus citée), triple blocage du SRAA gardé avec sa référence 2021.
- Le libellé de la source gériatrique `ESC_HF` (« ESC 2021/2023 IC ») de
  `geria_recos_final.js` est laissé tel quel : les critères qui la citent n'ont pas été
  réécrits, et changer l'étiquette ferait attribuer à 2026 un texte qui ne l'est pas.

Test : « Recos IC (onglet guidelines) : ESC 2026 », validé par mutation (ARM rétrogradé
en IIb → échec).

## Ajout d'un médicament dans la base (PROCÉDURE OBLIGATOIRE)

**À chaque ajout d'une DCI**, suivre cette checklist dans l'ordre. Ne jamais
livrer un médicament « à moitié intégré » (entrée DB sans classe, sans interaction,
ou sans surveillance). Chaque donnée chiffrée DOIT citer sa source primaire
(RCP/AMM, STOPP/START v3, Beers 2023, PRISCUS 2.0, FORTA, ANSM, ESC/KDIGO…) —
**attribution exacte** (leçon nitrofurantoïne : bon chiffre ≠ bonne source).

### 1. Entrée `MASTER_DB.MEDICAMENTS` (`geria_database.js`)
Renseigner **tous** les champs (laisser `""`/`0`/`[]` si non applicable, jamais
absent) :
- `dci`, `princeps`, `classe` (libellé cohérent avec la famille — préfixe utilisé
  par le matching, ex. « AOD … » / « AVK … » / « β-bloquant … »).
- `poso_hab`, **`poso_ger`** (adaptation gériatrique explicite), **`poso_ren`**
  (paliers DFG), `atb_legere/moderee/severe/terminale` (posologie ATB par stade
  rénal — antibiotiques uniquement).
- `acb` / `cia` (charge anticholinergique, échelle ACB 0-3), `bhe` (passage
  barrière hémato-encéphalique), `albumine` (% liaison protéique — pour le
  déplacement), `qt_risque` (statut **CredibleMeds** : known/possible/conditional).
- `scores` `{qt, sero, saign, chute, sedat, hypoG}` (0-3) — alimente les scores
  composites ; à sourcer.
- `suivi_initial`, `suivi_periodique` (séparés par `|`), `alerte_clinique`,
  `notes_cliniques`, `source` (références EBM datées).
- `bio_cible` : liste des `BIO_xxx` de surveillance pertinents (voir §4).

### 2. Recherches littérature à faire AVANT de saisir
- Posologie **gériatrique** + adaptation **rénale** et **hépatique** (Child-Pugh).
- Statut **PIM/omission** : figure-t-il dans STOPP/START v3, Beers 2023, PRISCUS,
  FORTA, EU(7)-PIM, STOPPFrail ? Avec quel seuil (âge/dose/DFG) ?
- **QT** (CredibleMeds), **charge anticholinergique** (ACB), **liaison albumine**.
- **Métabolisme** (CYP450, P-gp) → base des interactions PK (§3).

### 3. Rattachement de classe + interactions
- `drug_classes.js` : ajouter la DCI (normalisée) dans la liste `dcis` de la
  **bonne classe**. Créer une classe seulement si nécessaire. **Ne jamais créer
  d'alias court (< 4 car.) ni ambigu** (cf. bug `beta`⊂bêtahistine, `fer`⊂calciférol).
  Si la DCI se distingue mal d'une famille sœur, vérifier qu'elle tombe du bon côté
  du préfixe de `classe` (ex. AVK vs AOD).
- Si la DCI porte une **précision** (durée/dose/indication), câbler
  `medPrecisionFamily()` (`drug_classes.js`).
- **Interactions ANSM** : ajouter la/les paires dans `ddi_general.js`
  (`d1`/`d2`/`couleur`/`details`). **Interactions PK** (rapport d'AUC mesuré) :
  `tools/data/pk_mesures.json` (`s`/`i` en DCI exactes, `auc`, `mecanisme`, `ref` **avec
  citation nommée**), puis `node tools/build_ddi_pk.cjs`. Une DCI ajoutée qui figure
  parmi les substrats/interacteurs de DDI-Predictor reçoit ses prédictions en relançant
  ce même script (`--rapport` liste les noms encore non appariés).
  Refléter aussi dans `ddi_interact` (texte) et `ddi_interact_v2` (structuré) de
  l'entrée MASTER_DB.

### 4. Paramètres biologiques
- Lier les `BIO_xxx` de surveillance dans `bio_cible`.
- Si le médicament introduit un **seuil bio déclencheur** (ex. « éviter si K+ > X »),
  ajouter la règle correspondante dans `geria_recos_final.js` (`condition.bio`).

### 5. Paramètres cliniques / pathologiques
- Si le médicament est un **traitement d'une pathologie** : l'ajouter dans
  `PATHOLOGY_RULES_DB` (`geria_pathology_rules_v3.js`) — bloc `TRAITEMENTS`
  (`INITIER`/`EVITER`), avec `niveau_preuve`/`niveau`, `SOURCES_EBM` et `REFERENCE`
  (guideline **existante** et datée).
- Si le médicament est un **PIM ou une omission** gériatrique : l'ajouter aux
  `med_keys`/`med_absent` des règles STOPP/START/Beers/FORTA (`geria_recos_final.js`).
- Si une **cascade UI** (checkbox/précision) est nécessaire : synchroniser
  `index.html` **ET** `index_modern.html` (IDs, handlers, attributs identiques).

### 6. Vérification obligatoire (anti-régression)
- Lancer `node tests.js` → **tout doit passer**. En particulier `runCollisionAudit`
  (audit de collision de sous-chaîne sur toute la base) : si la nouvelle DCI crée
  une collision, l'ajouter à l'`ALLOWLIST` **si légitime** (prodrogue/sel/association),
  sinon corriger la classe/denylist. Vérifier de visu qu'elle ne déclenche pas une
  alerte/interaction d'une famille sans rapport.
- Ajouter au moins un **test de bornes** si un nouveau seuil chiffré est introduit
  (bloc `SEUILS`, `tests_audit_extended.js`).

### 7. Version + Service Worker
- Bumper le numéro de version (pied de page `index.html`/`index_modern.html`) et le
  `BUILD_ID` de `sw.js` dans le même commit (voir sections dédiées ci-dessous).

## Panel de patients & couverture des règles (golden-master)

`PANEL` (`tests_audit_extended.js`) contient **106 patients** : 25 archétypes
écrits à la main + 81 patients de couverture nommés `cov_<ID_RÈGLE>[_<ID2>]`.
Il alimente le golden-master (`tests_golden_master.json`) et un second audit.

**Deux pièges qui ont déjà faussé une mesure — ne pas les refaire :**

1. **Ne JAMAIS mesurer la couverture par les titres d'alertes.** Le moteur
   **fusionne et réécrit** les titres au rendu (EV_D01 et EV_D02 ressortent tous
   deux sous « Antidépresseurs tricycliques chez le sujet âgé »). Seuls les
   **identifiants de règle** font foi ; ils survivent dans le HTML via
   `maskGeriaAlert('id:…')`.
2. **13 règles sont indéclenchables par construction** : `checkRuleOptimized`
   (`geria_engine_v2.js`) rejette d'emblée `type: 'manual_review'` et
   `type: 'duplication_check'`. Les exclure du dénominateur (247 déclenchables
   sur 260, dont **235 couvertes = 95 %**).

**Outil** — `node tools/coverage_panel.cjs` (rapport) ou `--generate` (dérive les
patients manquants depuis les conditions déclarées par les règles : `med_keys`
résolues par inversion exacte de `matchesDrugClass`, contextes ← cases à cocher,
seuils bio). Chaque patient généré est **vérifié** : il ne sort que s'il
déclenche réellement sa règle cible.

**À faire après tout ajout de règles** : lancer l'outil, coller les patients
proposés dans `PANEL`, puis `GOLDEN_UPDATE=1 node tests.js && node tests.js`.
Relire la dérive du golden : elle doit correspondre exactement à l'intention.

## Risque QT — source unique de vérité

`qtRiskLevel()` (`utils.js`) est le **seul** point de lecture du risque QT.
La base emploie plusieurs notations héritées pour une même catégorie —
`KR`, `(RE)`, « Known Risk », « Risque Etabli » — et un `includes('(KR)')` naïf
avait laissé **19 médicaments à risque établi invisibles** (méthadone,
dompéridone, moxifloxacine…). Tout nouveau consommateur doit passer par cette
fonction : 3 = établi, 2 = possible, 1 = conditionnel (CR ou SR), 0 = aucun.

- `qt_cr {mecanisme, conditions[]}` : le risque **conditionnel** n'est compté que
  si la condition propre au médicament est réunie chez le patient (`hypoK`,
  `hypoMg`, `hypoCa`, `bradycardie`, `association_qt`, `substrat_qt_coprescrit`).
  `surdosage` n'est pas détectable — une règle qui n'aurait QUE cette condition
  ne se déclencherait jamais (invariant de test dédié).
- `qt_divergence {statut, libelle, detail, source}` : trace les classifications
  **non consensuelles** (hors listes CredibleMeds, mécanisme non-QT, preuve
  négative). Affiché en pastille « ⚠QT? » à l'ajout du médicament et en encart
  dans l'onglet Suivi.
- Référence officielle : `qt_ref_crediblemeds.json` (Known + Possible).
  L'appariement avec la base doit gérer les graphies FR/EN (`Ciprofloxacine` vs
  `Ciprofloxacin`) — un appariement strict sautait silencieusement 17 molécules.

## Application Android (APK)

Coquille WebView native dans `android/`, sans Capacitor ni Cordova. Distribution
par **Releases GitHub** (tag `v*`) ou build manuel (`workflow_dispatch`).
Paquet : `io.github.juliennunes91.geriaassist`.

- **Le SDK Android n'est pas installable dans l'environnement de développement**
  (`dl.google.com` bloqué) : la compilation se valide **en CI**, pas en local.
- Les assets ne sont **pas dupliqués** dans le dépôt : une tâche Gradle les copie
  depuis la racine. Exclus de l'APK : `index_modern.html` (dépend de Tailwind CDN,
  inutilisable hors ligne), `sw.js` (son `cache.addAll()` atomique référencerait
  un fichier retiré), le moteur OCR sans SIMD (`lib/ocr/tesseract-core.inline.js`), les harnais de test.
- **Trois adaptations WebView indispensables** : les exports PDF/JSON passent par
  un shim injecté (`html2pdf` produit un `blob:` + clic d'ancre que la WebView
  ignore **silencieusement**) ; l'OCR exige `onShowFileChooser` ; `localStorage`
  exige `domStorageEnabled`. Contenu servi via `WebViewAssetLoader` sur
  `https://appassets.androidplatform.net` — **pas** en `file://`, qui interdit
  workers et WASM.
- **Signature** : sans le secret `KEYSTORE_BASE64`, la CI signe avec la clé debug.
  Changer de clé ensuite impose une désinstallation/réinstallation (Android refuse
  un changement de signature). Secrets attendus : `KEYSTORE_BASE64`,
  `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`.
- L'UI web détecte la coquille via l'UA (`GeriaAssistApp/`) pour masquer le bouton
  « UI Moderne » et ne pas enregistrer le service worker.

## Ergonomie mobile (UI classique)

Corrections sous `@media (max-width: 576px)` dans `geria-theme.css` — le rendu
grand écran doit rester inchangé.

- **Libellés de cases à cocher** : 73 des 87 `<label class="form-check-label">`
  n'avaient pas d'attribut `for`, donc taper le texte ne cochait rien.
  `linkOrphanCheckboxLabels()` (`app_ui.js`) les apparie automatiquement au
  chargement — préférer cela à l'édition de dizaines de balises.
- **Piège Bootstrap** : `.form-check` reçoit `padding-left:1.5em` et le curseur
  `margin-left:-2.5em` ; la classe utilitaire `p-2` écrase ce padding et fait
  **sortir le curseur de son conteneur**. Ajouter un `padding-left` explicite.

## Pastilles de médicament — le libellé ne chasse jamais les commandes

Le libellé d'une pastille vaut « DCI (princeps) », et certains `princeps` sont des
paragraphes : **260 caractères pour la naloxone**, 56 molécules au-dessus de 60. Bootstrap
posant `white-space: nowrap` sur `.badge`, la pastille faisait **2024 px de large dans une
colonne de 484 px** — suspendre, préciser et retirer partaient hors écran et devenaient
inatteignables.

`_tagBadgeLayout()` / `_tagLabelNode()` (`app_ui.js`) font de la pastille une boîte
**flex bornée à la largeur de son conteneur**, et chaque commande porte **`flex:none`** —
sans quoi un libellé long la comprimerait à zéro. Styles posés **en ligne** : une règle
écrite dans une seule des deux feuilles ne corrigerait qu'une interface.

Mais borner ne suffisait pas : l'ellipse masquait justement ce qui décide. Sur
l'uméclidinium — Incruse (LAMA seul), Anoro (LAMA + LABA), Trelegy (trithérapie avec
corticoïde inhalé) — elle coupait après « Anoro Ellipta (avec v ». `_libellePastille()`
règle le fond : la pastille porte la **DCI**, et un seul nom de marque s'il tient
(`_LONGUEUR_PASTILLE`). **Dès qu'une précision est saisie, c'est ELLE qui s'affiche** —
« Umeclidinium — trithérapie », « Macrogol — préparation colique » : c'est le
renseignement qui change la nature du produit, pas la liste des marques. Le libellé
complet reste en infobulle, et la recherche continue de couvrir tous les princeps.

Piège de `_premierPrinceps()` : le champ mêle des séparateurs de LISTE et des caractères
de DOSAGE. Découper sur `,` ou `/` rendait « Narcan 0 » (virgule décimale) ou
« Narcan 0,4 mg » (barre de « mg/1 mL »). On lit le nom de marque tel qu'il s'écrit —
un ou deux mots, arrêtés au premier chiffre, séparateur ou commentaire entre parenthèses.

## Criticité affichée — la sévérité déclarée est un plancher

`computeAlertScore()` (`geria_engine_v2.js`) faisait dépendre la **couleur** d'une
alerte du nombre de sources citées : `danger` = 40 pts, seuil rouge = 60, bonus de
consensus jusqu'à **+38**. Une contre-indication de RCP citée par une seule source
restait donc orange pendant qu'un PIM à huit sources passait au rouge — 58 des 111
règles `danger` déclenchées sur le panel n'atteignaient jamais le rouge.

**La sévérité déclarée en base est désormais le plancher de sa propre bande** :
`danger` ≥ 60, `warning` ≥ 30 (`SCORE_MIN_CRITIQUE` / `SCORE_MIN_IMPORTANT`). Le
score continue de trier AU-DESSUS du plancher. Ne jamais rétablir une graduation
qui laisse la bibliographie primer sur le risque encouru.

Corollaire : le rendu ne doit pas court-circuiter le scoring. `DUPLICATE_WATCH`
(`app_analysis.js`) codait `alert-warning` en dur pour toutes les classes — un
doublon d'anticoagulants curatifs était gradué comme un doublon de statines. Chaque
entrée porte maintenant sa `severite`.

## Collisions de sous-chaîne — deux familles, deux audits

1. **Collision de DCI** (citalopram ⊂ escitalopram) → `runCollisionAudit`.
2. **Collision de LIBELLÉ DE CLASSE** — invisible pour l'audit ci-dessus, qui appelle
   le matcheur avec `classe = ''`. C'est cette famille qui a produit les faux positifs
   les plus coûteux : `paracetamol` ⊂ la classe du **néfopam** (« alternative
   paracétamol »), `calcique` ⊂ « … déficit calcique » (carbonate de calcium reconnu
   inhibiteur calcique ET antihypertenseur), `statine` ⊂ cila-**statine**, `corticoide`
   ⊂ « corticoïde **inhalé** », `thyroidien` ⊂ « **anti**thyroïdien » (carbimazole pris
   pour une hormone substitutive), `fer` ⊂ calci-**fér**-ol.
   → `runRuleKeyResolutionAudit` fige, pour **chaque clé employée par le corpus**, la
   liste des médicaments qu'elle résout, avec le vrai `classe` (`rule_keys_golden.json`).

Trois garde-fous à connaître dans `matchesDrugClass()` :
- `_CLASS_EXCLUDE` teste le **libellé de classe**, `_CLASS_EXCLUDE_DCI` teste la **DCI**
  (nécessaire pour les collisions passant par `dciSuffix`).
- une clé de **moins de 4 caractères** ne matche plus par sous-chaîne, ni du libellé
  **ni de la DCI** ; les acronymes légitimes (`iec`, `ara2`) sont des alias exacts.
- déclarer une molécule dans une classe la fait entrer dans `_ALL_DCIS_SET`, ce qui
  déclenche la garde « match EXACT » — c'est le remède aux libellés qui *citent* une
  molécule sans en être (classes mono-molécule `aspirine`, `paracetamol`).

**Invariant « aucune clé morte »** : une clé qui ne résout aucun médicament est soit
une erreur de saisie, soit une molécule absente de `MASTER_DB`. Les cas connus sont
listés nommément dans `CLES_MORTES_CONNUES` avec leur motif — on ne retire une entrée
qu'en corrigeant la règle ou en ajoutant la molécule, **jamais** en amendant le test.
Point ouvert : `IN_E03` est la seule règle dont toutes les clés `med_absent` sont
mortes (les agents stimulant l'érythropoïèse ne sont pas en base), donc elle propose
d'initier un ASE chez un patient qui en reçoit déjà.

## Le filet de régression — trois instruments, et leurs angles morts

1. **`tests_golden_master.json`** — signature par patient des 106 dossiers du panel.
   Il capture **la sévérité ET le titre** (`severity | titre`) de chaque entrée : sans la
   sévérité, un changement de gradation reste invisible — c'était le défaut de
   `DUPLICATE_WATCH`. Huit onglets sont figés, dont **`alertes-scores` et
   `alertes-synthese`**, ajoutés après avoir constaté qu'une correction du score
   anticholinergique (voies inhalées) ne produisait **aucune dérive** alors qu'elle
   changeait l'ACB de 2 à 0 sur plusieurs patients.
2. **`pathology_rules_golden.json`** — contenu de `PATHOLOGY_RULES_DB` par pathologie
   (classes INITIER/EVITER, référence, nombre de sources). L'onglet « guidelines » n'est
   volontairement PAS dans le golden des patients : il dépend des comorbidités, pas de
   l'ordonnance, et serait répété à l'identique d'un dossier à l'autre. Motivation :
   l'ajout des ASE aux traitements de la MRC n'avait été détecté par aucun test.
3. **`rule_keys_golden.json` et `class_members_golden.json`** — résolution de chaque clé
   de règle et composition de chaque classe (voir la section sur les collisions).

**Règle de méthode** : après toute modification d'un de ces instruments, le **revalider
par mutation** — casser volontairement ce qu'il est censé attraper et vérifier qu'il
échoue. Un filet qu'on étend sans le retester peut avoir été désarmé sans qu'on le voie.

## Quatre invariants issus de l'audit croisé

Quatre familles de défaut expliquaient l'essentiel des divergences des 106 dossiers.
Un audit ponctuel les trouve une fois ; l'invariant les empêche de revenir — y compris
de la main de celui qui corrige. **Deux fois pendant ce chantier, un test automatique a
rattrapé ce qu'une relecture avait laissé passer** (collision `ase` ⊂ asénapine,
neutralisation par erreur de `SUP_DEP_065`).

1. **`runTitreConditionAudit`** — le titre d'une règle ne doit pas affirmer un terrain
   que sa condition ne vérifie pas. Compare le terrain *nommé* au terrain *vérifié*
   (comorbidités résolues en clair, contextes, fragilité, âge, biologie). Sept défauts
   de cette famille avaient été trouvés à la main : `EV_SF02b`, `EV_C04`, `EV_L01`,
   `EV_D08`, `EV_SYND_051`, `EV_SYND_047`, `EV_H01`. Les cas relus et acceptés sont
   dans `TITRE_ALLOWLIST` **avec leur justification** — toute nouvelle entrée s'arbitre.
2. **`runMedAbsentOperantAudit`** — une liste `med_absent` dont *aucune* clé ne résout
   est un garde-fou inopérant : la règle propose d'initier un traitement que le patient
   reçoit peut-être déjà (défaut d'`IN_E03`). Plus fort que « aucune clé morte » : c'est
   la liste **entière** qui doit résoudre au moins un médicament.
3. **`runLibelleClasseAudit`** — un libellé de classe ne doit pas faire capter une autre
   molécule. Trois collisions de ce chantier ont été créées **en rédigeant des libellés**
   (« à distinguer des PAMORA », « dérivé PEGylé de la naloxone », « alternative
   paracétamol »). N'alerte que si la mention provoque une **vraie** fausse
   correspondance, pas sur la simple citation d'une molécule voisine.
4. **`runCouleurCodeeEnDurAudit`** — cliquet sur les couleurs de sévérité écrites en dur
   dans `app_analysis.js`. `DUPLICATE_WATCH` codait `alert-warning` pour toutes les
   classes : un doublon d'anticoagulants curatifs était gradué comme un doublon de
   statines. Une alerte issue d'une **table** doit tirer sa couleur de la sévérité de
   son entrée.

5. **`runContexteOrphelinAudit`** — ferme les deux sens de la chaîne « case cochée →
   contexte → règle ». Un contexte EXIGÉ par une règle mais qu'aucune saisie ne produit
   est un verrou qui ne s'ouvrira jamais (aucun cas aujourd'hui). Un contexte PRODUIT
   que personne ne lit est plus insidieux : c'est une question posée au clinicien dont
   la réponse ne change rien. Les familles légitimes sont listées avec leur motif —
   REDONDANT (la comorbidité fait le travail), GUIDELINES (la pathologie alimente
   l'onglet des sociétés savantes), MIROIR (contrepartie positive d'un verrou). Restent
   sous l'étiquette **CONSTAT OUVERT**, non résolus : les 7 questions sur les symptômes
   psycho-comportementaux, les 5 du MBI et l'albuminémie < 30 g/L — saisis, jamais lus.

**Les quatre premiers sont validés par mutation** : casser volontairement `EV_C04`, `IN_E03`, un
libellé de classe ou ajouter une couleur en dur fait bien échouer le test correspondant.
Un linter qui n'échoue jamais ne prouve rien — le revérifier après toute modification
de ces audits.

## Une alerte ne parle que du patient qu'on a devant soi

Trois familles de message affirmaient un fait que la prescription ne portait pas.
Le remède n'est jamais de supprimer l'information : c'est de la **rattacher à la
condition qui la rend vraie**.

1. **Commentaire d'interaction qui nomme une molécule absente.** Une entrée
   `ddi_interact_v2` s'affiche dès qu'**une** de ses `dcis` est présente, mais son
   `commentaire` est unique. Cinq entrées « Antipsychotiques » portaient une phrase
   propre à la clozapine (« Miansérine + Clozapine : agranulocytose », « Diazépam +
   Clozapine : collapsus mortel ») : un patient sous rispéridone lisait un texte
   parlant d'un médicament qu'il ne prend pas. **Scinder l'entrée** — la molécule
   citée reçoit sa propre `dcis` — plutôt que retirer la phrase.
   Invariant : **`runDdiCommentaireConjonctionAudit`**, qui n'alerte que sur une
   conjonction explicite « hôte + X ». Les phrases qui se donnent pour un cas
   particulier (« notamment… », « NB : … », citation du bras d'une étude) sont dans
   `DDI_CONJONCTION_ALLOWLIST` avec leur motif.

2. **Plan de conduite portant sur un traitement non prescrit.** `SYND_029` proposait
   « adaptation des diurétiques de l'anse, arrêt des AINS » à un patient qui ne
   recevait ni l'un ni l'autre. Le mécanisme existait déjà —
   `CONDUITE_CLAUSES_CONDITIONNELLES` dans `app_analysis.js` — il suffisait d'y
   déclarer les deux clauses. **Toute clause nommant une molécule dans un
   `CONDUITE_IMMEDIATE` doit y figurer.**

3. **Diagnostic déduit d'un seul chiffre.** Un NT-proBNP au-dessus du seuil d'âge
   n'est pas une décompensation cardiaque : chez le sujet âgé il monte aussi avec
   l'insuffisance rénale, la FA, l'anémie, l'embolie pulmonaire, le sepsis. Sans
   `PAT_002`/`PAT_003` codée, l'alerte annonce une **élévation à interpréter**,
   liste les facteurs confondants réellement présents chez ce patient, et ne
   propose aucune titration de diurétique.

**Le thésaurus ANSM n'est pas réécrit.** Il range AVK et AOD sous « anticoagulants
oraux » et rédige la surveillance pour les AVK (« contrôle de l'INR au 8ᵉ jour ») ;
affiché tel quel sous apixaban, c'est inapplicable. Le texte officiel est une
transcription — on ajoute une **mise au point au rendu** (`_noteAodAvk`), jamais une
correction dans `ddi_general.js`.

## « Première intention » est une affirmation sur l'ordonnance entière

Deux critères STOPP décrivent une POSITION dans la stratégie, pas la seule présence d'une
molécule — et se déclenchaient sans regarder le reste de l'ordonnance :

- `EV_B21` annonçait une **digoxine « en 1ère ligne »** dans la FA chez un patient sous
  bisoprolol, et lui proposait en alternative « bisoprolol, métoprolol, nébivolol ». Sous
  bêtabloquant, vérapamil ou diltiazem, la digoxine est une **association**, position que
  l'ESC retient quand le contrôle de fréquence reste insuffisant.
- `EV_B07` annonçait un **diurétique de l'anse « en 1ère intention »** dans l'HTA chez une
  patiente sous irbésartan et lercanidipine.

Les deux portent désormais un `med_absent`, et pour `EV_B07` cette liste est **exactement
celle de ses propres `alternatives`** : si le patient reçoit déjà l'alternative proposée,
l'alerte ne décrit pas son dossier. `EV_B08` (œdèmes isolés) n'est pas concerné — il ne
prétend rien sur l'ordre des lignes. La couverture de `EV_B07` a dû être refaite : ses deux
patients du panel portaient un thiazidique, `cov_EV_B07` est sur furosémide seul.

**Troisième membre de la famille, et le plus directement falsifiable** : `EV_B05` reproche
un **bêtabloquant « en monothérapie »** dans l'HTA simple. Il suffit d'un second
antihypertenseur pour que le mot soit faux — et l'alerte sortait chez une patiente sous
céliprolol **+ irbésartan + hydrochlorothiazide**, une trithérapie, en lui proposant comme
alternatives deux des trois molécules qu'elle prend déjà.

Piège de rédaction du `med_absent` : la clé `antihypertenseur` résout **67 molécules, dont
les bêtabloquants eux-mêmes** — l'employer ici rendrait la règle indéclenchable, le
bêtabloquant du patient déclenchant sa propre exclusion. La liste nomme donc les familles
*autres* (`iec`, `ara2`, `inhibiteur calcique`, `diuretique`, `clonidine`, `moxonidine`), et
le test garde les deux sens : la vraie monothérapie sort toujours, la bithérapie ne sort
plus.

## Le libellé d'une classe énonce parfois sa COMPOSITION

Le Gaviscon est décrit « antiacide (bicarbonate/**carbonate de calcium**) ». Les clés
`calcium` et `carbonate de calcium` n'étant déclarées dans aucune classe, elles tombaient
dans le dernier recours de `matchesDrugClass` (`classe.includes(key)`) et le captaient :
`SUP_REM_02` reprochait une « supplémentation calcique > 1000 mg/j » à un patient sous
antireflux. Remède habituel — la classe `supplement_calcique` existe pour **déclarer** les
molécules, ce qui les fait entrer dans `_ALL_DCIS_SET` et impose ensuite le match EXACT.
Même famille que `paracetamol` ⊂ « alternative paracétamol ».

## Gabapentinoïde + benzodiazépine : vigilance, pas interaction critique (5.00)

Prégabaline + oxazépam sortait en « interaction critique » (synthèse, bandeau). La paire était
notée `danger` côté prégabaline et gabapentine, et selon la benzodiazépine tantôt `warning`
(oxazépam, lorazépam, diazépam…) tantôt `danger` (clobazam, clonazépam, nitrazépam…) — la
carte prenant la lecture la plus forte, le hasard de la fiche décidait. Le thésaurus ANSM range
ces « autres médicaments sédatifs » au niveau « à prendre en compte » ; la mise en garde FDA
de décembre 2019 vise la dépression respiratoire **sur terrain à risque**.

- toutes les fiches notent la paire `warning` (sédation, chutes, troubles cognitifs) ; un test
  interdit qu'une fiche la remette en `danger` ;
- le rouge passe à `SUP_GABA_01` : gabapentinoïde + benzodiazépine, hypnotique ou opioïde
  **avec BPCO (`PAT_023`) ou apnées du sommeil (`PAT_052`)** ;
- gabapentinoïde + opioïde reste `danger` (mortalité mesurée, Gomes) ;
- « FDA Black Box » était inexact : c'est une mise en garde ajoutée au RCP, pas un encadré
  noir. Libellés corrigés.

**Indication du gabapentinoïde (5.01)** — `EV_L05` (STOPP v3 L5, « gabapentinoïde pour douleur
non neuropathique ») ne vérifiait que la molécule : une prégabaline prescrite pour une douleur
neuropathique, une épilepsie ou un TAG sortait « hors douleur neuropathique ». L'indication
se déclare à l'ajout (précision `indication_gaba`, famille `gabapentinoide`, avec la dose) ;
`EV_L05` ne sort que sur « autre ». Non renseignée, `SUP_GABA_02` (info) la **demande** sans
la présumer, et se tait si une épilepsie (`PAT_015`) ou un TAG (`PAT_044`/`PAT_064`) est déclaré.

## Dépression respiratoire : une question de dose (5.20)

Le risque des associations sédatives dépend des doses, que GeriaAssist ne connaissait pas. Elles
se saisissent dans la fenêtre de précision — opioïdes (mg/j ; **fentanyl en µg/h**, champ
`dose_patch`), benzodiazépines (famille `bzd`, dose ajoutée), gabapentinoïdes — et
`dosesSedatives()` (`utils.js`) en tire des **repères**, affichés dans l'onglet Scores
(« Doses équivalentes des sédatifs », avec les doses manquantes nommées) :

- équivalent **morphine orale** : facteurs CDC 2022 (codéine 0,15 ; tramadol 0,2 ; oxycodone
  1,5 ; hydromorphone 5 ; tapentadol 0,4 ; méthadone 4,7 ; fentanyl µg/h × 2,4) ; la
  buprénorphine n'a pas d'équivalent CDC et est dite telle ;
- équivalent **diazépam** : table d'Ashton (diazépam 10 = alprazolam 0,5 = bromazépam 5 =
  clonazépam 0,5 = lorazépam 1 = oxazépam 20) ; hypnotiques Z écartés (sources divergentes).
  Il est affiché, sans seuil : aucune source ne fixe de seuil respiratoire en diazépam.

**Gabapentinoïde + opioïde** : orange par défaut (11 fiches harmonisées, un test interdit le
retour au rouge) ; rouge par `SUP_GABA_03` quand la dose est élevée — équivalent morphine
≥ 50 mg/j (CDC 2022), gabapentine ≥ 900 mg/j (Gomes, *PLoS Med* 2017 : non significatif en
dessous), prégabaline > 300 mg/j (Gomes, *Ann Intern Med* 2018 : aOR 2,51 contre 1,52 ; seuil
relu sur résumé) — ou sur BPCO / apnées du sommeil (`SUP_GABA_01`). Opioïde + benzodiazépine
reste rouge (encadré FDA 2016). L'onglet recommandations de la douleur chronique séparait mal
les deux : corrigé. Ce sont des repères de risque, **jamais une table de rotation**.

## Benzodiazépine + opioïde : la dose aussi (5.40)

« 5 mg de Seresta + 1 mg de morphine » sortait en rouge partout : 26 entrées de fiche en
`danger`, `EV_SYND_044` en `danger`, et le thésaurus replié sous la carte (Micromedex
« INTERACTION MAJEURE ») la remettait en rouge même regradée. Park (*BMJ* 2015) : sous opioïde,
HR 1,69 de 10 à 20 mg/j d'équivalent diazépam, 2,34 de 20 à 30 ; aucun effet significatif de la
BZD à la dose d'opioïde la plus faible.

- `EV_SYND_044` et les fiches : `warning`. Rouge = **`SUP_BZD_OPIO_01`**, sur contexte
  `bzd_opioide_dose_elevee` (équiv. diazépam > `SEUIL_DIAZEPAM_ELEVE` = 20, MME ≥ 50, `PAT_023`
  ou `PAT_052`) ; `EV_SYND_044` se tait alors (une carte, pas deux).
- **Plafond de carte** (`_plafondSedatif`, `app_analysis.js`) : une paire bzd↔opioïde ou
  gabapentinoïde↔opioïde (familles de précision, jamais le texte) sans le contexte de dose élevée
  reste orange **quelle que soit la source** — fiche, ANSM, Micromedex — au collecteur et au
  repli. Le texte officiel reste affiché ; la carte dit si les doses sont sous les repères ou
  **manquantes** (une dose inconnue n'est pas une dose faible : elle est demandée). Opioïde +
  opioïde n'est pas concerné.
- Même dossier, trois autres rouges discutables : `EV_L01` (STOPP L1) exige désormais la
  **douleur légère déclarée** — sans intensité, `SUP_OPIO_01` (info) la demande ; `EV_D08`
  lit enfin la **durée** de la fenêtre de précision (< 1 mois → `bzd_duree_breve`), titre
  « (ou durée non précisée) » ; `EV_L02` + `EV_SYND_048` (« sans laxatif ») fusionnés
  (`GRP_OPIOID_LAXATIF`) ; protocoles de déprescription guidée en `info`.

## Le chiffre mesuré parle du patient, la sévérité déclarée n'en sait rien

Une interaction dont le dommage est une **anomalie biologique** ne se juge pas pareillement
selon que le bilan est inconnu ou sous les yeux. Furosémide + venlafaxine sortait en
« interaction critique » (cumul SIADH) chez une patiente dont la natrémie mesurée était à
142 mmol/L. `DDI_MODULATION_BIO` (`app_analysis.js`) pose trois lectures :

- **paramètre anormal** → la sévérité déclarée est maintenue, et la valeur s'affiche :
  l'alerte devient un constat (« natrémie déjà perturbée : 126 mmol/L ») ;
- **paramètre normal** → `danger` redescend à `warning`, avec la valeur et la surveillance.
  Rien n'est masqué ;
- **paramètre inconnu** → rien ne change. Une absence de dosage n'est pas une normalité.

Piège à connaître : **`bioAnormal()` rend `null` pour DEUX situations opposées** — le
paramètre est normal, ou aucune borne n'est publiée pour lui (INR, troponine, NT-proBNP).
Les confondre ferait passer « pas de référence » pour « tout va bien ». La présence d'une
borne se vérifie donc à part. La sévérité n'est **jamais relevée** par ce chemin.

## Un risque de PREMIÈRE DOSE n'est pas un risque en cours

GeriaAssist lit une ordonnance, jamais son ancienneté. Une soixantaine d'entrées
`ddi_interact_v2` décrivent pourtant un risque **confiné à la mise en route** —
« hypotension 1ère dose », « réduire la dose à l'initiation » — et sortaient au présent,
en orange, sous le titre « Co-prescription à risque », chez une patiente sous irbésartan +
hydrochlorothiazide depuis des années. Pire pour cette paire-là : l'entrée déclare
elle-même l'association **recommandée** (« Association recommandée en HTA. Surveillance
Na+/créat J7 ») — un traitement conforme aux recommandations gradué comme un risque.

Deux qualificatifs **déclarés** dans `app_analysis.js`, jamais devinés sur la prose :

- `DDI_RISQUE_INSTAURATION` (31 couples) → la phase est **dite** (« risque de mise en
  route : il porte sur l'instauration et sur toute augmentation de dose ») et la gradation
  retombe à informatif. **Jamais depuis `danger`** : plusieurs risques d'initiation sont de
  vrais dangers (digoxine + amiodarone, wash-out de l'Entresto).
- `DDI_ASSOCIATION_RECOMMANDEE` (28 couples) → l'association est une stratégie validée ; ce
  qui reste est une surveillance, pas un reproche.

**Titre et gravité sont deux questions distinctes**, et les confondre serait le défaut
inverse de celui qu'on corrige. Spironolactone + IEC est recommandée dans l'insuffisance
cardiaque à FE réduite **et** porte une hyperkaliémie qui tue : elle garde sa bande orange
— le dosage du potassium est dû — mais cesse d'être titrée « co-prescription à risque ».
Seules les cartes dont toutes les entrées sont déjà informatives prennent la couleur
informative. Une carte « surveillance » n'alimente en revanche plus le registre
« médicaments à retirer », donc plus le bandeau de gravité : on ne retire pas ce qu'on
recommande. Une carte qui porte aussi un risque permanent garde son titre : sous
hydrochlorothiazide + vitamine D, l'hypercalcémie reste orange et le titre avec elle.

**La clé est le COUPLE (DCI hôte, libellé de l'entrée), pas le libellé seul.** « Bêta-bloquants »
est employé par six entrées dont **une seule** relève de la première dose (trazosine) ; les
cinq autres parlent de bradycardie ou de masquage d'hypoglycémie, risques permanents.
Un couple non déclaré garde son rendu actuel — la table échoue fermée.

### Ce qui est dedans, et ce qui n'y est pas

**Instauration** — la famille hypotensive (bloqueur du SRAA ↔ diurétique, alpha-bloquant ↔
bêtabloquant), plus la **chute initiale du DFG sous iSGLT2** associé à un bloqueur du SRAA :
10 à 20 %, *attendus et transitoires*, l'entrée le dit elle-même.

Sont **hors** de la table, malgré le mot « initiation » dans leur texte — c'est la
SURVEILLANCE qui s'y fait à J3-J7, pas le risque qui s'y arrête : allopurinol, fébuxostat,
fluvastatine, rosuvastatine + AVK (l'inhibition enzymatique dure tant que les deux
molécules coexistent) ; amiodarone, dronédarone, quinidine + digoxine (P-gp, et `danger`
de surcroît) ; corticoïde + insuline ou + diurétique (le risque dure autant que la
corticothérapie — « insulinothérapie transitoire » qualifie le traitement, pas le risque).
Hors table également : « Antihypertenseurs (cumul hypotension) » (doxazosine, prazosine,
isosorbide) et l'hypotension orthostatique de la térazosine — cumul **permanent** dont la
première dose n'est que le pic.

**Recommandée** — SRAA + thiazidique (HTA), SRAA + antagoniste minéralocorticoïde (RALES,
EPHESUS, EMPHASIS-HF, PARADIGM-HF, FIDELIO/FIGARO-DKD), bêtabloquant + ivabradine (SHIFT),
les synergies cardiorénales du DT2 (ESC 2023, ADA 2025), fer + vitamine C, et la prévention
GIOP sous corticoïde.

**Deux pièges de lecture, et c'est POUR EUX que la table est déclarée.** Une expression
régulière sur « recommand… » capterait 49 entrées, dont :

- **la négation** — « Association **NON** recommandée » (amlodipine + vérapamil),
  « Tériparatide **non** recommandée en 1ère ligne » : elle ferait lire l'inverse exact de
  ce que l'entrée dit ;
- **huit entrées où le mot porte sur autre chose que l'association** — « gastroprotection
  IPP recommandée » (aspirine + ISRS, qui *est* un risque hémorragique), « contraception
  mécanique recommandée » (dexaméthasone), « méthode alternative recommandée »
  (oxcarbazépine — échec contraceptif), « chambre d'inhalation recommandée » (fluticasone),
  « génotypage recommandé » (phénytoïne), « recommandation BSR » (méthotrexate + alcool,
  qui est une CI relative), « FDA/EMA recommandent **éviter** » (esoméprazole +
  clopidogrel), « espacer les prises » (phosphate d'aluminium).

Un test vérifie les deux premiers cas nommément. **Exclue volontairement** :
« Semaglutide >> iSGLT2 / Metformine / iDPP4 » — l'entrée couvre trois partenaires, deux
recommandés et un **déconseillé** (redondance sémaglutide + iDPP4). Un commentaire unique
servant plusieurs `dcis` ne peut pas être qualifié en bloc : il faudrait scinder l'entrée,
remède habituel de cette famille.

## Une posologie ne conseille pas sur un médicament non prescrit

Le pantoprazole annonçait « PRÉFÉRABLE chez patient sous clopidogrel (peu CYP2C19 vs
oméprazole/lansoprazole) » à un lecteur sans clopidogrel : une comparaison entre trois IPP
dont deux ne le concernent pas. `POSO_CLAUSES_CONDITIONNELLES` retire la clause quand sa
condition est fausse — même mécanisme déclaré que `CONDUITE_CLAUSES_CONDITIONNELLES`, jamais
une heuristique de ressemblance. Sept champs `poso_ger` portent une clause de ce type ;
seules les trois dont la condition est **vérifiable depuis une ordonnance** y figurent
(clopidogrel, IPP, statine) — « si achlorhydrie » ne se décide pas ainsi.

## Interactions pharmacocinétiques chiffrées — `ddi_pk.js`

L'onglet AUC lisait `ddi_merged_V2.js` : 1411 paires de **quatre provenances mêlées et
non distinguées à l'affichage**, en noms anglais, appariées par **sous-chaîne**
(`dci.includes(nomAnglais)` — la dihydrocodéine recevait les chiffres de la codéine). Le
relevé fait en le démontant :

- `DDI_DB` (885) : prédictions sans mécanisme ni provenance ; 827 recouvertes par
  DDI-Predictor, dont la moitié seulement à ±10 % — une version ancienne d'un modèle.
- `DDI_AUC_DB` « modèle statique FDA » (257, `Ki=… [I]=…`) : estimations maison, à ±10 %
  de DDI-Predictor **une fois sur quatre** (amiodarone + félodipine ×8,6 contre ×1,6).
- `literature` (137) : la note nommait une étude **33 fois** ; le reste était une
  extrapolation (« profil similaire », « estimation basée sur… »).
- quatre règles codées en dur dans `app_analysis.js`, dont **ritonavir + quétiapine ×6,2**
  — chiffre de l'étude au **kétoconazole** (leçon nitrofurantoïne : bon chiffre, mauvaise
  source). L'étude kétoconazole est en base, sous son nom.

**Désormais une base générée, trois natures jamais confondues** (`n`) :

- `mesure` — étude chez l'homme ou RCP, **référence nommée obligatoire** (test) ;
- `predit` — DDI-Predictor (M. Tod, extraction complète 280 × 170 des 28-29/10/2026,
  avec l'accord de l'auteur), avec l'intervalle **P5–P95**, la dose de l'interacteur et les
  remarques du site (promédicament, marge étroite, inhibition irréversible…) ;
- `non_source` — valeur héritée sans référence traçable, affichée comme « ordre de grandeur
  à vérifier » plutôt que supprimée (196) : les 114 valeurs non modélisées de l'ancienne base
  (transporteurs P-gp/OATP, que DDI-Predictor ne couvre pas) et les extrapolations.

Retirés : les estimations « modèle statique », `DDI_DB`, le boosting volontaire des
antirétroviraux (effet recherché, et « ×48 » sur le bosentan était une Cmin), et les valeurs
comprises entre 0,8 et 1,25 (« pas d'effet notable », FDA 2020).

- **Sources** : `tools/vendor/ddi_predictor/auc_ratios_2026-10.csv` (brut, ne pas éditer)
  et `tools/data/pk_mesures.json` (à la main). `ddi_pk.js` est **généré** ; un test vérifie
  qu'il correspond exactement à ses sources (`--verifier`). Validé par mutation.
- **Appariement exact** des noms anglais aux DCI de `MASTER_DB`, avec une table `ALIAS`
  déclarée (le valproate de DDI-Predictor est l'exposition à l'acide valproïque : divalproate
  et valpromide la reçoivent). 142 substrats et 78 interacteurs appariés ; les autres
  n'existent pas en base.
- **Seuil d'affichage des prédictions : ×2 ou ×0,5** (effet modéré FDA) — celui à partir
  duquel le site juge qu'une adaptation de dose peut s'imposer. Si une dose le franchit,
  **toutes** les doses du couple sont gardées (fluconazole 100/200/400 mg/j).
- **Variante du substrat** : la fraction active ou le racémique quand le site les donne,
  sinon chaque énantiomère étiqueté (carvédilol R/S).
- **Une carte par SENS** : « exposition au MÉTOPROLOL augmentée par la PAROXÉTINE ». La
  couleur suit l'ampleur (FDA : ≥ 5 rouge, ≥ 2 orange, sinon informatif) de la valeur **la
  plus fiable disponible** — mesurée, puis prédite, puis héritée. Promédicament (R1) : le
  titre dit « exposition au métabolite actif », la baisse est une perte d'efficacité.
- **Tabac** : DDI-Predictor modélise le tabac comme interacteur. Il n'a pas sa carte mais
  chiffre l'encart « Interaction tabac » existant (seuil ×0,8 ici, l'induction y étant déjà
  affirmée sans chiffre) et y fait entrer tizanidine, mélatonine, ropinirole, rasagiline…
- L'onglet n'alimente ni le bandeau ni le registre de synthèse. Vide, il dit pourquoi —
  modèle limité aux CYP, les risques cliniques sont dans les onglets Interactions et ANSM.

## Une contre-indication doit parler de SA pathologie

`PATHO_MED_INTERDITS_V4_CLASSES` (`geria_pathology_rules_v3.js`) est indexée par `PAT_xxx`
mais avait été **rédigée contre une autre numérotation** : ses commentaires annonçaient
« PAT_006 — Diabète » quand `PAT_006` est la fibrillation atriale. Une cyamémazine chez une
patiente en ACFA ressortait donc en « Prudence Fibrillation Atriale », motivée par un
syndrome métabolique. **Neuf blocs** étaient dans ce cas : le rénal servi aux artéritiques
(`PAT_007`) et aux dyslipidémiques (`PAT_019`), le rhumatologique aux cancéreux (`PAT_020`),
les chutes aux insomniaques (`PAT_027`), le delirium aux fragiles (`PAT_031`), la rétention
urinaire de l'HBP aux hypotensions orthostatiques (`PAT_009`).

Le contenu a été **re-ciblé**, jamais supprimé quand il avait une cible : le diabète récupère
ses trois clauses d'hyperglycémie, la MRC son bloc rénal, le delirium (`PAT_048`, produit par
`chkDelirium`) ses cinq facteurs déclenchants, qu'il ne recevait pas. Quand la maladie visée
n'est **pas** une entrée de `MASTER_DB.PATHOLOGIES` — chutes, HBP, rhumatisme inflammatoire
sont des cases à cocher, pas des `PAT_xxx` —, la clause est retirée : elle est couverte par
les critères STOPP correspondants, qui ne dépendent d'aucune pathologie.

**Le défaut latent était pire que celui qu'on voyait.** Quatre clés apparaissaient **deux
fois** dans le littéral, avec un commentaire annonçant une « déduplication automatique par
terme lors du merge ». Il n'y a pas de merge : en JavaScript la seconde occurrence d'une clé
**écrase** la première, en silence. Étaient donc perdues :

- `PAT_029` (MRC) — bisphosphonate, lithium, énoxaparine, tinzaparine, daltéparine,
  fondaparinux, iSGLT2, gabapentine, prégabaline, tous remplacés par « AVK, AOD » ;
- `PAT_012` (DCL) — antipsychotique, métoclopramide, métopimazine, remplacés par le seul
  anticholinergique : **l'hypersensibilité aux neuroleptiques de la maladie à corps de Lewy
  ne sortait plus par ce chemin** ;
- `PAT_024` (goutte) — thiazidique, aspirine, ciclosporine ;
- `PAT_027` — les cinq classes pourvoyeuses de chutes.

La fusion a fait apparaître une contradiction que l'écrasement masquait : la MRC *proposait*
les iSGLT2 (bloc INITIER, KDIGO 2024) tout en les listant à éviter — sur un libellé qui disait
lui-même « bénéfice cardiorénal **maintenu** ». L'entrée est retirée ; le palier de DFG vit
dans `poso_ren`, où il est complet.

Deux invariants ferment le dossier — `runContraPathoCoherenceAudit`, validés par mutation :
aucune clé déclarée deux fois, et le commentaire d'un bloc nomme la **même** pathologie que
sa clé.

**Corollaire de rendu** : une molécule peut relever de plusieurs clauses d'une même
pathologie — la rispéridone est à la fois « antipsychotique » et « anticholinergique » dans
la DCL, et sortait deux fois, en « CI » puis en « Déconseillé ». Seul le degré le plus élevé
par couple (médicament, pathologie) est affiché. Vérifié : aucune perte sèche sur le panel,
c'est toujours l'alerte la plus forte qui reste.

### Le matcheur : enrichir les classes AVANT de basculer

`checkMedContraPathologies()` comparait des chaînes **brutes** (`dci.includes(terme)`). Il
était donc sensible aux accents : « corticoide » ne reconnaissait pas « Glucocorticoïde », et
**11 des 13 corticoïdes échappaient aux clauses qui les visent** — de même 13 opioïdes sur
18, 7 benzodiazépines sur 20, 8 antiépileptiques sur 18.

Ni l'un ni l'autre des deux remèdes évidents n'était bon isolément. Une **normalisation
d'accents** seule aurait réimporté toutes les collisions que `matchesDrugClass()` existe pour
empêcher : corticoïdes **inhalés** entrant dans les règles du corticoïde systémique, naloxone
rangée parmi les opioïdes **qu'elle antagonise**, néfopam capté par « paracétamol ». Et le
**basculement direct** vers `matchesDrugClass()` perdait `anticholinergique` de 29 à 7
molécules et `glitazone` de 1 à 0.

L'ordre importe : **on enrichit les classes, puis on bascule.** Quatre déclarations, chacune
motivée par une perte mesurée :

- `atropinique` reçoit l'alias **`anticholinergique`** — les deux mots désignent la même
  famille, mais seul le second était déclaré, si bien que la clé employée par huit blocs
  (démence, DCL, delirium, glaucome, infection urinaire, incontinence, dysphagie) ne
  résolvait que les 7 médicaments dont le *libellé* porte le mot. Elle en résout 38.
- une classe **`phenothiazine`**, rendue nécessaire par l'enrichissement précédent : déclarer
  la chlorpromazine et la cyamémazine dans `atropinique` les a fait entrer dans
  `_ALL_DCIS_SET`, ce qui déclenche la garde « match EXACT » et les rendait **invisibles** à
  la clé `phenothiazine`. Le match était accidentel, il est désormais explicite.
- une classe **`glitazone`** (clé morte, la pioglitazone n'existait que dans la liste
  générique des antidiabétiques) ;
- `vortioxetine` dans `isrs` — inclusion **fonctionnelle et non nosologique**, assumée : son
  propre libellé dit « Antidépresseur multimodal (ISRS + modulateur 5-HT) », et pour les
  quatre clauses qui emploient cette clé elle se comporte comme un ISRS.

Trois faux positifs sont apparus au passage, tous de familles connues : « somatropine »
contient « atropine », et deux antispasmodiques — la mébévérine et le phloroglucinol — dont
le libellé **nie** l'appartenance qu'il cite (« sans effet anticholinergique », « non
anticholinergique »). Ce sont précisément ceux qu'on prescrit POUR éviter la charge
atropinique : les compter dedans inversait le conseil.

Résultat mesuré sur toute la base : **1296 → 1520 couples (médicament × clause)**, avec des
gains qui sont des rattrapages de sécurité (acébutolol → CI bradycardie, donépézil → prudence
bradycardie, aspirine → CI ulcère, altizide → hypotension orthostatique) et des pertes qui
sont toutes des faux positifs (dronédarone sous « amiodarone », apraclonidine sous
« clonidine », desmopressine sous « diurétique », lévofloxacine sous « ofloxacine »,
acide folinique sous « méthotrexate », cilastatine sous « statine », olanzapine sous
« benzodiazépine », les agonistes dopaminergiques non ergotés sous « ergot »).

Deux clés ont dû être corrigées à la source plutôt qu'au test : `morphine` dans
l'hépatopathie visait la classe et non la molécule — codéine, fentanyl, oxycodone et
hydromorphone n'étaient captés que parce que leur libellé cite la morphine ; la clé porte
maintenant `opioide`. Et `promazine` (EV_D08) rejoint `CLES_MORTES_CONNUES` : non
commercialisée en France, elle ne « résolvait » que la lévomépromazine par sous-chaîne, alors
que la règle nomme déjà explicitement les deux phénothiazines qu'elle vise.

## Ce qu'une alerte affirme doit être vérifiable, et ne se dit qu'une fois

Quatre défauts relevés sur un même dossier (F 85 ans, cyamémazine, démence de type non
précisé, Hb 11,3 / VGM 100,9), tous de lisibilité — l'information était juste, sa mise en
scène ne l'était pas.

1. **`EV_D21` annonçait une phénothiazine « en 1ère intention ».** L'application voit
   qu'une phénothiazine est prescrite, jamais la place qu'elle occupe dans la stratégie —
   à la différence de `EV_B21` et `EV_B07`, où l'alternative déjà prescrite fait preuve.
   Le critère STOPP est conservé, énoncé comme une **règle de choix** (« réserve les
   phénothiazines à la seconde ligne »), ce qui est vrai indépendamment de la ligne.
2. **Un message qui ÉNUMÈRE des classes ne dit pas laquelle concerne le patient.**
   `EV_SF02b` ouvre sur « antihypertenseur, antidépresseur sérotoninergique,
   alpha-bloquant, antiparkinsonien dopaminergique ou antipsychotique » : quatre classes
   sur cinq ne concernaient pas cette patiente. `renderSingleAlert` ajoute désormais
   « Concerné chez ce patient : … » — mais **seulement** quand la règle cite plusieurs
   clés et qu'une partie résout ; une alerte qui vise une seule molécule se suffit.

   **Elle doit lire l'UNION des trois listes de clés**, pas la seule `med_keys`.
   `EV_SYND_046` exige un sédatif (`med_keys`) **ET** un opioïde, antipsychotique ou
   anticholinergique (`med_keys_2`) : n'en lire qu'une désignait la miansérine comme
   **seule** coupable d'une alerte que la rispéridone déclenchait avec elle. Le défaut
   était dans la correction elle-même, et il ne pouvait apparaître que sur une règle
   multi-listes.

   **Corollaire trouvé sur le même dossier** : le titre d'`EV_SYND_046` annonçait
   « FRID ≥ 3 », c'est-à-dire un **score**, alors que sa condition ne vérifie que la
   co-prescription de **deux classes**. Le score FRID véritable de cette patiente valait
   **1** (une seule molécule à `scores.chute` ≥ 2). Le décompte réel existe et vit
   ailleurs — le cluster de mécanisme d'`app_analysis.js`, qui compte les médicaments et
   n'apparaît qu'à partir de trois. La règle énonce donc ce qu'elle vérifie (« Deux
   classes pourvoyeuses de chutes associées ») et cite le FRID comme repère, sans
   s'attribuer un chiffre qu'elle ne calcule pas. Famille `runTitreConditionAudit`,
   étendue ici au **chiffre** affirmé par un titre.

   **Cela n'a pas suffi**, et le lecteur l'a signalée trois dossiers de suite. `EV_SF02b`
   se déclenchait chez **46 des 112 patients du panel** — pratiquement tous ceux qui
   portent un antihypertenseur : une consigne qui sort sur tout le monde n'apprend rien
   sur personne, elle se lit comme un en-tête. Le seuil est passé à **deux molécules**
   hypotensantes ou orthostatiques (`polypharmacie: true, seuil: 2`), et ce n'est pas un
   artifice de volume : la conduite *de la règle elle-même* — « déprescrire le plus récent
   ou le plus iatrogène (alpha-bloquant > diurétique > IEC/ARA2 > BB > IC) » — énonce un
   **ordre de priorité**, qui suppose plusieurs lignes à départager. Sous une seule
   molécule ce classement n'a rien à classer, et le cumul orthostatique qui motive la
   mesure n'est pas constitué. 46 → 13 patients (41 % → 12 %).

   **Effet de bord corrigé en 5.81** : `global_score` (`geria_engine_v2.js`) comptait pour
   30 % la **moyenne** des scores d'alerte — retirer une entrée informative, à score bas,
   **remontait** le score (28 dossiers du panel). Rendre l'application plus sobre rendait le
   dossier plus grave. La composante est désormais une **somme saturante** :
   `30 × (1 − Π(1 − wᵢ))`, wᵢ = score/100 pour une alerte critique, score/200 pour une
   importante, 0 pour une informative. Ajouter une alerte ne fait jamais baisser le score,
   retirer une informative ne le change pas, la composante plafonne à 30, et une seule
   alerte critique vaut ce que valait la moyenne (60 → 18 points). Une alerte assumée,
   plafonnée sous la bande rouge, pèse moitié moins. Test « Score PIM global (5.81) ».
3. **Une `raison` de contre-indication nommait un traitement absent.** Dans la démence, la
   clause « anticholinergique » se motive par « aggravation cognitive — antagonisme du
   traitement pro-cholinergique » : sans anticholinestérasique, la seconde moitié décrit un
   antagonisme qui n'a rien à antagoniser. `RAISON_CLAUSES_CONDITIONNELLES` — troisième
   table du même mécanisme déclaré, après `CONDUITE_` et `POSO_`.
4. **« Seul le degré le plus fort s'affiche » masquait le motif le plus parlant.** La
   cyamémazine relève, dans la démence, de la clause « anticholinergique » (CI) et de la
   clause « antipsychotique » (déconseillé) : le lecteur ne voyait que la charge atropinique
   là où il attend d'abord qu'on lui parle du neuroleptique. Les motifs écartés sont repris
   sous l'alerte retenue. Et « (Générique) », nomenclature interne de l'ombrelle, disparaît
   du titre.

## Une anémie, un message — et c'est le VGM qui l'ouvre

Une seule anémie produisait **quatre encarts** : le syndrome `SYND_005`, un « bilan martial
recommandé », un « doser B12 et folates », et un sous-typage par le VGM — les trois derniers
côte à côte, sans qu'aucun ne tienne compte de ce que l'autre venait d'établir. Sur une
patiente à VGM 100,9 le rapport réclamait donc **un bilan martial en premier**, alors que la
macrocytose oriente d'abord vers B12/B9, la thyroïde et la myélodysplasie.

Un encart unique, « Anémie — orientation du bilan », construit à partir du VGM :

- **< 80 fL** — carence martiale jusqu'à preuve du contraire, et chez le sujet âgé recherche
  d'un saignement digestif occulte ;
- **> 100 fL** — vitamines **avant** le bilan martial, puis TSH, alcool, médicaments,
  myélodysplasie ;
- **80-100 fL** — le sous-type le moins spécifique ; les réticulocytes tranchent ;
- **VGM absent** — le dire, et le redemander : il figure sur toute NFS, et c'est lui qui
  décide des dosages à prescrire.

La liste ne contient **que ce qui manque** : un paramètre déjà revenu n'est pas redemandé, il
est affiché. `SYND_005` reste — c'est l'entrée de la table des syndromes, elle porte
l'imputabilité iatrogène (AINS, anticoagulants), information que l'encart d'orientation ne
duplique pas.

## Un dossier d'insuffisant rénal sévère : un fait, une carte

Dossier réel (H 76 ans, DFG 18, Hb 10,3 sous darbépoétine, furosémide pour IRC, oxazépam +
zopiclone), relu par le prescripteur avec dix-huit « assumer » — dont plusieurs sur des cartes
qui redisaient une autre.

- **IRC** : la carte de stade KDIGO et `SYND_015` (« IRC stade avancé ») sortaient en deux
  cartes rouges sur le même DFG. `SYND_015` est calculé sans être rendu (`rendre: false`) ;
  son imputabilité (néphrotoxiques présents) et le bilan phosphocalcique passent dans la
  carte de stade.
- **Anémie** : `SYND_039` (« anémie rénale ») doublait l'encart d'orientation. Même remède,
  et l'encart **sait désormais si un ASE est prescrit** : sous darbépoétine, l'anémie rénale
  n'est plus une hypothèse mais un traitement à piloter (Hb ≤ 11,5, jamais > 13 visé ;
  statut martial tous les 3 mois ; fer IV si CST ≤ 30 % et ferritine ≤ 500 — KDIGO Anémie
  2012).
- **`SUP_STOP_001` et `SUP_STOP_002` retirés** (`geria_integration_module.js`) : imports
  défectueux de STOPP B7/B8, condition réduite à la présence d'un diurétique de l'anse,
  message tronqué, « alternatives » valant « 8 ». Masqués sous `EV_B07`/`EV_B08` tant que
  ceux-ci sortaient, ils **ressortaient seuls dès que la précision d'indication faisait taire
  les vrais critères** — défaisant exactement ce que la précision devait obtenir. Le
  prescripteur l'avait assumé avec le motif « pas HTA ».
  **Revue complète du module qui suivit** : 60 règles n'y avaient que `med_keys` pour
  condition alors que leur message affirmait un terrain. Le panel n'en voyait qu'une, faute de
  contenir les molécules : testées une à une, quinze sortaient seules — l'estradiol annonçait
  un « antécédent de cancer du sein », l'alendronate un « antécédent d'œsophagite », la
  darifénacine un « glaucome à angle fermé », la doxazosine (souvent prescrite pour l'HBP) un
  « traitement de l'HTA », en rouge. Chacune a été **conditionnée** sur son terrain quand
  GeriaAssist sait le saisir (11 : contexte ou comorbidité, les deux chemins de saisie étant
  équivalents), **retirée** quand il ne l'est pas, quand un critère propre conditionné la
  double, ou quand c'est un START écrit à l'envers (25), **conservée** quand son seul terrain
  est l'âge (15). Huit autres avaient des clés mortes : trois retirées comme doublons de
  règles propres (nifédipine LI, oxybutynine, tianeptine), deux comme invérifiables (opioïde
  LP sans interdose, patch de lidocaïne), trois ranimées sur leur terrain (`044` duloxétine
  sur incontinence, `051` œstrogène sur maladie artérielle, `080` clonazépam hors épilepsie —
  ce dernier conditionné mais laissé en quarantaine, `EV_D08` le portant déjà).
  **À connaître avant toute revue de ce module** : `SUPPLEMENT_QUARANTINE`
  (`app_analysis.js`) en écarte déjà une partie au rendu — toute la famille START, `012`,
  `026`, `043`, `050`, `052`… Une règle conditionnée qui y reste n'a aucun effet à l'écran.
  **Erreur commise puis réparée** : retirer `SUP_STOP_049` pour son « antécédent de cancer du
  sein » invérifiable avait supprimé la SEULE alerte sur l'œstrogène systémique. Le critère
  juste — Beers 2023, éviter chez la femme âgée — est rétabli ; il se tait devant une maladie
  artérielle déclarée, où `051` porte un motif plus fort. Retirer une affirmation fausse ne
  doit pas retirer l'alerte vraie qu'elle habillait. Invariant `runIntegrationTerrainAudit` : toute règle du module à `med_keys` seul
  est nommée dans `AGE_SEUL` avec son motif. Validé par mutation.
  Corollaire : retirer une règle peut faire RESSORTIR celle qu'elle absorbait. `SUP_STOP_005`
  (« Antiarythmiques ») était replié sous `SUP_STOP_067` retiré ; il est réapparu en doublon
  d'`EV_PIM_02` (flécaïnide) et d'`EV_PIM_01` (dronédarone), et ne garde plus que le sotalol et
  le disopyramide, que nulle autre règle ne couvre dans l'IC. **Après tout retrait, relire les
  cartes AJOUTÉES par la dérive du golden, pas seulement les retirées.**
  Piège de mesure rencontré : résoudre les clés avec `sanitizeText` + `matchesDrugClass`
  surestime ce que le moteur voit — `hasMedKeyCached` normalise autrement, et « oestradiol
  oralpatch » n'y désigne rien. Seul `analyzeCase` fait foi.
- **Doublon ou interaction** : oxazépam + zopiclone sortait en « Doublon thérapeutique —
  Benzodiazépines » (Éviter) ET en « Co-prescription à risque » (Interactions, plus grave).
  `DUPLICATE_WATCH` se tait quand la base **déclare** déjà la paire en interaction
  (`ddi_interact_v2` de l'une citant l'autre, gravité au moins égale) — équivalence établie
  sur les données, jamais sur la ressemblance des textes. Deux IEC, sans interaction
  déclarée entre eux, gardent leur doublon.

## Dossier du 03/11 : la synthèse comptait double, les scores parlaient d'un autre patient

F 78 ans, TAG chronique, bromazépam + oxazépam + miansérine + aspirine, sans FA ; BZD et
miansérine assumées. Quatre défauts, tous d'agrégation ou d'affichage hors de propos :

- **Une paire, deux « interactions critiques ».** Chaque côté de la paire écrivait sa ligne
  au registre (« BROMAZEPAM ↔ OXAZEPAM », puis « OXAZEPAM ↔ BROMAZEPAM ») : la synthèse en
  listait deux et le bandeau comptait deux « danger ». `_pairesCritiquesVues` : une paire
  déjà inscrite ne l'est plus. L'onglet Interactions repliait déjà la paire ; le registre non.
- **Une alerte assumée comptée « danger ».** `_sevAffichee` rendait `danger` pour un score
  ≥ 60 et, sinon, retombait sur la sévérité **déclarée** — si bien qu'une règle `danger`
  plafonnée sous la bande rouge par l'assomption (carte orange, score 59) était recomptée
  critique. Le bandeau annonçait « HAUT risque — 4 danger » au-dessus d'une seule carte
  rouge. Désormais une règle déclarée `danger` affichée hors de la bande rouge prend la
  couleur de son affichage. Rien n'est abaissé sans assomption (le test le vérifie).
- **Deux cartes REMEDIES pour une consigne.** `EV_REM_01` et `SUP_REM_10` : même condition
  (≥ 5 médicaments), même conseil (réévaluer chaque traitement une fois par an) ; le PDF les
  fusionnait déjà, pas l'écran — l'utilisateur devait « assumer » deux fois. `SUP_REM_10`
  retiré, son contenu repris dans `EV_REM_01`, dont le titre ne dit plus « **sans**
  réévaluation » : l'application voit cinq lignes, jamais l'absence de réévaluation.
- **Quatre scores d'anticoagulation sans objet.** L'onglet Scores affichait CHA₂DS₂-VA,
  HAS-BLED, ORBIT-AF et DOACscore à tout patient — dont « Anticoagulation recommandée » sur
  le seul âge, chez une patiente **sans FA**. CHA₂DS₂-VA ne sort plus qu'en cas de FA
  (`PAT_006`), les trois scores de saignement qu'en cas de FA **ou** d'anticoagulant
  prescrit — la règle que les puces de la synthèse appliquaient déjà. Au passage, la clé
  `DOAC` de `SCORES_CONFIG` était déclarée deux fois (la seconde écrasait la première).

**Scores de saignement relus sur leur publication (4.92)** — dossier réel, H 91 ans sous
apixaban, DFG 33, créatinine 167 µmol/L :

- **HAS-BLED** (Pisters, *Chest* 2010) comptait un point de « rein » sur un DFG < 50 : le
  critère est la **dialyse, la greffe ou une créatinine ≥ 200 µmol/L**. L'HTA ne compte que
  **non contrôlée** (PAS > 160, `chkHtaNonControlee`) ; foie (`PAT_034`), saignement ou
  anémie, alcool sont désormais lus. Les deux implémentations (onglet Scores, pastille de
  la synthèse) avaient divergé : une seule fonction, `scoreHasBled()`.
- **DOAC Score** : attribué à « Hijazi 2023 », il cotait l'âge ≥ 75 à **1 point**. C'est le
  score d'Aggarwal (*Circulation* 2023;148:936) : âge 2 à 5 points, DFG 30-60 +1 / < 30 +2,
  IMC < 18,5, AVC, diabète, HTA, aspirine +2 / double antiagrégation +3, AINS, saignement
  +3, hépatopathie +2, plafond 10 ; catégories 0-3 / 4-5 / 6-7 / 8-9 / 10. Ce dossier passe
  de 3 (« risque faible ») à 8 (élevé). La conclusion le dit sans pousser à l'arrêt :
  corriger les facteurs modifiables, le score ne justifie pas à lui seul l'arrêt (ESC 2024).
  `scoreDoacAggarwal()`. Vecteurs figés dans `tests_audit_extended.js`, validés par mutation.

RISQ-PATH et Tisdale (scores de risque QT) suivent la même règle depuis 3.95 : ils ne
sortent qu'en présence d'un médicament à risque QT établi ou possible (ou conditionnel
dont la condition est réunie), d'un QTc saisi ou d'un QT long déclaré.

## Une fréquence de surveillance qui suppose un traitement ne sort pas sans lui

Même dossier, onglet Suivi : la ligne **ASAT** affichait « TSH/6-8 sem post-modif, PNN/2-4
sem sous ATS », la **PNN** sortait chez une hypothyroïdienne sous lévothyroxine, la
**natrémie** du TAG réclamait un contrôle « à l'introduction d'un ISRS » sous miansérine,
et la **CPK** « à l'introduction statine/fibrate » sans statine. Trois causes :

- **`PATHO_BIO_MONITOR`** (`geria_integration_module.js`) portait **une** chaîne de
  fréquence par pathologie, recopiée sur tous ses paramètres. Réécrite **paramètre par
  paramètre** (`parametres: { BIO_xxx: { f, si_med } }`) ; `getRequiredBioMonitoring`
  reçoit le prédicat `aMed`. Sans lui, aucun paramètre conditionnel n'est retenu. La TSH
  « si immunothérapie » du cancer est retirée : aucune immunothérapie n'existe en base.
- **60 règles `BIOLOGIE.REGLES`** de `PATHOLOGY_RULES_DB` dont la fréquence n'a de sens
  que sous un traitement (« sous ATS », « si clozapine », « sous lithium », « si IPP »…)
  portent désormais `si_med` (ou `si_comorb` : « trimestriel si diabétique », « si FA »).
  Non satisfaite, la règle ne sort pas, et le paramètre est aussi retiré de la
  `SURVEILLANCE_CIBLE` de cette pathologie — la natrémie du TAG n'a d'objet que sous ISRS.
  Les fréquences **mixtes** (« annuel minimum, plus fréquent si AOD ») restent telles
  quelles : elles valent sans le traitement.
- La **fréquence par défaut** de la CPK nommait la statine. Une valeur par défaut
  s'applique à toute origine : elle ne nomme aucun traitement.

**Clé de condition = classe DÉCLARÉE ou DCI exacte, jamais une sous-chaîne** (`_siMed`,
`app_analysis.js`) : `fludrocortisone` contient `cortisone`, et `bisphosphonate` n'est pas
une classe déclarée (il ne résolvait que par le libellé) — les DCI sont nommées. Deux
molécules visées sont absentes de la base (fludrocortisone, tolcapone) : leur règle ne
sort donc jamais, ce qui est juste tant qu'on ne peut pas les prescrire.

## Formes galéniques : une DCI, deux médicaments

Certaines molécules recouvrent deux produits que tout oppose. La saisie doit donc
poser la question, et la réponse doit **désarmer les règles d'un seul coup** plutôt
que d'être gatée règle par règle.

- Le mécanisme est le **marqueur de libellé de classe** (`— VOIE TOPIQUE`,
  `— VOIE ORALE NON ABSORBEE`), posé depuis la précision saisie, plus une entrée
  `_CLASS_EXCLUDE`. Attention : `_CLASS_EXCLUDE` n'est consulté que pour un
  **identifiant de classe déclaré** dans `DRUG_CLASSES` — une entrée pour une classe
  inexistante est morte sans bruit.
- **Diurétique de l'anse** : STOPP v3 lui consacre deux critères que SEULE l'indication
  sépare — première intention dans l'HTA (`EV_B07`), œdèmes isolés (`EV_B08`). Sans la
  question, les deux se déclenchaient ensemble en affirmant chacun une indication
  différente pour la même ligne. La précision `indication_diu` en désarme au moins un ;
  une indication de surcharge (insuffisance cardiaque, rénale, hépatique, syndrome
  néphrotique) les désarme tous les deux. Non renseignée, les deux restent et le rapport
  les fusionne en « préciser l'indication » — ce qui est exactement l'état de la question.
- **Macrogol** : 10 à 20 g par jour en constipation chronique (référence gériatrique
  FORTA-A), contre 2 à 4 L avalés en quelques heures en préparation colique — un autre
  acte, pas une autre dose. La précision `indication_peg` déclenche `SUP_PEG_01`
  (charge hydrique, ionogramme, risque d'inhalation si dysphagie) et n'affiche que le
  régime posologique déclaré, l'autre restant en infobulle.
- **Amphotéricine B** : la suspension buvable n'est pratiquement pas absorbée (ni
  hypokaliémie, ni néphrotoxicité, ni interaction) ; l'injectable porte toute la
  toxicité. La forme non absorbée est en outre exclue du **matching
  `ddi_interact_v2`**, des deux côtés (`_nonAbsorbe`) — le marqueur de classe seul
  ne suffisait pas, ce matching se faisant par DCI.
- **Méthotrexate** : 7,5-25 mg par *semaine* en rhumatologie contre des doses cent
  fois supérieures en oncologie. `IN_H09` et `SUP_PIMC_04` (acide folique
  hebdomadaire) sont désarmés sur `mtx_haute_dose`, et `SUP_MTX_01` prend le relais
  avec le sauvetage folinique. **Désarmer une prévention impose d'en afficher une
  autre** — sans quoi le protocole le plus toxique devient le plus silencieux.
- Défaut par défaut : tant que la précision n'est pas saisie, on retient la forme
  **la plus exposante** (systémique, injectable).

## Deux corpus jugent la même prescription — une seule carte

Les règles gériatriques (`geria_recos_final.js`) et les contre-indications par pathologie
(`PATHO_MED_INTERDITS`) jugent le même dossier. Quand les deux portent sur le **même
médicament** et la **même maladie**, le lecteur reçoit deux cartes qui disent une seule
chose : une cyamémazine chez une démente sortait en « Antipsychotique chez patient dément »
ET en « CI Syndrome Démentiel », toutes deux motivées par la mortalité et le déclin
cognitif. **65 clauses de la table sont dans ce cas.**

Le recouvrement n'est **pas deviné par ressemblance de texte** — ce que la doctrine des
fusions interdit — mais établi sur l'**équivalence de condition** : la règle du moteur cite
cette pathologie et ses `med_keys` résolvent cette molécule. Et elle doit être **retenue** :
absorber dans une règle qui ne s'est pas déclenchée ferait disparaître l'information.

Rien n'est supprimé — le motif de la clause est **reporté** sous la règle qui la couvre
(« Contre-indication liée à la pathologie : … »). Et une clause dont le verdict est **plus
fort** que toutes ses porteuses garde sa propre carte : ce sont les cinq contre-indications
absolues (halopéridol et chlorpromazine dans la DCL, halopéridol et métoclopramide dans la
maladie de Parkinson, aspirine sur ulcère évolutif). Mesuré : 20 cartes absorbées sur le
panel, aucune perte de verdict.

### Le défaut que l'absorption a mis au jour

`a.med_keys` **n'existe sur aucune règle** : les 154 règles « éviter » qui en portent les
déclarent sous `condition.med_keys`. La boucle qui alimentait le registre **par médicament**
n'a donc jamais rien inscrit — et c'est ce registre qui construit la rubrique « médicaments
à retirer ou substituer » de la synthèse, ainsi que le **bandeau de gravité** qui en dérive.
Le bandeau ne voyait donc que la table des contre-indications par pathologie.

**26 des 112 dossiers du panel affichaient un bandeau contredisant leurs propres cartes**,
dont 21 annonçant « Dossier sans alerte critique » au-dessus d'alertes rouges. Le défaut est
resté invisible tant qu'une contre-indication de pathologie accompagnait le tableau ; il est
apparu le jour où ces cartes, devenues redondantes, ont été absorbées.

Trois corrections, chacune vérifiée par mutation :

- les alertes du moteur sont inscrites au registre, **sous la DCI réellement prescrite** et
  non sous la clé de la règle (la synthèse aurait affiché « antipsychotique » à la place de
  « cyamémazine ») ;
- la sévérité inscrite est celle qui est **affichée**, pas celle qui est déclarée : le score
  trie au-dessus du plancher, si bien qu'une règle déclarée `warning` peut sortir en rouge.
  Corollaire utile — une alerte **assumée**, plafonnée sous la bande rouge, cesse d'être
  comptée comme critique, ce qui est exactement l'intention ;
- les alertes **informatives** ne sont pas inscrites : ce registre alimente « médicaments à
  retirer », et « mesurer la TA couché-debout » est une consigne de surveillance, pas un
  argument contre la prescription.

Invariant : **`Le bandeau de synthèse ne contredit jamais l'écran`** — aucun dossier du
panel ne peut afficher une alerte rouge sous une bannière qui la nie.

## La synthèse liste des MÉDICAMENTS, pas des règles

Quatre défauts de lecture sur un même dossier, tous d'agrégation :

- **La cyamémazine ressortait trois fois** dans « médicaments à retirer » — une ligne par
  règle qui la vise — et trois fois encore dans les actions prioritaires. Le lecteur relit
  le même nom sans savoir s'il s'agit de trois problèmes ou d'un seul. Les motifs sont
  désormais **regroupés sous la molécule** : c'est elle qu'on décide de garder ou de
  retirer, pas la règle. La ligne prend le degré le **plus fort** de ses motifs.
- **« Top N actions prioritaires » ne s'affiche plus.** Il reprenait mot pour mot les
  premières lignes de la rubrique située juste dessous — et sur une ordonnance où une seule
  molécule pose problème, annonçait « Top 3 actions » qui étaient trois fois la même. Il
  reste calculé pour l'export texte, qui le consomme encore ; le point d'entrée du dossier
  est le bandeau de gravité.
- **L'anémie sortait deux fois** : `SYND_005` et l'encart d'orientation. `checkBioSyndrome`
  accepte maintenant `opts.rendre === false` — le syndrome est calculé sans être affiché, et
  sa seule part propre, l'**imputabilité iatrogène**, est reprise dans l'encart unique.
- **« (Générique) » ressortait encore** — dans la liste des comorbidités, le texte du
  registre et les infobulles du tableau de suivi. La correction précédente n'avait traité
  que le titre de l'alerte. `nomPathoAffiche()` (`utils.js`) est le point de passage unique ;
  un test vérifie désormais que la mention n'apparaît dans **aucun** onglet.

**Conséquence sur le bandeau** : `nbDanger` compte maintenant des **molécules** et non des
règles, puisqu'il dérive de la même liste. Un dossier « à HAUT risque » (≥ 3) l'est parce que
trois médicaments posent problème, non parce qu'une même molécule reçoit trois critiques.

## Alertes assumées — le troisième état

Un PIM peut être **justifié chez ce patient-là** : phénothiazine de seconde ligne après
échec d'un atypique, antipsychotique en indication non psychiatrique, traitement de fond
ancien qu'on ne déprescrit pas. L'application gradue le **risque** — qui, lui, ne diminue
pas —, le clinicien connaît la **justification**, et les deux n'avaient aucun moyen de se
rencontrer : la seule action offerte était de **masquer**, ce qui emportait la surveillance
avec l'alerte.

Le cas qui l'a rendu visible : une cyamémazine FORTA D chez une démente de 85 ans sort en
rouge — c'est exact quant au risque, et inexact quant à la conduite si la molécule a été
choisie en connaissance de cause.

**Une alerte assumée reste affichée**, garde son plan de suivi et ses examens, et porte le
motif écrit par le prescripteur. Ce qui change est l'**action attendue** : « surveiller » et
non « agir maintenant ».

- Modèle : `window._justifiedAlerts`, une **Map** clé → `{motif, date}` (les mêmes familles
  de clés que le masquage : `id:`, `rc:`, `tt:`, `gl:`). Sérialisée dans l'export JSON
  (clé `assumees`), purgée par `resetPatient()`, prise dans le hash de mémoïsation — sans
  quoi le clic resterait sans effet visible.
- **Deux chemins, deux mécanismes.** Les alertes du moteur passent par un **plafond de
  score** dans `computeAlertScore` (après le plancher de sévérité, sans quoi une règle
  `danger` y remonterait aussitôt) ; les blocs rédigés sur place — bio, interactions, ANSM —
  n'ont pas de score, leur classe CSS est donc rétrogradée au rendu.
- **Le plafond ne va que vers le BAS, et seulement depuis la bande rouge.** Un
  `Math.max(SCORE_MIN_IMPORTANT, …)` — écrit puis corrigé pendant ce chantier — **remontait
  en orange une alerte informative** qu'on venait d'assumer, soit l'inverse de ce qui est
  demandé. Un test le vérifie, validé par mutation.
- **Le rapport le trace, mais sans le crier.** Une prescription relue et maintenue en
  connaissance de cause n'appelle plus d'action : la rendre avec la même insistance rouge
  que le reste fait paraître le rapport plus alarmant qu'il ne l'est, et noie ce qui reste
  vraiment à trancher. L'entrée sort donc du **corps** de la section « prescriptions
  inappropriées » pour un relevé calme placé à sa **fin** — « Assumé par le prescripteur »,
  une ligne par décision, titre + motif, en gris. Même forme que « Points de méthode ».
  Sans cette trace, un lecteur tiers verrait une couleur adoucie sans explication.
- **Trois écueils traversés avant d'y arriver**, tous mesurés sur un rapport réel : le bloc
  n'affichait que la **clé** de l'alerte (« EV_D21 »), identifiant interne muet pour le
  destinataire — le titre est désormais retrouvé dans le DOM rendu par la clé de masquage,
  un seul chemin pour les quatre familles ; il était placé **en tête** de rapport alors que
  les points figurent plus bas ; et un relevé **séparé** les répétait une troisième fois,
  laissant le lecteur rapprocher lui-même deux listes. L'icône de gradation et le point
  final, hérités de l'écran, sont retirés avant d'accoler le motif.
- C'est l'inverse d'un bouton silence : ne jamais le faire filtrer l'alerte, ni retirer un
  examen du plan biologique.

### Assumer une INTERACTION — le registre écrit après le rendu

Une interaction critique assumée passait en orange à l'écran et **restait** « interaction
critique » dans la synthèse, le bandeau et le PDF : le registre de synthèse était écrit
pendant la collecte, avant que le rendu sache si la carte qui porte la paire était
assumée. Les écritures sont maintenant **différées** (`_regInteractDiffere`) et vidées
une fois l'assomption connue (`_pairesAssumees`) : la paire sort des « critiques » et du
compte du bandeau, reste au registre des médicaments en orange, et figure dans un relevé
calme « Interactions assumées par le prescripteur », avec le motif — à l'écran comme dans
le rapport. Même logique que le plafond des alertes du moteur.

### Assumer EN MASSE

Une ordonnance relue en réunion peut porter dix alertes relevant d'une même décision.
`justifyGeriaAlertsEnMasse(onglet)` (`app_ui.js`) ouvre une liste à cocher et un motif
commun. Les candidates sont lues **dans le DOM rendu** — les boutons « ✓ assumer » que
moteur et blocs rédigés posent déjà, avec leur clé : un seul chemin pour les quatre
familles de clés, aucune liste parallèle. **Rien n'est coché d'avance** : assumer reste une
décision. Le point d'entrée (« ✓ Assumer plusieurs… (N) », dès deux candidates) est
**injecté par le code** en tête de **tous** les onglets de résultats qui comptent au moins
deux candidates (Initier, Guidelines, Posologies, Suivi… — la liste n'en retenait que quatre,
et l'utilisateur ne voyait la barre que sous « Éviter »), et la **synthèse** porte une barre
« tous onglets » (`justifyGeriaAlertsEnMasse(null)`, titres préfixés de leur onglet) — les deux
interfaces le reçoivent sans synchronisation manuelle ; classe `no-print` (rapport imprimable) ; il est posé avant la
mémoïsation pour survivre à un résultat restauré du cache, et ne porte ni classe `alert`
ni `<strong>` (ni compté, ni masquable). Dans le PDF, les décisions sont **regroupées par
motif** : un motif commun s'écrit une fois, suivi des titres qu'il couvre. Couvert par
Playwright, validé par mutation.

## Masquage — ce que l'utilisateur peut écarter

`window._maskedAlerts` couvre trois familles de clés, toutes filtrées **en amont du
rendu** pour que écran, synthèse, PDF et compteurs restent cohérents :

- `id:` / `rc:` — alertes de règle (moteur, `renderSingleAlert`) ;
- `tt:<titre>|<sévérité>` — blocs HTML bruts des onglets listés dans
  `ONGLETS_MASQUABLES` (bio, interactions, ANSM, AUC, **et éviter**) ;

`alertes-eviter` a rejoint la liste : cet onglet porte de plus en plus de blocs **rédigés
sur place** — contre-indications médicament/pathologie, doublons thérapeutiques, cascades
iatrogènes, encart des symptômes psycho-comportementaux — et seules les alertes du MOTEUR
y avaient des boutons. Une « CI Syndrome Démentiel » ne pouvait être ni masquée ni assumée
alors que les deux alertes voisines sur la même molécule l'étaient. Aucun risque de double
injection : le moteur écrit son HTML par `innerHTML =`, jamais par `addAlert`. Un test
vérifie que **plus aucune** alerte de l'onglet n'est dépourvue de bouton.
- `gl:<pathologie>|<classe>` — recommandations de sociétés savantes, une par une.

**Une clé d'`onclick` traverse DEUX analyseurs**, et c'est le piège qui rendait 31 boutons
du panel inertes : le navigateur décode d'abord les entités HTML, **puis** JavaScript lit le
résultat. Échapper l'apostrophe en `&#39;` — le réflexe HTML — la redonne donc telle quelle
à JavaScript, qui y voit la fin de sa chaîne : handler cassé, clic sans effet, **en
silence**. Tous les libellés à apostrophe étaient concernés (« Inhibiteur de
l'Acétylcholinestérase », « Diurétiques de l'anse », « Arrêt ou réduction brutale de
l'antipsychotique de fond »). `cleAttributJs()` (`utils.js`) est le point de passage unique :
échappement **JavaScript** (`\'`) pour l'apostrophe, HTML pour le guillemet double et le
chevron. Un test parcourt le panel et vérifie qu'aucune clé rendue ne contient `&#39;`.

La clé `gl:` porte la pathologie pour que masquer « AINS » dans l'insuffisance
cardiaque ne le masque pas dans l'arthrose. Le post-traitement
(`_recosMasquables`) ne capture que les blocs `alert … py-1 px-2` **sans `<div>`
imbriqué** : cartes et `<details>` environnants restent équilibrés — c'est
vérifiable en comptant `<div>` et `</div>` après masquage.

## DFGe : deux formules, deux usages

`calculerDFG()` (`app_ui.js`) retient **CKD-EPI 2021 dès 75 ans**, même quand le poids
est renseigné. Cockcroft-Gault porte l'âge dans sa formule — (140 − âge) — et s'appuie
sur le poids TOTAL : chez le sujet âgé sarcopénique il sous-estime nettement. Sur une
patiente de 84 ans (55 kg, créatinine 126 µmol/L) il rend 25 ml/min quand CKD-EPI rend
36 — l'écart enjambe le seuil de 30 qui contre-indique plusieurs molécules.

**Les deux formules ne servent pas à la même chose** et l'application n'en garde qu'une
valeur : CKD-EPI stadifie la maladie rénale (KDIGO 2024), Cockcroft-Gault est celle sur
laquelle les RCP ont calé leurs paliers d'adaptation posologique (AOD, gabapentine,
allopurinol). Dès que les deux tombent dans des paliers différents (15/30/50/60),
l'encart `#dfgDivergenceNote` affiche **les deux valeurs** et rappelle laquelle sert à
quoi. Ne jamais supprimer cet encart en croyant simplifier : c'est lui qui empêche de
doser un anticoagulant sur un estimateur qui n'a pas servi à établir le palier.

## Le rapport PDF n'est pas l'écran imprimé

L'export est lu par un tiers — confrère, pharmacien, IDE — hors de l'application. Sur
un dossier de 17 médicaments il sortait 23 « prescriptions inappropriées » toutes
rendues avec la même insistance, des identifiants internes en tête de phrase, des
flèches en guise de verbe et des titres répétés mot pour mot dans leur propre détail.
Tout est traité **au rendu** (`buildPdfContent`, `app_core.js`) — on ne réécrit pas les
300 messages de la base :

- **Trois régimes selon la gravité** : `danger` reçoit l'explication complète,
  `warning` une explication courte, `info` son seul titre, regroupé en fin de section
  sous « Points de méthode ». Rien n'est supprimé, l'application affiche tout.
- **`texteClinique()`** retire l'identifiant de règle en tête (`SYND_043 :`,
  `PIM-Check :`), convertit les flèches (une seule → « d'où », une chaîne → « puis »),
  répare les élisions et pose la ponctuation finale.
- **`sansRedite()`** supprime du détail le préfixe qui répète le titre.
- **`clamp()`** coupe à la fin d'une PHRASE, plus au milieu d'un mot.
- **`FUSIONS_RAPPORT`** regroupe des règles qui, venant de référentiels différents,
  disent au lecteur la même chose (STOPP + PIM-Check sur la corticothérapie prolongée ;
  les deux critères « diurétique de l'anse » sur l'indication). Les groupes sont
  **déclarés par identifiant de règle**, jamais devinés par ressemblance — une
  heuristique ferait disparaître une alerte réellement distincte.
- **« Top actions prioritaires » ne figure PAS dans le rapport** : ce bloc ne contenait
  rien qui ne soit ailleurs (interactions critiques, alertes danger, omissions), tronqué
  à 130 caractères. Il reste à l'écran, où il sert de point d'entrée.
- **Les plafonds de troncature sont hauts** (700 caractères pour une alerte `danger`,
  450 pour une `warning`) et `clamp()` coupe à la fin d'une phrase : le rapport a maigri
  par le nombre d'entrées, pas en amputant les messages.
- **Le commentaire libre est encadré et suivi d'un filet** « Analyse automatisée
  GeriaAssist » : c'est la seule partie écrite par un humain, et fondue dans les mêmes
  cartes grises que le reste, elle se lisait comme une conclusion de l'application.
  Il est titré « Commentaire **au** prescripteur » : le rapport lui est *adressé* par
  celui qui a mené la revue d'ordonnance — ne pas rétablir « du ».
- Le panneau des scores apparie chaque `<strong>` au texte qui le suit
  (il affichait le score ACB avec le commentaire du CIA) après avoir retiré
  l'infobulle `.score-tooltip`, qui déversait la grille de cotation complète.
- **Un « point de méthode » ne rend qu'un TITRE — donc il doit porter son attribution.**
  Le régime `info` regroupe les entrées sur une ligne, titre seul. « Mesure de la TA
  couché-debout sous médicament hypotenseur ou orthostatique (≥ 75 ans) » sortait ainsi
  du chapeau : l'écran nomme la molécule qui déclenche la règle (« Concerné chez ce
  patient : CYAMEMAZINE », posé par `renderSingleAlert`), le rapport perdait cette
  ligne avec le reste du détail. Elle est reprise après le titre — sauf sur une entrée
  **fusionnée**, dont le texte est commun à plusieurs règles.

### Ce rendu n'est testable qu'en navigateur

`buildPdfContent()` est écrit CONTRE le DOM rendu : il relit les cartes d'alerte, leur
classe de sévérité, leur `<strong>`, leur clé de masquage. Le `document.querySelectorAll()`
du harnais Node rend `[]`, si bien que le rapport y sort **vide** et que tous ses
invariants passeraient pour vrais. C'était l'angle mort de la zone qui a demandé le plus
de corrections de lisibilité.

`node tools/tests_ui_playwright.cjs` boote l'application dans Chromium (serveur statique
local, port éphémère), injecte un dossier au **même format** que `analyzeCase()` du
harnais, et vérifie le rapport : il n'est pas vide ; une alerte assumée quitte le corps
de la section pour le relevé de fin, avec son motif ; ce relevé n'existe pas quand rien
n'est assumé ; **aucun identifiant de règle** (`EV_D21`) ni handler ne parvient au
destinataire ; « (Générique) » ne s'imprime pas ; un point de méthode qui énumère des
classes nomme celle qui concerne le patient. Les quatre invariants de rendu sont
**validés par mutation**. Le test se déclare IGNORÉ, sans échouer, si Playwright ou
Chromium sont absents — l'application est hors ligne et sans build, ils ne sont pas des
dépendances du dépôt. Il n'est donc **pas** appelé par `node tests.js` : à lancer
séparément après toute modification de `buildPdfContent`.

Corollaire trouvé par ce test : `nomPathoAffiche()` manquait encore sur **trois**
chemins — la liste des comorbidités du PDF, celle de l'export texte, et la pastille de
comorbidité sélectionnée. Le test d'onglets ne pouvait pas les voir, aucun ne passant
par un conteneur `alertes-*`.

## Le plan biologique se range par criticité, pas par fréquence

Le bloc « Bilans à prévoir » listait les 30 paramètres du plan rangés par fréquence,
avec deux fourre-tout — « Selon contexte » et « À la demande » — qui ne sont pas des
échéances mais l'aveu qu'aucune n'a été fixée. Le lecteur y cherchait en vain ce qu'il
doit prescrire au prochain bilan. Trois paliers, dans cet ordre :

1. **À recontrôler** — le paramètre est déjà anormal chez CE patient. Valeur, unité,
   borne franchie, échéance. C'est là que le dossier parle.
2. **Surveillance d'un traitement** — groupée par échéance, avec la molécule qui
   l'impose (jusqu'au semestriel ; au palier annuel l'énumération fait plus de bruit
   que de sens, seuls les noms d'examens y figurent).
3. **Bilan de suivi des comorbidités** — le reste, en une ligne.

Ce qui n'a **ni échéance ni origine médicamenteuse** ne figure plus au plan : c'est un
examen d'orientation, pas un bilan à programmer (une case « Cancer » cochée y faisait
entrer troponine, procalcitonine, lipase et TSH). Le compte des paramètres écartés est
affiché — **jamais de réduction silencieuse** — et le tableau croisé complet reste dans
l'onglet Suivi.

## Un chiffre biologique sans date ne dit pas s'il faut agir ou le refaire

Les valeurs saisies n'avaient **aucune date**. « Créatinine 126 µmol/L » se lisait donc
pareil qu'il s'agisse du prélèvement de la veille ou de celui du trimestre dernier — et
c'est pourtant ce qui décide si le tiers qui lit le rapport doit agir sur le chiffre ou
le refaire d'abord.

Champ `bioDate` (type `date`), placé avec la créatinine et le DFG — donc **visible sans
déplier** la biologie complète, puisqu'il qualifie aussi ces deux-là. Sérialisé dans
l'export JSON, **purgé par `resetPatient()`** : la date du dossier précédent ferait dater
les valeurs du suivant d'un prélèvement qui n'est pas le sien.

`bilanBioDate()` (`utils.js`) est le **point de passage unique** — écran, PDF, export
texte disent exactement la même chose. Il rend `{iso, libelle, jours, anciennete, futur}`.

- **L'ancienneté est un fait, pas un verdict.** « Il y a 3 mois » se dit ; « bilan trop
  ancien » serait un seuil que rien ne fixe — il dépend du paramètre (une kaliémie sous
  diurétique ne vieillit pas comme une TSH) et de la question posée. On donne au lecteur
  de quoi trancher, on ne tranche pas pour lui.
- **Une date postérieure au jour de l'analyse est une faute de saisie**, pas un bilan à
  venir : elle est signalée comme telle plutôt qu'affichée « il y a −81 jours ».
- **Une saisie vide ou invalide rend `null`** — l'absence de date reste l'absence de date,
  elle ne devient jamais « aujourd'hui ».
- Piège d'arrondi corrigé : 730 jours donnaient « il y a 1 an et **12 mois** ». Le reste
  est reporté sur l'année dès qu'il atteint 12.

**Trois rendus, trois usages.** En tête de rapport elle qualifie *tout* le document (et ne
se confond pas avec la date du rapport, en haut à droite) ; sous « Plan biologique » elle
dit de quand date le dernier bilan, ce qui sert à prescrire le suivant ; dans l'onglet Bio
elle ouvre la liste. **Son absence est DITE** — « date du dernier bilan non renseignée » —
sans quoi le lecteur ne distingue pas « pas de date » de « pas de bilan ».

Le bandeau de l'onglet Bio ne porte **pas** de `<strong>`, donc `addAlert` n'y injecte ni
masquage ni « assumer » et il n'est pas compté comme une alerte : on n'écarte pas une date.

*Piège rencontré dans le harnais Playwright, pas dans l'application* : le pilote de test ne
vidait que les cases à cocher, si bien que `bioDate` gardait la valeur du cas précédent et
que le test « aucune date n'est fabriquée » échouait sur du code correct. Les champs bio
sont désormais blanchis entre deux dossiers.

## Import d'un bilan biologique PDF (`bio_import.js`)

Bouton « Importer un bilan biologique » sous la date du bilan (deux UIs, `#bioImportFile`).
Lit la **couche texte** du compte rendu du laboratoire avec pdf.js (`lib/pdf.min.js` +
`lib/pdf.worker.min.js`, **v3.11 legacy UMD**, Apache-2.0), chargés par balises `<script>`
au premier usage — voir « Imports hors ligne » ci-dessous pour le choix de la v3. Un PDF
scanné (sans texte) est renvoyé vers l'OCR image.

**Un compte rendu est un tableau, pas du texte libre.** À côté du résultat du jour se
trouvent l'intervalle de référence et l'**antériorité** — la valeur du bilan précédent,
souvent sur la ligne au-dessus. Aplatir le texte et prendre « le premier nombre après le
libellé » (ce que fait l'extracteur de texte libre) expose à saisir l'antériorité. Les
lignes sont donc reconstruites depuis les positions pdf.js, et la valeur est le premier
nombre qui SUIT le libellé sur SA ligne, avant tout intervalle entre parenthèses.

- **Table déclarée** `BIO_IMPORT_PARAMS` : libellés **ancrés** (« hémoglobine » ne capte
  pas « hémoglobine glyquée » ; « BNP » n'est pas le NT-proBNP), unités acceptées et
  facteurs tirés des **masses molaires** (créatinine mg/L × 8,84 ; urée g/L × 16,65 ;
  glucose g/L × 5,551 ; calcium mg/L × 0,02495…). Une unité absente de la table n'est
  **jamais** appliquée : la ligne est montrée en rouge, décochée et désactivée.
- « G/l » d'un compte cellulaire est un **giga**, pas des grammes : les paramètres de
  comptage ont leur propre table d'unités, la casse n'est pas un indice.
- T4 / T3 importées **seulement en fraction libre et en pmol/L** (« T4 libre », « T4L »,
  « FT4 ») ; une T4 totale n'entre jamais.
- Volontairement **non importés** : D-dimères (FEU/DDU), TCA
  (ratio ou secondes), albuminurie, et le **DFG du laboratoire** — affiché, jamais appliqué,
  GeriaAssist le recalcule depuis la créatinine.
- Valeur **censurée** (« < 0,05 ») : bornée, pas mesurée — montrée, non appliquée. Même
  analyse lue deux fois avec deux valeurs : **conflit**, non appliquée.
- Valeur convertie **hors des bornes** `min`/`max` du champ : décochée d'office — c'est
  presque toujours une erreur d'unité.
- **Aperçu obligatoire** : libellé lu, valeur et unité du laboratoire, intervalle de
  référence du laboratoire (il prévaut), valeur convertie, valeur actuellement saisie.
- **Date de prélèvement** (jamais la date d'édition) → `bioDate`. **Identité** montrée pour
  l'identitovigilance, avec alerte si l'âge ou le sexe diffèrent de la saisie ; âge et
  sexe sont appliqués AVANT la créatinine (le DFG se recalcule à chaque saisie). Le nom
  n'est jamais reporté.

**Données de test : un compte rendu FICTIF.** Le compte rendu réel ayant servi à la mise
au point porte nom, date de naissance et INS : il ne doit jamais entrer dans le dépôt. Le
test Node reproduit sa mise en page (antériorité au-dessus, signe moins U+2212, espace de
milliers, ligne secondaire en mg/L sans libellé) ; le test Playwright fait **imprimer en
PDF par Chromium** un compte rendu fictif et le relit par le vrai chemin (pdf.js + worker).
Validés par mutation : lire l'antériorité, désancrer « hémoglobine », casser le facteur
de la créatinine.

## Imports hors ligne — OCR et PDF fonctionnent en `file://`, sans réseau

En établissement, GeriaAssist est ouvert **comme un fichier** (double-clic sur `index.html`
depuis un disque ou un partage) sous Chrome, et l'accès en ligne peut être bloqué. En
`file://`, Chrome refuse `fetch()`, `import()` et `new Worker(fichier)`, et aucun service
worker ne s'enregistre. Les deux imports échouaient donc dès la première étape — l'OCR sur
« URL scheme file is not supported », l'import PDF sur le module pdf.js. Les tests
passaient : ils servaient l'application en http.

**Règle : un import ne charge que des balises `<script>` locales.** Un test Node interdit
`fetch(`, `import(` et toute URL externe dans `ocr_module.js` et `bio_import.js` ; le test
Playwright ouvre l'application en `file://`, **coupe tout réseau** et exige zéro requête
hors du disque, avec et sans WebAssembly SIMD.

- **OCR** : `lib/ocr/*.inline.js`, GÉNÉRÉS par `node tools/build_ocr_offline.cjs` depuis
  `tools/vendor/tesseract/` (sources jamais servies). Le moteur et le worker y sont des
  **fonctions** dont `ocr_module.js` relit le texte pour fabriquer le worker en mémoire
  (`blob:`) — le worker trouve `TesseractCore` déjà défini et ne télécharge rien. Le modèle
  français y est en base64, remis au worker en octets (`{code: 'fra', data}`).
- **Défaut de Tesseract.js 5.1.1 corrigé à la génération** : une langue fournie en octets
  est désignée à l'initialisation par `data` au lieu de `code` (« couldn't load any
  languages »). Le motif est vérifié unique ; une mise à jour de Tesseract qui le change
  fait échouer la génération plutôt que l'OCR. Validé par mutation (le test hors ligne
  échoue si l'on réintroduit le défaut).
- **Moteur sans SIMD** chargé si `WebAssembly.validate` refuse le SIMD (navigateurs
  anciens) ; imposer le SIMD faisait échouer l'OCR sans explication. WebAssembly désactivé
  par politique de sécurité → message explicite.
- **Délai maximal de 60 s** à l'initialisation : un échec du moteur ne rejette pas toujours
  sa promesse, et la barre restait figée sur « Initialisation OCR... ».
- **pdf.js 3.11 et non 4.x** : la v4 n'existe qu'en module ES, inchargeable en `file://`.
  La v3 legacy est un script classique, et son worker, chargé lui aussi par `<script>`,
  s'exécute sur le fil principal (`pdfjsWorker` défini → « fake worker »). La v3 porte la
  CVE-2024-4367 (code via une police piégée) : parade documentée `isEvalSupported: false`,
  toujours passée.
- Le service worker n'est plus enregistré en `file://` (il y échouait en erreur console).

### La reconnaissance des médicaments dans le texte OCR

Sur une capture de logiciel de prescription (4 médicaments), l'OCR en proposait **24** :
dénosumab et ibandronate « Fiable », six acides « Probable », scopolamine sur « soins »…
Trois causes dans `ocr_module.js`, toutes d'appariement — la lecture Tesseract était bonne :

- le champ `princeps` était découpé sur « / » et « , » : « Bonviva (PO 150 mg/mois ou IV
  3 mg/3 mois) » produisait un « nom » `mois`, que le mot « mois » de la posologie
  retrouvait ; « (mal des transports/soins palliatifs) » produisait `soins` ;
- la correspondance par **préfixe** faisait de « ACIDE » (acide folique) un acide fusidique,
  zolédronique, acétylsalicylique… ; et par **sous-chaîne**, « comprimé » désignait le
  phosphate d'aluminium.

Désormais `_marques()` lit chaque marque **comme un nom** — parenthèses retirées avant le
découpage, coupure au premier chiffre, mots génériques exclus (`MOTS_GENERIQUES` : forme,
posologie, « acide »…) — et l'appariement est **exact** (DCI entière, y compris sur deux ou
trois mots d'une même ligne, ou marque). Une faute de lecture n'est tolérée que sur un mot
long (une lettre dès 7 caractères, deux dès 11), et une telle lecture n'est **pas cochée
d'office** dans l'aperçu. Test : la capture fictive rend exactement ses 4 médicaments ; le
rappel reste ≥ 99 % sur toutes les DCI et premières marques de la base ; validé par mutation
(l'ancien algorithme échoue). « VIT B12 » (collyre) n'est pas reconnu : la cyanocobalamine
de la base est la forme systémique, et l'apparier serait une erreur.

### Prétraitement d'une capture d'écran (4.98)

Une capture de logiciel de prescription est écrite en **8 à 11 px** : Tesseract y lisait
« DOUPRANE », « FORNIGA », « AIDE FOLIQUE ». `_pretraiter()` (`ocr_module.js`) agrandit
l'image (interpolation lissée) jusqu'à ~4 500 px de large (facteur ≤ 4, rien au-dessous de
×1,3 : une photo ou un scan est laissé tel quel), la passe en niveaux de gris et étire son
contraste — ce qui aplatit aussi les bandeaux colorés. La binarisation reste à Tesseract.
Mesuré sur une capture **fictive** (`tools/data/capture_prescription_fictive.html`, 9 px) :
**0 → 7** médicaments lus exactement, aucun faux positif ; 3 500 px n'en rendait que 6.
Test Playwright, validé par mutation. Une capture réelle porte identité, NIR et date de
naissance : elle ne sert jamais de donnée de test.

### L'interface moderne est locale, elle aussi

Elle chargeait Tailwind depuis `cdn.tailwindcss.com` (compilé dans le navigateur à chaque
ouverture) et ses polices depuis Google Fonts : bloqués par l'établissement ou ouverte en
`file://` hors ligne, elle perdait toute mise en page et ses icônes s'affichaient comme des
mots (« settings », « print »).

- `lib/tailwind-modern.css` (Tailwind 3.4.19 compilé) et `lib/fonts-modern.css` (polices en
  base64 — Manrope et Inter en sous-ensemble latin, Material Symbols réduit aux icônes
  employées) sont **GÉNÉRÉS** par `node tools/build_modern_offline.cjs` (réseau requis, poste
  de développement ; Tailwind n'est pas une dépendance du dépôt, `npx` récupère la version
  figée). La configuration Tailwind vit dans `tools/tailwind.modern.config.cjs`, **source
  unique** — elle ne doit pas revenir en ligne dans la page.
- **À relancer après tout ajout d'une classe Tailwind ou d'une icône** dans
  `index_modern.html`. Un test Node le rappelle : toute classe de la page doit exister dans le
  CSS compilé, toute icône dans la police réduite. `CLASSES_SANS_CSS` liste nommément les
  exceptions (crochets JS, couleurs jamais définies dans la configuration — déjà sans effet
  sous le CDN). Validé par mutation.
- La feuille Tailwind est liée **en fin d'en-tête**, après le `<style>` de la page : le CDN
  y injectait ses règles, et c'est cet ordre qui départage les conflits.
- Test Playwright : interface moderne en `file://`, réseau coupé — zéro requête externe,
  fond « surface » appliqué, polices chargées, icône rendue comme un glyphe.

## Audit de cohérence de la biologie (04/11/2026)

Audit croisé de toute la base : référentiel `MASTER_DB.BIOLOGIE` (47 paramètres), champs de
saisie des deux interfaces, conversions de saisie et d'import, `BIO_NORMES`, seuils des règles
(`condition.bio`, `BIOLOGIE.REGLES`), seuils écrits en dur dans `app_analysis.js`, définitions
des syndromes. **Cohérent** : toute référence `BIO_xxx` existe ; chaque seuil est dans l'unité
de son paramètre ; les facteurs de l'import PDF et de la saisie (B12 1,355 ; folates 0,441 ;
digoxine 1,28) sont justes ; calcium corrigé (Payne) et gradations conformes aux syndromes.

Corrigé :
- **13 codes LOINC sur 47 étaient faux** — vérifiés un à un : CPK portait le code du
  cholestérol total (2093-3 → 2157-6), vitamine D celui du **calcitriol** (1649-3 → 62292-8,
  25-OH D2+D3), osmolalité celui de la **LDH** (2532-0 → 2692-2), CST celui de la capacité
  totale de fixation (2500-7 → 2502-3) ; réticulocytes en %, D-dimères en DDU, TCA en
  secondes, TP en secondes alors que l'unité de la base est G/L, FEU, ratio, % (→ 14196-0,
  48065-7, 63561-5, 5894-1) ; urée en azote uréique (→ 22664-7) ; DFG en MDRD (→ 98979-8,
  CKD-EPI 2021) ; trois codes **inexistants** (QTc 8636-5 → 8636-3, folates 2283-6 → 2284-8,
  lactates 2519-9 → 2524-7). Les LOINC ne sont lus par aucun code (métadonnées), mais un
  export interopérable les emporterait. Table figée par un test.
- **Triglycérides** : `SYND_030` est défini « TG > 5,6 **mmol/L** » (ESC/EAS 2019) ; le code
  comparait 5,6 au champ saisi en **g/L** — l'alerte sortait à 6,3 mmol/L. Conversion
  explicite (1 mmol/L = 0,8854 g/L).
- **Bornes de saisie** : B12 et folates sans min/max dans l'interface moderne (l'import PDF
  s'en sert pour décocher une erreur d'unité) ; QTc borné 300-700 ms dans les deux ;
  libellés osmolalité et TCA alignés. Un test vérifie la parité min/max/step de tous les
  champs biologiques.

**T4 / T3 libres (3.97)** : le champ était en nmol/L (fraction TOTALE, seuils 60 / 120 et
2,7) alors que les laboratoires rendent la **T4 libre en pmol/L** ; une T4L normale (15)
était lue « < 60 » et faisait annoncer une **hypothyroïdie avérée**. Les deux champs sont
désormais T4 libre / T3 libre en pmol/L, bornes de signalement **T4L 12-22, T3L 3,1-6,8**
(choix du prescripteur — l'intervalle du laboratoire prévaut ; attribution à un réactif non
vérifiée, ne pas l'écrire). L'import PDF lit « T4 libre / T4L / FT4 » et « T3 libre / FT3 »
en pmol/L seulement ; une T4 totale n'y entre jamais.

**Phosphore (3.98)** : saisi et lu par `SYND_040` sans code canonique (même cas que le CST
avant `BIO_047`), et `SYND_040` désignait la calcémie comme cible. Code **`BIO_048`**
(Phosphatémie, mmol/L, LOINC 14879-1), bornes 0,80-1,45, ligne de suivi dans la MRC,
`SYND_040` lu sur `BIO_048`. L'alias `BIO_PHOS` reste pour les lectures existantes.
**Hypophosphatémie** graduée (Manuel MSD : légère 0,65-0,80 informative, modérée 0,32-0,65
orange, sévère < 0,32 rouge) : elle nomme d'abord le **syndrome de renutrition** (patient
dénutri réalimenté, NICE CG32), et n'impute que ce que l'ordonnance porte — sels d'aluminium
(phosphate d'aluminium, sucralfate : chélation digestive) et diurétiques.

**Troponine (3.99)** : les seuils mêlaient deux dosages (16/34 = 99ᵉ percentile hs-cTnI
Abbott ; 52 = rule-in hs-cTnT). Sélecteur **`bioTropoReactif`** (deux UIs) : hs-cTnI Abbott
(99ᵉ percentile F 16 / H 34, rule-in ESC 0h/1h ≥ 64 ng/L) ou hs-cTnT Roche (14, rule-in
≥ 52). Non déclaré : signalement au-delà de 14 ng/L, sans graduation, et demande du réactif.
C'est un **réglage du laboratoire** : déclaré dans `PREFERENCES` (survit à « Nouveau »),
mémorisé en `localStorage` (`geria-tropo-reactif`), et pris dans le hash de mémoïsation.

**Dossiers enregistrés avant 3.97** : leur `bioT4`/`bioT3` est une fraction TOTALE en
nmol/L (≈ 100 pour une T4 normale), qui relue en pmol/L libre annoncerait une
hyperthyroïdie. L'export porte désormais `unites: { bioT4, bioT3 }` ; à la relecture
(fichier JSON comme session), une valeur sans ce marqueur n'est **pas reprise** et un
message demande de la ressaisir (`_champsUniteObsolete`, `app_core.js`).

**Points restants** :
- `BIO_027` (bilan lipidique) n'a pas de champ propre (saisie en LDL / HDL / TG) : depuis
  4.00, la ligne du Suivi montre le **LDL**, HDL et TG en infobulle.

## Biologie ↔ médicament correcteur — l'imputabilité doit pouvoir se lire

Question posée (04/11) : le lien pathologie / biologie / correcteur tient-il ? Vérifié dans
les deux sens sur dossiers fictifs : anomalie sans correcteur (conduite, bilan), correcteur
prescrit sur une valeur normale ou inverse (surcorrection). Le premier sens tenait ; le
second était presque muet.

**Les listes `IMPUTABILITE_FREQ` de `MASTER_DB.SYNDROMES` n'imputaient pas ce qu'elles
nommaient.** Trois défauts cumulés :

1. **Découpage** à chaque virgule, y compris DANS une parenthèse : « Sulfonylurées
   (Glibenclamide, Gliclazide) » donnait « Sulfonylurées (Glibenclamide », qui ne désigne
   rien. `termesImputabilite()` (`utils.js`) ne coupe qu'hors parenthèses, sur `,` et `/`.
2. **Termes rédigés comme de la prose** — « IPP long cours », « Vitamine D excessive »,
   « Laxatifs stimulants », « Antipaludéens » (pluriel absent du libellé) : jamais résolus.
   Ils nomment désormais les DCI ou une clé déclarée, la nuance passe entre parenthèses.
3. **Matcheur par sous-chaîne** : `patientHasMedClass` cherchait le terme n'importe où dans
   la DCI et le libellé. « iec » est dans « allerg-IE-Chez » (cétirizine), « ipp » dans
   « alternative au carbonate si IPP » (pidolate de calcium), « potassium » dans
   « chélateur du potassium » (Lokelma imputé dans une hyperkaliémie), « azt » dans
   aztréonam. Désormais `matchesDrugClass` d'abord ; la recherche brute ne sert qu'aux
   termes ≥ 4 caractères qui ne sont pas une classe déclarée. Seules pertes réelles —
   Entresto et amiloride/triamtérène dans l'hyperkaliémie — sont nommées explicitement.

**On affiche la DCI prescrite, pas le terme de la liste** (`medsImputables()`,
`app_core.js`) : sous cholécalciférol seul, le terme « calcitriol », cité par le libellé du
cholécalciférol, faisait lire un médicament non prescrit.

Ajouts aux listes : hypokaliémie ← résines et cyclosilicate ; hypothyroïdie ←
antithyroïdiens ; hypercalcémie ← vitamine D (5 formes) et sels de calcium ;
hyperkaliémie ← finérénone, AINS, héparines (hypoaldostéronisme), ciclosporine,
tacrolimus. **Retiré** : « ICa dihydropyridines » de la décompensation cardiaque — les DHP
sont neutres dans l'IC (ESC), l'œdème qu'elles donnent n'est pas une rétention.

Invariant : tout terme d'imputabilité (syndromes < `SYND_043`, les suivants ne sont pas
évalués par `checkBioSyndrome`) résout au moins un médicament, ou figure dans
`HORS_BASE` du test avec son motif (molécule absente, cause non médicamenteuse).

**Surcorrection, désormais signalée** :
- **ASE et Hb > 11,5** (orange) / **> 13** (rouge) — KDIGO Anémie 2012, 3.5.1 (2C) et 3.6
  (1A). L'encart d'anémie ne sortait que sur une Hb basse.
- **25-OH D > 150 ng/mL** — intoxication (Endocrine Society, Holick 2011) ; rouge si
  hypercalcémie associée.
- **Thyroïde sous traitement** : hypothyroïdie sous antithyroïdien → réduire l'ATS, ne pas
  ajouter de lévothyroxine ; TSH haute sous lévothyroxine → observance, prise à jeun,
  interactions (calcium, fer, IPP), puis majoration ; TSH freinée → surdosage.
- **`EV_J09`** (STOPP J9) se déclenchait sur la TSH mesurée **sous** traitement et disait
  « aucune preuve de bénéfice » : une substitution insuffisante d'hypothyroïdie avérée y
  était lue comme un traitement inutile. Énoncé comme règle de choix : vérifier
  l'indication initiale, ne pas arrêter si l'hypothyroïdie était avérée.
- **Urate** : sans goutte (`PAT_024`) déclarée, la carte « Accès goutteux » et sa colchicine
  ne sortent plus — « hyperuricémie sans goutte déclarée » (ACR 2020 : pas d'hypo-uricémiant
  dans l'hyperuricémie asymptomatique). Hypo-uricémiant sans goutte → l'indication est
  demandée, pas devinée.

**Conduites réécrites sur leur source** :
- Hyponatrémie : bilan (osmolalités, natriurèse, volémie, TSH, cortisol) ; restriction
  hydrique seulement en SIADH ou hypervolémie ; 10 mmol/L les 24 premières heures puis
  8/24 h (ESE/ESICM/ERBP 2014). Elle était proposée d'emblée, y compris à l'hypovolémique.
- Hypercalcémie : PTH, 25-OH D, phosphore, électrophorèse ; pas de furosémide
  systématique (Society for Endocrinology 2016). **Piège** : écrire « diurétique de l'anse »
  dans cette conduite la fait effacer par `CONDUITE_CLAUSES_CONDITIONNELLES` chez un patient
  qui n'en reçoit pas — la phrase dit « furosémide ».
- Vitamine D : ampoules de 100 000 UI **espacées de 15 jours** (GRIO 2011), non hebdomadaires ;
  doses faibles et intervalles courts (GRIO 2019, relevé par source secondaire — grio.org
  non joignable depuis la session) ; pas de bolus massif (Sanders, JAMA 2010).
- Hypomagnésémie : 0,50-0,69 est « modérée », « sévère » sous 0,50 (Manuel MSD).

### Bilan associé et causes non médicamenteuses (4.11)

- **`_bilanAssocie()`** (`app_analysis.js`) : un trouble ionique en cache souvent un autre —
  hypophosphatémie, hypokaliémie et hypomagnésémie vont ensemble dans la renutrition et
  l'alcoolisme, et une hypokaliémie ne se corrige pas tant que le magnésium manque. La ligne
  « Bilan associé » montre la valeur **dosée** avec sa lecture, et **demande** ce qui ne
  l'est pas. ECG quand le trouble n'est plus léger ou qu'un autre ion est bas :
  hypophosphatémie → K, Mg, Ca (+ ECG si P < 0,65 ou K/Mg bas) ; hypokaliémie → Mg (+ ECG
  si K < 3) ; hypocalcémie → Mg, vitamine D (+ ECG si < 2,0) ; hypomagnésémie → K, Ca
  (+ ECG si < 0,5 ou K bas).
- **`CAUSES_AUTRES`** (`MASTER_DB.SYNDROMES`) : alcool, déshydratation, renutrition,
  insuffisance surrénale… L'ordonnance n'explique pas tout. Ces causes ne vont **pas** dans
  `IMPUTABILITE_FREQ`, que le moteur cherche dans l'ordonnance (un test l'interdit) ;
  elles sont affichées telles quelles sous « Autres causes à rechercher ».

## Pièges d'interprétation de la biologie (4.20) — point bibliographique

Un chiffre juste peut être mal lu. Bloc « PIÈGES D'INTERPRÉTATION » de `app_analysis.js`
(après la digoxinémie). **Doctrine** : un piège ne sort que si le dossier réunit la valeur
ET la circonstance qui la fausse ; carte **informative** (🔎), jamais une gravité ; le
**titre porte le message entier**, le PDF ne gardant que le titre d'une carte informative.
Quand une carte existe déjà pour le paramètre, le piège y est écrit plutôt qu'ajouté
(troponine, digoxinémie, B12 dans l'encart d'anémie).

| Piège | Déclencheur | Référence | Vérification |
|---|---|---|---|
| HbA1c surestimée | HbA1c + ferritine < 30 (ou CST < 20 sans ferritine ≥ 100) | English, *Diabetologia* 2015;58:1409 (revue systématique : carence martiale → HbA1c ↑ ; normalisation jusqu'à 6 mois) | résumé + presse |
| HbA1c peu fiable (souvent ↓) | HbA1c + ASE, DFG < 30 ou anémie non carentielle | ADA *Standards of Care* (renouvellement érythrocytaire, ASE, dialyse, transfusion) ; English 2015 | éditions 2023-2024 citées par sources secondaires |
| Hyponatrémie de translocation | Na < 135 et glycémie > 11 mmol/L ; Na corrigée = Na + 2,4 × (gly − 5,6)/5,6 | Hillier, *Am J Med* 1999;106:399 (facteur 2,4 ; le 1,6 classique sous-corrige) | résumé |
| Pseudo-hyperkaliémie | K > 5 et plaquettes > 500 G/L ou leucocytes > 100 G/L | Šálek, *Biochem Med* 2018 ; seuils approximatifs (séries de cas) | sources secondaires |
| D-dimères ajustés à l'âge | 500 < D-dimères ≤ âge × 10 µg/L FEU, âge ≥ 50 | Righini, ADJUST-PE, *JAMA* 2014;311:1117 | résumés concordants |
| TSH et âge | TSH 4 → 5,9 (70-79 ans) ou → 7,5 (≥ 80 ans), sans traitement thyroïdien, T4L non basse | Surks & Hollowell, *JCEM* 2007;92:4575 (NHANES III, 97,5ᵉ percentile 5,9 et 7,49) | résumé |
| TSH en maladie aiguë | TSH anormale et CRP > 100 ou PCT > 2 | AACE/ATA (doser en hospitalisation seulement sur forte suspicion) | revue citant les recos |
| DFG surestimé (faible masse musculaire) | créatinine dosée, âge ≥ 70, IMC < 22 (seuil GLIM ≥ 70 ans) | KDIGO 2024 (cystatine C quand la créatinine est prise en défaut) | sources secondaires |
| Hémoconcentration | Na > 145 ou urée/créatinine > 100, avec Hb ou albumine dosée | physiologie — aucun chiffre propre | — |
| Troponine et IRC | troponine > 99ᵉ percentile et DFG < 30 | ESC 2023 SCA ; méta-analyse *EHJ-ACVC* (spécificité d'un dosage isolé ↓ en IRC) | guideline non lue en texte intégral |
| Digoxinémie précoce | toute digoxinémie signalée | RCP français (Hémigoxine/Digoxine Nativelle) : **≥ 8 h** après la prise — les sources américaines disent 6 h | RCP (copie tiers) |
| B12 normale et macrocytose | B12 ≥ 150 pmol/L dans l'encart macrocytaire | BSH, Devalia, *Br J Haematol* 2014;166:496 (acide méthylmalonique en 2ᵉ ligne ; pas de seuil universel) | résumé |

**Lot 2 (4.30) et présentations atypiques** — même doctrine ; une présentation atypique
s'arme sur un **contexte déclaré** (confusion, chutes, troubles cognitifs légers), jamais sur
l'âge seul. Créatinine majorée sans baisse du DFG (triméthoprime, cimétidine, cobicistat,
ritonavir — Lepist 2014, German 2012 ; fénofibrate — FIELD) ; pseudothrombopénie à l'EDTA
(thrombopénie isolée < 100) ; leucocytose sous corticoïde (Shoenfeld 1981) ; PAL élevées et
GGT normale = os, ASAT + CPK = muscle (ACG, Kwo 2017) ; urée/créatinine > 121 (≈ BUN/Cr
> 30) **avec anémie** = hémorragie digestive haute (Srygley 2012) — et alors la carte
« hémoconcentration » se tait ; hyperferritinémie avec saturation < 45 % (EASL 2022) ; PCT
en IRC < 30 ; NT-proBNP et obésité (HFA : −25/−30/−40 %) ; T4L sous héparine (Jaume 1996) ;
TSH basse sous corticoïde (Haugen 2009) ; fièvre gériatrique ≥ 37,8 °C (IDSA 2009) ;
inflammation sans fièvre (Norman 2000) ; **confusion** → bilan HAS 2009 avec les dosages
manquants nommés, causes silencieuses (globe, fécalome, douleur, SCA, hypoxie), bactériurie
seule non traitée (IDSA 2019) ; **troubles cognitifs légers** → causes curables (HAS 2011) ;
lithiémie (12 h, tube hépariné au lithium) et hyponatrémie + chutes (Renneboog 2006) écrites
dans leurs cartes. Catalogue complet, statut et niveau de vérification de chaque source :
`docs/catalogue_pieges_biologie_et_presentations_atypiques.md` (95 entrées).

**Associations évocatrices (4.40)** — `ASSOCIATIONS_BIO` (`app_analysis.js`), table
déclarée : chaque entrée porte `severite`, et la couleur en découle par concaténation
(`'alert-' + severite`) — jamais un littéral, le cliquet des couleurs l'exige. **Une suspicion
n'est jamais rouge.** Quinze entrées : CRAB (IMWG 2014), hyperparathyroïdie (Ca haut + P
bas), lyse tumorale (Cairo-Bishop, **seulement si cancer déclaré** — l'IRC seule réunit K et
P hauts), angiocholite (Tokyo 2018), syndrome malin des neuroleptiques (Gurrera 2011), SHH
(ADA/EASD 2024), hyponatrémie non hypotonique et trou osmolaire, hyperaldostéronisme,
insuffisance surrénale, BRASH, microangiopathie, profil d'alcoolisation, Wernicke (EFNS
2010), triade de Hakim. Piège rencontré : **CRAB sortait sur l'anémie de l'IRC connue** —
le critère rénal ne compte que sans `PAT_029` déclarée. Un chevron brut dans un titre
(« Hb < 10 ») casse la clé de masquage : l'écrire en toutes lettres. Chaque association est
testée dans les deux sens (combinaison → sort ; un élément manquant → ne sort pas).
**Lot 2 (4.60)**, douze de plus : hémolyse (BSH 2017), rhabdomyolyse avec atteinte rénale
(Bosch 2009), agranulocytose sous antithyroïdien ou clozapine (ATA 2016), crise
thyrotoxique, coma myxœdémateux (Popoveniuc 2014), atteinte hépatique aiguë avec
coagulopathie **hors anticoagulant** (EASL 2017 ; N-acétylcystéine nommée sous
paracétamol), diabète insipide (urines moins concentrées que le plasma, mesuré ou calculé ;
lithium nommé), syndrome sérotoninergique (≥ 2 agents + fièvre ou confusion → clonus,
Hunter 2003), hématome sous-dural (chutes + anticoagulant + troubles cognitifs, NICE NG232),
ictère cholestatique apyrétique avec amaigrissement, hypercalcémie + PAL osseuses — qui fait
alors taire le piège « PAL osseuses » du lot 2 (un fait, une carte).

**Éosinophiles (4.70)** — champ `bioPne` (G/L, `BIO_051`, LOINC 26449-9, borne haute 0,5 —
ICOG-EO), deux interfaces, export, reset, hash, **import PDF** (libellé ancré « polynucléaires
éosinophiles », lignes en % écartées comme pour les PNN). Trois associations : **DRESS**
(PNE ≥ 0,7 + molécule à risque + fièvre ≥ 38,5 ou cytolyse, RegiSCAR — minocycline exclue de
la liste, sa clé capte les autres tétracyclines par le libellé), **néphrite interstitielle
aiguë** (PNE > 0,5 + atteinte rénale **sans IRC déclarée** + IPP/AINS/bêtalactamine…),
**éosinophilie isolée** (graduée à 1,5 ; anguillulose à écarter sous corticoïde), qui se tait
quand DRESS ou NIA a parlé — et nomme alors la molécule à risque de DRESS à surveiller.

**Associations, lot 3 (4.90)** — hypoperfusion/sepsis (lactates + PCT, CRP ou température),
« triple whammy » avec atteinte rénale (Lapi 2013 ; la double association n'en est pas un),
surdosage en AVK avec anémie (conduite HAS 2008 selon l'INR), pancréatite biliaire (ALAT
> 3 N, Tenner 1994) et hypercalcémique, thrombopénie 100-150 G/L sous héparine (score 4T,
ASH 2018), surcharge en fer (EASL 2022), ostéomalacie (Munns 2016), préalbumine et
inflammation — **rangée en piège** : une entrée de la table peut porter `rubrique: 'piege'`
(icône 🔎, rubrique des pièges) ou `rubrique: 'anomalie'`. Écartés comme doublons : une
association « torsades » (la carte QTc de `SYND_003` demande déjà de corriger K et Mg) et la
TIH sous 100 G/L (portée par `SYND_004`) ; l'ostéomalacie fait taire le piège « PAL osseuses ».

**Onglet Bio en trois rubriques (4.80)** — `_rubriquesBio()` (`app_analysis.js`), appliqué au
tampon de `alertes-bio` dans `flushAlerts` : « Anomalies et syndromes » (cartes de syndrome,
bilan associé, lecture urinaire, et les associations marquées `rubrique: 'anomalie'` —
l'éosinophilie isolée), « Associations évocatrices » (`data-association`), « Pièges
d'interprétation » (titre 🔎). Ce qui n'est pas une carte reste en tête. L'en-tête
(`.bio-rubrique`, styles en ligne pour les deux interfaces) n'a ni classe `alert` ni
`<strong>` : ni compté, ni masquable, ni relu par l'export texte. **Pas d'en-tête quand une
seule rubrique est remplie.** Le regroupement précède la mémoïsation. Le « rapport complet »
imprimable recopie l'onglet, rubriques comprises ; **le PDF de synthèse n'inclut pas l'onglet
Bio** (choix ancien, écrit dans `buildPdfContent`) — seul son plan biologique y figure.

**Syndrome néphrotique (4.71)** — albuminurie ≥ 2200 (équivalent de 3,5 g/j de protéinurie)
+ albuminémie < 30 g/L (KDIGO 2021) → orange, causes du sujet âgé (extramembraneuse et
cancer, amylose → électrophorèse/immunofixation/chaînes légères, diabète, AINS nommé) ;
albuminurie de rang néphrotique seule → info, albuminémie demandée ou dite normale.

**Biologie urinaire et SIADH (4.50)** — deux champs, `bioOsmU` (osmolalité urinaire,
mOsm/kg, `BIO_049`, LOINC 2695-5) et `bioNaU` (natriurèse sur échantillon, mmol/L,
`BIO_050`, LOINC 2955-3), dans les deux interfaces, l'export JSON, `resetPatient()` et le
hash. **Pas de bornes de signalement** : une valeur urinaire n'a de sens que rapportée à la
natrémie. Lus par `_lectureUrinaire()` dans la carte d'hyponatrémie (un fait, une carte),
selon l'arbre ESE/ESICM/ERBP 2014 : rien de dosé → les demander ; Uosm ≤ 100 → excès d'eau
(pas un SIADH) ; Uosm > 100 sans natriurèse → la demander ; natriurèse ≤ 30 → volume
circulant efficace bas ; > 30 sous diurétique → ininterprétable, le diurétique d'abord ;
> 30 sans diurétique → SIADH probable si euvolémie, **après** hypothyroïdie (TSH lue ou
demandée), insuffisance surrénale (cortisol à doser) et insuffisance rénale (DFG lu). Rien
n'est dit si l'osmolalité plasmatique est ≥ 275 : la carte « non hypotonique » prend le
relais. Non importés par l'import PDF (risque de confusion sang/urine sur un même libellé).

**Déjà traités ailleurs** : calcémie corrigée par l'albumine (Payne) ; ferritine et
inflammation (seuil carentiel à 100 si CRP élevée, encart d'anémie) ; albumine ≠ dénutrition
(GLIM) ; NT-proBNP et facteurs confondants (`SYND_029`) ; troponine selon le réactif.

**Non retenus, faute de déclencheur ou de source vérifiée** : interférence de la biotine
sur les immunodosages (aucune biotine en base) ; NT-proBNP abaissé par l'obésité ;
imprécision de la calcémie corrigée (calcium ionisé) — attribution non vérifiée ;
pseudo-hyponatrémie des hypertriglycéridémies et paraprotéinémies (dépend de la méthode du
laboratoire) ; hémolyse du prélèvement (seul le laboratoire la voit).

## Carence martiale — ASH 2026 (8.67)

`carenceMartiale({fer, cst, inflammation, facteurRisque})` (`utils.js`) est le **seul** point de
lecture du diagnostic de carence (SYND_006, piège HbA1c, carte « carence martiale sans anémie »).
Source : *American Society of Hematology 2026 guidelines for diagnosis of iron deficiency*, Powers
JM et al., Blood Adv 2026;10(21):7353, doi:10.1182/bloodadvances.2025015950 (constante
`ASH_FER_2026`, citée en toutes lettres dans le texte affiché, à la demande de Julien) :
- sans inflammation : ferritine **≤ 30** (reco 2) ; **≤ 50** si facteur de risque persistant
  déclaré (IPP ou anti-H2 prescrit, ulcère `PAT_021`, RGO `PAT_053`, SJSR `PAT_051`) ;
- inflammation (MRC, IC, cancer, ou CRP > 5) : **CST < 20 % OU ferritine < 100** (reco 5) ;
- un CST bas isolé sans inflammation ne suffit pas. Aucun seuil propre au sujet âgé.
`critere` est écrit sans chevron (il entre dans des titres). Les seuils de maladie (ESC 2026 IC
pour le fer IV, KDIGO pour l'ASE) restent distincts : l'ASH le prévoit. Badge ferritine : borne
basse 30 **incluse** (`basInclus`) dans les deux sexes.

## Sevrage des benzodiazépines — HAS juin 2015 (8.68)

Protocole unique (« Protocoles de déprescription guidée », `app_analysis.js`), même rythme dans les règles et
les fiches : 5 à 10 % toutes les 1 à 2 semaines (p. 11), quelques semaines à plusieurs mois (p. 27 dit 4 à 10 semaines, p. 44 « en mois plus qu'en semaines »). **Ne jamais
conseiller de passer à une demi-vie courte avant le sevrage** : la HAS ne le dit pas ; le diazépam est réservé aux
cas difficiles, avec réserve chez le sujet âgé. Se tait si durée < 1 mois, catatonie, soins palliatifs, ou
clobazam/clonazépam avec épilepsie déclarée. Clé `benzodiazepine` seule (« hypnotique » captait le phénobarbital).

## Bornes biologiques (`BIO_NORMES`, `bioAnormal()` dans `utils.js`)

`_bioStatusBadge` ne connaissait que **six** paramètres et rendait un badge VERT « OK »
pour tous les autres : une GGT à 138 UI/L, une albumine à 34 g/L et une CRP à 10 mg/L
ressortaient normales. **Un vert par défaut est pire que pas de badge** — il affirme une
normalité que rien n'a vérifiée.

- Ce sont des **seuils de signalement**, pas des intervalles de référence : ceux du
  laboratoire prévalent toujours (technique, calibrant).
- Volontairement **absentes** là où aucun seuil unique n'a de sens : INR (dépend de
  l'indication), troponine (du réactif), NT-proBNP (de l'âge — traité par `SYND_029`),
  bilan lipidique (du risque cardiovasculaire). `bioAnormal()` rend alors `null`, et le
  badge affiche « n. c. » plutôt qu'un verdict.
- Bornes propres au sexe pour créatinine, uricémie, hémoglobine, GGT, CPK, ferritine
  et QTc. Sexe inconnu → bornes féminines, plus basses donc plus sensibles.

## Ce que le rapport ne doit pas nommer

- **Libellé d'interaction** : le `classe` d'une entrée `ddi_interact_v2` ÉNUMÈRE les
  molécules couvertes, pas celles que le patient prend. Sous furosémide + venlafaxine,
  « Carbamazépine / IRSS — hyponatrémie (SIADH) » faisait lire le nom d'un antiépileptique
  absent. `_libelleInteraction()` (`app_analysis.js`) ne garde que la partie **mécanisme**
  quand le libellé nomme une molécule non prescrite ; le libellé officiel reste en infobulle.
- **Cascades iatrogéniques** : ne jamais employer la clé générique `antimuscarinique`,
  qui atteint par sous-chaîne l'alias `antimuscariniqueinhale` et capte les LAMA de la
  BPCO. Les DCI vésicales sont nommées une à une.
- **Plan biologique** : `BIO_CONDITIONNEL` retire un paramètre dont la pertinence dépend
  d'une AUTRE prescription. L'INR figure dans la cible du paracétamol (déséquilibre d'un
  AVK sous forte dose chronique) : sans AVK au dossier, une patiente sous apixaban se
  voyait réclamer un « INR mensuel » que l'INR ne sait pas mesurer.
- **Charge anticholinergique** : les voies locales sont hors du total ; elles étaient
  pourtant listées parmi les contributeurs, si bien que la somme ne correspondait pas à
  la liste qui la suivait. Elles ont leur propre ligne et **gardent leur valeur**.

## Albuminémie — deux lectures, dont une fausse

**Ce que l'albumine ne dit PAS : la dénutrition.** Le cadre GLIM ne la retient pas comme
critère diagnostique — elle chute avec l'inflammation, l'hémodilution, une fuite rénale ou
digestive, indépendamment des apports. Le contexte s'appelait `denutrition_severe`, ce qui
faisait dire au chiffre ce qu'il ne porte pas ; il s'appelle désormais `hypoalbuminemie`,
et le message de l'onglet bio nomme l'inflammation et le pronostic, puis renvoie le
diagnostic nutritionnel à ses propres critères (perte de poids, IMC, masse musculaire).

**Ce qu'elle dit : la pharmacologie change.** `SUP_ALB_01` — sous 30 g/L, la fraction
LIBRE d'un médicament fortement lié augmente alors que la concentration TOTALE rendue par
le laboratoire peut rester normale. Démontré pour le valproate : la concentration libre
corrèle aux symptômes neurologiques (r = 0,384 ; p = 0,013), la totale non (r = 0,187 ;
p = 0,241) — Doré, *Pharmacotherapy* 2017, DOI 10.1002/phar.1965.

- **Liste CURÉE, jamais « tout médicament ≥ 90 % »** : 177 molécules de la base
  franchissent ce seuil, les alerter toutes noierait le lecteur. Ne figurent que celles
  dont la conséquence clinique est documentée (valproate, phénytoïne, ceftriaxone, AVK,
  sulfamides hypoglycémiants, AINS).
- **Aucun facteur de correction n'est proposé**, et c'est délibéré : les fractions libres
  observées vont de 22 à 83 % sans relation nette au poids, à l'âge, à la créatinine ni à
  la dose (VandenBerg, *Ment Health Clin* 2018, DOI 10.9740/mhc.2017.01.013). On oriente
  vers le dosage libre, on ne calcule pas ce que la littérature ne soutient pas.
- Déclenchée sur l'**albuminémie seule** : une albuminémie basse abaisse la liaison quelle
  qu'en soit la cause, l'hépatopathie n'est pas requise.
- Corrigé au passage : trois fiches portaient `albumine: "0,9"` — la FRACTION saisie à la
  place du POURCENTAGE — si bien que le valproate, le divalproate et la cyamémazine ne
  franchissaient jamais le seuil de 85 % du bloc hépatique.

**Et la lecture fausse était encore imprimée, trois lignes plus bas.** `SYND_033`
(« Dénutrition / Hypoalbuminémie ») sortait sur le MÊME chiffre, juste sous l'encart
ci-dessus, avec exactement la lecture que celui-ci vient d'écarter : *« Évaluation
nutritionnelle (MNA), compléments nutritionnels oraux »*. Le lecteur recevait donc, à trois
lignes d'intervalle, « l'albumine n'est pas un critère de dénutrition » puis un diagnostic
de dénutrition posé sur l'albumine. Ce n'était pas une redondance, c'était une
contradiction — et elle a survécu à la correction précédente parce que celle-ci n'avait
traité qu'un des deux blocs.

Même remède que pour l'anémie : `checkBioSyndrome('SYND_033', true, { rendre: false })` —
le syndrome est **calculé sans être rendu**, et sa seule part propre, l'**imputabilité
iatrogène** (corticoïdes, chimiothérapies, régimes inappropriés), est reprise dans l'encart
unique. Ne pas rétablir un rendu à cet endroit.

**Fusionner deux cartes n'est pas baisser l'alarme.** La première version de cette fusion
faisait perdre à `cov_SUP_ALB_01` (albuminémie **26 g/L**) sa carte rouge — et, avec elle,
son bandeau de synthèse, qui repassait de « Dossier avec alertes critiques » à « Dossier
nécessitant vigilance ». C'était le CONTENU de `SYND_033` qui était faux, pas sa gradation :
sous 30 g/L l'encart unique reste `danger`. Entre 30 et 35 g/L il est informatif — la seule
carte orange qu'il y avait là était précisément celle qui portait le diagnostic écarté. Un
test fige les deux paliers.

## Symptômes psycho-comportementaux et MBI

Sept symptômes (les sept du document SFGG 2024 ci-dessous, agitation selon les critères IPA
2015 qu'il reprend) et cinq items MBI-C étaient saisis et lus par personne : le clinicien
répondait, l'analyse n'en tenait aucun compte.

**La doctrine, en deux temps.** Une case **cochée** est une déclaration du clinicien : elle
peut ARMER une alerte. Une case **non cochée** ne prouve rien et n'en désarme aucune. La
distinction tient les deux usages :

- `EV_D16` dit « antipsychotique comme hypnotique, sauf psychose ou SCPD » ; l'application
  le traduisait par « sauf démence ». Les SPC déclarés **désarment** désormais la règle —
  et une apathie ne la désarme pas, n'étant pas une indication d'antipsychotique.
- Des garde-fous sont **armés** par un symptôme déclaré : apathie sous ISRS, apathie sous
  psychotrope sédatif, sommeil sous benzodiazépine anxiolytique, sous zopiclone, sous
  zolpidem, et désinhibition sous traitement pourvoyeur. Ils passent tous par `_spcAlerte`.

**Un seul encart groupé**, jamais un par symptôme : le rapport PDF vient d'être allégé, et
sept entrées de plus l'auraient réalourdi. Il liste les symptômes déclarés et, pour chacun,
la conduite de première intention — chercher la cause organique ou iatrogène, puis les
approches non médicamenteuses, le psychotrope seulement ensuite.

### La source décide de la molécule nommée, pas le bon sens

Les sept conduites et les trois garde-fous sont alignés sur les **recommandations
SFGG / Fédération des Centres Mémoire / SF3PA du 21 septembre 2024** (coord. Pr M. Soto,
CHU Toulouse ; Dr J. Roche, CHU Lille), entrée `SFGG_FCM_SF3PA_2024_SPC` de
`GERIA_RECOS_DB.SOURCES`. Le texte a **contredit deux messages déjà livrés**, tous deux
plausibles et tous deux faux :

- **Apathie** — l'alerte visait l'antipsychotique et la benzodiazépine. Le document
  incrimine les **ISRS**, qui « pourraient accroître les niveaux d'apathie » (Anand 2018),
  précisément parce qu'on les prescrit en croyant traiter une dépression : d'où l'insistance
  sur la distinction sémiologique (l'apathie émousse les affects positifs ET négatifs). La
  seule molécule retenue par le groupe d'experts est le **méthylphénidate** dans la maladie
  d'Alzheimer, hors AMM. Les deux volets coexistent désormais dans un encart unique.
- **Sommeil** — l'alerte condamnait « benzodiazépines et apparentés » d'un bloc. Le document
  sépare : la **zopiclone à 3,75 mg** a deux études favorables sur l'endormissement et est
  jugée *supérieure* aux benzodiazépines anxiolytiques — mais pour **14 à 28 jours**. Piège
  de rattachement : la zopiclone appartient en base à la famille des benzodiazépines, et
  elle sortait **dans les deux listes** du même encart, disant à la fois qu'elle n'a pas sa
  place et qu'elle a des données. Les Z sont retirés du groupe BZD ; et le **zolpidem**, que
  le document ne retient pas, reçoit sa propre phrase plutôt que celle écrite pour la
  zopiclone.

**Une alerte par CONDUITE, pas un encart à volets.** Le rapport PDF coupe une alerte
`warning` à 450 caractères, à la fin d'une phrase : un encart unique portant trois volets y
perdait les deux derniers — et c'est précisément le volet zopiclone, celui que la lecture de
la source a corrigé, qui disparaissait derrière le volet benzodiazépine. Chaque famille
reçoit donc son alerte, avec son propre budget et les seules molécules qu'elle concerne.
Cela ne rouvre pas le « un encart par symptôme » que la conduite groupée écarte : l'axe
n'est pas le symptôme, c'est la conduite. Le titre du volet sédatif dit « psychotrope
**sédatif** » et non « antipsychotique ou benzodiazépine », la clé `benzodiazepine` captant
aussi les apparentés — un titre qui nomme une classe à laquelle la molécule listée
n'appartient pas est le défaut que `runTitreConditionAudit` poursuit.

**Corollaire — citer une source de plus change la couleur.** `EV_D05` (antipsychotique chez
le dément) est corroborée mot pour mot par ce document (« 3 mois à la dose minimale efficace,
avec un arrêt progressif ») ; l'y déclarer faisait passer la règle de `warning` à `danger`
par le seul bonus de consensus. La source n'y est donc **pas** déclarée, et le motif est
écrit dans le fichier : la bibliographie ne décide pas de la criticité affichée. `EV_D16`,
dont la clause d'exception « sauf SCPD » vient de ce texte, la déclare (dérive golden : un
point de score PIM, aucune bande franchie).

**Le MBI n'est pas une psychiatrie de l'adulte jeune** : des symptômes comportementaux
apparus après 50 ans et persistant six mois, sans antécédent psychiatrique, sont un marqueur
de risque de déclin cognitif. Le message oriente vers l'évaluation cognitive et la
réévaluation des psychotropes en place, pas vers une nouvelle prescription.

## Fragilité sévère (`frailty_exclude`)

Ne s'active qu'à **CFS ≥ 7**, case « patient fragile » cochée, ou **soins palliatifs**
(`finDeVie`, depuis 5.82) — le seuil de STOPPFrail, pas la fragilité modérée. Porté par les omissions dont le bénéfice
demande des années : `IN_B02` (statine), `IN_H04` (anti-résorptif), `IN_E04` et
`IN_J01` (néphroprotection). **Ne pas** l'étendre à la vitamine D (`IN_H03`,
`IN_H05` — STOPPFrail la conserve pour la prévention des chutes), ni aux vaccins
grippe/pneumocoque, ni à `IN_B01` dont la cible s'assouplit déjà chez le fragile.

## Service Worker

À chaque ajout/renommage d'un fichier applicatif, mettre à jour :
- `sw.js` → `APP_ASSETS` ou `DATA_ASSETS`
- `sw.js` → `BUILD_ID` (incrémenter la date)

Un test le vérifie désormais : **tout `<script src>` local des deux UIs doit être
déclaré dans `sw.js`**. L'oubli ne se voyait qu'à l'usage, hors ligne, chez
l'utilisateur — l'application se chargeait à moitié, sans message.

## Mise à jour depuis le logiciel (`app_update.js`)

L'application ne rappelle jamais le serveur : c'est sa raison d'être, et c'est ce qui
permettait de travailler des mois sur une version périmée. La bannière « nouvelle
version » n'apparaissait que si le navigateur décidait de lui-même de revérifier
`sw.js`. Un bouton **« Vérifier les mises à jour »** (réglages des deux UIs) rend la
vérification explicite ; il n'y a **aucune vérification automatique au démarrage** —
réseaux d'EHPAD capricieux, et un appel silencieux n'apporterait qu'un délai.

Trois pièges, tous rencontrés et traités :

1. **`updateViaCache: 'none'` à l'enregistrement.** Sans cela le navigateur peut
   resservir un `sw.js` de son cache HTTP, et la vérification conclut à tort « à jour ».
2. **Ne PAS proposer « Redémarrer » tant que l'installation n'est pas finie.** Un worker
   fraîchement découvert télécharge encore plusieurs mégaoctets ; recharger à cet instant
   est servi par l'ANCIEN worker — l'utilisateur retrouve sa version précédente en croyant
   la mise à jour faite. C'est arrivé au premier essai. On attend l'état `installed` /
   `activated` (`_suivreInstallation`).
3. **Couleurs en ligne, jamais par classe.** L'UI classique est en Bootstrap, la moderne
   en Tailwind : `text-success` laissait le message sans couleur dans l'une des deux.

Le numéro de version a une source unique par UI, `<span id="appVersion">`, lue par le
module ; le `BUILD_ID` du service worker est affiché à côté — la version dit ce que le
code annonce, le build ce que le cache contient. La coquille Android n'a pas de service
worker : elle affiche un renvoi vers la page des versions GitHub.

## Numéro de version (IMPORTANT)

**À chaque modification fonctionnelle livrée, incrémenter le numéro de version
en pied de page dans `index.html` ET `index_modern.html`** (ligne « version X.YY
— créé par Dr Julien Nunes à l'aide de l'IA »).

- Patch (bug fix mineur, ajustement texte) → +0.01
- Mineur (nouvelle fonctionnalité, nouvelles règles, refonte d'un onglet) → +0.10

Le numéro de version du pied de page et le `BUILD_ID` du `sw.js` doivent être
bumpés dans le même commit que les changements qu'ils décrivent.
