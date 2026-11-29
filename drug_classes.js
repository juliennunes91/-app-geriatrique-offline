// ============================================================================
// 💊 DRUG_CLASSES - Référentiel Unique des Classes Médicamenteuses
// Version 1.0 - Mars 2026
// ============================================================================
// Source unique de vérité pour toutes les listes de médicaments par classe.
// Utilisé par : app_core.js, app_analysis.js, geria_engine_v2.js
// ============================================================================
// Sources: Classification ATC OMS 2024 | ANSM Thesaurus 2024
//          Beers Criteria (AGS 2023) | STOPP/START v3 (2023)
//          RCP Vidal 2024 | CredibleMeds QT (Woosley 2024)

const DRUG_CLASSES = {

    ains: {
        aliases: ['ains', 'antiinflammatoire', 'antiinflammatoirenonsteroidien', 'antiinflammatoiresnonsteroidien', 'autresantiinflammatoiresnonsteroidien'],
        classeMatch: ['ains'],
        dcis: ['ibuprofene', 'ketoprofene', 'naproxene', 'diclofenac', 'piroxicam', 'meloxicam', 'celecoxib', 'etoricoxib', 'indometacine', 'aceclofenac']
    },
    iec: {
        aliases: ['iec', 'enzymedeconversion', 'inhibiteurenzymedelaconversion', 'inhibiteursdelenzymedelaconversion', 'inhibiteursdelenzymedelaconversion'],
        classeMatch: ['iec'],
        dciSuffix: ['pril'],
        dcis: []
    },
    ara2: {
        aliases: ['ara2', 'ara2', 'sartan', 'angiotensine', 'antagonistesdesrecepteursdelangiotensineii', 'antagonistesdesrecepteursdelangiotensine'],
        classeMatch: ['ara2'],
        dciSuffix: ['sartan'],
        dcis: []
    },
    betabloquant: {
        // Alias 'beta' RETIRÉ : trop court, matchait par sous-chaîne « bêtahistine »
        // (antivertigineux) et tout DCI commençant par « beta ». Les vrais β-bloquants
        // sont couverts par la liste dcis + l'alias/classeMatch spécifique 'betabloquant'.
        aliases: ['betabloquant', 'betabloquants', 'betabloquantsdanslinsuffisancecardiaque'],
        classeMatch: ['betabloquant'],
        dcis: ['bisoprolol', 'metoprolol', 'nebivolol', 'carvedilol', 'atenolol', 'propranolol', 'acebutolol', 'betaxolol', 'sotalol', 'nadolol', 'pindolol', 'timolol', 'celiprolol', 'labetalol']
    },
    diuretique: {
        aliases: ['diuretique', 'diuretiques', 'diuretiqueshypokaliemiant', 'autreshypokaliemiant', 'hypokaliemiant'],
        classeMatch: ['diuretique'],
        dcis: ['furosemide', 'bumetanide', 'hydrochlorothiazide', 'indapamide', 'spironolactone', 'altizide', 'chlortalidone', 'amiloride', 'triamterene', 'eplerenone', 'piretanide', 'torasemide', 'cicletanine']
    },
    // Polyènes. Classe déclarée pour une seule raison : porter l'exclusion de la
    // suspension buvable (cf. _CLASS_EXCLUDE), qui n'est consultée que pour un
    // identifiant de classe existant. Alias longs uniquement — « ampho » (< 6 car.)
    // et « polyene » resteraient sans risque, mais on s'en tient au strict besoin.
    antifongique_polyenique: {
        aliases: ['antifongiquepolyenique', 'polyene', 'amphotericine', 'amphotericineb'],
        classeMatch: ['antifongiquepolyenique'],
        dcis: ['amphotericine b', 'nystatine']
    },
    // Allylamines. Meme motif que les polyenes : la classe existe pour porter
    // l'exclusion de la voie cutanee (cf. _CLASS_EXCLUDE), consultee seulement pour un
    // identifiant de classe declare.
    antifongique_allylamine: {
        aliases: ['antifongiqueallylamine', 'allylamine', 'terbinafine'],
        classeMatch: ['antifongiqueallylamine'],
        dcis: ['terbinafine']
    },
    diuretique_anse: {
        aliases: ['diuretiquedelanse', 'diuretiquesdelanse', 'diuretiqueanse', 'diuretiquesanse'],
        classeMatch: ['diuretiquedelanse'],
        dcis: ['furosemide', 'bumetanide', 'piretanide', 'torasemide']
    },
    // Sels de calcium ORAUX a visee de supplementation. La classe existe pour un motif
    // unique : rendre les cles « calcium » et « carbonate de calcium » EXACTES. Sans
    // elle, elles tombaient dans le dernier recours de `matchesDrugClass`
    // (`classe.includes(key)`) et captaient le GAVISCON, dont le libelle de classe
    // enonce sa composition : « antiacide (bicarbonate/carbonate de calcium) ». Un
    // patient sous antireflux se voyait reprocher une « supplementation calcique
    // > 1000 mg/j » (SUP_REM_02) qu'il ne recevait pas. Meme famille que `paracetamol`
    // ⊂ « alternative paracetamol » : declarer les molecules les fait entrer dans
    // `_ALL_DCIS_SET`, ce qui impose ensuite le match EXACT.
    // Le thésaurus ANSM écrit « SODIUM (BICARBONATE DE) » : sans alias, l'ordre inversé
    // ne rejoint jamais la DCI et la précaution d'emploi avec le lithium ne sortait pas.
    bicarbonate_sodium: {
        aliases: ['sodiumbicarbonatede', 'bicarbonatesodium'],
        classeMatch: [],
        dcis: ['bicarbonatedesodium']
    },
    // Antibiotiques à visée SYSTÉMIQUE. La clé brute « antibiotique » ne tombait que dans le
    // dernier recours de matchesDrugClass (libellé) : toute DCI déjà déclarée ailleurs
    // (fluoroquinolones, macrolides, aminosides…) y échappait par la garde de match exact —
    // 62 antibiotiques résolus sur 85. Les antibiotiques non absorbés sont exclus
    // (_CLASS_EXCLUDE) : la rifaximine n'est pas un traitement d'infection systémique.
    antibiotique: {
        aliases: ['antibiotique', 'antibiotiques', 'antibiotiquesystemique'],
        classeMatch: ['antibiotique'],
        dcis: []
    },
    // Traitements de l'hyperkaliémie par échange d'ions dans le tube digestif.
    chelateur_potassium: {
        aliases: ['chelateurdupotassium', 'chelateurpotassium'],
        classeMatch: [],
        dcis: ['polystyrenesulfonatedesodium', 'cyclosilicatedezirconiumsodique']
    },
    // Laxatifs de lest (mucilages) : ni osmotiques, ni stimulants. Leur risque est
    // mécanique — gonflement dans l'eau : obstruction œsophagienne en cas de dysphagie,
    // fécalome si l'apport hydrique manque ou si un opioïde ralentit le transit.
    // Aucun alias ne doit CONTENIR « laxatif » : la Passe 2 de matchesDrugClass rattache
    // une clé à toute classe dont un alias la contient, et la clé générique « laxatif »
    // ne résolvait plus que les deux mucilages (macrogol, lactulose, bisacodyl perdus).
    mucilage: {
        aliases: ['mucilage', 'mucilages'],
        classeMatch: [],
        dcis: ['ispaghul', 'sterculia']
    },
    supplement_calcique: {
        aliases: ['supplementcalcique', 'supplementationcalcique', 'selsdecalcium',
                  'seldecalcium', 'calcium', 'carbonatedecalcium', 'pidolatedecalcium',
                  'citratedecalcium'],
        classeMatch: ['seldecalciumoral'],
        dcis: ['carbonate de calcium', 'pidolate de calcium', 'citrate de calcium']
    },
    diuretique_thiazidique: {
        aliases: ['diuretiquethiazidique', 'diuretiquesthiazidiquesetapparente'],
        classeMatch: ['thiazid'],
        dcis: ['hydrochlorothiazide', 'indapamide', 'chlortalidone', 'cicletanine']
    },
    // AVK et AOD SÉPARÉS : beaucoup d'interactions ANSM sont spécifiques des AVK
    // (paracétamol, miconazole, antibiotiques → ↑INR) et NE s'appliquent PAS aux
    // AOD. Fusionner les deux faisait matcher un AOD (apixaban) sur le terme ANSM
    // « ANTIVITAMINES K » (message trompeur mentionnant les AVK/INR). Les classes
    // DB distinguent proprement le préfixe (« AVK … » vs « AOD … »).
    avk: {
        aliases: ['avk', 'antivitaminesk', 'antivitaminek', 'antivitaminesksynthese', 'antiinfectieuxethemostase'],
        classeMatch: ['avk'],
        dcis: ['acenocoumarol', 'warfarine', 'fluindione', 'phenprocoumone']
    },
    aod: {
        aliases: ['aod', 'anticoagulantoraldirect', 'anticoagulantsoraudirects', 'anticoagulantsoraux', 'autresanticoagulantsoraux'],
        classeMatch: ['aod'],
        dcis: ['apixaban', 'rivaroxaban', 'dabigatran', 'edoxaban']
    },
    // Classe large : pour les termes GÉNÉRIQUES (« anticoagulant ») qui doivent
    // couvrir AVK + AOD + héparines. Le match par classeMatch 'anticoag' ne capte
    // pas les classes DB « AVK … »/« AOD … » (préfixes distincts) ; le match large
    // passe par la liste dcis (union) — intentionnel.
    anticoagulant: {
        aliases: ['anticoag', 'anticoagulant'],
        classeMatch: ['anticoag'],
        dcis: ['apixaban', 'rivaroxaban', 'dabigatran', 'edoxaban', 'acenocoumarol', 'warfarine', 'fluindione', 'phenprocoumone', 'enoxaparine', 'tinzaparine', 'dalteparine', 'fondaparinux']
    },
    heparine: {
        aliases: ['heparine', 'heparinesdosescurativesetousujetage'],
        classeMatch: ['hbpm', 'heparine'],
        dcis: ['enoxaparine', 'tinzaparine', 'dalteparine', 'fondaparinux']
    },
    antiagregant: {
        // 'aspirine'/'acetylsalicylique' RETIRÉS des alias : ils désignaient TOUTE la classe,
        // si bien que « Aspirine en prévention primaire » (EV_C16), « aspirine faible dose
        // + ulcère » (IN_F02) et la règle de dose élevée se déclenchaient sur un patient
        // sous clopidogrel seul. Ils sont désormais portés par la classe `aspirine`.
        // Les règles visant toute la classe utilisent 'antiagreg'/'antiagregant'.
        aliases: ['antiagreg', 'antiagregant', 'antiagregantplaquettaire', 'antiagregantplaquettaires'],
        classeMatch: ['antiagreg', 'antiagr'],
        dcis: ['acideacetylsalicylique', 'clopidogrel', 'prasugrel', 'ticagrelor', 'ticlopidine', 'dipyridamole']
    },
    // Classes mono-molécule : leur seul rôle est de faire entrer la DCI dans
    // _ALL_DCIS_SET, ce qui déclenche la garde « match EXACT » du matcheur et coupe
    // le repli `classe.includes(key)` sur des libellés qui citent la molécule.
    aspirine: {
        aliases: ['aspirine', 'acetylsalicylique', 'acideacetylsalicylique'],
        classeMatch: [],
        // Les deux graphies : la base porte « Acide acetylsalicylique », mais l'utilisateur
        // (et les tests) saisissent « Aspirine ».
        dcis: ['acideacetylsalicylique', 'aspirine']
    },
    paracetamol: {
        // Sans cette entrée, la clé 'paracetamol' matchait le NÉFOPAM, dont le libellé
        // de classe contient « alternative paracétamol ».
        aliases: ['paracetamol', 'acetaminophene'],
        classeMatch: [],
        dcis: ['paracetamol']
    },
    alpha_bloquant: {
        // Clé 'alphabloquant' employée par EV_SF02b (hypotension orthostatique) sans
        // jamais résoudre : les alpha-1 bloquants n'existaient que dans la liste
        // `hypotenseur_orthostatique`, qui mêle alpha-bloquants et antihypertenseurs
        // centraux (clonidine, moxonidine) — impossible de viser les seuls alpha-1.
        aliases: ['alphabloquant', 'alphabloquants', 'alpha1bloquant', 'alpha1bloquants'],
        classeMatch: ['alphabloquant'],
        // « Trazosine » est la graphie de MASTER_DB pour la terazosine — la declarer ici
        // evite qu'elle depende d'un match par libelle de classe.
        dcis: ['alfuzosine', 'doxazosine', 'prazosine', 'silodosine', 'tamsulosine', 'terazosine', 'trazosine', 'urapidil']
    },
    ase: {
        // Agents stimulant l'erythropoiese. Classe indispensable : IN_E03 (START v3 E3)
        // porte `med_absent: ["epoetine","darbepoetine","erythropoietine"]` — sans ces
        // molecules en base, le garde-fou ne voyait pas un patient DEJA sous ASE et la
        // regle proposait de l'initier.
        // Alias 'ase' VOLONTAIREMENT ABSENT : 3 caracteres, il entrait en collision avec
        // l'ASEnapine (antipsychotique) via le repli permissif — meme famille de bug que
        // 'beta' dans betahistine. La classe se reconnait par sa liste de DCI et par un
        // classeMatch long et sans ambiguite.
        aliases: ['epoetine', 'darbepoetine', 'erythropoietine', 'erythropoietinerecombinante',
            'agentstimulantlerythropoiese', 'agentsstimulantlerythropoiese'],
        classeMatch: ['agentstimulantlerythropoiese'],
        dcis: ['epoetinealfa', 'epoetinebeta', 'epoetinezeta', 'darbepoetinealfa',
            'methoxypolyethyleneglycolepoetinebeta']
    },
    ains_non_selectif: {
        // La classe `ains` contient aussi les coxibs (celecoxib, etoricoxib). EV_H01
        // s'intitule « AINS non-COX2 » et propose comme alternative « un COX-2 + IPP » :
        // declenchee par le celecoxib, elle recommandait le medicament deja prescrit.
        aliases: ['ainsnonselectif', 'ainsnoncox2', 'ainsnonselectifs'],
        classeMatch: [],
        dcis: ['ibuprofene', 'ketoprofene', 'naproxene', 'diclofenac', 'piroxicam',
            'meloxicam', 'indometacine', 'aceclofenac', 'flurbiprofene', 'tenoxicam',
            'nabumetone', 'sulindac', 'acidetiaprofenique', 'acidemefenamique', 'nimesulide']
    },
    corticoide_inhale: {
        // Classe DISTINCTE du corticoide systemique. Sans elle, la cle « corticoide inhale »
        // employee par IN_G02 (med_absent) retombait sur l'alias substring 'corticoide' et
        // resolvait vers les corticoides SYSTEMIQUES : le garde-fou etait inverse — un patient
        // sous prednisone eteignait l'omission, un patient sous beclometasone ne l'eteignait pas.
        aliases: ['corticoideinhale', 'corticoidesinhales', 'ics', 'corticosteroideinhale'],
        classeMatch: ['corticoideinhale'],
        dcis: ['beclometasone', 'budesonide', 'fluticasone', 'mometasone', 'ciclesonide', 'triamcinolone']
    },
    lama: {
        // Cle non employee par le corpus a ce jour, mais 'lama' fait 4 caracteres et passe
        // donc le garde-fou de longueur : par le repli permissif, elle capte le DELAMANIDE
        // (antituberculeux). Declarer la classe fait gagner la Passe 1 et coupe le repli.
        aliases: ['lama', 'anticholinergiqueinhale', 'antimuscariniqueinhale'],
        classeMatch: ['lamaanticholinergique'],
        dcis: ['tiotropium', 'aclidinium', 'umeclidinium', 'glycopyrronium', 'ipratropium', 'revefenacine']
    },
    pamora: {
        // Antagonistes PERIPHERIQUES des recepteurs mu (constipation induite par les opioides).
        // A separer imperativement des antagonistes CENTRAUX : sans cela une alerte d'antidote
        // de surdosage se declencherait sur un traitement de la constipation.
        aliases: ['pamora', 'antagonisteopioideperipherique'],
        classeMatch: ['pamora'],
        dcis: ['methylnaltrexone', 'naloxegol']
    },
    antagoniste_opioide_central: {
        // Deux collisions de sous-chaine reelles justifient cette declaration :
        //   'naltrexone' ⊂ methyl-NALTREXONE (PAMORA, rien a voir avec l'addictologie) ;
        //   'naloxone' captait le NALOXEGOL par le LIBELLE de classe, qui le decrit comme
        //   « derive PEGyle de la naloxone ». Declarer les DCI active la garde « match EXACT ».
        aliases: ['antagonisteopioidecentral', 'antidoteopioide'],
        classeMatch: ['antagonisteopioidecentral'],
        dcis: ['naloxone', 'naltrexone', 'nalmefene']
    },
    melatonine: {
        // Classe mono-molecule. La cle 'melatonine' captait l'AGOMELATINE — un
        // ANTIDEPRESSEUR — parce que son libelle « antidepresseur melatoninergique »
        // contient « melatonine » comme prefixe de « melatoninergique ». L'agomelatine
        // est parallelement declaree dans la classe `antidepresseur`, ce qui active la
        // garde « match EXACT » et coupe definitivement la confusion.
        aliases: ['melatonine', 'melatonin'],
        classeMatch: [],
        dcis: ['melatonine']
    },
    barbiturique: {
        // Clé employée par EV_BEERS_01 (« Méprobamate, barbituriques ») — jamais résolue,
        // donc le phénobarbital n'était pas signalé comme PIM par cette règle.
        aliases: ['barbiturique', 'barbituriques'],
        classeMatch: ['barbiturique'],
        dcis: ['phenobarbital', 'primidone', 'thiopental']
    },
    cotrimoxazole: {
        // SUP_INT_002 (phénytoïne) et SUP_INT_007 (hyperkaliémie sous IEC/ARA2)
        // employaient 'sulfamethoxazole' alors que la base porte l'association
        // « Cotrimoxazole » : ces deux interactions majeures ne se déclenchaient pas
        // par cette clé.
        aliases: ['cotrimoxazole', 'sulfamethoxazole', 'sulfamethoxazoletrimethoprime'],
        classeMatch: [],
        dcis: ['cotrimoxazole']
    },
    antithyroidien: {
        // IN_J03 : noms commerciaux employés comme clés (Thyrozol, Néo-Mercazole).
        aliases: ['antithyroidien', 'antithyroidiens', 'thyrozol', 'neomercazole'],
        classeMatch: ['antithyroidien'],
        dcis: ['thiamazole', 'carbimazole', 'propylthiouracile', 'benzylthiouracile']
    },
    antipsychotique: {
        aliases: ['antipsychotique', 'neuroleptique', 'neuroleptiques', 'neuroleptiquesantiemetique'],
        classeMatch: ['antipsychotique', 'neuroleptique'],
        dcis: ['quetiapine', 'risperidone', 'olanzapine', 'haloperidol', 'aripiprazole', 'clozapine', 'tiapride', 'loxapine', 'cyamemazine', 'paliperidone', 'amisulpride', 'sulpiride', 'pipamperone']
    },
    benzodiazepine: {
        // classeMatch 'hypnotique' RETIRÉ : captait doxylamine (antihistaminique) et
        // phénobarbital (barbiturique). 'benzodiaz' conservé mais _CLASS_EXCLUDE écarte
        // la thiéno-benzodiazépine (olanzapine, antipsychotique). Z-drugs via dcis.
        // 'bzd' : abréviation employée comme clé par EV_SYND_046 (FRID) sans jamais résoudre.
        aliases: ['benzodiazepine', 'benzodiazepines', 'benzodiazepinesetapparente', 'bzd'],
        classeMatch: ['benzodiaz'],
        dcis: ['diazepam', 'lorazepam', 'oxazepam', 'bromazepam', 'alprazolam', 'clonazepam', 'clorazepate', 'prazepam', 'zolpidem', 'zopiclone', 'zaleplon', 'lormetazepam', 'nitrazepam', 'midazolam', 'chlordiazepoxide', 'clobazam', 'clotiazepam', 'estazolam', 'loprazolam', 'nordazepam']
    },
    // Benzodiazépines VRAIES, sans les apparentés « Z ». STOPP v3 les sépare : D8 et K1
    // visent les benzodiazépines, D11 et K4 les hypnotiques Z. La clé `benzodiazepine`
    // désigne la famille « benzodiazépines ET apparentés » (c'est son alias
    // `benzodiazepinesetapparente`), si bien qu'une zopiclone déclenchait les quatre
    // critères à la fois — deux titrés « Benzodiazépine » pour une molécule qui n'en est
    // pas une. Pas de `classeMatch` : le libellé des Z-drugs dit « non-benzodiazepine »,
    // et une sous-chaîne « benzodiaz » les y ferait rentrer.
    benzodiazepine_stricte: {
        aliases: ['benzodiazepinestricte'],
        classeMatch: [],
        dcis: ['alprazolam', 'bromazepam', 'chlordiazepoxide', 'clobazam', 'clonazepam', 'clorazepate', 'clotiazepam', 'diazepam', 'estazolam', 'loprazolam', 'lorazepam', 'lormetazepam', 'midazolam', 'nitrazepam', 'nordazepam', 'oxazepam', 'prazepam']
    },
    isrs: {
        aliases: ['isrs', 'ssri', 'inhibiteursselectifsdelarecapturedelaserotonine'],
        classeMatch: ['isrs', 'ssri'],
        // Vortioxetine declaree ici a titre FONCTIONNEL, non nosologique : son libelle de
        // classe dit lui-meme « Antidepresseur multimodal (ISRS + modulateur 5-HT) », et
        // pour toutes les clauses qui emploient cette cle — hemorragie digestive,
        // hyponatremie, mydriase, incontinence — elle se comporte comme un ISRS. Le
        // matcheur ne la voyait plus depuis que le prefixe strict s'applique aux
        // acronymes de moins de 6 caracteres.
        dcis: ['citalopram', 'escitalopram', 'sertraline', 'paroxetine', 'fluoxetine', 'fluvoxamine', 'vortioxetine']
    },
    irsn: {
        aliases: ['irsn', 'snri', 'medicamentsmixtesadrenergiquesserotoninergiqu'],
        classeMatch: [],
        dcis: ['venlafaxine', 'duloxetine', 'milnacipran', 'desvenlafaxine']
    },
    antidepresseur: {
        aliases: ['antidepresseur', 'serotonine'],
        classeMatch: ['antidepresseur'],
        dcis: ['citalopram', 'escitalopram', 'sertraline', 'paroxetine', 'fluoxetine', 'venlafaxine', 'duloxetine', 'mianserine', 'mirtazapine', 'amitriptyline', 'fluvoxamine', 'milnacipran', 'agomelatine']
    },
    antidepresseur_tricyclique: {
        aliases: ['antidepresseurtricyclique', 'antidepresseursimipraminique', 'imipraminique'],
        classeMatch: ['tricyclique', 'imipraminique'],
        dcis: ['amitriptyline', 'clomipramine', 'imipramine', 'doxepine', 'nortriptyline', 'trimipramine', 'dosulepine']
    },
    opioid: {
        aliases: ['opioid', 'opioide', 'opiace', 'morphinique'],
        classeMatch: ['opio', 'morphinique'],
        dcis: ['morphine', 'oxycodone', 'fentanyl', 'buprenorphine', 'tramadol', 'codeine', 'pethidine', 'methadone', 'alfentanil', 'sufentanil']
    },
    statine: {
        aliases: ['statine', 'statines', 'inhibiteursdelhmgcoareductasestatine', 'inhibiteursdelhmgcoareductase'],
        classeMatch: ['statine'],
        dciSuffix: ['statine', 'vastatine'],
        dcis: ['atorvastatine', 'simvastatine', 'pravastatine', 'rosuvastatine', 'fluvastatine']
    },
    ipp: {
        aliases: ['ipp', 'inhibiteurpompe', 'antisecretoiresinhibiteursdelapompeaproton'],
        classeMatch: ['ipp', 'inhibiteurpompe'],
        dcis: ['omeprazole', 'esomeprazole', 'lansoprazole', 'pantoprazole', 'rabeprazole']
    },
    anti_h2: {
        aliases: ['antih2', 'antisecretoiresantihistaminiquesh2'],
        classeMatch: ['antih2', 'antiulcereux'],
        dcis: ['cimetidine', 'ranitidine', 'famotidine']
    },
    corticoide: {
        aliases: ['corticoide', 'corticoidesystemique', 'corticoides', 'corticoidesvoi', 'glucocorticoidesparvoieintraarticulaireetmetabolise', 'corticoidesvoieintraarticulaire', 'corticoidesmetabolisenotammentinhale'],
        classeMatch: ['corticoidesystemique', 'corticoide'],
        dcis: ['prednisone', 'prednisolone', 'methylprednisolone', 'dexamethasone', 'betamethasone', 'hydrocortisone']
    },
    arni: {
        // 'sacubitril' seul ne résolvait pas : la garde « match EXACT » du matcheur
        // s'applique dès que la DCI testée est connue (ici 'sacubitrilvalsartan').
        aliases: ['arni', 'sacubitril', 'sacubitrilvalsartan'],
        classeMatch: [],
        dcis: ['sacubitrilvalsartan']
    },
    mra: {
        aliases: ['mra'],
        classeMatch: [],
        dcis: ['spironolactone', 'eplerenone', 'aldactazine']
    },
    sglt2: {
        aliases: ['sglt2', 'isglt2'],
        classeMatch: ['sglt2'],
        dcis: ['canagliflozin', 'dapagliflozin', 'empagliflozin', 'ertugliflozin']
    },
    inhibiteur_calcique: {
        aliases: ['inhibiteurcalcique', 'calcique', 'antagonistesdescanauxcalcique', 'antagonistesdescanauxcalciques', 'antagonistesdescanaux'],
        classeMatch: ['inhibiteurcalcique', 'calcique'],
        dcis: ['amlodipine', 'nifedipine', 'felodipine', 'lercanidipine', 'nicardipine', 'diltiazem', 'verapamil', 'manidipine']
    },
    antiepileptique: {
        aliases: ['antiepileptique'],
        classeMatch: ['antiepileptique'],
        dcis: ['valproate', 'carbamazepine', 'phenytoine', 'lamotrigine', 'levetiracetam', 'pregabaline', 'gabapentine', 'topiramate', 'lacosamide']
    },
    // Sels de valproate (Dépakine = valproate, Dépakote = divalproate, Dépamide = valpromide).
    // Même principe actif (acide valproïque) → l'association de 2 sels = surdosage.
    // classeMatch vide : matching uniquement sur les DCIs nominatives (évite de capter
    // carbamazépine/lamotrigine qui partagent la classe "antiepileptique").
    valproate_salts: {
        aliases: ['valproatesalts', 'acidevalproique', 'valproate'],
        classeMatch: [],
        dcis: ['valproate', 'valpromide']
    },
    macrolide: {
        aliases: ['macrolide'],
        classeMatch: ['macrolide'],
        dcis: ['clarithromycine', 'erythromycine', 'azithromycine', 'roxithromycine', 'spiramycine']
    },
    fluoroquinolone: {
        aliases: ['fluoroquinolone', 'fluoroquinolones'],
        classeMatch: ['fluoroquinolone'],
        dcis: ['ciprofloxacine', 'ofloxacine', 'levofloxacine', 'moxifloxacine', 'norfloxacine']
    },
    cycline: {
        aliases: ['cycline', 'cyclines'],
        classeMatch: ['cycline', 'tetracycline'],
        dcis: ['doxycycline', 'minocycline', 'tetracycline', 'lymecycline']
    },
    aminoside: {
        aliases: ['aminoside', 'aminosides'],
        classeMatch: ['aminoside', 'aminoglycoside'],
        dcis: ['gentamicine', 'amikacine', 'tobramycine', 'netilmicine']
    },
    inducteur_enzymatique: {
        aliases: ['inducteurenzymatique', 'inducteursenzymatique', 'inducteursenzymatiquespuissant'],
        classeMatch: [],
        dcis: ['rifampicine', 'rifabutine', 'millepertuis', 'carbamazepine', 'phenytoine', 'phenobarbital', 'primidone', 'efavirenz', 'nevirapine', 'bosentan', 'enzalutamide']
    },
    inhibiteur_cyp3a4: {
        aliases: ['inhibiteurcyp3a4', 'inhibiteurspuissantsducyp3a4'],
        classeMatch: [],
        dcis: ['ritonavir', 'clarithromycine', 'erythromycine', 'telithromycine', 'itraconazole', 'ketoconazole', 'posaconazole', 'voriconazole', 'idelalisib', 'cobicistat', 'jusdepamplemousse', 'pamplemousse']
    },
    inhibiteur_protease: {
        aliases: ['inhibiteurprotease'],
        classeMatch: [],
        dcis: ['darunavir', 'atazanavir', 'lopinavir', 'ritonavir']
    },
    sulfamide_hypoglycemiant: {
        aliases: ['sulfamidehypoglycemiant', 'sulfamideshypoglycemiant'],
        classeMatch: ['sulfamidehypoglycemiant'],
        dcis: ['gliclazide', 'glibenclamide', 'glimepiride', 'glipizide']
    },
    glinide: {
        aliases: ['glinide', 'glinides'],
        classeMatch: ['glinide'],
        dcis: ['repaglinide', 'nateglinide']
    },
    immunosuppresseur: {
        aliases: ['immunosuppresseur', 'immunosuppresseurs'],
        classeMatch: ['immunosuppresseur'],
        dcis: ['ciclosporine', 'tacrolimus', 'sirolimus', 'everolimus', 'mycophenolate', 'azathioprine', 'methotrexate', 'leflunomide']
    },
    antiparkinsonien_anticholinergique: {
        aliases: ['antiparkinsonienanticholinergique', 'antiparkinsoniensanticholinergique', 'antiparkinsonienanticholi', 'medicamentsatropinique'],
        classeMatch: ['antiparkinsonienanticholi'],
        dcis: ['trihexyphenidyle', 'biperidene', 'tropatepine']
    },
    anticholinesterasique: {
        aliases: ['anticholinesterasique', 'anticholinesterasiques'],
        classeMatch: ['acetylcholinesterase'],
        dcis: ['donepezil', 'rivastigmine', 'galantamine']
    },
    antihypertenseur_central: {
        aliases: ['antihypertenseurcentral', 'antihypertenseurscentraux'],
        classeMatch: ['antihypertenseurcentral'],
        dcis: ['clonidine', 'moxonidine', 'rilmenidine', 'methyldopa']
    },
    torsadogene: {
        aliases: ['torsadogene', 'substancessusceptiblesdedonnerdestorsadesdepointe', 'substancessusceptiblesdedonnerdestorsade'],
        classeMatch: [],
        dcis: ['amiodarone', 'sotalol', 'dronedarone', 'haloperidol', 'chlorpromazine', 'citalopram', 'escitalopram', 'ondansetron', 'domperidone', 'hydroxychloroquine', 'moxifloxacine', 'erythromycine', 'clarithromycine', 'methadone', 'fluconazole', 'pimozide']
    },
    bradycardisant: {
        aliases: ['bradycardisant', 'bradycardisants'],
        classeMatch: [],
        dcis: ['bisoprolol', 'metoprolol', 'nebivolol', 'carvedilol', 'atenolol', 'propranolol', 'sotalol', 'diltiazem', 'verapamil', 'amiodarone', 'dronedarone', 'digoxine', 'ivabradine', 'donepezil', 'rivastigmine', 'galantamine', 'clonidine']
    },
    hormone_thyroidienne: {
        // Noms commerciaux et abréviations employés comme clés par IN_J02 — sans eux,
        // le garde-fou `med_absent` ne reconnaissait pas un patient déjà substitué.
        aliases: ['hormonethyroidienne', 'hormonesthyroidiennes', 'lthyroxine', 'lt4',
            'levothyrox', 'euthyrox', 'thyrosit', 'tcaps'],
        classeMatch: ['thyroidien'],
        dcis: ['levothyroxine', 'liothyronine']
    },
    fibrate: {
        aliases: ['fibrate', 'fibrates'],
        classeMatch: ['fibrate'],
        dcis: ['fenofibrate', 'gemfibrozil', 'bezafibrate', 'ciprofibrate']
    },
    calcimimetique: {
        aliases: ['calcimimetique', 'calcimimetiques'],
        classeMatch: ['calcimim'],
        dcis: ['cinacalcet', 'etelcalcetide']
    },
    dopaminergique: {
        aliases: ['dopaminergique', 'dopaminergiques', 'agonisteda', 'agonistedopaminergique'],
        classeMatch: ['dopaminergique', 'agonistedopaminergique'],
        dcis: ['levodopa', 'ropinirole', 'pramipexole', 'rotigotine', 'piribedil', 'bromocriptine', 'amantadine']
    },
    triptan: {
        aliases: ['triptan', 'triptans'],
        classeMatch: ['triptan'],
        dcis: ['sumatriptan', 'zolmitriptan', 'rizatriptan', 'almotriptan', 'eletriptan', 'naratriptan', 'frovatriptan']
    },
    sedatif: {
        aliases: ['sedatif', 'medicamentssedatif'],
        classeMatch: [],
        dcis: ['diazepam', 'lorazepam', 'oxazepam', 'bromazepam', 'alprazolam', 'zolpidem', 'zopiclone', 'hydroxyzine', 'doxylamine', 'alimemazine', 'promethazine']
    },
    hypotenseur_orthostatique: {
        aliases: ['hypotenseurorthostatique', 'medicamentsaloriginedunehypotensionorthostatique', 'medicamentsaloriginedunehypotension'],
        classeMatch: [],
        dcis: ['doxazosine', 'prazosine', 'tamsulosine', 'alfuzosine', 'clonidine', 'moxonidine']
    },
    // « anticholinergique » et « atropinique » designent la MEME famille, mais seul le
    // second etait declare comme alias : la cle `anticholinergique`, employee par huit
    // blocs de PATHO_MED_INTERDITS (demence, DCL, delirium, glaucome, infection urinaire,
    // incontinence, dysphagie), ne resolvait donc que 7 medicaments — ceux dont le
    // LIBELLE de classe porte le mot — au lieu des 21 declares ici. Atropine, benztropine,
    // clidinium, scopolamine, oxybutynine, les tricycliques et les phenothiazines
    // passaient au travers.
    atropinique: {
        aliases: ['atropinique', 'anticholinergique', 'anticholinergiques', 'medicamentsatropiniques', 'medicamentaeffetantimuscarinic'],
        classeMatch: ['anticholinergique', 'atropinique'],
        dcis: ['trihexyphenidyle', 'biperidene', 'tropatepine', 'oxybutynine', 'solifenacine', 'fesoterodine', 'amitriptyline', 'clomipramine', 'imipramine', 'hydroxyzine', 'doxylamine', 'alimemazine', 'promethazine', 'chlorpromazine', 'cyamemazine', 'clozapine', 'quetiapine', 'scopolamine', 'atropine', 'benztropine', 'ipratropium', 'tiotropium']
    },
    imao: {
        aliases: ['imao', 'imaoreversible', 'imaoreversibleycomprisoxazolidinonesetbleudemethylene', 'imaoreversiblesinhibiteursdelamonoamineoxydas', 'imaobnonselecif'],
        classeMatch: ['imao'],
        dcis: ['phenelzine', 'tranylcypromine', 'iproniazide', 'moclobemide', 'linezolide', 'selegiline', 'rasagiline', 'safinamide']
    },
    serotoninergique: {
        aliases: ['serotoninergique', 'medicamentsserotoninergiqu', 'medicamentsserotonergique'],
        classeMatch: ['isrs', 'irsn', 'ssri'],
        dcis: ['citalopram', 'escitalopram', 'sertraline', 'paroxetine', 'fluoxetine', 'fluvoxamine', 'venlafaxine', 'duloxetine', 'milnacipran', 'amitriptyline', 'clomipramine', 'imipramine', 'tramadol', 'triptans', 'linezolide', 'mirtazapine']
    },
    digitalique: {
        aliases: ['digitalique', 'digitalepur', 'digitaliques'],
        classeMatch: ['digitalique'],
        dcis: ['digoxine', 'digitoxine']
    },
    lithium: {
        aliases: ['lithium'],
        classeMatch: ['lithium'],
        dcis: ['lithium']
    },
    antidiabetique: {
        aliases: ['antidiabetique', 'antidiabetiques', 'medicamentssusceptiblesdedonnerdeshypoglycemie'],
        classeMatch: ['antidiabetique', 'diabete'],
        dcis: ['metformine', 'gliclazide', 'glibenclamide', 'glimepiride', 'glipizide', 'repaglinide', 'sitagliptine', 'vildagliptine', 'saxagliptine', 'linagliptine', 'canagliflozin', 'dapagliflozin', 'empagliflozin', 'liraglutide', 'semaglutide', 'dulaglutide', 'insuline', 'pioglitazone', 'acarbose']
    },
    // Phenothiazines. La classe existe pour un motif de MATCHING, pas de nosologie : la
    // cle « phenothiazine » (PAT_033, glaucome a angle ferme) tombait dans le dernier
    // recours `classe.includes(key)` et fonctionnait — jusqu'a ce que la chlorpromazine
    // et la cyamemazine soient declarees dans `atropinique`. Entrees dans `_ALL_DCIS_SET`,
    // elles ont alors declenche la garde « match EXACT » et sont devenues INVISIBLES a
    // cette cle, alors que ce sont les deux phenothiazines les plus prescrites en France.
    // Declarer la classe rend le match explicite au lieu d'accidentel.
    phenothiazine: {
        aliases: ['phenothiazine', 'phenothiazines'],
        classeMatch: ['phenothiazine'],
        dcis: ['chlorpromazine', 'cyamemazine', 'levomepromazine', 'fluphenazine', 'perphenazine',
               'pipotiazine', 'prochlorperazine', 'thioridazine', 'trifluoperazine',
               'alimemazine', 'promethazine', 'mequitazine', 'metopimazine']
    },
    // Thiazolidinediones. Classe mono-famille : la cle « glitazone » etait employee par
    // PAT_025 (osteoporose, risque fracturaire) et ne resolvait AUCUN medicament — la
    // pioglitazone n'etait declaree que dans la liste generique des antidiabetiques.
    glitazone: {
        aliases: ['glitazone', 'glitazones', 'thiazolidinedione', 'thiazolidinediones'],
        classeMatch: ['thiazolidinedione'],
        // La rosiglitazone est retiree du marche UE depuis 2010 et absente de MASTER_DB ;
        // elle n'est pas declaree ici pour ne pas laisser croire qu'elle est disponible.
        dcis: ['pioglitazone']
    },
    potassium: {
        aliases: ['potassium', 'selsdepotassium', 'hyperkaliemiant', 'medicamentshyperkaliemiant'],
        classeMatch: [],
        dcis: ['potassium']
    },
    antiarythmique: {
        aliases: ['antiarythmique', 'antiarythmiques'],
        classeMatch: ['antiarythmique'],
        dcis: ['amiodarone', 'dronedarone', 'flecainide', 'propafenone', 'sotalol', 'lidocaine', 'mexiletine']
    },
    inhibiteur_5alpha_reductase: {
        aliases: ['5alphareductase', '5ari', 'inhibiteur5alpha', 'inhibiteurdelareductase'],
        classeMatch: ['inhibiteur de la 5-alpha-réductase', '5-alpha réductase', '5-alpha-réductase'],
        dcis: ['finasteride', 'dutasteride'],
        dciSuffix: ['asteride']
    }
};

// ============================================================================
// Index inversé alias → classId (construit une seule fois au chargement)
// ============================================================================
const _ALIAS_EXACT_INDEX = new Map();   // alias exact → [classId, ...]
const _ALIAS_SUBSTR_LIST = [];          // [{alias, classId}] pour matching substring
const _DCI_SET = new Map();             // classId → Set de dcis (pour O(1) lookup)
const _ALL_DCIS_SET = new Set();        // Ensemble global de toutes les DCIs connues
// DCIs ambiguës : substring d'une autre DCI (ex: citalopram ⊂ escitalopram).
// Pour ces clés, on exige un match EXACT afin d'éviter les faux positifs.
// Clé = DCI courte, Valeurs = DCIs la contenant comme substring.
const _DCI_AMBIGUOUS = new Map();

(function _buildDrugClassIndex() {
    for (const [classId, def] of Object.entries(DRUG_CLASSES)) {
        // Index exact
        def.aliases.forEach(a => {
            if (!_ALIAS_EXACT_INDEX.has(a)) _ALIAS_EXACT_INDEX.set(a, []);
            _ALIAS_EXACT_INDEX.get(a).push(classId);
        });
        // Liste substring (alias >= 4 chars)
        def.aliases.filter(a => a.length >= 4).forEach(a => {
            _ALIAS_SUBSTR_LIST.push({ alias: a, classId });
        });
        // Set de DCIs pour lookup rapide
        _DCI_SET.set(classId, new Set(def.dcis));
        // Ensemble global
        def.dcis.forEach(d => _ALL_DCIS_SET.add(d));
    }
    // Calcul des ambiguïtés (DCI contenue dans une autre DCI)
    const allDcis = Array.from(_ALL_DCIS_SET);
    for (const a of allDcis) {
        for (const b of allDcis) {
            if (a !== b && b.includes(a)) {
                if (!_DCI_AMBIGUOUS.has(a)) _DCI_AMBIGUOUS.set(a, []);
                _DCI_AMBIGUOUS.get(a).push(b);
            }
        }
    }
})();

// Exclusions de classe : libellés de classe qui contiennent le token par SOUS-CHAÎNE
// mais désignent une famille SANS rapport (voire opposée). Ex. « thieno-BENZODIAZépine »
// (olanzapine, antipsychotique) ⊄ benzodiazépines ; « ANTI-DIUREtique » (desmopressine)
// = l'inverse d'un diurétique. Garde-fous documentés (collisions Phase 5).
const _CLASS_EXCLUDE = {
    antibiotique: /nonabsorb/,
    benzodiazepine: /thieno|dibenzo|antipsychotique/,
    // AINS par voie TOPIQUE : l'exposition systemique est d'environ 5 a 10 % de celle de
    // la voie orale (RCP des gels de diclofenac et de ketoprofene). Les regles de toxicite
    // systemique — ulcere, DFG, HTA, insuffisance cardiaque, triple whammy, lithium — ne
    // s'appliquent donc pas. Le marqueur est pose sur le LIBELLE de classe au moment de
    // construire le contexte (app_analysis.js), a partir de la precision saisie : un seul
    // point de verite, qui couvre toutes les regles presentes et futures sans avoir a
    // gater chacune d'elles.
    ains: /voietopique/,
    // Meme regle pour la sous-classe : elle matche par liste de DCI, pas par libelle.
    ains_non_selectif: /voietopique/,
    diuretique: /antidiur/,
    // Amphotéricine B en suspension BUVABLE : biodisponibilité digestive quasi nulle
    // (RCP Fungizone suspension buvable). Elle ne provoque ni hypokaliémie, ni
    // néphrotoxicité, ni aucune interaction systémique — même marqueur de libellé que
    // les AINS topiques, posé depuis la précision de voie.
    antifongique_polyenique: /voieoralenonabsorbee/,
    // Terbinafine en creme : absorption systemique negligeable — ni hepatotoxicite,
    // ni inhibition du CYP2D6, ni interaction.
    antifongique_allylamine: /voietopique/,
    // « corticoide » ⊂ « Corticoïde inhalé (ICS) » : la béclométasone déclenchait les
    // règles du corticoïde SYSTÉMIQUE (ulcère, AINS + corticoïde, PIM-Check).
    corticoide: /inhale|\bics\b|nasal|ophtalm|cutane|topique|intraarticulaire/,
    // « opio » ⊂ « ANTAGONISTE OPIOIDE central » : la naloxone et la naltrexone entraient
    // dans la classe des opioides et auraient declenche les regles de l'opioide fort, de la
    // constipation opioide et de la depression respiratoire — alors qu'elles les ANTAGONISENT.
    opioid: /antagonisteopioide|antidotedusurdosage/,
    // « calcique » ⊂ « … déficit calcique » : le carbonate de calcium répondait `true`
    // à `inhibiteurcalcique` ET à `antihypertenseur` (composite), d'où des alertes
    // antihypertensives chez des patients sans aucun antihypertenseur.
    inhibiteur_calcique: /seldecalcium|carbonatedecalcium|citratedecalcium|supplementcalcique/,
    // « thyroidien » ⊂ « ANTIthyroïdien » : le carbimazole et le thiamazole étaient
    // reconnus comme hormones thyroïdiennes, si bien qu'un patient traité pour
    // HYPERthyroïdie satisfaisait le `med_absent` de IN_J02 (substitution en
    // hypothyroïdie) — deux situations opposées confondues.
    hormone_thyroidienne: /antithyroidien/,
    // Declarer « anticholinergique » comme alias de la classe `atropinique` a fait
    // apparaitre deux libelles qui NIENT l'appartenance qu'ils citent : la mebeverine
    // (« sans effet anticholinergique — avantage geriatrie vs antispasmodiques
    // anticholinergiques ») et le phloroglucinol (« non anticholinergique »). Ce sont
    // precisement les deux antispasmodiques qu'on prescrit POUR eviter la charge
    // atropinique — les compter dedans inverserait le conseil.
    atropinique: /nonanticholinergique|sanseffetanticholinergique/,
};

// Denylist au niveau DCI. _CLASS_EXCLUDE ne teste que le LIBELLÉ DE CLASSE ; certaines
// collisions viennent de la DCI elle-même via `dciSuffix` / `dcis.some(d => dci.includes(d))`.
const _CLASS_EXCLUDE_DCI = {
    // « statine » ⊂ cila-STATINE (imipénem + cilastatine, antibiotique).
    statine: /cilastatine/,
    // « fer » ⊂ calci-FÉR-ol / ergocalci-FÉR-ol (vitamine D). Le garde-fou existait
    // déjà côté ANSM (_ANSM_MATCH_DENYLIST) mais pas dans le matcheur des règles.
    fer: /calciferol$/,
    // « atropine » ⊂ soma-TROPINE (hormone de croissance). La benztropine, elle, est
    // bien un anticholinergique — elle est declaree nommement dans `dcis` pour ne pas
    // dependre de cette meme sous-chaine.
    atropinique: /^somatropine$/,
};

function _classMatchesMed(classId, dci, classe) {
    const def = DRUG_CLASSES[classId];
    if (!def) return false;
    if (_CLASS_EXCLUDE[classId] && _CLASS_EXCLUDE[classId].test(classe)) return false;
    if (_CLASS_EXCLUDE_DCI[classId] && _CLASS_EXCLUDE_DCI[classId].test(dci)) return false;
    // Match sur classeMatch : exiger début de chaîne (préfixe) pour les acronymes ≤ 5 chars
    // afin d'éviter qu'un descriptif comme "préférer aux AINS" matche un Paracétamol.
    // Pour les chaînes longues (≥ 6 chars, ex: 'antiinflammatoire'), substring reste OK.
    if (def.classeMatch.some(cm => {
        if (cm.length <= 5) return classe.startsWith(cm);
        return classe.includes(cm);
    })) return true;
    if (_DCI_SET.get(classId).has(dci)) return true;
    // Fallback inclusion pour DCIs composées (ex: "acideacetylsalicylique").
    // Protection anti-collision : si la DCI testée est elle-même une DCI connue,
    // on exige un match EXACT pour éviter citalopram ⊂ escitalopram.
    if (_ALL_DCIS_SET.has(dci)) return false;
    if (def.dcis.some(d => dci.includes(d))) return true;
    if (def.dciSuffix && def.dciSuffix.some(s => dci.includes(s))) return true;
    return false;
}

// ============================================================================
// Moteur de matching unifié (optimisé par index inversé)
// ============================================================================

/**
 * Vérifie si un médicament (dci + classe) correspond à une classe thérapeutique donnée.
 * @param {string} dci - DCI normalisée (sanitizeText appliqué)
 * @param {string} classe - Classe normalisée (sanitizeText appliqué)
 * @param {string} key - Clé de classe recherchée (normalisée)
 * @returns {boolean}
 */
function matchesDrugClass(dci, classe, key) {
    // Normalisation : retirer underscores/tirets/espaces pour matcher les alias exacts
    // (ex: key='diuretique_thiazidique' → 'diuretiquethiazidique'). Sans ça, la Passe 2
    // substring matche l'alias générique 'diuretique' et retourne true pour TOUT
    // diurétique, faussant les détections de doublons par sous-classe.
    if (typeof key === 'string' && /[_\s-]/.test(key)) key = key.replace(/[_\s-]+/g, '');
    // Cas spécial : antihypertenseur (composite) — testé en premier
    if (key === 'antihypertenseur') {
        return classe.includes('hypertens') ||
            matchesDrugClass(dci, classe, 'iec') ||
            matchesDrugClass(dci, classe, 'ara2') ||
            matchesDrugClass(dci, classe, 'inhibiteurcalcique') ||
            matchesDrugClass(dci, classe, 'diuretique') ||
            matchesDrugClass(dci, classe, 'betabloquant');
    }
    // Passe 1 : match alias EXACT via index O(1)
    const exactClasses = _ALIAS_EXACT_INDEX.get(key);
    if (exactClasses) {
        for (const classId of exactClasses) {
            if (_classMatchesMed(classId, dci, classe)) return true;
        }
        return false;
    }
    // Passe 2 : match alias par inclusion (substring) — seulement si aucun exact
    if (key.length >= 4) {
        let foundAlias = false;
        for (const entry of _ALIAS_SUBSTR_LIST) {
            if (key.includes(entry.alias) || entry.alias.includes(key)) {
                foundAlias = true;
                if (_classMatchesMed(entry.classId, dci, classe)) return true;
            }
        }
        if (foundAlias) return false;
    }
    // Fallback : matching direct DCI/classe
    // Protection anti-collision : si key ou dci est une DCI connue, exiger match EXACT
    // afin d'éviter p.ex. key="citalopram" matchant dci="escitalopram".
    if (_ALL_DCIS_SET.has(key) || _ALL_DCIS_SET.has(dci)) {
        return dci === key || classe === key;
    }
    // Garde anti-collision : un key trop court (< 4 car.) ne doit PAS matcher par
    // sous-chaîne, NI du libellé de classe NI de la DCI (ex. "fer" ⊂ "ré-fér-ence",
    // ⊂ "calci-FÉR-ol" / "ergocalci-FÉR-ol"). Le garde ne portait que sur `classe`,
    // laissant `dci.includes('fer')` capter les vitamines D.
    // Les acronymes courts légitimes (iec, ara2…) sont des alias exacts gérés en Passe 1.
    if (key.length < 4) return false;
    return dci.includes(key) || classe.includes(key) || key.includes(dci);
}

// Denylist anti-collision de sous-chaîne : paires (dci, terme) qui SE RESSEMBLENT
// par sous-chaîne mais sont des médicaments SANS rapport → ne doivent jamais matcher.
// Nécessaire car la branche permissive de matchesDrugClassAnsm fait « dci.includes(t) »
// pour les DCI absentes des définitions de classe (drug_classes ne couvre pas tout
// MASTER_DB). Chaque entrée est un garde-fou documenté d'une collision réelle constatée.
const _ANSM_MATCH_DENYLIST = [
    // « FER » (terme ANSM sels de fer) ⊂ calci-FÉR-ol / ergocalci-FÉR-ol (vitamine D).
    { dci: /calciferol$/, term: /^fer$/ },
    // clidinium (antispasmodique) ⊂ uméclidinium / aclidinium (LAMA bronchodilatateurs).
    { dci: /^clidinium$/, term: /^(um|ac)?eclidinium$|^umeclidinium$|^aclidinium$/ },
    // « LAMA » (bronchodilatateur anticholinergique inhalé) ⊂ dé-LAMA-nide, un
    // antituberculeux. Le terme fait 4 caractères et passe donc le garde-fou de longueur.
    { dci: /^delamanide$/, term: /^lama$/ },
];

// Termes courts du thésaurus → clé du référentiel qui les résout. Les interactions ANSM
// « FER » sont des interactions d'ABSORPTION digestive (hormones thyroïdiennes,
// cyclines, quinolones, bisphosphonates) : elles visent le fer ORAL, et la clé
// `feroral` résout exactement les trois sels ferreux de la base.
const _ANSM_TERME_COURT = { fer: 'feroral' };

/**
 * Version avec gestion du pluriel et ANSM (pour medMatchesAnsmTerm).
 * Normalise le terme de recherche (pluriels, accords) avant matching.
 */
function matchesDrugClassAnsm(dci, classe, rawTerm) {
    let t = rawTerm;
    // Gestion pluriels (trailing)
    if (t.endsWith('s') && !t.includes('ains') && !t.includes('isrs')) t = t.slice(0, -1);
    if (t.endsWith('aux')) t = t.replace(/aux$/, 'al');
    // Garde anti-collision explicite (paires ressemblantes sans rapport clinique).
    for (const d of _ANSM_MATCH_DENYLIST) {
        if (d.dci.test(dci) && (d.term.test(t) || d.term.test(rawTerm))) return false;
    }
    // Terme COURT (< 4 caractères) : jamais de sous-chaîne, comme dans matchesDrugClass.
    // Le garde existait là-bas et manquait ici. Le seul terme court du thésaurus est
    // « FER », et il captait 23 molécules dont 20 n'étaient pas du fer — par
    // « ré-FÉR-ence » (macrogol, allopurinol, amoxicilline, fosfomycine, nitrendipine,
    // cétirizine…), « FER-menté » (lactulose), « inter-FÉR-ent » (inclisiran),
    // « calci-FÉR-ol » (alfacalcidol, calcitriol, calcifédiol). Un patient sous macrogol
    // lisait « prendre les hormones thyroïdiennes à distance du fer ». Le denylist
    // précédent ne traitait que la DCI `…calciferol` : un symptôme, pas la cause.
    // Le terme court passe par un alias DÉCLARÉ vers une clé du référentiel.
    if (t.length < 4) {
        const alias = _ANSM_TERME_COURT[t];
        return !!alias && matchesDrugClass(dci, classe, alias);
    }
    // Matching direct DCI/classe avant le référentiel
    // Protection anti-collision : exiger match EXACT si t ou dci est une DCI connue.
    if (_ALL_DCIS_SET.has(t) || _ALL_DCIS_SET.has(dci)) {
        if (dci === t || classe === t) return true;
    } else {
        if (dci.includes(t) || t.includes(dci)) return true;
        if (classe.includes(t) || t.includes(classe)) return true;
    }
    // Matching via référentiel (essai avec et sans pluriel)
    if (matchesDrugClass(dci, classe, t)) return true;
    // Essai supplémentaire : singulariser les pluriels internes (ex: inhibiteursselectifs → inhibiteurselectif)
    let tSing = t.replace(/([a-z])s([a-z])/g, '$1$2');
    if (tSing !== t && matchesDrugClass(dci, classe, tSing)) return true;
    return false;
}

// Famille « à précision » d'un médicament (durée/posologie/indication).
// Centralisé ici car utilisé par app_ui.js (champs du modal) ET app_analysis.js
// (contextes cliniques transmis au moteur) — les deux usages DOIVENT rester
// synchronisés. Retourne 'cortico'|'opioide'|'ipp'|'bzd'|'ains'|'fer'|
// 'iec_ara2'|'epargnant_k'|'diuretique'|'lithium'|'avk'|'antiarythmique'|
// 'digoxine'|'clozapine'|'anticholinesterase'|'statine'|'antipsychotique'|
// 'tricyclique'|'antihistaminique_h1'
// ou null. La détection ordonne les classes spécifiques avant les classes
// génériques (clozapine avant antipsychotique, épargnant_k avant diurétique).
function medPrecisionFamily(classe, dci) {
    const cl = classe || '';
    const d = (dci || '').toLowerCase();
    // Inhalés de l'asthme et de la BPCO : LAMA, LABA et corticoïdes inhalés existent
    // massivement en ASSOCIATIONS FIXES (Anoro, Trelegy, Symbicort, Seretide, Ultibro…).
    // Saisir le princeps n'enregistre qu'UNE des molécules : la précision de composition
    // permet de déclarer les partenaires, ce qui conditionne deux décisions de sécurité —
    // ne pas recommander un corticoïde inhalé déjà contenu dans le dispositif, et repérer
    // un LABA sans corticoïde inhalé dans l'asthme.
    if (/inhal[ée]|\bICS\b|\bLAMA\b|\bLABA\b|\buLABA\b/i.test(cl)) return 'inhale';
    // Aspirine : la dose sépare l'antiagrégant (75-100 mg/j) de l'antalgique (STOPP C1).
    if (/^acide ac[eé]tylsalicylique$|^aspirine$/i.test(d)) return 'aspirine';
    // Gabapentinoïdes : STOPP v3 L5 vise leur emploi HORS douleur neuropathique ; épilepsie
    // et trouble anxieux généralisé (prégabaline) sont d'autres indications reconnues.
    if (/^(pr[eé]gabaline|gabapentine)$/i.test(d)) return 'gabapentinoide';
    // Citalopram / escitalopram : le risque QT dépend de la dose (> 20 / > 10 mg chez l'âgé).
    if (/^(es)?citalopram$/i.test(d)) return 'isrs_qt';
    // Insuline rapide ou humaine : seule, en doses de correction, c'est le « sliding scale »
    // de Beers 2023. Les basales n'ont pas la question.
    if (/^insuline\s+(aspart|lispro|glulisine|humaine)$/i.test(d)) return 'insuline';
    // Antihistaminique H1 de 1ère génération : STOPP v3 D24 vise l'allergie et le prurit en
    // 1ère intention, D25 l'insomnie. L'ordonnance ne dit ni l'indication ni la ligne (5.85).
    // Avant 'antipsychotique' : prométhazine et alimémazine sont des phénothiazines.
    // Fébuxostat (ACR 2020 : allopurinol en 1ère intention) et propylthiouracile (ATA 2016 :
    // thiamazole préféré) : la ligne de traitement se déclare (5.86).
    if (/^f[eé]buxostat$/i.test(d)) return 'febuxostat';
    // IRSN et vortioxétine : 2e intention de la dépression des troubles neurocognitifs
    // (SFGG/FCM/SF3PA 2024, p. 44-45) — la ligne se déclare (5.87).
    if (/^(venlafaxine|desvenlafaxine|dulox[eé]tine|milnacipran|vortiox[eé]tine)$/i.test(d)) return 'antidepresseur_seconde_ligne';
    if (/^propylthiouracile$/i.test(d)) return 'propylthiouracile';
    // Fluoroquinolone : EMA 2018 (art. 31) — dans la cystite simple, l'exacerbation de BPCO, la
    // sinusite et l'otite, seulement si les antibiotiques habituellement recommandés ne
    // conviennent pas (allergie, résistance documentée, échec). La ligne se déclare (5.90).
    if (/^(ciprofloxacine|ofloxacine|l[eé]vofloxacine|moxifloxacine|norfloxacine)$/i.test(d)) return 'fluoroquinolone';
    // Antihypertenseur central : STOPP/START (carnet 01/2024, p. 9) — « sauf si intolérance ou
    // inefficacité des autres classes d'antihypertenseurs ». La ligne se déclare (5.92).
    if (/^(clonidine|moxonidine|rilm[eé]nidine|m[eé]thyldopa|guanfacine)$/i.test(d)) return 'antihypertenseur_central';
    if (/^(hydroxyzine|dexchlorph[eé]niramine|chlorph[eé]niramine|m[eé]quitazine|prom[eé]thazine|alim[eé]mazine|diph[eé]nhydramine|brompheniramine|doxylamine|carbinoxamine|cyproheptadine)$/i.test(d)) return 'antihistaminique_h1';
    if (/corticoïde|corticoide|glucocorticoïde/i.test(cl) && !/inhalé|\bICS\b/i.test(cl)) return 'cortico';
    if (/opio[iï]de|opiac/i.test(cl) && !/antidiarrh|antidépresseur/i.test(cl)) return 'opioide';
    if (/pompe à protons|pompe a protons|\(IPP\)/i.test(cl)) return 'ipp';
    if ((/benzodiaz[eé]pine|hypnotique z/i.test(cl)) && !/thieno|dibenzo|antipsychotique/i.test(cl)) return 'bzd';
    if (/\bAINS\b|anti-inflammatoire non st/i.test(cl)) return 'ains';
    if (/fer\b|iron\b|sulfate ferreux|fumarate ferreux|gluconate ferreux|martia/i.test(cl)) return 'fer';
    // Familles REMEDIES « long cours / dose-dépendant » (Phase 1 — extension)
    if (/carbonate de calcium|citrate de calcium|\bcalcium\b/i.test(d) || /^calcium/i.test(cl)) return 'calcium';
    if (/bisacodyl|s[eé]n[eé]|picosulfate/i.test(d) || /laxatif stimulant/i.test(cl)) return 'laxatif_stim';
    if (/m[eé]b[eé]v[eé]rine|alv[eé]rine|phloroglucinol|trim[eé]butine/i.test(d) || /antispasmodique/i.test(cl)) return 'antispasmodique';
    if (/b[eé]tahistine|m[eé]clozine|m[eé]clizine|flunarizine|cinnarizine/i.test(d) || /anti-?vertigineux/i.test(cl)) return 'antivertigineux';
    // Familles dose/bilan-dépendantes (Phase 1)
    // Terbinafine : le comprime porte toute la toxicite (hepatite, inhibition
    // puissante du CYP2D6) ; la creme n'est pratiquement pas absorbee.
    if (/terbinafine/i.test(d) || /allylamine/i.test(cl)) return 'terbinafine';
    // Macrogol (PEG) : deux usages que tout sépare. En constipation chronique,
    // 10 à 20 g par jour — c'est la référence gériatrique. En préparation colique,
    // 2 à 4 litres avalés en quelques heures : un volume qui expose le sujet âgé à la
    // déshydratation, aux troubles ioniques et, en cas de dysphagie, à l'inhalation.
    if (/macrogol|\bPEG\s?(3350|4000)\b/i.test(d) || /macrogol|\bPEG\b/i.test(cl)) return 'macrogol';
    // Méthotrexate : deux schémas thérapeutiques sans rapport l'un avec l'autre.
    // En rhumatologie/dermatologie, 7,5-25 mg par SEMAINE avec acide folique ; en
    // oncologie, des doses cent fois supérieures avec sauvetage folinique. La consigne
    // « acide folique 5 mg/sem » est juste pour le premier et fausse pour le second.
    if (/m[eé]thotrexate|methotrexate/i.test(d) || /m[eé]thotrexate/i.test(cl)) return 'methotrexate';
    // Amphotéricine B : la suspension buvable n'est PAS absorbée (candidose
    // oropharyngée/digestive) — ni néphrotoxicité, ni hypokaliémie, ni interaction
    // systémique. La forme injectable porte au contraire toute la toxicité.
    if (/amphot[eé]ricine/i.test(d) || /amphot[eé]ricine/i.test(cl)) return 'amphotericine';
    // Lévodopa : la DCI saisie n'est jamais seule — l'association (inhibiteur de la
    // décarboxylase, ± inhibiteur de la COMT) se déclare en précision. `^levodopa$`
    // et non /dopa/ : la méthyldopa est un antihypertenseur central.
    if (/^l[eé]vodopa$/i.test(d) || /pr[eé]curseur dopamine/i.test(cl)) return 'levodopa';
    if (/clozapine/i.test(d) || /clozapine/i.test(cl)) return 'clozapine';
    if (/donepezil|donépézil|rivastigmine|galantamine/i.test(d)
        || /ac[eé]tylcholinest[eé]rase|anticholinest[eé]ras/i.test(cl)) return 'anticholinesterase';
    if (/\bdigoxine\b|digoxin\b/i.test(d) || /digitalique/i.test(cl)) return 'digoxine';
    if (/m[eé]toclopramide/i.test(d) || /m[eé]toclopramide/i.test(cl)) return 'metoclopramide';
    if (/lop[eé]ramide/i.test(d) || /lop[eé]ramide|antidiarrh/i.test(cl)) return 'loperamide';
    if (/spironolactone|eplerenone|éplérénone|finerenone|finérénone|amiloride|triamterene|triamtérène/i.test(d)
        || /épargnant.*potassium|antialdosterone|antialdostérone|\bARM\b/i.test(cl)) return 'epargnant_k';
    // Diurétiques (anse / thiazidiques) — APRÈS épargnant_k pour ne pas capter spironolactone.
    if (/furosemide|furosémide|bumetanide|bumétanide|torasemide|torasémide|hydrochlorothiazide|indapamide|chlortalidone|chlortalidone|pirétanide|piretanide/i.test(d)
        || (/diur[eé]tique/i.test(cl) && !/antidiur/i.test(cl))) return 'diuretique';
    if (/\blithium\b/i.test(d)) return 'lithium';
    if (/warfarine|fluindione|acenocoumarol|acénocoumarol|phenprocoumone/i.test(d)
        || /\bAVK\b|antivitamine\s*K/i.test(cl)) return 'avk';
    if (/amiodarone|dronedarone|dronédarone|flecainide|flécaïnide|propafenone|propafénone|sotalol/i.test(d)
        || /antiarythmique/i.test(cl)) return 'antiarythmique';
    if (/enalapril|ramipril|perindopril|périndopril|lisinopril|captopril|quinapril|benazepril|trandolapril|fosinopril|zofenopril/i.test(d)
        || /losartan|valsartan|irbesartan|candesartan|telmisartan|olmesartan/i.test(d)
        || /\bIEC\b|\bARA2\b|sartan/i.test(cl)) return 'iec_ara2';
    if (/atorvastatine|rosuvastatine|simvastatine|pravastatine|fluvastatine|pitavastatine/i.test(d)
        || /statine/i.test(cl)) return 'statine';
    // Antidépresseur tricyclique : l'indication (dépression, douleur neuropathique, migraine…)
    // et la LIGNE de traitement se déclarent. SFGG 2026 (item 9) le réserve après échec des
    // ISRS et IRSN dans la dépression ; l'ordonnance seule ne dit ni l'un ni l'autre.
    if (/tricyclique/i.test(cl) && !/t[eé]tracyclique/i.test(cl)) return 'tricyclique';
    if (/haloperidol|halopéridol|risperidone|rispéridone|olanzapine|quetiapine|quétiapine|aripiprazole|paliperidone|palipéridone|chlorpromazine|cyamemazine|cyamémazine|loxapine|levomepromazine|lévomépromazine|fluphenazine|fluphénazine|tiapride|sulpiride|pimozide/i.test(d)
        || /antipsychotique|neuroleptique/i.test(cl)) return 'antipsychotique';
    return null;
}
