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
  orale en France, la dihydralazine est injectable) ; trazosine (aucune spécialité) ; cilazapril,
  moexipril (RCP non lus, à reprendre).
- **Lot 2b-2 — antiagrégants et hypolipémiants** (6.34) : 20 fiches. Guide HAS 2021 du syndrome coronarien
  chronique (texte intégral), STOPP/START, ESC FA Rec. Table 6. Tables de l'ESC/EAS 2025 (dyslipidémies)
  non lisibles en ligne : le PDF permettrait de placer ézétimibe, acide bempédoïque, fibrates hors SCC.

## À faire (543 molécules, dans cet ordre)

Répartition proposée automatiquement à partir du libellé de classe, puis corrigée à la main :
une molécule mal rangée se déplace sans cérémonie (le noter ici).

### Lot 2b — HTA, maladie coronaire, lipides, autres cardiovasculaires (77) — 2b-1 et 2b-2 faits, 2b-3 à faire

Reste (2b-3) : Isosorbide, Naftidrofuryl, Nicergoline, Pentoxifylline, Quinidine, Disopyramide, Esmolol,
Clevidipine, Cilazapril, Moexipril ; places angor / post-infarctus des bêtabloquants et inhibiteurs
calciques (HAS SCC p. 43 : bêtabloquant et/ou inhibiteur calcique en 1re ligne, nitré d'action longue
ou nicorandil en 2e).

Acebutolol, Acide acetylsalicylique, Acide bempedoique, Aldactazine, Alirocumab, Altizide, Amiloride, Amlodipine, Atenolol, Atenolol + chlortalidone, Atorvastatine, Benazepril, Bezafibrate, Celiprolol, Chlortalidone, Cicletanine, Cilazapril, Ciprofibrate, Clevidipine, Clonidine, Clopidogrel, Dipyridamole, Disopyramide, Doxazosine, Eprosartan, Esmolol, Evolocumab, Ezetimibe, Felodipine, Fenofibrate, Fluvastatine, Fosinopril, Gemfibrozil, Hydralazine, Hydrochlorothiazide, Inclisiran, Indapamide, Irbesartan, Isosorbide, Isradipine, Labetalol, Lercanidipine, Manidipine, Methyldopa, Midodrine, Moexipril, Moxonidine, Nadolol, Naftidrofuryl, Nicardipine, Nicergoline, Nifedipine, Nimodipine, Nitrendipine, Olmesartan, Pentoxifylline, Pindolol, Piretanide, Prasugrel, Pravastatine, Prazosine, Propranolol, Quinapril, Quinidine, Rilmenidine, Rosuvastatine, Simvastatine, Telmisartan, Terazosine, Ticagrelor, Ticlopidine, Torasemide, Trandolapril, Trazosine, Triamterene, Urapidil, Zofenopril

### Lot 3 — Antithrombotiques (hors FA), anémie et hématologie (17) — à faire

Acide folinique, Acide folique, Ascorbate ferreux, Cilostazol, Cyanocobalamine, Dalteparine, Darbepoetine alfa, Enoxaparine, Epoetine alfa, Epoetine beta, Epoetine zeta, Fondaparinux, Fumarate ferreux, Heparine sodique, Methoxy-polyethyleneglycol-epoetine beta, Sulfate ferreux, Tinzaparine

### Lot 4 — Diabète, thyroïde, corticoïdes systémiques, endocrinologie (48) — à faire

Acarbose, Alogliptine, Betamethasone, Bromocriptine, Canagliflozin, Carbimazole, Cinacalcet, Cortisone, Dexamethasone, Dulaglutide, Ertugliflozin, Estradiol, Estrogenes conjugues, Exenatide, Glibenclamide, Gliclazide, Glimepiride, Hydrocortisone, Insuline aspart, Insuline degludec, Insuline detemir, Insuline glargine, Insuline glulisine, Insuline humaine, Insuline lispro, Levothyroxine, Linagliptine, Liothyronine, Liotrix, Liraglutide, Metformine, Methylprednisolone, Mitiglitinide, Nateglinide, Pioglitazone, Prednisolone, Prednisone, Propylthiouracile, Repaglinide, Saxagliptine, Semaglutide, Sitagliptine, Testosterone, Thiamazole, Tiratricol, Tirzepatide, Triamcinolone, Vildagliptine

### Lot 5 — Douleur, goutte, migraine, rhumatologie (62) — à faire

Aceclofenac, Acide tiaprofenique, Allopurinol, Baclofene, Benzbromarone, Buprenorphine, Celecoxib, Chloroquine, Codeine, Colchicine, Cyclobenzaprine, Diazepam, Diclofenac, Dihydrocodeine, Eletriptan, Esketamine, Etoricoxib, Febuxostat, Fentanyl, Frovatriptan, Gabapentine, Hydromorphone, Hydroxychloroquine, Ibuprofene, Indometacine, Ketamine, Ketoprofene, Leflunomide, Loperamide, Meloxicam, Meperidine, Methadone, Methocarbamol, Methotrexate, Methylnaltrexone, Morphine, Nabumetone, Nalbuphine, Naloxegol, Naloxone, Naproxene, Naratriptan, Nefopam, Nimesulide, Oxycodone, Paracetamol, Pethidine, Piribedil, Piroxicam, Poudre d'opium, Pregabaline, Ropinirole, Rotigotine, Sulindac, Sumatriptan, Tapentadol, Thiocolchicoside, Tianeptine, Tizanidine, Tramadol, Trimebutine, Zolmitriptan

### Lot 6a — Neurologie (épilepsie, Parkinson, démences, vertiges) (41) — à faire

Amantadine, Benserazide, Benztropine, Betahistine, Biperidene, Brivaracetam, Carbamazepine, Carbidopa, Cinnarizine, Dimenhydrinate, Divalproate de sodium, Entacapone, Flunarizine, Galantamine, Ginkgo biloba, Lacosamide, Levetiracetam, Levodopa, Meclozine, Memantine, Metopimazine, Opicapone, Orphenadrine, Oxcarbazepine, Perampanel, Phenobarbital, Phenytoine, Piracetam, Pramipexole, Primidone, Prochlorperazine, Rasagiline, Rivastigmine, Safinamide, Selegiline, Topiramate, Trihexyphenidyle, Tropatepine, Valproate, Valpromide, Zonisamide

### Lot 6b — Psychotropes restants (BZD, antipsychotiques, antidépresseurs, hypnotiques) (56) — à faire

Amisulpride, Amitriptyline, Amoxapine, Asenapine, Bromazepam, Bupropion, Buspirone, Chlordiazepoxide, Chlorpromazine, Clobazam, Clonazepam, Clorazepate, Clotiazepam, Daridorexant, Desipramine, Desvenlafaxine, Diphenhydramine, Donépézil, Dosulepine, Doxepine, Doxylamine, Estazolam, Flupentixol, Fluphenazine, Fluvoxamine, Hydroxyzine, Imipramine, Iproniazide, Levomepromazine, Loprazolam, Lormetazepam, Loxapine, Maprotiline, Mélatonine, Meprobamate, Midazolam, Millepertuis, Moclobemide, Nicotine, Nitrazepam, Nordazepam, Nortriptyline, Paliperidone, Perphenazine, Pimavansérine, Pimozide, Pipamperone, Pipotiazine, Prazepam, Propericiazine, Sulpiride, Thioridazine, Trifluoperazine, Trimipramine, Zaleplon, Zuclopenthixol

### Lot 7 — Digestif (40) — à faire

Alginate de sodium / bicarbonate, Alverine, Ambrisentan, Anetholtrithione, Aprepitant, Bisacodyl, Carbonate de calcium, Casopitant, Cimetidine, Clidinium, Dicyclomine, Domperidone, Esomeprazole, Famotidine, Flavoxate, Fosaprepitant, Ispaghul, Lactitol, Lactulose, Lansoprazole, Macrogol, Mebeverine, Metoclopramide, Omeprazole, Ondansetron, Pantoprazole, Paraffine, Phloroglucinol, Phosphate d'aluminium, Pidolate de calcium, Propantheline, Rabeprazole, Ranitidine, Rifaximine, Scopolamine, Sennosides, Sorbitol, Sterculia, Sucralfate, Tiemonium

### Lot 8 — Respiratoire et allergie (40) — à faire

Alimemazine, Aminophylline, Beclometasone, Brompheniramine, Budesonide, Carbinoxamine, Cetirizine, Chlorpheniramine, Ciclesonide, Clemastine, Cyproheptadine, Delamanide, Desloratadine, Dexchlorpheniramine, Dextromethorphane, Ephedrine, Fexofenadine, Fluticasone, Formoterol, Glycopyrronium, Guaifenesine, Indacaterol, Ipratropium, Levocetirizine, Loratadine, Mequitazine, Mometasone, Montelukast, Olodaterol, Pheniramine, Promethazine, Roflumilast, Salbutamol, Salmeterol, Terbutaline, Theophylline, Tiotropium, Triprolidine, Umeclidinium, Varenicline

### Lot 9 — Urologie et néphrologie (20) — à faire

Alfuzosine, Bicarbonate de sodium, Cyclosilicate de zirconium sodique, Darifenacin, Desmopressine, Dutastéride, Fesoterodine, Finastéride, Mirabegron, Oxybutynine, Polystyrene sulfonate de sodium, Potassium, Propiverine, Sildenafil, Silodosine, Solifenacine, Tadalafil, Tamsulosine, Toltérodine, Trospium

### Lot 10 — Os, vitamine D, calcium, vitamines (14) — à faire

Acide zoledronique, Alendronate, Alfacalcidol, Calcifediol, Calcitriol, Cholecalciferol, Denosumab, Ergocalciferol, Ibandronate, Raloxifene, Risedronate, Romosozumab, Teriparatide, Thiamine

### Lot 11a — Antibiotiques (82) — à faire

Acide fusidique, Amikacine, Amoxicilline, Amoxicilline + acide clavulanique, Ampicilline, Ampicilline + sulbactam, Azithromycine, Aztreonam, Bedaquiline, Benzathine benzylpenicilline, Cefaclor, Cefadroxil, Cefalexine, Cefamandole, Cefazoline, Cefepime, Cefiderocol, Cefixime, Cefotaxime, Cefoxitine, Cefpodoxime, Ceftaroline, Ceftazidime, Ceftazidime + avibactam, Ceftobiprole, Ceftolozane + tazobactam, Ceftriaxone, Cefuroxime, Ciprofloxacine, Clarithromycine, Clindamycine, Cloxacilline, Colistimethate, Colistine, Cotrimoxazole, Cycloserine, Dalbavancine, Daptomycine, Delafloxacine, Doravirine, Doxycycline, Ertapenem, Erythromycine, Ethambutol, Fidaxomicine, Fosfomycine, Gentamicine, Imipenem + cilastatine, Imipenem/Cilastatine/Relebactam, Isoniazide, Levofloxacine, Linezolide, Lymecycline, Meropenem, Meropenem/Vaborbactam, Metronidazole, Minocycline, Moxifloxacine, Nitrofurantoine, Norfloxacine, Ofloxacine, Oritavancine, Oxacilline, Phenoxymethylpenicilline, Piperacilline, Piperacilline + tazobactam, Pivmecillinam, Pristinamycine, Pyrazinamide, Rifabutine, Rifampicine, Roxithromycine, Spiramycine, Spiramycine + metronidazole, Sulfadiazine, Tedizolide, Teicoplanine, Temocilline, Tigecycline, Tobramycine, Trimethoprime, Vancomycine

### Lot 11b — Antiviraux, antifongiques, antiparasitaires (20) — à faire

Albendazole, Amphotericine B, Asunaprevir, Atazanavir, Boceprevir, Cobicistat, Daclatasvir, Darunavir, Efavirenz, Emtricitabine, Fluconazole, Itraconazole, Ketoconazole, Lopinavir, Posaconazole, Ritonavir, Sofosbuvir, Terbinafine, Valaciclovir, Voriconazole

### Lot 12 — Ophtalmologie, immunosuppresseurs, oncologie et divers (26) — à faire

Abiratérone, Apraclonidine, Atropine, Azathioprine, Belladonna, Betaxolol, Bimatoprost, Bosentan, Brimonidine, Brinzolamide, Carteolol, Ciclosporine, Dorzolamide, Hyoscyamine, Latanoprost, Megestrol, Mycophenolate, Mycophenolate mofetil, Pilocarpine, Pseudoephedrine, Somatropine, Tacrolimus, Tafluprost, Tamoxifene, Timolol, Travoprost

