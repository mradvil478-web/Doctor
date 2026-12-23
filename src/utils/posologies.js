const normaliserRecherche = (texte) =>
  texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export function getFormeFromDesignation(valeur) {
  const parties = String(valeur ?? "").split("—");
  return parties.length < 2 ? "" : parties[parties.length - 1].trim();
}

const POSOLOGIES_PAR_DEFAUT = [
  "1 cp le matin",
  "1 cp matin et soir",
  "1 cp 3 fois par jour",
  "1 cp au coucher",
  "Pendant les repas",
  "Si douleur, max 3 par jour",
];

export function getPosologiesSuggerees(texte) {
  const resultat = normaliserRecherche(String(texte ?? ""));
  return resultat
    ? resultat.includes("collyre") ||
      resultat.includes("gouttes oculaires") ||
      resultat.includes("ophtalmique")
      ? [
          "1 goutte dans chaque œil 3 fois par jour",
          "1 goutte dans l’œil atteint matin et soir",
          "1 goutte 4 fois par jour",
          "Appliquer le soir au coucher",
        ]
      : resultat.includes("gouttes") ||
          resultat.includes("solution auriculaire")
        ? [
            "10 gouttes 3 fois par jour",
            "5 gouttes matin et soir",
            "2 à 3 gouttes dans chaque oreille 2 fois par jour",
            "20 gouttes 3 fois par jour",
          ]
        : resultat.includes("gelule")
          ? [
              "1 gélule le matin",
              "1 gélule matin et soir",
              "1 gélule 3 fois par jour",
              "1 gélule au coucher",
              "1 gélule le matin à jeun",
              "Pendant les repas",
            ]
          : resultat.includes("comprime") ||
              resultat.includes("cp ") ||
              resultat.endsWith(" cp")
            ? [
                "1 cp le matin",
                "1 cp matin et soir",
                "1 cp 3 fois par jour",
                "1 cp au coucher",
                "À prendre pendant les repas",
                "Si douleur, max 3 cp par jour",
              ]
            : resultat.includes("sirop") ||
                resultat.includes("solution buvable") ||
                resultat.includes("suspension buvable") ||
                resultat.includes("solution orale")
              ? [
                  "1 cuillère à soupe 3 fois par jour",
                  "1 cuillère à café 3 fois par jour",
                  "5 ml 3 fois par jour",
                  "10 ml matin et soir",
                  "1 cuillère à soupe le soir au coucher",
                ]
              : resultat.includes("inject") ||
                  resultat.includes("ampoule") ||
                  resultat.includes("flacon") ||
                  resultat.includes("poudre pour")
                ? [
                    "1 ampoule en IM une fois par jour",
                    "1 ampoule en IM matin et soir",
                    "1 injection IV lente une fois par jour",
                    "1 injection en IM profonde",
                    "1 flacon en perfusion lente",
                  ]
                : resultat.includes("pommade") ||
                    resultat.includes("creme") ||
                    resultat.includes("gel") ||
                    resultat.includes("lotion") ||
                    resultat.includes("emulsion")
                  ? [
                      "Appliquer une fine couche 2 fois par jour",
                      "Application locale matin et soir",
                      "Appliquer sur la zone atteinte 3 fois par jour",
                      "Appliquer en couche épaisse puis rincer",
                    ]
                  : resultat.includes("suppositoire")
                    ? [
                        "1 suppositoire le soir au coucher",
                        "1 suppositoire matin et soir",
                        "1 suppositoire 3 fois par jour si douleur",
                      ]
                    : resultat.includes("ovule")
                      ? [
                          "1 ovule le soir au coucher",
                          "1 ovule le soir pendant 6 jours",
                          "1 ovule matin et soir",
                        ]
                      : resultat.includes("spray") ||
                          resultat.includes("inhal") ||
                          resultat.includes("aerosol") ||
                          resultat.includes("nebulis") ||
                          resultat.includes("poudre pour inhalation")
                        ? [
                            "2 bouffées 2 fois par jour",
                            "1 inhalation matin et soir",
                            "2 bouffées en cas de crise",
                            "1 pulvérisation dans chaque narine matin et soir",
                          ]
                        : resultat.includes("patch") ||
                            resultat.includes("transdermique") ||
                            resultat.includes("dispositif")
                          ? [
                              "1 patch à renouveler toutes les 72 heures",
                              "1 patch par jour, changer de zone à chaque application",
                            ]
                          : resultat.includes("sachet") ||
                              resultat.includes("poudre") ||
                              resultat.includes("granule")
                            ? [
                                "1 sachet dilué dans un verre d’eau, 3 fois par jour",
                                "1 sachet le matin à jeun",
                                "1 sachet après chaque repas",
                              ]
                            : POSOLOGIES_PAR_DEFAUT
    : POSOLOGIES_PAR_DEFAUT;
}
