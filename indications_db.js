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
        const evit = (indication.lignes || []).find(l => l.avis === 'eviter');
        if (evit) return { niveau: 'eviter', texte: 'La source déconseille cette molécule dans cette indication (' + (SOURCES[evit.source] || {}).court + ', ' + evit.ref + ').' };
        const rangs = (indication.lignes || []).map(l => l.rang).filter(r => typeof r === 'number');
        if (!rangs.length || !n) return null;
        const min = Math.min.apply(null, rangs);
        if (n < min) return { niveau: 'avant', texte: 'Prescrite en ' + (n === 1 ? '1re' : n + 'e') + ' ligne ; la source la situe en ' + (min === 1 ? '1re' : min + 'e') + ' ligne au plus tôt.' };
        return { niveau: 'conforme', texte: 'Position compatible avec la source.' };
    }
    // Pré-remplissage depuis la fenêtre de précision : une donnée saisie une fois.
    function deduireDepuisPrecisions(dci, precisions) {
        const fiche = indicationsDe(dci);
        const p = precisions || {};
        const out = {};
        if (p.ligne === 'premiere') out.ligne = '1';
        else if (p.ligne === 'apres_echec') out.ligne = '2';
        if (fiche) {
            const ind = fiche.indications.find(i => i.precision && Object.keys(i.precision).every(c => p[c] === i.precision[c]));
            if (ind) out.indication = ind.id;
        }
        return out;
    }

    const api = { SOURCES, MEDICAMENTS, STATUTS_INDICATION, LIGNES_PATIENT, indicationsDe, libelleRang, comparerLigne, deduireDepuisPrecisions };
    root.INDICATIONS_DB = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
