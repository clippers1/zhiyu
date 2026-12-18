// Stable routing identities only. Medical copy and diagrams live in published topic snapshots.
export const CO_READING_TERMS = [
  {
    "id": "fasting-glucose-high",
    "term": "空腹血糖偏高",
    "topicId": "glucose"
  },
  {
    "id": "hba1c-high",
    "term": "糖化血红蛋白（HbA1c）升高",
    "topicId": "glucose"
  },
  {
    "id": "carotid-imt-thickening",
    "term": "颈动脉内中膜增厚",
    "topicId": "carotid-ultrasound"
  },
  {
    "id": "carotid-plaque",
    "term": "颈动脉斑块",
    "topicId": "carotid-ultrasound"
  },
  {
    "id": "chronic-non-atrophic-gastritis",
    "term": "慢性非萎缩性胃炎",
    "topicId": "gi-endoscopy"
  },
  {
    "id": "chronic-atrophic-gastritis",
    "term": "慢性萎缩性胃炎",
    "topicId": "gi-endoscopy"
  },
  {
    "id": "simple-renal-cyst",
    "term": "单纯性肾囊肿",
    "topicId": "urinary-ultrasound"
  },
  {
    "id": "fobt-positive",
    "term": "便潜血阳性",
    "topicId": "stool-fobt"
  }
];

export const CO_READING_COMPARISONS = [
  {
    "id": "glucose-window",
    "termIds": [
      "fasting-glucose-high",
      "hba1c-high"
    ],
    "topicId": "glucose"
  },
  {
    "id": "carotid-wall",
    "termIds": [
      "carotid-imt-thickening",
      "carotid-plaque"
    ],
    "topicId": "carotid-ultrasound"
  },
  {
    "id": "gastritis-layer",
    "termIds": [
      "chronic-non-atrophic-gastritis",
      "chronic-atrophic-gastritis"
    ],
    "topicId": "gi-endoscopy"
  }
];

export const CO_READING_QUESTIONS = [
  {
    "id": "q-glucose-diff",
    "requiredTermIds": ["fasting-glucose-high", "hba1c-high"],
    "termIds": [
      "fasting-glucose-high",
      "hba1c-high"
    ]
  },
  {
    "id": "q-glucose-bg",
    "termIds": [
      "fasting-glucose-high",
      "hba1c-high"
    ]
  },
  {
    "id": "q-carotid-flow",
    "termIds": [
      "carotid-imt-thickening",
      "carotid-plaque"
    ]
  },
  {
    "id": "q-carotid-factors",
    "termIds": [
      "carotid-imt-thickening",
      "carotid-plaque"
    ]
  },
  {
    "id": "q-gastritis-biopsy",
    "termIds": [
      "chronic-non-atrophic-gastritis",
      "chronic-atrophic-gastritis"
    ]
  },
  {
    "id": "q-gastritis-hp",
    "termIds": [
      "chronic-non-atrophic-gastritis",
      "chronic-atrophic-gastritis"
    ]
  },
  {
    "id": "q-cyst-detail",
    "termIds": [
      "simple-renal-cyst"
    ]
  },
  {
    "id": "q-fobt-method",
    "termIds": [
      "fobt-positive"
    ]
  },
  {
    "id": "q-fobt-factors",
    "termIds": [
      "fobt-positive"
    ]
  },
  {
    "id": "q-general-past",
    "termIds": [
      "fasting-glucose-high",
      "hba1c-high",
      "carotid-imt-thickening",
      "carotid-plaque",
      "chronic-non-atrophic-gastritis",
      "chronic-atrophic-gastritis",
      "simple-renal-cyst",
      "fobt-positive"
    ]
  }
];

export const CO_READING_SAMPLES = [
  {
    "id": "glucose-window",
    "comparisonId": "glucose-window",
    "termIds": [
      "fasting-glucose-high",
      "hba1c-high"
    ],
    "questionIds": [
      "q-glucose-diff",
      "q-glucose-bg"
    ]
  },
  {
    "id": "carotid-wall",
    "comparisonId": "carotid-wall",
    "termIds": [
      "carotid-imt-thickening",
      "carotid-plaque"
    ],
    "questionIds": [
      "q-carotid-flow",
      "q-carotid-factors"
    ]
  },
  {
    "id": "gastritis-layer",
    "comparisonId": "gastritis-layer",
    "termIds": [
      "chronic-non-atrophic-gastritis",
      "chronic-atrophic-gastritis"
    ],
    "questionIds": [
      "q-gastritis-biopsy",
      "q-gastritis-hp"
    ]
  }
];
