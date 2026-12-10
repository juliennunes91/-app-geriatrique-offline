# Plan — indications (AMM / hors AMM) et ligne de traitement pour toute la base

Demande de Julien (08/12/2026) : couvrir **tous** les médicaments de la base, en plusieurs
sessions. Ce fichier est le **suivi** : une session qui reprend lit ce fichier, prend le premier
lot « à faire », le livre (testé, poussé sur `main`), coche le lot ici, puis passe au suivant
sans redemander le domaine.

## Méthode d'un lot (rappel — détails dans CLAUDE.md, section Avis pharma)

1. Vérifier les DCI exactes dans `MASTER_DB` (`oracle_harness.loadApp()`).
2. RCP 4.1 de chaque molécule : extrait BDPM (`base-donnees-publique.medicaments.gouv.fr/medicament/<CIS>/extrait`,
   trouvé par WebSearch) ; produits centralisés → EPAR EMA (`EMA('<nom>')`). Jamais de mémoire.
3. Places (« lignes ») : une recommandation **lue** (texte intégral si possible ; sinon la
   référence dit ce qui a été lu) + carnet STOPP/START (upload `9078ba5b…`, `pdftotext -layout`).
   Une indication sans place publiée garde `lignes: []` (la grille le dit).
4. Hors AMM seulement si une recommandation le nomme. AAC : source ANSM.
5. `node -e` ciblé sur la section de tests « Indications », puis `node tests.js` une fois,
   Playwright si l'interface change. Version +0.10 (pieds de page des deux UIs), `BUILD_ID` et
   cache `sw.js`, CLAUDE.md, `context/`, ce fichier. Commit, push `main`.
6. Un lot trop gros (> ~40 molécules) se livre en deux commits.

## Fait

- **Lot 1 — psychotropes** (6.03) : 29 molécules.
- **Lot 2a — insuffisance cardiaque et FA** (6.13) : 37 molécules. Indications HTA / coronaire /
  rénales / MTEV de ces molécules listées **sans place** : à compléter au lot 2b.
- **ESC FA 2024 relue sur le PDF complet** (6.14) : lignes FA rattachées aux Rec. Tables 7, 14, 18.
  Pour l'aspirine (lot 2b) : Rec. Table 6 p. 3342, III A — un antiagrégant n'est pas une alternative
  à l'anticoagulation dans la FA ; Rec. Table 8 p. 3346, III B — ni un ajout pour prévenir l'AVC.
- **Lot 2b-1 — HTA** (6.24) : 41 fiches (HAS/SFHTA 2016 texte intégral + STOPP/START), et la place
  dans l'HTA des molécules du lot 2a. Les indications angor, post-IDM, prévention CV, HSA de ces
  fiches restent sans place : lot 2b-2.
  **Sans fiche, avec motif** : éprosartan (AMM abrogée, arrêt 2020) ; torasémide (aucune AMM
  française) ; chlortalidone seule (seulement associée à l'aténolol) ; hydralazine (pas de forme
  orale en France, la dihydralazine est injectable) ; trazosine (aucune spécialité) ; cilazapril
  (Justor : arrêt de commercialisation) ; moexipril (absent de la BDPM, seul un avis HAS de 2015).
- **Lot 2b-2 — antiagrégants et hypolipémiants** (6.34) : 20 fiches. Guide HAS 2021 du syndrome coronarien
  chronique (texte intégral), STOPP/START, ESC FA Rec. Table 6. Tables de l'ESC/EAS 2025 (dyslipidémies)
  non lisibles en ligne : le PDF permettrait de placer ézétimibe, acide bempédoïque, fibrates hors SCC.
  **6.55** : mise à jour ciblée ESC/EAS 2025 transmise (PDF) et lue — tables 2, 3, 5 citées (non-statines
  si statine impossible, acide bempédoïque, ézétimibe d'emblée dans le SCA). Elle ne traite pas des
  fibrates. **6.76** : recommandations ESC/EAS 2019 transmises (PDF) et lues — statine → ézétimibe →
  anti-PCSK9 (p. 145), fibrates (p. 148, § 9.1.4.1), statine du sujet âgé (p. 153).
- **Lot 2b-3 — angor, post-infarctus, nitrés, vasodilatateurs, antiarythmique Ia, formes IV** (6.44) :
  places angor des bêtabloquants et inhibiteurs calciques (HAS SCC p. 43 : 1re ligne), ivabradine après
  eux (RCP Procoralan 4.1), post-infarctus des bêtabloquants (HAS p. 47 + START p. 28) et des IEC /
  valsartan (HAS p. 42, 47) ; 6 fiches : isosorbide (crise d'angor, HAS p. 48 ; IV), naftidrofuryl,
  pentoxifylline, disopyramide, esmolol, clévidipine — sans place publiée, dit en note.
  **Sans fiche, avec motif** : quinidine (aucune spécialité antiarythmique en France ; Serecor est
  l'hydroquinidine, absente de la base) ; nicergoline (Sermion arrêté, lots retirés le 05/11/2013 après
  l'arbitrage EMA art. 31). **Lot 2b terminé.**
- **Lot 3 — antithrombotiques hors FA, anémie, hématologie** (6.54) : 17 fiches. MTEV : recommandations
  SPLF 2019 (version courte, texte intégral) — HBPM en phase initiale (R75, R78) et six premiers mois du
  cancer actif (R221) ; HNF non hiérarchisée (préférée si clairance < 30, R79, R268) ; prophylaxie et TVS
  sans place lue. ASE : KDIGO 2012 (3.1, 3.4) et START p. 33, 2e ligne après correction de la carence
  martiale ; chimiothérapie, SMD, chirurgie sans place. Fer oral 1re intention (HAS, avis Ferinject 2019,
  p. 27) ; IC à FE réduite en note. Acide folique sous méthotrexate : hors AMM, START p. 34. Cilostazol
  2e intention (RCP harmonisé EMA). B12, folinate : RCP seul, sans place.
- **Lot 4a — diabète** (6.65) : 24 fiches (+ ligne DT2 de la dapagliflozine et de l'empagliflozine).
  Source HAS 2024 « Stratégie thérapeutique du patient vivant avec un DT2 » (texte intégral des
  recommandations) : metformine 1re (R.58-R.59, R.99) ; ajout en 2e ligne — iSGLT2/aGLP1 (R.64-R.66,
  R.70-R.71, R.74), iDPP4 (R.74 ; sujet âgé R.101, non hiérarchisé), sulfamide (R.69, R.74), répaglinide,
  acarbose (R.74), l'ordre préférentiel étant dit dans le texte ; insuline basale 3e (R.77, R.87),
  prandiale 4e (R.88) ; sujet âgé R.100, R.102, R.104. STOPP p. 15 : glibenclamide, gliclazide LP à
  éviter. Tirzépatide : non cité par la HAS, sans place. **Sans fiche** : pioglitazone (AMM suspendue en
  France depuis le 09/06/2011, HAS), exénatide (Byetta et Bydureon retirés de l'UE au 01/01/2026, EMA),
  natéglinide (Starlix retiré le 29/04/2022, EMA), mitiglinide (aucune AMM européenne).
- **Lot 4b — thyroïde, corticoïdes, endocrinologie** (6.75) : 18 fiches. HAS 2022 hypothyroïdies (AE) :
  lévothyroxine 1re (§ 4.2), sujet âgé § 9 (non hiérarchisé), LT3 « exceptionnellement » (§ 4.4, non
  hiérarchisé) ; STOPP p. 15 lévothyroxine si TSH < 10. HAS 2022 hyperthyroïdies : thiamazole/carbimazole
  1re (§ 5.2), PTU 2e. Corticoïdes oraux : indications du RCP groupées, sans place lue ; STOPP p. 17 (PR
  > 3 mois en monothérapie) et p. 22 (fond de BPCO) en « éviter ». Dexaméthasone 2e dans l'HCS (RCP).
  Estradiol : HAS 2025 (réévaluation des THM) — climatère 1re, prévention de l'ostéoporose 2e. Hydrocortisone,
  bromocriptine, cinacalcet (résumé EPAR), testostérone, tiratricol : RCP sans place. **Sans fiche** :
  cortisone (aucune spécialité française retrouvée), estrogènes conjugués (« non utilisés en France »,
  HAS 2025 p. 12). **Lot 4 terminé.**
- **Lot 5a — goutte, rhumatologie, AINS, myorelaxants** (6.85) : 28 fiches. ACR 2020 goutte (texte intégral,
  cité par PICO) : allopurinol 1re (PICO 10, aussi START p. 34), fébuxostat 2e, colchicine/AINS/corticoïde 1re
  dans l'accès (PICO 32), prophylaxie à l'instauration (PICO 9) ; STOPP p. 17 : colchicine seule > 3 mois en
  « éviter » (indication découpée). Benzbromarone : AAC ANSM, 3e. EULAR 2022 PR (tableau 2) : méthotrexate 1re
  (rec. 4), léflunomide 1re si méthotrexate impossible (rec. 5), hydroxychloroquine non hiérarchisée (texte).
  EULAR 2023 lupus : hydroxychloroquine 1re (rec. 1). AINS : indications du RCP groupées (`AINS_RCP`), STOPP p. 16
  « éviter » sur l'arthrose au long cours en 1re intention, ACR 1re dans l'arthrite microcristalline ;
  piroxicam 2e (RCP), nimésulide 2e (restriction d'AMM 2012 lue par Vidal, RCP non relu). Paracétamol : START
  p. 41 (avant l'opioïde fort). Néfopam : « déconseillé chez le sujet âgé » (RCP 4.4) en « éviter ».
  Méthocarbamol 2e (RCP), tizanidine en AAC 2e. **Sans fiche** : cyclobenzaprine (aucune spécialité française).
  Reportés au lot 5b : diazépam, gabapentine, prégabaline, tianeptine.
- **Lot 5b — opioïdes, migraine, douleur neuropathique** (6.95) : 25 fiches. Opioïdes forts (morphine,
  oxycodone, fentanyl transdermique, buprénorphine antalgique) au 3e rang (START p. 41) ; STOPP p. 17, 25, 26
  en note. Hydromorphone et méthadone antalgique au 2e rang de leur RCP (après un autre opioïde fort) ;
  codéine, opium (Izalgi) 2e (RCP, après le palier 1) ; naloxégol, méthylnaltrexone 2e (après laxatif).
  Kétamine : DN réfractaire et palliatif 2e (RCP). SFETD 2020 (version courte) : gabapentine, IRSN
  (duloxétine ; venlafaxine hors AMM), tricycliques 1re ; prégabaline, tramadol 2e ; opioïdes forts 3e ; sujet
  âgé (p. 10) en ligne non hiérarchisée. SFEMC 2021 : triptan 1re dans la crise modérée à sévère (Rt7b) ;
  sumatriptan, naratriptan, élétriptan, frovatriptan « éviter » > 65 ans (RCP 4.2) ; zolmitriptan en note
  (« non établi »). Tapentadol : forme LI seule relue (Palexia, ANSM 2020). Péthidine et méperidine : même
  RCP. Sans place : nalbuphine, naloxone, dihydrocodéine, méthadone et buprénorphine de substitution.
  **Déplacés** : diazépam, tianeptine, eskétamine → lot 6b ; piribédil, ropinirole, rotigotine → lot 6a ;
  lopéramide, trimébutine → lot 7.
- **Lot 6a-1 — Parkinson (7.05)** : 16 fiches. Sources : `HAS_PARKINSON_2016` (guide du parcours de soins,
  PDF transmis par Julien : annexe 5 p. 76-77 et figure 1, annexe 6 p. 78-81 et figure 2), **mise à jour** par
  `NICE_NG71_2017` (1.3-1.5, lu par extraits) et `DGN_PARKINSON_2024` (Höllerhage, J Neurol 2024;271:7071,
  texte intégral PMC jusqu'aux fluctuations). Lévodopa (+ carbidopa, bensérazide) 1re (HAS sujet âgé p. 77,
  NICE 1.3, START p. 35) ; agoniste non ergoté ou IMAO-B en début de maladie sans rang (place selon l'âge et la
  gêne) ; agoniste, IMAO-B, ICOMT (entacapone, opicapone), safinamide 2e dans les fluctuations ; amantadine 3e
  dans les dyskinésies, « éviter » en monothérapie (DGN 2024) ; anticholinergiques 3e au tremblement (HAS) mais
  « éviter » (DGN, NICE 1.4) et « éviter » dans le parkinsonisme des neuroleptiques (STOPP p. 21). SJSR :
  pramipexole, rotigotine (START p. 35). EAN/MDS-ES 2025 seulement présentée en congrès : note, pas source.
  Sans fiche : benztropine, orphénadrine (aucune spécialité française retrouvée).
- **Lot 6a-2 — Démences (7.15)** : 6 fiches. `NICE_NG97_2018` (1.5, lu par extraits) : donépézil, galantamine,
  rivastigmine 1re dans l'Alzheimer léger à modéré (avec START p. 35) ; mémantine 2e dans la forme modérée (IAChE non
  tolérés), sans rang dans la forme sévère ; DCL hors AMM : donépézil, rivastigmine 1re (START p. 35 pour la
  rivastigmine), galantamine et mémantine 2e. Démence parkinsonienne : rivastigmine (AMM, gélules) 1re, donépézil
  hors AMM 1re, mémantine 2e (NICE NG71 1.5 ; HAS Parkinson p. 30 en note). L'avis HAS CT 2016 (SMR insuffisant,
  « plus de place dans la stratégie », déremboursés 08/2018) est dit en note, pas en ligne « éviter ». Ginkgo et
  piracétam : AMM sans place ; hors AMM « démence » en « éviter » (STOPP p. 20, NICE). **Déplacé** : donépézil,
  du lot 6b au 6a-2.
- **Lot 6a-3 — Épilepsie (7.25)** : 14 fiches (lévétiracétam, carbamazépine, oxcarbazépine, zonisamide, lacosamide,
  topiramate, brivaracétam, pérampanel, valproate, divalproate, valpromide, phénobarbital, phénytoïne, primidone) et la
  lamotrigine découpée en crises focales / généralisées. `NICE_NG217` (PDF à jour, 5.1-5.2, texte intégral) : focales —
  lamotrigine, lévétiracétam 1re ; carbamazépine, oxcarbazépine, zonisamide 2e ; association de 1re intention (lacosamide,
  topiramate) 2e ; brivaracétam, pérampanel, valproate, prégabaline 3e ; phénobarbital, phénytoïne 4e. Tonico-cloniques
  généralisées (homme, femme sans possibilité de grossesse) : valproate 1re, lamotrigine / lévétiracétam 2e ; topiramate,
  pérampanel 2e (association) ; lacosamide, phénobarbital, primidone 3e. `HAS_EPILEPSIE_2020` en note (R68 : aucune
  molécule privilégiée dans les focales ; R191-R192 sujet âgé). Divalproate, valpromide : manie après le lithium (RCP).
  Sans place : névralgies (carbamazépine, phénytoïne), topiramate en prophylaxie migraineuse, gabapentine épilepsie
  (absente de NICE).
- **Lot 6a-4 — Vertiges, antiémétiques (7.35)** : 5 fiches. `AAO_HNS_MENIERE_2020` (énoncés lus) : bétahistine en
  entretien de la maladie de Ménière, option non hiérarchisée (KAS 9) ; méclozine en cure courte pendant la crise (KAS 7).
  `BEERS_2023` (tableau 2 p. 2057, texte intégral) : méclozine et dimenhydrinate, antihistaminiques H1 de 1re génération,
  « éviter » chez le sujet âgé. Flunarizine : 2e ligne écrite dans le RCP (traitement de fond de la migraine après échec),
  5 mg après 65 ans, arrêt de commercialisation. Métopimazine : AMM sans place publiée. Piracétam (vertiges) : sans place.
  **Sans fiche** : cinnarizine (aucune spécialité française), prochlorpérazine (aucune spécialité française). Les
  recommandations VPPB (AAO-HNS 2017, pas de suppresseur vestibulaire en routine) n'ont pas été relues : non citées.
- **Lot 6b-1 — Antidépresseurs restants (7.45)** : 13 fiches. Tricycliques (amitriptyline, imipramine, trimipramine,
  doxépine, dosulépine) dans la dépression : STOPP p. 18 (pas en 1re intention, rang 2) et consensus SFGG/SF3PA/SFPC 2026
  items 9, 14, 40 (« éviter », charge anticholinergique) ; douleur neuropathique : SFETD 2020 comme la clomipramine.
  Fluvoxamine : ISRS 1re (item 11). Iproniazide : 2e par son RCP ; IMAO au dernier recours (consensus, discussion p. 9),
  en note, moclobémide compris. Eskétamine : 3e par son RCP (après deux antidépresseurs). Tianeptine (écartée par le
  consensus, dépendance), maprotiline (indisponible depuis 07/2025, ANSM), bupropion (Zyban, sevrage tabagique),
  millepertuis (Milirès) : sans place. **Sans fiche** : amoxapine (Défanyl arrêté fin 2022), désipramine, nortriptyline,
  desvenlafaxine (aucune spécialité française).
- **Lot 6b-2 — Benzodiazépines, hypnotiques, anxiolytiques (7.55)** : 20 fiches. SFGG 2024 SPC (chapitre transmis par
  Julien) : diazépam et clorazépate « éviter » dans les SPC (demi-vie longue, p. 51 et 95) ; hypnotiques benzodiazépiniques
  (estazolam, loprazolam, lormétazépam, nitrazépam) en 2e intention (p. 51-52, comme le zolpidem) ; mélatonine sans rang
  (p. 79-80, TCSP en hors AMM) ; midazolam s/c hors AMM dans la crise comportementale (p. 95-96). Beers 2023 (p. 2060) en
  **note** pour les benzodiazépines (exceptions : épilepsie, TCSP, sevrages, TAG sévère, anesthésie) ; « éviter » pour les
  antihistaminiques H1 (hydroxyzine, doxylamine, diphénhydramine, p. 2057) et le chlordiazépoxide (Librax, contre-indiqué
  après 75 ans au RCP). Bromazépam, prazépam, clotiazépam, clobazam, clonazépam, daridorexant, buspirone : sans place.
  **Sans fiche** : nordazépam (absent de la BDPM), méprobamate (AMM orales suspendues en 2012), zaleplon (AMM retirée en 2015).
- **Lot 6b-3 — Antipsychotiques restants (7.65)** : 16 fiches. Phénothiazines (chlorpromazine, lévomépromazine,
  propériciazine, pipotiazine) en 2e ligne dans la psychose (STOPP D21, exceptions hoquet et antiémétique palliatif en note) ;
  antipsychotiques classiques en fond des SPC : indication hors AMM `spc_fond` en « éviter » (SFGG 2024 p. 38 loxapine, p. 42
  les autres). Amisulpride : traitement de choix de la schizophrénie tardive (p. 41). Formes retard non recommandées dans les
  SPC (p. 41), en note. Pimavansérine : AAC (Parkinson, MCL) après échec des traitements disponibles. Nicotine : sans place.
  **Sans fiche** : fluphénazine (Modecate arrêté en 2019, forme orale non retrouvée), thioridazine (Melleril retiré en 2005),
  perphénazine, trifluopérazine (aucune spécialité française trouvée). Lot 6b terminé.
- **Lot 7a — Antisécrétoires, pansements, rifaximine (7.75)** : 11 fiches. `HAS_CT_IPP_2020` (réévaluation des IPP, synthèse
  p. 9-13) : antisécrétoire (IPP ou anti-H2) pleine dose 4 semaines en 1re ligne de l'ulcère (p. 9), IPP + antibiotiques
  pour H. pylori (p. 10, avec START p. 30), IPP sous AINS seulement chez le patient à risque (p. 10, avec START p. 31),
  Zollinger-Ellison (p. 11) ; RGO symptomatique : antiacide, alginate, anti-H2 ou IPP **sans hiérarchie** (p. 11, ligne
  `rang: null`) ; entretien justifié seulement en œsophagite C/D, Barrett, RGO non érosif documenté. START p. 30 : IPP 1re
  dans le RGO sévère / l'œsophagite. IPP sous aspirine faible dose avec antécédent d'ulcère : hors AMM (START p. 31). STOPP
  p. 14 (dose maximale > 8 semaines ; aluminium et constipation chronique) en **note** — un « éviter » de terrain marquerait
  toute prescription. Rifaximine 2e ligne, en ajout au lactulose après le 2e épisode (AASLD/EASL 2014 rec. 26 ; EASL 2022
  non lue). Sucralfate : sans place. **Sans fiche** : ranitidine (retirée en 2020, NDMA). **Déplacés** : carbonate et
  pidolate de calcium → lot 10 ; ambrisentan → lot 12 ; flavoxate → lot 9.
- **Lot 7b-1 — Laxatifs, lopéramide (7.85)** : 10 fiches. START p. 30 : laxatif osmotique 1re dans la constipation chronique
  (macrogol, lactulose, lactitol), fibres 1re dans la constipation bénigne / maladie diverticulaire (sterculia, ispaghul) ;
  START p. 41 : laxatif sous opioïde (macrogol, lactulose ; sterculia en note, l'analyse gardant l'alerte d'obstruction des
  mucilages). Protocole de la constipation en gériatrie du carnet (p. 32) : macrogol d'abord, bisacodyl 5 mg ou glycérine en
  **2e**, en ajout, arrêté à la reprise des selles. Paraffine orale : « éviter » (Beers 2023 p. 2062, inhalation). Lactulose
  1re dans la prévention des récidives d'encéphalopathie (AASLD/EASL rec. 25). Macrogol : précision `indication_peg` reliée
  (constipation / préparation colique, Moviprep). Sénnosides, sorbitol, lopéramide : sans place. Beers 2023 sur les IPP
  (> 8 semaines) ajouté à `NOTE_IPP`.
- **Lot 7b-2 — Antiémétiques, prokinétiques, antispasmodiques (7.95)** : 13 fiches. `MASCC_ESMO_2023` (texte intégral) :
  anti-NK1 (aprépitant, fosaprépitant) 1re en association dans la chimiothérapie hautement émétisante ou le carboplatine
  AUC ≥ 5 (I A), sétron 1re avec la dexaméthasone dans le risque modéré (II C), métoclopramide parmi les monothérapies
  possibles du risque faible (sans rang). Beers 2023 p. 2062 : métoclopramide « éviter » (hors gastroparésie) sur
  l'indication symptomatique, scopolamine (mal des transports) et clidinium « éviter » ; râles agoniques sans place.
  Dompéridone (QT, > 60 ans au RCP), tiémonium, phloroglucinol, trimébutine, mébévérine, alvérine, anétholtrithione : sans
  place. **Sans fiche** : casopitant (jamais commercialisé), dicyclomine et propanthéline (aucune spécialité française
  trouvée). Lot 7 terminé.
- **Lot 8a — BPCO et asthme (8.05)** : 19 fiches. BPCO : critères GOLD 2023 du carnet (p. 37-38, figures lues) — un
  bronchodilatateur de longue durée en 1re dans le groupe A, LABA + LAMA en 1re dans les groupes B et E, trithérapie en
  **2e** (exacerbations, éosinophiles ≥ 100 ; d'emblée si ≥ 300 dans le groupe E, dit dans le texte), roflumilast en 3e.
  Corticoïde + LABA sans LAMA dans la BPCO : indication de l'AMM **sans place**, en note. Exacerbation : β2-mimétique ±
  anticholinergique de courte durée (GOLD 2026 guide de poche p. 41 ; ses figures, en images, n'ont pas pu être lues).
  Asthme (GINA 2026, guide de synthèse) : corticoïde-formotérol 1re (voie 1) ; corticoïde seul, corticoïde + LABA,
  β2-mimétique de secours, LAMA au palier 5, montélukast : lignes **non hiérarchisées** (voie 2 ou option) ; théophylline
  orale « éviter » (p. 27). Aminophylline 2e par son RCP. La précision `composition` (seul / LAMA + LABA / corticoïde + LABA /
  trithérapie) choisit l'indication ; chaque association porte le `rcp` de sa spécialité (EPAR ou BDPM).
- **Lot 8b — antihistaminiques, antitussifs, sevrage tabagique (8.15)** : 17 fiches. Anti-H1 de 2e génération (cétirizine,
  lévocétirizine, loratadine, desloratadine, fexofénadine 180 mg) : 1re dans l'urticaire chronique (`SFD_UCS_2019`, algorithme ;
  la quadruple dose dite dans le texte, une seule ligne par source) ; rhinite allergique **sans place** (aucune recommandation
  relue, STOPP p. 18 en note). 1re génération dans l'allergie (dexchlorphéniramine, cyproheptadine, méquitazine) : 2e ligne
  (STOPP p. 18) + « éviter » Beers quand elle les nomme (méquitazine non nommée). Alimémazine et prométhazine (insomnie) :
  « éviter » STOPP p. 18 et RCP 4.4. Associations du rhume (chlorphénamine, phéniramine, triprolidine) : sans place, Beers
  pour celles qu'il nomme. Dextrométhorphane, guaifénésine, éphédrine (injectable) : sans place. `HAS_TABAC_2014` :
  substituts nicotiniques 1re, varénicline et bupropion 2e. **Sans fiche** : carbinoxamine, clémastine, bromphéniramine
  (aucune spécialité française trouvée dans la BDPM). Délamanide → lot 11a. Lot 8 terminé.

- **Lot 9 — urologie et néphrologie (8.25)** : 20 fiches. HBP (`EAU_MLUTS_2026`) : α1-bloquant 1re (5.2.1) ; tamsulosine et
  alfuzosine gardent `HBP_ALPHA` (STOPP p. 25, chuteur, « éviter »), la silodosine en est exceptée ; finastéride et dutastéride
  non hiérarchisés (EAU 5.2.2 et START p. 39). Hyperactivité vésicale : anticholinergique ou mirabégron 1re après la rééducation
  (`EAU_FLUTS_2026`), non hiérarchisés chez l'homme ; anticholinergique chez le chuteur (STOPP p. 25) en note depuis 8.26 (jugé trop strict par Julien), STOPP p. 23 et
  Beers en note. Desmopressine : nycturie « éviter » (RCP 4.3 dès 65 ans, Beers p. 2062). Sildénafil et tadalafil : dysfonction
  érectile 1re (START p. 39), HTAP sans place (ESC/ERS non relue), tadalafil 5 mg non hiérarchisé dans l'HBP. Bicarbonate :
  KDIGO 2024 PP 3.10.1 (bicarbonate < 18) sans rang ; Kayexalate, Lokelma, potassium, flavoxate : sans place. **Sans fiche** :
  propivérine (aucune spécialité française). Les références « STOPP p. 24 » des α-bloquants (lot 2b-1) corrigées en p. 25.

- **Lot 10 — os, vitamine D, calcium, vitamines (8.35)** : 15 fiches. `SFR_GRIO_OPM_2018` (texte intégral, grio.org) :
  alendronate, risédronate, acide zolédronique, dénosumab 1re sans hiérarchie (encadré 3), acide zolédronique 1re après fracture
  de hanche (grade A), tériparatide 1re si ≥ 2 fractures vertébrales, raloxifène non hiérarchisé (< 70 ans, risque modéré :
  hors du terrain gériatrique habituel, dit en note), ibandronate non cité ; START p. 34 en ligne non hiérarchisée. Ostéoporose
  cortico-induite : AMM seulement pour acide zolédronique, dénosumab, tériparatide (alendronate 70 mg et Actonel 35 mg : note
  START p. 34). Romosozumab : `HAS_CT_EVENITY_2026` (SMR important < 75 ans, fracture sévère, sans antécédent coronarien), sans
  rang. Cholécalciférol 1re (SFR p. 8) + START p. 34 ; ergocalciférol, calcifédiol sans place ; calcitriol START p. 33 (DFG < 30,
  hypocalcémie, hyperparathyroïdie), alfacalcidol sans place. Carbonate de calcium sans rang (apports alimentaires d'abord,
  SFR p. 7). Thiamine orale 2e (relais de l'IV, `EFNS_WERNICKE_2010` rec. 5). **Sans fiche** : pidolate de calcium (aucune
  spécialité trouvée à la BDPM). Non lus : KDIGO MRC-TMO 2017, recommandations françaises de l'ostéoporose cortico-induite.

- **8.36 — documents transmis par Julien** : `ESC_ERS_HTP_2022` (texte intégral) donne la place du sildénafil et du tadalafil
  dans l'HTAP (Rec. Table 9 association initiale, Table 11 monothérapie avec comorbidités cardiopulmonaires ; HTP du cœur
  gauche III A en note). `GOLD_2026` passe au rapport complet (p. 64-66, 69, 92, 151) : les constantes BPCO quittent le
  carnet GOLD 2023 ; LABA + corticoïde inhalé reçoit une ligne sans rang (poursuite si contrôlé, p. 69). Le PDF « EASL 2022 »
  transmis est le livre des résumés du congrès ILC 2022, pas la recommandation sur l'encéphalopathie : rifaximine inchangée.
- **8.56 (10/12) — EASL 2022 encéphalopathie hépatique** (J Hepatol 2022;77:807, PDF transmis par Julien, clé `EASL_EH_2022`,
  texte intégral) : remplace AASLD/EASL 2014 dans la grille. Lactulose 1re en prévention secondaire (p. 813), rifaximine 2e en
  ajout après récidive dans les 6 mois (p. 813), disaccharides non absorbables (lactulose, lactitol) 1re dans l'EH minime (p. 812) ;
  TIPS programmé (p. 814) en note de la rifaximine.
  Item 127 (HBP, référentiel du collège) : concorde avec l'EAU 2026, aucune place modifiée.

## À faire (373 molécules, dans cet ordre)

Répartition proposée automatiquement à partir du libellé de classe, puis corrigée à la main :
une molécule mal rangée se déplace sans cérémonie (le noter ici).

### Lot 5 — Douleur, goutte, migraine, rhumatologie (62) — fait (5a 6.85, 5b 6.95)

Aceclofenac, Acide tiaprofenique, Allopurinol, Baclofene, Benzbromarone, Buprenorphine, Celecoxib, Chloroquine, Codeine, Colchicine, Cyclobenzaprine, Diazepam, Diclofenac, Dihydrocodeine, Eletriptan, Esketamine, Etoricoxib, Febuxostat, Fentanyl, Frovatriptan, Gabapentine, Hydromorphone, Hydroxychloroquine, Ibuprofene, Indometacine, Ketamine, Ketoprofene, Leflunomide, Loperamide, Meloxicam, Meperidine, Methadone, Methocarbamol, Methotrexate, Methylnaltrexone, Morphine, Nabumetone, Nalbuphine, Naloxegol, Naloxone, Naproxene, Naratriptan, Nefopam, Nimesulide, Oxycodone, Paracetamol, Pethidine, Piribedil, Piroxicam, Poudre d'opium, Pregabaline, Ropinirole, Rotigotine, Sulindac, Sumatriptan, Tapentadol, Thiocolchicoside, Tianeptine, Tizanidine, Tramadol, Trimebutine, Zolmitriptan

### Lot 6a — Neurologie (épilepsie, Parkinson, démences, vertiges) (41) — fait (6a-1 Parkinson 7.05, 6a-2 démences 7.15, 6a-3 épilepsie 7.25, 6a-4 vertiges 7.35)

Amantadine, Benserazide, Benztropine, Betahistine, Biperidene, Brivaracetam, Carbamazepine, Carbidopa, Cinnarizine, Dimenhydrinate, Divalproate de sodium, Entacapone, Flunarizine, Galantamine, Ginkgo biloba, Lacosamide, Levetiracetam, Levodopa, Meclozine, Memantine, Metopimazine, Opicapone, Orphenadrine, Oxcarbazepine, Perampanel, Phenobarbital, Phenytoine, Piracetam, Pramipexole, Primidone, Prochlorperazine, Rasagiline, Rivastigmine, Safinamide, Selegiline, Topiramate, Trihexyphenidyle, Tropatepine, Valproate, Valpromide, Zonisamide, Piribedil, Ropinirole, Rotigotine (venus du lot 5)

### Lot 6b — Psychotropes restants (BZD, antipsychotiques, antidépresseurs, hypnotiques) (56) — fait (6b-1 antidépresseurs 7.45, 6b-2 BZD/hypnotiques 7.55, 6b-3 antipsychotiques 7.65)

Amisulpride, Amitriptyline, Amoxapine, Asenapine, Bromazepam, Bupropion, Buspirone, Chlordiazepoxide, Chlorpromazine, Clobazam, Clonazepam, Clorazepate, Clotiazepam, Daridorexant, Desipramine, Desvenlafaxine, Diphenhydramine, Dosulepine, Doxepine, Doxylamine, Estazolam, Flupentixol, Fluphenazine, Fluvoxamine, Hydroxyzine, Imipramine, Iproniazide, Levomepromazine, Loprazolam, Lormetazepam, Loxapine, Maprotiline, Mélatonine, Meprobamate, Midazolam, Millepertuis, Moclobemide, Nicotine, Nitrazepam, Nordazepam, Nortriptyline, Paliperidone, Perphenazine, Pimavansérine, Pimozide, Pipamperone, Pipotiazine, Prazepam, Propericiazine, Sulpiride, Thioridazine, Trifluoperazine, Trimipramine, Zaleplon, Zuclopenthixol, Diazepam, Esketamine, Tianeptine (venus du lot 5)

### Lot 7 — Digestif (40) — fait (7a antisécrétoires 7.75, 7b-1 laxatifs 7.85, 7b-2 antiémétiques et antispasmodiques 7.95)

Alginate de sodium / bicarbonate, Alverine, Anetholtrithione, Aprepitant, Bisacodyl, Casopitant, Cimetidine, Clidinium, Dicyclomine, Domperidone, Esomeprazole, Famotidine, Fosaprepitant, Ispaghul, Lactitol, Lactulose, Lansoprazole, Macrogol, Mebeverine, Metoclopramide, Omeprazole, Ondansetron, Pantoprazole, Paraffine, Phloroglucinol, Phosphate d'aluminium, Propantheline, Rabeprazole, Ranitidine, Rifaximine, Scopolamine, Sennosides, Sorbitol, Sterculia, Sucralfate, Tiemonium, Loperamide, Trimebutine (venus du lot 5)

### Lot 8 — Respiratoire et allergie (40) — fait (8a 8.05, 8b 8.15 ; délamanide → lot 11a)

Alimemazine, Aminophylline, Beclometasone, Brompheniramine, Budesonide, Carbinoxamine, Cetirizine, Chlorpheniramine, Ciclesonide, Clemastine, Cyproheptadine, Desloratadine, Dexchlorpheniramine, Dextromethorphane, Ephedrine, Fexofenadine, Fluticasone, Formoterol, Glycopyrronium, Guaifenesine, Indacaterol, Ipratropium, Levocetirizine, Loratadine, Mequitazine, Mometasone, Montelukast, Olodaterol, Pheniramine, Promethazine, Roflumilast, Salbutamol, Salmeterol, Terbutaline, Theophylline, Tiotropium, Triprolidine, Umeclidinium, Varenicline

### Lot 9 — Urologie et néphrologie (20) — fait (8.25)

Alfuzosine, Bicarbonate de sodium, Cyclosilicate de zirconium sodique, Darifenacin, Desmopressine, Dutastéride, Fesoterodine, Finastéride, Mirabegron, Oxybutynine, Polystyrene sulfonate de sodium, Potassium, Propiverine, Sildenafil, Silodosine, Solifenacine, Tadalafil, Tamsulosine, Toltérodine, Trospium, Flavoxate (venu du lot 7)

### Lot 10 — Os, vitamine D, calcium, vitamines (14) — fait (8.35)

Acide zoledronique, Alendronate, Alfacalcidol, Calcifediol, Calcitriol, Cholecalciferol, Denosumab, Ergocalciferol, Ibandronate, Raloxifene, Risedronate, Romosozumab, Teriparatide, Thiamine, Carbonate de calcium, Pidolate de calcium (venus du lot 7)

### Lot 11a — Antibiotiques (82) — écarté (09/12, Julien, référent antibiotique : recommandations de sources multiples, il s'en charge)

Acide fusidique, Amikacine, Amoxicilline, Amoxicilline + acide clavulanique, Ampicilline, Ampicilline + sulbactam, Azithromycine, Aztreonam, Bedaquiline, Benzathine benzylpenicilline, Cefaclor, Cefadroxil, Cefalexine, Cefamandole, Cefazoline, Cefepime, Cefiderocol, Cefixime, Cefotaxime, Cefoxitine, Cefpodoxime, Ceftaroline, Ceftazidime, Ceftazidime + avibactam, Ceftobiprole, Ceftolozane + tazobactam, Ceftriaxone, Cefuroxime, Ciprofloxacine, Clarithromycine, Clindamycine, Cloxacilline, Colistimethate, Colistine, Cotrimoxazole, Cycloserine, Dalbavancine, Daptomycine, Delafloxacine, Delamanide (venu du lot 8), Doravirine, Doxycycline, Ertapenem, Erythromycine, Ethambutol, Fidaxomicine, Fosfomycine, Gentamicine, Imipenem + cilastatine, Imipenem/Cilastatine/Relebactam, Isoniazide, Levofloxacine, Linezolide, Lymecycline, Meropenem, Meropenem/Vaborbactam, Metronidazole, Minocycline, Moxifloxacine, Nitrofurantoine, Norfloxacine, Ofloxacine, Oritavancine, Oxacilline, Phenoxymethylpenicilline, Piperacilline, Piperacilline + tazobactam, Pivmecillinam, Pristinamycine, Pyrazinamide, Rifabutine, Rifampicine, Roxithromycine, Spiramycine, Spiramycine + metronidazole, Sulfadiazine, Tedizolide, Teicoplanine, Temocilline, Tigecycline, Tobramycine, Trimethoprime, Vancomycine

### Lot 11b — Antiviraux, antifongiques, antiparasitaires (20) — écarté (10/12, Julien : en EGS, pas de pathologie aiguë ; seuls d'éventuels traitements au long cours, type terbinafine)

**8.57 (10/12)** : fiche Terbinafine seule — onychomycose 1re (`BAD_ONYCHO_2014`, § 10.2.2-10.2.4, efficacité moindre après 65 ans),
dermatophyties et candidoses cutanées sans place. Itraconazole non renseigné : l'onychomycose n'est pas dans son AMM française.

Albendazole, Amphotericine B, Asunaprevir, Atazanavir, Boceprevir, Cobicistat, Daclatasvir, Darunavir, Efavirenz, Emtricitabine, Fluconazole, Itraconazole, Ketoconazole, Lopinavir, Posaconazole, Ritonavir, Sofosbuvir, Terbinafine, Valaciclovir, Voriconazole

### Lot 12 — Ophtalmologie, immunosuppresseurs, oncologie et divers (26) — fait (8.45, 8.55)

**12a (8.45) — collyres antiglaucomateux, pilocarpine, 12 fiches.** `EGS_2025` (6e éd., Q2-Q3 p. 21, « Choosing wisely »
p. 32 ; chapitre II.3 non lu, le PDF étant tronqué par la lecture en ligne) et `NICE_NG81` (mise à jour 2022, texte intégral) :
analogue des prostaglandines 1re (`PGA_1`), bêtabloquant collyre 2e (`BB_COLLYRE`, contre-indications du RCP 4.3 en note),
IAC et brimonidine 2e en ajout (`GLAU_AJOUT`) et 3e en monothérapie (`GLAU_INTOL`, NICE 1.4.7 — le RCP réserve lui-même la
monothérapie à l'échec ou à la contre-indication des bêtabloquants). Tafluprost découpé selon son RCP (sans conservateur 1re,
après la 1re intention 2e ; RCP britannique, procédure décentralisée). Apraclonidine sans place. Pilocarpine : collyre 3e
(myotique, NICE 1.4.7), fermeture de l'angle en note (EGS n° 11), Salagen dans le Sjögren 2e (`EULAR_SJOGREN_2019`). Bétaxolol
oral (Kerlone) : HTA (`HTA_BB`) et angor (`ANGOR_BB_ICA`).

**12b (8.55) — 13 fiches.** Ambrisentan et bosentan sur l'ESC/ERS 2022 (Rec. Tables 9 et 11, 1re), bosentan et ulcères digitaux
sans rang (`EULAR_SSC_2023`). Pseudoéphédrine « éviter » (`ANSM_VASOCONSTRICTEURS_2023`). Mégestrol : orexigène hors AMM « éviter »
(STOPP p. 14, Beers tableau 2) ; cancer du sein sans place. Somatropine : Beers sans rang (déficit établi). Atropine : collyre et
injectable sans place, Beers (antispasmodique oral, non commercialisé en France) en note. Greffe rénale `KDIGO_GREFFE_2009`
(chapitre 2 p. S10) : tacrolimus et mycophénolate 1re, ciclosporine et azathioprine 2e. Lupus `EULAR_LUPUS_2023` : immunosuppresseur
2e (rec. 3, après l'hydroxychloroquine), néphropathie lupique (rec. 8-9) en indication à part. Tamoxifène, abiratérone : sans place
(décision de RCP d'oncologie, `NOTE_ONCO`). **Sans fiche** : belladone (homéopathie seule), hyoscyamine (aucune spécialité française).
Liste initiale :

Abiratérone, Apraclonidine, Atropine, Azathioprine, Belladonna, Betaxolol, Bimatoprost, Bosentan, Brimonidine, Brinzolamide, Carteolol, Ciclosporine, Dorzolamide, Hyoscyamine, Latanoprost, Megestrol, Mycophenolate, Mycophenolate mofetil, Pilocarpine, Pseudoephedrine, Somatropine, Tacrolimus, Tafluprost, Tamoxifene, Timolol, Travoprost, Ambrisentan (venu du lot 7)

