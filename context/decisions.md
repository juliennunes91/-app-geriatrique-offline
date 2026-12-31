# Décisions — GeriaAssist

Format : date — décision — raison. Ajouter en fin de fichier.

- **Avant 10/2026** — La sévérité déclarée en base est le plancher de sa bande de couleur
  (`danger` ≥ 60, `warning` ≥ 30). — La bibliographie ne doit pas primer sur le risque.
- **Avant 10/2026** — Fusions, absorptions et requalifications **déclarées par identifiant**,
  jamais devinées par ressemblance de texte. — Une heuristique ferait disparaître une alerte
  réellement distincte.
- **Avant 10/2026** — Une alerte « assumée » reste affichée, plafonnée sous le rouge, avec
  son motif et sa surveillance. — Masquer emportait la surveillance avec l'alerte.
- **Avant 10/2026** — Un fait clinique, deux chemins de saisie (liste ou case) → le même
  état ; retirer le fait retire les deux. — Le résultat ne doit dépendre que du dossier.
- **Avant 10/2026** — Les imports (PDF, OCR) et l'UI moderne ne chargent que des fichiers
  locaux par `<script>`. — Ouverture en `file://`, réseau d'établissement bloqué.
- **Avant 10/2026** — Données patient réelles jamais dans le dépôt ; tests sur dossiers
  fictifs. Clé de signature Android générée par l'utilisateur, jamais dans la conversation.
- **29/10/2026** — Onglet guidelines IC réécrit depuis le texte intégral ESC 2026 (FEVG < 50 %,
  niveaux B1/B2, CST < 20 %) ; libellé de la source gériatrique `ESC_HF` laissé à 2021/2023.
  — Ne pas attribuer à 2026 des critères qui n'ont pas été relus.
- **29/10/2026** — `ddi_merged_V2.js` remplacé par `ddi_pk.js` **généré** ; trois natures
  (mesuré avec référence, prédit DDI-Predictor avec P5–P95, hérité sans référence) ;
  appariement exact des DCI ; prédictions affichées à partir de ×2 / ×0,5 (FDA modéré) ;
  retrait des estimations « modèle statique » et de l'ancienne `DDI_DB`. — Provenances
  mêlées, appariement par sous-chaîne, chiffres mal attribués.
- **31/10/2026** — Mémoire durable du projet dans `context/`, mise à jour avant chaque
  commit. — Résister aux plantages et aux compactions de conversation.
- **03/11/2026** — Le registre de synthèse inscrit la sévérité **affichée** jusque dans le
  cas d'une alerte assumée (plafonnée sous le rouge) ; une paire d'interaction n'est inscrite
  qu'une fois. — Le bandeau doit résumer l'écran, pas la déclaration.
- **03/11/2026** — Scores d'anticoagulation conditionnés : CHA₂DS₂-VA si FA, HAS-BLED /
  ORBIT-AF / DOACscore si FA ou anticoagulant. — Un score sans objet affirme une conduite
  fausse (« anticoagulation recommandée » sans FA).
- **03/11/2026** — Deux règles de même condition et même conseil : on en retire une plutôt
  que de les fusionner au rendu (`SUP_REM_10` → `EV_REM_01`).
- **04/11/2026** — Une fréquence de surveillance biologique conditionnelle à un traitement
  ne sort que s'il est prescrit (`si_med` : classe déclarée ou DCI exacte ; `si_comorb`).
  Scores QT conditionnés comme ceux d'anticoagulation. — Le plan ne doit parler que du
  traitement en cours.
- **04/11/2026** — Les codes LOINC de `MASTER_DB.BIOLOGIE` sont figés par un test après
  vérification ; un seuil de syndrome est comparé dans l'unité où il est écrit (conversion
  explicite). — 13 codes faux, et une alerte TG décalée par une confusion g/L ↔ mmol/L.
- **04/11/2026** — T4/T3 saisies en fraction libre (pmol/L), bornes T4L 12-22, T3L 3,1-6,8
  (choix de l'utilisateur) ; troponine : sélecteur de réactif ; phosphore : code canonique +
  alerte d'hypophosphatémie ; LDL affiché sur la ligne lipides. — Décisions de l'utilisateur.
- **04/11/2026** — Une valeur de dossier dont la grandeur a changé de définition (T4/T3
  totales → libres) n'est pas reprise sans marqueur d'unité ; ressaisie demandée. — Un
  chiffre ancien relu dans la nouvelle unité affirme un diagnostic faux.
- **04/11/2026** — Imputabilité biologique : on affiche la DCI prescrite, jamais le terme de
  la liste ; un terme ne désigne un médicament que par classe déclarée ou recherche ≥ 4 car.
  hors classe déclarée ; tout terme mort est motivé dans le test. — Listes muettes et faux
  amis (cétirizine « IEC », Lokelma « potassium »).
- **04/11/2026** — Un correcteur prescrit est jugé aussi sur la surcorrection (ASE/Hb,
  vitamine D, thyroïde) ; une règle ne déduit pas l'indication d'une valeur mesurée sous
  traitement (`EV_J09`). — Le dossier ne montre que l'état actuel.
- **04/11/2026** — Trouble ionique : on affiche les ions associés dosés et on demande les
  autres (+ ECG) ; les causes non médicamenteuses ont leur champ (`CAUSES_AUTRES`), jamais la
  liste d'imputabilité. — Demande de l'utilisateur (hypophosphatémie → Mg, K, ECG).
- **04/11/2026** — Pièges d'interprétation : carte informative, seulement si valeur ET
  circonstance réunies, titre autoportant (PDF) ; écrit dans la carte existante quand il y en
  a une. — Dire comment lire sans ajouter de bruit ni de gravité.
- **04/11/2026** — Présentation atypique : armée par un contexte déclaré (confusion, chutes,
  troubles cognitifs), jamais par l'âge seul ; deux lectures d'un même chiffre ne sortent
  pas ensemble (hémorragie digestive l'emporte sur hémoconcentration quand il y a anémie). —
  Éviter un en-tête qui sortirait chez tout le monde.
- **04/11/2026** — Association de signes = table déclarée avec sévérité par entrée, couleur
  dérivée ; suspicion plafonnée à l'orange ; un critère expliqué par une pathologie déclarée
  ne compte pas (IRC dans CRAB). — Éviter de présumer un myélome chez tout insuffisant rénal
  anémique.
- **04/11/2026** — Urines (osmolalité, natriurèse) sans bornes propres, lues dans la carte
  d'hyponatrémie selon l'arbre ESE 2014 ; le SIADH n'est nommé qu'après exclusion (diurétique,
  TSH, cortisol, DFG). Non importées du PDF. — Demande de l'utilisateur.
- **04/11/2026** — Éosinophiles (PNE) ajoutés, importés du PDF ; une éosinophilie isolée se
  tait quand une association plus précise (DRESS, NIA) l'explique. — Demande de l'utilisateur.
- **04/11/2026** — Onglet Bio en rubriques (anomalies / associations / pièges) plutôt qu'un
  onglet de plus ; pas d'en-tête pour une rubrique seule. — Choix de l'utilisateur (option 1).
- **04/11/2026** — PDF de synthèse : pas de cartes de l'onglet Bio (urgences comprises), pour
  le moment. — Choix de l'utilisateur.
- **25/11/2026** — Grille « Avis pharma » : une ligne reprise automatiquement et jamais
  touchée suit l'ordonnance (retirée avec le médicament) ; une ligne travaillée par le
  pharmacien n'est jamais supprimée, elle est signalée « retiré de l'ordonnance » /
  « suspendu ». — Signalement : médicament retiré toujours présent dans la synthèse pharma.
- **25/11/2026** — Retirer un médicament relance l'analyse si une analyse est affichée (comme
  la suspension). — Même signalement.
- **26/11/2026** — Scores de saignement calculés selon leur publication d'origine (Pisters
  2010, Aggarwal 2023) ; un DOAC Score élevé ne conclut pas à l'arrêt de l'AOD (ESC 2024).
- **27/11/2026** — Les cases qui qualifient un médicament se demandent dans sa fenêtre de
  précision ; la case reste comme second chemin de saisie, synchronisée.
- **27/11/2026** — Douleur : le statut est déclaré par le clinicien ; un score (EN, Algoplus)
  est affiché mais n'est jamais converti en « non contrôlée ».
- **27/11/2026** — Gabapentinoïde + BZD : vigilance (warning) ; danger réservé au terrain
  respiratoire (BPCO, SAOS) et à l'association avec un opioïde. — Signalement utilisateur.
- **27/11/2026** — Gabapentinoïde + opioïde : orange par défaut, rouge si dose élevée (MME ≥ 50,
  gabapentine ≥ 900, prégabaline > 300) ou terrain respiratoire. Équivalent diazépam affiché sans
  seuil (aucune source). — Demande utilisateur après point biblio.
- **27/11/2026** — Audit lot 1 : paracétamol en posologie (pas d'éviction) dans la cirrhose ;
  antécédent de MTEV ≠ indication d'anticoagulation ; constantes FC/PAS saisies (une mesure vaut
  une case). — Arbitrages confiés par l'utilisateur.
- **27/11/2026** — BZD/Z + opioïde : orange par défaut (dose faible ou inconnue), rouge à dose
  élevée (équiv. diazépam > 20 mg/j, MME ≥ 50) ou BPCO/SAOS. La carte d'interaction est plafonnée
  pour les paires sédatives (toutes sources), texte ANSM inchangé. — « 5 mg de Seresta + 1 mg de
  morphine en rouge ? un peu de pragmatisme ».
- **27/11/2026** — STOPP L1 ne sort que sur douleur légère déclarée ; sans intensité, elle est
  demandée (info). Protocoles de déprescription : informatifs (un mode d'emploi, pas un verdict).
- **27/11/2026** — START F1 (IPP) ne sort que sur RGO déclaré : l'antécédent d'ulcère seul,
  sans gastrotoxique, n'est pas une indication d'IPP au long cours. — Audit lot 2.
- **27/11/2026** — Catatonie : la BZD est le traitement, STOPP D8 se tait. Bipolarité :
  antidépresseur sans thymorégulateur signalé (warning, CANMAT/ISBD 2018). — Audit lot 4.
- **27/11/2026** — MCI et démence parkinsonienne entrent dans les règles anticholinergiques de la
  démence (Beers 2023 : « dementia or cognitive impairment »). — Audit lot 3.
- **28/11/2026** — IAChE déremboursés : plus de proposition d'initiation (IN_D03 retiré). Champ
  MMSE ajouté. Diurétique de surcharge ≠ antihypertenseur dans la sténose aortique. Case
  cardioversion séparée de l'arrêt cardiaque. TCSP sous antidépresseur : règle informative. —
  Arbitrages du prescripteur sur le rapport final de l'audit.
- **28/11/2026** — ACO + antiagrégant après SCA/angioplastie (5.80) : la durée se juge sur une
  DATE saisie (`dateAngioplastie`), pas sur la case « < 6 mois ». Trithérapie ≤ 1 semaine,
  bithérapie ≤ 12 mois (arrêt envisageable dès 6), puis ACO seul ; ticagrelor/prasugrel exclus
  de la trithérapie (ESC 2023 SCA). STOPP C4 et PIM-Check se taisent dans la fenêtre
  recommandée. — Choix de l'utilisateur après point biblio.
- **28/11/2026** — Hypnotiques Z : pas de durée « < 2 semaines » ni de plan de sevrage (A3
  abandonné) : en institution le sevrage est refusé, les patients veulent dormir.
- **28/11/2026** — Score PIM global (5.81) : somme saturante des alertes non informatives au
  lieu de la moyenne, qui faisait monter le score quand on retirait une alerte informative.
  — « Trouve une solution intelligente », proposition acceptée.
- **28/11/2026** — `frailty_exclude` lit aussi les soins palliatifs / EV < 1 an (`finDeVie`) :
  STOPPFrail vise d'abord cette population. — Lot 5 de l'audit (IN_B02 titré « sauf fin de vie »).
- **28/11/2026** — Lot 5 : la case AVC dit « ischémique » (PAT_008 = I63) ; IN_C02 se tait en soins
  palliatifs ; IN_B10 ne propose pas de bêtabloquant sous diltiazem, vérapamil ou digoxine
  (contrôle de fréquence déjà assuré, ESC 2024). — Arbitrages du prescripteur.
- **28/11/2026** — La ligne de traitement se DEMANDE (précision `ligne`) quand un critère réserve une
  molécule à la 2e ligne (tricyclique, phénothiazine) ; non précisée, la règle sort. Une carte pour
  « initier un antidépresseur » (SFGG) ; SUP_DLFT_01 (anticholinestérasique dans la DLFT). —
  Arbitrages du prescripteur (« globalement intéressant dès qu'on prescrit des 2e/3e lignes »).
- **28/11/2026** — Bilan des 2e/3e lignes (5.85) : STOPP D2 exige la dépression ; place de l'AVK
  demandée (AOD contre-indiqué / non toléré) et DFG < 15 lu ; amiodarone muette sous bêtabloquant,
  digoxine, vérapamil, diltiazem (comme B21) ; antihistaminique H1 : hors allergie ou après échec,
  STOPP D24 se tait mais Beers 2023 (à éviter quelle que soit l'indication) reste en orange
  (`SUP_AH1_01`) — retirer une affirmation fausse ne retire pas le risque. — « Fais tout ».
- **28/11/2026** — Fébuxostat et PTU (5.86) : règles écrites sur ACR 2020 et ATA 2016 lus au texte
  intégral ; IRSN/vortioxétine non codés tant que le texte SFGG 2026 n'est pas lu (résumé seul).
- **28/11/2026** — IRSN / vortioxétine (5.87) : codés en 2e intention dans la seule dépression des
  troubles neurocognitifs, sur le rapport SFGG/FCM/SF3PA 2024 (SPC) lu au texte intégral ; règle
  informative qui demande la ligne. Hors TNC, rien tant que le consensus 2026 n'est pas lu.
- **28/11/2026** — Consensus SFGG/SF3PA/SFPC 2026 lu au texte intégral (5.88) : IRSN et vortioxétine en
  2e ligne de la dépression du sujet âgé (items 13, 47), règle informative qui demande la ligne ;
  HTA non contrôlée = contre-indication des IRSN (item 13), orange. L'exception de dose de
  citalopram/escitalopram sur terrain QT (item 30) n'est pas dans le texte : à arbitrer.
- **29/11/2026** — Item 30 du consensus 2026 suivi à la lettre (arbitrage du prescripteur, 5.89) :
  citalopram/escitalopram/tricyclique sur terrain QT sortent quelle que soit la dose déclarée
  (`isrs_qt_dose_basse` retiré). Les plafonds de dose (item 18, RCP) restent à SUP_STOP_081/082.
- **29/11/2026** — Fluoroquinolones (5.90) : réservées aux cas où les antibiotiques habituels ne
  conviennent pas (EMA 2018), allergie comprise (Julien). Opioïdes forts en 2e ligne : écarté
  (morphine à faible dose bien tolérée chez le sujet âgé, Julien).
- **29/11/2026** — Alpha-1 bloquants (5.91) : l'usage dans l'HTA existe (urapidil, doxazosine,
  prazosine), à éviter (Beers 2023) ; l'urapidil sort même sur HBP déclarée, faute d'indication
  urologique. Carnet STOPP/START p. 25 « α-bloquant si hypertension » = terrain du patient
  (hypertendu chuteur), pas une indication (lecture corrigée par Julien).
- **29/11/2026** — Antihypertenseur central (5.92) : la ligne se demande, pas de `med_absent` sur
  les autres classes (leur co-prescription ne dit pas si elles ont échoué). Source : carnet
  STOPP/START 01/2024 p. 9 (méthyldopa, clonidine, moxonidine) ; rilménidine et guanfacine
  suivies par analogie de classe.
- **29/11/2026** — Prégabaline dans le TAG (5.93) : réservée à l'intolérance des ISRS et IRSN
  (NICE CG113, lu par copies secondaires : formulaire EPUT 2024, GPnotebook 2024 ; site NICE
  injoignable). Pas de champ `ligne` séparé : la ligne est une option de l'indication, pour ne pas
  poser la question dans la douleur neuropathique où la prégabaline est de 1ère ligne.
- **08/12/2026** — Indications et nième ligne dans l'Avis pharma (6.03) : base déclarée
  `indications_db.js`, jamais de mémoire. AMM = RCP 4.1 relu (URL par fiche) ; hors AMM seulement
  si une recommandation le nomme (test) ; ligne = recommandation lue au texte intégral, avec son
  contexte (sujet âgé / TNC) et sa référence. Le rapprochement ligne déclarée ↔ place publiée est
  un constat dans la grille, pas une alerte : l'analyse n'est pas touchée. Démarrage par les
  psychotropes (sources complètes déjà disponibles), extension par domaines.
- **08/12/2026** — Indications, lot 2a cardiovasculaire (6.13), domaine choisi par Julien. Quand deux
  sources placent une molécule différemment (ESC vs STOPP/START), la grille le dit (« divergence »)
  sans trancher. Un usage hors RCP français mais nommé par l'ESC ou START (diltiazem dans la FA,
  métoprolol dans l'IC) est « hors AMM », jamais promu AMM. Une source lue en partie le dit dans
  sa référence (ESC FA 2024 : tables de recommandations 7, 14, 18 non relues).
- **08/12/2026** — ESC FA 2024 relue (6.14) : PDF complet fourni par Julien. Une ligne de
  recommandation cite sa table (« Rec. Table n p. x, classe niveau ») plutôt qu'une figure de parcours :
  la table porte la classe et le niveau, la figure seulement l'ordre.
- **08/12/2026** — Indications, lot 2b-1 HTA (6.24) : la grille parle de la PLACE d'une molécule,
  pas du terrain. Pas de ligne « à éviter » de terrain (thiazidique et goutte, central chez le chuteur) :
  `comparerLigne` rendrait « éviter » pour tout patient, et l'analyse traite déjà ces terrains. Seule
  exception, l'alpha-bloquant dans l'HTA (STOPP p. 24), auquel la HAS ne donne aucune place.
- **08/12/2026** — Indications, lot 2b-2 (6.34) : sans recommandation lipidique française en vigueur
  ni tables ESC/EAS lisibles, la place d'un hypolipémiant hors maladie coronaire est celle que son RCP
  écrit (« après une statine »), source `RCP`. Une indication que le RCP n'a pas (prévention secondaire
  par atorvastatine/rosuvastatine) est « hors AMM » adossée à START et à la HAS.
- **08/12/2026** — Indications, lot 2b-3 (6.44) : une molécule sans spécialité française en vigueur
  (quinidine antiarythmique, nicergoline) n'a pas de fiche ; le motif est écrit dans le plan. Une
  indication du RCP sans place dans une recommandation lue (vasodilatateurs, disopyramide, formes IV)
  garde `lignes: []` et le dit en note, plutôt qu'un rang déduit.
- **08/12/2026** — Indications, lot 3 (6.54) : quand une recommandation fait dépendre la place d'une
  molécule d'un terrain que la grille ne connaît pas (HNF préférée si clairance < 30, sinon après
  HBPM/fondaparinux), la ligne est `rang: null` — non hiérarchisée, texte complet, aucun constat —
  plutôt que deux rangs contradictoires qui produiraient une « divergence » fictive.
- **08/12/2026** — Lipides (6.55) : la mise à jour ciblée ESC/EAS 2025 n'efface pas la HAS 2021 ;
  quand elles divergent (ézétimibe d'emblée dans le SCA vs 2e ligne), les deux lignes restent et la
  grille dit « divergence ». Un document qui ne traite pas d'une molécule (fibrates) ne lui donne pas
  de place : on le dit plutôt que d'extrapoler depuis les tables 2019 non lues.
- **08/12/2026** — Diabète (6.65) : la « ligne » du DT2 est le rang dans la stratégie HAS 2024 (metformine 1,
  ajout 2, insuline basale 3, prandiale 4). L'ordre préférentiel *au sein* de la bithérapie (R.74) n'est
  pas un rang : il est dit dans le texte. Les places conditionnées à un terrain que la grille ignore
  (metformine contre-indiquée : R.60, R.101) sont écrites dans le texte ou non hiérarchisées, jamais en
  second rang qui ferait diverger la HAS d'avec elle-même. Une spécialité retirée ou dont l'AMM est
  suspendue en France (pioglitazone, exénatide, natéglinide) n'a pas de fiche.
- **08/12/2026** — Corticoïdes (6.75) : la longue liste d'indications du RCP est groupée (PR, PPR/Horton,
  asthme, BPCO, « autres »), pour que les deux critères STOPP liés à une indication (PR > 3 mois en
  monothérapie, fond de BPCO) portent sur la bonne ligne ; les autres groupes restent sans place faute
  de recommandation lue. Une importation dérogatoire (Thybon 20 Henning) garde le statut AMM, la note dit
  qu'il s'agit de l'AMM étrangère.
- **09/12/2026** — ESC/EAS 2019 et mise à jour 2025 (6.76) : quand 2025 réécrit une recommandation de 2019
  (non-statines si statine impossible), seule 2025 est citée, pour ne pas fabriquer une divergence entre
  deux versions d'un même texte. Une association que l'ESC envisage mais que le RCP français déconseille
  (bézafibrate + statine) ne devient pas une indication hors AMM : dit en note.
- **09/12/2026** — Lot 5a (6.85) : quand un critère STOPP ne vise qu'un usage d'une indication RCP
  (colchicine seule au long cours, AINS au long cours dans l'arthrose), l'indication est découpée pour que
  « éviter » ne porte pas sur l'usage recommandé (prophylaxie à l'instauration, poussée de courte durée).
  Un déconseil du RCP lui-même chez le sujet âgé (néfopam, 4.4) vaut ligne « éviter » de source RCP.
- **09/12/2026** — Lot 5b (6.95) : un RCP qui dit « non recommandé après 65 ans » (sumatriptan, naratriptan,
  élétriptan, frovatriptan, 4.2) vaut une ligne « éviter » ; « sécurité non établie » seul (zolmitriptan) reste
  en note. Quand une recommandation donne un rang général et un autre pour le sujet âgé (prégabaline,
  tricycliques dans la DN), le rang général est gardé et la place du sujet âgé passe en ligne non hiérarchisée :
  deux rangs d'une même source fabriqueraient une « divergence ». L'opioïde fort est au 3e rang (START p. 41 :
  après paracétamol, AINS et opioïdes faibles) ; hydromorphone et méthadone antalgique au 2e de leur RCP
  (après un autre opioïde fort).

- **09/12/2026 — Parkinson : HAS 2016 complétée par NICE NG71 2017 et DGN 2024.** Julien a demandé de vérifier
  si les recommandations avaient bougé depuis 2016. Là où DGN 2024 déconseille (amantadine et anticholinergique
  en monothérapie), la ligne « éviter » s'ajoute au rang HAS ; une recommandation seulement présentée en congrès
  (EAN/MDS-ES 2025) va en note, jamais en source. L'indication RCP de l'amantadine est découpée (monothérapie /
  dyskinésies), celle des agonistes et IMAO-B en début de maladie / fluctuations.

- **09/12/2026 — Médicaments d'Alzheimer : l'avis HAS 2016 en note, pas en « éviter ».** La HAS juge qu'ils n'ont
  « plus de place dans la stratégie » (SMR insuffisant), NICE NG97 et START les placent en 1re intention. Une ligne
  « éviter » l'emporterait sur toutes les autres dans le constat ; le prescripteur avait déjà retiré START D3 de
  l'analyse pour le déremboursement, sans contester la molécule chez le patient qui la reçoit. La place affichée est
  celle de NICE/START, l'avis HAS est écrit sous l'indication.

- **09/12/2026 — Épilepsie : rangs de NICE NG217, HAS 2020 en note.** La HAS (R68) refuse de prioriser une molécule
  dans les crises focales et ne nomme aucune molécule chez le sujet âgé ; NICE donne un ordre. Une association de
  1re intention après échec de la monothérapie compte pour une 2e ligne, la 2e association pour une 3e. L'indication
  RCP est découpée focale / généralisée quand les rangs diffèrent (lamotrigine : l'id `epilepsie` devient
  `epilepsie_focale` et `epilepsie_generalisee`). Pour les crises généralisées, la ligne vise l'homme ou la femme
  sans possibilité de grossesse (valproate 1re, NICE 5.1.1).

- **09/12/2026 — Lot 6a-4 vertiges (7.35)** : les antihistaminiques H1 de 1re génération (méclozine, dimenhydrinate)
  reçoivent une ligne « éviter » Beers 2023 sur chacune de leurs indications : c'est le cas général du sujet âgé, comme le
  prasugrel ou l'α-bloquant. La place AAO-HNS (cure courte en crise de Ménière) est gardée à côté, non hiérarchisée. Une
  recommandation non relue (VPPB 2017) n'est pas citée.

- **09/12/2026 — Lot 6b-1 antidépresseurs (7.45)** : un tricyclique dans la dépression reçoit « éviter » (consensus 2026
  items 9, 14) en plus du rang 2 STOPP ; la clomipramine garde son rang 4 explicite (item 55). Les IMAO ne reçoivent pas de
  rang du consensus (la phrase « dernier recours » est dans la discussion, pas dans un item) : dit en note.

- **09/12/2026 — Lot 6b-2 BZD/hypnotiques (7.55)** : Beers 2023 « éviter les benzodiazépines » reste en **note** (comme
  pour le lot 1 : la SFGG donne une place courte, et Beers prévoit des exceptions) ; il devient une ligne « éviter » pour les
  antihistaminiques H1, sans exception. « Éviter » dans les SPC seulement pour les molécules que la SFGG nomme (diazépam,
  clorazépate) : le bromazépam et le prazépam, non nommés, l'ont en note.

- **09/12/2026 — Lot 6b-3 antipsychotiques (7.65)** : le « non recommandé dans les SPC » de la SFGG porte sur une
  indication hors AMM `spc_fond` (comme pour la cyamémazine au lot 1), pas sur l'indication psychiatrique de l'AMM, que la
  SFGG ne juge pas.

- **09/12/2026 — Lot 7a antisécrétoires (7.75)** : les critères STOPP de terrain ou de durée (IPP à dose maximale
  > 8 semaines, antiacide aluminique et constipation chronique) vont en note : une ligne « éviter » marquerait toute
  prescription, alors que la grille ne connaît ni la dose ni la durée ; l'analyse garde ces critères. RGO symptomatique :
  la HAS 2020 cite antiacide, alginate, anti-H2 et IPP sans ordre → lignes non hiérarchisées.

- **09/12/2026 — Lot 7b (7.85-7.95)** : le protocole de la constipation du carnet STOPP/START (p. 32) sert de source de place
  (macrogol puis bisacodyl en ajout) ; la gomme de sterculia sous opioïde (START p. 41) reste en note, l'analyse gardant
  l'alerte d'obstruction des mucilages. Métoclopramide : « éviter » Beers sur l'indication symptomatique, pas sur la
  prévention oncologique où la MASCC/ESMO le cite.

- **09/12/2026 — Lot 8b (8.15)** : un anti-H1 de 1re génération dans l'allergie reçoit la **2e ligne** (STOPP p. 18 : pas en 1re
  ligne) et non un « éviter » qui sortirait toujours ; l'« éviter » vient de Beers quand il nomme la molécule. La 2e génération
  n'a de rang que là où une recommandation le donne (urticaire chronique, SFD 2019) : pas de rang « a contrario » tiré de STOPP.

- **09/12/2026 — Lot 9 (8.25)** : le critère STOPP p. 25 « chez le patient à risque de chutes » reste une ligne « éviter » (comme
  `HBP_ALPHA` du lot 2b-1) pour les α-bloquants de l'HBP et les anticholinergiques de l'hyperactivité vésicale : la chute est le
  cas général en gériatrie. Les critères de terrain précis (STOPP p. 23 démence, glaucome, résidu ; mirabégron et HTA) vont en note.
- **09/12/2026 — 8.26** : Julien juge « un peu trop strict » le « éviter » des anticholinergiques de l'hyperactivité vésicale
  chez le chuteur : le critère STOPP p. 25 passe en note (`NOTE_ANTIM`). `HBP_ALPHA` (α-bloquant de l'HBP chez le chuteur) reste « éviter ».
- **09/12/2026 — Lot 10 (8.35)** : ostéoporose cortico-induite déclarée seulement là où le RCP relu la porte (acide zolédronique,
  dénosumab, tériparatide) ; pour alendronate 70 mg et risédronate 35 mg, START p. 34 reste en note plutôt qu'une indication au
  statut incertain. Raloxifène : la restriction SFR/GRIO (< 70 ans, pas de chute) est dite dans la ligne et la note, pas en « éviter ».
- **09/12/2026 — 8.36** : Julien, référent antibiotique, écarte le lot 11a (antibiotiques) du chantier des indications : les
  recommandations viennent de sources multiples, il s'en occupe. Lot 11b (antiviraux, antifongiques) à confirmer avec lui.
- **09/12/2026 — Lot 12a (8.45)** : glaucome sur NICE NG81 (texte intégral) pour l'ordre des classes, l'EGS 2025 n'ayant été lue
  que jusqu'au chapitre des recommandations (p. 21-32). IAC et brimonidine : deux indications (ajout 2e, monothérapie 3e), comme
  leur RCP le fait lui-même.
- **09/12/2026 — Lot 12b (8.55)** : oncologie (tamoxifène, abiratérone) laissée sans place — décision de RCP d'oncologie, aucune
  recommandation lue ; un mégestrol orexigène est une indication hors AMM portant les « éviter » STOPP p. 14 et Beers, l'AMM
  (cancer du sein palliatif) restant sans place. Fin des lots, sauf 11b (antiviraux, antifongiques) à confirmer avec Julien.
- **10/12/2026 — EASL 2022 EH (8.56), lot 11b** : la recommandation EASL 2022 remplace AASLD/EASL 2014 dans la grille (même place pour la rifaximine, l'EH minime en plus). Lot 11b écarté par Julien (pas de pathologie aiguë en EGS) ; seuls d'éventuels traitements au long cours (terbinafine) pourraient être renseignés.
- **10/12/2026 — Terbinafine (8.57)** : seule molécule du lot 11b renseignée (traitement de plusieurs mois, suggestion de Julien). Endocardite et IOA relèvent des antibiotiques, laissés au référent. Itraconazole sans fiche : onychomycose hors AMM française.
- **16/12/2026 — Carence martiale ASH 2026 (8.67)** : seuils de l'ASH 2026 (recos 2 et 5, conditionnelles, preuve faible) pour le diagnostic de carence ; Julien veut la source citée en toutes lettres dans le texte affiché. Les seuils propres à une maladie (ESC 2026 IC pour le fer IV, KDIGO pour l'ASE) restent : l'ASH les autorise (good practice statement). Facteurs de risque retenus : ceux que le dossier déclare (tableau 1), pas la démence (« baisse cognitive » est un symptôme, il ferait monter le seuil chez presque tous).
- **31/12/2026 — Sevrage des benzodiazépines (8.68)** : rapport HAS de juin 2015 lu en entier (transmis par Julien). Un seul rythme partout (5 à 10 % toutes les 1 à 2 semaines, repris du NICE p. 11) à la place de cinq rythmes discordants ; le « switch vers une demi-vie courte avant sevrage », attribué à tort à la HAS, est retiré — la seule substitution décrite est le diazépam, dans des cas choisis (p. 11, 17, 27), avec réserve chez le sujet âgé. Le 25 % / 2 semaines reste cité sous son vrai nom (deprescribing.org 2018, insomnie). Protocole tu si durée < 1 mois, catatonie, soins palliatifs, clobazam/clonazépam dans l'épilepsie ; la clé « hypnotique » (qui captait phénobarbital et doxylamine) est retirée. La fiche mémo finale (2 pages) n'a pas pu être lue : p. 26-29 du rapport = version soumise à relecture.
